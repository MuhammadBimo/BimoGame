// Material karakter VOIDBOUND. Satu model cahaya buatan sendiri (tidak bergantung lampu scene) supaya semua
// karakter konsisten dan murah di GPU terintegrasi: cahaya kunci bertingkat halus, pantulan langit/tanah,
// kilap, logam, rim violet, pendar, retakan energi, kilat terkena, dan larut saat mati.
//
// Animasi per bagian dikerjakan di vertex shader (atribut `part` + `pivot`), jadi ratusan musuh tetap satu
// draw call per tipe. Per instance: anim = (fase, gerak 0..1, serang 0..1, mati 0..1).
//   part 1-4 kaki   5 rahang   6 pecahan mengorbit   7 ekor/sulur   8 mata   9 cakar/lengan
import * as THREE from 'three'

const ANIMATE = /* glsl */ `
attribute float part;
attribute vec3 pivot;
#ifdef USE_INSTANCING
attribute vec4 anim;
#else
uniform vec4 uAnim;
#endif
uniform float uTime;
uniform float uWobble;

vec3 spinX(vec3 p, float a) { float s = sin(a), c = cos(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
vec3 spinY(vec3 p, float a) { float s = sin(a), c = cos(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }

// mengubah posisi & normal lokal menurut bagian; mengembalikan nilai mati (0..1)
float animate(inout vec3 p, inout vec3 n) {
#ifdef USE_INSTANCING
  vec4 a = anim;
#else
  vec4 a = uAnim;
#endif
  float t = uTime + a.x * 11.0;
  float move = a.y;
  float atk = a.z;
  float die = a.w;
  int id = int(part + 0.5);

  if (id >= 1 && id <= 4) {
    // kaki: diagonal bergantian
    float step = (id == 1 || id == 4) ? 0.0 : 3.14159;
    float swing = sin(t * 13.0 + step) * 0.75 * move;
    vec3 q = spinX(p - pivot, swing - atk * (id <= 2 ? 0.7 : 0.0));
    q.y += max(0.0, cos(t * 13.0 + step)) * 0.16 * move;
    p = q + pivot;
    n = spinX(n, swing);
  } else if (id == 5) {
    float open = atk * 0.75 + (sin(t * 3.0) * 0.5 + 0.5) * 0.08;
    p = spinX(p - pivot, open) + pivot;
    n = spinX(n, open);
  } else if (id == 6) {
    float ang = uTime * 1.9 + a.x * 6.2831;
    vec3 q = p - pivot;
    q = spinY(q, ang * 1.6);
    vec3 c = spinY(pivot, ang);
    c.xz *= 1.0 - atk * 0.45; // merapat saat mengisi tembakan
    c.y += sin(ang * 2.0 + pivot.x * 5.0) * 0.09;
    p = c + q;
    n = spinY(n, ang * 1.6);
  } else if (id == 7) {
    float d = distance(p, pivot);
    p.x += sin(t * (3.0 + move * 4.0) - d * 4.0) * d * (0.18 + move * 0.1);
    p.z += cos(t * 2.3 - d * 3.0) * d * 0.08;
  } else if (id == 9) {
    float reach = -atk * 1.5 + sin(t * 4.0 + pivot.x * 9.0) * 0.18 + sin(t * 9.0) * 0.25 * move;
    p = spinX(p - pivot, reach) + pivot;
    n = spinX(n, reach);
  }

  // napas + goyang kenyal saat bergerak (tidak untuk kaki, agar tetap menapak)
  if (id == 0 || id == 5 || id == 8) {
    float wob = (sin(t * 2.6) * 0.025 + sin(t * 13.0) * 0.045 * move) * uWobble;
    p.y *= 1.0 + wob;
    p.xz *= 1.0 - wob * 0.6;
  }
  // serang: ancang-ancang ke belakang lalu menerjang (hanya gambar; posisi simulasi tidak berubah)
  p.z += atk < 0.7 ? -atk * 0.22 : (atk - 0.7) * 1.1 - 0.15 * (1.0 - atk);
  // mati: bagian-bagian terlempar keluar sambil menyusut
  if (die > 0.0) {
    vec3 away = normalize(pivot + p * 0.4 + vec3(0.001));
    p += away * die * die * 0.9;
    p.y -= die * die * 0.35;
  }
  return die;
}
`

