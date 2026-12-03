import { Play } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { audioManager } from '@/audio/audioManager'
import { Avatar } from '@/components/art/Avatar'
import { Button } from '@/components/ui/Button'
import Board from '@/games/flippycards/Board'
import { GameWindow } from '@/games/flippycards/GameWindow'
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
  players: state.players.map((p, i) => ({ ...p, variant: i, cardCount: state.hands[p.id].length, called: state.called.includes(p.id) })),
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
    lastPlay: state.lastPlay,
    swap: state.swap,
    themeSeed: state.themeSeed,
  },
})

export default function PlayPage() {
  const [total, setTotal] = useState(4)
  const [state, setState] = useState(null)
  const latest = useRef(null)
  const [openedRound, setOpenedRound] = useState(0)
  const [paused, setPaused] = useState(false)
  const [animating, setAnimating] = useState(false)

  const update = useCallback((next) => {
    if (!next) {
      setOpenedRound(0)
      setPaused(false)
      setAnimating(false)
    }
    latest.current = next
    setState(next)
  }, [])

  useEffect(() => {
    // komputer menunggu pembukaan selesai, dan berhenti saat tampilan disembunyikan
    if (!state || state.winner || state.turn === YOU || openedRound !== state.round || paused || animating) return
    // beri waktu teriak FLIP sebelum komputer bisa menangkap
    const catchable = state.hands[YOU].length === 1 && !state.called.includes(YOU)
    const timer = setTimeout(() => {
      if (catchable && Math.random() < 0.7) {
        audioManager.sfx('caught')
        update(act(state, 'catch', state.turn, { target: YOU }))
      } else update(botMove(state, state.turn))
    }, catchable ? 2800 : 1300)
    return () => clearTimeout(timer)
  }, [state, update, openedRound, paused, animating])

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
      <div className="mx-auto flex max-w-[104rem] flex-col gap-3 px-3 py-4">
        <GameWindow onClose={() => update(null)} onHiddenChange={setPaused}>
          <Board key={state.round} snapshot={toSnapshot(state)} run={run} onExit={() => update(null)} onOpened={() => setOpenedRound(state.round)} onBusy={setAnimating} />
        </GameWindow>
        <Link to="/cara-main" target="_blank" className="inline-flex min-h-11 items-center self-center px-3 font-extrabold underline">Baca semua aturan (tab baru)</Link>
      </div>
    )
  }

  return (
    <div className="sky flex min-h-full flex-col items-center gap-6 px-4 py-10 text-center">
      <div className="flex h-44 items-center"><HeroCards width={92} /></div>
      <h1 className="text-3xl sm:text-4xl">Lawan komputer</h1>
      <Link to="/cara-main" className="inline-flex min-h-11 items-center px-3 font-extrabold underline">Baru pertama kali? Baca cara main</Link>
      <fieldset>
        <legend className="mx-auto mb-3 font-extrabold">Jumlah pemain, termasuk kamu</legend>
        <div className="flex max-w-sm flex-wrap justify-center gap-2">
          {Array.from({ length: 9 }, (_, i) => i + 2).map((n) => (
            <button key={n} type="button" aria-pressed={n === total} onClick={() => setTotal(n)} className={`press size-12 rounded-full border-[3px] border-plum-800 font-display ${n === total ? 'bg-sakura-300 shadow-lip-sm' : 'bg-cream-50'}`}>{n}</button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap justify-center -space-x-2" aria-hidden="true">
        {NAMES.slice(0, total - 1).map((name, i) => <Avatar key={name} name={name} variant={i + 1} className="size-11" />)}
      </div>
      <Button size="lg" variant="matcha" icon={Play} onClick={() => { update(newGame(makePlayers(total))); window.scrollTo(0, 0) }}>Mulai main</Button>
    </div>
  )
}
