// Panggung arena (three.js). Hanya lingkungan dan meja; kartu, kursi, dan tombol tetap DOM.
// Kamera selalu dari sisi pemain dan diatur supaya meja 3D menempati kotak meja DOM,
// sehingga kursi dan kartu DOM tetap pas di atas meja.
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { opts } from './fc/lib.js'

export { THREE }

const SETTINGS = {
  // fps rendah sudah cukup: yang bergerak hanya kelopak, kabut, dan lampu
  full: { pixelRatio: 1, fps: 30, shadows: true, bloom: true, shadowSize: 1024 },
  lite: { pixelRatio: 0.9, fps: 15, shadows: false, bloom: false },
}
// koreksi warna dari core.js desain asli (tanpa grain dan fade)
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, vignette: { value: 0.35 }, tint: { value: new THREE.Color(1, 1, 1) }, lift: { value: new THREE.Color(0, 0, 0) }, sat: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float vignette, sat; uniform vec3 tint, lift; varying vec2 vUv;
  void main(){ vec3 col = texture2D(tDiffuse, vUv).rgb;
    float l = dot(col, vec3(.299,.587,.114)); col = mix(vec3(l), col, sat);
    col = col*tint + lift*(1.-col);
    vec2 d = vUv-.5; col *= clamp(1. - dot(d,d)*vignette*2.2, 0., 1.);
    gl_FragColor = vec4(col,1.); }`,
}
const COLOR_KEYS = { r: 'red', y: 'yellow', g: 'green', b: 'blue' }

/** Kotak meja DOM (lihat .arena-table di arena.css) dalam piksel. */
export function tableBox(w, h) {
  const width = Math.min(w * 0.94, 860)
  const height = h * 0.54
  return { width, height, cx: w / 2, cy: h * 0.22 + height / 2 }
}

const _v = new THREE.Vector3()
/** Letakkan kamera di sisi pemain (+Z) supaya tepi meja berjari-jari `radius` mengisi kotak meja. */
export function fitCamera(camera, w, h, y, radius) {
  const box = tableBox(w, h)
  camera.aspect = w / h
  camera.clearViewOffset()
  // sudut pandang mengikuti bentuk kotak: makin pipih, makin landai
  const el = Math.asin(Math.min(0.97, Math.max(0.36, (box.height / box.width) * 0.95)))
  const rim = Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * Math.PI * 2) * radius, Math.sin((i / 24) * Math.PI * 2) * radius])
  const measure = () => {
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
    for (const [x, z] of rim) {
      _v.set(x, y, z).project(camera)
      x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y)
    }
    return { width: ((x1 - x0) / 2) * w, center: ((1 - (y0 + y1) / 2) / 2) * h }
  }
  let dist = radius * 4
  for (let i = 0; i < 8; i++) {
    camera.position.set(0, y + Math.sin(el) * dist, Math.cos(el) * dist)
    camera.lookAt(0, y, 0)
    dist *= measure().width / box.width
  }
  camera.position.set(0, y + Math.sin(el) * dist, Math.cos(el) * dist)
  camera.lookAt(0, y, 0)
  const { center } = measure()
  // geser bingkai, bukan kamera, agar perspektif meja tetap sama
  camera.setViewOffset(w, h, 0, center - box.cy, w, h)
  camera.updateProjectionMatrix()
}

// Mode hemat: shader lebih pendek = kompilasi lebih cepat di GPU lemah.
// Material physical (kaca/es, perlu render tambahan untuk transmission) jadi standard,
// dan lampu titik dibatasi tiga yang paling terang.
const MAX_POINT_LIGHTS = 3
function simplify(scene) {
  const swapped = new Map()
  const swap = (material) => {
    if (!material?.isMeshPhysicalMaterial) return material
    if (!swapped.has(material)) {
      const m = material
      const glass = m.transmission > 0
      const plain = new THREE.MeshStandardMaterial({
        color: m.color, roughness: m.roughness, metalness: m.metalness, map: m.map, normalMap: m.normalMap,
        emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, emissiveMap: m.emissiveMap, alphaMap: m.alphaMap,
        side: m.side, depthWrite: glass ? false : m.depthWrite, transparent: m.transparent || glass,
        opacity: glass ? Math.min(m.opacity, 0.55) : m.opacity, vertexColors: m.vertexColors,
      })
      swapped.set(material, plain)
      m.dispose()
    }
    return swapped.get(material)
  }
  const points = []
  scene.traverse((node) => {
    if (node.isMesh) node.material = Array.isArray(node.material) ? node.material.map(swap) : swap(node.material)
    if (node.isPointLight) points.push(node)
  })
  points
    .sort((a, b) => b.intensity - a.intensity)
    .slice(MAX_POINT_LIGHTS)
    .forEach((light) => light.removeFromParent())
}

function disposeTree(root) {
  root.traverse((node) => {
    node.geometry?.dispose()
    const materials = Array.isArray(node.material) ? node.material : node.material ? [node.material] : []
    for (const material of materials) {
      for (const value of Object.values(material)) if (value?.isTexture) value.dispose()
      material.dispose()
    }
    node.renderTarget?.dispose?.()
    node.dispose?.()
  })
}

/** Membangun arena. Mengembalikan { render(t, dt), resize(w, h), setTint(hex, pulse, key), dispose() }. */
export function createStage({ canvas, build, quality, dpr = 1 }) {
  const settings = SETTINGS[quality] ?? SETTINGS.lite
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: quality === 'full' ? 'high-performance' : 'low-power' })
  renderer.setPixelRatio(Math.min(dpr, settings.pixelRatio))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = settings.shadows
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  opts.lite = !settings.bloom
  const arena = build({ scene, renderer, THREE })
  opts.lite = false
  const post = arena.post ?? {}
  // kamera kita lebih dekat ke meja yang terang daripada kamera siaran desain asli
  renderer.toneMappingExposure = (post.exposure ?? 1) * 0.9

  // bayangan: peta lebih kecil, atau mati di mode hemat
  scene.traverse((node) => {
    if (!node.isLight || !node.shadow) return
    if (!settings.shadows) node.castShadow = false
    else node.shadow.mapSize.set(Math.min(node.shadow.mapSize.x, settings.shadowSize), Math.min(node.shadow.mapSize.y, settings.shadowSize))
  })
  if (!settings.bloom) simplify(scene)

  // pantulan lingkungan (dihitung sekali)
  let envTarget = null
  // Cukup dari kubah langit: merender seluruh scene ke kubus memakan 5-10 detik di laptop lemah.
  const sky = scene.children.find((node) => node.isMesh && node.renderOrder === -10)
  if (arena.envFrom && sky) {
    const pmrem = new THREE.PMREMGenerator(renderer)
    const skyScene = new THREE.Scene()
    skyScene.add(new THREE.Mesh(sky.geometry, sky.material))
    envTarget = pmrem.fromScene(skyScene, 0.04, 0.1, 900, { size: 128 })
    scene.environment = envTarget.texture
    scene.environmentIntensity = arena.envIntensity ?? 1
    pmrem.dispose()
  }

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.05, 900)
  const tableY = arena.table?.y ?? 1
  const radius = (arena.table?.rig?.seatR ?? 1.3) + 0.38

  // cahaya warna aktif di atas meja (Color Shift/Burst)
  const accent = new THREE.PointLight('#ffffff', 0, radius * 4, 1.6)
  accent.position.set(0, tableY + 1.4, 0.3)
  scene.add(accent)
  const tint = { color: new THREE.Color('#ffffff'), level: 0, pulse: 0 }
  const table = { activeColor: null }

  let composer = null
  let bloom = null
  if (settings.bloom) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }))
    composer.addPass(new RenderPass(scene, camera))
    bloom = new UnrealBloomPass(new THREE.Vector2(128, 128), (post.bloom ?? 0.5) * 0.6, post.bloomRadius ?? 0.5, Math.min(0.95, (post.bloomThreshold ?? 0.85) + 0.05))
    composer.addPass(bloom)
    composer.addPass(new OutputPass())
    const grade = new ShaderPass(GradeShader)
    const g = grade.uniforms
    g.vignette.value = post.vignette ?? 0.35
    g.tint.value.set(post.tint ?? '#ffffff')
    g.lift.value.set(post.lift ?? '#000000')
    g.sat.value = post.sat ?? 1
    composer.addPass(grade)
  }

  // kompilasi shader tanpa membekukan halaman (bila browser mendukung kompilasi paralel)
  const ready = renderer.compileAsync(scene, camera).catch(() => {})

  return {
    renderer,
    settings,
    ready,
    resize(w, h) {
      if (!w || !h) return
      renderer.setSize(w, h, false)
      composer?.setSize(w, h)
      bloom?.resolution.set(w / 3, h / 3)
      fitCamera(camera, w, h, tableY, radius)
    },
    setTint(hex, pulse = false, key) {
      tint.color.set(hex)
      if (key) table.activeColor = COLOR_KEYS[key] ?? null
      tint.level = 1
      if (pulse) tint.pulse = 1
    },
    render(t, dt) {
      tint.pulse = Math.max(0, tint.pulse - dt * 1.4)
      accent.color.copy(tint.color)
      accent.intensity = tint.level * 2 + tint.pulse * 14
      arena.update?.(dt, t, camera, table)
      if (composer) composer.render(dt)
      else renderer.render(scene, camera)
    },
    dispose() {
      disposeTree(scene)
      envTarget?.dispose()
      composer?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
