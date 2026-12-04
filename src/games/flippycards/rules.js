// Aturan SEMENTARA FlippyCards (usulan, belum disepakati final).
export const COLORS = {
  r: { name: 'Merah', main: '#f4746b', deep: '#c8453f' },
  y: { name: 'Kuning', main: '#f7c444', deep: '#b9860b' },
  g: { name: 'Hijau', main: '#86b861', deep: '#537f30' },
  b: { name: 'Biru', main: '#58ace4', deep: '#2b73ac' },
}
export const KINDS = { skip: 'Skip', reverse: 'Reverse', draw2: 'Draw Two', shift: 'Color Shift', burst: 'Color Burst', swap: 'Jelly Swap' }
export const HAND_SIZE = 7
export const TURN_CHOICES = [15, 30, 45, 60]

// ---- MODE TES AKTIF (hanya lawan komputer). Normal: JELLY_SWAP_COPIES = 2, JELLY_SWAP_STARTER = false.
// ---- Mode online selalu memakai angka normal (lihat migration).
// ---- Jelly Swap: kartu langka. Untuk uji coba, naikkan jumlahnya atau
// set JELLY_SWAP_STARTER = true supaya kamu selalu mendapat 1 di kartu awal.
export const JELLY_SWAP_COPIES = 8
export const JELLY_SWAP_STARTER = true

export function parseCard(code) {
  const [color, kind] = code.split(':')
  return { code, color, kind, isNumber: /^[0-9]$/.test(kind), isWild: color === 'x' }
}

export function cardLabel(code) {
  const { color, kind, isNumber, isWild } = parseCard(code)
  return isWild ? KINDS[kind] : `${isNumber ? kind : KINDS[kind]} ${COLORS[color].name}`
}

export function isPlayable(code, game) {
  if (game.drawnCard && game.drawnCard !== code) return false
  const card = parseCard(code)
  const top = parseCard(game.top)
  return card.isWild || card.color === game.color || (!top.isWild && card.kind === top.kind)
}

// Combo: semua kartu angka yang sama dengan `code`; `code` di akhir (jadi kartu teratas).
export function comboFor(code, hand) {
  const card = parseCard(code)
  if (!card.isNumber) return [code]
  return [...hand.filter((other) => other !== code && parseCard(other).kind === card.kind), code]
}

export const sortHand = (hand) => [...hand].sort((a, b) => 'rygbx'.indexOf(a[0]) - 'rygbx'.indexOf(b[0]) || a.localeCompare(b))

export const tiltOf = (code) => ([...code].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0), 7) % 33) - 16
