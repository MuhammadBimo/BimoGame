// Hanya petunjuk tampilan. Keputusan akhir selalu di server (SQL).
export const SUITS = {
  s: { name: 'Sakura', hex: '#f0447c' },
  o: { name: 'Ombak', hex: '#3f63f0' },
  d: { name: 'Daun', hex: '#2a9a4a' },
  p: { name: 'Prem', hex: '#8e3fc0' },
}

export const KIND_NAMES = {
  tidur: 'Tidur',
  putar: 'Putar',
  tambah: 'Tambah 2',
  pelangi: 'Pelangi',
  ciprat: 'Ciprat',
}

export function parseCard(code) {
  const [suit, kind] = code.split(':')
  return { code, suit, kind, isNumber: /^[1-8]$/.test(kind), isWild: suit === 'x' }
}

export function cardLabel(code) {
  const { suit, kind, isWild, isNumber } = parseCard(code)
  if (isWild) return KIND_NAMES[kind]
  return `${isNumber ? kind : KIND_NAMES[kind]} ${SUITS[suit].name}`
}

export function isPlayable(code, game) {
  if (game.drawnCard && game.drawnCard !== code) return false
  const card = parseCard(code)
  const top = parseCard(game.top)
  return card.isWild || card.suit === game.suit || (!top.isWild && card.kind === top.kind)
}

export function isTwin(a, b) {
  const first = parseCard(a)
  const second = parseCard(b)
  return a !== b && first.isNumber && first.suit === second.suit && first.kind === second.kind
}

// Urutkan tangan: per rasa lalu jenis.
export const sortHand = (hand) =>
  [...hand].sort((a, b) => 'sodpx'.indexOf(a[0]) - 'sodpx'.indexOf(b[0]) || a.localeCompare(b))

// Sudut acak tetapi tetap untuk kartu yang sama.
export const tiltOf = (code) => ([...code].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0), 7) % 37) - 18
