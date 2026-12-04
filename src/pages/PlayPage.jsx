import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { audioManager } from '@/audio/audioManager'
import Board from '@/games/flippycards/Board'
import { GameWindow } from '@/games/flippycards/GameWindow'
import { act, botMove, canCall, newGame } from '@/games/flippycards/engine'
import { loadSolo } from '@/games/flippycards/setup'

const YOU = 'you'
const COMMANDS = { play_cards: 'play' }

const toSnapshot = (state, config, deadline) => ({
  you: YOU,
  arena: config.arena,
  canCall: canCall(state, YOU),
  stats: { turns: state.turns, thrown: state.thrown },
  turnSeconds: config.turnSeconds,
  players: state.players.map((p) => ({ ...p, variant: p.look, cardCount: state.hands[p.id].length, called: state.called.includes(p.id) })),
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
    deadline,
  },
})

export default function PlayPage() {
  const navigate = useNavigate()
  const [config] = useState(loadSolo)
  const [state, setState] = useState(() => (config ? newGame(config.players) : null))
  const latest = useRef(state)
  const [openedRound, setOpenedRound] = useState(0)
  const [paused, setPaused] = useState(false)
  const [animating, setAnimating] = useState(false)
  const [deadline, setDeadline] = useState(null)

  const update = useCallback((next) => {
    if (!next) {
      setOpenedRound(0)
      setPaused(false)
      setAnimating(false)
    }
    latest.current = next
    setState(next)
  }, [])

  const ready = Boolean(state) && !state.winner && openedRound === state.round && !paused && !animating

  useEffect(() => {
    // komputer menunggu pembukaan selesai, dan berhenti saat tampilan disembunyikan
    if (!ready || state.turn === YOU) return
    // beri waktu teriak FLIP sebelum komputer bisa menangkap
    const catchable = state.hands[YOU].length === 1 && !state.called.includes(YOU)
    const timer = setTimeout(() => {
      if (catchable && Math.random() < 0.7) {
        audioManager.sfx('caught')
        update(act(state, 'catch', state.turn, { target: YOU }))
      } else update(botMove(state, state.turn))
    }, catchable ? 2800 : 1300)
    return () => clearTimeout(timer)
  }, [state, ready, update])

  // timer giliranmu: mulai ulang hanya saat giliran baru (mengambil kartu tidak mengulang)
  const turnKey = ready && state.turn === YOU ? `${state.round}:${state.discard.length}` : null
  useEffect(() => {
    if (!turnKey) return
    const end = Date.now() + config.turnSeconds * 1000
    const show = setTimeout(() => setDeadline(end), 0)
    const expire = setTimeout(() => update(act(latest.current, 'timeout', YOU)), config.turnSeconds * 1000)
    return () => {
      clearTimeout(show)
      clearTimeout(expire)
      setDeadline(null)
    }
  }, [turnKey, config, update])

  const run = useCallback(
    (name, args = {}) => {
      const current = latest.current
      try {
        update(name === 'restart' ? newGame(current.players, current.round + 1) : act(current, COMMANDS[name] ?? name, YOU, args))
        return true
      } catch {
        return false
      }
    },
    [update],
  )

  const leave = () => navigate('/flippycards')

  if (!config || !state) return <Navigate to="/flippycards" replace />

  return (
      <div className="mx-auto flex max-w-[104rem] flex-col gap-3 px-3 py-4">
        <GameWindow onClose={leave} onHiddenChange={setPaused}>
          <Board key={state.round} snapshot={toSnapshot(state, config, deadline)} run={run} onExit={leave} onOpened={() => setOpenedRound(state.round)} onBusy={setAnimating} />
        </GameWindow>
        <Link to="/flippycards/cara-main" target="_blank" className="inline-flex min-h-11 items-center self-center px-3 font-extrabold underline">Baca semua aturan (tab baru)</Link>
      </div>
  )
}
