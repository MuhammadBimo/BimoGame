// Maskot jelly orisinal BimoGame.
export function Mascot({ className = '' }) {
  return (
    <svg viewBox="0 0 220 200" className={className} role="img" aria-label="Maskot jelly BimoGame">
      <ellipse cx="110" cy="184" rx="70" ry="9" fill="var(--color-plum-800)" opacity="0.12" />
      <g className="origin-bottom motion-safe:animate-bob" style={{ transformBox: 'fill-box' }}>
        <path
          d="M110 28C64 28 30 92 30 132c0 33 34 46 80 46s80-13 80-46C190 92 156 28 110 28Z"
          fill="var(--color-sakura-300)"
          stroke="var(--color-plum-800)"
          strokeWidth="5"
        />
        <path d="M110 31c-4-12 3-22 15-23 1 12-5 20-15 23Z" fill="var(--color-matcha-300)" stroke="var(--color-plum-800)" strokeWidth="4" strokeLinejoin="round" />
        <path d="M60 100c6-22 18-39 32-46" fill="none" stroke="white" strokeWidth="11" strokeLinecap="round" opacity="0.7" />
        <ellipse cx="82" cy="120" rx="9" ry="12" fill="var(--color-plum-900)" />
        <ellipse cx="138" cy="120" rx="9" ry="12" fill="var(--color-plum-900)" />
        <circle cx="85" cy="115" r="3.5" fill="white" />
        <circle cx="141" cy="115" r="3.5" fill="white" />
        <ellipse cx="62" cy="140" rx="12" ry="7" fill="var(--color-sakura-500)" opacity="0.55" />
        <ellipse cx="158" cy="140" rx="12" ry="7" fill="var(--color-sakura-500)" opacity="0.55" />
        <path d="M98 138q12 14 24 0" fill="none" stroke="var(--color-plum-900)" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  )
}
