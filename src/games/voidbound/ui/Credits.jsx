import { ScreenFrame } from './ScreenFrame'

const ROLES = [
  ['Pemilik game & arahan desain', 'Bimo'],
  ['Pemrograman, grafis prosedural, antarmuka', 'Dibuat bersama Claude (Anthropic)'],
  ['Mesin & pustaka', 'three.js (MIT) · React (MIT) · Vite (MIT)'],
  ['Huruf', 'Cormorant Garamond & font situs BimoGame (SIL OFL)'],
]

export function Credits({ onBack }) {
  return (
    <ScreenFrame title="CREDITS" eyebrow="VOIDBOUND · bagian dari BimoGame" onBack={onBack}>
      <dl className="vb-credits">
        {ROLES.map(([role, who]) => (
          <div key={role}><dt>{role}</dt><dd>{who}</dd></div>
        ))}
      </dl>
      <p className="vb-note">Karakter, monster, arena, dan ikon VOIDBOUND dibuat orisinal untuk BimoGame. Musik dan efek suara disintesis dari kode game ini sendiri; tidak ada berkas, sampel, atau lagu pihak lain.</p>
    </ScreenFrame>
  )
}
