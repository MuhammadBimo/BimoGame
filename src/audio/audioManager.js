// BimoGame audio: satu AudioContext untuk musik (radio) dan efek suara.
// Singleton di luar React, jadi rerender dan pindah halaman tidak mengulang musik.
// Tidak ada suara sebelum pengguna berinteraksi.
import { playlists } from './playlists'

const KEY = 'bimogame:audio'
const DEFAULTS = { musicVolume: 0.25, sfxVolume: 0.6, sfx: true, muted: false, musicOn: true }

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }
  } catch {
    return { ...DEFAULTS }
  }
}

let state = { ...load(), context: 'lobby', trackIndex: 0, playing: false }
const listeners = new Set()
let ctx = null
let musicBus = null
let sfxBus = null
let timer = null
let before = null
let nextTime = 0
const lastPlayed = new Map()

function applyVolumes() {
  if (!ctx) return
  musicBus.gain.value = state.muted ? 0 : state.musicVolume * 0.5
  sfxBus.gain.value = state.muted || !state.sfx ? 0 : state.sfxVolume
}

function setState(patch) {
  state = { ...state, ...patch }
  const { musicVolume, sfxVolume, sfx, muted, musicOn } = state
  localStorage.setItem(KEY, JSON.stringify({ musicVolume, sfxVolume, sfx, muted, musicOn }))
  applyVolumes()
  listeners.forEach((listener) => listener())
}

// iPhone: tanpa ini Web Audio ikut bisu saat tombol senyap aktif (Safari 16.4+).
function preferPlayback() {
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'
  } catch {
    /* browser lama: abaikan */
  }
}

// Safari iPhone baru mengizinkan suara saat jari DIANGKAT (touchend/pointerup/click), bukan saat menyentuh,
// dan menjeda audio setelah HP dikunci atau pindah aplikasi. Bangunkan lagi pada setiap ketukan.
function wake() {
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {})
}
const WAKE_EVENTS = ['pointerup', 'touchend', 'click', 'keydown']
if (typeof window !== 'undefined') {
  WAKE_EVENTS.forEach((type) => window.addEventListener(type, wake, { capture: true, passive: true }))
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && wake())
}

function ensureContext() {
  if (!ctx) {
    preferPlayback()
    ctx = new AudioContext()
    musicBus = ctx.createGain()
    sfxBus = ctx.createGain()
    const glue = ctx.createDynamicsCompressor()
    glue.threshold.value = -14
    glue.ratio.value = 4
    glue.connect(ctx.destination)
    musicBus.connect(glue)
    sfxBus.connect(glue)
    const echo = ctx.createDelay(0.5)
    const feedback = ctx.createGain()
    const soften = ctx.createBiquadFilter()
    const wet = ctx.createGain()
    echo.delayTime.value = 0.085
    feedback.gain.value = 0.28
    soften.type = 'lowpass'
    soften.frequency.value = 3200
    wet.gain.value = 0.22
    sfxBus.connect(echo)
    echo.connect(soften).connect(feedback).connect(echo)
    soften.connect(wet).connect(glue)
    applyVolumes()
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
  return ctx
}

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)

/** Ketukan bidak kayu. pitch: tinggi-rendah, power: keras-pelan. Sedikit acak supaya tidak terdengar sama persis. */
function placePiece(at, pitch = 1, power = 1) {
  const vary = pitch * (0.96 + Math.random() * 0.08)
  noise(at, 0.016, 0.55 * power, 2600 * vary) // klik permukaan
  tone(sfxBus, { freq: 150 * vary, to: 92 * vary, at, length: 0.1, gain: 0.42 * power }) // dentum
  tone(sfxBus, { freq: 540 * vary, to: 430 * vary, at, length: 0.05, type: 'triangle', gain: 0.07 * power }) // badan kayu
}

function tone(bus, { freq, at, length, type = 'sine', gain = 0.2, to }) {
  const osc = ctx.createOscillator()
  const env = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, at)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length)
  env.gain.setValueAtTime(0.0001, at)
  env.gain.exponentialRampToValueAtTime(gain, at + 0.012)
  env.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(env).connect(bus)
  osc.start(at)
  osc.stop(at + length + 0.02)
}

function noise(at, length, gain, frequency) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const env = ctx.createGain()
  source.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.value = frequency
  env.gain.value = gain
  source.connect(filter).connect(env).connect(sfxBus)
  source.start(at)
}

