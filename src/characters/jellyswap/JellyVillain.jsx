// Satu karakter Jelly Swap untuk semua tempat. Bagian wajah digambar ulang lewat DOM
// (tanpa render React per frame); gerak badan memakai transform pada elemen HTML.
import { useEffect, useId, useRef } from 'react'
import { EXPRESSIONS, NUMERIC } from './expressions'
import './villain.css'

const BODY = 'M100 14C58 14 36 56 26 98 14 128 12 168 48 168c16 0 20-10 34-7s20 13 42 9 22-13 38-9 28-12 20-32C168 74 146 14 100 14Z'
const BUBBLES = [[52, 128, 7], [64, 148, 3.5], [150, 120, 5], [140, 146, 8], [160, 142, 3], [112, 36, 3], [128, 46, 5], [44, 108, 3]]
const n = (v) => Math.round(v * 10) / 10

// mata almond miring; side -1 = kiri
function eyeShape(cx, side, open) {
  const outer = [cx + side * 23, 82]
  const inner = [cx - side * 19, 92]
  return `M${outer[0]} ${outer[1]}Q${cx} ${n(87 - 28 * open)} ${inner[0]} ${inner[1]}Q${cx} ${n(87 + 22 * open)} ${outer[0]} ${outer[1]}Z`
}

function mouthShapes({ mw, mo, ms, skew }) {
  const left = [100 - mw, 124 - ms * 0.5 + skew * 0.3]
  const right = [100 + mw, 124 - ms * 0.5 - skew]
  const top = [100, 124 + ms * 0.6]
  const bottom = [100, 124 + ms * 0.6 + mo * 1.7]
  const point = (c, t) => [0, 1].map((i) => (1 - t) ** 2 * left[i] + 2 * (1 - t) * t * c[i] + t ** 2 * right[i])
  const teeth = (curve, depth) => {
    const edge = []
    for (let i = 0; i <= 12; i++) {
      const [x, y] = point(curve, i / 12)
      edge.push(`${n(x)} ${n(y + (i % 2 ? depth : 0.5))}`)
    }
    const [mx, my] = point(curve, 0.5)
    return `M${n(left[0])} ${n(left[1] - 8)}L${edge.join('L')}L${n(right[0])} ${n(right[1] - 8)}Q${n(mx)} ${n(my - 8 * Math.sign(depth))} ${n(left[0])} ${n(left[1] - 8)}Z`
  }
  const shape = `M${n(left[0])} ${n(left[1])}Q${n(top[0])} ${n(top[1])} ${n(right[0])} ${n(right[1])}Q${n(bottom[0])} ${n(bottom[1])} ${n(left[0])} ${n(left[1])}Z`
  return { shape, upper: teeth(top, Math.min(11, mo * 0.55 + 3)), lower: mo > 9 ? teeth(bottom, -Math.min(8, mo * 0.3)) : '' }
}

/**
 * expression: kunci EXPRESSIONS · followCursor: bola mata mengikuti penunjuk
 * mouthLevel: ref berisi fungsi () => 0..1 untuk sinkron suara
 */
