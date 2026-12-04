// Perayaan layar penuh. Variasi dipilih dari data permainan (bukan acak per perangkat),
// supaya nanti semua pemain melihat momen yang sama.
import { RotateCcw } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { audioManager } from '@/audio/audioManager'
import { Avatar } from '@/components/art/Avatar'
import { Button } from '@/components/ui/Button'
import { COLORS } from './rules'

const VARIANTS = ['sakura', 'arcade', 'neon', 'colorful']
const THEMES = { sakura: 'Sakura Festival', arcade: 'Japanese Arcade', neon: 'Neon Celebration', colorful: 'Colorful Carnival', frozen: 'Frozen Kingdom', royal: 'Royal Coliseum', tropical: 'Tropical Sunset', haunted: 'Haunted Carnival' }
const DECOR = Array.from({ length: 22 }, (_, i) => ({ id: i, left: (i * 41 + 7) % 100, delay: ((i * 17) % 30) / 10, duration: 4 + ((i * 7) % 30) / 10, size: 16 + ((i * 11) % 20) }))
const PALETTE = [...Object.values(COLORS).map((c) => c.main), '#ff9ccb', '#fff']
// angka "acak" yang tetap
const spread = (i, salt, max) => ((i * salt + salt * 7) % 997) % max

const CONFETTI = Array.from({ length: 150 }, (_, i) => ({
  id: i,
  left: spread(i, 61, 100),
  delay: spread(i, 37, 40) / 10,
  duration: 2.8 + spread(i, 13, 30) / 10,
  drift: spread(i, 29, 160) - 80,
  color: PALETTE[i % PALETTE.length],
}))

const FIREWORKS = [[18, 22, 0, '#ffe066'], [80, 18, 0.6, '#7ef0ff'], [30, 70, 1.1, '#ff9ccb'], [72, 66, 0.3, '#b6ff8a'], [50, 12, 0.9, '#fff']]
const TWINKLES = Array.from({ length: 26 }, (_, i) => ({ id: i, left: spread(i, 83, 100), top: spread(i, 47, 100), delay: spread(i, 19, 18) / 10, size: 10 + spread(i, 11, 14) }))

export function Victory({ winner, variant: look, isYou, seed, theme, stats, ranking, onAgain, onExit, againLabel = 'Main lagi', againDisabled = false, exitLabel = 'Ganti jumlah pemain' }) {
  // tema mengikuti arena; seed hanya cadangan
  const variant = theme ?? VARIANTS[seed % VARIANTS.length]
  useEffect(() => {
    audioManager.sfx(isYou ? 'fanfare' : 'lose')
    audioManager.celebrate(true) // musik perayaan menggantikan musik meja
    const timers = [700, 1500, 2400, 3300].map((ms) => setTimeout(() => audioManager.sfx('firework'), ms))
    return () => {
      timers.forEach(clearTimeout)
      audioManager.celebrate(false)
    }
  }, [isYou])

  return (
    <div role="dialog" aria-modal="true" aria-label="Hasil permainan" className={`victory victory-${variant}`} data-variant={variant}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
        {TWINKLES.map((t) => (
          <svg key={t.id} viewBox="0 0 10 10" className="twinkle" style={{ left: `${t.left}%`, top: `${t.top}%`, width: t.size, animationDelay: `${t.delay}s` }}>
            <path d="M5 0 6.300 3.700 10 5 6.300 6.300 5 10 3.700 6.300 0 5 3.700 3.700Z" fill="#fff" />
          </svg>
        ))}
        {/* hiasan khas tiap tema */}
        {DECOR.map((d) => (
          <i key={`decor-${d.id}`} className={`decor decor-${variant}`} style={{ left: `${d.left}%`, width: d.size, height: d.size, animationDelay: `${d.delay}s`, animationDuration: `${d.duration}s`, color: PALETTE[d.id % PALETTE.length] }} />
        ))}
        {FIREWORKS.map(([x, y, delay, color]) => (
          <span key={`${x}-${y}`} className="absolute" style={{ left: `${x}%`, top: `${y}%`, color }}>
            {Array.from({ length: 16 }, (_, i) => <i key={i} className="spark" style={{ '--a': `${i * 22.5}deg`, '--r': `${70 + (i % 2) * 45}px`, animationDelay: `${delay}s` }} />)}
          </span>
        ))}
        {CONFETTI.map((c) => (
          <i key={c.id} className="confetti" style={{ left: `${c.left}%`, background: c.color, '--drift': `${c.drift}px`, animationDelay: `${c.delay}s`, animationDuration: `${c.duration}s` }} />
        ))}
      </div>

      <p className="victory-theme">{THEMES[variant]}</p>
      <div className="victory-body relative flex w-full flex-col items-center justify-center gap-3 md:flex-row md:gap-10">
      <div className="flex flex-col items-center gap-2 sm:gap-4">
        <h2 aria-label="FLIPPY WINNER!" className="flippy-word victory-title flex flex-col items-center">
          {['FLIPPY', 'WINNER!'].map((word, row) => (
            <span key={word} aria-hidden="true" className="flex">
              {[...word].map((letter, i) => (
                <motion.span key={i} initial={{ y: -140, opacity: 0, rotate: -30 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 13, delay: 0.15 + row * 0.35 + i * 0.06 }}>
                  {letter}
                </motion.span>
              ))}
            </span>
          ))}
        </h2>
        <motion.div className="flex flex-col items-center gap-2" initial={{ scale: 0, rotate: 200 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.9 }}>
          <span className="rounded-full bg-white/25 p-3 shadow-[0_0_60px_18px_rgb(255_255_255/0.45)]"><Avatar name={winner} variant={look} mood="happy" className="victory-face" /></span>
          <p className="font-heading text-2xl font-extrabold [text-shadow:0_2px_10px_rgb(20_6_30/0.5)] sm:text-3xl">{winner}</p>
        </motion.div>
        <p className="rounded-full bg-black/45 px-4 py-1 font-extrabold">
          {isYou ? 'Kamu menang!' : 'GAME OVER, coba lagi'} · {stats.turns} giliran · {stats.thrown} kartu
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Button variant="matcha" icon={RotateCcw} onClick={onAgain} disabled={againDisabled} autoFocus>{againLabel}</Button>
          <Button variant="cream" onClick={onExit}>{exitLabel}</Button>
        </div>
      </div>
      {ranking}
      </div>
    </div>
  )
}
