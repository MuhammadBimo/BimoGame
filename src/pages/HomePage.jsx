import { Bot, Gamepad2, KeyRound, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { Petals, Skyline } from '@/components/art/Skyline'
import { Mascot } from '@/components/Mascot'
import { Button } from '@/components/ui/Button'
import { HeroCards } from '@/games/flippycards/HeroCards'

const steps = [
  ['Buat room', 'Pilih nama panggilan, lalu kamu menjadi host.'],
  ['Bagikan kodenya', 'Enam huruf atau tautan langsung, kirim ke teman.'],
  ['Kumpul di lobby', 'Semua menekan Siap, sampai sepuluh orang.'],
]

export default function HomePage() {
  return (
    <>
      <section className="sky relative overflow-hidden">
        <Petals />
        <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-4 pt-10 md:grid-cols-[1.1fr_1fr] md:pt-16">
          <div className="flex flex-col items-start gap-5 max-md:items-center max-md:text-center">
            <h1 className="text-4xl sm:text-6xl">Meja main kecil untuk teman dekatmu</h1>
            <p className="max-w-md text-lg">Room pribadi di browser. Tanpa daftar akun, cukup nama panggilan.</p>
            <div className="mt-2 flex w-full flex-col gap-4 sm:w-auto sm:flex-row sm:flex-wrap">
              <Button as={Link} to="/create" size="lg" icon={Plus}>Buat room</Button>
              <Button as={Link} to="/join" size="lg" variant="peri" icon={KeyRound}>Gabung room</Button>
              <Button as={Link} to="/solo" size="lg" variant="matcha" icon={Bot}>Coba prototipe</Button>
            </div>
          </div>
          <div className="relative flex h-72 items-end justify-center sm:h-80">
            <div className="absolute top-2">
              <HeroCards width={118} />
            </div>
            <Mascot className="relative w-40 sm:w-48" />
          </div>
        </div>
        <Skyline className="-mt-8 h-32 sm:h-44" />
      </section>

      <section aria-labelledby="cara" className="mx-auto max-w-6xl px-4 py-12">
        <h2 id="cara" className="text-2xl">Dari nol sampai kumpul</h2>
        <ol className="mt-6 grid gap-8 sm:grid-cols-3">
          {steps.map(([title, text], i) => (
            <li key={title} className="flex gap-4">
              <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-sakura-300 font-display">{i + 1}</span>
              <div>
                <h3 className="text-lg">{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-10">
          <Button as={Link} to="/games" variant="cream" icon={Gamepad2}>Lihat semua game</Button>
        </div>
      </section>
    </>
  )
}
