// Kemampuan Nyx: Void Orb (otomatis), Gravity Collapse (otomatis, cooldown), Black Hole (ultimate, Q).
// Basic attack tidak memberi status apa pun (tanpa stun/freeze/knockback). Tarikan hanya dari skill.
import { damageBoss, damageEnemy, rollDamage } from './combat'
import { EV } from './events'

// ---------------------------------------------------------------- tabel level

export const ORB_LEVELS = [
  null,
  { damage: 14, count: 1, interval: 0.72 },
  { damage: 17, count: 1, interval: 0.7 },
  { damage: 17, count: 2, interval: 0.68 },
  { damage: 21, count: 2, interval: 0.64 },
  { damage: 25, count: 3, interval: 0.58 },
]
export const ORB = { speed: 16, life: 1.1, radius: 0.32, range: 15 }

export const GC_LEVELS = [
  null,
  { radius: 4, damage: 30, cooldown: 6.5 },
  { radius: 4.6, damage: 38, cooldown: 6.5 },
  { radius: 4.6, damage: 46, cooldown: 5.5 },
  { radius: 5.3, damage: 56, cooldown: 5.5 },
  { radius: 5.6, damage: 72, cooldown: 4.5 },
]
export const GC = { pull: 1.0, castRange: 9 }

export const ULT_LEVELS = [
  null,
  { damage: 220, dps: 30, radius: 10 },
  { damage: 290, dps: 40, radius: 10.5 },
  { damage: 360, dps: 50, radius: 11.5 },
]
// fase Black Hole (detik nyata): melambat & berkumpul → tarik → ledak
export const ULT = { gather: 0.7, pull: 2.2, boom: 0.5, slow: 0.3 }

// Event Horizon (evolusi Void Orb): orb menembus 2 musuh dan tiap kena memicu runtuhan gravitasi kecil
export const HORIZON = { pierce: 2, radius: 1.9, splash: 0.4, pull: 6 }

const near = new Int32Array(96)

// ---------------------------------------------------------------- bantuan

/** Cari musuh dengan tetangga terbanyak dalam `radius`, di dalam `range` dari (x, z). */
function densest(run, x, z, range, radius) {
  const { enemies, grid } = run
  const n = grid.query(x, z, range, near)
  let best = null
  let bestScore = 0
  // batasi sampel agar biaya tetap kecil saat musuh sangat banyak
  const step = Math.max(1, Math.floor(n / 24))
  for (let s = 0; s < n; s += step) {
    const e = enemies[near[s]]
    if (!e.alive) continue
    const ex = e.x - x
    const ez = e.z - z
    if (ex * ex + ez * ez > range * range) continue
    let score = 1
    for (let j = 0; j < n; j++) {
      const o = enemies[near[j]]
      if (o === e || !o.alive) continue
      const ox = o.x - e.x
      const oz = o.z - e.z
      if (ox * ox + oz * oz < radius * radius) score++
    }
    if (score > bestScore) {
      bestScore = score
      best = e
    }
  }
  const b = run.boss
  if (b && b.alive && Math.hypot(b.x - x, b.z - z) < range && bestScore < 3) return b
  return best
}

/** Tarik musuh (dan boss, lebih lemah) di sekitar (x, z) ke pusat. Kecepatan tarik tidak melewati pusat. */
function pull(run, x, z, radius, strength, dt) {
  const { enemies, grid } = run
  const n = grid.query(x, z, radius, near)
  for (let j = 0; j < n; j++) {
    const e = enemies[near[j]]
    if (!e.alive) continue
    const dx = x - e.x
    const dz = z - e.z
    const d = Math.hypot(dx, dz)
    if (d > radius || d < 0.35) continue
    const s = Math.min(strength * (0.45 + 0.55 * (1 - d / radius)), (d * 0.8) / dt)
    e.pullX += (dx / d) * s
    e.pullZ += (dz / d) * s
  }
  const b = run.boss
  if (b && b.alive) {
    const dx = x - b.x
    const dz = z - b.z
    const d = Math.hypot(dx, dz)
    if (d < radius && d > 0.5) {
      b.pullX += (dx / d) * strength * 0.12
      b.pullZ += (dz / d) * strength * 0.12
    }
  }
}

