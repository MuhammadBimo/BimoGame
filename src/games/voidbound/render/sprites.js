// Sprite prosedural (Canvas 2D, digambar sekali) untuk item drop. Karakter & peti memakai model 3D (models/).
import * as THREE from 'three'

const TAU = Math.PI * 2

function canvas(size) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return [c, c.getContext('2d')]
}
function texture(c) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 2
  return t
}
function glow(g, x, y, r, color, alpha = 1) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r)
  grad.addColorStop(0, color)
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  g.globalAlpha = alpha
  g.fillStyle = grad
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  g.fill()
  g.globalAlpha = 1
}
// ---------------------------------------------------------------- item sementara (128 px)
// bola bercahaya dengan simbol yang berbeda per jenis, supaya terbaca tanpa mengandalkan warna saja
const DROP_ART = {
  health: ['#ff5c8a', (g) => {
    g.fillRect(52, 36, 24, 56)
    g.fillRect(36, 52, 56, 24)
  }],
  exp: ['#38d9ff', (g) => {
    g.beginPath()
    g.moveTo(64, 28)
    g.lineTo(92, 64)
    g.lineTo(64, 100)
    g.lineTo(36, 64)
    g.closePath()
    g.fill()
  }],
  damage: ['#ff9b45', (g) => {
    g.beginPath()
    g.moveTo(64, 24)
    g.lineTo(76, 40)
    g.lineTo(72, 76)
    g.lineTo(90, 76)
    g.lineTo(90, 86)
    g.lineTo(70, 86)
    g.lineTo(70, 104)
    g.lineTo(58, 104)
    g.lineTo(58, 86)
    g.lineTo(38, 86)
    g.lineTo(38, 76)
    g.lineTo(56, 76)
    g.lineTo(52, 40)
    g.closePath()
    g.fill()
  }],
  speed: ['#4dff9a', (g) => {
    for (const dx of [0, 26]) {
      g.beginPath()
      g.moveTo(34 + dx, 36)
      g.lineTo(54 + dx, 36)
      g.lineTo(76 + dx, 64)
      g.lineTo(54 + dx, 92)
      g.lineTo(34 + dx, 92)
      g.lineTo(54 + dx, 64)
      g.closePath()
      g.fill()
    }
  }],
  ult: ['#c58bff', (g) => {
    g.lineWidth = 9
    g.beginPath()
    g.ellipse(64, 64, 38, 14, -0.4, 0, TAU)
    g.stroke()
    g.beginPath()
    g.arc(64, 64, 17, 0, TAU)
    g.fill()
  }],
}

export function dropTexture(kind) {
  const [c, g] = canvas(128)
  const [color, symbol] = DROP_ART[kind]
  glow(g, 64, 64, 64, color, 0.85)
  g.fillStyle = '#140a24'
  g.beginPath()
  g.arc(64, 64, 46, 0, TAU)
  g.fill()
  g.lineWidth = 6
  g.strokeStyle = color
  g.stroke()
  g.fillStyle = color
  symbol(g)
  return texture(c)
}
