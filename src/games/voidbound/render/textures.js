// Tekstur prosedural VOIDBOUND, digambar dengan Canvas 2D SEKALI saat arena dibangun (bukan di loop).
// Semua orisinal; seed tetap, jadi hasilnya sama di setiap kunjungan.
import * as THREE from 'three'
import { rng } from '../engine/rng'
import { ARENA, ZONES } from '../sim/arena'

const TAU = Math.PI * 2

function canvas(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}
function texture(c, srgb = true) {
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

// ---------- lantai: lempeng batu gelap bersambung mulus (bisa diulang)
export function groundTexture() {
  const S = 512
  const [c, g] = canvas(S)
  const rand = rng(11)
  g.fillStyle = '#14101c'
  g.fillRect(0, 0, S, S)
  const rows = 4
  const h = S / rows
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 ? 64 : 0
    for (let col = -1; col < 4; col++) {
      const x = col * 128 + offset
      const light = 17 + rand() * 9
      const hue = 262 + rand() * 14
      const draw = (dx) => {
        const grad = g.createLinearGradient(x + dx, row * h, x + dx + 128, row * h + h)
        grad.addColorStop(0, `hsl(${hue} 14% ${light + 4}%)`)
        grad.addColorStop(1, `hsl(${hue} 12% ${light - 3}%)`)
        g.fillStyle = grad
        g.beginPath()
        g.roundRect(x + dx + 4, row * h + 4, 120, h - 8, 10)
        g.fill()
        g.strokeStyle = 'rgba(255,255,255,0.05)'
        g.lineWidth = 2
        g.stroke()
      }
      draw(0)
      if (x + 128 > S) draw(-S)
      if (x < 0) draw(S)
    }
  }
  // bintik & keausan
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = rand() < 0.5 ? `rgba(0,0,0,${0.05 + rand() * 0.12})` : `rgba(210,190,255,${0.02 + rand() * 0.05})`
    g.fillRect(rand() * S, rand() * S, 1 + rand() * 2, 1 + rand() * 2)
  }
  for (let i = 0; i < 10; i++) {
    const x = rand() * S
    const y = rand() * S
    const r = 30 + rand() * 70
    const grad = g.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, 'rgba(0,0,0,0.22)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grad
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  return texture(c)
}

// ---------- retakan energi (emissive): hitam = tidak menyala
export function crackTexture() {
  const S = 512
  const [c, g] = canvas(S)
  const rand = rng(23)
  g.fillStyle = '#000'
  g.fillRect(0, 0, S, S)
  const paths = []
  const walk = (x, y, angle, steps, depth) => {
    const pts = [[x, y]]
    for (let i = 0; i < steps; i++) {
      angle += (rand() - 0.5) * 0.9
      x += Math.cos(angle) * (8 + rand() * 10)
      y += Math.sin(angle) * (8 + rand() * 10)
      if (x < 24 || x > S - 24 || y < 24 || y > S - 24) break
      pts.push([x, y])
      if (depth < 2 && rand() < 0.12) walk(x, y, angle + (rand() < 0.5 ? 1 : -1) * (0.6 + rand() * 0.6), steps / 2, depth + 1)
    }
    paths.push([pts, depth])
  }
  for (let i = 0; i < 6; i++) walk(80 + rand() * 350, 80 + rand() * 350, rand() * TAU, 18 + rand() * 16, 0)
  const stroke = (width, color, blur) => {
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.shadowColor = color
    g.shadowBlur = blur
    for (const [pts, depth] of paths) {
      g.lineWidth = width / (1 + depth * 0.6)
      g.strokeStyle = color
      g.beginPath()
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      g.stroke()
    }
  }
  stroke(7, 'rgba(150,70,255,0.35)', 14)
  stroke(2.2, 'rgba(235,215,255,0.95)', 6)
  return texture(c)
}

