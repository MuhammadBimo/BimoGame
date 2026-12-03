// Kota jelly saat senja: awan, bukit, torii, pagoda. Dekorasi murni.
export function Skyline({ className = '' }) {
  return (
    <svg viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={`pointer-events-none w-full ${className}`}>
      <g fill="#fff" opacity="0.75">
        <path d="M40 120c10-34 62-34 76-8 26-16 62 0 60 24H30c-6-6 0-14 10-16Z" />
        <path d="M900 96c12-30 56-32 70-6 24-12 52 2 52 22H890c-8-4-2-13 10-16Z" />
      </g>
      <path d="M0 170Q150 110 320 165T660 160T980 150T1200 165V220H0Z" fill="#d9cbf5" />
      <g fill="#b79be0">
        <path d="M1048 168h56v-14h-56Zm-14-14h84l-14-12h-56Zm22-12h40v-18h-40Zm-14-18h68l-12-12h-44Zm20-12h28V96h-28Zm-12-16h52l-18-14h-16Zm22-14h8V70h-8Z" />
      </g>
      <g fill="#e87b9f">
        <path d="M128 96q62 16 124 0l-4 15q-58 13-116 0Zm16 30h92v9h-92Zm8-14h11l-3 76h-11Zm65 0h11l3 76h-11Z" />
      </g>
      <path d="M0 196Q240 160 480 192T880 188T1200 192V220H0Z" fill="#c3b3ee" />
    </svg>
  )
}

const PETALS = [[8, 0], [22, 4], [39, 7.5], [57, 2], [71, 9], [88, 5.5]]

export function Petals() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      {PETALS.map(([left, delay]) => (
        <span key={left} className="petal absolute top-0 h-3 w-2.5 rounded-[80%_0_80%_0] bg-sakura-300 opacity-0" style={{ left: `${left}%`, animationDelay: `${delay}s` }} />
      ))}
    </div>
  )
}
