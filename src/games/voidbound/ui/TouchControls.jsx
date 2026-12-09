// Joystick virtual (separuh kiri layar, muncul di titik sentuh) untuk layar sentuh.
// Posisi kenop ditulis langsung ke style (tanpa setState), arah dikirim ke input mesin.
import { useRef } from 'react'

const RADIUS = 56 // px, jangkauan kenop pada kepekaan 100%
const DEADZONE = 0.12

export function TouchControls({ gameRef, sensitivity = 1 }) {
  const baseRef = useRef(null)
  const knobRef = useRef(null)
  const touch = useRef({ id: null, x: 0, y: 0 })

  const move = (event) => {
    const dx = event.clientX - touch.current.x
    const dy = event.clientY - touch.current.y
    const len = Math.hypot(dx, dy)
    // makin peka = kecepatan penuh tercapai dengan geseran lebih pendek
    const radius = RADIUS / sensitivity
    const clamped = Math.min(len, radius)
    const nx = len ? dx / len : 0
    const ny = len ? dy / len : 0
    knobRef.current.style.transform = `translate(${nx * clamped}px, ${ny * clamped}px)`
    // zona mati lalu skala ulang, supaya gerak pelan tetap mungkin
    const mag = clamped / radius
    const strength = mag < DEADZONE ? 0 : (mag - DEADZONE) / (1 - DEADZONE)
    gameRef.current?.input.setStick(nx * strength, ny * strength, true)
  }

  const end = (event) => {
    if (event.pointerId !== touch.current.id) return
    touch.current.id = null
    baseRef.current.classList.remove('is-on')
    knobRef.current.style.transform = ''
    gameRef.current?.input.setStick(0, 0, false)
  }

  return (
    <div
      className="vb-stick-zone"
      onPointerDown={(event) => {
        if (touch.current.id !== null) return
        touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
        event.currentTarget.setPointerCapture(event.pointerId)
        const base = baseRef.current
        base.style.left = `${event.clientX}px`
        base.style.top = `${event.clientY}px`
        base.classList.add('is-on')
        move(event)
      }}
      onPointerMove={(event) => {
        if (event.pointerId === touch.current.id) move(event)
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      <div ref={baseRef} className="vb-stick" aria-hidden="true">
        <div ref={knobRef} className="vb-stick-knob" />
      </div>
    </div>
  )
}