const COMMON_VERTEX = /* glsl */ `
attribute vec3 color;
attribute vec4 surf;
varying vec3 vColor;
varying vec4 vSurf;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec2 vState; // mati, serang
varying vec3 vTint;
${ANIMATE}
#include <fog_pars_vertex>
void main() {
  vec3 p = position;
  vec3 n = normal;
  vLocal = position;
  float die = animate(p, n);
  vTint = vec3(1.0);
#ifdef USE_INSTANCING_COLOR
  vTint = instanceColor;
#endif
#ifdef USE_INSTANCING
  mat4 world = modelMatrix * instanceMatrix;
  vState = vec2(die, anim.z);
#else
  mat4 world = modelMatrix;
  vState = vec2(die, uAnim.z);
#endif
  vColor = color;
  vSurf = surf;
  vNormalW = normalize(mat3(world) * n);
#ifdef OUTLINE
  vec4 wp = world * vec4(p, 1.0);
  // bagian yang menyala penuh (inti, mata) tidak diberi garis tepi
  wp.xyz += vNormalW * OUTLINE * step(surf.z, 0.95);
#else
  vec4 wp = world * vec4(p, 1.0);
#endif
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`

const NOISE = /* glsl */ `
float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`

const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uFlash;
uniform vec3 uFlashColor;
uniform float uCrack;
uniform vec3 uRim;
uniform float uDissolve;
varying vec3 vColor;
varying vec4 vSurf;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec2 vState;
varying vec3 vTint;
#include <fog_pars_fragment>
${NOISE}
void main() {
  float die = max(vState.x, uDissolve);
  float edge = 0.0;
  if (die > 0.0) {
    float d = vnoise(vLocal * 7.0);
    if (d < die * 1.1 - 0.05) discard;
    edge = 1.0 - smoothstep(0.0, 0.16, d - (die * 1.1 - 0.05));
  }
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])); // kamera ortografis
  vec3 L = normalize(vec3(-0.5, 0.72, 0.48));
  float gloss = vSurf.x, metal = vSurf.y, glow = vSurf.z;
  float ndl = dot(N, L);
  float key = smoothstep(-0.12, 0.3, ndl) * 0.62 + max(ndl, 0.0) * 0.38;
  vec3 ambient = mix(vec3(0.30, 0.16, 0.42), vec3(0.62, 0.55, 0.86), N.y * 0.5 + 0.5);
  vec3 albedo = vColor * vTint;
  vec3 col = albedo * (ambient * 0.62 + key * vec3(0.86, 0.8, 0.94)) * (1.0 - metal * 0.35);
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), mix(6.0, 70.0, gloss)) * gloss;
  col += mix(vec3(0.85, 0.8, 1.0), albedo * 3.2 + 0.1, metal) * spec * (0.8 + metal);
  // logam: pita pantulan langit supaya terbaca sebagai metal, bukan cat
  col += albedo * metal * smoothstep(0.55, 0.75, abs(sin(N.y * 4.0 + N.x * 2.0))) * 0.35;
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.6);
  float back = max(dot(N, normalize(vec3(0.75, 0.25, -0.6))), 0.0);
  col += uRim * (fres * 0.85 + back * back * 0.35) * (0.4 + gloss * 0.6);
  if (glow > 0.0) {
    float pulse = 1.0 + sin(uTime * 4.0 + vLocal.y * 6.0) * 0.14 + vState.y * 0.9;
    col = mix(col, albedo * 1.25 * pulse + vec3(0.16) * glow, glow);
  }
  if (vSurf.w > 0.0) {
    // retakan: punggungan noise yang berdenyut dari dalam armor
    float a = abs(vnoise(vLocal * 3.1 + 4.0) - 0.5);
    float b = abs(vnoise(vLocal * 6.7) - 0.5);
    float line = 1.0 - smoothstep(0.0, 0.035 + uCrack * 0.03, min(a, b + 0.02));
    float flow = 0.7 + 0.5 * sin(uTime * 3.0 - vLocal.y * 5.0);
    col += mix(vec3(0.55, 0.12, 1.0), vec3(1.0, 0.25, 0.7), uCrack) * line * flow * vSurf.w * (0.7 + uCrack);
  }
  col += vec3(0.95, 0.55, 1.0) * edge * 2.2;
  col = mix(col, uFlashColor, uFlash);
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}
`

const OUTLINE_FRAGMENT = /* glsl */ `
uniform float uDissolve;
varying vec3 vLocal;
varying vec2 vState;
varying vec3 vTint;
#include <fog_pars_fragment>
${NOISE}
void main() {
  float die = max(vState.x, uDissolve);
  if (die > 0.0 && vnoise(vLocal * 7.0) < die * 1.1 + 0.05) discard;
  gl_FragColor = vec4(vec3(0.09, 0.015, 0.17) + max(vTint - 1.0, 0.0) * 0.45, 1.0);
  #include <fog_fragment>
}
`

const uniforms = (extra = {}) => ({
  ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
  uTime: { value: 0 },
  uAnim: { value: new THREE.Vector4(0, 0, 0, 0) },
  uFlash: { value: 0 },
  uFlashColor: { value: new THREE.Color(1.6, 1.4, 1.8) },
  uCrack: { value: 0 },
  uRim: { value: new THREE.Color(0.62, 0.28, 1.0) },
  uDissolve: { value: 0 },
  uWobble: { value: 1 },
  ...extra,
})

/** Material padat bercahaya sendiri. `shared` = uniform yang dipakai bersama (mis. uTime). */
export function characterMaterial({ shared = {}, side = THREE.FrontSide } = {}) {
  const material = new THREE.ShaderMaterial({ uniforms: { ...uniforms(), ...shared }, vertexShader: COMMON_VERTEX, fragmentShader: FRAGMENT, fog: true, side })
  return material
}

/** Garis tepi gelap (cangkang terbalik) supaya siluet terbaca di lantai arena. */
export function outlineMaterial(source, width = 0.035) {
  return new THREE.ShaderMaterial({
    uniforms: source.uniforms, // ikut animasi & larut yang sama
    defines: { OUTLINE: width.toFixed(4) },
    vertexShader: COMMON_VERTEX,
    fragmentShader: OUTLINE_FRAGMENT,
    fog: true,
    side: THREE.BackSide,
  })
}

const GEL_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uMove;
uniform float uSquash;
uniform vec3 uTrail;
varying vec3 vNormalW;
varying vec3 vLocal;
attribute vec3 color;
varying vec3 vColor;
void main() {
  vec3 p = position;
  vLocal = p;
  vColor = color;
  // rok jelly: ujung bawah tertinggal saat bergerak dan bergelombang pelan
  float low = 1.0 - smoothstep(-0.1, 0.75, p.y);
  float a = atan(p.x, p.z);
  p.xz *= 1.0 + sin(uTime * 2.4 + a * 3.0 + p.y * 5.0) * 0.045 * (0.3 + low) + uSquash * 0.22;
  p.y *= 1.0 - uSquash * 0.2;
  p.y += sin(uTime * 5.0 + a * 7.0) * 0.045 * low;
  p -= uTrail * low * low;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
}
`

