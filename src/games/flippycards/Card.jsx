// Muka kartu 3D mengikuti arah design sheet: tebal, glossy, timbul, pastel.
// Ikon di sudut selalu sama dengan di tengah.
import { memo, useId } from 'react'
import { cardLabel, COLORS, parseCard } from './rules'
import { SwapCardFace } from '@/characters/jellyswap/SwapCardFace'

const RAINBOW = ['#f4746b', '#f7a23e', '#f7c444', '#86b861', '#58ace4', '#9b7be0', '#ee7bb8', '#4fc8c0']
const WAVE = 'M112 12C52 14 24 46 22 94c-1 34-2 54-14 70 60-2 88-34 90-82 1-34 2-54 14-70Z'
const point = (angle, r) => [60 + Math.cos(angle) * r, 88 + Math.sin(angle) * r]

function Symbol({ kind, fill, edge }) {
  if (kind === 'skip') {
    return (
      <g fill="none">
        <path d="M60 65a23 23 0 1 0 .1 0ZM44 104l32-32" stroke={edge} strokeWidth="14" strokeLinecap="round" />
        <path d="M60 65a23 23 0 1 0 .1 0ZM44 104l32-32" stroke={fill} strokeWidth="8" strokeLinecap="round" />
      </g>
    )
  }
  if (kind === 'reverse') {
    return (
      <g fill={fill} stroke={edge} strokeWidth="3" strokeLinejoin="round">
        <path d="M43 86c0-14 10-22 24-22v-9l18 15-18 15v-9c-8 0-13 3-13 10Z" />
        <path d="M77 90c0 14-10 22-24 22v9l-18-15 18-15v9c8 0 13-3 13-10Z" />
      </g>
    )
  }
  if (kind === 'draw2') {
    return (
      <g stroke="#fff" strokeWidth="3.5">
        <rect x="42" y="70" width="27" height="38" rx="5" fill={edge} transform="rotate(-12 55 89)" />
        <rect x="40" y="66" width="27" height="38" rx="5" fill={fill} transform="rotate(-12 53 85)" />
        <rect x="57" y="77" width="27" height="38" rx="5" fill={edge} transform="rotate(9 70 96)" />
        <rect x="55" y="73" width="27" height="38" rx="5" fill={fill} transform="rotate(9 68 92)" />
      </g>
    )
  }
  if (kind === 'shift') {
    return (
      <g>
        <circle cx="60" cy="93" r="30" fill="#2c1234" opacity="0.25" />
        <g stroke="#fff" strokeWidth="2.5">
          {RAINBOW.map((color, i) => {
            const [x1, y1] = point((i * Math.PI) / 4, 29)
            const [x2, y2] = point(((i + 1) * Math.PI) / 4, 29)
            return <path key={color} d={`M60 88 L${x1} ${y1} A29 29 0 0 1 ${x2} ${y2} Z`} fill={color} />
          })}
        </g>
        <circle cx="60" cy="88" r="9" fill="#fff" />
        <ellipse cx="52" cy="72" rx="13" ry="7" fill="#fff" opacity="0.55" transform="rotate(-30 52 72)" />
      </g>
    )
  }
  return (
    <g strokeLinejoin="round">
      {RAINBOW.map((color, i) => {
        const angle = (i * Math.PI) / 4
        const [tx, ty] = point(angle, i % 2 ? 29 : 39)
        const [ax, ay] = point(angle - 0.42, 12)
        const [bx, by] = point(angle + 0.42, 12)
        const [mx, my] = point(angle, 10)
        return (
          <g key={color}>
            <path d={`M60 88 L${ax} ${ay} L${tx} ${ty} L${bx} ${by} Z`} fill={color} stroke="#fff" strokeWidth="1.5" />
            <path d={`M${mx} ${my} L${tx} ${ty} L${bx} ${by} Z`} fill="#2c1234" opacity="0.22" />
          </g>
        )
      })}
      <circle cx="60" cy="88" r="6" fill="#fff" />
    </g>
  )
}

