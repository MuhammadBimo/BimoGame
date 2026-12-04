import { useEffect } from 'react'
import { useAudio } from '@/audio/useAudio'

/** Bunyi klik untuk semua tombol, sama seperti di bagian lain BimoGame (papan punya bunyi langkah sendiri). */
export function useChessSounds() {
  const { manager } = useAudio()
  useEffect(() => {
    manager.setContext('chess')
  }, [manager])
  useEffect(() => {
    const tap = (e) => {
      const target = e.target.closest?.('button')
      if (target && !target.disabled && !target.closest('[data-silent]')) manager.sfx('click')
    }
    window.addEventListener('pointerdown', tap)
    return () => window.removeEventListener('pointerdown', tap)
  }, [manager])
}
