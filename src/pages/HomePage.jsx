// Beranda: pintu masuk ke semua game BimoGame.
import { ArrowRight, Users } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/art/Avatar'
import { PieceSprite } from '@/games/chess/PieceSprite'
import { Card } from '@/games/flippycards/Card'
import { Magnifier, Mask } from '@/games/undercover/Icons'
import { FlipCard, Twist } from '@/hub/FlipCard'
import '@fontsource/instrument-serif/latin-400.css'
import './home.css'

// benda melayang dari ketiga game: [jenis, isi, kiri%, atas%, lebar% (dari lebar area), miring, kedalaman]
// Ditata melingkari jelly (tengah: kiri 30–70%, atas 22–72%) tanpa saling tumpuk di ukuran layar mana pun.
const ORBIT = [
  ['card', 'r:7:1', 2, 3, 19, -14, 30],
  ['piece', 'wq', 77, 0, 19, 8, 22],
  ['card', 'x:burst:1', 78, 50, 18, 12, 40],
  ['piece', 'bk', 4, 56, 17, -6, 18],
  ['spy', 'magnifier', 42, 77, 15, -12, 26],
]

const PLAYERS = [['Mochi', 1], ['Yuzu', 3], ['Sora', 5]]

// hiasan pintu VOIDBOUND: mata monster [kiri%, atas%, skala] & percikan yang tersedot ke lubang hitam
const VOID_EYES = [[12, 30, 1], [80, 22, 0.8], [70, 62, 1.1], [24, 70, 0.75]]
const VOID_SPARKS = [[30, 18], [66, 12], [86, 46], [14, 52], [44, 78], [60, 84]]

