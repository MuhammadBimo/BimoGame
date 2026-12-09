import { Crown, Home, Layers, Orbit, Search, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useReducedFx } from '@/arenas/quality'
import { BimoGameRadio } from '@/audio/BimoGameRadio'
import { Avatar } from '@/components/art/Avatar'
import { JellyPals } from '@/components/art/JellyPals'
import { Logo } from '@/components/art/Logo'
import { useAccount } from '@/lib/supabase/account'

const links = [
  { to: '/', label: 'Beranda', icon: Home, end: true },
  { to: '/flippycards', label: 'FlippyCards', icon: Layers },
  { to: '/chess', label: 'Chess', icon: Crown },
  { to: '/undercover', label: 'Undercover', icon: Search },
  { to: '/voidbound', label: 'Voidbound', icon: Orbit },
]

// dunia tanpa jelly
const plainWorld = (path) => (path.startsWith('/chess') ? 'chess' : path.startsWith('/undercover') ? 'undercover' : null)

export function Wordmark({ plain = false }) {
  return (
    <Link to="/" className="inline-flex min-h-11 items-center gap-2 font-display text-xl">
      {plain ? <Logo /> : <Avatar name="BimoGame" variant={0} className="size-9" />}
      BimoGame
    </Link>
  )
}

// Masuk / akun. Tamu melihat "Masuk"; yang sudah masuk melihat akunnya (perisai bila admin).
function AccountLink() {
  const { member, isAdmin, email } = useAccount()
  const Icon = isAdmin ? ShieldCheck : UserRound
  const label = member ? `Akun: ${email}` : 'Masuk'
  return (
    <Link to={member ? '/akun' : '/masuk'} aria-label={label} title={label} className={`press flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border-[3px] border-plum-800 px-3 text-sm font-extrabold ${isAdmin ? 'bg-peri-300' : member ? 'bg-matcha-300' : 'bg-cream-50'}`}>
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <span className="max-sm:hidden">{member ? (isAdmin ? 'Admin' : 'Akun') : 'Masuk'}</span>
    </Link>
  )
}

export function AppShell() {
  const { pathname } = useLocation()
  // Efek dikurangi: CSS mematikan animasi hiasan lewat atribut ini
  const reducedFx = useReducedFx()
  useEffect(() => {
    document.documentElement.dataset.fx = reducedFx ? 'reduced' : 'full'
  }, [reducedFx])
  const world = plainWorld(pathname)
  const navClass = ({ isActive }) => `shell-link press whitespace-nowrap rounded-full px-3 py-2 font-extrabold ${isActive ? 'active bg-sakura-100' : 'hover:bg-cream-200'}`
  return (
    <div className={`flex min-h-dvh flex-col ${world ? `shell-${world}` : ''}`}>
      <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-cream-50 focus:px-4 focus:py-2 focus:text-plum-900">Langsung ke isi</a>
      <header className="shell-bar border-b-[3px] border-plum-800 bg-cream-50">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
          <Wordmark plain={Boolean(world)} />
          <div className="ml-auto flex items-center gap-2 md:order-last">
            <BimoGameRadio />
            <AccountLink />
          </div>
          <nav aria-label="Utama" className="flex gap-0.5 max-md:hidden">
            {links.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className={navClass}>{label}</NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="konten" key={pathname} className="page-enter flex-1 max-md:pb-20">
        <Outlet />
      </main>

      <footer className="shell-bar border-t-2 border-cream-200 px-4 py-4 text-center text-sm max-md:pb-24">
        <Link to="/status" className="inline-flex min-h-11 items-center px-3 font-extrabold underline">Status koneksi</Link>
        {pathname === '/' && <button type="button" onClick={() => window.dispatchEvent(new Event('bimogame:pals'))} className="inline-flex min-h-11 cursor-pointer items-center px-3 font-extrabold underline">Jelly keliaran: nyala/mati</button>}
      </footer>
      {/* jelly keliaran hanya di beranda */}
      {pathname === '/' && <JellyPals />}

      <nav aria-label="Utama (ponsel)" className="shell-bar fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t-[3px] border-plum-800 bg-cream-50 pb-[env(safe-area-inset-bottom)] md:hidden">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `shell-link press flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-extrabold ${isActive ? 'active bg-sakura-100' : ''}`}>
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
