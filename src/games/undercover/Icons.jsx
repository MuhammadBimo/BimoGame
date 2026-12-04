// Ilustrasi Undercover: kaca pembesar dan topeng (SVG original).
export function Magnifier({ className = '', style }) {
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true">
      <path d="m64 64 26 26" stroke="#2a2118" strokeWidth="13" strokeLinecap="round" />
      <path d="m64 64 26 26" stroke="#8a5a2b" strokeWidth="8" strokeLinecap="round" />
      <circle cx="42" cy="42" r="28" fill="#cfe9ff" fillOpacity="0.35" stroke="#2a2118" strokeWidth="7" />
      <circle cx="42" cy="42" r="28" fill="none" stroke="#d8b46a" strokeWidth="3" />
      <path d="M26 34c3-8 10-13 18-13" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export function Mask({ className = '' }) {
  return (
    <svg viewBox="0 0 120 60" className={className} aria-hidden="true">
      <path d="M6 14c18-10 36-8 54 4C78 6 96 4 114 14c-2 22-12 34-28 34-12 0-18-8-26-18-8 10-14 18-26 18C18 48 8 36 6 14Z" fill="#191a22" stroke="#d8b46a" strokeWidth="3" />
      <ellipse cx="34" cy="26" rx="12" ry="7" fill="#e9e4d4" />
      <ellipse cx="86" cy="26" rx="12" ry="7" fill="#e9e4d4" />
    </svg>
  )
}
