// The Abyssal Shrine: data arena (tanpa three.js). Dipakai simulasi (tabrakan, zona, ketinggian)
// dan renderer (penempatan properti) dari sumber yang sama, jadi yang terlihat = yang bertabrakan.
//
// Koordinat dunia: x ke kanan layar, z ke bawah layar (ke arah kamera), satuan ≈ 1 meter.
// Arena = pulau kuil yang melayang di atas void; tepinya tebing yang jatuh ke kegelapan.
import { rng } from '../engine/rng'

export const ARENA = {
  halfW: 46, // batas gerak pemain
  halfD: 34,
  edgeW: 48, // tepi pulau (visual)
  edgeD: 36,
}
export const SPAWN = { x: 0, z: 9 }

// Area visual yang saling terhubung; semua bisa dijelajah bebas dari arah mana pun.
export const ZONES = [
  { id: 'courtyard', name: 'Forgotten Courtyard', x: 0, z: 8, r: 15 },
  { id: 'crystal', name: 'Crystal Garden', x: -30, z: -13, r: 14 },
  { id: 'corridor', name: 'Shadow Corridor', x: 31, z: 3, r: 13 },
  { id: 'lake', name: 'Abyssal Lake', x: -25, z: 21, r: 12 },
  { id: 'sanctuary', name: 'Ancient Sanctuary', x: 15, z: -23, r: 12 },
]
export const zoneById = (id) => ZONES.find((zone) => zone.id === id)

// Danau bisa dilintasi: Nyx melayang. Panggung Sanctuary sedikit lebih tinggi (landai di tepinya).
export const LAKE = { x: -25, z: 21, r: 8.5 }
export const PLATFORM = { x: 15, z: -23, top: 8.4, bottom: 10.2, h: 0.7 }
export const RUNES = [
  { x: 0, z: 8, size: 11, y: 0.03 },
  { x: PLATFORM.x, z: PLATFORM.z, size: 10, y: PLATFORM.h + 0.02 },
]

/** Tinggi permukaan di titik (x, z). */
export function heightAt(x, z) {
  const d = Math.hypot(x - PLATFORM.x, z - PLATFORM.z)
  if (d <= PLATFORM.top) return PLATFORM.h
  if (d >= PLATFORM.bottom) return 0
  return (PLATFORM.h * (PLATFORM.bottom - d)) / (PLATFORM.bottom - PLATFORM.top)
}

/** Zona terdekat yang memuat titik ini, atau null (jalan di antara zona). */
export function zoneAt(x, z) {
  let best = null
  let bestD = Infinity
  for (let i = 0; i < ZONES.length; i++) {
    const zone = ZONES[i]
    const d = Math.hypot(x - zone.x, z - zone.z)
    if (d < zone.r && d < bestD) {
      best = zone
      bestD = d
    }
  }
  return best
}

/**
 * Susun properti arena. Hasil:
 *   props   [{ kind, mat, zone, x, y, z, sx, sy, sz, rx, ry, rz, tint }]  untuk renderer
 *   circles [{ x, z, r }] & boxes [{ minX, maxX, minZ, maxZ }]              untuk tabrakan
 *   glows   [{ x, y, z, size, color, phase }]                                 cahaya kristal/obelisk
 *   floaters[{ x, y, z, s }]                                                  batu melayang di danau
 */
