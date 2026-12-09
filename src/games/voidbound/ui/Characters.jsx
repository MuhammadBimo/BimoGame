// Pilih karakter. Hanya Nyx yang bisa dimainkan; sisanya siluet COMING SOON (bukan tombol).
import { useState } from 'react'
import { voidAudio } from '../audio/engine'
import { Nyx3D } from './Nyx3D'
import { ScreenFrame } from './ScreenFrame'

// [id peragaan, nama, jenis, penjelasan, suara]
const ABILITIES = [
  ['orb', 'Void Orb', 'Otomatis', 'Menembak musuh terdekat. Bisa berevolusi menjadi Event Horizon.', 'orb'],
  ['gravity', 'Gravity Collapse', 'Otomatis', 'Menarik kerumunan lalu meledakkannya.', 'gravity'],
  ['ult', 'Black Hole', 'Ultimate', 'Memperlambat waktu, menyedot, lalu meledak.', 'blackhole'],
  ['dash', 'Dash', 'Manual', 'Melesat dan kebal sesaat.', 'dash'],
]

// siluet karakter masa depan: [nama, gelar, bentuk, warna mata]
const FUTURE = [
  ['Aeris', 'Spirit Archer', 'M50 8c16 0 24 14 24 28 10 6 14 22 12 44l-8 34H22l-8-34c-2-22 2-38 12-44 0-14 8-28 24-28zM88 14q22 46 0 96l-5-3q16-44 0-90z', '#7dffcf'],
  ['Rai', 'Energy Blade', 'M50 10l10 10 12-8-4 18c10 12 12 22 8 34l12 50H12l12-50c-4-12-2-22 8-34l-4-18 12 8zM90 4l6 6-26 70-8-4z', '#ffe36b'],
  ['Kairo', 'Overdrive', 'M50 14c14 0 22 10 22 24l18 10 4 36-14 4-6-20v46H26V68l-6 20-14-4 4-36 18-10c0-14 8-24 22-24z', '#ff7b54'],
  ['Kage', 'Shadow Technique', 'M50 6c20 4 28 20 26 38l16 20-14-2 8 52-20-14-16 20-16-20-20 14 8-52-14 2 16-20C22 26 30 10 50 6z', '#ff4d6d'],
  ['Eira', 'Spirit Summoner', 'M50 12c15 0 23 12 23 26 12 10 18 34 20 76H7c2-42 8-66 20-76 0-14 8-26 23-26zM14 20a8 8 0 1 0 .1 0zM88 34a6 6 0 1 0 .1 0z', '#8fd0ff'],
]

export function Characters({ onBack, onNext }) {
  const [action, setAction] = useState(null)
  const demo = (name, sound) => {
    setAction((last) => ({ name, n: (last?.n ?? 0) + 1 }))
    voidAudio.play(sound)
  }
  return (
    <ScreenFrame
      title="CHARACTERS"
      eyebrow="Pilih pemburu void"
      onBack={onBack}
      className="vb-characters"
      footer={<button type="button" className="vb-btn is-primary vb-next" data-sfx="select" onClick={onNext}>PILIH NYX · LANJUT</button>}
    >
      <div className="vb-hero">
        <div className="vb-hero-stage">
          <Nyx3D action={action} />
          <p className="vb-hero-hint">Geser untuk memutar · ketuk untuk menyapa · tekan jurus untuk melihatnya</p>
        </div>
        <div className="vb-hero-info">
          <h3>Nyx</h3>
          <p className="vb-hero-title">The Void Witch</p>
          <p>Penyihir jelly yang lahir dari celah void. Ia tidak mengayunkan senjata: gravitasi dan kehampaan yang bertarung untuknya.</p>
          <ul className="vb-abilities" aria-label="Jurus Nyx">
            {ABILITIES.map(([id, name, kind, text, sound]) => (
              <li key={id}>
                <button type="button" className="vb-ability" data-sfx="none" onClick={() => demo(id, sound)}>
                  <b>{name} <span>{kind}</span></b>
                  <small>{text}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ul className="vb-roster" aria-label="Karakter mendatang">
        {FUTURE.map(([name, title, path, eyes]) => (
          <li key={name}>
            <svg viewBox="0 0 100 120" aria-hidden="true">
              <path d={path} fill="#0b0615" stroke="#3b2a66" strokeWidth="1.5" />
              <circle cx="42" cy="36" r="2.6" fill={eyes} />
              <circle cx="58" cy="36" r="2.6" fill={eyes} />
            </svg>
            <b>{name}</b>
            <span>{title}</span>
            <em>COMING SOON</em>
          </li>
        ))}
      </ul>
    </ScreenFrame>
  )
}
