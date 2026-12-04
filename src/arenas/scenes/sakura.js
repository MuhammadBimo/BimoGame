/* eslint-disable -- kode desain arena asli, dibiarkan apa adanya supaya mudah dibandingkan */
// Arena dari desain "flippycards-arenas" (pemilik proyek); impor disesuaikan.
import * as THREE from 'three';
import * as L from '../fc/lib.js';
const { box, cyl, mesh, std, emis, rng, mtx, instanced, canvasTex, pixelTex, fbm, hex, mixc, clamp } = L;

// ---------- curved hip roof (irimoya-style eaves) ----------
export function hipRoof({ hx, hz, rx, rz, y0, rise, lift = .45, thick = .2, rings = 16, perSide = 28, pow = 1.7, droop = 0 }) {
  const ring = (t, dy) => {
    const pts = []; const sx = L.lerp(hx, rx, t), sz = L.lerp(hz, rz, t); const y = y0 + rise * Math.pow(t, pow) + dy;
    const sides = [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]];
    sides.forEach(([a, b]) => {
      for (let i = 0; i <= perSide; i++) {
        const s = i / perSide; const px = L.lerp(a[0], b[0], s) * sx, pz = L.lerp(a[1], b[1], s) * sz;
        const w = Math.pow(Math.abs(s * 2 - 1), 3); const ly = lift * Math.pow(1 - t, 2.2) * w - droop * (1 - w) * Math.pow(1 - t, 2);
        pts.push(new THREE.Vector3(px, y + ly, pz));
      }
    });
    return pts;
  };
  const build = (dy, flip) => {
    const R = []; for (let r = 0; r <= rings; r++) R.push(ring(r / rings, dy));
    const pos = [], uv = [], idx = []; const W = R[0].length;
    R.forEach((pts, r) => { let acc = 0; pts.forEach((p, i) => { if (i) acc += p.distanceTo(pts[i - 1]); pos.push(p.x, p.y, p.z); uv.push(acc / 1.2, r / rings * 4.5); }); });
    for (let r = 0; r < rings; r++) for (let i = 0; i < W - 1; i++) { const a = r * W + i, b = a + 1, c = a + W, d = c + 1; if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return { g, R };
  };
  const top = build(0, false), bot = build(-thick, true);
  // fascia strip
  const e0 = top.R[0], e1 = bot.R[0]; const pos = [], idx = [], uv = [];
  e0.forEach((p, i) => { pos.push(p.x, p.y, p.z, e1[i].x, e1[i].y, e1[i].z); uv.push(i / 8, 0, i / 8, 1); if (i < e0.length - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } });
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx); fg.computeVertexNormals();
  const W = perSide + 1; const hips = [0, W, 2 * W, 3 * W].map((k) => top.R.map((ring) => ring[k]));
  return { top: top.g, bottom: bot.g, fascia: fg, eave: top.R[0], hips };
}

export function tileTex(base, dark) {
  const A = hex(base), B = hex(dark);
  return pixelTex(256, 256, (u, v) => {
    const cu = (u * 8) % 1, cv = (v * 6) % 1; const round = Math.sin(cu * Math.PI); const lap = cv < .12 ? .55 : 1;
    const n = fbm(u * 30, v * 30, 3, 4, 30) * .2;
    return mixc(B, A, clamp(round * .85 * lap + n, 0, 1));
  }, { repeat: [1, 1] });
}

// ---------- sakura tree ----------
export function sakuraTrees(spots, seed = 4, { blossom = ['#ffc6d9', '#ffb0c8', '#ffd9e6', '#f7a1bd'], bark = '#4a3436' } = {}) {
  const grp = new THREE.Group(); const r = rng(seed); const puffMats = [], puffCols = [];
  const barkMat = std(bark, .92); const trunks = [];
  spots.forEach(([x, z, s = 1]) => {
    const h = (2.6 + r() * .8) * s; const lean = (r() - .5) * .5; const base = new THREE.Vector3(x, 0, z);
    const pts = [base.clone(), base.clone().add(new THREE.Vector3(lean * .3, h * .4, (r() - .5) * .3)), base.clone().add(new THREE.Vector3(lean, h, (r() - .5) * .5))];
    const tr = L.tube(pts, .17 * s, barkMat, 12, 7); grp.add(tr);
    const top = pts[2]; const nb = 5 + Math.floor(r() * 3);
    for (let b = 0; b < nb; b++) {
      const a = b / nb * Math.PI * 2 + r(); const len = (1.4 + r() * 1.3) * s; const end = top.clone().add(new THREE.Vector3(Math.cos(a) * len, (.3 + r() * .9) * s, Math.sin(a) * len));
      const mid = top.clone().lerp(end, .5).add(new THREE.Vector3(0, .35 * s, 0)); grp.add(L.tube([top.clone().add(new THREE.Vector3(0, -.3 * s, 0)), mid, end], .08 * s, barkMat, 8, 5));
      // canopy puffs around branch end
      const np = 12 + Math.floor(r() * 6);
      for (let p = 0; p < np; p++) {
        const o = new THREE.Vector3((r() - .5) * 1.7, (r() - .3) * .9, (r() - .5) * 1.7).multiplyScalar(s); const sc = (.32 + r() * .4) * s;
        puffMats.push(mtx(end.x + o.x, end.y + o.y, end.z + o.z, r() * 3, r() * 3, 0, sc, sc * .8, sc)); puffCols.push(new THREE.Color(blossom[Math.floor(r() * blossom.length)]).multiplyScalar(.9 + r() * .2));
      }
    }
    trunks.push(base);
  });
  const puffGeo = L.displace(new THREE.IcosahedronGeometry(1, 3), .28, 2.4, seed, true);
  const puffMat = std('#ffffff', .9, 0, { emissive: '#ff9fbf', emissiveIntensity: .1 });
  grp.add(instanced(puffGeo, puffMat, puffMats, puffCols));
  return grp;
}

