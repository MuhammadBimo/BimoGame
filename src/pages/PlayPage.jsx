import { Play, Shuffle } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { audioManager } from '@/audio/audioManager'
import { Avatar } from '@/components/art/Avatar'
import { LOOKS } from '@/components/art/looks'
import { Button } from '@/components/ui/Button'
import Board from '@/games/flippycards/Board'
import { GameWindow } from '@/games/flippycards/GameWindow'
import { HeroCards } from '@/games/flippycards/HeroCards'
import { act, botMove, canCall, newGame, shuffle } from '@/games/flippycards/engine'
import { TURN_CHOICES } from '@/games/flippycards/rules'
import { loadNickname, saveNickname } from '@/lib/rooms'

const YOU = 'you'
const NAMES = ['Mochi', 'Dango', 'Yuzu', 'Taro', 'Sora', 'Kiko', 'Nana', 'Puding', 'Ramune', 'Momo', 'Sushi', 'Boba', 'Matcha', 'Cimol', 'Onde', 'Klepon', 'Cendol', 'Nopi']
const COMMANDS = { play_cards: 'play' }
const stored = (key, fallback) => Number(localStorage.getItem(key) ?? fallback)

// nama dan karakter lawan diacak tiap kali layar persiapan dibuka
const rollBots = (myLook) => {
  const names = shuffle(NAMES)
  const looks = shuffle(LOOKS.map((_, i) => i).filter((i) => i !== myLook))
  return looks.map((look, i) => ({ name: names[i], look }))
}

const toSnapshot = (state, turnSeconds, deadline) => ({
  you: YOU,
  canCall: canCall(state, YOU),
  stats: { turns: state.turns, thrown: state.thrown },
  turnSeconds,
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
  const [total, setTotal] = useState(4)
  const [nickname, setNickname] = useState(loadNickname)
  const [myLook, setMyLook] = useState(() => stored('bimogame:look', 0))
  const [turnSeconds, setTurnSeconds] = useState(() => stored('bimogame:turn', 30))
  const [bots, setBots] = useState(() => rollBots(stored('bimogame:look', 0)))
  const [state, setState] = useState(null)
  const latest = useRef(null)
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
    const end = Date.now() + turnSeconds * 1000
    const show = setTimeout(() => setDeadline(end), 0)
    const expire = setTimeout(() => update(act(latest.current, 'timeout', YOU)), turnSeconds * 1000)
    return () => {
      clearTimeout(show)
      clearTimeout(expire)
      setDeadline(null)
    }
  }, [turnKey, turnSeconds, update])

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

  const leave = () => {
    update(null)
    setBots(rollBots(myLook))
  }

  const start = () => {
    saveNickname(nickname)
    localStorage.setItem('bimogame:look', myLook)
    localStorage.setItem('bimogame:turn', turnSeconds)
    const opponents = bots.filter((bot) => bot.look !== myLook).slice(0, total - 1)
    update(newGame([
      { id: YOU, nickname: nickname.trim() || 'Kamu', look: myLook },
      ...opponents.map((bot, i) => ({ id: `bot-${i}`, nickname: bot.name.trim() || NAMES[i], look: bot.look })),
    ]))
    window.scrollTo(0, 0)
  }

  if (state) {
    return (
      <div className="mx-auto flex max-w-[104rem] flex-col gap-3 px-3 py-4">
        <GameWindow onClose={leave} onHiddenChange={setPaused}>
          <Board key={state.round} snapshot={toSnapshot(state, turnSeconds, deadline)} run={run} onExit={leave} onOpened={() => setOpenedRound(state.round)} onBusy={setAnimating} />
        </GameWindow>
        <Link to="/cara-main" target="_blank" className="inline-flex min-h-11 items-center self-center px-3 font-extrabold underline">Baca semua aturan (tab baru)</Link>
      </div>
    )
  }

  const opponents = bots.filter((bot) => bot.look !== myLook).slice(0, total - 1)
  const chip = (active) => `press rounded-full border-[3px] border-plum-800 font-display ${active ? 'bg-sakura-300 shadow-lip-sm' : 'bg-cream-50'}`

  return (
    <div className="sky flex min-h-full flex-col items-center gap-6 px-4 py-8 text-center">
      <div className="flex h-40 items-center"><HeroCards width={84} /></div>
      <h1 className="text-3xl sm:text-4xl">Lawan komputer</h1>
      <Link to="/cara-main" className="inline-flex min-h-11 items-center px-3 font-extrabold underline">Baru pertama kali? Baca cara main</Link>

      <fieldset className="w-full max-w-xl">
        <legend className="mx-auto mb-2 font-extrabold">Karaktermu: {LOOKS[myLook].name} ({LOOKS[myLook].trait})</legend>
        <div className="grid grid-cols-5 gap-1">
          {LOOKS.map((look, i) => (
            <button key={look.name} type="button" aria-pressed={i === myLook} aria-label={`Karakter ${look.name}`} onClick={() => setMyLook(i)} className={`press rounded-2xl p-1 ${i === myLook ? 'bg-sakura-300' : ''}`}>
              <Avatar name={look.name} variant={i} mood={i === myLook ? 'happy' : undefined} className="mx-auto size-14" />
            </button>
          ))}
        </div>
        <label className="mx-auto mt-3 block max-w-xs text-left font-extrabold">
          Namamu
          <input maxLength={20} value={nickname} placeholder="Kamu" onChange={(e) => setNickname(e.target.value)} className="field mt-1" />
        </label>
      </fieldset>

      <fieldset>
        <legend className="mx-auto mb-3 font-extrabold">Jumlah pemain, termasuk kamu</legend>
        <div className="flex max-w-sm flex-wrap justify-center gap-2">
          {Array.from({ length: 9 }, (_, i) => i + 2).map((n) => (
            <button key={n} type="button" aria-pressed={n === total} onClick={() => setTotal(n)} className={`size-12 ${chip(n === total)}`}>{n}</button>
          ))}
        </div>
      </fieldset>

      <fieldset className="w-full max-w-xl">
        <legend className="mx-auto mb-2 font-extrabold">Nama lawan komputer</legend>
        <ul className="grid gap-2 sm:grid-cols-2">
          {opponents.map((bot, i) => (
            <li key={bot.look} className="flex items-center gap-2 rounded-2xl bg-cream-50 p-2">
              <Avatar name={bot.name} variant={bot.look} className="size-12" />
              <input maxLength={14} aria-label={`Nama lawan ${i + 1}`} value={bot.name} onChange={(e) => setBots(bots.map((b) => (b.look === bot.look ? { ...b, name: e.target.value } : b)))} className="field !min-h-11" />
            </li>
          ))}
        </ul>
        <Button size="sm" variant="cream" icon={Shuffle} className="mt-3" onClick={() => setBots(rollBots(myLook))}>Acak lawan</Button>
      </fieldset>

      <fieldset>
        <legend className="mx-auto mb-2 font-extrabold">Waktu giliranmu</legend>
        <div className="flex flex-wrap justify-center gap-2">
          {TURN_CHOICES.map((seconds) => (
            <button key={seconds} type="button" aria-pressed={seconds === turnSeconds} onClick={() => setTurnSeconds(seconds)} className={`min-h-11 px-4 text-sm ${chip(seconds === turnSeconds)}`}>{seconds} dtk</button>
          ))}
        </div>
      </fieldset>

      <Button size="lg" variant="matcha" icon={Play} onClick={start}>Mulai main</Button>
    </div>
  )
}
