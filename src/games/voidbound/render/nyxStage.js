// Panggung Nyx 3D untuk menu & layar pilih karakter: model yang sama dengan di arena, di atas lingkar rune.
// Bisa diputar, menoleh ke kursor, bereaksi saat disentuh, dan memperagakan jurusnya. Tanpa simulasi game.
import * as THREE from 'three'
import { rng } from '../engine/rng'
import { QUALITY } from '../engine/quality'
import { EV } from '../sim/events'
import { createNyx } from './nyx'
import { shard } from './models/kit'
import { runeTexture } from './textures'

const HALF = 2.25 // setengah tinggi bidang pandang
const PITCH = 0.2

export function createNyxStage(canvas, { quality = 'medium', calm = false } = {}) {
  const base = QUALITY[quality] ?? QUALITY.medium
  const q = { ...base, shadows: true, nyxLight: false, orbit: Math.max(8, base.orbit) }
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'low' ? 1 : 2))
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 0.1, 60)
  camera.position.set(0, 1.55 + Math.sin(PITCH) * 20, Math.cos(PITCH) * 20)
  camera.lookAt(0, 1.55, 0)

  const trash = []
  const keep = (thing) => {
    trash.push(thing)
    return thing
  }
  const glowMat = (color, opacity, map) => keep(new THREE.MeshBasicMaterial({ color, map: map ?? null, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))

  const rune = new THREE.Mesh(keep(new THREE.PlaneGeometry(3.7, 3.7).rotateX(-Math.PI / 2)), glowMat(0xb48cff, 0.9, keep(runeTexture(11))))
  rune.position.y = 0.02
  scene.add(rune)
  const halo = new THREE.Mesh(keep(new THREE.RingGeometry(1.5, 1.56, 64).rotateX(-Math.PI / 2)), glowMat(0xd946ef, 0.5))
  halo.position.y = 0.03
  scene.add(halo)

  // serpihan batu void melayang di sekeliling
  const rockGeo = keep(shard(0.09, 0.2, 0.12, 5))
  const rockMat = keep(new THREE.MeshBasicMaterial({ color: 0x7c4fd0 }))
  const rand = rng(31)
  const rocks = Array.from({ length: 9 }, (_, i) => {
    const mesh = new THREE.Mesh(rockGeo, rockMat)
    mesh.userData = { a: (i / 9) * Math.PI * 2, r: 1.55 + rand() * 0.45, y: 0.4 + rand() * 2.4, s: 0.5 + rand() * 0.8 }
    scene.add(mesh)
    return mesh
  })

  const nyx = createNyx(scene, q, { lean: 0.06 })
  const p = { vx: 0, vz: 0, speed: 0, dashTime: 0, dashCount: 0, dashDirX: 1, dashDirZ: 0, look: 0 }

  // peragaan jurus
  const orbGeo = keep(new THREE.SphereGeometry(0.14, 12, 10))
  const orbs = Array.from({ length: 5 }, () => {
    const mesh = new THREE.Mesh(orbGeo, glowMat(0xe9b8ff, 0.95))
    mesh.visible = false
    scene.add(mesh)
    return { mesh, t: 0, dir: 0, delay: 0 }
  })
  const gravity = [0, 1, 2].map(() => {
    const mesh = new THREE.Mesh(keep(new THREE.TorusGeometry(1, 0.03, 6, 48).rotateX(Math.PI / 2)), glowMat(0xa855f7, 0))
    scene.add(mesh)
    return mesh
  })
  const hole = new THREE.Group()
  hole.add(new THREE.Mesh(keep(new THREE.SphereGeometry(0.42, 20, 14)), keep(new THREE.MeshBasicMaterial({ color: 0x05010a }))))
  const disc = new THREE.Mesh(keep(new THREE.TorusGeometry(0.66, 0.1, 8, 48)), glowMat(0xd946ef, 0.9))
  disc.rotation.x = Math.PI / 2 - 0.45
  hole.add(disc)
  hole.position.set(0, 3.15, 0)
  hole.visible = false
  scene.add(hole)

  let act = null // { name, t }
  let drag = 0 // putaran dari seretan
  let pointer = 0 // -1..1
  let spin = 0
  let hop = 0
  let taps = 0
  let idleSince = 0

  function start(name) {
    act = { name, t: 0 }
    idleSince = 0
    if (name === 'orb') {
      nyx.onEvent({ type: EV.ORB_FIRE })
      orbs.forEach((o, i) => {
        o.t = 0
        o.delay = i * 0.14
        o.dir = (i - 2) * 0.22
      })
    } else if (name === 'gravity') nyx.onEvent({ type: EV.GC_START })
    else if (name === 'ult') nyx.onEvent({ type: EV.ULT_START })
    else if (name === 'dash') {
      p.dashCount++
      p.dashTime = 0.22
      p.dashDirX = 1
    }
  }

  let last = 0
  let time = 0
  let frame = 0
  let scale = 1
  function tick(now) {
    frame = requestAnimationFrame(tick)
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
    last = now
    time += dt
    idleSince += dt

    let x = 0
    let castYaw = null
    if (act) {
      act.t += dt
      const t = act.t
      if (act.name === 'orb') {
        castYaw = 0
        if (t < 0.7 && Math.floor(t / 0.2) !== Math.floor((t - dt) / 0.2)) nyx.onEvent({ type: EV.ORB_FIRE })
        if (t > 1.4) act = null
      } else if (act.name === 'gravity') {
        if (t > 1.5) act = null
      } else if (act.name === 'ult') {
        if (t > 2.4) {
          nyx.onEvent({ type: EV.ULT_END })
          act = null
        }
      } else if (act.name === 'dash') {
        // meluncur ke kanan lalu kembali, menghadap arah geraknya
        const k = Math.min(1, t / 1.1)
        x = Math.sin(k * Math.PI) * 1.25
        castYaw = t < 0.5 ? Math.PI / 2 : t < 1 ? -Math.PI / 2 : null
        if (t > 1.1) act = null
      }
    }

    // arah hadap: seretan pemain + lirikan ke kursor; saat memperagakan jurus mengikuti jurusnya
    p.look = castYaw ?? drag + pointer * 0.45 + spin + (calm ? 0 : Math.sin(time * 0.5) * 0.12)
    spin = spin > 0.01 ? spin + (Math.PI * 2 - spin) * Math.min(1, dt * 5) : 0
    if (spin > Math.PI * 2 - 0.05) spin = 0
    if (!calm && idleSince > 7 && !act) {
      idleSince = 0
      nyx.onEvent({ type: EV.LEVEL })
    }
    hop = Math.max(0, hop - dt * 1.8)
    if (p.dashTime > 0) p.dashTime -= dt
    nyx.update(p, x, 0, time, dt)
    if (hop > 0) nyx.appear(1, Math.sin((1 - hop) * Math.PI) * 0.45)

    for (const o of orbs) {
      const active = act?.name === 'orb' && act.t >= o.delay && act.t - o.delay < 0.7
      o.mesh.visible = active
      if (!active) continue
      const k = (act.t - o.delay) / 0.7
      o.mesh.position.set(o.dir * k * 3, 1.25 - k * 0.3, 0.6 + k * 2.4)
      o.mesh.scale.setScalar(1 + Math.sin(k * 20) * 0.15)
      o.mesh.material.opacity = 1 - k * k
    }
    gravity.forEach((ring, i) => {
      const on = act?.name === 'gravity'
      const k = on ? (act.t * 1.1 + i / 3) % 1 : 0
      ring.material.opacity = on ? Math.sin(k * Math.PI) * 0.9 : 0
      ring.position.y = 0.12 + i * 0.1
      ring.scale.setScalar(on ? 2.1 * (1 - k) + 0.25 : 0.01)
    })
    hole.visible = act?.name === 'ult'
    if (hole.visible) {
      const t = act.t
      const size = t < 1.8 ? Math.min(1, t / 0.8) : t < 2.05 ? 1 + (t - 1.8) * 3 : Math.max(0, 1.75 - (t - 2.05) * 5)
      hole.scale.setScalar(Math.max(0.001, size))
      disc.rotation.z = time * 6
    }

    rune.rotation.y = time * 0.16
    halo.scale.setScalar(1 + Math.sin(time * 1.6) * 0.03)
    for (const rock of rocks) {
      const o = rock.userData
      const a = o.a + time * 0.22
      rock.position.set(Math.sin(a) * o.r, o.y + Math.sin(time * 1.3 + o.a * 3) * 0.12, Math.cos(a) * o.r * 0.7 - 0.2)
      rock.rotation.set(time * 0.6 + o.a, time * 0.8, 0)
      rock.scale.setScalar(o.s)
    }
    renderer.render(scene, camera)
  }

  const play = () => {
    if (!frame) {
      last = 0
      frame = requestAnimationFrame(tick)
    }
  }
  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }
  let ready = false
  let disposed = false
  const onVisibility = () => ready && (document.hidden ? stop() : play())
  document.addEventListener('visibilitychange', onVisibility)
  // shader dikompilasi di latar dulu; merender langsung membekukan halaman ±1 detik saat pertama kali
  const whenReady = Promise.race([renderer.compileAsync(scene, camera), new Promise((resolve) => setTimeout(resolve, 8000))]).then(() => {
    if (disposed) return
    ready = true
    if (!document.hidden) play()
  })

  return {
    whenReady,
    resize(width, height) {
      renderer.setSize(width, height, false)
      const aspect = width / Math.max(1, height)
      const halfH = aspect >= 1 ? HALF : HALF / aspect
      camera.top = halfH
      camera.bottom = -halfH
      camera.left = -halfH * aspect
      camera.right = halfH * aspect
      camera.updateProjectionMatrix()
      scale = (height * renderer.getPixelRatio()) / (halfH * 2)
      nyx.setPointScale(scale)
    },
    /** seretan horizontal (radian) */
    rotate(delta) {
      drag += delta
      idleSince = 0
    },
    look(x) {
      pointer = Math.max(-1, Math.min(1, x))
    },
    /** disentuh: bergantian melompat, berputar, dan bersorak */
    poke() {
      const kind = taps++ % 3
      idleSince = 0
      if (kind === 0) hop = 1
      else if (kind === 1) spin = 0.02
      else {
        hop = 1
        nyx.onEvent({ type: EV.EVOLVE })
      }
    },
    act: start,
    dispose() {
      disposed = true
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
      nyx.dispose()
      for (const thing of trash) thing.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