// deret nada pendek
const arp = (t, notes, gap, type = 'triangle', gain = 0.22, length = 0.14) =>
  notes.forEach((midi, i) => tone(sfxBus, { freq: hz(midi), at: t + i * gap, length, type, gain }))

const SOUNDS = {
  click: (t) => {
    tone(sfxBus, { freq: 520, to: 780, at: t, length: 0.06, gain: 0.16 })
    tone(sfxBus, { freq: 1560, at: t + 0.012, length: 0.035, gain: 0.05 })
  },
  open: (t) => arp(t, [72, 79], 0.05, 'sine'),
  shuffle: (t) => {
    for (let i = 0; i < 18; i++) noise(t + i * 0.032, 0.045, 0.42, 2400 + (i % 3) * 500)
    tone(sfxBus, { freq: 160, to: 90, at: t + 0.6, length: 0.12, gain: 0.3 })
  },
  dealOne: (t) => {
    noise(t, 0.055, 0.5, 2600)
    tone(sfxBus, { freq: 900, to: 620, at: t, length: 0.05, gain: 0.08 })
  },
  gather: (t) => arp(t, [60, 64, 67, 72], 0.05, 'sine', 0.18),
  flippy: (t) => {
    arp(t, [76, 83, 88, 83, 88, 95], 0.085, 'square', 0.14)
    noise(t, 0.25, 0.35, 3200)
  },
  firework: (t) => {
    tone(sfxBus, { freq: 400, to: 1500, at: t, length: 0.22, gain: 0.1 })
    noise(t + 0.22, 0.45, 0.55, 1400)
  },
  // sedotan: derau berlendir yang naik, bergelegak, diakhiri "plop"
  vortex: (t) => {
    slurp(t, 2.6)
    // nada naik panjang yang menegangkan
    tone(sfxBus, { freq: 110, to: 880, at: t, length: 2.6, type: 'sawtooth', gain: 0.06 })
    for (let i = 0; i < 18; i++) tone(sfxBus, { freq: 600 + i * 90, at: t + i * 0.14, length: 0.09, gain: 0.07 })
  },
  // kartu langka: dentuman lalu kilau
  rare: (t) => {
    tone(sfxBus, { freq: 150, to: 34, at: t, length: 0.9, gain: 0.7 })
    noise(t, 0.5, 0.5, 220)
    arp(t + 0.12, [72, 79, 84, 91, 96, 103], 0.065, 'sine', 0.2, 0.55)
  },
  // semua tersedot ke satu titik
  implode: (t) => {
    tone(sfxBus, { freq: 1400, to: 45, at: t, length: 0.45, type: 'sawtooth', gain: 0.14 })
    noise(t + 0.3, 0.16, 0.5, 3000)
  },
  swap: (t) => {
    tone(sfxBus, { freq: 180, to: 30, at: t, length: 0.7, gain: 0.75 })
    noise(t, 0.35, 0.6, 1100)
    tone(sfxBus, { freq: 700, to: 90, at: t, length: 0.22, gain: 0.35 })
    arp(t + 0.18, [67, 74, 79, 86, 91], 0.055, 'triangle', 0.22, 0.3)
  },
  gameStart: (t) => {
    tone(sfxBus, { freq: 90, to: 45, at: t, length: 0.6, gain: 0.5 })
    arp(t + 0.05, [60, 67, 72, 79], 0.1, 'triangle', 0.18, 0.3)
  },
  whoosh: (t) => {
    for (let i = 0; i < 6; i++) noise(t + i * 0.03, 0.09, 0.1 + i * 0.04, 500 + i * 420)
  },
  impact: (t) => {
    tone(sfxBus, { freq: 170, to: 48, at: t + 0.12, length: 0.28, gain: 0.6 })
    noise(t + 0.12, 0.12, 0.6, 700)
  },
  lastDeal: (t) => {
    noise(t, 0.2, 0.7, 2200)
    arp(t + 0.2, [79, 86], 0.08, 'triangle', 0.25, 0.3)
    tone(sfxBus, { freq: 150, to: 60, at: t + 0.22, length: 0.25, gain: 0.45 })
  },
  reveal: (t) => {
    noise(t + 0.15, 0.09, 0.6, 1600)
    arp(t + 0.4, [72, 76, 79, 84, 88], 0.06, 'sine', 0.22, 0.5)
  },
  drumroll: (t) => {
    for (let i = 0; i < 26; i++) noise(t + i * 0.052, 0.05, 0.1 + i * 0.018, 260)
    tone(sfxBus, { freq: 130, to: 42, at: t + 1.4, length: 0.45, gain: 0.7 })
  },
  fanfare: (t) => {
    ;[[0, 67], [0.14, 67], [0.28, 67], [0.46, 72], [0.8, 76], [1.0, 79]].forEach(([at, midi], i) =>
      [0, -12].forEach((shift) => tone(sfxBus, { freq: hz(midi + shift), at: t + at, length: i === 5 ? 0.8 : 0.18, type: 'sawtooth', gain: 0.1 })),
    )
  },
  tick: (t) => tone(sfxBus, { freq: 880, at: t, length: 0.06, type: 'triangle', gain: 0.16 }),
  // roulette: ketukan kayu pendek, dan denting saat berhenti
  rollTick: (t) => {
    noise(t, 0.018, 0.18, 3200)
    tone(sfxBus, { freq: 1180, to: 900, at: t, length: 0.035, type: 'triangle', gain: 0.12 })
  },
  rollWin: (t) => {
    tone(sfxBus, { freq: 220, to: 110, at: t, length: 0.25, gain: 0.35 })
    arp(t + 0.02, [76, 83, 88, 91], 0.07, 'triangle', 0.2, 0.45)
    noise(t + 0.3, 0.12, 0.25, 6000)
  },
  // catur: ketukan kayu yang tenang
  // bidak kayu diletakkan di papan: "tok" (klik kayu + dentum rendah + gema badan papan)
  chessMove: (t) => placePiece(t, 1),
  // memakan: bidak lawan tersenggol dulu, lalu bidak sendiri diletakkan lebih mantap
  chessCapture: (t) => {
    placePiece(t, 1.25, 0.55)
    placePiece(t + 0.075, 0.92, 1.15)
  },
  chessCheck: (t) => {
    tone(sfxBus, { freq: hz(76), at: t, length: 0.22, type: 'sine', gain: 0.16 })
    tone(sfxBus, { freq: hz(71), at: t + 0.09, length: 0.3, type: 'sine', gain: 0.13 })
  },
  chessEnd: (t) => arp(t, [64, 67, 71, 76], 0.11, 'sine', 0.15, 0.6),
  tickFast: (t) => {
    tone(sfxBus, { freq: 1320, at: t, length: 0.06, type: 'square', gain: 0.09 })
    tone(sfxBus, { freq: 1320, at: t + 0.13, length: 0.06, type: 'square', gain: 0.09 })
  },
  timeup: (t) => {
    arp(t, [70, 65, 58], 0.12, 'square', 0.12, 0.2)
    tone(sfxBus, { freq: 110, to: 55, at: t + 0.36, length: 0.4, gain: 0.4 })
  },
  select: (t) => {
    noise(t, 0.025, 0.22, 4200)
    tone(sfxBus, { freq: 587, to: 880, at: t, length: 0.09, type: 'triangle', gain: 0.18 })
  },
  draw: (t) => {
    noise(t, 0.09, 0.45, 1400)
    noise(t + 0.05, 0.11, 0.35, 2800)
    tone(sfxBus, { freq: 320, to: 480, at: t + 0.04, length: 0.08, gain: 0.1 })
  },
  play: (t) => {
    noise(t, 0.07, 0.55, 2600)
    noise(t + 0.07, 0.06, 0.6, 800)
    tone(sfxBus, { freq: 190, to: 95, at: t + 0.07, length: 0.13, gain: 0.4 })
    tone(sfxBus, { freq: 720, at: t + 0.075, length: 0.05, type: 'triangle', gain: 0.07 })
  },
  deal: (t) => [0, 1, 2, 3, 4, 5].forEach((i) => noise(t + i * 0.09, 0.07, 0.5, 2200)),
  skip: (t) => arp(t, [70, 63], 0.1, 'square', 0.12),
  reverse: (t) => arp(t, [67, 72, 67, 60], 0.07),
  draw2: (t) => arp(t, [60, 55], 0.12, 'sawtooth', 0.12),
  shift: (t) => arp(t, [72, 76, 79, 84], 0.06, 'sine'),
  burst: (t) => {
    noise(t, 0.4, 0.6, 600)
    arp(t + 0.05, [60, 67, 72, 79, 84], 0.05)
  },
  turn: (t) => arp(t, [76, 83], 0.09, 'sine', 0.2, 0.2),
  call: (t) => arp(t, [79, 84, 91], 0.07, 'square', 0.12),
  caught: (t) => arp(t, [67, 61, 55], 0.09, 'sawtooth', 0.14),
  error: (t) => arp(t, [52, 50], 0.1, 'square', 0.1),
  win: (t) => arp(t, [72, 76, 79, 84, 79, 84, 88], 0.12, 'triangle', 0.25, 0.28),
  lose: (t) => arp(t, [67, 63, 60, 55], 0.2, 'sine', 0.22, 0.35),
}

