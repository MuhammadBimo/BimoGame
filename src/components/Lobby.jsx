import { Bot, Check, Copy, Crown, LogOut, Play, UserX, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/art/Avatar'
import { LOOKS } from '@/components/art/looks'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ArenaPicker } from '@/games/flippycards/ArenaPicker'
import { TURN_CHOICES } from '@/games/flippycards/rules'

function useCopy() {
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2200)
    return () => clearTimeout(timer)
  }, [message])
  const copy = async (text, done) => {
    try {
      await navigator.clipboard.writeText(text)
      setMessage(done)
    } catch {
      setMessage('Tidak bisa menyalin otomatis. Salin manual dari layar.')
    }
  }
  return [message, copy]
}

export function Lobby({ snapshot, game, run, busy, onLeave }) {
  const { room, players, you } = snapshot
  const [message, copy] = useCopy()
  const [confirm, setConfirm] = useState(null) // { type: 'leave' } | { type: 'kick', player }
  const me = players.find((p) => p.id === you)
  const isHost = room.hostId === you
  const guests = players.filter((p) => p.id !== room.hostId)
  const readyCount = guests.filter((p) => p.ready).length
  const emptySeats = Math.max(0, room.maxPlayers - players.length)
  const rematch = room.status === 'finished'
  const enough = players.length >= game.minPlayers
  const everyoneReady = rematch || guests.every((p) => p.ready)
  const taken = new Set(players.filter((p) => p.id !== you).map((p) => p.look))

  const proceed = () => {
    const action = confirm
    setConfirm(null)
    if (action.type === 'leave') onLeave()
    else run('kick_player', { p_target: action.player.id })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr] lg:items-start">
      <section aria-labelledby="kode" className="flex flex-col items-center gap-3 rounded-jelly border-[3px] border-plum-800 bg-peri-100 p-6 text-center shadow-lip">
        <h2 id="kode" className="text-base">Kode room {game.name}</h2>
        <p data-testid="room-code" className="font-heading text-4xl font-extrabold tracking-[0.18em]">{room.code}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button size="sm" variant="cream" icon={Copy} onClick={() => copy(room.code, 'Kode tersalin')}>Salin kode</Button>
          <Button size="sm" variant="cream" icon={Copy} onClick={() => copy(`${location.origin}/room/${room.code}`, 'Tautan tersalin')}>Salin tautan</Button>
        </div>
        <p role="status" className="min-h-6 font-extrabold">{message}</p>
      </section>

      <section aria-labelledby="pemain" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="pemain" className="text-2xl">Pemain {players.length}/{room.maxPlayers}</h2>
          <p className="font-extrabold">{guests.length ? `${readyCount}/${guests.length} siap` : 'Menunggu teman'}</p>
        </div>

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {players.map((player) => {
            const host = player.id === room.hostId
            return (
              <li key={player.id} className={`page-enter relative flex min-w-0 flex-col items-center gap-1 rounded-3xl border-[3px] border-plum-800 p-3 ${host || player.ready ? 'bg-matcha-100' : 'bg-cream-50'}`}>
                <Avatar name={player.nickname} variant={player.look} className={`size-14 ${player.online ? '' : 'opacity-40 grayscale'}`} />
                <p className="w-full truncate text-center font-extrabold" title={player.nickname}>{player.nickname}</p>
                <p className="flex items-center gap-1 text-xs font-extrabold">
                  {!player.online ? <><WifiOff className="size-3.5" aria-hidden="true" />Terputus</>
                    : host ? <><Crown className="size-3.5" aria-hidden="true" />Host</>
                    : player.ready ? <><Check className="size-3.5" aria-hidden="true" />Siap</> : 'Belum siap'}
                </p>
                {player.id === you && <span className="absolute -top-2.5 left-3 rounded-full bg-sakura-300 px-2 text-xs font-extrabold">Kamu</span>}
                {isHost && player.id !== you && (
                  <button type="button" disabled={busy} onClick={() => setConfirm({ type: 'kick', player })} aria-label={`Keluarkan ${player.nickname}`} className="press absolute right-1 top-1 grid size-9 place-items-center rounded-full hover:bg-sakura-100">
                    <UserX className="size-4" aria-hidden="true" />
                  </button>
                )}
              </li>
            )
          })}
          {Array.from({ length: emptySeats }, (_, i) => (
            <li key={`empty-${i}`} aria-hidden="true" className="grid min-h-32 place-items-center rounded-3xl border-[3px] border-dashed border-cream-200 text-sm font-extrabold text-plum-500 max-sm:min-h-16 max-sm:[&:nth-last-child(n+3)]:hidden">
              Kursi kosong
            </li>
          ))}
        </ul>

        <fieldset className="rounded-3xl border-2 border-dashed border-plum-500 p-3">
          <legend className="px-2 font-extrabold">Karakter jelly-mu: {LOOKS[me.look]?.name} ({LOOKS[me.look]?.trait})</legend>
          <div className="grid grid-cols-5 gap-1 sm:grid-cols-10">
            {LOOKS.map((look, i) => (
              <button key={look.name} type="button" disabled={busy || taken.has(i)} aria-pressed={me.look === i} aria-label={`Karakter ${look.name}`} onClick={() => run('set_look', { p_look: i })} className={`press rounded-2xl p-0.5 disabled:cursor-not-allowed disabled:opacity-25 ${me.look === i ? 'bg-sakura-300' : ''}`}>
                <Avatar name={look.name} variant={i} className="mx-auto size-12" />
              </button>
            ))}
          </div>
        </fieldset>

        <section aria-label="Arena" className="rounded-3xl border-2 border-dashed border-plum-500 p-3">
          {room.arena === undefined ? (
            <p className="font-extrabold">Pilihan arena aktif setelah migration 20261205000000_arena_pilihan.sql dijalankan.</p>
          ) : (
            <>
              <p className="mb-2 font-extrabold">Arena{isHost ? '' : ' (dipilih host)'}</p>
              <ArenaPicker value={room.arena} rollKey={room.arenaRoll ?? 0} disabled={!isHost || busy} compact onChange={(arena) => run('set_arena', { p_arena: arena })} onRandom={() => run('set_arena', { p_arena: 'random' })} />
            </>
          )}
        </section>

        <fieldset className="flex flex-wrap items-center justify-center gap-2">
          <legend className="mx-auto mb-2 font-extrabold">Waktu tiap giliran{isHost ? '' : ' (diatur host)'}</legend>
          {TURN_CHOICES.map((seconds) => (
            <button key={seconds} type="button" disabled={!isHost || busy} aria-pressed={room.turnSeconds === seconds} onClick={() => run('set_turn_seconds', { p_seconds: seconds })} className={`press min-h-11 rounded-full border-[3px] border-plum-800 px-4 font-heading font-bold text-sm disabled:cursor-default ${room.turnSeconds === seconds ? 'bg-sakura-300' : 'bg-cream-50'}`}>
              {seconds} dtk
            </button>
          ))}
        </fieldset>

        <div className="flex flex-col items-center gap-3 pt-2">
          {isHost ? (
            <>
              <Button size="lg" variant="matcha" icon={Play} disabled={busy || !enough || !everyoneReady} onClick={() => run('start_game')}>
                {rematch ? 'Main lagi' : 'Mulai permainan'}
              </Button>
              <p className="text-center text-sm font-extrabold">{!enough ? 'Butuh minimal 2 pemain.' : !everyoneReady ? 'Menunggu semua pemain siap.' : 'Semua siap!'}</p>
            </>
          ) : (
            <Button size="lg" variant={me.ready ? 'cream' : 'matcha'} icon={Check} disabled={busy} aria-pressed={me.ready} onClick={() => run('set_ready', { p_ready: !me.ready })}>
              {me.ready ? 'Batal siap' : 'Saya siap'}
            </Button>
          )}
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link to="/flippycards/cara-main" target="_blank" className="inline-flex min-h-11 items-center font-extrabold underline">Cara main</Link>
            <Link to="/flippycards" className="inline-flex min-h-11 items-center gap-2 font-extrabold underline"><Bot className="size-4" aria-hidden="true" />Lawan komputer</Link>
            <button type="button" disabled={busy} onClick={() => setConfirm({ type: 'leave' })} className="press inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-extrabold hover:bg-sakura-100">
              <LogOut className="size-4" aria-hidden="true" />Keluar room
            </button>
          </div>
        </div>
      </section>

      <Modal open={Boolean(confirm)} title={confirm?.type === 'kick' ? `Keluarkan ${confirm.player.nickname}?` : 'Keluar dari room?'} onClose={() => setConfirm(null)}>
        <p className="mt-2">{confirm?.type === 'kick' ? 'Pemain ini masih bisa bergabung lagi dengan kode.' : isHost ? 'Peran host berpindah ke pemain lain.' : 'Kamu bisa bergabung lagi dengan kode yang sama.'}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <Button size="sm" variant="cream" onClick={() => setConfirm(null)}>Batal</Button>
          <Button size="sm" onClick={proceed}>{confirm?.type === 'kick' ? 'Keluarkan' : 'Keluar'}</Button>
        </div>
      </Modal>
    </div>
  )
}
