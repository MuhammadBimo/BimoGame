// Perkakas geometri untuk model VOIDBOUND: permukaan parametrik, tabung meruncing, cangkang, kristal, lalu
// "dicat" per bagian (warna, kilap, logam, pendar, id bagian animasi, titik poros) dan digabung menjadi satu
// BufferGeometry. Semua bentuk dibuat sekali saat model dibangun; tidak ada pekerjaan per frame di sini.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const TAU = Math.PI * 2
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Nilai halus deterministik di ruang 3D (untuk bentuk organik tak beraturan). */
export function noise3(x, y, z) {
  return (
    Math.sin(x * 1.7 + Math.sin(y * 2.3 + z)) * 0.5 +
    Math.sin(y * 2.9 + Math.sin(z * 1.9 + x * 1.3)) * 0.3 +
    Math.sin(z * 4.1 + Math.sin(x * 3.1 + y * 2.2)) * 0.2
  )
}

/**
 * Permukaan parametrik: fn(u, v, out) dengan u = putaran 0..1 (tertutup), v = 0..1 dari atas ke bawah.
 * Titik sambungan berbagi vertex sehingga normalnya halus tanpa garis jahitan.
 */
export function surface(fn, around, down) {
  const pos = new Float32Array(around * (down + 1) * 3)
  const out = V()
  for (let j = 0; j <= down; j++) {
    for (let i = 0; i < around; i++) {
      fn(i / around, j / down, out)
      pos.set([out.x, out.y, out.z], (j * around + i) * 3)
    }
  }
  const index = []
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < around; i++) {
      const a = j * around + i
      const b = j * around + ((i + 1) % around)
      const c = a + around
      const d = b + around
      index.push(a, c, b, b, c, d)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** Gumpalan: bola yang jari-jarinya diubah oleh shape(dir) → pengali. scale = [x, y, z]. */
export function blob(radius, around, down, shape = () => 1, scale = [1, 1, 1]) {
  const dir = V()
  return surface(
    (u, v, out) => {
      const th = v * Math.PI
      const ph = u * TAU
      dir.set(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph))
      const r = radius * shape(dir)
      out.set(dir.x * r * scale[0], dir.y * r * scale[1], dir.z * r * scale[2])
    },
    around,
    down,
  )
}

/** Tabung mengikuti titik-titik, tebalnya diatur radius(t) (t = 0 pangkal .. 1 ujung). Ujung ditutup. */
export function tube(points, radius, along = 12, around = 8, flat = 1) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : V(...p))))
  const frames = curve.computeFrenetFrames(along, false)
  const p = V()
  return surface(
    (u, v, out) => {
      // v berjalan sepanjang kurva, dengan cincin pertama & terakhir mengerucut sebagai tutup
      const t = Math.min(1, Math.max(0, (v * (along + 2) - 1) / along))
      const cap = v === 0 || v === 1 ? 0 : 1
      const i = Math.round(t * along)
      curve.getPointAt(t, p)
      const r = radius(t) * cap
      const a = -u * TAU
      const n = frames.normals[i]
      const b = frames.binormals[i]
      out.set(p.x + (n.x * Math.cos(a) + b.x * Math.sin(a) * flat) * r, p.y + (n.y * Math.cos(a) + b.y * Math.sin(a) * flat) * r, p.z + (n.z * Math.cos(a) + b.z * Math.sin(a) * flat) * r)
    },
    around,
    along + 2,
  )
}

/** Kristal bersisi tegas (normal datar): ujung atas & bawah runcing. */
export function shard(radius, up, down = up * 0.5, sides = 5, twist = 0) {
  const tris = []
  const ring = Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * TAU + twist
    const r = radius * (i % 2 ? 0.78 : 1)
    return V(Math.cos(a) * r, 0, Math.sin(a) * r)
  })
  const top = V(radius * 0.15, up, 0)
  const bottom = V(0, -down, 0)
  for (let i = 0; i < sides; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % sides]
    tris.push(a, top, b, b, bottom, a)
  }
  const g = new THREE.BufferGeometry().setFromPoints(tris)
  g.computeVertexNormals()
  g.setIndex(tris.map((_, i) => i))
  return g
}

