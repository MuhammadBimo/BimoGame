import { Bot, Plus, Users } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { HeroCards } from '@/games/flippycards/HeroCards'
import { games, isPlayable, playerLabel } from '@/games/registry'

const art = {
  chess: (
    <g fill="#b2b8ff" stroke="#46234f" strokeWidth="3" strokeLinejoin="round">
      <path d="M24 28h16c-2 9 1 15 8 21H16c7-6 10-12 8-21Z" />
      <circle cx="32" cy="18" r="11" />
      <rect x="11" y="49" width="42" height="9" rx="4" />
    </g>
  ),
  undercover: (
    <g stroke="#46234f" strokeWidth="3">
      <path d="m39 39 17 17" strokeWidth="9" strokeLinecap="round" />
      <circle cx="28" cy="28" r="20" fill="#b6d88a" />
      <path d="M17 26q4-10 14-10" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>
  ),
}

export default function GamesPage() {
  const featured = games.find(isPlayable)
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8">
      <h1 className="text-3xl sm:text-4xl">Pilih game</h1>

      <article className="grid items-center gap-6 overflow-hidden rounded-jelly border-[3px] border-plum-800 bg-peri-100 p-6 shadow-lip sm:p-10 md:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col items-start gap-4">
          <h2 className="text-4xl sm:text-5xl">{featured.name}</h2>
          <p className="max-w-md text-lg">{featured.tagline}</p>
          <p className="inline-flex items-center gap-2 font-extrabold"><Users className="size-5" aria-hidden="true" />{playerLabel(featured)}</p>
          <Link to="/cara-main" className="inline-flex min-h-11 items-center font-extrabold underline">Cara main</Link>
          <p className="text-sm">Lawan 1 sampai 9 komputer. Main online dengan teman menyusul.</p>
          <div className="flex flex-wrap gap-4 pt-2">
            <Button as={Link} to="/create" icon={Plus}>Buat room</Button>
            <Button as={Link} to="/solo" variant="matcha" icon={Bot}>Lawan komputer</Button>
          </div>
        </div>
        <div className="flex h-56 items-center justify-center">
          <HeroCards width={100} />
        </div>
      </article>

      <section aria-labelledby="segera">
        <h2 id="segera" className="text-2xl">Segera hadir</h2>
        <ul className="mt-4 divide-y-2 divide-dashed divide-cream-200">
          {games.filter((game) => !isPlayable(game)).map((game) => (
            <li key={game.id} className="flex items-center gap-5 py-5">
              <svg viewBox="0 0 64 64" className="size-16 shrink-0" aria-hidden="true">{art[game.id]}</svg>
              <div>
                <h3 className="text-xl">{game.name}</h3>
                <p>{game.tagline} {playerLabel(game)}.</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
