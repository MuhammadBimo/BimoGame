// Bidak catur sederhana (SVG original). tone: 'light' | 'dark'.
const SHAPES = {
  king: 'M47 8h6v7h7v6h-7v7c9 3 15 10 15 19 0 6-3 11-7 15l5 18H34l5-18c-4-4-7-9-7-15 0-9 6-16 15-19v-7h-7v-6h7Z',
  queen: 'M50 30a6 6 0 1 0 0-.1ZM24 34l8 30h36l8-30-14 12-12-18-12 18Z M32 70h36l4 10H28Z',
  rook: 'M30 20h9v8h6v-8h10v8h6v-8h9v18l-6 5 4 32H32l4-32-6-5Z',
  bishop: 'M50 14a6 6 0 1 1 0 .1ZM50 24c12 8 16 20 12 32l-4 6 4 18H38l4-18-4-6c-4-12 0-24 12-32Zm-4 14 8 10',
  knight: 'M38 82h36l-3-14c8-10 9-26 0-38-6-8-16-12-26-11l-3 6-8 2-8 14 5 6 10-5c3 6-1 12-6 18Z',
  pawn: 'M50 18a11 11 0 1 1 0 .1ZM42 40h16l4 28 6 6v8H32v-8l6-6Z',
}

export function Piece({ type, tone = 'light', className = '', style }) {
  const light = tone === 'light'
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true">
      <ellipse cx="50" cy="90" rx="26" ry="5" fill="#000" opacity="0.3" />
      <path d={SHAPES[type]} fill={light ? '#f6ecdb' : '#2a1e17'} stroke={light ? '#7a5a3a' : '#c9a36b'} strokeWidth="2.5" strokeLinejoin="round" fillRule="evenodd" />
      <rect x="26" y="80" width="48" height="8" rx="3" fill={light ? '#e9dcc4' : '#3a2a20'} stroke={light ? '#7a5a3a' : '#c9a36b'} strokeWidth="2.5" />
      <path d={SHAPES[type]} fill="none" stroke="#fff" strokeOpacity={light ? 0.6 : 0.18} strokeWidth="1.2" transform="translate(-1.5 -1.5)" />
    </svg>
  )
}
