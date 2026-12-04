// Tampilan animasi: kartu terbang, teriakan aksi, dan confetti.
import { motion } from 'motion/react'
import { useState } from 'react'
import { Card } from './Card'
import { CardBack } from './CardBack'
import { COLORS, tiltOf } from './rules'
import { FLIGHT_S } from './useTableEffects'

export function Flights({ flights, width }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {flights.map(({ id, from, to, card, delay }) =>
        card ? (
          // lemparan: naik cepat lalu jatuh ke tumpukan (lengkung gravitasi), kartu miring 3D dan berputar sekali
          <motion.div
            key={id}
            className="absolute left-0 top-0 will-change-transform"
            style={{ marginLeft: -width / 2, marginTop: -width * 0.74, transformPerspective: 800 }}
            initial={{ x: from.x, y: from.y, rotate: 0, rotateX: 0, rotateY: 0, scale: 1.05, opacity: 0 }}
            animate={{
              x: [from.x, from.x + (to.x - from.x) * 0.55, to.x],
              y: [from.y, Math.min(from.y, to.y) - 90, to.y],
              rotate: [0, 160, 360 + tiltOf(card)],
              rotateX: [0, 38, 22],
              rotateY: [0, -18, 0],
              scale: [1.05, 1.3, 1],
              opacity: 1,
            }}
            transition={{
              duration: FLIGHT_S,
              delay,
              times: [0, 0.45, 1],
              ease: [[0.2, 0.75, 0.4, 1], [0.55, 0, 0.85, 0.4]],
              opacity: { duration: 0.01, delay },
            }}
          >
            <Card code={card} width={width} />
          </motion.div>
        ) : (
          // ambil kartu: punggung kartu meluncur ringan dari tumpukan ke pemain
          <motion.div
            key={id}
            className="absolute left-0 top-0 will-change-transform"
            style={{ marginLeft: -width / 2, marginTop: -width * 0.74 }}
            initial={{ x: from.x, y: from.y, rotate: -8, scale: 0.75, opacity: 0 }}
            animate={{ x: to.x, y: [from.y, Math.min(from.y, to.y) - 30, to.y], rotate: 190, scale: [0.75, 0.85, 0.5], opacity: [1, 1, 0.9] }}
            transition={{ duration: FLIGHT_S * 0.85, delay, ease: [0.3, 0.7, 0.4, 1], opacity: { duration: 0.01, delay } }}
          >
            <CardBack style={{ width }} title={false} />
          </motion.div>
        ),
      )}
    </div>
  )
}

export function Burst({ burst }) {
  if (!burst) return null
  return (
    <motion.p
      key={burst.id}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-[30%] z-40 text-center font-display text-5xl sm:text-7xl"
      style={{ color: '#fff', WebkitTextStroke: `10px ${burst.color}`, paintOrder: 'stroke fill' }}
      initial={{ scale: 0.2, rotate: -14, opacity: 0 }}
      animate={{ scale: [0.2, 1.25, 1], rotate: -6, opacity: [0, 1, 1] }}
      transition={{ duration: 0.45 }}
    >
      {burst.text}
    </motion.p>
  )
}

export function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 70 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.8,
      duration: 2 + Math.random() * 2,
      spin: Math.random() * 720 - 360,
      color: Object.values(COLORS)[i % 4].main,
    })),
  )
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-40 overflow-hidden motion-reduce:hidden">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute h-3 w-2 rounded-sm"
          style={{ left: `${p.left}%`, background: p.color }}
          initial={{ top: '-5%', rotate: 0 }}
          animate={{ top: '105%', rotate: p.spin, rotateX: p.spin * 2 }}
          transition={{ duration: p.duration, delay: p.delay, repeat: 1, ease: 'linear' }}
        />
      ))}
    </div>
  )
}
