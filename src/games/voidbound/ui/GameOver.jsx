// Layar Game Over: hasil run + PLAY AGAIN / MAIN MENU. Hasil disimpan ke riwayat lokal sekali.
import { useEffect, useRef, useState } from 'react'
import { loadStats, recordRun } from '../save/storage'
import { describeItem, rarityOf } from '../sim/items'
import { ItemIcon } from './ItemIcon'

const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const fmt = (n) => Math.round(n).toLocaleString('en-US')

export function GameOver({ result, onAgain, onMenu }) {
  const again = useRef(null)
  const saved = useRef(false)
  // rekor sebelum run ini (dibaca sekali), dibandingkan dengan hasil sekarang
  const [prevBest] = useState(() => loadStats().bestTime)
  const isBest = result.time > 0 && result.time > prevBest
  const best = Math.max(prevBest, result.time)

  useEffect(() => {
    if (saved.current) return
    saved.current = true
    recordRun({
      time: result.time,
      kills: result.kills,
      level: result.level,
      bosses: result.bosses,
      damageDealt: result.damageDealt,
      damageTaken: result.damageTaken,
      equipment: result.equipment, // catatan riwayat saja, bukan inventaris
      skills: result.skills.map((s) => ({ id: s.id, level: s.level })),
    })
  }, [result])

  useEffect(() => {
    const timer = setTimeout(() => again.current?.focus(), 500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="vb-over" role="dialog" aria-modal="true" aria-labelledby="vb-over-title">
      <div className="vb-over-panel">
        <p className="vb-choice-eyebrow">Nyx kembali ke dalam void</p>
        <h2 id="vb-over-title" className="vb-over-title">THE VOID CLAIMS YOU</h2>
        {isBest && <p className="vb-over-best">NEW BEST TIME</p>}
        <dl className="vb-over-stats">
          <div><dt>SURVIVAL TIME</dt><dd>{fmtTime(result.time)}</dd></div>
          <div><dt>MONSTERS KILLED</dt><dd>{fmt(result.kills)}</dd></div>
          <div><dt>BOSSES DEFEATED</dt><dd>{result.bosses}</dd></div>
          <div><dt>HIGHEST LEVEL</dt><dd>{result.level}</dd></div>
          <div><dt>DAMAGE DEALT</dt><dd>{fmt(result.damageDealt)}</dd></div>
          <div><dt>DAMAGE RECEIVED</dt><dd>{fmt(result.damageTaken)}</dd></div>
        </dl>
        <ul className="vb-over-skills" aria-label="Skills used">
          {result.skills.map((s) => (
            <li key={s.name}>
              <span>{s.name}</span>
              <span>LV {s.level}</span>
              <span>{fmt(s.uses)}×</span>
            </li>
          ))}
        </ul>
        {result.equipment.length > 0 && (
          <ul className="vb-over-gear" aria-label="Equipment run ini">
            {result.equipment.map((item) => (
              <li key={item.id} style={{ '--rarity': rarityOf(item.rarity).color }} title={`${describeItem(item).name} (${rarityOf(item.rarity).name})`}>
                <ItemIcon id={item.id} />
                <span>{describeItem(item).name}</span>
              </li>
            ))}
          </ul>
        )}
        {result.synergies.length > 0 && <p className="vb-over-bestline">Synergy: {result.synergies.join(' · ')}</p>}
        <p className="vb-over-bestline">Best: {fmtTime(best)}</p>
        <div className="vb-over-actions">
          <button ref={again} type="button" className="vb-btn is-primary" onClick={onAgain}>PLAY AGAIN</button>
          <button type="button" className="vb-btn" onClick={onMenu}>MAIN MENU</button>
        </div>
      </div>
    </div>
  )
}
