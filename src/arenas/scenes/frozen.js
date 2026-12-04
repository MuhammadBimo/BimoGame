/* eslint-disable -- kode desain arena asli, dibiarkan apa adanya supaya mudah dibandingkan */
// Arena dari desain "flippycards-arenas" (pemilik proyek); impor disesuaikan.
import * as THREE from 'three';
import * as L from '../fc/lib.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
const { box, cyl, mesh, std, rng, mtx, instanced, canvasTex } = L;

export function crystalGeo(h = 1, r = .2, sides = 6) {
  const body = new THREE.CylinderGeometry(r * .92, r, h, sides, 1); body.translate(0, h / 2, 0);
  const tip = new THREE.ConeGeometry(r * .92, r * 2.2, sides, 1); tip.translate(0, h + r * 1.1, 0);
  return L.mergeGeometries([body.toNonIndexed(), tip.toNonIndexed()]);
}
function snowflake(g, cx, cy, R, lw) {
  g.save(); g.translate(cx, cy); g.lineWidth = lw; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R); for (const t of [.35, .6, .82]) { const l = R * (1 - t) * .55; g.moveTo(0, -R * t); g.lineTo(-l, -R * t - l * .8); g.moveTo(0, -R * t); g.lineTo(l, -R * t - l * .8); } g.stroke(); g.restore(); }
  g.restore();
}
function fieldTex() {
  return canvasTex(1024, 1024, (g, W, H) => {
    const gr = g.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 560); gr.addColorStop(0, '#f4fbff'); gr.addColorStop(1, '#cfe6f6'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .35})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    for (let i = 0; i < 120; i++) { g.strokeStyle = `rgba(150,200,235,${Math.random() * .25})`; g.lineWidth = .8; g.beginPath(); let x = Math.random() * W, y = Math.random() * H; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Math.random() - .5) * 120; y += (Math.random() - .5) * 120; g.lineTo(x, y); } g.stroke(); }
    const cx = W / 2, cy = H / 2;
    g.strokeStyle = 'rgba(80,170,230,.55)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; g.lineTo(cx + Math.cos(a) * 470, cy + Math.sin(a) * 470); } g.stroke();
    // seat lanes
    for (let i = 0; i < 4; i++) { g.save(); g.translate(cx, cy); g.rotate(i * Math.PI / 2); g.fillStyle = 'rgba(120,200,255,.16)'; g.strokeStyle = 'rgba(80,170,230,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-200, 300); g.lineTo(200, 300); g.lineTo(240, 420); g.lineTo(-240, 420); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    g.strokeStyle = 'rgba(70,160,225,.5)'; snowflake(g, cx, cy, 250, 3);
    g.beginPath(); g.arc(cx, cy, 270, 0, 7); g.setLineDash([3, 9]); g.stroke(); g.setLineDash([]);
  }, { wrap: false });
}
function frostTex() {
  return canvasTex(1024, 1024, (g, W, H) => {
    g.fillStyle = 'rgba(210,235,255,1)'; g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    for (let r = 60; r < 520; r += 46) { g.strokeStyle = `rgba(255,255,255,${.25 + (r % 92 ? 0 : .3)})`; g.lineWidth = r % 92 ? 1.5 : 4; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * 150, cy + Math.sin(a) * 150); g.lineTo(cx + Math.cos(a) * 520, cy + Math.sin(a) * 520); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.4)'; snowflake(g, cx, cy, 130, 4);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .25})`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, Math.random() * 3, 0, 7); g.fill(); }
  }, { wrap: false });
}

