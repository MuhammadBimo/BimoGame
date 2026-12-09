// Monster: data tipe, perilaku AI, kolam objek, dan langkah simulasi.
//
// Menambah perilaku baru (mis. bomber, support) = menambah satu fungsi di BEHAVIORS dan satu tipe di
// ENEMY_TYPES yang memakainya. Perilaku hanya mengisi arah gerak yang diinginkan (wantX/wantZ) dan
// memicu serangan; gerak halus, dorongan antar-musuh, tabrakan arena, dan efek tarikan diurus di sini.
// "Elite" bukan perilaku tersendiri tetapi pengubah (HP/ukuran/damage/EXP) yang bisa dipasang ke tipe apa pun.
import { collide } from './arena'
import { hurtPlayer } from './combat'
import { EV } from './events'
import { PLAYER } from './player'

export const ENEMY_TYPES = [
  {
    id: 'voidling',
    name: 'Voidling',
    behavior: 'chaser',
    hp: 16,
    damage: 7,
    speed: 3.1,
    radius: 0.5,
    exp: 1,
    attack: { range: 0.55, windup: 0.3, cooldown: 0.9 },
  },
  {
    id: 'crawler',
    name: 'Shadow Crawler',
    behavior: 'flanker',
    hp: 9,
    damage: 6,
    speed: 5.1,
    radius: 0.42,
    exp: 1,
    attack: { range: 0.5, windup: 0.2, cooldown: 0.8 },
  },
  {
    id: 'shooter',
    name: 'Abyss Shooter',
    behavior: 'ranged',
    hp: 20,
    damage: 9,
    speed: 2.5,
    radius: 0.5,
    exp: 2,
    // keep: jarak yang dijaga dari Nyx; windup = jeda membidik yang terlihat sebelum menembak
    attack: { range: 13, windup: 0.75, cooldown: 2.6, bulletSpeed: 7.5, keep: [7, 10.5] },
  },
].map((type, index) => ({ ...type, index }))
export const enemyType = (id) => ENEMY_TYPES.find((type) => type.id === id)

export const ELITE = { hp: 6, damage: 1.5, size: 1.45, exp: 8, speed: 0.92 }
/** Kutukan Cursed Chest: monster lebih cepat & lebih sering menyerang; gelombang tambahan saat dibuka. */
export const CURSE = { time: 40, speed: 1.25, attack: 1.4, wave: 10 }

// ---------------------------------------------------------------- perilaku
// (e, run, dt, dx, dz, d): dx/dz = arah ke Nyx (belum dinormalkan), d = jarak pusat ke pusat.

/** Serangan jarak dekat dengan ancang-ancang: berhenti sebentar (terlihat berkedip), lalu menyerang. */
function melee(e, run, dt, d) {
  const a = e.type.attack
  const gap = d - e.r - PLAYER.radius
  if (e.wind > 0) {
    e.wind -= dt
    e.wantX *= 0.2
    e.wantZ *= 0.2
    if (e.wind <= 0) {
      e.wind = 0
      e.atk = a.cooldown
      // kena hanya bila Nyx masih dalam jangkauan: ancang-ancang memberi waktu untuk menghindar
      if (gap < a.range + 0.35) hurtPlayer(run, e.damage)
    }
  } else if (e.atk <= 0 && gap < a.range) {
    e.wind = a.windup
  }
}

