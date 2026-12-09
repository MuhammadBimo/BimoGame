// Gambar skenario tutorial di kanvas 2D (tampak atas). Bentuk musuh dibedakan, bukan hanya warnanya.
import { CHEST_TYPES, DROPS } from '../sim/chests'
import { drawNyx } from '../render/nyxArt'
import { VIEW } from './modules'

const TAU = Math.PI * 2
const MONSTER = ['#8b5cf6', '#e0457b', '#35c7b5']

export function nyxSprite() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  drawNyx(c.getContext('2d'), 'open')
  return c
}

export function drawDemo(g, demo, nyx) {
  const { run, t } = demo
  const { width: w, height: h } = g.canvas
  const s = Math.min(w / (VIEW.halfW * 2), h / (VIEW.halfD * 2))
  const X = (x) => w / 2 + x * s
  const Z = (z) => h / 2 + z * s
  const circle = (x, z, r, fill, stroke) => {
    g.beginPath()
    g.arc(X(x), Z(z), Math.max(0, r * s), 0, TAU)
    if (fill) {
      g.fillStyle = fill
      g.fill()
    }
    if (stroke) {
      g.strokeStyle = stroke
      g.lineWidth = Math.max(1, s * 0.08)
      g.stroke()
    }
  }
  g.clearRect(0, 0, w, h)
  g.fillStyle = '#120a22'
  g.fillRect(0, 0, w, h)
  g.strokeStyle = 'rgba(155,107,255,0.14)'
  g.lineWidth = 1
  g.beginPath()
  for (let x = -12; x <= 12; x += 3) {
    g.moveTo(X(x), 0)
    g.lineTo(X(x), h)
  }
  for (let z = -6; z <= 6; z += 3) {
    g.moveTo(0, Z(z))
    g.lineTo(w, Z(z))
  }
  g.stroke()

  for (const hz of run.hazards) {
    if (!hz.alive || hz.done) continue
    const k = Math.min(1, hz.t / (hz.warn || 1))
    if (hz.kind === 'beam') {
      g.strokeStyle = hz.fired ? 'rgba(255,90,130,0.85)' : `rgba(255,60,100,${0.2 + k * 0.35})`
      g.lineWidth = hz.w * s * (hz.fired ? 1 : 0.5)
      g.beginPath()
      g.moveTo(X(hz.x), Z(hz.z))
      g.lineTo(X(hz.x + hz.dx * hz.len), Z(hz.z + hz.dz * hz.len))
      g.stroke()
    } else if (hz.kind === 'circle') {
      circle(hz.x, hz.z, hz.r, 'rgba(255,60,100,0.16)', '#ff3d6e')
      circle(hz.x, hz.z, hz.r * k, 'rgba(255,60,100,0.3)')
    }
  }
  if (run.gc.active) circle(run.gc.x, run.gc.z, run.gc.radius, 'rgba(155,107,255,0.2)', '#c4a3ff')
  if (run.ult.active) {
    circle(run.ult.x, run.ult.z, run.ult.radius, 'rgba(90,30,180,0.28)', '#e2ccff')
    circle(run.ult.x, run.ult.z, 1.2, '#050010', '#c58bff')
  }

  for (const gem of run.gems) {
    if (!gem.alive) continue
    g.fillStyle = '#5ee6ff'
    g.save()
    g.translate(X(gem.x), Z(gem.z))
    g.rotate(Math.PI / 4)
    g.fillRect(-s * 0.18, -s * 0.18, s * 0.36, s * 0.36)
    g.restore()
  }
  for (const c of run.chests) {
    if (!c.active) continue
    g.fillStyle = CHEST_TYPES[c.type].color
    g.fillRect(X(c.x) - s * 0.7, Z(c.z) - s * 0.5, s * 1.4, s)
    g.fillStyle = '#120a22'
    g.fillRect(X(c.x) - s * 0.7, Z(c.z) - s * (c.state === 'closed' ? 0.12 : 0.4), s * 1.4, s * (c.state === 'closed' ? 0.16 : 0.5))
  }
  for (const d of run.drops) {
    if (!d.alive) continue
    circle(d.x, d.z, 0.5, '#180d2c', DROPS[d.kind].color)
    circle(d.x, d.z, 0.2, DROPS[d.kind].color)
  }

  for (const e of run.enemies) {
    if (!e.alive) continue
    const r = e.r * 1.25 * s
    const x = X(e.x)
    const z = Z(e.z)
    g.fillStyle = e.flash > 0 ? '#ffffff' : MONSTER[e.type.index]
    g.beginPath()
    if (e.type.index === 0) g.arc(x, z, r, 0, TAU)
    else if (e.type.index === 1) {
      g.moveTo(x, z - r * 1.4)
      g.lineTo(x + r * 1.3, z + r)
      g.lineTo(x - r * 1.3, z + r)
    } else {
      g.moveTo(x, z - r * 1.3)
      g.lineTo(x + r * 1.1, z)
      g.lineTo(x, z + r * 1.3)
      g.lineTo(x - r * 1.1, z)
    }
    g.fill()
    g.fillStyle = '#12041f'
    g.fillRect(x - r * 0.45, z - r * 0.15, r * 0.28, r * 0.28)
    g.fillRect(x + r * 0.18, z - r * 0.15, r * 0.28, r * 0.28)
  }
  const b = run.boss
  if (b.alive) {
    circle(b.x, b.z, b.r, b.flash > 0 ? '#ffffff' : '#4a1850', '#ff3d6e')
    circle(b.x - 0.5, b.z - 0.2, 0.2, '#ffcf7a')
    circle(b.x + 0.5, b.z - 0.2, 0.2, '#ffcf7a')
    g.fillStyle = '#ff3d6e'
    g.fillRect(X(b.x - b.r), Z(b.z - b.r) - 8, b.r * 2 * s * Math.max(0, b.hp / b.maxHp), 4)
  }
  for (const bullet of run.bullets) if (bullet.alive) circle(bullet.x, bullet.z, bullet.r, '#ff5c8a', '#ffd0dc')
  for (const orb of run.orbs) if (orb.alive) circle(orb.x, orb.z, 0.3, '#b48bff', '#ffffff')

  const p = run.player
  const size = s * 3.2
  if (p.dashTime > 0) circle(p.x - p.vx * 0.04, p.z - p.vz * 0.04, 0.8, 'rgba(190,150,255,0.35)')
  circle(p.x, p.z + 0.5, 0.6, 'rgba(0,0,0,0.35)')
  g.drawImage(nyx, X(p.x) - size / 2, Z(p.z) - size * 0.72 + Math.sin(t * 3) * s * 0.1, size, size)
}
