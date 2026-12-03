// Logika animasi meja: menentukan apa yang terbang dari mana ke mana.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { COLORS, parseCard } from './rules'

export const FLIGHT_S = 0.5
const BURSTS = { skip: 'SKIP!', reverse: 'REVERSE!', draw2: '+2!', shift: 'COLOR SHIFT!', burst: 'COLOR BURST!' }
const SOUND = { skip: 'skip', reverse: 'reverse', draw2: 'draw2', shift: 'shift', burst: 'burst' }

function centerOf(element, origin) {
  const box = element.getBoundingClientRect()
  return { x: box.left + box.width / 2 - origin.left, y: box.top + box.height / 2 - origin.top }
}

/**
 * Membandingkan keadaan sebelum dan sesudah, lalu membuat animasi.
 * anchors: Map berisi elemen 'deck', 'discard', dan tiap id pemain.
 */
export function useTableEffects({ game, players, stage, anchors, thrownRef }) {
  const [flights, setFlights] = useState([])
  const [pile, setPile] = useState([game.top])
  const [burst, setBurst] = useState(null)
  const previous = useRef(null)
  const timers = useRef(new Set())
  const counter = useRef(0)

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  useLayoutEffect(() => {
    const before = previous.current
    const counts = Object.fromEntries(players.map((p) => [p.id, p.cardCount ?? 0]))
    previous.current = { top: game.top, turn: game.turn, round: game.round, counts }

    const origin = stage.current.getBoundingClientRect()
    const point = (key) => anchors.current.get(key) && centerOf(anchors.current.get(key), origin)
    const later = (ms, action) => {
      const timer = setTimeout(() => {
        timers.current.delete(timer)
        action()
      }, ms)
      timers.current.add(timer)
    }
    const added = []
    const fly = (from, to, card, delay = 0) => {
      if (!from || !to) return
      const id = ++counter.current
      added.push({ id, from, to, card, delay })
      later((delay + FLIGHT_S) * 1000 + 80, () => setFlights((list) => list.filter((f) => f.id !== id)))
    }

    if (!before || before.round !== game.round) {
      audioManager.sfx('deal')
      players.forEach((player, i) => {
        for (let n = 0; n < Math.min(player.cardCount ?? 0, 6); n++) {
          fly(point('deck'), point(player.id), null, n * 0.12 + i * (0.12 / players.length))
        }
      })
      later(0, () => setPile([game.top]))
    } else {
      if (before.top !== game.top) {
        fly(thrownRef.current ?? point(before.turn), point('discard'), game.top)
        thrownRef.current = null
        audioManager.sfx('play')
        const special = SOUND[parseCard(game.top).kind]
        if (special) later(220, () => audioManager.sfx(special))
        later(FLIGHT_S * 1000, () => setPile((list) => [...list.filter((c) => c !== game.top), game.top].slice(-5)))
        const text = BURSTS[parseCard(game.top).kind]
        if (text) {
          later(300, () => setBurst({ id: game.top, text, color: COLORS[game.color].deep }))
          later(1400, () => setBurst(null))
        }
      }
      if (players.some((p) => counts[p.id] > (before.counts[p.id] ?? counts[p.id]))) later(150, () => audioManager.sfx('draw'))
      players.forEach((player) => {
        const gained = counts[player.id] - (before.counts[player.id] ?? counts[player.id])
        for (let n = 0; n < Math.min(gained, 4); n++) {
          fly(point('deck'), point(player.id), null, (before.top !== game.top ? 0.35 : 0) + n * 0.14)
        }
      })
    }
    if (added.length) later(0, () => setFlights((list) => [...list, ...added]))
  }, [game.top, game.turn, game.round, game.color, players, stage, anchors, thrownRef])

  return { flights, pile, burst }
}
