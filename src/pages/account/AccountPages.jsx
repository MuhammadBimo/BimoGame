// Halaman akun: Masuk (+ lupa password), Daftar, Reset password, dan Akun saya.
// ?lanjut=/halaman membawa pemain kembali ke tempat asalnya (mis. link undangan room) setelah masuk/daftar.
import { KeyRound, LogIn, LogOut, ShieldCheck, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/Button'
import { urlAuthError } from '@/lib/supabase/client'
import { loginLink, safeNext, sendPasswordReset, signInWithEmail, signOutAccount, signUpWithEmail, signupLink, updatePassword, useAccount } from '@/lib/supabase/account'

/** Tujuan setelah masuk/daftar (hanya halaman di situs ini). */
function useNext() {
  const [params] = useSearchParams()
  return safeNext(params.get('lanjut'))
}

export function Panel({ title, children, wide = false }) {
  return (
    <div className={`mx-auto flex flex-col gap-4 px-4 py-10 ${wide ? 'max-w-5xl' : 'max-w-md'}`}>
      <h1 className="text-3xl">{title}</h1>
      {children}
    </div>
  )
}

export const Card = ({ children, className = '' }) => (
  <div className={`flex flex-col gap-4 rounded-jelly border-[3px] border-plum-800 bg-cream-50 p-5 shadow-lip ${className}`}>{children}</div>
)

function Field({ label, ...props }) {
  return (
    <label className="flex flex-col gap-1 font-extrabold">
      {label}
      <input className="field" {...props} />
    </label>
  )
}

const Alert = ({ children, tone = 'error' }) => (
  <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-2xl p-3 text-sm font-extrabold ${tone === 'error' ? 'bg-sakura-100' : 'bg-matcha-100'}`}>{children}</p>
)

export function LoginPage() {
  const { ready, member } = useAccount()
  const navigate = useNavigate()
  const next = useNext()
  const [mode, setMode] = useState('login') // login | forgot | sent
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (ready && member && mode === 'login') return <Navigate to={next || '/akun'} replace />

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password)
        navigate(next || '/akun', { replace: true })
      } else {
        await sendPasswordReset(email)
        setMode('sent')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (mode === 'sent') {
    return (
      <Panel title="Cek emailmu">
        <Card>
          <p>Kalau <strong>{email}</strong> terdaftar, kami sudah mengirim link untuk membuat password baru. Buka link itu di browser ini.</p>
          <p className="text-sm">Tidak ada email? Cek folder spam, atau tunggu beberapa menit lalu kirim ulang.</p>
          <Button variant="cream" onClick={() => setMode('login')}>Kembali ke halaman masuk</Button>
        </Card>
      </Panel>
    )
  }

  const forgot = mode === 'forgot'
  return (
    <Panel title={forgot ? 'Lupa password' : 'Masuk'}>
      <Card>
        <form className="flex flex-col gap-4" onSubmit={submit}>
          {forgot && <p>Masukkan email akunmu. Kami kirim link untuk membuat password baru.</p>}
          <Field label="Email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          {!forgot && <Field label="Password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          {error && <Alert>{error}</Alert>}
          <Button type="submit" variant="matcha" icon={forgot ? KeyRound : LogIn} disabled={busy || !ready}>
            {busy ? 'Tunggu…' : forgot ? 'Kirim link reset' : 'Masuk'}
          </Button>
        </form>
        <button type="button" className="min-h-11 self-start font-extrabold underline" onClick={() => { setMode(forgot ? 'login' : 'forgot'); setError('') }}>
          {forgot ? 'Kembali ke masuk' : 'Lupa password?'}
        </button>
      </Card>
      {!forgot && (
        <Card>
          <p className="font-extrabold">Belum punya akun?</p>
          <Button as={Link} to={next ? signupLink(next) : '/daftar'} variant="peri" icon={UserPlus}>Daftar dulu</Button>
        </Card>
      )}
      <p className="text-sm">Akun diperlukan untuk membuat dan bergabung ke room online. Lawan komputer tetap bisa tanpa akun.</p>
    </Panel>
  )
}

export function SignupPage() {
  const { ready, member } = useAccount()
  const navigate = useNavigate()
  const next = useNext()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmSent, setConfirmSent] = useState(false)

  if (ready && member && !busy) return <Navigate to={next || '/akun'} replace />

  const submit = async (event) => {
    event.preventDefault()
    if (password.length < 8) return setError('Password minimal 8 karakter.')
    if (password !== again) return setError('Kedua password tidak sama.')
    setBusy(true)
    setError('')
    try {
      const { needsConfirm } = await signUpWithEmail(email, password)
      if (needsConfirm) setConfirmSent(true)
      else navigate(next || '/akun', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (confirmSent) {
    return (
      <Panel title="Cek emailmu">
        <Card>
          <p>Kami mengirim link konfirmasi ke <strong>{email}</strong>. Buka link itu, lalu masuk.</p>
          <Button as={Link} to={next ? loginLink(next) : '/masuk'} variant="matcha" icon={LogIn}>Ke halaman masuk</Button>
        </Card>
      </Panel>
    )
  }

  return (
    <Panel title="Daftar akun">
      <Card>
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <Field label="Email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field label="Password (min. 8 karakter)" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Field label="Ulangi password" type="password" required minLength={8} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
          {error && <Alert>{error}</Alert>}
          <Button type="submit" variant="peri" icon={UserPlus} disabled={busy || !ready}>{busy ? 'Mendaftar…' : 'Daftar'}</Button>
        </form>
      </Card>
      <Card>
        <p className="font-extrabold">Sudah punya akun?</p>
        <Button as={Link} to={next ? loginLink(next) : '/masuk'} variant="matcha" icon={LogIn}>Masuk</Button>
      </Card>
      <p className="text-sm">Pakai email yang benar supaya kamu bisa mengatur ulang password kalau lupa.</p>
    </Panel>
  )
}

// Link dari email reset membawa sesi sementara; Supabase memprosesnya otomatis dari URL.
function linkError() {
  if (!urlAuthError) return ''
  return urlAuthError === 'otp_expired' ? 'Link reset sudah kedaluwarsa atau sudah dipakai.' : 'Link reset tidak valid.'
}

export function ResetPasswordPage() {
  const { ready, member, email } = useAccount()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [badLink] = useState(linkError)

  if (!ready) return <Panel title="Password baru"><p role="status" className="font-extrabold">Memeriksa link…</p></Panel>
  if (badLink || !member) {
    return (
      <Panel title="Password baru">
        <Card>
          <Alert>{badLink || 'Buka halaman ini lewat link di email reset password.'}</Alert>
          <Button as={Link} to="/masuk" variant="cream">Minta link baru</Button>
        </Card>
      </Panel>
    )
  }

  const submit = async (event) => {
    event.preventDefault()
    if (password.length < 8) return setError('Password minimal 8 karakter.')
    if (password !== again) return setError('Kedua password tidak sama.')
    setBusy(true)
    setError('')
    try {
      await updatePassword(password)
      navigate('/akun?ubah=ok', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Panel title="Password baru">
      <Card>
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <p>Buat password baru untuk <strong>{email}</strong>.</p>
          <Field label="Password baru" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Field label="Ulangi password" type="password" required minLength={8} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
          {error && <Alert>{error}</Alert>}
          <Button type="submit" variant="matcha" icon={KeyRound} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan password'}</Button>
        </form>
      </Card>
    </Panel>
  )
}

export function AccountPage() {
  const { ready, member, email, isAdmin } = useAccount()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const changed = new URLSearchParams(window.location.search).get('ubah') === 'ok'

  if (!ready) return <Panel title="Akun"><p role="status" className="font-extrabold">Memuat…</p></Panel>
  if (!member) return <Navigate to="/masuk" replace />

  const logout = async () => {
    setBusy(true)
    await signOutAccount().catch(() => {})
    navigate('/', { replace: true })
  }

  return (
    <Panel title="Akun saya">
      {changed && <Alert tone="ok">Password baru tersimpan.</Alert>}
      <Card>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt className="font-extrabold">Email</dt>
          <dd className="min-w-0 break-all">{email}</dd>
          <dt className="font-extrabold">Peran</dt>
          <dd>
            <span className={`rounded-full px-3 py-0.5 text-sm font-extrabold ${isAdmin ? 'bg-peri-300' : 'bg-cream-200'}`}>{isAdmin ? 'Admin' : 'User'}</span>
          </dd>
        </dl>
        {isAdmin && <Button as={Link} to="/admin" variant="peri" icon={ShieldCheck}>Buka panel admin</Button>}
        <Button variant="cream" icon={LogOut} onClick={logout} disabled={busy}>{busy ? 'Keluar…' : 'Keluar'}</Button>
      </Card>
      <p className="text-sm">Mau ganti password? Keluar, lalu pilih <strong>Lupa password?</strong> di halaman masuk.</p>
    </Panel>
  )
}