export function buildLayout(seed = 20261208) {
  const rand = rng(seed)
  const range = (a, b) => a + (b - a) * rand()
  const props = []
  const circles = []
  const boxes = []
  const glows = []
  const floaters = []

  const add = (p) => props.push({ y: 0, sx: 1, sy: 1, sz: 1, rx: 0, ry: 0, rz: 0, tint: range(0.86, 1.1), ...p })
  const solid = (x, z, r) => circles.push({ x, z, r })
  const glow = (x, y, z, size, color) => glows.push({ x, y, z, size, color, phase: rand() })
  const clear = (x, z, pad) =>
    Math.abs(x) < ARENA.halfW - 1 &&
    Math.abs(z) < ARENA.halfD - 1 &&
    !circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + pad) &&
    !boxes.some((b) => x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) &&
    Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + pad &&
    Math.hypot(x - PLATFORM.x, z - PLATFORM.z) > PLATFORM.bottom + pad &&
    Math.hypot(x - SPAWN.x, z - SPAWN.z) > 3.5

  // ---------- Forgotten Courtyard: lingkar pilar runtuh di sekitar plaza rune (bisa dilewati di mana saja)
  const court = zoneById('courtyard')
  for (let i = 0; i < 14; i++) {
    if (i === 4 || i === 11) continue // celah lebar
    const a = (i / 14) * Math.PI * 2 + 0.12
    const x = court.x + Math.cos(a) * 11
    const z = court.z + Math.sin(a) * 11
    const broken = i % 3 === 2
    add({ kind: 'pillar', mat: 'stone', zone: 'courtyard', x, z, sy: broken ? range(0.5, 1.3) : range(3.2, 4.6), ry: rand() * 6 })
    solid(x, z, 0.72)
  }
  // pilar tumbang
  add({ kind: 'pillar', mat: 'stone', zone: 'courtyard', x: 6.5, y: 0.5, z: 15.5, sx: 0.95, sy: 4.4, sz: 0.95, rz: Math.PI / 2, ry: 0.5 })
  for (let k = -1; k <= 1; k++) solid(6.5 - Math.cos(0.5) * k * 1.5, 15.5 + Math.sin(0.5) * k * 1.5, 0.7)
  // sisa dinding
  for (const [x, z, w, h, ry] of [[-8.5, 0.5, 3.2, 1.6, 0.3], [9, 1.5, 2.6, 2.2, -0.2], [-6, 17, 2.4, 1.1, 0.1]]) {
    add({ kind: 'block', mat: 'stone', zone: 'courtyard', x, z, sx: w, sy: h, sz: 0.9, ry })
    solid(x, z, w * 0.45)
  }

  // ---------- Crystal Garden: gugusan kristal bercahaya
  const garden = zoneById('crystal')
  let clusters = 0
  for (let tries = 0; tries < 200 && clusters < 12; tries++) {
    const a = rand() * Math.PI * 2
    const r = Math.sqrt(rand()) * 12.5
    const cx = garden.x + Math.cos(a) * r
    const cz = garden.z + Math.sin(a) * r
    if (!clear(cx, cz, 3)) continue
    const n = 3 + Math.floor(rand() * 4)
    for (let k = 0; k < n; k++) {
      const tall = k === 0 ? range(2.6, 3.6) : range(1, 2.4)
      add({
        kind: 'crystal', mat: 'crystal', zone: 'crystal',
        x: cx + range(-0.8, 0.8), z: cz + range(-0.8, 0.8),
        sx: tall * 0.2, sy: tall / 2, sz: tall * 0.2,
        rx: range(-0.35, 0.35), rz: range(-0.35, 0.35), ry: rand() * 6,
      })
    }
    solid(cx, cz, 1.25)
    glow(cx, 1.6, cz, range(4, 5.5), 0xa66bff)
    clusters++
  }

  // ---------- Shadow Corridor: dua dinding obsidian sejajar, berlubang supaya bisa keluar-masuk dari samping
  const gaps = { 25.5: [2, 5], 37: [3, 6] }
  for (const side of [25.5, 37]) {
    for (let i = 0, z0 = -13; z0 < 19; i++, z0 += 4) {
      if (gaps[side].includes(i)) continue
      const h = range(1.8, 3.6)
      // batu gelap (bukan obsidian): obsidian bercahaya membuat sisi atas dinding tampak seperti garis ungu datar
      add({ kind: 'block', mat: 'dark', zone: 'corridor', x: side, z: z0 + 2, sx: 1.5, sy: h, sz: 3.5 })
      boxes.push({ minX: side - 0.75, maxX: side + 0.75, minZ: z0 + 0.25, maxZ: z0 + 3.75 })
    }
  }
  for (const z of [-9, 1, 11]) {
    add({ kind: 'obelisk', mat: 'obsidian', zone: 'corridor', x: 31.2, z, sx: 1, sy: range(4.2, 5.2), sz: 1 })
    solid(31.2, z, 0.75)
    glow(31.2, 4.6, z, 3, 0x7c3aed)
  }

  // ---------- Abyssal Lake: batu di tepi, kristal kecil, batu melayang
  for (let a = 0; a < Math.PI * 2; a += 0.28) {
    if (rand() < 0.3) continue
    const r = LAKE.r + range(0.4, 1.1)
    add({ kind: 'rock', mat: 'dark', zone: 'lake', x: LAKE.x + Math.cos(a) * r, y: 0.12, z: LAKE.z + Math.sin(a) * r, sx: range(0.7, 1.4), sy: range(0.5, 1), sz: range(0.7, 1.4), ry: rand() * 6 })
  }
  for (const a of [0.6, 1.9, 3.3, 4.4, 5.6]) {
    const x = LAKE.x + Math.cos(a) * (LAKE.r + 1.6)
    const z = LAKE.z + Math.sin(a) * (LAKE.r + 1.6)
    if (!clear(x, z, 0.5) && Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r) continue
    const tall = range(1, 1.8)
    add({ kind: 'crystal', mat: 'crystal', zone: 'lake', x, z, sx: tall * 0.22, sy: tall / 2, sz: tall * 0.22, rx: range(-0.3, 0.3), rz: range(-0.3, 0.3) })
    solid(x, z, 0.5)
    glow(x, 1, z, 2.8, 0x6d8bff)
  }
  for (let k = 0; k < 5; k++) {
    const a = rand() * Math.PI * 2
    const r = range(2, 6)
    floaters.push({ x: LAKE.x + Math.cos(a) * r, y: range(1.4, 2.6), z: LAKE.z + Math.sin(a) * r, s: range(0.5, 1.1), phase: rand() })
  }

  // ---------- Ancient Sanctuary: panggung tinggi, altar obsidian, pilar penjaga
  solid(PLATFORM.x, PLATFORM.z, 1.4)
  add({ kind: 'obelisk', mat: 'obsidian', zone: 'sanctuary', x: PLATFORM.x, y: PLATFORM.h, z: PLATFORM.z, sx: 2.2, sy: 2, sz: 2.2 })
  glow(PLATFORM.x, PLATFORM.h + 3.4, PLATFORM.z, 6, 0xc084fc)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6
    const x = PLATFORM.x + Math.cos(a) * 6.6
    const z = PLATFORM.z + Math.sin(a) * 6.6
    add({ kind: 'pillar', mat: 'stone', zone: 'sanctuary', x, y: PLATFORM.h, z, sy: i === 4 ? 1.4 : range(3.6, 4.4) })
    solid(x, z, 0.72)
  }

  // ---------- batu besar (penghalang) dan puing (hiasan) di seluruh arena
  for (let k = 0, placed = 0; k < 300 && placed < 16; k++) {
    const x = range(-ARENA.halfW + 3, ARENA.halfW - 3)
    const z = range(-ARENA.halfD + 3, ARENA.halfD - 3)
    if (!clear(x, z, 3)) continue
    const s = range(1.4, 2.4)
    add({ kind: 'rock', mat: 'dark', zone: sector(x, z), x, y: s * 0.18, z, sx: s, sy: s * range(0.6, 0.9), sz: s * range(0.8, 1.1), ry: rand() * 6 })
    solid(x, z, s * 0.48)
    placed++
  }
  for (let k = 0, placed = 0; k < 400 && placed < 90; k++) {
    const x = range(-ARENA.halfW, ARENA.halfW)
    const z = range(-ARENA.halfD, ARENA.halfD)
    if (!clear(x, z, 0.4)) continue
    const s = range(0.25, 0.6)
    add({ kind: 'rock', mat: rand() < 0.5 ? 'dark' : 'stone', zone: sector(x, z), x, y: s * 0.12, z, sx: s, sy: s * 0.7, sz: s, ry: rand() * 6 })
    placed++
  }

  // ---------- bibir tebing: balok rendah di sepanjang tepi pulau (di luar batas gerak)
  const rim = (x, z, ry, zone) => add({ kind: 'block', mat: 'dark', zone, x, z, sx: range(1.4, 2.4), sy: range(0.4, 1.3), sz: range(0.8, 1.3), ry })
  for (let x = -ARENA.edgeW + 1; x < ARENA.edgeW; x += range(2.4, 3.6)) {
    rim(x, -ARENA.edgeD + 0.9, range(-0.15, 0.15), 'rim-n')
    rim(x, ARENA.edgeD - 0.9, range(-0.15, 0.15), 'rim-s')
  }
  for (let z = -ARENA.edgeD + 3; z < ARENA.edgeD - 2; z += range(2.4, 3.6)) {
    rim(-ARENA.edgeW + 0.9, z, Math.PI / 2 + range(-0.15, 0.15), 'rim-w')
    rim(ARENA.edgeW - 0.9, z, Math.PI / 2 + range(-0.15, 0.15), 'rim-e')
  }

  return { props, circles, boxes, glows, floaters }
}

