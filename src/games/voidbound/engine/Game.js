// Mesin VOIDBOUND: merangkai simulasi run, input, loop, dan renderer. Tidak bergantung pada React.
// React hanya membuat (createGame), memilih upgrade (choose), pause, dan membersihkan (dispose).
// Informasi ke UI lewat callback yang jarang (pilihan, game over, pengumuman) atau dibatasi frekuensinya
// (HUD ±10×/detik, statistik 2×/detik); tidak ada setState per frame.
import { voidAudio } from '../audio/engine'
import { createView } from '../render/view'
import { buildLayout, zoneAt } from '../sim/arena'
import { placeChest } from '../sim/chests'
import { gainExp, spawnDrop } from '../sim/combat'
import { activeSynergies, giveItem } from '../sim/items'
import { EV } from '../sim/events'
import { ENEMY_TYPES, spawnEnemy } from '../sim/enemies'
import { spawnBoss } from '../sim/boss'
import { PLAYER } from '../sim/player'
import { choose, createRun, placePlayer, results, skipIntro, stepRun } from '../sim/run'
import { GC_LEVELS, ORB_LEVELS } from '../sim/skills'
import { createInput } from './input'
import { createLoop } from './loop'
import { renderOptions } from './quality'

const STATS_EVERY = 500 // ms
// Alat uji (window.__vb) hanya ada saat `npm run dev` atau build uji ber-VITE_VB_DEBUG=1. Di build produksi
// konstanta ini false sehingga kodenya dibuang oleh bundler.
const DEBUG_TOOLS = import.meta.env.DEV || import.meta.env.VITE_VB_DEBUG === '1'
const HUD_EVERY = 100 // ms

/**
 * @param {object} o
 *   canvas, quality ('low'|'medium'|'high'), particles, shadows, keys (peta tombol), intro (bool: cinematic pembuka),
 *   shake / damageNumbers (() => bool, dibaca tiap frame), debug (bool: alat uji di window.__vb)
 *   onReady()        shader siap, loop mulai berjalan
 *   onFrame(run, dt) tiap frame yang tidak pause, sebelum renderer (dipakai audio)
 *   onLoot(item)     equipment baru dipakai
 *   onIntroEnd()     cinematic selesai / dilewati
 *   onStats(s)       2×/detik: fps, ms, draw call, posisi (overlay dev)
 *   onHud(h)         ±10×/detik: objek HUD yang dipakai ulang (jangan disimpan)
 *   onZone(zone)     masuk/keluar area
 *   onChoice(c)      level-up / Boss Chest: { kind, options } — permainan berhenti sampai choose()
 *   onAnnounce(text) pengumuman (boss, fase, evolusi)
 *   onHurt()         Nyx terkena (kilat layar)
 *   onGameOver(r)    hasil run
 */
