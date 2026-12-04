// Logo platform tanpa maskot, dipakai di dunia game yang bukan jelly (Chess, Undercover).
export function Logo({ className = 'size-9' }) {
  return (
    <svg viewBox="0 0 40 40" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="11" fill="currentColor" opacity="0.14" />
      <rect x="2" y="2" width="36" height="36" rx="11" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="M13 10h9a6 6 0 0 1 2 11.6A6.5 6.5 0 0 1 22 31h-9Zm5 4.5v5h3.500a2.500 2.500 0 0 0 0-5Zm0 9v3.500h4a1.750 1.750 0 0 0 0-3.500Z" fill="currentColor" />
    </svg>
  )
}
