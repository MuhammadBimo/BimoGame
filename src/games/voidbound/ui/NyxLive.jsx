// Nyx yang hidup (menu & layar karakter), tanpa three.js: melayang, mata mengikuti kursor/sentuhan, bereaksi
// saat diklik/diketuk, dan beberapa variasi idle. Kanvas hanya digambar ulang saat ekspresi atau lirikan
// berubah; gerak lainnya transform CSS, jadi ringan.
import { useEffect, useRef } from 'react'
import { drawNyx } from '../render/nyxArt'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'reduced'

const MOVES = {
  hop: [[{ transform: 'translateY(0) scale(1, 1)' }, { transform: 'translateY(4%) scale(1.12, 0.86)' }, { transform: 'translateY(-14%) scale(0.92, 1.1)' }, { transform: 'translateY(0) scale(1.06, 0.95)' }, { transform: 'translateY(0) scale(1, 1)' }], 620],
  spin: [[{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(360deg)' }], 800],
  jelly: [[{ transform: 'scale(1, 1)' }, { transform: 'scale(1.18, 0.82)' }, { transform: 'scale(0.9, 1.12)' }, { transform: 'scale(1.06, 0.95)' }, { transform: 'scale(1, 1)' }], 600],
  tilt: [[{ transform: 'rotate(0)' }, { transform: 'rotate(-11deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(0)' }], 1300],
}

export function NyxLive({ className = '' }) {
  const rootRef = useRef(null)
  const followRef = useRef(null)
  const actRef = useRef(null)
  const canvasRef = useRef(null)
  const api = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const g = canvas.getContext('2d')
    const state = { mode: 'open', lookX: 0, lookY: 0, x: 0, y: 0, tx: 0, ty: 0, held: 0 }
    const timers = new Set()
    let frame = 0
    let clicks = 0
    let drawn = ''

    const later = (fn, ms) => {
      const id = setTimeout(() => {
        timers.delete(id)
        fn()
      }, ms)
      timers.add(id)
    }
    const paint = () => {
      // lirikan dibulatkan supaya tidak digambar ulang tiap piksel gerakan kursor
      const lx = Math.round(state.lookX * 4) / 4
      const ly = Math.round(state.lookY * 4) / 4
      const key = `${state.mode}:${lx}:${ly}`
      if (key === drawn) return
      drawn = key
      g.clearRect(0, 0, canvas.width, canvas.height)
      drawNyx(g, state.mode, { x: lx, y: ly })
    }
    const face = (mode, ms) => {
      state.mode = mode
      paint()
      later(() => {
        state.mode = 'open'
        paint()
      }, ms)
    }
    const play = (name) => {
      if (calm()) return
      const [frames, duration] = MOVES[name]
      actRef.current.animate(frames, { duration, easing: 'ease-in-out' })
    }

    // mendekati posisi kursor secara halus; loop berhenti sendiri begitu sampai
    const follow = () => {
      state.x += (state.tx - state.x) * 0.08
      state.y += (state.ty - state.y) * 0.08
      followRef.current.style.transform = `translate(${state.x * 9}%, ${state.y * 6}%) rotate(${state.x * 5}deg)`
      frame = Math.abs(state.tx - state.x) + Math.abs(state.ty - state.y) > 0.004 ? requestAnimationFrame(follow) : 0
    }
    const lookAt = (event) => {
      const box = rootRef.current.getBoundingClientRect()
      const dx = (event.clientX - (box.left + box.width / 2)) / (innerWidth / 2)
      const dy = (event.clientY - (box.top + box.height / 2)) / (innerHeight / 2)
      state.lookX = Math.max(-1, Math.min(1, dx * 1.6))
      state.lookY = Math.max(-1, Math.min(1, dy * 1.6))
      state.held = performance.now()
      paint()
      if (calm()) return
      state.tx = Math.max(-1, Math.min(1, dx))
      state.ty = Math.max(-1, Math.min(1, dy))
      if (!frame) frame = requestAnimationFrame(follow)
    }

    const idle = () => {
      const pick = Math.floor(Math.random() * 5)
      if (pick === 0) face('blink', 140)
      else if (pick === 1) {
        face('blink', 110)
        later(() => face('blink', 110), 220)
      } else if (pick === 2) play('tilt')
      else if (pick === 3 && performance.now() - state.held > 2500) {
        // melihat-lihat sekitar
        state.lookX = Math.random() < 0.5 ? -1 : 1
        paint()
        later(() => {
          state.lookX = -state.lookX
          paint()
        }, 700)
        later(() => {
          state.lookX = 0
          paint()
        }, 1500)
      } else play('jelly')
      later(idle, 2200 + Math.random() * 2600)
    }

    api.current = {
      react() {
        const names = ['hop', 'spin', 'jelly']
        play(names[clicks++ % names.length])
        face(clicks % 3 === 2 ? 'blink' : 'focus', 700)
        rootRef.current.classList.remove('is-poked')
        void rootRef.current.offsetWidth
        rootRef.current.classList.add('is-poked')
      },
    }

    paint()
    later(idle, 1600)
    window.addEventListener('pointermove', lookAt, { passive: true })
    window.addEventListener('pointerdown', lookAt, { passive: true })
    return () => {
      window.removeEventListener('pointermove', lookAt)
      window.removeEventListener('pointerdown', lookAt)
      cancelAnimationFrame(frame)
      timers.forEach(clearTimeout)
    }
  }, [])

  return (
    <button ref={rootRef} type="button" className={`vb-nyx ${className}`} aria-label="Sapa Nyx" onClick={() => api.current?.react()}>
      <span className="vb-nyx-float">
        <span ref={followRef} className="vb-nyx-layer">
          <span ref={actRef} className="vb-nyx-layer">
            <canvas ref={canvasRef} width="512" height="512" />
          </span>
        </span>
      </span>
      <span className="vb-nyx-shadow" aria-hidden="true" />
      <span className="vb-nyx-sparks" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--i': i }} />)}
      </span>
    </button>
  )
}
