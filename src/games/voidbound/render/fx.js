// Efek combat: proyektil, kristal EXP, telegraf serangan boss, Gravity Collapse, Black Hole, cincin ledakan,
// percikan. Semua dari kolam yang dibuat sekali; tidak ada objek three.js baru selama bermain.
import * as THREE from 'three'
import { heightAt } from '../sim/arena'
import { ATTACKS } from '../sim/boss'
import { CHEST, CHEST_TYPES, DROP_KINDS, DROPS } from '../sim/chests'
import { EV } from '../sim/events'
import { GC, ULT } from '../sim/skills'
import { RARITIES } from '../sim/items'
import { dynamicPoints, sparkPool } from './points'

const PI = Math.PI
const DANGER = new THREE.Color(1, 0.2, 0.3) // merah menyala: tidak tertelan lantai & efek ungu
const SUMMON = new THREE.Color(0.66, 0.5, 1)
const VIOLET = new THREE.Color(0.66, 0.4, 1)

// lingkaran area. uSwirl = 0: telegraf bahaya (tepi gelap + garis terang + isian tumbuh, kontras tinggi);
// uSwirl > 0: area skill Nyx (pusaran ungu)
const AREA_VERTEX = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const CIRCLE_FRAGMENT = `
uniform float uProgress; uniform float uFired; uniform float uTime; uniform vec3 uColor; uniform float uSwirl;
varying vec2 vUv;
void main() {
  vec2 c = vUv - 0.5;
  float r = length(c) * 2.0;
  if (r > 1.0) discard;
  float edge = smoothstep(0.88, 0.96, r) * (1.0 - smoothstep(0.97, 1.0, r));
  float fill = (1.0 - smoothstep(uProgress - 0.04, uProgress, r)) * 0.32 + 0.07;
  float dash = 0.75 + 0.25 * step(0.5, fract(atan(c.y, c.x) * 3.0 + uTime * 1.5));
  float swirl = uSwirl * (0.5 + 0.5 * sin(atan(c.y, c.x) * 4.0 - r * 9.0 + uTime * 7.0)) * (1.0 - r) * 0.6;
  float a = edge * dash + fill + swirl;
  vec3 col = uColor;
  if (uSwirl == 0.0) {
    float ring = smoothstep(0.855, 0.875, r) * (1.0 - smoothstep(0.945, 0.958, r));
    float hot = smoothstep(0.895, 0.905, r) * (1.0 - smoothstep(0.92, 0.93, r));
    float rim = smoothstep(0.95, 0.962, r);
    float grow = (1.0 - smoothstep(uProgress - 0.02, uProgress, r)) * (1.0 - ring);
    float front = smoothstep(uProgress - 0.07, uProgress - 0.02, r) * (1.0 - smoothstep(uProgress - 0.01, uProgress, r));
    float blink = uProgress > 0.7 ? 0.5 + 0.5 * step(0.5, fract(uTime * 7.0)) : 0.5;
    a = 0.16 + grow * (0.26 + blink * 0.14) + front * 0.6;
    col = mix(uColor, vec3(1.0, 0.86, 0.8), max(front, 0.0) * 0.75);
    col = mix(col, mix(uColor, vec3(1.0, 0.95, 0.9), hot), ring);
    a = mix(a, 1.0, ring);
    col = mix(col, vec3(0.06, 0.0, 0.04), rim);
    a = mix(a, 0.85, rim);
  }
  if (uFired > 0.0) { a = (1.0 - r * 0.6) * uFired; col = mix(uColor, vec3(1.0), 0.55); }
  gl_FragColor = vec4(col, a);
}`
// sinar boss: garis tepi + isian yang maju sepanjang sinar
const BEAM_FRAGMENT = `
uniform float uProgress; uniform float uFired; uniform float uTime; uniform vec3 uColor;
varying vec2 vUv;
void main() {
  float across = abs(vUv.y - 0.5) * 2.0;
  float edge = smoothstep(0.82, 0.92, across) * (1.0 - smoothstep(0.95, 1.0, across));
  float fill = step(vUv.x, uProgress) * 0.3 + 0.06;
  float a = edge + fill;
  vec3 col = uColor;
  if (uFired > 0.0) { a = (1.0 - across * across) * uFired; col = mix(uColor, vec3(1.0), 0.6 - across * 0.4); }
  gl_FragColor = vec4(col, a * (1.0 - smoothstep(0.92, 1.0, vUv.x)));
}`
// piringan akresi Black Hole
const DISC_FRAGMENT = `
uniform float uTime; uniform float uAlpha;
varying vec2 vUv;
void main() {
  vec2 c = vUv - 0.5;
  float r = length(c) * 2.0;
  if (r > 1.0 || r < 0.28) discard;
  float bands = 0.5 + 0.5 * sin(atan(c.y, c.x) * 3.0 + r * 14.0 - uTime * 9.0);
  float fade = smoothstep(1.0, 0.55, r) * smoothstep(0.28, 0.4, r);
  vec3 col = mix(vec3(0.45, 0.15, 0.95), vec3(1.0, 0.85, 1.0), bands * (1.0 - r));
  gl_FragColor = vec4(col, fade * (0.45 + bands * 0.55) * uAlpha);
}`

