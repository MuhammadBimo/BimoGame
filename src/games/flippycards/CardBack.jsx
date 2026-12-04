// Punggung kartu FlippyCards (versi ungu gelap dari design sheet):
// dua maskot jelly, bunga, bintang, dan nama game. Muka kartu dibuat di Stage 3.
const FLOWERS = [[18, 24], [100, 40], [20, 132], [96, 150], [62, 20]]
const STARS = [[40, 44], [92, 22], [14, 80], [106, 104], [44, 158], [78, 140]]

function Jelly({ x, y, color }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0-22C-15-22-24-4-24 7c0 9 10 12 24 12s24-3 24-12C24-4 15-22 0-22Z" fill={color} />
      <circle cx="-8" cy="1" r="2.8" fill="#2c1234" />
      <circle cx="8" cy="1" r="2.8" fill="#2c1234" />
      <path d="M-4 8q4 4 8 0" stroke="#2c1234" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  )
}

export function CardBack({ className = 'w-24', style, title = true }) {
  return (
    <svg viewBox="0 0 120 176" className={`block rounded-[13%] shadow-[0_5px_9px_rgb(44_18_52/0.3)] ${className}`} style={style} aria-hidden="true">
      <rect x="1" y="4" width="118" height="174" rx="16" fill="#b9966c" />
      <rect x="1" y="1" width="118" height="174" rx="16" fill="#fff6e8" stroke="#d8bd94" strokeWidth="2" />
      <rect x="8" y="8" width="104" height="160" rx="11" fill="#5b3a86" />
      <rect x="13" y="13" width="94" height="150" rx="8" fill="none" stroke="#a98fd6" strokeWidth="1.5" />
      {FLOWERS.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} fill="#ffa9c3">
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-4" rx="2.4" ry="3.8" transform={`rotate(${a})`} />)}
        </g>
      ))}
      {STARS.map(([x, y]) => <path key={`${x}-${y}`} transform={`translate(${x} ${y})`} d="M0-5 1.300-1.300 5 0 1.300 1.300 0 5-1.300 1.300-5 0-1.300-1.300Z" fill="#ffe9a8" />)}
      <Jelly x={60} y={58} color="#c9b6f2" />
      <Jelly x={60} y={124} color="#a98fd6" />
      {title && (
      <text x="60" y="97" textAnchor="middle" fontFamily="var(--font-card)" fontWeight="800" fontSize="15.500" fill="#fff" stroke="#2c1234" strokeWidth="3.500" paintOrder="stroke">FlippyCards</text>
      )}
      <path d="M13 56V24c0-7 4-11 11-11h72c5 0 9 2 11 5C72 22 34 32 13 56Z" fill="#fff" opacity="0.2" />
    </svg>
  )
}

export function CardFan({ count = 5, className = 'w-28' }) {
  return (
    <div className="fan relative inline-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="col-start-1 row-start-1" style={{ '--angle': `${(i - (count - 1) / 2) * 13}deg` }}>
          <CardBack className={className} title={i === count - 1} />
        </div>
      ))}
    </div>
  )
}
