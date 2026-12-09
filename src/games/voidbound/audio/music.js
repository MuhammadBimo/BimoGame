// Musik VOIDBOUND: empat lagu orisinal yang disusun di sini (nada demi nada), dirender sekali menjadi loop.
//   menu  kuil sunyi & misterius (D minor, lambat)      game  aksi supernatural berdenyut (E, 112 bpm)
//   boss  pertarungan Warden, lebih cepat & berat (C#)  over  gelap dan sendu
import { bell, midi, noise, SR, tone } from './synth'

// pad: tumpukan gergaji sedikit sumbang di balik filter
function pad(ctx, out, notes, t, dur, { gain = 0.07, lp = 900, a = 1.2 } = {}) {
  for (const n of notes) {
    for (const detune of [-9, 8]) tone(ctx, out, { type: 'sawtooth', f: midi(n), t, dur: dur + 0.9, a, hold: 0.7, detune, lp, gain })
  }
}
// "paduan suara": segitiga bergetar dua oktaf
function choir(ctx, out, notes, t, dur, gain = 0.06) {
  for (const n of notes) {
    tone(ctx, out, { type: 'triangle', f: midi(n), t, dur: dur + 0.5, a: dur * 0.35, hold: 0.65, vib: 14, vibRate: 5.2, gain })
    tone(ctx, out, { f: midi(n + 12), t, dur: dur + 0.5, a: dur * 0.45, hold: 0.6, vib: 18, vibRate: 5.6, gain: gain * 0.45 })
  }
}
const bass = (ctx, out, n, t, dur, gain = 0.3, lp = 520) => {
  tone(ctx, out, { type: 'sawtooth', f: midi(n), t, dur, lp: lp * 2.2, lp2: lp * 0.5, q: 3, gain: gain * 0.55 })
  tone(ctx, out, { f: midi(n - 12), t, dur, gain })
}
const kick = (ctx, out, t, gain = 0.7) => {
  tone(ctx, out, { f: 130, f2: 40, t, dur: 0.28, gain })
  noise(ctx, out, { t, dur: 0.03, f: 1800, gain: gain * 0.25 })
}
const taiko = (ctx, out, t, f = 90, gain = 0.5) => {
  tone(ctx, out, { f: f * 1.7, f2: f * 0.6, t, dur: 0.42, gain })
  noise(ctx, out, { t, dur: 0.18, f: 900, f2: 150, gain: gain * 0.4 })
}
const snare = (ctx, out, t, gain = 0.28) => {
  noise(ctx, out, { t, dur: 0.22, kind: 'bandpass', f: 1900, q: 0.7, gain })
  tone(ctx, out, { type: 'triangle', f: 210, f2: 120, t, dur: 0.12, gain: gain * 0.7 })
}
const hat = (ctx, out, t, gain = 0.07) => noise(ctx, out, { t, dur: 0.045, kind: 'highpass', f: 7000, gain })

function menu(ctx, dry, wet, length) {
  const bar = length / 8
  const chords = [[50, 57, 62, 65], [46, 53, 58, 62], [43, 55, 58, 62], [45, 52, 57, 61], [50, 57, 62, 65], [41, 53, 57, 60], [43, 50, 55, 58], [45, 52, 57, 64]]
  const melody = [[74, 0.5], [77, 2.4], [null], [69, 1.2], [72, 2.8], [null], [70, 0.8], [69, 2.6], [74, 0.5], [81, 2], [null], [77, 1.4], [74, 2.6], [null], [73, 0.6], [76, 2.2]]
  chords.forEach((chord, i) => {
    const t = i * bar
    pad(ctx, wet, chord.slice(1), t, bar, { gain: 0.035, lp: 700 })
    choir(ctx, wet, [chord[2] + 12], t, bar, 0.035)
    tone(ctx, dry, { f: midi(chord[0] - 12), t, dur: bar + 0.6, a: 0.8, hold: 0.7, gain: 0.22 })
    taiko(ctx, wet, t, 52, 0.16)
    for (const [n, at] of melody.slice(i * 2, i * 2 + 2)) if (n) bell(ctx, wet, { f: midi(n), ratio: 2.76, index: 1.2, t: t + at, dur: 2.6, gain: 0.09 })
  })
  // angin kuil
  for (let i = 0; i < 4; i++) noise(ctx, wet, { t: i * bar * 2, dur: bar * 2, a: bar, kind: 'bandpass', f: 320, f2: 760, q: 3, gain: 0.05 })
}

