import { Play } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { Avatar } from '@/components/art/Avatar'
import { Button } from '@/components/ui/Button'
import Board from '@/games/flippycards/Board'
import { HeroCards } from '@/games/flippycards/HeroCards'
import { act, botMove, canCall, newGame } from '@/games/flippycards/engine'
import { loadNickname } from '@/lib/rooms'

const YOU = 'you'
const NAMES = ['Mochi', 'Dango', 'Yuzu', 'Taro', 'Sora', 'Kiko', 'Nana', 'Puding', 'Ramune']

const makePlayers = (total) => [
  { id: YOU, nickname: loadNickname() || 'Kamu' },
  ...NAMES.slice(0, total - 1).map((name, i) => ({ id: `bot-${i}`, nickname: name })),
]

const toSnapshot = (state) => ({
  you: YOU,
  canCall: canCall(state, YOU),
  stats: { turns: state.turns, thrown: state.thrown },
  players: state.players.map((p) => ({ ...p, cardCount: state.hands[p.id].length, called: state.called.includes(p.id) })),
  game: {
    top: state.discard.at(-1),
    color: state.color,
    turn: state.turn,
    direction: state.direction,
    drawCount: state.drawPile.length,
    drawnCard: state.turn === YOU ? state.drawnCard : null,
    winner: state.winner,
    round: state.round,
    log: state.log,
    hand: state.hands[YOU],
  },
})

export default function PlayPage() {
  const [total, setTotal] = useState(4)
  const [state, setState] = useState(null)
  const latest = useRef(null)

  const update = useCallback((next) => {
    latest.current = next
    setState(next)
  }, [])

  useEffect(() => {
    if (!state || state.winner || state.turn === YOU) return
    // beri waktu teriak FLIP sebelum komputer bisa menangkap
    const catchable = state.hands[YOU].length === 1 && !state.called.includes(YOU)
    const timer = setTimeout(() => {
      if (catchable && Math.random() < 0.7) {
        audioManager.sfx('caught')
        update(act(state, 'catch', state.turn, { target: YOU }))
      } else update(botMove(state, state.turn))
    }, catchable ? 2800 : 1300)
    return () => clearTimeout(timer)
  }, [state, update])

  const run = useCallback(
    (name, args = {}) => {
      const current = latest.current
      try {
        update(name === 'restart' ? newGame(current.players, current.round + 1) : act(current, name, YOU, args))
        return true
      } catch {
        return false
      }
    },
    [update],
  )

  if (state) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-3 py-4">
        <Board key={state.round} snapshot={toSnapshot(state)} run={run} onExit={() => update(null)} />
        <details className="rounded-2xl border-2 border-dashed border-plum-500 p-4 text-sm">
          <summary className="font-extrabold">Cara main (aturan sementara)</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>7 kartu per orang. Buang yang warna, angka, atau simbolnya cocok. Habiskan duluan.</li>
            <li>Combo: semua kartu dengan angka yang sama boleh dilempar sekaligus.</li>
            <li>Skip melewati, Reverse membalik arah, Draw Two membuat pemain berikutnya ambil 2.</li>
            <li>Color Shift mengganti warna. Color Burst mengganti warna, dan lawan dengan kartu paling sedikit ambil 2.</li>
            <li>Sebelum atau saat tinggal 1 kartu, tekan FLIP! Kalau lupa dan ditangkap, ambil 2.</li>
          </ul>
        </details>
        <button type="button" onClick={() => update(null)} className="press self-center px-3 py-2 font-extrabold underline">Berhenti main</button>
      </div>
    )
  }

  return (
    <div className="sky flex min-h-full flex-col items-center gap-6 px-4 py-10 text-center">
      <div className="flex h-44 items-center"><HeroCards width={92} /></div>
      <h1 className="text-3xl sm:text-4xl">Lawan komputer</h1>
      <p className="max-w-sm rounded-2xl bg-cream-200 px-4 py-2 font-extrabold">Prototipe untuk uji coba. Aturan dan animasinya belum final.</p>
      <fieldset>
        <legend className="mx-auto mb-3 font-extrabold">Jumlah pemain, termasuk kamu</legend>
        <div className="flex max-w-sm flex-wrap justify-center gap-2">
          {Array.from({ length: 9 }, (_, i) => i + 2).map((n) => (
            <button key={n} type="button" aria-pressed={n === total} onClick={() => setTotal(n)} className={`press size-12 rounded-full border-[3px] border-plum-800 font-display ${n === total ? 'bg-sakura-300 shadow-lip-sm' : 'bg-cream-50'}`}>{n}</button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap justify-center -space-x-2" aria-hidden="true">
        {NAMES.slice(0, total - 1).map((name) => <Avatar key={name} name={name} className="size-11" />)}
      </div>
      <Button size="lg" variant="matcha" icon={Play} onClick={() => { update(newGame(makePlayers(total))); window.scrollTo(0, 0) }}>Mulai main</Button>
    </div>
  )
}
