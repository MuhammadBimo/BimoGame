// Avatar jelly orisinal. Warna dan wajah dasar ditentukan dari nama,
// sehingga sama di semua perangkat. `mood` membuatnya bergerak dan berekspresi.
import { memo, useId } from 'react'
import './avatar.css'

// 10 warna berbeda jauh; tiap kursi (variant 0-9) juga punya aksesori sendiri
const COLORS = ['#ff9dbd', '#7fa8ff', '#9ed66b', '#ffd24d', '#c58cf0', '#4fd3c4', '#ff9a52', '#f4f1ea', '#c49a7a', '#8f95a8']

const edge = { stroke: '#46234f', strokeWidth: 2.5, strokeLinejoin: 'round' }
const ACCESSORIES = [
  <path key="daun" d="M32 8c-2-8 3-13 10-12 0 7-4 11-10 12Z" fill="#9ed66b" {...edge} />,
  <path key="pita" d="M45 14 33 9v13l12-6 12 6V9Z" fill="#ff5c8d" {...edge} />,
  <path key="mahkota" d="M20 12 18-2l8 6 6-9 6 9 8-6-2 14Z" fill="#ffd24d" {...edge} />,
  <path key="topi" d="M16 15C18 0 46 0 48 15l11 3H16Z" fill="#e8455f" {...edge} />,
  <path key="bintang" d="m47 3 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z" fill="#fff27a" {...edge} />,
  <g key="headset" fill="#46234f"><path d="M9 36C9 2 55 2 55 36" fill="none" stroke="#46234f" strokeWidth="4" /><rect x="3" y="30" width="11" height="17" rx="5" /><rect x="50" y="30" width="11" height="17" rx="5" /></g>,
  <g key="bunga" fill="#fff" {...edge}><circle cx="17" cy="9" r="5" /><circle cx="25" cy="13" r="5" /><circle cx="18" cy="18" r="5" /><circle cx="20" cy="13" r="3" fill="#ffd24d" /></g>,
  <g key="kucing" fill="#f4f1ea" {...edge}><path d="M12 22 10 2l17 9Z" /><path d="m52 22 2-20-17 9Z" /></g>,
  <g key="antena" {...edge}><path d="M26 9 20-3M38 9l6-12" fill="none" /><circle cx="20" cy="-3" r="4" fill="#ff9dbd" /><circle cx="44" cy="-3" r="4" fill="#ff9dbd" /></g>,
  <path key="tunas" d="M32 9V-2m0 4c-7-6-12-3-13 1 5 4 10 3 13-1Zm0 0c7-6 12-3 13 1-5 4-10 3-13-1Z" fill="#9ed66b" {...edge} />,
]
const INK = '#2c1234'

