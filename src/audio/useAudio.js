import { useSyncExternalStore } from 'react'
import { audioManager } from './audioManager'

export function useAudio() {
  const state = useSyncExternalStore(audioManager.subscribe, audioManager.getSnapshot)
  return { ...state, manager: audioManager }
}
