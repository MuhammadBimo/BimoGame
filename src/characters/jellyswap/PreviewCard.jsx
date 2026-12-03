// Desain kartu Jelly Swap.
import { JellyVillain } from './JellyVillain'
import './preview.css'

function Group({ colors, className }) {
  return (
    <span className={`pc-group ${className}`}>
      {colors.map((color, i) => <i key={i} style={{ background: color, rotate: `${(i - 1) * 17}deg` }}>⇄</i>)}
    </span>
  )
}

export function PreviewCard({ expression = 'smirk', still = false }) {
  return (
    <div className={`pc ${still ? 'pc-still' : ''}`}>
      <div className="pc-face">
        <span className="pc-corner pc-left">⇄</span>
        <span className="pc-corner pc-right">⇄</span>
        <p className="pc-title">JELLY<br />SWAP</p>
        <svg className="pc-art" viewBox="0 0 200 200" aria-hidden="true">
          <g fill="none" stroke="#c46bff" strokeLinecap="round" strokeWidth="3" opacity="0.8">
            {[[168, 40], [34, 150]].map(([x, y]) => (
              <g key={x}><ellipse cx={x} cy={y - 9} rx="24" ry="6" /><ellipse cx={x + 2} cy={y} rx="16" ry="5" /><ellipse cx={x - 1} cy={y + 9} rx="9" ry="3.500" /></g>
            ))}
          </g>
          <path d="M44 56C80 16 146 24 168 78M156 148c-36 40-102 32-124-22" fill="none" stroke="#ff63d6" strokeWidth="9" strokeLinecap="round" />
          <path d="m178 90-23-5 17-17ZM22 112l23 5-17 17Z" fill="#ff63d6" />
        </svg>
        <Group colors={['#4aa6f5', '#68bcff', '#ff6bb0']} className="pc-a" />
        <Group colors={['#68bcff', '#ff6bb0', '#ff8cc4']} className="pc-b" />
        <JellyVillain expression={expression} still={still} className="pc-jelly" />
        <span className="pc-holo" />
      </div>
    </div>
  )
}
