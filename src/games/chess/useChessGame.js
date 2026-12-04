// Pengendali permainan lawan komputer. Riwayat langkah (SAN) = satu-satunya sumber kebenaran;
// papan, giliran, skak, dan hasil selalu dihitung ulang dari situ lewat chess.js.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { requestJudge, requestMove } from './engineClient'
import { saveChessGame } from './setup'
import { capturedPieces, kingSquare, movesFrom, other, outcome, replay, timeoutResult } from './rules'

const AI_MIN_MS = 520 // jeda minimal supaya langkah komputer terasa natural & animasi sebelumnya selesai

/** active: false selama papan belum siap tampil; komputer menunggu supaya langkahnya terlihat. */
export function useChessGame(config, active = true) {
  const player = config.color
  const [sans, setSans] = useState(() => config.sans ?? [])
  const [lastMove, setLastMove] = useState(null) // objek verbose chess.js, untuk animasi
  const [selected, setSelected] = useState(null)
  const [promotion, setPromotion] = useState(null) // { from, to }
  const [ended, setEnded] = useState(() => config.ended ?? null) // hasil di luar papan: { result, reason }
  const [thinking, setThinking] = useState(false)
  const [drawOffer, setDrawOffer] = useState('idle') // idle | asking | declined
  const [aiError, setAiError] = useState(null)
  const startClock = config.clocks ?? { w: config.time.base * 1000, b: config.time.base * 1000 }
  const [clocks, setClocks] = useState(() => ({ w: startClock.w, b: startClock.b }))
  const clockRef = useRef({ w: startClock.w, b: startClock.b, since: null })
  const timed = config.time.base > 0

  const game = useMemo(() => replay(sans), [sans])
  const history = useMemo(() => game.history({ verbose: true }), [game])
  const status = useMemo(() => outcome(game), [game])
  const turn = game.turn()
  const result = ended ?? (status.over ? { result: status.result, reason: status.reason } : null)
  const over = Boolean(result)

  // ----- jam -----
  const elapsed = useCallback(() => {
    const c = clockRef.current
    return c.since == null ? 0 : performance.now() - c.since
  }, [])
  // jam mulai setelah langkah pertama putih
  useEffect(() => {
    const c = clockRef.current
    c.since = timed && sans.length > 0 && !over ? performance.now() : null
  }, [sans, timed, over])

  useEffect(() => {
    if (!timed || over || sans.length === 0) return
    const id = setInterval(() => {
      const c = clockRef.current
      const left = c[turn] - elapsed()
      setClocks({ ...c, [turn]: Math.max(0, left) })
      if (left <= 0) {
        c[turn] = 0
        c.since = null
        setEnded({ result: timeoutResult(game, turn), reason: 'timeout' })
        audioManager.sfx('chessEnd')
      }
    }, 100)
    return () => clearInterval(id)
  }, [timed, over, sans.length, turn, game, elapsed])

  // simpan supaya refresh tidak menghapus permainan (sisa jam disimpan saat langkah terakhir)
  useEffect(() => {
    const { sans: _s, clocks: _c, ended: _e, ...base } = config
    saveChessGame({ ...base, sans, ended, clocks: { w: clockRef.current.w, b: clockRef.current.b } })
  }, [config, sans, ended])

  // ----- melangkah -----
  const apply = useCallback((spec) => {
    const next = replay(sans)
    let move
    try {
      move = next.move(spec)
    } catch {
      return null // langkah ilegal ditolak chess.js
    }
    if (timed && sans.length > 0) {
      const c = clockRef.current
      c[move.color] = Math.max(0, c[move.color] - elapsed()) + config.time.inc * 1000
      setClocks({ w: c.w, b: c.b })
    }
    const after = outcome(next)
    audioManager.sfx(after.over ? 'chessEnd' : after.check ? 'chessCheck' : move.captured ? 'chessCapture' : 'chessMove')
    setSans((list) => [...list, move.san])
    setLastMove(move)
    setSelected(null)
    setPromotion(null)
    setDrawOffer('idle')
    return move
  }, [sans, timed, elapsed, config.time.inc])

  const yourTurn = !over && turn === player && !thinking
  const legal = useMemo(() => (selected ? movesFrom(game, selected) : []), [game, selected])

  /** Klik/ketuk petak: pilih bidak, pindah, atau batal. */
  const pressSquare = useCallback((sq) => {
    if (!yourTurn || promotion || !sq) return
    const piece = game.get(sq)
    if (selected) {
      const move = legal.find((m) => m.to === sq)
      if (move) {
        if (move.promotion) setPromotion({ from: selected, to: sq })
        else apply({ from: selected, to: sq })
        return
      }
    }
    if (piece && piece.color === player) {
      if (sq === selected) setSelected(null)
      else {
        setSelected(sq)
        audioManager.sfx('select')
      }
    } else setSelected(null)
  }, [yourTurn, promotion, game, selected, legal, player, apply])

  const choosePromotion = useCallback((type) => {
    if (!promotion) return
    if (type) apply({ ...promotion, promotion: type })
    else setPromotion(null)
  }, [promotion, apply])

  // ----- giliran komputer -----
  const latestSans = useRef(sans)
  useEffect(() => {
    latestSans.current = sans
  }, [sans])
  useEffect(() => {
    if (!active || over || turn === player) return
    let alive = true
    const fen = game.fen()
    const start = performance.now()
    const begin = setTimeout(() => setThinking(true), 0)
    requestMove(fen, config.level)
      .then((move) => new Promise((resolve) => setTimeout(() => resolve(move), Math.max(0, AI_MIN_MS - (performance.now() - start)))))
      .then((move) => {
        if (!alive) return
        setThinking(false)
        if (move) apply(move)
      })
      .catch((err) => {
        if (!alive) return
        setThinking(false)
        setAiError(err.message)
      })
    return () => {
      clearTimeout(begin)
      alive = false
      setThinking(false)
    }
    // hanya saat posisi berubah
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sans, over, turn, player, config.level, active])

  // ----- aksi lain -----
  const resign = useCallback(() => {
    if (over) return
    setEnded({ result: other(player), reason: 'resign' })
    audioManager.sfx('chessEnd')
  }, [over, player])

  /** Tawaran remis: komputer menilai posisi sungguhan; menerima bila ia tidak sedang unggul. */
  const offerDraw = useCallback(() => {
    if (over || drawOffer === 'asking' || sans.length < 2) return
    setDrawOffer('asking')
    const fen = game.fen()
    const at = sans.join()
    requestJudge(fen, other(player))
      .then((score) => {
        if (latestSans.current.join() !== at) return setDrawOffer('idle') // posisi sudah berubah
        if (score <= 30) {
          setEnded({ result: 'draw', reason: 'agreement' })
          setDrawOffer('idle')
          audioManager.sfx('chessEnd')
        } else setDrawOffer('declined')
      })
      .catch(() => setDrawOffer('idle'))
  }, [over, drawOffer, sans, game, player])

  /** Batalkan langkah: mundur sampai giliranmu lagi (langkahmu + jawaban komputer). */
  const canUndo = !thinking && !ended && sans.length > 0 && !(sans.length === 1 && player === 'b')
  const undo = useCallback(() => {
    if (!canUndo) return
    let list = [...sans]
    do list.pop()
    while (list.length && replay(list).turn() !== player)
    if (replay(list).turn() !== player) return
    setSans(list)
    setLastMove(null)
    setSelected(null)
    setPromotion(null)
    setEnded(null)
    setDrawOffer('idle')
  }, [canUndo, sans, player])

  const restart = useCallback(() => {
    clockRef.current = { w: config.time.base * 1000, b: config.time.base * 1000, since: null }
    setClocks({ w: config.time.base * 1000, b: config.time.base * 1000 })
    setSans([])
    setLastMove(null)
    setSelected(null)
    setPromotion(null)
    setEnded(null)
    setDrawOffer('idle')
    setAiError(null)
  }, [config.time.base])

  const marks = useMemo(() => {
    const last = history.at(-1)
    return {
      last: last ? [last.from, last.to] : [],
      selected,
      legal: legal.filter((m) => !m.captured).map((m) => m.to),
      captures: legal.filter((m) => m.captured).map((m) => m.to),
      check: status.check ? kingSquare(game, turn) : null,
      promo: promotion?.to ?? null,
    }
  }, [history, selected, legal, status.check, game, turn, promotion])

  return {
    game,
    sans,
    history,
    lastMove,
    turn,
    player,
    status,
    result,
    over,
    marks,
    selected,
    promotion,
    thinking,
    yourTurn,
    clocks,
    timed,
    drawOffer,
    aiError,
    captured: useMemo(() => capturedPieces(history), [history]),
    canUndo,
    pressSquare,
    choosePromotion,
    resign,
    offerDraw,
    undo,
    restart,
    loserKing: result?.reason === 'checkmate' ? kingSquare(game, other(result.result)) : null,
  }
}
