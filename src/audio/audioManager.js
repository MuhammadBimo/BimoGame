// BimoGame audio: satu AudioContext untuk musik (radio) dan efek suara.
// Singleton di luar React, jadi rerender dan pindah halaman tidak mengulang musik.
// Tidak ada suara sebelum pengguna berinteraksi.
import { playlists } from './playlists'

const KEY = 'bimogame:audio'
const DEFAULTS = { musicVolume: 0.25, sfxVolume: 0.6, sfx: true, muted: false }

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
let step = 0
let nextTime = 0
const lastPlayed = new Map()

function applyVolumes() {
  if (!ctx) return
  musicBus.gain.value = state.muted ? 0 : state.musicVolume * 0.5
  sfxBus.gain.value = state.muted || !state.sfx ? 0 : state.sfxVolume
}

function setState(patch) {
  state = { ...state, ...patch }
  const { musicVolume, sfxVolume, sfx, muted } = state
  localStorage.setItem(KEY, JSON.stringify({ musicVolume, sfxVolume, sfx, muted }))
  applyVolumes()
  listeners.forEach((listener) => listener())
}

function ensureContext() {
  if (!ctx) {
    ctx = new AudioContext()
    musicBus = ctx.createGain()
    sfxBus = ctx.createGain()
    musicBus.connect(ctx.destination)
    sfxBus.connect(ctx.destination)
    applyVolumes()
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)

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
  click: (t) => tone(sfxBus, { freq: 660, to: 880, at: t, length: 0.07, gain: 0.18 }),
  open: (t) => arp(t, [72, 79], 0.05, 'sine'),
  select: (t) => tone(sfxBus, { freq: 520, to: 700, at: t, length: 0.06, type: 'triangle', gain: 0.2 }),
  draw: (t) => noise(t, 0.16, 0.7, 1800),
  play: (t) => {
    noise(t, 0.1, 0.8, 900)
    tone(sfxBus, { freq: 220, to: 120, at: t + 0.04, length: 0.1, gain: 0.35 })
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

const currentList = () => playlists[state.context] ?? []

function scheduleMusic() {
  const track = currentList()[state.trackIndex]
  if (!track) return
  const eighth = 30 / track.bpm
  while (nextTime < ctx.currentTime + 0.25) {
    const bar = Math.floor(step / 8) % track.chords.length
    const chord = track.chords[bar]
    if (step % 8 === 0) {
      chord.forEach((n) => tone(musicBus, { freq: hz(track.root + n), at: nextTime, length: eighth * 7, gain: 0.07 }))
    }
    if (step % 2 === 0) {
      tone(musicBus, { freq: hz(track.root - 24 + chord[step % 4 === 0 ? 0 : 2]), at: nextTime, length: eighth * 1.5, type: 'triangle', gain: 0.22 })
    }
    const note = track.melody[step % track.melody.length]
    if (note != null) {
      tone(musicBus, { freq: hz(track.root + note), at: nextTime, length: eighth * 1.4, type: track.lead, gain: track.lead === 'square' ? 0.05 : 0.14 })
    }
    nextTime += eighth
    step += 1
  }
}

function startLoop() {
  clearInterval(timer)
  step = 0
  nextTime = ensureContext().currentTime + 0.05
  scheduleMusic()
  timer = setInterval(scheduleMusic, 60)
}

export const audioManager = {
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getSnapshot: () => state,

  sfx(name) {
    if (!state.sfx || state.muted || !SOUNDS[name]) return
    // cegah suara yang sama bertumpuk
    const now = performance.now()
    if (now - (lastPlayed.get(name) ?? 0) < 70) return
    lastPlayed.set(name, now)
    SOUNDS[name](ensureContext().currentTime)
  },

  play() {
    startLoop()
    setState({ playing: true, muted: false })
  },
  pause() {
    clearInterval(timer)
    setState({ playing: false })
  },
  skip(direction) {
    const length = currentList().length
    if (!length) return
    setState({ trackIndex: (state.trackIndex + direction + length) % length })
    if (state.playing) startLoop()
  },
  setContext(context) {
    if (context === state.context || !playlists[context]) return
    setState({ context, trackIndex: 0 })
    if (state.playing) startLoop()
  },
  set(patch) {
    setState(patch)
  },
}
