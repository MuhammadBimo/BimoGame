import { Droplets, Moon, RefreshCw, Sparkles } from 'lucide-react'
import { cardLabel, parseCard, SUITS } from './rules'

// Simbol rasa orisinal, supaya tidak hanya mengandalkan warna.
export function SuitIcon({ suit, className = '', style }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true" fill="currentColor">
      {suit === 's' && [0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="12" cy="6.5" rx="3.4" ry="5" transform={`rotate(${angle} 12 12)`} />
      ))}
      {suit === 'o' && <path d="M2 18C4 8 12 3 20 8c-5-1-8 2-6 5s6 2 8-1v8H2Z" />}
      {suit === 'd' && <path d="M21 3C9 3 3 9 4 17l-2 4 2 1 2-3c9 2 15-5 15-16Z" />}
      {suit === 'p' && <path d="M12 8c-5-3-10 0-9 6s5 9 9 7c4 2 8-1 9-7s-4-9-9-6Zm0-1c0-3 2-5 5-4-1 3-2 4-5 4Z" />}
    </svg>
  )
}

const actionIcons = { tidur: Moon, putar: RefreshCw, pelangi: Sparkles, ciprat: Droplets }
const WILD = 'conic-gradient(from 45deg, #ff4f87, #4c6bff, #35a853, #9b4dca, #ff4f87)'

function Symbol({ kind, scale }) {
  const Icon = actionIcons[kind]
  const size = `calc(var(--w) * ${scale})`
  if (Icon) return <Icon style={{ width: size, height: size }} strokeWidth={3} aria-hidden="true" />
  return <span className="font-display leading-none" style={{ fontSize: size }}>{kind === 'tambah' ? '+2' : kind}</span>
}

/** Muka kartu. Lebar diatur lewat `width` (px); semua isi ikut berskala. */
export function Card({ code, width = 80, className = '' }) {
  const { suit, kind, isWild } = parseCard(code)
  const color = isWild ? '#2c1234' : SUITS[suit].hex
  return (
    <span
      role="img"
      aria-label={cardLabel(code)}
      className={`card3d relative block shrink-0 ${className}`}
      style={{ '--w': `${width}px`, '--suit': color }}
    >
      <span className="card3d-face" style={{ background: `linear-gradient(155deg, color-mix(in srgb, ${color} 78%, white), ${color} 45%, color-mix(in srgb, ${color} 72%, black))` }}>
        <span className="card3d-blob" style={isWild ? { background: WILD, color: 'white' } : { color }}>
          <Symbol kind={kind} scale={kind === 'tambah' ? 0.34 : 0.44} />
        </span>
        {['card3d-corner', 'card3d-corner card3d-corner-end'].map((position) => (
          <span key={position} className={position}>
            <Symbol kind={kind} scale={0.17} />
            {!isWild && <SuitIcon suit={suit} style={{ width: 'calc(var(--w) * 0.14)', height: 'calc(var(--w) * 0.14)' }} />}
          </span>
        ))}
        {!actionIcons[kind] ? null : <span className="card3d-name">{cardLabel(code).split(' ')[0]}</span>}
        <span className="card3d-gloss" />
      </span>
    </span>
  )
}

export function CardBack({ width = 80, className = '' }) {
  return (
    <span aria-hidden="true" className={`card3d relative block shrink-0 ${className}`} style={{ '--w': `${width}px` }}>
      <span className="card3d-face card3d-back">
        <span className="card3d-emblem">
          <span className="font-display" style={{ fontSize: 'calc(var(--w) * 0.18)' }}>LUDES</span>
        </span>
        <span className="card3d-gloss" />
      </span>
    </span>
  )
}
