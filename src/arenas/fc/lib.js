/* eslint-disable -- kode desain arena asli, dibiarkan apa adanya supaya mudah dibandingkan */
// Dari desain "flippycards-arenas" milik pemilik proyek. Ditambah: opts.lite dan mirror() untuk perangkat lemah.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { mergeGeometries, mergeVertices };

// ---------- seeded random ----------
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeInOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// ---------- value noise ----------
function hash2(x, y, seed) { let h = x * 374761393 + y * 668265263 + seed * 2147483647; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) & 0xffff) / 0xffff; }
export function vnoise(x, y, seed = 0, period = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const w = (a) => (period ? ((a % period) + period) % period : a);
  const a = hash2(w(xi), w(yi), seed), b = hash2(w(xi + 1), w(yi), seed), c = hash2(w(xi), w(yi + 1), seed), d = hash2(w(xi + 1), w(yi + 1), seed);
  const u = smooth(xf), v = smooth(yf);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
export function fbm(x, y, oct = 4, seed = 0, period = 0) {
  let s = 0, a = .5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, seed + i * 17, period ? period * f : 0); n += a; a *= .5; f *= 2; }
  return s / n;
}

// ---------- canvas textures ----------
// di Web Worker tidak ada document: pakai OffscreenCanvas
export function makeCanvas(w, h) { const c = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(w, h); c.width = w; c.height = h; return c; }
export function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true, wrap = true, aniso = 8, mip = true } = {}) {
  const c = makeCanvas(w, h); const g = c.getContext('2d'); draw(g, w, h, c);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.repeat.set(repeat[0], repeat[1]); t.anisotropy = aniso; if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}
// paint per-pixel with a function returning [r,g,b,(a)] 0..255
export function pixelTex(w, h, fn, opts = {}) {
  return canvasTex(w, h, (g) => {
    const img = g.createImageData(w, h); const d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = fn(x / w, y / h, x, y); const i = (y * w + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c.length > 3 ? c[3] : 255;
    }
    g.putImageData(img, 0, 0);
  }, opts);
}
// normal map from height function h(u,v) (tileable if fn is)
export function normalTex(size, hfn, strength = 2, opts = {}) {
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = hfn(x / size, y / size);
  return pixelTex(size, size, (u, v, x, y) => {
    const l = H[y * size + ((x - 1 + size) % size)], r = H[y * size + ((x + 1) % size)];
    const t = H[((y - 1 + size) % size) * size + x], b = H[((y + 1) % size) * size + x];
    let nx = (l - r) * strength * size / 64, ny = (t - b) * strength * size / 64, nz = 1;
    const L = Math.hypot(nx, ny, nz); nx /= L; ny /= L; nz /= L;
    return [(nx * .5 + .5) * 255, (ny * .5 + .5) * 255, (nz * .5 + .5) * 255];
  }, { srgb: false, ...opts });
}
export function hex(c) { const v = new THREE.Color(c); return [v.r * 255, v.g * 255, v.b * 255]; }
function mixc(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
export { mixc };

export function woodTex(light, dark, { size = 256, rings = 9, seed = 3, planks = 0, repeat = [1, 1], knots = true } = {}) {
  const A = hex(light), B = hex(dark);
  return pixelTex(size, size, (u, v) => {
    let pv = v, seam = 1, tone = 0;
    if (planks) { const p = Math.floor(v * planks); pv = v * planks - p; tone = (hash2(p, 3, seed) - .5) * .25; seam = pv < .04 || pv > .96 ? .55 : 1; const off = hash2(p, 9, seed); const ux = (u + off) % 1; if (Math.abs(ux - .5) < .004) seam *= .6; }
    const n = fbm(u * 4, v * 40, 3, seed, 4);
    const g = Math.sin((v * rings + n * 2.2 + fbm(u * 2, v * 3, 2, seed + 5, 2) * 1.5) * Math.PI * 2) * .5 + .5;
    let t = clamp(g * .55 + n * .45 + tone, 0, 1);
    let c = mixc(A, B, t * t);
    return c.map((x) => x * seam);
  }, { repeat });
}
export function stoneTex(base, { size = 256, seed = 7, blocks = [4, 3], mortar = '#5a5550', repeat = [1, 1], jitter = .35, rough = .5 } = {}) {
  const A = hex(base), M = hex(mortar);
  return pixelTex(size, size, (u, v) => {
    const row = Math.floor(v * blocks[1]); const off = row % 2 ? .5 / blocks[0] : 0;
    const bu = (u + off) * blocks[0], bv = v * blocks[1];
    const fu = bu - Math.floor(bu), fv = bv - Math.floor(bv);
    const id = hash2(Math.floor(bu) % blocks[0], row, seed);
    const edge = Math.min(fu, 1 - fu, fv * blocks[0] / blocks[1], (1 - fv) * blocks[0] / blocks[1]);
    const n = fbm(u * 16, v * 16, 4, seed, 16);
    let c = A.map((x) => x * (1 - jitter * .5 + id * jitter) * (.8 + n * .4 * rough * 2));
    if (edge < .025) c = mixc(M, c, edge / .025 * .4);
    return c;
  }, { repeat });
}
export function noiseColorTex(a, b, { size = 256, scale = 8, seed = 1, oct = 5, repeat = [1, 1], contrast = 1 } = {}) {
  const A = hex(a), B = hex(b);
  return pixelTex(size, size, (u, v) => mixc(A, B, clamp((fbm(u * scale, v * scale, oct, seed, scale) - .5) * contrast + .5, 0, 1)), { repeat });
}
export function noiseNormal(size = 256, scale = 8, strength = 2, seed = 2, repeat = [1, 1], oct = 4) {
  return normalTex(size, (u, v) => fbm(u * scale, v * scale, oct, seed, scale), strength, { repeat });
}
export function radialTex(stops, size = 128) {
  return canvasTex(size, size, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, { wrap: false });
}
export const glowTex = () => radialTex([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.55)'], [.6, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
export const shadowTex = () => radialTex([[0, 'rgba(0,0,0,.85)'], [.5, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]);

// ---------- materials ----------
export function std(color, rough = .7, metal = 0, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }); }
export function phys(color, extra = {}) { return new THREE.MeshPhysicalMaterial({ color, ...extra }); }
export function emis(color, intensity = 2, extra = {}) { return new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity, roughness: 1, ...extra }); }
export function basic(color, extra = {}) { return new THREE.MeshBasicMaterial({ color, ...extra }); }
export function glowSprite(tex, color, scale, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.set(scale, scale, 1); return s;
}

