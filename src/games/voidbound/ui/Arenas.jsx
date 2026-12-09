// Pilih arena. Hanya The Abyssal Shrine yang tersedia; sisanya pratinjau gelap COMING SOON (bukan tombol).
import { ScreenFrame } from './ScreenFrame'
import { ShrineArt } from './ShrineArt'

const FUTURE = [
  ['The Sunken Archive', 'Perpustakaan yang tenggelam di dasar void.', 'M0 90V50h14V20h8v30h10V10h10v40h12V28h9v22h13V14h9v36h15v40z'],
  ['Ashen Colosseum', 'Arena abu tempat para penantang lama dikubur.', 'M0 90V44q60-40 120 0v46h-14V60q-8-14-16 0v30H74V50q-14-18-28 0v40H30V60q-8-14-16 0v30z'],
  ['Frost Hollow', 'Gua es di mana waktu hampir berhenti.', 'M0 90V0h16l6 38 8-26 10 52 12-44 8 24 12-40 10 56 12-34 8 20 8-46h10v90z'],
]

export function Arenas({ onBack, onNext }) {
  return (
    <ScreenFrame
      title="ARENA"
      eyebrow="Pilih medan bertahan"
      onBack={onBack}
      className="vb-arenas"
      footer={<button type="button" className="vb-btn is-primary vb-next" onClick={onNext}>PILIH THE ABYSSAL SHRINE</button>}
    >
      <article className="vb-arena">
        <ShrineArt className="vb-arena-art" />
        <div className="vb-arena-info">
          <p className="vb-available">TERSEDIA</p>
          <h3>THE ABYSSAL SHRINE</h3>
          <p>Kuil yang melayang di atas kehampaan. Altar rune, danau void, koridor runtuh, dan tebing tanpa dasar. Monster datang dari segala arah; Abyssal Warden bangun setiap beberapa menit.</p>
        </div>
      </article>
      <ul className="vb-arena-future" aria-label="Arena mendatang">
        {FUTURE.map(([name, text, path]) => (
          <li key={name}>
            <svg viewBox="0 0 120 90" preserveAspectRatio="none" aria-hidden="true"><path d={path} /></svg>
            <b>{name}</b>
            <span>{text}</span>
            <em>COMING SOON</em>
          </li>
        ))}
      </ul>
    </ScreenFrame>
  )
}
