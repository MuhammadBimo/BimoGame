import { Crown, LogOut } from 'lucide-react'
import { Suspense } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Lobby } from '@/components/Lobby'
import { NameForm } from '@/components/NameForm'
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
  const Board = game?.Component
  const hostOffline = member && !snapshot.players.find((p) => p.id === snapshot.room.hostId)?.online

  const leave = async () => {
    if (snapshot.room.status === 'playing' && !confirm('Keluar dari permainan yang sedang berjalan?')) return
    if (await run('leave_room')) navigate('/')
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-5 px-4 py-5">
      <header className="flex items-center justify-between gap-3">
        <Link to="/" className="font-display text-xl">Bimo<span className="text-sakura-500">Game</span></Link>
        {member && (
          <div className="flex items-center gap-3 text-sm font-extrabold">
            <span className="tracking-widest">{code}</span>
            <button type="button" onClick={leave} disabled={busy} className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 hover:bg-sakura-100">
              <LogOut className="size-4" aria-hidden="true" />Keluar
            </button>
          </div>
        )}
      </header>

      {loadError && (
        <p role="alert" className="rounded-2xl bg-sakura-100 p-3 text-sm font-extrabold">
          {snapshot ? 'Menyambung ulang… ' : ''}{loadError}
        </p>
      )}
      {actionError && <p role="alert" className="rounded-2xl bg-cream-200 p-3 text-sm font-extrabold">{actionError}</p>}
      {!snapshot && !loadError && <p role="status" className="text-center font-extrabold">Memuat room…</p>}

      {snapshot && !member && (
        <div className="flex flex-col items-center gap-4 text-center">
          {!snapshot.exists ? (
            <p className="font-extrabold">Room {code} tidak ditemukan.</p>
          ) : snapshot.status === 'playing' ? (
            <p className="font-extrabold">Permainan di room {code} sudah dimulai.</p>
          ) : (
            <>
              <h1 className="text-2xl">Gabung room {code}</h1>
              <NameForm mode="join" fixedCode={code} onDone={refresh} />
            </>
          )}
          <Link to="/" className="font-extrabold underline">Ke beranda</Link>
        </div>
      )}

      {hostOffline && (
        <button type="button" disabled={busy} onClick={() => run('claim_host')} className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-plum-500 p-3 text-sm font-extrabold">
          <Crown className="size-4" aria-hidden="true" />Host terputus. Ambil alih sebagai host
        </button>
      )}

      {member && game && (snapshot.room.status === 'lobby' || !snapshot.game ? (
        <Lobby snapshot={snapshot} game={game} run={run} busy={busy} />
      ) : (
        <Suspense fallback={<p className="text-center font-extrabold">Memuat permainan…</p>}>
          <Board snapshot={snapshot} run={run} busy={busy} />
        </Suspense>
      ))}
    </main>
  )
}
