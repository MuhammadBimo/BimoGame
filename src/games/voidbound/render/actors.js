// Monster, Abyssal Warden, peti, dan item di layar.
// Monster: model 3D (models/monsters.js), satu InstancedMesh per tipe (+ garis tepi yang berbagi data instance)
// dan satu InstancedMesh bayangan. Warna instance = kilat terkena, ancang-ancang, elite. Atribut anim per
// instance = (fase, gerak, serang, mati) dibaca vertex shader. Arah hadap dihaluskan di sisi gambar saja.
import * as THREE from 'three'
import { heightAt } from '../sim/arena'
import { ENEMY_TYPES } from '../sim/enemies'
import { CHEST } from '../sim/chests'
import { DROP_KINDS } from '../sim/combat'
import { CAMERA_PITCH } from './camera'
import { createChest } from './models/chest'
import { characterMaterial, outlineMaterial } from './models/material'
import { MONSTER_MODELS } from './models/monsters'
import { createWarden } from './models/warden'
import { dropTexture } from './sprites'
import { shadowTexture } from './textures'

const ENEMY_TILT = 0.18
const TAU = Math.PI * 2

export function createActors(scene, run, { shadows: showShadows = true, detail = 1, enemyDetail = 1, outline = true } = {}) {
  const trash = []
  const keep = (thing) => {
    trash.push(thing)
    return thing
  }
  const cap = run.caps.enemies
  const shadowTex = keep(shadowTexture())

  // ---------- monster
  const time = { value: 0 }
  const enemyMat = keep(characterMaterial({ shared: { uTime: time } }))
  const edgeMat = outline ? keep(outlineMaterial(enemyMat, 0.032)) : null
  const groups = ENEMY_TYPES.map((type) => {
    const look = MONSTER_MODELS[type.id]
    const geometry = keep(look.build(enemyDetail))
    const anim = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4)
    anim.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('anim', anim)
    const mesh = new THREE.InstancedMesh(geometry, enemyMat, cap)
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.setColorAt(0, new THREE.Color(1, 1, 1))
    mesh.count = 0
    mesh.frustumCulled = false
    scene.add(mesh)
    let edge = null
    if (edgeMat) {
      edge = new THREE.InstancedMesh(geometry, edgeMat, cap)
      edge.instanceMatrix = mesh.instanceMatrix
      edge.instanceColor = mesh.instanceColor
      edge.count = 0
      edge.frustumCulled = false
      scene.add(edge)
    }
    return { mesh, edge, anim, look, n: 0 }
  })
  const yaws = new Float32Array(run.enemies.length)
  const shadowMat = keep(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.8 }))
  const shadows = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 0.62).rotateX(-Math.PI / 2)), shadowMat, cap + 20)
  // warna instance dibuat sejak awal: menambahkannya belakangan memaksa shader dikompilasi ulang (tersendat)
  shadows.setColorAt(0, new THREE.Color(1, 1, 1))
  shadows.count = 0
  shadows.frustumCulled = false
  shadows.visible = showShadows
  scene.add(shadows)

  // ---------- item sementara: satu InstancedMesh per jenis
  const dropCap = run.drops.length
  const dropGeo = keep(new THREE.PlaneGeometry(1.15, 1.15))
  const dropMeshes = DROP_KINDS.map((kind) => {
    const mat = keep(new THREE.MeshBasicMaterial({ map: keep(dropTexture(kind)), transparent: true, depthWrite: false }))
    const mesh = new THREE.InstancedMesh(dropGeo, mat, dropCap)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.renderOrder = 7
    scene.add(mesh)
    return mesh
  })

  // ---------- boss
  const warden = createWarden(detail, { outline, shared: { uTime: time }, rocks: detail === 0 ? 6 : 9 })
  warden.root.rotation.x = -0.12
  warden.root.visible = false
  scene.add(warden.root)
  let bossSeen = false

  // ---------- peti (satu per jenis, model 3D)
  const chests = run.chests.map((c) => {
    const view = createChest(c.type, { outline, shared: { uTime: time } })
    view.root.visible = false
    scene.add(view.root)
    return view
  })
  // objek bantu yang dipakai ulang (tanpa alokasi per frame)
  const pos = new THREE.Vector3()
  const quat = new THREE.Quaternion()
  const turn = new THREE.Quaternion()
  const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -ENEMY_TILT)
  const UP = new THREE.Vector3(0, 1, 0)
  const euler = new THREE.Euler()
  const scl = new THREE.Vector3()
  const mtx = new THREE.Matrix4()
  const col = new THREE.Color()
  const approach = (from, to, k) => {
    let d = to - from
    d -= Math.round(d / TAU) * TAU
    return from + d * k
  }
  let sn = 0
  const addShadow = (x, y, z, s, a) => {
    if (sn >= cap + 20) return
    pos.set(x, y + 0.02, z)
    quat.identity()
    scl.set(s, 1, s)
    mtx.compose(pos, quat, scl)
    shadows.setMatrixAt(sn, mtx)
    shadows.setColorAt(sn, col.setScalar(a))
    sn++
  }

  return {
    update(run, alpha, t, dt = 1 / 60) {
      time.value = t
      for (const g of groups) g.n = 0
      sn = 0
      const p = run.player
      const turnK = Math.min(1, dt * 10)
      for (let i = 0; i < run.enemies.length; i++) {
        const e = run.enemies[i]
        if (!e.alive && e.dying <= 0) continue
        const g = groups[e.type.index]
        if (g.n >= cap) continue
        const x = e.px + (e.x - e.px) * alpha
        const z = e.pz + (e.z - e.pz) * alpha
        const ground = heightAt(x, z)
        const appear = e.spawnT > 0 ? 1 - e.spawnT / 0.35 : 1
        const dead = e.alive ? 0 : 1 - Math.max(0, e.dying / 0.4)
        const size = (e.elite ? 1.42 : 1) * g.look.scale * (0.3 + 0.7 * appear)
        const speed = Math.hypot(e.vx, e.vz)
        const moving = e.alive ? Math.min(1, speed / 3) : 0

        // arah hadap: ke arah gerak; ke arah Nyx saat membidik, menyerang, atau diam
        const toPlayer = e.wind > 0 || speed < 0.5
        const want = toPlayer ? Math.atan2(p.x - x, p.z - z) : Math.atan2(e.vx, e.vz)
        if (e.spawnT > 0.3) yaws[i] = want
        else if (e.alive) yaws[i] = approach(yaws[i], want, turnK)

        const hover = g.look.hover ? g.look.hover + Math.sin(t * 2.2 + e.seed * 9) * 0.13 : g.look.hop ? Math.abs(Math.sin(t * 5.8 + e.seed * 30)) * g.look.hop * (0.3 + moving * 0.7) : Math.abs(Math.sin(t * 7 + e.seed * 30)) * 0.07 * moving
        turn.setFromAxisAngle(UP, yaws[i])
        quat.multiplyQuaternions(lean, turn)
        pos.set(x, ground + hover * size - (1 - appear) * 0.5, z)
        scl.setScalar(size)
        mtx.compose(pos, quat, scl)
        g.mesh.setMatrixAt(g.n, mtx)

        // animasi serang: ancang-ancang (0..0.7) lalu menerjang (0.7..1)
        let attack = 0
        if (e.alive) {
          const a = e.type.attack
          if (e.wind > 0) attack = (1 - e.wind / a.windup) * 0.7
          else if (e.atk <= a.cooldown && e.atk > a.cooldown - 0.18) attack = 0.7 + ((e.atk - a.cooldown + 0.18) / 0.18) * 0.3
        }
        g.anim.array.set([e.seed, moving, attack, dead], g.n * 4)

        // warna: dasar / elite / ancang-ancang berkedip / kilat terkena
        if (e.elite) col.setRGB(1.45, 0.8, 1.75)
        else col.setRGB(1, 1, 1)
        if (e.wind > 0) {
          const k = 1 - e.wind / e.type.attack.windup
          if (e.type.behavior === 'ranged') col.multiplyScalar(1 + k * 0.7)
          else if (Math.sin(t * 38) > 0) col.setRGB(2.1, 0.95, 1.25)
        }
        if (e.alive && e.flash > 0) col.addScalar((e.flash / 0.12) * 2.2)
        g.mesh.setColorAt(g.n, col)
        g.n++
        if (e.alive) addShadow(x, ground, z, e.r * 2.7 * (e.elite ? 1.1 : 1), 0.85)
      }
      for (const g of groups) {
        g.mesh.count = g.n
        if (g.edge) g.edge.count = g.n
        g.mesh.instanceMatrix.needsUpdate = true
        g.mesh.instanceColor.needsUpdate = true
        g.anim.needsUpdate = true
      }

      // ---------- boss
      const b = run.boss
      const bossOn = b.alive || b.dying > 0
      warden.root.visible = bossOn
      if (bossOn) {
        const x = b.px + (b.x - b.px) * alpha
        const z = b.pz + (b.z - b.pz) * alpha
        const ground = heightAt(x, z)
        let yaw = Math.max(-1.9, Math.min(1.9, Math.atan2(p.x - x, p.z - z)))
        // saat menembakkan Void Beam, badan mengikuti arah sinarnya
        if (b.action === 'beam') for (const h of run.hazards) if (h.alive && h.kind === 'beam') yaw = Math.atan2(h.dx, h.dz)
        if (!bossSeen) warden.reset(yaw)
        warden.root.position.set(x, ground, z)
        warden.update(b, t, dt, yaw, Math.hypot(b.x - b.px, b.z - b.pz) * 60)
        if (b.alive) addShadow(x, ground, z, b.r * 2.9, 1)
      }
      bossSeen = bossOn

      // ---------- peti
      for (let i = 0; i < chests.length; i++) {
        const c = run.chests[i]
        const view = chests[i]
        view.root.visible = c.active
        if (!c.active) continue
        view.root.position.set(c.x, heightAt(c.x, c.z), c.z)
        view.update(t, c.state === 'closed' ? -1 : Math.min(1, c.t / CHEST.opening))
        addShadow(c.x, heightAt(c.x, c.z), c.z, 2.4, 0.95)
      }

      // ---------- item sementara (melayang; berkedip saat hampir hilang)
      for (let k = 0; k < DROP_KINDS.length; k++) {
        const mesh = dropMeshes[k]
        let n = 0
        for (const d of run.drops) {
          if (!d.alive || d.kind !== DROP_KINDS[k] || (d.life < 5 && Math.sin(t * 16) < 0)) continue
          euler.set(-CAMERA_PITCH, 0, 0)
          quat.setFromEuler(euler)
          pos.set(d.x, heightAt(d.x, d.z) + 0.85 + Math.sin(t * 3 + d.x) * 0.14, d.z)
          scl.set(1, 1, 1)
          mtx.compose(pos, quat, scl)
          mesh.setMatrixAt(n++, mtx)
          addShadow(d.x, heightAt(d.x, d.z), d.z, 0.8, 0.7)
        }
        mesh.count = n
        mesh.instanceMatrix.needsUpdate = true
      }

      shadows.count = sn
      shadows.instanceMatrix.needsUpdate = true
      if (shadows.instanceColor) shadows.instanceColor.needsUpdate = true
    },
    dispose() {
      for (const g of groups) {
        g.mesh.dispose()
        g.edge?.dispose()
      }
      warden.dispose()
      for (const chest of chests) chest.dispose()
      shadows.dispose()
      for (const mesh of dropMeshes) mesh.dispose()
      for (const thing of trash) thing.dispose()
    },
  }
}
