// Panel admin. Tampilan ini hanya kenyamanan; server menolak semua fungsi admin_* untuk non-admin.
import { RefreshCw, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { rpc } from '@/lib/rooms'
import { useAccount } from '@/lib/supabase/account'
import { Card, Panel } from './AccountPages'

const GAMES = { flippycards: 'FlippyCards', 'kartu-jeli': 'FlippyCards', chess: 'Chess', undercover: 'Undercover' }
const STATUS = { lobby: 'Lobby', playing: 'Bermain', finished: 'Selesai' }

function ago(iso, now) {
  if (!iso) return 'belum pernah'
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60000))
  if (minutes < 1) return 'baru saja'
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.round(minutes / 60)
  return hours < 48 ? `${hours} jam lalu` : `${Math.round(hours / 24)} hari lalu`
}

function Stat({ label, value }) {
  return (
    <div className="rounded-3xl border-[3px] border-plum-800 bg-cream-50 p-4 shadow-lip">
      <p className="text-sm font-extrabold">{label}</p>
      <p className="font-display text-3xl">{value}</p>
    </div>
  )
}

export default function AdminPage() {
  const { ready, member, isAdmin, user } = useAccount()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    try {
      setData(await rpc('admin_overview'))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    if (isAdmin) queueMicrotask(load)
  }, [isAdmin, load, user?.id])

  if (!ready) return <Panel title="Admin"><p role="status" className="font-extrabold">Memuat…</p></Panel>
  if (!member) return <Navigate to="/masuk" replace />
  if (!isAdmin) {
    return (
      <Panel title="Admin">
        <Card>
          <p className="font-extrabold">Halaman ini khusus admin.</p>
          <Button as={Link} to="/akun" variant="cream">Kembali ke akun</Button>
        </Card>
      </Panel>
    )
  }

  const act = async (key, name, args, question) => {
    if (question && !window.confirm(question)) return
    setBusy(key)
    try {
      await rpc(name, args)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy('')
    }
  }

  const now = data ? Date.parse(data.serverNow) : 0
  const rooms = data?.rooms ?? []
  const active = rooms.filter((r) => r.status === 'playing').length

  return (
    <Panel title="Panel admin" wide>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="cream" size="sm" icon={RefreshCw} onClick={load}>Muat ulang</Button>
        {error && <p role="alert" className="rounded-2xl bg-sakura-100 px-3 py-2 text-sm font-extrabold">{error}</p>}
      </div>

      {!data ? (
        <p role="status" className="font-extrabold">Mengambil data…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Akun terdaftar" value={data.users.registered} />
            <Stat label="Sesi tamu" value={data.users.guests} />
            <Stat label="Room terbuka" value={rooms.length} />
            <Stat label="Sedang bermain" value={active} />
          </div>

          <Card>
            <h2 className="text-xl">Room</h2>
            <p className="text-sm">Room tanpa aktivitas lebih dari 24 jam terhapus otomatis. Tutup room di sini bila ada yang macet; semua pemainnya akan keluar.</p>
            {rooms.length === 0 ? (
              <p className="font-extrabold">Tidak ada room terbuka.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {rooms.map((room) => (
                  <li key={room.code} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-cream-100 px-3 py-2">
                    <span className="font-display text-lg tracking-widest">{room.code}</span>
                    <span className="font-extrabold">{GAMES[room.game] ?? room.game}</span>
                    <span className="rounded-full bg-cream-200 px-2 text-sm font-extrabold">{STATUS[room.status] ?? room.status}</span>
                    <span className="text-sm">{room.players} pemain · host {room.host ?? '—'} · aktif {ago(room.updatedAt, now)}</span>
                    <Button
                      variant="sakura"
                      size="sm"
                      icon={Trash2}
                      className="ml-auto"
                      disabled={busy === room.code}
                      onClick={() => act(room.code, 'admin_close_room', { p_code: room.code }, `Tutup room ${room.code}? Permainan di dalamnya berakhir.`)}
                    >
                      Tutup
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="text-xl">Akun</h2>
            <p className="text-sm">Pemain membuat akun sendiri lewat halaman Daftar. Sesi tamu (belum login) tidak ditampilkan.</p>
            <ul className="flex flex-col gap-2">
              {data.accounts.map((account) => (
                <li key={account.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-cream-100 px-3 py-2">
                  <span className="min-w-0 break-all font-extrabold">{account.email}{account.isYou && ' (kamu)'}</span>
                  <span className={`rounded-full px-2 text-sm font-extrabold ${account.isAdmin ? 'bg-peri-300' : 'bg-cream-200'}`}>{account.isAdmin ? 'Admin' : 'User'}</span>
                  <span className="text-sm">masuk terakhir {ago(account.lastSignInAt, now)}</span>
                  {!account.isYou && (
                    <Button
                      variant={account.isAdmin ? 'cream' : 'peri'}
                      size="sm"
                      icon={account.isAdmin ? ShieldOff : ShieldCheck}
                      className="ml-auto"
                      disabled={busy === account.id}
                      onClick={() => act(account.id, 'admin_set_role', { p_user: account.id, p_admin: !account.isAdmin }, account.isAdmin ? `Cabut peran admin dari ${account.email}?` : `Jadikan ${account.email} admin?`)}
                    >
                      {account.isAdmin ? 'Cabut admin' : 'Jadikan admin'}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </Panel>
  )
}
