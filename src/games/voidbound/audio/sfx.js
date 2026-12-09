// Resep efek suara VOIDBOUND. Tiap suara berlapis (badan nada + desis + kilau) supaya tidak terdengar generik.
// d = lama (detik), n = jumlah variasi (v = 0..n-1 menggeser nada/waktu), level = puncak, voices = maksimum
// serentak, gap = jeda minimum antar-pemutaran (detik), p = prioritas (tinggi tidak digusur),
// ui = tetap berbunyi saat permainan pause, rev = gema.
import { bell, midi, noise, tone } from './synth'

const k = (v) => 1 + (v - 1) * 0.07 // variasi nada

export const SFX = {
  // ---------- antarmuka
  click: { d: 0.16, n: 2, level: 0.32, ui: true, voices: 3, gap: 0.04, p: 2, make: (c, o, v) => {
    bell(c, o, { f: 880 * k(v), ratio: 1.5, index: 1.2, dur: 0.14, gain: 0.5 })
    noise(c, o, { dur: 0.04, kind: 'highpass', f: 4000, gain: 0.25 })
  } },
  select: { d: 1.1, level: 0.5, ui: true, voices: 1, gap: 0.2, p: 3, rev: 0.5, make: (c, o) => {
    ;[62, 69, 74, 81].forEach((n, i) => bell(c, o, { f: midi(n), ratio: 2, index: 1.4, t: i * 0.07, dur: 0.7, gain: 0.35 }))
    tone(c, o, { type: 'triangle', f: midi(38), dur: 0.7, gain: 0.5 })
    noise(c, o, { dur: 0.6, a: 0.25, kind: 'bandpass', f: 500, f2: 3600, gain: 0.2 })
  } },
  pause: { d: 0.5, level: 0.38, ui: true, voices: 1, gap: 0.2, p: 3, rev: 0.3, make: (c, o) => {
    tone(c, o, { f: 620, f2: 240, dur: 0.35, gain: 0.5 })
    tone(c, o, { type: 'triangle', f: 310, f2: 120, dur: 0.45, gain: 0.35 })
  } },
  resume: { d: 0.45, level: 0.38, ui: true, voices: 1, gap: 0.2, p: 3, rev: 0.3, make: (c, o) => {
    tone(c, o, { f: 260, f2: 780, dur: 0.3, gain: 0.5 })
    noise(c, o, { dur: 0.3, a: 0.15, kind: 'bandpass', f: 800, f2: 3000, gain: 0.2 })
  } },
  count: { d: 0.4, level: 0.42, ui: true, voices: 2, gap: 0.2, p: 3, rev: 0.35, make: (c, o) => {
    bell(c, o, { f: midi(69), ratio: 1.41, index: 2, dur: 0.35, gain: 0.5 })
    tone(c, o, { f: midi(45), dur: 0.2, gain: 0.5 })
  } },
  go: { d: 0.9, level: 0.5, ui: true, voices: 1, gap: 0.2, p: 3, rev: 0.5, make: (c, o) => {
    ;[69, 76, 81].forEach((n) => bell(c, o, { f: midi(n), ratio: 2, index: 2, dur: 0.7, gain: 0.3 }))
    tone(c, o, { type: 'sawtooth', f: midi(33), dur: 0.6, lp: 900, gain: 0.4 })
  } },

  // ---------- intro & gerak
  portal: { d: 3.2, level: 0.62, voices: 1, gap: 2, p: 4, rev: 0.6, make: (c, o) => {
    noise(c, o, { dur: 3, a: 1.6, kind: 'bandpass', f: 180, f2: 2200, q: 2.5, gain: 0.5 })
    ;[-14, 0, 11].forEach((detune) => tone(c, o, { type: 'sawtooth', f: 55, f2: 110, detune, dur: 2.9, a: 1.2, lp: 200, lp2: 1800, q: 6, gain: 0.22 }))
    ;[74, 81, 86, 93].forEach((n, i) => bell(c, o, { f: midi(n), t: 1.4 + i * 0.28, dur: 1, gain: 0.14 }))
  } },
  land: { d: 1.4, level: 0.72, voices: 1, gap: 1, p: 4, rev: 0.55, make: (c, o) => {
    tone(c, o, { f: 140, f2: 34, dur: 0.9, gain: 1 })
    noise(c, o, { dur: 0.9, f: 2400, f2: 160, gain: 0.55 })
    bell(c, o, { f: midi(62), ratio: 3.1, index: 4, dur: 1.2, gain: 0.2 })
  } },
  float: { d: 0.5, n: 3, level: 0.1, voices: 1, gap: 0.3, p: 0, make: (c, o, v) => {
    noise(c, o, { dur: 0.45, a: 0.2, kind: 'bandpass', f: 520 * k(v), f2: 1100 * k(v), q: 3, gain: 0.7 })
    tone(c, o, { f: 300 * k(v), f2: 380 * k(v), dur: 0.4, a: 0.18, vib: 40, vibRate: 11, gain: 0.25 })
  } },
  dash: { d: 0.45, n: 3, level: 0.48, voices: 2, gap: 0.08, p: 3, rev: 0.25, make: (c, o, v) => {
    noise(c, o, { dur: 0.3, a: 0.02, kind: 'bandpass', f: 3400 * k(v), f2: 420, q: 1.4, gain: 0.8 })
    tone(c, o, { f: 720 * k(v), f2: 160, dur: 0.24, gain: 0.35 })
    bell(c, o, { f: midi(86) * k(v), t: 0.02, dur: 0.3, index: 1.5, gain: 0.12 })
  } },

  // ---------- skill Nyx
  orb: { d: 0.3, n: 4, level: 0.2, voices: 3, gap: 0.09, p: 1, make: (c, o, v) => {
    tone(c, o, { type: 'triangle', f: 520 * k(v), f2: 190 * k(v), dur: 0.2, gain: 0.55 })
    tone(c, o, { f: 1040 * k(v), f2: 600, dur: 0.12, gain: 0.2 })
    noise(c, o, { dur: 0.09, kind: 'bandpass', f: 1800 * k(v), q: 2, gain: 0.2 })
  } },
  bounce: { d: 0.22, n: 2, level: 0.18, voices: 2, gap: 0.08, p: 0, make: (c, o, v) => bell(c, o, { f: midi(79) * k(v), ratio: 1.5, index: 2, dur: 0.2, gain: 0.5 }) },
  gravity: { d: 1.4, level: 0.5, voices: 2, gap: 0.4, p: 3, rev: 0.4, make: (c, o) => {
    tone(c, o, { type: 'sawtooth', f: 62, f2: 150, dur: 1.2, a: 0.5, lp: 300, lp2: 900, q: 8, gain: 0.5 })
    tone(c, o, { f: 40, f2: 70, dur: 1.2, a: 0.4, gain: 0.7 })
    noise(c, o, { dur: 1.1, a: 0.7, kind: 'bandpass', f: 2400, f2: 300, q: 3, gain: 0.35 })
  } },
  gravityBoom: { d: 1, n: 2, level: 0.62, voices: 2, gap: 0.2, p: 3, rev: 0.45, make: (c, o, v) => {
    tone(c, o, { f: 190 * k(v), f2: 30, dur: 0.7, gain: 1 })
    noise(c, o, { dur: 0.55, f: 3200, f2: 120, gain: 0.7 })
    bell(c, o, { f: midi(50), ratio: 2.4, index: 5, dur: 0.8, gain: 0.25 })
  } },
  // Black Hole: hantaman pembuka → paduan suara naik + detak jantung makin cepat → tersedot hening (±2,9 s)
  blackhole: { d: 3.4, level: 0.92, voices: 1, gap: 1, p: 5, rev: 0.55, make: (c, o) => {
    tone(c, o, { f: 190, f2: 30, dur: 0.9, gain: 1 })
    noise(c, o, { dur: 0.5, f: 3200, f2: 120, gain: 0.6 })
    bell(c, o, { f: midi(26), ratio: 1.41, index: 9, dur: 2.2, gain: 0.5 })
    // paduan suara minor yang membengkak
    ;[50, 53, 57, 62, 65].forEach((n, i) => [-11, 12].forEach((detune) => tone(c, o, { type: 'sawtooth', f: midi(n), f2: midi(n + 2), detune, t: 0.15 + i * 0.04, dur: 2.7, a: 2.1, hold: 0.92, lp: 500, lp2: 3400, vib: 24, vibRate: 5.4, gain: 0.07 })))
    // detak jantung yang kian rapat
    ;[0.45, 0.95, 1.38, 1.74, 2.04, 2.29, 2.5, 2.67].forEach((t, i) => {
      tone(c, o, { f: 105, f2: 36, t, dur: 0.22, gain: 0.45 + i * 0.07 })
      tone(c, o, { f: 90, f2: 34, t: t + 0.11, dur: 0.18, gain: 0.25 + i * 0.04 })
    })
    // desing tersedot yang memuncak tepat sebelum ledakan
    noise(c, o, { t: 0.5, dur: 2.4, a: 2.3, hold: 0.97, kind: 'bandpass', f: 220, f2: 6800, q: 2.5, gain: 0.6 })
    tone(c, o, { f: 80, f2: 900, t: 1.6, dur: 1.3, a: 1.2, hold: 0.95, gain: 0.3, vib: 220, vibRate: 13 })
  } },
  blackholeBoom: { d: 3.6, level: 1, voices: 1, gap: 0.8, p: 5, rev: 0.65, make: (c, o) => {
    tone(c, o, { f: 320, f2: 22, dur: 2.2, gain: 1 })
    tone(c, o, { f: 55, f2: 20, dur: 3.2, a: 0.01, hold: 0.35, gain: 0.9 })
    noise(c, o, { dur: 0.18, kind: 'highpass', f: 2500, gain: 0.8 })
    noise(c, o, { dur: 2.6, f: 6500, f2: 70, gain: 0.85 })
    // gema guntur susulan
    ;[0.35, 0.72, 1.2].forEach((t, i) => noise(c, o, { t, dur: 1.1, f: 800 - i * 180, f2: 60, gain: 0.55 - i * 0.13 }))
    // akor orkestra + lonceng penutup
    ;[38, 45, 50, 53, 57].forEach((n) => [-9, 9].forEach((detune) => tone(c, o, { type: 'sawtooth', f: midi(n), detune, dur: 2.4, a: 0.02, hold: 0.3, lp: 3200, lp2: 350, gain: 0.08 })))
    ;[62, 69, 74].forEach((n, i) => bell(c, o, { f: midi(n), ratio: 2.1, index: 4, t: 0.08 + i * 0.12, dur: 2.8, gain: 0.18 }))
  } },

  // ---------- musuh
  spawn: { d: 0.45, n: 3, level: 0.14, voices: 2, gap: 0.28, p: 0, rev: 0.4, make: (c, o, v) => {
    tone(c, o, { type: 'triangle', f: 130 * k(v), f2: 330 * k(v), dur: 0.35, a: 0.2, gain: 0.5 })
    noise(c, o, { dur: 0.35, a: 0.22, kind: 'bandpass', f: 600 * k(v), q: 4, gain: 0.5 })
  } },
  elite: { d: 0.9, level: 0.42, voices: 1, gap: 0.8, p: 2, rev: 0.45, make: (c, o) => {
    tone(c, o, { type: 'sawtooth', f: 82, f2: 62, dur: 0.8, a: 0.05, lp: 700, q: 6, gain: 0.5, vib: 60, vibRate: 14 })
    bell(c, o, { f: midi(63), ratio: 1.41, index: 4, dur: 0.7, gain: 0.25 })
  } },
  hit: { d: 0.13, n: 4, level: 0.2, voices: 4, gap: 0.055, p: 0, make: (c, o, v) => {
    noise(c, o, { dur: 0.07, kind: 'bandpass', f: 1500 * k(v), q: 1.6, gain: 0.8 })
    tone(c, o, { f: 240 * k(v), f2: 90, dur: 0.08, gain: 0.5 })
  } },
  crit: { d: 0.45, n: 3, level: 0.36, voices: 3, gap: 0.09, p: 2, rev: 0.25, make: (c, o, v) => {
    bell(c, o, { f: 1320 * k(v), ratio: 1.5, index: 2.4, dur: 0.35, gain: 0.45 })
    noise(c, o, { dur: 0.09, kind: 'highpass', f: 2600, gain: 0.45 })
    tone(c, o, { type: 'square', f: 200, f2: 60, dur: 0.14, lp: 900, gain: 0.35 })
  } },
  kill: { d: 0.38, n: 4, level: 0.26, voices: 4, gap: 0.07, p: 1, rev: 0.2, make: (c, o, v) => {
    noise(c, o, { dur: 0.26, f: 2200 * k(v), f2: 180, gain: 0.65 })
    tone(c, o, { type: 'triangle', f: 330 * k(v), f2: 55, dur: 0.24, gain: 0.55 })
    bell(c, o, { f: midi(74 + v * 2), t: 0.05, index: 1, dur: 0.25, gain: 0.12 })
  } },
  shot: { d: 0.3, n: 3, level: 0.22, voices: 3, gap: 0.1, p: 1, make: (c, o, v) => {
    tone(c, o, { type: 'square', f: 880 * k(v), f2: 240, dur: 0.2, lp: 2200, gain: 0.4 })
    tone(c, o, { f: 440 * k(v), f2: 140, dur: 0.25, gain: 0.4 })
  } },

  // ---------- Nyx terkena
  hurt: { d: 0.5, n: 3, level: 0.6, voices: 2, gap: 0.2, p: 4, rev: 0.2, make: (c, o, v) => {
    tone(c, o, { type: 'sawtooth', f: 300 * k(v), f2: 80, dur: 0.3, lp: 1300, gain: 0.55 })
    noise(c, o, { dur: 0.16, f: 1100, gain: 0.6 })
    tone(c, o, { f: 90, f2: 45, dur: 0.35, gain: 0.7 })
  } },
  death: { d: 2.6, level: 0.72, voices: 1, gap: 2, p: 5, rev: 0.7, make: (c, o) => {
    ;[74, 70, 65, 58, 50].forEach((n, i) => bell(c, o, { f: midi(n), ratio: 2, index: 1.8, t: i * 0.24, dur: 1.4, gain: 0.32 }))
    tone(c, o, { type: 'triangle', f: 220, f2: 33, dur: 2.2, a: 0.05, gain: 0.6, vib: 50, vibRate: 7 })
    noise(c, o, { dur: 2, a: 0.1, f: 1800, f2: 80, gain: 0.35 })
  } },

  // ---------- progres & loot
  pickup: { d: 0.18, n: 5, level: 0.13, voices: 3, gap: 0.05, p: 0, make: (c, o, v) => bell(c, o, { f: midi(81 + v * 2), ratio: 3, index: 0.8, dur: 0.16, gain: 0.5 }) },
  item: { d: 0.5, level: 0.4, voices: 2, gap: 0.1, p: 2, rev: 0.3, make: (c, o) => [72, 79, 84].forEach((n, i) => bell(c, o, { f: midi(n), ratio: 2, index: 1, t: i * 0.05, dur: 0.35, gain: 0.35 })) },
  heal: { d: 0.8, level: 0.3, voices: 1, gap: 0.5, p: 1, rev: 0.4, make: (c, o) => {
    ;[67, 71, 74, 79].forEach((n, i) => tone(c, o, { f: midi(n), t: i * 0.07, dur: 0.5, a: 0.04, gain: 0.3 }))
  } },
  level: { d: 1.5, level: 0.52, voices: 1, gap: 0.5, p: 4, rev: 0.5, make: (c, o) => {
    ;[62, 66, 69, 74, 78].forEach((n, i) => bell(c, o, { f: midi(n), ratio: 2, index: 1.2, t: i * 0.085, dur: 0.9, gain: 0.32 }))
    tone(c, o, { type: 'sawtooth', f: midi(50), dur: 1.1, a: 0.2, lp: 500, lp2: 2600, gain: 0.3 })
    noise(c, o, { dur: 0.9, a: 0.5, kind: 'highpass', f: 3500, gain: 0.12 })
  } },
  upgrade: { d: 0.8, n: 3, level: 0.46, ui: true, voices: 1, gap: 0.15, p: 3, rev: 0.45, make: (c, o, v) => {
    ;[69, 76, 81].forEach((n, i) => bell(c, o, { f: midi(n + v * 2), ratio: 2, index: 2, t: i * 0.05, dur: 0.55, gain: 0.34 }))
    noise(c, o, { dur: 0.35, a: 0.2, kind: 'bandpass', f: 900, f2: 4200, gain: 0.25 })
  } },
  evolve: { d: 2.2, level: 0.62, voices: 1, gap: 1, p: 5, rev: 0.6, make: (c, o) => {
    ;[50, 57, 62, 65, 69, 74].forEach((n, i) => bell(c, o, { f: midi(n), ratio: 1.5, index: 2.5, t: i * 0.1, dur: 1.5, gain: 0.25 }))
    noise(c, o, { dur: 1.2, a: 1, kind: 'bandpass', f: 300, f2: 5000, q: 2, gain: 0.35 })
    tone(c, o, { f: 130, f2: 40, t: 0.7, dur: 1.2, gain: 0.7 })
  } },
  drop: { d: 0.5, n: 2, level: 0.26, voices: 2, gap: 0.25, p: 1, rev: 0.35, make: (c, o, v) => {
    bell(c, o, { f: midi(76 + v * 3), ratio: 3.4, index: 2, dur: 0.4, gain: 0.4 })
    tone(c, o, { f: 180, f2: 90, dur: 0.15, gain: 0.35 })
  } },
  chestSpawn: { d: 1.4, level: 0.4, voices: 1, gap: 0.5, p: 2, rev: 0.6, make: (c, o) => {
    ;[69, 74, 81].forEach((n, i) => bell(c, o, { f: midi(n), ratio: 2.76, index: 1.5, t: i * 0.16, dur: 0.9, gain: 0.3 }))
    tone(c, o, { f: 70, dur: 0.5, gain: 0.45 })
  } },
  chestOpen: { d: 1.6, level: 0.55, voices: 1, gap: 0.4, p: 4, rev: 0.5, make: (c, o) => {
    noise(c, o, { dur: 0.22, kind: 'bandpass', f: 420, q: 5, gain: 0.9 })
    noise(c, o, { t: 0.14, dur: 0.18, kind: 'bandpass', f: 640, q: 6, gain: 0.7 })
    tone(c, o, { f: 100, f2: 48, t: 0.3, dur: 0.5, gain: 0.7 })
    ;[62, 69, 74, 78, 86].forEach((n, i) => bell(c, o, { f: midi(n), ratio: 2, index: 1.5, t: 0.38 + i * 0.07, dur: 0.9, gain: 0.26 }))
  } },
  equip: { d: 0.9, level: 0.44, voices: 2, gap: 0.2, p: 3, rev: 0.4, make: (c, o) => {
    noise(c, o, { dur: 0.08, kind: 'highpass', f: 1800, gain: 0.6 })
    bell(c, o, { f: midi(57), ratio: 3.5, index: 3, dur: 0.5, gain: 0.45 })
    bell(c, o, { f: midi(76), ratio: 2, index: 1, t: 0.09, dur: 0.6, gain: 0.3 })
  } },
  synergy: { d: 2, level: 0.6, voices: 1, gap: 0.8, p: 4, rev: 0.65, make: (c, o) => {
    ;[50, 57, 64, 69, 76].forEach((n, i) => tone(c, o, { type: 'sawtooth', f: midi(n), t: i * 0.06, dur: 1.5, a: 0.25, lp: 600, lp2: 3200, detune: i * 4 - 8, gain: 0.18 }))
    bell(c, o, { f: midi(88), t: 0.35, dur: 1.4, gain: 0.25 })
  } },
  curse: { d: 2, level: 0.6, voices: 1, gap: 1, p: 4, rev: 0.6, make: (c, o) => {
    ;[44, 45, 50.5].forEach((n) => tone(c, o, { type: 'sawtooth', f: midi(n), f2: midi(n - 3), dur: 1.8, a: 0.1, lp: 1500, lp2: 200, q: 5, gain: 0.25, vib: 80, vibRate: 9 }))
    bell(c, o, { f: midi(37), ratio: 1.41, index: 6, dur: 1.7, gain: 0.35 })
  } },
  reflect: { d: 0.6, level: 0.4, voices: 2, gap: 0.2, p: 2, rev: 0.4, make: (c, o) => {
    bell(c, o, { f: midi(84), ratio: 1.41, index: 5, dur: 0.5, gain: 0.35 })
    noise(c, o, { dur: 0.25, kind: 'bandpass', f: 3000, f2: 800, gain: 0.45 })
  } },
  veil: { d: 0.5, n: 2, level: 0.34, voices: 2, gap: 0.15, p: 2, rev: 0.3, make: (c, o, v) => {
    noise(c, o, { dur: 0.4, f: 2600 * k(v), f2: 200, gain: 0.7 })
    tone(c, o, { f: 160 * k(v), f2: 55, dur: 0.35, gain: 0.6 })
  } },
  horizon: { d: 0.6, n: 2, level: 0.34, voices: 2, gap: 0.14, p: 2, rev: 0.3, make: (c, o, v) => {
    tone(c, o, { f: 300 * k(v), f2: 40, dur: 0.45, gain: 0.8 })
    noise(c, o, { dur: 0.35, kind: 'bandpass', f: 900, f2: 150, gain: 0.55 })
  } },

  // ---------- Abyssal Warden
  bossWarn: { d: 2.6, level: 0.62, voices: 1, gap: 2, p: 5, rev: 0.7, make: (c, o) => {
    ;[0, 1.1].forEach((t) => {
      tone(c, o, { type: 'sawtooth', f: midi(37), t, dur: 1, a: 0.2, lp: 300, lp2: 1100, q: 4, gain: 0.5 })
      tone(c, o, { type: 'sawtooth', f: midi(43), t, dur: 1, a: 0.2, lp: 300, lp2: 900, gain: 0.3 })
    })
    tone(c, o, { f: 46, dur: 2.2, a: 0.4, gain: 0.7 })
  } },
  bossSpawn: { d: 2.8, level: 0.82, voices: 1, gap: 2, p: 5, rev: 0.7, make: (c, o) => {
    tone(c, o, { f: 120, f2: 28, dur: 1.8, gain: 1 })
    noise(c, o, { dur: 2.2, a: 0.05, f: 900, f2: 90, gain: 0.7 })
    ;[-30, 0, 26].forEach((detune) => tone(c, o, { type: 'sawtooth', f: 73, f2: 55, detune, t: 0.4, dur: 2, a: 0.15, lp: 350, lp2: 1300, q: 7, gain: 0.28, vib: 70, vibRate: 11 }))
  } },
  slamCharge: { d: 1.25, level: 0.46, voices: 1, gap: 0.5, p: 4, rev: 0.3, make: (c, o) => {
    tone(c, o, { type: 'sawtooth', f: 55, f2: 165, dur: 1.2, a: 0.9, lp: 250, lp2: 1200, q: 5, gain: 0.55 })
    noise(c, o, { dur: 1.2, a: 1, kind: 'bandpass', f: 300, f2: 1900, gain: 0.35 })
  } },
  slam: { d: 1.4, level: 0.85, voices: 1, gap: 0.3, p: 5, rev: 0.45, make: (c, o) => {
    tone(c, o, { f: 150, f2: 26, dur: 1, gain: 1 })
    noise(c, o, { dur: 0.9, f: 1800, f2: 80, gain: 0.8 })
    noise(c, o, { t: 0.04, dur: 0.12, kind: 'highpass', f: 2500, gain: 0.35 })
  } },
  barrageCharge: { d: 0.85, level: 0.42, voices: 1, gap: 0.5, p: 4, rev: 0.35, make: (c, o) => {
    ;[0, 0.14, 0.27, 0.39, 0.5, 0.59, 0.67, 0.74].forEach((t, i) => bell(c, o, { f: midi(61 + i * 2), ratio: 1.41, index: 3, t, dur: 0.16, gain: 0.35 }))
  } },
  barrage: { d: 0.7, level: 0.6, voices: 2, gap: 0.2, p: 4, rev: 0.35, make: (c, o) => {
    noise(c, o, { dur: 0.45, kind: 'bandpass', f: 2200, f2: 400, gain: 0.7 })
    ;[-20, 0, 24].forEach((detune) => tone(c, o, { type: 'square', f: 420, f2: 90, detune, dur: 0.4, lp: 1900, gain: 0.22 }))
  } },
  explosionWarn: { d: 1.2, level: 0.4, voices: 1, gap: 0.5, p: 4, rev: 0.4, make: (c, o) => {
    ;[0, 0.3, 0.56, 0.78, 0.96].forEach((t) => bell(c, o, { f: midi(75), ratio: 1.5, index: 2, t, dur: 0.18, gain: 0.45 }))
  } },
  explode: { d: 0.85, n: 3, level: 0.55, voices: 3, gap: 0.07, p: 4, rev: 0.4, make: (c, o, v) => {
    tone(c, o, { f: 170 * k(v), f2: 36, dur: 0.55, gain: 0.9 })
    noise(c, o, { dur: 0.6, f: 3800 * k(v), f2: 160, gain: 0.7 })
  } },
  summon: { d: 1.4, level: 0.48, voices: 1, gap: 0.8, p: 4, rev: 0.65, make: (c, o) => {
    ;[49, 52, 55, 61].forEach((n, i) => tone(c, o, { type: 'triangle', f: midi(n), f2: midi(n + 7), t: i * 0.09, dur: 0.9, a: 0.3, gain: 0.3, vib: 40, vibRate: 8 }))
    noise(c, o, { dur: 1.1, a: 0.8, kind: 'bandpass', f: 700, f2: 2400, q: 4, gain: 0.35 })
  } },
  beamCharge: { d: 1.35, level: 0.5, voices: 1, gap: 0.8, p: 5, rev: 0.3, make: (c, o) => {
    tone(c, o, { type: 'sawtooth', f: 180, f2: 1250, dur: 1.3, a: 1, lp: 600, lp2: 4800, q: 8, gain: 0.35 })
    tone(c, o, { f: 90, f2: 625, dur: 1.3, a: 0.9, gain: 0.4 })
  } },
  beam: { d: 0.9, level: 0.78, voices: 1, gap: 0.4, p: 5, rev: 0.35, make: (c, o) => {
    ;[-35, -8, 12, 33].forEach((detune) => tone(c, o, { type: 'sawtooth', f: 110, detune, dur: 0.75, a: 0.01, hold: 0.6, lp: 3600, lp2: 500, gain: 0.22 }))
    noise(c, o, { dur: 0.75, hold: 0.6, kind: 'bandpass', f: 2600, q: 1, gain: 0.5 })
    tone(c, o, { f: 220, f2: 45, dur: 0.6, gain: 0.6 })
  } },
  bossHit: { d: 0.22, n: 3, level: 0.3, voices: 3, gap: 0.1, p: 1, make: (c, o, v) => {
    bell(c, o, { f: 190 * k(v), ratio: 3.3, index: 5, dur: 0.18, gain: 0.55 })
    noise(c, o, { dur: 0.08, kind: 'bandpass', f: 900 * k(v), gain: 0.5 })
  } },
  bossPhase: { d: 2.2, level: 0.8, voices: 1, gap: 1.5, p: 5, rev: 0.6, make: (c, o) => {
    ;[-28, 0, 31].forEach((detune) => tone(c, o, { type: 'sawtooth', f: 98, f2: 147, detune, dur: 1.4, a: 0.2, hold: 0.6, lp: 400, lp2: 2200, q: 8, gain: 0.3, vib: 130, vibRate: 13 }))
    noise(c, o, { dur: 1.5, a: 0.15, f: 2600, f2: 200, gain: 0.55 })
    tone(c, o, { f: 100, f2: 30, t: 0.05, dur: 1.6, gain: 0.8 })
  } },
  bossDie: { d: 3.4, level: 0.85, voices: 1, gap: 3, p: 5, rev: 0.7, make: (c, o) => {
    ;[0, 0.45, 0.8, 1.1, 1.35].forEach((t, i) => noise(c, o, { t, dur: 0.5, f: 2600 - i * 300, f2: 120, gain: 0.5 }))
    tone(c, o, { type: 'sawtooth', f: 130, f2: 28, dur: 2.8, lp: 1200, lp2: 100, q: 6, gain: 0.5, vib: 90, vibRate: 9 })
    tone(c, o, { f: 200, f2: 24, t: 1.5, dur: 1.7, gain: 1 })
    ;[74, 78, 81, 86].forEach((n, i) => bell(c, o, { f: midi(n), t: 1.9 + i * 0.12, dur: 1.4, gain: 0.18 }))
  } },
}