// ---------- paper lantern ----------
export function chochinTex(paper = '#fff1dc', band = '#c8283a') {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, band); gr.addColorStop(.14, band); gr.addColorStop(.16, paper); gr.addColorStop(.84, paper); gr.addColorStop(.86, band); gr.addColorStop(1, band);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,60,40,.25)'; g.lineWidth = 2; for (let y = 40; y < h - 36; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    // crest
    g.fillStyle = band; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.ellipse(w / 4 + Math.cos(a) * 16, h / 2 + Math.sin(a) * 16, 13, 9, a, 0, Math.PI * 2); } g.fill();
    g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.ellipse(w * .75 + Math.cos(a) * 16, h / 2 + Math.sin(a) * 16, 13, 9, a, 0, Math.PI * 2); } g.fill();
  }, { wrap: true });
}
export function chochin(tex, scale = 1, glow = 1.6) {
  const g = new THREE.Group(); const prof = []; for (let i = 0; i <= 16; i++) { const t = i / 16; prof.push(new THREE.Vector2(Math.sin(t * Math.PI) * .2 + .06, (t - .5) * .5)); }
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 20), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffb070', emissiveIntensity: glow, roughness: .9, side: THREE.DoubleSide }));
  g.add(body); const cap = std('#1d1416', .5, .2);
  g.add(cyl(.075, .075, .05, 16, cap, 0, .27, 0), cyl(.075, .075, .05, 16, cap, 0, -.27, 0));
  g.scale.setScalar(scale); return g;
}

function stoneLantern(mat, glowMat) {
  const g = new THREE.Group();
  g.add(cyl(.32, .4, .18, 6, mat, 0, .09, 0), cyl(.09, .12, .9, 8, mat, 0, .63, 0), cyl(.3, .22, .14, 6, mat, 0, 1.13, 0));
  g.add(box(.36, .3, .36, mat, 0, 1.35, 0)); const w = box(.22, .18, .4, glowMat, 0, 1.35, 0); w.castShadow = false; g.add(w); g.add(box(.18, .18, .4, glowMat, 0, 1.35, 0).rotateY(Math.PI / 2));
  const roof = cyl(.05, .48, .26, 6, mat, 0, 1.63, 0); g.add(roof); g.add(L.mesh(new THREE.SphereGeometry(.08, 10, 8), mat, 0, 1.8, 0));
  return g;
}

function torii(scale, red, black) {
  const g = new THREE.Group(); const s = scale;
  [-1, 1].forEach((sx) => { g.add(cyl(.26 * s, .3 * s, 5.2 * s, 20, red, sx * 2.3 * s, 2.6 * s, 0)); g.add(cyl(.36 * s, .36 * s, .35 * s, 20, black, sx * 2.3 * s, .17 * s, 0)); });
  g.add(box(5.8 * s, .3 * s, .32 * s, red, 0, 4.15 * s, 0)); // nuki
  g.add(box(.3 * s, .75 * s, .25 * s, red, 0, 4.6 * s, 0)); // gakuzuka
  // kasagi: curved top beam
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20 * 2 - 1; pts.push(new THREE.Vector3(t * 3.7 * s, 5.05 * s + Math.pow(Math.abs(t), 2.4) * .45 * s, 0)); }
  const k1 = L.tube(pts, .21 * s, red, 30, 10); k1.scale.set(1, 1, 1.3); g.add(k1);
  const pts2 = pts.map((p) => p.clone().add(new THREE.Vector3(0, .26 * s, 0)).multiply(new THREE.Vector3(1.04, 1, 1))); const k2 = L.tube(pts2, .2 * s, black, 30, 10); k2.scale.set(1, 1, 1.45); g.add(k2);
  return g;
}

