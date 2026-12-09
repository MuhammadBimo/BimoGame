// Arena yang hidup & berlapis (2,5D). Semuanya HIASAN: tidak ada tabrakan, damage, atau perubahan aturan.
//   - bayangan jatuh di kaki tiap penghalang (kesan tinggi), reruntuhan & batu di kedalaman luar tepi pulau
//   - kristal jiwa: menyala saat Nyx mendekat, pecah bila di-dash / kena ledakan, lalu tumbuh lagi
//   - ukiran lantai yang menyala mengikuti jejak Nyx, lingkar rune besar membesar saat diinjak
//   - lentera jiwa melayang yang menyala saat dilewati (merah saat boss muncul)
//   - riak di Abyssal Lake, bekas ledakan di lantai, kunang-kunang void yang menghindar
import * as THREE from 'three'
import { voidAudio } from '../audio/engine'
import { rng } from '../engine/rng'
import { ARENA, heightAt, LAKE, RUNES, SPAWN } from '../sim/arena'
import { EV } from '../sim/events'
import { CAMERA_PITCH } from './camera'
import { blob, builder, noise3, shard, tube, V } from './models/kit'
import { characterMaterial } from './models/material'
import { dynamicPoints, sparkPool } from './points'
import { crackTexture, runeTexture, shadowTexture } from './textures'

const TAU = Math.PI * 2
const REGROW = 9 // detik
const LANTERN_TIME = 24

function canvasTexture(size, draw) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d'), size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const glyphTexture = () =>
  canvasTexture(128, (g) => {
    g.strokeStyle = '#d9b8ff'
    g.lineWidth = 5
    g.lineCap = 'round'
    g.shadowColor = '#a855f7'
    g.shadowBlur = 14
    g.beginPath()
    g.arc(64, 64, 42, 0, TAU)
    g.moveTo(64, 30)
    g.lineTo(92, 80)
    g.lineTo(36, 80)
    g.closePath()
    g.moveTo(64, 52)
    g.lineTo(64, 98)
    g.moveTo(48, 66)
    g.lineTo(80, 66)
    g.stroke()
  })
const haloTexture = () =>
  canvasTexture(128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.35, 'rgba(255,255,255,0.45)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
  })

