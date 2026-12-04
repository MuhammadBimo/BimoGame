// Jelly yang keliaran di bagian bawah layar: bisa dicolek, diseret, dan dilempar.
// Posisi digerakkan langsung lewat DOM supaya tidak ada render ulang tiap frame.
import { useEffect, useRef, useState } from 'react'
import { audioManager } from '@/audio/audioManager'
import { JellyVillain } from '@/characters/jellyswap/JellyVillain'
import { useLaugh } from '@/characters/jellyswap/useLaugh'
import { Avatar } from './Avatar'
import './jellypals.css'

const PALS = [['Mochi', 1], ['Dango', 2], ['Yuzu', 3], ['Taro', 4], ['Sora', 5], ['Nana', 7]]
const GRAVITY = 0.7

// makin sering dicolek, makin kesal
const POKES = [
  { mood: 'happy', text: 'Hai!', sound: 'select' },
  { mood: 'think', text: 'Eh?', sound: 'select' },
  { mood: 'angry', text: 'Ih, apaan sih!', sound: 'caught' },
  { mood: 'angry', text: 'JANGAN GANGGU!', sound: 'caught' },
  { mood: 'cry', text: 'Huaaa, aku kabur!', sound: 'lose', flee: true },
]

const EVIL_POKES = [
  { text: 'Hehehe~', face: 'smirk' },
  { text: 'Mau diusilin?', face: 'wink' },
  { text: 'Kartumu lucu juga~', face: 'scheming' },
  { text: 'O-ho-ho-ho!', face: 'laugh' },
]

// daftar jelly yang sedang tampil, supaya si jahat bisa menakuti yang dekat
const crowd = new Set()

