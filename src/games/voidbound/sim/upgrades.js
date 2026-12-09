// Pilihan level-up, evolusi, dan hadiah Boss Chest. Setiap pilihan langsung mengubah angka yang dipakai
// simulasi (run.mods / run.skills / run.evolved); tidak ada pilihan yang hanya kosmetik.
import { expNeed } from './combat'
import { EV } from './events'
import { describeItem, giveItem, hasItem, itemDef, rarityIndex, rollItem } from './items'
import { GC_LEVELS, ORB_LEVELS, ULT_LEVELS } from './skills'

const pct = (v) => `${Math.round(v * 100)}%`

// ---------------------------------------------------------------- evolusi
// Syarat bisa berupa level skill dan (tahap equipment nanti) item yang dimiliki. Evolusi ditawarkan
// sebagai pilihan begitu semua syarat terpenuhi.
export const EVOLUTIONS = [
  {
    id: 'horizon',
    name: 'Event Horizon',
    from: 'Void Orb',
    requires: { skills: { orb: 5, gc: 3 }, items: [] },
    desc: 'Void Orb evolves: pierces 2 enemies and every hit collapses a small gravity well that damages and pulls nearby foes.',
  },
]

export function evolutionReady(run, evo) {
  if (run.evolved[evo.id]) return false
  for (const [skill, level] of Object.entries(evo.requires.skills)) if (run.skills[skill] < level) return false
  for (const item of evo.requires.items) if (!hasItem(run, item)) return false
  return true
}

function evolve(run, evo) {
  run.evolved[evo.id] = true
  run.events.push(EV.EVOLVE, run.player.x, run.player.z)
  run.announce = `EVOLUTION · ${evo.name.toUpperCase()}`
}

// ---------------------------------------------------------------- upgrade level-up

const skillUpgrade = (skill, name, levels, describe) => ({
  id: `${skill}-up`,
  kind: 'skill',
  name,
  max: levels.length - 1,
  rank: (run) => run.skills[skill],
  desc: (run) => describe(levels[run.skills[skill]], levels[run.skills[skill] + 1]),
  apply(run) {
    run.skills[skill]++
  },
})

export const UPGRADES = [
  skillUpgrade('orb', 'Void Orb', ORB_LEVELS, (a, b) =>
    b.count > a.count ? `Fire ${b.count} orbs per volley.` : `Orb damage ${a.damage} → ${b.damage}${b.interval < a.interval ? ', faster volleys' : ''}.`,
  ),
  skillUpgrade('gc', 'Gravity Collapse', GC_LEVELS, (a, b) =>
    [b.damage > a.damage && `damage ${a.damage} → ${b.damage}`, b.radius > a.radius && `radius ${a.radius} → ${b.radius}`, b.cooldown < a.cooldown && `cooldown ${a.cooldown}s → ${b.cooldown}s`]
      .filter(Boolean)
      .join(', ')
      .replace(/^./, (c) => c.toUpperCase()) + '.',
  ),
  skillUpgrade('ult', 'Black Hole', ULT_LEVELS, (a, b) => `Damage ${a.damage} → ${b.damage}, pull radius ${a.radius} → ${b.radius}.`),
  stat('damage', 'Void Power', 'All damage', 0.15, 5),
  stat('attackSpeed', 'Attack Speed', 'Void Orb fire rate', 0.12, 5),
  stat('projSpeed', 'Projectile Speed', 'Orb speed & reach', 0.15, 4),
  {
    id: 'max-hp',
    kind: 'stat',
    name: 'Max HP',
    max: 5,
    rank: (run) => run.ranks['max-hp'] ?? 0,
    desc: () => '+20 max HP and heal 20.',
    apply(run) {
      run.maxHp += 20
      run.hp = Math.min(run.maxHp, run.hp + 20)
    },
  },
  stat('move', 'Movement Speed', 'Movement speed', 0.08, 4),
  {
    id: 'crit-chance',
    kind: 'stat',
    name: 'Critical Chance',
    max: 5,
    rank: (run) => run.ranks['crit-chance'] ?? 0,
    desc: (run) => `Critical chance ${pct(run.mods.critChance)} → ${pct(run.mods.critChance + 0.06)}.`,
    apply(run) {
      run.mods.critChance += 0.06
    },
  },
  {
    id: 'crit-damage',
    kind: 'stat',
    name: 'Critical Damage',
    max: 4,
    rank: (run) => run.ranks['crit-damage'] ?? 0,
    desc: (run) => `Critical hits deal ${pct(run.mods.critDamage)} → ${pct(run.mods.critDamage + 0.25)}.`,
    apply(run) {
      run.mods.critDamage += 0.25
    },
  },
  stat('exp', 'EXP Gain', 'EXP gained', 0.12, 4),
  stat('magnet', 'Pickup Radius', 'EXP pickup radius', 0.3, 3),
]

function stat(key, name, label, step, max) {
  return {
    id: key,
    kind: 'stat',
    name,
    max,
    rank: (run) => run.ranks[key] ?? 0,
    desc: (run) => `${label} +${Math.round(step * 100)}% (now ${pct(run.mods[key])}).`,
    apply(run) {
      run.mods[key] += step
    },
  }
}

