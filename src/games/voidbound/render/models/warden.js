// Abyssal Warden: penjaga purba setinggi ±5,5 satuan. Orisinal.
// Zirah tua menyatu dengan daging void: retakan energi, rongga inti di dada, helm bertanduk dengan mata
// menyala, gauntlet raksasa + bilah obsidian, halo batu patah, dan pecahan yang mengorbit.
// Tersusun sebagai rig (pinggul → dada → kepala/lengan) supaya serangan dan pergantian fase terbaca.
// Depan = +Z, berpijak di y = 0.
import * as THREE from 'three'
import { ATTACKS, WARDEN } from '../../sim/boss'
import { blob, builder, noise3, shard, shell, smooth, TAU, tube, V } from './kit'
import { characterMaterial, outlineMaterial } from './material'

const SEG = [
  { big: [20, 14], small: [9, 6], tube: [8, 6] },
  { big: [28, 20], small: [12, 9], tube: [12, 8] },
  { big: [40, 28], small: [16, 12], tube: [18, 10] },
]

const FLESH = { color: 0x180a2b, color2: 0x432070, gloss: 0.55 }
const ARMOR = { color: 0x14111f, color2: 0x463a66, gloss: 0.65, metal: 0.75, crack: 1 }
const TRIM = { color: 0x6d628f, color2: 0xcfc2ee, gloss: 0.85, metal: 0.9 }
const HORN = { color: 0x1b1328, color2: 0xbba8dc, gloss: 0.8, metal: 0.4 }
const CORE = { color: 0xc026d3, color2: 0xffc8ff, glow: 1 }
const STONE = { color: 0x1c1826, color2: 0x463a63, gloss: 0.25, crack: 0.85 }

const lumpy = (amount, f = 2.4) => (d) => 1 + noise3(d.x * f, d.y * f, d.z * f) * amount