// Angka timbul: lapisan sisi (ekstrusi), badan bergradasi, lalu kilap tipis.
function Extruded({ x, y, size, text, fill, edge }) {
  const props = { x, y, textAnchor: 'middle', fontFamily: 'var(--font-card)', fontWeight: 800, fontSize: size, strokeLinejoin: 'round' }
  return (
    <g>
      <text {...props} y={y + 6} fill="#2c1234" opacity="0.2">{text}</text>
      {[4, 3, 2].map((d) => <text key={d} {...props} y={y + d} fill={edge} stroke={edge} strokeWidth="5">{text}</text>)}
      <text {...props} fill={fill} stroke={edge} strokeWidth="4" paintOrder="stroke">{text}</text>
      <text {...props} x={x - 0.8} y={y - 1.2} fill="none" stroke="#fff" strokeWidth="0.9" opacity="0.7">{text}</text>
    </g>
  )
}

export const Card = memo(function Card(props) {
  return parseCard(props.code).kind === 'swap' ? <SwapCardFace {...props} /> : <PlainCard {...props} />
})

function PlainCard({ code, width = 90, className = '' }) {
  const id = useId()
  const { color, kind, isNumber, isWild } = parseCard(code)
  const tone = isWild ? { main: '#523478', deep: '#2b1842' } : COLORS[color]
  const corner = isNumber ? kind : kind === 'draw2' ? '+2' : null
  const url = (name) => `url(#${id}${name})`

  const mark = (x, y, flip) => (
    <g transform={`translate(${x} ${y})${flip ? ' rotate(180)' : ''}`}>
      {corner ? (
        <Extruded x={0} y={6} size={20} text={corner} fill="#fff" edge={tone.deep} />
      ) : (
        <g transform="scale(0.33) translate(-60 -88)"><circle cx="60" cy="88" r="40" fill="#fff" /><Symbol kind={kind} fill={tone.main} edge={tone.deep} /></g>
      )}
    </g>
  )

  return (
    <svg viewBox="0 0 120 180" width={width} height={width * 1.5} className={`block overflow-visible rounded-[14%] shadow-[0_6px_10px_rgb(30_8_50/0.34)] ${className}`} role="img" aria-label={cardLabel(code)}>
      <defs>
        <linearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#fff4e0" />
          <stop offset="1" stopColor="#e3c9a4" />
        </linearGradient>
        <radialGradient id={`${id}body`} cx="0.28" cy="0.18" r="1.05">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.28" stopColor={tone.main} />
          <stop offset="1" stopColor={tone.deep} />
        </radialGradient>
        <linearGradient id={`${id}wave`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#f1e7f6" />
        </linearGradient>
        <linearGradient id={`${id}num`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.18" stopColor={tone.main} />
          <stop offset="1" stopColor={tone.deep} />
        </linearGradient>
        <linearGradient id={`${id}gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.65" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}clip`}><rect x="8" y="8" width="104" height="160" rx="12" /></clipPath>
      </defs>

      {/* ketebalan kartu */}
      <rect x="1" y="5" width="118" height="174" rx="17" fill="#b9966c" />
      <rect x="1" y="3" width="118" height="174" rx="17" fill="#d8bd94" />
      <rect x="1" y="1" width="118" height="174" rx="17" fill={url('rim')} />

      <rect x="8" y="8" width="104" height="160" rx="12" fill={url('body')} />
      <g clipPath={url('clip')}>
        <path d={WAVE} fill="#2c1234" opacity="0.22" transform="translate(1.5 3.5)" />
        <path d={WAVE} fill={url('wave')} />
      </g>
      {/* tepi dalam: gelap di atas, terang di bawah, supaya terasa cekung */}
      <rect x="8.8" y="8.8" width="102.4" height="158.4" rx="11.5" fill="none" stroke="#2c1234" strokeOpacity="0.22" strokeWidth="1.6" />

      {isNumber ? (
        <Extruded x={60} y={108} size={62} text={kind} fill={url('num')} edge={tone.deep} />
      ) : (
        <Symbol kind={kind} fill={tone.main} edge={tone.deep} />
      )}
      {(kind === '6' || kind === '9') && <rect x="48" y="122" width="24" height="5" rx="2.5" fill={tone.deep} />}
      {kind === 'burst' && <Extruded x={60} y={146} size={12} text="BURST" fill="#fff" edge="#2b1842" />}
      {mark(23, 26)}
      {mark(97, 150, true)}

      {/* kilap kaca */}
      <path d="M12 52V22c0-7 4-11 11-11h72c6 0 10 2 12 6C74 20 34 30 12 52Z" fill={url('gloss')} />
      <circle cx="101" cy="22" r="2.6" fill="#fff" opacity="0.85" />
    </svg>
  )
}
