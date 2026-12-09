// Renderer three.js VOIDBOUND: satu WebGLRenderer, satu scene, tanpa shadow map dan tanpa post-processing.
import * as THREE from 'three'
import { createActors } from './actors'
import { CAMERA_DISTANCE, createCamera } from './camera'
import { SPAWN } from '../sim/arena'
import { EV } from '../sim/events'
import { ULT } from '../sim/skills'
import { createFx } from './fx'
import { createLiving } from './living'
import { createPortal, PORTAL_HEIGHT, span, TIMELINE } from './intro'
import { createNumbers } from './numbers'
import { createNyx } from './nyx'
import { buildWorld } from './world'

const VOID = 0x0b0714

export function createView(canvas, q, layout, run) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: q.antialias, powerPreference: 'high-performance', stencil: false })
  renderer.setPixelRatio(q.pixelRatio(window.devicePixelRatio || 1))
  renderer.shadowMap.enabled = false

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(VOID)
  // kabut dari jarak ke kamera; dinormalkan supaya kepadatan di titik bidik sama di semua preset
  scene.fog = new THREE.FogExp2(VOID, (q.fog * 31) / CAMERA_DISTANCE)
  // cahaya bulan ungu + pantulan langit; cukup terang agar tidak suram
  scene.add(new THREE.HemisphereLight(0xc4b2ff, 0x1c1230, 1.6))
  const moon = new THREE.DirectionalLight(0xe2d6ff, 1.5)
  moon.position.set(-18, 40, 22)
  scene.add(moon)

  const cam = createCamera()
  const world = buildWorld(scene, layout, q, renderer.capabilities.getMaxAnisotropy())
  const living = createLiving(scene, layout, q)
  const nyx = createNyx(scene, q)
  const actors = createActors(scene, run, { shadows: q.shadows, detail: q.detail, enemyDetail: q.enemyDetail, outline: q.outline })
  const fx = createFx(scene, run, q)
  const numbers = createNumbers(scene)
  const portal = createPortal(scene, SPAWN)

  // Pemanasan: shader & tekstur baru benar-benar disiapkan GPU saat objek pertama kali DIGAMBAR.
  // Tanpa ini efek pertama memicu frame tersendat. Dua langkah:
  //  1. compileAsync: program dikompilasi paralel (KHR_parallel_shader_compile) tanpa membekukan halaman;
  //  2. satu render penuh dengan semua objek dipaksa tampil (ANGLE/Direct3D menyelesaikan shader pada draw
  //     call sungguhan). Frame ini tertutup layar "Membuka kuil…", tidak pernah terlihat.
  let ready = false
  let disposed = false
  function warmUp() {
    if (disposed) return
    const restore = []
    scene.traverse((object) => {
      restore.push([object, object.visible, object.frustumCulled, object.count, object.geometry?.drawRange.count])
      object.visible = true
      object.frustumCulled = false
      if (object.isInstancedMesh) object.count = 1
      if (object.isPoints) object.geometry.setDrawRange(0, 1)
    })
    portal.update(0)
    renderer.render(scene, cam.camera)
    for (const [object, visible, culled, count, range] of restore) {
      object.visible = visible
      object.frustumCulled = culled
      if (object.isInstancedMesh) object.count = count
      if (object.isPoints) object.geometry.setDrawRange(0, range)
    }
    portal.update(-1)
    ready = true
  }
  // compileAsync tidak pernah selesai bila konteks hilang; batas waktu menjaga permainan tetap mulai
  const compiled = Promise.race([renderer.compileAsync(scene, cam.camera), new Promise((resolve) => setTimeout(resolve, 8000))])
  const whenReady = compiled.catch(() => {}).then(warmUp)

  let heightPx = 1
  let landed = false
  let zoom = 1
  const updatePointScale = () => {
    const scale = cam.pointScale(heightPx * renderer.getPixelRatio())
    world.setPointScale(scale)
    living.setPointScale(scale)
    nyx.setPointScale(scale)
    fx.setPointScale(scale)
    numbers.material.uniforms.uScale.value = scale
    portal.material.uniforms.uScale.value = scale
  }

  const ringEvent = { type: EV.BOSS_SPAWN, x: SPAWN.x, z: SPAWN.z, a: 0, b: 0 }

  // Cinematic pembuka: perlihatkan kuil → portal terbentuk & terbuka → Nyx keluar, turun, cincin energi
  // menyebar → kamera masuk ke framing permainan. Dunia tidak disimulasikan selama ini.
  function cinematic(run, t) {
    const T = TIMELINE
    portal.update(t)
    const out = span(t, T.emerge, T.land)
    nyx.appear(span(t, T.emerge, T.emerge + 0.7), (1 - out) * (PORTAL_HEIGHT - 1.4))
    if (t >= T.land && !landed) {
      landed = true
      fx.onEvent(ringEvent)
    }
    const p = run.player
    const arrive = span(t, 0, T.emerge)
    const settle = span(t, T.land - 0.4, T.end)
    cam.focus(p.x + (1 - arrive) * -7, p.z - 9 + arrive * 5.5 + settle * 3.5)
    return 0.58 + arrive * 0.3 + settle * 0.12
  }

  return {
    renderer,
    /** selesai saat shader & tekstur sudah siap digambar */
    whenReady,
    resize(width, height) {
      renderer.setSize(width, height, false)
      cam.resize(width, height)
      heightPx = height
      updatePointScale()
    },
    digits: () => numbers.visible(),
    /** Gambar ulang layar saat menu pause terbuka (dunia tidak berubah). */
    redraw() {
      if (ready) renderer.render(scene, cam.camera)
    },
    /**
     * Gambar satu frame. alpha = interpolasi antar-langkah; t = waktu permainan; dt = waktu frame nyata.
     * shake = pengali getar layar dari setelan (0 = mati); damage = tampilkan angka damage.
     */
    render(run, alpha, t, dt, shake = 1, damage = true) {
      // renderer baru (ganti grafis) masih menyiapkan shader: lewati gambar, buang event kosmetik
      if (!ready) {
        run.events.count = 0
        return
      }
      const p = run.player
      const x = p.px + (p.x - p.px) * alpha
      const z = p.pz + (p.z - p.pz) * alpha
      const ev = run.events
      for (let i = 0; i < ev.count; i++) {
        const e = ev.list[i]
        fx.onEvent(e)
        nyx.onEvent(e)
        living.onEvent(e)
        if (!damage) continue
        if (e.type === EV.HIT) numbers.add(e.x, e.z, e.a, e.b ? 1 : 0)
        else if (e.type === EV.HURT) numbers.add(e.x, e.z, e.a, 2)
      }
      ev.count = 0
      nyx.update(p, x, z, t, dt, run.hurtT, run.state === 'dying' || run.state === 'over' ? run.deathT : -1)
      actors.update(run, alpha, t, dt)
      const ult = fx.update(run, alpha, t, dt)
      numbers.update(dt)
      world.update(t)
      living.update(run, x, z, t, dt)
      if (run.state === 'intro') {
        zoom = cinematic(run, run.introT)
        if (cam.effects(0, 0, zoom)) updatePointScale()
        renderer.render(scene, cam.camera)
        return
      }
      portal.update(-1)
      cam.follow(x, z, p.vx, p.vz, dt)
      // Black Hole: kamera sedikit mendekat lalu kembali; getar layar dari simulasi (bisa dimatikan)
      zoom += (1 + ult * 0.16 - zoom) * Math.min(1, dt * 6)
      // Black Hole mengguncang bertahap: menderu saat mengisi, berdenyut saat menyedot, menghantam saat meledak
      const u = run.ult
      let rumble = run.shake * 0.35
      if (u.active) {
        if (u.phase === 'gather') rumble += 0.06 + 0.24 * Math.min(1, u.t / ULT.gather)
        else if (u.phase === 'pull') rumble += 0.16 + 0.22 * Math.pow(Math.max(0, Math.sin(t * 7)), 8)
        else rumble += 1.15 * Math.pow(1 - Math.min(1, u.t / ULT.boom), 1.4)
      }
      const s = rumble * shake
      if (cam.effects(s ? (Math.random() - 0.5) * s : 0, s ? (Math.random() - 0.5) * s : 0, zoom)) updatePointScale()
      renderer.render(scene, cam.camera)
    },
    stats() {
      const info = renderer.info.render
      return { calls: info.calls, triangles: info.triangles, pixelRatio: renderer.getPixelRatio(), camX: cam.target.x, camZ: cam.target.z }
    },
    dispose() {
      disposed = true
      world.dispose()
      living.dispose()
      nyx.dispose()
      actors.dispose()
      fx.dispose()
      numbers.dispose()
      portal.dispose()
      renderer.renderLists.dispose()
      renderer.dispose()
      // lepaskan konteks WebGL segera (browser membatasi jumlah konteks aktif)
      renderer.forceContextLoss()
    },
  }
}
