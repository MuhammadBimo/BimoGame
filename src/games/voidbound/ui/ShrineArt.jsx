// Ilustrasi The Abyssal Shrine (SVG orisinal): latar menu dan pratinjau arena.
import { useId } from 'react'

const crystal = (x, y, h, w) => `M${x} ${y}l${w} ${-h * 0.7}l${w * 0.4} ${-h * 0.3}l${w * 0.6} ${h * 0.35}l${w * 0.2} ${h * 0.65}z`
const pillar = (x, y, w, h, broken) =>
  broken ? `M${x} ${y}v${-h}l${w * 0.4} ${w * 0.5}l${w * 0.3} ${-w * 0.8}l${w * 0.3} ${w}v${h}z` : `M${x} ${y}v${-h}h${-w * 0.2}v-18h${w * 1.4}v18h${-w * 0.2}v${h}z`

export function ShrineArt({ className = '' }) {
  const id = useId()
  const url = (name) => `url(#${id}${name})`
  return (
    <svg className={className} viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}moon`}>
          <stop offset="0" stopColor="#efe4ff" />
          <stop offset="0.35" stopColor="#9b6bff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#9b6bff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}ground`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d1035" />
          <stop offset="1" stopColor="#07040d" />
        </linearGradient>
        <linearGradient id={`${id}gem`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3e8ff" />
          <stop offset="1" stopColor="#6b2bd9" />
        </linearGradient>
      </defs>
      <circle cx="600" cy="230" r="230" fill={url('moon')} opacity="0.55" />
      {/* kuil jauh */}
      <g fill="#140b26">
        <path d="M430 480V300q0-110 170-150 170 40 170 150v180h-60V320q0-70-110-105-110 35-110 105v160z" />
        <path d={pillar(300, 500, 46, 220, true)} />
        <path d={pillar(850, 500, 46, 250)} />
        <path d={pillar(180, 520, 40, 130)} />
        <path d={pillar(980, 520, 40, 170, true)} />
      </g>
      <path d="M0 500q300-40 600-25t600 25v200H0z" fill={url('ground')} />
      <g fill="none" stroke="#9b6bff" strokeOpacity="0.35">
        <ellipse cx="600" cy="560" rx="330" ry="82" strokeWidth="3" />
        <ellipse cx="600" cy="560" rx="250" ry="60" strokeWidth="1.5" />
        <path d="M600 478l145 130-340-82h390L455 608z" strokeWidth="1.5" />
      </g>
      {/* pilar depan */}
      <g fill="#0a0614">
        <path d={pillar(60, 700, 80, 430, true)} />
        <path d={pillar(1070, 700, 80, 380)} />
      </g>
      <g className="vb-crystals" fill={url('gem')}>
        <path d={crystal(130, 640, 120, 30)} />
        <path d={crystal(175, 655, 70, 22)} opacity="0.8" />
        <path d={crystal(1000, 650, 105, 28)} />
        <path d={crystal(965, 662, 55, 18)} opacity="0.8" />
        <path d={crystal(340, 505, 46, 12)} opacity="0.75" />
        <path d={crystal(842, 505, 52, 13)} opacity="0.75" />
      </g>
    </svg>
  )
}
