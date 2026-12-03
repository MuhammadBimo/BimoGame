import { Megaphone, RotateCcw, SkipForward } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { Avatar } from '@/components/art/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from './Card'
import { CardBack } from './CardBack'
import { Burst, Confetti, Flights } from './effects'
import { cardLabel, COLORS, comboFor, isPlayable, parseCard, sortHand, tiltOf } from './rules'
import { useTableEffects } from './useTableEffects'
import './arena.css'

function useWidth(ref) {
  const [width, setWidth] = useState(900)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])
  return width
}

function seatPosition(i, total, narrow) {
  if (narrow && total > 4) {
    const perRow = Math.ceil(total / 2)
    const row = Math.floor(i / perRow)
    const inRow = row === 0 ? perRow : total - perRow
    return { left: `${((i % perRow) + 0.5) * (100 / inRow)}%`, top: `${14 + row * 15}%` }
  }
  const angle = total === 1 ? Math.PI / 2 : (Math.PI * i) / (total - 1)
  return { left: `${50 - 40 * Math.cos(angle)}%`, top: `${37 - 24 * Math.sin(angle)}%` }
}

export default function Board({ snapshot, run, onExit }) {
  const { you, players, game, canCall, stats } = snapshot
  const [choice, setChoice] = useState(null) // { code, step: 'combo' | 'color', cards }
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

  const finished = Boolean(game.winner)
  const myTurn = game.turn === you
  const turnName = players.find((p) => p.id === game.turn)?.nickname
  const color = COLORS[game.color]

  useEffect(() => {
    if (!myTurn) return
    const timer = setTimeout(() => audioManager.sfx('turn'), 450)
    return () => clearTimeout(timer)
  }, [myTurn, game.top])

  useEffect(() => {
    if (!game.winner) return
    const timer = setTimeout(() => audioManager.sfx(game.winner === you ? 'win' : 'lose'), 500)
    return () => clearTimeout(timer)
  }, [game.winner, you])

  const command = (name, args) => {
    const ok = run(name, args)
    if (!ok) audioManager.sfx('error')
    return ok
  }

  const throwCards = (cards, chosen) => {
    setChoice(null)
    const element = stage.current.querySelector(`[data-card="${cards.at(-1)}"]`)
    if (element) {
      const box = element.getBoundingClientRect()
      const origin = stage.current.getBoundingClientRect()
      thrownRef.current = { x: box.left + box.width / 2 - origin.left, y: box.top + box.height / 2 - origin.top }
    }
    command('play', { cards, color: chosen })
  }

  const pick = (code) => {
    audioManager.sfx('select')
    if (parseCard(code).isWild) return setChoice({ step: 'color', cards: [code] })
    const combo = game.drawnCard ? [code] : comboFor(code, game.hand)
    if (combo.length > 1) return setChoice({ step: 'combo', cards: combo })
    throwCards([code])
  }

  const myIndex = players.findIndex((p) => p.id === you)
  const opponents = [...players.slice(myIndex + 1), ...players.slice(0, myIndex)]
  const pending = choice && myTurn && choice.cards.every((c) => game.hand.includes(c)) ? choice : null

  const hand = sortHand(game.hand)
  const cardWidth = narrow ? 68 : 94
  const spacing = hand.length > 1 ? Math.min(cardWidth * 0.8, (width - cardWidth - (narrow ? 50 : 60)) / (hand.length - 1)) : 0
  const middle = (hand.length - 1) / 2

  return (
    <div ref={stage} className="arena">
      <div aria-hidden="true" className="arena-table" />

      <p className="arena-chip absolute left-3 top-3 z-10 flex items-center gap-1.5">
        <span className="size-3.5 rounded-full border border-white" style={{ background: color.main }} />
        {color.name}
      </p>
      <p className="arena-chip absolute right-3 top-3 z-10">{game.direction === 1 ? '↻ Searah' : '↺ Terbalik'}</p>

      <ul aria-label="Pemain lain">
        {opponents.map((player, i) => {
          const active = game.turn === player.id
          const shown = Math.min(player.cardCount, narrow || opponents.length > 5 ? 5 : 8)
          return (
            <li key={player.id} className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5" style={seatPosition(i, opponents.length, narrow)}>
              <span className={`rounded-full p-1 ${active ? 'bg-matcha-300 shadow-[0_0_20px_6px_rgb(182_216_138/0.8)]' : ''}`}>
                <Avatar name={player.nickname} className={narrow ? 'size-9' : 'size-14'} />
              </span>
              <span className="arena-chip !px-2 !py-0.5 !text-[11px]">{player.nickname} · {player.cardCount}</span>
              <span ref={anchor(player.id)} className="flex h-9 items-start justify-center">
                {Array.from({ length: shown }, (_, n) => (
                  <span key={n} className={n ? '-ml-3.5' : ''} style={{ rotate: `${(n - (shown - 1) / 2) * 7}deg` }}>
                    <CardBack title={false} className={narrow ? 'w-[20px]' : 'w-[28px]'} />
                  </span>
                ))}
              </span>
              {player.called && <span className="rounded-full bg-sakura-300 px-2 text-[11px] font-extrabold text-plum-900">FLIP!</span>}
              {!finished && player.cardCount === 1 && !player.called && (
                <Button size="sm" onClick={() => { audioManager.sfx('caught'); command('catch', { target: player.id }) }}>Tangkap!</Button>
              )}
            </li>
          )
        })}
      </ul>

      <div className="absolute left-1/2 top-[48%] z-[5] -translate-x-1/2 -translate-y-1/2">
        <div className="arena-pile flex items-center gap-6">
          <motion.button
            type="button"
            data-silent
            aria-label={`Ambil kartu, sisa ${game.drawCount}`}
            disabled={!myTurn || Boolean(game.drawnCard)}
            onClick={() => command('draw')}
            whileHover={{ y: -6 }}
            whileTap={{ scale: 0.92 }}
            className={`relative cursor-pointer rounded-xl disabled:cursor-default ${myTurn && !game.drawnCard ? 'playable' : ''}`}
          >
            {[7, 4].map((offset) => <span key={offset} className="absolute" style={{ top: offset, left: offset / 2 }}><CardBack title={false} style={{ width: cardWidth }} /></span>)}
            <span ref={anchor('deck')} className="relative block"><CardBack style={{ width: cardWidth }} /></span>
          </motion.button>
          <span ref={anchor('discard')} className="relative block" style={{ width: cardWidth, height: cardWidth * 1.467 }}>
            {pile.map((code) => (
              <span key={code} className="absolute inset-0" style={{ rotate: `${tiltOf(code)}deg` }}>
                <Card code={code} width={cardWidth} />
              </span>
            ))}
          </span>
        </div>
      </div>

      <div className="absolute inset-x-0 top-[62%] z-10 flex flex-col items-center gap-1 px-3 text-center">
        <p role="status" className={`arena-chip font-display ${myTurn ? '!bg-sakura-300 text-plum-900' : ''}`}>
          {finished ? 'Selesai' : myTurn ? 'Giliranmu!' : `Giliran ${turnName}`}
        </p>
        <p className="max-w-xs text-xs font-extrabold drop-shadow-[0_1px_2px_#000]">{game.log}</p>
      </div>

      <div className="absolute bottom-[160px] right-3 z-20 flex flex-col items-end gap-2 max-sm:bottom-[128px]">
        {myTurn && game.drawnCard && <Button size="sm" variant="cream" icon={SkipForward} onClick={() => command('pass')}>Lewat</Button>}
        {canCall && (
          <motion.span animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 0.8, repeat: Infinity }}>
            <Button icon={Megaphone} onClick={() => { audioManager.sfx('call'); command('call') }}>FLIP!</Button>
          </motion.span>
        )}
      </div>

      <section aria-label="Kartumu" className="absolute inset-x-0 bottom-4 z-10 h-36 max-sm:h-28">
        <span ref={anchor(you)} className="absolute bottom-10 left-1/2" />
        {hand.map((code, i) => {
          const playable = myTurn && isPlayable(code, game)
          const offset = i - middle
          const lift = Math.min(offset * offset * 1.5, 24)
          return (
            <motion.button
              key={code}
              type="button"
              data-silent
              data-card={code}
              data-playable={playable ? 'true' : undefined}
              aria-label={cardLabel(code)}
              aria-disabled={!playable}
              onClick={() => playable && pick(code)}
              className={`absolute bottom-0 left-1/2 rounded-xl ${playable ? 'playable cursor-pointer' : 'cursor-default'} ${myTurn && !playable ? 'brightness-[0.65]' : ''}`}
              style={{ marginLeft: -cardWidth / 2, transformOrigin: '50% 120%' }}
              initial={{ opacity: 0, y: -40 }}
              animate={{ opacity: 1, x: offset * spacing, y: lift - (playable ? 12 : 0), rotate: offset * Math.min(4, 34 / hand.length) }}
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
        <div className="absolute inset-0 z-40 grid place-items-center bg-black/50 p-4">
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-3 rounded-jelly bg-cream-50 p-5 text-plum-900">
            {pending.step === 'color' ? (
              <>
                <p className="font-display">Pilih warna</p>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(COLORS).map(([key, value]) => (
                    <button key={key} type="button" onClick={() => throwCards(pending.cards, key)} className="jelly size-24 !rounded-3xl text-sm" style={{ background: value.main }}>
                      <span>{value.name}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="font-display">Combo angka sama!</p>
                <div className="flex">{pending.cards.map((c) => <span key={c} className="-ml-4 first:ml-0"><Card code={c} width={56} /></span>)}</div>
                <Button variant="matcha" onClick={() => throwCards(pending.cards)}>Lempar {pending.cards.length} kartu</Button>
                <Button variant="cream" onClick={() => throwCards(pending.cards.slice(-1))}>Satu saja</Button>
              </>
            )}
            <button type="button" onClick={() => setChoice(null)} className="press px-3 py-1 font-extrabold underline">Batal</button>
          </motion.div>
        </div>
      )}

      {finished && (
        <>
          <div className="absolute inset-0 z-30 grid place-items-center bg-black/55 p-4">
            <motion.section initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 240, damping: 16, delay: 0.5 }} className="flex w-full max-w-xs flex-col items-center gap-3 rounded-jelly border-4 border-plum-800 bg-cream-50 p-6 text-center text-plum-900 shadow-lip">
              <Avatar name={players.find((p) => p.id === game.winner)?.nickname} className="size-24" />
              <h2 className="text-3xl">{game.winner === you ? 'VICTORY!' : 'GAME OVER'}</h2>
              <p className="font-extrabold">{game.winner === you ? 'Kartumu habis duluan.' : `${players.find((p) => p.id === game.winner)?.nickname} menang.`}</p>
              <p className="text-sm">{stats.turns} giliran · {stats.thrown} kartu dilempar</p>
              <Button variant="matcha" icon={RotateCcw} onClick={() => command('restart')}>Main lagi</Button>
              <Button variant="cream" onClick={onExit}>Ganti jumlah pemain</Button>
            </motion.section>
          </div>
          {game.winner === you && <Confetti />}
        </>
      )}
    </div>
  )
}
