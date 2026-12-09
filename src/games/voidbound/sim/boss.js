// ABYSSAL WARDEN: penjaga Abyssal Shrine. Tiga fase, lima pola serangan.
// Keadilan: setiap serangan yang melukai punya area bahaya yang terlihat (hazard) dengan peringatan
// ≥ 0,9 detik — cukup untuk berjalan keluar (kecepatan Nyx 7,2/detik), apalagi dengan dash.
// Boss tidak mengakhiri run; setelah kalah ia menjatuhkan EXP & Boss Chest, lalu kembali lebih kuat.
import { ARENA } from './arena'
import { chargeUlt, dropGem, hurtPlayer } from './combat'
import { DIRECTOR, isOpen } from './director'
import { EV } from './events'
import { enemyType, fireBullet, spawnEnemy } from './enemies'
import { PLAYER } from './player'

export const WARDEN = {
  name: 'Abyssal Warden',
  hp: 1800,
  growth: 0.65, // +65% HP per boss berikutnya
  contact: 20,
  speed: 1.7,
  radius: 2,
  intro: 1.6,
  dying: 2,
}

// damage dasar per serangan (dikali kekuatan boss ke-n)
export const ATTACKS = {
  slam: { warn: 1.2, radius: 5.2, damage: 26, recover: 0.55 },
  barrage: { charge: 0.8, bullets: 16, speed: 6, damage: 14, gap: 3 },
  explosion: { warn: 1.3, radius: 2.4, damage: 20 },
  summon: { warn: 0.9 },
  beam: { track: 0.7, warn: 1.3, active: 0.5, width: 1.6, length: 26, damage: 30, turn: 1.6 },
}
export const PHASE_ACTIONS = {
  1: ['slam', 'barrage'],
  2: ['slam', 'barrage', 'explosion', 'summon'],
  3: ['barrage', 'explosion', 'summon', 'beam', 'slam'],
}
const GAP = { 1: 2.2, 2: 1.7, 3: 1.25 }
export const MIN_WARNING = 0.9

// ---------------------------------------------------------------- area bahaya

export function createHazards(capacity) {
  return Array.from({ length: capacity }, () => ({
    alive: false, kind: 'circle', x: 0, z: 0, r: 1, dx: 1, dz: 0, len: 0, w: 0,
    warn: 1, active: 0, t: 0, damage: 0, fired: false, done: false, track: 0,
  }))
}

function hazard(run, kind, x, z, r, warn, damage) {
  for (const h of run.hazards) {
    if (h.alive) continue
    h.alive = true
    h.kind = kind
    h.x = x
    h.z = z
    h.r = r
    h.warn = Math.max(kind === 'mark' ? 0 : MIN_WARNING, warn)
    h.active = 0
    h.t = 0
    h.damage = damage
    h.fired = false
    h.done = false
    h.track = 0
    return h
  }
  return null
}

/** Jarak titik (px, pz) ke ruas sinar hazard h. */
function beamDistance(h, px, pz) {
  const rx = px - h.x
  const rz = pz - h.z
  const along = Math.max(0, Math.min(h.len, rx * h.dx + rz * h.dz))
  return Math.hypot(rx - h.dx * along, rz - h.dz * along)
}

export function stepHazards(run, dt) {
  const p = run.player
  const b = run.boss
  for (const h of run.hazards) {
    if (!h.alive) continue
    h.t += dt
    if (h.kind === 'beam' && h.t < h.track && b && b.alive) {
      // sinar mengikuti Nyx sebentar dengan kecepatan putar terbatas, lalu terkunci (peringatan akhir)
      h.x = b.x
      h.z = b.z
      const want = Math.atan2(p.z - h.z, p.x - h.x)
      const cur = Math.atan2(h.dz, h.dx)
      let diff = want - cur
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      const a = cur + Math.max(-ATTACKS.beam.turn * dt, Math.min(ATTACKS.beam.turn * dt, diff))
      h.dx = Math.cos(a)
      h.dz = Math.sin(a)
    }
    if (!h.fired && h.t >= h.warn) {
      h.fired = true
      if (h.kind === 'circle') {
        run.events.push(EV.EXPLODE, h.x, h.z, h.r)
        if (Math.hypot(p.x - h.x, p.z - h.z) < h.r + PLAYER.radius * 0.4) hurtPlayer(run, h.damage)
        h.done = true
      }
    }
    if (h.kind === 'beam' && h.fired && !h.done && h.t <= h.warn + h.active) {
      if (beamDistance(h, p.x, p.z) < h.w / 2 + PLAYER.radius * 0.4 && hurtPlayer(run, h.damage)) h.done = true
    }
    if (h.t >= h.warn + h.active + 0.3) h.alive = false
  }
}

// ---------------------------------------------------------------- boss

