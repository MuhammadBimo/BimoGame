// Peti VOIDBOUND sebagai model 3D: badan + tutup berengsel, beda bentuk tiap jenis (kayu-besi, kristal biru,
// terkutuk berantai & bermata, peti boss bermahkota). Menunggu: gelisah dan sesekali mengintip; dibuka:
// bergetar makin kencang, tutup terpental, cahaya menyembur, permata beterbangan.
// Hanya gambar: jarak buka, waktu buka, dan isinya tetap milik sim/chests.js.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { blob, builder, shard, TAU, tube, V } from './kit'
import { characterMaterial, outlineMaterial } from './material'

const LOOKS = {
  common: { wood: [0x3d2215, 0x8a5a34], metal: [0x565268, 0xd2cce6], gem: 0xcfc8ea, scale: 1 },
  rare: { wood: [0x0f2350, 0x2f6cc4], metal: [0x6f96c8, 0xeaf6ff], gem: 0x58c8ff, scale: 1.08 },
  cursed: { wood: [0x16040d, 0x531326], metal: [0x1d141d, 0x6a4656], gem: 0xff3d63, scale: 1.1 },
  boss: { wood: [0x2c0f46, 0x78309f], metal: [0x9a6f1e, 0xffe69a], gem: 0xffb648, scale: 1.32 },
}
const HINGE_Y = 0.76
const HINGE_Z = -0.475

// RoundedBoxGeometry tidak berindeks; builder menggabungkan geometri berindeks
function box(w, h, d, r = 0.05) {
  const g = new RoundedBoxGeometry(w, h, d, 2, r)
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
  return g
}
// setengah silinder rebah sepanjang sumbu X, cembung ke atas
const dome = (radius, length, open) => new THREE.CylinderGeometry(radius, radius, length, 20, 1, open, 0, Math.PI).rotateZ(Math.PI / 2)

