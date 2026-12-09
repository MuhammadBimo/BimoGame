// Director: mengatur kepadatan, variasi, dan kekuatan musuh sepanjang waktu bertahan, plus jadwal elite & boss.
// Kurva dibuat landai dan kontinu (tanpa lonjakan mendadak); semua angka di satu tempat agar mudah disetel.
import { ARENA } from './arena'
import { EV } from './events'
import { ENEMY_TYPES, spawnEnemy } from './enemies'
import { spawnBoss } from './boss'
import { CHEST_TYPES, placeChest } from './chests'

export const DIRECTOR = {
  firstElite: 70,
  eliteEvery: 70,
  firstBoss: 180, // 3:00
  bossEvery: 240, // jeda setelah boss sebelumnya dikalahkan
  bossWarning: 3,
  spawnRing: [17, 21], // jarak muncul dari Nyx: di luar layar
  minDistance: 12, // tidak pernah muncul sedekat ini dengan Nyx
}

/** Pengali HP & damage musuh pada detik ke-t. */
export function scaleAt(t, out = { hp: 1, damage: 1 }) {
  out.hp = 1 + (t / 90) * 0.3 + (t / 300) ** 2
  out.damage = 1 + (t / 240) * 0.4
  return out
}

/** Jumlah musuh hidup yang dituju pada detik ke-t (sebelum dibatasi kualitas grafis). */
export const targetAlive = (t) => Math.floor(6 + t * 0.25 + (t / 60) ** 2 * 1.6)

/** Bobot kemunculan tiap tipe pada detik ke-t: variasi bertambah seiring waktu. */
export function weightsAt(t) {
  return [1, t < 40 ? 0 : Math.min(0.7, ((t - 40) / 60) * 0.7), t < 75 ? 0 : Math.min(0.4, ((t - 75) / 90) * 0.4)]
}

export function createDirector() {
  return {
    spawnT: 1.2,
    eliteAt: DIRECTOR.firstElite,
    bossAt: DIRECTOR.firstBoss,
    warned: false,
    scale: { hp: 1, damage: 1 },
    chestAt: { common: CHEST_TYPES.common.first, rare: CHEST_TYPES.rare.first, cursed: CHEST_TYPES.cursed.first },
  }
}

/** Titik bebas penghalang (dengan jarak `pad`) di dalam batas arena. */
export function isOpen(layout, x, z, pad) {
  if (Math.abs(x) > ARENA.halfW - 1 || Math.abs(z) > ARENA.halfD - 1) return false
  for (const c of layout.circles) if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + pad) ** 2) return false
  for (const b of layout.boxes) if (x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) return false
  return true
}

/** Cari titik muncul di sekitar sudut `angle` dari Nyx; null bila tidak ada yang layak. */
export function findSpawn(run, angle, out) {
  const p = run.player
  const [r0, r1] = DIRECTOR.spawnRing
  for (let attempt = 0; attempt < 10; attempt++) {
    const a = angle + (run.rand() - 0.5) * (attempt < 4 ? 0.7 : Math.PI * 2)
    const r = r0 + run.rand() * (r1 - r0)
    const x = Math.min(ARENA.halfW - 1.5, Math.max(-ARENA.halfW + 1.5, p.x + Math.cos(a) * r))
    const z = Math.min(ARENA.halfD - 1.5, Math.max(-ARENA.halfD + 1.5, p.z + Math.sin(a) * r))
    // dijepit ke tepi pulau bisa mendekatkan titik ke Nyx: tolak bila terlalu dekat
    if (Math.hypot(x - p.x, z - p.z) < DIRECTOR.minDistance) continue
    if (!isOpen(run.layout, x, z, 0.7)) continue
    out.x = x
    out.z = z
    return out
  }
  return null
}

function findChestSpot(run, out) {
  const p = run.player
  for (let attempt = 0; attempt < 24; attempt++) {
    const a = run.rand() * Math.PI * 2
    const r = 9 + run.rand() * 8
    const x = p.x + Math.cos(a) * r
    const z = p.z + Math.sin(a) * r
    if (!isOpen(run.layout, x, z, 1.2)) continue
    out.x = x
    out.z = z
    return true
  }
  return false
}

function pickType(run, t) {
  const w = weightsAt(t)
  // batasi penembak agar jumlah proyektil tetap terbaca
  const shooters = run.enemies.reduce((n, e) => n + (e.alive && e.type.behavior === 'ranged' ? 1 : 0), 0)
  if (shooters >= 4 + t / 45) w[2] = 0
  const sum = w[0] + w[1] + w[2]
  let roll = run.rand() * sum
  for (let i = 0; i < w.length; i++) {
    roll -= w[i]
    if (roll <= 0) return ENEMY_TYPES[i]
  }
  return ENEMY_TYPES[0]
}

const spot = { x: 0, z: 0 }

export function stepDirector(run, dt) {
  const d = run.director
  const t = run.time
  scaleAt(t, d.scale)
  const bossOn = run.boss && (run.boss.alive || run.boss.dying > 0)

  // kawanan biasa: datang berkelompok dari satu arah, jumlah mengikuti kurva
  d.spawnT -= dt
  const target = Math.min(run.caps.enemies, targetAlive(t)) * (bossOn ? 0.35 : 1)
  if (d.spawnT <= 0) {
    d.spawnT = Math.max(0.3, 1.6 - t / 120)
    if (run.enemyCount < target) {
      const group = 1 + Math.floor(run.rand() * Math.min(4, 1 + t / 60))
      const angle = run.rand() * Math.PI * 2
      for (let k = 0; k < group && run.enemyCount < target; k++) {
        if (findSpawn(run, angle, spot)) spawnEnemy(run, pickType(run, t), spot.x, spot.z, d.scale)
      }
    }
  }

  if (t >= d.eliteAt) {
    d.eliteAt += DIRECTOR.eliteEvery
    if (findSpawn(run, run.rand() * Math.PI * 2, spot)) spawnEnemy(run, pickType(run, t), spot.x, spot.z, d.scale, true)
  }

  // peti muncul berkala di tanah terbuka, cukup dekat untuk dikejar (maks. satu per jenis)
  for (const type in d.chestAt) {
    if (t < d.chestAt[type]) continue
    if (run.chests.some((c) => c.type === type && c.active) || !findChestSpot(run, spot)) {
      d.chestAt[type] = t + 10
      continue
    }
    placeChest(run, type, spot.x, spot.z)
    d.chestAt[type] = t + CHEST_TYPES[type].every
  }

  if (!bossOn && !d.warned && t >= d.bossAt - DIRECTOR.bossWarning) {
    d.warned = true
    run.events.push(EV.BOSS_WARN, run.player.x, run.player.z)
    run.announce = 'THE ABYSSAL WARDEN AWAKENS'
  }
  if (!bossOn && t >= d.bossAt) {
    d.bossAt = Infinity // dijadwalkan ulang saat boss dikalahkan
    d.warned = false
    spawnBoss(run)
  }
}