// Karakter khusus (look 10+): bentuk badan, warna, dan hiasan sendiri.
//   back  = digambar di belakang badan (telinga, tanduk, sayap)
//   skin  = motif di atas badan, dipotong mengikuti badan (bintik jerapah, lipatan)
//   front = di atas wajah (paruh, jengger)
const SPECIES = {
  // jelly tai: tiga susun, ujung melintir, ditemani lalat kecil
  10: {
    color: '#a86a3d',
    body: 'M33 3c3 4 2 8-2 10 9 0 15 5 15 12 9 2 14 8 14 16 5 3 6 8 4 12-3 5-14 7-32 7S3 58 0 53c-2-4 0-9 4-12 0-8 5-14 14-16 0-7 6-11 13-12-2-3-1-7 2-10Z',
    skin: (dark) => (
      <g fill="none" stroke={dark} strokeWidth="2.4" strokeLinecap="round" opacity="0.55">
        <path d="M19 25q13 7 26 0" />
        <path d="M5 41q4 4 10 5M59 41q-4 4-10 5" />
      </g>
    ),
    front: (
      <g className="bubble">
        <path d="M48 2q3-3 0-6t0-6M54 6q3-3 0-6t0-6" fill="none" stroke="#9ed66b" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        <ellipse cx="58" cy="-6" rx="3" ry="2" fill="#d8f1ff" stroke={INK} strokeWidth="1.2" transform="rotate(-25 58 -6)" />
        <ellipse cx="62" cy="-5" rx="3" ry="2" fill="#d8f1ff" stroke={INK} strokeWidth="1.2" transform="rotate(25 62 -5)" />
        <circle cx="60" cy="-2.5" r="2.4" fill={INK} />
      </g>
    ),
  },
  // jelly bebek: kuning, jambul, sayap kecil, paruh pipih
  11: {
    color: '#ffdf4f',
    body: 'M32 8C15 8 5 20 5 36c0 14 11 22 27 22s27-8 27-22C59 20 49 8 32 8Z',
    back: (
      <g fill="#ffcf2e" stroke="#46234f" strokeWidth="2.4" strokeLinejoin="round">
        <path d="M7 38c-8 1-11 8-7 13 4 1 8-2 9-6Z" />
        <path d="M57 38c8 1 11 8 7 13-4 1-8-2-9-6Z" />
      </g>
    ),
    front: (
      <g stroke="#46234f" strokeWidth="2.2" strokeLinejoin="round">
        <path d="M31 9c-3-6 0-11 5-11-1 3 0 5 2 7-3 0-5 2-7 4Z" fill="#ffcf2e" />
        <path d="M22 45c0-4 5-5 10-5s10 1 10 5-5 6-10 6-10-2-10-6Z" fill="#ff9b37" />
        <path d="M24 46q8 3 16 0" fill="none" />
      </g>
    ),
  },
  // jelly ayam: putih, jengger dan pial merah, paruh segitiga
  12: {
    color: '#fbf5ea',
    body: 'M32 7C17 7 6 26 6 41c0 12 11 17 26 17s26-5 26-17C58 26 47 7 32 7Z',
    back: (
      <g fill="#f1e6d2" stroke="#46234f" strokeWidth="2.4" strokeLinejoin="round">
        <path d="M8 40c-7-1-11 4-8 10 4 2 8 0 9-4Z" />
        <path d="M56 40c7-1 11 4 8 10-4 2-8 0-9-4Z" />
      </g>
    ),
    front: (
      <g stroke="#46234f" strokeWidth="2.2" strokeLinejoin="round">
        <path d="M23 11c-4-6 0-11 5-7 1-7 9-7 9 0 4-5 10-1 6 7Z" fill="#ee4057" />
        <path d="M27 42h10l-5 7Z" fill="#ffb238" />
        <path d="M32 49c-3 2-4 7 0 8 4-1 3-6 0-8Z" fill="#ee4057" />
      </g>
    ),
  },
  // jelly jerapah: kuning keemasan berbintik, dua tanduk kecil, telinga
  13: {
    color: '#f6c552',
    body: 'M32 7C17 7 6 26 6 41c0 12 11 17 26 17s26-5 26-17C58 26 47 7 32 7Z',
    back: (
      <g stroke="#46234f" strokeWidth="2.4" strokeLinejoin="round">
        <path d="M24 12 22-1M40 12l2-13" fill="none" strokeLinecap="round" />
        <circle cx="22" cy="-3" r="4" fill="#9b5a2a" />
        <circle cx="42" cy="-3" r="4" fill="#9b5a2a" />
        <path d="M14 20C4 16-1 20 2 25c4 2 9 0 12-3Z" fill="#f6c552" />
        <path d="M50 20c10-4 15 0 12 5-4 2-9 0-12-3Z" fill="#f6c552" />
      </g>
    ),
    skin: () => (
      <g fill="#b8732f" opacity="0.85">
        <path d="M27 13c4-2 9 0 9 4s-5 6-9 4-3-6 0-8Z" />
        <path d="M10 28c4-1 7 2 6 6s-6 4-8 1 0-6 2-7Z" />
        <path d="M48 25c4-1 8 2 7 6s-6 4-8 1-2-6 1-7Z" />
        <path d="M6 50c3-1 6 1 5 4s-5 3-6 1Z" />
        <path d="M52 51c3-2 7 0 6 3s-5 4-7 2Z" />
        <path d="M37 54c3-1 6 0 5 3s-5 2-6 0Z" />
      </g>
    ),
  },
}