export function createLiving(scene, layout, q) {
  const trash = []
  const keep = (thing) => {
    trash.push(thing)
    return thing
  }
  const rand = rng(2027)
  const range = (a, b) => a + (b - a) * rand()
  const dummy = new THREE.Object3D()
  const color = new THREE.Color()

  const free = (x, z, pad) =>
    !layout.circles.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + pad) &&
    !layout.boxes.some((b) => x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) &&
    Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + pad
  const spots = (count, pad, apart) => {
    const list = []
    for (let tries = 0; tries < count * 40 && list.length < count; tries++) {
      const x = range(-ARENA.halfW + 2, ARENA.halfW - 2)
      const z = range(-ARENA.halfD + 2, ARENA.halfD - 2)
      if (!free(x, z, pad) || Math.hypot(x - SPAWN.x, z - SPAWN.z) < 3 || list.some((p) => Math.hypot(p.x - x, p.z - z) < apart)) continue
      list.push({ x, z, y: heightAt(x, z) })
    }
    return list
  }
  const instanced = (geometry, material, count, order = 0) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count)
    mesh.setColorAt(0, color.setScalar(1))
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.renderOrder = order
    scene.add(mesh)
    return mesh
  }
  const place = (mesh, i, x, y, z, s, ry = 0, rx = 0) => {
    dummy.position.set(x, y, z)
    dummy.rotation.set(rx, ry, 0)
    dummy.scale.setScalar(Math.max(0.0001, s))
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  }
  const flat = (size) => keep(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2))
  const additive = (map, extra) => keep(new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...extra }))

  // ---------- bayangan jatuh penghalang (kesan 2,5D)
  if (q.shadows !== false) {
    const blockers = [...layout.circles.map((c) => [c.x, c.z, c.r * 2, c.r * 2]), ...layout.boxes.map((b) => [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2, b.maxX - b.minX, b.maxZ - b.minZ])]
    const mat = keep(new THREE.MeshBasicMaterial({ map: keep(shadowTexture()), transparent: true, depthWrite: false, opacity: 0.85 }))
    const mesh = new THREE.InstancedMesh(flat(1), mat, blockers.length)
    blockers.forEach(([x, z, w, d], i) => {
      dummy.position.set(x + 0.55, heightAt(x, z) + 0.018, z + 0.35)
      dummy.rotation.set(0, 0.45, 0)
      dummy.scale.set(w * 2.1, 1, d * 1.6)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.computeBoundingSphere()
    mesh.renderOrder = 1
    scene.add(mesh)
  }

  // ---------- kedalaman: pulau batu & pilar runtuh di bawah / di luar tepi
  {
    const rockGeo = keep(new THREE.DodecahedronGeometry(1, 0))
    const mat = keep(new THREE.MeshLambertMaterial({ color: 0x8f7cc0, emissive: 0x2a1250, flatShading: true }))
    const count = q.detail === 0 ? 36 : 70
    const mesh = new THREE.InstancedMesh(rockGeo, mat, count)
    mesh.setColorAt(0, color.setScalar(1))
    for (let i = 0; i < count; i++) {
      const side = i % 4
      const out = range(1.2, 11)
      const along = range(-1, 1)
      const x = side < 2 ? along * (ARENA.edgeW + 8) : (side === 2 ? -1 : 1) * (ARENA.edgeW + out)
      const z = side >= 2 ? along * (ARENA.edgeD + 8) : (side === 0 ? -1 : 1) * (ARENA.edgeD + out)
      const depth = range(0.8, 15)
      dummy.position.set(x, -depth, z)
      dummy.rotation.set(rand() * 3, rand() * 3, 0)
      dummy.scale.set(range(0.8, 3.2), range(0.6, 2.4), range(0.8, 3.2))
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, color.setScalar(Math.max(0.18, 1 - depth / 18)))
    }
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }

  // ---------- kristal jiwa (interaktif)
  const crystalGeo = (() => {
    const b = builder()
    b.add(shard(0.14, 0.62, 0.1, 5), { color: 0x6d28d9, color2: 0xf0d0ff, glow: 0.55, gloss: 1, at: [0, 0.08, 0], rot: [0.08, 0, -0.1] })
    b.add(shard(0.09, 0.38, 0.06, 5), { color: 0x4c1d95, color2: 0xd8b4fe, glow: 0.45, gloss: 1, at: [0.2, 0.05, 0.08], rot: [0.3, 0, -0.55] })
    b.add(shard(0.08, 0.32, 0.06, 5), { color: 0x4c1d95, color2: 0xd8b4fe, glow: 0.45, gloss: 1, at: [-0.19, 0.04, 0.05], rot: [0.1, 0, 0.6] })
    b.add(blob(0.2, 8, 5, (d) => 1 + noise3(d.x * 4, d.y * 4, d.z * 4) * 0.3, [1.4, 0.35, 1.2]), { color: 0x160d26, color2: 0x3a2b56, gloss: 0.2 })
    return keep(b.build())
  })()
  const staticAnim = (geometry, count) => geometry.setAttribute('anim', new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4))
  const crystalSpots = spots(q.detail === 0 ? 30 : q.detail === 1 ? 48 : 64, 0.9, 5)
  const crystalMat = keep(characterMaterial())
  staticAnim(crystalGeo, crystalSpots.length)
  const crystals = instanced(crystalGeo, crystalMat, crystalSpots.length)
  const crystalState = crystalSpots.map((p) => ({ ...p, gone: 0, near: 0, ry: rand() * TAU, s: range(1.35, 1.9) }))

  // ---------- ukiran lantai yang menyala mengikuti langkah
  const glyphSpots = spots(q.detail === 0 ? 70 : 150, 0.2, 3.1)
  const glyphs = instanced(flat(1.5), additive(keep(glyphTexture())), glyphSpots.length, 2)
  const glyphState = glyphSpots.map((p) => ({ ...p, lit: 0, ry: rand() * TAU }))
  glyphState.forEach((g, i) => place(glyphs, i, g.x, g.y + 0.026, g.z, 1, g.ry))

  // ---------- lingkar rune besar: terang saat diinjak
  const runeMap = keep(runeTexture(23))
  const bigRunes = RUNES.map((rune) => {
    const mat = additive(runeMap, { color: 0xf0abfc, opacity: 0 })
    const mesh = new THREE.Mesh(flat(rune.size * 1.18), mat)
    mesh.position.set(rune.x, rune.y + 0.012, rune.z)
    mesh.renderOrder = 2
    scene.add(mesh)
    return { ...rune, mesh, mat, k: 0 }
  })

  // ---------- shrine abyss: cincin ritual ganda di pelataran + batu melayang mengitarinya
  const court = RUNES[0]
  const circleOf = (inner, outer, segments, tint, opacity) => {
    const geometry = keep(new THREE.RingGeometry(inner, outer, segments, 1).rotateX(-Math.PI / 2))
    const mesh = new THREE.Mesh(geometry, additive(null, { color: tint, opacity }))
    mesh.position.set(court.x, court.y + 0.016, court.z)
    mesh.renderOrder = 2
    scene.add(mesh)
    return mesh
  }
  const outerRing = circleOf(7.05, 7.3, 12, 0x8b2bff, 0.34)
  const innerRing = circleOf(3.2, 3.34, 6, 0xd946ef, 0.3)
  const stoneGeo = keep(new THREE.DodecahedronGeometry(1, 0))
  const stoneMat = keep(new THREE.MeshLambertMaterial({ color: 0x4a3a6e, emissive: 0x2a0f52, flatShading: true }))
  const orbiters = instanced(stoneGeo, stoneMat, q.detail === 0 ? 8 : 14)

  // inti shrine raksasa di void, melewati tepi utara (jauh dari area bermain)
  const shrine = new THREE.Group()
  shrine.position.set(0, -0.8, -ARENA.edgeD - 1.7)
  shrine.scale.setScalar(0.55)
  scene.add(shrine)
  const coreMesh = new THREE.Mesh(keep(new THREE.OctahedronGeometry(1.7, 0)), keep(new THREE.MeshBasicMaterial({ color: 0xd946ef })))
  const coreShell = new THREE.Mesh(keep(new THREE.OctahedronGeometry(2.4, 0)), additive(null, { color: 0x8b2bff, opacity: 0.35 }))
  const hoops = [3.4, 4.5].map((r) => new THREE.Mesh(keep(new THREE.TorusGeometry(r, 0.12, 6, 48)), additive(null, { color: 0xa855f7, opacity: 0.7 })))
  const shards = new THREE.InstancedMesh(stoneGeo, stoneMat, 9)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU
    place(shards, i, Math.cos(a) * 6, Math.sin(a * 3) * 1.2, Math.sin(a) * 3, range(0.3, 0.9), a, a * 2)
  }
  shrine.add(coreMesh, coreShell, ...hoops, shards)

  // ---------- lentera jiwa melayang
  const lanternGeo = (() => {
    const b = builder()
    b.add(shard(0.16, 0.3, 0.3, 6), { color: 0x2a1c44, color2: 0x7d6aa8, gloss: 0.7, metal: 0.7, crack: 0.9 })
    b.add(tube([V(-0.3, 0.1, 0), V(-0.2, 0.42, 0), V(0, 0.52, 0), V(0.2, 0.42, 0), V(0.3, 0.1, 0)], () => 0.035, 14, 5), { color: 0x4a3a6e, color2: 0xbba8dc, metal: 0.8, gloss: 0.8 })
    b.add(tube([V(0, 0.1, -0.3), V(0, -0.3, -0.18), V(0, -0.52, 0), V(0, -0.3, 0.18), V(0, 0.1, 0.3)], () => 0.03, 14, 5), { color: 0x4a3a6e, color2: 0xbba8dc, metal: 0.8, gloss: 0.8 })
    return keep(b.build())
  })()
  const lanternSpots = spots(q.detail === 0 ? 10 : 18, 0.5, 14)
  const lanternMat = keep(characterMaterial())
  staticAnim(lanternGeo, lanternSpots.length)
  const lanterns = instanced(lanternGeo, lanternMat, lanternSpots.length)
  const haloMap = keep(haloTexture())
  const flames = instanced(keep(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-CAMERA_PITCH)), additive(haloMap), lanternSpots.length, 6)
  const pools = instanced(flat(6.5), additive(haloMap, { opacity: 0.5 }), lanternSpots.length, 2)
  const lanternState = lanternSpots.map((p, i) => ({ ...p, lit: 0, left: i % 3 === 0 ? LANTERN_TIME : 0, phase: rand() * TAU }))
  let alarm = 0

  // ---------- riak (danau & dash)
  const ringGeo = keep(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2))
  const ripples = Array.from({ length: 14 }, () => {
    const mat = additive(null, { color: 0x9fb4ff, opacity: 0 })
    const mesh = new THREE.Mesh(ringGeo, mat)
    mesh.visible = false
    mesh.renderOrder = 2
    scene.add(mesh)
    return { mesh, mat, life: 0 }
  })
  let nextRipple = 0
  let rippleWait = 0
  const ripple = (x, z) => {
    const r = ripples[nextRipple]
    nextRipple = (nextRipple + 1) % ripples.length
    r.life = 1
    r.mesh.visible = true
    r.mesh.position.set(x, heightAt(x, z) + 0.045, z)
  }

  // ---------- bekas ledakan di lantai
  const crackMap = keep(crackTexture())
  const decals = Array.from({ length: 10 }, () => {
    const dark = keep(new THREE.MeshBasicMaterial({ map: haloMap, color: 0x05010a, transparent: true, opacity: 0, depthWrite: false }))
    const glow = additive(crackMap, { color: 0xd946ef, opacity: 0 })
    const group = new THREE.Group()
    const a = new THREE.Mesh(flat(2), dark)
    const b = new THREE.Mesh(flat(1.7), glow)
    b.position.y = 0.006
    a.renderOrder = 1
    b.renderOrder = 2
    group.add(a, b)
    group.visible = false
    scene.add(group)
    return { group, dark, glow, life: 0 }
  })
  let nextDecal = 0
  const scorch = (x, z, radius) => {
    const d = decals[nextDecal]
    nextDecal = (nextDecal + 1) % decals.length
    d.life = 1
    d.group.visible = true
    d.group.position.set(x, heightAt(x, z) + 0.032, z)
    d.group.rotation.y = rand() * TAU
    d.group.scale.setScalar(radius)
  }

  // ---------- kunang-kunang void & serpihan kristal
  const wispCount = q.detail === 0 ? 24 : 56
  const wisps = dynamicPoints(wispCount)
  keep(wisps.points.geometry)
  keep(wisps.material)
  scene.add(wisps.points)
  const wispState = Array.from({ length: wispCount }, () => ({ x: range(-14, 14), z: range(-6, 22), vx: 0, vz: 0, y: range(0.5, 2.4), phase: rand() * TAU }))
  const chips = sparkPool(90)
  keep(chips.points.geometry)
  keep(chips.material)
  scene.add(chips.points)

  function shatter(c) {
    if (c.gone > 0) return
    c.gone = REGROW
    chips.burst(c.x, c.y + 0.3, c.z, 0, 0, 12)
    voidAudio.play('bounce', { rate: 1.3 + Math.random() * 0.4, gain: 0.7 })
  }
  function blast(x, z, radius) {
    for (const c of crystalState) if (Math.hypot(c.x - x, c.z - z) < radius) shatter(c)
    for (const l of lanternState) if (Math.hypot(l.x - x, l.z - z) < radius + 3) l.left = LANTERN_TIME
  }

  let first = true

  return {
    onEvent(e) {
      if (e.type === EV.SLAM) {
        scorch(e.x, e.z, e.a * 0.8)
        blast(e.x, e.z, e.a)
      } else if (e.type === EV.EXPLODE) {
        scorch(e.x, e.z, e.a * 0.9)
        blast(e.x, e.z, e.a)
      } else if (e.type === EV.GC_BOOM || e.type === EV.ULT_BOOM) {
        scorch(e.x, e.z, e.a * 0.65)
        blast(e.x, e.z, e.a)
      } else if (e.type === EV.VEIL) blast(e.x, e.z, e.a)
      else if (e.type === EV.BOSS_SPAWN) {
        alarm = 1
        scorch(e.x, e.z, 4.5)
        for (const l of lanternState) l.left = LANTERN_TIME * 2
      } else if (e.type === EV.BOSS_DIE) {
        alarm = 0
        scorch(e.x, e.z, 5)
        blast(e.x, e.z, 8)
      }
    },
    /** (x, z) = posisi Nyx yang digambar */
    update(run, x, z, t, dt) {
      const p = run.player
      const dashing = p.dashTime > 0
      if (!run.boss.alive) alarm = Math.max(0, alarm - dt * 0.5)
      crystalMat.uniforms.uTime.value = t
      lanternMat.uniforms.uTime.value = t

      for (let i = 0; i < crystalState.length; i++) {
        const c = crystalState[i]
        const d = Math.hypot(c.x - x, c.z - z)
        if (dashing && d < 1.5) shatter(c)
        const was = c.gone
        if (c.gone > 0) c.gone = Math.max(0, c.gone - dt)
        const near = c.gone > 0 ? 0 : Math.max(0, 1 - d / 4.5)
        const moved = Math.abs(near - c.near) > 0.002 || was > 0 || near > 0.01 || first
        c.near += (near - c.near) * Math.min(1, dt * 8)
        if (!moved) continue
        // tumbuh lagi di 1,5 detik terakhir
        const grow = c.gone > 1.5 ? 0 : 1 - c.gone / 1.5
        place(crystals, i, c.x, c.y + c.near * (0.14 + Math.sin(t * 5 + i) * 0.05), c.z, c.s * grow * (1 + c.near * 0.22), c.ry + c.near * Math.sin(t * 2 + i) * 0.5)
        crystals.setColorAt(i, color.setScalar(1.05 + c.near * 1.1))
      }
      crystals.instanceMatrix.needsUpdate = true
      crystals.instanceColor.needsUpdate = true

      for (let i = 0; i < glyphState.length; i++) {
        const g = glyphState[i]
        const d = Math.hypot(g.x - x, g.z - z)
        if (d < 2) g.lit = Math.max(g.lit, Math.min(1, (2 - d) * 0.9 + 0.2))
        else g.lit = Math.max(0, g.lit - dt * 0.42)
        glyphs.setColorAt(i, color.setRGB(0.07 + g.lit * 0.85, 0.05 + g.lit * 0.55, 0.12 + g.lit))
      }
      glyphs.instanceColor.needsUpdate = true

      for (const rune of bigRunes) {
        const inside = Math.hypot(rune.x - x, rune.z - z) < rune.size * 0.42
        rune.k += ((inside ? 1 : 0) - rune.k) * Math.min(1, dt * 3)
        rune.mat.opacity = rune.k * (0.55 + Math.sin(t * 3) * 0.12)
        rune.mesh.rotation.y = -t * 0.14
        rune.mesh.visible = rune.k > 0.01
      }

      outerRing.rotation.y = t * 0.11
      innerRing.rotation.y = -t * 0.23
      outerRing.material.opacity = 0.26 + Math.sin(t * 1.7) * 0.1 + alarm * 0.2
      innerRing.material.opacity = 0.24 + Math.sin(t * 2.3 + 2) * 0.1 + alarm * 0.2
      for (let i = 0; i < orbiters.count; i++) {
        const a = (i / orbiters.count) * TAU + t * 0.09
        const r = 9.2 + Math.sin(i * 2.7) * 0.8
        place(orbiters, i, court.x + Math.cos(a) * r, court.y + 1.1 + Math.sin(t * 1.3 + i * 1.9) * 0.35, court.z + Math.sin(a) * r, 0.16 + (i % 3) * 0.07, t * 0.6 + i, t * 0.4 + i)
      }
      orbiters.instanceMatrix.needsUpdate = true
      coreMesh.rotation.set(0, t * 0.7, 0)
      coreShell.rotation.set(t * 0.2, -t * 0.45, 0)
      coreMesh.scale.setScalar(1 + Math.sin(t * 2) * 0.08)
      hoops[0].rotation.set(t * 0.5, t * 0.3, 0)
      hoops[1].rotation.set(-t * 0.3, 0, t * 0.22)
      shards.rotation.y = t * 0.15

      for (let i = 0; i < lanternState.length; i++) {
        const l = lanternState[i]
        if (Math.hypot(l.x - x, l.z - z) < 6) l.left = Math.max(l.left, LANTERN_TIME)
        if (l.left > 0) l.left -= dt
        l.lit += ((l.left > 0 ? 1 : 0) - l.lit) * Math.min(1, dt * 3)
        const y = l.y + 2.7 + Math.sin(t * 1.1 + l.phase) * 0.18
        const flicker = 0.85 + Math.sin(t * 9 + l.phase * 3) * 0.1 + Math.sin(t * 23 + i) * 0.05
        place(lanterns, i, l.x, y, l.z, 1.55, t * 0.4 + l.phase)
        lanterns.setColorAt(i, color.setScalar(0.7 + l.lit * 0.7))
        const k = l.lit * flicker
        color.setRGB(0.55 + alarm * 0.45, 0.28 - alarm * 0.18, 1 - alarm * 0.65).multiplyScalar(k)
        place(flames, i, l.x, y, l.z, 0.5 + l.lit * 1.5 * flicker)
        flames.setColorAt(i, color)
        place(pools, i, l.x, l.y + 0.028, l.z, 0.5 + l.lit * 0.8)
        pools.setColorAt(i, color.multiplyScalar(0.6))
      }
      for (const mesh of [lanterns, flames, pools]) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor.needsUpdate = true
      }

      rippleWait -= dt
      const overLake = Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r
      if (rippleWait <= 0 && (dashing || (overLake && p.speed > 0.8))) {
        rippleWait = dashing ? 0.06 : 0.24
        ripple(x, z)
      }
      for (const r of ripples) {
        if (r.life <= 0) continue
        r.life -= dt * 1.5
        r.mesh.scale.setScalar(0.4 + (1 - r.life) * 2.2)
        r.mat.opacity = Math.max(0, r.life) * 0.55
        if (r.life <= 0) r.mesh.visible = false
      }

      for (const d of decals) {
        if (d.life <= 0) continue
        d.life -= dt / 7
        d.dark.opacity = Math.min(1, d.life * 2) * 0.62
        d.glow.opacity = Math.max(0, d.life - 0.35) * 1.4
        if (d.life <= 0) d.group.visible = false
      }

      wisps.begin()
      for (const w of wispState) {
        const dx = w.x - x
        const dz = w.z - z
        const d = Math.hypot(dx, dz) || 1
        if (d < 3.2) {
          const push = (3.2 - d) * 9 * dt
          w.vx += (dx / d) * push
          w.vz += (dz / d) * push
        } else if (d > 22) {
          // tertinggal jauh: muncul lagi di sekitar layar
          w.x = x + Math.sin(w.phase * 9 + t) * 15
          w.z = z + Math.cos(w.phase * 7 + t) * 11
          w.vx = w.vz = 0
        }
        w.vx = w.vx * (1 - Math.min(1, dt * 1.6)) + Math.sin(t * 0.7 + w.phase * 3) * dt * 0.9
        w.vz = w.vz * (1 - Math.min(1, dt * 1.6)) + Math.cos(t * 0.6 + w.phase * 5) * dt * 0.9
        w.x += w.vx * dt
        w.z += w.vz * dt
        const glow = 0.45 + Math.sin(t * 3 + w.phase * 4) * 0.35
        wisps.push(w.x, heightAt(w.x, w.z) + w.y + Math.sin(t * 1.4 + w.phase) * 0.25, w.z, 0.2, 0.75, 0.62, 1, glow)
      }
      wisps.end()
      chips.update(dt)
      first = false
    },
    setPointScale(scale) {
      wisps.material.uniforms.uScale.value = scale
      chips.material.uniforms.uScale.value = scale
    },
    dispose() {
      for (const thing of trash) thing.dispose()
    },
  }
}