function slurp(at, length) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gurgle = ctx.createGain()
  const env = ctx.createGain()
  const wobble = ctx.createOscillator()
  const depth = ctx.createGain()
  source.buffer = buffer
  filter.type = 'bandpass'
  filter.Q.value = 5
  filter.frequency.setValueAtTime(220, at)
  filter.frequency.exponentialRampToValueAtTime(2600, at + length)
  // gelegak: volume bergetar makin cepat
  gurgle.gain.value = 0.6
  depth.gain.value = 0.55
  wobble.type = 'square'
  wobble.frequency.setValueAtTime(11, at)
  wobble.frequency.linearRampToValueAtTime(34, at + length)
  wobble.connect(depth).connect(gurgle.gain)
  env.gain.setValueAtTime(0.0001, at)
  env.gain.exponentialRampToValueAtTime(2.4, at + length * 0.85)
  env.gain.exponentialRampToValueAtTime(0.0001, at + length)
  source.connect(filter).connect(gurgle).connect(env).connect(sfxBus)
  source.start(at)
  wobble.start(at)
  wobble.stop(at + length)
  tone(sfxBus, { freq: 80, to: 420, at, length, type: 'sine', gain: 0.35 })
  tone(sfxBus, { freq: 520, to: 70, at: at + length, length: 0.16, gain: 0.45 })
}