const avatarSeed = (name) => [...(name || '?')].reduce((sum, ch) => (sum * 31 + ch.codePointAt(0)) % 100003, 7)

const line = { stroke: INK, strokeWidth: 3, fill: 'none', strokeLinecap: 'round' }
const dots = (
  <g>
    {[23, 41].map((x) => (
      <g key={x}>
        <ellipse cx={x} cy="37" rx="4.4" ry="5.2" fill={INK} />
        <circle cx={x + 1.5} cy="34.8" r="1.7" fill="#fff" />
        <circle cx={x - 1.4} cy="39.4" r="0.8" fill="#fff" opacity="0.8" />
      </g>
    ))}
  </g>
)

// campur warna dengan putih (amount > 0) atau hitam keunguan (amount < 0)
function shade(hex, amount) {
  const target = amount > 0 ? [255, 255, 255] : [44, 18, 52]
  const t = Math.abs(amount)
  const parts = [1, 3, 5].map((i, n) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + target[n] * t))
  return `rgb(${parts.join(',')})`
}

const SHAPES = [
  'M32 7C17 7 6 26 6 41c0 12 11 17 26 17s26-5 26-17C58 26 47 7 32 7Z', // tetes
  'M32 8C15 8 5 20 5 36c0 14 11 22 27 22s27-8 27-22C59 20 49 8 32 8Z', // bulat
  'M21 9h22c10 0 14 7 15 18l1 18c0 10-9 13-27 13S5 55 5 45l1-18C7 16 11 9 21 9Z', // mochi kotak
  'M32 7C21 7 17 17 15 29 13 40 4 43 6 50c2 6 12 8 26 8s24-2 26-8c2-7-7-10-9-21C47 17 43 7 32 7Z', // lonceng
  'M29 8C18 8 12 15 11 24 5 28 3 37 7 44c3 11 12 14 26 14s26-5 26-17c0-8-3-11-7-15C50 15 41 8 29 8Z', // gumpal
]

function Face({ mood, seed }) {
  if (mood === 'shock') {
    return (
      <>
        <g fill="#fff" stroke={INK} strokeWidth="2">
          <circle cx="23" cy="36" r="6.500" />
          <circle cx="41" cy="36" r="6.500" />
        </g>
        <circle cx="23" cy="36" r="2" fill={INK} />
        <circle cx="41" cy="36" r="2" fill={INK} />
        <ellipse cx="32" cy="50" rx="4.500" ry="5.500" fill={INK} />
        <path className="tear" d="M52 24q-4 7 0 9t0-9Z" fill="#9fe0ff" />
      </>
    )
  }
  if (mood === 'happy') {
    return (
      <>
        <path d="M19 38q4-7 8 0M37 38q4-7 8 0" {...line} />
        <path d="M24 43h16q-1 10-8 10t-8-10Z" fill={INK} />
        <path d="M28 50q4-3 8 0-4 3-8 0Z" fill="#ff7aa2" />
      </>
    )
  }
  if (mood === 'cry') {
    return (
      <>
        <path d="M19 36q4 4 8 0M37 36q4 4 8 0" {...line} />
        <path d="M26 50q6-8 12 0" {...line} />
        {[21, 43].map((x) => <path key={x} className="tear" d={`M${x} 39q-4 7 0 9t0-9Z`} fill="#58c4ff" />)}
      </>
    )
  }
  if (mood === 'angry') {
    return (
      <>
        <path d="M17 31l11 5M47 31l-11 5" {...line} />
        <g fill={INK}><circle cx="23" cy="40" r="3.2" /><circle cx="41" cy="40" r="3.2" /></g>
        <path d="M25 50q7-6 14 0" {...line} />
        <path className="vein" d="M46 15l4 4m0-4-4 4m7-1v7m-4-3.500h8" stroke="#e8304f" strokeWidth="2.500" fill="none" strokeLinecap="round" />
      </>
    )
  }
  if (mood === 'think') {
    return (
      <>
        {dots}
        <path d="M28 48h9" {...line} />
        <g className="bubble" fill="#fff" stroke={INK} strokeWidth="1.500">
          <circle cx="50" cy="16" r="2.500" />
          <circle cx="56" cy="9" r="4" />
        </g>
      </>
    )
  }
  if (mood === 'sleep') {
    return (
      <>
        <path d="M19 38h8M37 38h8" {...line} />
        <ellipse cx="32" cy="47" rx="3" ry="3.500" fill={INK} />
        <text className="bubble" x="48" y="18" fontSize="15" fontWeight="900" fill={INK}>z</text>
      </>
    )
  }
  const face = Math.floor(seed / 7) % 3
  return (
    <>
      {face === 1 ? <path d="M19 38q4-6 8 0M37 38q4-6 8 0" {...line} /> : <g className="blink">{dots}</g>}
      {face === 2 ? <ellipse cx="32" cy="47" rx="4" ry="4.500" fill={INK} /> : <path d="M27 44q5 5 10 0" {...line} />}
    </>
  )
}

