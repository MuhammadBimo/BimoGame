// Lingkungan 3D di belakang kartu. Tidak menerima klik; kartu, kursi, dan tombol tetap DOM.
// Dirender di Web Worker (OffscreenCanvas) bila tersedia, supaya halaman tetap mulus saat arena dimuat.
import fontUrl from '@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2?url'
import { useEffect, useRef, useState } from 'react'
import { getArena } from './index'
import { reportSlow, useGfxQuality } from './quality'
import './arena3d.css'

const canWorker = typeof Worker !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype

/** Menjalankan arena di worker. Mengembalikan pengendali dengan send(pesan) dan dispose(). */
function workerStage(canvas, init, onReady) {
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
  const offscreen = canvas.transferControlToOffscreen()
  worker.onmessage = ({ data }) => {
    if (data.type === 'ready') onReady()
    if (data.type === 'slow') reportSlow()
  }
  worker.postMessage({ type: 'init', canvas: offscreen, font: fontUrl, ...init }, [offscreen])
  return {
    send: (message) => worker.postMessage(message),
    dispose() {
      worker.postMessage({ type: 'dispose' })
      // beri waktu melepas GPU, lalu pastikan berhenti
      setTimeout(() => worker.terminate(), 500)
    },
  }
}

/** Cadangan tanpa OffscreenCanvas: render di thread utama. */
function mainStage(canvas, init, onReady) {
  let disposed = false
  let stage = null
  let stop = null
  let visible = true
  const pending = []
  Promise.all([import('./engine3d.js'), import('./loop.js'), getArena(init.arena).load()]).then(async ([engine, loop, scene]) => {
    await loop.loadArenaFont()
    if (disposed) return
    stage = engine.createStage({ canvas, build: scene.default, quality: init.quality, dpr: init.dpr })
    await stage.ready
    if (disposed) return stage.dispose()
    stage.resize(init.width, init.height)
    pending.splice(0).forEach(handle)
    stage.render(0, 0)
    stop = loop.startLoop(stage, { isVisible: () => visible, raf: requestAnimationFrame, caf: cancelAnimationFrame, onSlow: reportSlow })
    onReady()
  }).catch(() => {}) // WebGL tidak tersedia: latar dan meja CSS tetap tampil
  function handle(message) {
    if (!stage) return pending.push(message)
    if (message.type === 'resize') stage.resize(message.width, message.height)
    if (message.type === 'tint') stage.setTint(message.hex, message.pulse, message.key)
    if (message.type === 'visible') visible = message.visible
  }
  return {
    send: handle,
    dispose() {
      disposed = true
      stop?.()
      stage?.dispose()
    },
  }
}

export function ArenaStage({ arena, tint, colorKey, burst = 0, className = '', onReady }) {
  const box = useRef(null)
  const readyRef = useRef(onReady)
  useEffect(() => {
    readyRef.current = onReady
  })
  const stage = useRef(null)
  const [ready, setReady] = useState(false)
  const quality = useGfxQuality()

  useEffect(() => {
    if (quality === 'off') return
    const host = box.current
    // kanvas dibuat di sini: transferControlToOffscreen hanya bisa sekali per kanvas
    const canvas = document.createElement('canvas')
    host.appendChild(canvas)
    const init = { arena, quality, dpr: window.devicePixelRatio || 1, width: host.clientWidth || 1, height: host.clientHeight || 1 }
    let created
    try {
      created = (canWorker ? workerStage : mainStage)(canvas, init, () => {
        setReady(true)
        readyRef.current?.()
      })
    } catch {
      return () => canvas.remove()
    }
    stage.current = created

    let shown = true
    let inView = true
    const visible = () => created.send({ type: 'visible', visible: shown && inView })
    const resize = new ResizeObserver(() => created.send({ type: 'resize', width: host.clientWidth, height: host.clientHeight }))
    resize.observe(host)
    const seen = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      visible()
    })
    seen.observe(host)
    const onVisibility = () => {
      shown = !document.hidden
      visible()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      resize.disconnect()
      seen.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      created.dispose()
      canvas.remove()
      stage.current = null
      setReady(false)
    }
  }, [arena, quality])

  useEffect(() => {
    if (tint) stage.current?.send({ type: 'tint', hex: tint, pulse: false, key: colorKey })
  }, [tint, colorKey, ready])
  useEffect(() => {
    if (burst && tint) stage.current?.send({ type: 'tint', hex: tint, pulse: true, key: colorKey })
    // hanya saat ada ledakan baru
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [burst])

  if (quality === 'off') return null
  return <div ref={box} aria-hidden="true" className={`arena-3d ${ready ? 'is-ready' : ''} ${className}`} />
}
