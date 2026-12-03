import { Check, Home, Megaphone, RotateCcw, SkipForward, Trophy, WifiOff } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card, CardBack, SuitIcon } from './Card'
import { Burst, Confetti, Flights } from './effects'
import { cardLabel, isPlayable, isTwin, parseCard, sortHand, SUITS, tiltOf } from './rules'
import { useTableEffects } from './useTableEffects'
import './table.css'

function useWidth(ref) {
  const [width, setWidth] = useState(800)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])
  return width
}

// Posisi lawan (persen): melengkung di sisi jauh meja; di layar sempit jadi dua baris.
function seatPosition(i, total, narrow) {
  if (narrow && total > 4) {
    const perRow = Math.ceil(total / 2)
    const row = Math.floor(i / perRow)
    const inRow = row === 0 ? perRow : total - perRow
    return { left: ((i % perRow) + 0.5) * (100 / inRow), top: 15 + row * 14 }
  }
  const angle = total === 1 ? Math.PI / 2 : (Math.PI * i) / (total - 1)
  return { left: 50 - 40 * Math.cos(angle), top: 36 - 24 * Math.sin(angle) }
}

function DirectionRing({ direction, color }) {
  return (
    <motion.svg
      viewBox="0 0 200 200"
      aria-label={direction === 1 ? 'urutan normal' : 'urutan terbalik'}
      role="img"
      className="pointer-events-none absolute left-1/2 top-1/2 size-[250px] max-sm:size-[210px]"
      style={{ x: '-50%', y: '-50%', color }}
      animate={{ rotate: direction * 360 }}
      transition={{ duration: 9, ease: 'linear', repeat: Infinity }}
    >
      <g transform={direction === 1 ? undefined : 'matrix(-1 0 0 1 200 0)'} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
        {[0, 180].map((turn) => (
          <g key={turn} transform={`rotate(${turn} 100 100)`}>
            <path d="M20 78 A83 83 0 0 1 157 40" />
            <path d="M150 20 L170 52 L132 54 Z" fill="currentColor" stroke="none" />
          </g>
        ))}
      </g>
    </motion.svg>
  )
}

