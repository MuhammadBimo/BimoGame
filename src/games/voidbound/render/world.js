// Membangun The Abyssal Shrine di scene three.js dari data arena (sim/arena.js).
// Prinsip ringan: material Lambert (cahaya per-vertex), tanpa bayangan real-time,
// objek berulang lewat InstancedMesh yang dikelompokkan per area supaya frustum culling tetap bekerja.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { rng } from '../engine/rng'
import { ARENA, LAKE, PLATFORM, RUNES } from '../sim/arena'
import { glowPoints, motePoints } from './points'
import { crackTexture, groundTexture, macroTexture, mistTexture, runeTexture } from './textures'

const PI = Math.PI

// Reruntuhan kuil: satu geometri gabungan per jenis (tetap satu draw call per kelompok). Ukurannya setara
// bentuk polos sebelumnya (alas di y = 0, tinggi 1), jadi tabrakan di sim/arena.js tidak berubah.
function merged(parts) {
  const list = parts.map((g) => (g.index ? g.toNonIndexed() : g))
  const out = mergeGeometries(list, false)
  for (const g of [...parts, ...list]) g.dispose()
  return out
}
const slab = (w, h, y, d = w) => new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, 0)
const drum = (top, bottom, h, y, sides = 10) => new THREE.CylinderGeometry(top, bottom, h, sides).translate(0, y + h / 2, 0)
const columnGeometry = () =>
  merged([
    slab(1.28, 0.07, 0),
    drum(0.56, 0.62, 0.05, 0.07),
    drum(0.43, 0.5, 0.72, 0.12),
    drum(0.52, 0.52, 0.035, 0.3),
    drum(0.48, 0.48, 0.035, 0.66),
    drum(0.6, 0.45, 0.07, 0.84),
    slab(1.2, 0.09, 0.91),
  ])
const wallGeometry = () => {
  const parts = [slab(1.05, 0.1, 0, 1.18), slab(0.94, 0.8, 0.1, 0.92), slab(1.03, 0.1, 0.9, 1.08)]
  // tiga batu yang tersisa di atas dinding
  for (const [x, w, h] of [[-0.32, 0.24, 0.12], [0.06, 0.3, 0.07], [0.36, 0.18, 0.15]]) parts.push(new THREE.BoxGeometry(w, h, 0.8).translate(x, 1 + h / 2, 0))
  return merged(parts)
}
const obeliskGeometry = () =>
  merged([
    slab(1.18, 0.07, 0),
    slab(0.94, 0.05, 0.07),
    drum(0.3, 0.52, 0.72, 0.12, 4).rotateY(PI / 4),
    drum(0.42, 0.42, 0.03, 0.6, 4).rotateY(PI / 4),
    new THREE.ConeGeometry(0.34, 0.16, 4).translate(0, 0.92, 0).rotateY(PI / 4),
  ])

