// Ekspresi sesaat berdasarkan kejadian: kena ambil kartu, dilewati, atau menyerang.
import { useEffect, useRef, useState } from 'react'
import { parseCard } from './rules'

export function useMoods({ players, game, opening }) {
  const [reactions, setReactions] = useState({})
  const previous = useRef(null)
  const timers = useRef(new Set())

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  useEffect(() => {
    const before = previous.current
    const counts = Object.fromEntries(players.map((p) => [p.id, p.cardCount]))
    previous.current = { top: game.top, turn: game.turn, direction: game.direction, counts }
    if (!before || opening) return

    const next = {}
    players.forEach((p, i) => {
      const gained = p.cardCount - before.counts[p.id]
      if (gained >= 2) next[p.id] = { mood: i % 2 ? 'angry' : 'cry', text: '+' + gained + ' kartu!' }
      else if (gained === 1) next[p.id] = { mood: 'think', text: '+1' }
    })
    if (before.top !== game.top && before.turn) {
      const { kind, isNumber } = parseCard(game.top)
      if (kind === 'skip') {
        const from = players.findIndex((p) => p.id === before.turn)
        const skipped = players[(from + game.direction + players.length) % players.length]
        next[skipped.id] = { mood: 'sleep', text: 'Dilewati!' }
      }
      if (!isNumber) next[before.turn] = { mood: 'happy', text: 'Hehe!' }
      else if (before.counts[before.turn] - counts[before.turn] > 1) next[before.turn] = { mood: 'happy', text: 'Combo!' }
    }
    const ids = Object.keys(next)
    if (!ids.length) return
    const apply = setTimeout(() => setReactions((r) => ({ ...r, ...next })), 0)
    const clear = setTimeout(() => setReactions((r) => Object.fromEntries(Object.entries(r).filter(([id]) => !ids.includes(id)))), 2600)
    timers.current.add(apply).add(clear)
  }, [players, game.top, game.turn, game.direction, opening])

  const moodOf = (player) => {
    if (reactions[player.id]) return reactions[player.id].mood
    if (player.cardCount === 1) return 'happy'
    if (player.cardCount >= 12) return 'cry'
    return game.turn === player.id ? 'think' : 'idle'
  }
  return { moodOf, reactions }
}
