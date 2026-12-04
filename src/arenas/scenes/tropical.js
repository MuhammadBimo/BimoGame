/* eslint-disable -- kode desain arena asli, dibiarkan apa adanya supaya mudah dibandingkan */
// Arena dari desain "flippycards-arenas" (pemilik proyek); impor disesuaikan.
import * as THREE from 'three';
import * as L from '../fc/lib.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { FONT } from '../fc/shared.js';
const { box, cyl, mesh, std, rng, mtx, instanced, canvasTex, pixelTex, fbm, hex, mixc, clamp } = L;

function thatchTex() {
  return canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = '#a07a45'; g.fillRect(0, 0, W, H);
    for (let row = 0; row < 8; row++) { const y0 = row * 64; for (let i = 0; i < 700; i++) { const x = Math.random() * W; const l = 30 + Math.random() * 40; const c = 120 + Math.random() * 80; g.strokeStyle = `rgba(${c + 40},${c},${c * .55},.7)`; g.lineWidth = 1 + Math.random() * 1.5; g.beginPath(); g.moveTo(x, y0 + Math.random() * 10); g.lineTo(x + (Math.random() - .5) * 6, y0 + l); g.stroke(); }
      g.fillStyle = 'rgba(40,25,10,.35)'; g.fillRect(0, y0 + 58, W, 6); }
  }, { repeat: [6, 3] });
}
function frondTex() {
  return canvasTex(256, 64, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.strokeStyle = '#5a7a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    for (let x = 4; x < W - 4; x += 5) { const len = (1 - x / W) * 26 + 6; const c = 90 + Math.random() * 60; g.strokeStyle = `rgb(${c * .45},${c},${c * .35})`; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x, H / 2); g.lineTo(x + 10, H / 2 - len); g.stroke(); g.beginPath(); g.moveTo(x, H / 2); g.lineTo(x + 10, H / 2 + len); g.stroke(); }
  }, { wrap: false });
}
function matTex() {
  return canvasTex(1024, 1024, (g, W, H) => {
    // woven pandan, teal-dyed
    for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) { const on = ((x / 16) + (y / 16)) % 2; g.fillStyle = on ? '#1f8f8c' : '#26a39d'; g.fillRect(x, y, 16, 16); g.fillStyle = on ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; g.fillRect(x, y + (on ? 0 : 8), 16, 8); }
    const cx = W / 2, cy = H / 2; g.strokeStyle = '#f3e1b6'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 486, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 466, 0, 7); g.stroke();
    // sun motif
    g.save(); g.translate(cx, cy); g.fillStyle = 'rgba(243,225,182,.85)'; for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(-18, 150); g.lineTo(0, 225); g.lineTo(18, 150); g.closePath(); g.fill(); } g.beginPath(); g.arc(0, 0, 130, 0, 7); g.lineWidth = 5; g.strokeStyle = 'rgba(243,225,182,.85)'; g.stroke(); g.restore();
    for (let i = 0; i < 4; i++) { g.save(); g.translate(cx, cy); g.rotate(i * Math.PI / 2); g.strokeStyle = 'rgba(243,225,182,.65)'; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.arc(0, 0, 440, Math.PI / 2 - .5, Math.PI / 2 + .5); g.arc(0, 0, 320, Math.PI / 2 + .5, Math.PI / 2 - .5, true); g.closePath(); g.stroke(); g.restore(); }
  }, { wrap: false });
}
function rattanTex() {
  return canvasTex(256, 256, (g, W, H) => { g.fillStyle = '#c99a5b'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(90,55,20,.55)'; g.lineWidth = 3; for (let i = -W; i < W * 2; i += 14) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke(); g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke(); } }, { repeat: [3, 3] });
}

export function palm(x, z, h, lean, seed, mats) {
  const g = new THREE.Group(); const r = rng(seed); const segs = 14; const dir = new THREE.Vector3(Math.cos(lean[1]), 0, Math.sin(lean[1]));
  const pt = (t) => new THREE.Vector3(0, t * h, 0).addScaledVector(dir, Math.pow(t, 1.8) * lean[0] * h);
  for (let i = 0; i < segs; i++) { const t0 = i / segs, t1 = (i + 1) / segs; const a = pt(t0), b = pt(t1); const rad = .22 * (1 - t0 * .45);
    const c = L.mesh(new THREE.CylinderGeometry(rad * .9, rad, a.distanceTo(b) * 1.02, 10), mats.trunk); c.position.copy(a).lerp(b, .5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(c); }
  const top = pt(1);
  for (let k = 0; k < 11; k++) { const len = 2.4 + r() * 1.2; const fg = new THREE.PlaneGeometry(len, .9, 12, 1); fg.translate(len / 2, 0, 0); const p = fg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) * (1 - x / len * .7)); p.setZ(i, -Math.pow(x / len, 2) * 1.4 * (.8 + r() * .1)); } fg.computeVertexNormals();
    const f = new THREE.Mesh(fg, mats.frond); f.castShadow = true; f.position.copy(top); f.rotation.order = 'YXZ'; f.rotation.y = k / 11 * Math.PI * 2 + r() * .3; f.rotation.x = -Math.PI / 2 + .25; f.rotation.z = 0; const up = (r() - .3) * .5; f.rotateY(up); g.add(f); }
  for (let k = 0; k < 4; k++) { const c = L.mesh(new THREE.SphereGeometry(.13, 10, 8), mats.coco, top.x + Math.cos(k * 1.6) * .18, top.y - .2, top.z + Math.sin(k * 1.6) * .18); g.add(c); }
  g.position.set(x, 0, z); return g;
}

