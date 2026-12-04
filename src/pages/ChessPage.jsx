// Chess: halaman persiapan. Tiga mode; hanya pengaturan yang relevan dengan mode terpilih yang tampil.
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BOARD_THEMES, saveBoardTheme, useBoardTheme } from '@/games/chess/boardThemes'
import { BoardSwatch } from '@/games/chess/BoardSwatch'
import { LEVELS } from '@/games/chess/levels'
import { PieceSprite } from '@/games/chess/PieceSprite'
import { TIME_CONTROLS, loadChessSetup, saveChessGame, saveChessSetup, timeById } from '@/games/chess/setup'
import { normalizeCode, saveNickname } from '@/lib/rooms'
import '@/games/chess/style'

const MODES = [
  { id: 'computer', title: 'Lawan komputer', desc: 'Main sendiri dengan tempo yang kamu pilih.', piece: ['w', 'k'] },
  { id: 'create', title: 'Buat room', desc: 'Buka meja dan undang teman lewat kode.', piece: ['w', 'n'] },
  { id: 'join', title: 'Gabung room', desc: 'Punya kode dari teman? Masuk di sini.', piece: ['b', 'r'] },
]
const COLORS = [
  { id: 'w', name: 'Putih', note: 'Jalan duluan' },
  { id: 'b', name: 'Hitam', note: 'Menjawab' },
  { id: 'random', name: 'Acak', note: 'Diundi' },
]

function Step({ no, title, children, id }) {
  return (
    <section className="cs-step" aria-labelledby={id}>
      <h2 id={id} className="cs-step-title"><span className="cs-serif">{no}</span>{title}</h2>
      {children}
    </section>
  )
}

function Options({ label, value, onChange, items, render, columns = 4 }) {
  return (
    <div className="cs-options" role="radiogroup" aria-label={label} style={{ '--cols': columns }}>
      {items.map((item) => (
        <button key={item.id} type="button" role="radio" aria-checked={value === item.id} className="cs-opt" onClick={() => onChange(item.id)}>
          {render(item)}
        </button>
      ))}
    </div>
  )
}

function TimePicker({ value, onChange }) {
  return (
    <Options label="Waktu" value={value} onChange={onChange} items={TIME_CONTROLS} render={(t) => (
      <>
        <strong>{t.name}</strong>
        <span className="cs-mut cs-num">{t.label}</span>
      </>
    )} />
  )
}

function ColorPicker({ value, onChange }) {
  return (
    <Options label="Warna bidak" value={value} onChange={onChange} items={COLORS} columns={3} render={(c) => (
      <>
        <span className="cs-color-art" aria-hidden="true">
          {c.id === 'random' ? <><PieceSprite color="w" type="k" /><PieceSprite color="b" type="k" /></> : <PieceSprite color={c.id} type="k" />}
        </span>
        <strong>{c.name}</strong>
        <span className="cs-mut">{c.note}</span>
      </>
    )} />
  )
}

function ThemePicker() {
  const theme = useBoardTheme()
  return (
    <Options label="Tema papan" value={theme} onChange={saveBoardTheme} items={BOARD_THEMES} columns={2} render={(t) => (
      <span className="cs-theme-row">
        <BoardSwatch theme={t.id} />
        <span>
          <strong>{t.name}</strong>
          <span className="cs-mut">{t.note}</span>
        </span>
      </span>
    )} />
  )
}

function Offline({ children }) {
  return (
    <p className="cs-notice" role="note">
      <strong>Belum tersambung.</strong> {children}
    </p>
  )
}