function areaMaterial(fragment, color, blending = THREE.NormalBlending) {
  return new THREE.ShaderMaterial({
    uniforms: { uProgress: { value: 0 }, uFired: { value: 0 }, uTime: { value: 0 }, uColor: { value: color.clone() }, uSwirl: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader: AREA_VERTEX,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    blending,
  })
}

export function createFx(scene, run, q) {
  const trash = []
  const keep = (thing) => {
    trash.push(thing)
    return thing
  }

  const dyn = dynamicPoints(2400)
  keep(dyn.points.geometry)
  keep(dyn.material)
  scene.add(dyn.points)
  const sparks = sparkPool(q.sparks)
  keep(sparks.points.geometry)
  keep(sparks.material)
  scene.add(sparks.points)

  // ---------- telegraf area bahaya (lingkaran & sinar)
  const circleGeo = keep(new THREE.CircleGeometry(1, 56).rotateX(-PI / 2))
  const circles = run.hazards.map(() => {
    const mat = keep(areaMaterial(CIRCLE_FRAGMENT, DANGER))
    const mesh = new THREE.Mesh(circleGeo, mat)
    mesh.visible = false
    mesh.renderOrder = 14 // digambar setelah efek lain supaya peringatan tidak tertutup
    scene.add(mesh)
    return { mesh, mat }
  })
  const beamGeo = keep(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0).rotateX(-PI / 2))
  const beams = Array.from({ length: 4 }, () => {
    const mat = keep(areaMaterial(BEAM_FRAGMENT, DANGER))
    const mesh = new THREE.Mesh(beamGeo, mat)
    mesh.visible = false
    mesh.renderOrder = 14
    scene.add(mesh)
    return { mesh, mat }
  })

  // ---------- Gravity Collapse: area berpusar
  const gcMat = keep(areaMaterial(CIRCLE_FRAGMENT, VIOLET, THREE.AdditiveBlending))
  gcMat.uniforms.uSwirl.value = 1
  const gcArea = new THREE.Mesh(circleGeo, gcMat)
  gcArea.visible = false
  gcArea.renderOrder = 4
  scene.add(gcArea)

  // ---------- Black Hole: inti hitam, piringan akresi, area tarik
  const coreMat = keep(new THREE.MeshBasicMaterial({ color: 0x000000 }))
  const core = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 24, 16)), coreMat)
  core.visible = false
  core.renderOrder = 13
  scene.add(core)
  const discMat = keep(areaMaterial(DISC_FRAGMENT, VIOLET, THREE.AdditiveBlending))
  const disc = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2)), discMat)
  disc.visible = false
  disc.renderOrder = 12
  scene.add(disc)
  const ultMat = keep(areaMaterial(CIRCLE_FRAGMENT, new THREE.Color(0.45, 0.2, 0.9), THREE.AdditiveBlending))
  ultMat.uniforms.uSwirl.value = 1.4
  const ultArea = new THREE.Mesh(circleGeo, ultMat)
  ultArea.visible = false
  ultArea.renderOrder = 4
  scene.add(ultArea)

  // ---------- cincin ledakan (kolam)
  const ringGeo = keep(new THREE.RingGeometry(0.86, 1, 64).rotateX(-PI / 2))
  const rings = Array.from({ length: 12 }, () => {
    const mat = keep(new THREE.MeshBasicMaterial({ color: 0xc9a2ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }))
    const mesh = new THREE.Mesh(ringGeo, mat)
    mesh.visible = false
    mesh.renderOrder = 11
    scene.add(mesh)
    return { mesh, mat, life: 0, dur: 1, from: 1, to: 2 }
  })
  let nextRing = 0
  const ring = (x, z, from, to, dur, color = 0xc9a2ff) => {
    const r = rings[nextRing]
    nextRing = (nextRing + 1) % rings.length
    r.life = dur
    r.dur = dur
    r.from = from
    r.to = to
    r.mesh.visible = true
    r.mesh.position.set(x, heightAt(x, z) + 0.08, z)
    r.mat.color.setHex(color)
  }

  // ---------- pilar cahaya (equipment, synergy, level, peti, boss): tabung terbuka yang memudar ke atas
  const pillarGeo = keep(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0))
  {
    const pos = pillarGeo.attributes.position
    const fade = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) fade.fill(pos.getY(i) < 0.5 ? 1 : 0, i * 3, i * 3 + 3)
    pillarGeo.setAttribute('color', new THREE.BufferAttribute(fade, 3))
  }
  const pillars = Array.from({ length: 6 }, () => {
    const mat = keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))
    const mesh = new THREE.Mesh(pillarGeo, mat)
    mesh.visible = false
    mesh.renderOrder = 11
    scene.add(mesh)
    return { mesh, mat, life: 0, dur: 1, r: 1, h: 4 }
  })
  let nextPillar = 0
  const pillar = (x, z, r, h, dur, color) => {
    const p = pillars[nextPillar]
    nextPillar = (nextPillar + 1) % pillars.length
    p.life = p.dur = dur
    p.r = r
    p.h = h
    p.mesh.visible = true
    p.mesh.position.set(x, heightAt(x, z), z)
    p.mat.color.setHex(color)
  }

  // ---------- puing batu terlempar (hantaman & ledakan boss): satu InstancedMesh
  const DEBRIS = 48
  const debrisMesh = new THREE.InstancedMesh(keep(new THREE.TetrahedronGeometry(0.22, 0)), keep(new THREE.MeshLambertMaterial({ color: 0x9a86c8, emissive: 0x3b1670, flatShading: true })), DEBRIS)
  debrisMesh.count = DEBRIS
  debrisMesh.frustumCulled = false
  scene.add(debrisMesh)
  const debrisState = Array.from({ length: DEBRIS }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 }))
  const dummy = new THREE.Object3D()
  dummy.scale.setScalar(0)
  dummy.updateMatrix()
  for (let i = 0; i < DEBRIS; i++) debrisMesh.setMatrixAt(i, dummy.matrix)
  let nextDebris = 0
  let debrisAlive = 0
  const debris = (x, z, n, radius) => {
    for (let i = 0; i < n; i++) {
      const d = debrisState[nextDebris]
      nextDebris = (nextDebris + 1) % DEBRIS
      const a = Math.random() * PI * 2
      const r = Math.random() * radius * 0.7
      d.life = 0.9 + Math.random() * 0.4
      d.x = x + Math.cos(a) * r
      d.y = heightAt(x, z) + 0.2
      d.z = z + Math.sin(a) * r
      d.vx = Math.cos(a) * (2 + Math.random() * 4)
      d.vz = Math.sin(a) * (2 + Math.random() * 4)
      d.vy = 5 + Math.random() * 6
      d.spin = Math.random() * 12 - 6
    }
    debrisAlive = 1.4
  }

  // ---------- jiwa musuh yang naik setelah mati
  const souls = Array.from({ length: 40 }, () => ({ life: 0, x: 0, y: 0, z: 0 }))
  let nextSoul = 0
  const soul = (x, z) => {
    const s = souls[nextSoul]
    nextSoul = (nextSoul + 1) % souls.length
    s.life = 0.8
    s.x = x
    s.y = heightAt(x, z) + 0.6
    s.z = z
  }

  // ---------- Black Hole: cincin akresi miring + tepi cakrawala
  const accretion = [1.55, 2.1, 2.7].map((r, i) => {
    const mat = keep(new THREE.MeshBasicMaterial({ color: i === 1 ? 0xff7bf0 : 0x9d6bff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }))
    const mesh = new THREE.Mesh(keep(new THREE.TorusGeometry(r, 0.045 + (i === 1 ? 0.03 : 0), 6, 56, PI * (1.35 + i * 0.2))), mat)
    mesh.visible = false
    mesh.renderOrder = 13
    scene.add(mesh)
    return { mesh, mat }
  })
  const horizonMat = keep(new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }))
  const horizon = new THREE.Mesh(core.geometry, horizonMat)
  horizon.visible = false
  horizon.renderOrder = 13
  scene.add(horizon)

  // ---------- inti Void Beam yang sedang menembak
  const rayGeo = keep(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).rotateZ(-PI / 2).translate(0.5, 0, 0))
  const rays = [0xffffff, 0xff4d9d].map((color, i) => {
    const mat = keep(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: i ? 0.42 : 0.85, blending: THREE.AdditiveBlending, depthWrite: false }))
    const mesh = new THREE.Mesh(rayGeo, mat)
    mesh.visible = false
    mesh.renderOrder = 11
    scene.add(mesh)
    return mesh
  })

  const hex = (css) => Number.parseInt(css.slice(1), 16)
  const RARITY_RING = RARITIES.map((r) => hex(r.color))
  const DROP_RING = DROP_KINDS.map((k) => hex(DROPS[k].color))
  const CHEST_RGB = Object.fromEntries(Object.entries(CHEST_TYPES).map(([k, v]) => [k, new THREE.Color(v.color)]))

  function onEvent(e) {
    const y = heightAt(e.x, e.z)
    switch (e.type) {
      case EV.HIT:
        sparks.burst(e.x, y + 0.7, e.z, 0, 0, e.b ? 7 : 3)
        break
      case EV.KILL:
        sparks.burst(e.x, y + 0.5, e.z, 0, 0, e.b ? 26 : 9)
        soul(e.x, e.z)
        if (e.b) {
          ring(e.x, e.z, 0.5, 3.5, 0.5)
          pillar(e.x, e.z, 0.8, 4, 0.6, 0x7a3acc)
        }
        break
      case EV.GC_BOOM:
        ring(e.x, e.z, e.a * 0.3, e.a * 1.25, 0.45)
        sparks.burst(e.x, y + 0.6, e.z, 0, 0, 30)
        break
      case EV.ULT_BOOM:
        ring(e.x, e.z, 1, e.a * 1.3, 0.7, 0xe9d5ff)
        ring(e.x, e.z, 0.5, e.a * 0.8, 0.5)
        sparks.burst(e.x, y + 1.5, e.z, 0, 0, 60)
        pillar(e.x, e.z, 2.2, 9, 0.7, 0x8b3df0)
        debris(e.x, e.z, 20, e.a * 0.6)
        break
      case EV.SLAM:
        ring(e.x, e.z, 1, e.a * 1.1, 0.4, 0xff8fb1)
        ring(e.x, e.z, 0.5, e.a * 0.7, 0.55, 0xffffff)
        sparks.burst(e.x, y + 0.3, e.z, 0, 0, 30)
        debris(e.x, e.z, 24, e.a)
        break
      case EV.EXPLODE:
        ring(e.x, e.z, 0.4, e.a * 1.1, 0.35, 0xff8fb1)
        sparks.burst(e.x, y + 0.3, e.z, 0, 0, 12)
        pillar(e.x, e.z, e.a * 0.45, 3.5, 0.35, 0xc02a60)
        debris(e.x, e.z, 7, e.a)
        break
      case EV.HORIZON:
        ring(e.x, e.z, 0.2, e.a, 0.3)
        break
      case EV.LEVEL:
      case EV.EVOLVE:
        ring(e.x, e.z, 0.5, 3, 0.6, 0xe9d5ff)
        pillar(e.x, e.z, 0.95, e.type === EV.EVOLVE ? 8 : 4.5, 0.8, 0x6d3fc0)
        break
      case EV.BOSS_SPAWN:
        ring(e.x, e.z, 1, 7, 0.9)
        sparks.burst(e.x, y + 1, e.z, 0, 0, 40)
        pillar(e.x, e.z, 2.6, 11, 1.4, 0x6a1fb8)
        debris(e.x, e.z, 24, 3)
        break
      case EV.BOSS_PHASE:
        ring(e.x, e.z, 1, 9, 0.8, 0xff8fb1)
        break
      case EV.BOSS_DIE:
        ring(e.x, e.z, 1, 10, 1.2, 0xe9d5ff)
        sparks.burst(e.x, y + 2, e.z, 0, 0, 70)
        pillar(e.x, e.z, 3, 13, 1.8, 0xb58cff)
        debris(e.x, e.z, 40, 3)
        break
      case EV.CHEST_SPAWN:
      case EV.CHEST_OPEN:
        ring(e.x, e.z, 0.4, 3.2, 0.6, 0xe9d5ff)
        pillar(e.x, e.z, 0.9, 5, 0.8, 0x6d3fc0)
        sparks.burst(e.x, y + 1, e.z, 0, 0, 24)
        break
      case EV.HURT:
        sparks.burst(e.x, y + 0.8, e.z, 0, 0, 10)
        break
      case EV.EQUIP:
        // makin tinggi rarity, makin meriah
        for (let i = 0; i <= e.a; i++) ring(e.x, e.z, 0.3, 2 + i * 1.1, 0.5 + i * 0.18, RARITY_RING[e.a])
        pillar(e.x, e.z, 0.7 + e.a * 0.15, 3 + e.a * 1.4, 0.7 + e.a * 0.15, RARITY_RING[e.a])
        sparks.burst(e.x, y + 1.4, e.z, 0, 0, 10 + e.a * 18)
        break
      case EV.SYNERGY:
        ring(e.x, e.z, 0.5, 5, 0.9, 0xffe7a3)
        ring(e.x, e.z, 6, 0.6, 0.8, 0xffe7a3)
        pillar(e.x, e.z, 1.4, 7, 1.1, 0xb8903a)
        sparks.burst(e.x, y + 1.2, e.z, 0, 0, 40)
        break
      case EV.ITEM:
        ring(e.x, e.z, 0.3, 2, 0.4, DROP_RING[e.a])
        sparks.burst(e.x, y + 0.8, e.z, 0, 0, 14)
        break
      case EV.CURSE:
        ring(e.x, e.z, 1, 10, 0.9, 0xff4d6d)
        break
      case EV.VEIL:
        ring(e.x, e.z, 0.4, e.a, 0.35, 0xd9b3ff)
        sparks.burst(e.x, y + 0.6, e.z, 0, 0, 18)
        break
      case EV.REFLECT:
        ring(e.x, e.z, 0.4, e.a, 0.35, 0xff6b9a)
        break
      case EV.HEAL:
        ring(e.x, e.z, 1.6, 0.4, 0.45, 0x7dffb0)
        break
      case EV.BOUNCE:
        sparks.burst(e.x, y + 1, e.z, 0, 0, 5)
        break
      default:
    }
  }

  return {
    onEvent,
    setPointScale(scale) {
      dyn.material.uniforms.uScale.value = scale
      sparks.material.uniforms.uScale.value = scale
    },
    /** ult: 0..1 kekuatan efek Black Hole (untuk zoom kamera) dikembalikan. */
    update(run, alpha, t, dt) {
      dyn.begin()
      const P = dyn.push

      // orb Nyx: kepala + jejak lurus di belakangnya
      for (const o of run.orbs) {
        if (!o.alive) continue
        const x = o.px + (o.x - o.px) * alpha
        const z = o.pz + (o.z - o.pz) * alpha
        const y = heightAt(x, z) + 1.05
        const evo = run.evolved.horizon
        // orb diperkuat (Void Ring legendary): lebih besar & keemasan
        if (o.big) P(x, y, z, 1.6, 1, 0.75, 0.3, 1)
        else P(x, y, z, evo ? 0.95 : 0.8, 0.78, 0.55, 1, 1)
        P(x, y, z, o.big ? 0.6 : 0.32, 1, 0.95, 1, 1)
        for (let k = 1; k <= 4; k++) {
          const back = k * 0.016
          P(x - o.vx * back, y, z - o.vz * back, 0.62 - k * 0.11, 0.6, 0.35, 1, 0.7 - k * 0.14)
        }
      }
      // peluru musuh (magenta) & boss (lebih besar)
      for (const b of run.bullets) {
        if (!b.alive) continue
        const x = b.px + (b.x - b.px) * alpha
        const z = b.pz + (b.z - b.pz) * alpha
        const y = heightAt(x, z) + (b.big ? 1.1 : 1.0)
        P(x, y, z, b.big ? 1.15 : 0.85, 1, 0.3, 0.62, 0.95)
        P(x, y, z, b.big ? 0.45 : 0.32, 1, 0.85, 0.95, 1)
      }
      // kristal EXP (biru-lila, ukuran sesuai nilai)
      for (const g of run.gems) {
        if (!g.alive) continue
        const x = g.px + (g.x - g.px) * alpha
        const z = g.pz + (g.z - g.pz) * alpha
        const s = g.value > 10 ? 0.75 : g.value > 2 ? 0.55 : 0.38
        const bob = Math.sin(t * 4 + x * 3) * 0.08
        P(x, heightAt(x, z) + 0.45 + bob, z, s, 0.5, 0.85, 1, 0.95)
      }
      // monster: cahaya membidik penembak & aura elite
      for (const e of run.enemies) {
        if (!e.alive) continue
        const x = e.px + (e.x - e.px) * alpha
        const z = e.pz + (e.z - e.pz) * alpha
        if (e.elite) P(x, heightAt(x, z) + 0.9, z, 2.6 + Math.sin(t * 5 + e.seed * 9) * 0.3, 0.6, 0.3, 1, 0.35)
        if (e.wind > 0 && e.type.behavior === 'ranged') {
          const k = 1 - e.wind / e.type.attack.windup
          P(x, heightAt(x, z) + 1.35, z, 0.4 + k * 1.1, 1, 0.35, 0.85, 0.5 + k * 0.5)
        }
      }
      // inti boss
      const b = run.boss
      if (b.alive || b.dying > 0) {
        const x = b.px + (b.x - b.px) * alpha
        const z = b.pz + (b.z - b.pz) * alpha
        const charging = b.action === 'barrage' && !b.fired ? Math.min(1, b.at / ATTACKS.barrage.charge) : 0
        const hot = b.phase >= 3 ? 1 : 0
        P(x, heightAt(x, z) + 3.4, z, 2.6 + charging * 2.2 + Math.sin(t * 6) * 0.3, 0.8 + hot * 0.2, 0.45 - hot * 0.15, 1, 0.8)
      }
      // peti: pilar cahaya sewarna jenisnya (Boss Chest paling tinggi), kilau saat dibuka
      for (const c of run.chests) {
        if (!c.active) continue
        const rgb = CHEST_RGB[c.type]
        const boss = c.type === 'boss'
        if (c.state === 'closed') {
          const n = boss ? 14 : 8
          for (let i = 0; i < n; i++) {
            const k = (t * 0.6 + i / n) % 1
            P(c.x + Math.sin(i * 2.3) * 0.5, heightAt(c.x, c.z) + k * (boss ? 5 : 3), c.z + Math.cos(i * 2.3) * 0.3, 0.5 * (1 - k) + 0.15, rgb.r, rgb.g, rgb.b, 1 - k)
          }
        } else if (c.state === 'opening') {
          const k = Math.min(1, c.t / CHEST.opening)
          P(c.x, heightAt(c.x, c.z) + 1.2, c.z, 1 + k * 5, rgb.r, rgb.g, rgb.b, 0.4 + k * 0.6)
        }
      }
      // aura boost aktif & kutukan di sekitar Nyx / monster
      const p = run.player
      const aura = (color, phase) => {
        for (let i = 0; i < 6; i++) {
          const a = t * 3 + (i / 6) * PI * 2 + phase
          P(p.x + Math.cos(a) * 0.9, heightAt(p.x, p.z) + 0.5 + Math.sin(a * 2) * 0.25, p.z + Math.sin(a) * 0.6, 0.28, color[0], color[1], color[2], 0.9)
        }
      }
      if (run.buffs.might > 0 || run.buffs.fury > 0) aura([1, 0.6, 0.25], 0)
      if (run.buffs.haste > 0) aura([0.3, 1, 0.6], 0.5)
      if (run.curse > 0) {
        let n = 0
        for (const e of run.enemies) {
          if (!e.alive || n >= 60) continue
          P(e.x, heightAt(e.x, e.z) + 1.7, e.z, 0.3, 1, 0.2, 0.35, 0.9)
          n++
        }
      }

      // ---------- telegraf
      let bi = 0
      for (let i = 0; i < run.hazards.length; i++) {
        const h = run.hazards[i]
        const view = circles[i]
        view.mesh.visible = h.alive && h.kind !== 'beam'
        if (h.alive && h.kind === 'beam' && bi < beams.length) {
          const bm = beams[bi++]
          bm.mesh.visible = true
          bm.mesh.position.set(h.x, heightAt(h.x, h.z) + 0.06, h.z)
          bm.mesh.rotation.y = -Math.atan2(h.dz, h.dx)
          bm.mesh.scale.set(h.len, 1, h.w)
          bm.mat.uniforms.uProgress.value = Math.min(1, h.t / h.warn)
          bm.mat.uniforms.uFired.value = h.fired ? Math.max(0, 1 - (h.t - h.warn - h.active) / 0.3) : 0
          bm.mat.uniforms.uTime.value = t
        }
        if (!view.mesh.visible) continue
        view.mesh.position.set(h.x, heightAt(h.x, h.z) + 0.05 + i * 0.002, h.z)
        view.mesh.scale.setScalar(h.r)
        const u = view.mat.uniforms
        u.uColor.value.copy(h.kind === 'mark' ? SUMMON : DANGER)
        u.uProgress.value = Math.min(1, h.t / h.warn)
        u.uFired.value = h.fired ? Math.max(0, 1 - (h.t - h.warn) / 0.3) : 0
        u.uTime.value = t
      }
      for (let i = bi; i < beams.length; i++) beams[i].mesh.visible = false

      // ---------- Gravity Collapse
      const g = run.gc
      gcArea.visible = g.active
      if (g.active) {
        const k = Math.min(1, g.t / GC.pull)
        gcArea.position.set(g.x, heightAt(g.x, g.z) + 0.07, g.z)
        gcArea.scale.setScalar(g.radius * 1.3 * (1 - k * 0.25))
        gcMat.uniforms.uProgress.value = 1 - k
        gcMat.uniforms.uTime.value = t
        const gy = heightAt(g.x, g.z)
        for (let i = 0; i < 40; i++) {
          const f = (t * 1.6 + i / 40) % 1
          const a = i * 2.39 + t * 4
          const r = g.radius * 1.3 * (1 - f)
          P(g.x + Math.cos(a) * r, gy + 0.4 + f * 0.6, g.z + Math.sin(a) * r * 0.9, 0.3 + f * 0.25, 0.75, 0.5, 1, f)
        }
      }

      // ---------- Black Hole
      const u = run.ult
      let ultPower = 0
      core.visible = disc.visible = ultArea.visible = horizon.visible = u.active
      for (const ringPart of accretion) ringPart.mesh.visible = u.active
      if (u.active) {
        const uy = heightAt(u.x, u.z) + 1.7
        let size = 0
        let discA = 0
        if (u.phase === 'gather') {
          const k = u.t / ULT.gather
          size = k * 0.9
          discA = k * 0.6
          ultPower = k
          for (let i = 0; i < 70; i++) {
            const f = (i / 70 + k) % 1
            const a = i * 2.39
            const r = (1 - k) * 9 * (0.4 + f * 0.6)
            P(u.x + Math.cos(a) * r, uy + Math.sin(a * 3) * (1 - k) * 2, u.z + Math.sin(a) * r, 0.45, 0.85, 0.65, 1, 0.4 + k * 0.6)
          }
        } else if (u.phase === 'pull') {
          size = 1.1 + Math.sin(t * 9) * 0.06
          discA = 1
          ultPower = 1
          for (let i = 0; i < 110; i++) {
            const f = (t * 0.9 + i / 110) % 1
            const a = i * 2.39 + t * 3.5 + f * 4
            const r = u.radius * (1 - f)
            P(u.x + Math.cos(a) * r, uy - 1.2 + f * 1.3, u.z + Math.sin(a) * r, 0.25 + f * 0.35, 0.7, 0.45, 1, f)
          }
        } else {
          const k = u.t / ULT.boom
          size = 1.1 * (1 - k)
          discA = 1 - k
          ultPower = 1 - k
        }
        core.position.set(u.x, uy, u.z)
        core.scale.setScalar(Math.max(0.001, size))
        horizon.position.copy(core.position)
        horizon.scale.setScalar(Math.max(0.001, size * (1.12 + Math.sin(t * 14) * 0.03)))
        horizonMat.opacity = discA * 0.85
        accretion.forEach((part, i) => {
          part.mesh.position.copy(core.position)
          part.mesh.rotation.set(-1.15 + i * 0.22 + Math.sin(t * 1.3 + i) * 0.12, Math.sin(t * 0.9 + i * 2) * 0.2, t * (3.4 - i * 0.8) * (i % 2 ? -1 : 1))
          part.mesh.scale.setScalar(Math.max(0.001, size * (u.phase === 'boom' ? 1 + (1 - discA) * 3 : 1)))
          part.mat.opacity = discA * 0.8
        })
        disc.position.set(u.x, uy, u.z)
        disc.scale.setScalar(Math.max(0.001, size * 3.4))
        discMat.uniforms.uTime.value = t
        discMat.uniforms.uAlpha.value = discA
        ultArea.position.set(u.x, heightAt(u.x, u.z) + 0.06, u.z)
        ultArea.scale.setScalar(u.radius)
        ultMat.uniforms.uProgress.value = u.phase === 'pull' ? 1 - u.t / u.pullTime : u.phase === 'gather' ? u.t / ULT.gather : 0
        ultMat.uniforms.uTime.value = t
      }

      // jiwa musuh
      for (const s of souls) {
        if (s.life <= 0) continue
        s.life -= dt
        s.y += dt * 2.4
        const a = Math.max(0, s.life) / 0.8
        P(s.x + Math.sin(s.y * 5) * 0.18, s.y, s.z, 0.28 + a * 0.3, 0.8, 0.55, 1, a)
      }

      // inti sinar boss selama aktif
      let ray = null
      for (const h of run.hazards) if (h.alive && h.kind === 'beam' && h.fired && h.t <= h.warn + h.active) ray = h
      rays.forEach((mesh, i) => {
        mesh.visible = Boolean(ray)
        if (!ray) return
        const w = ray.w * (i ? 0.42 : 0.15) * (0.9 + Math.sin(t * 40 + i) * 0.12)
        mesh.position.set(ray.x, heightAt(ray.x, ray.z) + 1.5, ray.z)
        mesh.rotation.y = -Math.atan2(ray.dz, ray.dx)
        mesh.scale.set(ray.len, w, w)
      })

      dyn.end()
      sparks.update(dt)
      for (const p of pillars) {
        if (p.life <= 0) continue
        p.life -= dt
        const k = 1 - Math.max(0, p.life) / p.dur
        const r = p.r * (0.35 + Math.min(1, k * 3) * 0.65) * (1 - k * 0.55)
        p.mesh.scale.set(r, p.h * Math.min(1, k * 4), r)
        p.mat.opacity = (1 - k) * 0.55
        if (p.life <= 0) p.mesh.visible = false
      }
      if (debrisAlive > 0) {
        debrisAlive -= dt
        for (let i = 0; i < DEBRIS; i++) {
          const d = debrisState[i]
          if (d.life > 0) {
            d.life -= dt
            d.vy -= 18 * dt
            d.x += d.vx * dt
            d.y = Math.max(heightAt(d.x, d.z) + 0.08, d.y + d.vy * dt)
            d.z += d.vz * dt
          }
          dummy.position.set(d.x, d.y, d.z)
          dummy.rotation.set(d.life * d.spin, d.life * d.spin * 0.7, 0)
          dummy.scale.setScalar(d.life > 0 ? Math.min(1, d.life * 2.5) : 0)
          dummy.updateMatrix()
          debrisMesh.setMatrixAt(i, dummy.matrix)
        }
        debrisMesh.instanceMatrix.needsUpdate = true
      }
      for (const r of rings) {
        if (r.life <= 0) continue
        r.life -= dt
        const k = 1 - Math.max(0, r.life) / r.dur
        const s = r.from + (r.to - r.from) * (1 - (1 - k) * (1 - k))
        r.mesh.scale.set(s, 1, s)
        r.mat.opacity = (1 - k) * 0.9
        if (r.life <= 0) r.mesh.visible = false
      }
      return ultPower
    },
    dispose() {
      debrisMesh.dispose()
      for (const thing of trash) thing.dispose()
    },
  }
}
