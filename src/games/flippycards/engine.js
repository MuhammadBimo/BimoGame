// Mesin aturan mode lawan komputer (berjalan di browser).
// Mode online memakai aturan yang sama di supabase/migrations: ubah keduanya bersamaan.
import { comboFor, HAND_SIZE, isPlayable, JELLY_SWAP_COPIES, JELLY_SWAP_STARTER, parseCard } from './rules.js'

const COLOR_KEYS = ['r', 'y', 'g', 'b']

export function shuffle(cards) {
  const result = [...cards]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// 112 kartu dasar + Jelly Swap
export function newDeck() {
  const deck = []
  for (const color of COLOR_KEYS) {
    for (const kind of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2']) {
      deck.push(`${color}:${kind}:1`, `${color}:${kind}:2`)
    }
  }
  for (const kind of ['shift', 'burst']) for (let n = 1; n <= 4; n++) deck.push(`x:${kind}:${n}`)
  for (let n = 1; n <= JELLY_SWAP_COPIES; n++) deck.push(`x:swap:${n}`)
  return deck
}

export function newGame(players, round = 1) {
  let deck = shuffle(newDeck())
  const hands = {}
  for (const player of players) {
    hands[player.id] = deck.slice(0, HAND_SIZE)
    deck = deck.slice(HAND_SIZE)
  }
  // uji coba: pemain pertama dalam daftar (kamu) pasti memegang satu Jelly Swap
  const starter = hands[players[0].id]
  const spare = deck.findIndex((card) => parseCard(card).kind === 'swap')
  if (JELLY_SWAP_STARTER && spare >= 0 && !starter.some((card) => parseCard(card).kind === 'swap')) {
    ;[starter[0], deck[spare]] = [deck[spare], starter[0]]
  }
  const top = deck.find((card) => parseCard(card).isNumber)
  return {
    players, hands, round,
    themeSeed: Math.floor(Math.random() * 4),
    drawPile: deck.filter((card) => card !== top),
    discard: [top],
    color: parseCard(top).color,
    turn: players[(round - 1) % players.length].id,
    direction: 1,
    drawnCard: null,
    called: [],
    winner: null,
    thrown: 0,
    turns: 0,
    log: `Ronde ${round} dimulai.`,
  }
}

const nameOf = (s, id) => s.players.find((p) => p.id === id).nickname

export function nextPlayer(s, from, steps = 1) {
  const total = s.players.length
  const index = s.players.findIndex((p) => p.id === from)
  return s.players[(((index + s.direction * steps) % total) + total) % total].id
}

function draw(s, id, count) {
  let card = null
  for (let i = 0; i < count; i++) {
    if (!s.drawPile.length) {
      if (s.discard.length <= 1) break
      s.drawPile = shuffle(s.discard.slice(0, -1))
      s.discard = s.discard.slice(-1)
    }
    card = s.drawPile.shift()
    s.hands[id].push(card)
    s.called = s.called.filter((other) => other !== id)
  }
  return card
}

export const view = (s) => ({ top: s.discard.at(-1), color: s.color, drawnCard: s.drawnCard })

// Boleh teriak FLIP bila tinggal 1, atau giliranmu dan bisa menyisakan 1.
export function canCall(s, id) {
  const hand = s.hands[id]
  if (s.winner || s.called.includes(id)) return false
  if (hand.length === 1) return true
  return s.turn === id && hand.some((card) => parseCard(card).kind !== 'swap' && isPlayable(card, view(s)) && hand.length - comboFor(card, hand).length <= 1)
}

function requireTurn(s, id) {
  if (s.winner) throw new Error('Permainan sudah selesai.')
  if (s.turn !== id) throw new Error('Belum giliranmu.')
}

const actions = {
  play(s, id, { cards, color, target }) {
    requireTurn(s, id)
    const hand = s.hands[id]
    const last = cards.at(-1)
    const { kind, isWild, isNumber, color: cardColor } = parseCard(last)
    if (!cards.every((card) => hand.includes(card))) throw new Error('Kartu itu tidak ada di tanganmu.')
    if (cards.length > 1 && !cards.every((card) => isNumber && parseCard(card).kind === kind)) throw new Error('Combo hanya untuk angka yang sama.')
    if (s.drawnCard && !cards.includes(s.drawnCard)) throw new Error('Hanya kartu yang baru diambil yang boleh dimainkan.')
    if (!isPlayable(last, { ...view(s), drawnCard: null })) throw new Error('Kartu itu tidak cocok.')
    // Jelly Swap tidak mengganti warna; ia butuh lawan sebagai sasaran
    const swapping = kind === 'swap'
    if (isWild && !swapping && !COLOR_KEYS.includes(color)) throw new Error('Pilih warna dulu.')
    if (swapping && (target === id || !s.hands[target])) throw new Error('Pilih lawan dulu.')

    s.hands[id] = hand.filter((card) => !cards.includes(card))
    s.discard.push(...cards)
    s.lastPlay = cards
    if (!swapping) s.color = isWild ? color : cardColor
    s.drawnCard = null
    s.thrown += cards.length
    s.turns += 1
    if (s.hands[id].length !== 1) s.called = s.called.filter((other) => other !== id)
    if (!s.hands[id].length) {
      s.winner = id
      s.turn = null
      s.log = `${nameOf(s, id)} menang!`
      return
    }

    let steps = 1
    s.log = cards.length > 1 ? `${nameOf(s, id)} combo ${cards.length} kartu!` : `${nameOf(s, id)} membuang satu kartu.`
    if (kind === 'skip') {
      s.log = `${nameOf(s, nextPlayer(s, id))} dilewati.`
      steps = 2
    } else if (kind === 'reverse') {
      s.direction = -s.direction
      if (s.players.length === 2) steps = 2
      s.log = 'Arah giliran berbalik.'
    } else if (kind === 'draw2') {
      const victim = nextPlayer(s, id)
      draw(s, victim, 2)
      steps = 2
      s.log = `${nameOf(s, victim)} mengambil 2 kartu.`
    } else if (kind === 'swap') {
      // tukar seluruh tangan, lalu keduanya ambil 1
      ;[s.hands[id], s.hands[target]] = [s.hands[target], s.hands[id]]
      s.called = s.called.filter((other) => other !== id && other !== target)
      draw(s, id, 1)
      draw(s, target, 1)
      s.swap = { from: id, to: target, id: s.turns }
      s.log = `JELLY SWAP! ${nameOf(s, id)} menukar kartu dengan ${nameOf(s, target)}.`
    } else if (kind === 'shift') {
      s.log = `${nameOf(s, id)} mengganti warna.`
    } else if (kind === 'burst') {
      // ledakan mengenai pemimpin: lawan dengan kartu paling sedikit
      const others = s.players.filter((p) => p.id !== id)
      const fewest = Math.min(...others.map((p) => s.hands[p.id].length))
      const leaders = others.filter((p) => s.hands[p.id].length === fewest)
      leaders.forEach((p) => draw(s, p.id, 2))
      s.log = `Color Burst! ${leaders.map((p) => p.nickname).join(', ')} mengambil 2.`
    }
    s.turn = nextPlayer(s, id, steps)
  },

  draw(s, id) {
    requireTurn(s, id)
    if (s.drawnCard) throw new Error('Kamu sudah mengambil kartu.')
    const card = draw(s, id, 1)
    s.turns += 1
    // kartu yang tidak bisa dimainkan langsung mengakhiri giliran
    if (card && isPlayable(card, { ...view(s), drawnCard: null })) {
      s.drawnCard = card
      s.log = `${nameOf(s, id)} mengambil kartu.`
    } else {
      s.turn = nextPlayer(s, id)
      s.log = `${nameOf(s, id)} mengambil kartu dan lewat.`
    }
  },

  pass(s, id) {
    requireTurn(s, id)
    if (!s.drawnCard) throw new Error('Ambil kartu dulu.')
    s.drawnCard = null
    s.log = `${nameOf(s, id)} lewat.`
    s.turn = nextPlayer(s, id)
  },

  // waktu habis: ambil 1 (bila belum mengambil), lalu giliran pindah
  timeout(s, id) {
    requireTurn(s, id)
    if (!s.drawnCard) draw(s, id, 1)
    s.drawnCard = null
    s.turns += 1
    s.log = `Waktu habis! Giliran ${nameOf(s, id)} lewat.`
    s.turn = nextPlayer(s, id)
  },

  call(s, id) {
    if (!canCall(s, id)) throw new Error('Belum waktunya teriak FLIP.')
    s.called.push(id)
    s.log = `${nameOf(s, id)} teriak FLIP!`
  },

  catch(s, id, { target }) {
    if (s.winner || target === id || s.hands[target].length !== 1 || s.called.includes(target)) throw new Error('Terlambat.')
    draw(s, target, 2)
    s.log = `${nameOf(s, target)} lupa teriak FLIP: ambil 2.`
  },
}

export function act(state, type, id, args = {}) {
  const next = structuredClone(state)
  actions[type](next, id, args)
  return next
}

export function botMove(s, id) {
  const hand = s.hands[id]
  const rival = s.players.filter((p) => p.id !== id).sort((a, b) => s.hands[a.id].length - s.hands[b.id].length)[0].id
  const gain = hand.length - 1 - s.hands[rival].length
  const options = hand.filter((card) => isPlayable(card, view(s)) && (parseCard(card).kind !== 'swap' || gain >= 3))
  if (!options.length) return act(s, s.drawnCard ? 'pass' : 'draw', id)

  const danger = s.hands[nextPlayer(s, id)].length <= 2
  const score = (card) => {
    const { isWild, isNumber, kind } = parseCard(card)
    if (kind === 'swap') return gain * 3
    if (isWild) return danger ? 5 : 0
    if (!isNumber) return danger ? 6 : 2
    return comboFor(card, hand).length * 1.5
  }
  const card = options.reduce((best, option) => (score(option) > score(best) ? option : best))
  const cards = s.drawnCard ? [card] : comboFor(card, hand)
  const rest = hand.filter((other) => !cards.includes(other))
  const count = (key) => rest.filter((c) => c.startsWith(key)).length
  const color = [...COLOR_KEYS].sort((a, b) => count(b) - count(a))[0]

  const next = act(s, 'play', id, { cards, color, target: rival })
  return next.hands[id].length === 1 && Math.random() < 0.75 ? act(next, 'call', id) : next
}
