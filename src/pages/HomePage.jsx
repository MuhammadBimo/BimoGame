import { Bot, KeyRound, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { audioManager } from '@/audio/audioManager'
import { Avatar } from '@/components/art/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/games/flippycards/Card'
import { CardBack, CardFan } from '@/games/flippycards/CardBack'
import { HeroCards } from '@/games/flippycards/HeroCards'
import './home.css'

// posisi kartu melayang: [kode, kiri%, atas%, lebar, miring, kedalaman, jauh]
const FLOATING = [
  ['r:7:1', 6, 12, 104, -18, 34, false],
  ['x:burst:1', 83, 9, 118, 16, 46, false],
  ['y:skip:1', 15, 46, 78, 12, 20, true],
  ['b:reverse:1', 77, 44, 90, -12, 26, false],
  ['g:3:1', 2, 68, 84, 10, 30, true],
  ['x:shift:1', 90, 66, 76, -8, 18, true],
]

const CAST = [
  ['Mochi', 1],
  ['Dango', 2],
  ['Yuzu', 3],
  ['BimoGame', 0],
  ['Taro', 4],
  ['Sora', 5],
  ['Nana', 7],
]
const REACTIONS = [['happy', 'win'], ['angry', 'caught'], ['cry', 'lose'], ['sleep', 'skip'], ['think', 'select']]

function Cast() {
  const [moods, setMoods] = useState({})
  const clicks = useRef(0)
  const poke = (name) => {
    const [mood, sound] = REACTIONS[clicks.current++ % REACTIONS.length]
    audioManager.sfx(sound)
    setMoods((m) => ({ ...m, [name]: mood }))
    setTimeout(() => setMoods((m) => ({ ...m, [name]: undefined })), 2200)
  }
  return (
    <div className="cast">
      {CAST.map(([name, variant], i) => (
        <button key={name} type="button" data-silent onClick={() => poke(name)} aria-label={`Colek ${name === 'BimoGame' ? 'Bimo' : name}`}>
          <Avatar name={name} variant={variant} mood={moods[name] ?? (i % 3 === 0 ? 'happy' : 'idle')} />
        </button>
      ))}
    </div>
  )
}

function FlipCard({ code, width }) {
  const [flipped, setFlipped] = useState(false)
  return (
    <button type="button" data-silent aria-pressed={flipped} aria-label="Balik kartu" className="flip-card" onClick={() => { audioManager.sfx('draw'); setFlipped(!flipped) }}>
      <span className="flip-inner" style={{ width, height: width * 1.5, transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}>
        <span className="flip-face"><Card code={code} width={width} /></span>
        <span className="flip-face flip-back"><CardBack style={{ width }} /></span>
      </span>
    </button>
  )
}

export default function HomePage() {
  const hero = useRef(null)
  // tanpa state: kartu mengikuti penunjuk lewat variabel CSS, tidak memicu render
  const follow = (event) => {
    const box = hero.current.getBoundingClientRect()
    hero.current.style.setProperty('--mx', ((event.clientX - box.left) / box.width - 0.5).toFixed(3))
    hero.current.style.setProperty('--my', ((event.clientY - box.top) / box.height - 0.5).toFixed(3))
  }

  return (
    <>
      <section ref={hero} onPointerMove={follow} className="stage-hero">
        <div aria-hidden="true" className="stars" />
        <div aria-hidden="true" className="beams" />
        {FLOATING.map(([code, left, top, width, tilt, depth, far], i) => (
          <div key={code} className={`float-card ${far ? 'far' : ''}`} style={{ left: `${left}%`, top: `${top}%`, '--depth': depth }}>
            <div style={{ '--tilt': `${tilt}deg`, animationDelay: `${-i * 0.8}s` }}>
              <FlipCard code={code} width={width} />
            </div>
          </div>
        ))}

        <div className="relative z-[1] flex flex-col items-center gap-4 sm:gap-6">
          <h1 className="title-3d" aria-label="BimoGame">
            {[...'BimoGame'].map((letter, i) => <span key={i} aria-hidden="true" style={{ animationDelay: `${i * 0.12}s` }}>{letter}</span>)}
          </h1>
          <p className="max-w-lg font-display text-xl [text-shadow:0_2px_8px_#14041f] sm:text-2xl">Lempar kartu, teriak FLIP, bikin temanmu panik.</p>
          <div className="flex flex-col items-center gap-5">
            <Button as={Link} to="/solo" size="lg" variant="matcha" icon={Bot} className="whitespace-nowrap !min-h-16 !px-8 !text-lg sm:!min-h-20 sm:!px-12 sm:!text-2xl">Lawan komputer</Button>
            <div className="flex flex-wrap justify-center gap-3">
              <Button as={Link} to="/create" size="sm" icon={Plus}>Buat room</Button>
              <Button as={Link} to="/join" size="sm" variant="peri" icon={KeyRound}>Gabung room</Button>
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col items-center">
          <Cast />
          <div className="stage-floor">Colek jelly-nya, atau balik kartunya.</div>
        </div>
      </section>

      <section aria-labelledby="rak" className="mx-auto max-w-6xl px-4 py-14">
        <h2 id="rak" className="text-3xl sm:text-4xl">Mau main apa?</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-4 md:grid-rows-2">
          <article className="shelf-tile flex flex-col items-center gap-5 bg-gradient-to-br from-[#5b2d8e] to-[#c4528f] p-8 text-center text-white md:col-span-2 md:row-span-2">
            <div className="flex h-52 items-center"><HeroCards width={104} /></div>
            <h3 className="text-4xl">FlippyCards</h3>
            <p className="max-w-sm">Cocokkan warna dan angka, lempar combo, dan habiskan kartumu. Untuk 2 sampai 10 pemain.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button as={Link} to="/solo" variant="matcha" icon={Bot}>Main sekarang</Button>
              <Button as={Link} to="/cara-main" variant="cream">Cara main</Button>
            </div>
          </article>
          <article className="shelf-tile flex items-center gap-4 bg-peri-300 p-6 md:col-span-2">
            <Avatar name="Dango" variant={2} mood="think" className="size-28" />
            <div>
              <h3 className="text-2xl">Chess</h3>
              <p>Catur satu lawan satu. Segera hadir.</p>
            </div>
          </article>
          <article className="shelf-tile flex items-center gap-4 bg-matcha-300 p-6 md:col-span-2">
            <Avatar name="Sora" variant={5} mood="sleep" className="size-28" />
            <div>
              <h3 className="text-2xl">Undercover</h3>
              <p>Cari siapa yang kata rahasianya beda. Segera hadir.</p>
            </div>
          </article>
        </div>

        <div className="mt-14 flex flex-col items-center gap-5 rounded-jelly bg-plum-800 px-6 py-10 text-center text-cream-50">
          <CardFan count={4} className="w-20" />
          <h2 className="text-2xl sm:text-3xl">Ajak teman ke room kamu</h2>
          <p className="max-w-md">Buat room, kirim kode enam huruf, lalu kumpul di lobby. Permainan online menyusul.</p>
          <Button as={Link} to="/create" size="sm" icon={Plus}>Buat room</Button>
        </div>
      </section>
    </>
  )
}
