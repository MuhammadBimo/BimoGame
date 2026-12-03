import { Check, Copy, Crown, Play, UserX, WifiOff } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'

export function Lobby({ snapshot, game, run, busy }) {
  const { room, players, you } = snapshot
  const [copied, setCopied] = useState(false)
  const me = players.find((p) => p.id === you)
  const isHost = room.hostId === you
  const everyoneReady = players.every((p) => p.id === room.hostId || p.ready)
  const enough = players.length >= game.minPlayers

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}/room/${room.code}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <section className="flex flex-col items-center gap-3 rounded-jelly border-[3px] border-plum-800 bg-peri-100 p-6 text-center shadow-lip">
        <p className="text-sm font-extrabold">Kode room {game.name}</p>
        <p data-testid="room-code" className="font-display text-4xl tracking-[0.25em] sm:text-5xl">{room.code}</p>
        <Button size="sm" variant="cream" icon={copied ? Check : Copy} onClick={copyLink}>
          {copied ? 'Tersalin' : 'Salin tautan'}
        </Button>
      </section>

      <section aria-labelledby="players-title">
        <h2 id="players-title" className="text-xl">Pemain {players.length}/{room.maxPlayers}</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {players.map((player) => (
            <li key={player.id} className="flex items-center gap-3 rounded-full border-2 border-plum-800 bg-cream-50 py-2 pl-5 pr-3">
              <span className="min-w-0 flex-1 truncate font-extrabold">
                {player.nickname}
                {player.id === you && <span className="text-plum-500"> (kamu)</span>}
              </span>
              {!player.online && <WifiOff className="size-4 text-plum-500" aria-label="terputus" />}
              {player.id === room.hostId ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-cream-200 px-3 py-1 text-xs font-extrabold"><Crown className="size-3.5" aria-hidden="true" />Host</span>
              ) : (
                <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${player.ready ? 'bg-matcha-300' : 'bg-cream-200'}`}>
                  {player.ready ? 'Siap' : 'Belum siap'}
                </span>
              )}
              {isHost && player.id !== you && (
                <button type="button" disabled={busy} onClick={() => run('kick_player', { p_target: player.id })} aria-label={`Keluarkan ${player.nickname}`} className="grid size-9 cursor-pointer place-items-center rounded-full hover:bg-sakura-100">
                  <UserX className="size-4" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col items-center gap-3">
        {isHost ? (
          <>
            <Button size="lg" variant="matcha" icon={Play} disabled={busy || !enough || !everyoneReady} onClick={() => run('start_game')}>
              Mulai main
            </Button>
            <p className="text-sm font-extrabold text-plum-500">
              {!enough ? `Butuh minimal ${game.minPlayers} pemain.` : !everyoneReady ? 'Menunggu semua pemain siap.' : 'Semua siap!'}
            </p>
          </>
        ) : (
          <Button size="lg" variant={me.ready ? 'cream' : 'matcha'} icon={Check} disabled={busy} onClick={() => run('set_ready', { p_ready: !me.ready })}>
            {me.ready ? 'Batal siap' : 'Saya siap'}
          </Button>
        )}
      </div>
    </div>
  )
}