// ---------- mesh helpers ----------
export function mesh(geo, mat, x = 0, y = 0, z = 0, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = receive; return m;
}
export function box(w, h, d, mat, x = 0, y = 0, z = 0, o) { return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, o); }
export function cyl(rt, rb, h, seg, mat, x = 0, y = 0, z = 0, o) { return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, o); }
export function shadowsOn(obj, cast = true, receive = true) { obj.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } }); return obj; }
export function contactShadow(tex, w, d, opacity = .5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, color: 0x000000 }));
  m.material.alphaMap = tex; m.material.map = null; m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m;
}
// rounded rect shape
export function roundRectShape(w, h, r) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
export function polyShape(n, r, rot = 0) { const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; const p = [Math.cos(a) * r, Math.sin(a) * r]; i ? s.lineTo(...p) : s.moveTo(...p); } s.closePath(); return s; }
// normalize planar UVs of a ShapeGeometry to 0..1
export function normUV(geo) {
  geo.computeBoundingBox(); const b = geo.boundingBox; const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y));
  uv.needsUpdate = true; return geo;
}
// slab: extruded shape lying flat (top face at y = h)
export function slab(shape, h, mat, { bevel = 0, curveSegments = 24 } = {}) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments });
  g.rotateX(-Math.PI / 2); const m = mesh(g, mat); return m;
}
// tube along points
export function tube(points, r, mat, seg = 32, radial = 8, closed = false) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed);
  return mesh(new THREE.TubeGeometry(c, seg, r, radial, closed), mat);
}
// catenary points between a and b with sag
export function catenary(a, b, sag, n = 16) {
  const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; const p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); } return pts;
}
// instanced from list of matrices
export function instanced(geo, mat, mats, colors, { cast = true, receive = true } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  if (colors) colors.forEach((c, i) => im.setColorAt(i, c instanceof THREE.Color ? c : new THREE.Color(c)));
  im.castShadow = cast; im.receiveShadow = receive; im.instanceMatrix.needsUpdate = true; return im;
}
const _o = new THREE.Object3D();
export function mtx(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz); _o.scale.set(sx, sy, sz); _o.updateMatrix(); return _o.matrix.clone(); }

// displace vertices of a geometry with noise (for rocks, foliage)
export function displace(geo, amt, freq = 1.5, seed = 1, smoothN = false) {
  geo = geo.index ? geo.toNonIndexed() : geo; const p = geo.attributes.position; const v = new THREE.Vector3();
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const k = v.x.toFixed(3) + ',' + v.y.toFixed(3) + ',' + v.z.toFixed(3);
    let d = map.get(k); if (d === undefined) { d = (fbm(v.x * freq + 10, v.y * freq + v.z * freq * .7 + 20, 3, seed) - .5) * 2 * amt; map.set(k, d); }
    const n = v.clone().normalize(); v.addScaledVector(n, d); p.setXYZ(i, v.x, v.y, v.z);
  }
  if (smoothN) { geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); geo = mergeVertices(geo, 1e-3); }
  geo.computeVertexNormals(); return geo;
}