export default function Board({ snapshot, run, busy }) {
  const { room, players, you, game } = snapshot
  const [choice, setChoice] = useState(null) // { cards, step: 'twin' | 'suit' }
  const stage = useRef(null)
  const anchors = useRef(new Map())
  const thrownRef = useRef(null)
  const width = useWidth(stage)
  const narrow = width < 640
  const { flights, pile, burst } = useTableEffects({ game, players, stage, anchors, thrownRef })

  const anchor = useCallback(
    (key) => (element) => {
      if (element) anchors.current.set(key, element)
      else anchors.current.delete(key)
    },
    [],
  )

  const me = players.find((p) => p.id === you)
  const isHost = room.hostId === you
  const finished = room.status === 'finished'
  const myTurn = !finished && game.turn === you
  const turnPlayer = players.find((p) => p.id === game.turn)
  const canCall = !finished && !me.called && (game.hand.length === 1 || (game.hand.length === 2 && myTurn))
  const suit = SUITS[game.suit]

  // pilihan yang sudah tidak berlaku diabaikan
  const pending = choice && myTurn && choice.cards.every((c) => game.hand.includes(c) && isPlayable(c, game)) ? choice : null

  const play = async (cards, chosenSuit = null) => {
    setChoice(null)
    const element = stage.current.querySelector(`[data-card="${cards[0]}"]`)
    if (element) {
      const box = element.getBoundingClientRect()
      const origin = stage.current.getBoundingClientRect()
      thrownRef.current = { x: box.left + box.width / 2 - origin.left, y: box.top + box.height / 2 - origin.top }
    }
    if (!(await run('play_cards', { p_cards: cards, p_suit: chosenSuit }))) thrownRef.current = null
  }

  // sekali klik langsung lempar; tanya dulu hanya bila perlu
  const pick = (code) => {
    if (parseCard(code).isWild) return setChoice({ cards: [code], step: 'suit' })
    const twin = game.hand.find((other) => isTwin(code, other))
    if (twin) return setChoice({ cards: [code, twin], step: 'twin' })
    play([code])
  }

  // lawan diurutkan mulai dari pemain setelah kita
  const myIndex = players.findIndex((p) => p.id === you)
  const opponents = [...players.slice(myIndex + 1), ...players.slice(0, myIndex)]
  const compact = narrow || opponents.length > 6

  const hand = sortHand(game.hand)
  const cardWidth = narrow ? 66 : 86
  const spacing = hand.length > 1 ? Math.min(cardWidth * 0.82, (width - cardWidth - (narrow ? 52 : 40)) / (hand.length - 1)) : 0
  const middle = (hand.length - 1) / 2

  return (
    <div className="flex flex-col gap-4">
      <div ref={stage} className="stage relative select-none overflow-clip rounded-[2rem] border-4 border-plum-900">
        <div aria-hidden="true" className="stage-wood" />

        <p className="chip absolute left-3 top-3 z-10 flex items-center gap-1.5 text-xs">
          <span className="size-3 rounded-full" style={{ background: suit.hex }} />
          <SuitIcon suit={game.suit} className="size-3.5" />
          {suit.name}
        </p>
        <p className="chip absolute right-3 top-3 z-10 text-xs">Ronde {game.round}</p>

        <ul aria-label="Pemain lain">
          {opponents.map((player, i) => {
            const position = seatPosition(i, opponents.length, narrow)
            const active = game.turn === player.id
            const shown = Math.min(player.cardCount ?? 0, compact ? 5 : 8)
            return (
              <li key={player.id} className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1" style={{ left: `${position.left}%`, top: `${position.top}%` }}>
                <span className={`chip flex max-w-28 items-center gap-1 whitespace-nowrap text-xs ${active ? '!bg-matcha-300 text-plum-900 shadow-[0_0_16px_4px_rgb(182_216_138/0.7)]' : ''}`}>
                  <span className="truncate">{player.nickname}</span>
                  <span className="opacity-75">{player.cardCount ?? '–'}</span>
                  {!player.online && <WifiOff className="size-3 shrink-0" aria-label="terputus" />}
                </span>
                <span ref={anchor(player.id)} className="tilt flex h-11 items-start justify-center">
                  {Array.from({ length: shown }, (_, n) => (
                    <span key={n} className={n ? (compact ? '-ml-4' : '-ml-5') : ''} style={{ rotate: `${(n - (shown - 1) / 2) * 6}deg` }}>
                      <CardBack width={compact ? 24 : 34} />
                    </span>
                  ))}
                </span>
                {player.called && <span className="rounded-full bg-sakura-300 px-2 text-[11px] font-extrabold text-plum-900">TIPIS!</span>}
                {!finished && player.cardCount === 1 && !player.called && (
                  <Button size="sm" disabled={busy} onClick={() => run('catch_jeli', { p_target: player.id })}>Tangkap!</Button>
                )}
              </li>
            )
          })}
        </ul>

        {/* tengah meja */}
        <div className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2">
          <div className="tilt relative flex items-center gap-8 max-sm:gap-5">
            <DirectionRing direction={game.direction} color={suit.hex} />
            <motion.button
              type="button"
              aria-label={`Ambil kartu, sisa ${game.drawCount}`}
              disabled={!myTurn || busy || Boolean(game.drawnCard)}
              onClick={() => run('draw_card')}
              whileHover={{ y: -6 }}
              whileTap={{ scale: 0.92 }}
              className={`relative cursor-pointer rounded-xl disabled:cursor-default ${myTurn && !game.drawnCard ? 'playable' : ''}`}
            >
              {[6, 4, 2].map((offset) => (
                <span key={offset} className="absolute" style={{ top: offset, left: offset / 2 }}><CardBack width={cardWidth} /></span>
              ))}
              <span ref={anchor('deck')} className="relative block"><CardBack width={cardWidth} /></span>
            </motion.button>
            <span ref={anchor('discard')} className="relative block" style={{ width: cardWidth, height: cardWidth * 1.48 }}>
              {pile.map((code) => (
                <span key={code} className="absolute inset-0" style={{ rotate: `${tiltOf(code)}deg` }}>
                  <Card code={code} width={cardWidth} />
                </span>
              ))}
            </span>
          </div>
        </div>

        <div className="absolute inset-x-0 top-[68%] z-10 flex flex-col items-center gap-1 px-3 text-center">
          <p role="status" className={`chip font-display ${myTurn ? '!bg-sakura-300 text-plum-900' : ''}`}>
            {finished ? 'Selesai' : myTurn ? 'Giliranmu!' : `Giliran ${turnPlayer?.nickname ?? '…'}`}
          </p>
          <p className="max-w-xs text-xs font-extrabold drop-shadow-[0_1px_2px_black]">{game.log}</p>
        </div>

        {/* aksi */}
        <div className="absolute bottom-[150px] right-3 z-20 flex flex-col items-end gap-2 max-sm:bottom-[118px]">
          {myTurn && game.drawnCard && (
            <Button size="sm" variant="cream" icon={SkipForward} disabled={busy} onClick={() => run('pass_turn')}>Lewat</Button>
          )}
          {canCall && (
            <motion.span animate={{ scale: [1, 1.14, 1] }} transition={{ duration: 0.8, repeat: Infinity }}>
              <Button icon={Megaphone} disabled={busy} onClick={() => run('call_jeli')}>TIPIS!</Button>
            </motion.span>
          )}
          {!finished && turnPlayer && !turnPlayer.online && !myTurn && (
            <Button size="sm" variant="cream" icon={SkipForward} disabled={busy} onClick={() => run('skip_offline')}>Lewati yang terputus</Button>
          )}
        </div>

        {/* kartu di tangan, dikipas */}
        <section aria-label="Kartumu" className="absolute inset-x-0 bottom-3 z-10 h-36 max-sm:h-28">
          <span ref={anchor(you)} className="absolute bottom-10 left-1/2" />
          {hand.map((code, i) => {
            const playable = myTurn && isPlayable(code, game)
            const offset = i - middle
            const lift = Math.min(offset * offset * 1.6, 26)
            const picked = pending?.cards[0] === code
            return (
              <motion.button
                key={code}
                type="button"
                data-card={code}
                data-playable={playable ? 'true' : undefined}
                aria-label={cardLabel(code)}
                aria-disabled={!playable}
                onClick={() => playable && !busy && pick(code)}
                className={`absolute bottom-0 left-1/2 rounded-xl ${playable ? 'playable cursor-pointer' : 'cursor-default'} ${myTurn && !playable ? 'brightness-[0.6]' : ''}`}
                style={{ marginLeft: -cardWidth / 2, transformOrigin: '50% 120%' }}
                initial={{ opacity: 0, y: -40 }}
                animate={{ opacity: 1, x: offset * spacing, y: lift - (picked ? 30 : playable ? 10 : 0), rotate: offset * Math.min(4, 36 / hand.length) }}
                whileHover={{ y: lift - 34, scale: 1.1, zIndex: 20 }}
                transition={{ type: 'spring', stiffness: 380, damping: 26 }}
              >
                <Card code={code} width={cardWidth} />
              </motion.button>
            )
          })}
        </section>

        <Flights flights={flights} width={cardWidth} />
        <Burst burst={burst} />

        {pending && (
          <div className="absolute inset-0 z-40 grid place-items-center bg-black/45 p-4">
            <motion.div initial={{ scale: 0.6 }} animate={{ scale: 1 }} className="flex flex-col items-center gap-3 rounded-jelly bg-cream-50 p-5 text-plum-900">
              {pending.step === 'suit' ? (
                <>
                  <p className="font-display">Pilih rasa</p>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(SUITS).map(([key, value]) => (
                      <motion.button key={key} type="button" whileHover={{ y: -3 }} whileTap={{ scale: 0.9 }} disabled={busy} onClick={() => play(pending.cards, key)} className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-3xl font-display text-sm text-white shadow-lip" style={{ background: value.hex }}>
                        <SuitIcon suit={key} className="size-9" />{value.name}
                      </motion.button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <p className="font-display">Kamu punya kembarannya</p>
                  <Button variant="matcha" disabled={busy} onClick={() => play(pending.cards)}>Buang sepasang</Button>
                  <Button variant="cream" disabled={busy} onClick={() => play(pending.cards.slice(0, 1))}>Buang satu saja</Button>
                </>
              )}
              <button type="button" onClick={() => setChoice(null)} className="cursor-pointer text-sm font-extrabold underline">Batal</button>
            </motion.div>
          </div>
        )}

        {finished && (
          <>
            <div className="absolute inset-0 z-30 grid place-items-center bg-black/50 p-4">
              <motion.section initial={{ scale: 0.4, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.5 }} className="flex flex-col items-center gap-4 rounded-jelly border-4 border-plum-800 bg-cream-50 p-6 text-center text-plum-900 shadow-lip">
                <Trophy className="size-14 text-sakura-500" aria-hidden="true" />
                <h2 className="text-2xl">
                  {game.winner === you ? 'Kamu menang!' : `${players.find((p) => p.id === game.winner)?.nickname ?? 'Seseorang'} menang!`}
                </h2>
                {isHost ? (
                  <>
                    <div className="flex flex-wrap justify-center gap-3">
                      <Button variant="matcha" icon={RotateCcw} disabled={busy || players.length < 2 || !players.every((p) => p.id === you || p.ready)} onClick={() => run('start_game')}>Rematch</Button>
                      <Button variant="cream" icon={Home} disabled={busy} onClick={() => run('back_to_lobby')}>Ke lobby</Button>
                    </div>
                    <p className="text-sm font-extrabold">Siap rematch: {players.filter((p) => p.id !== you && p.ready).length}/{players.length - 1}</p>
                  </>
                ) : (
                  <Button variant={me.ready ? 'cream' : 'matcha'} icon={Check} disabled={busy} onClick={() => run('set_ready', { p_ready: !me.ready })}>
                    {me.ready ? 'Menunggu host (batal)' : 'Mau rematch'}
                  </Button>
                )}
              </motion.section>
            </div>
            <Confetti />
          </>
        )}
      </div>

      <p className="text-center text-sm font-extrabold">{game.hand.length} kartu di tanganmu</p>

      <details className="rounded-2xl border-2 border-dashed border-plum-500 p-4 text-sm">
        <summary className="cursor-pointer font-extrabold">Cara main</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Klik kartu yang menyala untuk melemparnya. Rasanya sama, atau angka/aksinya sama dengan kartu teratas.</li>
          <li>Tidak bisa atau tidak mau? Klik tumpukan untuk ambil satu. Kartu itu boleh langsung dibuang, atau pilih Lewat.</li>
          <li>Kembar (rasa dan angka sama persis) boleh dibuang berdua.</li>
          <li>Tidur: pemain berikutnya dilewati. Putar: arah berbalik. Tambah 2: pemain berikutnya ambil 2 dan dilewati.</li>
          <li>Pelangi: ganti rasa. Ciprat: ganti rasa dan semua lawan ambil 1.</li>
          <li>Tinggal 1 kartu, teriak TIPIS! Kalau lupa dan ditangkap, ambil 2.</li>
        </ul>
      </details>

      {isHost && !finished && (
        <button type="button" disabled={busy} onClick={() => confirm('Hentikan permainan?') && run('back_to_lobby')} className="cursor-pointer self-center text-sm font-extrabold underline">
          Hentikan permainan
        </button>
      )}
    </div>
  )
}
