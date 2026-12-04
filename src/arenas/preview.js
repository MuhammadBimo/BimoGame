// Gambar pratinjau arena, dirender satu per satu di Web Worker dan disimpan selama sesi.
import fontUrl from '@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2?url'

const cache = new Map()
const waiting = new Map()
let worker = null
let queue = Promise.resolve()
let counter = 0

function getWorker() {
  if (worker) return worker
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }) => {
    if (data.type !== 'preview') return
    waiting.get(data.id)?.(data.blob ? URL.createObjectURL(data.blob) : null)
    waiting.delete(data.id)
  }
  return worker
}

export function arenaPreview(arena, width = 480, height = 300) {
  const key = `${arena}:${width}x${height}`
  if (!cache.has(key)) {
    if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') {
      cache.set(key, Promise.resolve(null)) // gradasi cadangan tetap tampil
      return cache.get(key)
    }
    const job = queue.then(
      () =>
        new Promise((resolve) => {
          const id = ++counter
          waiting.set(id, resolve)
          getWorker().postMessage({ type: 'preview', id, arena, width, height, font: fontUrl })
        }),
    )
    queue = job.catch(() => {})
    cache.set(key, job.catch(() => null))
  }
  return cache.get(key)
}
