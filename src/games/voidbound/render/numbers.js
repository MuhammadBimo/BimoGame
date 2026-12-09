// Angka damage: tiap digit adalah satu titik GPU yang memotong atlas 0–9. Kolam tetap, tanpa DOM per angka,
// tanpa alokasi per frame, satu draw call.
import * as THREE from 'three'
import { heightAt } from '../sim/arena'

const POOL = 40
const DIGITS = 4
const LIFE = 0.7

function atlas() {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 96
  const g = c.getContext('2d')
  g.font = '900 80px system-ui, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineWidth = 12
  g.lineJoin = 'round'
  g.strokeStyle = '#12041f'
  g.fillStyle = '#ffffff'
  for (let i = 0; i < 10; i++) {
    g.strokeText(String(i), i * 64 + 32, 52)
    g.fillText(String(i), i * 64 + 32, 52)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function createNumbers(scene) {
  const total = POOL * DIGITS
  const geo = new THREE.BufferGeometry()
  const attr = (size) => new THREE.BufferAttribute(new Float32Array(total * size), size).setUsage(THREE.DynamicDrawUsage)
  const position = attr(3)
  const color = attr(4)
  const data = attr(2) // digit, ukuran
  geo.setAttribute('position', position)
  geo.setAttribute('tint', color)
  geo.setAttribute('data', data)
  geo.setDrawRange(0, 0)
  const texture = atlas()
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: texture }, uScale: { value: 1 } },
    vertexShader: `
      attribute vec4 tint; attribute vec2 data; uniform float uScale;
      varying vec4 vTint; varying float vDigit;
      void main() {
        vTint = tint; vDigit = data.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = data.y * uScale;
      }`,
    fragmentShader: `
      uniform sampler2D map; varying vec4 vTint; varying float vDigit;
      void main() {
        float x = (gl_PointCoord.x - 0.5) * 0.7 + 0.5;
        if (x < 0.0 || x > 1.0) discard;
        vec4 t = texture2D(map, vec2((vDigit + x) / 10.0, 1.0 - gl_PointCoord.y));
        if (t.a < 0.1) discard;
        gl_FragColor = vec4(t.rgb * vTint.rgb, t.a * vTint.a);
      }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  const points = new THREE.Points(geo, material)
  points.frustumCulled = false
  points.renderOrder = 20
  scene.add(points)

  const pool = Array.from({ length: POOL }, () => ({ life: 0, value: 0, x: 0, y: 0, z: 0, kind: 0 }))
  let next = 0

  return {
    material,
    /** jumlah digit yang sedang tergambar (untuk uji) */
    visible: () => geo.drawRange.count,
    /** kind: 0 = biasa, 1 = kritikal, 2 = damage ke Nyx */
    add(x, z, value, kind) {
      const n = pool[next]
      // terlalu ramai: angka biasa tidak menimpa angka yang baru saja muncul
      if (kind === 0 && n.life > LIFE - 0.2) return
      next = (next + 1) % POOL
      n.life = LIFE
      n.value = Math.min(9999, Math.max(1, Math.round(value)))
      n.kind = kind
      n.x = x + (Math.random() - 0.5) * 0.6
      n.z = z
      n.y = heightAt(x, z) + (kind === 2 ? 2.8 : 1.7)
    },
    update(dt) {
      let i = 0
      for (const n of pool) {
        if (n.life <= 0) continue
        n.life -= dt
        const k = 1 - Math.max(0, n.life) / LIFE
        const size = n.kind === 0 ? 0.62 : 0.88
        const [r, g, b] = n.kind === 2 ? [1, 0.32, 0.45] : n.kind === 1 ? [1, 0.82, 0.3] : [0.95, 0.9, 1]
        let digits = 1
        for (let v = n.value; v >= 10; v = Math.floor(v / 10)) digits++
        let v = n.value
        for (let d = digits - 1; d >= 0; d--) {
          position.setXYZ(i, n.x + (d - (digits - 1) / 2) * size * 0.52, n.y + k * 1.1, n.z)
          color.setXYZW(i, r, g, b, k > 0.65 ? (1 - k) / 0.35 : 1)
          data.setXY(i, v % 10, size)
          v = Math.floor(v / 10)
          i++
        }
      }
      geo.setDrawRange(0, i)
      position.needsUpdate = color.needsUpdate = data.needsUpdate = true
    },
    dispose() {
      geo.dispose()
      material.dispose()
      texture.dispose()
    },
  }
}
