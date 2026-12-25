// Rendu 3D de « The Wolf of Great Deals » : le jeu (game.js) garde toute sa logique,
// ce module dessine son monde en Three.js (loup, chiens, renards et fermier sculptés, bâtiments et arbres en volume,
// sol peint du jeu projeté au sol). La toile 2D par-dessus ne garde que les textes, flèches et effets d'écran.
// Unités : 1 unité 3D = 1 pixel du monde 2D ; x = x, z = y du jeu.
import {THREE, S as CS, loadQuality, MOBILE} from './core.js';
import {makeWolf, animWolf, buildQuad, buildFarmer} from './models.js';
import {T} from './world.js';

loadQuality();
const Q = CS.Q;
let LL = null, renderer, scene, camera, sun, hemi, groundMesh, gCvs, gCtx, gTex;
const PITCH = 52 * Math.PI / 180, FOV = 34;
const v3 = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const zoneObjs = [];      // [objet, zone] pour masquer les zones fermées
const R3D = window.R3D = { ready: false, w2s, frame };

/* ---------- matériaux ---------- */
const MAT = {};
const mat = (k, o) => MAT[k] || (MAT[k] = new THREE.MeshStandardMaterial(Object.assign({ roughness: .85 }, o)));
const col = c => new THREE.Color(c);
function texM(name, rep, color) { const t = T(name, 1).clone(); t.needsUpdate = true; t.repeat.set(rep, rep); return new THREE.MeshStandardMaterial({ map: t, color: color || '#ffffff', roughness: .9 }); }

/* ---------- démarrage : attend game.js ---------- */
function wait() { if (window.LL3D && window.LL3D.rects && window.LL3D.rects.length) init(); else setTimeout(wait, 60); }

function init() {
  LL = window.LL3D;
  const cvs = document.getElementById('g3d');
  renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: !MOBILE, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr || 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !!Q.shadow; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  scene.background = col('#9cc6e8'); scene.fog = new THREE.Fog('#9cc6e8', 1500, 3200);
  camera = new THREE.PerspectiveCamera(FOV, 1, 20, 6000);
  hemi = new THREE.HemisphereLight('#dff0ff', '#5a6a3a', 1.15); scene.add(hemi);
  sun = new THREE.DirectionalLight('#fff2d6', 2.1); sun.position.set(-500, 900, -350);
  sun.castShadow = !!Q.shadow; sun.shadow.mapSize.set(Q.map || 1024, Q.map || 1024);
  const sc = sun.shadow.camera; sc.left = -900; sc.right = 900; sc.top = 900; sc.bottom = -900; sc.near = 10; sc.far = 3000; sun.shadow.bias = -.0006; sun.shadow.normalBias = 2;
  scene.add(sun, sun.target);
  // sol : toile peinte par le jeu chaque image (zone vue par la caméra)
  gCvs = document.createElement('canvas'); gCvs.width = MOBILE ? 1024 : 1600; gCvs.height = MOBILE ? 1024 : 1400; gCtx = gCvs.getContext('2d');
  gTex = new THREE.CanvasTexture(gCvs); gTex.colorSpace = THREE.SRGBColorSpace; gTex.anisotropy = 4;
  groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 }));
  groundMesh.rotation.x = -Math.PI / 2; groundMesh.receiveShadow = true; scene.add(groundMesh);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(LL.W_WORLD + 6000, LL.H_WORLD + 6000), new THREE.MeshStandardMaterial({ color: '#4d6b3a', roughness: 1 }));
  under.rotation.x = -Math.PI / 2; under.position.set(LL.W_WORLD / 2, -2, LL.H_WORLD / 2); under.receiveShadow = true; scene.add(under);
  buildStatic();
  buildDynamic();
  addEventListener('resize', resize); resize();
  R3D.ready = true;
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }

