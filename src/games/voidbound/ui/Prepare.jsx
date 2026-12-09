// Persiapan sebelum masuk: ringkasan pilihan, kontrol, dan rekor.
import { useState } from 'react'
import { loadStats } from '../save/storage'
import { useVoidboundSettings } from '../save/useSettings'
import { fmtTime } from './format'
import { keyLabel } from './keyLabel'
import { ScreenFrame } from './ScreenFrame'

export function Prepare({ onBack, onEnter }) {
  const { settings: s, graphics } = useVoidboundSettings()
  const [stats] = useState(loadStats)
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches
  const controls = touch
    ? [['Gerak', 'Joystick (sisi kiri layar)'], ['Dash', 'Tombol DASH'], ['Black Hole', 'Tombol ULT'], ['Pause', 'Tombol II']]
    : [
        ['Gerak', `${['up', 'left', 'down', 'right'].map((a) => keyLabel(s.keys[a])).join(' ')} / panah`],
        ['Dash', keyLabel(s.keys.dash)],
        ['Black Hole', keyLabel(s.keys.ult)],
        ['Pause', `Esc / ${keyLabel(s.keys.pause)}`],
      ]

  return (
    <ScreenFrame title="PREPARE" eyebrow="Nyx · The Abyssal Shrine" onBack={onBack} className="vb-prepare">
      <p className="vb-lead">Bertahan selama mungkin. Kumpulkan EXP, buka peti, pasang sampai 6 equipment. Semua hilang saat kamu tumbang; hanya catatan run yang tersimpan.</p>
      <dl className="vb-facts">
        {controls.map(([name, value]) => (
          <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
        ))}
        <div><dt>Grafis</dt><dd>{graphics.toUpperCase()}</dd></div>
        <div><dt>Rekor bertahan</dt><dd>{stats.bestTime ? fmtTime(stats.bestTime) : 'belum ada'}</dd></div>
      </dl>
      {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
      <button type="button" className="vb-btn is-primary vb-enter" autoFocus onClick={onEnter}>ENTER ARENA</button>
    </ScreenFrame>
  )
}
