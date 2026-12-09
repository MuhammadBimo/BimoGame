// Nyx di arena: model 3D (models/nyxModel.js) dengan jubah yang melambai. Animasi: melayang, kepala menoleh
// sendiri saat diam & mendahului belokan, jubah tertinggal saat bergerak, api tangan berkobar, cincin void, menghadap arah gerak (ke kanan menghadap kanan, ke atas membelakangi), berkedip,
// tangan mendorong saat menembak, terangkat saat merapal Gravity Collapse / Black Hole, regang saat dash
// dengan afterimage, kilat merah saat terkena, dan larut saat tumbang.
// Semuanya hanya gambar: posisi & hitbox tetap milik simulasi.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { rng } from '../engine/rng'
import { heightAt } from '../sim/arena'
import { EV } from '../sim/events'
import { PLAYER } from '../sim/player'
import { characterMaterial, gelMaterial, gelUniforms, outlineMaterial } from './models/material'
import { HEAD_Y, NECK_Y, nyxModel } from './models/nyxModel'
import { orbitPoints, sparkPool } from './points'
import { shadowTexture } from './textures'

const SCALE = 1.16
const TILT = 0.24 // sedikit condong ke belakang supaya wajah terbaca dari kamera isometrik
const IDLE_TURN = 4 // detik diam sebelum perlahan menoleh kembali ke kamera
const SPARKS = 40