/* ---------- caméra ---------- */
function placeCamera() {
  const G = LL.G, VH = LL.VH, SC = LL.SCALE;
  const visH = Math.min(VH, LL.VW * 1.25) / SC * 1.22, D = visH * Math.sin(PITCH) / (2 * Math.tan(FOV * Math.PI / 360));
  const sh = G.shake > 0 ? (Math.random() - .5) * G.shake : 0;
  const tx = G.cam.x + sh, tz = G.cam.y + 40;
  camera.position.set(tx, D * Math.sin(PITCH), tz + D * Math.cos(PITCH));
  camera.lookAt(tx, 0, tz); camera.updateMatrixWorld();
  scene.fog.near = D * 1.1; scene.fog.far = D * 2.6;
  sun.position.set(tx - 420, 900, tz - 520); sun.target.position.set(tx, 0, tz); sun.target.updateMatrixWorld();
}
function w2s(x, y, h) {
  v3.set(x, h || 0, y).project(camera);
  return { x: (v3.x + 1) / 2 * LL.VW, y: (1 - v3.y) / 2 * LL.VH, z: v3.z };
}
// zone du sol vue à l'écran (coins de l'écran projetés sur le sol)
function groundRect() {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1]]) {
    ray.setFromCamera({ x: sx, y: sy }, camera);
    if (!ray.ray.intersectPlane(plane, v3)) { v3.copy(camera.position); v3.z -= 2500; }
    x0 = Math.min(x0, v3.x); x1 = Math.max(x1, v3.x); z0 = Math.min(z0, v3.z); z1 = Math.max(z1, v3.z);
  }
  const pad = 60; x0 -= pad; z0 -= pad; x1 += pad; z1 += pad;
  // limite la profondeur peinte (au loin, le brouillard et le sol uni prennent le relais)
  z0 = Math.max(z0, z1 - 2600);
  return [Math.max(-400, x0), Math.max(-400, z0), Math.min(LL.W_WORLD + 400, x1), Math.min(LL.H_WORLD + 400, z1)];
}
function paintGround() {
  const [x0, z0, x1, z1] = groundRect(), w = x1 - x0, h = z1 - z0;
  const k = Math.min(gCvs.width / w, gCvs.height / h, 1);
  gCtx.setTransform(1, 0, 0, 1, 0, 0); gCtx.clearRect(0, 0, gCvs.width, gCvs.height);
  LL.paintGround3D(gCtx, x0, z0, x1, z1, k);
  const uw = w * k / gCvs.width, uh = h * k / gCvs.height;
  gTex.repeat.set(uw, uh); gTex.offset.set(0, 1 - uh); gTex.needsUpdate = true;
  groundMesh.scale.set(w, h, 1); groundMesh.position.set(x0 + w / 2, 0, z0 + h / 2);
}

/* ---------- décor fixe ---------- */
function add(o, zone) { scene.add(o); if (zone != null) zoneObjs.push([o, zone]); return o; }
function shadowAll(o) { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; }
function box(w, h, d, m) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return new THREE.Mesh(g, m); }
function roofPrism(w, h, d, m) { const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 8, 0); sh.lineTo(w / 2 + 8, 0); sh.lineTo(0, h); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: d + 16, bevelEnabled: false }); g.translate(0, 0, -d / 2 - 8); return new THREE.Mesh(g, m); }
function label(txt, sub, colr) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = 'rgba(70,44,24,.92)'; x.strokeStyle = '#2a1a0e'; x.lineWidth = 8; x.beginPath(); x.roundRect(6, 6, 500, 148, 26); x.fill(); x.stroke();
  x.fillStyle = colr || '#ffe9c2'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 54px system-ui,Segoe UI,Roboto,sans-serif'; x.fillText(txt, 256, sub ? 58 : 80, 470);
  if (sub) { x.font = '700 40px system-ui,Segoe UI,Roboto,sans-serif'; x.fillStyle = '#ffd98a'; x.fillText(sub, 256, 116, 470); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(150, 47, 1); s.renderOrder = 5; s.userData.txt = txt + '|' + (sub || ''); return s;
}
const ICO = {};
function icoTex(e) { if (ICO[e]) return ICO[e]; const t = new THREE.CanvasTexture(LL.emoCanvas(e, 128)); t.colorSpace = THREE.SRGBColorSpace; return ICO[e] = t; }
function iconSprite(e, size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: icoTex(e), transparent: true, alphaTest: .05 })); s.scale.set(size, size, 1); s.center.set(.5, 0); return s; }

