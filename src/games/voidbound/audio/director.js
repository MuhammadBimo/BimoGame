// Penerjemah kejadian permainan → suara. Hanya MEMBACA state simulasi (antrean event + beberapa nilai),
// tidak pernah mengubahnya. Dipanggil mesin sekali per frame, sebelum renderer mengosongkan antrean.
import { EV } from '../sim/events'
import { voidAudio } from './engine'

const CHARGE = { slam: 'slamCharge', barrage: 'barrageCharge', explosion: 'explosionWarn', summon: 'summon', beam: 'beamCharge' }
const PLAIN = {
  [EV.ORB_FIRE]: 'orb',
  [EV.GC_START]: 'gravity',
  [EV.GC_BOOM]: 'gravityBoom',
  [EV.ULT_START]: 'blackhole',
  [EV.ULT_BOOM]: 'blackholeBoom',
  [EV.LEVEL]: 'level',
  [EV.BOSS_WARN]: 'bossWarn',
  [EV.BOSS_SPAWN]: 'bossSpawn',
  [EV.BOSS_PHASE]: 'bossPhase',
  [EV.BOSS_DIE]: 'bossDie',
  [EV.CHEST_SPAWN]: 'chestSpawn',
  [EV.CHEST_OPEN]: 'chestOpen',
  [EV.PICKUP]: 'pickup',
  [EV.EVOLVE]: 'evolve',
  [EV.DEATH]: 'death',
  [EV.SLAM]: 'slam',
  [EV.EXPLODE]: 'explode',
  [EV.ELITE]: 'elite',
  [EV.EQUIP]: 'equip',
  [EV.SYNERGY]: 'synergy',
  [EV.ITEM]: 'item',
  [EV.CURSE]: 'curse',
  [EV.VEIL]: 'veil',
  [EV.REFLECT]: 'reflect',
  [EV.HEAL]: 'heal',
  [EV.BOUNCE]: 'bounce',
  [EV.HORIZON]: 'horizon',
  [EV.HURT]: 'hurt',
}

export function createAudioDirector(audio = voidAudio) {
  const seen = { dash: 0, enemies: 0, drops: 0, action: '', fired: 0, beam: false, intro: false, landed: false, warned: 0 }
  let stride = 0
  const pan = (run, x) => (x - run.player.x) / 18

  return {
    /** panggil sekali per frame; dt = waktu frame nyata */
    frame(run, dt) {
      const ev = run.events
      const b = run.boss
      for (let i = 0; i < ev.count; i++) {
        const e = ev.list[i]
        // Black Hole: musik menyingkir supaya ledakannya terasa
        if (e.type === EV.ULT_START) audio.dip(0.18, 3.6)
        if (e.type === EV.HIT) {
          if (e.b) audio.play('crit', { pan: pan(run, e.x) })
          else if (b.alive && e.x === b.x && e.z === b.z) audio.play('bossHit', { pan: pan(run, e.x) })
          else audio.play('hit', { pan: pan(run, e.x) })
        } else if (e.type === EV.KILL) audio.play('kill', { pan: pan(run, e.x), rate: e.b ? 0.75 : 1 })
        else if (e.type === EV.SHOT) audio.play(e.a ? 'barrage' : 'shot', { pan: pan(run, e.x) })
        else {
          const name = PLAIN[e.type]
          if (!name) continue
          if (e.type === EV.BOSS_WARN) seen.warned = 6
          audio.play(name)
        }
      }

      // cinematic pembuka
      if (run.state === 'intro') {
        if (!seen.intro && run.introT > 0.05) seen.intro = audio.play('portal')
        if (!seen.landed && run.introT >= 4.4) {
          seen.landed = true
          audio.play('land')
        }
      }

      const p = run.player
      if (p.dashCount !== seen.dash) {
        if (p.dashCount > seen.dash) audio.play('dash')
        seen.dash = p.dashCount
      }
      if (run.state === 'play') {
        // dengung melayang saat bergerak
        stride = p.speed > 2 ? stride + dt : 0.25
        if (stride > 0.42) {
          stride = 0
          audio.play('float')
        }
        if (run.enemyCount > seen.enemies) audio.play('spawn')
        let drops = 0
        for (const d of run.drops) if (d.alive) drops++
        if (drops > seen.drops) audio.play('drop')
        seen.drops = drops
      }
      seen.enemies = run.enemyCount

      // ancang-ancang serangan boss & tembakan sinar
      const action = b.alive ? b.action : ''
      if (action !== seen.action) {
        if (CHARGE[action]) audio.play(CHARGE[action])
        seen.action = action
      }
      let beam = false
      for (const h of run.hazards) if (h.alive && h.kind === 'beam' && h.fired) beam = true
      if (beam && !seen.beam) audio.play('beam')
      seen.beam = beam

      if (seen.warned > 0) seen.warned -= dt
      const down = run.state === 'dying' || run.state === 'over'
      audio.music(down ? 'over' : b.alive || seen.warned > 0 ? 'boss' : 'game')
    },
  }
}
