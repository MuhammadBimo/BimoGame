/* eslint-disable -- kode desain arena asli, dibiarkan apa adanya supaya mudah dibandingkan */
// Arena dari desain "flippycards-arenas" (pemilik proyek); impor disesuaikan.
import * as THREE from 'three';
import * as L from '../fc/lib.js';
import { FONT } from '../fc/shared.js';
const { box, cyl, mesh, std, rng, mtx, instanced, canvasTex, pixelTex, fbm, hex, mixc, clamp } = L;

const GOLD = '#d9a441', BURG = '#6e1428', IVORY = '#efe4cf';

function marbleTex(base = '#f1ebe2', vein = '#9a8f86') {
  const A = hex(base), B = hex(vein);
  return pixelTex(512, 512, (u, v) => { const n = fbm(u * 3, v * 3, 5, 4, 3); const w = Math.abs(Math.sin((u * 4 + v * 2 + n * 4) * Math.PI)); const vv = Math.pow(1 - w, 14); return mixc(A, B, clamp(vv * .8 + (fbm(u * 20, v * 20, 2, 2, 20) - .5) * .1, 0, 1)); });
}
function crest(g, cx, cy, s, gold = GOLD, fill = BURG) {
  g.save(); g.translate(cx, cy); g.scale(s, s);
  g.beginPath(); g.moveTo(-60, -70); g.lineTo(60, -70); g.lineTo(60, 10); g.quadraticCurveTo(60, 70, 0, 95); g.quadraticCurveTo(-60, 70, -60, 10); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 8; g.strokeStyle = gold; g.stroke();
  // crown
  g.fillStyle = gold; g.beginPath(); g.moveTo(-38, 10); g.lineTo(-38, -30); g.lineTo(-20, -8); g.lineTo(0, -40); g.lineTo(20, -8); g.lineTo(38, -30); g.lineTo(38, 10); g.closePath(); g.fill();
  [-38, 0, 38].forEach((x, i) => { g.beginPath(); g.arc(x, i === 1 ? -44 : -34, 6, 0, 7); g.fill(); });
  // card pips
  g.fillRect(-30, 22, 16, 22); g.fillRect(-8, 22, 16, 22); g.fillRect(14, 22, 16, 22);
  g.restore();
}
function velvetTex() {
  return canvasTex(1024, 1024, (g, W, H) => {
    const gr = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 560); gr.addColorStop(0, '#8e1d36'); gr.addColorStop(1, '#4e0c1c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(255,200,200,${Math.random() * .04})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    const cx = W / 2, cy = H / 2; g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 480, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 462, 0, 7); g.stroke();
    // laurel dots
    for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; g.fillStyle = 'rgba(217,164,65,.8)'; g.beginPath(); g.ellipse(cx + Math.cos(a) * 471, cy + Math.sin(a) * 471, 7, 3, a + .6, 0, 7); g.fill(); }
    for (let i = 0; i < 4; i++) { g.save(); g.translate(cx, cy); g.rotate(i * Math.PI / 2); g.strokeStyle = 'rgba(217,164,65,.55)'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 440, Math.PI / 2 - .48, Math.PI / 2 + .48); g.arc(0, 0, 315, Math.PI / 2 + .48, Math.PI / 2 - .48, true); g.closePath(); g.stroke(); g.restore(); }
    g.globalAlpha = .5; crest(g, cx, cy - 10, 1.9, '#d9a441', 'rgba(0,0,0,0)'); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(217,164,65,.5)'; g.setLineDash([6, 10]); g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 270, 0, 7); g.stroke();
  }, { wrap: false });
}
function arcadeTex() {
  return canvasTex(512, 256, (g, W, H) => {
    g.fillStyle = '#e6d6b8'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(120,90,60,${Math.random() * .12})`; g.fillRect(Math.random() * W, Math.random() * H, 3, 3); }
    g.strokeStyle = 'rgba(120,95,70,.35)'; g.lineWidth = 2; for (let y = 32; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = '#c9b48f'; g.fillRect(0, 0, W, 22); g.fillRect(0, H - 26, W, 26);
    g.globalCompositeOperation = 'destination-out';
    [128, 384].forEach((x) => { g.beginPath(); g.moveTo(x - 70, H - 26); g.lineTo(x - 70, 110); g.arc(x, 110, 70, Math.PI, 0); g.lineTo(x + 70, H - 26); g.closePath(); g.fill(); });
    g.globalCompositeOperation = 'source-over';
    // pilasters
    g.fillStyle = 'rgba(255,255,255,.18)'; [0, 256].forEach((x) => g.fillRect(x - 8, 22, 16, H - 48));
  }, { repeat: [22, 1] });
}
function podiumWallTex() {
  return canvasTex(512, 128, (g, W, H) => {
    g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(110,80,50,${Math.random() * .1})`; g.fillRect(Math.random() * W, Math.random() * H, 3, 2); }
    g.fillStyle = '#6e1428'; g.fillRect(0, 14, W, 8); g.fillStyle = GOLD; g.fillRect(0, 10, W, 4); g.fillRect(0, 22, W, 3);
    for (let i = 0; i < 4; i++) { const x = i * 128 + 64; g.fillStyle = '#5a1020'; g.beginPath(); g.moveTo(x - 30, 34); g.lineTo(x + 30, 34); g.lineTo(x + 30, 100); g.lineTo(x, 116); g.lineTo(x - 30, 100); g.closePath(); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; g.stroke(); crest(g, x, 70, .22); }
  }, { repeat: [14, 1] });
}
function flagTex(c1, c2) { return canvasTex(256, 128, (g, W, H) => { g.fillStyle = c1; g.fillRect(0, 0, W, H); g.fillStyle = c2; g.fillRect(0, H / 2 - 10, W, 20); g.beginPath(); g.moveTo(W, 0); g.lineTo(W - 40, H / 2); g.lineTo(W, H); g.fill(); }, { wrap: false }); }

