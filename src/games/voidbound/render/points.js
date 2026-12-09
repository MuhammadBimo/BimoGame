// Partikel berbasis THREE.Points + shader. Gerak dihitung di GPU dari waktu (uTime),
// jadi ratusan partikel tidak membebani CPU dan tidak ada data yang diunggah ulang tiap frame.
// Kecuali `sparks`: kolam partikel kecil (CPU) untuk ledakan dash, hanya diperbarui saat ada yang hidup.
import * as THREE from 'three'

// kamera ortografis: ukuran titik (satuan dunia) → piksel cukup dikali skala layar, tanpa dibagi jarak
const SIZE_VERTEX = 'gl_PointSize = size * uScale;'

const SOFT_FRAGMENT = `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vColor, a * a * vAlpha);
}`

function material(vertexShader, uniforms = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 400 }, ...uniforms },
    vertexShader,
    fragmentShader: SOFT_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}

function geometry(count, attributes) {
  const geo = new THREE.BufferGeometry()
  for (const [name, size, fill] of attributes) {
    const data = new Float32Array(count * size)
    for (let i = 0; i < count; i++) fill(data, i * size, i)
    geo.setAttribute(name, new THREE.BufferAttribute(data, size))
  }
  return geo
}

/** Cahaya lembut berdenyut (kristal, obelisk, altar). items: [{ x, y, z, size, color, phase }] */
export function glowPoints(items) {
  const color = new THREE.Color()
  const geo = geometry(items.length, [
    ['position', 3, (d, o, i) => d.set([items[i].x, items[i].y, items[i].z], o)],
    ['aSize', 1, (d, o, i) => (d[o] = items[i].size)],
    ['aPhase', 1, (d, o, i) => (d[o] = items[i].phase)],
    // shader menulis warna langsung ke layar: simpan nilai hex apa adanya (tanpa konversi ke linear)
    ['aColor', 3, (d, o, i) => d.set(color.setHex(items[i].color, THREE.LinearSRGBColorSpace).toArray(), o)],
  ])
  const mat = material(`
    attribute float aSize; attribute float aPhase; attribute vec3 aColor;
    uniform float uTime; uniform float uScale;
    varying vec3 vColor; varying float vAlpha;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float pulse = 0.78 + 0.22 * sin(uTime * 1.5 + aPhase * 6.2831);
      float size = aSize * pulse;
      ${SIZE_VERTEX}
      vColor = aColor; vAlpha = 0.55 * pulse;
      gl_Position = projectionMatrix * mv;
    }`)
  return new THREE.Points(geo, mat)
}

/** Debu energi yang naik pelan di seluruh arena. */
export function motePoints(count, area, rand) {
  const geo = geometry(count, [
    ['position', 3, (d, o) => d.set([(rand() - 0.5) * area.w, rand() * 5, (rand() - 0.5) * area.d], o)],
    ['aPhase', 1, (d, o) => (d[o] = rand())],
  ])
  const mat = material(`
    attribute float aPhase;
    uniform float uTime; uniform float uScale;
    varying vec3 vColor; varying float vAlpha;
    void main() {
      vec3 p = position;
      float h = 5.0;
      p.y = mod(p.y + uTime * (0.25 + aPhase * 0.4), h);
      p.x += sin(uTime * 0.5 + aPhase * 12.0) * 0.5;
      p.z += cos(uTime * 0.4 + aPhase * 9.0) * 0.4;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      float size = 0.12 + aPhase * 0.12;
      ${SIZE_VERTEX}
      vColor = mix(vec3(0.72, 0.52, 1.0), vec3(1.0, 0.62, 0.95), step(0.8, aPhase));
      vAlpha = sin(p.y / h * 3.14159) * 0.9;
      gl_Position = projectionMatrix * mv;
    }`)
  return new THREE.Points(geo, mat)
}

/** Titik energi yang mengorbit Nyx (pusat lewat uniform uCenter). */
export function orbitPoints(count, rand) {
  const geo = geometry(count, [
    ['position', 3, (d, o) => d.set([0, 0, 0], o)],
    ['aPhase', 1, (d, o) => (d[o] = rand())],
  ])
  const mat = material(
    `
    attribute float aPhase;
    uniform float uTime; uniform float uScale; uniform vec3 uCenter;
    varying vec3 vColor; varying float vAlpha;
    void main() {
      float a = aPhase * 6.2831 + uTime * (0.7 + aPhase * 0.9);
      float r = 0.85 + aPhase * 0.6;
      vec3 p = uCenter + vec3(cos(a) * r, sin(uTime * 2.0 + aPhase * 9.0) * 0.35 + (aPhase - 0.5) * 0.9, sin(a) * r * 0.7);
      vec4 mv = viewMatrix * vec4(p, 1.0);
      float size = 0.14 + aPhase * 0.1;
      ${SIZE_VERTEX}
      vColor = vec3(0.82, 0.66, 1.0);
      vAlpha = 0.6 + 0.4 * sin(uTime * 3.0 + aPhase * 20.0);
      gl_Position = projectionMatrix * mv;
    }`,
    { uCenter: { value: new THREE.Vector3() } },
  )
  const points = new THREE.Points(geo, mat)
  points.frustumCulled = false // posisinya dihitung di shader
  return points
}