export function buildWorld(scene, layout, q, maxAnisotropy) {
  const trash = []
  const keep = (thing) => {
    trash.push(thing)
    return thing
  }
  const animated = [] // fungsi (t) yang dipanggil tiap frame
  const W = ARENA.edgeW * 2
  const D = ARENA.edgeD * 2
  const aniso = Math.min(q.anisotropy, maxAnisotropy)

  // ---------- lantai pulau: batu + retakan menyala (emissive) + peta cahaya per zona (lightMap)
  const stone = keep(groundTexture())
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping
  stone.repeat.set(W / 6, D / 6)
  stone.anisotropy = aniso
  const cracks = keep(crackTexture())
  cracks.wrapS = cracks.wrapT = THREE.RepeatWrapping
  cracks.repeat.set(W / 19, D / 19)
  cracks.offset.set(0.37, 0.61)
  cracks.anisotropy = aniso
  const light = keep(macroTexture())
  light.channel = 1
  const groundGeo = keep(new THREE.PlaneGeometry(W, D))
  groundGeo.rotateX(-PI / 2)
  groundGeo.setAttribute('uv1', groundGeo.getAttribute('uv').clone())
  const groundMat = keep(new THREE.MeshLambertMaterial({
    map: stone,
    emissive: 0xa45cff,
    emissiveMap: cracks,
    emissiveIntensity: 1,
    lightMap: light,
    lightMapIntensity: 2.4,
  }))
  scene.add(new THREE.Mesh(groundGeo, groundMat))
  animated.push((t) => {
    groundMat.emissiveIntensity = 0.5 + Math.sin(t * 1.3) * 0.18
  })

  // ---------- tebing pulau & garis energi di bibirnya
  const cliffMat = keep(new THREE.MeshLambertMaterial({ color: 0x241b31 }))
  const cliffDepth = 14
  for (const [w, d, x, z] of [[W + 2, 1, 0, -ARENA.edgeD - 0.5], [W + 2, 1, 0, ARENA.edgeD + 0.5], [1, D, -ARENA.edgeW - 0.5, 0], [1, D, ARENA.edgeW + 0.5, 0]]) {
    const mesh = new THREE.Mesh(keep(new THREE.BoxGeometry(w, cliffDepth, d)), cliffMat)
    mesh.position.set(x, -cliffDepth / 2 - 0.01, z)
    scene.add(mesh)
  }
  const edgeMat = keep(new THREE.MeshBasicMaterial({ color: 0x9d5cff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }))
  for (const [w, d, x, z] of [[W, 0.35, 0, -ARENA.edgeD + 0.18], [W, 0.35, 0, ARENA.edgeD - 0.18], [0.35, D, -ARENA.edgeW + 0.18, 0], [0.35, D, ARENA.edgeW - 0.18, 0]]) {
    const strip = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2)), edgeMat)
    strip.position.set(x, 0.02, z)
    scene.add(strip)
  }

  // ---------- properti (pilar, balok, batu, kristal, obelisk)
  const geos = {
    pillar: keep(columnGeometry()),
    block: keep(wallGeometry()),
    rock: keep(new THREE.DodecahedronGeometry(0.5, 0)),
    crystal: keep(new THREE.OctahedronGeometry(1, 0).translate(0, 1, 0)),
    obelisk: keep(obeliskGeometry()),
  }
  const mats = {
    stone: keep(new THREE.MeshLambertMaterial({ color: 0x8a82a0, flatShading: true })),
    dark: keep(new THREE.MeshLambertMaterial({ color: 0x564c68, flatShading: true })),
    obsidian: keep(new THREE.MeshLambertMaterial({ color: 0x33283f, emissive: 0x4a1490, emissiveIntensity: 0.45, flatShading: true })),
    crystal: keep(new THREE.MeshLambertMaterial({ color: 0xd2c0ff, emissive: 0x8d3dff, emissiveIntensity: 0.9, flatShading: true })),
  }
  const groups = new Map()
  for (const p of layout.props) {
    const key = `${p.zone}|${p.kind}|${p.mat}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(p)
  }
  const dummy = new THREE.Object3D()
  const tint = new THREE.Color()
  for (const [key, items] of groups) {
    const [, kind, mat] = key.split('|')
    const mesh = new THREE.InstancedMesh(geos[kind], mats[mat], items.length)
    items.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.set(p.rx, p.ry, p.rz)
      dummy.scale.set(p.sx, p.sy, p.sz)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, tint.setScalar(p.tint))
    })
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }

  // ---------- panggung Ancient Sanctuary
  const platform = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(PLATFORM.top, PLATFORM.bottom, PLATFORM.h, 8)),
    keep(new THREE.MeshLambertMaterial({ color: 0x5e5672, flatShading: true })),
  )
  platform.position.set(PLATFORM.x, PLATFORM.h / 2, PLATFORM.z)
  platform.rotation.y = PI / 8
  scene.add(platform)

  // ---------- lingkaran rune berputar (plaza & panggung)
  const runeTex = keep(runeTexture())
  for (const [i, rune] of RUNES.entries()) {
    const mat = keep(new THREE.MeshBasicMaterial({ map: runeTex, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, color: i ? 0xd9b8ff : 0xb991ff }))
    const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(rune.size, rune.size).rotateX(-PI / 2)), mat)
    mesh.position.set(rune.x, rune.y, rune.z)
    scene.add(mesh)
    animated.push((t) => {
      mesh.rotation.y = t * (i ? -0.05 : 0.03)
      mat.opacity = 0.55 + Math.sin(t * 0.9 + i) * 0.2
    })
  }

  // ---------- cincin energi di atas altar
  const ringMat = keep(new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }))
  const rings = [2.4, 1.6].map((r, i) => {
    const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(r, 0.06, 6, 64)), ringMat)
    ring.position.set(PLATFORM.x, PLATFORM.h + 3.4, PLATFORM.z)
    scene.add(ring)
    return [ring, i]
  })
  animated.push((t) => {
    for (const [ring, i] of rings) {
      ring.rotation.x = PI / 2 + Math.sin(t * 0.7 + i) * 0.35
      ring.rotation.y = t * (i ? -0.9 : 0.6)
      ring.position.y = PLATFORM.h + 3.4 + Math.sin(t * 1.2) * 0.15
    }
  })

  // ---------- Abyssal Lake: permukaan gelap beriak (shader), bisa dilintasi karena Nyx melayang
  const lakeMat = keep(new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c) * 2.0;
        vec3 deep = vec3(0.04, 0.02, 0.11);
        vec3 mid = vec3(0.20, 0.10, 0.44);
        float swirl = 0.5 + 0.5 * sin(atan(c.y, c.x) * 3.0 + r * 10.0 - uTime * 0.6);
        float ripple = pow(0.5 + 0.5 * sin(r * 28.0 - uTime * 1.8), 6.0) * (1.0 - r) * 0.35;
        vec3 col = mix(deep, mid, (1.0 - r) * 0.55 + swirl * 0.15) + vec3(0.6, 0.45, 1.0) * ripple;
        col += vec3(0.5, 0.3, 1.0) * smoothstep(0.84, 0.97, r) * 0.8;
        float alpha = 1.0 - smoothstep(0.97, 1.0, r);
        gl_FragColor = vec4(col, alpha * 0.95);
        #include <fog_fragment>
      }`,
    fog: true,
    transparent: true,
    depthWrite: false,
  }))
  const lake = new THREE.Mesh(keep(new THREE.CircleGeometry(LAKE.r, 48).rotateX(-PI / 2)), lakeMat)
  lake.position.set(LAKE.x, 0.025, LAKE.z)
  scene.add(lake)
  animated.push((t) => {
    lakeMat.uniforms.uTime.value = t
  })
  // batu melayang di atas danau
  for (const f of layout.floaters) {
    const rock = new THREE.Mesh(geos.rock, mats.dark)
    rock.scale.setScalar(f.s)
    rock.position.set(f.x, f.y, f.z)
    scene.add(rock)
    animated.push((t) => {
      rock.position.y = f.y + Math.sin(t * 0.8 + f.phase * 6) * 0.25
      rock.rotation.y = t * 0.2 + f.phase * 6
    })
  }

  // ---------- cahaya kristal/obelisk & debu energi (GPU)
  const glows = glowPoints(layout.glows)
  keep(glows.geometry)
  keep(glows.material)
  scene.add(glows)
  const motes = motePoints(q.motes, { w: W - 4, d: D - 4 }, rng(99))
  keep(motes.geometry)
  keep(motes.material)
  scene.add(motes)
  animated.push((t) => {
    glows.material.uniforms.uTime.value = t
    motes.material.uniforms.uTime.value = t
  })

  // ---------- lapisan kabut rendah yang bergeser (hanya Medium/High)
  if (q.mist > 0) {
    const mistTex = keep(mistTexture())
    mistTex.wrapS = mistTex.wrapT = THREE.RepeatWrapping
    const rand = rng(41)
    for (let i = 0; i < q.mist; i++) {
      const tex = keep(mistTex.clone())
      tex.repeat.set(2, 2)
      const mat = keep(new THREE.MeshBasicMaterial({ map: tex, color: 0xbfa8ff, transparent: true, opacity: 0.09, depthWrite: false }))
      const sheet = new THREE.Mesh(keep(new THREE.PlaneGeometry(34, 24).rotateX(-PI / 2)), mat)
      sheet.position.set((rand() - 0.5) * (W - 30), 0.35 + i * 0.12, (rand() - 0.5) * (D - 20))
      scene.add(sheet)
      const speed = 0.006 + rand() * 0.01
      animated.push((t) => {
        tex.offset.set(t * speed, t * speed * 0.6)
      })
    }
  }

  return {
    update(t) {
      for (let i = 0; i < animated.length; i++) animated[i](t)
    },
    /** uScale partikel = tinggi kanvas (px) / (2·tan(fov/2)) supaya ukuran titik setara satuan dunia */
    setPointScale(scale) {
      glows.material.uniforms.uScale.value = scale
      motes.material.uniforms.uScale.value = scale
    },
    dispose() {
      for (const thing of trash) thing.dispose()
    },
  }
}
