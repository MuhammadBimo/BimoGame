// Kamera isometrik (ortografis, miring 52°) yang mengikuti Nyx dengan smooth damping dan dibatasi tepi pulau.
// Ortografis: garis tegak tetap tegak di seluruh layar (perspektif membuat pilar di tepi "mekar" ~18°).
// Yaw tetap 0, jadi W = ke atas layar, D = ke kanan layar, sesuai arah input.
import * as THREE from 'three'
import { ARENA } from '../sim/arena'

export const CAMERA_PITCH = (52 * Math.PI) / 180 // sudut turun dari horizontal
export const CAMERA_DISTANCE = 60 // jarak posisi kamera ke titik bidik (hanya memengaruhi kabut & klip)
const VIEW_HALF_HEIGHT = 9.6 // setengah tinggi bidang pandang (satuan dunia) di layar landscape
const MIN_HALF_WIDTH = 12 // lebar pandang minimal (setengah), supaya HP portrait tidak terlalu sempit
const EDGE_MARGIN = 4.5 // terlihat bibir tebing dan batu di kedalaman void di luarnya (kesan 2,5D)
const FOLLOW = 5 // makin besar = makin cepat menyusul
const LOOK_AHEAD = 0.22 // detik: kamera sedikit mendahului arah gerak

export function createCamera() {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, CAMERA_DISTANCE * 2.5)
  camera.rotation.set(-CAMERA_PITCH, 0, 0)
  const view = { halfW: 0, halfH: VIEW_HALF_HEIGHT, groundHalfD: 0 }
  const target = { x: 0, z: 0, ready: false }

  function place() {
    camera.position.set(target.x, Math.sin(CAMERA_PITCH) * CAMERA_DISTANCE, target.z + Math.cos(CAMERA_PITCH) * CAMERA_DISTANCE)
  }

  function clampTarget(x, z) {
    const minX = -ARENA.edgeW - EDGE_MARGIN + view.halfW
    const maxX = ARENA.edgeW + EDGE_MARGIN - view.halfW
    const minZ = -ARENA.edgeD - EDGE_MARGIN + view.groundHalfD
    const maxZ = ARENA.edgeD + EDGE_MARGIN - view.groundHalfD
    target.x = minX > maxX ? 0 : Math.min(maxX, Math.max(minX, x))
    target.z = minZ > maxZ ? 0 : Math.min(maxZ, Math.max(minZ, z))
  }

  return {
    camera,
    view,
    resize(width, height) {
      const aspect = width / Math.max(1, height)
      view.halfH = Math.max(VIEW_HALF_HEIGHT, MIN_HALF_WIDTH / aspect)
      view.halfW = view.halfH * aspect
      // bidang pandang miring: setengah tinggi layar menutup halfH / sin(pitch) di tanah
      view.groundHalfD = view.halfH / Math.sin(CAMERA_PITCH)
      camera.left = -view.halfW
      camera.right = view.halfW
      camera.top = view.halfH
      camera.bottom = -view.halfH
      camera.updateProjectionMatrix()
      if (target.ready) place()
    },
    /** Ikuti posisi (x, z) dengan kecepatan (vx, vz). dt = waktu frame (detik). */
    follow(x, z, vx, vz, dt) {
      const wantX = x + vx * LOOK_AHEAD
      const wantZ = z + vz * LOOK_AHEAD
      if (!target.ready) {
        clampTarget(wantX, wantZ)
        target.ready = true
      } else {
        const k = 1 - Math.exp(-FOLLOW * dt)
        clampTarget(target.x + (wantX - target.x) * k, target.z + (wantZ - target.z) * k)
      }
      place()
    },
    /** Bidik langsung (cinematic): tanpa damping. follow() sesudahnya melanjutkan dari posisi ini. */
    focus(x, z) {
      clampTarget(x, z)
      target.ready = true
      place()
    },
    /** Efek sesudah follow: getar (offset dunia) dan zoom (1 = normal). Mengembalikan true bila zoom berubah. */
    effects(shakeX, shakeZ, zoom) {
      camera.position.x += shakeX
      camera.position.z += shakeZ
      if (Math.abs(camera.zoom - zoom) < 1e-4) return false
      camera.zoom = zoom
      camera.updateProjectionMatrix()
      return true
    },
    /** piksel (perangkat) per satuan dunia, untuk ukuran partikel (ikut zoom) */
    pointScale(heightDevicePx) {
      return (heightDevicePx / (view.halfH * 2)) * camera.zoom
    },
    target,
  }
}