function Pal({ name, variant, index, size, villain = false }) {
  const ref = useRef(null)
  const body = useRef(null)
  const clear = useRef(null)
  const [look, setLook] = useState({ mood: 'idle', text: '' })
  const { level, laughing, laugh } = useLaugh()
  const [face, setFace] = useState('smirk')
  const holdUntil = useRef(0)
  const show = (expression, ms = 2200) => {
    holdUntil.current = performance.now() + ms
    setFace(expression)
  }
  // si jahat: ekspresinya berganti sendiri, dan tersenyum licik bila kursor mendekat
  useEffect(() => {
    if (!villain) return
    let timer
    const change = () => {
      if (performance.now() > holdUntil.current) {
        const faces = ['smirk', 'scheming', 'suspicious', 'wink', 'grin', 'laugh']
        setFace(faces[Math.floor(Math.random() * faces.length)])
      }
      timer = setTimeout(change, 2000 + Math.random() * 2600)
    }
    timer = setTimeout(change, 1800)
    const near = (event) => {
      if (performance.now() < holdUntil.current) return
      const box = ref.current.getBoundingClientRect()
      if (Math.hypot(event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2) < 150) {
        holdUntil.current = performance.now() + 2600
        setFace('smirk')
      }
    }
    window.addEventListener('pointermove', near, { passive: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointermove', near)
    }
  }, [villain])

  const react = (mood, text, sound, ms = 1800) => {
    clearTimeout(clear.current)
    setLook({ mood, text })
    if (sound) audioManager.sfx(sound)
    clear.current = setTimeout(() => setLook({ mood: 'idle', text: '' }), ms)
  }
  const reactRef = useRef(react)
  useEffect(() => {
    reactRef.current = react
  })

  useEffect(() => {
    const element = ref.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // berdiri di atas footer bila footer terlihat (ikut naik turun saat digulir), selain itu di dasar layar
    const floor = () => {
      const bottom = window.innerHeight - (window.innerWidth < 768 ? 66 : 4)
      const footer = document.querySelector('footer')?.getBoundingClientRect().top ?? Infinity
      return Math.min(bottom, footer) - size
    }
    const ceilingless = () => window.innerWidth - size
    const state = {
      x: ((index + 0.5) / PALS.length) * ceilingless(),
      y: floor(),
      vx: still ? 0 : (index % 2 ? 1 : -1) * (0.4 + (index % 3) * 0.25),
      vy: 0,
      held: false,
      moved: 0,
      pokes: 0,
      pokedAt: 0,
      flee: 0,
      last: null,
    }
    body.current = state
    let frame
    const self = {
      state,
      villain,
      scare: (direction) => {
        reactRef.current('shock', 'Kyaaa!', null, 1500)
        state.vy = -9
        state.vx = direction * 2.2
        state.flee = 35
      },
    }
    crowd.add(self)
    let nextScare = performance.now() + 2500

    let idle
    const tick = () => {
      // tersembunyi saat pertandingan: jangan membuang tenaga, cek lagi nanti
      if (document.querySelector('.game-window')) {
        idle = setTimeout(tick, 600)
        return
      }
      if (!state.held) {
        const ground = floor()
        state.vy += GRAVITY
        state.x += state.vx * (state.flee > 0 ? 7 : 1)
        state.y += state.vy
        if (state.flee > 0) state.flee -= 1
        if (state.x < 0 || state.x > ceilingless()) {
          state.x = Math.max(0, Math.min(ceilingless(), state.x))
          state.vx = -state.vx * 0.85
        }
        if (state.y >= ground) {
          if (state.vy > 13) reactRef.current('cry', villain ? 'Ih, awas ya~' : 'Aduh!', villain ? null : 'error')
          state.y = ground
          state.vy = state.vy > 6 ? -state.vy * 0.45 : 0
          // sehabis dilempar, melambat lalu jalan santai lagi
          if (Math.abs(state.vx) > 1.2) state.vx *= 0.9
          if (!still && state.vy === 0 && Math.random() < 0.004) state.vy = -6 - Math.random() * 7
          if (!still && Math.random() < 0.003) state.vx = -state.vx
        }
      }
      if (villain && !state.held && performance.now() > nextScare) {
        for (const other of crowd) {
          const dx = other.state.x - state.x
          if (other.villain || other.state.held || Math.abs(dx) > size + 14 || Math.abs(other.state.y - state.y) > size) continue
          other.scare(dx >= 0 ? 1 : -1)
          reactRef.current('idle', 'Hehehe~', null, 1500)
          nextScare = performance.now() + 4000
          break
        }
      }
      element.style.transform = `translate3d(${state.x}px, ${state.y}px, 0)`
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => {
      crowd.delete(self)
      cancelAnimationFrame(frame)
      clearTimeout(idle)
      clearTimeout(clear.current)
    }
  }, [index, size, villain])

  const down = (event) => {
    const state = body.current
    event.currentTarget.setPointerCapture(event.pointerId)
    state.held = true
    state.moved = 0
    state.last = { x: event.clientX, y: event.clientY }
    state.vx = 0
    state.vy = 0
  }

  const move = (event) => {
    const state = body.current
    if (!state.held) return
    const dx = event.clientX - state.last.x
    const dy = event.clientY - state.last.y
    state.last = { x: event.clientX, y: event.clientY }
    state.x += dx
    state.y += dy
    // kecepatan lemparan dari gerakan terakhir
    state.vx = dx
    state.vy = dy
    const before = state.moved
    state.moved += Math.abs(dx) + Math.abs(dy)
    if (before <= 8 && state.moved > 8) react('cry', villain ? 'Eh, turunin!' : 'Turunin aku!', 'select', 6000)
    if (villain && before <= 8 && state.moved > 8) show('suspicious', 4000)
  }

  const up = () => {
    const state = body.current
    if (!state.held) return
    state.held = false
    if (state.moved > 8) {
      state.vx = Math.max(-26, Math.min(26, state.vx))
      state.vy = Math.max(-30, Math.min(30, state.vy))
      react('angry', villain ? 'Kubalas nanti~' : 'Aku dilempar?!', 'draw')
      if (villain) show('scheming')
      return
    }
    // colekan
    const now = performance.now()
    state.pokes = now - state.pokedAt < 3500 ? state.pokes + 1 : 0
    state.pokedAt = now
    const list = villain ? EVIL_POKES : POKES
    const poke = list[Math.min(state.pokes, list.length - 1)]
    react(poke.mood, poke.text, poke.sound)
    if (villain) {
      show(poke.face)
      laugh()
    }
    state.vy = -8
    state.vx = state.vx >= 0 ? 0.6 : -0.6
    if (villain && state.pokes >= list.length - 1) state.pokes = -1
    if (poke.flee) {
      state.flee = 90
      state.vx = state.x > window.innerWidth / 2 ? -1.4 : 1.4
      state.pokes = 0
    }
  }

  return (
    <span ref={ref} className={`jelly-pal ${villain ? 'jelly-villain' : ''}`} data-pal={name} style={{ width: size, height: size }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {look.text && <span key={look.text} className="reaction-bubble">{look.text}</span>}
      {villain ? <JellyVillain expression={laughing && face !== 'wink' ? 'laugh' : face} mouthLevel={level} bouncing={laughing} followCursor className="w-full" /> : <Avatar name={name} variant={variant} mood={look.mood} />}
    </span>
  )
}

const KEY = 'bimogame:pals'

export function JellyPals() {
  const [on, setOn] = useState(() => localStorage.getItem(KEY) !== 'off')
  const [small] = useState(() => window.innerWidth < 768)

  useEffect(() => {
    const toggle = () => setOn((value) => {
      localStorage.setItem(KEY, value ? 'off' : 'on')
      return !value
    })
    window.addEventListener('bimogame:pals', toggle)
    return () => window.removeEventListener('bimogame:pals', toggle)
  }, [])

  if (!on) return null
  return (
    <div className="jelly-pals" aria-hidden="true">
      {PALS.slice(0, small ? 4 : 6).map(([name, variant], index) => (
        <Pal key={name} name={name} variant={variant} index={index} size={small ? 56 : 76} />
      ))}
      <Pal name="Si Jahat" index={2.5} size={small ? 66 : 92} villain />
    </div>
  )
}
