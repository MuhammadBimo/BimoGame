// Alat sintesis untuk audio VOIDBOUND. Semua suara DIBUAT dari kode ini (tidak ada berkas audio, sampel, atau
// musik pihak lain). Dirender sekali dengan OfflineAudioContext menjadi AudioBuffer, lalu diputar berulang:
// saat bermain biayanya hanya satu BufferSource per suara.

export const SR = 32000

const noiseCache = new WeakMap()
function noiseBuffer(ctx) {
  let buffer = noiseCache.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let seed = 20261209
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647
      data[i] = (seed / 2147483647) * 2 - 1
    }
    noiseCache.set(ctx, buffer)
  }
  return buffer
}

function envelope(ctx, out, t, dur, gain, a, hold) {
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + a)
  if (hold) g.gain.setValueAtTime(gain, t + Math.max(a, dur * hold))
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  g.connect(out)
  return g
}

const sweep = (param, from, to, t, dur) => {
  param.setValueAtTime(from, t)
  if (to) param.exponentialRampToValueAtTime(Math.max(1, to), t + dur)
}

// Penyusun lagu mencatat nada dulu (`out.notes`), lalu merendernya per potongan: lihat music.js.
const record = (out, play, options) => {
  out.notes?.push({ play, options, bus: out.bus })
  return Boolean(out.notes)
}

/** Nada: type, f → f2, mulai t, lama dur, attack a, filter lowpass lp → lp2, vibrato. */
export function tone(ctx, out, options) {
  if (record(out, tone, options)) return
  const { type = 'sine', f, f2, t = 0, dur = 0.2, gain = 0.5, a = 0.006, hold = 0, detune = 0, lp, lp2, q = 0.7, vib = 0, vibRate = 5 } = options
  const osc = ctx.createOscillator()
  osc.type = type
  sweep(osc.frequency, f, f2, t, dur)
  osc.detune.value = detune
  if (vib) {
    const lfo = ctx.createOscillator()
    const depth = ctx.createGain()
    lfo.frequency.value = vibRate
    depth.gain.value = vib
    lfo.connect(depth).connect(osc.detune)
    lfo.start(t)
    lfo.stop(t + dur)
  }
  const env = envelope(ctx, out, t, dur, gain, a, hold)
  if (lp) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = q
    sweep(filter.frequency, lp, lp2, t, dur)
    osc.connect(filter).connect(env)
  } else osc.connect(env)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

/** Desis tersaring: kind = 'lowpass' | 'bandpass' | 'highpass', f → f2. */
export function noise(ctx, out, options) {
  if (record(out, noise, options)) return
  const { t = 0, dur = 0.2, gain = 0.5, a = 0.004, hold = 0, kind = 'lowpass', f = 1200, f2, q = 0.8 } = options
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  src.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = kind
  filter.Q.value = q
  sweep(filter.frequency, f, f2, t, dur)
  src.connect(filter).connect(envelope(ctx, out, t, dur, gain, a, hold))
  src.start(t, (t * 7.31) % 1.5)
  src.stop(t + dur + 0.02)
}

/** Lonceng/kristal FM. */
export function bell(ctx, out, options) {
  if (record(out, bell, options)) return
  const { f, ratio = 2.76, index = 3, t = 0, dur = 0.8, gain = 0.3, a = 0.002 } = options
  const car = ctx.createOscillator()
  const mod = ctx.createOscillator()
  const depth = ctx.createGain()
  car.frequency.value = f
  mod.frequency.value = f * ratio
  depth.gain.setValueAtTime(f * index, t)
  depth.gain.exponentialRampToValueAtTime(f * 0.05, t + dur * 0.8)
  mod.connect(depth).connect(car.frequency)
  car.connect(envelope(ctx, out, t, dur, gain, a, 0))
  car.start(t)
  mod.start(t)
  car.stop(t + dur + 0.02)
  mod.stop(t + dur + 0.02)
}

/** Ruang gema buatan; mengembalikan node masukan. */
export function reverb(ctx, out, { seconds = 1.6, decay = 3, wet = 0.5 } = {}) {
  const length = Math.floor(ctx.sampleRate * seconds)
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
  let seed = 777
  for (let c = 0; c < 2; c++) {
    const data = impulse.getChannelData(c)
    for (let i = 0; i < length; i++) {
      seed = (seed * 48271) % 2147483647
      data[i] = ((seed / 2147483647) * 2 - 1) * Math.pow(1 - i / length, decay)
    }
  }
  const input = ctx.createGain()
  const conv = ctx.createConvolver()
  conv.buffer = impulse
  const level = ctx.createGain()
  level.gain.value = wet
  input.connect(out)
  input.connect(conv).connect(level).connect(out)
  return input
}

/** Skala puncak buffer ke `peak` (semua suara jadi sebanding sebelum diatur volumenya). */
export function normalize(buffer, peak) {
  let max = 0
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < data.length; i++) max = Math.max(max, Math.abs(data[i]))
  }
  if (max < 1e-4) return buffer
  const k = peak / max
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < data.length; i++) data[i] *= k
  }
  return buffer
}

export const midi = (n) => 440 * Math.pow(2, (n - 69) / 12)
