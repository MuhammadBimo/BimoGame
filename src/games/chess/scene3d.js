// Papan & bidak catur 3D (three.js), berdasarkan generator referensi desain (lathe Staunton, kuda extrude,
// material porcelain/obsidian, kayu walnut-ivory prosedural).
// Prinsip performa:
//  - render hanya saat ada perubahan atau animasi berjalan (tidak ada loop terus-menerus)
//  - highlight petak = mesh tipis di atas papan, tekstur papan tidak diunggah ulang
//  - tekstur kayu dibuat dari tile kecil (bukan noise per piksel 2048²)
//  - kualitas 'lite': tanpa shadow map, material standar
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { boardTheme } from './boardThemes'

const BORDER = 0.62
const TOTAL = 8 + BORDER * 2
const PIECE_SCALE = 1.18
const FONT = '"Manrope Variable", Manrope, system-ui, sans-serif'

// ---------- noise & kayu ----------
function hash(x, y, s) {
  let h = x * 374761393 + y * 668265263 + s * 1442695041
  h = (h ^ (h >> 13)) * 1274126177
  return ((h ^ (h >> 16)) & 0xffff) / 0xffff
}
function vn(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
function fbm(x, y, o, s) {
  let t = 0, a = 0.5, f = 1, n = 0
  for (let i = 0; i < o; i++) { t += a * vn(x * f, y * f, s + i); n += a; a *= 0.5; f *= 2 }
  return t / n
}
function grainTile(size, A, B, seed, strength, pattern = 'wood') {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const img = g.createImageData(size, size)
  const d = img.data
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size
    let t
    if (pattern === 'marble') {
      // urat marmer/giok: garis tipis berkelok di atas awan halus
      const cloud = fbm(u * 3 + seed, v * 3, 4, seed)
      const vein = Math.abs(Math.sin((u * 2.2 + v * 1.4 + fbm(u * 4, v * 4, 4, seed + 5) * 2.6) * Math.PI * 2))
      t = Math.min(1, Math.max(0, cloud * 0.75 + (1 - vein ** 0.18) * 0.9)) * strength
    } else {
      const n = fbm(u * 3 + seed, v * 26, 4, seed)
      const ring = Math.sin((v * 9 + n * 3.2 + fbm(u * 1.5, v * 2, 2, seed + 9) * 2) * Math.PI * 2) * 0.5 + 0.5
      t = Math.min(1, Math.max(0, ring * 0.5 + n * 0.5)) * strength
    }
    const i = (y * size + x) * 4
    d[i] = A[0] + (B[0] - A[0]) * t
    d[i + 1] = A[1] + (B[1] - A[1]) * t
    d[i + 2] = A[2] + (B[2] - A[2]) * t
    d[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  return c
}
const tileCache = {}
function themeTiles(theme) {
  if (tileCache[theme.id]) return tileCache[theme.id]
  const p = theme.pattern
  tileCache[theme.id] = {
    light: [grainTile(256, theme.light, theme.lightD, 10, 0.55, p), grainTile(256, theme.light, theme.lightD, 27, 0.55, p)],
    dark: [grainTile(256, theme.dark, theme.darkD, 40, 0.85, p), grainTile(256, theme.dark, theme.darkD, 63, 0.85, p)],
    frame: grainTile(256, theme.frame, theme.frameD, 3, 0.9), // bingkai selalu kayu
  }
  return tileCache[theme.id]
}

/** Tekstur permukaan papan. Koordinat ditulis menghadap pemain (orientation 'w' atau 'b'). */
function boardTexture(size, orientation, maxAniso, theme) {
  const { light, dark, frame } = themeTiles(theme)
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const PX = size / TOTAL
  const o = BORDER * PX
  // bingkai: tile kayu diregangkan sepanjang sisi supaya seratnya memanjang
  g.save()
  g.drawImage(frame, 0, 0, size, size)
  g.restore()
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const isLight = (r + f) % 2 === 0
    const set = isLight ? light : dark
    const tile = set[(r * 3 + f) % 2]
    const x = Math.round(o + f * PX), y = Math.round(o + r * PX)
    const w = Math.round(o + (f + 1) * PX) - x, h = Math.round(o + (r + 1) * PX) - y
    g.save()
    g.translate(x + w / 2, y + h / 2)
    if ((r + f * 5) % 4 < 2) g.rotate(Math.PI / 2) // arah serat bergantian
    if ((r * 7 + f) % 3 === 0) g.scale(-1, 1)
    g.drawImage(tile, -w / 2, -h / 2, w, h)
    g.restore()
  }
  const k = size / 2048
  g.strokeStyle = theme.inlay
  g.lineWidth = 6 * k
  g.strokeRect(o - 14 * k, o - 14 * k, 8 * PX + 28 * k, 8 * PX + 28 * k)
  g.globalAlpha = 0.55
  g.lineWidth = 2 * k
  g.strokeRect(o - 26 * k, o - 26 * k, 8 * PX + 52 * k, 8 * PX + 52 * k)
  g.globalAlpha = 1
  g.strokeStyle = 'rgba(0,0,0,.35)'
  g.lineWidth = 3 * k
  g.strokeRect(o, o, 8 * PX, 8 * PX)
  // koordinat
  g.fillStyle = theme.label
  g.font = `600 ${Math.round(44 * k)}px ${FONT}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const flip = orientation === 'b'
  for (let i = 0; i < 8; i++) {
    const file = 'abcdefgh'[flip ? 7 - i : i]
    const rank = String(flip ? i + 1 : 8 - i)
    const label = (text, x, y) => {
      g.save()
      g.translate(x, y)
      if (flip) g.rotate(Math.PI)
      g.fillText(text, 0, 0)
      g.restore()
    }
    // tekstur dipetakan dari sudut putih; untuk hitam huruf & angka diletakkan di sisi seberang dan diputar
    if (!flip) {
      label(file, o + (i + 0.5) * PX, size - o / 2 + 2 * k)
      label(rank, o / 2 - 2 * k, o + (i + 0.5) * PX)
    } else {
      label('abcdefgh'[7 - i], o + (7 - i + 0.5) * PX, o / 2 - 2 * k)
      label(String(i + 1), size - o / 2 + 2 * k, o + (7 - i + 0.5) * PX)
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = Math.min(8, maxAniso)
  return t
}

function canvasTexture(size, draw) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d'), size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// ---------- bidak ----------
const BASE = [[0, 0], [0.37, 0], [0.38, 0.025], [0.375, 0.06], [0.34, 0.08], [0.345, 0.1], [0.33, 0.12], [0.29, 0.14], [0.27, 0.17]]
function arc(cx, cy, r, a0, a1, n = 10) {
  const out = []
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]) }
  return out
}
function clean(g) {
  const n = g.index ? g.toNonIndexed() : g
  for (const k of ['uv', 'uv1', 'uv2']) if (n.attributes[k]) n.deleteAttribute(k)
  return n
}
function pieceGeometry(type, seg) {
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg)
  const sphere = (r) => new THREE.SphereGeometry(r, Math.max(12, seg / 3), Math.max(8, seg / 5))
  const parts = []
  if (type === 'p') parts.push(lathe([...BASE, [0.2, 0.22], [0.15, 0.3], [0.12, 0.36], [0.16, 0.385], [0.17, 0.405], [0.11, 0.42], ...arc(0, 0.53, 0.135, -Math.PI / 2 + 0.45, Math.PI / 2, 12)]))
  if (type === 'r') {
    parts.push(lathe([...BASE, [0.25, 0.2], [0.21, 0.28], [0.19, 0.52], [0.23, 0.56], [0.26, 0.6], [0.27, 0.72], [0.2, 0.72], [0.2, 0.68], [0, 0.68]]))
    for (let i = 0; i < 6; i++) { const b = new THREE.BoxGeometry(0.11, 0.11, 0.1); b.translate(0, 0.775, 0.225); b.rotateY(i / 6 * Math.PI * 2); parts.push(b) }
  }
  if (type === 'b') {
    parts.push(lathe([...BASE, [0.21, 0.21], [0.15, 0.31], [0.12, 0.5], [0.17, 0.53], [0.175, 0.56], [0.11, 0.585], [0.14, 0.63], [0.155, 0.7], [0.13, 0.78], [0.08, 0.86], [0.035, 0.9], [0, 0.91]]))
    const s = sphere(0.045); s.translate(0, 0.95, 0); parts.push(s)
  }
  if (type === 'q') {
    parts.push(lathe([...BASE, [0.23, 0.21], [0.16, 0.34], [0.125, 0.64], [0.2, 0.68], [0.205, 0.71], [0.135, 0.735], [0.16, 0.8], [0.21, 0.9], [0.15, 0.905], [0.1, 0.93], [0, 0.945]]))
    for (let i = 0; i < 9; i++) { const s = sphere(0.035); const a = i / 9 * Math.PI * 2; s.translate(Math.cos(a) * 0.205, 0.92, Math.sin(a) * 0.205); parts.push(s) }
    const s = sphere(0.065); s.translate(0, 0.99, 0); parts.push(s)
  }
  if (type === 'k') {
    parts.push(lathe([...BASE, [0.24, 0.21], [0.17, 0.36], [0.135, 0.68], [0.21, 0.72], [0.215, 0.75], [0.145, 0.775], [0.17, 0.86], [0.2, 0.94], [0.12, 0.97], [0, 0.975]]))
    const v = new RoundedBoxGeometry(0.075, 0.26, 0.075, 2, 0.015); v.translate(0, 1.1, 0)
    const h = new RoundedBoxGeometry(0.2, 0.075, 0.075, 2, 0.015); h.translate(0, 1.13, 0)
    parts.push(v, h)
  }
  if (type === 'n') {
    parts.push(lathe([...BASE, [0.25, 0.2], [0.2, 0.25], [0, 0.25]]))
    const s = new THREE.Shape()
    s.moveTo(-0.2, 0); s.bezierCurveTo(-0.26, 0.18, -0.24, 0.4, -0.17, 0.56); s.bezierCurveTo(-0.13, 0.66, -0.08, 0.72, -0.04, 0.8); s.lineTo(0, 0.72); s.lineTo(0.05, 0.8)
    s.bezierCurveTo(0.08, 0.74, 0.1, 0.7, 0.12, 0.66); s.bezierCurveTo(0.2, 0.6, 0.28, 0.5, 0.33, 0.4); s.bezierCurveTo(0.35, 0.35, 0.33, 0.3, 0.28, 0.29)
    s.bezierCurveTo(0.22, 0.29, 0.18, 0.32, 0.12, 0.33); s.bezierCurveTo(0.06, 0.3, 0.1, 0.18, 0.18, 0.1); s.bezierCurveTo(0.2, 0.06, 0.2, 0.02, 0.2, 0); s.closePath()
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.035, bevelSegments: seg > 40 ? 5 : 3, curveSegments: seg > 40 ? 24 : 14 })
    e.translate(-0.03, 0.2, -0.08)
    parts.push(e)
  }
  const merged = mergeVertices(mergeGeometries(parts.map(clean)), 1e-4)
  merged.computeVertexNormals()
  merged.computeBoundingSphere()
  return merged
}

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
const easeOut = (t) => 1 - (1 - t) ** 3

export const squareOf = (file, rank) => 'abcdefgh'[file] + (rank + 1)
const fileOf = (sq) => sq.charCodeAt(0) - 97
const rankOf = (sq) => Number(sq[1]) - 1
const sqPos = (sq) => new THREE.Vector3(fileOf(sq) - 3.5, 0, 3.5 - rankOf(sq))

/** Cek WebGL tanpa membuat renderer penuh. */
export function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/**
 * Buat scene di atas <canvas>. quality: 'full' | 'lite'.
 * events: { onHover(square|null), onLost() }
 */
export function createChessScene(canvas, { quality = 'lite', orientation = 'w', theme: themeId = 'walnut', view: startView = 'normal', onHover, onLost, onReady } = {}) {
  let theme = boardTheme(themeId)
  const full = quality === 'full'
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: full ? 'high-performance' : 'default' })
  // papan hanya digambar ulang saat ada gerakan, jadi resolusi tinggi murah; layar HP (2–3×) tetap tajam
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, full ? 2.5 : 2))
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 0.88
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setClearColor(0x000000, 0)
  // Cek error shader memaksa main thread menunggu kompilasi selesai (detik-an di GPU lambat); cukup saat dev.
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  if (full) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
  }

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  pmrem.dispose()
  scene.environment = envMap
  scene.environmentIntensity = full ? 0.42 : 0.55

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200)

  const key = new THREE.DirectionalLight('#fff3e2', full ? 2.9 : 2.5)
  key.position.set(-9, 9.5, 4)
  if (full) {
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 30 })
    key.shadow.radius = 4
    key.shadow.bias = -0.0005
    key.shadow.normalBias = 0.02
  }
  scene.add(key)
  const fill = new THREE.DirectionalLight('#dfe6ff', 0.55)
  fill.position.set(8, 6, -6)
  scene.add(fill)
  const rim = new THREE.DirectionalLight('#ffe0b8', 0.8)
  rim.position.set(2, 5, -12)
  scene.add(rim)
  scene.add(new THREE.HemisphereLight('#fff8ee', '#3a2a20', 0.22))

  // ----- papan -----
  const disposables = [envMap]
  const keep = (x) => { disposables.push(x); return x }
  // Semua permukaan padat memakai SATU konfigurasi material (map + clearcoat), supaya three.js cukup
  // mengompilasi satu program shader PBR. Di GPU/driver lambat tiap program bisa memakan ratusan ms.
  const plain = keep(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1))
  plain.colorSpace = THREE.SRGBColorSpace
  plain.needsUpdate = true
  const surface = ({ clearcoat = 0.5, clearcoatRoughness = 0.25, ...opts }) => keep(full
    ? new THREE.MeshPhysicalMaterial({ map: plain, clearcoat, clearcoatRoughness, ...opts })
    : new THREE.MeshStandardMaterial({ map: plain, ...opts }))
  const board = new THREE.Group()
  const frameMat = surface({ color: theme.frameColor, roughness: full ? 0.42 : 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 })
  const frame = new THREE.Mesh(keep(new RoundedBoxGeometry(TOTAL, 0.42, TOTAL, 4, 0.09)), frameMat)
  frame.position.y = -0.21
  frame.castShadow = full
  frame.receiveShadow = full
  board.add(frame)
  const topMat = surface({ roughness: full ? 0.38 : 0.42, clearcoat: 0.6, clearcoatRoughness: 0.24 })
  const top = new THREE.Mesh(keep(new THREE.PlaneGeometry(TOTAL - 0.16, TOTAL - 0.16)), topMat)
  top.rotation.x = -Math.PI / 2
  top.position.y = 0.002
  top.receiveShadow = full
  board.add(top)
  scene.add(board)
  const textures = {}
  const texSize = full ? 2048 : 1024
  function applyBoardTexture(side) {
    const key = `${theme.id}-${side}`
    if (!textures[key]) {
      const t = keep(boardTexture(texSize, side, renderer.capabilities.getMaxAnisotropy(), theme))
      const k = (TOTAL - 0.16) / TOTAL
      t.repeat.set(k, k)
      t.offset.set(0.08 / TOTAL, 0.08 / TOTAL)
      textures[key] = t
    }
    topMat.map = textures[key]
    topMat.needsUpdate = true
  }

  // bayangan lembut di bawah papan
  const softTex = keep(canvasTexture(128, (g, s) => {
    const gr = g.createRadialGradient(s / 2, s / 2, s * 0.12, s / 2, s / 2, s / 2)
    gr.addColorStop(0, 'rgba(0,0,0,.75)')
    gr.addColorStop(0.5, 'rgba(0,0,0,.28)')
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr
    g.fillRect(0, 0, s, s)
  }))
  const under = new THREE.Mesh(keep(new THREE.PlaneGeometry(TOTAL * 1.5, TOTAL * 1.5)), keep(new THREE.MeshBasicMaterial({ color: '#000', alphaMap: softTex, transparent: true, depthWrite: false, opacity: 0.8 })))
  under.rotation.x = -Math.PI / 2
  under.position.y = -0.43
  scene.add(under)

  // ----- material bidak -----
  // porcelain (ivory) & obsidian
  const whiteMat = surface({ color: theme.white, roughness: full ? 0.36 : 0.38, clearcoat: 0.55, clearcoatRoughness: 0.25 })
  const blackMat = surface(full
    ? { color: theme.black, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 2.2 }
    : { color: theme.black, roughness: 0.22, envMapIntensity: 2 })
  const aoMat = keep(new THREE.MeshBasicMaterial({ color: '#000', alphaMap: softTex, transparent: true, depthWrite: false, opacity: full ? 0.55 : 0.75 }))
  const aoGeo = keep(new THREE.PlaneGeometry(1.05, 1.05))
  const geos = {}
  const geoOf = (type) => geos[type] || (geos[type] = keep(pieceGeometry(type, full ? 48 : 32)))

  // ----- penanda petak -----
  const markGeo = keep(new THREE.PlaneGeometry(1, 1))
  const flat = (opts) => keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...opts }))
  const lastMat = flat({ color: '#C4A054', opacity: 0.36 })
  const selTex = keep(canvasTexture(128, (g, s) => {
    g.fillStyle = 'rgba(214,178,96,.55)'
    g.fillRect(0, 0, s, s)
    g.strokeStyle = 'rgba(245,226,180,.95)'
    g.lineWidth = 5
    g.strokeRect(3, 3, s - 6, s - 6)
  }))
  const selMat = flat({ map: selTex })
  const promoMat = flat({ color: '#D6B260', opacity: 0.6 })
  const cursorTex = keep(canvasTexture(128, (g, s) => {
    g.strokeStyle = 'rgba(242,236,224,.95)'
    g.lineWidth = 6
    g.setLineDash([14, 8])
    g.strokeRect(5, 5, s - 10, s - 10)
  }))
  const cursorMat = flat({ map: cursorTex })
  const dotGeo = keep(new THREE.CircleGeometry(0.15, 28))
  const dotMat = flat({ color: '#1C1814', opacity: 0.42 })
  const ringGeo = keep(new THREE.RingGeometry(0.385, 0.455, 40))
  const ringMat = flat({ color: '#1C1814', opacity: 0.5 })
  const checkTex = keep(canvasTexture(128, (g, s) => {
    const gr = g.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s * 0.39)
    gr.addColorStop(0, 'rgba(214,72,60,.95)')
    gr.addColorStop(0.55, 'rgba(194,70,58,.55)')
    gr.addColorStop(1, 'rgba(194,70,58,0)')
    g.fillStyle = gr
    g.fillRect(0, 0, s, s)
  }))
  const checkMat = flat({ map: checkTex })
  const marks = new THREE.Group()
  scene.add(marks)

  // ----- bidak -----
  const pieceGroup = new THREE.Group()
  scene.add(pieceGroup)
  const bySquare = new Map() // petak -> objek bidak
  let hovered = null
  let selected = null
  let fallen = null

  function makePiece(type, color, square) {
    const group = new THREE.Group()
    const mesh = new THREE.Mesh(geoOf(type), color === 'w' ? whiteMat : blackMat)
    mesh.castShadow = full
    mesh.receiveShadow = full
    if (type === 'n') mesh.rotation.y = color === 'w' ? -0.22 : Math.PI + 0.22
    group.add(mesh)
    const ao = new THREE.Mesh(aoGeo, aoMat)
    ao.rotation.x = -Math.PI / 2
    ao.position.y = 0.006
    ao.renderOrder = 2
    group.add(ao)
    group.scale.setScalar(PIECE_SCALE)
    group.position.copy(sqPos(square))
    const piece = { type, color, square, group, mesh, ao, lift: 0, liftTo: 0, tween: null }
    mesh.userData.piece = piece
    pieceGroup.add(group)
    return piece
  }
  function removePiece(piece) {
    pieceGroup.remove(piece.group)
    if (piece.fadeMat) piece.fadeMat.dispose()
  }

  // ----- animasi & render sesuai kebutuhan -----
  const tweens = new Set()
  let raf = 0
  let lastTime = 0
  function invalidate() {
    if (!raf && !disposed) raf = requestAnimationFrame(frameStep)
  }
  function tween(duration, update, done) {
    const t = { start: performance.now(), duration, update, done }
    tweens.add(t)
    invalidate()
    return t
  }
  function frameStep(now) {
    raf = 0
    if (!ready) return // shader masih dikompilasi; render pertama menyusul
    lastTime = now
    for (const t of [...tweens]) {
      const p = Math.min(1, (now - t.start) / t.duration)
      t.update(p)
      if (p >= 1) {
        tweens.delete(t)
        t.done?.()
      }
    }
    // angkat bidak (hover/selected) mendekati target
    let moving = false
    for (const piece of bySquare.values()) {
      if (piece.tween) continue
      const target = piece.liftTo
      if (Math.abs(piece.lift - target) > 0.002) {
        piece.lift += (target - piece.lift) * 0.28
        moving = true
      } else piece.lift = target
      piece.group.position.y = piece.lift + (piece === fallen?.piece ? fallen.y : 0)
      const spread = 1 + piece.lift * 1.6
      piece.ao.scale.setScalar(spread / (1 + piece.lift * 0.2))
      piece.ao.position.y = 0.006 - piece.lift / PIECE_SCALE
    }
    renderer.render(scene, camera)
    if (tweens.size || moving) invalidate()
  }

  function updateLifts() {
    for (const [sq, piece] of bySquare) {
      piece.liftTo = sq === selected ? 0.25 : sq === hovered ? 0.12 : 0
    }
    invalidate()
  }

  // ----- kamera -----
  let side = orientation
  let width = 1
  let height = 1
  const target = new THREE.Vector3()
  // Sudut kamera: 'normal' (perspektif miring) atau 'top' (hampir tegak lurus dari atas).
  let view = startView
  let elNow = null // sudut elevasi yang sedang dipakai (berubah halus saat ganti tampilan)
  let viewTween = null
  const TOP_EL = 1.47
  function viewEl() {
    if (view === 'top') return TOP_EL
    // makin sempit layarnya, makin tegak kamera supaya papan tetap besar
    const aspect = width / height
    return aspect < 0.95 ? 1.22 : aspect < 1.15 ? 1.12 : 0.98
  }
  function fitCamera() {
    camera.aspect = width / height
    if (!viewTween) elNow = viewEl()
    const el = elNow
    camera.fov = 30
    const az = side === 'w' ? 0 : Math.PI
    // dari atas: pusat papan tepat di tengah; miring: sedikit ke arah pemain
    const shift = 0.22 * (1 - Math.min(1, Math.max(0, (el - 0.98) / (TOP_EL - 0.98))))
    target.set(0, 0, side === 'w' ? shift : -shift)
    const half = TOTAL / 2
    const corners = [
      [-half, 0, -half], [half, 0, -half], [-half, 0, half], [half, 0, half],
      [-3.5, 1.4, -3.5], [3.5, 1.4, -3.5], [-half, -0.42, half], [half, -0.42, half],
    ].map((c) => new THREE.Vector3(...c))
    const place = (d) => {
      camera.position.set(target.x + Math.sin(az) * Math.cos(el) * d, target.y + Math.sin(el) * d, target.z + Math.cos(az) * Math.cos(el) * d)
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
    const fits = (d) => {
      place(d)
      return corners.every((c) => {
        const p = c.clone().project(camera)
        return Math.abs(p.x) <= 0.97 && Math.abs(p.y) <= 0.95
      })
    }
    let lo = 8, hi = 80
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2
      if (fits(mid)) hi = mid
      else lo = mid
    }
    place(hi)
  }

  /** Ganti sudut kamera dengan transisi 550 ms. */
  function setView(next) {
    if (next === view) return
    view = next
    const from = elNow ?? viewEl()
    const to = viewEl()
    if (viewTween) tweens.delete(viewTween)
    viewTween = tween(550, (p) => {
      elNow = from + (to - from) * easeInOut(p)
      fitCamera()
    }, () => {
      viewTween = null
      fitCamera()
    })
  }

  function resize(w, h) {
    width = Math.max(1, w)
    height = Math.max(1, h)
    renderer.setSize(width, height, false)
    fitCamera()
    invalidate()
  }

  // ----- posisi -----
  /** Samakan bidak dengan papan chess.js (game.board()). Tanpa animasi. */
  let currentRows = null
  function setPosition(rows) {
    currentRows = rows
    const want = new Map()
    rows.forEach((row, r) => row.forEach((cell, f) => cell && want.set(squareOf(f, 7 - r), cell)))
    for (const [sq, piece] of [...bySquare]) {
      const cell = want.get(sq)
      if (!cell || cell.type !== piece.type || cell.color !== piece.color) {
        removePiece(piece)
        bySquare.delete(sq)
      }
    }
    for (const [sq, cell] of want) {
      if (!bySquare.has(sq)) bySquare.set(sq, makePiece(cell.type, cell.color, sq))
      const piece = bySquare.get(sq)
      if (piece.tween) continue // masih meluncur; posisinya dirapikan saat tween selesai
      piece.group.position.copy(sqPos(sq))
      piece.group.rotation.set(0, 0, 0)
      piece.square = sq
    }
    fallen = null
    updateLifts()
  }

  function slide(piece, from, to, { duration = 280, arcHeight = 0.32, done } = {}) {
    const a = sqPos(from)
    const b = sqPos(to)
    const startLift = piece.lift
    piece.tween = tween(duration + 40, (p) => {
      // 280 ms gerak ease-in-out, 40 ms terakhir mengendap
      const moveP = Math.min(1, p * (duration + 40) / duration)
      const e = easeInOut(moveP)
      piece.group.position.x = a.x + (b.x - a.x) * e
      piece.group.position.z = a.z + (b.z - a.z) * e
      const settle = moveP >= 1 ? Math.sin(((p * (duration + 40) - duration) / 40) * Math.PI) * -0.02 : 0
      piece.group.position.y = startLift * (1 - e) + Math.sin(Math.PI * moveP) * arcHeight + settle
      piece.ao.scale.setScalar(1 + Math.sin(Math.PI * moveP) * 0.5)
    }, () => {
      piece.tween = null
      piece.lift = 0
      piece.group.position.copy(b)
      piece.ao.scale.setScalar(1)
      done?.()
    })
  }

  function vanish(piece) {
    const mat = piece.mesh.material.clone()
    mat.transparent = true
    piece.fadeMat = mat
    piece.mesh.material = mat
    piece.mesh.castShadow = false
    piece.ao.visible = false
    const y0 = piece.group.position.y
    tween(360, (p) => {
      const e = easeOut(p)
      mat.opacity = 1 - e
      piece.group.position.y = y0 - 0.12 * e
      piece.group.scale.setScalar(PIECE_SCALE * (1 - 0.12 * e))
    }, () => removePiece(piece))
  }

  /**
   * Animasikan satu langkah (objek verbose chess.js) lalu cocokkan dengan papan sesudahnya.
   * Rokade menggerakkan benteng, en passant menghapus pion di sebelah, promosi mengganti bidak saat mendarat.
   */
  function playMove(move, rowsAfter) {
    const piece = bySquare.get(move.from)
    currentRows = rowsAfter
    if (!piece || piece.tween) return setPosition(rowsAfter)
    let capturedSq = null
    if (move.flags.includes('e')) capturedSq = move.to[0] + move.from[1]
    else if (move.captured) capturedSq = move.to
    if (capturedSq && bySquare.has(capturedSq)) {
      const victim = bySquare.get(capturedSq)
      bySquare.delete(capturedSq)
      vanish(victim)
    }
    bySquare.delete(move.from)
    bySquare.set(move.to, piece)
    piece.square = move.to
    selected = null
    hovered = null
    const finish = () => {
      if (move.promotion && bySquare.get(move.to) === piece) {
        removePiece(piece)
        const fresh = makePiece(move.promotion, move.color, move.to)
        bySquare.set(move.to, fresh)
        fresh.group.scale.setScalar(PIECE_SCALE * 0.6)
        tween(220, (p) => fresh.group.scale.setScalar(PIECE_SCALE * (0.6 + 0.4 * easeOut(p))))
      }
      setPosition(currentRows) // jaga-jaga: papan visual selalu sama dengan aturan (posisi terbaru)
    }
    slide(piece, move.from, move.to, { arcHeight: piece.type === 'n' ? 0.6 : 0.3, done: finish })
    if (move.flags.includes('k') || move.flags.includes('q')) {
      const rank = move.from[1]
      const [rf, rt] = move.flags.includes('k') ? ['h', 'f'] : ['a', 'd']
      const rook = bySquare.get(rf + rank)
      if (rook) {
        bySquare.delete(rf + rank)
        bySquare.set(rt + rank, rook)
        rook.square = rt + rank
        slide(rook, rf + rank, rt + rank, { arcHeight: 0.22, done: () => setPosition(currentRows) })
      }
    }
    updateLifts()
  }

  // ----- penanda -----
  function addMark(mat, sq, { y = 0.004, geo = markGeo, scale = 1, order = 1 } = {}) {
    const m = new THREE.Mesh(geo, mat)
    m.rotation.x = -Math.PI / 2
    const p = sqPos(sq)
    m.position.set(p.x, y, p.z)
    m.scale.setScalar(scale)
    m.renderOrder = order
    marks.add(m)
  }
  /** marks: { last: [from,to], selected, legal: [], captures: [], check, cursor, promo } */
  function setMarks(next = {}) {
    marks.clear()
    for (const sq of next.last ?? []) addMark(lastMat, sq)
    if (next.selected) addMark(selMat, next.selected, { y: 0.005 })
    if (next.promo) addMark(promoMat, next.promo, { y: 0.005 })
    if (next.check) addMark(checkMat, next.check, { y: 0.0055, scale: 1.6 })
    for (const sq of next.legal ?? []) addMark(dotMat, sq, { y: 0.007, geo: dotGeo, order: 3 })
    for (const sq of next.captures ?? []) addMark(ringMat, sq, { y: 0.007, geo: ringGeo, order: 3 })
    if (next.cursor) addMark(cursorMat, next.cursor, { y: 0.008, order: 4 })
    selected = next.selected ?? null
    updateLifts()
  }

  function setHover(sq) {
    if (hovered === sq) return
    hovered = sq
    updateLifts()
  }

  /** Raja kalah direbahkan (skakmat). null untuk membatalkan. */
  function setFallen(sq) {
    if (fallen) {
      fallen.piece.group.rotation.set(0, 0, 0)
      fallen = null
    }
    const piece = sq && bySquare.get(sq)
    if (!piece) return invalidate()
    const state = { piece, y: 0 }
    fallen = state
    const dir = piece.color === 'w' ? 1 : -1
    tween(700, (p) => {
      if (fallen !== state) return // dibatalkan (mis. main lagi)
      const e = easeInOut(p)
      piece.group.rotation.z = dir * e * 1.42
      piece.group.rotation.y = e * 0.35
      state.y = e * 0.34
      piece.group.position.y = state.y
    })
  }

  /** Ganti tema papan tanpa membuat ulang scene (material sama, hanya warna & tekstur). */
  function setTheme(id) {
    if (id === theme.id) return
    theme = boardTheme(id)
    frameMat.color.set(theme.frameColor)
    whiteMat.color.set(theme.white)
    blackMat.color.set(theme.black)
    applyBoardTexture(side)
    invalidate()
  }

  function setOrientation(next) {
    side = next
    applyBoardTexture(side)
    fitCamera()
    invalidate()
  }

  // ----- memilih petak -----
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const hit = new THREE.Vector3()
  function pick(clientX, clientY) {
    const rect = canvas.getBoundingClientRect()
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(ndc, camera)
    const meshes = [...bySquare.values()].map((p) => p.mesh)
    const first = raycaster.intersectObjects(meshes, false)[0]
    if (first) return first.object.userData.piece.square
    if (!raycaster.ray.intersectPlane(plane, hit)) return null
    const f = Math.floor(hit.x + 4)
    const r = Math.floor(4 - hit.z)
    return f >= 0 && f < 8 && r >= 0 && r < 8 ? squareOf(f, r) : null
  }
  /** Posisi layar (px, relatif kanvas) dari titik di atas sebuah petak. */
  function project(sq, lift = 0) {
    const p = sqPos(sq)
    p.y = lift
    p.project(camera)
    return { x: (p.x + 1) / 2 * width, y: (1 - p.y) / 2 * height }
  }

  // hover dibatasi satu kali per frame
  let pending = null
  let hoverRaf = 0
  const onMove = (e) => {
    if (e.pointerType === 'touch') return
    pending = e
    if (hoverRaf) return
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = 0
      if (pending) onHover?.(pick(pending.clientX, pending.clientY))
    })
  }
  const onLeave = () => {
    pending = null
    onHover?.(null)
  }
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerleave', onLeave)
  const onContextLost = (e) => {
    e.preventDefault()
    onLost?.()
  }
  canvas.addEventListener('webglcontextlost', onContextLost)

  let disposed = false
  function dispose() {
    disposed = true
    cancelAnimationFrame(raf)
    cancelAnimationFrame(hoverRaf)
    canvas.removeEventListener('pointermove', onMove)
    canvas.removeEventListener('pointerleave', onLeave)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    for (const piece of bySquare.values()) removePiece(piece)
    for (const d of disposables) d.dispose?.()
    renderer.dispose()
  }

  applyBoardTexture(side)
  // Kompilasi semua shader (bidak, penanda, bayangan) secara paralel sebelum render pertama,
  // supaya halaman tidak membeku dan klik/makan pertama tidak tersendat.
  let ready = false
  const warm = [makePiece('q', 'w', 'a1'), makePiece('q', 'b', 'a2')]
  setMarks({ last: ['a3'], selected: 'a4', legal: ['a5'], captures: ['a6'], check: 'a7', cursor: 'a8', promo: 'b1' })
  const fade = warm[0].mesh.material.clone()
  fade.transparent = true
  const fadeProbe = new THREE.Mesh(geoOf('p'), fade)
  scene.add(fadeProbe)
  const finishWarm = () => {
    if (disposed) return
    warm.forEach(removePiece)
    scene.remove(fadeProbe)
    fade.dispose()
    setMarks({})
    ready = true
    invalidate()
    requestAnimationFrame(() => !disposed && onReady?.())
  }
  const compiling = renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))
  compiling.then(finishWarm, finishWarm)

  return { setView, setTheme, resize, setPosition, playMove, setMarks, setHover, setFallen, setOrientation, pick, project, invalidate, dispose, get lastTime() { return lastTime } }
}