function auroraMat() {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float time; varying vec2 vUv; float h(float x){return fract(sin(x)*43758.5);} float n(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
      void main(){ float x=vUv.x*14.+time*.08; float band = n(x)*.6+n(x*2.3+5.)*.4; float y=vUv.y; float curtain = smoothstep(0.,.25,y)*(1.-smoothstep(.35,1.,y));
      float rays = .55+.45*sin(vUv.x*180.+n(x*3.)*20.+time*.6); vec3 c = mix(vec3(.15,1.,.85), vec3(.35,.55,1.), y); float a = curtain*band*rays*.55*smoothstep(0.,.1,vUv.x)*smoothstep(1.,.9,vUv.x);
      gl_FragColor=vec4(c*a,a); }`,
  });
}

export default function frozen({ scene }) {
  const T = new THREE.Group(); scene.add(T); const r = rng(5);
  scene.fog = new THREE.FogExp2('#35588a', .0028);
  const sky = L.skyDome({ top: '#06132e', mid: '#1d3f7a', horizon: '#9fd8f5', bottom: '#cfe8f7', sunDir: [-.4, .08, -1], sunColor: '#d8f1ff', sunGlow: .35, sunSize: .006, clouds: .3, cloudColor: '#cfe3ff', cloudShade: '#4a6a9a', stars: .9 });
  scene.add(sky);
  // aurora ribbons
  const aur = auroraMat(); [[-1.2, 160, 60, .55], [.3, 190, 70, .25]].forEach(([a0, R, H, y]) => { const g = new THREE.CylinderGeometry(R, R, H, 64, 1, true, a0 - .9 + Math.PI, 1.9); const m = new THREE.Mesh(g, aur); m.position.y = 40 + y * 40; m.renderOrder = -5; scene.add(m); });
  // mountains
  scene.add(L.ridgeRing({ radius: 140, height: 70, color: '#34558a', snow: '#eaf5ff', seed: 21, rough: 1.4 }));
  scene.add(L.ridgeRing({ radius: 75, height: 30, color: '#4a6ea3', snow: '#f4faff', seed: 33, rough: 2.2 }));
  const snowGround = L.mesh(new THREE.CircleGeometry(300, 48), std('#c9dcee', .9), 0, -.15, 0, { cast: false }); snowGround.rotation.x = -Math.PI / 2; T.add(snowGround);

  // lights
  scene.add(new THREE.HemisphereLight('#9fd0ff', '#1a3050', .55));
  const moon = new THREE.DirectionalLight('#dff3ff', 2.2); moon.position.set(-10, 18, -14); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 }); moon.shadow.bias = -.0005; moon.shadow.normalBias = .03; scene.add(moon);

  // materials
  const ice = L.phys('#8cc6ec', { roughness: .12, metalness: 0, transparent: true, opacity: .55, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false });
  const iceSolid = L.phys('#7fb6dc', { roughness: .18, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 1.4, normalMap: L.noiseNormal(256, 4, 1.4, 3), sheen: .3, sheenColor: new THREE.Color('#e8f7ff') });
  const packed = std('#e9f4fb', .65, 0, { normalMap: L.noiseNormal(256, 10, 1.2, 8) });
  const silver = std('#d7e3ee', .25, 1);
  const glowCyan = L.emis('#7ff0ff', 2.4);

  // floor: mirror + frosted overlay
  const mirror = L.mirror(Reflector, new THREE.CircleGeometry(14, 64), { textureWidth: 1024, textureHeight: 1024, color: '#6d8fb4', multisample: 4 }); mirror.rotation.x = -Math.PI / 2; T.add(mirror);
  const frost = L.mesh(new THREE.CircleGeometry(14, 64), L.phys('#ffffff', { map: frostTex(), transparent: true, opacity: .26, roughness: .35, clearcoat: 1, depthWrite: false }), 0, .01, 0, { cast: false }); frost.rotation.x = -Math.PI / 2; T.add(frost);
  // floor rim ring
  const ringFloor = L.mesh(new THREE.RingGeometry(14, 16, 64), packed, 0, .02, 0, { cast: false }); ringFloor.rotation.x = -Math.PI / 2; T.add(ringFloor);

  // dais (hex steps)
  const stepR = [4.9, 4.15, 3.45], stepH = .26; stepR.forEach((R, i) => { const s = L.slab(L.polyShape(6, R, Math.PI / 6), stepH, iceSolid, { bevel: .03, curveSegments: 1 }); s.position.y = i * stepH; T.add(s);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(R + .02, .012, 4, 6), glowCyan); edge.rotation.x = Math.PI / 2; edge.rotation.z = Math.PI / 6; edge.position.y = (i + 1) * stepH + .03; T.add(edge); });
  const DY = stepR.length * stepH + .03;

  // table: hex crystal slab on crystal pedestal
  const TY = DY + .82; const tbl = new THREE.Group();
  const top = L.slab(L.polyShape(6, 1.72, Math.PI / 6), .14, L.phys('#d6f0ff', { roughness: .05, transmission: .6, thickness: .5, ior: 1.31, clearcoat: 1, envMapIntensity: 1.5, transparent: true }), { bevel: .03, curveSegments: 1 }); top.position.y = TY - .17; tbl.add(top);
  const fg = L.normUV(new THREE.ShapeGeometry(L.polyShape(6, 1.6, Math.PI / 6))); fg.rotateX(-Math.PI / 2);
  tbl.add(L.mesh(fg, std('#ffffff', .55, 0, { map: fieldTex() }), 0, TY + .004, 0, { cast: false }));
  const trimS = L.polyShape(6, 1.76, Math.PI / 6); trimS.holes.push(L.polyShape(6, 1.6, Math.PI / 6)); const trim = L.slab(trimS, .035, silver, { curveSegments: 1 }); trim.position.y = TY - .02; tbl.add(trim);
  const cg = crystalGeo(1, .2); const pm = []; for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2, d = r() * .55; pm.push(mtx(Math.cos(a) * d * .8, DY, Math.sin(a) * d * .8, (r() - .5) * .35, r() * 3, (r() - .5) * .35, .8 + r() * .6, .38 + r() * .1, .8 + r() * .6)); }
  tbl.add(instanced(cg, iceSolid, pm));
  tbl.add(cyl(.55, .75, .12, 6, silver, 0, DY + .06, 0));
  // racks: silver rails with crystal studs
  [0, -Math.PI / 2, Math.PI, Math.PI / 2].forEach((a, i) => { const g = new THREE.Group(); const len = i ? 1.05 : 1.5; g.add(box(len, .04, .09, silver, 0, .02, 0)); g.add(box(len, .06, .02, L.emis('#9ff3ff', 1.2), 0, .03, .05)); g.position.set(Math.sin(a) * 1.33, TY, Math.cos(a) * 1.33); g.rotation.y = a; tbl.add(g); });
  T.add(tbl);

  // thrones
  const cg2 = crystalGeo(1, .1, 6);
  [0, -Math.PI / 2, Math.PI, Math.PI / 2].forEach((a, i) => {
    const g = new THREE.Group(); g.add(box(.85, .5, .7, iceSolid, 0, .25, 0)); g.add(box(.9, .07, .75, packed, 0, .53, 0));
    if (i) { g.add(box(.9, 1.6, .18, iceSolid, 0, 1.05, .35)); [[-.32, 1.7, .55], [0, 2.05, .75], [.32, 1.7, .55]].forEach(([x, y, s]) => { const c = new THREE.Mesh(cg2, iceSolid); c.position.set(x, y - .1, .35); c.scale.set(1, s, 1); g.add(c); }); g.add(box(.6, .05, .04, glowCyan, 0, 1.7, .25)); }
    else { g.add(box(.9, .5, .16, iceSolid, 0, .8, .36)); }
    g.position.set(Math.sin(a) * 2.35, DY, Math.cos(a) * 2.35); g.rotation.y = a; L.shadowsOn(g); T.add(g);
  });

  // pillars + walls
  const NP = 12, PR = 11.5, PH = 15;
  const pillarMat = L.phys('#8ec8ee', { roughness: .08, transparent: true, opacity: .7, clearcoat: 1, envMapIntensity: 1.8, emissive: '#2a6fa8', emissiveIntensity: .25 });
  const wallMat = L.phys('#6f9fc8', { roughness: .2, clearcoat: 1, envMapIntensity: 1.3, normalMap: L.noiseNormal(256, 3, 2, 12), normalScale: new THREE.Vector2(.6, .6) });
  const paneMat = L.phys('#dff1ff', { roughness: .45, transparent: true, opacity: .42, envMapIntensity: 1.2, side: THREE.DoubleSide, depthWrite: false, map: frostTex() });
  for (let i = 0; i < NP; i++) {
    const a = (i + .5) / NP * Math.PI * 2; const x = Math.sin(a) * PR, z = Math.cos(a) * PR;
    const p = L.mesh(new THREE.CylinderGeometry(.55, .8, PH, 6), pillarMat, x, PH / 2, z); p.rotation.y = a; T.add(p);
    T.add(cyl(.12, .12, PH, 8, glowCyan, x, PH / 2, z));
    const base = L.mesh(new THREE.CylinderGeometry(1.1, 1.25, .6, 6), wallMat, x, .3, z); T.add(base);
    const cap = new THREE.Mesh(cg2, iceSolid); cap.position.set(x, PH, z); cap.scale.set(9, 2.2, 9); cap.castShadow = true; T.add(cap);
    // wall bay with arch opening
    const b = (i + 1) / NP * Math.PI * 2; const bx = Math.sin(b) * (PR + .4), bz = Math.cos(b) * (PR + .4); const bw = 2 * Math.sin(Math.PI / NP) * (PR + .4) + .2;
    const sh = new THREE.Shape(); sh.moveTo(-bw / 2, 0); sh.lineTo(bw / 2, 0); sh.lineTo(bw / 2, PH); sh.lineTo(-bw / 2, PH); sh.closePath();
    const hole = new THREE.Path(); const aw = bw * .36, ah = PH * .68; hole.moveTo(-aw, .0); hole.lineTo(aw, 0); hole.lineTo(aw, ah - aw); hole.absarc(0, ah - aw, aw, 0, Math.PI, false); hole.lineTo(-aw, 0); sh.holes.push(hole);
    const wg = new THREE.ExtrudeGeometry(sh, { depth: .8, bevelEnabled: false, curveSegments: 20 }); wg.translate(0, 0, -.4);
    const wall = L.mesh(wg, wallMat, bx, 0, bz); wall.rotation.y = b; T.add(wall);
    const backSide = Math.cos(b) < -.2; // openings toward the mountains
    if (!backSide) { const pg = new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-aw, 0); s.lineTo(aw, 0); s.lineTo(aw, ah - aw); s.absarc(0, ah - aw, aw, 0, Math.PI, false); s.closePath(); return s; })(), 20); L.normUV(pg); const pane = L.mesh(pg, paneMat, bx, 0, bz, { cast: false }); pane.rotation.y = b; T.add(pane); }
    else { // balcony icicles on the open arch
      for (let k = 0; k < 7; k++) { const t = (k + .5) / 7 * Math.PI; const ix = Math.cos(t) * aw, iy = ah - aw + Math.sin(t) * aw; const ic = new THREE.Mesh(new THREE.ConeGeometry(.08, .6 + r() * .6, 6), iceSolid); ic.rotation.x = Math.PI; const v = new THREE.Vector3(ix, iy - .4, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), b); ic.position.set(bx + v.x, v.y, bz + v.z); T.add(ic); }
    }
  }
  // ring beam + dome ribs
  const ringBeam = new THREE.Mesh(new THREE.TorusGeometry(PR, .45, 8, 72), wallMat); ringBeam.rotation.x = Math.PI / 2; ringBeam.position.y = PH + .2; T.add(ringBeam);
  for (let i = 0; i < NP; i++) { const a = (i + .5) / NP * Math.PI * 2; const pts = []; for (let k = 0; k <= 14; k++) { const t = k / 14 * Math.PI / 2; const R = Math.cos(t) * PR; pts.push(new THREE.Vector3(Math.sin(a) * Math.max(R, 2.6), PH + Math.sin(t) * 8, Math.cos(a) * Math.max(R, 2.6))); } T.add(L.tube(pts, .22, pillarMat, 28, 6)); }
  const oculus = new THREE.Mesh(new THREE.TorusGeometry(2.6, .35, 8, 36), wallMat); oculus.rotation.x = Math.PI / 2; oculus.position.y = PH + 8; T.add(oculus);
  const domeGlass = L.mesh(new THREE.SphereGeometry(PR, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2 * .78), L.phys('#cfeaff', { transparent: true, opacity: .1, roughness: .1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2 }), 0, PH, 0, { cast: false, receive: false }); domeGlass.scale.y = 8 / PR; T.add(domeGlass);

  // banners from ring beam
  const banTex = canvasTex(128, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#e9f3fb'); gr.addColorStop(1, '#a9c8e2'); g.fillStyle = gr; g.fillRect(0, 0, 128, 512); g.fillStyle = '#5aa8e0'; g.fillRect(0, 0, 128, 18); g.fillRect(0, 470, 128, 42); g.strokeStyle = '#3a8fd0'; snowflake(g, 64, 230, 44, 5); g.fillStyle = '#e9f3fb'; g.beginPath(); g.moveTo(0, 512); g.lineTo(64, 470); g.lineTo(128, 512); g.fill(); }, { wrap: false });
  for (let i = 0; i < NP; i++) { const a = (i + 1) / NP * Math.PI * 2; if (Math.cos(a) < -.2) continue; const bn = L.mesh(new THREE.PlaneGeometry(1.4, 5.4), std('#fff', .7, .1, { map: banTex, side: THREE.DoubleSide, transparent: true, alphaTest: .5 }), Math.sin(a) * (PR - .3), PH - 2.9, Math.cos(a) * (PR - .3)); bn.rotation.y = a + Math.PI; T.add(bn); }

  // icicle chandelier
  const chand = new THREE.Group(); const cy = 8.2; chand.add(new THREE.Mesh(new THREE.TorusGeometry(1.6, .06, 6, 48), silver).rotateX(Math.PI / 2)); chand.add(new THREE.Mesh(new THREE.TorusGeometry(.9, .05, 6, 36), silver).rotateX(Math.PI / 2).translateZ(.35));
  const icm = []; for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; const R = k % 2 ? 1.6 : .9; const len = .5 + r() * .9; icm.push(mtx(Math.cos(a) * R, -len / 2 - (k % 2 ? 0 : .35), Math.sin(a) * R, Math.PI, 0, 0, 1, len, 1)); }
  chand.add(instanced(new THREE.ConeGeometry(.06, 1, 6), L.phys('#e6f7ff', { emissive: '#8fe9ff', emissiveIntensity: .9, roughness: .1 }), icm, null, { cast: false }));
  for (let k = 0; k < 4; k++) chand.add(L.mesh(new THREE.CylinderGeometry(.01, .01, PH + 8 - cy), silver, Math.cos(k * Math.PI / 2) * 1.6, (PH + 8 - cy) / 2, Math.sin(k * Math.PI / 2) * 1.6, { cast: false }));
  chand.position.y = cy; T.add(chand);
  const cl = new THREE.PointLight('#9be8ff', 8, 14, 1.6); cl.position.set(0, cy - .6, 0); T.add(cl);
  const key = new THREE.SpotLight('#f2fbff', 40, 16, .32, .5, 1.2); key.position.set(0, PH + 4, 2); key.target.position.set(0, TY, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.002; key.shadow.normalBias = .04; T.add(key, key.target);
  [[6, 1.2, 6], [-6, 1.2, 6], [6, 1.2, -6], [-6, 1.2, -6]].forEach(([x, y, z]) => { const p = new THREE.PointLight('#4fd8ff', 4, 9, 1.8); p.position.set(x, y, z); T.add(p); });

  // light shaft from oculus
  const shaftMat = new THREE.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: .04, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.8, PH + 8, 32, 1, true), shaftMat); shaft.position.y = (PH + 8) / 2; T.add(shaft);

  // crystal clusters around hall
  const cm = []; for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2, d = 9.2 + r() * 1.4; const cx = Math.sin(a) * d, cz = Math.cos(a) * d; if (cz > 3 && Math.abs(cx) < 4) continue; for (let k = 0; k < 5; k++) cm.push(mtx(cx + (r() - .5) * .8, 0, cz + (r() - .5) * .8, (r() - .5) * .9, r() * 3, (r() - .5) * .9, .6 + r() * .7, .7 + r() * 1.6, .6 + r() * .7)); }
  T.add(instanced(cg, L.phys('#9fdcff', { roughness: .1, clearcoat: 1, emissive: '#2f8fd0', emissiveIntensity: .35, envMapIntensity: 1.6 }), cm));
  // snow drifts by walls
  const dm = []; for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2; dm.push(mtx(Math.sin(a) * (12.6 + r()), 0, Math.cos(a) * (12.6 + r()), 0, r() * 3, 0, 1.2 + r() * 1.5, .35 + r() * .3, 1.2 + r() * 1.5)); }
  T.add(instanced(L.displace(new THREE.SphereGeometry(1, 12, 8), .2, 1.5, 4, true), packed, dm));

  // snowfall
  const NS = 1600; const sg = new THREE.BufferGeometry(); const sp = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 9; sp[i * 3] = Math.cos(a) * d; sp[i * 3 + 1] = r() * 22; sp[i * 3 + 2] = Math.sin(a) * d; }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: .06, map: L.glowTex(), transparent: true, depthWrite: false, color: '#ffffff', opacity: .85 })); T.add(snow);

  return {
    table: { y: TY, rig: { y: TY + .006, seatR: 1.33, draw: [-.36, 0], discard: [.26, 0], accent: '#7ff0ff', plateY: .8, lean: .38, oppLean: .5 } },
    cam: { az: .26, el: .34, dist: 7.4, lift: .4, tz: -.3, wideDist: 10.2, wideEl: .16, wideLift: 2.6, wideAz: .45 },
    post: { exposure: .92, bloom: .65, bloomThreshold: .82, bloomRadius: .6, vignette: .45, tint: '#f2f9ff', lift: '#061226', sat: 1.0, fadeColor: '#050c1c' },
    envFrom: [0, 4, 6], envIntensity: .75,
    update(dt, t) {
      sky.userData.update(t); aur.uniforms.time.value = t;
      const p = sg.attributes.position; for (let i = 0; i < NS; i++) { let y = p.getY(i) - dt * (.35 + (i % 7) * .05); if (y < 0) y = 22; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * .5 + i) * dt * .1); } p.needsUpdate = true;
      chand.rotation.y = t * .05; shaftMat.opacity = .035 + Math.sin(t * .4) * .01;
    },
  };
}
