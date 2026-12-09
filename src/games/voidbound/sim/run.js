// Satu run VOIDBOUND: seluruh state permainan dan satu langkah simulasi. Murni data, tanpa three.js/React,
// sehingga bisa diuji di Node. Semua kolam objek dibuat sekali di sini; restart = run baru.
//
// state: 'intro' (cinematic, dunia diam) | 'play' | 'choice' (level-up / peti / ganti equipment, berhenti)
//        | 'chest-opening' | 'dying' | 'over'
import { rng } from '../engine/rng'
import { ARENA, collide, SPAWN } from './arena'
import { CHEST, createChests, createDrops, grantChest, startOpening, stepChests, stepDrops } from './chests'
import { expNeed, gainExp } from './combat'
import { createDirector, stepDirector } from './director'
import { createBoss, createHazards, stepBoss, stepHazards } from './boss'
import { createBullets, createEnemies, stepBullets, stepEnemies } from './enemies'
import { createEvents, EV } from './events'
import { createGrid } from './grid'
import { activeSynergies, emptyGear, MAX_SLOTS, replaceItem } from './items'
import { createPlayer, PLAYER, stepPlayer } from './player'
import { blast, createOrbs, startUlt, stepGravity, stepOrbs, stepOrbSkill, stepUlt } from './skills'
import { applyChoice, rollChestChoices, rollLevelChoices } from './upgrades'

export { CHEST }
export const BASE_HP = 100
export const DEATH_TIME = 1.8
export const INTRO_TIME = 6
const GEM = { magnet: 3.2, pickup: 0.75 }

/** Batas jumlah objek per kualitas grafis (simulasi tidak pernah melebihi ini). */
export const CAPS = {
  low: { enemies: 90, bullets: 90, orbs: 48, gems: 220, hazards: 24 },
  medium: { enemies: 130, bullets: 130, orbs: 64, gems: 280, hazards: 24 },
  high: { enemies: 170, bullets: 170, orbs: 80, gems: 340, hazards: 24 },
}

export function createRun({ layout, quality = 'medium', seed = Date.now() % 2147483647, start, intro = false } = {}) {
  const caps = CAPS[quality] ?? CAPS.medium
  const player = createPlayer(start?.x ?? SPAWN.x, start?.z ?? SPAWN.z)
  const chests = createChests()
  return {
    layout,
    caps,
    bounds: ARENA,
    rand: rng(seed),
    events: createEvents(),
    state: intro ? 'intro' : 'play',
    introT: 0,
    time: 0, // waktu bertahan (detik permainan)
    timeScale: 1,
    player,
    hp: BASE_HP,
    maxHp: BASE_HP,
    hurtT: 0,
    deathT: 0,
    god: false,
    shake: 0,
    level: 1,
    exp: 0,
    need: expNeed(1),
    pendingLevels: 0,
    choice: null, // { kind: 'level' | 'chest' | 'cursed' | 'replace', options: [...], item? }
    announce: '', // teks pengumuman untuk UI (dibaca lalu dikosongkan)
    lastCrit: false,
    mods: { damage: 1, attackSpeed: 1, projSpeed: 1, move: 1, critChance: 0.05, critDamage: 1.5, exp: 1, magnet: 1, cooldown: 1, ultCharge: 1 },
    ranks: {},
    skills: { orb: 1, gc: 1, ult: 1 },
    evolved: {},
    // equipment: hanya milik run ini
    items: [],
    gear: emptyGear(),
    gearHp: 0,
    synergies: [],
    itemsVersion: 0,
    pendingItems: [], // equipment menunggu keputusan pengganti (slot penuh)
    loot: [], // equipment yang baru dipakai, untuk notifikasi UI (dibaca lalu dikosongkan)
    soulMark: 0,
    soulBonus: 0,
    reflect: 0,
    revived: false,
    volleys: 0,
    buffs: { fury: 0, might: 0, haste: 0, veil: 0 },
    curse: 0,
    orbTimer: 0.4,
    gc: { active: false, echoed: false, cd: 3, t: 0, x: 0, z: 0, radius: 0 },
    ult: { active: false, phase: '', charge: 0, t: 0, tick: 0, x: 0, z: 0, radius: 10, pullTime: 2.2 },
    enemies: createEnemies(caps.enemies),
    enemyCount: 0,
    grid: createGrid(caps.enemies),
    bullets: createBullets(caps.bullets),
    orbs: createOrbs(caps.orbs),
    gems: Array.from({ length: caps.gems }, () => ({ alive: false, x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0, value: 0, pulled: false, age: 0 })),
    drops: createDrops(),
    hazards: createHazards(caps.hazards),
    boss: createBoss(),
    bossCount: 0,
    chests,
    chest: chests[0], // Boss Chest
    opening: null,
    director: createDirector(),
    totals: { kills: 0, bosses: 0, damageDealt: 0, damageTaken: 0, orbsFired: 0, gcCasts: 0, ultCasts: 0, dashes: 0, highestLevel: 1, chests: 0 },
  }
}