/** Kolam percikan untuk ledakan dash. burst() memakai ulang partikel yang sudah mati. */
export function sparkPool(count) {
  const pos = new Float32Array(count * 3)
  const vel = new Float32Array(count * 3)
  const life = new Float32Array(count)
  const alpha = new Float32Array(count)
  const geo = new THREE.BufferGeometry()
  const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)
  const alphaAttr = new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute('position', posAttr)
  geo.setAttribute('aAlpha', alphaAttr)
  const mat = material(`
    attribute float aAlpha;
    uniform float uScale;
    varying vec3 vColor; varying float vAlpha;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float size = 0.22;
      ${SIZE_VERTEX}
      vColor = vec3(0.85, 0.65, 1.0); vAlpha = aAlpha;
      gl_Position = projectionMatrix * mv;
    }`)
  const points = new THREE.Points(geo, mat)
  points.frustumCulled = false
  let alive = 0
  let next = 0

  return {
    points,
    burst(x, y, z, dirX, dirZ, n) {
      for (let k = 0; k < n; k++) {
        const i = next
        next = (next + 1) % count
        const a = Math.random() * Math.PI * 2
        const s = 2 + Math.random() * 4
        pos[i * 3] = x
        pos[i * 3 + 1] = y + Math.random() * 0.6
        pos[i * 3 + 2] = z
        // menyebar ke segala arah, condong ke belakang arah dash
        vel[i * 3] = Math.cos(a) * s - dirX * 5
        vel[i * 3 + 1] = 1 + Math.random() * 2.5
        vel[i * 3 + 2] = Math.sin(a) * s - dirZ * 5
        life[i] = 0.45 + Math.random() * 0.35
      }
      alive = count
    },
    update(dt) {
      if (!alive) return
      alive = 0
      for (let i = 0; i < count; i++) {
        if (life[i] <= 0) {
          alpha[i] = 0
          continue
        }
        alive++
        life[i] -= dt
        vel[i * 3] *= 0.92
        vel[i * 3 + 2] *= 0.92
        vel[i * 3 + 1] -= 4 * dt
        pos[i * 3] += vel[i * 3] * dt
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt
        alpha[i] = Math.max(0, life[i]) * 1.6
      }
      posAttr.needsUpdate = true
      alphaAttr.needsUpdate = true
    },
    get material() {
      return mat
    },
  }
}

/**
 * Kolam titik dinamis (satu draw call) untuk efek yang posisinya berubah tiap frame: orb & jejaknya,
 * peluru, kristal EXP, cahaya ancang-ancang, partikel skill. Diisi ulang tiap frame lewat push();
 * array dibuat sekali, hanya bagian yang terisi yang diunggah ke GPU.
 */
export function dynamicPoints(max) {
  const pos = new Float32Array(max * 3)
  const col = new Float32Array(max * 3)
  const size = new Float32Array(max)
  const alpha = new Float32Array(max)
  const geo = new THREE.BufferGeometry()
  const attrs = [
    ['position', pos, 3],
    ['aColor', col, 3],
    ['aSize', size, 1],
    ['aAlpha', alpha, 1],
  ].map(([name, data, n]) => {
    const attr = new THREE.BufferAttribute(data, n).setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute(name, attr)
    return attr
  })
  const mat = material(`
    attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
    uniform float uScale;
    varying vec3 vColor; varying float vAlpha;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float size = aSize;
      ${SIZE_VERTEX}
      vColor = aColor; vAlpha = aAlpha;
      gl_Position = projectionMatrix * mv;
    }`)
  const points = new THREE.Points(geo, mat)
  points.frustumCulled = false
  points.renderOrder = 12
  let n = 0
  return {
    points,
    material: mat,
    begin() {
      n = 0
    },
    push(x, y, z, s, r, g, b, a) {
      if (n >= max) return
      const i = n * 3
      pos[i] = x
      pos[i + 1] = y
      pos[i + 2] = z
      col[i] = r
      col[i + 1] = g
      col[i + 2] = b
      size[n] = s
      alpha[n] = a
      n++
    },
    end() {
      geo.setDrawRange(0, n)
      for (const attr of attrs) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, n * attr.itemSize)
        attr.needsUpdate = true
      }
    },
    get count() {
      return n
    },
  }
}
