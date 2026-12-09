// Nyx, The Void Witch: penyihir berkerudung berwajah void. Kerudung gading-lavender, wajah gelap pekat dengan
// mata violet menyala, tanduk & kerah emas tua, jubah ungu berlapis dengan ujung robek, api sihir di tangan,
// dan cincin void yang mengiringinya. Desain mengikuti konsep yang dikirim pemilik proyek. Orisinal.
// Depan = +Z, ujung jubah di y ≈ 0. Kepala adalah mesh terpisah (poros di leher) supaya bisa menoleh.
import { blob, builder, shard, smooth, surface, TAU, tube, V } from './kit'

export const HEAD_Y = 1.5
export const NECK_Y = 1.08

const IVORY = 0xd8cee8
const IVORY_DARK = 0x8d7bb4
const ROBE = 0x26133d
const ROBE_LIGHT = 0x5a3590
const GOLD = 0xa67c2a
const GOLD_LIGHT = 0xf6da86
const VOID = 0x040206
const VIOLET = 0x8b2bff
const MAGENTA = 0xd946ef
const CYAN = 0x4deeea

const gold = { color: GOLD, color2: GOLD_LIGHT, metal: 0.8, gloss: 0.95 }

const SEG = [
  { body: [36, 16], hood: [24, 14], small: [10, 7], tube: [8, 5] },
  { body: [54, 24], hood: [36, 20], small: [14, 10], tube: [12, 7] },
  { body: [72, 32], hood: [52, 30], small: [18, 14], tube: [18, 10] },
]

// ---------- jubah bawah: [tinggi, jari-jari] dari leher ke ujung, lalu bagian dalam
const ROBE_PROFILE = [
  [1.1, 0.2],
  [0.96, 0.28],
  [0.8, 0.32],
  [0.62, 0.42],
  [0.44, 0.55],
  [0.26, 0.69],
  [0.2, 0.72],
  [0.24, 0.55],
  [0.4, 0.3],
  [0.48, 0],
]

function robeGeometry(around, down) {
  return surface(
    (u, v, out) => {
      const f = v * (ROBE_PROFILE.length - 1)
      const i = Math.min(ROBE_PROFILE.length - 2, Math.floor(f))
      const t = f - i
      const y = ROBE_PROFILE[i][0] + (ROBE_PROFILE[i + 1][0] - ROBE_PROFILE[i][0]) * t
      const r = ROBE_PROFILE[i][1] + (ROBE_PROFILE[i + 1][1] - ROBE_PROFILE[i][1]) * t
      const a = u * TAU
      // sembilan lidah kain robek di ujung, plus lipatan tegak
      const hem = smooth(0.4, 0.66, v) * (1 - smooth(0.7, 0.86, v))
      const tatter = Math.pow(1 - Math.abs((((u * 9) % 1) - 0.5) * 2), 2)
      const fold = 1 + Math.cos(a * 11) * 0.055 * smooth(0.1, 0.5, v)
      const rr = r * fold * (1 + hem * (tatter * 0.2 - 0.05))
      out.set(Math.sin(a) * rr, y - hem * tatter * 0.26, Math.cos(a) * rr)
    },
    around,
    down,
  )
}

// ---------- kerudung: bola yang terbuka ke depan (+Z)
const HOOD_R = 0.565
const OPEN = 0.9 // sudut bukaan dari sumbu depan
function hoodPoint(u, th, r, out) {
  const a = u * TAU
  const k = smooth(Math.PI, OPEN, th) // 1 di bibir bukaan
  const top = Math.pow(Math.max(0, Math.sin(a)), 6)
  const radial = Math.sin(th) * r
  const x = Math.cos(a) * radial * 1.05
  let y = Math.sin(a) * radial * 1.02
  let z = Math.cos(th) * r
  // puncak bibir meruncing ke depan, belakang menjulur jadi ekor
  z += top * k * k * k * 0.17
  y += top * k * k * 0.07
  const back = smooth(2.1, Math.PI, th)
  z -= back * 0.16
  y += back * 0.08
  return out.set(x, y + HEAD_Y + 0.02, z - 0.03)
}
const hoodGeometry = (around, down, r, inward) =>
  surface((u, v, out) => hoodPoint(inward ? 1 - u : u, OPEN + v * (Math.PI - OPEN), r, out), around, down)
const rim = (r, steps) => Array.from({ length: steps + 1 }, (_, i) => hoodPoint(i / steps, OPEN, r, V()))