// ---------- peta cahaya besar (sekali untuk seluruh pulau): genangan cahaya di tiap zona
export function macroTexture() {
  const W = 288
  const H = Math.round((W * ARENA.edgeD) / ARENA.edgeW)
  const [c, g] = canvas(W, H)
  g.fillStyle = 'rgb(52,44,72)'
  g.fillRect(0, 0, W, H)
  const toX = (x) => ((x + ARENA.edgeW) / (ARENA.edgeW * 2)) * W
  const toY = (z) => ((z + ARENA.edgeD) / (ARENA.edgeD * 2)) * H
  const tint = { courtyard: 'rgba(190,170,255,0.55)', crystal: 'rgba(160,90,255,0.75)', corridor: 'rgba(0,0,0,0.55)', lake: 'rgba(90,120,255,0.6)', sanctuary: 'rgba(210,150,255,0.65)' }
  for (const zone of ZONES) {
    const x = toX(zone.x)
    const y = toY(zone.z)
    const r = (zone.r / (ARENA.edgeW * 2)) * W * 1.15
    const grad = g.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, tint[zone.id])
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grad
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  // tepi pulau lebih gelap
  const edge = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.62)
  edge.addColorStop(0, 'rgba(0,0,0,0)')
  edge.addColorStop(1, 'rgba(0,0,0,0.55)')
  g.fillStyle = edge
  g.fillRect(0, 0, W, H)
  return texture(c, false)
}

// ---------- lingkaran rune (aditif, transparan di luar garis)
export function runeTexture(seed = 5) {
  const S = 512
  const [c, g] = canvas(S)
  const rand = rng(seed)
  g.translate(S / 2, S / 2)
  g.strokeStyle = 'rgba(200,160,255,0.9)'
  g.shadowColor = 'rgba(170,100,255,1)'
  g.shadowBlur = 10
  for (const [r, w] of [[238, 3], [222, 1.5], [168, 2.5], [96, 2]]) {
    g.lineWidth = w
    g.beginPath()
    g.arc(0, 0, r, 0, TAU)
    g.stroke()
  }
  // glif di antara dua lingkar luar
  for (let i = 0; i < 24; i++) {
    g.save()
    g.rotate((i / 24) * TAU)
    g.translate(0, -196)
    g.lineWidth = 2
    g.beginPath()
    const kind = Math.floor(rand() * 3)
    if (kind === 0) { g.moveTo(-6, -8); g.lineTo(0, 8); g.lineTo(6, -8) }
    else if (kind === 1) { g.moveTo(-7, 0); g.lineTo(7, 0); g.moveTo(0, -9); g.lineTo(0, 9) }
    else { g.arc(0, 0, 6, 0.3, TAU - 0.3) }
    g.stroke()
    g.restore()
  }
  // bintang segi tujuh di tengah
  g.lineWidth = 2
  g.beginPath()
  for (let i = 0; i <= 7; i++) {
    const a = (i * 3 * TAU) / 7 - Math.PI / 2
    const x = Math.cos(a) * 160
    const y = Math.sin(a) * 160
    if (i) g.lineTo(x, y)
    else g.moveTo(x, y)
  }
  g.stroke()
  return texture(c)
}

// ---------- kabut lembut (bisa diulang)
export function mistTexture() {
  const S = 256
  const [c, g] = canvas(S)
  const rand = rng(31)
  for (let i = 0; i < 16; i++) {
    const x = rand() * S
    const y = rand() * S
    const r = 30 + rand() * 60
    for (const dx of [-S, 0, S]) {
      for (const dy of [-S, 0, S]) {
        const grad = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
        grad.addColorStop(0, 'rgba(255,255,255,0.32)')
        grad.addColorStop(1, 'rgba(255,255,255,0)')
        g.fillStyle = grad
        g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2)
      }
    }
  }
  return texture(c)
}

// ---------- bayangan bulat di bawah karakter
export function shadowTexture() {
  const S = 128
  const [c, g] = canvas(S)
  const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
  grad.addColorStop(0, 'rgba(8,2,20,0.75)')
  grad.addColorStop(0.6, 'rgba(8,2,20,0.35)')
  grad.addColorStop(1, 'rgba(8,2,20,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, S, S)
  return texture(c)
}
