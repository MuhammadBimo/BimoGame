// Equipment (maks. 6 slot, hanya selama satu run) dan synergy.
//
// Menambah equipment = menambah satu entri di ITEMS. Efek TIDAK mengubah angka secara permanen:
// recompute() menghitung ulang `run.gear` dari isi slot + synergy setiap kali isi slot berubah, jadi
// melepas atau mengganti equipment otomatis menghilangkan efeknya. Simulasi hanya membaca run.gear.
import { EV } from './events'

export const MAX_SLOTS = 6

export const RARITIES = [
  { id: 'common', name: 'Common', color: '#b8b3cc' },
  { id: 'rare', name: 'Rare', color: '#58b7ff' },
  { id: 'epic', name: 'Epic', color: '#c66bff' },
  { id: 'legendary', name: 'Legendary', color: '#ffb648' },
]
export const rarityIndex = (id) => RARITIES.findIndex((r) => r.id === id)
export const rarityOf = (id) => RARITIES[rarityIndex(id)] ?? RARITIES[0]

/** Statistik gabungan dari equipment. Nilai netral = tanpa equipment. */
export function emptyGear() {
  return {
    damage: 0, // pengali damage tambahan (0.1 = +10%)
    move: 0,
    maxHp: 0,
    critChance: 0,
    critDamage: 0,
    ultCharge: 0,
    // Void Orb
    orbs: 0, // tambahan orb per tembakan
    orbDamage: 0,
    bounces: 0,
    bounceKeep: 0.7, // damage yang tersisa tiap pantulan
    empowerEvery: 0, // tiap N tembakan, satu orb diperkuat (Void Ring legendary)
    critBurst: false,
    // Gravity Collapse
    gcRadius: 0,
    gcCooldown: 0, // pengurangan cooldown (0.2 = -20%)
    gcEcho: false,
    gcPull: 0,
    // Black Hole
    ultTime: 0, // detik tambahan fase tarik
    ultRadius: 0,
    ultDamage: 0,
    ultRefund: 0,
    // dash
    dashCooldown: 0,
    dashBurst: 0, // damage ledakan dash (0 = tidak ada)
    dashRadius: 0,
    dashClearsBullets: false,
    dashMight: 0, // detik bonus damage setelah dash
    // lain-lain
    soulEvery: 0, // pulih HP tiap N kill
    soulGrow: false,
    mirror: 0, // bagian damage yang dipantulkan
    revive: false,
  }
}

const pct = (v) => `${Math.round(v * 100)}%`

