// Avatar jelly orisinal. Warna dan ekspresi ditentukan dari nama,
// sehingga sama di semua perangkat tanpa kolom database tambahan.
const COLORS = ['#ffa9c3', '#b2b8ff', '#b6d88a', '#d3a6e0', '#ffd58a', '#9fdbe0']

const avatarSeed = (name) => [...(name || '?')].reduce((sum, ch) => (sum * 31 + ch.codePointAt(0)) % 100003, 7)

export function Avatar({ name, className = 'size-12' }) {
  const seed = avatarSeed(name)
  const face = Math.floor(seed / 7) % 3
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d="M32 7C17 7 6 26 6 41c0 12 11 17 26 17s26-5 26-17C58 26 47 7 32 7Z" fill={COLORS[seed % COLORS.length]} stroke="#46234f" strokeWidth="3.5" />
      <path d="M16 30c2-7 6-12 11-15" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.75" />
      {face === 1 ? (
        <path d="M19 38q4-6 8 0M37 38q4-6 8 0" stroke="#2c1234" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="23" cy="37" r="3.8" fill="#2c1234" />
          <circle cx="41" cy="37" r="3.8" fill="#2c1234" />
        </>
      )}
      {face === 2 ? (
        <ellipse cx="32" cy="47" rx="4" ry="4.5" fill="#2c1234" />
      ) : (
        <path d="M27 44q5 5 10 0" fill="none" stroke="#2c1234" strokeWidth="3" strokeLinecap="round" />
      )}
    </svg>
  )
}