export default function ChessPage() {
  const navigate = useNavigate()
  const [setup, setSetup] = useState(loadChessSetup)
  const [code, setCode] = useState('')
  const set = (patch) => setSetup((s) => ({ ...s, ...patch }))
  const level = LEVELS.find((l) => l.id === setup.level) ?? LEVELS[1]

  const start = () => {
    const color = setup.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : setup.color
    const name = setup.nickname.trim()
    if (name) saveNickname(name)
    saveChessSetup(setup)
    saveChessGame({ id: Date.now(), mode: 'computer', level: setup.level, color, time: timeById(setup.time), nickname: name })
    navigate('/chess/main')
  }

  return (
    <div className="cs-root">
      <div className="cs-wrap">
        <header className="cs-head">
          <div>
            <p className="cs-eyebrow">BimoGame · Permainan papan</p>
            <h1 className="cs-title cs-serif">Chess</h1>
            <p className="cs-lead">Siapkan pertandinganmu. Lawan komputer dengan tempomu sendiri, atau buka room dan undang teman dengan kode.</p>
          </div>
          <div className="cs-hero" aria-hidden="true">
            <PieceSprite color="b" type="r" className="h1" />
            <PieceSprite color="w" type="n" className="h2" />
            <PieceSprite color="w" type="k" className="h3" />
            <PieceSprite color="b" type="q" className="h4" />
            <PieceSprite color="w" type="p" className="h5" />
          </div>
        </header>

        <Step no="01" title="Mau main bagaimana?" id="cs-mode">
          <div className="cs-modes" role="radiogroup" aria-labelledby="cs-mode">
            {MODES.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={setup.mode === m.id} className="cs-opt cs-mode" onClick={() => set({ mode: m.id })}>
                <PieceSprite color={m.piece[0]} type={m.piece[1]} className="cs-mode-art" />
                <span>
                  <strong>{m.title}</strong>
                  <span className="cs-mut">{m.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </Step>

        <div key={setup.mode} className="cs-mode-settings">
          {setup.mode === 'computer' && (
            <>
              <Step no="02" title="Kekuatan komputer" id="cs-level">
                <Options label="Kekuatan komputer" value={setup.level} onChange={(id) => set({ level: id })} items={LEVELS} render={(l) => (
                  <>
                    <span className="cs-serif cs-level-no">{l.id}</span>
                    <strong>{l.name}</strong>
                  </>
                )} />
                <p className="cs-mut cs-note">{level.note}</p>
              </Step>
              <Step no="03" title="Warna bidakmu" id="cs-color">
                <ColorPicker value={setup.color} onChange={(id) => set({ color: id })} />
              </Step>
              <Step no="04" title="Waktu" id="cs-time">
                <TimePicker value={setup.time} onChange={(id) => set({ time: id })} />
              </Step>
              <Step no="05" title="Tema papan" id="cs-board">
                <ThemePicker />
              </Step>
              <div className="cs-go-row">
                <label className="cs-name">
                  <span>Nama</span>
                  <input maxLength={20} value={setup.nickname} placeholder="Kamu" onChange={(e) => set({ nickname: e.target.value })} />
                </label>
                <button type="button" className="cs-go" onClick={start}>Mulai main</button>
              </div>
            </>
          )}

          {setup.mode === 'create' && (
            <>
              <Step no="02" title="Pengaturan room" id="cs-room">
                <p className="cs-sub">Waktu</p>
                <TimePicker value={setup.time} onChange={(id) => set({ time: id })} />
                <p className="cs-sub">Warna bidakmu</p>
                <ColorPicker value={setup.color} onChange={(id) => set({ color: id })} />
                <p className="cs-sub">Tema papan</p>
                <ThemePicker />
              </Step>
              <div className="cs-go-row">
                <button type="button" className="cs-go" disabled>Buat room</button>
              </div>
              <Offline>
                Room online Chess belum terhubung ke server. Supaya adil, setiap langkah dan jam catur harus diperiksa di server
                (bukan di browser), dan bagian itu belum dibuat. Kode room akan muncul di sini setelah fitur ini selesai.
              </Offline>
            </>
          )}

          {setup.mode === 'join' && (
            <>
              <Step no="02" title="Kode room" id="cs-join">
                <input
                  className="cs-code"
                  aria-labelledby="cs-join"
                  value={code}
                  onChange={(e) => setCode(normalizeCode(e.target.value))}
                  placeholder="ABC123"
                  autoComplete="off"
                  spellCheck="false"
                  inputMode="text"
                />
              </Step>
              <div className="cs-go-row">
                <button type="button" className="cs-go" disabled>Gabung</button>
              </div>
              <Offline>Gabung room Chess belum bisa dipakai karena room online Chess belum terhubung ke server.</Offline>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