function game(ctx, dry, wet, length) {
  const bars = 16
  const bar = length / bars
  const step = bar / 16
  const roots = [40, 40, 36, 38, 40, 40, 43, 35, 40, 40, 36, 38, 45, 43, 36, 35]
  const riff = [0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 13, 12, 0, 7, 3, 5]
  const arp = [0, 7, 12, 15, 19, 15, 12, 7]
  for (let b = 0; b < bars; b++) {
    const t = b * bar
    const root = roots[b]
    const full = b >= 4
    pad(ctx, wet, [root + 12, root + 19, root + (b % 4 === 3 ? 28 : 27)], t, bar, { gain: 0.022, lp: 1100, a: 0.25 })
    for (let s = 0; s < 16; s += 2) bass(ctx, dry, root + riff[s] + (s === 14 && b % 2 ? 1 : 0), t + s * step, step * 1.7, s % 4 === 0 ? 0.24 : 0.16)
    for (let s = 0; s < 16; s++) {
      if (full && (s === 0 || s === 6 || s === 8)) kick(ctx, dry, t + s * step, s === 6 ? 0.34 : 0.5)
      if (full && (s === 4 || s === 12)) snare(ctx, wet, t + s * step, 0.17)
      if (s % 2 === 0) hat(ctx, dry, t + s * step, s % 4 === 2 ? 0.07 : 0.035)
      if (b >= 8 && s % 2 === 1) hat(ctx, dry, t + s * step, 0.025)
      if (b % 8 >= 4 || b >= 12) tone(ctx, wet, { type: 'square', f: midi(root + 24 + arp[s % 8]), t: t + s * step, dur: step * 1.4, lp: 2400, lp2: 700, gain: 0.032 })
    }
    if (!full) taiko(ctx, wet, t, 70, 0.3)
    if (b % 4 === 3) [10, 12, 13, 14, 15].forEach((s, i) => taiko(ctx, wet, t + s * step, 95 - i * 9, 0.22 + i * 0.04))
  }
  // melodi pendek di paruh kedua
  const lead = [[8, 64], [8.75, 67], [9.5, 71], [10, 72], [11, 71], [12, 76], [12.75, 74], [13.5, 71], [14, 72], [15, 71]]
  for (const [at, n] of lead) tone(ctx, wet, { type: 'triangle', f: midi(n), t: at * bar, dur: bar * 0.75, a: 0.04, hold: 0.4, vib: 18, gain: 0.09 })
}

