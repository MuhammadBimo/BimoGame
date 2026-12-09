// Statistik & riwayat run yang tersimpan di perangkat ini.
import { useState } from 'react'
import { loadRuns, loadStats } from '../save/storage'
import { describeItem, itemDef, rarityOf } from '../sim/items'
import { fmtNum, fmtTime } from './format'
import { ItemIcon } from './ItemIcon'
import { ScreenFrame } from './ScreenFrame'

const date = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export function Records({ onBack }) {
  const [stats] = useState(loadStats)
  const [runs] = useState(loadRuns)
  const best = stats.bestRun

  return (
    <ScreenFrame title="RUN RECORDS" eyebrow="Tersimpan di perangkat ini" onBack={onBack}>
      <dl className="vb-facts is-stats">
        <div><dt>Total run</dt><dd>{fmtNum(stats.runs)}</dd></div>
        <div><dt>Monster dikalahkan</dt><dd>{fmtNum(stats.kills)}</dd></div>
        <div><dt>Boss dikalahkan</dt><dd>{fmtNum(stats.bossesDefeated)}</dd></div>
        <div><dt>Total waktu bertahan</dt><dd>{fmtTime(stats.timePlayed)}</dd></div>
        <div><dt>Level tertinggi</dt><dd>{stats.highestLevel || '-'}</dd></div>
        <div><dt>Run terbaik</dt><dd>{stats.bestTime ? fmtTime(stats.bestTime) : '-'}</dd></div>
      </dl>
      {best && <p className="vb-note">Run terbaik: level {best.level}, {fmtNum(best.kills)} kill, {best.bosses} boss · {date(best.endedAt)}</p>}
      <h3 className="vb-sub">Riwayat</h3>
      {runs.length === 0 ? (
        <p className="vb-note">Belum ada run. Masuki arena untuk mencatat yang pertama.</p>
      ) : (
        <ol className="vb-history">
          {runs.map((run, i) => (
            <li key={`${run.endedAt}-${i}`}>
              <b>{fmtTime(run.time)}</b>
              <span>LV {run.level} · {fmtNum(run.kills)} kill · {run.bosses} boss</span>
              <span className="vb-history-gear">
                {run.equipment.filter((it) => itemDef(it.id)).map((it) => (
                  <i key={it.id} style={{ '--rarity': rarityOf(it.rarity).color }} title={`${describeItem(it).name} (${rarityOf(it.rarity).name})`}>
                    <ItemIcon id={it.id} />
                  </i>
                ))}
              </span>
              <time dateTime={run.endedAt}>{date(run.endedAt)}</time>
            </li>
          ))}
        </ol>
      )}
    </ScreenFrame>
  )
}