export function createGame(o) {
  const { quality = 'medium', shake = () => true, damageNumbers = () => true } = o
  let canvas = o.canvas
  let q = renderOptions(quality, o.particles, o.shadows)
  const layout = buildLayout()
  const run = createRun({ layout, quality: q.id, intro: o.intro })
  const input = createInput(window, o.keys)
  let view = createView(canvas, q, layout, run)
  let inIntro = run.state === 'intro'
  const cmd = { x: 0, z: 0, dash: false, ult: false }
  let zone = zoneAt(run.player.x, run.player.z)
  let shownChoice = null
  let overSent = false
  let animTime = 0 // waktu animasi (tetap jalan saat memilih upgrade supaya dunia tidak beku total)

  const hud = {
    time: 0, level: 1, exp: 0, need: 1, hp: 100, maxHp: 100, kills: 0,
    orbLevel: 1, orbDamage: 0, orbCount: 1, orbRate: 0, evolved: false,
    gcLevel: 1, gcReady: 0, gcActive: false,
    ult: 0, ultReady: false, ultActive: false,
    dash: 1,
    boss: null, // { name, hp, maxHp, phase } atau null
    fury: 0,
    enemies: 0,
    // equipment & status
    items: run.items,
    itemsVersion: 0,
    synergies: [],
    might: 0,
    haste: 0,
    curse: 0,
    // minimap
    px: 0,
    pz: 0,
    chests: run.chests,
    bossX: 0,
    bossZ: 0,
  }
  const bossHud = { name: '', hp: 0, maxHp: 1, phase: 1 }

  let frames = 0
  let frameSum = 0
  let worst = 0
  let statsAt = performance.now()
  let hudAt = 0

  function fillHud() {
    const p = run.player
    hud.time = run.time
    hud.level = run.level
    hud.exp = run.exp
    hud.need = run.need
    hud.hp = run.hp
    hud.maxHp = run.maxHp
    hud.kills = run.totals.kills
    const orb = ORB_LEVELS[run.skills.orb]
    hud.orbLevel = run.skills.orb
    hud.orbDamage = orb.damage * run.mods.damage * (1 + run.gear.damage + run.gear.orbDamage + run.soulBonus)
    hud.orbCount = orb.count + run.gear.orbs
    hud.orbRate = (1 / orb.interval) * run.mods.attackSpeed
    hud.evolved = Boolean(run.evolved.horizon)
    hud.gcLevel = run.skills.gc
    hud.gcActive = run.gc.active
    hud.gcReady = run.gc.active ? 1 : Math.max(0, 1 - Math.max(0, run.gc.cd) / (GC_LEVELS[run.skills.gc].cooldown * run.mods.cooldown * (1 - run.gear.gcCooldown)))
    hud.ult = run.ult.charge
    hud.ultReady = run.ult.charge >= 100 && !run.ult.active
    hud.ultActive = run.ult.active
    hud.dash = 1 - p.dashCooldown / (PLAYER.dashCooldown * (1 - run.gear.dashCooldown))
    hud.fury = run.buffs.fury
    hud.might = run.buffs.might
    hud.haste = run.buffs.haste
    hud.curse = run.curse
    hud.items = run.items
    if (hud.itemsVersion !== run.itemsVersion) {
      hud.itemsVersion = run.itemsVersion
      hud.synergies = activeSynergies(run.items).map((s) => ({ name: s.name, desc: s.desc }))
    }
    hud.px = p.x
    hud.pz = p.z
    hud.bossX = run.boss.x
    hud.bossZ = run.boss.z
    hud.enemies = run.enemyCount
    const b = run.boss
    if (b.alive) {
      bossHud.name = b.name + (b.n ? ` ${['', 'II', 'III', 'IV', 'V'][b.n] ?? b.n + 1}` : '')
      bossHud.hp = b.hp
      bossHud.maxHp = b.maxHp
      bossHud.phase = b.phase
      hud.boss = bossHud
    } else hud.boss = null
    return hud
  }

  const loop = createLoop({
    step(dt) {
      // masukan hanya diambil saat dunia berjalan; di layar pilihan tekanan tidak ikut dibuang
      if (run.state === 'play') input.read(cmd)
      else {
        cmd.x = cmd.z = 0
        cmd.dash = cmd.ult = false
      }
      stepRun(run, cmd, dt)
      // kabar untuk UI (sebelum renderer mengosongkan antrean event)
      for (let i = 0; i < run.events.count; i++) if (run.events.list[i].type === EV.HURT) o.onHurt?.()
      if (run.loot.length) {
        for (const item of run.loot) o.onLoot?.(item)
        run.loot.length = 0
      }
      if (inIntro && run.state !== 'intro') {
        inIntro = false
        input.reset()
        o.onIntroEnd?.()
      }
      if (run.announce) {
        o.onAnnounce?.(run.announce)
        run.announce = ''
      }
      const now = zoneAt(run.player.x, run.player.z)
      if (now !== zone) {
        zone = now
        o.onZone?.(zone && { id: zone.id, name: zone.name })
      }
      if (run.state === 'choice' && run.choice !== shownChoice) {
        shownChoice = run.choice
        input.reset()
        o.onHud?.(fillHud())
        o.onChoice?.(run.choice)
      }
      if (run.state === 'over' && !overSent) {
        overSent = true
        o.onHud?.(fillHud())
        o.onGameOver?.(results(run))
      }
    },
    render(alpha, elapsed, now) {
      // pause = gambar benar-benar beku (animasi, partikel, kamera), bukan hanya simulasinya
      if (loop.state.paused) view.redraw()
      else {
        o.onFrame?.(run, elapsed) // audio membaca event sebelum renderer mengosongkannya
        const running = run.state === 'play'
        if (running || run.state === 'intro' || run.state === 'dying' || run.state === 'chest-opening') animTime += elapsed * (running ? run.timeScale : 1)
        view.render(run, running ? alpha : 1, animTime, elapsed, running && shake() ? 1 : 0, damageNumbers())
      }

      if (now - hudAt >= HUD_EVERY) {
        hudAt = now
        o.onHud?.(fillHud())
      }
      if (elapsed > 0) {
        frames++
        frameSum += elapsed
        if (elapsed > worst) worst = elapsed
      }
      if (now - statsAt >= STATS_EVERY && frames > 0) {
        const r = view.stats()
        o.onStats?.({
          fps: (frames * 1000) / (now - statsAt),
          avgMs: (frameSum / frames) * 1000,
          worstMs: worst * 1000,
          calls: r.calls,
          triangles: r.triangles,
          pixelRatio: r.pixelRatio,
          quality: q.id,
          x: run.player.x,
          z: run.player.z,
          camX: r.camX,
          camZ: r.camZ,
          enemies: run.enemyCount,
          bullets: run.bullets.reduce((n, b) => n + (b.alive ? 1 : 0), 0),
          orbs: run.orbs.reduce((n, b) => n + (b.alive ? 1 : 0), 0),
          state: run.state,
        })
        frames = 0
        frameSum = 0
        worst = 0
        statsAt = now
      }
    },
  })

  const resize = () => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (width && height) view.resize(width, height)
  }
  const observer = new ResizeObserver(() => {
    resize()
    if (loop.state.paused) view.redraw()
  })
  observer.observe(canvas)
  resize()
  let disposed = false
  // permainan (dan cinematic) baru berjalan setelah renderer siap
  view.whenReady.then(() => {
    if (disposed) return
    loop.start()
    o.onReady?.()
  })
  o.onZone?.(zone && { id: zone.id, name: zone.name })
  o.onHud?.(fillHud())

  const game = {
    input,
    skipIntro() {
      skipIntro(run)
      if (inIntro) {
        inIntro = false
        input.reset()
        o.onIntroEnd?.()
      }
    },
    /** Terapkan setelan grafis tanpa mengulang run: renderer dibangun ulang di kanvas baru. */
    setGraphics(nextCanvas, graphics, particles, shadows) {
      observer.unobserve(canvas)
      view.dispose()
      canvas = nextCanvas
      q = renderOptions(graphics, particles, shadows)
      view = createView(canvas, q, layout, run)
      observer.observe(canvas)
      resize()
      const built = view
      built.whenReady.then(() => {
        if (!disposed && built === view) built.render(run, 1, animTime, 0, 0, false)
      })
    },
    graphics: () => ({ id: q.id, particles: q.particles, shadows: q.shadows, pixelRatio: view.stats().pixelRatio, digits: view.digits() }),
    /** Hentikan/lanjutkan seluruh simulasi (menu pause, tab disembunyikan). */
    setPaused(paused) {
      loop.state.paused = paused
      if (paused) input.reset()
    },
    get paused() {
      return loop.state.paused
    },
    /** Pilih upgrade / hadiah yang sedang ditawarkan. */
    choose(id) {
      const ok = choose(run, id)
      if (ok) {
        shownChoice = null
        input.reset()
        o.onHud?.(fillHud())
      }
      return ok
    },
    state: () => run.state,
    dispose() {
      if (disposed) return
      disposed = true
      loop.stop()
      observer.disconnect()
      input.dispose()
      view.dispose()
      if (window.__vb === debug) delete window.__vb
    },
  }

  // alat uji (hanya bila diminta lewat ?vbdebug): mempercepat pengujian boss, skill, dan beban berat
  const debug = DEBUG_TOOLS && o.debug && {
    run,
    spawn(id = 'voidling', n = 1, elite = false) {
      const type = ENEMY_TYPES.find((t) => t.id === id) ?? ENEMY_TYPES[0]
      let made = 0
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        const r = 7 + (i % 5) * 1.6
        if (spawnEnemy(run, type, run.player.x + Math.cos(a) * r, run.player.z + Math.sin(a) * r * 0.8, run.director.scale, elite)) made++
      }
      return made
    },
    boss() {
      spawnBoss(run)
    },
    /** lompat ke detik ke-t (kepadatan & kekuatan musuh mengikuti); jadwal boss tidak diubah */
    time(t) {
      run.time = t
    },
    charge() {
      run.ult.charge = 100
    },
    exp(n) {
      gainExp(run, n / run.mods.exp)
    },
    chest(type, dx = 3, dz = 0) {
      placeChest(run, type, run.player.x + dx, run.player.z + dz)
    },
    item(id, rarity = 'epic') {
      return giveItem(run, { id, rarity })
    },
    drop(kind, dx = 2) {
      spawnDrop(run, run.player.x + dx, run.player.z, kind)
    },
    graphics: () => game.graphics(),
    audio: () => voidAudio.debug(),
    god(on = true) {
      run.god = on
    },
    hp(v) {
      run.hp = v
    },
    place(x, z) {
      placePlayer(run, x, z)
    },
    calm() {
      run.director.spawnT = 1e9
      run.director.eliteAt = 1e9
      run.director.bossAt = 1e9
      run.director.chestAt = { common: 1e9, rare: 1e9, cursed: 1e9 }
    },
  }
  if (debug) window.__vb = debug
  return game
}
