/* eslint-disable -- kode desain arena asli, dibiarkan apa adanya supaya mudah dibandingkan */
// Arena dari desain "flippycards-arenas" (pemilik proyek); impor disesuaikan.
import * as THREE from 'three';
import * as L from '../fc/lib.js';
import { FONT } from '../fc/shared.js';
const { box, cyl, mesh, std, rng, mtx, instanced, canvasTex } = L;

const PURP = '#3b1a5c', ORNG = '#ff8a1f', BURG = '#7a1a34', GOLD = '#e0b04a', CREAM = '#f3e6cc';

function stripeTex(a, b, n = 2, rep = [8, 1]) { return canvasTex(128, 32, (g, W, H) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * W / n, 0, W / n, H); } }, { repeat: rep }); }
function twistTex() { return canvasTex(64, 256, (g, W, H) => { g.fillStyle = PURP; g.fillRect(0, 0, W, H); g.fillStyle = GOLD; for (let y = -W; y < H + W; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + W * .9); g.lineTo(W, y + W * .9 + 14); g.lineTo(0, y + 14); g.fill(); } }, { repeat: [1, 4] }); }
function skirtTex() {
  return canvasTex(512, 128, (g, W, H) => {
    g.fillStyle = BURG; g.fillRect(0, 0, W, H); g.fillStyle = GOLD; g.fillRect(0, 0, W, 8); g.fillRect(0, H - 8, W, 8);
    for (let i = 0; i < 4; i++) { const x = i * 128 + 64; g.strokeStyle = GOLD; g.lineWidth = 4; g.strokeRect(x - 52, 20, 104, 88); g.fillStyle = PURP; g.fillRect(x - 46, 26, 92, 76);
      g.fillStyle = GOLD; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 12 : 28; const a = k / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); }
  }, { repeat: [8, 1] });
}
function feltTex() {
  return canvasTex(1024, 1024, (g, W, H) => {
    const gr = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 560); gr.addColorStop(0, '#5a2a86'); gr.addColorStop(1, '#2a0f45'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(255,220,255,${Math.random() * .035})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    const cx = W / 2, cy = H / 2; g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 488, 0, 7); g.stroke();
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; g.fillStyle = i % 2 ? ORNG : GOLD; g.beginPath(); g.arc(cx + Math.cos(a) * 470, cy + Math.sin(a) * 470, 6, 0, 7); g.fill(); }
    for (let i = 0; i < 4; i++) { g.save(); g.translate(cx, cy); g.rotate(i * Math.PI / 2); g.strokeStyle = 'rgba(224,176,74,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 440, Math.PI / 2 - .48, Math.PI / 2 + .48); g.arc(0, 0, 315, Math.PI / 2 + .48, Math.PI / 2 - .48, true); g.closePath(); g.stroke(); g.restore(); }
    // crescent moon + stars
    g.fillStyle = 'rgba(224,176,74,.55)'; g.beginPath(); g.arc(cx, cy, 200, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(cx + 70, cy - 40, 180, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(224,176,74,.6)'; [[cx + 120, cy + 90, 22], [cx + 170, cy - 20, 14], [cx + 60, cy + 170, 12]].forEach(([x, y, r]) => { g.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * .45 : r; const a = k / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); });
  }, { wrap: false });
}
function faceTex() {
  return canvasTex(256, 256, (g, W, H) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffb347'; const tri = (x, y, s, up) => { g.beginPath(); g.moveTo(x - s, y + (up ? s : -s) * .7); g.lineTo(x + s, y + (up ? s : -s) * .7); g.lineTo(x, y - (up ? s : -s) * .7); g.fill(); };
    tri(88, 100, 26, true); tri(168, 100, 26, true); tri(128, 140, 12, true);
    g.beginPath(); g.moveTo(60, 170); g.quadraticCurveTo(128, 230, 196, 170); g.quadraticCurveTo(128, 205, 60, 170); g.fill(); g.fillStyle = '#000'; g.fillRect(100, 172, 14, 18); g.fillRect(142, 172, 14, 18); }, { wrap: false });
}
function signTex(text, bg, fg) { return canvasTex(512, 128, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = GOLD; g.lineWidth = 8; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = fg; g.font = `700 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 4); }, { wrap: false }); }

export default function carnival({ scene }) {
  const T = new THREE.Group(); scene.add(T); const r = rng(31);
  scene.fog = new THREE.FogExp2('#2a1440', .016);
  const sky = L.skyDome({ top: '#080414', mid: '#1c0d33', horizon: '#5a2550', bottom: '#120a1c', sunDir: [-.4, .32, -1], sunColor: '#d9c8ff', sunGlow: .25, sunSize: .0, clouds: .45, cloudColor: '#4a2a66', cloudShade: '#1a0d2a', stars: 1.1 });
  scene.add(sky);
  const moonT = L.radialTex([[0, 'rgba(255,250,235,1)'], [.42, 'rgba(250,240,220,1)'], [.46, 'rgba(220,200,255,.35)'], [1, 'rgba(160,120,255,0)']], 256);
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonT, fog: false, depthWrite: false, toneMapped: false, color: '#ffffff' })); moon.position.set(-60, 75, -160); moon.scale.set(34, 34, 1); scene.add(moon);
  scene.add(new THREE.HemisphereLight('#8a6ad0', '#2a1020', .7));
  const ml = new THREE.DirectionalLight('#b9a6ff', 1.4); ml.position.set(-14, 20, -24); ml.castShadow = true; ml.shadow.mapSize.set(2048, 2048); Object.assign(ml.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 }); ml.shadow.bias = -.0005; ml.shadow.normalBias = .04; scene.add(ml);

  const wood = std('#4a2a2a', .75, 0, { map: L.woodTex('#5a3430', '#2e1816', { planks: 10, rings: 6 }) }); wood.map.repeat.set(3, 3);
  const gold = std(GOLD, .32, 1); const burg = std(BURG, .55); const purp = std(PURP, .6);
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveIntensity: 1.7 });

  const ground = L.mesh(new THREE.CircleGeometry(120, 64), std('#3a2a32', 1, 0, { map: L.noiseColorTex('#4a3640', '#2a1e24', { scale: 40, repeat: [10, 10], contrast: 1.4 }) }), 0, 0, 0, { cast: false }); ground.rotation.x = -Math.PI / 2; T.add(ground);
  // straw patches
  const straw = []; const sc = []; for (let i = 0; i < 900; i++) { const a = r() * Math.PI * 2, d = 5 + r() * 16; straw.push(mtx(Math.cos(a) * d, .005, Math.sin(a) * d, -Math.PI / 2, 0, r() * 6, .3 + r() * .5, .04, 1)); sc.push(new THREE.Color(r() > .5 ? '#b08a4a' : '#8a6a3a')); }
  T.add(instanced(new THREE.PlaneGeometry(1, 1), std('#fff', 1, 0, { side: THREE.DoubleSide }), straw, sc, { cast: false }));

  // ---------- bandstand stage ----------
  const SR = 4.7, SH = .9; const st = new THREE.Group();
  const deck = L.slab(L.polyShape(8, SR, Math.PI / 8), .08, wood, { curveSegments: 1 }); deck.position.y = SH - .08; st.add(deck);
  const skirt = L.mesh(new THREE.CylinderGeometry(SR * .985, SR * .985, SH - .08, 8, 1, true), std('#fff', .7, 0, { map: skirtTex() }), 0, (SH - .08) / 2, 0); skirt.rotation.y = Math.PI / 8; st.add(skirt);
  const edgeT = new THREE.Mesh(new THREE.TorusGeometry(SR, .06, 6, 8), gold); edgeT.rotation.set(Math.PI / 2, 0, Math.PI / 8); edgeT.position.y = SH; st.add(edgeT);
  for (let s = 0; s < 3; s++) st.add(box(2.4, SH / 3 * (3 - s), .4, wood, 0, SH / 3 * (3 - s) / 2, SR - .05 + s * .4));
  // twisted poles + tent
  const PH = 4.1; const poles = []; const tw = twistTex();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; const x = Math.sin(a) * (SR - .35), z = Math.cos(a) * (SR - .35); poles.push([x, z]);
    st.add(L.mesh(new THREE.CylinderGeometry(.1, .1, PH, 12), std('#fff', .4, .2, { map: tw }), x, SH + PH / 2, z)); st.add(L.mesh(new THREE.SphereGeometry(.16, 12, 8), gold, x, SH + PH, z)); st.add(cyl(.16, .2, .2, 12, gold, x, SH + .1, z)); }
  const tentT = stripeTex(PURP, CREAM, 2, [8, 1]);
  const tent = L.mesh(new THREE.ConeGeometry(SR + .5, 2.6, 16, 1, true), std('#fff', .75, 0, { map: tentT, side: THREE.DoubleSide }), 0, SH + PH + 1.3, 0); tent.rotation.y = Math.PI / 16; st.add(tent);
  // scalloped valance
  const val = []; const vc = []; const vg = new THREE.CircleGeometry(.42, 14, Math.PI, Math.PI);
  for (let i = 0; i < 32; i++) { const a = (i + .5) / 32 * Math.PI * 2; val.push(mtx(Math.sin(a) * (SR + .48), SH + PH + .02, Math.cos(a) * (SR + .48), 0, a, 0)); vc.push(new THREE.Color(i % 2 ? BURG : GOLD)); }
  st.add(instanced(vg, std('#fff', .7, 0, { side: THREE.DoubleSide }), val, vc));
  // bulbs: valance, stage edge
  const bulbs = []; const bcol = [];
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; bulbs.push(mtx(Math.sin(a) * (SR + .5), SH + PH + .05, Math.cos(a) * (SR + .5), 0, 0, 0, 1)); bcol.push(new THREE.Color(i % 2 ? '#ffcf7a' : '#ff8a3a')); }
  for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2; bulbs.push(mtx(Math.sin(a) * (SR * .96), SH + .02, Math.cos(a) * (SR * .96), 0, 0, 0, .8)); bcol.push(new THREE.Color('#ffd89a')); }
  const bulbI = instanced(new THREE.SphereGeometry(.055, 8, 6), bulbMat, bulbs, bcol, { cast: false }); st.add(bulbI);
  // finial + pennant
  st.add(cyl(.04, .05, 1.2, 8, gold, 0, SH + PH + 3.1, 0)); st.add(L.mesh(new THREE.SphereGeometry(.16, 12, 8), gold, 0, SH + PH + 3.7, 0));
  const pen = new THREE.Shape(); pen.moveTo(0, 0); pen.lineTo(.9, .2); pen.lineTo(0, .4); pen.closePath(); const penM = L.mesh(new THREE.ShapeGeometry(pen), std(ORNG, .7, 0, { side: THREE.DoubleSide }), .04, SH + PH + 3.25, 0); st.add(penM);
  L.shadowsOn(st); T.add(st);
  // chandelier under tent
  const ch = new THREE.Group(); const chr = new THREE.Mesh(new THREE.TorusGeometry(1.1, .04, 6, 32), gold); chr.rotation.x = Math.PI / 2; ch.add(chr);
  const cb = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cb.push(mtx(Math.cos(a) * 1.1, -.08, Math.sin(a) * 1.1)); } ch.add(instanced(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffcf8a', emissiveIntensity: 3 }), cb, null, { cast: false }));
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; ch.add(L.mesh(new THREE.CylinderGeometry(.008, .008, 1.6), gold, Math.cos(a) * .55, .7, Math.sin(a) * .55, { cast: false })); }
  ch.position.y = SH + PH - .4; T.add(ch);
  const key = new THREE.SpotLight('#ffe2c0', 20, 9, .7, .5, 1.3); key.position.set(0, SH + PH + .2, .3); key.target.position.set(0, SH, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.002; key.shadow.normalBias = .04; T.add(key, key.target);
  const warm1 = new THREE.PointLight('#ff9a4a', 6, 9, 1.8); warm1.position.set(0, SH + PH - .5, 0); T.add(warm1);

  // ---------- table ----------
  const TY = SH + .8; const tbl = new THREE.Group();
  const prof = [[0, 0], [.6, 0], [.62, .08], [.32, .14], [.2, .3], [.26, .42], [.16, .56], [.22, .66], [.5, .7], [0, .7]].map(([x, y]) => new THREE.Vector2(x, y));
  tbl.add(L.mesh(new THREE.LatheGeometry(prof, 32), burg, 0, SH, 0)); tbl.add(L.mesh(new THREE.TorusGeometry(.42, .03, 6, 32), gold, 0, SH + .42, 0).rotateX(Math.PI / 2));
  tbl.add(L.mesh(new THREE.CylinderGeometry(1.9, 1.84, .12, 64), burg, 0, TY - .06, 0));
  const rimG = new THREE.Mesh(new THREE.TorusGeometry(1.9, .035, 8, 64), gold); rimG.rotation.x = Math.PI / 2; rimG.position.y = TY - .005; tbl.add(rimG);
  const fel = L.mesh(new THREE.CircleGeometry(1.74, 64), std('#ffffff', .95, 0, { map: feltTex() }), 0, TY + .002, 0, { cast: false }); fel.rotation.x = -Math.PI / 2; tbl.add(fel);
  const tb = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; tb.push(mtx(Math.cos(a) * 1.9, TY - .07, Math.sin(a) * 1.9)); } tbl.add(instanced(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb45a', emissiveIntensity: 3 }), tb, null, { cast: false }));
  [0, -Math.PI / 2, Math.PI, Math.PI / 2].forEach((a, i) => { const g = new THREE.Group(); const len = i ? 1.05 : 1.5; g.add(box(len, .045, .1, wood, 0, .022, 0), box(len + .04, .02, .02, gold, 0, .05, .05)); g.position.set(Math.sin(a) * 1.42, TY, Math.cos(a) * 1.42); g.rotation.y = a; tbl.add(g); });
  L.shadowsOn(tbl); T.add(tbl);
  // fortune-teller chairs
  const backS = new THREE.Shape(); backS.moveTo(-.36, 0); backS.lineTo(.36, 0); backS.lineTo(.36, .8); backS.absarc(0, .8, .36, 0, Math.PI, false); backS.closePath();
  const backG = new THREE.ExtrudeGeometry(backS, { depth: .08, bevelEnabled: true, bevelSize: .03, bevelThickness: .02, bevelSegments: 2, curveSegments: 16 });
  [0, -Math.PI / 2, Math.PI, Math.PI / 2].forEach((a, i) => {
    const g = new THREE.Group(); g.add(L.mesh(new THREE.CylinderGeometry(.34, .34, .12, 20), std('#5a1f6e', .6), 0, .5, 0)); g.add(L.mesh(new THREE.TorusGeometry(.34, .025, 6, 20), gold, 0, .5, 0).rotateX(Math.PI / 2));
    for (let k = 0; k < 4; k++) { const b = k / 4 * Math.PI * 2 + Math.PI / 4; g.add(cyl(.03, .02, .45, 8, gold, Math.cos(b) * .26, .22, Math.sin(b) * .26)); }
    if (i) { const bk = L.mesh(backG, burg, 0, .55, .26); g.add(bk); g.add(L.mesh(new THREE.SphereGeometry(.07, 10, 8), gold, 0, 1.73, .3)); }
    g.position.set(Math.sin(a) * 2.45, SH, Math.cos(a) * 2.45); g.rotation.y = a; L.shadowsOn(g); T.add(g);
  });

  // ---------- ferris wheel ----------
  const fw = new THREE.Group(); const FR = 8.2, FY = 10; const wheel = new THREE.Group();
  [-.6, .6].forEach((z) => { const rim = new THREE.Mesh(new THREE.TorusGeometry(FR, .09, 6, 96), std('#c9b8e8', .4, .8)); rim.position.z = z; wheel.add(rim); const rim2 = new THREE.Mesh(new THREE.TorusGeometry(FR * .55, .06, 6, 64), std('#c9b8e8', .4, .8)); rim2.position.z = z; wheel.add(rim2); });
  const sp = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; [-.6, .6].forEach((z) => sp.push(mtx(Math.cos(a) * FR / 2, Math.sin(a) * FR / 2, z, 0, 0, a, 1))); }
  wheel.add(instanced(new THREE.BoxGeometry(FR, .06, .06), std('#c9b8e8', .4, .8), sp));
  const wb = []; const wbc = []; for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2; [-.6, .6].forEach((z) => { wb.push(mtx(Math.cos(a) * FR, Math.sin(a) * FR, z + Math.sign(z) * .1)); wbc.push(new THREE.Color(['#ff8a1f', '#ffd15a', '#c86aff', '#ff4a7a'][Math.floor(i / 6) % 4])); }); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; for (let k = 1; k < 8; k++) { wb.push(mtx(Math.cos(a) * FR * k / 8, Math.sin(a) * FR * k / 8, .7)); wbc.push(new THREE.Color('#ffcf7a')); } }
  const wheelBulbs = instanced(new THREE.SphereGeometry(.09, 6, 5), bulbMat, wb, wbc, { cast: false }); wheel.add(wheelBulbs);
  wheel.add(cyl(.5, .5, 1.6, 16, gold, 0, 0, 0).rotateX(Math.PI / 2));
  const gondolas = []; const gcols = [BURG, PURP, '#c25a1a', '#2a5a6a'];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const g = new THREE.Group(); g.add(box(1.1, .8, 1.0, std(gcols[i % 4], .6), 0, -.75, 0)); g.add(L.mesh(new THREE.ConeGeometry(.8, .45, 4), gold, 0, -.15, 0).rotateY(Math.PI / 4)); g.add(cyl(.02, .02, .4, 6, gold, 0, .1, 0)); g.position.set(Math.cos(a) * FR, Math.sin(a) * FR, 0); g.userData.a = a; gondolas.push(g); wheel.add(g); }
  wheel.position.y = FY; fw.add(wheel);
  [-1, 1].forEach((z) => { [-1, 1].forEach((x) => { const leg = L.tube([[x * 4.5, 0, z * 1.6], [0, FY, z * .9]], .16, std('#5a4a7a', .5, .7), 2, 8); fw.add(leg); }); });
  fw.position.set(13, 0, -19); fw.rotation.y = -.5; L.shadowsOn(fw, true, false); T.add(fw);

  // ---------- booths ----------
  const names = [['RING TOSS', BURG], ['FORTUNES', PURP], ['CANDY', '#a3401a'], ['PRIZES', '#2a4a5a']];
  names.forEach(([n, c], i) => { const g = new THREE.Group(); g.add(box(3, 1.1, 1.8, std(c, .7), 0, .55, 0)); g.add(box(3.1, .08, 1.9, gold, 0, 1.12, 0));
    [[-1.45, -.85], [1.45, -.85], [-1.45, .85], [1.45, .85]].forEach(([x, z]) => g.add(cyl(.05, .05, 2.6, 8, std('#fff', .4, .2, { map: tw }), x, 1.3, z)));
    const aw = L.mesh(new THREE.PlaneGeometry(3.3, 2.3), std('#fff', .7, 0, { map: stripeTex(c, CREAM, 2, [6, 1]), side: THREE.DoubleSide }), 0, 2.7, .1); aw.rotation.x = -Math.PI / 2 + .35; g.add(aw);
    const sg = L.mesh(new THREE.PlaneGeometry(2.6, .65), new THREE.MeshStandardMaterial({ map: signTex(n, '#1a0d24', '#ffd15a'), emissiveMap: signTex(n, '#1a0d24', '#ffd15a'), emissive: '#ffffff', emissiveIntensity: 1.2 }), 0, 3.35, 1.0); g.add(sg);
    const inner = box(2.6, .9, .05, new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb46a', emissiveIntensity: 1.2 }), 0, 1.7, -.85, { cast: false }); g.add(inner);
    const ang = [-.9, -.55, .7, 1.05][i]; const d = [12, 14.5, 13.5, 11.5][i]; g.position.set(Math.sin(ang + Math.PI) * d, 0, Math.cos(ang + Math.PI) * d); g.lookAt(0, 0, 0); L.shadowsOn(g); T.add(g);
    const pl = new THREE.PointLight('#ffb46a', 5, 7, 1.8); pl.position.copy(g.position).multiplyScalar(.93).setY(2); T.add(pl); });
  // entry arch
  const arch = new THREE.Group(); [-2.6, 2.6].forEach((x) => arch.add(cyl(.22, .26, 5.2, 12, std('#fff', .4, .2, { map: tw }), x, 2.6, 0)));
  const archC = new THREE.Mesh(new THREE.TorusGeometry(2.6, .2, 8, 32, Math.PI), purp); archC.position.y = 5.2; arch.add(archC);
  const ab = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; ab.push(mtx(Math.cos(a) * 2.6, 5.2 + Math.sin(a) * 2.6, .22)); } arch.add(instanced(new THREE.SphereGeometry(.08, 6, 5), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffcf7a', emissiveIntensity: 3 }), ab, null, { cast: false }));
  const as = L.mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshStandardMaterial({ map: signTex('FLIPPY FAIR', BURG, '#ffd15a'), emissiveMap: signTex('FLIPPY FAIR', BURG, '#ffd15a'), emissive: '#fff', emissiveIntensity: .9, side: THREE.DoubleSide }), 0, 6.3, .25); arch.add(as);
  arch.position.set(-9, 0, -16); arch.rotation.y = .45; L.shadowsOn(arch); T.add(arch);
  // big top silhouette
  const bt = L.mesh(new THREE.ConeGeometry(16, 11, 24, 1, true), std('#fff', .8, 0, { map: stripeTex('#5a1a3a', '#c9a86a', 2, [12, 1]), side: THREE.DoubleSide }), -26, 9, -48); T.add(bt);
  T.add(L.mesh(new THREE.CylinderGeometry(16, 16, 4, 24, 1, true), std('#5a1a3a', .9, 0, { side: THREE.DoubleSide }), -26, 2, -48));
  // string lights from tent poles outward
  const sl = []; const slc = [];
  [[0, -1], [1, -.3], [-1, -.4], [.7, -.8], [-.8, -.9]].forEach(([dx, dz], i) => { const [px, pz] = poles[(i * 2 + 1) % 8]; const a = new THREE.Vector3(px, SH + PH, pz); const b = new THREE.Vector3(px + dx * 9, 4.2, pz + dz * 9); T.add(cyl(.06, .08, 4.3, 8, std('#2a1a2a', .8), b.x, 2.15, b.z)); const pts = L.catenary(a, b, .9, 18); T.add(L.tube(pts, .01, std('#111'), 24, 4)); pts.slice(1, -1).forEach((p, k) => { sl.push(mtx(p.x, p.y - .08, p.z)); slc.push(new THREE.Color(['#ff8a1f', '#ffd15a', '#c86aff'][k % 3])); }); });
  T.add(instanced(new THREE.SphereGeometry(.07, 6, 5), bulbMat, sl, slc, { cast: false }));
  // pumpkins
  const pkProf = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pkProf.push(new THREE.Vector2(Math.sin(t * Math.PI) * .5 + .02, (t - .5) * .7)); }
  const pkGeo = new THREE.LatheGeometry(pkProf, 24); const pp = pkGeo.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i); const a = Math.atan2(z, x); const k = 1 - .07 * Math.pow(Math.abs(Math.cos(a * 4)), .6); pp.setX(i, x * k); pp.setZ(i, z * k); } pkGeo.computeVertexNormals();
  const pkMat = std('#e26a14', .6, 0, { emissive: '#ff6a00', emissiveIntensity: .12 }); const fT = faceTex(); const faceMat = new THREE.MeshBasicMaterial({ map: fT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const pumpkins = [];
  [[-1.6, 5.9, .9], [1.7, 5.8, .75], [-3.6, 4.6, 1.1], [3.8, 4.4, .8], [5.6, -1, 1], [-5.8, -1.6, 1.2], [-6, 3, .7], [6.2, 2.4, .9], [-3, -6, .8], [9, -9, 1], [-10, -10, 1.1]].forEach(([x, z, s], i) => {
    const g = new THREE.Group(); g.add(L.mesh(pkGeo, pkMat)); g.add(cyl(.04, .06, .22, 6, std('#3a5a2a', .8), 0, .42, 0)); const f = L.mesh(new THREE.PlaneGeometry(.66, .66), faceMat, 0, 0, .5, { cast: false }); g.add(f);
    g.position.set(x, .35 * s, z); g.scale.setScalar(s); g.lookAt(0, .35 * s, 8); T.add(g); pumpkins.push(f); if (i < 4) { const pl = new THREE.PointLight('#ff7a1a', 2.5, 4, 1.8); pl.position.set(x, .9, z + .4); T.add(pl); } });
  // crooked trees
  const bark = std('#1a1220', .9);
  [[-14, -6, 1], [15, 3, 1.2], [-17, 8, .9]].forEach(([x, z, s], ti) => { const g = new THREE.Group(); const br = (p, dir, len, rad, d) => { if (d > 4) return; const e = p.clone().addScaledVector(dir, len); g.add(L.tube([p, p.clone().lerp(e, .5).add(new THREE.Vector3((r() - .5) * .4, 0, (r() - .5) * .4)), e], rad, bark, 6, 5)); for (let k = 0; k < 2; k++) br(e, dir.clone().add(new THREE.Vector3((r() - .5) * 1.6, .2 + r() * .3, (r() - .5) * 1.6)).normalize(), len * .7, rad * .6, d + 1); };
    br(new THREE.Vector3(0, 0, 0), new THREE.Vector3(.1, 1, 0).normalize(), 3 * s, .25 * s, 0); g.position.set(x, 0, z); T.add(g); });
  // ground fog
  const fogT = L.radialTex([[0, 'rgba(255,255,255,.55)'], [.5, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]);
  const fogs = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: fogT, color: '#9a7ac8', transparent: true, opacity: .14, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; const a = r() * Math.PI * 2, d = 5 + r() * 15; m.position.set(Math.cos(a) * d, .25 + r() * .5, Math.sin(a) * d); const s = 5 + r() * 6; m.scale.set(s, s, 1); m.userData = { a, d, sp: (r() - .5) * .03 }; fogs.push(m); T.add(m); }

  return {
    table: { y: TY, rig: { y: TY + .006, seatR: 1.42, draw: [-.38, 0], discard: [.26, 0], accent: ORNG, plateY: .85, lean: .38, oppLean: .5 } },
    cam: { az: 0, el: .26, dist: 8.4, lift: .5, tz: -.4, wideDist: 19, wideEl: .2, wideLift: 2.6, wideAz: .42, wideTz: -3 },
    post: { exposure: 1.1, bloom: .55, bloomThreshold: .85, bloomRadius: .45, vignette: .55, tint: '#fff0f6', lift: '#120418', sat: 1.08, fadeColor: '#0a0410' },
    envFrom: [0, 3, 7], envIntensity: .7,
    update(dt, t) {
      sky.userData.update(t);
      wheel.rotation.z = t * .08; gondolas.forEach((g) => (g.rotation.z = -wheel.rotation.z));
      // chase lights on stage bulbs
      const ph = Math.floor(t * 6); for (let i = 0; i < 64; i++) bulbI.setColorAt(i, new THREE.Color((i + ph) % 3 === 0 ? '#ffffff' : i % 2 ? '#ffcf7a' : '#ff8a3a').multiplyScalar((i + ph) % 3 === 0 ? 1.4 : .8)); bulbI.instanceColor.needsUpdate = true;
      pumpkins.forEach((f, i) => (f.material.opacity = .85 + Math.sin(t * 9 + i * 2) * .15));
      fogs.forEach((m) => { m.userData.a += m.userData.sp * dt * 2; m.position.x = Math.cos(m.userData.a) * m.userData.d; m.position.z = Math.sin(m.userData.a) * m.userData.d; });
      penM.rotation.y = Math.sin(t * 2) * .3;
    },
  };
}