export function skipIntro(run) {
  if (run.state === 'intro') run.state = 'play'
}

function stepGems(run, dt) {
  const p = run.player
  const magnet = GEM.magnet * run.mods.magnet
  for (let i = 0; i < run.gems.length; i++) {
    const g = run.gems[i]
    if (!g.alive) continue
    g.px = g.x
    g.pz = g.z
    g.age += dt
    const dx = p.x - g.x
    const dz = p.z - g.z
    const d = Math.hypot(dx, dz)
    if (!g.pulled && d < magnet) g.pulled = true
    if (g.pulled) {
      // terbang ke Nyx makin cepat; tidak bisa lepas setelah tertarik
      const speed = Math.min(22, 7 + (magnet - Math.min(d, magnet)) * 4)
      g.vx = (dx / (d || 1)) * speed
      g.vz = (dz / (d || 1)) * speed
      g.x += g.vx * dt
      g.z += g.vz * dt
    }
    if (d < GEM.pickup) {
      g.alive = false
      gainExp(run, g.value)
      run.events.push(EV.PICKUP, g.x, g.z, g.value)
    }
  }
}

/** Dash: ledakan Phantom Veil dan bonus Phantom Combination. */
function onDash(run) {
  const g = run.gear
  const p = run.player
  run.totals.dashes++
  if (g.dashMight) run.buffs.veil = g.dashMight
  if (!g.dashBurst) return
  run.events.push(EV.VEIL, p.x, p.z, g.dashRadius)
  blast(run, p.x, p.z, g.dashRadius, g.dashBurst)
  if (g.dashClearsBullets) {
    for (const b of run.bullets) if (b.alive && Math.hypot(b.x - p.x, b.z - p.z) < g.dashRadius + 1) b.alive = false
  }
}

/** Efek equipment yang bereaksi: pantulan Cursed Mirror dan pemulihan Soul Eater. */
function stepGearEffects(run) {
  const g = run.gear
  const p = run.player
  if (run.reflect > 0) {
    run.events.push(EV.REFLECT, p.x, p.z, g.mirrorRadius)
    blast(run, p.x, p.z, g.mirrorRadius, run.reflect * 8)
    run.reflect = 0
  }
  if (!g.soulEvery) run.soulMark = run.totals.kills
  else if (run.totals.kills - run.soulMark >= g.soulEvery) {
    run.soulMark += g.soulEvery
    run.hp = Math.min(run.maxHp, run.hp + run.maxHp * 0.04)
    if (g.soulGrow) run.soulBonus = Math.min(0.2, run.soulBonus + 0.02)
    run.events.push(EV.HEAL, p.x, p.z)
  }
}

const replaceOptions = (run) => [
  ...run.items.map((it, slot) => ({ id: `slot-${slot}`, kind: 'slot', item: it.id, rarity: it.rarity })),
  { id: 'discard', kind: 'stat' },
]

function openChoice(run, kind) {
  run.state = 'choice'
  if (kind === 'replace') run.choice = { kind, item: run.pendingItems[0], options: replaceOptions(run) }
  else run.choice = { kind, options: kind === 'chest' ? rollChestChoices(run) : rollLevelChoices(run) }
}

/** Setelah pilihan / peti: keputusan berikutnya yang menunggu, atau lanjut main. */
function nextChoice(run) {
  run.choice = null
  if (run.pendingItems.length && run.items.length >= MAX_SLOTS) openChoice(run, 'replace')
  else if (run.pendingLevels > 0) openChoice(run, 'level')
  else run.state = 'play'
}

function stepOpening(run, dt) {
  const c = run.opening
  c.t += dt
  if (c.t < CHEST.opening) return
  c.state = 'open'
  run.totals.chests++
  if (c.type === 'boss') openChoice(run, 'chest')
  else {
    run.announce = grantChest(run, c)
    nextChoice(run)
  }
}

