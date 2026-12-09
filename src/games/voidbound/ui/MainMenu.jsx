// Menu utama VOIDBOUND. Bisa dipakai dengan mouse, sentuhan, atau keyboard (panah / W-S, Enter).
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { loadStats } from '../save/storage'
import { MENU_ITEMS } from '../screens'
import { fmtTime } from './format'
import { Nyx3D } from './Nyx3D'

export function MainMenu({ onOpen, focusId }) {
  const listRef = useRef(null)
  const [best] = useState(() => loadStats().bestTime)

  // panah atas/bawah (atau W/S) memindah fokus antar tombol, berputar di ujung
  const moveFocus = (event) => {
    const step = { ArrowDown: 1, s: 1, S: 1, ArrowUp: -1, w: -1, W: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const buttons = [...listRef.current.querySelectorAll('button')]
    const at = buttons.indexOf(document.activeElement)
    buttons.at((at + step) % buttons.length)?.focus()
  }

  return (
    <div className="vb-menu">
      <Link to="/" className="vb-exit">← BimoGame</Link>

      <header className="vb-brand">
        <h1 className="vb-title">VOIDBOUND</h1>
        <p className="vb-tagline">A supernatural survivor</p>
      </header>

      <div className="vb-stage">
        <span className="vb-sigil" aria-hidden="true" />
        <Nyx3D />
      </div>

      <nav aria-label="VOIDBOUND menu" className="vb-menu-nav">
        <ul ref={listRef} className="vb-menu-list" onKeyDown={moveFocus}>
          {MENU_ITEMS.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                className={`vb-menu-item${item.id === 'play' ? ' is-play' : ''}`}
                onClick={() => onOpen(item.id)}
                // kembali dari sub-layar: fokus ke tombol asal; pertama kali: tombol PLAY
                autoFocus={focusId && focusId !== 'records' ? focusId === item.id : i === 0}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="vb-link vb-records-link" onClick={() => onOpen('records')}>
          Catatan run{best > 0 ? ` · terbaik ${fmtTime(best)}` : ''}
        </button>
      </nav>
    </div>
  )
}
