// Pengendali Chess online. Server (fungsi chess_* di Supabase) memegang posisi, giliran, jam, dan hasil;
// klien hanya menampilkan dan mengirim langkah. Langkah sendiri tampil seketika (optimistis) lalu
// dicocokkan dengan jawaban server; bila ditolak, papan kembali ke posisi server.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { rpc } from '@/lib/rooms'
import { supabase } from '@/lib/supabase/client'
import { capturedPieces, kingSquare, movesFrom, other, outcome, replayUci } from './rules'
import { timeById } from './setup'

const POLL_LIVE_MS = 10_000 // sekaligus heartbeat "online"
const POLL_FALLBACK_MS = 2_000 // bila Realtime tidak tersambung

export function useOnlineChess(code) {
  const [snapshot, setSnapshot] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState(false)
  const [pending, setPending] = useState(null) // { uci, ply } langkah sendiri yang belum dikonfirmasi
  const [selected, setSelected] = useState(null)
  const [promotion, setPromotion] = useState(null)
  const [now, setNow] = useState(() => Date.now())
  const latest = useRef(0)

  const refresh = useCallback(async () => {
    const request = ++latest.current
    try {
      const data = await rpc('chess_get', { p_code: code })
      if (request !== latest.current) return // jawaban lama, abaikan
      // selisih jam perangkat vs server, supaya jam catur sama di kedua layar
      setSnapshot({ ...data, offset: data.serverNow ? Date.parse(data.serverNow) - Date.now() : 0 })
      setLoadError('')
    } catch (error) {
      if (request === latest.current) setLoadError(error.message)
    }
  }, [code])

  useEffect(() => {
    queueMicrotask(refresh)
    const onWake = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onWake)
    window.addEventListener('online', onWake)
    return () => {
      document.removeEventListener('visibilitychange', onWake)
      window.removeEventListener('online', onWake)
    }
  }, [refresh])

  useEffect(() => {
    const timer = setInterval(refresh, live ? POLL_LIVE_MS : POLL_FALLBACK_MS)
    return () => clearInterval(timer)
  }, [refresh, live])

  const roomId = snapshot?.room?.id
  useEffect(() => {
    if (!supabase || !roomId) return undefined
    const channel = supabase
      .channel(`chess:${roomId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` }, refresh)
      .subscribe((status) => {
        setLive(status === 'SUBSCRIBED')
        if (status === 'SUBSCRIBED') refresh()
      })
    return () => {
      supabase.removeChannel(channel)
    }
  }, [roomId, refresh])

  const run = useCallback(async (name, args = {}) => {
    setBusy(true)
    setActionError('')
    try {
      return await rpc(name, { p_code: code, ...args })
    } catch (error) {
      setActionError(error.message)
      return null
    } finally {
      await refresh()
      setBusy(false)
    }
  }, [code, refresh])

  // ----- posisi -----
  const g = snapshot?.game
  const status = snapshot?.room?.status ?? 'lobby'
  const you = snapshot?.you
  const player = g ? (g.white === you ? 'w' : g.black === you ? 'b' : null) : null
  const serverMoves = useMemo(() => g?.moves ?? [], [g?.moves])
  const moves = useMemo(
    () => (pending && pending.ply === serverMoves.length ? [...serverMoves, pending.uci] : serverMoves),
    [serverMoves, pending],
  )
  const movesKey = moves.join(' ')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const game = useMemo(() => replayUci(moves), [movesKey])
  const history = useMemo(() => game.history({ verbose: true }), [game])
  const sans = useMemo(() => history.map((m) => m.san), [history])
  const lastMove = history.at(-1) ?? null
  const board = useMemo(() => outcome(game), [game])
  const turn = game.turn()
  const playing = status === 'playing'
  const result = g?.result ? { result: g.result, reason: g.reason } : null
  const over = status === 'finished' && Boolean(result)

  // langkah sendiri sudah tercatat di server (atau posisi berubah): lepas yang optimistis
  useEffect(() => {
    if (pending && serverMoves.length > pending.ply) queueMicrotask(() => setPending(null))
  }, [serverMoves.length, pending])

  // bunyi untuk langkah lawan yang baru datang
  const heard = useRef(null)
  useEffect(() => {
    const prev = heard.current
    heard.current = { key: movesKey, round: g?.round }
    if (!prev || prev.round !== g?.round || movesKey.length <= prev.key.length || !lastMove) return
    if (lastMove.color === player) return // langkah sendiri sudah berbunyi saat ditekan
    audioManager.sfx(board.over ? 'chessEnd' : board.check ? 'chessCheck' : lastMove.captured ? 'chessCapture' : 'chessMove')
  }, [movesKey, g?.round, lastMove, player, board])

  // bunyi akhir permainan non-papan (menyerah, waktu habis, remis)
  const endKey = result ? `${g?.round}:${result.reason}` : ''
  const endHeard = useRef(endKey)
  useEffect(() => {
    if (endKey && endKey !== endHeard.current && result?.reason !== 'checkmate') audioManager.sfx('chessEnd')
    endHeard.current = endKey
  }, [endKey, result?.reason])

  // ----- jam (dihitung dari jam server) -----
  const timed = g ? timeById(g.time).base > 0 : false
  const running = playing && timed && g?.turnStarted
  useEffect(() => {
    if (!running) return undefined
    const id = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(id)
  }, [running])
  const clocks = useMemo(() => {
    if (!g) return { w: 0, b: 0 }
    const c = { w: g.whiteMs, b: g.blackMs }
    if (running) {
      const spent = now + (snapshot?.offset ?? 0) - Date.parse(g.turnStarted)
      c[g.turn] = Math.max(0, c[g.turn] - spent)
    }
    return c
  }, [g, running, now, snapshot?.offset])

  // jam menunjukkan 0: minta server memeriksa (server yang memutuskan)
  const claimed = useRef('')
  const flagged = running && clocks[g.turn] <= 0
  useEffect(() => {
    if (!flagged) return
    const key = `${g.round}:${g.moves.length}`
    if (claimed.current === key) return
    claimed.current = key
    rpc('chess_claim_timeout', { p_code: code }).catch(() => {}).finally(refresh)
  }, [flagged, g, code, refresh])

  // ----- melangkah -----
  const yourTurn = playing && !over && player === turn && !pending && !busy
  const legal = useMemo(() => (selected && yourTurn ? movesFrom(game, selected) : []), [game, selected, yourTurn])

  const send = useCallback(async (spec) => {
    let move
    try {
      move = replayUci(serverMoves).move(spec)
    } catch {
      return
    }
    const uci = move.from + move.to + (move.promotion ?? '')
    const ply = serverMoves.length
    const after = outcome(replayUci([...serverMoves, uci]))
    audioManager.sfx(after.over ? 'chessEnd' : after.check ? 'chessCheck' : move.captured ? 'chessCapture' : 'chessMove')
    setPending({ uci, ply })
    setSelected(null)
    setPromotion(null)
    setActionError('')
    try {
      const res = await rpc('chess_move', { p_code: code, p_move: uci, p_ply: ply })
      if (res === 'timeout') setActionError('Waktumu sudah habis sebelum langkah itu sampai di server.')
    } catch (error) {
      setPending(null)
      setActionError(error.message)
    }
    refresh()
  }, [serverMoves, code, refresh])

  const pressSquare = useCallback((sq) => {
    if (!yourTurn || promotion || !sq) return
    const piece = game.get(sq)
    if (selected) {
      const move = legal.find((m) => m.to === sq)
      if (move) {
        if (move.promotion) setPromotion({ from: selected, to: sq })
        else send({ from: selected, to: sq })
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
  }, [yourTurn, promotion, game, selected, legal, player, send])

  const choosePromotion = useCallback((type) => {
    if (!promotion) return
    if (type) send({ ...promotion, promotion: type })
    else setPromotion(null)
  }, [promotion, send])

  const marks = useMemo(() => ({
    last: lastMove ? [lastMove.from, lastMove.to] : [],
    selected: yourTurn ? selected : null,
    legal: legal.filter((m) => !m.captured).map((m) => m.to),
    captures: legal.filter((m) => m.captured).map((m) => m.to),
    check: board.check ? kingSquare(game, turn) : null,
    promo: promotion?.to ?? null,
  }), [lastMove, yourTurn, selected, legal, board.check, game, turn, promotion])

  return {
    snapshot,
    loadError,
    actionError,
    busy,
    live,
    status,
    you,
    player,
    game,
    sans,
    lastMove,
    turn,
    board,
    result,
    over,
    playing,
    timed,
    clocks,
    marks,
    promotion,
    yourTurn,
    pending: Boolean(pending),
    captured: useMemo(() => capturedPieces(history), [history]),
    loserKing: result?.reason === 'checkmate' ? kingSquare(game, other(result.result)) : null,
    pressSquare,
    choosePromotion,
    run,
    refresh,
  }
}