function parts(s) {
  // ---------- pinggul + kain zirah (asal = pinggul, y 0)
  const hips = builder()
  hips.add(blob(0.66, ...s.big, lumpy(0.09), [1.15, 0.8, 0.9]), FLESH)
  hips.add(shell(0.86, -Math.PI, TAU, 1.1, 0.5, 0.1, s.big[0], 4, 0.06), { at: [0, 0.02, 0], scale: [1.1, 1, 0.92], ...ARMOR })
  // tabard robek depan & belakang
  for (const [z, ry] of [[0.62, 0], [-0.56, Math.PI]]) {
    hips.add(tube([V(0, -0.1, z), V(0, -0.65, z * 1.18), V(0, -1.35, z * 1.05)], (t) => 0.42 * (1 - t * t) + 0.01, s.tube[0], s.tube[1], 0.13), { color: 0x0f0620, color2: 0x3a1a66, gloss: 0.3, crack: 0.5, rot: [0, 0, 0] })
    hips.add(shard(0.17, 0.2, 0.34, 4), { at: [0, -0.16, z * 1.18], rot: [0, ry, 0], ...TRIM })
  }

  // ---------- kaki (asal = sendi pinggul, turun ke -2.1)
  const leg = builder()
  leg.add(tube([V(0, 0, 0), V(0.08, -0.55, 0.14), V(0.1, -1.05, 0.2)], (t) => 0.37 - t * 0.1, ...s.tube), FLESH)
  leg.add(shell(0.4, -1.4, 2.8, 0.35, 1.9, 0.09, s.small[0], 6), { at: [0.07, -0.55, 0.1], scale: [1, 1.25, 1], ...ARMOR })
  leg.add(shard(0.19, 0.46, 0.2, 5), { at: [0.1, -1.06, 0.44], rot: [0.7, 0, 0], ...TRIM })
  leg.add(tube([V(0.1, -1.05, 0.2), V(0.12, -1.55, -0.02), V(0.14, -2.02, 0.08)], (t) => 0.25 + t * 0.12, ...s.tube), ARMOR)
  leg.add(blob(0.42, ...s.small, lumpy(0.06), [1.05, 0.5, 1.4]), { at: [0.15, -2.06, 0.28], ...ARMOR })
  for (const x of [-0.18, 0.12, 0.44]) leg.add(tube([V(x, -2.12, 0.62), V(x * 1.15, -2.2, 0.98)], (t) => 0.1 * (1 - t) + 0.008, 5, 6), HORN)

  // ---------- dada (asal = pinggang)
  const chest = builder()
  chest.add(blob(0.62, ...s.big, lumpy(0.08), [1, 1.15, 0.85]), { at: [0, 0.45, 0], ...FLESH })
  chest.add(blob(1.02, ...s.big, (d) => (1 + noise3(d.x * 2, d.y * 2, d.z * 2) * 0.07) * (1 - Math.max(0, -d.y) * 0.25), [1.28, 0.98, 0.84]), { at: [0, 1.32, -0.04], ...FLESH })
  // lempeng dada kiri & kanan, terbelah di tengah memperlihatkan inti
  for (const side of [-1, 1]) {
    chest.add(shell(1.16, side > 0 ? 0.3 : -1.55, 1.25, 0.62, 1.35, 0.13, s.small[0], s.small[1], 0.05), { at: [side * 0.06, 1.34, -0.1], scale: [1.18, 1, 0.9], ...ARMOR })
    chest.add(tube([V(side * 0.3, 2.04, 0.78), V(side * 0.46, 1.5, 1.04), V(side * 0.28, 0.82, 0.8)], (t) => 0.05 + Math.sin(t * Math.PI) * 0.05, s.tube[0], 7), TRIM)
    // rusuk yang mencengkeram rongga inti
    for (const y of [1.18, 1.46, 1.74]) {
      chest.add(tube([V(side * 0.52, y + 0.05, 0.82), V(side * 0.3, y - 0.02, 1.08), V(side * 0.11, y - 0.12, 1.02)], (t) => 0.07 * (1 - t) + 0.012, s.tube[0], 6), HORN)
    }
  }
  // perut bersisik
  for (let i = 0; i < 3; i++) chest.add(shell(0.72 - i * 0.05, -0.9, 1.8, 1.25, 0.34, 0.09, s.small[0], 3), { at: [0, 0.82 - i * 0.23, 0.02], scale: [1.1, 1, 0.95], ...ARMOR })
  // gorget & punggung
  chest.add(shell(0.74, -Math.PI, TAU, 0.45, 0.42, 0.12, s.big[0], 4, 0.07), { at: [0, 1.75, 0.02], scale: [1.35, 1, 0.95], ...ARMOR })
  chest.add(shell(1.12, Math.PI - 1.1, 2.2, 0.45, 1.5, 0.14, s.small[0], s.small[1], 0.08), { at: [0, 1.35, -0.08], scale: [1.25, 1.05, 0.95], ...ARMOR })
  for (let i = 0; i < 4; i++) chest.add(shard(0.18 - i * 0.02, 0.72 - i * 0.1, 0.16, 5, i), { at: [0, 2.12 - i * 0.38, -0.86 - Math.sin(i) * 0.08], rot: [-1.05 - i * 0.12, 0, 0], ...HORN })

  // ---------- inti di rongga dada
  const core = builder()
  core.add(shard(0.3, 0.46, 0.46, 7), { ...CORE })
  core.add(blob(0.22, ...s.small), { ...CORE })

  // ---------- bahu (asal = sendi bahu; dibuat untuk sisi kanan)
  const pauldron = builder()
  pauldron.add(shell(0.86, -Math.PI, TAU, 0, 1.32, 0.15, s.big[0], s.small[1], 0.09), { at: [0.2, 0.06, 0], rot: [0, 0, -0.42], scale: [1.05, 0.92, 1], ...ARMOR })
  pauldron.add(shell(0.96, -Math.PI, TAU, 1.18, 0.22, 0.12, s.big[0], 3), { at: [0.2, 0.04, 0], rot: [0, 0, -0.42], scale: [1.02, 0.92, 0.98], ...TRIM })
  for (const [x, y, z, h, tilt] of [[0.34, 0.8, -0.06, 0.95, -0.35], [0.74, 0.55, 0.12, 0.62, -0.95], [0.05, 0.78, -0.4, 0.55, 0.15]]) {
    pauldron.add(shard(0.19, h, 0.16, 5), { at: [x, y, z], rot: [z * 0.5, 0, tilt], ...HORN })
  }

  // ---------- lengan (asal = sendi bahu, turun)
  const armBase = (b) => {
    b.add(tube([V(0, 0, 0), V(0.22, -0.55, -0.05), V(0.32, -1.1, 0)], (t) => 0.34 - t * 0.09, ...s.tube), FLESH)
    b.add(shard(0.17, 0.4, 0.14, 5), { at: [0.4, -1.12, -0.18], rot: [-1.2, 0, -0.9], ...TRIM })
    b.add(tube([V(0.32, -1.1, 0), V(0.36, -1.55, 0.18), V(0.34, -1.95, 0.34)], (t) => 0.27 + Math.sin(t * Math.PI * 0.8) * 0.2, ...s.tube), ARMOR)
    b.add(shell(0.5, -Math.PI, TAU, 0.9, 0.45, 0.09, s.big[0], 3, 0.1), { at: [0.35, -1.62, 0.23], rot: [-0.4, 0, 0], ...TRIM })
    b.add(blob(0.36, ...s.small, lumpy(0.08), [1.05, 0.95, 1]), { at: [0.34, -2.12, 0.42], ...ARMOR })
    // sulur abyss yang merambat keluar dari sendi
    for (const [y, reach, lift] of [[-0.75, 1.05, -0.1], [-1.3, 0.85, -0.65]]) {
      const root = [0.38, y, -0.12]
      b.add(tube([V(...root), V(0.38 + reach * 0.55, y + 0.12, -0.34), V(0.38 + reach * 0.7, y + lift * 0.5, -0.4), V(0.38 + reach, y + lift, -0.3)], (t) => 0.11 * (1 - t) + 0.008, s.tube[0] + 4, s.tube[1]), { color: 0x8b2bff, color2: 0x3b1366, glow: 0.65, part: 7, pivot: root })
    }
  }
  const claw = builder()
  armBase(claw)
  for (const [x, z] of [[0.08, 0.62], [0.34, 0.72], [0.6, 0.6], [0.0, 0.3]]) {
    claw.add(tube([V(x, -2.2, z), V(x * 1.1 - 0.03, -2.55, z + 0.16), V(x * 0.9 + 0.03, -2.78, z - 0.02)], (t) => 0.115 * (1 - t) + 0.008, s.tube[0], 6), HORN)
  }
  const blade = builder()
  armBase(blade)
  blade.add(tube([V(0.4, -1.9, 0.5), V(0.82, -2.3, 1.05), V(1.35, -2.1, 1.75), V(1.7, -1.35, 2.1)], (t) => 0.12 + Math.sin(Math.min(1, t * 1.1) * Math.PI) * 0.52 * (1 - t * 0.45), s.tube[0] + 6, 4, 0.2), { color: 0x160d24, color2: 0x564578, gloss: 0.95, metal: 0.85, crack: 1 })
  blade.add(tube([V(0.42, -1.72, 0.6), V(0.98, -1.9, 1.25), V(1.55, -1.45, 1.98)], (t) => 0.07 * (1 - t * 0.7), s.tube[0], 5), CORE)
  blade.add(tube([V(0.0, -2.1, 0.55), V(0.34, -1.75, 0.55), V(0.72, -2.1, 0.55)], () => 0.09, 10, 6), TRIM)

  // ---------- helm (asal = leher)
  const head = builder()
  head.add(blob(0.36, ...s.small, () => 1, [1, 1.1, 0.95]), { at: [0, 0.34, 0], color: 0x08030f, color2: 0x12081f })
  head.add(shell(0.52, -Math.PI, TAU, 0, 1.18, 0.09, s.big[0], s.small[1]), { at: [0, 0.4, -0.02], scale: [1, 1.08, 1.02], ...ARMOR })
  head.add(shell(0.52, 0.92, TAU - 1.84, 1.1, 1.0, 0.09, s.big[0], s.small[1], 0.05), { at: [0, 0.4, -0.02], scale: [1, 1.08, 1.02], ...ARMOR })
  // pelindung dagu runcing
  head.add(shard(0.2, 0.16, 0.56, 4), { at: [0, 0.14, 0.38], rot: [-0.3, 0, 0], ...ARMOR })
  for (const side of [-1, 1]) head.add(shard(0.1, 0.1, 0.42, 4), { at: [side * 0.27, 0.18, 0.3], rot: [-0.2, 0, side * 0.35], ...TRIM })
  // lunas tengah & alis
  head.add(tube([V(0, 0.52, 0.5), V(0, 0.9, 0.34), V(0, 1.0, -0.1), V(0, 0.8, -0.46)], (t) => 0.07 * (1 - t * 0.5), s.tube[0], 6), TRIM)
  head.add(tube([V(-0.4, 0.62, 0.3), V(-0.16, 0.52, 0.52), V(0, 0.46, 0.56), V(0.16, 0.52, 0.52), V(0.4, 0.62, 0.3)], () => 0.06, s.tube[0], 6), TRIM)
  // mata
  for (const side of [-1, 1]) {
    head.add(blob(0.12, ...s.small, () => 1, [1.35, 0.46, 0.5]), { at: [side * 0.18, 0.37, 0.42], rot: [0, side * 0.4, side * 0.38], color: 0xfdf4ff, glow: 1 })
  }
  // mahkota tanduk
  for (const side of [-1, 1]) {
    head.add(tube([V(side * 0.36, 0.7, 0), V(side * 0.9, 0.92, -0.14), V(side * 1.12, 1.42, -0.1), V(side * 0.92, 1.85, 0.12)], (t) => 0.17 * (1 - t) + 0.012, s.tube[0] + 6, s.tube[1]), HORN)
    head.add(tube([V(side * 0.24, 0.9, 0.1), V(side * 0.44, 1.24, 0.06), V(side * 0.4, 1.52, 0.14)], (t) => 0.095 * (1 - t) + 0.008, s.tube[0], 6), HORN)
    head.add(blob(0.05, 6, 4), { at: [side * 0.92, 1.85, 0.12], ...CORE })
  }
  head.add(shard(0.09, 0.36, 0.1, 5), { at: [0, 0.96, 0.32], rot: [0.25, 0, 0], ...CORE })

  // ---------- halo batu patah di punggung
  const halo = builder()
  const R = 1.75
  for (const [from, len] of [[0.15, 1.15], [1.6, 0.7], [2.55, 0.5], [-0.95, 0.75]]) {
    const arc = Array.from({ length: 8 }, (_, i) => {
      const a = from + (i / 7) * len
      return V(Math.cos(a) * R, Math.sin(a) * R, noise3(i, from, 0) * 0.06)
    })
    halo.add(tube(arc, (t) => 0.07 + Math.sin(t * Math.PI) * 0.1, s.tube[0] + 4, 5, 0.55), STONE)
    for (const k of [0.25, 0.7]) {
      const a = from + len * k
      halo.add(shard(0.09, 0.42, 0.06, 4), { at: [Math.cos(a) * R * 1.07, Math.sin(a) * R * 1.07, 0], rot: [0, 0, a - Math.PI / 2], ...HORN })
    }
  }

  // ---------- pecahan mengorbit
  const rock = builder()
  rock.add(blob(0.24, 8, 6, (d) => 1 + noise3(d.x * 5, d.y * 5, d.z * 5) * 0.45, [1, 1.25, 0.9]), STONE)
  rock.add(shard(0.08, 0.3, 0.2, 4), { at: [0.12, 0.14, 0], rot: [0, 0, -0.7], ...CORE })

  const build = (b) => b.build()
  return { hips: build(hips), leg: build(leg), chest: build(chest), core: build(core), pauldron: build(pauldron), claw: build(claw), blade: build(blade), head: build(head), halo: build(halo), rock: build(rock) }
}