const currentList = () => playlists[state.context] ?? []
const REPEATS = 2 // tiap lagu diputar dua putaran penuh sebelum berganti
let voice = null // { gain, track, bar, step }
let preferred = null

function makeVoice(track, fadeIn) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(1, ctx.currentTime + fadeIn)
  gain.connect(musicBus)
  return { gain, track, step: 0 }
}

function fadeOut(old, seconds) {
  if (!old) return
  const now = ctx.currentTime
  old.gain.gain.cancelScheduledValues(now)
  old.gain.gain.setValueAtTime(Math.max(0.0001, old.gain.gain.value), now)
  old.gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds)
  setTimeout(() => old.gain.disconnect(), (seconds + 0.6) * 1000)
}

function hit(bus, at, kind) {
  if (kind === 'kick') return tone(bus, { freq: 140, to: 45, at, length: 0.13, gain: 0.34 })
  const length = kind === 'hat' ? 0.035 : 0.11
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const level = ctx.createGain()
  source.buffer = buffer
  filter.type = kind === 'hat' ? 'highpass' : 'bandpass'
  filter.frequency.value = kind === 'hat' ? 7000 : 1800
  level.gain.value = kind === 'hat' ? 0.09 : 0.2
  source.connect(filter).connect(level).connect(bus)
  source.start(at)
}

// pola per delapan ketukan: k = kick, s = snare, h = hat
const DRUMS = {
  pop: ['kh', 'h', 'sh', 'h', 'kh', 'kh', 'sh', 'h'],
  drive: ['kh', 'h', 'skh', 'h', 'kh', 'h', 'skh', 'kh'],
  funk: ['kh', '', 'sh', 'kh', 'h', 'kh', 's', 'h'],
  soft: ['k', '', 'h', '', '', '', 'h', ''],
}

function playStep(v, at) {
  const { track, gain: out } = v
  const eighth = 30 / track.bpm
  const part = track.parts[track.form[Math.floor(v.step / 32) % track.form.length]]
  const beat = v.step % 8
  const chord = part.chords[Math.floor(v.step / 8) % part.chords.length]
  const late = beat % 2 ? eighth * track.swing : 0
  if (beat === 0) chord.forEach((n) => tone(out, { freq: hz(track.root + n), at, length: eighth * 7.5, type: 'triangle', gain: 0.045 }))
  if (beat % 2 === 0) tone(out, { freq: hz(track.root - 24 + chord[beat % 4 === 0 ? 0 : 2]), at, length: eighth * 1.6, type: 'triangle', gain: 0.2 })
  const note = part.melody[v.step % part.melody.length]
  if (note != null) {
    const bright = track.lead === 'square' || track.lead === 'sawtooth'
    tone(out, { freq: hz(track.root + note), at: at + late, length: eighth * 1.5, type: track.lead, gain: bright ? 0.045 : 0.13 })
    tone(out, { freq: hz(track.root + note + 12), at: at + late, length: eighth * 0.9, gain: 0.025 })
  }
  for (const letter of DRUMS[track.drums][beat]) hit(out, at + late, { k: 'kick', s: 'snare', h: 'hat' }[letter])
}

