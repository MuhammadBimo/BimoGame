// Gambar Nyx — The Void Witch — murni Canvas 2D (tanpa three.js), dipakai tutorial dan cadangan menu tanpa WebGL.
// Senada dengan model 3D: kerudung gading-lavender, wajah void bermata violet, tanduk & kerah emas, jubah ungu
// berlapis berujung robek. Kanvas 512×512; ujung jubah di y ≈ 430 (titik pijak).
const TAU = Math.PI * 2
export const NYX_FOOT = 430 / 512

const INK = 'rgba(24,8,46,0.9)'

function gradient(g, x0, y0, x1, y1, stops) {
  const grad = g.createLinearGradient(x0, y0, x1, y1)
  stops.forEach((color, i) => grad.addColorStop(i / (stops.length - 1), color))
  return grad
}
const gold = (g, y0, y1) => gradient(g, 0, y0, 0, y1, ['#fbe6a2', '#b8923a', '#6d4c16'])

function shape(g, fill, draw, line = 4) {
  g.beginPath()
  draw()
  g.closePath()
  g.fillStyle = fill
  g.fill()
  if (!line) return
  g.lineWidth = line
  g.strokeStyle = INK
  g.stroke()
}

function robePath(g) {
  g.moveTo(206, 268)
  g.bezierCurveTo(186, 312, 156, 356, 130, 396)
  for (const [x, y] of [[164, 388], [180, 424], [208, 392], [232, 430], [256, 396], [280, 430], [304, 392], [332, 424], [348, 388], [382, 396]]) g.lineTo(x, y)
  g.bezierCurveTo(356, 356, 326, 312, 306, 268)
}

function drawHorn(g, side) {
  g.save()
  g.translate(256, 0)
  g.scale(side, 1)
  shape(g, gold(g, 40, 140), () => {
    g.moveTo(54, 128)
    g.bezierCurveTo(112, 118, 136, 82, 104, 40)
    g.bezierCurveTo(112, 80, 90, 96, 58, 100)
  }, 3)
  g.restore()
}

// lidah api sihir di atas tangan
function drawHand(g, side) {
  g.save()
  g.translate(256 + side * 122, 322)
  g.shadowColor = '#d946ef'
  g.shadowBlur = 26
  shape(g, gradient(g, 0, -70, 0, -6, ['#fbd0ff', '#d946ef', '#7a12b8']), () => {
    g.moveTo(0, -72)
    g.bezierCurveTo(8, -48, 28, -34, 17, -14)
    g.quadraticCurveTo(0, 4, -17, -14)
    g.bezierCurveTo(-26, -34, -2, -44, 0, -72)
  }, 0)
  g.shadowBlur = 0
  shape(g, '#0a0412', () => g.arc(0, 4, 21, 0, TAU))
  shape(g, gold(g, 18, 30), () => g.ellipse(-side * 6, 22, 19, 7, side * 0.5, 0, TAU), 2)
  g.restore()
}

// look = arah lirikan (-1..1); dipakai Nyx interaktif di menu
function drawEyes(g, mode, look) {
  const focus = mode === 'focus'
  for (const side of [-1, 1]) {
    g.save()
    g.translate(256 + side * 31 + look.x * 7, 192 + look.y * 5)
    g.rotate(-side * (focus ? 0.42 : 0.3))
    g.shadowColor = '#a855f7'
    g.shadowBlur = 26
    if (mode === 'blink') {
      g.strokeStyle = '#d9b0ff'
      g.lineWidth = 6
      g.lineCap = 'round'
      g.beginPath()
      g.arc(0, -9, 18, 0.25 * Math.PI, 0.75 * Math.PI)
      g.stroke()
    } else {
      const grad = g.createRadialGradient(0, 0, 2, 0, 0, 24)
      grad.addColorStop(0, '#ffffff')
      grad.addColorStop(0.5, '#d9a8ff')
      grad.addColorStop(1, '#8b2bff')
      g.fillStyle = grad
      g.beginPath()
      g.ellipse(0, 0, 22, focus ? 7 : 12, 0, 0, TAU)
      g.fill()
    }
    g.restore()
  }
}

