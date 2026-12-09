// Latar menu: kuil, kabut violet, kristal bercahaya, dan partikel energi yang naik. CSS/SVG saja.
import { ShrineArt } from './ShrineArt'

// posisi tetap (bukan acak saat render): [kiri%, bawah%, ukuran px, durasi s, jeda s]
const MOTES = Array.from({ length: 22 }, (_, i) => [(i * 47 + 11) % 100, (i * 29) % 45, 2 + (i % 4), 7 + ((i * 13) % 9), -((i * 17) % 14)])

export function MenuScene() {
  return (
    <div className="vb-backdrop" aria-hidden="true">
      <ShrineArt className="vb-shrine" />
      <span className="vb-fog vb-fog-a" />
      <span className="vb-fog vb-fog-b" />
      {MOTES.map(([left, bottom, size, duration, delay], i) => (
        <i key={i} className="vb-mote" style={{ left: `${left}%`, bottom: `${bottom}%`, width: size, height: size, animationDuration: `${duration}s`, animationDelay: `${delay}s` }} />
      ))}
    </div>
  )
}
