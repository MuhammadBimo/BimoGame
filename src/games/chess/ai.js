// Lawan komputer: negamax + alpha-beta + quiescence + iterative deepening, nilai bahan + tabel posisi.
// Dijalankan di Web Worker (ai.worker.js) supaya papan tetap mulus saat komputer berpikir.
// Untuk kecepatan memakai fungsi internal chess.js 1.4 (_moves/_makeMove/_undoMove, ~15x lebih cepat dari
// moves({verbose})). Bila internal itu tidak ada (versi lain), otomatis pindah ke API publik.
import { Chess } from 'chess.js'
import { LEVELS } from './levels'

export { LEVELS }


const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
const MATE = 100000
// Tabel posisi dari sudut putih, indeks 0 = a8 (Simplified Evaluation Function, T. Michniewski).
const PST = {
  p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
  kEnd: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
}

const SQ = (i) => 'abcdefgh'[i & 15] + (8 - (i >> 4))

/** Akses papan & langkah, cepat bila internal chess.js tersedia. */
function ops(game) {
  if (typeof game._moves === 'function' && typeof game._makeMove === 'function' && Array.isArray(game._board)) {
    return {
      gen: (capturesOnly) => {
        const all = game._moves({ legal: true })
        return capturesOnly ? all.filter((m) => m.captured || m.promotion) : all
      },
      make: (m) => game._makeMove(m),
      undo: () => game._undoMove(),
      squares: () => {
        const out = []
        for (let i = 0; i < 128; i++) {
          if (i & 0x88) { i += 7; continue }
          const p = game._board[i]
          if (p) out.push([p, (i >> 4) * 8 + (i & 15)])
        }
        return out
      },
      key: (m) => `${m.from}-${m.to}-${m.promotion ?? ''}`,
      out: (m) => ({ from: SQ(m.from), to: SQ(m.to), promotion: m.promotion }),
    }
  }
  return {
    gen: (capturesOnly) => {
      const all = game.moves({ verbose: true })
      return capturesOnly ? all.filter((m) => m.captured || m.promotion) : all
    },
    make: (m) => game.move(m),
    undo: () => game.undo(),
    squares: () => game.board().flat().map((p, i) => p && [p, i]).filter(Boolean),
    key: (m) => `${m.from}-${m.to}-${m.promotion ?? ''}`,
    out: (m) => ({ from: m.from, to: m.to, promotion: m.promotion }),
  }
}

/** Nilai posisi dari sudut pihak yang sedang jalan (centipawn). */
function evaluate(game, o) {
  const list = o.squares()
  let heavy = 0
  for (const [p] of list) if (p.type !== 'k' && p.type !== 'p') heavy += VAL[p.type]
  const endgame = heavy <= 1300
  let score = 0
  for (const [p, idx] of list) {
    const at = p.color === 'w' ? idx : (7 - (idx >> 3)) * 8 + (idx & 7)
    const table = p.type === 'k' && endgame ? PST.kEnd : PST[p.type]
    const v = VAL[p.type] + table[at]
    score += p.color === 'w' ? v : -v
  }
  return game.turn() === 'w' ? score : -score
}

// MVV-LVA: makan bidak mahal dengan bidak murah dulu
const orderScore = (m) => (m.captured ? VAL[m.captured] * 10 - VAL[m.piece] : 0) + (m.promotion ? VAL[m.promotion] * 10 : 0)

class Timeout extends Error {}

/**
 * Pilih langkah komputer. fen: posisi; level: 1-4. Mengembalikan { from, to, promotion, score, depth } atau null.
 * random: fungsi acak (bisa diganti saat tes).
 */
export function chooseMove(fen, levelId = 2, { random = Math.random, now = () => performance.now() } = {}) {
  const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[1]
  const game = new Chess(fen)
  const o = ops(game)
  const deadline = now() + level.ms
  let nodes = 0

  const quiesce = (alpha, beta, qdepth) => {
    const stand = evaluate(game, o)
    if (stand >= beta) return beta
    if (stand > alpha) alpha = stand
    if (qdepth === 0) return alpha
    const moves = o.gen(true).sort((a, b) => orderScore(b) - orderScore(a))
    for (const m of moves) {
      o.make(m)
      const score = -quiesce(-beta, -alpha, qdepth - 1)
      o.undo()
      if (score >= beta) return beta
      if (score > alpha) alpha = score
    }
    return alpha
  }

  const search = (depth, alpha, beta, ply) => {
    if ((++nodes & 1023) === 0 && now() > deadline) throw new Timeout()
    const moves = o.gen(false)
    if (moves.length === 0) return game.isCheck() ? -MATE + ply : 0
    if (depth === 0) return level.quiet ? quiesce(alpha, beta, 6) : evaluate(game, o)
    moves.sort((a, b) => orderScore(b) - orderScore(a))
    for (const m of moves) {
      o.make(m)
      const score = -search(depth - 1, -beta, -alpha, ply + 1)
      o.undo()
      if (score >= beta) return beta
      if (score > alpha) alpha = score
    }
    return alpha
  }

  let root = o.gen(false)
  if (root.length === 0) return null
  // Pemula kadang asal jalan: tetap langkah legal, hanya tidak dihitung
  if (level.blunder && random() < level.blunder) {
    const m = root[Math.floor(random() * root.length)]
    return { ...o.out(m), score: 0, depth: 0 }
  }

  let scored = root.map((m) => ({ m, score: orderScore(m) }))
  let reached = 0
  for (let depth = 1; depth <= level.depth; depth++) {
    try {
      const next = []
      let alpha = -Infinity
      for (const { m } of scored) {
        o.make(m)
        // jendela penuh per langkah akar supaya nilai tiap langkah bisa dibandingkan (untuk variasi)
        const score = -search(depth - 1, -Infinity, -alpha + (level.noise || 0) + 1, 1)
        o.undo()
        next.push({ m, score })
        if (score > alpha) alpha = score
      }
      next.sort((a, b) => b.score - a.score)
      scored = next
      reached = depth
      if (scored[0].score > MATE - 100) break // skakmat sudah ketemu
    } catch (err) {
      if (!(err instanceof Timeout)) throw err
      // kedalaman ini belum selesai: kembalikan papan ke posisi akar dan pakai hasil kedalaman sebelumnya
      game.load(fen)
      break
    }
  }
  root = scored

  // variasi: pilih acak di antara langkah yang nilainya dekat dengan yang terbaik
  const best = root[0].score
  const near = root.filter((r) => best - r.score <= level.noise)
  const pick = near[Math.floor(random() * near.length)] ?? root[0]
  return { ...o.out(pick.m), score: pick.score, depth: reached }
}

/** Nilai posisi (centipawn) dari sudut `color`, pencarian dangkal. Dipakai untuk menjawab tawaran remis. */
export function judge(fen, color) {
  const game = new Chess(fen)
  const o = ops(game)
  const result = chooseMove(fen, 3, { random: () => 0 })
  const fromMover = result ? result.score : evaluate(game, o)
  return game.turn() === color ? fromMover : -fromMover
}