/** Damage area: semua musuh dalam radius (dan boss). */
export function blast(run, x, z, radius, damage, bossDamage = damage) {
  const { enemies, grid } = run
  const n = grid.query(x, z, radius, near)
  for (let j = 0; j < n; j++) {
    const e = enemies[near[j]]
    if (!e.alive) continue
    const r = radius + e.r
    const dx = e.x - x
    const dz = e.z - z
    if (dx * dx + dz * dz <= r * r) damageEnemy(run, e, rollDamage(run, damage))
  }
  const b = run.boss
  if (b && b.alive && Math.hypot(b.x - x, b.z - z) <= radius + b.r) damageBoss(run, rollDamage(run, bossDamage))
}

// ---------------------------------------------------------------- Void Orb

export function createOrbs(capacity) {
  return Array.from({ length: capacity }, () => ({ alive: false, x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0, life: 0, damage: 0, pierce: 0, bounces: 0, hits: new Int16Array(10), hitCount: 0, hitBoss: false, big: false }))
}

const targets = []
function pickTargets(run, count) {
  const p = run.player
  targets.length = 0
  const { enemies } = run
  // pilih `count` musuh terdekat berbeda (pencarian linear kecil, hanya saat menembak)
  for (let k = 0; k < count; k++) {
    let best = null
    let bestD = ORB.range * ORB.range
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]
      if (!e.alive || targets.includes(e)) continue
      const dx = e.x - p.x
      const dz = e.z - p.z
      const d2 = dx * dx + dz * dz
      if (d2 < bestD) {
        bestD = d2
        best = e
      }
    }
    const b = run.boss
    if (b && b.alive && !targets.includes(b)) {
      const d2 = (b.x - p.x) ** 2 + (b.z - p.z) ** 2
      if (d2 < bestD) best = b
    }
    if (!best) break
    targets.push(best)
  }
  // orb tambahan tanpa target baru: bidik ulang target yang sama (tetap berguna melawan boss)
  for (let k = targets.length; k < count && targets.length; k++) targets.push(targets[k % targets.length])
  // saat boss dalam jangkauan, satu orb tiap tembakan (bila > 1 orb) selalu untuk boss: monster kecil
  // tidak bisa "menyerap" semua serangan sehingga boss tetap bisa dikalahkan
  const b = run.boss
  if (count > 1 && b && b.alive && !targets.includes(b) && (b.x - p.x) ** 2 + (b.z - p.z) ** 2 < ORB.range * ORB.range) targets[targets.length - 1] = b
  return targets
}

function launchOrb(run, tx, tz, spread, big) {
  const p = run.player
  const list = run.orbs
  for (let i = 0; i < list.length; i++) {
    const o = list[i]
    if (o.alive) continue
    let dx = tx - p.x
    let dz = tz - p.z
    const d = Math.hypot(dx, dz) || 1
    dx /= d
    dz /= d
    if (spread) {
      const c = Math.cos(spread)
      const s = Math.sin(spread)
      const rx = dx * c - dz * s
      dz = dx * s + dz * c
      dx = rx
    }
    const speed = ORB.speed * run.mods.projSpeed
    o.alive = true
    o.x = o.px = p.x
    o.z = o.pz = p.z
    o.vx = dx * speed
    o.vz = dz * speed
    o.life = ORB.life * Math.max(1, 1 / run.mods.projSpeed) + 0.15
    o.big = big
    o.damage = ORB_LEVELS[run.skills.orb].damage * (1 + run.gear.orbDamage) * (big ? 3 : 1)
    o.pierce = (run.evolved.horizon ? HORIZON.pierce : 0) + (big ? 3 : 0)
    o.bounces = run.gear.bounces
    o.hitCount = 0
    o.hitBoss = false
    run.totals.orbsFired++
    run.events.push(EV.ORB_FIRE, p.x, p.z)
    return
  }
}

export function stepOrbSkill(run, dt) {
  const lv = ORB_LEVELS[run.skills.orb]
  run.orbTimer -= dt * run.mods.attackSpeed
  if (run.orbTimer > 0) return
  const list = pickTargets(run, lv.count + run.gear.orbs)
  if (!list.length) {
    run.orbTimer = 0.1 // belum ada sasaran: periksa lagi sebentar
    return
  }
  for (let k = 0; k < list.length; k++) {
    const t = list[k]
    // orb yang membidik target sama disebar sedikit supaya terlihat sebagai tembakan terpisah
    const repeat = k > 0 && list[k] === list[k - 1]
    // Void Ring legendary: tembakan ke-N membawa satu orb yang diperkuat
    const big = k === 0 && run.gear.empowerEvery > 0 && ++run.volleys % run.gear.empowerEvery === 0
    launchOrb(run, t.x, t.z, repeat ? (k % 2 ? 0.12 : -0.12) : 0, big)
  }
  run.orbTimer += lv.interval
}