export default function HomePage() {
  const hero = useRef(null)
  // lebar area hiasan, supaya kartu & bidak mengecil bersama layar (kartu butuh lebar dalam piksel)
  const orbit = useRef(null)
  const [orbitWidth, setOrbitWidth] = useState(400)
  useEffect(() => {
    const el = orbit.current
    if (!el) return undefined
    const watch = new ResizeObserver(([entry]) => setOrbitWidth(entry.contentRect.width))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  const px = (percent) => Math.round((percent / 100) * orbitWidth)
  const [twist, setTwist] = useState(null)
  const [shift, setShift] = useState(0)
  const startTwist = useCallback((origin) => {
    setTimeout(() => setTwist(origin), 700)
  }, [])
  const endTwist = useCallback(() => {
    setTwist(null)
    setShift((n) => n + 1)
  }, [])
  // tanpa state: benda mengikuti penunjuk lewat variabel CSS
  const follow = (event) => {
    const box = hero.current.getBoundingClientRect()
    hero.current.style.setProperty('--mx', ((event.clientX - box.left) / box.width - 0.5).toFixed(3))
    hero.current.style.setProperty('--my', ((event.clientY - box.top) / box.height - 0.5).toFixed(3))
  }
  const cards = ORBIT.filter(([kind]) => kind === 'card').map(([, code]) => code)

  return (
    <div className="hub">
      <div aria-hidden="true" className="hub-stars" />
      <div className="hub-grid mx-auto max-w-7xl px-4">
        <section ref={hero} onPointerMove={follow} aria-labelledby="hub-title" className="hub-hero">
          <div ref={orbit} className="hub-orbit">
            {ORBIT.map(([kind, what, left, top, width, tilt, depth], i) => (
              <div key={i} className="hub-float" style={{ left: `${left}%`, top: `${top}%`, '--depth': depth }}>
                <div style={{ '--tilt': `${tilt}deg`, animationDelay: `${-i * 0.9}s` }}>
                  {kind === 'card' && <FlipCard key={shift} code={cards[(cards.indexOf(what) + shift) % cards.length]} width={px(width)} onTwist={startTwist} />}
                  {kind === 'piece' && <PieceSprite color={what[0]} type={what[1]} className="hub-piece hub-sprite" style={{ width: px(width) }} />}
                  {kind === 'spy' && <Magnifier className="hub-piece" style={{ width: px(width) }} />}
                </div>
              </div>
            ))}
            <div className="hub-mascot">
              <Avatar name="BimoGame" variant={0} mood="happy" className="w-full" />
            </div>
          </div>
          <div className="hub-copy">
            <p className="hub-eyebrow"><span className="hub-dot" aria-hidden="true" />Ruang main bareng teman</p>
            <h1 id="hub-title" className="hub-title">
              Bimo<span className="hub-title-accent">Game</span>
            </h1>
            <p className="hub-lead">Kartu, catur, tebak penyusup, dan survival melawan monster dalam satu tempat. Pilih mejamu, kirim kodenya, mulai.</p>
            <div className="hub-actions">
              <Link to="/flippycards" className="hub-cta">Main FlippyCards <ArrowRight className="size-4" aria-hidden="true" /></Link>
              <a href="#pilih-game" className="hub-link">Lihat semua game</a>
            </div>
            <ul className="hub-index" aria-label="Game di BimoGame">
              <li><b>FlippyCards</b><span className="is-live">Bisa dimainkan</span></li>
              <li><b>Chess</b><span className="is-live">Online & komputer</span></li>
              <li><b>Undercover</b><span>Pratinjau</span></li>
              <li><b>VOIDBOUND</b><span className="is-live">Akses awal</span></li>
            </ul>
          </div>
        </section>

        <section id="pilih-game" aria-labelledby="pilih" className="hub-games">
          <h2 id="pilih" className="sr-only">Pilih game</h2>

          <Link to="/flippycards" className="door door-flippy">
            <span className="door-fan" aria-hidden="true">
              {['y:skip:1', 'r:7:1', 'x:swap:1', 'g:3:1', 'b:reverse:1'].map((code, i) => (
                <span key={code} style={{ '--i': i - 2 }}><Card code={code} width={78} /></span>
              ))}
            </span>
            <span className="door-body">
              <span className="door-tag">Bisa dimainkan</span>
              <span className="door-name fc-name">FlippyCards</span>
              <span className="door-text">Lempar kartu warna-warni, teriak FLIP, tukar nasib pakai Jelly Swap. Online atau lawan komputer.</span>
              <span className="door-meta"><Users className="size-4" aria-hidden="true" />2–10 pemain · 6 arena</span>
              <span className="door-cta">Masuk arena <ArrowRight className="size-4" aria-hidden="true" /></span>
            </span>
            <span className="door-crowd" aria-hidden="true">
              {PLAYERS.map(([name, look]) => <Avatar key={name} name={name} variant={look} className="size-10" />)}
            </span>
          </Link>

          <Link to="/chess" className="door door-chess">
            <span className="chess-art" aria-hidden="true">
              <span className="chess-mini" />
              <PieceSprite color="b" type="q" className="chess-p p-bq" />
              <PieceSprite color="b" type="n" className="chess-p p-bn" />
              <PieceSprite color="w" type="p" className="chess-p p-wp" />
              <PieceSprite color="w" type="k" className="chess-p p-wk" />
            </span>
            <span className="door-body">
              <span className="door-tag">Online & komputer</span>
              <span className="door-name chess-name">Chess</span>
              <span className="door-text">Catur 3D dengan jam catur. Lawan teman lewat kode room, atau empat tingkat komputer.</span>
              <span className="door-cta">Main catur <ArrowRight className="size-4" aria-hidden="true" /></span>
            </span>
          </Link>

          <Link to="/undercover" className="door door-spy">
            <span className="door-spot" aria-hidden="true" />
            <Mask className="door-mask" />
            <span className="door-body">
              <span className="door-tag">Pratinjau</span>
              <span className="door-name spy-name">Undercover</span>
              <span className="door-text">Satu kata, satu penyusup. Siapa yang kata rahasianya beda?</span>
              <span className="door-cta">Buka berkas <ArrowRight className="size-4" aria-hidden="true" /></span>
            </span>
            <span className="door-stamp" aria-hidden="true">RAHASIA</span>
          </Link>

          <Link to="/voidbound" className="door door-void">
            <span className="void-art" aria-hidden="true">
              <span className="void-rune" />
              <span className="void-disc" />
              <span className="void-hole" />
              {VOID_EYES.map(([left, top, size], i) => (
                <span key={i} className="void-eye" style={{ left: `${left}%`, top: `${top}%`, '--s': size, animationDelay: `${-i * 0.7}s` }} />
              ))}
              {VOID_SPARKS.map(([left, top], i) => (
                <span key={i} className="void-spark" style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${-i * 0.45}s` }} />
              ))}
            </span>
            <span className="door-body">
              <span className="door-tag">Akses awal · main sendiri</span>
              <span className="door-name void-name">VOIDBOUND</span>
              <span className="door-text">Bertahan dari gelombang monster di Abyssal Shrine. Kumpulkan EXP, pilih upgrade, panggil Black Hole, kalahkan Abyssal Warden.</span>
              <span className="door-meta"><Users className="size-4" aria-hidden="true" />1 pemain · keyboard atau layar sentuh</span>
              <span className="door-cta">Masuki void <ArrowRight className="size-4" aria-hidden="true" /></span>
            </span>
          </Link>
        </section>
      </div>
      {twist && <Twist origin={twist} onDone={endTwist} />}
    </div>
  )
}