// Sektor 3×3 untuk properti lepas: tiap sektor jadi satu InstancedMesh, sehingga yang di luar layar tidak digambar.
function sector(x, z) {
  const col = x < -16 ? 'w' : x > 16 ? 'e' : 'c'
  const row = z < -12 ? 'n' : z > 12 ? 's' : 'm'
  return `sector-${row}${col}`
}

/** Dorong lingkaran (x, z, r) keluar dari semua penghalang dan jaga di dalam batas arena. Tanpa alokasi. */
export function collide(body, r, layout) {
  const { circles, boxes } = layout
  for (let i = 0; i < circles.length; i++) {
    const c = circles[i]
    const dx = body.x - c.x
    const dz = body.z - c.z
    const min = c.r + r
    const d2 = dx * dx + dz * dz
    if (d2 >= min * min) continue
    const d = Math.sqrt(d2) || 1e-4
    const push = (min - d) / d
    body.x += dx * push
    body.z += dz * push
  }
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i]
    const cx = Math.min(b.maxX, Math.max(b.minX, body.x))
    const cz = Math.min(b.maxZ, Math.max(b.minZ, body.z))
    const dx = body.x - cx
    const dz = body.z - cz
    const d2 = dx * dx + dz * dz
    if (d2 >= r * r) continue
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2)
      body.x = cx + (dx / d) * r
      body.z = cz + (dz / d) * r
    } else {
      // pusat di dalam kotak: keluar lewat sisi terdekat
      const left = body.x - b.minX
      const right = b.maxX - body.x
      const top = body.z - b.minZ
      const bottom = b.maxZ - body.z
      const m = Math.min(left, right, top, bottom)
      if (m === left) body.x = b.minX - r
      else if (m === right) body.x = b.maxX + r
      else if (m === top) body.z = b.minZ - r
      else body.z = b.maxZ + r
    }
  }
  body.x = Math.min(ARENA.halfW, Math.max(-ARENA.halfW, body.x))
  body.z = Math.min(ARENA.halfD, Math.max(-ARENA.halfD, body.z))
}
