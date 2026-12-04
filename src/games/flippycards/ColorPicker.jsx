// Pemilih warna untuk kartu spesial: empat "cat jelly" mengelilingi kartu yang dimainkan.
import { motion } from 'motion/react'
import { useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { Card } from './Card'
import { COLORS } from './rules'

const SPOTS = { r: [-1, -1], y: [1, -1], g: [-1, 1], b: [1, 1] }

export function ColorPicker({ card, onPick, onCancel }) {
  const [chosen, setChosen] = useState(null)
  const pick = (key) => {
    if (chosen) return
    setChosen(key)
    audioManager.sfx('shift')
    setTimeout(() => onPick(key), 260)
  }
  return (
    <div className="picker-backdrop" role="dialog" aria-modal="true" aria-label="Pilih warna berikutnya">
      <motion.div className="picker" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 20 }}>
        <p className="picker-title">Pilih warna</p>
        <div className="picker-wheel">
          <span className="picker-card" style={chosen ? { '--glow': COLORS[chosen].main } : undefined}><Card code={card} width={84} /></span>
          {Object.entries(COLORS).map(([key, color], i) => {
            const [x, y] = SPOTS[key]
            return (
              <motion.button
                key={key}
                type="button"
                autoFocus={i === 0}
                aria-label={color.name}
                aria-pressed={chosen === key}
                onClick={() => pick(key)}
                className="picker-blob"
                style={{ '--c': color.main, '--d': color.deep, left: `${50 + x * 33}%`, top: `${50 + y * 31}%` }}
                initial={{ scale: 0, x: '-50%', y: '-50%' }}
                animate={{ scale: chosen && chosen !== key ? 0.75 : chosen === key ? 1.25 : 1, opacity: chosen && chosen !== key ? 0.35 : 1, x: '-50%', y: '-50%' }}
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 420, damping: 18, delay: chosen ? 0 : i * 0.05 }}
              >
                <span>{color.name}</span>
              </motion.button>
            )
          })}
        </div>
        <button type="button" onClick={onCancel} className="press min-h-11 px-3 font-extrabold underline">Batal</button>
      </motion.div>
    </div>
  )
}