function boss(ctx, dry, wet, length) {
  const bars = 16
  const bar = length / bars
  const step = bar / 16
  const roots = [37, 37, 38, 37, 37, 37, 44, 43, 37, 37, 38, 37, 33, 35, 36, 36]
  const ost = [0, 12, 0, 1, 0, 12, 0, 3, 0, 12, 0, 1, 0, 8, 7, 6]
  for (let b = 0; b < bars; b++) {
    const t = b * bar
    const root = roots[b]
    for (let s = 0; s < 16; s++) {
      bass(ctx, dry, root + ost[s], t + s * step, step * 0.95, s % 4 === 0 ? 0.2 : 0.12, 700)
      if (s % 4 === 0 || s === 14) kick(ctx, dry, t + s * step, s === 14 ? 0.35 : 0.55)
      if (s === 4 || s === 12) snare(ctx, wet, t + s * step, 0.24)
      hat(ctx, dry, t + s * step, s % 2 ? 0.03 : 0.065)
      if (b % 2 === 1 && s >= 12) taiko(ctx, wet, t + s * step, 130 - (s - 12) * 18, 0.22)
    }
    // tiupan "brass" berat
    for (const at of b % 4 === 3 ? [0, 6, 10, 13] : [0, 10]) {
      for (const n of [root + 12, root + 19, root + 24]) tone(ctx, wet, { type: 'sawtooth', f: midi(n), t: t + at * step, dur: step * 3.4, a: 0.025, hold: 0.45, lp: 2400, lp2: 600, detune: n % 2 ? 7 : -7, gain: 0.05 })
    }
    if (b >= 4) choir(ctx, wet, b >= 12 ? [root + 27, root + 31, root + 36] : [root + 24, root + 31], t, bar, 0.04)
    if (b % 4 === 0) noise(ctx, wet, { t, dur: 1.2, kind: 'highpass', f: 5000, gain: 0.1 })
  }
  const lead = [[8, 73], [9, 74], [10, 73], [10.5, 76], [11, 74], [12, 80], [13, 79], [14, 76], [15, 77]]
  for (const [at, n] of lead) {
    for (const detune of [-8, 8]) tone(ctx, wet, { type: 'sawtooth', f: midi(n), t: at * bar, dur: bar * 0.9, a: 0.05, hold: 0.55, detune, lp: 2800, vib: 22, gain: 0.04 })
  }
}

function over(ctx, dry, wet, length) {
  const bar = length / 8
  const chords = [[50, 57, 62, 65], [48, 55, 60, 63], [46, 53, 58, 62], [45, 52, 57, 61], [43, 55, 58, 62], [41, 53, 57, 60], [46, 53, 58, 62], [45, 52, 57, 61]]
  const cello = [69, 67, 65, 64, 62, 60, 62, 61]
  chords.forEach((chord, i) => {
    const t = i * bar
    pad(ctx, wet, chord.slice(1), t, bar, { gain: 0.03, lp: 620, a: 1.4 })
    tone(ctx, dry, { f: midi(chord[0] - 12), t, dur: bar + 0.5, a: 1, hold: 0.7, gain: 0.18 })
    tone(ctx, wet, { type: 'sawtooth', f: midi(cello[i]), t: t + 0.3, dur: bar * 0.95, a: 0.5, hold: 0.55, lp: 1300, vib: 26, vibRate: 5, gain: 0.075 })
    for (const [k, n] of [chord[3] + 12, chord[2] + 12].entries()) bell(ctx, wet, { f: midi(n), ratio: 2, index: 1, t: t + 1.2 + k * 1.1, dur: 2.4, gain: 0.07 })
  })
}

export const MUSIC = {
  menu: { length: 32, compose: menu, rev: { seconds: 3.2, decay: 2.4, wet: 0.7 }, level: 0.5 },
  game: { length: (60 / 112) * 4 * 16, compose: game, rev: { seconds: 1.6, decay: 3, wet: 0.35 }, level: 0.6 },
  boss: { length: (60 / 140) * 4 * 16, compose: boss, rev: { seconds: 1.8, decay: 3, wet: 0.35 }, level: 0.66 },
  over: { length: 36, compose: over, rev: { seconds: 3.4, decay: 2.2, wet: 0.75 }, level: 0.5 },
}

// Satu OfflineAudioContext berisi ribuan nada merender sangat lambat (9–24 detik per lagu di Ryzen 3). Jadi:
// nada dirender per potongan pendek, beberapa sekaligus (kanal 0 = kering, kanal 1 = bergema), dijumlahkan,
// lalu gema dikenakan dengan filter ringan di bawah (ConvolverNode untuk lagu utuh juga makan ±3 detik).
const CHUNK = 2 // detik
const TAIL = 3 // detik ekstra untuk ekor gema, dilipat ke awal loop
const PARALLEL = 4

