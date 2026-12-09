// Tiga monster VOIDBOUND sebagai model 3D sungguhan (depan = +Z, berpijak di y = 0). Orisinal.
// Tiap model = satu geometri gabungan supaya bisa di-instance (satu draw call per tipe).
// detail: 0 rendah, 1 sedang, 2 tinggi (hanya kerapatan segmen; bentuk & identitasnya sama).
import { blob, builder, noise3, shard, shell, tube, V } from './kit'

const SEG = [
  { body: [12, 8], small: [7, 4], tube: [4, 4] },
  { body: [16, 12], small: [8, 6], tube: [6, 5] },
  { body: [24, 17], small: [12, 8], tube: [10, 7] },
]

const BONE = 0xe9ddff
const EYE = 0xf2c9ff
const PUPIL = 0x2a0245

/** Mata menyala: bola mata pipih, pupil celah, dan bintik pantulan. */
function eye(b, s, [x, y, z], r, { tilt = 0, color = EYE, yaw = 0, pitch = -0.2 } = {}) {
  const rot = [pitch, yaw, tilt]
  b.add(blob(r * 1.25, ...s.small, () => 1, [1, 0.9, 0.45]), { at: [x, y, z - r * 0.12], rot, color: 0x12041f, gloss: 0.2 })
  b.add(blob(r, ...s.small, () => 1, [1, 0.82, 0.55]), { at: [x, y, z], rot, color, glow: 1, part: 8, pivot: [x, y, z] })
  b.add(blob(r * 0.55, ...s.small, () => 1, [0.38, 1, 0.45]), { at: [x, y, z + r * 0.45], rot, color: PUPIL, gloss: 0.8, part: 8, pivot: [x, y, z] })
  b.add(blob(r * 0.17, 6, 4), { at: [x - r * 0.35, y + r * 0.32, z + r * 0.62], color: 0xffffff, glow: 1, part: 8, pivot: [x, y, z] })
}

// ---------------------------------------------------------------- Voidling: cangkang bersegi, inti magenta, tiga mata
export function voidlingModel(detail = 1) {
  const s = SEG[detail]
  const b = builder()
  const C = 0.68 // pusat badan
  b.add(blob(0.48, ...s.body, (d) => 1 + noise3(d.x * 2.4 + 1, d.y * 2.4, d.z * 2.4) * 0.07, [1.04, 0.96, 0.98]), { at: [0, C, 0], color: 0x0b0713, color2: 0x2a1b45, gloss: 0.85, metal: 0.3 })
  // lempeng cangkang bertepi menyala
  for (const [phi, extra] of [[Math.PI - 0.8, 0], [0.75, 0.08], [-2.0, 0.08]]) {
    b.add(shell(0.52, phi, 1.6, 0.25, 1.5, 0.06, s.small[0], s.small[1], 0.08), { at: [0, C + extra * 0.3, 0], color: 0x161122, color2: 0x453067, gloss: 0.75, metal: 0.55, crack: 0.55 })
  }
  // inti kristal magenta di dada, dicengkeram dua taring
  b.add(shard(0.17, 0.2, 0.2, 6), { at: [0, C - 0.1, 0.47], color: 0xd946ef, color2: 0xffc8ff, glow: 1 })
  const jaw = [0, C - 0.22, 0.2]
  for (const side of [-1, 1]) b.add(tube([V(side * 0.2, C - 0.28, 0.36), V(side * 0.2, C - 0.34, 0.55), V(side * 0.05, C - 0.24, 0.64)], (t) => 0.055 * (1 - t) + 0.004, ...s.tube), { color: 0x6b5a92, color2: BONE, gloss: 0.9, metal: 0.4, part: 5, pivot: jaw })
  // tiga mata violet tersusun segitiga
  eye(b, s, [0, C + 0.27, 0.43], 0.1, { pitch: -0.6, color: 0xd7a8ff })
  eye(b, s, [-0.23, C + 0.1, 0.43], 0.075, { yaw: -0.45, tilt: 0.25, color: 0xd7a8ff })
  eye(b, s, [0.23, C + 0.1, 0.43], 0.075, { yaw: 0.45, tilt: -0.25, color: 0xd7a8ff })
  // duri punggung
  for (const [x, y, z, h, rx, rz] of [[0, C + 0.38, -0.24, 0.32, -0.6, 0], [-0.28, C + 0.24, -0.3, 0.24, -0.9, 0.5], [0.28, C + 0.24, -0.3, 0.24, -0.9, -0.5]]) {
    b.add(shard(0.08, h, 0.05, 5), { at: [x, y, z], rot: [rx, 0, rz], color: 0x3a2760, color2: 0xa76bff, gloss: 1, glow: 0.35 })
  }
  // enam sulur energi menjuntai
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.5
    const x = Math.sin(angle) * 0.28
    const z = Math.cos(angle) * 0.26
    const root = [x, C - 0.32, z]
    b.add(tube([V(...root), V(x * 1.55, 0.2, z * 1.55), V(x * 1.75, 0.05, z * 1.75), V(x * 2.15, 0.07, z * 2.15)], (t) => 0.075 * (1 - t) + 0.007, s.tube[0] + 2, s.tube[1]), { color: 0xa855f7, color2: 0x3b1366, glow: 0.55, gloss: 0.8, part: 7, pivot: root })
  }
  return b.build()
}

