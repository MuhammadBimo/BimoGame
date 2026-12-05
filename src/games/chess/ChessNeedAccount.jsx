// Pengganti tombol buat/gabung room Chess bila pemain belum masuk (gaya Chess, tanpa elemen FlippyCards).
import { Link } from 'react-router'
import { loginLink, signupLink } from '@/lib/supabase/account'

/** variant 'setup' = halaman persiapan (terang), 'room' = kartu room (gelap). */
export function ChessNeedAccount({ next, variant = 'setup' }) {
  if (variant === 'room') {
    return (
      <div className="cg-need">
        <p className="cg-muted">Main online perlu akun. Lawan komputer tetap bisa tanpa akun.</p>
        <p className="cg-need-q">Sudah punya akun?</p>
        <Link to={loginLink(next)} className="cg-btn is-primary is-wide">Masuk</Link>
        <p className="cg-need-q">Belum punya akun?</p>
        <Link to={signupLink(next)} className="cg-btn is-wide">Daftar dulu</Link>
      </div>
    )
  }
  return (
    <div className="cs-need">
      <p><strong>Main online perlu akun.</strong> Buat room dan gabung room hanya untuk pemain yang sudah masuk. Lawan komputer tetap bisa tanpa akun.</p>
      <div className="cs-need-row">
        <span>
          <span className="cs-need-q">Sudah punya akun?</span>
          <Link to={loginLink(next)} className="cs-go">Masuk</Link>
        </span>
        <span>
          <span className="cs-need-q">Belum punya akun?</span>
          <Link to={signupLink(next)} className="cs-go is-alt">Daftar dulu</Link>
        </span>
      </div>
    </div>
  )
}