export const BEHAVIORS = {
  /** Mengejar lurus ke Nyx. */
  chaser(e, run, dt, dx, dz, d) {
    e.wantX = (dx / d) * e.speed
    e.wantZ = (dz / d) * e.speed
    melee(e, run, dt, d)
  },
  /** Mendekat dari samping (titik bidik digeser tegak lurus), lalu menerjang saat sudah dekat. */
  flanker(e, run, dt, dx, dz, d) {
    let tx = dx
    let tz = dz
    if (d > 3.2) {
      const off = Math.min(d * 0.55, 5) * e.side
      tx += (-dz / d) * off
      tz += (dx / d) * off
    }
    const len = Math.hypot(tx, tz) || 1
    const boost = d < 3.2 ? 1.15 : 1
    e.wantX = (tx / len) * e.speed * boost
    e.wantZ = (tz / len) * e.speed * boost
    melee(e, run, dt, d)
  },
  /** Menjaga jarak, bergeser menyamping, membidik (diam & menyala) lalu menembak proyektil lambat. */
  ranged(e, run, dt, dx, dz, d) {
    const a = e.type.attack
    const nx = dx / d
    const nz = dz / d
    if (e.wind > 0) {
      e.wantX = 0
      e.wantZ = 0
      e.wind -= dt
      if (e.wind <= 0) {
        e.wind = 0
        e.atk = a.cooldown * (0.85 + run.rand() * 0.3)
        fireBullet(run, e.x, e.z, nx * a.bulletSpeed, nz * a.bulletSpeed, e.damage, 0.3)
        run.events.push(EV.SHOT, e.x, e.z)
      }
      return
    }
    const [near, far] = a.keep
    let mx = 0
    let mz = 0
    const tooClose = d < near * 0.75 // terlalu dekat: prioritas mundur dulu, baru membidik
    if (d < near) {
      mx = -nx
      mz = -nz
    } else if (d > far) {
      mx = nx
      mz = nz
    } else {
      mx = -nz * e.side * 0.55
      mz = nx * e.side * 0.55
    }
    e.wantX = mx * e.speed
    e.wantZ = mz * e.speed
    if (e.atk <= 0 && d < a.range && !tooClose) e.wind = a.windup
  },
}

// ---------------------------------------------------------------- kolam

export function createEnemies(capacity) {
  return Array.from({ length: capacity }, (_, i) => ({
    i,
    alive: false,
    dying: 0,
    type: ENEMY_TYPES[0],
    elite: false,
    x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0,
    wantX: 0, wantZ: 0, pullX: 0, pullZ: 0,
    hp: 1, maxHp: 1, damage: 0, speed: 0, r: 0.5, exp: 1,
    atk: 0, wind: 0, flash: 0, side: 1, face: 1, seed: 0, spawnT: 0,
  }))
}

/** Munculkan musuh. scale = { hp, damage } dari director. Mengembalikan musuh atau null bila kolam penuh. */
export function spawnEnemy(run, type, x, z, scale, elite = false) {
  const list = run.enemies
  for (let i = 0; i < list.length; i++) {
    const e = list[i]
    if (e.alive || e.dying > 0) continue
    const k = elite ? ELITE : null
    e.alive = true
    e.dying = 0
    e.type = type
    e.elite = elite
    e.x = e.px = x
    e.z = e.pz = z
    e.vx = e.vz = e.pullX = e.pullZ = e.wantX = e.wantZ = 0
    e.maxHp = e.hp = type.hp * scale.hp * (k ? k.hp : 1)
    e.damage = type.damage * scale.damage * (k ? k.damage : 1)
    e.speed = type.speed * (k ? k.speed : 1) * (0.92 + run.rand() * 0.16)
    e.r = type.radius * (k ? k.size : 1)
    e.exp = type.exp * (k ? k.exp : 1)
    e.atk = 0.6 + run.rand() * 0.8 // jangan langsung menyerang saat muncul
    e.wind = 0
    e.flash = 0
    e.side = run.rand() < 0.5 ? -1 : 1
    e.seed = run.rand()
    e.spawnT = 0.35
    run.enemyCount++
    if (elite) run.events.push(EV.ELITE, x, z, type.index)
    return e
  }
  return null
}

const near = new Int32Array(64)

