// Tutorial opsional: 8 modul dengan simulasi kecil (mesin permainan asli), maju/mundur, PLAY ALL,
// dan progres tersimpan di perangkat. Tidak pernah dipaksakan.
import { useEffect, useRef, useState } from 'react'
import { createInput } from '../engine/input'
import { loadSettings, loadTutorial, markTutorialSeen } from '../save/storage'
import { drawDemo, nyxSprite } from '../tutorial/draw'
import { createDemo, MODULES, stepDemo, VIEW } from '../tutorial/modules'
import { ScreenFrame } from './ScreenFrame'

const STEP = 1 / 60
const AUTO_SECONDS = 12 // PLAY ALL: lama tiap modul

function MiniSim({ module, onStatus }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const g = canvas.getContext('2d')
    const nyx = nyxSprite()
    const input = createInput(window, loadSettings().keys)
    const user = { x: 0, z: 0, dash: false, ult: false }
    let pointer = null
    let demo = createDemo(module)
    let last = performance.now()
    let acc = 0
    let statusAt = 0
    let frame = 0

    const at = (event) => {
      const box = canvas.getBoundingClientRect()
      return { x: ((event.clientX - box.left) / box.width - 0.5) * VIEW.halfW * 2, z: ((event.clientY - box.top) / box.height - 0.5) * VIEW.halfD * 2 }
    }
    const down = (event) => {
      canvas.setPointerCapture(event.pointerId)
      pointer = at(event)
    }
    const move = (event) => {
      if (pointer) pointer = at(event)
    }
    const up = () => {
      pointer = null
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)

    const tick = (now) => {
      acc += Math.min(0.1, (now - last) / 1000)
      last = now
      while (acc >= STEP) {
        acc -= STEP
        input.read(user)
        if (pointer) {
          const dx = pointer.x - demo.run.player.x
          const dz = pointer.z - demo.run.player.z
          const d = Math.hypot(dx, dz)
          user.x = d > 0.4 ? dx / d : 0
          user.z = d > 0.4 ? dz / d : 0
        }
        stepDemo(demo, STEP, user)
      }
      // skenario diulang dari awal agar tidak menumpuk
      if (demo.t > 24) demo = createDemo(module)
      drawDemo(g, demo, nyx)
      if (now - statusAt > 250) {
        statusAt = now
        canvas.dataset.t = demo.t.toFixed(1)
        onStatus(module.status(demo.run))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      input.dispose()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
    }
  }, [module, onStatus])

  return <canvas ref={canvasRef} className="vb-demo" width="720" height="420" role="img" aria-label={`Simulasi ${module.title}`} />
}

export function Tutorial({ onBack }) {
  const [index, setIndex] = useState(null) // null = daftar modul
  const [playAll, setPlayAll] = useState(false)
  const [seen, setSeen] = useState(() => loadTutorial().seen)
  const [status, setStatus] = useState('')
  const module = index === null ? null : MODULES[index]

  const open = (i, all = false) => {
    setIndex(i)
    setPlayAll(all)
    setStatus('')
    setSeen(markTutorialSeen(MODULES[i].id).seen)
  }
  const exit = () => {
    setIndex(null)
    setPlayAll(false)
  }

  // di dalam modul, Esc kembali ke daftar modul (bukan langsung ke menu)
  useEffect(() => {
    if (index === null) return undefined
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      event.stopImmediatePropagation()
      exit()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [index])

  useEffect(() => {
    if (!playAll || index === null || index >= MODULES.length - 1) return undefined
    const timer = setTimeout(() => {
      setIndex(index + 1)
      setStatus('')
      setSeen(markTutorialSeen(MODULES[index + 1].id).seen)
    }, AUTO_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [playAll, index])

  if (!module) {
    return (
      <ScreenFrame key="list" title="TUTORIAL" eyebrow={`${seen.filter((id) => MODULES.some((m) => m.id === id)).length} dari ${MODULES.length} modul sudah dilihat`} onBack={onBack} className="vb-tutorial">
        <button type="button" className="vb-btn is-primary" onClick={() => open(0, true)}>▶ PLAY ALL</button>
        <ol className="vb-modules">
          {MODULES.map((m, i) => (
            <li key={m.id}>
              <button type="button" onClick={() => open(i)}>
                <span className="vb-module-n">{i + 1}</span>
                <span>{m.title}</span>
                <span className="vb-module-seen">{seen.includes(m.id) ? '✓ dilihat' : ''}</span>
              </button>
            </li>
          ))}
        </ol>
      </ScreenFrame>
    )
  }

  const last = index === MODULES.length - 1
  return (
    <ScreenFrame
      key="module"
      title={module.title}
      eyebrow={`Tutorial ${index + 1} / ${MODULES.length}${playAll ? ' · play all' : ''}`}
      onBack={exit}
      className="vb-tutorial is-module"
      footer={
        <>
          <button type="button" className="vb-btn" disabled={index === 0} onClick={() => open(index - 1)}>‹ PREVIOUS</button>
          <button type="button" className="vb-btn" onClick={exit}>EXIT</button>
          <button type="button" className="vb-btn is-primary" onClick={() => (last ? exit() : open(index + 1, playAll))}>{last ? 'SELESAI' : 'NEXT ›'}</button>
        </>
      }
    >
      <div className="vb-lesson">
        <figure>
          <MiniSim key={module.id} module={module} onStatus={setStatus} />
          <figcaption aria-live="off">{status}</figcaption>
        </figure>
        <div className="vb-lesson-text">
          {module.text.map((p) => <p key={p}>{p}</p>)}
          {module.hint && <p className="vb-note">{module.hint}</p>}
        </div>
      </div>
    </ScreenFrame>
  )
}
