// Animasi kartu langka: peringatan, badai sedotan, ledakan, lalu kartu bertukar.
// Hanya transform dan opacity.
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { JellyVillain } from '@/characters/jellyswap/JellyVillain'
import { useLaugh } from '@/characters/jellyswap/useLaugh'
import { audioManager } from '@/audio/audioManager'
import { CardBack } from './CardBack'
import './jellyswap.css'

export const SWAP_MS = 5800
const PER_SIDE = 7
const MOTES = Array.from({ length: 36 }, (_, i) => ({
  id: i,
  angle: i * 47,
  distance: 180 + ((i * 71) % 220),
  delay: ((i * 13) % 24) / 20,
  size: 5 + (i % 4) * 3,
}))
const SPARKS = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2
  return { id: i, x: Math.cos(angle) * (170 + (i % 3) * 80), y: Math.sin(angle) * (130 + (i % 3) * 60) }
})
const BOLTS = [[-210, -90, -30], [190, -60, 35], [-170, 80, -120], [170, 100, 130]]

/** from/to: { name, x, y } relatif ke tengah arena. */
export function JellySwap({ from, to }) {
  const [phase, setPhase] = useState('appear') // appear -> suck -> implode -> trade
  const { level, laugh } = useLaugh()
  const [first] = useState(() => ['smirk', 'suspicious', 'wink'][Math.floor(Math.random() * 3)])
  const [face, setFace] = useState(first)

  useEffect(() => {
    audioManager.sfx('rare')
    const at = (ms, action) => setTimeout(action, ms)
    const timers = [
      at(550, () => setFace('scheming')),
      at(1150, () => {
        setPhase('suck')
        setFace('laugh')
        audioManager.sfx('vortex')
        laugh()
      }),
      at(3750, () => {
        setPhase('implode')
        audioManager.sfx('implode')
      }),
      at(4250, () => {
        setPhase('trade')
        setFace('victory')
        audioManager.sfx('swap')
      }),
    ]
    return () => timers.forEach(clearTimeout)
  }, [laugh])

  const piles = [{ key: 'a', home: from, away: to, turn: 1 }, { key: 'b', home: to, away: from, turn: -1 }]
  const storm = phase === 'suck' || phase === 'implode'

  return (
    <div role="alert" aria-label={`Jelly Swap: ${from.name} bertukar kartu dengan ${to.name}`} className={`swap-stage ${phase === 'suck' ? 'swap-quake' : ''}`}>
      <motion.div className="swap-dark" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.94, 0.94, 0] }} transition={{ duration: SWAP_MS / 1000, times: [0, 0.07, 0.9, 1] }} />
      <div aria-hidden="true" className="swap-flash" />

      <div className="absolute left-1/2 top-[48%]">
        {/* galaksi pusaran */}
        {storm && (
          <motion.div aria-hidden="true" className="swap-galaxy" initial={{ scale: 0, opacity: 0 }} animate={phase === 'implode' ? { scale: 0, opacity: 1 } : { scale: 1, opacity: 1 }} transition={{ duration: phase === 'implode' ? 0.45 : 0.8, ease: phase === 'implode' ? 'easeIn' : 'easeOut' }}>
            <div className="swap-spin" />
            <div className="swap-spin swap-spin-back" />
          </motion.div>
        )}
        {phase === 'suck' && MOTES.map((m) => (
          <span key={m.id} aria-hidden="true" className="swap-mote" style={{ '--a': `${m.angle}deg`, '--d': `${m.distance}px`, width: m.size, height: m.size, animationDelay: `${m.delay}s` }} />
        ))}
        {phase === 'suck' && BOLTS.map(([x, y, tilt], i) => (
          <svg key={i} aria-hidden="true" viewBox="0 0 40 120" className="swap-bolt" style={{ left: x, top: y, rotate: `${tilt}deg`, animationDelay: `${i * 0.17}s` }}>
            <path d="M24 0 6 52h12L8 120l30-80H24L36 0Z" fill="#fff" stroke="#ff7be0" strokeWidth="3" />
          </svg>
        ))}

        {piles.flatMap(({ key, home, away, turn }) =>
          Array.from({ length: PER_SIDE }, (_, i) => {
            const angle = (i / PER_SIDE) * Math.PI * 2 + (turn > 0 ? 0 : Math.PI / PER_SIDE)
            const spread = (i - (PER_SIDE - 1) / 2) * 11
            const pose = {
              appear: { x: home.x + spread, y: home.y, rotate: spread * 0.7, scale: 1, opacity: 1 },
              // spiral: mengitari pusat sambil mengecil
              suck: {
                x: [home.x, Math.cos(angle) * 190, Math.cos(angle + turn * 2.2) * 135, Math.cos(angle + turn * 4.4) * 88],
                y: [home.y, Math.sin(angle) * 130, Math.sin(angle + turn * 2.2) * 95, Math.sin(angle + turn * 4.4) * 62],
                rotate: turn * (720 + i * 50),
                scale: [1, 0.85, 0.7, 0.55],
                opacity: 1,
              },
              implode: { x: 0, y: 0, rotate: turn * 1100, scale: 0, opacity: 1 },
              trade: { x: [0, away.x * 0.55 + turn * 90, away.x + spread], y: [0, away.y * 0.55 - 90, away.y], rotate: turn * 1440 + spread * 0.7, scale: [0, 1.35, 0.9], opacity: [1, 1, 0] },
            }[phase]
            return (
              <motion.div
                key={key + i}
                className="absolute -ml-7 -mt-10 w-14"
                initial={{ x: home.x, y: home.y, scale: 1, opacity: 0 }}
                animate={pose}
                transition={{ type: 'tween', duration: { appear: 0.5, suck: 2.45, implode: 0.4, trade: 1.15 }[phase], delay: phase === 'implode' ? 0 : i * 0.04, ease: phase === 'implode' ? 'easeIn' : [0.45, 0, 0.25, 1], opacity: { duration: phase === 'trade' ? 1.3 : 0.2 } }}
              >
                <CardBack title={false} className="w-14" />
              </motion.div>
            )
          }),
        )}

        {/* ledakan saat pertukaran */}
        {phase === 'trade' && (
          <>
            {[0, 0.12, 0.26].map((delay) => (
              <motion.span key={delay} aria-hidden="true" className="swap-ring" initial={{ scale: 0.1, opacity: 1 }} animate={{ scale: 7, opacity: 0 }} transition={{ duration: 0.9, delay, ease: 'easeOut' }} />
            ))}
            {SPARKS.map((s) => (
              <motion.span key={s.id} aria-hidden="true" className="swap-spark" initial={{ x: 0, y: 0, scale: 1.4, opacity: 1 }} animate={{ x: s.x, y: s.y, scale: 0.2, opacity: 0 }} transition={{ duration: 1, ease: 'easeOut' }} />
            ))}
            <div aria-hidden="true" className="swap-flash swap-flash-center" />
          </>
        )}

        <motion.div
          className="absolute -ml-24 -mt-24 w-48"
          initial={{ scale: 0.1, opacity: 0, y: 140 }}
          animate={{
            appear: { scale: [0.1, 1.3, 1.05], opacity: 1, y: [140, -20, 0], rotate: [0, 8, -4] },
            suck: { scale: [1.05, 1.18, 1.12, 1.35], opacity: 1, y: -8, rotate: [-4, 5, -5, 0] },
            implode: { scale: 0.75, opacity: 1, y: 6, rotate: 0 },
            trade: { scale: [0.75, 1.65, 1.5, 0.3], opacity: [1, 1, 1, 0], y: [0, -26, -26, -50], rotate: [0, -7, 7, 20] },
          }[phase]}
          transition={{ duration: { appear: 0.8, suck: 2.5, implode: 0.4, trade: 1.5 }[phase], ease: 'easeOut' }}
        >
          <JellyVillain expression={face} mouthLevel={level} bouncing={phase === 'suck'} className="w-48" />
        </motion.div>
      </div>

      <motion.p className="swap-rare" initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.35, delay: 0.1 }}>★ RARE CARD ★</motion.p>
      <motion.p className="flippy-word absolute inset-x-0 top-[13%] text-center text-4xl sm:text-7xl" initial={{ scale: 0.3, opacity: 0, rotate: -12 }} animate={{ scale: [0.3, 1.2, 1], opacity: 1, rotate: -3 }} transition={{ duration: 0.5, delay: 0.3 }}>
        JELLY SWAP!
      </motion.p>
      <p className="arena-chip absolute left-1/2 top-[82%] -translate-x-1/2 !text-sm">{from.name} ⇄ {to.name}</p>
    </div>
  )
}
