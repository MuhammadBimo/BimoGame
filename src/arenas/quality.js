import { useEffect, useState } from 'react'

// Tingkat grafis:
//   full    = Tinggi: arena 3D lengkap (bayangan, glow, pantulan).
//   lite    = Performa: arena 3D tanpa efek berat.
//   reduced = Efek dikurangi: tanpa arena 3D, partikel, dan animasi dekoratif (nilai lama 'off' ikut ke sini).
//   auto    = memilih dari spesifikasi perangkat, lalu turun sendiri bila arena terukur lambat.
const KEY = 'bimogame:gfx'
const DOWNGRADE = 'bimogame:gfx-auto' // hasil ukur di sesi ini
export const QUALITY_CHOICES = ['auto', 'full', 'lite', 'reduced']
export const QUALITY_LABELS = { auto: 'Otomatis', full: 'Tinggi', lite: 'Performa', reduced: 'Efek dikurangi' }
export const QUALITY_HINTS = {
  auto: 'Menyesuaikan perangkat dan performa nyata.',
  full: 'Bayangan, cahaya glow, dan pantulan.',
  lite: 'Arena 3D tanpa efek berat.',
  reduced: 'Tanpa arena 3D dan partikel hiasan.',
}

export function autoQuality() {
  if (sessionStorage.getItem(DOWNGRADE)) return sessionStorage.getItem(DOWNGRADE)
  const cores = navigator.hardwareConcurrency ?? 4
  const memory = navigator.deviceMemory ?? 4
  return cores <= 4 || memory <= 4 ? 'lite' : 'full'
}

export const storedQuality = () => {
  const value = localStorage.getItem(KEY) ?? 'auto'
  return value === 'off' ? 'reduced' : value
}
export const resolveQuality = (value = storedQuality()) => (value === 'auto' ? autoQuality() : value)
export const isReducedFx = () => resolveQuality() === 'reduced'
/** Untuk komponen 3D: 'off' bila arena tidak dipakai. */
export const renderQuality = (value = resolveQuality()) => (value === 'reduced' ? 'off' : value)

const notify = () => window.dispatchEvent(new Event('bimogame:gfx'))
export function saveQuality(value) {
  localStorage.setItem(KEY, value)
  sessionStorage.removeItem(DOWNGRADE)
  notify()
}

/** Dipanggil saat arena terukur lambat. Hanya berlaku bila pemain memilih Otomatis. */
export function reportSlow() {
  if (storedQuality() !== 'auto') return false
  const now = autoQuality()
  const next = now === 'full' ? 'lite' : now === 'lite' ? 'reduced' : null
  if (!next) return false
  sessionStorage.setItem(DOWNGRADE, next)
  notify()
  return true
}

function useResolved(map) {
  const [value, setValue] = useState(() => map(resolveQuality()))
  useEffect(() => {
    const sync = () => setValue(map(resolveQuality()))
    window.addEventListener('bimogame:gfx', sync)
    return () => window.removeEventListener('bimogame:gfx', sync)
  }, [map])
  return value
}

/** Kualitas render arena 3D: 'full' | 'lite' | 'off'. */
export const useGfxQuality = () => useResolved(renderQuality)
/** true bila efek hiasan (partikel, animasi dekoratif) sebaiknya dikurangi. */
const reducedOf = (q) => q === 'reduced'
export const useReducedFx = () => useResolved(reducedOf)