// values[i] sejajar dengan RARITIES; null = equipment tidak ada di rarity itu
export const ITEMS = [
  {
    id: 'void-ring',
    name: 'Void Ring',
    values: [0.1, 0.18, 0.28, 0.4],
    desc: (v) => `Damage semua serangan +${pct(v)}.`,
    legend: 'Tiap 8 tembakan, satu Void Orb diperkuat: damage ×3 dan menembus 3 musuh.',
    apply(g, v, legendary) {
      g.damage += v
      if (legendary) g.empowerEvery = 8
    },
  },
  {
    id: 'phantom-boots',
    name: 'Phantom Boots',
    values: [0.08, 0.12, 0.17, 0.22],
    desc: (v) => `Kecepatan gerak +${pct(v)}.`,
    legend: 'Cooldown dash -35%.',
    apply(g, v, legendary) {
      g.move += v
      if (legendary) g.dashCooldown += 0.35
    },
  },
  {
    id: 'abyss-pendant',
    name: 'Abyss Pendant',
    values: [20, 35, 55, 80],
    desc: (v) => `HP maksimum +${v}.`,
    legend: 'Sekali per run, pukulan mematikan menyisakan 35% HP.',
    apply(g, v, legendary) {
      g.maxHp += v
      if (legendary) g.revive = true
    },
  },
  {
    id: 'critical-core',
    name: 'Critical Core',
    values: [[0.06, 0.1], [0.1, 0.2], [0.15, 0.35], [0.2, 0.5]],
    desc: ([c, d]) => `Peluang kritikal +${pct(c)}, damage kritikal +${pct(d)}.`,
    legend: 'Void Orb yang kritikal meledak dan melukai musuh di sekitarnya.',
    apply(g, [c, d], legendary) {
      g.critChance += c
      g.critDamage += d
      if (legendary) g.critBurst = true
    },
  },
  {
    id: 'soul-battery',
    name: 'Soul Battery',
    values: [0.2, 0.35, 0.55, 0.8],
    desc: (v) => `Energi Black Hole terisi ${pct(v)} lebih cepat.`,
    legend: 'Setelah Black Hole selesai, 30% energi langsung kembali.',
    apply(g, v, legendary) {
      g.ultCharge += v
      if (legendary) g.ultRefund = 30
    },
  },
  {
    id: 'black-prism',
    name: 'Black Prism',
    values: [null, 1, 2, 3],
    desc: (v) => `Void Orb memantul ke musuh lain ${v}× (70% damage tiap pantulan).`,
    legend: 'Pantulan tidak kehilangan damage.',
    apply(g, v, legendary) {
      g.bounces += v
      if (legendary) g.bounceKeep = 1
    },
  },
  {
    id: 'gravity-heart',
    name: 'Gravity Heart',
    values: [null, 0.18, 0.28, 0.4],
    desc: (v) => `Radius Gravity Collapse +${pct(v)}.`,
    legend: 'Gravity Collapse meledak dua kali (ledakan kedua 60% damage).',
    apply(g, v, legendary) {
      g.gcRadius += v
      if (legendary) g.gcEcho = true
    },
  },
  {
    id: 'phantom-veil',
    name: 'Phantom Veil',
    values: [null, [22, 2.8], [34, 3.2], [52, 3.8]],
    desc: ([dmg]) => `Dash memicu ledakan energi (${dmg} damage).`,
    legend: 'Ledakan dash juga menghapus proyektil musuh di areanya.',
    apply(g, [dmg, radius], legendary) {
      g.dashBurst = dmg
      g.dashRadius += radius
      if (legendary) g.dashClearsBullets = true
    },
  },
  {
    id: 'soul-eater',
    name: 'Soul Eater',
    values: [null, 20, 15, 10],
    desc: (v) => `Pulihkan 4% HP setiap ${v} kill.`,
    legend: 'Tiap pemulihan juga menambah damage +2% (maks. +20%) selama run.',
    apply(g, v, legendary) {
      g.soulEvery = v
      if (legendary) g.soulGrow = true
    },
  },
  {
    id: 'abyssal-crown',
    name: 'Abyssal Crown',
    values: [null, 0.7, 1.1, 1.7],
    desc: (v) => `Black Hole menarik ${v.toLocaleString('id-ID')} detik lebih lama.`,
    legend: 'Ledakan akhir Black Hole +40% damage.',
    apply(g, v, legendary) {
      g.ultTime += v
      if (legendary) g.ultDamage += 0.4
    },
  },
  {
    id: 'cursed-mirror',
    name: 'Cursed Mirror',
    values: [null, 0.2, 0.3, 0.4],
    desc: (v) => `${pct(v)} damage yang diterima dipantulkan: kamu menerima lebih sedikit, dan bagian itu menghantam musuh sekitar (×8).`,
    legend: 'Jangkauan pantulan dua kali lebih luas.',
    apply(g, v, legendary) {
      g.mirror = v
      g.mirrorRadius = legendary ? 10 : 5
    },
  },
  {
    id: 'void-catalyst',
    name: 'Void Catalyst',
    values: [null, 1, 1, 2],
    desc: (v) => `+${v} Void Orb tiap tembakan.`,
    legend: 'Dua orb tambahan, bukan satu.',
    apply(g, v) {
      g.orbs += v
    },
  },
]
export const itemDef = (id) => ITEMS.find((d) => d.id === id) ?? null

export const SYNERGIES = [
  {
    id: 'void-combination',
    name: 'Void Combination',
    requires: ['black-prism', 'void-catalyst'],
    desc: 'Void Orb memantul 1× lagi dan damage-nya +20%.',
    apply(g) {
      g.bounces += 1
      g.orbDamage += 0.2
    },
  },
  {
    id: 'phantom-combination',
    name: 'Phantom Combination',
    requires: ['phantom-boots', 'phantom-veil'],
    desc: 'Cooldown dash -30%, ledakan dash 35% lebih luas, damage +25% selama 2 detik setelah dash.',
    apply(g) {
      g.dashCooldown += 0.3
      g.dashRadius *= 1.35
      g.dashMight = 2
    },
  },
  {
    id: 'gravity-combination',
    name: 'Gravity Combination',
    requires: ['gravity-heart', 'abyssal-crown'],
    desc: 'Black Hole 25% lebih luas, Gravity Collapse menarik lebih kuat dan cooldown -25%.',
    apply(g) {
      g.ultRadius += 0.25
      g.gcPull += 0.5
      g.gcCooldown += 0.25
    },
  },
]

