// Undercover: halaman setup/pratinjau. Gameplay dan room belum dibuat.
import { useState } from 'react'
import { Magnifier } from '@/games/undercover/Icons'
import { loadNickname } from '@/lib/rooms'
import '@/games/undercover/undercover.css'

const CATEGORIES = { Makanan: ['Bakso', 'Mi ayam'], Minuman: ['Kopi', 'Teh'], Tempat: ['Pantai', 'Danau'], Hewan: ['Kucing', 'Harimau'] }

// pembagian peran mengikuti jumlah pemain
function roles(total, white) {
  const undercover = total >= 9 ? 3 : total >= 6 ? 2 : 1
  const mrWhite = white && total >= 5 ? 1 : 0
  return { civilian: total - undercover - mrWhite, undercover, mrWhite }
}

function Dossier({ role, word, index }) {
  const [open, setOpen] = useState(false)
  return (
    <button type="button" aria-pressed={open} onClick={() => setOpen(!open)} className="uc-file" style={{ '--tilt': `${((index % 3) - 1) * 3}deg` }}>
      <span className="uc-file-inner" data-open={open}>
        <span className="uc-file-face">
          <span className="uc-file-no">BERKAS #{String(index + 1).padStart(2, '0')}</span>
          <span className="uc-file-hint">Ketuk untuk membuka</span>
        </span>
        <span className="uc-file-face uc-file-back">
          <span className="uc-file-no">{role}</span>
          <strong>{word}</strong>
        </span>
      </span>
    </button>
  )
}

export default function UndercoverPage() {
  const [total, setTotal] = useState(6)
  const [white, setWhite] = useState(true)
  const [category, setCategory] = useState('Minuman')
  const [talk, setTalk] = useState(90)
  const [nickname, setNickname] = useState(loadNickname)
  const split = roles(total, white)
  const [common, odd] = CATEGORIES[category]
  const sample = [['Warga', common], ['Undercover', odd], ...(split.mrWhite ? [['Mr. White', '???']] : [['Warga', common]])]

  return (
    <div className="uc-page uc-world">
      <div aria-hidden="true" className="uc-lamp" />
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-8 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="uc-title" className="flex flex-col gap-5">
          <div>
            <p className="uc-stamp">Segera hadir</p>
            <h1 id="uc-title" className="uc-title">Undercover</h1>
            <p className="max-w-md text-lg">Semua dapat kata yang sama, kecuali penyusup. Beri petunjuk, saling curiga, lalu voting. Meja ini masih pratinjau.</p>
          </div>

          <div className="uc-files">
            {sample.map(([role, word], i) => <Dossier key={`${category}-${i}`} role={role} word={word} index={i} />)}
          </div>

          <dl className="uc-roles">
            <div><dt>Warga</dt><dd>{split.civilian}</dd></div>
            <div><dt>Undercover</dt><dd>{split.undercover}</dd></div>
            <div><dt>Mr. White</dt><dd>{split.mrWhite}</dd></div>
          </dl>
        </section>

        <section aria-label="Pengaturan" className="uc-panel">
          <label className="uc-label">
            Jumlah pemain: {total}
            <input type="range" min="3" max="10" value={total} onChange={(e) => setTotal(Number(e.target.value))} className="uc-range" />
          </label>
          <fieldset>
            <legend className="uc-label">Kategori kata</legend>
            <div className="flex flex-wrap gap-2">
              {Object.keys(CATEGORIES).map((name) => (
                <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(name)} className="uc-chip press">{name}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="uc-label">Waktu diskusi</legend>
            <div className="flex flex-wrap gap-2">
              {[60, 90, 120].map((s) => <button key={s} type="button" aria-pressed={talk === s} onClick={() => setTalk(s)} className="uc-chip press">{s} dtk</button>)}
            </div>
          </fieldset>
          <label className="flex min-h-11 items-center gap-3 font-bold">
            <input type="checkbox" checked={white} onChange={(e) => setWhite(e.target.checked)} className="size-5 accent-[#d8b46a]" />
            Ada Mr. White (tidak tahu katanya; mulai 5 pemain)
          </label>
          <label className="uc-label">
            Nama samaran
            <input maxLength={20} value={nickname} onChange={(e) => setNickname(e.target.value)} className="uc-input" />
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled className="uc-button">Buat room <small>Segera</small></button>
            <button type="button" disabled className="uc-button is-ghost">Gabung room <small>Segera</small></button>
          </div>
          <Magnifier className="uc-glass" />
        </section>
      </div>
    </div>
  )
}