export function JellyVillain({ expression = 'smirk', followCursor = false, mouthLevel, bouncing = false, still = false, className = '' }) {
  const id = useId()
  const root = useRef(null)
  const parts = useRef({})
  const target = useRef(EXPRESSIONS[expression])
  const wake = useRef(() => {})
  const part = (name) => (element) => {
    parts.current[name] = element
  }

  useEffect(() => {
    target.current = EXPRESSIONS[expression]
    wake.current()
  }, [expression])

  useEffect(() => {
    const current = { ...target.current }
    const cursor = { x: 0, y: 0 }
    let blink = 0
    let blinkAt = 0 // diisi pada frame pertama
    let frame = 0
    let visible = true
    const set = (name, attribute, value) => parts.current[name]?.setAttribute(attribute, value)

    const draw = (now) => {
      frame = 0
      let moving = false
      for (const key of NUMERIC) {
        const delta = target.current[key] - current[key]
        if (Math.abs(delta) > 0.01) moving = true
        current[key] += delta * 0.2
      }
      if (!blinkAt) blinkAt = now + 1500
      if (!still && now > blinkAt) {
        blink = 1
        blinkAt = now + 2200 + Math.random() * 2600
      }
      if (blink > 0) {
        blink = Math.max(0, blink - 0.11)
        moving = true
      }
      const lid = 1 - Math.sin((1 - blink) * Math.PI) * (blink > 0 ? 1 : 0)
      const level = mouthLevel?.current?.()
      if (level != null) moving = true

      const lookX = followCursor ? cursor.x : current.lookX
      const lookY = followCursor ? cursor.y : current.lookY
      for (const [side, key, cx] of [[-1, 'L', 70], [1, 'R', 130]]) {
        const open = Math.max(0.04, current[`eye${key}`] * lid)
        const happy = current[`happy${key}`]
        const shape = eyeShape(cx, side, open)
        set(`eye${key}`, 'd', shape)
        set(`clip${key}`, 'd', shape)
        set(`open${key}`, 'opacity', n(1 - happy))
        set(`happy${key}`, 'opacity', n(happy))
        set(`pupil${key}`, 'transform', `translate(${n(cx + lookX * 8)} ${n(87 + lookY * 5)})`)
        const lift = current[`lift${key}`]
        const tilt = current[`brow${key}`]
        const outer = cx + side * 26
        const inner = cx - side * 20
        set(`brow${key}`, 'd', `M${outer} ${n(68 - tilt * 0.5 - lift)}Q${cx} ${n(60 - lift)} ${inner} ${n(68 + tilt * 0.8 - lift)}`)
      }
      const mouth = mouthShapes(level == null ? current : { ...current, mo: 5 + level * 44 })
      set('mouth', 'd', mouth.shape)
      set('mouthClip', 'd', mouth.shape)
      set('upper', 'd', mouth.upper)
      set('lower', 'd', mouth.lower)
      // berhenti menggambar bila diam; bangun lagi saat kedip atau target berubah
      if (moving && visible) frame = requestAnimationFrame(draw)
    }

    const request = () => {
      if (!frame && visible) frame = requestAnimationFrame(draw)
    }
    wake.current = request
    const heartbeat = setInterval(() => {
      if ((!still && document.timeline.currentTime > blinkAt) || mouthLevel?.current?.() != null) request()
    }, 120)

    const move = (event) => {
      const box = root.current.getBoundingClientRect()
      const dx = event.clientX - (box.left + box.width / 2)
      const dy = event.clientY - (box.top + box.height / 2)
      const distance = Math.hypot(dx, dy) || 1
      const reach = Math.min(1, distance / 220)
      cursor.x = (dx / distance) * reach
      cursor.y = (dy / distance) * reach
      request()
    }
    if (followCursor) window.addEventListener('pointermove', move, { passive: true })

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      request()
    })
    observer.observe(root.current)
    draw(Number(document.timeline.currentTime))

    return () => {
      cancelAnimationFrame(frame)
      clearInterval(heartbeat)
      observer.disconnect()
      window.removeEventListener('pointermove', move)
    }
  }, [followCursor, mouthLevel, still])

  const url = (name) => `url(#${id}${name})`
  return (
    <span ref={root} className={`villain ${still ? 'villain-still' : ''} ${bouncing ? 'villain-laughing' : ''} ${className}`} data-expression={expression}>
      <span className="villain-shadow" />
      <span className="villain-body">
        <svg viewBox="0 0 200 184" role="img" aria-label={`Jelly Swap, ${EXPRESSIONS[expression].label}`}>
          <defs>
            <radialGradient id={`${id}skin`} cx="0.38" cy="0.26" r="0.8">
              <stop offset="0" stopColor="#e3b6ff" stopOpacity="0.96" />
              <stop offset="0.22" stopColor="#a455ee" stopOpacity="0.95" />
              <stop offset="0.55" stopColor="#5f1ea6" stopOpacity="0.93" />
              <stop offset="0.85" stopColor="#33085f" />
              <stop offset="1" stopColor="#1d0338" />
            </radialGradient>
            <radialGradient id={`${id}core`} cx="0.5" cy="0.9" r="0.6">
              <stop offset="0" stopColor="#ff62dc" stopOpacity="0.85" />
              <stop offset="1" stopColor="#ff62dc" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${id}holo`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#8ef4ff" />
              <stop offset="0.5" stopColor="#d58bff" />
              <stop offset="1" stopColor="#ff7ad9" />
            </linearGradient>
            <radialGradient id={`${id}iris`} cx="0.42" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#ffe3fd" />
              <stop offset="0.4" stopColor="#ff55e6" />
              <stop offset="1" stopColor="#7d0c93" />
            </radialGradient>
            <clipPath id={`${id}body`}><path d={BODY} /></clipPath>
            <clipPath id={`${id}eL`}><path ref={part('clipL')} /></clipPath>
            <clipPath id={`${id}eR`}><path ref={part('clipR')} /></clipPath>
            <clipPath id={`${id}m`}><path ref={part('mouthClip')} /></clipPath>
          </defs>

          <path d={BODY} fill={url('skin')} />
          <g clipPath={url('body')}>
            <rect x="0" y="80" width="200" height="104" fill={url('core')} />
            {BUBBLES.map(([x, y, r]) => (
              <g key={`${x}-${y}`}>
                <circle cx={x} cy={y} r={r} fill="#d9a4ff" opacity="0.3" stroke="#f0d2ff" strokeOpacity="0.7" strokeWidth="1" />
                <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.28} fill="#fff" />
              </g>
            ))}
          </g>
          <path d={BODY} fill="none" stroke={url('holo')} strokeWidth="3.500" />
          <path d="M46 94C52 54 74 28 104 24c-17 12-32 28-40 58-4 13-19 20-18 12Z" fill="#fff" opacity="0.72" />
          <ellipse cx="38" cy="130" rx="4" ry="10" fill="#fff" opacity="0.45" transform="rotate(18 38 130)" />
          <path d="M34 152c24 18 98 24 134-2" fill="none" stroke="#e29bff" strokeWidth="4" strokeLinecap="round" opacity="0.6" />

          {['L', 'R'].map((key) => (
            <g key={key}>
              <g ref={part(`open${key}`)}>
                <path ref={part(`eye${key}`)} fill="#fbeaff" stroke="#17022b" strokeWidth="4" strokeLinejoin="round" />
                <g clipPath={url(`e${key}`)}>
                  <g ref={part(`pupil${key}`)}>
                    <circle r="12.500" fill={url('iris')} />
                    <ellipse rx="3.200" ry="9.500" fill="#17022b" />
                    <circle cx="4.500" cy="-4.500" r="3" fill="#fff" />
                  </g>
                </g>
              </g>
              <path ref={part(`happy${key}`)} d={key === 'L' ? 'M50 92Q70 70 90 94' : 'M110 94Q130 70 150 92'} fill="none" stroke="#ff9cf4" strokeWidth="7" strokeLinecap="round" opacity="0" />
              <path ref={part(`brow${key}`)} fill="none" stroke="#17022b" strokeWidth="8.500" strokeLinecap="round" />
            </g>
          ))}

          <path ref={part('mouth')} fill="#26032f" stroke="#17022b" strokeWidth="5" strokeLinejoin="round" />
          <g clipPath={url('m')}>
            <ellipse cx="100" cy="166" rx="30" ry="18" fill="#ff5fae" />
            <path ref={part('upper')} fill="#fff" />
            <path ref={part('lower')} fill="#eaD8ff" />
          </g>
          {expression === 'victory' && [[24, 46, 1], [172, 58, 0.8], [158, 26, 0.55]].map(([x, y, s]) => (
            <path key={x} className="villain-spark" transform={`translate(${x} ${y}) scale(${s})`} d="M0-16 4-4 16 0 4 4 0 16-4 4-16 0-4-4Z" fill="#ffe66b" />
          ))}
        </svg>
      </span>
    </span>
  )
}