function chestParts(type) {
  const look = LOOKS[type]
  const wood = { color: look.wood[0], color2: look.wood[1], gloss: 0.35 }
  const metal = { color: look.metal[0], color2: look.metal[1], metal: 0.82, gloss: 0.9 }
  const gem = { color: look.gem, glow: 0.9, gloss: 1 }

  const base = builder()
  base.add(box(1.4, 0.62, 0.92, 0.07), { at: [0, 0.45, 0], ...wood })
  // alur papan
  for (const y of [0.33, 0.55]) base.add(box(1.415, 0.022, 0.935, 0.008), { at: [0, y, 0], color: 0x0a0410 })
  base.add(box(1.5, 0.12, 1.02, 0.04), { at: [0, 0.72, 0], ...metal })
  base.add(box(1.48, 0.1, 1.0, 0.04), { at: [0, 0.18, 0], ...metal })
  for (const x of [-0.5, 0.5]) base.add(box(0.14, 0.62, 0.97, 0.03), { at: [x, 0.45, 0], ...metal })
  for (const x of [-0.7, 0.7]) {
    for (const z of [-0.46, 0.46]) {
      base.add(box(0.14, 0.7, 0.14, 0.05), { at: [x, 0.45, z], ...metal })
      base.add(blob(0.13, 10, 7, () => 1, [1, 0.75, 1]), { at: [x, 0.08, z], ...metal })
    }
    // gagang samping
    base.add(tube([V(x * 1.02, 0.55, -0.16), V(x * 1.2, 0.4, -0.1), V(x * 1.2, 0.4, 0.1), V(x * 1.02, 0.55, 0.16)], () => 0.03, 10, 6), metal)
  }
  for (const x of [-0.5, 0.5]) for (const y of [0.3, 0.6]) base.add(blob(0.04, 8, 6), { at: [x, y, 0.5], ...metal })
  // isi menyala (terlihat saat tutup terbuka)
  base.add(box(1.24, 0.04, 0.76, 0.015), { at: [0, 0.775, 0], color: look.gem, color2: 0xffffff, glow: 1 })
  // pelat kunci
  base.add(box(0.28, 0.3, 0.08, 0.03), { at: [0, 0.57, 0.49], ...metal })
  base.add(shard(0.075, 0.1, 0.1, 6), { at: [0, 0.57, 0.545], ...gem })

  // tutup: titik asal di engsel belakang
  const lid = builder()
  const Z = -HINGE_Z
  const squash = [1, 0.74, 1]
  lid.add(dome(0.485, 1.42, false), { at: [0, 0.03, Z], scale: squash, ...wood })
  lid.add(box(1.46, 0.08, 0.98, 0.03), { at: [0, 0.02, Z], ...metal })
  for (const x of [-0.5, 0.5]) lid.add(dome(0.515, 0.14, false), { at: [x, 0.03, Z], scale: squash, ...metal })
  for (const x of [-0.69, 0.69]) lid.add(dome(0.505, 0.09, false), { at: [x, 0.03, Z], scale: squash, ...metal })
  lid.add(box(0.2, 0.2, 0.08, 0.03), { at: [0, 0.07, Z + 0.49], ...metal })
  lid.add(shard(0.1, 0.13, 0.09, 6), { at: [0, 0.4, Z + 0.12], rot: [0.35, 0, 0], ...gem })

  if (type === 'rare') {
    for (const [x, h, tilt] of [[-0.26, 0.34, 0.35], [0.26, 0.3, -0.4], [0, 0.42, 0]]) lid.add(shard(0.085, h, 0.06, 5), { at: [x, 0.38, Z - 0.1], rot: [-0.25, 0, tilt], color: 0x1d6fd0, color2: 0xcdf2ff, glow: 0.7, gloss: 1 })
  } else if (type === 'cursed') {
    for (const x of [-0.5, 0, 0.5]) {
      for (const [a, len] of [[-0.55, 0.24], [0.1, 0.3], [0.75, 0.22]]) lid.add(shard(0.065, len, 0.04, 4), { at: [x, 0.03 + Math.cos(a) * 0.37, Z + Math.sin(a) * 0.5], rot: [a, 0, 0], color: 0x2a1520, color2: 0xc88a9a, metal: 0.7, gloss: 0.9 })
    }
    // rantai menyilang di depan
    const links = 9
    for (const side of [-1, 1]) {
      for (let i = 0; i < links; i++) {
        const k = i / (links - 1)
        base.add(new THREE.TorusGeometry(0.062, 0.017, 6, 10), { at: [side * (k * 1.2 - 0.6), 0.24 + k * 0.42, 0.52], rot: [0, i % 2 ? 1.1 : 0, side * 0.6], color: 0x2c2430, color2: 0x8c7b8c, metal: 0.85, gloss: 0.8 })
      }
    }
    // mata terkutuk
    base.add(blob(0.115, 14, 10, () => 1, [1.25, 0.75, 0.5]), { at: [0, 0.42, 0.545], color: 0xff2a55, color2: 0xffb0c0, glow: 1 })
    base.add(blob(0.05, 10, 8, () => 1, [0.35, 1.1, 0.5]), { at: [0, 0.42, 0.6], color: 0x12000a })
  } else if (type === 'boss') {
    for (const [x, h] of [[-0.48, 0.26], [-0.24, 0.36], [0, 0.5], [0.24, 0.36], [0.48, 0.26]]) {
      lid.add(shard(0.07, h, 0.05, 4), { at: [x, 0.42, Z - 0.05], rot: [0, 0, -x * 0.5], ...metal })
      lid.add(blob(0.035, 8, 6), { at: [x * (1 + h * 0.12), 0.42 + h, Z - 0.05], ...gem })
    }
    for (const side of [-1, 1]) {
      base.add(tube([V(side * 0.68, 0.7, 0.4), V(side * 1.02, 0.78, 0.3), V(side * 1.08, 1.08, 0.2), V(side * 0.94, 1.26, 0.18)], (t) => 0.095 * (1 - t) + 0.008, 14, 8), metal)
      base.add(shard(0.07, 0.1, 0.1, 6), { at: [side * 0.32, 0.43, 0.51], ...gem })
    }
  }
  return { base: base.build(), lid: lid.build(), look }
}

// pilar cahaya yang memudar ke atas
function beamGeometry() {
  const g = new THREE.CylinderGeometry(0.95, 0.45, 3.6, 20, 1, true).translate(0, 1.8, 0)
  const pos = g.attributes.position
  const fade = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) fade.fill(pos.getY(i) < 1 ? 1 : 0, i * 3, i * 3 + 3)
  g.setAttribute('color', new THREE.BufferAttribute(fade, 3))
  return g
}

const LOOT = 12
const back = (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2) // melewati sedikit lalu kembali