/** Cangkang lengkung bertebal (lempeng armor, kelopak): potongan bola luar + dalam + bibir. */
export function shell(radius, phiFrom, phiLen, thetaFrom, thetaLen, thickness = 0.06, around = 12, down = 8, ragged = 0) {
  const tris = []
  const point = (u, v, r) => {
    const th = thetaFrom + thetaLen * v * (ragged && v === 1 ? 1 + Math.sin(u * 17) * ragged : 1)
    const ph = phiFrom + phiLen * u
    return V(Math.sin(th) * Math.sin(ph) * r, Math.cos(th) * r, Math.sin(th) * Math.cos(ph) * r)
  }
  const quad = (a, b, c, d) => tris.push(a, c, b, b, c, d)
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < around; i++) {
      const u0 = i / around
      const u1 = (i + 1) / around
      const v0 = j / down
      const v1 = (j + 1) / down
      quad(point(u0, v0, radius), point(u1, v0, radius), point(u0, v1, radius), point(u1, v1, radius))
      const r = radius - thickness
      quad(point(u1, v0, r), point(u0, v0, r), point(u1, v1, r), point(u0, v1, r))
    }
  }
  for (let i = 0; i < around; i++) {
    const u0 = i / around
    const u1 = (i + 1) / around
    quad(point(u0, 1, radius), point(u1, 1, radius), point(u0, 1, radius - thickness), point(u1, 1, radius - thickness))
    quad(point(u1, 0, radius), point(u0, 0, radius), point(u1, 0, radius - thickness), point(u0, 0, radius - thickness))
  }
  for (let j = 0; j < down; j++) {
    const v0 = j / down
    const v1 = (j + 1) / down
    quad(point(0, v1, radius), point(0, v0, radius), point(0, v1, radius - thickness), point(0, v0, radius - thickness))
    quad(point(1, v0, radius), point(1, v1, radius), point(1, v0, radius - thickness), point(1, v1, radius - thickness))
  }
  const g = new THREE.BufferGeometry().setFromPoints(tris)
  g.computeVertexNormals()
  const normal = g.attributes.normal
  const faces = around * down * 12 // vertex permukaan luar + dalam ada di awal daftar
  for (let i = 0; i < faces; i++) {
    const sign = Math.floor(i / 6) % 2 ? -1 : 1
    const p = tris[i]
    const len = (p.length() || 1) * sign
    normal.setXYZ(i, p.x / len, p.y / len, p.z / len)
  }
  g.setIndex(tris.map((_, i) => i))
  return g
}

const raw = new THREE.Color()
const rgb = (hex) => raw.setHex(hex, THREE.LinearSRGBColorSpace) // pakai nilai apa adanya (shader sendiri)

/**
 * Kumpulan bagian bercat. add(geometry, opsi):
 *   color, color2 (gradasi dari bawah ke atas), gloss 0..1, metal 0..1, glow 0..1, crack 0..1,
 *   part (id animasi), pivot [x,y,z], at [x,y,z], rot [x,y,z], scale (angka atau [x,y,z])
 */
export function builder() {
  const list = []
  const matrix = new THREE.Matrix4()
  const quat = new THREE.Quaternion()
  const euler = new THREE.Euler()
  return {
    add(geometry, o = {}) {
      const g = geometry
      g.deleteAttribute('uv')
      if (o.at || o.rot || o.scale) {
        const s = typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : (o.scale ?? [1, 1, 1])
        quat.setFromEuler(euler.set(...(o.rot ?? [0, 0, 0])))
        matrix.compose(V(...(o.at ?? [0, 0, 0])), quat, V(...s))
        g.applyMatrix4(matrix)
        // skala negatif membalik arah segitiga: kembalikan supaya sisi depan tetap menghadap luar
        if (s[0] * s[1] * s[2] < 0) {
          const index = g.index.array
          for (let i = 0; i < index.length; i += 3) {
            const t = index[i + 1]
            index[i + 1] = index[i + 2]
            index[i + 2] = t
          }
        }
      }
      const n = g.attributes.position.count
      const color = new Float32Array(n * 3)
      const surf = new Float32Array(n * 4)
      const part = new Float32Array(n)
      const pivot = new Float32Array(n * 3)
      g.computeBoundingBox()
      const { min, max } = g.boundingBox
      const c1 = rgb(o.color ?? 0xffffff).toArray()
      const c2 = o.color2 === undefined ? c1 : rgb(o.color2).toArray()
      const pos = g.attributes.position
      for (let i = 0; i < n; i++) {
        const k = max.y > min.y ? (pos.getY(i) - min.y) / (max.y - min.y) : 0
        color.set([lerp(c1[0], c2[0], k), lerp(c1[1], c2[1], k), lerp(c1[2], c2[2], k)], i * 3)
        surf.set([o.gloss ?? 0.3, o.metal ?? 0, o.glow ?? 0, o.crack ?? 0], i * 4)
        part[i] = o.part ?? 0
        pivot.set(o.pivot ?? [0, 0, 0], i * 3)
      }
      g.setAttribute('color', new THREE.BufferAttribute(color, 3))
      g.setAttribute('surf', new THREE.BufferAttribute(surf, 4))
      g.setAttribute('part', new THREE.BufferAttribute(part, 1))
      g.setAttribute('pivot', new THREE.BufferAttribute(pivot, 3))
      list.push(g)
      return this
    },
    build() {
      const merged = mergeGeometries(list, false)
      for (const g of list) g.dispose()
      list.length = 0
      merged.computeBoundingSphere()
      return merged
    },
  }
}
