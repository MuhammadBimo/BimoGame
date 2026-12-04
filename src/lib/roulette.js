// Roulette ala mesin hadiah arcade: cepat, melambat bertahap, lalu berhenti tepat di hasil.
import { audioManager } from '@/audio/audioManager'

/** Bilangan bulat acak 0..n-1 yang adil (crypto, tanpa bias modulo). */
export function fairPick(n) {
  if (!globalThis.crypto?.getRandomValues) return Math.floor(Math.random() * n)
  const limit = Math.floor(0x100000000 / n) * n
  const box = new Uint32Array(1)
  do globalThis.crypto.getRandomValues(box)
  while (box[0] >= limit)
  return box[0] % n
}

/** Jeda tiap langkah: mulai 55 ms, tiap langkah 12% lebih lama, berhenti setelah ~2,6 detik. */
function schedule(reduced) {
  if (reduced) return [120, 160, 220]
  const gaps = []
  let gap = 55
  let total = 0
  while (total < 2600) {
    gaps.push(gap)
    total += gap
    gap *= gap < 140 ? 1.08 : 1.17
  }
  return gaps
}

/**
 * Memutar indeks 0..count-1 dan berhenti di `target`.
 * onStep(indeks) dipanggil tiap langkah; onDone() saat berhenti. Mengembalikan fungsi pembatal.
 */
export function spin({ count, target, onStep, onDone }) {
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const gaps = schedule(reduced)
  // mulai dari posisi yang membuat langkah terakhir jatuh tepat di target
  let index = (((target - gaps.length) % count) + count) % count
  let step = 0
  let timer = 0
  const next = () => {
    index = (index + 1) % count
    onStep(index)
    if (step === gaps.length - 1) {
      audioManager.sfx('rollWin')
      onDone?.()
      return
    }
    audioManager.sfx('rollTick')
    timer = setTimeout(next, gaps[++step])
  }
  timer = setTimeout(next, gaps[0])
  return () => clearTimeout(timer)
}