const HEAL = {
  id: 'void-essence',
  kind: 'stat',
  name: 'Void Essence',
  max: Infinity,
  rank: () => 0,
  desc: () => 'Restore 35% HP.',
  apply(run) {
    run.hp = Math.min(run.maxHp, run.hp + run.maxHp * 0.35)
  },
}

const shuffle = (run, list) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(run.rand() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

const toChoice = (run, u) => ({ id: u.id, kind: u.kind, name: u.name, desc: u.desc(run), rank: u.rank(run), max: u.max })

/** Tiga pilihan acak yang masih bisa diambil; evolusi yang siap selalu ikut ditawarkan. */
export function rollLevelChoices(run) {
  const evo = EVOLUTIONS.filter((e) => evolutionReady(run, e)).map((e) => ({ id: `evo-${e.id}`, kind: 'evolution', name: e.name, desc: e.desc, rank: 0, max: 1 }))
  const open = shuffle(run, UPGRADES.filter((u) => u.rank(run) < u.max))
  const picks = [...evo, ...open.map((u) => toChoice(run, u))].slice(0, 3)
  if (picks.length < 3) picks.push(toChoice(run, HEAL))
  return picks
}

// ---------------------------------------------------------------- hadiah Boss Chest

export const REWARDS = [
  {
    id: 'abyssal-heart',
    name: 'Abyssal Heart',
    desc: () => '+30 max HP and fully restore HP.',
    ok: () => true,
    apply(run) {
      run.maxHp += 30
      run.hp = run.maxHp
    },
  },
  {
    id: 'wardens-fury',
    name: "Warden's Fury",
    desc: () => 'Temporary: +60% damage for 60 seconds.',
    ok: () => true,
    apply(run) {
      run.buffs.fury = 60
    },
  },
  {
    id: 'ancient-knowledge',
    name: 'Ancient Knowledge',
    desc: () => 'Gain 2 instant level-ups.',
    ok: () => true,
    apply(run) {
      for (let i = 0; i < 2; i++) {
        run.level++
        run.pendingLevels++
        run.events.push(EV.LEVEL, run.player.x, run.player.z, run.level)
      }
      run.exp = 0
      run.need = expNeed(run.level)
    },
  },
  {
    id: 'void-tide',
    name: 'Void Tide',
    desc: () => 'Black Hole fully charged and +20% charge rate.',
    ok: () => true,
    apply(run) {
      run.ult.charge = 100
      run.mods.ultCharge += 0.2
    },
  },
]

/** Pilihan equipment sebagai hadiah. null bila semua yang cocok sudah dimiliki. */
function itemChoice(run, rarity, taken) {
  const item = rollItem(run, rarity, taken)
  if (!item) return null
  taken.push(item.id)
  const d = describeItem(item)
  return { id: `item:${item.id}:${item.rarity}`, kind: 'equipment', name: d.name, desc: d.desc, rarity: item.rarity, item: item.id, synergy: d.synergy }
}

/** Boss Chest: 3 pilihan campuran — equipment Epic/Legendary, hadiah khusus, dan satu lagi acak. */
export function rollChestChoices(run) {
  const evo = EVOLUTIONS.filter((e) => evolutionReady(run, e)).map((e) => ({ id: `evo-${e.id}`, kind: 'evolution', name: e.name, desc: e.desc }))
  const pool = shuffle(run, REWARDS.filter((r) => r.ok(run))).map((r) => ({ id: r.id, kind: 'reward', name: r.name, desc: r.desc(run) }))
  const taken = []
  const first = itemChoice(run, run.rand() < 0.35 ? 'legendary' : 'epic', taken)
  const second = run.rand() < 0.5 ? itemChoice(run, run.rand() < 0.5 ? 'epic' : 'rare', taken) : null
  return [...evo, first, pool.shift(), second, ...pool].filter(Boolean).slice(0, 3)
}

/** Terapkan pilihan (level-up atau peti). Mengembalikan true bila id dikenal. */
export function applyChoice(run, id) {
  if (id.startsWith('item:')) {
    const [, item, rarity] = id.split(':')
    if (!itemDef(item) || rarityIndex(rarity) < 0) return false
    giveItem(run, { id: item, rarity })
    return true
  }
  if (id.startsWith('evo-')) {
    const evo = EVOLUTIONS.find((e) => `evo-${e.id}` === id)
    if (!evo || !evolutionReady(run, evo)) return false
    evolve(run, evo)
    return true
  }
  const up = UPGRADES.find((u) => u.id === id) ?? (id === HEAL.id ? HEAL : null)
  if (up) {
    up.apply(run)
    if (up.kind === 'stat') run.ranks[up.id] = (run.ranks[up.id] ?? 0) + 1
    return true
  }
  const reward = REWARDS.find((r) => r.id === id)
  if (reward) {
    reward.apply(run)
    return true
  }
  return false
}
