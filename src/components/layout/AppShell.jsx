import { BookOpen, Gamepad2, Home, KeyRound, Plus } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { BimoGameRadio } from '@/audio/BimoGameRadio'
import { Avatar } from '@/components/art/Avatar'
import { JellyPals } from '@/components/art/JellyPals'

const links = [
  { to: '/', label: 'Beranda', icon: Home },
  { to: '/games', label: 'Game', icon: Gamepad2 },
  { to: '/create', label: 'Buat room', icon: Plus },
  { to: '/join', label: 'Gabung', icon: KeyRound },
  { to: '/cara-main', label: 'Cara main', icon: BookOpen },
]

export function Wordmark() {
  return (
    <Link to="/" className="inline-flex min-h-11 items-center gap-2 font-display text-xl">
      <Avatar name="BimoGame" className="size-9" />
      BimoGame
    </Link>
  )
}

export function AppShell() {
  const { pathname } = useLocation()
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-cream-50 focus:px-4 focus:py-2">Langsung ke isi</a>
      <header className="border-b-[3px] border-plum-800 bg-cream-50">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Wordmark />
          <BimoGameRadio />
          <nav aria-label="Utama" className="flex gap-0.5 max-md:hidden">
            {links.map(({ to, label }) => (
              <NavLink key={to} to={to} end className={({ isActive }) => `press whitespace-nowrap rounded-full px-3 py-2 font-extrabold ${isActive ? 'bg-sakura-100' : 'hover:bg-cream-200'}`}>
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="konten" key={pathname} className="page-enter flex-1 max-md:pb-20">
        <Outlet />
      </main>

      <footer className="border-t-2 border-cream-200 px-4 py-5 text-center text-sm max-md:pb-24">
        <Link to="/status" className="inline-flex min-h-11 items-center px-3 font-extrabold underline">Status koneksi</Link>
        <button type="button" onClick={() => window.dispatchEvent(new Event('bimogame:pals'))} className="inline-flex min-h-11 cursor-pointer items-center px-3 font-extrabold underline">Jelly keliaran: nyala/mati</button>
      </footer>
      <JellyPals />

      <nav aria-label="Utama (ponsel)" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t-[3px] border-plum-800 bg-cream-50 pb-[env(safe-area-inset-bottom)] md:hidden">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end className={({ isActive }) => `press flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-extrabold ${isActive ? 'bg-sakura-100' : ''}`}>
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
