// HUD: HP, EXP & level, waktu, kill, 6 slot equipment, synergy & status aktif, minimap, skill, HP boss.
// Diperbarui ±10×/detik langsung ke DOM lewat ref; slot equipment (jarang berubah) memakai state.
// Tata letak sengaja di tepi layar supaya arena tetap terlihat.
import { useEffect, useRef, useState } from 'react'
import { ARENA } from '../sim/arena'
import { CHEST_TYPES } from '../sim/chests'
import { describeItem, MAX_SLOTS, rarityOf } from '../sim/items'
import { ItemIcon } from './ItemIcon'

const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const ROMAN = ['', 'I', 'II', 'III']
const SLOTS = Array.from({ length: MAX_SLOTS }, (_, i) => i)
const MAP_W = 132
const MAP_H = Math.round((MAP_W * ARENA.edgeD) / ARENA.edgeW)

/** Minimap: batas pulau, Nyx, peti yang sudah terdeteksi (warna per jenis), dan boss. */
function drawMap(canvas, h) {
  const g = canvas?.getContext('2d')
  if (!g) return
  const sx = (x) => ((x + ARENA.edgeW) / (ARENA.edgeW * 2)) * canvas.width
  const sy = (z) => ((z + ARENA.edgeD) / (ARENA.edgeD * 2)) * canvas.height
  const u = canvas.width / MAP_W
  g.clearRect(0, 0, canvas.width, canvas.height)
  // altar di tengah pulau sebagai patokan arah
  g.strokeStyle = 'rgba(155, 107, 255, 0.55)'
  g.lineWidth = u
  g.beginPath()
  g.arc(sx(0), sy(0), 7 * u, 0, Math.PI * 2)
  g.stroke()
  for (const c of h.chests) {
    if (!c.active || !c.discovered) continue
    g.fillStyle = CHEST_TYPES[c.type].color
    g.fillRect(sx(c.x) - 3 * u, sy(c.z) - 3 * u, 6 * u, 6 * u)
  }
  if (h.boss) {
    g.fillStyle = '#ff3d6e'
    g.beginPath()
    g.arc(sx(h.bossX), sy(h.bossZ), 5 * u, 0, Math.PI * 2)
    g.fill()
  }
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.arc(sx(h.px), sy(h.pz), 2.8 * u, 0, Math.PI * 2)
  g.fill()
}

