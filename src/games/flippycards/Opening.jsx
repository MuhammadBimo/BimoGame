// Ritual pembukaan: deck turun, dikocok berkelompok, dibagi, lalu kartu pertama dibuka.
// Hanya menampilkan data permainan; hasil bagi dan kartu pertama sudah ditentukan sebelumnya.
// Hanya transform dan opacity, dan punggung kartunya versi CSS ringan.
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { Card } from './Card'
import { COLORS, parseCard } from './rules'
import './opening.css'

const GHOSTS = 24
// [fase, mulai (ms), suara]
const SHUFFLE = [
  ['intro', 0, 'gameStart'],
  ['lift', 650, 'whoosh'],
  ['groups', 1150, 'shuffle'],
  ['cross', 1650, 'whoosh'],
  ['split', 2150, null],
  ['riffle', 2550, 'shuffle'],
  ['stack', 3150, 'impact'],
]
const DEAL_AT = 3750
const LABELS = { intro: 'Bersiap…', lift: 'Mengocok…', groups: 'Mengocok…', cross: 'Mengocok…', split: 'Mengocok…', riffle: 'Mengocok…', stack: 'Siap dibagikan', deal: 'Membagi kartu…' }

function pose(phase, i) {
  const group = i % 3 // 0 kiri, 1 tengah, 2 kanan
  const row = Math.floor(i / 3)
  const half = i % 2 ? 1 : -1
  const stacked = { x: 0, y: -i * 0.9, z: 0, rotate: 0, rotateX: 34, rotateY: 0, scale: 1.2, opacity: 1 }
  switch (phase) {
    case 'intro':
      return stacked
    case 'lift':
      return { ...stacked, x: Math.sin(i) * 26, y: -40 - i * 5, rotate: (i - GHOSTS / 2) * 5, rotateX: 10, rotateY: 360 }
    case 'groups':
      return { ...stacked, x: (group - 1) * 118, y: -row * 3 - (group === 1 ? 46 : 0), rotate: (group - 1) * 16, rotateX: 22, rotateY: (group - 1) * -42, scale: 1.1 }
    case 'cross': // kiri dan kanan bertukar tempat lewat jalur atas-bawah, tengah turun
      return { ...stacked, x: [(group - 1) * 118, 0, (1 - group) * 118], y: [-row * 3, (group - 1) * 62 - row * 3, -row * 3], rotate: (1 - group) * 22, rotateX: [22, 50, 22], rotateY: [0, 180 * (group - 1), 360 * (group - 1)], scale: 1.1 }
    case 'split':
      return { ...stacked, x: half * 78, y: -row * 4, rotate: half * 12, rotateX: 18, rotateY: half * -46 }
    case 'riffle':
      return { ...stacked, x: [half * 78, half * 16, 0], y: [-row * 4, -34 - i, -i * 0.9], rotate: [half * 12, half * 5, 0] }
    default:
      return stacked
  }
}

