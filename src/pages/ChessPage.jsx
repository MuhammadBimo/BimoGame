// Chess: halaman setup/pratinjau. Gameplay dan room belum dibuat.
import { useEffect, useState } from 'react'
import { Piece } from '@/games/chess/Pieces'
import { loadNickname } from '@/lib/rooms'
import '@/games/chess/chess.css'

const START = [
  'rnbqkbnr',
  'pppppppp',
  '........',
  '........',
  '........',
  '........',
  'PPPPPPPP',
  'RNBQKBNR',
]
const TYPES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' }
// pembukaan contoh yang diputar berulang: [dari, ke]
const DEMO = [['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3'], ['b8', 'c6'], ['f1', 'c4'], ['g8', 'f6']]
const MODES = [
  { id: 'rapid', name: 'Cepat', clock: '10 menit' },
  { id: 'blitz', name: 'Kilat', clock: '3 + 2' },
  { id: 'bullet', name: 'Peluru', clock: '1 + 0' },
  { id: 'casual', name: 'Santai', clock: 'Tanpa jam' },
]
const square = (name) => [name.charCodeAt(0) - 97, 8 - Number(name[1])]

function initialPieces() {
  const pieces = []
  START.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '.') pieces.push({ id: `${c}${x}${y}`, type: TYPES[c.toLowerCase()], tone: c === c.toUpperCase() ? 'light' : 'dark', x, y })
  }))
  return pieces
}

function DemoBoard() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setStep((n) => (n + 1) % (DEMO.length + 2)), 1300)
    return () => clearInterval(timer)
  }, [])
  const pieces = initialPieces()
  DEMO.slice(0, Math.min(step, DEMO.length)).forEach(([from, to]) => {
    const [fx, fy] = square(from)
    const [tx, ty] = square(to)
    const moving = pieces.find((p) => p.x === fx && p.y === fy)
    Object.assign(moving, { x: tx, y: ty })
  })
  const last = step > 0 && step <= DEMO.length ? DEMO[step - 1] : null
  return (
    <div className="chess-board" role="img" aria-label="Papan catur memperagakan pembukaan Italia">
      {Array.from({ length: 64 }, (_, i) => {
        const x = i % 8
        const y = Math.floor(i / 8)
        const name = String.fromCharCode(97 + x) + (8 - y)
        return <i key={i} className={`${(x + y) % 2 ? 'dark' : ''} ${last?.includes(name) ? 'last' : ''}`} />
      })}
      {pieces.map((p) => (
        <span key={p.id} className="chess-piece" style={{ transform: `translate(${p.x * 100}%, ${p.y * 100}%)` }}>
          <Piece type={p.type} tone={p.tone} className="w-full" />
        </span>
      ))}
    </div>
  )
}

export default function ChessPage() {
  const [mode, setMode] = useState('rapid')
  const [side, setSide] = useState('light')
  const [nickname, setNickname] = useState(loadNickname)
  const clock = MODES.find((m) => m.id === mode).clock

  return (
    <div className="chess-page chess-world">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="chess-stage">
          <DemoBoard />
        </div>

        <section aria-labelledby="chess-title" className="flex flex-col gap-5">
          <div>
            <p className="chess-eyebrow">Segera hadir</p>
            <h1 id="chess-title" className="chess-title">Chess</h1>
            <p className="max-w-md text-lg">Catur klasik satu lawan satu. Meja ini masih pratinjau: kamu bisa melihat pengaturannya, tetapi belum bisa bermain.</p>
          </div>

          <fieldset>
            <legend className="chess-label">Tempo</legend>
            <div className="chess-options">
              {MODES.map((m) => (
                <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)} className="chess-option press">
                  <strong>{m.name}</strong>
                  <span>{m.clock}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-end gap-6">
            <fieldset>
              <legend className="chess-label">Main sebagai</legend>
              <div className="flex gap-2">
                {[['light', 'Putih'], ['dark', 'Hitam'], ['random', 'Acak']].map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={side === id} onClick={() => setSide(id)} className="chess-side press" aria-label={label}>
                    {id === 'random' ? <span className="chess-random"><Piece type="king" tone="light" /><Piece type="king" tone="dark" /></span> : <Piece type="king" tone={id} className="size-12" />}
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="chess-clock" aria-label={`Jam catur: ${clock}`}>
              <span>{clock}</span>
              <span>{clock}</span>
            </div>
          </div>

          <label className="chess-label max-w-sm">
            Nama
            <input maxLength={20} value={nickname} onChange={(e) => setNickname(e.target.value)} className="chess-input" />
          </label>

          <div className="flex flex-wrap gap-3">
            <button type="button" disabled className="chess-button">Buat room <small>Segera</small></button>
            <button type="button" disabled className="chess-button is-ghost">Gabung room <small>Segera</small></button>
          </div>
        </section>
      </div>
    </div>
  )
}