const GEL_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uCharge;
uniform float uFlash;
uniform vec3 uFlashColor;
uniform float uOpacity;
uniform float uBase;
uniform float uVein;
uniform float uDissolve;
varying vec3 vNormalW;
varying vec3 vLocal;
varying vec3 vColor;
${NOISE}
void main() {
  if (uDissolve > 0.0 && vnoise(vLocal * 6.0) < uDissolve) discard;
  vec3 N = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 V = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
  float facing = clamp(dot(N, V), 0.0, 1.0);
  float fres = pow(1.0 - facing, 2.0);
  vec3 L = normalize(vec3(-0.5, 0.72, 0.48));
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 70.0) * 0.7 + pow(max(dot(N, normalize(V + vec3(0.7, 0.5, 0.1))), 0.0), 140.0) * 0.55;
  // aliran energi di dalam gel
  float a = atan(vLocal.x, vLocal.z);
  float flow = vnoise(vec3(a * 1.6 + vLocal.y * 2.2, vLocal.y * 3.4 - uTime * 1.1, uTime * 0.25));
  float vein = pow(1.0 - abs(flow - 0.5) * 2.0, 6.0);
  vec3 col = vColor * (0.55 + 0.55 * max(dot(N, L), 0.0));
  col += vec3(0.7, 0.34, 1.0) * fres * 0.82;                      // tepi menyala (tembus cahaya)
  col += vec3(0.95, 0.5, 1.0) * vein * (uVein + uCharge * 0.8);
  col += vec3(1.0, 0.95, 1.0) * spec;
  col = mix(col, uFlashColor, uFlash);
  float alpha = clamp(uBase + fres * 0.42 + spec + vein * 0.2, 0.0, 1.0);
  if (!gl_FrontFacing) { col *= 0.55; alpha = 0.7; }
  gl_FragColor = vec4(col, alpha * uOpacity);
}
`

/** Gel tembus pandang (tubuh Nyx). side: BackSide dulu, lalu FrontSide. */
export function gelMaterial(shared, side) {
  return new THREE.ShaderMaterial({ uniforms: shared, vertexShader: GEL_VERTEX, fragmentShader: GEL_FRAGMENT, transparent: true, depthWrite: false, side })
}

export const gelUniforms = () => ({
  uTime: { value: 0 },
  uMove: { value: 0 },
  uSquash: { value: 0 },
  uTrail: { value: new THREE.Vector3() },
  uCharge: { value: 0 },
  uFlash: { value: 0 },
  uFlashColor: { value: new THREE.Color(1.6, 0.5, 0.7) },
  uOpacity: { value: 1 },
  uBase: { value: 0.93 }, // kepekatan dasar kain
  uVein: { value: 0.16 }, // aliran energi di serat jubah
  uDissolve: { value: 0 },
})
