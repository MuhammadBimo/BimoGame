import { motion } from 'motion/react'
import { COLORS } from './rules'

const PARTICLES = Array.from({ length: 34 }, (_, i) => {
  const angle = (i / 34) * Math.PI * 2
  const distance = 130 + ((i * 53) % 130)
  return { id: i, x: Math.cos(angle) * distance, y: Math.sin(angle) * distance * 0.7, color: Object.values(COLORS)[i % 4].main, size: 7 + (i % 4) * 3 }
})

// Peringatan besar saat seorang pemain tinggal satu kartu.
export function Flippy({ name, you }) {
  return (
    <div role="alert" className="pointer-events-none absolute inset-0 z-40 grid place-items-center overflow-hidden">
      <motion.div className="absolute inset-0" style={{ background: 'radial-gradient(circle, rgb(255 156 203 / 0.55), transparent 62%)' }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.4, 1, 0] }} transition={{ duration: 1.9 }} />
      {PARTICLES.map((p) => (
        <motion.span key={p.id} aria-hidden="true" className="absolute rounded-full" style={{ width: p.size, height: p.size, background: p.color, boxShadow: `0 0 12px ${p.color}` }} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: p.x, y: p.y, opacity: 0 }} transition={{ duration: 1.1, ease: 'easeOut' }} />
      ))}
      <motion.div className="relative text-center" initial={{ scale: 0.3, rotate: -16, opacity: 0 }} animate={{ scale: [0.3, 1.3, 1], rotate: [-16, 6, -4], opacity: 1 }} transition={{ duration: 0.55 }}>
        <p className="flippy-word text-6xl sm:text-8xl">FLIPPY!</p>
        <p className="arena-chip mt-3 inline-block !text-sm">{you ? 'Kartumu tinggal satu' : `${name} tinggal satu kartu`}</p>
      </motion.div>
    </div>
  )
}