function scheduleMusic() {
  if (!voice) return
  while (nextTime < ctx.currentTime + 0.25) {
    const total = voice.track.form.length * 32 * REPEATS
    if (voice.step >= total && currentList().length > 1) {
      // lagu habis: pindah ke berikutnya, saling memudar
      fadeOut(voice, 1.6)
      const index = (state.trackIndex + 1) % currentList().length
      voice = makeVoice(currentList()[index], 1.6)
      setState({ trackIndex: index })
    }
    playStep(voice, nextTime)
    nextTime += 30 / voice.track.bpm
    voice.step += 1
  }
}

function startLoop() {
  clearInterval(timer)
  ensureContext()
  const track = currentList()[state.trackIndex]
  fadeOut(voice, 0.5)
  voice = track ? makeVoice(track, 0.6) : null
  nextTime = ctx.currentTime + 0.05
  scheduleMusic()
  timer = setInterval(scheduleMusic, 60)
}

export const audioManager = {
  // Browser baru mengizinkan suara setelah ada klik/tombol; mulai pada kesempatan pertama.
  autoStart() {
    const events = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']
    const begin = () => {
      events.forEach((type) => window.removeEventListener(type, begin, true))
      if (!state.musicOn || state.playing) return
      startLoop()
      setState({ playing: true })
    }
    events.forEach((type) => window.addEventListener(type, begin, true))
    // bila browser sudah mengizinkan (pernah dikunjungi), langsung bunyi
    if (state.musicOn && navigator.userActivation?.hasBeenActive) begin()
    return () => events.forEach((type) => window.removeEventListener(type, begin, true))
  },
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getSnapshot: () => state,

  sfx(name) {
    if (!state.sfx || state.muted || !SOUNDS[name]) return
    // cegah suara yang sama bertumpuk
    const now = performance.now()
    if (now - (lastPlayed.get(name) ?? 0) < (name === 'rollTick' ? 30 : 70)) return
    lastPlayed.set(name, now)
    SOUNDS[name](ensureContext().currentTime)
  },

  // jalur untuk suara karakter: tetap mengikuti volume efek dan tombol bisu
  voiceOutput() {
    if (!state.sfx || state.muted) return null
    return { ctx: ensureContext(), bus: sfxBus }
  },
  // musik kemenangan sementara; kembali ke lagu semula sesudahnya
  celebrate(on) {
    if (on && state.context !== 'victory') {
      before = { context: state.context, trackIndex: state.trackIndex }
      setState({ context: 'victory', trackIndex: 0 })
    } else if (!on && before) {
      setState(before)
      before = null
    } else return
    if (state.playing) startLoop()
  },
  duck(seconds) {
    if (!ctx || state.muted) return
    const level = state.musicVolume * 0.5
    const now = ctx.currentTime
    musicBus.gain.cancelScheduledValues(now)
    musicBus.gain.setValueAtTime(level, now)
    musicBus.gain.linearRampToValueAtTime(level * 0.15, now + 0.15)
    musicBus.gain.setValueAtTime(level * 0.15, now + seconds)
    musicBus.gain.linearRampToValueAtTime(level, now + seconds + 0.6)
  },
  play() {
    startLoop()
    setState({ playing: true, muted: false, musicOn: true })
  },
  pause() {
    clearInterval(timer)
    fadeOut(voice, 0.3)
    voice = null
    setState({ playing: false, musicOn: false })
  },
  skip(direction) {
    const length = currentList().length
    if (!length) return
    setState({ trackIndex: (state.trackIndex + direction + length) % length })
    if (state.playing) startLoop()
  },
  setContext(context) {
    if (context === state.context || !playlists[context]) return
    setState({ context, trackIndex: context === 'cards' ? Math.max(0, playlists[context].findIndex((t) => t.title === preferred)) : 0 })
    if (state.playing) startLoop()
  },
  // lagu yang diminta arena; dipakai juga bila konteks baru dipasang setelahnya
  prefer(title) {
    preferred = title
    const index = currentList().findIndex((t) => t.title === title)
    if (index < 0 || index === state.trackIndex) return
    setState({ trackIndex: index })
    if (state.playing) startLoop()
  },
  pick(index) {
    if (!currentList()[index]) return
    setState({ trackIndex: index })
    if (state.playing) startLoop()
    else this.play()
  },
  set(patch) {
    setState(patch)
  },
}