function liteWater() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: '#137f8c', roughness: .25, metalness: .3 }));
  m.material.uniforms = { time: { value: 0 }, size: { value: 3 } };
  return m;
}

export default function tropical({ scene }) {
  const T = new THREE.Group(); scene.add(T); const r = rng(23);
  const sunDir = new THREE.Vector3(.75, .085, -.65).normalize();
  scene.fog = new THREE.Fog('#f3b48a', 60, 320);
  const sky = L.skyDome({ top: '#2f5f9e', mid: '#e7967a', horizon: '#ffd08a', bottom: '#5aa7a8', sunDir: sunDir.toArray(), sunColor: '#ffb35a', sunGlow: .9, sunSize: .02, clouds: .65, cloudColor: '#ffd2b0', cloudShade: '#8a6a9a', horizonY: 0 });
  scene.add(sky);
  scene.add(new THREE.HemisphereLight('#bfe6f0', '#a87a4a', 1.0));
  const sun = new THREE.DirectionalLight('#ffb56a', 3.4); sun.position.copy(sunDir).multiplyScalar(40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; scene.add(sun);

  // water
  const wn = L.noiseNormal(256, 6, 3.5, 31); wn.colorSpace = THREE.NoColorSpace;
  const water = L.opts.lite ? liteWater() : new Water(new THREE.PlaneGeometry(900, 900), { textureWidth: 256, textureHeight: 256, waterNormals: wn, sunDirection: sunDir.clone(), sunColor: '#ffc27a', waterColor: '#0b6f7c', distortionScale: 2.2, fog: true, alpha: 1 });
  water.rotation.x = -Math.PI / 2; water.material.uniforms.size.value = 3; T.add(water);
  // shallow lagoon tint: turquoise disk just below surface seen as lighter area
  const shoal = L.mesh(new THREE.CircleGeometry(26, 48), new THREE.MeshBasicMaterial({ map: L.radialTex([[0, 'rgba(60,230,210,.55)'], [.6, 'rgba(40,200,200,.35)'], [1, 'rgba(20,150,170,0)']]), transparent: true, depthWrite: false }), 0, .03, -6, { cast: false, receive: false }); shoal.rotation.x = -Math.PI / 2; T.add(shoal);

  const teak = std('#8a5a32', .55, 0, { map: L.woodTex('#9c6a3e', '#5e3a1e', { planks: 10, rings: 7 }) }); teak.map.repeat.set(3, 3);
  const timber = std('#6e4a2c', .8, 0, { map: L.woodTex('#7a5232', '#4a2e18', { rings: 4 }) });
  const thatch = std('#b08a50', .95, 0, { map: thatchTex(), side: THREE.DoubleSide });
  const rattan = std('#c99a5b', .8, 0, { map: rattanTex() });
  const sandM = std('#efd5a8', .95, 0, { map: L.noiseColorTex('#f2dcb3', '#d9b98a', { scale: 30, repeat: [8, 8] }) });
  const rock = std('#4b4440', .9);
  const turq = std('#1fb0a8', .7);
  const mats = { trunk: std('#8a6a4a', .9, 0, { map: L.woodTex('#9a7a58', '#5a4028', { rings: 20 }) }), frond: std('#5f8f3a', .8, 0, { map: frondTex(), alphaTest: .4, side: THREE.DoubleSide }), coco: std('#5a3a1e', .7) };

  // ---------- pavilion on stilts ----------
  const DY = 1.25, R = 5.4; const pav = new THREE.Group();
  const deck = L.slab(L.polyShape(6, R, Math.PI / 6), .22, teak, { curveSegments: 1 }); deck.position.y = DY - .22; pav.add(deck);
  const deckEdge = new THREE.Mesh(new THREE.TorusGeometry(R, .08, 6, 6), timber); deckEdge.rotation.set(Math.PI / 2, 0, Math.PI / 6 + Math.PI / 2); deckEdge.position.y = DY - .14; pav.add(deckEdge);
  // stilts
  const st = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; st.push(mtx(Math.sin(a) * (R - .4), DY / 2 - .6, Math.cos(a) * (R - .4))); st.push(mtx(Math.sin(a) * 2.4, DY / 2 - .6, Math.cos(a) * 2.4)); }
  pav.add(instanced(new THREE.CylinderGeometry(.16, .18, DY + 1.2, 10), timber, st));
  // posts + roof
  const PH = 4.2; const posts = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; const x = Math.sin(a) * (R - .45), z = Math.cos(a) * (R - .45); posts.push([x, z, a]);
    pav.add(cyl(.17, .2, PH, 12, timber, x, DY + PH / 2, z)); pav.add(cyl(.22, .22, .12, 12, std('#3a2a1a', .9), x, DY + .9, z)); pav.add(cyl(.22, .22, .12, 12, std('#3a2a1a', .9), x, DY + PH - .5, z)); }
  // ring beam
  for (let i = 0; i < 6; i++) { const [x1, z1] = posts[i], [x2, z2] = posts[(i + 1) % 6]; const len = Math.hypot(x2 - x1, z2 - z1); const b = box(len + .3, .26, .22, timber, (x1 + x2) / 2, DY + PH - .05, (z1 + z2) / 2); b.rotation.y = -Math.atan2(z2 - z1, x2 - x1); pav.add(b); }
  // thatched two-tier roof
  const roofY = DY + PH;
  const r1 = L.mesh(new THREE.CylinderGeometry(2.4, R + 1.7, 2.1, 6, 1, true), thatch, 0, roofY + 1.0, 0); r1.rotation.y = Math.PI / 6 + Math.PI / 6; pav.add(r1);
  const r2 = L.mesh(new THREE.CylinderGeometry(.05, 3.2, 2.6, 6, 1, true), thatch, 0, roofY + 2.85, 0); r2.rotation.y = Math.PI / 3; pav.add(r2);
  const r1u = L.mesh(new THREE.CylinderGeometry(2.35, R + 1.62, 2.0, 6, 1, true), std('#7a5a34', .95, 0, { side: THREE.BackSide }), 0, roofY + .98, 0); r1u.rotation.y = Math.PI / 3; pav.add(r1u);
  // fringe
  const fr = []; for (let i = 0; i < 6; i++) { const a1 = i / 6 * Math.PI * 2, a2 = (i + 1) / 6 * Math.PI * 2; const RR = R + 1.7; for (let k = 0; k < 22; k++) { const t = k / 22; const x = L.lerp(Math.sin(a1) * RR, Math.sin(a2) * RR, t), z = L.lerp(Math.cos(a1) * RR, Math.cos(a2) * RR, t); fr.push(mtx(x, roofY - .12, z, (r() - .5) * .2, r() * 3, (r() - .5) * .2, 1, .8 + r() * .5, 1)); } }
  pav.add(instanced(new THREE.ConeGeometry(.22, .5, 5).rotateX(Math.PI), std('#a07a45', .95), fr));
  const fin = cyl(.08, .14, .9, 8, timber, 0, roofY + 4.5, 0); pav.add(fin);
  // rope railings (sides only; front + back open)
  const rope = std('#d6bf8e', .95);
  [1, 2, 4, 5].forEach((i) => { const [x1, z1] = posts[i], [x2, z2] = posts[(i + 1) % 6]; if (i === 2 || i === 5) return; for (const y of [.55, .95]) pav.add(L.tube(L.catenary(new THREE.Vector3(x1, DY + y, z1), new THREE.Vector3(x2, DY + y, z2), .1, 10), .025, rope, 16, 5)); });
  [[1], [4]].forEach(([i]) => { const [x1, z1] = posts[i], [x2, z2] = posts[(i + 1) % 6]; for (let k = 1; k < 4; k++) { const t = k / 4; pav.add(cyl(.05, .05, 1, 6, timber, L.lerp(x1, x2, t), DY + .5, L.lerp(z1, z2, t))); } });
  // hibiscus garlands on posts
  const flw = []; const flc = []; posts.forEach(([x, z]) => { for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; flw.push(mtx(x + Math.cos(a) * .24, DY + 2.2 + Math.sin(k * 1.3) * .05 - k * .004, z + Math.sin(a) * .24, 0, 0, 0, 1)); flc.push(new THREE.Color(['#ff5a6a', '#ffb347', '#ff7ab0', '#fff1a8'][k % 4])); } });
  pav.add(instanced(new THREE.IcosahedronGeometry(.05, 1), std('#fff', .7), flw, flc, { cast: false }));
  pav.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  T.add(pav);

  // ---------- table ----------
  const TY = DY + .78; const tbl = new THREE.Group();
  const trunkPts = [[0, DY, 0], [.06, DY + .25, .04], [-.04, DY + .5, -.02], [0, TY - .12, 0]];
  tbl.add(L.mesh(L.displace(new THREE.CylinderGeometry(.32, .55, TY - DY, 14, 6), .06, 4, 7, true), timber, 0, DY + (TY - DY) / 2 - .05, 0));
  const roots = []; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; roots.push(L.tube([[0, DY + .3, 0], [Math.cos(a) * .5, DY + .1, Math.sin(a) * .5], [Math.cos(a) * .85, DY + .02, Math.sin(a) * .85]], .09, timber, 10, 6)); } roots.forEach((m) => tbl.add(m));
  tbl.add(L.mesh(new THREE.CylinderGeometry(1.88, 1.84, .1, 64), teak, 0, TY - .05, 0));
  const brass = new THREE.Mesh(new THREE.TorusGeometry(1.88, .022, 6, 64), std('#d8b15a', .3, 1)); brass.rotation.x = Math.PI / 2; brass.position.y = TY - .02; tbl.add(brass);
  const matM = L.mesh(new THREE.CircleGeometry(1.72, 64), std('#ffffff', .9, 0, { map: matTex() }), 0, TY + .002, 0, { cast: false }); matM.rotation.x = -Math.PI / 2; tbl.add(matM);
  [0, -Math.PI / 2, Math.PI, Math.PI / 2].forEach((a, i) => { const g = new THREE.Group(); const len = i ? 1.05 : 1.5; g.add(box(len, .045, .1, teak, 0, .022, 0)); g.add(cyl(.035, .035, len, 8, rattan, 0, .05, .05).rotateZ(Math.PI / 2)); g.position.set(Math.sin(a) * 1.4, TY, Math.cos(a) * 1.4); g.rotation.y = a; tbl.add(g); });
  L.shadowsOn(tbl); T.add(tbl);
  // peacock chairs
  [0, -Math.PI / 2, Math.PI, Math.PI / 2].forEach((a, i) => {
    const g = new THREE.Group(); g.add(L.mesh(new THREE.CylinderGeometry(.36, .26, .42, 20), rattan, 0, .21, 0)); g.add(L.mesh(new THREE.CylinderGeometry(.37, .37, .1, 20), turq, 0, .47, 0));
    if (i) { const fan = L.mesh(new THREE.CircleGeometry(.8, 24, 0, Math.PI), std('#c99a5b', .8, 0, { map: rattanTex(), side: THREE.DoubleSide }), 0, .55, .3); fan.rotation.x = -.15; g.add(fan); const rim = new THREE.Mesh(new THREE.TorusGeometry(.8, .035, 6, 24, Math.PI), rattan); rim.position.set(0, .55, .3); rim.rotation.x = -.15; g.add(rim); const cush = L.mesh(new THREE.SphereGeometry(.2, 12, 8), turq, 0, .62, .22); cush.scale.set(1.3, .6, .6); g.add(cush); }
    g.position.set(Math.sin(a) * 2.45, DY, Math.cos(a) * 2.45); g.rotation.y = a; L.shadowsOn(g); T.add(g);
  });
  // rattan pendant over table + key light
  const pend = new THREE.Group(); const shade = L.mesh(new THREE.SphereGeometry(.45, 20, 14), new THREE.MeshStandardMaterial({ color: '#ffd49a', emissive: '#ffb064', emissiveIntensity: 1.6, map: rattanTex(), emissiveMap: rattanTex(), roughness: .9 }), 0, 0, 0, { cast: false }); shade.scale.y = .8; pend.add(shade);
  pend.add(L.mesh(new THREE.CylinderGeometry(.008, .008, 2.0), rope, 0, 1.2, 0, { cast: false })); pend.position.set(0, roofY + .1, 0); T.add(pend);
  const key = new THREE.SpotLight('#ffe0b0', 14, 9, .75, .6, 1.3); key.position.set(0, roofY - .3, .2); key.target.position.set(0, TY, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.002; key.shadow.normalBias = .04; T.add(key, key.target);
  const warm = new THREE.PointLight('#ffb064', 4, 8, 1.8); warm.position.set(0, roofY - .5, 0); T.add(warm);

  // ---------- boardwalk + island ----------
  const bw = []; const bwLen = 15; for (let k = 0; k < bwLen / .32; k++) bw.push(mtx(-2.6 - k * .16, DY - .1, -R + .3 - k * .28, 0, -.52 + (r() - .5) * .03, 0, 1));
  T.add(instanced(new THREE.BoxGeometry(2.0, .08, .26), teak, bw));
  const bws = []; for (let k = 0; k < 8; k++) { const t = k / 7; const cx = -2.6 - t * bwLen * .5, cz = -R + .3 - t * bwLen * .88; bws.push(mtx(cx - .9, DY / 2 - .6, cz + .2), mtx(cx + .9, DY / 2 - .6, cz - .2)); }
  T.add(instanced(new THREE.CylinderGeometry(.1, .12, DY + 1.2, 8), timber, bws));
  const flames = []; const torchL = [];
  [[-3.6, -7], [-1.9, -8], [-5.6, -12.5], [-3.9, -13.5], [6, 2], [-6, 2.5]].forEach(([x, z], i) => { const g = new THREE.Group(); g.add(cyl(.05, .06, 2.2, 8, timber, 0, 1.1, 0)); g.add(cyl(.12, .07, .3, 8, rattan, 0, 2.3, 0)); const f = L.flame('#ffb347', .5); f.position.y = 2.6; g.add(f); flames.push(f); g.position.set(x, x > 0 || i > 3 ? DY - .05 : DY - .05, z); if (i > 3) { g.position.y = 0; g.position.y = DY; } T.add(g); if (i % 2 === 0) { const pl = new THREE.PointLight('#ff9a4a', 3, 6, 1.8); pl.position.set(x, DY + 2.6, z); T.add(pl); torchL.push(pl); } });
  const island = L.mesh(L.displace(new THREE.SphereGeometry(1, 48, 24), .06, 2, 5, true), sandM, -9, -1.6, -26, { cast: false }); island.scale.set(20, 2.4, 13); T.add(island);
  const isl2 = L.mesh(L.displace(new THREE.SphereGeometry(1, 32, 16), .1, 2, 9, true), std('#6f8f4a', .95), -12, -.4, -31, { cast: false }); isl2.scale.set(13, 3.5, 7); T.add(isl2);
  // rocks
  const rkGeo = L.displace(new THREE.DodecahedronGeometry(1, 1), .25, 1.5, 3, true); const rk = [];
  [[7, -3, 1.2], [8.4, -1.5, .8], [6.4, 5, .9], [-7.5, 4.5, 1.1], [-8.8, 3.4, .7], [3, -19, 1.6], [-20, -20, 2.2], [-1, -21, 1.3], [12, -14, 1.4], [13.4, -12.8, .9]].forEach(([x, z, s]) => rk.push(mtx(x, -.1, z, r(), r(), r(), s * 1.3, s * .8, s)));
  T.add(instanced(rkGeo, rock, rk));
  // palms
  const palms = [[-14, -24, 7.5, [.25, .2]], [-6, -22, 8.5, [.35, -.6]], [-18, -28, 9, [.2, 1.2]], [-2, -25, 7, [.3, -1.2]], [-11, -31, 9.5, [.15, 2]], [-23, -24, 7.2, [.3, .8]], [3.5, -22.5, 6.5, [.4, -1.5]]];
  palms.forEach(([x, z, h, l], i) => { const p = palm(x, z, h, l, 40 + i, mats); p.position.y = .6; L.shadowsOn(p); T.add(p); });
  // bushes
  const bush = []; const bc = []; for (let i = 0; i < 40; i++) { const x = -22 + r() * 26, z = -21 - r() * 12; bush.push(mtx(x, .9, z, 0, r() * 3, 0, .8 + r() * 1.2, .6 + r() * .6, .8 + r() * 1.2)); bc.push(new THREE.Color(r() > .5 ? '#4f7f34' : '#3d6a2a')); }
  T.add(instanced(L.displace(new THREE.IcosahedronGeometry(1, 2), .2, 2, 2, true), std('#fff', .85), bush, bc));
  // distant islands
  [[60, -160, 30, 9], [-90, -200, 45, 14], [140, -110, 26, 7], [-170, -60, 30, 10]].forEach(([x, z, s, h]) => { const m = L.mesh(L.displace(new THREE.SphereGeometry(1, 24, 12), .12, 1.5, x, true), std('#3e5a4a', 1), x, -h * .3, z, { cast: false }); m.scale.set(s, h, s * .6); T.add(m); });
  // small sailboat silhouette
  const boat = new THREE.Group(); boat.add(box(3, .5, .9, std('#f4efe4', .6), 0, .2, 0)); const sail = new THREE.Shape(); sail.moveTo(0, 0); sail.lineTo(2.2, 0); sail.lineTo(0, 4); sail.closePath(); const sm = L.mesh(new THREE.ShapeGeometry(sail), std('#fff7ea', .8, 0, { side: THREE.DoubleSide }), -.3, .5, 0); boat.add(sm); boat.position.set(38, 0, -70); boat.rotation.y = -.4; T.add(boat);

  return {
    table: { y: TY, rig: { y: TY + .006, seatR: 1.4, draw: [-.38, 0], discard: [.26, 0], accent: '#2fd8c8', plateY: .85, lean: .38, oppLean: .5 } },
    cam: { az: -.06, el: .3, dist: 8.2, lift: .5, tz: -.4, wideDist: 19, wideEl: .2, wideLift: 2, wideAz: -.5, wideTz: -3 },
    post: { exposure: 1.0, bloom: .55, bloomThreshold: .9, bloomRadius: .6, vignette: .42, tint: '#fff4ea', lift: '#0a1418', sat: 1.08, fadeColor: '#0a1012' },
    envFrom: [0, 3, 9], envIntensity: .85,
    update(dt, t) {
      sky.userData.update(t); water.material.uniforms.time.value += dt * .5;
      flames.forEach((f, i) => { const s = f.userData.base * (1 + Math.sin(t * 12 + i * 3) * .1); f.scale.set(s, s * 1.5, 1); });
      torchL.forEach((l, i) => (l.intensity = 3 + Math.sin(t * 10 + i) * .6));
      pend.rotation.z = Math.sin(t * .8) * .02; boat.position.y = Math.sin(t * .9) * .08; boat.rotation.z = Math.sin(t * .7) * .03;
    },
  };
}
