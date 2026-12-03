// Jeda dramatis sebelum layar menang: lampu padam, sorot ke pemenang, jelly-nya maju ke tengah.
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { audioManager } from '@/audio/audioManager'
import { Avatar } from '@/components/art/Avatar'

export const FINALE_MS = 1900

/** at: posisi kursi pemenang relatif ke tengah arena. */
export function Finale({ name, variant, at }) {
  useEffect(() => {
    audioManager.sfx('drumroll')
  }, [])
  return (
    <div className="pointer-events-auto absolute inset-0 z-[42] overflow-clip" role="status" aria-label={`${name} menghabiskan semua kartu`}>
      <motion.div className="absolute inset-0 bg-[#07001a]" initial={{ opacity: 0 }} animate={{ opacity: 0.82 }} transition={{ duration: 0.35 }} />
      <div className="absolute left-1/2 top-[48%]">
        <motion.span aria-hidden="true" className="absolute -ml-40 -mt-40 size-80 rounded-full" style={{ background: 'radial-gradient(closest-side, rgb(255 236 170 / 0.75), transparent)' }} initial={{ x: at.x, y: at.y, scale: 0.4 }} animate={{ x: 0, y: 0, scale: [0.4, 0.9, 1.5] }} transition={{ duration: 1.5, ease: 'easeInOut' }} />
        <motion.div className="absolute -ml-16 -mt-20" initial={{ x: at.x, y: at.y, scale: 0.5 }} animate={{ x: 0, y: 0, scale: 1.25 }} transition={{ type: 'spring', stiffness: 130, damping: 15, delay: 0.25 }}>
          <Avatar name={name} variant={variant} mood="happy" className="size-32" />
        </motion.div>
      </div>
      <motion.p className="flippy-word absolute inset-x-0 top-[70%] text-center text-3xl sm:text-5xl" initial={{ opacity: 0, scale: 2 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, delay: 1 }}>
        KARTU HABIS!
      </motion.p>
    </div>
  )
}