// viewBox sengaja diberi ruang di atas, supaya aksesori dan lompatan tidak terpotong.
// memo: props selalu primitif; meja di-render ulang sering selama animasi, avatar jarang berubah
export const Avatar = memo(function Avatar({ name, mood, variant, className = 'size-12' }) {
  const id = useId()
  const seed = avatarSeed(name)
  const species = SPECIES[variant]
  const base = species?.color ?? COLORS[(variant ?? seed) % COLORS.length]
  const color = mood === 'angry' ? '#ff6b6b' : base
  const body = species?.body ?? SHAPES[(variant ?? seed) % SHAPES.length]
  return (
    <svg viewBox="-8 -17 80 80" className={`shrink-0 overflow-visible ${mood ? `mood mood-${mood}` : ''} ${className}`} aria-hidden="true" data-mood={mood}>
      <defs>
        <radialGradient id={`${id}b`} cx="0.34" cy="0.26" r="0.85">
          <stop offset="0" stopColor={shade(color, 0.7)} />
          <stop offset="0.35" stopColor={shade(color, 0.12)} />
          <stop offset="0.72" stopColor={color} />
          <stop offset="1" stopColor={shade(color, -0.42)} />
        </radialGradient>
        {species?.skin && <clipPath id={`${id}c`}><path d={body} /></clipPath>}
        <radialGradient id={`${id}s`}>
          <stop offset="0" stopColor="#14041f" stopOpacity="0.45" />
          <stop offset="1" stopColor="#14041f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="58" rx="27" ry="5" fill={`url(#${id}s)`} />
      <g>
        {species?.back}
        <path d={body} fill={`url(#${id}b)`} stroke={shade(color, -0.6)} strokeWidth="2.4" />
        {species?.skin && <g clipPath={`url(#${id}c)`}>{species.skin(shade(color, -0.45))}</g>}
        {/* pantulan cahaya dari bawah */}
        <path d="M13 49c6 7 32 9 40-1" fill="none" stroke={shade(color, 0.55)} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        {/* kilap jelly */}
        <ellipse cx="21" cy="22" rx="8" ry="4.5" fill="#fff" opacity="0.8" transform="rotate(-42 21 22)" />
        <circle cx="15.5" cy="31" r="2" fill="#fff" opacity="0.7" />
        <ellipse cx="16" cy="45" rx="5" ry="3" fill="#ff5c8d" opacity="0.32" />
        <ellipse cx="48" cy="45" rx="5" ry="3" fill="#ff5c8d" opacity="0.32" />
        <Face mood={mood} seed={seed} />
        {species ? species.front : variant != null && ACCESSORIES[variant % ACCESSORIES.length]}
      </g>
    </svg>
  )
})
