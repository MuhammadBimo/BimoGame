// Pembukaan: kartu muncul di tengah, berkumpul jadi deck, dikocok 3D, dibagi satu per satu.
// Hanya menampilkan: isi tangan sudah ditentukan sebelumnya (nanti oleh server).
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { CardBack } from './CardBack'

const GHOSTS = 24
const STEPS = [
  ['burst', 0],
  ['gather', 800],
  ['split', 1400],
  ['riffle', 1850],
  ['split', 2350],
  ['riffle', 2750],
  ['deal', 3350],
]
const LABELS = { burst: 'Kartu keluar!', gather: 'Menyusun deck…', split: 'Mengocok…', riffle: 'Mengocok…', deal: 'Membagi kartu…' }

function ghostPose(phase, i) {
  const angle = (i / GHOSTS) * Math.PI * 2
  const side = i % 2 ? 1 : -1
  const stack = { x: 0, y: -i * 0.9, rotate: 0, rotateY: 0, rotateX: 28, scale: 1, opacity: 1 }
  if (phase === 'burst') {
    return { x: Math.cos(angle) * (110 + (i % 3) * 38), y: Math.sin(angle) * (70 + (i % 3) * 22), rotate: (i * 47) % 360, rotateY: 360, rotateX: 0, scale: 0.85, opacity: 1 }
  }
  if (phase === 'split') return { ...stack, x: side * 66, y: -Math.floor(i / 2) * 1.8, rotate: side * 9, rotateY: side * -38 }
  if (phase === 'deal') return { ...stack, scale: 0.96 }
  return stack
}

/** targets: [{ id, x, y }] relatif ke tengah arena, urut giliran pembagian. */
export function Opening({ targets, handSize, cardWidth, onDealt, onDone }) {
  const reduced = useReducedMotion()
  const [phase, setPhase] = useState('burst')
  const total = targets.length * handSize
  const stagger = Math.max(34, Math.min(110, 2400 / Math.max(total, 1)))
  const deals = Array.from({ length: total }, (_, i) => ({ i, ...targets[i % targets.length] }))

  useEffect(() => {
    const timers = []
    const later = (ms, action) => timers.push(setTimeout(action, ms))
    if (reduced) {
      later(500, onDone)
      return () => timers.forEach(clearTimeout)
    }
    audioManager.sfx('burst')
    for (const [name, at] of STEPS.slice(1)) {
      later(at, () => {
        setPhase(name)
        if (name === 'gather') audioManager.sfx('gather')
        if (name === 'split') audioManager.sfx('shuffle')
      })
    }
    const dealAt = STEPS.at(-1)[1]
    for (let i = 0; i < total; i++) {
      later(dealAt + i * stagger, () => audioManager.sfx('dealOne'))
      later(dealAt + i * stagger + 330, () => onDealt(targets[i % targets.length].id))
    }
    later(dealAt + total * stagger + 520, onDone)
    return () => timers.forEach(clearTimeout)
    // sengaja hanya sekali: posisi dan jumlah kartu tetap selama pembukaan
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (reduced) return null
  const half = { marginLeft: -cardWidth / 2, marginTop: -cardWidth * 0.74 }

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[35] overflow-hidden" style={{ perspective: 900 }}>
      <div className="absolute left-1/2 top-[48%]">
        {Array.from({ length: GHOSTS }, (_, i) => (
          <motion.div
            key={i}
            className="absolute"
            style={{ ...half, zIndex: i }}
            initial={{ x: 0, y: 0, scale: 0.3, opacity: 0, rotate: 0, rotateY: 0 }}
            animate={ghostPose(phase, i)}
            transition={{ type: 'spring', stiffness: 190, damping: 19, delay: phase === 'riffle' ? i * 0.016 : phase === 'burst' ? i * 0.012 : 0 }}
          >
            <CardBack title={i === GHOSTS - 1} style={{ width: cardWidth }} />
          </motion.div>
        ))}
        {phase === 'deal' &&
          deals.map(({ i, x, y }) => (
            <motion.div
              key={`deal-${i}`}
              className="absolute"
              style={{ ...half, zIndex: GHOSTS + i }}
              initial={{ x: 0, y: -22, rotate: 0, rotateY: 0, scale: 1, opacity: 0 }}
              animate={{ x, y: [-22, Math.min(-22, y) - 55, y], rotate: 360 + ((i % 5) - 2) * 7, rotateY: [0, 55, 0], rotateX: [28, 40, 0], scale: [1, 1.15, 0.6], opacity: [1, 1, 0] }}
              transition={{ duration: 0.4, delay: (i * stagger) / 1000, ease: 'easeOut', opacity: { duration: 0.4, delay: (i * stagger) / 1000, times: [0, 0.88, 1] } }}
            >
              <CardBack title={false} style={{ width: cardWidth }} />
            </motion.div>
          ))}
      </div>
      <p className="arena-chip absolute left-1/2 top-[68%] -translate-x-1/2 font-display">{LABELS[phase]}</p>
    </div>
  )
}
