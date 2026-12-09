// Nyx 3D yang interaktif di menu & layar pilih karakter. three.js dimuat belakangan (menu tampil dulu).
// Geser = putar, ketuk/Enter = sapa, kursor = ditengok. Bila WebGL tidak tersedia, jatuh ke Nyx 2D (NyxLive).
import { useEffect, useRef, useState } from 'react'
import { useVoidboundSettings } from '../save/useSettings'
import { NyxLive } from './NyxLive'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'reduced'

/** action: { name: 'orb'|'gravity'|'ult'|'dash', n } — ganti n untuk memutar ulang peragaan. */
export function Nyx3D({ action }) {
  const { graphics } = useVoidboundSettings()
  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const drag = useRef({ id: null, x: 0, moved: 0 })
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    let stage = null
    let observer = null
    let cancelled = false
    let canvas = null
    const lookAt = (event) => {
      const box = root.getBoundingClientRect()
      stage?.look(((event.clientX - (box.left + box.width / 2)) / innerWidth) * 2)
    }
    import('../render/nyxStage')
      .then(({ createNyxStage }) => {
        if (cancelled) return
        // kanvas baru tiap pemasangan: konteks WebGL yang sudah dilepas tidak bisa dipakai lagi
        canvas = document.createElement('canvas')
        canvas.setAttribute('aria-hidden', 'true')
        root.prepend(canvas)
        stage = createNyxStage(canvas, { quality: graphics, calm: calm() })
        stageRef.current = stage
        observer = new ResizeObserver(() => {
          if (canvas.clientWidth && canvas.clientHeight) stage.resize(canvas.clientWidth, canvas.clientHeight)
        })
        observer.observe(canvas)
        window.addEventListener('pointermove', lookAt, { passive: true })
        stage.whenReady.then(() => !cancelled && setReady(true))
      })
      .catch((error) => {
        console.error(error)
        canvas?.remove()
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
      window.removeEventListener('pointermove', lookAt)
      observer?.disconnect()
      stage?.dispose()
      stageRef.current = null
      canvas?.remove()
      setReady(false)
    }
  }, [graphics])

  useEffect(() => {
    if (action) stageRef.current?.act(action.name)
  }, [action])

  if (failed) return <NyxLive />

  const down = (event) => {
    drag.current = { id: event.pointerId, x: event.clientX, moved: 0 }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }
  const move = (event) => {
    const d = drag.current
    if (d.id !== event.pointerId) return
    const dx = event.clientX - d.x
    d.x = event.clientX
    d.moved += Math.abs(dx)
    stageRef.current?.rotate(dx * 0.012)
  }
  const up = () => {
    drag.current.id = null
  }

  return (
    <button
      ref={rootRef}
      type="button"
      className="vb-nyx vb-nyx3d"
      data-ready={ready || undefined}
      aria-label="Sapa Nyx (geser untuk memutar)"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      // ketukan setelah menyeret bukan sapaan
      onClick={() => drag.current.moved < 8 && stageRef.current?.poke()}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') stageRef.current?.rotate(-0.5)
        if (event.key === 'ArrowRight') stageRef.current?.rotate(0.5)
      }}
    />
  )
}
