import { Bot, Play } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import Board from '@/games/kartu-jeli/Board'
import { act, botMove, newGame } from '@/games/kartu-jeli/engine'
import { kartuJeli } from '@/games/kartu-jeli'
import { loadNickname } from '@/lib/rooms'

const YOU = 'you'
const BOT_DELAY_MS = 1300
const CATCH_GRACE_MS = 2800 // waktu untuk teriak sebelum komputer menangkapmu
const BOT_NAMES = ['Mochi', 'Dango', 'Yuzu', 'Taro', 'Sora', 'Kiko', 'Nana', 'Pudding', 'Ramune']
const COMMANDS = { play_cards: 'play', draw_card: 'draw', pass_turn: 'pass', call_jeli: 'call', catch_jeli: 'catch' }

const makePlayers = (total) => [
  { id: YOU, nickname: loadNickname() || 'Kamu' },
  ...BOT_NAMES.slice(0, total - 1).map((name, i) => ({ id: `bot-${i}`, nickname: name })),
]

// Bentuk yang sama dengan jawaban get_room, supaya Board bisa dipakai ulang.
function toSnapshot(state) {
  return {
    you: YOU,
    room: { status: state.winner ? 'finished' : 'playing', hostId: YOU },
    players: state.players.map((p) => ({
      ...p,
      online: true,
      ready: p.id !== YOU,
      cardCount: state.hands[p.id].length,
      called: state.called.includes(p.id),
    })),
    game: {
      top: state.discard.at(-1),
      suit: state.suit,
      turn: state.turn,
      direction: state.direction,
      drawCount: state.drawPile.length,
      drawnCard: state.turn === YOU ? state.drawnCard : null,
      winner: state.winner,
      round: state.round,
      log: state.log,
      hand: state.hands[YOU],
    },
  }
}

export default function SoloPage() {
  const [total, setTotal] = useState(4)
  const [state, setState] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!state || state.winner) return
    const catchable = state.hands[YOU].length === 1 && !state.called.includes(YOU)
    if (state.turn === YOU) return
    const timer = setTimeout(
      () => {
        if (catchable && Math.random() < 0.7) setState(act(state, 'catch', state.turn, { target: YOU }))
        else setState(botMove(state, state.turn))
      },
      catchable ? CATCH_GRACE_MS : BOT_DELAY_MS,
    )
    return () => clearTimeout(timer)
  }, [state])

  const run = useCallback(
    async (name, args = {}) => {
      setError('')
      try {
        if (name === 'start_game') setState(newGame(state.players, state.round + 1))
        else if (name === 'back_to_lobby') setState(null)
        else {
          setState(act(state, COMMANDS[name], YOU, { cards: args.p_cards, suit: args.p_suit, target: args.p_target }))
        }
        return true
      } catch (failure) {
        setError(failure.message)
        return false
      }
    },
    [state],
  )

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-5 px-4 py-5">
      <header className="flex items-center justify-between gap-3">
        <Link to="/" className="font-display text-xl">Bimo<span className="text-sakura-500">Game</span></Link>
        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold"><Bot className="size-4" aria-hidden="true" />Lawan komputer</span>
      </header>

      {error && <p role="alert" className="rounded-2xl bg-cream-200 p-3 text-sm font-extrabold">{error}</p>}

      {state ? (
        <Board snapshot={toSnapshot(state)} run={run} busy={false} />
      ) : (
        <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 rounded-jelly border-[3px] border-plum-800 bg-peri-100 p-6 text-center shadow-lip">
          <h1 className="text-3xl">{kartuJeli.name} vs komputer</h1>
          <fieldset>
            <legend className="mx-auto mb-3 font-extrabold">Jumlah pemain (termasuk kamu)</legend>
            <div className="flex flex-wrap justify-center gap-2">
              {Array.from({ length: kartuJeli.maxPlayers - 1 }, (_, i) => i + 2).map((n) => (
                <button key={n} type="button" aria-pressed={n === total} onClick={() => setTotal(n)} className={`size-12 cursor-pointer rounded-full border-[3px] border-plum-800 font-display ${n === total ? 'bg-sakura-300 shadow-lip-sm' : 'bg-cream-50'}`}>
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="text-sm font-extrabold">Kamu melawan {total - 1} komputer.</p>
          <Button size="lg" variant="matcha" icon={Play} onClick={() => setState(newGame(makePlayers(total)))}>Mulai main</Button>
        </section>
      )}
    </main>
  )
}