export function createNyx(scene, q, { lean: backTilt = TILT } = {}) {
  const trash = []
  const keep = (thing) => {
    trash.push(thing)
    return thing
  }
  const model = nyxModel(q.detail)
  Object.values(model).forEach(keep)

  const time = { value: 0 }
  const gelU = gelUniforms()
  gelU.uTime = time
  const gelBackMat = keep(gelMaterial(gelU, THREE.BackSide))
  const gelFrontMat = keep(gelMaterial(gelU, THREE.FrontSide))
  gelFrontMat.depthWrite = true // efek lantai yang digambar belakangan tidak menembus tubuh Nyx
  const solidMat = keep(characterMaterial({ shared: { uTime: time } }))
  solidMat.uniforms.uWobble.value = 0
  const edgeMat = q.outline ? keep(outlineMaterial(solidMat, 0.012)) : null

  const root = new THREE.Group()
  scene.add(root)
  const tilt = new THREE.Group() // condong ke kamera + hover
  tilt.rotation.x = -backTilt
  root.add(tilt)
  const body = new THREE.Group() // arah hadap, regang, miring
  tilt.add(body)

  const add = (geometry, material, parent = body, order = 0) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.renderOrder = order
    mesh.frustumCulled = false
    parent.add(mesh)
    return mesh
  }
  const solid = add(model.solid, solidMat)
  if (edgeMat) add(model.solid, edgeMat, solid)
  add(model.gel, gelBackMat, body, 8)
  const gel = add(model.gel, gelFrontMat, body, 9)
  // kepala: poros di leher supaya bisa menoleh, mengangguk, dan memiring
  const head = new THREE.Group()
  head.position.y = NECK_Y
  body.add(head)
  const hood = add(model.head, solidMat, head)
  if (edgeMat) add(model.head, edgeMat, hood)
  const eyes = add(model.eyes, solidMat, head)
  eyes.position.set(0, HEAD_Y - NECK_Y, 0.352)
  const voidRing = add(model.ring, solidMat, tilt)
  const spark = add(model.spark, solidMat, tilt)
  const hands = [-1, 1].map((side) => {
    const hand = add(model.hand, solidMat)
    hand.scale.x = side
    if (edgeMat) add(model.hand, edgeMat, hand)
    return { mesh: hand, side }
  })

  const shadowMat = keep(new THREE.MeshBasicMaterial({ map: keep(shadowTexture()), transparent: true, depthWrite: false }))
  // 'Bayangan' bisa dimatikan di setelan
  const shadow = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.1, 1.35).rotateX(-Math.PI / 2)), shadowMat)
  shadow.position.y = 0.03
  if (q.shadows !== false) root.add(shadow)

  // afterimage: salinan siluet (jubah + kerudung) yang aditif, dipakai ulang
  const silhouette = (() => {
    const only = (source, lift) => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', source.attributes.position.clone())
      g.setIndex(source.index.clone())
      return g.translate(0, lift, 0)
    }
    const list = [only(model.gel, 0), only(model.head, NECK_Y)]
    const merged = mergeGeometries(list)
    for (const g of list) g.dispose()
    return keep(merged)
  })()
  const ghosts = []
  for (let i = 0; i < q.ghosts; i++) {
    const mat = keep(new THREE.MeshBasicMaterial({ color: i % 2 ? 0x8b5cf6 : 0xd946ef, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))
    const mesh = new THREE.Mesh(silhouette, mat)
    mesh.matrixAutoUpdate = false
    mesh.visible = false
    mesh.renderOrder = 7
    mesh.frustumCulled = false
    scene.add(mesh)
    ghosts.push({ mesh, mat, life: 0 })
  }

  // cincin kejut saat dash
  const ringMat = keep(new THREE.MeshBasicMaterial({ color: 0xc9a2ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }))
  const ring = new THREE.Mesh(keep(new THREE.RingGeometry(0.55, 0.75, 40).rotateX(-Math.PI / 2)), ringMat)
  ring.visible = false
  scene.add(ring)
  let ringLife = 0

  const orbit = orbitPoints(q.orbit, rng(5))
  keep(orbit.geometry)
  keep(orbit.material)
  scene.add(orbit)
  const sparks = sparkPool(SPARKS)
  keep(sparks.points.geometry)
  keep(sparks.material)
  scene.add(sparks.points)

  const light = q.nyxLight ? new THREE.PointLight(0xa766ff, 26, 10, 1.6) : null
  if (light) scene.add(light)

  let yaw = 0
  let side = 1
  let still = 0
  let want = 0
  let lean = 0
  let blinkIn = 2.5
  let blinkLeft = 0
  let ghostTimer = 0
  let nextGhost = 0
  let lastDash = 0
  let cast = 0 // dorongan tangan saat menembak
  let raise = 0 // merapal skill
  let channel = 0
  let joy = 0
  let headYaw = 0
  let glance = 0 // arah lirikan saat diam
  let glanceIn = 1.5
  let fidget = 0 // tingkah kecil saat diam: lompatan + api dimainkan
  let fidgetIn = 5

  return {
    onEvent(e) {
      if (e.type === EV.ORB_FIRE) cast = 1
      else if (e.type === EV.GC_START) channel = Math.max(channel, 0.9)
      else if (e.type === EV.ULT_START) channel = 3
      else if (e.type === EV.ULT_END) channel = 0
      else if (e.type === EV.LEVEL || e.type === EV.EVOLVE || e.type === EV.EQUIP) joy = 1
    },
    /**
     * p = state pemain; (x, z) = posisi terinterpolasi; t = waktu permainan; dt = waktu frame;
     * hurt = sisa waktu kebal setelah terkena (berkedip merah); death = detik sejak tumbang (-1 = hidup)
     */
    update(p, x, z, t, dt, hurt = 0, death = -1) {
      const ground = heightAt(x, z)
      const dashing = p.dashTime > 0
      const speedN = Math.min(1, p.speed / PLAYER.speed)
      const dead = death >= 0 ? Math.min(1, death / 1.6) : 0
      // diam: sesekali melirik kiri-kanan dan bertingkah kecil
      const idle = p.speed <= 0.6 && !dashing && channel <= 0 && dead === 0
      glanceIn -= dt
      if (glanceIn <= 0) {
        glanceIn = 1.2 + Math.random() * 2.6
        glance = Math.random() < 0.35 ? 0 : (Math.random() - 0.5) * 1.3
      }
      fidgetIn = idle ? fidgetIn - dt : 4 + Math.random() * 3
      if (fidgetIn <= 0) {
        fidget = 1
        fidgetIn = 5 + Math.random() * 4
      }
      fidget = Math.max(0, fidget - dt * 1.1)
      const bounce = Math.sin(fidget * Math.PI)
      const hover = (0.3 + Math.sin(t * 2.1) * 0.09 + speedN * 0.05 + bounce * 0.22) * (1 - dead)
      root.position.set(x, ground, z)
      tilt.position.y = hover - dead * 0.55
      time.value = t
      cast = Math.max(0, cast - dt * 5)
      channel = Math.max(0, channel - dt)
      joy = Math.max(0, joy - dt * 1.4)
      raise += ((channel > 0 ? 1 : 0) - raise) * Math.min(1, dt * 7)

      // arah hadap mengikuti gerak penuh 360°; layar pilih karakter mengaturnya lewat p.look
      if (p.vx > 0.35) side = 1
      else if (p.vx < -0.35) side = -1
      if (p.speed > 0.6) {
        still = 0
        want = Math.atan2(p.vx, p.vz)
      } else {
        still += dt
        if (still > IDLE_TURN) want = 0
      }
      if (p.look !== undefined) want = p.look
      let turn = want - yaw
      turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2
      yaw += turn * Math.min(1, dt * (p.speed > 0.6 ? 14 : 4))
      lean += (Math.max(-0.2, Math.min(0.2, (-p.vx / PLAYER.speed) * 0.14)) - lean) * Math.min(1, dt * 9)

      const hurtK = hurt > 0.3 ? 1 : 0
      const stretch = dashing ? 1 : 0
      const wob = Math.sin(t * 11) * 0.035 * speedN + Math.sin(t * 40) * 0.05 * hurtK + joy * Math.sin(joy * 14) * 0.08
      // condong ke depan (arah hadap) saat bergerak; miring mengikuti gerak menyamping di layar
      body.rotation.set(speedN * 0.14 + stretch * 0.28 - raise * 0.12, yaw, dead * 1.15 * side, 'YXZ')
      tilt.rotation.z = lean
      body.scale.set(SCALE * (1 + wob - stretch * 0.1), SCALE * (1 - wob * 0.8 - stretch * 0.12), SCALE * (1 + wob + stretch * 0.24))
      body.scale.multiplyScalar(1 - dead * 0.35)

      gelU.uMove.value = speedN
      gelU.uSquash.value = Math.max(0, cast - 0.4) * 0.12 + dead * 1.2
      // rok tertinggal ke arah berlawanan (ruang lokal tubuh)
      const trail = Math.min(0.42, (p.speed / PLAYER.speed) * 0.2 + stretch * 0.3)
      gelU.uTrail.value.set(0, -stretch * 0.1, trail) // +z lokal = depan, jadi rok tertinggal ke belakang
      gelU.uCharge.value = Math.max(raise, cast * 0.5, joy)
      const flash = hurt > 0 && Math.sin(t * 42) > 0 ? 0.65 : 0
      gelU.uFlash.value = flash
      gelU.uDissolve.value = Math.max(0, dead - 0.4) / 0.6
      solidMat.uniforms.uFlash.value = flash
      solidMat.uniforms.uFlashColor.value.setRGB(1.5, 0.35, 0.55)
      solidMat.uniforms.uDissolve.value = gelU.uDissolve.value
      solidMat.uniforms.uAnim.value.set(0, speedN, 0, 0)

      // kepala: mendahului belokan saat bergerak, melirik saat diam, mendongak saat merapal / gembira
      const lead = idle ? (p.look === undefined ? glance : glance * 0.3) : Math.max(-0.5, Math.min(0.5, turn * 0.7))
      headYaw += (lead - headYaw) * Math.min(1, dt * 6)
      head.rotation.set(
        Math.sin(t * 2.1 + 0.8) * 0.05 + Math.sin(t * 9) * 0.035 * speedN - raise * 0.28 - joy * 0.22 + dead * 0.5 + hurtK * 0.2,
        headYaw,
        Math.sin(t * 1.3) * 0.045 + headYaw * 0.18 + joy * Math.sin(joy * 11) * 0.14,
      )

      // mata: berkedip, menyipit saat fokus/terkena, tertutup saat tumbang
      blinkIn -= dt
      if (blinkLeft > 0) blinkLeft -= dt
      else if (blinkIn <= 0) {
        blinkLeft = 0.13
        blinkIn = 2.2 + Math.random() * 3
      }
      eyes.scale.y = dead > 0.1 ? 0.1 : blinkLeft > 0 ? 0.12 : dashing ? 0.55 : hurtK ? 0.4 : raise > 0.4 ? 1.3 : joy > 0.15 || fidget > 0.2 ? 0.45 : 1
      eyes.scale.x = 1 + raise * 0.1

      // tangan melayang di samping; dorong maju saat menembak, terangkat saat merapal
      for (const hand of hands) {
        const s = hand.side
        const sway = Math.sin(t * 2.4 + s) * 0.06
        hand.mesh.position.set(
          s * (0.66 - cast * 0.14 + raise * 0.18 - stretch * 0.12),
          0.84 + sway + cast * 0.14 + raise * (0.78 + Math.sin(t * 9 + s) * 0.06) + joy * 0.3 + bounce * (s > 0 ? 0.45 : 0.18),
          0.24 + cast * 0.42 - raise * 0.1 - stretch * 0.7 - speedN * 0.14,
        )
        hand.mesh.rotation.set(-raise * 1.3 - cast * 0.5 + speedN * 0.35, 0, s * (0.25 + raise * 0.5))
        hand.mesh.visible = dead < 0.7
      }
      // cincin void mengiringi di samping; saat merapal naik ke atas kepala dan membesar
      const orbitA = t * 0.9
      voidRing.position.set(
        (0.92 + Math.cos(orbitA) * 0.1) * (1 - raise),
        1.15 + Math.sin(t * 2.6) * 0.1 + raise * 1.75 + joy * 0.4,
        0.18 + Math.sin(orbitA) * 0.16,
      )
      voidRing.rotation.set(t * (1.1 + raise * 4), t * (1.6 + raise * 5), t * 0.5)
      voidRing.scale.setScalar(1 + raise * 0.6 + joy * 0.4 + cast * 0.2)
      const sparkA = t * (2.4 + joy * 6)
      spark.position.set(Math.cos(sparkA) * 0.86, 1.62 + Math.sin(t * 3.7) * 0.24, Math.sin(sparkA) * 0.68)
      spark.rotation.set(t * 3, t * 4, 0)
      voidRing.visible = spark.visible = dead < 0.4 && body.visible

      orbit.visible = dead < 0.15
      body.visible = shadow.visible = true
      if (light) light.intensity = 26 * (1 - dead) + raise * 18
      shadow.scale.setScalar((1.05 - (hover - 0.2) * 0.55) * (1 - dead * 0.6))
      shadowMat.opacity = 0.95 - hover * 0.45

      if (light) light.position.set(x, ground + 1.5, z + 0.6)
      orbit.material.uniforms.uTime.value = t
      orbit.material.uniforms.uCenter.value.set(x, ground + hover + 1.25, z)

      // afterimage selama dash
      if (dashing && ghosts.length) {
        ghostTimer -= dt
        if (ghostTimer <= 0) {
          ghostTimer = 0.028
          const g = ghosts[nextGhost]
          nextGhost = (nextGhost + 1) % ghosts.length
          g.life = 1
          g.mesh.visible = true
          gel.updateWorldMatrix(true, false)
          g.mesh.matrix.copy(gel.matrixWorld)
          g.mesh.matrixWorldNeedsUpdate = true
        }
      }
      for (let i = 0; i < ghosts.length; i++) {
        const g = ghosts[i]
        if (g.life <= 0) continue
        g.life -= dt * 3.4
        g.mat.opacity = Math.max(0, g.life) * 0.34
        if (g.life <= 0) g.mesh.visible = false
      }

      // awal dash: cincin kejut + percikan
      if (p.dashCount !== lastDash) {
        lastDash = p.dashCount
        ringLife = 1
        ring.visible = true
        ring.position.set(x, ground + 0.06, z)
        sparks.burst(x, ground + hover + 0.8, z, p.dashDirX, p.dashDirZ, 22)
      }
      if (ringLife > 0) {
        ringLife -= dt * 3
        const s = 1 + (1 - ringLife) * 3.2
        ring.scale.set(s, 1, s)
        ringMat.opacity = Math.max(0, ringLife) * 0.8
        if (ringLife <= 0) ring.visible = false
      }
      sparks.update(dt)
    },
    /**
     * Dipanggil setelah update() selama cinematic: Nyx keluar dari portal.
     * k = 0 tersembunyi .. 1 utuh; lift = tinggi di atas posisi normal.
     */
    appear(k, lift) {
      body.visible = voidRing.visible = spark.visible = k > 0.001
      orbit.visible = k > 0.95
      shadow.visible = k > 0.001
      tilt.position.y += lift
      body.scale.multiplyScalar(Math.max(0.001, k))
      if (light) light.intensity = 26 * k
    },
    setPointScale(scale) {
      orbit.material.uniforms.uScale.value = scale
      sparks.material.uniforms.uScale.value = scale
    },
    dispose() {
      for (const thing of trash) thing.dispose()
    },
  }
}