export function createWarden(detail = 1, { outline = true, shared = {}, rocks = 9 } = {}) {
  const g = parts(SEG[detail])
  const material = characterMaterial({ shared })
  const edge = outline ? outlineMaterial(material, 0.055) : null
  const coreMat = characterMaterial({ shared })
  const u = material.uniforms

  const node = (parent, x = 0, y = 0, z = 0) => {
    const group = new THREE.Group()
    group.position.set(x, y, z)
    parent.add(group)
    return group
  }
  const mesh = (parent, geometry, mat = material, lined = true) => {
    const m = new THREE.Mesh(geometry, mat)
    parent.add(m)
    if (edge && lined) m.add(new THREE.Mesh(geometry, edge))
    return m
  }

  const root = new THREE.Group()
  const body = node(root)
  const hips = node(body, 0, 2.25, 0)
  mesh(hips, g.hips)
  const legs = [-1, 1].map((side) => {
    const joint = node(hips, side * 0.52, -0.02, 0)
    mesh(joint, g.leg).scale.x = side
    return joint
  })
  const chest = node(hips, 0, 0.1, 0)
  mesh(chest, g.chest)
  const core = mesh(chest, g.core, coreMat, false)
  core.position.set(0, 1.44, 0.9)
  const head = node(chest, 0, 2.02, 0.34)
  mesh(head, g.head)
  const halo = node(chest, 0, 1.75, -1.15)
  mesh(halo, g.halo)
  const arms = [-1, 1].map((side) => {
    const joint = node(chest, side * 1.42, 1.78, 0)
    const arm = mesh(joint, side > 0 ? g.blade : g.claw)
    arm.scale.x = side
    const guard = node(chest, side * 1.3, 1.82, 0)
    const size = side > 0 ? 1.18 : 0.96 // asimetris: bahu kanan jauh lebih besar
    mesh(guard, g.pauldron).scale.set(side * size, size, size)
    return { joint, guard, side }
  })
  const orbit = Array.from({ length: rocks }, (_, i) => {
    const m = mesh(root, g.rock, material, false)
    m.userData = { a: (i / rocks) * TAU, r: 2.5 + (i % 3) * 0.35, y: 1.1 + ((i * 7) % rocks) * 0.36, s: 0.55 + ((i * 5) % 4) * 0.18 }
    return m
  })

  // pose saat ini dihaluskan menuju target supaya pergantian serangan tidak patah-patah
  const pose = { lean: 0, rise: 0, armX: [0, 0], armZ: [0, 0], head: 0, spread: 0, charge: 0, walk: 0, yaw: 0 }
  const to = (key, value, k) => (pose[key] += (value - pose[key]) * k)
  const toAt = (key, i, value, k) => (pose[key][i] += (value - pose[key][i]) * k)
  let stride = 0

  return {
    root,
    material,
    /** b = state boss; yaw = arah hadap; speed = laju tampak; t = waktu; dt = waktu frame */
    update(b, t, dt, yaw, speed) {
      const dead = b.alive ? 0 : 1 - Math.max(0, b.dying) / WARDEN.dying
      const rise = b.intro > 0 ? 1 - b.intro / WARDEN.intro : 1
      const phase = b.alive ? b.phase : 3
      const fury = (phase - 1) / 2
      const walking = b.alive && !b.action && b.roar <= 0 ? Math.min(1, speed / WARDEN.speed) : 0
      to('walk', walking, Math.min(1, dt * 5))
      stride += dt * (2.6 + fury * 1.4) * pose.walk

      let lean = 0.05
      let up = 0
      let headX = 0
      let spread = 0
      let charge = 0
      const armX = [Math.sin(t * 1.1) * 0.07, Math.sin(t * 1.1 + 2) * 0.07]
      const armZ = [-0.14, 0.14]
      let fast = Math.min(1, dt * 9)

      if (b.action === 'slam') {
        const A = ATTACKS.slam
        if (!b.fired) {
          // kedua lengan terangkat tinggi selama peringatan
          const k = smooth(0, A.warn * 0.85, b.at)
          armX[0] = armX[1] = -2.75 * k
          lean = -0.28 * k
          headX = -0.25 * k
          up = k * 0.55
          charge = k
        } else {
          armX[0] = armX[1] = -0.55
          lean = 0.62
          up = -0.35
          headX = 0.2
          fast = Math.min(1, dt * 28)
        }
      } else if (b.action === 'barrage') {
        const k = smooth(0, ATTACKS.barrage.charge, b.at)
        armX[0] = armX[1] = -0.5 * k
        armZ[0] = -1.35 * k
        armZ[1] = 1.35 * k
        lean = -0.22 * k
        charge = k
        spread = 0.3 * k
      } else if (b.action === 'explosion') {
        const k = smooth(0, 0.5, b.at)
        armX[0] = -2.5 * k
        armZ[0] = -0.5 * k
        armX[1] = -0.35 * k
        headX = 0.3 * k
        charge = k
      } else if (b.action === 'summon') {
        const k = smooth(0, ATTACKS.summon.warn, b.at)
        armX[0] = armX[1] = -1.5 * k
        armZ[0] = -0.75 * k
        armZ[1] = 0.75 * k
        spread = k
        charge = k
        headX = -0.3 * k
      } else if (b.action === 'beam') {
        const k = smooth(0, 0.6, b.at)
        armX[0] = armX[1] = -1.15 * k
        armZ[0] = 0.35 * k
        armZ[1] = -0.35 * k
        lean = 0.26 * k
        headX = 0.12 * k
        charge = 1.2 * k
      }
      let tremble = 0
      if (b.roar > 0) {
        // transisi fase: dada membusung, lengan terentang, pecahan terlempar keluar
        const k = Math.sin(Math.min(1, (1.2 - b.roar) / 1.2) * Math.PI)
        armX[0] = armX[1] = -0.7
        armZ[0] = -1.6 * k - 0.2
        armZ[1] = 1.6 * k + 0.2
        lean = -0.45 * k
        headX = -0.55 * k
        spread = 1.8 * k
        charge = 1.5 * k
        tremble = k
      }
      if (b.intro > 0) {
        tremble = 1 - rise
        headX = 0.5 * (1 - rise)
        armX[0] = armX[1] = -1.9 * (1 - rise)
      }

      const k = Math.min(1, dt * 7)
      to('lean', lean, fast)
      to('rise', up, fast)
      to('head', headX, k)
      to('spread', spread + fury * 0.4, Math.min(1, dt * 3))
      to('charge', charge, k)
      for (let i = 0; i < 2; i++) {
        toAt('armX', i, armX[i], fast)
        toAt('armZ', i, armZ[i], fast)
      }
      let turn = yaw - pose.yaw
      turn -= Math.round(turn / TAU) * TAU
      pose.yaw += turn * Math.min(1, dt * 4)

      const step = Math.sin(stride)
      const breath = Math.sin(t * 1.7)
      body.position.set(Math.sin(t * 57) * 0.09 * tremble, -(1 - rise) * 3.6 - dead * dead * 1.8, 0)
      body.rotation.set(0, pose.yaw, Math.sin(t * 61) * 0.02 * tremble)
      hips.position.y = 2.25 + pose.rise + breath * 0.05 + Math.abs(Math.cos(stride)) * 0.14 * pose.walk - dead * 0.9
      hips.rotation.y = step * 0.1 * pose.walk
      legs[0].rotation.x = step * 0.55 * pose.walk - pose.rise * 0.2
      legs[1].rotation.x = -step * 0.55 * pose.walk - pose.rise * 0.2
      chest.rotation.set(pose.lean + dead * 0.7, -step * 0.12 * pose.walk, dead * 0.28)
      chest.scale.setScalar(1 + breath * 0.012)
      head.rotation.set(pose.head - pose.lean * 0.5 + dead * 0.8, Math.sin(t * 0.8) * 0.12, dead * 0.5)
      head.position.y = 2.02 - dead * 0.5
      for (let i = 0; i < 2; i++) {
        const arm = arms[i]
        arm.joint.rotation.set(pose.armX[i] - step * arm.side * 0.28 * pose.walk, 0, pose.armZ[i] + arm.side * dead * 0.9)
        arm.joint.position.x = arm.side * (1.42 + dead * 0.9)
        arm.joint.position.y = 1.78 - dead * 1.3
        // fase 2 & 3: pelindung bahu terlepas dan melayang
        const loose = Math.max(0, phase - 1) * 0.5
        arm.guard.position.set(arm.side * (1.3 + loose * 0.28 + dead * 1.6), 1.82 + loose * 0.26 + Math.sin(t * 2 + i * 3) * 0.09 * loose - dead * 1.8, -loose * 0.1)
        arm.guard.rotation.z = -arm.side * (loose * 0.18 + pose.armZ[i] * -arm.side * 0.2 + dead)
      }
      halo.rotation.z = Math.sin(t * 0.35) * 0.18 + t * 0.09 * phase
      halo.scale.setScalar(1 + pose.spread * 0.14 + dead * 0.4)
      core.rotation.y = t * (1.6 + pose.charge * 5)
      core.scale.setScalar(1 + Math.sin(t * (4 + fury * 5)) * 0.08 + pose.charge * 0.35)
      for (let i = 0; i < orbit.length; i++) {
        const rockMesh = orbit[i]
        const o = rockMesh.userData
        const a = o.a + t * (0.42 + fury * 0.5 + pose.charge * 0.9) * (i % 2 ? 1 : 0.8)
        const r = (o.r + pose.spread * 0.75 + dead * 3) * rise
        rockMesh.visible = i < 5 + fury * rocks
        rockMesh.position.set(Math.sin(a) * r, (o.y + Math.sin(t * 1.6 + i) * 0.2) * (1 - dead) + 0.2, Math.cos(a) * r * 0.8)
        rockMesh.rotation.set(t * 0.8 + i, t * 1.1 + i * 2, 0)
        rockMesh.scale.setScalar(o.s)
      }

      u.uCrack.value = fury
      u.uFlash.value = b.flash > 0 ? (b.flash / 0.1) * 0.55 : 0
      u.uDissolve.value = Math.max(0, dead - 0.35) / 0.65
      u.uRim.value.setRGB(0.62 + fury * 0.36, 0.28 - fury * 0.1, 1 - fury * 0.35)
      u.uAnim.value.z = pose.charge * 0.5
      coreMat.uniforms.uAnim.value.z = pose.charge
      coreMat.uniforms.uDissolve.value = u.uDissolve.value
      coreMat.uniforms.uFlash.value = u.uFlash.value
    },
    reset(yaw = 0) {
      pose.yaw = yaw
    },
    dispose() {
      for (const geometry of Object.values(g)) geometry.dispose()
      material.dispose()
      coreMat.dispose()
      edge?.dispose()
    },
  }
}
