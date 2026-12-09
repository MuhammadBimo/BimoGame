// Aturan damage, EXP, dan drop. Semua sumber damage lewat sini supaya i-frame, kritikal, statistik run,
// dan pengisian Black Hole selalu konsisten.
import { EV } from './events'

export const HURT_COOLDOWN = 0.7 // detik kebal setelah Nyx terkena (tidak ada damage per frame)
/** Jenis item sementara (efeknya di chests.js). */
export const DROP_KINDS = ['health', 'exp', 'damage', 'speed', 'ult']
const DROP_LIFE = 30
const DROP_CHANCE = 0.015 // monster biasa; elite selalu menjatuhkan satu

/** Kebutuhan EXP untuk naik dari `level` ke level berikutnya. */
export const expNeed = (level) => Math.floor(5 + (level - 1) * 3 + (level - 1) ** 2 * 0.4)

/** Nyx terkena serangan. Mengembalikan true bila damage benar-benar masuk. */
export function hurtPlayer(run, amount) {
  if (run.state !== 'play') return false
  const p = run.player
  if (p.invuln > 0 || run.hurtT > 0 || run.ult.active || run.god) return false
  // Cursed Mirror: sebagian damage tidak diterima, melainkan dipantulkan (diproses di run.js)
  const mirrored = amount * run.gear.mirror
  run.reflect += mirrored
  const dealt = Math.min(run.hp, amount - mirrored)
  run.hp -= dealt
  run.totals.damageTaken += dealt
  run.hurtT = HURT_COOLDOWN
  run.shake = Math.min(1, run.shake + 0.45)
  run.events.push(EV.HURT, p.x, p.z, dealt)
  if (run.hp <= 0 && run.gear.revive && !run.revived) {
    // Abyss Pendant legendary: sekali per run
    run.revived = true
    run.hp = run.maxHp * 0.35
    run.hurtT = 2.2
    run.announce = 'THE PENDANT REFUSES DEATH'
    run.events.push(EV.HEAL, p.x, p.z)
  } else if (run.hp <= 0) {
    run.hp = 0
    run.state = 'dying'
    run.deathT = 0
    run.events.push(EV.DEATH, p.x, p.z)
  }
  return true
}

/** Hitung damage keluar dari Nyx (pengali + kritikal). Mengembalikan damage; `run.lastCrit` diisi. */
export function rollDamage(run, base) {
  const m = run.mods
  const g = run.gear
  const crit = run.rand() < m.critChance + g.critChance
  run.lastCrit = crit
  // bonus sementara dijumlahkan (tidak saling mengalikan)
  const b = run.buffs
  const buff = 1 + (b.fury > 0 ? 0.6 : 0) + (b.might > 0 ? 0.35 : 0) + (b.veil > 0 ? 0.25 : 0)
  return base * m.damage * (1 + g.damage + run.soulBonus) * buff * (crit ? m.critDamage + g.critDamage : 1)
}

export function damageEnemy(run, e, amount) {
  if (!e.alive) return
  const dealt = Math.min(e.hp, amount)
  e.hp -= amount
  e.flash = 0.12
  run.totals.damageDealt += dealt
  run.events.push(EV.HIT, e.x, e.z, amount, run.lastCrit ? 1 : 0)
  if (e.hp <= 0) killEnemy(run, e)
}

export function killEnemy(run, e) {
  e.alive = false
  e.dying = 0.4
  e.wind = 0
  run.enemyCount--
  run.totals.kills++
  dropGem(run, e.x, e.z, e.exp)
  chargeUlt(run, e.elite ? 5 : 0.8)
  if (e.elite || run.rand() < DROP_CHANCE) spawnDrop(run, e.x, e.z, DROP_KINDS[Math.floor(run.rand() * DROP_KINDS.length)])
  run.events.push(EV.KILL, e.x, e.z, e.type.index, e.elite ? 1 : 0)
}

export function damageBoss(run, amount) {
  const b = run.boss
  if (!b || !b.alive || b.invuln > 0) return
  const dealt = Math.min(b.hp, amount)
  b.hp -= amount
  b.flash = 0.1
  run.totals.damageDealt += dealt
  chargeUlt(run, dealt * 0.02)
  run.events.push(EV.HIT, b.x, b.z, amount, run.lastCrit ? 1 : 0)
  if (b.hp <= 0) b.hp = 0 // kematian diurus boss.js (animasi, hadiah, peti)
}

export function chargeUlt(run, amount) {
  if (run.ult.active) return
  run.ult.charge = Math.min(100, run.ult.charge + amount * run.mods.ultCharge * (1 + run.gear.ultCharge))
}

/** Item sementara di tanah. Jumlahnya dibatasi: bila penuh, yang paling lama diganti. */
export function spawnDrop(run, x, z, kind) {
  let slot = run.drops[0]
  for (const d of run.drops) {
    if (!d.alive) {
      slot = d
      break
    }
    if (d.life < slot.life) slot = d
  }
  slot.alive = true
  slot.kind = kind
  slot.x = x
  slot.z = z
  slot.life = DROP_LIFE
}

/** Kristal EXP. Bila kolam penuh, nilainya digabung ke kristal yang sudah ada (EXP tidak pernah hilang). */
export function dropGem(run, x, z, value) {
  const gems = run.gems
  for (let i = 0; i < gems.length; i++) {
    const g = gems[i]
    if (g.alive) continue
    g.alive = true
    g.x = g.px = x
    g.z = g.pz = z
    g.value = value
    g.pulled = false
    g.vx = g.vz = 0
    g.age = 0
    return
  }
  const g = gems[Math.floor(run.rand() * gems.length)]
  g.value += value
}

export function gainExp(run, amount) {
  run.exp += amount * run.mods.exp
  while (run.exp >= run.need) {
    run.exp -= run.need
    run.level++
    run.need = expNeed(run.level)
    run.pendingLevels++
    run.events.push(EV.LEVEL, run.player.x, run.player.z, run.level)
  }
}
