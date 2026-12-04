import { Megaphone, SkipForward, WifiOff } from 'lucide-react'
import { ArenaStage } from '@/arenas/ArenaStage'
import { useGfxQuality } from '@/arenas/quality'
import { getArena } from '@/arenas/index'
import { motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { Avatar } from '@/components/art/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from './Card'
import { CardBack } from './CardBack'
import { Burst, Flights } from './effects'
import { ColorPicker } from './ColorPicker'
import { Finale, FINALE_MS } from './Finale'
import { Flippy } from './Flippy'
import { JellySwap, SWAP_MS } from './JellySwap'
import { Opening } from './Opening'
import { ComboTray } from './ComboTray'
import { cardLabel, COLORS, comboFor, HAND_SIZE, isPlayable, parseCard, sortHand, tiltOf } from './rules'
import { finalMood, rankPlayers } from './standings'
import { Ranking } from './Ranking'
import { useMoods } from './useMoods'
import { TurnTimer } from './TurnTimer'
import { useTableEffects } from './useTableEffects'
import { Victory } from './Victory'
import './arena.css'
import './celebrate.css'

function useWidth(ref) {
  const [width, setWidth] = useState(900)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])
  return width
}

// Susunan kursi lawan. Meja sepi: melengkung. Meja penuh: bentuk U di layar lebar,
// atau barisan di bagian atas pada HP/tablet, sehingga tidak pernah bertumpuk.
function seatPosition(i, total, width) {
  if (total <= 4 && (width >= 640 || total <= 3)) {
    const angle = total === 1 ? Math.PI / 2 : (Math.PI * i) / (total - 1)
    return { left: `${50 - 40 * Math.cos(angle)}%`, top: `${38 - 21 * Math.sin(angle)}%` }
  }
  if (width >= 640) {
    const top = Math.min(total, 5)
    const left = Math.ceil((total - top) / 2)
    if (i < left) return { left: '8%', top: `${55 - i * 21}%` }
    if (i >= left + top) return { left: '92%', top: `${34 + (i - left - top) * 21}%` }
    const gap = 14.5
    return { left: `${50 + (i - left - (top - 1) / 2) * gap}%`, top: '17%' }
  }
  const columns = Math.min(5, total)
  const row = Math.floor(i / columns)
  const inRow = Math.min(columns, total - row * columns)
  return { left: `${50 + ((i % columns) - (inRow - 1) / 2) * (100 / columns)}%`, top: `${94 + row * 74}px` }
}

