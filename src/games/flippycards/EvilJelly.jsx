// Jelly licik 3D: ungu gelap glossy, satu mata mengedip, seringai bergigi tajam.
import { useId } from 'react'

const BODY = 'M60 6C30 6 16 38 10 62 2 76 6 94 28 94c10 0 12-6 20-4s12 8 26 5 14-8 24-5 16-6 12-20C102 40 92 6 60 6Z'

export function EvilJelly(props) {
  const id = useId()
  const url = (name) => `url(#${id}${name})`
  return (
    <svg viewBox="0 0 120 108" overflow="visible" {...props}>
      <defs>
        <radialGradient id={`${id}b`} cx="0.36" cy="0.24" r="0.82">
          <stop offset="0" stopColor="#e9c4ff" />
          <stop offset="0.18" stopColor="#a14ce8" />
          <stop offset="0.5" stopColor="#5c1a9c" />
          <stop offset="0.82" stopColor="#2e0956" />
          <stop offset="1" stopColor="#130224" />
        </radialGradient>
        <radialGradient id={`${id}core`} cx="0.5" cy="0.85" r="0.55">
          <stop offset="0" stopColor="#ff6fe6" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ff6fe6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}shadow`}>
          <stop offset="0" stopColor="#12011f" stopOpacity="0.65" />
          <stop offset="1" stopColor="#12011f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}gloss`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={`${id}mouth`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c0016" />
          <stop offset="1" stopColor="#7a1565" />
        </linearGradient>
        <linearGradient id={`${id}tooth`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#d3b8ee" />
        </linearGradient>
        <radialGradient id={`${id}eye`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#ffd6fb" />
          <stop offset="0.45" stopColor="#ff4fe8" />
          <stop offset="1" stopColor="#8b0f9e" />
        </radialGradient>
        <clipPath id={`${id}clip`}><path d={BODY} /></clipPath>
      </defs>

      <ellipse cx="60" cy="98" rx="56" ry="10" fill={url('shadow')} />
      <path d={BODY} fill={url('b')} stroke="#1a0330" strokeWidth="2.500" />
      <g clipPath={url('clip')}>
        {/* cahaya tembus dari dalam dan pantulan tepi */}
        <rect x="0" y="40" width="120" height="68" fill={url('core')} />
        <path d="M104 40c10 20 14 44-6 52" fill="none" stroke="#ff8cf0" strokeWidth="5" strokeLinecap="round" opacity="0.75" />
        <path d="M16 80c14 16 62 20 90 0" fill="none" stroke="#c77bff" strokeWidth="3.500" strokeLinecap="round" opacity="0.8" />
      </g>
      {/* kilap kaca */}
      <path d="M28 42C30 24 42 12 58 11c-9 7-17 14-21 28-2 6-9 8-9 3Z" fill={url('gloss')} />
      <ellipse cx="24" cy="55" rx="3" ry="5" fill="#fff" opacity="0.6" transform="rotate(24 24 55)" />
      {[[92, 28, 3.2], [99, 38, 1.8], [22, 70, 2.2]].map(([x, y, r]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="#c78bff" opacity="0.55" />
          <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.4} fill="#fff" />
        </g>
      ))}

      <path d="M30 35l24 11M93 35 67 47" stroke="#12011f" strokeWidth="6" strokeLinecap="round" />
      <path d="M33 54q10-8 20 1" fill="none" stroke="#ff8cf5" strokeWidth="4.500" strokeLinecap="round" />
      <ellipse cx="80" cy="53" rx="14" ry="9" fill="#ff4fe8" opacity="0.28" />
      <path d="M68 52q11-9 23-4-3 11-14 10-7 0-9-6Z" fill={url('eye')} stroke="#12011f" strokeWidth="2" />
      <ellipse cx="80" cy="52" rx="2.400" ry="5" fill="#12011f" />
      <circle cx="84" cy="49.500" r="2" fill="#fff" />

      <path d="M31 64q29 13 60-2-4 27-30 27T31 64Z" fill={url('mouth')} stroke="#12011f" strokeWidth="2" />
      <path d="M34 65.500l6 9 5-6 5.500 9.500 6.500-8 6 8.500 6-9.500 6 7.500 5.500-9.500 4 4 5-8c-14 7-40 9-55.500 2Z" fill={url('tooth')} stroke="#12011f" strokeWidth="0.800" strokeLinejoin="round" />
      <path d="M44 85l6-7 5 8 6-8 6 8 5-8 5 6c-9 6-24 6-33 1Z" fill={url('tooth')} stroke="#12011f" strokeWidth="0.800" strokeLinejoin="round" />
    </svg>
  )
}