const WALL_H = { warehouse: 70, barn: 74, house: 56, cabin: 50, chalet: 58, hut: 44, bakery: 60, kitchen: 60, beachhut: 46 };
function buildingMesh(b) {
  const { x, y, w, h } = b, g = new THREE.Group(); g.position.set(x + w / 2, 0, y + h / 2);
  const k = b.kind;
  if (k === 'den') {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8cbf5a', roughness: .95 }));
    m.scale.set(w * .55, 95, h * .62); g.add(m);
    const door = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 10, 20, 1, false, 0, Math.PI), mat('door', { color: '#5a3a22' })); door.rotation.x = Math.PI / 2; door.rotation.z = Math.PI; door.position.set(0, 2, h * .58); door.scale.set(1, 1, 1.4); g.add(door);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(28, 5, 8, 20, Math.PI), mat('stone', { color: '#8d8a80' })); rim.position.set(0, 0, h * .6); g.add(rim);
  } else if (k === 'well') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(20, 22, 26, 16, 1, true), texM('mur_pierre', 1)); base.position.y = 13; g.add(base);
    const water = new THREE.Mesh(new THREE.CircleGeometry(19, 16), mat('wellw', { color: '#3f86a8', roughness: .2 })); water.rotation.x = -Math.PI / 2; water.position.y = 18; g.add(water);
    for (const sx of [-1, 1]) { const p = box(4, 56, 4, mat('wood', { color: '#7a5532' })); p.position.x = sx * 19; g.add(p); }
    const r = roofPrism(40, 16, 22, mat('roofr', { color: '#a24a3a' })); r.position.y = 56; g.add(r);
  } else if (k === 'stall') {
    const counter = box(w * .9, 26, h * .5, mat('wood2', { color: '#9a6a3c' })); counter.position.z = h * .15; g.add(counter);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = box(4, 64, 4, mat('wood', { color: '#7a5532' })); p.position.set(sx * w * .42, 0, sz * h * .3); g.add(p); }
    const c = document.createElement('canvas'); c.width = 64; c.height = 8; const cx = c.getContext('2d'); for (let i = 0; i < 8; i++) { cx.fillStyle = i % 2 ? '#fff4e0' : (b.zone % 2 ? '#d9493a' : '#3a7ad9'); cx.fillRect(i * 8, 0, 8, 8); }
    const st = new THREE.CanvasTexture(c); st.colorSpace = THREE.SRGBColorSpace;
    const can = new THREE.Mesh(new THREE.BoxGeometry(w * .95, 5, h * .75), new THREE.MeshStandardMaterial({ map: st })); can.position.y = 66; can.rotation.x = -.18; g.add(can);
  } else if (k === 'mill') {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(w * .3, w * .38, 120, 14), texM('mur_pierre', 2, '#e8dcc8')); t.position.y = 60; g.add(t);
    const r = new THREE.Mesh(new THREE.ConeGeometry(w * .36, 40, 14), mat('roofr', { color: '#a24a3a' })); r.position.y = 140; g.add(r);
    const bl = new THREE.Group(); bl.position.set(0, 110, w * .34); for (let i = 0; i < 4; i++) { const a = box(10, 80, 2, mat('sail', { color: '#f2ead8' })); a.rotation.z = i * Math.PI / 2; bl.add(a); } g.add(bl); g.userData.spin = bl;
  } else if (k === 'castle') {
    const body = box(w * .8, 120, h * .7, texM('mur_pierre', 4, '#d8d2c4')); g.add(body);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(34, 38, 170, 14), texM('mur_pierre', 2, '#d8d2c4')); tw.position.set(sx * w * .42, 85, sz * h * .36); g.add(tw);
      const cn = new THREE.Mesh(new THREE.ConeGeometry(42, 70, 14), mat('roofb', { color: '#3c56a8' })); cn.position.set(sx * w * .42, 205, sz * h * .36); g.add(cn);
    }
    const gate = box(60, 70, 6, mat('door', { color: '#5a3a22' })); gate.position.z = h * .36; g.add(gate);
  } else if (k === 'igloo') {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('snow', { color: '#f4f8ff', roughness: .6 })); m.scale.set(w * .5, 60, h * .55); g.add(m);
  } else if (k === 'crystal') {
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(14 + i * 3, 60 + i * 22, 6), mat('cry', { color: '#8fd8ff', emissive: '#3a8ac8', emissiveIntensity: .6, roughness: .2, metalness: .1 })); c.position.set((i - 1.5) * w * .18, 30 + i * 11, (i % 2) * 14 - 7); c.rotation.z = (i - 1.5) * .15; g.add(c); }
  } else if (k === 'lavarock') {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), mat('lava', { color: '#3a2a28', emissive: '#c8461a', emissiveIntensity: .35 })); m.scale.set(w * .45, 50, h * .5); m.position.y = 25; g.add(m);
  } else if (k === 'tbsite') {
    const f = box(w, 6, h, mat('plank', { color: '#b08a5a' })); g.add(f);
  } else if (k === 'works') {
    const BD = LL.BUILDINGS.find(z => z.id === b.id), built = !!LL.S.works[b.id];
    if (built) {
      const wall = box(w * .92, 56, h * .8, texM('bois_grange', 2, '#e0c49a')); g.add(wall);
      const r = roofPrism(w * .92, 36, h * .8, texM('tuiles', 2, '#c8644a')); r.position.y = 56; g.add(r);
      const d = box(22, 34, 3, mat('door', { color: '#5a3a22' })); d.position.z = h * .4 + 1; g.add(d);
    } else { const f = box(w * .9, 5, h * .8, mat('plank', { color: '#b08a5a' })); g.add(f); for (const sx of [-1, 1]) { const p = box(4, 40, 4, mat('wood', { color: '#7a5532' })); p.position.x = sx * w * .4; g.add(p); } }
    const lab = label(BD ? BD.n.toUpperCase() : 'ATELIER', built ? '' : LL.L('À construire', 'To build')); lab.position.set(0, built ? 120 : 70, 0); g.add(lab);
    g.userData.works = b.id; g.userData.built = built;
  } else {
    const wh = WALL_H[k] || 54;
    const wall = box(w * .94, wh, h * .82, new THREE.MeshStandardMaterial({ color: b.wall || '#e8d8b8', roughness: .9 })); g.add(wall);
    const r = roofPrism(w * .94, wh * .62, h * .82, new THREE.MeshStandardMaterial({ map: T('tuiles', 2), color: b.roof || '#b85a40', roughness: .85 })); r.position.y = wh; g.add(r);
    const d = box(20, 32, 3, mat('door', { color: '#5a3a22' })); d.position.z = h * .41 + 1; g.add(d);
    for (const sx of [-1, 1]) { const wi = box(16, 16, 2, mat('win', { color: '#ffe7a0', emissive: '#ffb84a', emissiveIntensity: .0 })); wi.position.set(sx * w * .27, wh * .45, h * .41 + 1); g.add(wi); }
  }
  return shadowAll(g);
}

