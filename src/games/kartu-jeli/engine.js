// Mesin aturan untuk mode lawan komputer (berjalan di browser, tanpa server).
// Mode online TIDAK memakai file ini: aturannya di supabase/migrations.
// Bila aturan diubah, ubah di kedua tempat.
import { isPlayable, isTwin, parseCard } from './rules'

const SUIT_KEYS = ['s', 'o', 'd', 'p']

export function shuffle(cards) {
  const result = [...cards]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function newDeck() {
  const deck = []
  for (const suit of SUIT_KEYS) {
    for (const kind of ['1', '2', '3', '4', '5', '6', '7', '8', 'tidur', 'putar', 'tambah']) {
      deck.push(`${suit}:${kind}:1`, `${suit}:${kind}:2`)
    }
  }
  for (const kind of ['pelangi', 'ciprat']) {
    for (let n = 1; n <= 4; n++) deck.push(`x:${kind}:${n}`)
  }
  return deck
}

// players: [{ id, nickname }] sesuai urutan giliran
export function newGame(players, round = 1) {
  let deck = shuffle(newDeck())
  const hands = {}
  for (const player of players) {
    hands[player.id] = deck.slice(0, 6)
    deck = deck.slice(6)
  }
  const top = deck.find((card) => parseCard(card).isNumber)
  return {
    players,
    hands,
    drawPile: deck.filter((card) => card !== top),
    discard: [top],
    suit: parseCard(top).suit,
    turn: players[(round - 1) % players.length].id,
    direction: 1,
    drawnCard: null,
    called: [],
    winner: null,
    round,
    log: `Ronde ${round} dimulai.`,
  }
}

const nameOf = (state, id) => state.players.find((p) => p.id === id).nickname

export function nextPlayer(state, from, steps = 1, direction = state.direction) {
  const total = state.players.length
  const index = state.players.findIndex((p) => p.id === from)
  return state.players[(((index + direction * steps) % total) + total) % total].id
}

// Mengubah state (salinan) di tempat.
function draw(state, id, count) {
  let card = null
  for (let i = 0; i < count; i++) {
    if (state.drawPile.length === 0) {
      if (state.discard.length <= 1) break
      state.drawPile = shuffle(state.discard.slice(0, -1))
      state.discard = state.discard.slice(-1)
    }
    card = state.drawPile.shift()
    state.hands[id].push(card)
    state.called = state.called.filter((other) => other !== id)
  }
  return card
}

const view = (state) => ({ top: state.discard.at(-1), suit: state.suit, drawnCard: state.drawnCard })

function requireTurn(state, id) {
  if (state.winner) throw new Error('Permainan sudah selesai.')
  if (state.turn !== id) throw new Error('Belum giliranmu.')
}

const actions = {
  play(state, id, { cards, suit }) {
    requireTurn(state, id)
    const [first, second] = cards
    const hand = state.hands[id]
    if (!cards.every((card) => hand.includes(card))) throw new Error('Kartu itu tidak ada di tanganmu.')
    if (cards.length > 2 || (second && !isTwin(first, second))) throw new Error('Hanya kartu angka kembar yang bisa berdua.')
    if (state.drawnCard && !cards.includes(state.drawnCard)) throw new Error('Hanya kartu yang baru diambil yang boleh dimainkan.')
    if (!isPlayable(first, { ...view(state), drawnCard: null })) throw new Error('Kartu itu tidak cocok.')
    const { kind, isWild, suit: cardSuit } = parseCard(first)
    if (isWild && !SUIT_KEYS.includes(suit)) throw new Error('Pilih rasa dulu.')

    state.hands[id] = hand.filter((card) => !cards.includes(card))
    state.discard.push(...cards)
    state.suit = isWild ? suit : cardSuit
    state.drawnCard = null
    const left = state.hands[id].length
    if (left !== 1) state.called = state.called.filter((other) => other !== id)

    if (left === 0) {
      state.winner = id
      state.turn = null
      state.log = `${nameOf(state, id)} menang!`
      return
    }

    let steps = 1
    state.log = `${nameOf(state, id)} membuang ${second ? 'sepasang kartu kembar' : 'satu kartu'}.`
    if (kind === 'tidur') {
      steps = 2
      state.log = `${nameOf(state, nextPlayer(state, id))} tertidur dan dilewati.`
    } else if (kind === 'putar') {
      state.direction = -state.direction
      if (state.players.length === 2) steps = 2
      state.log = 'Arah giliran berbalik.'
    } else if (kind === 'tambah') {
      const victim = nextPlayer(state, id)
      draw(state, victim, 2)
      steps = 2
      state.log = `${nameOf(state, victim)} mengambil 2 kartu.`
    } else if (kind === 'ciprat') {
      state.players.filter((p) => p.id !== id).forEach((p) => draw(state, p.id, 1))
      state.log = `${nameOf(state, id)} menciprat semua orang: ambil 1 kartu!`
    } else if (kind === 'pelangi') {
      state.log = `${nameOf(state, id)} mengganti rasa.`
    }
    state.turn = nextPlayer(state, id, steps)
  },

  draw(state, id) {
    requireTurn(state, id)
    if (state.drawnCard) throw new Error('Kamu sudah mengambil kartu.')
    const card = draw(state, id, 1)
    if (card) {
      state.drawnCard = card
      state.log = `${nameOf(state, id)} mengambil kartu.`
    } else {
      state.turn = nextPlayer(state, id)
      state.log = 'Tumpukan kosong, giliran dilewati.'
    }
  },

  pass(state, id) {
    requireTurn(state, id)
    if (!state.drawnCard) throw new Error('Ambil kartu dulu sebelum lewat.')
    state.drawnCard = null
    state.log = `${nameOf(state, id)} lewat.`
    state.turn = nextPlayer(state, id)
  },

  call(state, id) {
    const held = state.hands[id].length
    if (state.winner || !(held === 1 || (held === 2 && state.turn === id))) throw new Error('Belum waktunya teriak Tipis.')
    if (!state.called.includes(id)) state.called.push(id)
    state.log = `${nameOf(state, id)} teriak TIPIS!`
  },

  catch(state, id, { target }) {
    if (state.winner || target === id || state.hands[target].length !== 1 || state.called.includes(target)) {
      throw new Error('Terlambat, tidak bisa ditangkap.')
    }
    draw(state, target, 2)
    state.log = `${nameOf(state, target)} lupa teriak Tipis: ambil 2 kartu.`
  },
}

// Mengembalikan state baru; melempar Error bila langkah tidak sah.
export function act(state, type, id, args = {}) {
  const next = structuredClone(state)
  actions[type](next, id, args)
  return next
}

// Satu langkah komputer pada gilirannya.
export function botMove(state, id) {
  const hand = state.hands[id]
  const options = hand.filter((card) => isPlayable(card, view(state)))
  if (options.length === 0) return act(state, state.drawnCard ? 'pass' : 'draw', id)

  const danger = state.hands[nextPlayer(state, id)].length <= 2
  const score = (card) => {
    const { kind, isWild, isNumber } = parseCard(card)
    if (isWild) return danger && kind === 'ciprat' ? 5 : 0 // simpan kartu bebas
    if (!isNumber) return danger ? 4 : 2
    return hand.some((other) => isTwin(card, other)) ? 3 : 1
  }
  const card = options.reduce((best, option) => (score(option) > score(best) ? option : best))
  const twin = hand.find((other) => isTwin(card, other))
  const cards = twin ? [card, twin] : [card]

  const rest = hand.filter((other) => !cards.includes(other))
  const suit = [...SUIT_KEYS].sort(
    (a, b) => rest.filter((c) => c.startsWith(b)).length - rest.filter((c) => c.startsWith(a)).length,
  )[0]

  const next = act(state, 'play', id, { cards, suit })
  // kadang lupa teriak, supaya bisa ditangkap
  return next.hands[id].length === 1 && Math.random() < 0.75 ? act(next, 'call', id) : next
}