// ---------- sky dome (art-directable) ----------
export function skyDome({ top = '#1a2a6c', mid = '#b06ab3', horizon = '#ffd1a1', bottom = '#2a2035', sunDir = [0, .1, -1], sunColor = '#fff2d0', sunSize = .02, sunGlow = .35, clouds = .4, cloudColor = '#ffffff', cloudShade = '#8a7aa0', stars = 0, radius = 400, horizonY = 0, cloudSpeed = .003 } = {}) {
  const u = {
    top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, horizon: { value: new THREE.Color(horizon) }, bottom: { value: new THREE.Color(bottom) },
    sunDir: { value: new THREE.Vector3(...sunDir).normalize() }, sunColor: { value: new THREE.Color(sunColor) }, sunSize: { value: sunSize }, sunGlow: { value: sunGlow },
    clouds: { value: clouds }, cloudColor: { value: new THREE.Color(cloudColor) }, cloudShade: { value: new THREE.Color(cloudShade) }, stars: { value: stars }, time: { value: 0 }, horizonY: { value: horizonY }, cloudSpeed: { value: cloudSpeed },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform vec3 top,mid,horizon,bottom,sunColor,cloudColor,cloudShade; uniform vec3 sunDir; uniform float sunSize,sunGlow,clouds,stars,time,horizonY,cloudSpeed; varying vec3 vDir;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=.5;} return s; }
    void main(){ vec3 d = normalize(vDir); float y = d.y - horizonY;
      vec3 c = y>0. ? mix(horizon, mid, smoothstep(0.,.22,y)) : mix(horizon, bottom, smoothstep(0.,.12,-y));
      c = y>0. ? mix(c, top, smoothstep(.18,.85,y)) : c;
      float sd = max(dot(d, sunDir),0.);
      c += sunColor * (pow(sd, 8.)*sunGlow + pow(sd,64.)*sunGlow*1.5);
      c = mix(c, sunColor*1.6, smoothstep(1.-sunSize, 1.-sunSize*.6, sd));
      if(clouds>0. && y>0.){ vec2 uv = d.xz/(y+.12)*1.2 + vec2(time*cloudSpeed,0.); float cl = fbm(uv*1.3); cl = smoothstep(.5-clouds*.25,.85,cl)*smoothstep(0.,.12,y)*(1.-smoothstep(.5,.9,y));
        vec3 cc = mix(cloudShade, cloudColor, smoothstep(.4,1.,fbm(uv*1.3+vec2(.15,.1))) ) + sunColor*pow(sd,4.)*.5; c = mix(c, cc, cl*.85); }
      if(stars>0. && y>0.){ vec2 sp = d.xz/(abs(d.y)+.3)*180.; float st = step(.996, h(floor(sp))) * (.5+.5*sin(time*2.+h(floor(sp)+3.)*40.)); c += vec3(st)*stars*smoothstep(.05,.4,y); }
      gl_FragColor = vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), m); s.renderOrder = -10; s.frustumCulled = false;
  s.userData.update = (t) => { u.time.value = t; };
  return s;
}

// layered mountain silhouette ring
export function ridgeRing({ radius = 150, height = 30, color = '#7a6fa0', seed = 1, arc = [0, Math.PI * 2], segs = 160, base = -2, rough = 1, snow = null, fogColor = null }) {
  const pos = [], col = [], idx = []; const c = new THREE.Color(color), sc = snow ? new THREE.Color(snow) : null;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; const a = arc[0] + (arc[1] - arc[0]) * t;
    const hh = height * (0.35 + 0.65 * Math.pow(fbm(t * 6 * rough, seed, 5, seed), 1.6) * 1.6);
    const x = Math.sin(a) * radius, z = -Math.cos(a) * radius;
    pos.push(x, base, z, x, hh, z);
    col.push(c.r, c.g, c.b);
    const tc = sc && hh > height * .6 ? sc : c; col.push(tc.r, tc.g, tc.b);
    if (i < segs) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true }));
  return m;
}

// simple flame sprite material (animated by caller)
export function flame(color = '#ffb347', scale = .35) {
  const tex = radialTex([[0, 'rgba(255,255,230,1)'], [.2, 'rgba(255,210,120,.9)'], [.5, 'rgba(255,120,40,.35)'], [1, 'rgba(255,60,0,0)']]);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  s.scale.set(scale, scale * 1.5, 1); s.userData.base = scale; return s;
}

// text texture helper
export function textTex(w, h, draw) { return canvasTex(w, h, draw, { wrap: false }); }

// ---------- mode ringan (diatur panggung sebelum arena dibangun) ----------
export const opts = { lite: false };
// lantai cermin: Reflector asli (merender scene dua kali) hanya di kualitas penuh
export function mirror(Reflector, geo, o) {
  if (opts.lite) return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: o.color, roughness: .18, metalness: .55 }));
  return new Reflector(geo, { ...o, textureWidth: 384, textureHeight: 384, multisample: 0 });
}