export function createBoss() {
  return {
    alive: false, dying: 0, n: 0, name: WARDEN.name,
    x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0, pullX: 0, pullZ: 0, r: WARDEN.radius,
    hp: 1, maxHp: 1, power: 1, phase: 1, intro: 0, invuln: 0, roar: 0, flash: 0,
    action: '', at: 0, next: 0, last: '', fired: 0, face: 1,
  }
}

export function spawnBoss(run) {
  const b = run.boss
  const p = run.player
  const n = run.bossCount
  // muncul agak jauh dari Nyx, di tempat terbuka
  let x = p.x
  let z = p.z - 11
  for (let i = 0; i < 16; i++) {
    const a = run.rand() * Math.PI * 2
    const cx = Math.min(ARENA.halfW - 4, Math.max(-ARENA.halfW + 4, p.x + Math.cos(a) * 11))
    const cz = Math.min(ARENA.halfD - 4, Math.max(-ARENA.halfD + 4, p.z + Math.sin(a) * 11))
    if (Math.hypot(cx - p.x, cz - p.z) > 8 && isOpen(run.layout, cx, cz, 1)) {
      x = cx
      z = cz
      break
    }
  }
  Object.assign(b, createBoss())
  b.alive = true
  b.n = n
  b.power = 1 + n * 0.3
  b.maxHp = b.hp = WARDEN.hp * (1 + n * WARDEN.growth)
  b.x = b.px = x
  b.z = b.pz = z
  b.intro = WARDEN.intro
  b.invuln = WARDEN.intro
  b.next = 1
  run.events.push(EV.BOSS_SPAWN, x, z, n)
  run.announce = n ? `ABYSSAL WARDEN · ${toRoman(n + 1)}` : 'ABYSSAL WARDEN'
}

const toRoman = (n) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n - 1] ?? String(n)

function startAction(run, b, kind) {
  const p = run.player
  b.action = kind
  b.at = 0
  b.fired = 0
  b.last = kind
  const A = ATTACKS
  if (kind === 'slam') hazard(run, 'circle', b.x, b.z, A.slam.radius, A.slam.warn, A.slam.damage * b.power)
  if (kind === 'explosion') {
    const count = b.phase >= 3 ? 5 : 3
    hazard(run, 'circle', p.x, p.z, A.explosion.radius, A.explosion.warn, A.explosion.damage * b.power)
    for (let i = 1; i < count; i++) {
      const a = run.rand() * Math.PI * 2
      const r = 2.5 + run.rand() * 4
      hazard(run, 'circle', p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, A.explosion.radius, A.explosion.warn + i * 0.12, A.explosion.damage * b.power)
    }
  }
  if (kind === 'summon') {
    const count = b.phase >= 3 ? 6 : 4
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + run.rand() * 0.5
      const x = Math.min(ARENA.halfW - 1, Math.max(-ARENA.halfW + 1, b.x + Math.cos(a) * 3.6))
      const z = Math.min(ARENA.halfD - 1, Math.max(-ARENA.halfD + 1, b.z + Math.sin(a) * 3.6))
      hazard(run, 'mark', x, z, 0.9, A.summon.warn, 0)
    }
  }
  if (kind === 'beam') {
    const h = hazard(run, 'beam', b.x, b.z, 0, A.beam.warn, A.beam.damage * b.power)
    if (h) {
      const d = Math.hypot(p.x - b.x, p.z - b.z) || 1
      h.dx = (p.x - b.x) / d
      h.dz = (p.z - b.z) / d
      h.len = A.beam.length
      h.w = A.beam.width
      h.active = A.beam.active
      h.track = A.beam.track
    }
  }
}

/** Lama tiap aksi (detik) termasuk jeda pulih. */
function actionLength(b) {
  const A = ATTACKS
  switch (b.action) {
    case 'slam': return A.slam.warn + A.slam.recover
    case 'barrage': return b.phase >= 3 ? 1.7 : 1.3
    case 'explosion': return A.explosion.warn + 0.6
    case 'summon': return A.summon.warn + 0.4
    case 'beam': return A.beam.warn + A.beam.active + 0.4
    default: return 0
  }
}

function ring(run, b, offset) {
  const A = ATTACKS.barrage
  const n = b.phase >= 3 ? 20 : A.bullets
  // celah: beberapa peluru dikosongkan agar selalu ada jalan keluar
  const gapAt = Math.floor(run.rand() * n)
  for (let i = 0; i < n; i++) {
    const k = (i - gapAt + n) % n
    if (k < A.gap) continue
    const a = ((i + offset) / n) * Math.PI * 2
    fireBullet(run, b.x, b.z, Math.cos(a) * A.speed, Math.sin(a) * A.speed, A.damage * b.power, 0.38, true)
  }
  run.events.push(EV.SHOT, b.x, b.z, 1)
}

