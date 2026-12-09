// Portal untuk cinematic pembuka: piringan energi tegak di atas titik muncul + cincin rune di tanah.
// Hanya digambar selama state 'intro'. Garis waktu (detik) dipakai juga oleh view untuk kamera & Nyx.
import * as THREE from 'three'
import { heightAt } from '../sim/arena'
import { dynamicPoints } from './points'

export const TIMELINE = { form: 1.1, open: 2.3, emerge: 2.8, land: 4.4, end: 6 }
export const ease = (v) => {
  const k = Math.min(1, Math.max(0, v))
  return k * k * (3 - 2 * k)
}
export const span = (t, a, b) => ease((t - a) / (b - a))
export const PORTAL_HEIGHT = 4.2

const FRAGMENT = `
uniform float uTime; uniform float uOpen; varying vec2 vUv;
void main() {
  vec2 c = vUv - 0.5;
  float r = length(c) * 2.0;
  if (r > 1.0) discard;
  float a = atan(c.y, c.x);
  float swirl = 0.5 + 0.5 * sin(a * 3.0 + r * 11.0 - uTime * 6.0);
  float rim = smoothstep(0.62, 0.9, r) * smoothstep(1.0, 0.9, r);
  float core = (1.0 - smoothstep(0.0, 0.75, r)) * uOpen;
  vec3 col = mix(vec3(0.35, 0.08, 0.75), vec3(0.95, 0.8, 1.0), rim + swirl * 0.35);
  col = mix(col, vec3(0.03, 0.0, 0.08), core * (1.0 - swirl * 0.4));
  float alpha = max(rim, max(core, swirl * smoothstep(1.0, 0.4, r) * 0.6));
  gl_FragColor = vec4(col, alpha);
}`

export function createPortal(scene, spawn) {
  const group = new THREE.Group()
  const y = heightAt(spawn.x, spawn.z)
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpen: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const geometry = new THREE.PlaneGeometry(4.6, 4.6)
  const disc = new THREE.Mesh(geometry, material)
  disc.position.set(spawn.x, y + PORTAL_HEIGHT, spawn.z - 0.3)
  disc.rotation.x = -0.5
  disc.renderOrder = 8
  group.add(disc)
  const motes = dynamicPoints(120)
  group.add(motes.points)
  group.visible = false
  scene.add(group)

  return {
    material: motes.material,
    update(t) {
      group.visible = t >= 0
      if (t < 0) return
      const form = span(t, TIMELINE.form, TIMELINE.open)
      const close = span(t, TIMELINE.land - 0.2, TIMELINE.end - 0.6)
      const size = Math.max(0.001, form * (1 - close))
      disc.scale.set(size, size * 1.15, 1)
      material.uniforms.uTime.value = t
      material.uniforms.uOpen.value = span(t, TIMELINE.open, TIMELINE.emerge)
      motes.begin()
      if (t > TIMELINE.form * 0.5 && close < 1) {
        const gather = span(t, TIMELINE.form * 0.5, TIMELINE.open)
        for (let i = 0; i < 110; i++) {
          const f = (t * 0.8 + i / 110) % 1
          const a = i * 2.39 + t * 2.4
          const r = (1 - f) * (5 - gather * 2.4) * (1 - close * 0.6)
          motes.push(spawn.x + Math.cos(a) * r, y + PORTAL_HEIGHT + Math.sin(a) * r * 0.8, spawn.z - 0.3, 0.2 + f * 0.35, 0.75, 0.5, 1, f * (1 - close))
        }
      }
      motes.end()
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      motes.points.geometry.dispose()
      motes.material.dispose()
    },
  }
}