// ---------------------------------------------------------------- Shadow Crawler: pemburu rendah berkaki empat
export function crawlerModel(detail = 1) {
  const s = SEG[detail]
  const b = builder()
  // badan ramping memanjang, pinggang menyempit
  b.add(blob(0.34, ...s.body, (d) => 1 + noise3(d.x * 3, d.y * 3, d.z * 2) * 0.07 - Math.max(0, 0.22 - Math.abs(d.z + 0.15)) * 0.7, [0.92, 0.72, 1.75]), { at: [0, 0.44, -0.04], color: 0x07020d, color2: 0x241038, gloss: 0.65 })
  // lempeng punggung bertumpuk dengan retakan energi
  for (let i = 0; i < 4; i++) {
    const k = 1 - i * 0.14
    b.add(shell(0.34 * k, -Math.PI, Math.PI * 2, 0, 1.12, 0.045, s.small[0] + 2, 3), { at: [0, 0.47 + i * 0.006, 0.3 - i * 0.25], rot: [-0.42, 0, 0], scale: [1.06, 0.96, 0.84], color: 0x231b38, color2: 0x544578, gloss: 0.6, metal: 0.55, crack: 0.9 })
    b.add(shard(0.055 * k, 0.3 * k, 0.04, 4), { at: [0, 0.67 - i * 0.015, 0.3 - i * 0.25], rot: [-0.65, 0, 0], color: 0xc084fc, glow: 0.65, gloss: 1 })
  }
  // kepala pipih condong ke depan
  b.add(blob(0.25, ...s.body, (d) => 1 + Math.max(0, d.z) * 0.28 - Math.max(0, d.y) * 0.12, [1.12, 0.66, 1.05]), { at: [0, 0.43, 0.68], color: 0x0d0417, color2: 0x35185a, gloss: 0.8 })
  // moncong tengkorak runcing & garis energi di sisi badan
  b.add(shard(0.15, 0.34, 0.1, 6), { at: [0, 0.44, 0.88], rot: [Math.PI / 2 - 0.12, 0, 0], color: 0x161122, color2: 0x3a2760, gloss: 0.85, metal: 0.45 })
  for (const side of [-1, 1]) b.add(tube([V(side * 0.27, 0.42, 0.36), V(side * 0.32, 0.46, -0.04), V(side * 0.22, 0.43, -0.48)], (t) => 0.012 + Math.sin(t * Math.PI) * 0.016, s.tube[0] + 4, 4), { color: 0x8b2bff, color2: 0xd9a8ff, glow: 1 })
  // empat mata kecil
  for (const [x, y, r] of [[-0.13, 0.53, 0.062], [0.13, 0.53, 0.062], [-0.21, 0.47, 0.038], [0.21, 0.47, 0.038]]) {
    b.add(blob(r, ...s.small, () => 1, [1.1, 0.65, 0.7]), { at: [x, y, 0.9 - Math.abs(x) * 0.35], rot: [-0.3, x * 2.2, -x * 1.6], color: 0xff7bf0, glow: 1, part: 8, pivot: [x, y, 0.9] })
  }
  // capit rahang
  for (const side of [-1, 1]) {
    b.add(tube([V(side * 0.13, 0.36, 0.82), V(side * 0.27, 0.32, 1.02), V(side * 0.09, 0.3, 1.17)], (t) => 0.055 * (1 - t) + 0.004, ...s.tube), { color: 0x8d6fc0, color2: BONE, gloss: 0.9, metal: 0.3, part: 5, pivot: [side * 0.13, 0.36, 0.8] })
  }
  // empat kaki bersendi: pangkal → lutut tinggi → ujung; cakar tiga jari
  const legs = [
    { id: 1, side: -1, z: 0.38, reach: 0.3 },
    { id: 2, side: 1, z: 0.38, reach: 0.3 },
    { id: 3, side: -1, z: -0.36, reach: -0.3 },
    { id: 4, side: 1, z: -0.36, reach: -0.3 },
  ]
  for (const leg of legs) {
    const hip = [leg.side * 0.2, 0.46, leg.z]
    const knee = V(leg.side * 0.6, 0.74, leg.z + leg.reach * 0.55)
    const foot = V(leg.side * 0.78, 0.05, leg.z + leg.reach)
    const o = { part: leg.id, pivot: hip, gloss: 0.7 }
    b.add(tube([V(...hip), V(leg.side * 0.42, 0.68, leg.z + leg.reach * 0.25), knee], (t) => 0.1 - t * 0.045, ...s.tube), { ...o, color: 0x190930, color2: 0x3a1a63 })
    b.add(shard(0.065, 0.2, 0.05, 4), { ...o, at: [knee.x, knee.y, knee.z], rot: [0, 0, -leg.side * 0.5], color: 0xa855f7, glow: 0.5 })
    b.add(tube([knee, V(leg.side * 0.76, 0.42, leg.z + leg.reach * 0.8), foot], (t) => 0.062 - t * 0.032, ...s.tube), { ...o, color: 0x27104a, color2: 0x120622 })
    for (const spread of [-0.55, 0, 0.55]) {
      const dir = V(leg.side * 0.35 + spread * 0.12, 0, spread * 0.12 + Math.sign(leg.reach) * 0.17)
      b.add(tube([foot, V(foot.x + dir.x * 0.55, 0.075, foot.z + dir.z * 0.55), V(foot.x + dir.x, 0.012, foot.z + dir.z)], (t) => 0.032 * (1 - t) + 0.003, 4, 4), { ...o, color: 0xbfa6ee, color2: BONE, gloss: 0.95, metal: 0.35 })
    }
  }
  // ekor cambuk berujung bilah
  const root = [0, 0.46, -0.55]
  b.add(tube([V(...root), V(0, 0.56, -0.92), V(0, 0.8, -1.16), V(0, 1.02, -1.14)], (t) => 0.11 * (1 - t) + 0.016, s.tube[0] + 4, s.tube[1]), { color: 0x2a1048, color2: 0x7a3fc0, gloss: 0.7, part: 7, pivot: root })
  b.add(shard(0.09, 0.3, 0.07, 4), { at: [0, 1.03, -1.12], rot: [0.7, 0, 0], color: 0xe879f9, glow: 0.8, gloss: 1, part: 7, pivot: root })
  return b.build()
}

