// Muka kartu mengikuti design sheet: bingkai krem, warna pastel, bidang putih bergelombang.
// Ikon di sudut selalu sama dengan di tengah.
import { useId } from 'react'
import { cardLabel, COLORS, parseCard } from './rules'

const RAINBOW = ['#f4746b', '#f7a23e', '#f7c444', '#86b861', '#58ace4', '#9b7be0', '#ee7bb8', '#4fc8c0']
const point = (angle, r) => [60 + Math.cos(angle) * r, 88 + Math.sin(angle) * r]

function Symbol({ kind, color }) {
  if (kind === 'skip') {
    return (
      <g fill="none" stroke={color} strokeWidth="9">
        <circle cx="60" cy="88" r="23" />
        <path d="M44 104 76 72" />
      </g>
    )
  }
  if (kind === 'reverse') {
    return (
      <g fill={color}>
        <path d="M43 86c0-14 10-22 24-22v-9l18 15-18 15v-9c-8 0-13 3-13 10Z" />
        <path d="M77 90c0 14-10 22-24 22v9l-18-15 18-15v9c8 0 13-3 13-10Z" />
      </g>
    )
  }
  if (kind === 'draw2') {
    return (
      <g stroke="#fff" strokeWidth="3.5">
        <rect x="40" y="66" width="27" height="38" rx="5" fill={color} transform="rotate(-12 53 85)" />
        <rect x="55" y="73" width="27" height="38" rx="5" fill={color} transform="rotate(9 68 92)" />
      </g>
    )
  }
  if (kind === 'shift') {
    return (
      <g stroke="#fff" strokeWidth="2.5">
        {RAINBOW.map((fill, i) => {
          const [x1, y1] = point((i * Math.PI) / 4, 27)
          const [x2, y2] = point(((i + 1) * Math.PI) / 4, 27)
          return <path key={fill} d={`M60 88 L${x1} ${y1} A27 27 0 0 1 ${x2} ${y2} Z`} fill={fill} />
        })}
        <circle cx="60" cy="88" r="8" fill="#fff" />
      </g>
    )
  }
  return (
    <g>
      {RAINBOW.map((fill, i) => {
        const angle = (i * Math.PI) / 4
        const [tx, ty] = point(angle, i % 2 ? 27 : 36)
        const [ax, ay] = point(angle - 0.4, 11)
        const [bx, by] = point(angle + 0.4, 11)
        return <path key={fill} d={`M60 88 L${ax} ${ay} L${tx} ${ty} L${bx} ${by} Z`} fill={fill} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
      })}
    </g>
  )
}

export function Card({ code, width = 90, className = '' }) {
  const id = useId()
  const { color, kind, isNumber, isWild } = parseCard(code)
  const tone = isWild ? { main: '#3d2557', deep: '#3d2557' } : COLORS[color]
  const corner = isNumber ? kind : kind === 'draw2' ? '+2' : null

  const mark = (x, y, flip) => (
    <g transform={`translate(${x} ${y})${flip ? ' rotate(180)' : ''}`}>
      {corner ? (
        <text textAnchor="middle" y="7" fontFamily="var(--font-display)" fontSize="20" fill="#fff" stroke={tone.deep} strokeWidth="3" paintOrder="stroke">{corner}</text>
      ) : (
        <g transform="scale(0.34) translate(-60 -88)"><circle cx="60" cy="88" r="40" fill="#fff" /><Symbol kind={kind} color={tone.deep} /></g>
      )}
    </g>
  )

  return (
    <svg viewBox="0 0 120 176" width={width} height={(width * 176) / 120} className={`block rounded-[10%] drop-shadow-[0_5px_5px_rgb(30_8_50/0.35)] ${className}`} role="img" aria-label={cardLabel(code)}>
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={tone.main} stopOpacity="0.82" />
          <stop offset="0.5" stopColor={tone.main} />
          <stop offset="1" stopColor={tone.deep} />
        </linearGradient>
        <clipPath id={`${id}c`}><rect x="8" y="8" width="104" height="160" rx="11" /></clipPath>
      </defs>
      <rect x="1" y="1" width="118" height="174" rx="16" fill="#fff8ea" stroke="#d8c3a5" strokeWidth="2" />
      <rect x="8" y="8" width="104" height="160" rx="11" fill={`url(#${id}f)`} />
      <g clipPath={`url(#${id}c)`}>
        <path d="M112 12C52 14 24 46 22 94c-1 34-2 54-14 70 60-2 88-34 90-82 1-34 2-54 14-70Z" fill="#fff" opacity="0.97" />
        <path d="M8 8h104L8 92Z" fill="#fff" opacity="0.14" />
      </g>
      {isNumber ? (
        <text x="60" y="110" textAnchor="middle" fontFamily="var(--font-display)" fontSize="62" fill={tone.main} stroke={tone.deep} strokeWidth="6" paintOrder="stroke" strokeLinejoin="round">{kind}</text>
      ) : (
        <Symbol kind={kind} color={tone.deep} />
      )}
      {(kind === '6' || kind === '9') && <rect x="48" y="120" width="24" height="5" rx="2.5" fill={tone.deep} />}
      {kind === 'burst' && <text x="60" y="146" textAnchor="middle" fontFamily="var(--font-display)" fontSize="11" fill="#3d2557">BURST</text>}
      {mark(23, 26)}
      {mark(97, 150, true)}
    </svg>
  )
}
