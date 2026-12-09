// Volume efektif audio VOIDBOUND (terpisah dari BimoGame Radio / preferensi audio situs).
// Dipakai audio/engine.js: Master × Music dan Master × SFX dari setelan VOIDBOUND.
import { loadSettings, subscribeSettings } from '../save/storage'

export function volumes() {
  const s = loadSettings()
  return { music: s.master * s.music, sfx: s.master * s.sfx }
}

export const subscribeVolumes = (listener) => subscribeSettings(() => listener(volumes()))
