// Ditampilkan menggantikan tombol buat/gabung room bila pemain belum masuk.
// Main online wajib akun (dijaga juga di server); lawan komputer tetap bebas.
import { LogIn, UserPlus } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { loginLink, signupLink } from '@/lib/supabase/account'

/** Tujuan kembali setelah masuk/daftar: halaman yang sedang dibuka. */
const hereLink = () => window.location.pathname + window.location.search

export function NeedAccount({ next = hereLink(), compact = false }) {
  return (
    <div className={`flex flex-col gap-3 rounded-3xl border-[3px] border-dashed border-plum-500 bg-cream-50 text-left ${compact ? 'p-3' : 'p-5'}`}>
      <p className="font-extrabold">Main online perlu akun.</p>
      <p className="text-sm">Buat room dan gabung room hanya untuk pemain yang sudah masuk. Lawan komputer tetap bisa tanpa akun.</p>
      <p className="text-sm font-extrabold">Sudah punya akun?</p>
      <Button as={Link} to={loginLink(next)} variant="matcha" icon={LogIn}>Masuk</Button>
      <p className="text-sm font-extrabold">Belum punya akun?</p>
      <Button as={Link} to={signupLink(next)} variant="peri" icon={UserPlus}>Daftar dulu</Button>
    </div>
  )
}
