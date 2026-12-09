// Peti (Common, Rare, Cursed, Boss) dan item sementara yang jatuh di arena.
// run.chests[0] = run.chest = Boss Chest (dipakai boss.js); sisanya dijadwalkan director.
import { chargeUlt, DROP_KINDS, dropGem, gainExp, spawnDrop } from './combat'
import { CURSE, ENEMY_TYPES, spawnEnemy } from './enemies'
import { EV } from './events'
import { giveItem, itemDef, rarityOf, rollItem } from './items'

export const CHEST = { reach: 1.9, opening: 1.2, detect: 18 }

export const CHEST_TYPES = {
  common: { name: 'Common Chest', color: '#b8b3cc', first: 25, every: 45 },
  rare: { name: 'Rare Chest', color: '#58b7ff', first: 80, every: 100 },
  cursed: { name: 'Cursed Chest', color: '#ff4d6d', first: 120, every: 130 },
  boss: { name: 'Boss Chest', color: '#ffb648' },
}
export { CURSE, DROP_KINDS }
export const DROPS = {
  health: { name: 'Health Orb', color: '#ff5c8a', heal: 0.25 },
  exp: { name: 'EXP Orb', color: '#5ee6ff' },
  damage: { name: 'Damage Boost', color: '#ff9b45', time: 12, bonus: 0.35 },
  speed: { name: 'Speed Boost', color: '#7dffb0', time: 10, bonus: 0.3 },
  ult: { name: 'Ultimate Orb', color: '#c58bff', charge: 25 },
}
const PICKUP_RADIUS = 1.35

const emptyChest = (type) => ({ active: false, type, state: 'closed', t: 0, x: 0, z: 0, discovered: false, declined: false })
export const createChests = () => [emptyChest('boss'), emptyChest('common'), emptyChest('rare'), emptyChest('cursed')]
export const createDrops = (capacity = 12) => Array.from({ length: capacity }, () => ({ alive: false, kind: 'health', x: 0, z: 0, life: 0 }))

export function placeChest(run, type, x, z) {
  const c = run.chests.find((chest) => chest.type === type)
  Object.assign(c, emptyChest(type), { active: true, x, z })
  run.events.push(EV.CHEST_SPAWN, x, z)
  return c
}

/** Efek item sementara. Mengembalikan false bila belum berguna (item tetap di tanah). */
export function takeDrop(run, kind) {
  const d = DROPS[kind]
  if (kind === 'health') {
    if (run.hp >= run.maxHp) return false
    run.hp = Math.min(run.maxHp, run.hp + run.maxHp * d.heal)
  } else if (kind === 'exp') gainExp(run, 6 + run.level * 2)
  else if (kind === 'ult') chargeUlt(run, d.charge / (run.mods.ultCharge * (1 + run.gear.ultCharge)))
  // boost tidak menumpuk: durasi diisi ulang, kekuatannya tetap
  else if (kind === 'damage') run.buffs.might = Math.max(run.buffs.might, d.time)
  else if (kind === 'speed') run.buffs.haste = Math.max(run.buffs.haste, d.time)
  return true
}

export function stepDrops(run, dt) {
  const p = run.player
  for (let i = 0; i < run.drops.length; i++) {
    const d = run.drops[i]
    if (!d.alive) continue
    d.life -= dt
    if (d.life <= 0) {
      d.alive = false
      continue
    }
    if (Math.hypot(p.x - d.x, p.z - d.z) < PICKUP_RADIUS && takeDrop(run, d.kind)) {
      d.alive = false
      run.events.push(EV.ITEM, d.x, d.z, DROP_KINDS.indexOf(d.kind))
    }
  }
}

/** Dekati peti → mulai membuka (atau, untuk Cursed Chest, minta persetujuan dulu). */
export function stepChests(run) {
  const p = run.player
  for (let i = 0; i < run.chests.length; i++) {
    const c = run.chests[i]
    if (!c.active || c.state !== 'closed') continue
    const d = Math.hypot(p.x - c.x, p.z - c.z)
    if (d < CHEST.detect) c.discovered = true
    if (c.declined && d > CHEST.reach + 1.5) c.declined = false
    if (d >= CHEST.reach || c.declined || run.state !== 'play') continue
    run.opening = c
    if (c.type === 'cursed') {
      run.state = 'choice'
      run.choice = {
        kind: 'cursed',
        options: [
          { id: 'open', kind: 'cursed', name: 'Buka kutukannya', desc: `Dapatkan equipment Epic atau Legendary. Akibatnya: selama ${CURSE.time} detik semua monster lebih cepat dan agresif, dan ${CURSE.wave} monster langsung muncul di sekitarmu.` },
          { id: 'leave', kind: 'stat', name: 'Tinggalkan', desc: 'Tidak terjadi apa-apa. Peti tetap di tempatnya.' },
        ],
      }
    } else startOpening(run, c)
  }
}

export function startOpening(run, c) {
  c.state = 'opening'
  c.t = 0
  run.opening = c
  run.state = 'chest-opening'
  run.events.push(EV.CHEST_OPEN, c.x, c.z)
}

function curse(run) {
  run.curse = CURSE.time
  const p = run.player
  for (let i = 0; i < CURSE.wave; i++) {
    const a = (i / CURSE.wave) * Math.PI * 2
    const type = ENEMY_TYPES[i % 4 === 3 ? 1 : 0]
    spawnEnemy(run, type, p.x + Math.cos(a) * 9, p.z + Math.sin(a) * 8, run.director.scale)
  }
  run.events.push(EV.CURSE, p.x, p.z)
}

function giveOrExp(run, rarity) {
  const item = rollItem(run, rarity)
  if (item) {
    giveItem(run, item)
    return `${rarityOf(rarity).name.toUpperCase()} · ${itemDef(item.id).name.toUpperCase()}`
  }
  gainExp(run, 20 + run.level * 4) // semua equipment di rarity ini sudah dimiliki
  return 'EXP SURGE'
}

/** Isi peti non-boss diberikan saat animasi buka selesai. Mengembalikan teks pengumuman. */
export function grantChest(run, c) {
  c.active = false
  const roll = run.rand()
  if (c.type === 'common') {
    if (roll < 0.4) {
      for (let i = 0; i < 2; i++) spawnDrop(run, c.x + (i ? 1.4 : -1.4), c.z + 1.2, DROP_KINDS[Math.floor(run.rand() * DROP_KINDS.length)])
      return 'CONSUMABLES'
    }
    if (roll < 0.7) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        dropGem(run, c.x + Math.cos(a) * 1.6, c.z + Math.sin(a) * 1.6, 2 + run.level * 0.5)
      }
      return 'EXP CACHE'
    }
    return giveOrExp(run, 'common')
  }
  if (c.type === 'rare') return giveOrExp(run, roll < 0.75 ? 'rare' : 'epic')
  curse(run)
  return `CURSED · ${giveOrExp(run, roll < 0.7 ? 'epic' : 'legendary')}`
}