export function Hud({ apiRef, onDash, onUlt, onPause, ultKey = 'Q' }) {
  const el = useRef({})
  const last = useRef({})
  const mapRef = useRef(null)
  const [gear, setGear] = useState({ version: 0, items: [], synergies: [] })
  const bind = (key) => (node) => {
    el.current[key] = node
  }

  useEffect(() => {
    // tulis hanya bila berubah, supaya browser tidak menghitung ulang tata letak tanpa perlu
    const text = (key, value) => {
      if (last.current[key] === value) return
      last.current[key] = value
      if (el.current[key]) el.current[key].textContent = value
    }
    const style = (key, prop, value) => {
      const id = `${key}.${prop}`
      if (last.current[id] === value) return
      last.current[id] = value
      el.current[key]?.style.setProperty(prop, value)
    }
    const flag = (key, cls, on) => {
      const id = `${key}.${cls}`
      if (last.current[id] === on) return
      last.current[id] = on
      el.current[key]?.classList.toggle(cls, on)
    }
    apiRef.current = {
      update(h) {
        if (last.current.gear !== h.itemsVersion) {
          last.current.gear = h.itemsVersion
          setGear({ version: h.itemsVersion, items: h.items.map(describeItem), synergies: h.synergies })
        }
        drawMap(mapRef.current, h)
        flag('might', 'is-on', h.might > 0)
        text('might', h.might > 0 ? `DAMAGE BOOST ${Math.ceil(h.might)}s` : '')
        flag('haste', 'is-on', h.haste > 0)
        text('haste', h.haste > 0 ? `SPEED BOOST ${Math.ceil(h.haste)}s` : '')
        flag('curse', 'is-on', h.curse > 0)
        text('curse', h.curse > 0 ? `CURSED ${Math.ceil(h.curse)}s` : '')
        text('time', fmtTime(h.time))
        text('kills', String(h.kills))
        text('level', String(h.level))
        style('exp', '--fill', (h.exp / h.need).toFixed(3))
        text('hp', `${Math.ceil(h.hp)} / ${h.maxHp}`)
        style('hpbar', '--fill', (h.hp / h.maxHp).toFixed(3))
        flag('hpbar', 'is-low', h.hp / h.maxHp < 0.3)
        text('orbName', h.evolved ? 'EVENT HORIZON' : 'VOID ORB')
        text('orbLv', `LV ${h.orbLevel}`)
        text('orbInfo', `${Math.round(h.orbDamage)} DMG · ${h.orbCount}× · ${h.orbRate.toFixed(1)}/s`)
        flag('orb', 'is-evolved', h.evolved)
        text('gcLv', `LV ${h.gcLevel}`)
        style('gc', '--ready', h.gcReady.toFixed(3))
        flag('gc', 'is-ready', h.gcReady >= 1 && !h.gcActive)
        flag('gc', 'is-active', h.gcActive)
        text('gcState', h.gcActive ? 'COLLAPSING' : h.gcReady >= 1 ? 'AUTO · READY' : 'RECHARGING')
        style('ult', '--ready', (h.ult / 100).toFixed(3))
        style('ultBtn', '--ready', (h.ult / 100).toFixed(3))
        text('ultState', h.ultActive ? 'ACTIVE' : h.ultReady ? 'READY' : `${Math.floor(h.ult)}%`)
        flag('ult', 'is-ready', h.ultReady)
        flag('ultBtn', 'is-ready', h.ultReady)
        style('dash', '--vb-ready', Math.min(1, h.dash).toFixed(3))
        flag('dash', 'is-ready', h.dash >= 1)
        flag('fury', 'is-on', h.fury > 0)
        text('fury', h.fury > 0 ? `FURY ${Math.ceil(h.fury)}s` : '')
        const b = h.boss
        flag('boss', 'is-on', Boolean(b))
        if (b) {
          text('bossName', b.name.toUpperCase())
          text('bossPhase', `PHASE ${ROMAN[b.phase]}`)
          style('bossBar', '--fill', (b.hp / b.maxHp).toFixed(4))
        }
      },
    }
    return () => {
      apiRef.current = null
    }
  }, [apiRef])

  return (
    <div className="vb-hud-game">
      <div className="vb-exp" ref={bind('exp')} role="progressbar" aria-label="Experience">
        <span className="vb-exp-lv">
          LV <b ref={bind('level')}>1</b>
        </span>
      </div>

      <div className="vb-vitals">
        <div className="vb-hp" ref={bind('hpbar')} aria-label="HP">
          <span className="vb-hp-label">HP</span>
          <span className="vb-hp-num" ref={bind('hp')} />
        </div>
      </div>

      <div className="vb-loadout">
        <ul className="vb-slots" aria-label={`Equipment ${gear.items.length} dari ${MAX_SLOTS}`}>
          {SLOTS.map((i) => {
            const item = gear.items[i]
            return item ? (
              <li
                key={`${item.id}-${item.rarity}`}
                className={`vb-slot is-full r-${item.rarity}`}
                style={{ '--rarity': rarityOf(item.rarity).color }}
                title={`${item.name} (${rarityOf(item.rarity).name}) — ${item.desc}`}
                aria-label={`${item.name}, ${rarityOf(item.rarity).name}`}
              >
                <ItemIcon id={item.id} />
              </li>
            ) : (
              <li key={i} className="vb-slot" aria-label="Slot kosong" />
            )
          })}
        </ul>
        <ul className="vb-status">
          {gear.synergies.map((s) => (
            <li key={s.name} className="vb-synergy" title={s.desc}>✦ {s.name}</li>
          ))}
          <li className="vb-buff is-fury" ref={bind('fury')} />
          <li className="vb-buff is-might" ref={bind('might')} />
          <li className="vb-buff is-haste" ref={bind('haste')} />
          <li className="vb-buff is-curse" ref={bind('curse')} />
        </ul>
      </div>

      <canvas ref={mapRef} className="vb-map" width={MAP_W * 2} height={MAP_H * 2} aria-label="Minimap" role="img" />

      <div className="vb-clock">
        <p className="vb-time" ref={bind('time')} aria-label="Survival time">00:00</p>
        <p className="vb-kills">
          <span aria-hidden="true">✦</span> <span ref={bind('kills')}>0</span> <span className="vb-kills-label">KILLS</span>
        </p>
      </div>

      <section className="vb-boss" ref={bind('boss')} aria-label="Boss">
        <p className="vb-boss-name">
          <span ref={bind('bossName')} /> <span className="vb-boss-phase" ref={bind('bossPhase')} />
        </p>
        <div className="vb-boss-bar" ref={bind('bossBar')} />
      </section>

      <button type="button" className="vb-pause" aria-label="Pause" onMouseDown={(e) => e.preventDefault()} onClick={onPause}>
        <span aria-hidden="true">II</span>
      </button>

      <div className="vb-skills" aria-label="Skills">
        <div className="vb-skill vb-skill-orb" ref={bind('orb')}>
          <p className="vb-skill-name"><span ref={bind('orbName')}>VOID ORB</span> <b ref={bind('orbLv')}>LV 1</b></p>
          <p className="vb-skill-info" ref={bind('orbInfo')} />
        </div>
        <div className="vb-skill vb-skill-gc" ref={bind('gc')}>
          <span className="vb-skill-ring" aria-hidden="true" />
          <p className="vb-skill-name">GRAVITY COLLAPSE <b ref={bind('gcLv')}>LV 1</b></p>
          <p className="vb-skill-info" ref={bind('gcState')} />
        </div>
        <div className="vb-skill vb-skill-ult" ref={bind('ult')}>
          <span className="vb-skill-ring" aria-hidden="true" />
          <p className="vb-skill-name">BLACK HOLE <kbd>{ultKey}</kbd></p>
          <p className="vb-skill-info" ref={bind('ultState')}>0%</p>
        </div>
      </div>

      <div className="vb-actions">
        <button
          type="button"
          ref={bind('ultBtn')}
          className="vb-act vb-act-ult"
          aria-label="Black Hole"
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault()
            onUlt()
          }}
          onClick={(e) => e.detail === 0 && onUlt()}
        >
          ULT
        </button>
        <button
          type="button"
          ref={bind('dash')}
          className="vb-act vb-dash is-ready"
          aria-label="Dash"
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault()
            onDash()
          }}
          onClick={(e) => e.detail === 0 && onDash()}
        >
          DASH
        </button>
      </div>
    </div>
  )
}
