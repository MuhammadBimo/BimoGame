// Arena 3D di thread terpisah. Membangun scene dan mengompilasi shader bisa memakan beberapa detik
// di laptop lemah; di sini kerja itu tidak membekukan kartu, animasi, dan tombol di halaman.
import { createStage } from './engine3d.js'
import { getArena } from './index.js'
import { loadArenaFont, startLoop } from './loop.js'

const raf = self.requestAnimationFrame ? (f) => self.requestAnimationFrame(f) : (f) => setTimeout(() => f(performance.now()), 16)
const caf = self.cancelAnimationFrame ? (id) => self.cancelAnimationFrame(id) : (id) => clearTimeout(id)

let stage = null
let stop = null
let visible = true

async function build({ canvas, arena, quality, dpr, font }) {
  await loadArenaFont(font)
  const scene = await getArena(arena).load()
  const created = createStage({ canvas, build: scene.default, quality, dpr })
  await created.ready
  return created
}

async function preview({ id, arena, width, height, font }) {
  try {
    const canvas = new OffscreenCanvas(width, height)
    // hemat: kompilasi shader jauh lebih cepat, dan di ukuran kecil bedanya tak terlihat
    const created = await build({ canvas, arena, quality: 'lite', dpr: 1.2, font })
    created.resize(width, height)
    created.render(2, 0.016)
    const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.82 })
    created.dispose()
    self.postMessage({ type: 'preview', id, blob })
  } catch (error) {
    self.postMessage({ type: 'preview', id, error: String(error) })
  }
}

self.onmessage = async ({ data }) => {
  if (data.type === 'preview') return preview(data)
  if (data.type === 'init') {
    try {
      stage = await build(data)
      stage.resize(data.width, data.height)
      stage.render(0, 0)
      stop = startLoop(stage, { isVisible: () => visible, raf, caf, onSlow: () => self.postMessage({ type: 'slow' }) })
      self.postMessage({ type: 'ready' })
    } catch (error) {
      self.postMessage({ type: 'failed', error: String(error) })
    }
    return
  }
  if (data.type === 'resize') stage?.resize(data.width, data.height)
  if (data.type === 'tint') stage?.setTint(data.hex, data.pulse, data.key)
  if (data.type === 'visible') visible = data.visible
  if (data.type === 'dispose') {
    stop?.()
    stage?.dispose()
    stage = null
    self.close()
  }
}