// gema Schroeder: 4 comb + 2 allpass per kanal (kiri/kanan beda panjang tunda supaya melebar)
const breathe = () => new Promise((resolve) => setTimeout(resolve, 0)) // beri napas ke thread utama

async function addReverb(input, out, { seconds, wet }, spread) {
  const n = input.length
  const sum = new Float32Array(n)
  for (const base of [0.0297, 0.0371, 0.0411, 0.0437]) {
    const size = Math.round((base + spread) * SR)
    const feedback = Math.pow(10, (-3 * size) / (SR * seconds))
    const line = new Float32Array(size)
    let low = 0
    for (let i = 0, k = 0; i < n; i++, k = k + 1 === size ? 0 : k + 1) {
      const y = line[k]
      low = y * 0.6 + low * 0.4
      line[k] = input[i] + low * feedback
      sum[i] += y
    }
    await breathe()
  }
  for (const base of [0.005, 0.0017]) {
    const size = Math.round((base + spread / 4) * SR)
    const line = new Float32Array(size)
    for (let i = 0, k = 0; i < n; i++, k = k + 1 === size ? 0 : k + 1) {
      const y = line[k]
      const x = sum[i]
      line[k] = x + y * 0.5
      sum[i] = y - x * 0.5
    }
    await breathe()
  }
  for (let i = 0; i < n; i++) out[i] += sum[i] * wet * 0.22
}

export async function renderTrack(id, Offline) {
  const track = MUSIC[id]
  const loop = Math.round(SR * track.length)
  const total = loop + SR * TAIL
  const notes = []
  track.compose(null, { notes, bus: 0 }, { notes, bus: 1 }, track.length)

  const chunks = new Map() // nomor potongan → nada yang mulai di dalamnya
  for (const note of notes) {
    const i = Math.floor((note.options.t ?? 0) / CHUNK)
    if (!chunks.has(i)) chunks.set(i, [])
    chunks.get(i).push(note)
  }
  const buses = [new Float32Array(total), new Float32Array(total)]
  const queue = [...chunks]
  async function worker() {
    while (queue.length) {
      const [i, list] = queue.pop()
      const from = i * CHUNK
      const end = Math.max(...list.map((n) => (n.options.t ?? 0) + (n.options.dur ?? 1))) + 0.05
      const off = new Offline(2, Math.ceil(SR * (end - from)), SR)
      const merge = off.createChannelMerger(2)
      merge.connect(off.destination)
      const inputs = [0, 1].map((channel) => {
        const gain = off.createGain()
        gain.channelCount = 1
        gain.channelCountMode = 'explicit'
        gain.connect(merge, 0, channel)
        return gain
      })
      for (let k = 0; k < list.length; k++) {
        const n = list[k]
        n.play(off, inputs[n.bus], { ...n.options, t: (n.options.t ?? 0) - from })
        if (k % 12 === 11) await breathe()
      }
      const part = await off.startRendering()
      const at = Math.round(SR * from)
      for (let c = 0; c < 2; c++) {
        const data = part.getChannelData(c)
        const length = Math.min(data.length, total - at)
        for (let s = 0; s < length; s++) buses[c][at + s] += data[s]
      }
      await breathe()
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, worker))

  const [dry, wet] = buses
  const out = new AudioBuffer({ numberOfChannels: 2, length: loop, sampleRate: SR })
  for (let c = 0; c < 2; c++) {
    const full = new Float32Array(total)
    for (let s = 0; s < total; s++) full[s] = dry[s] + wet[s]
    await breathe()
    await addReverb(wet, full, track.rev, c * 0.0013)
    const target = out.getChannelData(c)
    target.set(full.subarray(0, loop))
    for (let s = 0; s < total - loop; s++) target[s] += full[loop + s]
    await breathe()
  }
  return out
}
