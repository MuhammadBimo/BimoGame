// Hook React untuk setelan VOIDBOUND. Mesin game menerima tingkat grafis yang sudah di-resolve.
import { useSyncExternalStore } from 'react'
import { useGfxQuality } from '@/arenas/quality'
import { loadSettings, resolveGraphics, saveSettings, subscribeSettings } from './storage'

/** { settings, graphics (low|medium|high yang benar-benar dipakai), save(patch) } */
export function useVoidboundSettings() {
  const settings = useSyncExternalStore(subscribeSettings, loadSettings, loadSettings)
  const siteQuality = useGfxQuality()
  return { settings, graphics: resolveGraphics(settings.graphics, siteQuality), save: saveSettings }
}
