import { useEffect, useState } from 'react'

// Tingkat grafis arena 3D. 'auto' memilih Hemat pada perangkat 4 inti / RAM <= 4 GB.
const KEY = 'bimogame:gfx'
export const QUALITY_LABELS = { full: 'Penuh', lite: 'Hemat', off: 'Mati' }

export function autoQuality() {
  const cores = navigator.hardwareConcurrency ?? 4
  const memory = navigator.deviceMemory ?? 4
  return cores <= 4 || memory <= 4 ? 'lite' : 'full'
}

export const storedQuality = () => localStorage.getItem(KEY) ?? 'auto'
export const resolveQuality = (value = storedQuality()) => (value === 'auto' ? autoQuality() : value)
export function saveQuality(value) {
  localStorage.setItem(KEY, value)
  window.dispatchEvent(new Event('bimogame:gfx'))
}

export function useGfxQuality() {
  const [quality, setQuality] = useState(resolveQuality)
  useEffect(() => {
    const sync = () => setQuality(resolveQuality())
    window.addEventListener('bimogame:gfx', sync)
    return () => window.removeEventListener('bimogame:gfx', sync)
  }, [])
  return quality
}
