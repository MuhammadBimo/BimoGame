// Gerak Nyx: akselerasi/deselerasi eksponensial (responsif, tidak licin) dan dash dengan cooldown.
// Murni data; dijalankan oleh loop fixed-step 60 Hz. Tidak membuat objek baru tiap langkah.
import { collide } from './arena'

export const PLAYER = {
  radius: 0.55,
  speed: 7.2, // unit/detik
  accel: 16, // makin besar = makin cepat mencapai kecepatan penuh
  decel: 12, // makin besar = makin cepat berhenti
  dashSpeed: 24,
  dashDuration: 0.17, // detik
  dashCooldown: 1.1,
  dashInvuln: 0.24, // jendela kebal (dipakai mulai tahap 3, saat ada musuh)
  deadzone: 0.08,
}

export function createPlayer(x, z) {
  return {
    x, z,
    px: x, pz: z, // posisi langkah sebelumnya (untuk interpolasi render)
    vx: 0, vz: 0,
    speed: 0,
    dirX: 1, dirZ: 0, // arah hadap terakhir (untuk dash tanpa input)
    dashTime: 0,
    dashCooldown: 0,
    dashDirX: 0, dashDirZ: 0,
    dashCount: 0, // bertambah tiap dash dimulai; renderer memakainya untuk memicu efek
    invuln: 0,
  }
}

/** cmd: { x, z } arah input (panjang 0..1) dan dash (boolean, sekali tekan). speedMul: upgrade/equipment gerak;
 *  cooldownMul: pengurang cooldown dash dari equipment. */
export function stepPlayer(p, cmd, dt, layout, speedMul = 1, cooldownMul = 1) {
  const speed = PLAYER.speed * speedMul
  p.px = p.x
  p.pz = p.z
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt)
  if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt)

  const len = Math.hypot(cmd.x, cmd.z)
  const moving = len > PLAYER.deadzone
  // input analog (joystick) boleh < 1 untuk jalan pelan; diagonal keyboard dibatasi ke 1
  const scale = len > 1 ? 1 / len : 1
  const ix = cmd.x * scale
  const iz = cmd.z * scale
  if (moving) {
    p.dirX = cmd.x / len
    p.dirZ = cmd.z / len
  }

  if (cmd.dash && p.dashCooldown === 0 && p.dashTime === 0) {
    p.dashTime = PLAYER.dashDuration
    p.dashCooldown = PLAYER.dashCooldown * cooldownMul
    p.invuln = PLAYER.dashInvuln
    p.dashDirX = p.dirX
    p.dashDirZ = p.dirZ
    p.dashCount++
  }

  if (p.dashTime > 0) {
    p.dashTime = Math.max(0, p.dashTime - dt)
    p.vx = p.dashDirX * PLAYER.dashSpeed
    p.vz = p.dashDirZ * PLAYER.dashSpeed
    // selesai dash: lanjut dengan kecepatan jalan, bukan berhenti mendadak
    if (p.dashTime === 0) {
      p.vx = p.dashDirX * speed
      p.vz = p.dashDirZ * speed
    }
  } else {
    const k = 1 - Math.exp(-(moving ? PLAYER.accel : PLAYER.decel) * dt)
    p.vx += ((moving ? ix : 0) * speed - p.vx) * k
    p.vz += ((moving ? iz : 0) * speed - p.vz) * k
    if (!moving && Math.abs(p.vx) < 0.02 && Math.abs(p.vz) < 0.02) {
      p.vx = 0
      p.vz = 0
    }
  }

  p.x += p.vx * dt
  p.z += p.vz * dt
  collide(p, PLAYER.radius, layout)
  // kecepatan nyata setelah tabrakan (menabrak dinding = melambat)
  p.speed = Math.hypot(p.x - p.px, p.z - p.pz) / dt
}