/** Gerakkan semua musuh satu langkah, lalu bangun ulang grid untuk dipakai serangan Nyx. */
export function stepEnemies(run, dt) {
  const { enemies, grid, layout, player: p } = run
  const k = 1 - Math.exp(-8 * dt)
  const cursed = run.curse > 0
  const rush = cursed ? CURSE.speed : 1
  const fury = cursed ? CURSE.attack : 1
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i]
    if (!e.alive) {
      if (e.dying > 0) e.dying -= dt
      continue
    }
    e.px = e.x
    e.pz = e.z
    if (e.atk > 0) e.atk -= dt * fury
    if (e.flash > 0) e.flash -= dt
    if (e.spawnT > 0) e.spawnT -= dt
    const dx = p.x - e.x
    const dz = p.z - e.z
    const d = Math.hypot(dx, dz) || 1e-3
    BEHAVIORS[e.type.behavior](e, run, dt, dx, dz, d)
    if (run.state !== 'play') return // Nyx tumbang di tengah langkah
    e.vx += (e.wantX - e.vx) * k
    e.vz += (e.wantZ - e.vz) * k
    e.x += (e.vx * rush + e.pullX) * dt
    e.z += (e.vz * rush + e.pullZ) * dt
    e.pullX = e.pullZ = 0
    if (Math.abs(e.vx) > 0.3) e.face = e.vx > 0 ? 1 : -1

    // dorongan antar-musuh (pakai grid langkah sebelumnya) supaya tidak menumpuk jadi satu titik
    const n = grid.query(e.x, e.z, 1.4, near)
    for (let j = 0; j < n; j++) {
      const o = enemies[near[j]]
      if (o === e || !o.alive) continue
      const ox = e.x - o.x
      const oz = e.z - o.z
      const min = e.r + o.r
      const d2 = ox * ox + oz * oz
      if (d2 >= min * min || d2 < 1e-6) continue
      const dd = Math.sqrt(d2)
      const push = ((min - dd) / dd) * 0.5
      e.x += ox * push
      e.z += oz * push
    }
    // tidak menembus tubuh Nyx
    const px = e.x - p.x
    const pz = e.z - p.z
    const pmin = e.r + PLAYER.radius
    const pd2 = px * px + pz * pz
    if (pd2 < pmin * pmin && pd2 > 1e-6) {
      const pd = Math.sqrt(pd2)
      e.x = p.x + (px / pd) * pmin
      e.z = p.z + (pz / pd) * pmin
    }
    collide(e, e.r, layout)
  }
  grid.clear()
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i]
    if (e.alive) grid.insert(i, e.x, e.z)
  }
}

// ---------------------------------------------------------------- proyektil musuh

export function createBullets(capacity) {
  return Array.from({ length: capacity }, () => ({ alive: false, x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0, life: 0, damage: 0, r: 0.3, big: false }))
}

export function fireBullet(run, x, z, vx, vz, damage, r = 0.3, big = false) {
  const list = run.bullets
  for (let i = 0; i < list.length; i++) {
    const b = list[i]
    if (b.alive) continue
    b.alive = true
    b.x = b.px = x
    b.z = b.pz = z
    b.vx = vx
    b.vz = vz
    b.life = 5
    b.damage = damage
    b.r = r
    b.big = big
    return b
  }
  return null // batas proyektil tercapai: tembakan dilewati, bukan error
}

export function stepBullets(run, dt) {
  const p = run.player
  const { halfW, halfD } = run.bounds
  for (let i = 0; i < run.bullets.length; i++) {
    const b = run.bullets[i]
    if (!b.alive) continue
    b.px = b.x
    b.pz = b.z
    b.x += b.vx * dt
    b.z += b.vz * dt
    b.life -= dt
    if (b.life <= 0 || Math.abs(b.x) > halfW + 3 || Math.abs(b.z) > halfD + 3) {
      b.alive = false
      continue
    }
    const dx = b.x - p.x
    const dz = b.z - p.z
    const min = b.r + PLAYER.radius * 0.8
    if (dx * dx + dz * dz < min * min) {
      // proyektil hilang hanya bila benar-benar melukai; saat Nyx kebal (dash) ia menembus
      if (hurtPlayer(run, b.damage)) b.alive = false
    }
  }
}