const CENTER = { x: 0, y: 0 }
export function drawNyx(g, mode, look = CENTER) {
  const aura = g.createRadialGradient(256, 260, 60, 256, 260, 250)
  aura.addColorStop(0, 'rgba(150,90,255,0.32)')
  aura.addColorStop(1, 'rgba(150,90,255,0)')
  g.fillStyle = aura
  g.fillRect(0, 0, 512, 512)

  // ekor kerudung menjuntai di belakang
  shape(g, gradient(g, 320, 90, 420, 260, ['#d8cee8', '#7d6aa8']), () => {
    g.moveTo(300, 104)
    g.bezierCurveTo(386, 78, 424, 142, 404, 232)
    g.bezierCurveTo(390, 190, 372, 168, 330, 178)
  })
  shape(g, gold(g, 228, 244), () => g.arc(404, 236, 9, 0, TAU), 2)

  // jubah
  g.save()
  g.shadowColor = 'rgba(170,110,255,0.75)'
  g.shadowBlur = 26
  shape(g, gradient(g, 0, 270, 0, 430, ['#3a1d66', '#26133d', '#5a3590']), () => robePath(g))
  g.restore()
  g.strokeStyle = 'rgba(196,150,255,0.35)'
  g.lineWidth = 4
  g.beginPath()
  for (const [x, x2] of [[226, 186], [248, 232], [266, 282], [288, 328]]) {
    g.moveTo(x, 308)
    g.quadraticCurveTo((x + x2) / 2, 350, x2, 388)
  }
  g.stroke()

  // mantel bahu bergelombang bertepi emas
  const hem = () => {
    g.moveTo(206, 252)
    g.quadraticCurveTo(162, 268, 150, 312)
    for (const [cx, x] of [[168, 190], [206, 224], [240, 256], [272, 288], [306, 322], [344, 362]]) g.quadraticCurveTo(cx, 342, x, x === 362 ? 312 : 318)
    g.quadraticCurveTo(350, 268, 306, 252)
  }
  shape(g, gradient(g, 0, 250, 0, 340, ['#1d0d33', '#4a2878']), hem)
  g.strokeStyle = '#d4ab48'
  g.lineWidth = 5
  g.beginPath()
  hem()
  g.stroke()

  drawHorn(g, -1)
  drawHorn(g, 1)

  // kerudung
  g.save()
  g.shadowColor = 'rgba(190,150,255,0.8)'
  g.shadowBlur = 22
  shape(g, gradient(g, 190, 90, 330, 290, ['#f1eafc', '#d8cee8', '#8d7bb4']), () => {
    g.moveTo(256, 84)
    g.bezierCurveTo(332, 90, 368, 138, 366, 196)
    g.bezierCurveTo(364, 252, 318, 280, 256, 282)
    g.bezierCurveTo(194, 280, 148, 252, 146, 196)
    g.bezierCurveTo(144, 138, 180, 90, 256, 84)
  })
  g.restore()
  // wajah void dengan bibir emas meruncing di puncak
  const opening = () => {
    g.moveTo(256, 116)
    g.bezierCurveTo(312, 130, 336, 162, 334, 198)
    g.bezierCurveTo(332, 242, 298, 262, 256, 262)
    g.bezierCurveTo(214, 262, 180, 242, 178, 198)
    g.bezierCurveTo(176, 162, 200, 130, 256, 116)
  }
  const face = g.createRadialGradient(256, 196, 10, 256, 196, 84)
  face.addColorStop(0, '#04020a')
  face.addColorStop(0.75, '#08030f')
  face.addColorStop(1, '#2a1448')
  shape(g, face, opening, 0)
  g.strokeStyle = '#d4ab48'
  g.lineWidth = 9
  g.beginPath()
  opening()
  g.closePath()
  g.stroke()

  drawEyes(g, mode, look)

  // permata dahi & liontin
  for (const [y, color, size] of [[110, '#f0a8ff', 13], [292, '#4deeea', 15]]) {
    g.save()
    g.shadowColor = color
    g.shadowBlur = 18
    shape(g, color, () => {
      g.moveTo(256, y - size)
      g.lineTo(256 + size * 0.65, y)
      g.lineTo(256, y + size)
      g.lineTo(256 - size * 0.65, y)
    }, 2)
    g.restore()
  }
  shape(g, gold(g, 262, 280), () => {
    g.moveTo(210, 260)
    g.quadraticCurveTo(256, 288, 302, 260)
    g.quadraticCurveTo(256, 276, 210, 260)
  }, 2)

  drawHand(g, -1)
  drawHand(g, 1)
}