/** targets: [{ id, x, y }] relatif ke tengah arena, urut giliran. discard: { x, y } posisi buangan. */
export function Opening({ targets, handSize, cardWidth, discard, topCard, firstName, onDealt, onDone }) {
  const reduced = useReducedMotion()
  const [phase, setPhase] = useState('intro')
  const total = targets.length * handSize
  const stagger = Math.max(34, Math.min(120, 2300 / Math.max(total, 1)))
  const deals = Array.from({ length: total }, (_, i) => ({ i, ...targets[i % targets.length] }))
  const revealAt = DEAL_AT + total * stagger + 520
  const finished = useRef(false)

  const finish = () => {
    if (finished.current) return
    finished.current = true
    onDone()
  }

  const timers = useRef([])
  useEffect(() => {
    const later = (ms, action) => timers.current.push(setTimeout(action, ms))
    if (reduced) {
      later(500, finish)
    } else {
      for (const [name, at, sound] of SHUFFLE) {
        later(at, () => {
          setPhase(name)
          if (sound) audioManager.sfx(sound)
        })
      }
      later(DEAL_AT, () => setPhase('deal'))
      for (let i = 0; i < total; i++) {
        later(DEAL_AT + i * stagger, () => audioManager.sfx(i === total - 1 ? 'lastDeal' : 'dealOne'))
      }
      // hitungan kartu diperbarui sekali per putaran bagi (bukan per kartu): tiap pembaruan me-render ulang seluruh meja
      const lap = targets.length
      for (let k = 0; k < handSize; k++) {
        later(DEAL_AT + ((k + 1) * lap - 1) * stagger + 330, () => onDealt(targets.map((t) => t.id)))
      }
      later(revealAt, () => {
        setPhase('reveal')
        audioManager.sfx('reveal')
      })
      later(revealAt + 1850, finish)
    }
    const pending = timers.current
    return () => {
      pending.forEach(clearTimeout)
      pending.length = 0
    }
    // sengaja hanya sekali: posisi dan jumlah kartu tetap selama pembukaan
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (reduced) return null

  const size = { width: cardWidth, height: cardWidth * 1.47, marginLeft: -cardWidth / 2, marginTop: -cardWidth * 0.73 }
  const top = parseCard(topCard)
  const glow = top.isWild ? '#c78bff' : COLORS[top.color].main
  const shuffling = ['lift', 'groups', 'cross', 'split', 'riffle'].includes(phase)

  return (
    <div className="opening">
      <motion.div aria-hidden="true" className="opening-dim" initial={{ opacity: 0 }} animate={{ opacity: phase === 'reveal' ? 0.55 : 1 }} transition={{ duration: 0.6 }} />
      <div aria-hidden="true" className="absolute left-1/2 top-[48%]">
        {phase === 'stack' && <span className="opening-shock" />}
        {shuffling && Array.from({ length: 14 }, (_, i) => <span key={i} className="opening-mote" style={{ '--a': `${i * 26}deg`, animationDelay: `${(i % 7) * 0.12}s` }} />)}

        {phase !== 'reveal' &&
          Array.from({ length: GHOSTS }, (_, i) => (
            <motion.div
              key={i}
              className={`absolute ${shuffling ? 'opening-trail' : ''}`}
              // will-change: punggung kartu digambar sekali lalu hanya diputar/diskalakan GPU (tanpa raster ulang tiap frame)
              style={{ ...size, zIndex: phase === 'cross' && i % 3 === 0 ? GHOSTS * 2 : i, transformPerspective: 900, willChange: 'transform' }}
              initial={{ x: 0, y: -260, scale: 0.4, opacity: 0, rotate: -40, rotateX: 0, rotateY: 0 }}
              animate={phase === 'deal' ? { ...pose('stack', i), scale: 1 } : pose(phase, i)}
              transition={
                phase === 'stack' || phase === 'intro'
                  ? { type: 'spring', stiffness: 320, damping: 15, delay: i * 0.008 }
                  : { type: 'tween', duration: 0.46, ease: [0.45, 0, 0.2, 1], delay: phase === 'riffle' ? i * 0.012 : i * 0.004 }
              }
            >
              <span className="back-lite" />
            </motion.div>
          ))}

        {/* bagi kartu: animasi CSS (berjalan di compositor, tanpa JavaScript per frame) */}
        {phase === 'deal' &&
          deals.map(({ i, x, y }) => {
            const last = i === total - 1
            const vars = {
              ...size,
              zIndex: GHOSTS + i,
              '--x': `${x}px`,
              '--y': `${y}px`,
              '--peak': `${Math.min(-22, y) - (last ? 130 : 55)}px`,
              '--rot': `${(last ? 720 : 360) + ((i % 5) - 2) * 7}deg`,
              '--s': last ? 1.7 : 1.15,
              animationDelay: `${i * stagger}ms`,
              animationDuration: last ? '600ms' : '400ms',
            }
            return (
              <div key={`deal-${i}`} className="absolute deal-card" style={vars}>
                <span className={`back-lite ${last ? 'back-last' : ''}`} />
              </div>
            )
          })}

        {phase === 'reveal' && (
          <motion.div className="absolute" style={{ ...size, zIndex: 80 }} initial={{ x: 0, y: 0, scale: 1 }} animate={{ x: [0, 0, discard.x], y: [0, -30, discard.y], scale: [1, 1.9, 1] }} transition={{ duration: 1.75, times: [0, 0.45, 1], ease: 'easeInOut' }}>
            <span className="opening-glow" style={{ background: `radial-gradient(closest-side, ${glow}, transparent)` }} />
            <motion.div className="flip3d" initial={{ rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ duration: 0.65, delay: 0.18, ease: [0.3, 1.4, 0.5, 1] }}>
              <span className="flip3d-face"><Card code={topCard} width={cardWidth} /></span>
              <span className="flip3d-face flip3d-back"><span className="back-lite" /></span>
            </motion.div>
          </motion.div>
        )}
      </div>

      {phase === 'reveal' ? (
        <motion.div role="status" className="absolute inset-x-0 top-[17%] flex flex-col items-center gap-2 px-3 text-center" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 15, delay: 0.35 }}>
          <p className="flippy-word text-3xl sm:text-6xl">LET THE GAME BEGIN!</p>
          <p className="arena-chip !text-sm">{firstName} jalan duluan</p>
        </motion.div>
      ) : (
        <p className="arena-chip absolute left-1/2 top-[70%] -translate-x-1/2">{LABELS[phase]}</p>
      )}
      <button type="button" className="opening-skip press" onClick={finish}>Lewati</button>
    </div>
  )
}