export function createChest(type, { outline = true, shared = {} } = {}) {
  const { base, lid, look } = chestParts(type)
  const material = characterMaterial({ shared })
  material.uniforms.uWobble.value = 0
  const edge = outline ? outlineMaterial(material, 0.022) : null
  const mesh = (parent, geometry) => {
    const m = new THREE.Mesh(geometry, material)
    parent.add(m)
    if (edge) m.add(new THREE.Mesh(geometry, edge))
    return m
  }
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  mesh(body, base)
  const hinge = new THREE.Group()
  hinge.position.set(0, HINGE_Y, HINGE_Z)
  body.add(hinge)
  mesh(hinge, lid)

  const color = new THREE.Color(look.gem)
  const glow = (extra) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, ...extra })
  const beamGeo = beamGeometry()
  const beamMat = glow({ vertexColors: true, side: THREE.DoubleSide })
  const beam = new THREE.Mesh(beamGeo, beamMat)
  beam.position.y = 0.76
  beam.renderOrder = 11
  body.add(beam)
  const ringGeo = new THREE.RingGeometry(1.05, 1.18, 6).rotateX(-Math.PI / 2)
  const ringMat = glow()
  const ring = new THREE.Mesh(ringGeo, ringMat)
  ring.position.y = 0.05
  ring.renderOrder = 3
  root.add(ring)
  const lootGeo = new THREE.OctahedronGeometry(0.085, 0)
  const lootMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(look.gem).lerp(new THREE.Color(0xffffff), 0.35) })
  const loot = new THREE.InstancedMesh(lootGeo, lootMat, LOOT)
  loot.frustumCulled = false
  body.add(loot)
  const dummy = new THREE.Object3D()

  return {
    root,
    /** t = waktu; k = progres membuka (0..1), -1 = masih tertutup */
    update(t, k) {
      const closed = k < 0
      // gelisah: tiap beberapa detik melompat kecil dan mengintip
      const cycle = (t * 0.42 + look.scale * 3) % 1
      const wiggle = closed && cycle < 0.24 ? Math.sin((cycle / 0.24) * Math.PI) : 0
      const charge = closed ? 0 : Math.min(1, k / 0.6)
      const burst = closed ? 0 : Math.max(0, (k - 0.6) / 0.4)
      const rattle = burst > 0 ? 0 : charge
      body.position.set(Math.sin(t * 61) * 0.07 * rattle, wiggle * 0.16 + rattle * 0.14 + Math.sin(burst * Math.PI) * 0.22, 0)
      body.rotation.set(0, -0.3 + Math.sin(t * 0.8) * 0.07, Math.sin(t * 34) * (wiggle * 0.07 + rattle * 0.12))
      const squash = Math.sin(t * 2.2) * 0.015 + wiggle * 0.05
      body.scale.set(look.scale * (1 - squash * 0.5), look.scale * (1 + squash), look.scale * (1 - squash * 0.5))
      hinge.rotation.x = burst > 0 ? -2.05 * back(Math.min(1, burst * 1.4)) : -(wiggle * 0.22 + rattle * rattle * Math.abs(Math.sin(t * 27)) * 0.28)

      beamMat.opacity = burst > 0 ? 0.75 * Math.min(1, burst * 3) : wiggle * 0.18 + rattle * 0.3
      beam.scale.set(0.5 + burst * 0.7, 0.2 + wiggle * 0.15 + rattle * 0.3 + burst * 1.1, 0.4 + burst * 0.6)
      beam.rotation.y = t * 1.4
      ring.rotation.y = t * 0.7
      ring.scale.setScalar(look.scale * (1 + Math.sin(t * 2.6) * 0.05 + charge * 0.25 + burst * 0.9))
      ringMat.opacity = (0.4 + Math.sin(t * 2.6) * 0.15 + charge * 0.4) * (1 - burst)

      loot.visible = burst > 0
      if (burst > 0) {
        for (let i = 0; i < LOOT; i++) {
          const a = (i / LOOT) * TAU + (i % 3) * 0.2
          const reach = 0.5 + (i % 4) * 0.22
          dummy.position.set(Math.cos(a) * reach * burst, 0.8 + Math.sin(burst * Math.PI * 0.85) * (1 + (i % 3) * 0.45), Math.sin(a) * reach * burst)
          dummy.rotation.set(t * 6 + i, t * 8, 0)
          dummy.scale.setScalar(Math.min(1, burst * 4) * (0.7 + (i % 3) * 0.3))
          dummy.updateMatrix()
          loot.setMatrixAt(i, dummy.matrix)
        }
        loot.instanceMatrix.needsUpdate = true
      }
      material.uniforms.uAnim.value.z = charge * 0.8
    },
    dispose() {
      loot.dispose()
      for (const thing of [base, lid, beamGeo, ringGeo, lootGeo, material, edge, beamMat, ringMat, lootMat]) thing?.dispose()
    },
  }
}
