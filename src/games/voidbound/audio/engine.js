// Pemutar audio VOIDBOUND. Terpisah sepenuhnya dari audio manager BimoGame (yang tidak diubah).
// - AudioContext baru dibuat setelah ada interaksi pemain (aturan autoplay browser).
// - Suara & musik dirender sekali (synth.js) lalu disimpan; memutar = satu BufferSource.
// - Batas suara serentak per jenis dan total; jeda minimum supaya tidak menumpuk berisik.
// - Pause permainan: suara dunia ditahan, musik diredam. Tab disembunyikan: seluruh konteks ditangguhkan.
import { audioManager } from '@/audio/audioManager'
import { MUSIC, renderTrack } from './music'
import { volumes, subscribeVolumes } from './mix'
import { SFX } from './sfx'
import { normalize, reverb, SR } from './synth'

const MAX_VOICES = 22
const FADE = 1.4 // detik, perpindahan lagu

const cache = new Map() // nama → AudioBuffer[] (bertahan selama halaman terbuka)
const music = new Map() // id → Promise<AudioBuffer>

let ctx = null
let nodes = null
let current = null // { id, source, gain }
let wanted = null
let paused = false
let active = false
let unsubscribe = null
let pausedGlobal = false
let unsubscribeGlobal = null
const voices = [] // { name, source, gain, p, ends }
const lastPlayed = new Map()
const counts = {}
const renderMs = {}
const Offline = () => window.OfflineAudioContext ?? window.webkitOfflineAudioContext

async function renderSfx(name) {
  if (cache.has(name)) return
  const def = SFX[name]
  const list = []
  cache.set(name, list)
  for (let v = 0; v < (def.n ?? 1); v++) {
    const off = new (Offline())(1, Math.ceil(SR * def.d), SR)
    const out = def.rev ? reverb(off, off.destination, { seconds: Math.min(1.4, def.d), decay: 3, wet: def.rev }) : off.destination
    def.make(off, out, v)
    list.push(normalize(await off.startRendering(), def.level))
  }
}

function renderMusic(id) {
  if (!music.has(id)) {
    const t0 = performance.now()
    music.set(
      id,
      renderTrack(id, Offline()).then((buffer) => {
        renderMs[id] = Math.round(performance.now() - t0)
        return normalize(buffer, MUSIC[id].level)
      }),
    )
  }
  return music.get(id)
}

// Siapkan semua efek dan lagu di latar, satu per satu, sedini mungkin (biasanya masih di menu): menyusun
// satu lagu memakan puluhan milidetik di thread utama, jangan sampai terjadi di tengah pertarungan.
let prepared = null
function prepare() {
  prepared ??= (async () => {
    for (const name of Object.keys(SFX)) {
      await renderSfx(name)
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
    for (const id of Object.keys(MUSIC)) {
      await renderMusic(id)
      await new Promise((resolve) => setTimeout(resolve, 60))
    }
  })()
}

function applyVolumes() {
  if (!nodes) return
  const v = volumes()
  const t = ctx.currentTime
  nodes.music.gain.setTargetAtTime(v.music, t, 0.05)
  nodes.sfx.gain.setTargetAtTime(v.sfx, t, 0.05)
}

function build() {
  const Context = window.AudioContext ?? window.webkitAudioContext
  if (!Context) return false
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'
  } catch {
    /* browser lama */
  }
  ctx = new Context()
  const out = ctx.createDynamicsCompressor()
  out.threshold.value = -12
  out.ratio.value = 5
  out.connect(ctx.destination)
  const musicBus = ctx.createGain()
  const sfxBus = ctx.createGain()
  const muffle = ctx.createBiquadFilter() // musik diredam saat pause
  muffle.type = 'lowpass'
  muffle.frequency.value = 18000
  const duck = ctx.createGain()
  const world = ctx.createGain() // suara dunia: dimatikan saat pause
  const dip = ctx.createGain() // musik merunduk sebentar saat momen besar
  muffle.connect(duck).connect(dip).connect(musicBus).connect(out)
  world.connect(sfxBus).connect(out)
  nodes = { out, music: musicBus, sfx: sfxBus, muffle, duck, dip, world }
  applyVolumes()
  applyPause()
  return true
}

function unlock() {
  if (!active) return
  if (!ctx) {
    if (!build()) return
    prepare()
    if (wanted) startMusic(wanted)
  }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {})
}

function applyPause() {
  if (!ctx) return
  const t = ctx.currentTime
  nodes.world.gain.setTargetAtTime(paused ? 0 : 1, t, 0.04)
  nodes.muffle.frequency.setTargetAtTime(paused ? 520 : 18000, t, 0.12)
  nodes.duck.gain.setTargetAtTime(paused ? 0.45 : 1, t, 0.12)
}

function fadeOut(track, seconds) {
  if (!track) return
  const t = ctx.currentTime
  track.gain.gain.cancelScheduledValues(t)
  track.gain.gain.setValueAtTime(track.gain.gain.value, t)
  track.gain.gain.linearRampToValueAtTime(0, t + seconds)
  track.source.stop(t + seconds + 0.05)
}

function startMusic(id) {
  if (!ctx || current?.id === id) return
  renderMusic(id).then((buffer) => {
    // permintaan bisa sudah berubah selama merender
    if (!ctx || wanted !== id || current?.id === id) return
    fadeOut(current, FADE)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = ctx.createGain()
    const t = ctx.currentTime
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(1, t + FADE)
    source.connect(gain).connect(nodes.muffle)
    source.start(t)
    current = { id, source, gain }
  })
}

