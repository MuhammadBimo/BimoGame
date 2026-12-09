// Rasa Black Hole di luar kanvas: tepi layar menggelap, kilatan saat meledak, dan getar perangkat (HP yang
// mendukung navigator.vibrate; iPhone/Safari tidak). Hanya membaca state; getar ikut setelan "Screen Shake".
const PATTERN = {
  gather: [30, 80, 40, 70, 60, 60, 90],
  pull: [70, 170, 70, 170, 80, 150, 90, 140, 110, 120, 140, 90, 180],
  boom: [450, 60, 160],
}

export const stopVibration = () => navigator.vibrate?.(0)

export function createUltFeel(root, enabled) {
  let phase = ''
  return {
    /** panggil sekali per frame */
    frame(run) {
      const next = run.ult.active ? run.ult.phase : ''
      if (next === phase) return
      phase = next
      if (next) root.dataset.ult = next
      else delete root.dataset.ult
      if (PATTERN[next] && enabled()) navigator.vibrate?.(PATTERN[next])
    },
  }
}