// arbres en instances : tronc + feuillage selon le type
const TREE_SPEC = {
  oak: { trunk: '#6b4a2e', leaf: '#4f8a3a', cone: false }, round: { trunk: '#6b4a2e', leaf: '#5d9a40' }, golden: { trunk: '#6b4a2e', leaf: '#e0b43a' },
  pine: { trunk: '#5a3e26', leaf: '#2f6a3c', cone: true }, snowpine: { trunk: '#5a3e26', leaf: '#dfe9ef', cone: true }, palm: { trunk: '#8a6a44', leaf: '#4f9a4a', palm: true },
  dead: { trunk: '#6a5a4a', leaf: null }, candy: { trunk: '#f0d0e0', leaf: '#ff9ccf' }, cloud: { trunk: '#d8d0c8', leaf: '#ffffff' },
};
function buildTrees() {
  const groups = {};
  for (const t of LL.trees) { const k = TREE_SPEC[t.type] ? t.type : 'oak'; (groups[k + '|' + t.zone] = groups[k + '|' + t.zone] || { k, zone: t.zone, list: [] }).list.push(t); }
  const dummy = new THREE.Object3D(), c = new THREE.Color();
  const trunkG = new THREE.CylinderGeometry(5, 8, 1, 7); trunkG.translate(0, .5, 0);
  const leafG = new THREE.IcosahedronGeometry(1, 1), coneG = new THREE.ConeGeometry(1, 1, 8); coneG.translate(0, .5, 0);
  for (const gk in groups) {
    const { k, zone, list } = groups[gk], sp = TREE_SPEC[k];
    const trunks = new THREE.InstancedMesh(trunkG, mat('trunk' + k, { color: sp.trunk }), list.length);
    let leaves = null, leaves2 = null;
    if (sp.leaf) { leaves = new THREE.InstancedMesh(sp.cone ? coneG : leafG, mat('leaf' + k, { color: '#ffffff', roughness: .8 }), list.length); if (sp.cone) leaves2 = new THREE.InstancedMesh(coneG, mat('leaf' + k), list.length); }
    list.forEach((t, i) => {
      const s = (t.s || 1) * 1.15, th = sp.palm ? 95 * s : sp.cone ? 34 * s : 42 * s;
      dummy.position.set(t.x, 0, t.y); dummy.rotation.set(0, t.ph || 0, 0); dummy.scale.set(s, th, s); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
      if (leaves) {
        c.set(sp.leaf).offsetHSL(((t.v || 0) - 1) * .02, 0, ((t.j || 0)) * .25);
        if (sp.cone) {
          dummy.position.set(t.x, th * .7, t.y); dummy.scale.set(38 * s, 70 * s, 38 * s); dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix); leaves.setColorAt(i, c);
          dummy.position.set(t.x, th * .7 + 45 * s, t.y); dummy.scale.set(27 * s, 52 * s, 27 * s); dummy.updateMatrix(); leaves2.setMatrixAt(i, dummy.matrix); leaves2.setColorAt(i, c);
        } else if (sp.palm) {
          dummy.position.set(t.x, th, t.y); dummy.scale.set(46 * s, 14 * s, 46 * s); dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix); leaves.setColorAt(i, c);
        } else {
          dummy.position.set(t.x, th + 22 * s, t.y); dummy.scale.set(40 * s, 36 * s, 40 * s); dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix);
          if (t.fruit && k !== 'golden') c.offsetHSL(0, .05, .03); leaves.setColorAt(i, c);
        }
      }
    });
    for (const m of [trunks, leaves, leaves2]) if (m) { m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); add(m, zone); }
  }
  // buissons
  const bz = {}; for (const b of LL.bushes) (bz[b.zone] = bz[b.zone] || []).push(b);
  for (const z in bz) {
    const list = bz[z], m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat('bush', { color: '#ffffff', roughness: .85 }), list.length);
    list.forEach((b, i) => { dummy.position.set(b.x, b.r * .45, b.y); dummy.rotation.set(0, i, 0); dummy.scale.set(b.r * 1.05, b.r * .75, b.r * .95); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); c.set(b.berry ? '#4a8a3c' : '#3f7a34').offsetHSL(0, 0, (i % 5) * .012); m.setColorAt(i, c); });
    m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); add(m, +z);
  }
}
function buildProps() {
  const posts = [], rails = [], bits = [];
  for (const p of LL.props) {
    if (p.t === 'fenceH' || p.t === 'fenceV') {
      const n = Math.max(1, Math.round(p.len / 40));
      for (let i = 0; i <= n; i++) { const f = i / n; posts.push([p.t === 'fenceH' ? p.x + p.len * f : p.x, p.t === 'fenceH' ? p.y : p.y - p.len + p.len * f]); }
      rails.push(p);
    } else if (p.t === 'woodpile' || p.t === 'barrel') {
      const m = p.t === 'barrel' ? new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 26, 12), mat('barrel', { color: '#8a5a32' })) : box(30, 16, 18, mat('logs', { color: '#8a6038' }));
      m.position.set(p.x, p.t === 'barrel' ? 13 : 0, p.y); bits.push([shadowAll(m), p.zone]);
    } else if (p.t === 'sign') {
      const g = new THREE.Group(); g.add(box(4, 34, 4, mat('wood', { color: '#7a5532' }))); const bd = box(34, 16, 3, mat('wood2', { color: '#9a6a3c' })); bd.position.y = 26; g.add(bd); g.position.set(p.x, 0, p.y); bits.push([shadowAll(g), p.zone]);
    } else if (p.t === 'lighthouse') {
      const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(26, 40, 220, 16), mat('lh', { color: '#f2f0ea' })); t.position.y = 110; g.add(t);
      for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(30 - i * 4.5, 32 - i * 4.5, 22, 16), mat('lhr', { color: '#c8382c' })); r.position.y = 40 + i * 64; g.add(r); }
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(18, 12, 8), mat('lamp', { color: '#fff2b0', emissive: '#ffd34a', emissiveIntensity: 1.2 })); lamp.position.y = 236; g.add(lamp);
      g.position.set(p.x, 0, p.y); bits.push([shadowAll(g), p.zone]);
    }
  }
  if (posts.length) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 30, 6).translate(0, 15, 0), mat('wood', { color: '#7a5532' }), posts.length); const d = new THREE.Object3D(); posts.forEach(([x, z], i) => { d.position.set(x, 0, z); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = true; scene.add(m); }
  for (const p of rails) { for (const hy of [12, 24]) { const r = p.t === 'fenceH' ? box(p.len, 3, 3, mat('rail', { color: '#8a6440' })) : box(3, 3, p.len, mat('rail', { color: '#8a6440' })); r.position.set(p.t === 'fenceH' ? p.x + p.len / 2 : p.x, hy, p.t === 'fenceH' ? p.y : p.y - p.len / 2); r.castShadow = true; add(r, p.zone); } }
  for (const [m, z] of bits) add(m, z);
}
function buildStatic() {
  for (const b of LL.rects) {
    if (b.kind === 'water' || b.kind === 'pool') continue;
    const m = buildingMesh(b); add(m, b.zone); b._m = m;
  }
  buildTrees(); buildProps();
  // panneaux : tanière et dépôt
  denLab = label(LL.L('TANIÈRE', 'DEN'), ''); scene.add(denLab);
  const D = LL.rects.find(r => r.kind === 'den'); if (D) denLab.position.set(D.x + D.w / 2, 120, D.y + D.h / 2);
  // bergerie : grange
  const B = LL.BERG; if (B) { const g = new THREE.Group(); const wall = box(80, 54, 60, mat('barnw', { color: '#a8483a' })); g.add(wall); const r = roofPrism(80, 30, 60, mat('roofd', { color: '#6a3a2a' })); r.position.y = 54; r.rotation.y = Math.PI / 2; g.add(r); g.position.set(B.x + 58, 0, B.y + 90); add(shadowAll(g), 0); }
  updateZones(true);
}
let denLab, denLv = -1;

