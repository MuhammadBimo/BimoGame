// Layar penuh browser (tidak semua perangkat mendukung, mis. Safari di iPhone).
import { useCallback, useSyncExternalStore } from 'react'

const subscribe = (listener) => {
  document.addEventListener('fullscreenchange', listener)
  return () => document.removeEventListener('fullscreenchange', listener)
}

export function useFullscreen() {
  const active = useSyncExternalStore(subscribe, () => Boolean(document.fullscreenElement), () => false)
  const supported = typeof document !== 'undefined' && Boolean(document.fullscreenEnabled)
  const toggle = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else {
        await document.documentElement.requestFullscreen()
        // di HP: usahakan landscape selama layar penuh (diabaikan bila tidak didukung)
        await screen.orientation?.lock?.('landscape')
      }
    } catch {
      /* ditolak browser: biarkan keadaan sekarang */
    }
  }, [])
  return { active, supported, toggle }
}