export const hasItem = (run, id) => run.items.some((it) => it.id === id)
export const activeSynergies = (items) => SYNERGIES.filter((s) => s.requires.every((id) => items.some((it) => it.id === id)))

/** Hitung ulang run.gear dari isi slot. Satu-satunya tempat efek equipment diterapkan. */
export function recompute(run) {
  const g = emptyGear()
  for (const it of run.items) {
    const def = itemDef(it.id)
    const tier = rarityIndex(it.rarity)
    if (def && def.values[tier] != null) def.apply(g, def.values[tier], it.rarity === 'legendary')
  }
  const synergies = activeSynergies(run.items)
  for (const s of synergies) s.apply(g)
  g.dashCooldown = Math.min(0.6, g.dashCooldown)

  // HP maksimum: terapkan selisihnya saja (HP tidak "diisi ulang" hanya karena slot dihitung ulang)
  const delta = g.maxHp - run.gearHp
  run.gearHp = g.maxHp
  run.maxHp += delta
  run.hp = delta > 0 ? run.hp + delta : Math.min(run.hp, run.maxHp)
  run.gear = g

  const ids = synergies.map((s) => s.id)
  for (const s of synergies) {
    if (!run.synergies.includes(s.id)) {
      run.announce = `SYNERGY · ${s.name.toUpperCase()}`
      run.events.push(EV.SYNERGY, run.player.x, run.player.z)
    }
  }
  run.synergies = ids
  run.itemsVersion++
}

/** Data siap tampil untuk satu equipment. */
export function describeItem(item) {
  const def = itemDef(item.id)
  const tier = rarityIndex(item.rarity)
  const desc = def.desc(def.values[tier])
  return {
    id: item.id,
    rarity: item.rarity,
    name: def.name,
    desc: item.rarity === 'legendary' && def.legend ? `${desc} ★ ${def.legend}` : desc,
    // synergy yang melibatkan equipment ini
    synergy: SYNERGIES.filter((s) => s.requires.includes(item.id)).map((s) => ({
      name: s.name,
      partner: itemDef(s.requires.find((r) => r !== item.id)).name,
    })),
  }
}

/**
 * Terima equipment: slot kosong → langsung dipakai; sudah punya dengan rarity lebih rendah → naik rarity;
 * penuh → masuk antrean `pendingItems` (pemain yang memutuskan penggantinya, tidak ada yang dibuang diam-diam).
 */
export function giveItem(run, item) {
  const at = run.items.findIndex((it) => it.id === item.id)
  let status
  if (at >= 0) {
    if (rarityIndex(item.rarity) <= rarityIndex(run.items[at].rarity)) return 'owned'
    run.items[at] = { id: item.id, rarity: item.rarity }
    status = 'upgraded'
  } else if (run.items.length < MAX_SLOTS) {
    run.items.push({ id: item.id, rarity: item.rarity })
    status = 'equipped'
  } else {
    run.pendingItems.push({ id: item.id, rarity: item.rarity })
    return 'full'
  }
  recompute(run)
  run.loot.push({ id: item.id, rarity: item.rarity, status })
  run.events.push(EV.EQUIP, run.player.x, run.player.z, rarityIndex(item.rarity))
  return status
}

/** Ganti isi slot dengan equipment baru (atas pilihan pemain). */
export function replaceItem(run, slot, item) {
  if (slot < 0 || slot >= run.items.length) return false
  run.items[slot] = { id: item.id, rarity: item.rarity }
  recompute(run)
  run.loot.push({ id: item.id, rarity: item.rarity, status: 'equipped' })
  run.events.push(EV.EQUIP, run.player.x, run.player.z, rarityIndex(item.rarity))
  return true
}

/**
 * Acak equipment pada rarity tertentu yang masih berguna: belum dimiliki, atau dimiliki dengan rarity
 * lebih rendah. `exclude` = id yang sudah ditawarkan. Mengembalikan null bila tidak ada.
 */
export function rollItem(run, rarity, exclude = []) {
  const tier = rarityIndex(rarity)
  const pool = ITEMS.filter((d) => {
    if (d.values[tier] == null || exclude.includes(d.id)) return false
    const own = run.items.find((it) => it.id === d.id)
    return !own || rarityIndex(own.rarity) < tier
  })
  if (!pool.length) return null
  return { id: pool[Math.floor(run.rand() * pool.length)].id, rarity }
}