/* ---------- objets vivants ---------- */
let wolf, dogs = [], foxes = [], farmer, pups = [], itemPool = [], magic = [], extraSpr = {};
const SC = 36;   // échelle des modèles (mètres -> pixels)
function buildDynamic() {
  wolf = makeWolf('#a4a4ae', Q.fur || 3); wolf.root.scale.setScalar(SC); shadowAll(wolf.root); scene.add(wolf.root); wolf._p = { px: LL.P.x, py: LL.P.y, yaw: 0 };
  for (const g of LL.guards) { const v = buildQuad(g.big ? 'dogue' : 'chien'); v.root.scale.multiplyScalar(SC); shadowAll(v.root); scene.add(v.root); dogs.push({ g, v, px: g.x, py: g.y, yaw: 0 }); }
  for (const r of LL.rivals) { const v = buildQuad('lynx'); v.root.scale.multiplyScalar(SC * .9); shadowAll(v.root); scene.add(v.root); foxes.push({ r, v, px: r.x, py: r.y, yaw: 0 }); }
  farmer = buildFarmer(1); farmer.root.scale.multiplyScalar(SC); shadowAll(farmer.root); farmer.root.position.set(LL.MERCHANT.x, 0, LL.MERCHANT.y); farmer.root.rotation.y = .4; scene.add(farmer.root);
  const cart = box(60, 30, 36, mat('wood2', { color: '#9a6a3c' })); cart.position.set(LL.MERCHANT.x - 40, 8, LL.MERCHANT.y + 6); shadowAll(cart); scene.add(cart);
  // arbres magiques des vergers
  for (const o of LL.ORCHS) for (let i = 0; i < LL.ORCH_N; i++) {
    const sp = LL.treeSpot(o, i), g = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(5, 8, 40, 7).translate(0, 20, 0), mat('trunkm', { color: '#6b4a2e' })); g.add(tr);
    const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(30, 1), mat('magic' + o.id, { color: o.id === 'leg' ? '#f0c040' : o.id === 'epic' ? '#b070e0' : '#5ac0a0', emissive: '#332200', emissiveIntensity: .25 })); lf.position.y = 58; g.add(lf);
    g.position.set(sp.x, 0, sp.y); shadowAll(g); g.visible = false; scene.add(g); magic.push({ o, i, g });
  }
}
function spriteFor(e, size) { const s = iconSprite(e, size); scene.add(s); return s; }
function syncItems() {
  const G = LL.G; let n = 0;
  const cam = LL.G.cam, far = 1500;
  for (const it of G.items) {
    if (Math.abs(it.x - cam.x) > far || Math.abs(it.y - cam.y) > far) continue;
    let s = itemPool[n]; const e = LL.itemE(it);
    if (!s) { s = itemPool[n] = spriteFor(e, 34); s.userData.e = e; }
    if (s.userData.e !== e) { s.material.map = icoTex(e); s.material.needsUpdate = true; s.userData.e = e; }
    const big = it.k === 'coin' ? (it.big ? 40 : 26) : it.k === 'scroll' ? 40 : 34;
    s.scale.set(big, big, 1);
    const bob = Math.sin(G.t * 3 + (it.ph || 0)) * 4, dy = (it.drop || 0) * 220;
    s.position.set(it.x, 6 + bob + dy, it.y); s.visible = true; n++;
  }
  for (let i = n; i < itemPool.length; i++) itemPool[i].visible = false;
}
function extra(key, cond, e, x, y, size) {
  let s = extraSpr[key];
  if (!cond) { if (s) s.visible = false; return; }
  if (!s || s.userData.e !== e) { if (s) scene.remove(s); s = extraSpr[key] = spriteFor(e, size); s.userData.e = e; }
  s.visible = true; s.position.set(x, 8 + Math.sin(LL.G.t * 4) * 4, y);
}
function moveActor(a, x, y, dt, rate) {
  const dx = x - a.px, dy = y - a.py, d = Math.hypot(dx, dy); a.px = x; a.py = y;
  const spd = dt > 0 ? d / dt : 0;
  if (d > .3) { const ty = Math.atan2(dx, dy); let df = ty - a.yaw; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2; a.yaw += df * Math.min(1, dt * 12); }
  return spd / (rate || SC);
}
let lastT = 0, zoneT = 0;
function updateZones(force) {
  for (const [o, z] of zoneObjs) o.visible = z == null || LL.unlocked(z);
  for (const d of dogs) d.v.root.visible = LL.unlocked(d.g.zone);
  for (const f of foxes) f.v.root.visible = LL.unlocked(f.r.zone);
  // ateliers construits depuis la dernière fois : on refait le bâtiment
  for (const b of LL.rects) if (b.kind === 'works' && b._m && b._m.userData.built !== !!LL.S.works[b.id]) { scene.remove(b._m); b._m = buildingMesh(b); add(b._m, b.zone); }
  if (denLv !== LL.S.den) { denLv = LL.S.den; const D = LL.rects.find(r => r.kind === 'den'); const p = denLab.position.clone(); scene.remove(denLab); denLab = label(LL.L('TANIÈRE', 'DEN'), LL.L('Niveau ', 'Level ') + LL.S.den); denLab.position.copy(p); scene.add(denLab); }
}