function tableTex() {
  return canvasTex(1024, 1024, (g, W, H) => {
    // washi base
    g.fillStyle = '#f6ead8'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(150,110,80,${Math.random() * .06})`; g.lineWidth = Math.random() * 1.4; const x = Math.random() * W, y = Math.random() * H, a = Math.random() * 6.28, l = 6 + Math.random() * 18; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    const cx = W / 2, cy = H / 2;
    // lavender seigaiha band near rim
    g.save(); g.beginPath(); g.arc(cx, cy, 512, 0, Math.PI * 2); g.arc(cx, cy, 430, 0, Math.PI * 2, true); g.clip();
    g.fillStyle = '#d9cdea'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.2;
    for (let y = 0; y < H + 30; y += 18) for (let x = (y / 18) % 2 ? 0 : 20; x < W + 40; x += 40) for (let k = 1; k < 4; k++) { g.beginPath(); g.arc(x, y, k * 6.5, Math.PI, 0); g.stroke(); }
    g.restore();
    g.strokeStyle = '#b8954f'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 430, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, 420, 0, Math.PI * 2); g.stroke();
    // seat zones
    for (let i = 0; i < 4; i++) { g.save(); g.translate(cx, cy); g.rotate(i * Math.PI / 2); g.beginPath(); g.arc(0, 0, 410, Math.PI / 2 - .5, Math.PI / 2 + .5); g.arc(0, 0, 300, Math.PI / 2 + .5, Math.PI / 2 - .5, true); g.closePath(); g.fillStyle = 'rgba(255,170,196,.26)'; g.fill(); g.strokeStyle = 'rgba(184,149,79,.6)'; g.lineWidth = 2; g.stroke(); g.restore(); }
    // sakura crest at center
    g.save(); g.translate(cx, cy); g.strokeStyle = 'rgba(184,149,79,.55)'; g.lineWidth = 3;
    for (let i = 0; i < 5; i++) { g.save(); g.rotate(i / 5 * Math.PI * 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-110, -60, -90, -200, -14, -215); g.lineTo(0, -195); g.lineTo(14, -215); g.bezierCurveTo(90, -200, 110, -60, 0, 0); g.stroke(); g.restore(); }
    g.beginPath(); g.arc(0, 0, 255, 0, Math.PI * 2); g.setLineDash([4, 10]); g.stroke(); g.restore();
  }, { wrap: false });
}

function byobuTex() {
  return canvasTex(1024, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#e2bd6a'); gr.addColorStop(.5, '#f3d991'); gr.addColorStop(1, '#c99b45'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // gold leaf squares
    g.strokeStyle = 'rgba(150,100,30,.18)'; for (let x = 0; x < W; x += 48) for (let y = 0; y < H; y += 48) g.strokeRect(x + (y / 48 % 2) * 12, y, 48, 48);
    // mist clouds lavender
    g.fillStyle = 'rgba(214,196,236,.85)'; [[120, 120, 260], [700, 90, 300], [420, 400, 340]].forEach(([x, y, w]) => { g.beginPath(); g.ellipse(x, y, w / 2, 28, 0, 0, 7); g.ellipse(x + w * .3, y - 22, w / 3, 24, 0, 0, 7); g.fill(); });
    // branch
    g.strokeStyle = '#3b2a2a'; g.lineCap = 'round'; const br = (x, y, a, l, w, d) => { if (d > 5 || l < 8) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      if (d > 2) for (let i = 0; i < 4; i++) { g.fillStyle = ['#f7a1bd', '#ffd1df', '#ffffff'][i % 3]; g.beginPath(); g.arc(x2 + (Math.random() - .5) * 30, y2 + (Math.random() - .5) * 30, 7 + Math.random() * 6, 0, 7); g.fill(); }
      br(x2, y2, a - .4 - Math.random() * .3, l * .72, w * .7, d + 1); br(x2, y2, a + .35 + Math.random() * .3, l * .68, w * .7, d + 1); };
    br(40, H - 20, -.55, 150, 18, 0); br(W - 30, 30, 2.6, 140, 14, 1);
  }, { wrap: false });
}

function gravelTex() {
  return pixelTex(256, 256, (u, v) => {
    const rake = Math.sin(v * Math.PI * 2 * 16) * .5 + .5; const n = fbm(u * 64, v * 64, 2, 9, 64);
    const c = .72 + rake * .08 + (n - .5) * .3; return [c * 228, c * 214, c * 206];
  }, { repeat: [40, 40] });
}

export default function sakura({ scene }) {
  const T = new THREE.Group(); scene.add(T);
  const r = rng(11);
  // atmosphere
  scene.fog = new THREE.Fog('#e9c6cf', 30, 190);
  const sky = L.skyDome({ top: '#5d5a9e', mid: '#b493c4', horizon: '#ffd4bf', bottom: '#d9b3bd', sunDir: [.55, .16, -1], sunColor: '#ffcf9a', sunGlow: .55, sunSize: .012, clouds: .55, cloudColor: '#ffe6e9', cloudShade: '#a48bb8' });
  scene.add(sky);
  scene.add(L.ridgeRing({ radius: 210, height: 46, color: '#9d8cbc', seed: 3, snow: '#efe4f2', rough: 1.2 }));
  scene.add(L.ridgeRing({ radius: 150, height: 22, color: '#b4a0c4', seed: 8, rough: 2 }));
  scene.add(L.ridgeRing({ radius: 95, height: 9, color: '#a993b3', seed: 13, rough: 3, arc: [-1.9, 1.9] }));

  // light
  scene.add(new THREE.HemisphereLight('#c9b8ec', '#8c6658', 1.05));
  const sun = new THREE.DirectionalLight('#ffd2a6', 2.4); sun.position.set(14, 11, -16); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun);

  // materials
  const vermilion = std('#c2362f', .55, 0, { envMapIntensity: .8 });
  const lacquer = std('#14100f', .22, 0);
  const redLacquer = std('#a3242b', .28, 0);
  const gold = std('#d9ad55', .32, 1);
  const stone = std('#a69c95', .9, 0, { map: L.stoneTex('#b5aba4', { blocks: [3, 4], mortar: '#6d625d', seed: 2 }) });
  const stoneLight = std('#c8beb6', .85, 0, { map: L.noiseColorTex('#cfc6bd', '#a49a93', { scale: 6 }) });
  const hinoki = std('#e9cfa6', .6, 0, { map: L.woodTex('#f0d7ae', '#c79e6c', { planks: 8, rings: 5 }) });
  hinoki.map.repeat.set(3, 3);
  const darkWood = std('#5b3b2c', .7, 0, { map: L.woodTex('#6e4733', '#3d2519', { rings: 12 }) });
  const tiles = std('#7d7a98', .55, .2, { map: tileTex('#8a86a8', '#34324a') });
  const plaster = std('#f4ede2', .9);

  // ground
  const ground = L.mesh(new THREE.PlaneGeometry(240, 240), std('#efe4dc', .95, 0, { map: gravelTex() }), 0, 0, 0, { cast: false }); ground.rotation.x = -Math.PI / 2; T.add(ground);
  const moss = L.mesh(new THREE.CircleGeometry(120, 64, 0, Math.PI * 2), std('#7c8a5c', 1), 0, -.02, 0, { cast: false }); moss.rotation.x = -Math.PI / 2; moss.scale.set(1, 1, 1); T.add(moss);
  ground.position.y = .005; ground.scale.set(.14, .14, 1); ground.material.map.repeat.set(6, 6); // courtyard of raked gravel
  // stone approach paths
  const slabGeo = new THREE.BoxGeometry(1, .08, 1); const sm = [];
  for (let z = 6.4; z < 15; z += 1.05) sm.push(mtx((r() - .5) * .1, .03, z, 0, (r() - .5) * .06, 0, 2.2, 1, .95));
  for (let z = -5.6; z > -30; z -= 1.05) sm.push(mtx((r() - .5) * .1, .03, z, 0, (r() - .5) * .06, 0, 2.6, 1, .95));
  T.add(instanced(slabGeo, stoneLight, sm));

  // ---------- podium + stage ----------
  const P = 4.7, DY = .9;
  const pod = box(P * 2, DY, P * 2, stone, 0, DY / 2, 0); T.add(pod);
  T.add(box(P * 2 + .3, .12, P * 2 + .3, stoneLight, 0, DY - .02, 0));
  for (let s = 0; s < 5; s++) T.add(box(2.8, DY / 5 * (5 - s), .4, stoneLight, 0, DY / 5 * (5 - s) / 2, P + .2 + s * .4));
  const deck = box(P * 2 - .1, .1, P * 2 - .1, hinoki, 0, DY + .05, 0); T.add(deck);
  const Y = DY + .1; // deck top

  // railing (open at front center)
  const rail = new THREE.Group(); const postGeo = new THREE.BoxGeometry(.1, .62, .1); const postM = [];
  const edge = P - .2;
  const railSeg = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az); const n = Math.max(1, Math.round(len / .95)); for (let i = 0; i <= n; i++) { const t = i / n; postM.push(mtx(L.lerp(ax, bx, t), Y + .31, L.lerp(az, bz, t))); }
    const m = box(len, .07, .09, vermilion, (ax + bx) / 2, Y + .62, (az + bz) / 2); m.rotation.y = -Math.atan2(bz - az, bx - ax); rail.add(m); const m2 = m.clone(); m2.position.y = Y + .25; m2.scale.set(1, .7, .7); rail.add(m2); };
  railSeg(-edge, edge, -1.4, edge); railSeg(1.4, edge, edge, edge); railSeg(edge, edge, edge, -edge); railSeg(edge, -edge, -edge, -edge); railSeg(-edge, -edge, -edge, edge);
  rail.add(instanced(postGeo, vermilion, postM)); T.add(rail);
  [[-edge, edge], [edge, edge], [edge, -edge], [-edge, -edge], [-1.4, edge], [1.4, edge]].forEach(([x, z]) => { const gb = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), gold); gb.position.set(x, Y + .74, z); gb.scale.y = 1.4; gb.castShadow = true; T.add(gb); });

  // ---------- pavilion ----------
  const C = 3.85, colH = 3.9; const colTop = Y + colH;
  const colPos = [[-C, C], [C, C], [C, -C], [-C, -C], [0, -C]];
  colPos.forEach(([x, z]) => {
    T.add(cyl(.17, .19, colH, 20, vermilion, x, Y + colH / 2, z)); T.add(cyl(.27, .3, .22, 12, stoneLight, x, Y + .11, z));
    T.add(cyl(.2, .2, .08, 20, gold, x, Y + .3, z)); T.add(cyl(.2, .2, .08, 20, gold, x, colTop - .45, z));
    // bracket stack (masugumi)
    T.add(box(.48, .16, .48, darkWood, x, colTop + .05, z)); T.add(box(.9, .14, .3, darkWood, x, colTop + .2, z)); T.add(box(.3, .14, .9, darkWood, x, colTop + .2, z));
    T.add(box(.32, .12, .32, gold, x, colTop + .32, z));
  });
  // beams: nuki + head beam
  const beam = (ax, az, bx, bz, y, h, mat) => { const len = Math.hypot(bx - ax, bz - az); const m = box(len + .5, h, .22, mat, (ax + bx) / 2, y, (az + bz) / 2); m.rotation.y = -Math.atan2(bz - az, bx - ax); T.add(m); };
  [[-C, C, C, C], [C, C, C, -C], [C, -C, -C, -C], [-C, -C, -C, C]].forEach(([a, b, c, d]) => { beam(a, b, c, d, colTop - .15, .3, vermilion); beam(a, b, c, d, colTop - .85, .2, vermilion); });
  // gold beam end caps
  colPos.slice(0, 4).forEach(([x, z]) => { T.add(box(.26, .34, .26, gold, x + Math.sign(x) * .38, colTop - .15, z)); T.add(box(.26, .34, .26, gold, x, colTop - .15, z + Math.sign(z) * .38)); });
  // ceiling (coffered) under roof
  const ceil = box(C * 2 + .6, .08, C * 2 + .6, darkWood, 0, colTop + .42, 0); ceil.castShadow = false; T.add(ceil);
  const cofGeo = new THREE.BoxGeometry(.06, .1, C * 2 + .6); const cof = []; for (let i = -6; i <= 6; i++) { cof.push(mtx(i * .62, colTop + .34, 0)); cof.push(mtx(0, colTop + .34, i * .62, 0, Math.PI / 2, 0)); }
  T.add(instanced(cofGeo, std('#8a5a3c', .6), cof, null, { cast: false }));

  // roof
  const roofG = new THREE.Group();
  const roof = hipRoof({ hx: 5.25, hz: 5.25, rx: 2.0, rz: .12, y0: colTop + .45, rise: 3.0, lift: .62, thick: .24, pow: 1.55 });
  roofG.add(L.mesh(roof.top, tiles), L.mesh(roof.bottom, std('#7a4c33', .75, 0, { side: THREE.FrontSide })), L.mesh(roof.fascia, std('#f2ead8', .7)));
  const ridgeY = colTop + .45 + 3.0;
  roofG.add(box(4.3, .32, .34, std('#2c2a38', .5, .2), 0, ridgeY + .1, 0));
  roofG.add(box(4.5, .07, .4, plaster, 0, ridgeY - .06, 0));
  [-1, 1].forEach((s) => { const oni = box(.42, .6, .42, std('#2c2a38', .5, .2), s * 2.2, ridgeY + .25, 0); roofG.add(oni); const fin = new THREE.Mesh(new THREE.ConeGeometry(.12, .55, 12), gold); fin.position.set(s * 2.2, ridgeY + .82, 0); fin.castShadow = true; roofG.add(fin); });
  [-1, 1].forEach((s) => { const sh = new THREE.Shape(); sh.moveTo(-1.6, 0); sh.lineTo(1.6, 0); sh.lineTo(0, 1.25); sh.closePath(); const gm = L.mesh(new THREE.ShapeGeometry(sh), std('#f1e7d6', .8, 0, { side: THREE.DoubleSide })); gm.rotation.y = Math.PI / 2; gm.position.set(s * 1.95, ridgeY - 1.25, 0); roofG.add(gm); const gl = L.mesh(new THREE.ShapeGeometry(sh), gold); gl.scale.set(.15, .15, 1); gl.rotation.y = Math.PI / 2; gl.position.set(s * 1.96, ridgeY - .5, 0); roofG.add(gl); });
  roof.hips.forEach((h) => { const pts = h.map((p) => p.clone().add(new THREE.Vector3(0, .1, 0))); roofG.add(L.tube(pts, .1, std('#2c2a38', .5, .2), 24, 8)); roofG.add(L.tube(pts.map((p) => p.clone().add(new THREE.Vector3(0, -.06, 0))), .12, plaster, 24, 8)); });
  // eave corner bells
  roof.eave.filter((_, i) => i % 29 === 0).forEach((p) => { const b = new THREE.Mesh(new THREE.ConeGeometry(.07, .18, 10), gold); b.position.copy(p).add(new THREE.Vector3(0, -.38, 0)); roofG.add(b); });
  // rafters
  const raft = []; const rGeo = new THREE.BoxGeometry(.07, .07, 1.4);
  for (let i = -16; i <= 16; i++) { const x = i * .31; [[x, C + .7, 0], [x, -C - .7, Math.PI], [C + .7, x, Math.PI / 2], [-C - .7, x, -Math.PI / 2]].forEach(([a, b, ry]) => raft.push(mtx(a, colTop + .4, b, 0, ry, 0))); }
  roofG.add(instanced(rGeo, std('#6a4330', .7), raft, null, { cast: false }));
  roofG.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  T.add(roofG);

  // shimenawa rope across front beam
  const rope = L.tube(L.catenary(new THREE.Vector3(-C, colTop - .32, C + .16), new THREE.Vector3(C, colTop - .32, C + .16), .32, 24), .075, std('#d8c38a', .95), 48, 10); T.add(rope);
  const shideTex = L.canvasTex(64, 128, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(40, 0); g.lineTo(40, 30); g.lineTo(64, 30); g.lineTo(64, 64); g.lineTo(28, 64); g.lineTo(28, 96); g.lineTo(52, 96); g.lineTo(52, 128); g.lineTo(12, 128); g.lineTo(12, 96); g.lineTo(0, 96); g.closePath(); g.fill(); }, { wrap: false });
  const shideMat = new THREE.MeshStandardMaterial({ color: '#fff', alphaMap: shideTex, transparent: true, alphaTest: .5, side: THREE.DoubleSide, roughness: .9 });
  [-2.2, -.75, .75, 2.2].forEach((x) => { const t = (x + C) / (2 * C); const y = colTop - .32 - .32 * 4 * t * (1 - t); const s = L.mesh(new THREE.PlaneGeometry(.13, .27), shideMat, x, y - .2, C + .17); T.add(s); });

  // lanterns under eaves
  const lt = chochinTex(); const lanterns = [];
  const eaveLine = C + .95;
  [[-2.2, eaveLine], [0, eaveLine + .05], [2.2, eaveLine], [eaveLine, 1.8], [eaveLine, -1.8], [-eaveLine, 1.8], [-eaveLine, -1.8], [-2.2, -eaveLine], [2.2, -eaveLine]].forEach(([x, z], i) => {
    const l = chochin(lt, i === 1 ? 1.35 : 1.05); const y = colTop - .35 - (i === 1 ? .2 : 0); l.position.set(x, y, z); T.add(l); lanterns.push(l);
    T.add(L.mesh(new THREE.CylinderGeometry(.008, .008, .6), std('#222'), x, y + .55, z, { cast: false }));
  });
  [[-2.2, eaveLine], [2.2, eaveLine], [0, -eaveLine]].forEach(([x, z]) => { const pl = new THREE.PointLight('#ffb36b', 4, 7, 1.8); pl.position.set(x, colTop - 1.3, z - Math.sign(z) * 1.1); T.add(pl); });

  // hanging andon above table (motivated key light)
  const andon = new THREE.Group(); const aY = colTop - .2;
  const paper = new THREE.MeshStandardMaterial({ color: '#fff4e2', emissive: '#ffcf96', emissiveIntensity: 1.4, roughness: .9, side: THREE.DoubleSide });
  andon.add(box(1.25, .34, 1.25, paper, 0, aY, 0, { cast: false }));
  const frameG = new THREE.BoxGeometry(1.3, .04, .04); [[0, .17, .63], [0, -.17, .63], [0, .17, -.63], [0, -.17, -.63]].forEach(([x, y, z]) => { andon.add(L.mesh(frameG, lacquer, x, aY + y, z)); const m = L.mesh(frameG, lacquer, z, aY + y, x); m.rotation.y = Math.PI / 2; andon.add(m); });
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => andon.add(L.mesh(new THREE.CylinderGeometry(.006, .006, 1.1), std('#111'), a * .6, aY + .72, b * .6, { cast: false })));
  andon.traverse((o) => (o.castShadow = false)); T.add(andon);
  const key = new THREE.SpotLight('#ffe7c9', 6, 9, .8, .6, 1.2); key.position.set(0, aY - .25, .25); key.target.position.set(0, Y, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.002; key.shadow.normalBias = .05; key.shadow.camera.near = .5; key.shadow.radius = 4; T.add(key, key.target);
  const fill = new THREE.PointLight('#ffc9d6', 3, 8, 2); fill.position.set(0, Y + 1.6, 2.6); T.add(fill);

  // byobu folding screen behind north seat
  const bt = byobuTex(); const panels = 6, pw = .62, ph = 1.75; const by = new THREE.Group();
  for (let i = 0; i < panels; i++) {
    const t = bt.clone(); t.needsUpdate = true; t.repeat.set(1 / panels, 1); t.offset.set(i / panels, 0);
    const p = L.mesh(new THREE.BoxGeometry(pw, ph, .03), [lacquer, lacquer, lacquer, lacquer, std('#fff', .45, .3, { map: t }), lacquer]);
    const ang = (i % 2 ? -.35 : .35); const x = (i - (panels - 1) / 2) * pw * Math.cos(.35); p.position.set(x, Y + ph / 2 + .06, (i % 2) * .2); p.rotation.y = ang; by.add(p);
    by.add(box(pw * 1.02, .06, .06, lacquer, x, Y + ph + .08, (i % 2) * .2).rotateY(ang)); by.add(box(pw * 1.02, .06, .06, lacquer, x, Y + .07, (i % 2) * .2).rotateY(ang));
  }
  by.position.set(0, 0, -3.15); T.add(by);

  // ---------- competition table ----------
  const TY = Y + .44; // table top surface
  const tbl = new THREE.Group();
  const oct = L.polyShape(8, 1.66, Math.PI / 8);
  const body = L.slab(oct, .12, lacquer, { bevel: .015 }); body.position.y = TY - .14; tbl.add(body);
  const rimS = L.polyShape(8, 1.69, Math.PI / 8); rimS.holes.push(L.polyShape(8, 1.5, Math.PI / 8));
  const rim = L.slab(rimS, .03, redLacquer, { bevel: .008 }); rim.position.y = TY - .02; tbl.add(rim);
  const fieldGeo = L.normUV(new THREE.ShapeGeometry(L.polyShape(8, 1.51, Math.PI / 8))); fieldGeo.rotateX(-Math.PI / 2);
  const field = L.mesh(fieldGeo, std('#ffffff', .85, 0, { map: tableTex() }), 0, TY + .001, 0, { cast: false }); tbl.add(field);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; const g = box(.14, .05, .14, gold, Math.cos(a) * 1.6, TY + .005, -Math.sin(a) * 1.6); g.rotation.y = a; tbl.add(g); }
  // apron + legs
  const apron = L.slab(L.polyShape(8, 1.45, Math.PI / 8), .12, lacquer); apron.position.y = TY - .26; tbl.add(apron);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; const x = Math.cos(a) * 1.15, z = Math.sin(a) * 1.15; const leg = box(.16, .3, .16, lacquer, x, Y + .15, z); leg.rotation.y = a; tbl.add(leg); tbl.add(box(.22, .04, .22, gold, x, Y + .02, z)); }
  // racks
  [0, 1, 2, 3].forEach((i) => { const a = [0, -Math.PI / 2, Math.PI, Math.PI / 2][i]; const R = 1.3; const len = i ? 1.05 : 1.5; const g = new THREE.Group(); g.add(box(len, .045, .1, hinoki, 0, .022, 0), box(len, .07, .025, darkWood, 0, .035, .05)); g.position.set(Math.sin(a) * (R + .03), TY, Math.cos(a) * (R + .03)); g.rotation.y = a; tbl.add(g); });
  T.add(tbl);
  // cushions + nobori banners
  const silk = [std('#7f2a3e', .6), std('#6a5a9e', .6), std('#7f2a3e', .6), std('#6a5a9e', .6)];
  [0, 1, 2, 3].forEach((i) => {
    const a = [0, -Math.PI / 2, Math.PI, Math.PI / 2][i]; const R = 2.25; const x = Math.sin(a) * R, z = Math.cos(a) * R;
    const cu = L.mesh(new THREE.BoxGeometry(.82, .13, .82, 4, 1, 4), silk[i], x, Y + .065, z); const p = cu.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const yy = p.getY(k); if (yy > 0) p.setY(k, yy + .03 * (1 - Math.abs(p.getX(k)) / .41) * (1 - Math.abs(p.getZ(k)) / .41)); } cu.geometry.computeVertexNormals(); cu.rotation.y = a; T.add(cu);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v]) => { const tas = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), gold); tas.position.set(x + u * .4, Y + .07, z + v * .4); T.add(tas); });
    if (i) {
      const col = ['', '#7C6CFF', '#FF9F1C', '#14C1B5'][i]; const bx = Math.sin(a) * 3.2, bz = Math.cos(a) * 3.2; const side = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(.75);
      const pole = cyl(.03, .03, 2.9, 8, darkWood, bx + side.x, Y + 1.45, bz + side.z); T.add(pole);
      const ft = canvasTex(128, 512, (g) => { g.fillStyle = col; g.fillRect(0, 0, 128, 512); g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(0, 0, 128, 40); for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(64, 90 + k * 68, 22, 0, 7); g.fill(); } g.fillStyle = col; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(64, 90 + k * 68, 10, 0, 7); g.fill(); } }, { wrap: false });
      const flag = L.mesh(new THREE.PlaneGeometry(.42, 1.7, 1, 8), std('#fff', .8, 0, { map: ft, side: THREE.DoubleSide }), bx + side.x - side.clone().normalize().x * .24, Y + 1.95, bz + side.z - side.clone().normalize().z * .24);
      flag.rotation.y = a; T.add(flag);
      T.add(box(.5, .025, .025, darkWood, bx + side.x - side.clone().normalize().x * .24, Y + 2.82, bz + side.z - side.clone().normalize().z * .24).rotateY(a));
    }
  });

  // ---------- surroundings ----------
  const lanternStone = std('#9e958d', .95); const lgMat = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffbe73', emissiveIntensity: 2.2 });
  [[-2.6, 7.2], [2.6, 7.2], [-6.2, 3.2], [6.2, 3.2], [-2.3, -6.6], [2.3, -6.6], [-2.3, -10.4], [2.3, -10.4]].forEach(([x, z]) => { const s = stoneLantern(lanternStone, lgMat); s.position.set(x, 0, z); L.shadowsOn(s); T.add(s); });
  const t1 = torii(1, std('#c63a2e', .5), std('#1b1414', .5)); t1.position.set(0, 0, -13.5); L.shadowsOn(t1); T.add(t1);
  const t2 = torii(.72, std('#c63a2e', .5), std('#1b1414', .5)); t2.position.set(0, 0, -19); L.shadowsOn(t2); T.add(t2);
  const t3 = torii(.6, std('#c63a2e', .5), std('#1b1414', .5)); t3.position.set(0, 0, -23.5); T.add(t3);

  // festival stalls (yatai) along approach beyond torii + lantern strings
  const awnings = ['#c8283a', '#5b4a9e', '#e57aa0', '#c8283a'];
  const stallGlow = [];
  for (let k = 0; k < 8; k++) {
    const side = k % 2 ? 1 : -1; const z = -15.5 - Math.floor(k / 2) * 4.2; const x = side * 4.6; const g = new THREE.Group();
    g.add(box(2.6, 1, 1.4, darkWood, 0, .5, 0)); g.add(box(2.7, .06, 1.5, hinoki, 0, 1.03, 0));
    [[-1.25, -.65], [1.25, -.65], [-1.25, .65], [1.25, .65]].forEach(([a, b]) => g.add(cyl(.04, .04, 2.3, 6, darkWood, a, 1.15, b)));
    const aw = canvasTex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff6ea' : awnings[k % 4]; c.fillRect(i * 32, 0, 32, 64); } }, { wrap: false });
    const roofS = L.mesh(new THREE.PlaneGeometry(3.1, 1.9), std('#fff', .8, 0, { map: aw, side: THREE.DoubleSide }), 0, 2.38, 0); roofS.rotation.x = -Math.PI / 2 + .3 * -side; roofS.rotation.order = 'YXZ'; roofS.rotation.y = Math.PI / 2 * 0; g.add(roofS);
    const noren = L.mesh(new THREE.PlaneGeometry(2.6, .4), std(awnings[(k + 1) % 4], .9, 0, { side: THREE.DoubleSide }), 0, 2.05, .75); g.add(noren);
    const glow = box(2.3, .5, .05, new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffc27a', emissiveIntensity: 1.6 }), 0, 1.4, -.6, { cast: false }); g.add(glow);
    const l = chochin(lt, .8); l.position.set(0, 1.8, .9); g.add(l); stallGlow.push(l);
    g.position.set(x, 0, z); g.rotation.y = side * -Math.PI / 2; L.shadowsOn(g); T.add(g);
  }
  // lantern strings over approach
  const bulbs = []; const bulbCols = [];
  for (let k = 0; k < 6; k++) { const z = -15 - k * 3.4; const pts = L.catenary(new THREE.Vector3(-5, 3.6, z), new THREE.Vector3(5, 3.6, z - 1), .9, 14); T.add(L.tube(pts, .012, std('#222'), 24, 4)); pts.slice(1, -1).forEach((p, i) => { bulbs.push(mtx(p.x, p.y - .16, p.z, 0, 0, 0, .55)); bulbCols.push(new THREE.Color(i % 2 ? '#ffb36b' : '#ff6f8f')); }); }
  const bulbGeo = new THREE.SphereGeometry(.16, 10, 8); bulbGeo.scale(1, 1.25, 1);
  T.add(instanced(bulbGeo, new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffffff', emissiveIntensity: 1.8, roughness: .8 }), bulbs, bulbCols, { cast: false }));

  // pagoda silhouette far back
  const pag = new THREE.Group(); const pm = std('#4a3f5a', .9);
  for (let i = 0; i < 5; i++) { const s = 1 - i * .14; pag.add(box(3.2 * s, 1.6, 3.2 * s, std('#a8383a', .8), 0, i * 2 + .8, 0)); const rf = hipRoof({ hx: 3.0 * s, hz: 3.0 * s, rx: .4, rz: .4, y0: i * 2 + 1.6, rise: .9, lift: .4, thick: .12, rings: 6, perSide: 10 }); pag.add(L.mesh(rf.top, pm), L.mesh(rf.bottom, pm)); }
  pag.add(cyl(.06, .1, 3.5, 8, gold, 0, 11.5, 0)); pag.position.set(-16, 0, -46); pag.scale.setScalar(1.25); T.add(pag);

  // sakura trees
  T.add(L.shadowsOn(sakuraTrees([[-7.6, 2.5, 1.15], [7.8, -.5, 1.2], [-8.5, -5.5, 1], [8.6, -7, 1.05], [-6, -12, .95], [6.2, -12.5, 1], [-9.5, -18, 1.1], [9.4, -19, 1.1], [-12, 6, 1.2], [12.5, 5, 1.1], [-4.8, 11, .9], [6.5, 10.5, 1], [-14, -9, 1.3], [14, -12, 1.2], [-7, -26, 1.2], [7, -27, 1.2], [-18, -24, 1.4], [18, -26, 1.4]], 21)));

  // ground petals
  const pgeo = new THREE.CircleGeometry(.045, 5); pgeo.rotateX(-Math.PI / 2); const pm2 = []; const pc = [];
  for (let i = 0; i < 2600; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 22; const x = Math.cos(a) * d, z = Math.sin(a) * d - 4; const onDeck = Math.abs(x) < P && Math.abs(z) < P; pm2.push(mtx(x, onDeck ? Y + .003 : .012, z, 0, r() * 6, 0, .7 + r() * .7)); pc.push(new THREE.Color(r() > .5 ? '#ffc0d3' : '#ffd9e5')); }
  T.add(instanced(pgeo, std('#fff', .8), pm2, pc, { cast: false }));

  // falling petals
  const NP = 420; const fgeo = new THREE.PlaneGeometry(.06, .045); const fmat = new THREE.MeshStandardMaterial({ color: '#ffc4d6', side: THREE.DoubleSide, roughness: .7, emissive: '#ff8fb0', emissiveIntensity: .15 });
  const fall = new THREE.InstancedMesh(fgeo, fmat, NP); fall.frustumCulled = false; const pst = [];
  for (let i = 0; i < NP; i++) pst.push({ x: (r() - .5) * 30, y: r() * 9, z: (r() - .5) * 30 - 2, s: .5 + r() * .8, sp: .25 + r() * .35, ph: r() * 6, rx: r() * 6, ry: r() * 6 });
  T.add(fall); const o3 = new THREE.Object3D();

  return {
    table: { y: TY, rig: { y: TY + .002, seatR: 1.3, draw: [-.36, .02], discard: [.26, 0], accent: '#ff7aa8', plateY: .7, lean: .38, oppLean: .5 } },
    cam: { az: .3, el: .3, dist: 7.2, lift: .35, tz: -.4, wideDist: 15.5, wideEl: .2, wideLift: 2.1, wideAz: .62, seatDist: 2.6, topDist: 4.2 },
    post: { exposure: 1.02, bloom: .42, bloomThreshold: .9, bloomRadius: .5, vignette: .42, tint: '#fff6f2', lift: '#140a18', sat: 1.04 },
    envFrom: [0, 2.6, 7.5], envIntensity: .8,
    meta: { roofG, Y },
    update(dt, t, cam) {
      sky.userData.update(t);
      for (let i = 0; i < NP; i++) { const p = pst[i]; p.y -= dt * p.sp; p.x += dt * (.35 + Math.sin(t * .7 + p.ph) * .3); p.z += dt * Math.cos(t * .5 + p.ph) * .15; p.rx += dt * 1.6; p.ry += dt * 1.1;
        if (p.y < 0 || p.x > 16) { p.y = 6 + r() * 4; p.x = (r() - .5) * 30 - 6; p.z = (r() - .5) * 30 - 2; }
        o3.position.set(p.x, p.y, p.z); o3.rotation.set(p.rx, p.ry, 0); o3.scale.setScalar(p.s); o3.updateMatrix(); fall.setMatrixAt(i, o3.matrix); }
      fall.instanceMatrix.needsUpdate = true;
      lanterns.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.1 + i) * .03; l.rotation.x = Math.cos(t * .9 + i * 2) * .025; });
      // cutaway roof when camera rises above eaves inside footprint
      const inside = Math.abs(cam.position.x) < 6 && Math.abs(cam.position.z) < 6 && cam.position.y > colTop;
      roofG.visible = !inside; andon.visible = !inside; ceil.visible = !inside;
    },
  };
}