export default function Board({ snapshot, run, onExit, onOpened, onBusy, resume = false, arenaWait = 9000 }) {
  const { you, players, game, canCall, stats } = snapshot
  const arena = getArena(snapshot.arena)
  useEffect(() => audioManager.prefer(arena.track), [arena.track])
  const arenaStyle = {
    '--arena-fallback': arena.fallback,
    '--table-top': arena.table.top,
    '--table-mid': arena.table.mid,
    '--table-edge': arena.table.edge,
    '--table-rim': arena.table.rim,
    '--table-rim-shadow': arena.table.rimShadow,
  }
  const [choice, setChoice] = useState(null) // { code, step: 'combo' | 'color', cards }
  const [trayFrom, setTrayFrom] = useState(() => new Map()) // posisi kartu di tangan saat masuk baki
  const [backFrom, setBackFrom] = useState({}) // posisi awal kartu yang kembali dari baki ke tangan
  const [hidden, setHidden] = useState({ hand: null, cards: [] }) // kartu yang sedang dilempar
  const stage = useRef(null)
  const handBox = useRef(null)
  const anchors = useRef(new Map())
  const thrownRef = useRef(null)
  const width = useWidth(stage)
  const narrow = width < 640
  const { flights, pile, burst, impact } = useTableEffects({ game, players, stage, anchors, thrownRef })
  const anchor = useCallback(
    (key) => (element) => {
      if (element) anchors.current.set(key, element)
      else anchors.current.delete(key)
    },
    [],
  )

  const finished = Boolean(game.winner)

  // Jelly Swap: mulai setelah kartunya mendarat; selama berlangsung komputer menunggu
  const [swapping, setSwapping] = useState(null)
  const swapId = game.swap?.id
  const swapSeen = useRef(swapId)
  const swapTimers = useRef([])
  useEffect(() => () => swapTimers.current.forEach(clearTimeout), [])
  useEffect(() => {
    if (swapId === undefined || swapSeen.current === swapId) return
    swapSeen.current = swapId
    onBusy(true)
    const spot = (id) => {
      const origin = stage.current.getBoundingClientRect()
      const box = anchors.current.get(id).getBoundingClientRect()
      return { id, name: players.find((p) => p.id === id).nickname, x: box.left + box.width / 2 - origin.left - origin.width / 2, y: box.top + box.height / 2 - origin.top - origin.height * 0.48 }
    }
    const pair = { from: game.swap.from, to: game.swap.to }
    // tandai dulu, supaya kartu baru tidak terlihat sebelum animasinya
    swapTimers.current = [
      setTimeout(() => setSwapping(pair), 0),
      setTimeout(() => setSwapping({ ...pair, from: pair.from, spots: [spot(pair.from), spot(pair.to)] }), 600),
      setTimeout(() => {
        setSwapping(null)
        onBusy(false)
      }, 600 + SWAP_MS),
    ]
  }, [swapId, game.swap, players, onBusy])
  const inSwap = (id) => swapping && (swapping.from === id || swapping.to === id)

  // pembukaan: posisi tujuan diukur sekali setelah arena tampil
  const [deal, setDeal] = useState(null) // { targets, counts }
  // masuk lagi di tengah permainan: pembukaan tidak diulang
  const [opening, setOpening] = useState(!resume)
  // Arena 3D disiapkan dulu sebelum kartu dikocok: memuat arena memenuhi GPU, dan bila bersamaan
  // dengan animasi bagi kartu, animasinya patah-patah. Batas tunggu: online lebih pendek (timer server).
  const gfx = useGfxQuality()
  const [arenaReady, setArenaReady] = useState(false)
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    if (!opening) return
    const timer = setTimeout(() => setWaited(true), arenaWait)
    return () => clearTimeout(timer)
    // hanya sekali saat ronde dimulai
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const stageReady = gfx === 'off' || arenaReady || waited
  useEffect(() => {
    if (resume) {
      onOpened()
      return
    }
    const frame = requestAnimationFrame(() => {
      const origin = stage.current.getBoundingClientRect()
      const start = Math.max(0, players.findIndex((p) => p.id === game.turn))
      const targets = players.map((_, i) => players[(start + i) % players.length]).map((p) => {
        const box = anchors.current.get(p.id).getBoundingClientRect()
        return { id: p.id, x: box.left + box.width / 2 - origin.left - origin.width / 2, y: box.top + box.height / 2 - origin.top - origin.height * 0.48 }
      })
      const pileBox = anchors.current.get('discard').getBoundingClientRect()
      const discard = { x: pileBox.left + pileBox.width / 2 - origin.left - origin.width / 2, y: pileBox.top + pileBox.height / 2 - origin.top - origin.height * 0.48 }
      setDeal({ targets, discard, counts: {} })
    })
    return () => cancelAnimationFrame(frame)
    // hanya saat arena pertama tampil (komponen di-remount tiap ronde)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const onDealt = useCallback(
    (ids) =>
      setDeal((d) => {
        const counts = { ...d.counts }
        for (const id of ids) counts[id] = (counts[id] ?? 0) + 1
        return { ...d, counts }
      }),
    [],
  )
  const finishOpening = () => {
    setOpening(false)
    onOpened()
  }

  // FLIPPY!: muncul saat jumlah kartu seseorang berubah menjadi 1
  const [flippy, setFlippy] = useState(null)
  const previousCounts = useRef({})
  const flippyTimer = useRef(null)
  useEffect(() => () => clearTimeout(flippyTimer.current), [])
  useEffect(() => {
    const before = previousCounts.current
    previousCounts.current = Object.fromEntries(players.map((p) => [p.id, p.cardCount]))
    const alone = players.find((p) => p.cardCount === 1 && before[p.id] > 1)
    if (!alone) return
    flippyTimer.current = setTimeout(() => {
      audioManager.sfx('flippy')
      setFlippy({ id: alone.id, name: alone.nickname, key: Date.now() })
    }, 450)
  }, [players])
  useEffect(() => {
    if (!flippy) return
    const timer = setTimeout(() => setFlippy(null), 2000)
    return () => clearTimeout(timer)
  }, [flippy])

  // beri jeda agar lemparan terakhir terlihat sebelum perayaan
  // menang: sorot pemenang dulu, baru layar perayaan
  const [celebrate, setCelebrate] = useState(false)
  const [finale, setFinale] = useState(null)
  useEffect(() => {
    if (!finished) return
    const winnerId = game.winner
    const spotlight = setTimeout(() => {
      const origin = stage.current.getBoundingClientRect()
      const box = anchors.current.get(winnerId)?.getBoundingClientRect()
      setFinale(box ? { x: box.left + box.width / 2 - origin.left - origin.width / 2, y: box.top + box.height / 2 - origin.top - origin.height * 0.48 } : { x: 0, y: 0 })
    }, 750)
    const show = setTimeout(() => setCelebrate(true), 750 + FINALE_MS)
    return () => {
      clearTimeout(spotlight)
      clearTimeout(show)
    }
  }, [finished, game.winner])
  const myTurn = game.turn === you
  const turnName = players.find((p) => p.id === game.turn)?.nickname
  const color = COLORS[game.color]
  const { moodOf, reactions } = useMoods({ players, game, opening })
  const me = players.find((p) => p.id === you)
  const myReaction = reactions[you]
  const ranked = rankPlayers(players, game.winner)

  useEffect(() => {
    if (!myTurn || opening) return
    const timer = setTimeout(() => audioManager.sfx('turn'), 450)
    return () => clearTimeout(timer)
  }, [myTurn, opening, game.top])

  const command = (name, args) => {
    const ok = run(name, args)
    if (!ok) audioManager.sfx('error')
    return ok
  }

  // pusat kartu di layar (koordinat viewport)
  const rectOf = (code) => {
    const box = stage.current.querySelector(`[data-card="${code}"]`)?.getBoundingClientRect()
    return box && { x: box.left + box.width / 2, y: box.top + box.height / 2, w: box.width }
  }

  const throwCards = (cards, chosen, target) => {
    setChoice(null)
    const origin = stage.current.getBoundingClientRect()
    thrownRef.current = {}
    for (const card of cards) {
      const box = rectOf(card)
      if (box) thrownRef.current[card] = { x: box.x - origin.left, y: box.y - origin.top }
    }
    // sembunyikan sampai tangan berubah (online: tunggu server), supaya tidak berkedip kembali ke tangan
    if (command('play', { cards, color: chosen, target })) setHidden({ hand: game.hand.join(), cards })
  }

  // kartu yang kembali ke tangan mulai dari posisinya di baki
  const sendBack = (codes) => {
    const box = handBox.current.getBoundingClientRect()
    const baseX = box.left + box.width / 2
    const baseY = box.bottom - (cardWidth * 1.467) / 2
    const next = {}
    for (const code of codes) {
      const from = rectOf(code)
      if (from) next[code] = { x: from.x - baseX, y: from.y - baseY, scale: from.w / cardWidth, opacity: 1, rotateY: 0 }
    }
    setBackFrom(next)
  }

  const pick = (code) => {
    audioManager.sfx('select')
    if (parseCard(code).kind === 'swap') return setChoice({ step: 'target', cards: [code] })
    if (parseCard(code).isWild) return setChoice({ step: 'color', cards: [code] })
    const combo = game.drawnCard ? [code] : comboFor(code, game.hand)
    if (combo.length > 1) {
      setTrayFrom(new Map([[code, rectOf(code)]]))
      return setChoice({ step: 'combo', anchor: code, options: combo, cards: [code] })
    }
    throwCards([code])
  }

  const myIndex = players.findIndex((p) => p.id === you)
  const opponents = [...players.slice(myIndex + 1), ...players.slice(0, myIndex)]
  const pending = choice && myTurn && choice.cards.every((c) => game.hand.includes(c)) ? choice : null
  const comboing = pending?.step === 'combo' ? pending : null
  const toggleCombo = (code) => {
    if (code === comboing.anchor) return
    audioManager.sfx('select')
    const others = comboing.cards.filter((c) => c !== comboing.anchor)
    const removing = others.includes(code)
    if (removing) sendBack([code])
    else setTrayFrom((map) => new Map(map).set(code, rectOf(code)))
    const next = removing ? others.filter((c) => c !== code) : [...others, code]
    setChoice({ ...comboing, cards: [...next, comboing.anchor] }) // kartu yang diklik pertama tetap paling atas
  }
  const cancelCombo = () => {
    sendBack(comboing.cards)
    setChoice(null)
  }

  // Color Shift / Burst: gelombang warna di arena dan sorot 3D
  const topKind = parseCard(game.top).kind
  const special = !opening && (topKind === 'shift' || topKind === 'burst') ? game.top : null
  const [wave, setWave] = useState(null)
  const waveSeen = useRef(special)
  useEffect(() => {
    if (!special || waveSeen.current === special) return
    waveSeen.current = special
    const start = setTimeout(() => setWave({ id: special, burst: topKind === 'burst' }), 380)
    const stop = setTimeout(() => setWave(null), 2300)
    return () => {
      clearTimeout(start)
      clearTimeout(stop)
    }
  }, [special, topKind])

  const cardWidth = narrow ? 68 : 94
  const away = new Set([...(comboing?.cards ?? []), ...(hidden.hand === game.hand.join() ? hidden.cards : [])])
  const hand = opening || inSwap(you) ? [] : sortHand(game.hand).filter((code) => !away.has(code))
  // sisakan ruang di kiri-kanan untuk karakter dan tombol
  const sideRoom = narrow ? 50 : 330
  const spacing = hand.length > 1 ? Math.min(cardWidth * 0.8, (width - cardWidth - sideRoom) / (hand.length - 1)) : 0
  const middle = (hand.length - 1) / 2

  return (
    <>
    <div className="arena-row">
    <div ref={stage} data-arena={arena.id} style={arenaStyle} className={`arena fc-world ${flippy ? 'shake' : ''} ${opening || finale ? 'cinematic' : ''}`}>
      <ArenaStage arena={arena.id} tint={color.main} colorKey={game.color} burst={wave ? wave.id : 0} onReady={() => setArenaReady(true)} />
      {wave && <span key={wave.id} aria-hidden="true" className={`color-wave ${wave.burst ? 'is-burst' : ''}`} style={{ '--wave': color.main }} />}
      {/* partikel berekor: Shift satu warna, Burst pelangi; tiap ekor menghadap arah terbangnya */}
      {wave && Array.from({ length: wave.burst ? 26 : 16 }, (_, i) => {
        const n = wave.burst ? 26 : 16
        const a = (i / n) * Math.PI * 2 + (i % 2) * 0.2
        const d = 150 + (i % 4) * 55
        const x = Math.cos(a) * d
        const y = Math.sin(a) * d * 0.7
        return <i key={`${wave.id}-${i}`} aria-hidden="true" className="burst-bit" style={{ '--x': `${x}px`, '--y': `${y}px`, '--a': `${Math.atan2(y, x)}rad`, '--w': '34px', '--h': '6px', '--c': wave.burst ? Object.values(COLORS)[i % 4].main : color.main }} />
      })}
      <span aria-hidden="true" className="arena-atmo" style={{ '--atmo': color.main }} />
      <div aria-hidden="true" className="arena-table" />

      <p className="arena-chip absolute left-3 top-3 z-10 flex items-center gap-1.5">
        <span className="size-3.5 rounded-full border border-white" style={{ background: color.main }} />
        {color.name}
      </p>
      <p className="arena-chip absolute left-3 top-12 z-10 max-sm:left-auto max-sm:right-3 max-sm:top-3">{game.direction === 1 ? '↻ Searah' : '↺ Terbalik'}</p>

      <ul aria-label="Pemain lain">
        {opponents.map((player, i) => {
          const active = game.turn === player.id
          const count = opening ? (deal?.counts[player.id] ?? 0) : player.cardCount
          // di HP yang ramai: tanpa kipas kartu, jumlahnya jadi lencana
          const compact = narrow && opponents.length > 3
          const shown = Math.min(count, narrow || opponents.length > 4 ? 4 : 8)
          return (
            <li key={player.id} className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={seatPosition(i, opponents.length, width)}>
              <span className={`relative rounded-full ${active ? 'seat-turn' : ''}`}>
                {!opening && !finished && player.cardCount === 1 && <span className="last-card">1!</span>}
                <Avatar name={player.nickname} variant={player.variant} mood={inSwap(player.id) ? (swapping.from === player.id ? 'happy' : 'shock') : moodOf(player)} className={compact ? 'size-12' : narrow ? 'size-14' : 'size-[68px]'} />
                {compact && (
                  <span ref={anchor(player.id)} className="absolute -right-1.5 bottom-0 grid h-6 w-5 place-items-center rounded-[5px] border-2 border-cream-50 bg-plum-800 text-[11px] font-extrabold">{count}</span>
                )}
              </span>
              <span className={`arena-chip !px-1.5 !py-0 !text-[11px] ${compact ? 'max-w-[18vw] truncate' : ''}`}>{player.online === false && <WifiOff className="mr-1 inline size-3" aria-label="terputus" />}{player.nickname}{!compact && ` · ${count}`}</span>
              {!compact && (
                <span ref={anchor(player.id)} className="mt-0.5 flex h-8 items-start justify-center">
                  {Array.from({ length: shown }, (_, n) => (
                    <span key={n} className={n ? '-ml-3' : ''} style={{ rotate: `${(n - (shown - 1) / 2) * 7}deg` }}>
                      <CardBack title={false} className={narrow ? 'w-[19px]' : 'w-[23px]'} />
                    </span>
                  ))}
                </span>
              )}
              {/* tanda dan tombol ditempel di atas kursi supaya tidak menggeser susunan */}
              {reactions[player.id] && <span className="reaction-bubble absolute -top-3 z-20">{reactions[player.id].text}</span>}
              {player.called && !reactions[player.id] && <span className="absolute -top-2 rounded-full bg-sakura-300 px-2 text-[11px] font-extrabold text-plum-900">FLIP!</span>}
              {!finished && !opening && player.cardCount === 1 && !player.called && (
                <button type="button" onClick={() => { audioManager.sfx('caught'); command('catch', { target: player.id }) }} className="press absolute top-1/2 z-20 -translate-y-1/2 whitespace-nowrap rounded-full border-2 border-plum-800 bg-sakura-300 px-2 py-1 font-heading text-[11px] text-plum-900 shadow-lip-sm">Tangkap!</button>
              )}
            </li>
          )
        })}
      </ul>

      <div className={`absolute left-1/2 z-[5] -translate-x-1/2 -translate-y-1/2 ${narrow ? 'top-[49%]' : 'top-[46%]'}`}>
        <div className="arena-pile flex items-center gap-6">
          <motion.button
            type="button"
            data-silent
            aria-label={`Ambil kartu, sisa ${game.drawCount}`}
            disabled={opening || !myTurn || Boolean(game.drawnCard)}
            onClick={() => command('draw')}
            whileHover={{ y: -6 }}
            whileTap={{ scale: 0.92 }}
            className={`relative cursor-pointer rounded-xl disabled:cursor-default ${myTurn && !opening && !game.drawnCard ? 'playable' : ''} ${opening ? 'opacity-0' : ''}`}
          >
            {[7, 4].map((offset) => <span key={offset} className="absolute" style={{ top: offset, left: offset / 2 }}><CardBack title={false} style={{ width: cardWidth }} /></span>)}
            <span ref={anchor('deck')} className="relative block"><CardBack style={{ width: cardWidth }} /></span>
          </motion.button>
          <span ref={anchor('discard')} className={`relative block ${opening ? 'opacity-0' : ''}`} style={{ width: cardWidth, height: cardWidth * 1.467 }}>
            {impact > 0 && <span key={impact} aria-hidden="true" className="pile-impact" />}
            {pile.map((code) => (
              <span key={code} className="pile-card absolute inset-0" style={{ rotate: `${tiltOf(code)}deg` }}>
                <Card code={code} width={cardWidth} />
              </span>
            ))}
          </span>
        </div>
      </div>

      <div className={`absolute inset-x-0 ${comboing ? (narrow ? "top-[54%]" : "top-[52%]") : narrow ? "top-[63%]" : "top-[60%]"} z-10 flex flex-col items-center gap-0.5 px-3 text-center ${opening ? 'invisible' : ''}`}>
        {comboing ? (
          <ComboTray combo={comboing} fromRects={trayFrom} width={narrow ? 40 : 54} onRemove={toggleCombo} onCancel={cancelCombo} onThrow={() => throwCards(comboing.cards)} />
        ) : (
          <p role="status" className={`arena-chip ${myTurn ? '!bg-sakura-300 text-plum-900' : ''}`}>
            {finished ? 'Selesai' : opening ? 'Bersiap…' : myTurn ? 'Giliranmu!' : `Giliran ${turnName}`}
          </p>
        )}
        {!finished && !opening && game.deadline && <TurnTimer key={game.deadline > 0 ? game.turn : 0} deadline={game.deadline} seconds={snapshot.turnSeconds} mine={myTurn} />}
        <p className="max-w-xs text-xs font-extrabold drop-shadow-[0_1px_2px_#000]">{game.log}</p>
      </div>

      <div className="absolute bottom-[160px] right-3 z-20 flex flex-col items-end gap-2 max-sm:bottom-[128px]">
        {!opening && myTurn && game.drawnCard && <Button size="sm" variant="cream" icon={SkipForward} onClick={() => command('pass')}>Lewat</Button>}
        {!opening && canCall && (
          <motion.span animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 0.8, repeat: Infinity }}>
            <Button icon={Megaphone} onClick={() => { audioManager.sfx('call'); command('call') }}>FLIP!</Button>
          </motion.span>
        )}
      </div>

      {myReaction?.text.startsWith('+') && myReaction.mood !== 'think' && <div aria-hidden="true" className="hurt-flash" />}
      <div className={`my-jelly ${narrow ? 'is-small' : ''}`}>
        {myReaction && <span key={myReaction.text} className="reaction-bubble my-bubble">{myReaction.text}</span>}
        <Avatar name={me.nickname} variant={me.variant} mood={inSwap(you) ? (swapping.from === you ? 'happy' : 'shock') : opening ? 'idle' : finished ? (game.winner === you ? 'happy' : 'cry') : moodOf(me)} className="my-jelly-art" />
        <span className="arena-chip !bg-sakura-300 !text-plum-900">{me.nickname} · {opening ? (deal?.counts[you] ?? 0) : me.cardCount}</span>
      </div>

      <section ref={handBox} aria-label="Kartumu" className="absolute inset-x-0 bottom-4 z-10 h-36 max-sm:h-28">
        <span ref={anchor(you)} className="absolute bottom-10 left-1/2" />
        {opening && Array.from({ length: deal?.counts[you] ?? 0 }, (_, i) => {
          const offset = i - (HAND_SIZE - 1) / 2
          return (
            <span key={i} className="absolute bottom-0 left-1/2" style={{ marginLeft: -cardWidth / 2, transform: `translate(${offset * cardWidth * 0.62}px, ${offset * offset * 1.5}px) rotate(${offset * 4}deg)` }}>
              <CardBack title={false} style={{ width: cardWidth }} />
            </span>
          )
        })}
        {hand.map((code, i) => {
          const playable = !opening && myTurn && isPlayable(code, game)
          const candidate = comboing?.options.includes(code)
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
              aria-pressed={comboing ? false : undefined}
              onClick={() => (comboing ? candidate && toggleCombo(code) : playable && pick(code))}
              className={`absolute bottom-0 left-1/2 rounded-xl ${comboing ? (candidate ? 'combo-candidate cursor-pointer' : 'combo-muted') : playable ? 'playable cursor-pointer' : 'cursor-default'} ${!comboing && myTurn && !playable ? 'dimmed' : ''}`}
              style={{ marginLeft: -cardWidth / 2, transformOrigin: '50% 120%' }}
              initial={backFrom[code] ?? { opacity: 0, y: -40, rotateY: 180 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0, x: offset * spacing, y: lift - (candidate ? 16 : playable ? 12 : 0), rotate: offset * Math.min(4, 34 / hand.length) }}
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
      {swapping?.spots && <JellySwap from={swapping.spots[0]} to={swapping.spots[1]} />}
      {opening && !stageReady && (
        <div className="arena-loading" role="status">
          <span className="arena-loading-spinner" aria-hidden="true" />
          Menyiapkan arena {arena.name}…
        </div>
      )}
      {opening && deal && stageReady && <Opening targets={deal.targets} discard={deal.discard} topCard={game.top} firstName={turnName === me.nickname ? 'Kamu' : turnName} handSize={HAND_SIZE} cardWidth={cardWidth} onDealt={onDealt} onDone={finishOpening} />}
      {finale && !celebrate && <Finale name={players.find((p) => p.id === game.winner)?.nickname} variant={players.find((p) => p.id === game.winner)?.variant} at={finale} />}
      {flippy && !finished && <Flippy key={flippy.key} name={flippy.name} you={flippy.id === you} />}

      {pending?.step === 'color' && <ColorPicker card={pending.cards[0]} onPick={(key) => throwCards(pending.cards, key)} onCancel={() => setChoice(null)} />}
      {pending?.step === 'target' && (
        <div className="absolute inset-0 z-40 grid place-items-center bg-black/50 p-4">
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-3 rounded-jelly bg-cream-50 p-5 text-plum-900">
            {pending.step === 'target' ? (
              <>
                <p className="font-display">Tukar kartu dengan siapa?</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {opponents.map((p) => (
                    <button key={p.id} type="button" onClick={() => throwCards(pending.cards, null, p.id)} aria-label={`Tukar dengan ${p.nickname}, ${p.cardCount} kartu`} className="press flex w-[84px] flex-col items-center rounded-2xl border-2 border-plum-800 bg-peri-100 p-1 sm:w-24 sm:p-2">
                      <Avatar name={p.nickname} variant={p.variant} className="size-10 sm:size-12" />
                      <span className="w-full truncate text-sm font-extrabold">{p.nickname}</span>
                      <span className="text-xs font-extrabold">{p.cardCount} kartu</span>
                    </button>
                  ))}
                </div>
                <p className="max-w-56 text-center text-xs">Setelah bertukar, kalian berdua ambil 1 kartu.</p>
              </>
            ) : null}
            <button type="button" onClick={() => setChoice(null)} className="press px-3 py-1 font-extrabold underline">Batal</button>
          </motion.div>
        </div>
      )}

    </div>
    <Ranking ranked={ranked} you={you} moodOf={moodOf} winner={game.winner} className="ranking-side" />
    </div>
    {celebrate && (
      <Victory
        winner={players.find((p) => p.id === game.winner)?.nickname}
        variant={players.find((p) => p.id === game.winner)?.variant}
        ranking={<Ranking ranked={ranked} you={you} winner={game.winner} moodOf={(p) => finalMood(p, ranked, game.winner)} title="Peringkat akhir" className="ranking-final" />}
        isYou={game.winner === you}
        seed={game.themeSeed}
        theme={arena.victory}
        stats={stats}
        {...snapshot.result}
        onAgain={() => command('restart')}
        onExit={onExit}
      />
    )}
    </>
  )
}
