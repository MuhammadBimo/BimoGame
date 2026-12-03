import { Bot, Crown, KeyRound, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { NameForm } from '@/components/NameForm'
import { Mascot } from '@/components/Mascot'
import { SupabaseStatus } from '@/components/SupabaseStatus'
import { Button } from '@/components/ui/Button'
import { games, isPlayable } from '@/games/registry'

const playerLabel = ({ minPlayers, maxPlayers }) =>
  minPlayers === maxPlayers ? `${minPlayers} pemain` : `${minPlayers}–${maxPlayers} pemain`

export default function HomePage() {
  const [mode, setMode] = useState(null)
  const navigate = useNavigate()

  const featured = games.filter(isPlayable)
  const upcoming = games.filter((game) => !isPlayable(game))

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-5 py-8 sm:py-12">
      <section className="grid items-center gap-8 md:grid-cols-[1.25fr_1fr]">
        <div className="flex flex-col items-start gap-5 max-md:items-center max-md:text-center">
          <p className="-rotate-2 rounded-full bg-peri-300 px-4 py-1 text-sm font-extrabold">Room pribadi untuk teman sendiri</p>
          <h1 className="text-5xl sm:text-7xl">
            Bimo<span className="text-sakura-500">Game</span>
          </h1>
          <p className="max-w-md text-lg">Bikin room, bagikan kodenya, lalu main bareng.</p>

          <div className="mt-1 flex w-full flex-col gap-4 sm:w-auto sm:flex-row sm:flex-wrap">
            <Button size="lg" icon={Plus} aria-expanded={mode === 'create'} onClick={() => setMode('create')}>Create Room</Button>
            <Button size="lg" variant="peri" icon={KeyRound} aria-expanded={mode === 'join'} onClick={() => setMode('join')}>Join Room</Button>
            <Button size="lg" variant="matcha" icon={Bot} onClick={() => navigate('/solo')}>Lawan Komputer</Button>
          </div>
          {mode && <NameForm key={mode} mode={mode} onDone={(code) => navigate(`/room/${code}`)} />}
        </div>

        <Mascot className="mx-auto w-52 max-md:order-first sm:w-72 md:w-full md:max-w-sm" />
      </section>

      <section aria-labelledby="games-title" className="flex flex-col gap-4">
        <h2 id="games-title" className="text-2xl">Rak permainan</h2>
        <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
          {featured.map((game) => (
            <article key={game.id} className="rounded-jelly border-[3px] border-plum-800 bg-matcha-300 p-6 shadow-lip">
              <h3 className="text-3xl">{game.name}</h3>
              <p className="mt-2 max-w-sm">{game.tagline}</p>
              <p className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-extrabold">
                <span className="inline-flex items-center gap-1.5"><Users aria-hidden="true" className="size-4" />{playerLabel(game)}</span>
                <span className="inline-flex items-center gap-1.5"><Crown aria-hidden="true" className="size-4" />Bisa dimainkan</span>
              </p>
            </article>
          ))}
          <ul className="flex flex-col justify-center divide-y-2 divide-dashed divide-cream-200">
            {upcoming.map((game) => (
              <li key={game.id} className="py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-xl text-plum-500">{game.name}</h3>
                  <span className="shrink-0 rounded-full bg-cream-200 px-3 py-0.5 text-xs font-extrabold">Segera</span>
                </div>
                <p className="text-sm">{game.tagline} {playerLabel(game)}.</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <SupabaseStatus />
    </main>
  )
}