// ---------------------------------------------------------------- Abyss Shooter: lentera mata melayang
export function shooterModel(detail = 1) {
  const s = SEG[detail]
  const b = builder()
  const C = 0.8 // tinggi inti
  b.add(blob(0.29, ...s.body, (d) => 1 + noise3(d.x * 4, d.y * 4, d.z * 4) * 0.05), { at: [0, C, 0], color: 0x4c1180, color2: 0xc026d3, glow: 0.9, gloss: 1 })
  // lensa mata besar di depan
  eye(b, s, [0, C + 0.03, 0.27], 0.15, { color: 0xffe3ff, pitch: -0.25 })
  // tiga kelopak cangkang membentuk sangkar yang terbuka ke depan
  const petal = (phi, extra) => b.add(shell(0.45, phi, 1.25, 0.55, 2.0, 0.07, s.small[0], s.small[1], 0.09), { at: [0, C, 0], color: 0x1c1330, color2: 0x58437f, gloss: 0.8, metal: 0.7, crack: 0.65, ...extra })
  petal(Math.PI - 0.62)
  petal(0.95)
  petal(-0.95 - 1.25)
  // tanduk bulan sabit atas: siluet runcing yang mudah dikenali dari atas
  for (const side of [-1, 1]) {
    b.add(tube([V(side * 0.2, C + 0.36, -0.06), V(side * 0.5, C + 0.62, -0.04), V(side * 0.46, C + 0.98, 0.08), V(side * 0.24, C + 1.1, 0.14)], (t) => 0.085 * (1 - t) + 0.006, s.tube[0] + 2, s.tube[1]), { color: 0x4c3a72, color2: BONE, gloss: 0.9, metal: 0.55 })
  }
  b.add(shard(0.07, 0.2, 0.12, 5), { at: [0, C + 0.62, -0.05], color: 0xe879f9, glow: 1 })
  // cincin energi di sekeliling mata
  b.add(tube(Array.from({ length: 17 }, (_, i) => V(Math.cos((i / 16) * Math.PI * 2) * 0.36, C + Math.sin((i / 16) * Math.PI * 2) * 0.36, 0.2)), () => 0.026, s.tube[0] + 12, 5), { color: 0x8b2bff, color2: 0xe3b8ff, glow: 1 })
  for (const side of [-1, 1]) b.add(shard(0.17, 0.19, 0.19, 5), { at: [side * 0.45, C - 0.05, -0.04], rot: [0, 0, side * 0.4], color: 0x2b233d, color2: 0x5c4a85, gloss: 0.7, metal: 0.6, crack: 0.7 })
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.14
    const root = [x, C - 0.26, -0.02]
    b.add(tube([V(...root), V(x * 1.4, C - 0.55, -0.04), V(x * 1.2, C - 0.74, 0.04)], (t) => 0.042 * (1 - t) + 0.004, ...s.tube), { color: 0xc084fc, color2: 0x4c1d95, glow: 0.7, part: 7, pivot: root })
  }
  // ekor tombak menggantung
  b.add(tube([V(0, C - 0.4, -0.02), V(0, C - 0.62, -0.1), V(0, C - 0.82, 0)], (t) => 0.095 * (1 - t) + 0.008, ...s.tube), { color: 0x4c2a80, color2: 0x1c0b33, gloss: 0.6, part: 7, pivot: [0, C - 0.4, 0] })
  // pecahan mengorbit
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const pivot = [Math.sin(a) * 0.68, C - 0.05 + (i % 2) * 0.16, Math.cos(a) * 0.68]
    b.add(shard(0.075, 0.17, 0.1, 4, i), { at: pivot, rot: [0.3, a, 0.35], color: i % 2 ? 0xc084fc : 0x8b5cf6, glow: i % 2 ? 0.75 : 0.35, gloss: 1, part: 6, pivot })
  }
  return b.build()
}

export const MONSTER_MODELS = {
  voidling: { build: voidlingModel, scale: 1.12, hover: 0, hop: 0.26, radius: 0.62 },
  crawler: { build: crawlerModel, scale: 1.08, hover: 0, radius: 0.7 },
  shooter: { build: shooterModel, scale: 1.1, hover: 0.45, radius: 0.5 },
}
