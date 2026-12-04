// Logika animasi meja: menentukan apa yang terbang dari mana ke mana.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { COLORS, parseCard } from './rules'

export const FLIGHT_S = 0.56
const COMBO_GAP_S = 0.22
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
  const [impact, setImpact] = useState(0) // naik tiap kartu mendarat di tumpukan buang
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
      later(0, () => setPile([game.top]))
    } else {
      if (before.top !== game.top) {
        // combo: tiap kartu terbang sendiri, berurutan dan sedikit menyebar
        const cards = game.lastPlay?.at(-1) === game.top ? game.lastPlay : [game.top]
        const target = point('discard')
        cards.forEach((card, i) => {
          const spread = (i - (cards.length - 1) / 2) * 38
          fly(thrownRef.current?.[card] ?? point(before.turn), target && { x: target.x + spread, y: target.y }, card, i * COMBO_GAP_S)
          later((i * COMBO_GAP_S + FLIGHT_S) * 1000, () => {
            setPile((list) => [...list.filter((c) => c !== card), card].slice(-5))
            setImpact((n) => n + 1)
            audioManager.sfx('play')
          })
        })
        thrownRef.current = null
        if (cards.length > 1) {
          later(150, () => setBurst({ id: 'combo-' + game.top, text: 'COMBO x' + cards.length + '!', color: '#c93d7a' }))
          later(1500, () => setBurst(null))
        }
        const special = SOUND[parseCard(game.top).kind]
        if (special) later(220, () => audioManager.sfx(special))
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
  }, [game.top, game.lastPlay, game.turn, game.round, game.color, players, stage, anchors, thrownRef])

  return { flights, pile, burst, impact }
}