/**
 * Satu langkah simulasi. cmd = { x, z, dash, ult } dari input. dt = waktu nyata langkah (1/60).
 * Mengembalikan true bila permainan berjalan (bukan sedang menunggu pilihan / selesai).
 */
export function stepRun(run, cmd, dt) {
  if (run.state === 'intro') {
    run.introT += dt
    if (run.introT >= INTRO_TIME) run.state = 'play'
    return false
  }
  if (run.state === 'dying') {
    run.deathT += dt
    if (run.deathT >= DEATH_TIME) run.state = 'over'
    return false
  }
  if (run.state === 'chest-opening') {
    stepOpening(run, dt)
    return false
  }
  if (run.state !== 'play') return false

  if (cmd.ult) startUlt(run)
  stepUlt(run, dt)
  const sdt = dt * run.timeScale // gerak lambat Black Hole berlaku untuk seluruh dunia
  run.time += sdt
  if (run.hurtT > 0) run.hurtT -= sdt
  for (const key in run.buffs) if (run.buffs[key] > 0) run.buffs[key] = Math.max(0, run.buffs[key] - sdt)
  if (run.curse > 0) run.curse = Math.max(0, run.curse - sdt)
  if (run.shake > 0) run.shake = Math.max(0, run.shake - dt * 2.5)

  const p = run.player
  const dashes = p.dashCount
  const speed = run.mods.move + run.gear.move + (run.buffs.haste > 0 ? 0.3 : 0)
  stepPlayer(p, cmd, sdt, run.layout, speed, 1 - run.gear.dashCooldown)

  stepDirector(run, sdt)
  stepEnemies(run, sdt)
  if (run.state !== 'play') return false
  // setelah grid musuh dibangun ulang
  if (p.dashCount !== dashes) onDash(run)
  stepBoss(run, sdt)
  stepHazards(run, sdt)
  stepBullets(run, sdt)
  stepOrbSkill(run, sdt)
  stepOrbs(run, sdt)
  stepGravity(run, sdt)
  if (run.state !== 'play') return false
  stepGearEffects(run)
  stepGems(run, sdt)
  stepDrops(run, sdt)
  stepChests(run)
  if (run.state !== 'play') return false

  run.totals.highestLevel = Math.max(run.totals.highestLevel, run.level)
  // level-up menunggu ultimate selesai supaya animasi Black Hole tidak terpotong
  if (run.pendingLevels > 0 && !run.ult.active) openChoice(run, 'level')
  return run.state === 'play'
}

/** Pilih salah satu opsi yang sedang ditawarkan. Mengembalikan true bila sah. */
export function choose(run, id) {
  if (run.state !== 'choice' || !run.choice) return false
  const { kind, item } = run.choice
  if (!run.choice.options.some((o) => o.id === id)) return false

  if (kind === 'cursed') {
    run.choice = null
    if (id === 'open') startOpening(run, run.opening)
    else {
      run.opening.declined = true
      run.state = 'play'
    }
    return true
  }
  if (kind === 'replace') {
    run.pendingItems.shift()
    if (id !== 'discard') replaceItem(run, Number(id.slice(5)), item)
  } else {
    if (!applyChoice(run, id)) return false
    if (kind === 'level') run.pendingLevels--
    if (kind === 'chest') run.chest.active = false
  }
  nextChoice(run)
  return true
}

export function results(run) {
  const t = run.totals
  return {
    time: run.time,
    kills: t.kills,
    bosses: t.bosses,
    level: t.highestLevel,
    damageDealt: Math.round(t.damageDealt),
    damageTaken: Math.round(t.damageTaken),
    chests: t.chests,
    equipment: run.items.map((it) => ({ ...it })),
    synergies: activeSynergies(run.items).map((s) => s.name),
    skills: [
      { id: 'orb', name: run.evolved.horizon ? 'Event Horizon' : 'Void Orb', level: run.skills.orb, uses: t.orbsFired },
      { id: 'gravity-collapse', name: 'Gravity Collapse', level: run.skills.gc, uses: t.gcCasts },
      { id: 'black-hole', name: 'Black Hole', level: run.skills.ult, uses: t.ultCasts },
      { id: 'dash', name: 'Dash', level: 1, uses: t.dashes },
    ],
  }
}

/** Untuk uji & alat debug: tempatkan Nyx (tetap mematuhi tabrakan). */
export function placePlayer(run, x, z) {
  const p = run.player
  p.x = p.px = x
  p.z = p.pz = z
  collide(p, PLAYER.radius, run.layout)
}