export function nyxModel(detail = 1) {
  const s = SEG[detail]

  // ---------- jubah jelly (shader gel: melambai & tertinggal saat bergerak)
  const robe = builder()
  robe.add(robeGeometry(...s.body), { color: ROBE, color2: ROBE_LIGHT })
  const gel = robe.build()

  // ---------- mantel bahu, kerah emas, pita
  const b = builder()
  const scallop = (u) => Math.pow(Math.abs(Math.sin(u * Math.PI * 7)), 0.6)
  const mantleAt = (u, v, out, grow = 0) => {
    const a = u * TAU
    const r = 0.23 + (0.56 - 0.23) * Math.pow(v, 0.8) + grow
    return out.set(Math.sin(a) * r, 1.13 - v * 0.33 - smooth(0.65, 1, v) * scallop(u) * 0.11, Math.cos(a) * r * 0.96)
  }
  b.add(surface((u, v, out) => mantleAt(u, v, out), s.body[0], 8), { color: 0x4a2878, color2: 0x1d0d33, gloss: 0.35 })
  b.add(tube(Array.from({ length: 57 }, (_, i) => mantleAt(i / 56, 1, V(), 0.006)), () => 0.02, s.body[0] + 20, 5), gold)
  // kerah emas + liontin
  b.add(tube(Array.from({ length: 17 }, (_, i) => V(Math.sin((i / 16) * TAU) * 0.285, 1.09 - Math.max(0, Math.cos((i / 16) * TAU)) * 0.05, Math.cos((i / 16) * TAU) * 0.285)), () => 0.036, s.tube[0] + 12, 7), gold)
  b.add(shard(0.085, 0.09, 0.19, 4), { at: [0, 0.98, 0.37], rot: [-0.25, 0, 0], color: GOLD, color2: GOLD_LIGHT, metal: 0.8, gloss: 1 })
  b.add(shard(0.05, 0.07, 0.1, 4), { at: [0, 0.99, 0.415], rot: [-0.25, 0, 0], color: CYAN, glow: 0.95 })
  // manik di bahu
  for (const side of [-1, 1]) b.add(blob(0.055, ...s.small), { at: [side * 0.3, 0.99, 0.24], ...gold })
  // dua pita panjang melambai di belakang
  for (const side of [-1, 1]) {
    const root = [side * 0.17, 1.0, -0.34]
    b.add(tube([V(...root), V(side * 0.34, 0.78, -0.62), V(side * 0.26, 0.52, -0.82), V(side * 0.46, 0.26, -0.94)], (t) => 0.095 * (1 - t * 0.9), s.tube[0] + 6, s.tube[1], 0.18), { color: 0x7c3aed, color2: ROBE, glow: 0.2, part: 7, pivot: root })
    b.add(blob(0.034, 7, 5), { at: [side * 0.46, 0.25, -0.94], color: MAGENTA, glow: 1, part: 7, pivot: root })
  }
  const solid = b.build()

  // ---------- kepala
  const h = builder()
  h.add(hoodGeometry(...s.hood, HOOD_R, false), { color: IVORY_DARK, color2: IVORY, gloss: 0.25 })
  h.add(hoodGeometry(...s.hood, HOOD_R * 0.945, true), { color: 0x12061f, color2: 0x2a1448 })
  h.add(tube(rim(HOOD_R * 0.995, 32), () => 0.032, s.hood[0] + 16, 7), gold)
  h.add(tube(rim(HOOD_R * 0.93, 32), () => 0.016, s.hood[0] + 8, 5), { color: VIOLET, color2: 0xc08bff, glow: 0.75 })
  // wajah void
  h.add(blob(0.445, ...s.hood, () => 1, [1, 0.97, 0.86]), { at: [0, HEAD_Y, -0.03], color: VOID, gloss: 0 })
  // tanduk emas menembus kerudung
  for (const side of [-1, 1]) {
    h.add(tube([V(side * 0.27, 1.95, 0.04), V(side * 0.48, 2.14, 0.03), V(side * 0.53, 2.38, 0.07), V(side * 0.42, 2.55, 0.1)], (t) => 0.1 * (1 - t) + 0.008, s.tube[0] + 4, s.tube[1]), gold)
    h.add(tube([V(side * 0.22, 2.0, 0.06), V(side * 0.35, 2.05, 0.12), V(side * 0.4, 1.98, 0.14)], () => 0.025, 6, 6), { color: 0x6b4a14, color2: GOLD, metal: 0.8, gloss: 1 })
  }
  // permata dahi di puncak bibir kerudung
  h.add(shard(0.05, 0.09, 0.07, 5), { at: [0, 2.11, 0.47], rot: [0.55, 0, 0], color: MAGENTA, glow: 0.95 })
  // ekor kerudung menjuntai dengan bandul
  const tail = [0, 1.86, -0.5]
  h.add(tube([V(...tail), V(0, 1.93, -0.78), V(0.05, 1.74, -0.99), V(0.02, 1.48, -1.0)], (t) => 0.2 * (1 - t) + 0.02, s.tube[0] + 8, s.tube[1] + 2), { color: IVORY_DARK, color2: IVORY, gloss: 0.25, part: 7, pivot: tail })
  h.add(blob(0.05, ...s.small), { at: [0.02, 1.45, -1.0], ...gold, part: 7, pivot: tail })
  h.add(shard(0.035, 0.03, 0.14, 4), { at: [0.02, 1.4, -1.0], color: CYAN, glow: 0.9, part: 7, pivot: tail })
  const head = h.build()
  head.translate(0, -NECK_Y, 0)
  const pivot = head.attributes.pivot
  for (let i = 0; i < pivot.count; i++) pivot.setY(i, pivot.getY(i) - NECK_Y)

  // ---------- mata (mesh terpisah supaya bisa berkedip); titik asal di garis mata
  const e = builder()
  for (const side of [-1, 1]) {
    const at = [side * 0.155, 0, 0]
    const rot = [-0.05, side * 0.36, side * 0.3]
    e.add(blob(0.13, ...s.small, () => 1, [0.98, 0.6, 0.26]), { at: [at[0], 0, -0.012], rot, color: VIOLET, color2: 0x5a14c0, glow: 1 })
    e.add(blob(0.098, ...s.small, () => 1, [0.96, 0.55, 0.34]), { at, rot, color: 0xb871ff, color2: 0xf4ddff, glow: 1 })
    e.add(blob(0.045, ...s.small, () => 1, [1, 0.7, 0.4]), { at: [at[0] - 0.02, 0.012, 0.03], rot, color: 0xffffff, glow: 1 })
  }
  const eyes = e.build()

  // ---------- tangan void + lengan baju + api sihir
  const m = builder()
  m.add(blob(0.1, ...s.small, () => 1, [0.95, 1, 0.95]), { color: VOID, color2: 0x1c0b33, gloss: 0.6 })
  m.add(tube([V(0, -0.02, 0), V(-0.08, -0.1, -0.05), V(-0.17, -0.19, -0.1)], (t) => 0.08 + t * 0.06, s.tube[0], s.tube[1] + 1), { color: ROBE_LIGHT, color2: ROBE, gloss: 0.3 })
  m.add(tube(Array.from({ length: 9 }, (_, i) => V(Math.cos((i / 8) * TAU) * 0.092, -0.055, Math.sin((i / 8) * TAU) * 0.092)), () => 0.018, 14, 5), gold)
  const wick = [0, 0.09, 0]
  const flame = (radius, height, lean, o) => m.add(tube([V(0, 0.08, 0), V(lean, 0.08 + height * 0.45, 0), V(-lean * 0.6, 0.08 + height, -0.03)], (t) => radius * Math.sin(Math.PI * (0.22 + t * 0.78)) + 0.002, s.tube[0] + 2, s.tube[1]), { glow: 1, part: 7, pivot: wick, ...o })
  flame(0.095, 0.34, 0.03, { color: 0x7a12b8, color2: MAGENTA })
  flame(0.05, 0.22, -0.02, { color: 0xf0a8ff, color2: 0xfff0ff, at: [0, 0, 0.055] })
  const hand = m.build()

  // ---------- cincin void: lubang hitam mini yang mengiringi Nyx
  const r = builder()
  const circle = (radius) => Array.from({ length: 21 }, (_, i) => V(Math.cos((i / 20) * TAU) * radius, Math.sin((i / 20) * TAU) * radius, 0))
  r.add(tube(circle(0.17), () => 0.034, s.tube[0] + 16, 7), { color: VIOLET, color2: 0xd0a0ff, glow: 1 })
  r.add(blob(0.082, ...s.small), { color: VOID, gloss: 0 })
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU
    r.add(shard(0.026, 0.075, 0.05, 4), { at: [Math.cos(a) * 0.255, Math.sin(a) * 0.255, 0], rot: [0, 0, a - Math.PI / 2], color: MAGENTA, glow: 0.95 })
  }
  const ring = r.build()

  const sp = builder()
  sp.add(shard(0.045, 0.09, 0.09, 4), { color: CYAN, color2: 0xd6ffff, glow: 1 })
  const spark = sp.build()

  return { gel, solid, head, eyes, hand, ring, spark }
}