export default function royal({ scene }) {
  const T = new THREE.Group(); scene.add(T); const r = rng(17);
  scene.fog = new THREE.Fog('#e3a273', 40, 160);
  const sky = L.skyDome({ top: '#2e2350', mid: '#b75f5c', horizon: '#ffc07a', bottom: '#8a5a48', sunDir: [-.75, .12, -.55], sunColor: '#ffb062', sunGlow: .7, sunSize: .015, clouds: .6, cloudColor: '#ffd1a0', cloudShade: '#7a4a6a' });
  scene.add(sky);
  scene.add(new THREE.HemisphereLight('#ffd2b0', '#6a3a2a', .9));
  const sun = new THREE.DirectionalLight('#ffb36e', 3.2); sun.position.set(-26, 12, -18); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; scene.add(sun);

  const ivory = std(IVORY, .75); const gold = std(GOLD, .3, 1); const burg = std(BURG, .65); const marble = std('#ffffff', .3, 0, { map: marbleTex() });
  const walnut = std('#5a2f1c', .4, 0, { map: L.woodTex('#6e3a22', '#3a1a0c', { rings: 14 }) });

  // arena floor: raked sand
  const sand = L.mesh(new THREE.CircleGeometry(15.2, 72), std('#f0d6b0', .95, 0, { map: L.noiseColorTex('#f3dbb6', '#d6b088', { scale: 24, repeat: [6, 6] }), normalMap: L.noiseNormal(256, 16, 1, 5, [6, 6]) }), 0, 0, 0, { cast: false }); sand.rotation.x = -Math.PI / 2; T.add(sand);
  // carpet runner
  const carpet = L.mesh(new THREE.PlaneGeometry(2.2, 11), std('#7b1630', .85), 0, .012, 9.6, { cast: false }); carpet.rotation.x = -Math.PI / 2; T.add(carpet);
  [-1.15, 1.15].forEach((x) => { const tr = L.mesh(new THREE.PlaneGeometry(.12, 11), gold, x, .014, 9.6, { cast: false }); tr.rotation.x = -Math.PI / 2; T.add(tr); });

  // podium wall
  const pw = L.mesh(new THREE.CylinderGeometry(15.2, 15.2, 2.8, 120, 1, true), std('#ffffff', .8, 0, { map: podiumWallTex(), side: THREE.BackSide }), 0, 1.4, 0); T.add(pw);
  const coping = new THREE.Mesh(new THREE.TorusGeometry(15.3, .18, 6, 120), ivory); coping.rotation.x = Math.PI / 2; coping.position.y = 2.85; coping.receiveShadow = true; T.add(coping);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(15.3, .05, 6, 120), gold); rail.rotation.x = Math.PI / 2; rail.position.y = 3.5; T.add(rail);
  const rp = []; for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2; rp.push(mtx(Math.cos(a) * 15.3, 3.18, Math.sin(a) * 15.3)); } T.add(instanced(new THREE.CylinderGeometry(.04, .05, .64, 6), gold, rp));

  // tiers (cavea): stepped lathe
  const prof = []; const R0 = 15.6, Y0 = 2.95, NS = 12, SR = 1.0, SY = .74;
  prof.push(new THREE.Vector2(R0, 0)); for (let k = 0; k < NS; k++) { prof.push(new THREE.Vector2(R0 + k * SR, Y0 + k * SY)); prof.push(new THREE.Vector2(R0 + (k + 1) * SR, Y0 + k * SY)); } prof.push(new THREE.Vector2(R0 + NS * SR, 0));
  const lg = new THREE.LatheGeometry(prof, 120).toNonIndexed(); lg.computeVertexNormals();
  const cavea = L.mesh(lg, std('#e9dcc2', .85, 0, { side: THREE.DoubleSide }), 0, 0, 0); cavea.castShadow = false; T.add(cavea);
  // crowd
  const body = new THREE.CapsuleGeometry(.17, .32, 3, 8); body.translate(0, .38, 0); const head = new THREE.SphereGeometry(.13, 8, 6); head.translate(0, .82, 0);
  const figGeo = L.mergeGeometries([body, head]); const fm = [], fc = []; const palette = ['#7b1630', '#efe4cf', '#d9a441', '#c85a2a', '#2c3b6e', '#5a2f1c', '#8a3a5a', '#f0c27a'];
  for (let k = 0; k < NS; k++) { const R = R0 + k * SR + .5; const y = Y0 + k * SY; const n = Math.floor(2 * Math.PI * R / .58);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const ang = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(ang + Math.PI / 2) < .2 && k > 3) continue; if (r() < .18) continue; fm.push(mtx(Math.cos(a) * R, y, Math.sin(a) * R, 0, -a - Math.PI / 2, 0, .95 + r() * .15)); fc.push(new THREE.Color(palette[Math.floor(r() * palette.length)]).multiplyScalar(.8 + r() * .3)); } }
  const crowd = instanced(figGeo, std('#ffffff', .8), fm, fc, { cast: false, receive: true }); T.add(crowd);
  // royal box (north)
  const rb = new THREE.Group(); rb.add(box(6, 3.2, 3, ivory, 0, 1.6, 0)); rb.add(box(6.4, .3, 3.4, gold, 0, 3.3, 0));
  [-2.8, -1, 1, 2.8].forEach((x) => rb.add(cyl(.16, .18, 3, 16, ivory, x, 4.9, 1.3), cyl(.24, .24, .2, 16, gold, x, 6.4, 1.3)));
  const canopy = L.mesh(new THREE.CylinderGeometry(.1, 3.6, 1.5, 4, 1), burg, 0, 7.2, .5); canopy.rotation.y = Math.PI / 4; canopy.scale.set(1.25, 1, .7); rb.add(canopy);
  const shieldT = canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); crest(g, 128, 118, 1.15); }, { wrap: false });
  const shield = L.mesh(new THREE.PlaneGeometry(2.4, 2.4), std('#fff', .4, .4, { map: shieldT, transparent: true, alphaTest: .4 }), 0, 4.9, -.9 + 1.55 + .05); rb.add(shield);
  rb.position.set(0, Y0 + 4 * SY, -(R0 + 5)); L.shadowsOn(rb); T.add(rb);
  // north gate in podium wall
  const gate = new THREE.Group(); gate.add(box(1.3, 4.6, 1.6, ivory, -2.4, 2.3, 0), box(1.3, 4.6, 1.6, ivory, 2.4, 2.3, 0), box(6.2, 1.1, 1.7, ivory, 0, 5.1, 0));
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.75, .3, 8, 24, Math.PI), ivory); arch.position.set(0, 3.3, .45); gate.add(arch);
  gate.add(box(3.5, 3.3, .2, std('#1a0f0c', .9), 0, 1.65, -.2)); gate.add(L.mesh(new THREE.CircleGeometry(1.75, 24, 0, Math.PI), std('#1a0f0c', .9), 0, 3.3, -.2));
  const port = []; for (let i = -6; i <= 6; i++) port.push(mtx(i * .26, 2.2, -.05, 0, 0, 0, 1, 1, 1)); gate.add(instanced(new THREE.BoxGeometry(.05, 4.3, .05), std('#3a302a', .5, .8), port));
  const gs = L.mesh(new THREE.PlaneGeometry(1.6, 1.6), std('#fff', .4, .4, { map: shieldT, transparent: true, alphaTest: .4 }), 0, 5.1, .87); gate.add(gs);
  gate.position.set(0, 0, -15.0); L.shadowsOn(gate); T.add(gate);

  // outer attic arcade (two shells for depth)
  const at = arcadeTex();
  [27.6, 28.6].forEach((R, i) => { const m = L.mesh(new THREE.CylinderGeometry(R, R, 9, 120, 1, true), std(i ? '#c9b48f' : '#ffffff', .85, 0, { map: at, alphaTest: .5, side: THREE.DoubleSide }), 0, Y0 + NS * SY + 3.6, 0); m.castShadow = true; T.add(m); });
  const cornice = L.mesh(new THREE.CylinderGeometry(29, 29, .8, 120, 1, true), std('#d8c29a', .8, 0, { side: THREE.DoubleSide }), 0, Y0 + NS * SY + 8.4, 0); T.add(cornice);
  const back = L.mesh(new THREE.CylinderGeometry(28.8, 28.8, Y0 + NS * SY, 120, 1, true), std('#c9b48f', .9, 0, { side: THREE.DoubleSide }), 0, (Y0 + NS * SY) / 2, 0); T.add(back);
  // flags on masts
  const flags = []; const fts = [flagTex(BURG, GOLD), flagTex(GOLD, BURG)];
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const x = Math.cos(a) * 28.3, z = Math.sin(a) * 28.3, y0 = Y0 + NS * SY + 8.8;
    T.add(cyl(.06, .08, 4.2, 6, gold, x, y0 + 2.1, z)); const fg = new THREE.PlaneGeometry(2.2, 1.1, 12, 3); fg.translate(1.1, 0, 0);
    const f = L.mesh(fg, std('#fff', .8, 0, { map: fts[i % 2], side: THREE.DoubleSide }), x, y0 + 3.6, z, { cast: false }); f.rotation.y = .6; f.userData.base = fg.attributes.position.array.slice(); flags.push(f); T.add(f); }

  // ---------- central stage ----------
  const SY0 = 1.05; const stage = new THREE.Group();
  stage.add(L.mesh(new THREE.CylinderGeometry(4.4, 4.6, SY0, 64), marble, 0, SY0 / 2, 0));
  const trimR = new THREE.Mesh(new THREE.TorusGeometry(4.42, .06, 6, 64), gold); trimR.rotation.x = Math.PI / 2; trimR.position.y = SY0 - .02; stage.add(trimR);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(4.62, 4.62, .5, 64, 1, true), std(BURG, .7, 0, { side: THREE.DoubleSide })); skirt.position.y = .3; stage.add(skirt);
  // scalloped drape edge
  const sc = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; sc.push(mtx(Math.cos(a) * 4.63, .55, Math.sin(a) * 4.63, 0, -a, 0)); } stage.add(instanced(new THREE.SphereGeometry(.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI), std(GOLD, .4, .9), sc));
  for (let s = 0; s < 4; s++) { stage.add(box(2.4, SY0 / 4 * (4 - s), .38, marble, 0, SY0 / 4 * (4 - s) / 2, 4.5 + s * .38)); }
  const inlayT = canvasTex(1024, 1024, (g, W, H) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, W, H); g.strokeStyle = GOLD; g.lineWidth = 6; for (const R of [500, 470]) { g.beginPath(); g.arc(W / 2, H / 2, R, 0, 7); g.stroke(); } for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * 470, H / 2 + Math.sin(a) * 470); g.lineTo(W / 2 + Math.cos(a) * 500, H / 2 + Math.sin(a) * 500); g.stroke(); } }, { wrap: false });
  const inl = L.mesh(new THREE.CircleGeometry(4.4, 64), std('#fff', .3, .8, { map: inlayT, transparent: true, depthWrite: false }), 0, SY0 + .003, 0, { cast: false }); inl.rotation.x = -Math.PI / 2; stage.add(inl);
  // columns with braziers + crown ring
  const cols = []; const fluteGeo = new THREE.CylinderGeometry(.26, .3, 4.4, 20);
  const pfl = fluteGeo.attributes.position; for (let i = 0; i < pfl.count; i++) { const x = pfl.getX(i), z = pfl.getZ(i); const a = Math.atan2(z, x); const k = 1 - .06 * Math.pow(Math.abs(Math.sin(a * 10)), .5); pfl.setX(i, x * k); pfl.setZ(i, z * k); } fluteGeo.computeVertexNormals();
  const flames = []; const brazLights = [];
  [1, 3, 5, 7].forEach((q) => { const a = q * Math.PI / 4; const x = Math.cos(a) * 4.05, z = Math.sin(a) * 4.05;
    stage.add(L.mesh(fluteGeo, ivory, x, SY0 + 2.2 + .2, z)); stage.add(box(.8, .2, .8, marble, x, SY0 + .1, z)); stage.add(cyl(.42, .3, .3, 20, gold, x, SY0 + 4.65, z));
    const bowl = L.mesh(new THREE.SphereGeometry(.5, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gold, x, SY0 + 5.15, z); stage.add(bowl);
    const fl = L.flame('#ffb347', .9); fl.position.set(x, SY0 + 5.55, z); stage.add(fl); flames.push(fl); const fl2 = L.flame('#ff7a2a', .6); fl2.position.set(x, SY0 + 5.4, z); stage.add(fl2); flames.push(fl2);
    const pl = new THREE.PointLight('#ff9a4a', 9, 9, 1.6); pl.position.set(x * .92, SY0 + 5.3, z * .92); stage.add(pl); brazLights.push(pl); cols.push([x, z]); });
  const crown = new THREE.Mesh(new THREE.TorusGeometry(4.05, .12, 8, 64), gold); crown.rotation.x = Math.PI / 2; crown.position.y = SY0 + 4.55; stage.add(crown);
  const spikes = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; spikes.push(mtx(Math.cos(a) * 4.05, SY0 + 4.85, Math.sin(a) * 4.05, 0, 0, 0, 1, i % 2 ? .6 : 1, 1)); } stage.add(instanced(new THREE.ConeGeometry(.09, .5, 8), gold, spikes));
  // hanging banners between columns (not the front, keep sightline)
  const banT = canvasTex(256, 640, (g, W, H) => { g.fillStyle = BURG; g.fillRect(0, 0, W, H); g.fillStyle = GOLD; g.fillRect(0, 0, W, 16); g.fillRect(14, 16, 6, H); g.fillRect(W - 20, 16, 6, H); crest(g, W / 2, 260, 1.1); g.fillStyle = BURG; g.beginPath(); g.moveTo(0, H); g.lineTo(W / 2, H - 70); g.lineTo(W, H); g.fill(); g.fillStyle = GOLD; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(14 + i * 28.5, H - 4 - Math.abs(i - 4) * 16, 6, 0, 7); g.fill(); } }, { wrap: false });
  [[0, -1], [-1, 0], [1, 0]].forEach(([ux, uz]) => { const ax = ux * 4.05, az = uz * 4.05; const b = L.mesh(new THREE.PlaneGeometry(1.3, 3.2), std('#fff', .75, 0, { map: banT, side: THREE.DoubleSide, transparent: true, alphaTest: .5 }), ax, SY0 + 2.85, az); b.lookAt(0, SY0 + 2.85, 0); stage.add(b); });
  L.shadowsOn(stage); T.add(stage);

  // ---------- table ----------
  const TY = SY0 + .82; const tbl = new THREE.Group();
  const balProf = [[.0, 0], [.55, 0], [.55, .06], [.36, .1], [.3, .2], [.22, .3], [.18, .42], [.24, .52], [.16, .62], [.2, .7], [.5, .74], [.0, .74]].map(([x, y]) => new THREE.Vector2(x, y));
  tbl.add(L.mesh(new THREE.LatheGeometry(balProf, 32), marble, 0, SY0, 0));
  const tTop = L.mesh(new THREE.CylinderGeometry(1.86, 1.8, .1, 64), walnut, 0, TY - .05, 0); tbl.add(tTop);
  const tRing = new THREE.Mesh(new THREE.TorusGeometry(1.86, .03, 8, 64), gold); tRing.rotation.x = Math.PI / 2; tRing.position.y = TY - .01; tbl.add(tRing);
  const vel = L.mesh(new THREE.CircleGeometry(1.68, 64), std('#ffffff', .95, 0, { map: velvetTex() }), 0, TY + .002, 0, { cast: false }); vel.rotation.x = -Math.PI / 2; vel.rotation.z = 0; tbl.add(vel);
  const vRing = new THREE.Mesh(new THREE.TorusGeometry(1.7, .02, 6, 64), gold); vRing.rotation.x = Math.PI / 2; vRing.position.y = TY + .005; tbl.add(vRing);
  [0, -Math.PI / 2, Math.PI, Math.PI / 2].forEach((a, i) => { const g = new THREE.Group(); const len = i ? 1.05 : 1.5; g.add(box(len, .045, .1, walnut, 0, .022, 0), box(len + .06, .02, .02, gold, 0, .05, .05)); g.position.set(Math.sin(a) * 1.4, TY, Math.cos(a) * 1.4); g.rotation.y = a; tbl.add(g); });
  L.shadowsOn(tbl); T.add(tbl);
  // thrones
  [0, -Math.PI / 2, Math.PI, Math.PI / 2].forEach((a, i) => {
    const g = new THREE.Group(); g.add(box(.72, .1, .66, burg, 0, .5, 0)); g.add(box(.78, .08, .7, gold, 0, .43, 0));
    [[-.34, -.3], [.34, -.3], [-.34, .3], [.34, .3]].forEach(([x, z]) => g.add(cyl(.035, .04, .43, 8, gold, x, .21, z)));
    if (i) { g.add(box(.72, 1.25, .1, burg, 0, 1.15, .32)); g.add(box(.82, 1.35, .06, gold, 0, 1.15, .37)); [-.4, .4].forEach((x) => { const c = new THREE.Mesh(new THREE.ConeGeometry(.06, .22, 8), gold); c.position.set(x, 1.92, .35); g.add(c); }); const t = L.mesh(new THREE.SphereGeometry(.09, 12, 8), gold, 0, 1.92, .35); g.add(t); }
    else g.add(box(.72, .5, .1, burg, 0, .78, .32));
    g.position.set(Math.sin(a) * 2.4, SY0, Math.cos(a) * 2.4); g.rotation.y = a; L.shadowsOn(g); T.add(g);
  });

  // dramatic spotlights from the attic + visible beams
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffd7a0', transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const spots = [[-14, 17, 10], [14, 17, 10], [-12, 17, -14], [12, 17, -14]];
  spots.forEach(([x, y, z], i) => {
    const s = new THREE.SpotLight('#ffe2b8', i === 0 ? 220 : 120, 40, .14, .5, 1.3); s.position.set(x, y, z); s.target.position.set(0, TY, 0);
    if (i === 0) { s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0015; s.shadow.normalBias = .03; s.shadow.camera.near = 10; s.shadow.camera.far = 40; }
    T.add(s, s.target);
    const len = Math.hypot(x, y - TY, z); const cone = new THREE.Mesh(new THREE.CylinderGeometry(.25, 3.2, len, 24, 1, true), beamMat); cone.position.set(x / 2, (y + TY) / 2, z / 2);
    cone.lookAt(0, TY, 0); cone.rotateX(Math.PI / 2); T.add(cone);
    const fix = L.mesh(new THREE.CylinderGeometry(.35, .45, .8, 16), std('#2a2420', .4, .8), x, y, z); fix.lookAt(0, TY, 0); fix.rotateX(Math.PI / 2); T.add(fix);
  });
  // dust motes
  const NM = 500; const mg = new THREE.BufferGeometry(); const mp = new Float32Array(NM * 3); for (let i = 0; i < NM; i++) { mp[i * 3] = (r() - .5) * 12; mp[i * 3 + 1] = r() * 9; mp[i * 3 + 2] = (r() - .5) * 12; } mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  T.add(new THREE.Points(mg, new THREE.PointsMaterial({ size: .05, map: L.glowTex(), color: '#ffd9a8', transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending })));

  return {
    table: { y: TY, rig: { y: TY + .006, seatR: 1.42, draw: [-.38, 0], discard: [.26, 0], accent: GOLD, plateY: .9, lean: .38, oppLean: .5 } },
    cam: { az: .06, el: .3, dist: 8.4, lift: .5, tz: -.4, wideDist: 22, wideEl: .26, wideLift: 4, wideAz: .55 },
    post: { exposure: 1.0, bloom: .5, bloomThreshold: .88, bloomRadius: .55, vignette: .5, tint: '#fff3e6', lift: '#180806', sat: 1.06, fadeColor: '#120604' },
    envFrom: [0, 4, 8], envIntensity: .8,
    update(dt, t) {
      sky.userData.update(t);
      flames.forEach((f, i) => { const s = f.userData.base * (1 + Math.sin(t * 13 + i * 3) * .08 + Math.sin(t * 7.3 + i) * .06); f.scale.set(s, s * 1.5, 1); });
      brazLights.forEach((l, i) => (l.intensity = 8 + Math.sin(t * 11 + i * 2) * 1.5));
      flags.forEach((f, i) => { const p = f.geometry.attributes.position; const b = f.userData.base; for (let k = 0; k < p.count; k++) { const x = b[k * 3]; p.setZ(k, Math.sin(x * 2.4 - t * 4 + i) * .18 * (x / 2.2)); } p.needsUpdate = true; });
      const p = mg.attributes.position; for (let i = 0; i < NM; i++) { let y = p.getY(i) + dt * .06; if (y > 9) y = 0; p.setY(i, y); } p.needsUpdate = true;
    },
  };
}