const drop = (voice) => {
  const i = voices.indexOf(voice)
  if (i >= 0) voices.splice(i, 1)
}

/** Putar efek. opts: gain, rate, pan (-1..1). */
function play(name, { gain = 1, rate = 1, pan = 0 } = {}) {
  const def = SFX[name]
  if (!def || !ctx || ctx.state !== 'running' || (paused && !def.ui)) return false
  const list = cache.get(name)
  if (!list?.length) {
    renderSfx(name)
    return false
  }
  const now = ctx.currentTime
  if (now - (lastPlayed.get(name) ?? -9) < (def.gap ?? 0)) return false
  // penuh: gusur suara berprioritas paling rendah yang paling lama, atau batalkan
  const same = voices.filter((v) => v.name === name)
  let victim = null
  if (same.length >= (def.voices ?? 2)) victim = same[0]
  else if (voices.length >= MAX_VOICES) {
    victim = voices.reduce((a, b) => (b.p < a.p ? b : a), voices[0])
    if (victim.p > def.p) return false
  }
  if (victim) {
    victim.gain.gain.setTargetAtTime(0, now, 0.012)
    victim.source.stop(now + 0.06)
    drop(victim)
  }
  lastPlayed.set(name, now)
  const source = ctx.createBufferSource()
  source.buffer = list[Math.floor(Math.random() * list.length)]
  source.playbackRate.value = rate * (def.ui ? 1 : 0.96 + Math.random() * 0.08)
  const level = ctx.createGain()
  level.gain.value = gain
  let tail = level
  if (pan && ctx.createStereoPanner) {
    const panner = ctx.createStereoPanner()
    panner.pan.value = Math.max(-1, Math.min(1, pan))
    level.connect(panner)
    tail = panner
  }
  source.connect(level)
  tail.connect(def.ui ? nodes.sfx : nodes.world)
  const voice = { name, source, gain: level, p: def.p ?? 1 }
  voices.push(voice)
  source.onended = () => {
    drop(voice)
    tail.disconnect()
  }
  source.start(now)
  counts[name] = (counts[name] ?? 0) + 1
  return true
}

// BimoGame Radio tidak boleh menimpa musik VOIDBOUND. Dijeda lewat API publiknya, dan dikembalikan saat
// keluar / halaman ditutup (hanya bila memang sedang berbunyi).
function holdGlobalMusic() {
  const hold = () => {
    const s = audioManager.getSnapshot()
    if (s.playing && !s.muted) {
      pausedGlobal = true
      audioManager.pause()
    }
  }
  hold()
  unsubscribeGlobal = audioManager.subscribe(hold)
}
function releaseGlobalMusic() {
  unsubscribeGlobal?.()
  unsubscribeGlobal = null
  if (!pausedGlobal) return
  pausedGlobal = false
  audioManager.play()
}

const EVENTS = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']
function onVisibility() {
  if (!ctx) return
  if (document.hidden) ctx.suspend().catch(() => {})
  else ctx.resume().catch(() => {})
}

export const voidAudio = {
  /** Masuk ke VOIDBOUND. */
  enter() {
    if (active) return
    active = true
    holdGlobalMusic()
    for (const type of EVENTS) window.addEventListener(type, unlock, { capture: true, passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', releaseGlobalMusic)
    window.addEventListener('pageshow', holdIfActive)
    unsubscribe = subscribeVolumes(applyVolumes)
    if (navigator.userActivation?.hasBeenActive) unlock()
  },
  /** Keluar dari VOIDBOUND: hentikan semua dan kembalikan musik BimoGame. */
  leave() {
    if (!active) return
    active = false
    for (const type of EVENTS) window.removeEventListener(type, unlock, { capture: true })
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', releaseGlobalMusic)
    window.removeEventListener('pageshow', holdIfActive)
    unsubscribe?.()
    current = null
    wanted = null
    paused = false
    voices.length = 0
    lastPlayed.clear()
    ctx?.close().catch(() => {})
    ctx = null
    nodes = null
    releaseGlobalMusic()
  },
  play,
  /** Lagu latar: 'menu' | 'game' | 'boss' | 'over'. */
  music(id) {
    if (wanted === id) return
    wanted = id
    startMusic(id)
  },
  /** Rundukkan musik ke `level` selama `seconds`, lalu naik pelan. */
  dip(level, seconds) {
    if (!ctx) return
    const g = nodes.dip.gain
    const t = ctx.currentTime
    g.cancelScheduledValues(t)
    g.setValueAtTime(g.value, t)
    g.linearRampToValueAtTime(level, t + 0.25)
    g.setValueAtTime(level, t + seconds)
    g.linearRampToValueAtTime(1, t + seconds + 1.4)
  },
  setPaused(value) {
    if (paused === value) return
    paused = value
    applyPause()
  },
  /** Untuk pengujian. */
  debug: () => ({ state: ctx?.state ?? 'none', music: current?.id ?? null, wanted, paused, voices: voices.length, counts: { ...counts }, ready: cache.size, tracks: music.size, renderMs: { ...renderMs }, musicGain: nodes?.music.gain.value, sfxGain: nodes?.sfx.gain.value }),
}

// halaman dipulihkan dari bfcache (tombol kembali): tahan lagi
function holdIfActive() {
  if (active && !unsubscribeGlobal) holdGlobalMusic()
}