const alreadyHit = (o, i) => {
  for (let k = 0; k < o.hitCount; k++) if (o.hits[k] === i) return true
  return false
}

/** Setelah mengenai sesuatu: tembus, lalu memantul (Black Prism), lalu habis. */
function spendOrb(run, o) {
  if (o.pierce > 0) {
    o.pierce--
    return
  }
  if (o.bounces > 0) {
    const n = run.grid.query(o.x, o.z, 8, near)
    let best = null
    let bestD = 64
    for (let j = 0; j < n; j++) {
      const e = run.enemies[near[j]]
      if (!e.alive || alreadyHit(o, e.i)) continue
      const d2 = (e.x - o.x) ** 2 + (e.z - o.z) ** 2
      if (d2 < bestD) {
        bestD = d2
        best = e
      }
    }
    if (best) {
      const speed = Math.hypot(o.vx, o.vz)
      const d = Math.sqrt(bestD) || 1
      o.vx = ((best.x - o.x) / d) * speed
      o.vz = ((best.z - o.z) / d) * speed
      o.life = d / speed + 0.2
      o.damage *= run.gear.bounceKeep
      o.bounces--
      run.events.push(EV.BOUNCE, o.x, o.z)
      return
    }
  }
  o.alive = false
}

// salinan: pencarian pantulan & ledakan memakai buffer `near` yang sama
const hitList = new Int32Array(96)

function hitOrb(run, o, e) {
  damageEnemy(run, e, rollDamage(run, o.damage))
  const crit = run.lastCrit
  if (run.evolved.horizon) horizonBurst(run, e.x, e.z, o.damage)
  // Critical Core legendary: kritikal meledak kecil
  if (crit && run.gear.critBurst) {
    run.events.push(EV.HORIZON, e.x, e.z, 2.2)
    blast(run, e.x, e.z, 2.2, o.damage * 0.5)
  }
  if (o.hitCount < o.hits.length) o.hits[o.hitCount++] = e.i
  spendOrb(run, o)
}

function horizonBurst(run, x, z, base) {
  run.events.push(EV.HORIZON, x, z, HORIZON.radius)
  const { enemies, grid } = run
  const n = grid.query(x, z, HORIZON.radius, near)
  for (let j = 0; j < n; j++) {
    const e = enemies[near[j]]
    if (!e.alive) continue
    const dx = x - e.x
    const dz = z - e.z
    const d = Math.hypot(dx, dz)
    if (d > HORIZON.radius + e.r || d < 0.05) continue
    damageEnemy(run, e, rollDamage(run, base * HORIZON.splash))
    e.pullX += (dx / d) * HORIZON.pull
    e.pullZ += (dz / d) * HORIZON.pull
  }
}

export function stepOrbs(run, dt) {
  const { enemies, grid } = run
  for (let i = 0; i < run.orbs.length; i++) {
    const o = run.orbs[i]
    if (!o.alive) continue
    o.px = o.x
    o.pz = o.z
    o.x += o.vx * dt
    o.z += o.vz * dt
    o.life -= dt
    if (o.life <= 0) {
      o.alive = false
      continue
    }
    const n = grid.query(o.x, o.z, ORB.radius + 0.75, near)
    hitList.set(near.subarray(0, n))
    const vx = o.vx
    const vz = o.vz
    for (let j = 0; j < n && o.alive && o.vx === vx && o.vz === vz; j++) {
      const e = enemies[hitList[j]]
      if (!e.alive || alreadyHit(o, e.i)) continue
      const r = ORB.radius + e.r
      const dx = e.x - o.x
      const dz = e.z - o.z
      if (dx * dx + dz * dz < r * r) hitOrb(run, o, e)
    }
    const b = run.boss
    if (o.alive && b && b.alive && !o.hitBoss && Math.hypot(b.x - o.x, b.z - o.z) < ORB.radius + b.r) {
      damageBoss(run, rollDamage(run, o.damage))
      if (run.evolved.horizon) horizonBurst(run, o.x, o.z, o.damage)
      o.hitBoss = true
      spendOrb(run, o)
    }
  }
}