export function stepBoss(run, dt) {
  const b = run.boss
  if (!b.alive) {
    if (b.dying > 0) {
      b.dying -= dt
      if (b.dying <= 0) rewardBoss(run, b)
    }
    return
  }
  const p = run.player
  b.px = b.x
  b.pz = b.z
  if (b.flash > 0) b.flash -= dt
  if (b.invuln > 0) b.invuln -= dt
  if (b.intro > 0) {
    b.intro -= dt
    return
  }
  if (b.hp <= 0) {
    b.alive = false
    b.dying = WARDEN.dying
    b.action = ''
    for (const h of run.hazards) h.alive = false // serangan yang belum meledak dibatalkan
    run.events.push(EV.BOSS_DIE, b.x, b.z, b.n)
    return
  }

  // pergantian fase: raungan singkat (kebal, tidak menyerang), pola serangan bertambah
  const ratio = b.hp / b.maxHp
  const phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3
  if (phase > b.phase) {
    b.phase = phase
    b.roar = 1.2
    b.invuln = 1.2
    b.action = ''
    b.next = 1.4
    run.events.push(EV.BOSS_PHASE, b.x, b.z, phase)
    run.announce = `PHASE ${phase === 2 ? 'II' : 'III'}`
  }
  if (b.roar > 0) b.roar -= dt

  // gerak: mendekati Nyx perlahan, menjaga sedikit jarak; diam saat menyerang
  const dx = p.x - b.x
  const dz = p.z - b.z
  const d = Math.hypot(dx, dz) || 1e-3
  let wx = 0
  let wz = 0
  if (!b.action && b.roar <= 0 && d > b.r + 2) {
    wx = (dx / d) * WARDEN.speed * (b.phase >= 3 ? 1.25 : 1)
    wz = (dz / d) * WARDEN.speed * (b.phase >= 3 ? 1.25 : 1)
  }
  const k = 1 - Math.exp(-4 * dt)
  b.vx += (wx - b.vx) * k
  b.vz += (wz - b.vz) * k
  b.x += (b.vx + b.pullX) * dt
  b.z += (b.vz + b.pullZ) * dt
  b.pullX = b.pullZ = 0
  b.x = Math.min(ARENA.halfW - b.r, Math.max(-ARENA.halfW + b.r, b.x))
  b.z = Math.min(ARENA.halfD - b.r, Math.max(-ARENA.halfD + b.r, b.z))
  if (Math.abs(dx) > 0.5) b.face = dx > 0 ? 1 : -1
  // sentuhan tubuh
  if (d < b.r + PLAYER.radius) hurtPlayer(run, WARDEN.contact * b.power)

  if (!b.action) {
    if (b.roar > 0) return
    b.next -= dt
    if (b.next > 0) return
    const pool = PHASE_ACTIONS[b.phase].filter((a) => a !== b.last)
    startAction(run, b, pool[Math.floor(run.rand() * pool.length)])
    return
  }

  b.at += dt
  const A = ATTACKS
  if (b.action === 'slam' && !b.fired && b.at >= A.slam.warn) {
    b.fired = 1
    run.shake = Math.min(1, run.shake + 0.6)
    run.events.push(EV.SLAM, b.x, b.z, A.slam.radius)
  }
  if (b.action === 'barrage') {
    if (b.fired === 0 && b.at >= A.barrage.charge) {
      b.fired = 1
      ring(run, b, 0)
    }
    if (b.phase >= 3 && b.fired === 1 && b.at >= A.barrage.charge + 0.45) {
      b.fired = 2
      ring(run, b, 0.5)
    }
  }
  if (b.action === 'summon' && !b.fired && b.at >= A.summon.warn) {
    b.fired = 1
    const type = enemyType('voidling')
    for (const h of run.hazards) {
      if (h.alive && h.kind === 'mark') spawnEnemy(run, type, h.x, h.z, run.director.scale)
    }
  }
  if (b.at >= actionLength(b)) {
    b.action = ''
    b.next = GAP[b.phase] * (0.85 + run.rand() * 0.3)
  }
}

function rewardBoss(run, b) {
  run.totals.bosses++
  run.bossCount++
  // hujan kristal EXP besar di sekitar tempat boss tumbang
  const total = 40 + 25 * b.n
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    dropGem(run, b.x + Math.cos(a) * 2.2, b.z + Math.sin(a) * 2.2, total / 12)
  }
  chargeUlt(run, 40 / run.mods.ultCharge)
  // peti di tempat terbuka terdekat
  let x = b.x
  let z = b.z
  for (let i = 0; i < 24 && !isOpen(run.layout, x, z, 1); i++) {
    const a = i * 2.4
    x = b.x + Math.cos(a) * (1 + i * 0.4)
    z = b.z + Math.sin(a) * (1 + i * 0.4)
  }
  const c = run.chest
  c.active = true
  c.state = 'closed'
  c.t = 0
  c.x = x
  c.z = z
  run.events.push(EV.CHEST_SPAWN, x, z)
  run.director.bossAt = run.time + DIRECTOR.bossEvery
  run.announce = 'WARDEN DEFEATED · BOSS CHEST'
}
