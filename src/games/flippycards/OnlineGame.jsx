// FlippyCards online: server sumber kebenaran; di sini hanya tampilan dan pengiriman aksi.
import { useCallback, useEffect, useRef } from 'react'
import { audioManager } from '@/audio/audioManager'
import Board from './Board'
import { GameWindow } from './GameWindow'

const noop = () => {}
const COMMANDS = {
  play: ({ cards, color, target }) => ['play_cards', { p_cards: cards, p_color: color ?? null, p_target: target ?? null }],
  draw: () => ['draw_card', {}],
  pass: () => ['pass_turn', {}],
  call: () => ['call_flip', {}],
  catch: ({ target }) => ['catch_flip', { p_target: target }],
  restart: () => ['start_game', {}],
}

// waktu server diubah ke jam perangkat ini
const toLocal = (snapshot) =>
  snapshot.game.deadline ? snapshot.receivedAt + (Date.parse(snapshot.game.deadline) - Date.parse(snapshot.serverNow)) : null

function toBoard(snapshot) {
  const { you, room, game } = snapshot
  const players = snapshot.players
    .filter((p) => p.cardCount != null)
    .map((p) => ({ id: p.id, nickname: p.nickname, variant: p.look, cardCount: p.cardCount, called: p.called, online: p.online }))
  const isHost = room.hostId === you
  return {
    you,
    arena: room.arena,
    players,
    canCall: snapshot.canCall,
    stats: { turns: game.turns, thrown: game.thrown },
    turnSeconds: room.turnSeconds,
    result: {
      againLabel: isHost ? 'Main lagi' : 'Menunggu host',
      againDisabled: !isHost || snapshot.players.length < 2,
      exitLabel: isHost ? 'Kembali ke lobby' : 'Keluar room',
    },
    game: { ...game, deadline: toLocal(snapshot), swap: game.swap ?? undefined },
  }
}

export default function OnlineGame({ snapshot, run, onLeave }) {
  const sending = useRef(false)
  const board = toBoard(snapshot)
  const isHost = snapshot.room.hostId === snapshot.you
  const { deadline, turn } = board.game

  const send = useCallback(
    (name, args = {}) => {
      if (sending.current) return true // cegah aksi ganda selagi menunggu server
      sending.current = true
      const [fn, params] = COMMANDS[name](args)
      run(fn, params).then((success) => {
        sending.current = false
        if (!success) audioManager.sfx('error')
      })
      return true
    },
    [run],
  )

  // waktu habis: pemilik giliran melapor lebih dulu, pemain lain sebagai cadangan
  useEffect(() => {
    if (!deadline) return
    const grace = turn === snapshot.you ? 350 : 1600 + Math.random() * 1200
    const timer = setTimeout(() => run('timeout_turn'), Math.max(0, deadline - Date.now()) + grace)
    return () => clearTimeout(timer)
  }, [deadline, turn, run, snapshot.you])

  return (
    <GameWindow onClose={onLeave} closeTitle="Keluar dari permainan?" closeText="Kartumu dikembalikan ke tumpukan dan kamu keluar dari room." closeLabel="Keluar">
      <Board
        arenaWait={3000}
        key={board.game.round}
        snapshot={board}
        run={send}
        resume={board.game.turns > 0 || Boolean(board.game.winner)}
        onExit={isHost ? () => run('back_to_lobby') : onLeave}
        onOpened={noop}
        onBusy={noop}
      />
    </GameWindow>
  )
}