/* ---------- image ---------- */
function frame() {
  const G = LL.G, P = LL.P, now = performance.now(), dt = Math.min(.05, lastT ? (now - lastT) / 1000 : .016); lastT = now;
  placeCamera();
  paintGround();
  // jour / nuit
  const N = LL.NIGHT;
  hemi.intensity = 1.15 - N * .75; sun.intensity = 2.1 - N * 1.75; sun.color.setRGB(1, .95 - N * .2, .84 + N * .1);
  const sky = new THREE.Color('#9cc6e8').lerp(col('#1a2540'), N); scene.background = sky; scene.fog.color.copy(sky);
  // loup
  const w = wolf, wp = w._p;
  const spd = moveActor(wp, P.x, P.y, dt);
  w.root.position.set(P.x, 0, P.y); w.root.rotation.y = wp.yaw;
  w.root.visible = G.state === "play";
  animWolf(w, dt, Math.min(16, spd * 1.4), { ground: false, mode: P.hidden ? 'crouch' : 'normal' });
  // chiens
  for (const d of dogs) { if (!d.v.root.visible) continue; const s = moveActor(d, d.g.x, d.g.y, dt); d.v.root.position.set(d.g.x, 0, d.g.y); d.v.root.rotation.y = d.yaw; d.v.anim(dt, Math.min(14, s * 1.3), {}); }
  for (const f of foxes) { if (!f.v.root.visible) continue; const s = moveActor(f, f.r.x, f.r.y, dt); f.v.root.position.set(f.r.x, 0, f.r.y); f.v.root.rotation.y = f.yaw; f.v.anim(dt, Math.min(14, s * 1.3), {}); }
  farmer.anim(dt, 0, {});
  // louveteaux (bergerie)
  const pc = LL.S.pup ? Math.min(5, (LL.S.pupN || 1)) : 0;
  while (pups.length < pc) { const p = makeWolf('#c8c4c0', 2); p.root.scale.setScalar(SC * .45); shadowAll(p.root); scene.add(p.root); pups.push({ w: p, px: 0, py: 0, yaw: 0 }); }
  pups.forEach((p, i) => { const sp = LL.PUPS[i]; if (!sp) return; p.w.root.visible = i < pc; p.w.root.position.set(sp.x, 0, sp.y); p.w.root.rotation.y = Math.sin(G.t * .5 + i) * 1.2; animWolf(p.w, dt, 0, { ground: false, mode: 'normal' }); });
  // objets
  syncItems();
  extra('deal', !!G.deal, '🎁', G.deal && G.deal.x, G.deal && G.deal.y, 46);
  extra('chest', !!G.chest, '🧰', G.chest && G.chest.x, G.chest && G.chest.y, 46);
  extra('order', !!G.order, G.order ? (G.order.ce || G.order.e || '🧑') : '', G.order && G.order.x, G.order && G.order.y, 46);
  extra('lure', !!G.lure, '🌭', G.lure && G.lure.x, G.lure && G.lure.y, 30);
  for (const m of magic) { const tr = LL.orchS(m.o).trees[m.i]; m.g.visible = !!(tr && tr.lv) && LL.unlocked(m.o.zi); if (m.g.visible) m.g.scale.setScalar(.6 + tr.lv * .2); }
  for (const b of LL.rects) if (b._m && b._m.userData.spin) b._m.userData.spin.rotation.z += dt * .8;
  if ((zoneT -= dt) <= 0) { zoneT = 1; updateZones(); }
  renderer.render(scene, camera);
}

setTimeout(wait, 0);
