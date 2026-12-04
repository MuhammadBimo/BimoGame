/* eslint-disable -- kode desain arena asli, dibiarkan apa adanya supaya mudah dibandingkan */
// Arena dari desain "flippycards-arenas" (pemilik proyek); impor disesuaikan.
import * as THREE from 'three';
import * as L from '../fc/lib.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { COLORS, FONT } from '../fc/shared.js';
const { box, cyl, mesh, std, rng, mtx, instanced, canvasTex } = L;

const CY = '#22e6ff', MG = '#ff2bd6', VI = '#7a3cff', BL = '#2f6bff';

function hexGridTex() {
  return canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const s = 32; const h = s * Math.sqrt(3) / 2;
    g.strokeStyle = 'rgba(120,90,255,.55)'; g.lineWidth = 1.4;
    for (let row = -1; row < H / h + 1; row++) for (let col = -1; col < W / (s * 1.5) + 1; col++) {
      const cx = col * s * 1.5, cy = row * h * 2 + (col % 2 ? h : 0); g.beginPath();
      for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2; g.lineTo(cx + Math.cos(a) * s * .98, cy + Math.sin(a) * s * .98); } g.stroke();
    }
  }, { repeat: [10, 10] });
}
function pulseTex(color) {
  return canvasTex(256, 32, (g, W, H) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) { const x = i * 64; const gr = g.createLinearGradient(x, 0, x + 64, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.8, color); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(x, 4, 64, H - 8); } }, { repeat: [6, 1] });
}
function ledWallTex() {
  return canvasTex(2048, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#12002a'); gr.addColorStop(.5, '#200a4a'); gr.addColorStop(1, '#12002a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // bars
    for (let i = 0; i < 64; i++) { const h = 40 + Math.abs(Math.sin(i * .7)) * 120; g.fillStyle = i % 3 ? 'rgba(34,230,255,.55)' : 'rgba(255,43,214,.6)'; g.fillRect(40 + i * 31, H - 40 - h, 18, h); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 150px ${FONT}`; g.fillStyle = '#fff'; g.shadowColor = MG; g.shadowBlur = 40; g.fillText('FLIPPY  CARDS', W / 2, 190); g.shadowBlur = 0;
    g.font = `600 46px ${FONT}`; g.fillStyle = CY; g.fillText('GRID//ZERO  DIGITAL  CHAMPIONSHIP  ·  ROUND OF 4', W / 2, 300);
    // card glyphs
    const k = ['#EF4058', '#FFC229', '#1FB37E', '#3A7BFF']; for (let i = 0; i < 4; i++) { [180, W - 180].forEach((x, s) => { g.save(); g.translate(x + (i - 1.5) * 40 * (s ? -1 : 1), 220); g.rotate((i - 1.5) * .22); g.fillStyle = k[i]; g.fillRect(-55, -80, 110, 160); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(-55, -80, 110, 160); g.restore(); }); }
    // scanlines
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2);
  }, { wrap: false });
}
function haloTex() {
  return canvasTex(2048, 128, (g, W, H) => {
    g.fillStyle = '#0a0418'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.font = `700 64px ${FONT}`;
    const items = ['MATCH COLOR', '◆', 'MATCH NUMBER', '◆', 'FLIPPY CARDS', '◆', 'GRID//ZERO', '◆', 'LIVE', '◆'];
    let x = 20; items.forEach((t, i) => { g.fillStyle = t === '◆' ? MG : i % 4 === 0 ? CY : '#ffffff'; g.fillText(t, x, H / 2 + 4); x += g.measureText(t).width + 50; });
    g.fillStyle = CY; g.fillRect(0, 0, W, 6); g.fillRect(0, H - 6, W, 6);
  }, { repeat: [3, 1] });
}

export default function neon({ scene }) {
  const T = new THREE.Group(); scene.add(T); const r = rng(9);
  scene.fog = new THREE.FogExp2('#0d031f', .005);
  const sky = L.skyDome({ top: '#030008', mid: '#0d0326', horizon: '#3a0f6e', bottom: '#07020f', sunDir: [0, .05, -1], sunColor: '#ff2bd6', sunGlow: .4, sunSize: .0, clouds: 0, stars: 1.2 });
  scene.add(sky);
  scene.add(new THREE.HemisphereLight('#6a4cff', '#14062a', .8));
  const key = new THREE.SpotLight('#e9f0ff', 22, 20, .3, .45, 1.2); key.position.set(0, 12, 3); key.target.position.set(0, 1.3, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.002; key.shadow.normalBias = .03; T.add(key, key.target);
  const rimA = new THREE.PointLight(MG, 18, 16, 1.6); rimA.position.set(-6, 3, -4); T.add(rimA);
  const rimB = new THREE.PointLight(CY, 18, 16, 1.6); rimB.position.set(6, 3, -3); T.add(rimB);
  const rimC = new THREE.PointLight(VI, 10, 14, 1.6); rimC.position.set(0, 2.5, 7); T.add(rimC);

  const metal = std('#1b1830', .35, .85); const metalL = std('#3a3560', .3, .9); const panel = std('#100d1f', .5, .6);
  const eC = L.emis(CY, 3), eM = L.emis(MG, 3), eV = L.emis(VI, 3), eB = L.emis(BL, 3);

  // floor
  const mirror = L.mirror(Reflector, new THREE.CircleGeometry(40, 64), { textureWidth: 1024, textureHeight: 1024, color: '#1a1630', multisample: 4 }); mirror.rotation.x = -Math.PI / 2; T.add(mirror);
  const grid = L.mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshBasicMaterial({ map: hexGridTex(), transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false }), 0, .01, 0, { cast: false }); grid.rotation.x = -Math.PI / 2; T.add(grid);

  // base platform (hex, stepped) with chamfered sides
  const base = L.mesh(new THREE.CylinderGeometry(4.3, 4.9, .5, 6), metal, 0, .25, 0); base.rotation.y = Math.PI / 6; T.add(base);
  const baseTop = L.mesh(new THREE.CylinderGeometry(4.25, 4.25, .04, 6), panel, 0, .52, 0); baseTop.rotation.y = Math.PI / 6; T.add(baseTop);
  const edgeRing = new THREE.Mesh(new THREE.TorusGeometry(4.3, .03, 4, 6), eC); edgeRing.rotation.set(Math.PI / 2, 0, Math.PI / 6 + Math.PI / 2); edgeRing.position.y = .54; T.add(edgeRing);
  const edgeRing2 = new THREE.Mesh(new THREE.TorusGeometry(4.9, .03, 4, 6), eM); edgeRing2.rotation.copy(edgeRing.rotation); edgeRing2.position.y = .02; T.add(edgeRing2);
  // floor panel inlays on platform
  const inlay = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; inlay.push(mtx(Math.sin(a) * 3.4, .545, Math.cos(a) * 3.4, 0, a, 0)); }
  T.add(instanced(new THREE.BoxGeometry(1.6, .01, .08), eV, inlay, null, { cast: false }));
  const BY = .54;

  // holo-table: hex top on pedestal with stacked light rings
  const TY = BY + .86; const tbl = new THREE.Group();
  const ped = L.mesh(new THREE.CylinderGeometry(.55, .9, .8, 6), metal, 0, BY + .4, 0); ped.rotation.y = Math.PI / 6; tbl.add(ped);
  for (let k = 0; k < 3; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.62 + k * .1, .015, 4, 6), k % 2 ? eM : eC); ring.rotation.set(Math.PI / 2, 0, Math.PI / 6 + Math.PI / 2); ring.position.y = BY + .2 + k * .2; tbl.add(ring); }
  const topS = L.polyShape(6, 1.78, Math.PI / 6); const top = L.slab(topS, .1, metalL, { bevel: .02, curveSegments: 1 }); top.position.y = TY - .12; tbl.add(top);
  const glassG = L.normUV(new THREE.ShapeGeometry(L.polyShape(6, 1.64, Math.PI / 6))); glassG.rotateX(-Math.PI / 2);
  const fieldTex = canvasTex(1024, 1024, (g, W, H) => {
    g.fillStyle = '#0c0820'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(122,60,255,.35)'; g.lineWidth = 1; for (let i = 0; i < W; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); }
    const cx = W / 2, cy = H / 2; g.strokeStyle = CY; g.lineWidth = 4; g.shadowColor = CY; g.shadowBlur = 16;
    g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; g.lineTo(cx + Math.cos(a) * 480, cy + Math.sin(a) * 480); } g.stroke();
    for (let i = 0; i < 4; i++) { g.save(); g.translate(cx, cy); g.rotate(i * Math.PI / 2); g.strokeStyle = i % 2 ? MG : CY; g.shadowColor = g.strokeStyle; g.beginPath(); g.moveTo(-230, 330); g.lineTo(230, 330); g.lineTo(270, 430); g.lineTo(-270, 430); g.closePath(); g.lineWidth = 3; g.stroke(); g.restore(); }
    g.strokeStyle = MG; g.shadowColor = MG; g.setLineDash([18, 14]); g.beginPath(); g.arc(cx, cy, 300, 0, 7); g.stroke(); g.setLineDash([]);
    g.shadowBlur = 0; g.fillStyle = 'rgba(34,230,255,.65)'; g.font = `600 22px ${FONT}`; g.textAlign = 'center'; g.fillText('DRAW', cx - 175, cy - 140); g.fillText('PLAY', cx + 125, cy - 140);
  }, { wrap: false });
  tbl.add(L.mesh(glassG, new THREE.MeshStandardMaterial({ map: fieldTex, emissiveMap: fieldTex, emissive: '#ffffff', emissiveIntensity: .9, roughness: .25, metalness: .2 }), 0, TY + .004, 0, { cast: false }));
  const tEdge = new THREE.Mesh(new THREE.TorusGeometry(1.8, .025, 4, 6), eC); tEdge.rotation.set(Math.PI / 2, 0, Math.PI / 6 + Math.PI / 2); tEdge.position.y = TY - .02; tbl.add(tEdge);
  [0, -Math.PI / 2, Math.PI, Math.PI / 2].forEach((a, i) => { const g = new THREE.Group(); const len = i ? 1.05 : 1.5; g.add(box(len, .04, .1, metalL, 0, .02, 0)); g.add(box(len, .015, .015, i % 2 ? eM : eC, 0, .045, .05)); g.position.set(Math.sin(a) * 1.36, TY, Math.cos(a) * 1.36); g.rotation.y = a; tbl.add(g); });
  // hologram column above discard (colored by active color)
  const holoMat = new THREE.MeshBasicMaterial({ color: CY, transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const holo = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .7, 32, 1, true), holoMat); holo.position.set(.26, TY + .38, 0); tbl.add(holo);
  const holoRing = new THREE.Mesh(new THREE.TorusGeometry(.3, .006, 4, 48), new THREE.MeshBasicMaterial({ color: CY, toneMapped: false })); holoRing.rotation.x = Math.PI / 2; holoRing.position.set(.26, TY + .74, 0); tbl.add(holoRing);
  T.add(tbl);

  // gaming pods
  [0, -Math.PI / 2, Math.PI, Math.PI / 2].forEach((a, i) => {
    const g = new THREE.Group(); const shell = L.mesh(new THREE.CylinderGeometry(.46, .46, .8, 24, 1, true, -Math.PI * .32, Math.PI * .64), std('#3a3266', .3, .6, { side: THREE.DoubleSide }), 0, .88, .14);
    g.add(shell); g.add(L.mesh(new THREE.CylinderGeometry(.48, .4, .14, 24), metalL, 0, .48, 0)); g.add(cyl(.08, .14, .42, 12, metal, 0, .21, 0));
    g.add(box(.62, .03, .03, i % 2 ? eM : eC, 0, 1.28, .52));
    g.add(box(.05, .6, .02, i % 2 ? eM : eC, 0, .9, .47));
    g.position.set(Math.sin(a) * 2.5, BY, Math.cos(a) * 2.5); g.rotation.y = a; L.shadowsOn(g);  T.add(g);
  });

  // conduits: floor channels on diagonals + pylons
  const pulse = pulseTex(CY), pulse2 = pulseTex(MG); const pulseMats = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2; const len = 9.4; const mid = 4.9 + len / 2;
    const ch = box(.7, .12, len, metal, Math.sin(a) * mid, .06, Math.cos(a) * mid); ch.rotation.y = a; T.add(ch);
    const tex = (i % 2 ? pulse2 : pulse).clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 1);
    const pm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false }); pulseMats.push(pm);
    const strip = L.mesh(new THREE.PlaneGeometry(len, .32), pm, Math.sin(a) * mid, .125, Math.cos(a) * mid, { cast: false }); strip.rotation.set(-Math.PI / 2, 0, a - Math.PI / 2); T.add(strip);
    // pylon
    const px = Math.sin(a) * 14.6, pz = Math.cos(a) * 14.6; const py = new THREE.Group();
    py.add(L.mesh(new THREE.CylinderGeometry(.9, 1.3, 14, 6), metal, 0, 7, 0)); for (let k = 0; k < 10; k++) { const rr = new THREE.Mesh(new THREE.TorusGeometry(1.02 - k * .02, .04, 4, 6), k % 2 ? eM : eC); rr.rotation.x = Math.PI / 2; rr.position.y = 1.2 + k * 1.25; py.add(rr); }
    py.add(L.mesh(new THREE.OctahedronGeometry(.8), eV, 0, 15.2, 0)); py.position.set(px, 0, pz); L.shadowsOn(py, true, false); T.add(py);
  }

  // halo LED ring above
  const hTex = haloTex(); const halo = new THREE.Group();
  const haloScreen = L.mesh(new THREE.CylinderGeometry(5.2, 5.2, 1.1, 96, 1, true), new THREE.MeshBasicMaterial({ map: hTex, toneMapped: false, color: '#c9c2ff' }), 0, 0, 0, { cast: false }); halo.add(haloScreen); halo.add(L.mesh(new THREE.CylinderGeometry(5.15, 5.15, 1.1, 96, 1, true), std('#0d0a1c', .4, .8, { side: THREE.BackSide }), 0, 0, 0, { cast: false }));
  [-.6, .6].forEach((y) => { const rr = new THREE.Mesh(new THREE.TorusGeometry(5.2, .07, 6, 96), metalL); rr.rotation.x = Math.PI / 2; rr.position.y = y; halo.add(rr); });
  halo.position.y = 8.4; T.add(halo);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; T.add(L.tube([[Math.sin(a) * 5.2, 9, Math.cos(a) * 5.2], [Math.sin(a) * 10, 13, Math.cos(a) * 10], [Math.sin(a) * 14.6, 14.5, Math.cos(a) * 14.6]], .05, metalL, 16, 6)); }

  // spectator tiers (ring terraces) with light-stick crowd
  const tiers = new THREE.Group(); const stick = []; const stickCols = [];
  for (let k = 0; k < 7; k++) {
    const R0 = 17 + k * 1.6, y = 1.2 + k * 1.15; const seg = new THREE.RingGeometry(R0, R0 + 1.6, 96, 1, Math.PI * .22 - Math.PI / 2, Math.PI * 1.56);
    const deck = L.mesh(seg, panel, 0, y, 0); deck.rotation.x = -Math.PI / 2; tiers.add(deck);
    const face = L.mesh(new THREE.CylinderGeometry(R0, R0, y, 96, 1, true, Math.PI * .22, Math.PI * 1.56), metal, 0, y / 2, 0); face.rotation.y = Math.PI; tiers.add(face);
    const strip = new THREE.Mesh(new THREE.TorusGeometry(R0 + .02, .035, 4, 96, Math.PI * 1.56), k % 2 ? eM : eC); strip.rotation.set(Math.PI / 2, 0, Math.PI * .22 + Math.PI / 2); strip.position.y = y + .13; tiers.add(strip);
    for (let n = 0; n < 150; n++) { const a = Math.PI * .22 + r() * Math.PI * 1.56 + Math.PI / 2; const d = R0 + .5 + r() * .9; stick.push(mtx(Math.cos(a) * d, y + .55 + r() * .25, -Math.sin(a) * d, 0, 0, 0, 1, 1 + r(), 1)); stickCols.push(new THREE.Color([CY, MG, VI, '#ffffff', BL][Math.floor(r() * 5)])); }
  }
  tiers.rotation.y = 0; T.add(tiers);
  const crowd = instanced(new THREE.BoxGeometry(.06, .32, .06), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), stick, stickCols, { cast: false, receive: false }); T.add(crowd);

  // LED mega wall at back (in the tier gap)
  const wallTex = ledWallTex();
  const wall = L.mesh(new THREE.CylinderGeometry(24, 24, 10, 64, 1, true, Math.PI - .5, 1.0), new THREE.MeshBasicMaterial({ map: wallTex, side: THREE.BackSide, toneMapped: false, color: '#bdb6e6' }), 0, 7.5, 0, { cast: false }); wall.rotation.y = Math.PI; wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.x = -1; T.add(wall);
  const wallFrame = L.mesh(new THREE.CylinderGeometry(24.3, 24.3, 11, 64, 1, true, Math.PI - .52, 1.04), metal, 0, 7.5, 0); wallFrame.rotation.y = Math.PI; T.add(wallFrame);
  // overhead truss + sweeping beams
  const truss = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const a2 = (i + 1) / 6 * Math.PI * 2; const p1 = new THREE.Vector3(Math.sin(a) * 9, 13, Math.cos(a) * 9), p2 = new THREE.Vector3(Math.sin(a2) * 9, 13, Math.cos(a2) * 9); const m = box(p1.distanceTo(p2), .3, .3, metalL, (p1.x + p2.x) / 2, 13, (p1.z + p2.z) / 2); m.rotation.y = Math.atan2(p2.x - p1.x, p2.z - p1.z) + Math.PI / 2; truss.add(m); }
  T.add(truss);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#b48cff', transparent: true, opacity: .018, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide, fog: false });
  const beams = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const g = new THREE.Group(); const cone = new THREE.Mesh(new THREE.CylinderGeometry(.15, 2.2, 13, 24, 1, true), beamMat); cone.position.y = -6.5; g.add(cone); g.add(L.mesh(new THREE.CylinderGeometry(.25, .3, .5, 12), metal, 0, 0, 0)); g.position.set(Math.sin(a) * 9, 13, Math.cos(a) * 9); g.userData.a = a; beams.push(g); T.add(g); }

  // data motes
  const NM = 600; const mg = new THREE.BufferGeometry(); const mp = new Float32Array(NM * 3); const mc = new Float32Array(NM * 3);
  for (let i = 0; i < NM; i++) { const a = r() * Math.PI * 2, d = 5 + r() * 13; mp[i * 3] = Math.cos(a) * d; mp[i * 3 + 1] = r() * 12; mp[i * 3 + 2] = Math.sin(a) * d; const c = new THREE.Color(r() > .5 ? CY : MG); mc.set([c.r, c.g, c.b], i * 3); }
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('color', new THREE.BufferAttribute(mc, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ size: .09, map: L.glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); T.add(motes);
  const tmpC = new THREE.Color();

  return {
    table: { y: TY, rig: { y: TY + .006, seatR: 1.36, draw: [-.38, 0], discard: [.26, 0], accent: CY, plateY: .85, lean: .38, oppLean: .5 } },
    cam: { az: .3, el: .36, dist: 7.6, lift: .45, tz: -.4, wideDist: 16, wideEl: .2, wideLift: 2.6, wideAz: .55 },
    post: { exposure: .92, bloom: .6, bloomThreshold: .8, bloomRadius: .42, vignette: .55, tint: '#f6f0ff', lift: '#0a0218', sat: 1.08, fadeColor: '#07020f' },
    envFrom: [0, 3, 6], envIntensity: .9,
    update(dt, t, cam, table) {
      sky.userData.update(t); hTex.offset.x = (t * .02) % 1; wallTex.offset.y = 0;
      pulseMats.forEach((m) => (m.map.offset.x = (-t * .6) % 1));
      halo.rotation.y = t * .05;
      beams.forEach((b, i) => { b.rotation.x = Math.sin(t * .4 + i) * .35; b.rotation.z = Math.cos(t * .33 + i * 2) * .35; });
      const p = mg.attributes.position; for (let i = 0; i < NM; i++) { let y = p.getY(i) + dt * (.3 + (i % 5) * .1); if (y > 12) y = 0; p.setY(i, y); } p.needsUpdate = true;
      if (table && table.activeColor && COLORS[table.activeColor]) { tmpC.set(COLORS[table.activeColor].main); holoMat.color.lerp(tmpC, .1); holoRing.material.color.lerp(tmpC, .1); }
      holo.scale.y = 1 + Math.sin(t * 2) * .05; holoMat.opacity = .16 + Math.sin(t * 5) * .04;
      edgeRing.material.emissiveIntensity = 2.6 + Math.sin(t * 2) * .6;
    },
  };
}
