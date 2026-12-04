// Tawa Jelly Swap: dua rekaman di public/audio/jellyswap/ yang dipakai bergantian.
// Mulut karakter mengikuti keras suaranya.
import { audioManager } from '@/audio/audioManager'

const FILES = ['laugh1', 'laugh2']
export const LAUGHS = { laugh1: { label: 'Tawa 1' }, laugh2: { label: 'Tawa 2' } }

let turn = 0
let playing = null
const cache = new Map()

function load(ctx, name) {
  if (!cache.has(name)) {
    cache.set(name, (async () => {
      const response = await fetch(`/audio/jellyswap/${name}.mp3`)
      if (!response.ok) throw new Error(`audio ${name} tidak ada`)
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
      // samakan kerasnya kedua rekaman
      const peak = buffer.getChannelData(0).reduce((max, v) => Math.max(max, Math.abs(v)), 0.01)
      return { buffer, gain: Math.min(3, 0.95 / peak) }
    })().catch(() => {
      cache.delete(name)
      return null
    }))
  }
  return cache.get(name)
}

// bila suara dimatikan atau file gagal dimuat, mulut tetap bergerak
function silent(source) {
  const begin = performance.now()
  return { duration: 2, source, level: () => Math.abs(Math.sin((performance.now() - begin) / 55)) }
}

/** Tanpa nama: bergantian laugh1, laugh2. Mengembalikan { level, duration, source }. */
export async function playLaugh(name) {
  const output = audioManager.voiceOutput()
  if (!output) return silent('bisu')
  const { ctx, bus } = output
  const file = FILES.includes(name) ? name : FILES[turn++ % FILES.length]
  const sound = await load(ctx, file)
  if (!sound) return silent('gagal')

  playing?.stop() // jangan bertumpuk
  const player = ctx.createBufferSource()
  const analyser = ctx.createAnalyser()
  const volume = ctx.createGain()
  analyser.fftSize = 512
  const samples = new Float32Array(512)
  player.buffer = sound.buffer
  volume.gain.value = sound.gain
  player.connect(volume).connect(analyser).connect(bus)
  player.start()
  playing = player
  return {
    duration: sound.buffer.duration,
    source: file,
    level: () => {
      analyser.getFloatTimeDomainData(samples)
      return Math.min(1, Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length) * 4)
    },
  }
}