// ---------------------------------------------------------------- Gravity Collapse

export function stepGravity(run, dt) {
  const g = run.gc
  const lv = GC_LEVELS[run.skills.gc]
  if (!g.active) {
    if (g.cd > 0) g.cd -= dt
    if (g.cd > 0) return
    const p = run.player
    const target = densest(run, p.x, p.z, GC.castRange, lv.radius)
    if (!target) return // tidak ada musuh dekat: skill menunggu (tidak terbuang)
    g.active = true
    g.echoed = false
    g.t = 0
    g.x = target.x
    g.z = target.z
    g.radius = lv.radius * (1 + run.gear.gcRadius)
    run.totals.gcCasts++
    run.events.push(EV.GC_START, g.x, g.z, g.radius)
    return
  }
  g.t += dt
  pull(run, g.x, g.z, g.radius * 1.3, 9 * (1 + run.gear.gcPull), dt)
  if (g.t >= GC.pull) {
    blast(run, g.x, g.z, g.radius * 1.1, lv.damage * (g.echoed ? 0.6 : 1))
    run.events.push(EV.GC_BOOM, g.x, g.z, g.radius)
    run.shake = Math.min(1, run.shake + 0.25)
    if (run.gear.gcEcho && !g.echoed) {
      g.echoed = true
      g.t = GC.pull - 0.35
      return
    }
    g.active = false
    g.cd = lv.cooldown * run.mods.cooldown * (1 - run.gear.gcCooldown)
  }
}

// ---------------------------------------------------------------- Black Hole (ultimate)

export function canUlt(run) {
  return run.state === 'play' && !run.ult.active && run.ult.charge >= 100
}

export function startUlt(run) {
  if (!canUlt(run)) return false
  const u = run.ult
  const p = run.player
  const target = densest(run, p.x, p.z, 10, 4)
  u.active = true
  u.radius = ULT_LEVELS[run.skills.ult].radius * (1 + run.gear.ultRadius)
  u.pullTime = ULT.pull + run.gear.ultTime
  u.phase = 'gather'
  u.t = 0
  // di tengah kerumunan terdekat; tanpa musuh: sedikit di depan Nyx
  u.x = target ? target.x * 0.6 + p.x * 0.4 : p.x + p.dirX * 3
  u.z = target ? target.z * 0.6 + p.z * 0.4 : p.z + p.dirZ * 3
  run.totals.ultCasts++
  run.events.push(EV.ULT_START, u.x, u.z)
  return true
}

/** realDt = waktu nyata; mengatur run.timeScale (gerak lambat saat energi berkumpul). */
export function stepUlt(run, realDt) {
  const u = run.ult
  if (!u.active) {
    run.timeScale = 1
    return
  }
  const lv = ULT_LEVELS[run.skills.ult]
  u.t += realDt
  if (u.phase === 'gather') {
    run.timeScale = ULT.slow
    if (u.t >= ULT.gather) {
      u.phase = 'pull'
      u.t = 0
      u.tick = 0
      run.events.push(EV.ULT_FORM, u.x, u.z, u.radius)
    }
  } else if (u.phase === 'pull') {
    run.timeScale = 1
    pull(run, u.x, u.z, u.radius, 14, realDt)
    u.tick += realDt
    if (u.tick >= 0.25) {
      u.tick -= 0.25
      blast(run, u.x, u.z, u.radius * 0.45, lv.dps * 0.25, lv.dps * 0.25)
    }
    if (u.t >= u.pullTime) {
      u.phase = 'boom'
      u.t = 0
      const boom = lv.damage * (1 + run.gear.ultDamage)
      blast(run, u.x, u.z, u.radius * 1.05, boom, boom * 0.8)
      run.shake = 1
      run.events.push(EV.ULT_BOOM, u.x, u.z, u.radius)
    }
  } else if (u.t >= ULT.boom) {
    u.active = false
    u.phase = ''
    u.charge = run.gear.ultRefund
    run.events.push(EV.ULT_END, u.x, u.z)
  }
}
