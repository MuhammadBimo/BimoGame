// Aturan catur: semua validasi lewat chess.js (langkah legal, skak, skakmat, pat, rokade, en passant,
// promosi, remis). File ini tidak tahu apa-apa soal tampilan.
import { Chess } from 'chess.js'

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
export { COLOR_NAMES, PIECE_NAMES } from './names'
export const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
export const PROMOTIONS = ['q', 'r', 'b', 'n']

export const other = (color) => (color === 'w' ? 'b' : 'w')

/** Main ulang semua langkah (SAN) dari posisi awal. Riwayat jadi satu-satunya sumber kebenaran. */
export function replay(sans) {
  const game = new Chess()
  for (const san of sans) game.move(san)
  return game
}

/** Main ulang langkah UCI (e2e4, e7e8q) dari server room online. */
export function replayUci(list) {
  const game = new Chess()
  for (const m of list) game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
  return game
}

/** Langkah legal dari satu petak, sudah dikelompokkan per petak tujuan. */
export function movesFrom(game, square) {
  const moves = game.moves({ square, verbose: true })
  const byTarget = new Map()
  for (const m of moves) if (!byTarget.has(m.to)) byTarget.set(m.to, m)
  return [...byTarget.values()]
}

export function kingSquare(game, color) {
  return game.findPiece({ type: 'k', color })[0] ?? null
}

/**
 * Keadaan permainan: { over, result: 'w'|'b'|'draw'|null, reason, check }.
 * reason: checkmate | stalemate | repetition | insufficient | fifty | timeout | resign | agreement
 */
export function outcome(game) {
  const check = game.isCheck()
  const turn = game.turn()
  if (game.isCheckmate()) return { over: true, result: other(turn), reason: 'checkmate', check }
  if (game.isStalemate()) return { over: true, result: 'draw', reason: 'stalemate', check }
  if (game.isInsufficientMaterial()) return { over: true, result: 'draw', reason: 'insufficient', check }
  if (game.isThreefoldRepetition()) return { over: true, result: 'draw', reason: 'repetition', check }
  if (game.isDrawByFiftyMoves()) return { over: true, result: 'draw', reason: 'fifty', check }
  return { over: false, result: null, reason: null, check }
}

/** Waktu habis: kalah, kecuali lawan tidak punya bahan untuk skakmat (aturan FIDE 6.9). */
export function timeoutResult(game, flagged) {
  const winner = other(flagged)
  const left = game.board().flat().filter((p) => p && p.color === winner && p.type !== 'k')
  const cannotMate = left.length === 0 || (left.length === 1 && (left[0].type === 'n' || left[0].type === 'b'))
  return cannotMate ? 'draw' : winner
}

export const REASONS = {
  checkmate: 'Skakmat',
  stalemate: 'Pat: tidak ada langkah legal, raja tidak diskak',
  insufficient: 'Bahan tidak cukup untuk skakmat',
  repetition: 'Posisi yang sama terulang tiga kali',
  fifty: 'Aturan 50 langkah',
  timeout: 'Waktu habis',
  resign: 'Menyerah',
  agreement: 'Sepakat remis',
  abandon: 'Lawan keluar atau terputus',
}

/** Bidak yang sudah dimakan, per warna pemilik bidak, urut dari nilai terbesar. */
export function capturedPieces(history) {
  const lost = { w: [], b: [] }
  for (const m of history) if (m.captured) lost[other(m.color)].push(m.captured)
  const order = (a, b) => VALUES[b] - VALUES[a]
  return { w: lost.w.sort(order), b: lost.b.sort(order) }
}

export const materialOf = (pieces) => pieces.reduce((sum, p) => sum + VALUES[p], 0)

/** Nama pembukaan sederhana dari beberapa langkah pertama (hanya yang umum; selain itu kosong). */
const OPENINGS = [
  ['e4 e5 Nf3 Nc6 Bc4', 'Italian Game'],
  ['e4 e5 Nf3 Nc6 Bb5', 'Ruy Lopez'],
  ['e4 e5 Nf3 Nc6 d4', 'Scotch Game'],
  ['e4 e5 Nf3 Nf6', 'Petrov Defense'],
  ['e4 e5 f4', "King's Gambit"],
  ['e4 c5', 'Sicilian Defense'],
  ['e4 e6', 'French Defense'],
  ['e4 c6', 'Caro-Kann Defense'],
  ['e4 d5', 'Scandinavian Defense'],
  ['e4 e5', 'Open Game'],
  ['d4 d5 c4', "Queen's Gambit"],
  ['d4 Nf6 c4 g6', "King's Indian Defense"],
  ['d4 d5', 'Closed Game'],
  ['d4 Nf6', 'Indian Defense'],
  ['c4', 'English Opening'],
  ['Nf3', 'Réti Opening'],
]
export function openingName(sans) {
  const line = sans.slice(0, 8).join(' ')
  return OPENINGS.find(([moves]) => line === moves || line.startsWith(`${moves} `))?.[1] ?? null
}

/** Pasangan langkah untuk tabel riwayat: [{ no, w, b }]. */
export function movePairs(sans) {
  const rows = []
  sans.forEach((san, i) => {
    if (i % 2 === 0) rows.push({ no: i / 2 + 1, w: san, b: null })
    else rows.at(-1).b = san
  })
  return rows
}
