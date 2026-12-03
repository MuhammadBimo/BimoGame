import { Crown } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { Lobby } from '@/components/Lobby'
import { NameForm } from '@/components/NameForm'
import { Button } from '@/components/ui/Button'
import { getGame } from '@/games/registry'
import { useRoom } from '@/hooks/useRoom'
import { normalizeCode } from '@/lib/rooms'

export default function RoomPage() {
  const code = normalizeCode(useParams().code ?? '')
  return <Room key={code} code={code} />
}

function Room({ code }) {
  const navigate = useNavigate()
  const { snapshot, loadError, actionError, busy, run, refresh } = useRoom(code)
  const member = snapshot?.member
  const game = member ? getGame(snapshot.room.gameId) : null
  const isHost = member && snapshot.room.hostId === snapshot.you
  const hostOffline = member && !snapshot.players.find((p) => p.id === snapshot.room.hostId)?.online

  const leave = async () => {
    if (await run('leave_room')) navigate('/')
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6">
      <h1 className="sr-only">Lobby room {code}</h1>
      {loadError && (
        <p role="alert" className="rounded-2xl bg-sakura-100 p-3 font-extrabold">
          {snapshot ? 'Menyambung ulang… ' : ''}{loadError}
        </p>
      )}
      {actionError && <p role="alert" className="rounded-2xl bg-cream-200 p-3 font-extrabold">{actionError}</p>}
      {!snapshot && !loadError && <p role="status" className="py-16 text-center font-extrabold">Membuka room {code}…</p>}

      {snapshot && !member && (
        <div className="flex flex-col items-center gap-4 py-6 text-center">
          {!snapshot.exists ? (
            <>
              <p className="text-xl font-extrabold">Room {code} tidak ditemukan.</p>
              <Button as={Link} to="/join" variant="peri">Masukkan kode lain</Button>
            </>
          ) : snapshot.status === 'playing' ? (
            <p className="text-xl font-extrabold">Room {code} sedang bermain.</p>
          ) : (
            <>
              <h2 className="text-2xl">Gabung room {code}</h2>
              <NameForm mode="join" fixedCode={code} onDone={refresh} />
            </>
          )}
        </div>
      )}

      {hostOffline && (
        <button type="button" disabled={busy} onClick={() => run('claim_host')} className="press inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-plum-500 p-3 font-extrabold">
          <Crown className="size-4" aria-hidden="true" />Host terputus. Ambil alih sebagai host
        </button>
      )}

      {/* sisa room dari prototipe lama */}
      {member && snapshot.room.status !== 'lobby' && (
        <p className="rounded-2xl bg-cream-200 p-3 text-center font-extrabold">
          Room ini masih menyimpan permainan lama.{' '}
          {isHost && <button type="button" onClick={() => run('back_to_lobby')} className="underline">Kembalikan ke lobby</button>}
        </p>
      )}

      {member && game && <Lobby snapshot={snapshot} game={game} run={run} busy={busy} onLeave={leave} />}
    </div>
  )
}
