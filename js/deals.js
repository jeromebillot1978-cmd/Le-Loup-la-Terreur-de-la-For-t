// The Wolf of Great Deals — le jeu : chaparder la nourriture des fermes, fuir les chiens de garde, cultiver,
// cuisiner et agrandir la tanière, dans le monde 3D de Blood Wolf.
import { THREE, S, V, clamp, damp, d2, RR, MOBILE } from './core.js';
import { H, SITES, addCol, pushOut, ENV, nightAmt } from './world.js';
import { buildQuad } from './models.js';
import { burst } from './fx.js';
import { stats, getCamYaw } from './player.js';
import { SFX, setChase } from './audio.js';
import { Platform, Tel, GAME_VERSION } from './platform.js';
import { img, iconURL, iconCanvas } from './icons.js';

export const L = (fr, en) => Platform.lang === 'fr' ? fr : en;
const $ = id => document.getElementById(id);

/* ================= Données ================= */
const FOOD = {
  apple: { fr: 'Pomme', en: 'Apple', p: 4 }, bread: { fr: 'Pain', en: 'Bread', p: 5 }, egg: { fr: 'Œuf', en: 'Egg', p: 5 },
  cheese: { fr: 'Fromage', en: 'Cheese', p: 8 }, sausage: { fr: 'Saucisse', en: 'Sausage', p: 9 },
  wheat: { fr: 'Blé', en: 'Wheat', p: 3 }, carrot: { fr: 'Carotte', en: 'Carrot', p: 5 },
};
const FOOD_ORDER = ['apple', 'bread', 'egg', 'cheese', 'sausage', 'wheat', 'carrot'];
const CROPS = { wheat: { cost: 5, time: 14, lvl: 1 }, carrot: { cost: 10, time: 22, lvl: 2 } };
const RECIPES = [
  { id: 'apple_pie', fr: 'Tarte aux pommes', en: 'Apple Pie', ing: { apple: 2, wheat: 1 }, v: 40 },
  { id: 'wheat_bread', fr: 'Pain de blé', en: 'Wheat Bread', ing: { wheat: 3 }, v: 30 },
  { id: 'cheese_toast', fr: 'Croque au fromage', en: 'Cheese Toast', ing: { bread: 1, cheese: 1 }, v: 45 },
  { id: 'omelette', fr: 'Omelette au fromage', en: 'Cheese Omelette', ing: { egg: 2, cheese: 1 }, v: 55 },
  { id: 'carrot_soup', fr: 'Soupe de carottes', en: 'Carrot Soup', ing: { carrot: 2, egg: 1 }, v: 50 },
  { id: 'hot_dog', fr: 'Hot-dog', en: 'Hot Dog', ing: { bread: 1, sausage: 1 }, v: 60 },
  { id: 'farmer_stew', fr: 'Ragoût du fermier', en: "Farmer's Stew", ing: { sausage: 1, carrot: 1, bread: 1 }, v: 90 },
  { id: 'wolf_feast', fr: 'Festin du Loup', en: "Wolf's Feast", ing: { apple: 1, cheese: 1, sausage: 1, egg: 1, carrot: 1 }, v: 220 },
];
const DEN_COST = [0, 80, 250, 600, 1500], BAG = [4, 6, 8, 10, 12], PLOTS = [2, 4, 6, 8, 8];
const ZONES3 = [
  { id: 'ferme', fr: 'La ferme', en: 'The farm', site: 'farm', r: 44, lvl: 1, foods: ['apple', 'apple', 'bread', 'egg'], dogs: ['chien', 'chien'] },
  { id: 'paturages', fr: 'Les pâturages', en: 'The pastures', site: 'pastA', r: 34, lvl: 2, foods: ['cheese', 'egg', 'apple', 'cheese'], dogs: ['chien', 'chien'] },
  { id: 'elevage', fr: 'Le grand élevage', en: 'The big ranch', site: 'ranch', r: 42, lvl: 3, foods: ['sausage', 'sausage', 'cheese', 'bread'], dogs: ['dogue', 'dogue', 'chien'] },
];
const name = k => L((FOOD[k] || RECIPES.find(r => r.id === k) || {}).fr, (FOOD[k] || RECIPES.find(r => r.id === k) || {}).en);

/* ================= État sauvegardé ================= */
export const G = fresh();
function fresh() { return { v: 3, coins: 30, den: 1, pantry: {}, plots: [], water: 0, cooked: {}, tut: 0, seed: 'wheat', won: false, playTime: 0, day: 1, stats: { stolen: 0, caught: 0, cooked: 0, coinsEarned: 0, deposits: 0 } }; }
export const saveScore = d => d && typeof d === 'object' ? (d.stats ? d.stats.coinsEarned || 0 : 0) + (d.den || 0) * 1000 + (d.playTime || 0) + Object.keys(d.cooked || {}).length * 500 : -1;
export function applySave(d) { if (!d) return; const f = fresh(); Object.assign(G, f, d); G.stats = Object.assign(f.stats, d.stats || {}); }
export function save(now) { Platform.save(G, now); }

/* ================= Objets 3D ================= */
const R = { bag: [], items: [], dogs: [], plots: [], zoneSigns: [], spawnT: {}, bagFullT: 0, heistOn: false, heistT: 0, plotCd: {}, chase: false, hudT: 0, seenT: -99, decor: [], time: 0 };
const M = {};
const mat = (k, o) => M[k] || (M[k] = new THREE.MeshStandardMaterial(Object.assign({ roughness: .7 }, o)));
function spriteTex(draw, w = 128, h = 128) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const tmpV = V();
function clear(x, z, r) { tmpV.set(x, 0, z); const a = tmpV.x, b = tmpV.z; pushOut(tmpV, r); return Math.hypot(tmpV.x - a, tmpV.z - b) < .01; }

function foodMesh(k) {
  const g = new THREE.Group(), m = new THREE.Group(); g.add(m);
  const add = (geo, mt, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; m.add(o); return o; };
  if (k === 'apple') { add(new THREE.SphereGeometry(.22, 16, 12), mat('apple', { color: 0xd8261c, roughness: .35 }), 0, .22); add(new THREE.CylinderGeometry(.015, .02, .12), mat('stem', { color: 0x5a3412 }), 0, .47); add(new THREE.SphereGeometry(.07, 8, 6), mat('leaf', { color: 0x4fae2a }), .07, .48).scale.set(1.4, .4, .8); }
  else if (k === 'bread') { const o = add(new THREE.CapsuleGeometry(.14, .42, 6, 12), mat('bread', { color: 0xd99a4a, roughness: .85 }), 0, .16, 0, 0, Math.PI / 2); o.scale.set(1, 1, .85); }
  else if (k === 'egg') { add(new THREE.SphereGeometry(.15, 14, 12), mat('egg', { color: 0xf6efe0, roughness: .4 }), 0, .2).scale.set(1, 1.3, 1); }
  else if (k === 'cheese') { add(new THREE.CylinderGeometry(.28, .28, .22, 3, 1, false, 0, Math.PI * .6), mat('cheese', { color: 0xf5c63a, roughness: .55 }), 0, .14); }
  else if (k === 'sausage') { add(new THREE.CapsuleGeometry(.08, .4, 6, 10), mat('saus', { color: 0xa8432a, roughness: .45 }), 0, .12, 0, 0, Math.PI / 2 + .3); }
  else if (k === 'carrot') { add(new THREE.ConeGeometry(.09, .42, 10), mat('carrot', { color: 0xec7a1c }), 0, .25, 0, Math.PI, 0); add(new THREE.ConeGeometry(.08, .2, 6), mat('leaf'), 0, .55); }
  else { for (let i = -1; i <= 1; i++) add(new THREE.CylinderGeometry(.02, .02, .55), mat('stalk', { color: 0xd8a83a }), i * .06, .28, 0, 0, i * .15); add(new THREE.SphereGeometry(.07, 8, 6), mat('stalk'), 0, .58).scale.set(1, 2, 1); }
  m.scale.setScalar(1.6);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .75, 28), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: .55, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .05; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.12, .3, 5, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false }));
  beam.position.y = 2.6; g.add(beam);
  g.userData = { m, ring };
  return g;
}

function stall(x, z, yaw, col) {
  const g = new THREE.Group(); g.position.set(x, H(x, z), z); g.rotation.y = yaw;
  const wood = mat('wood', { color: 0x8a5a2e, roughness: .9 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, .14, 1.3), wood); top.position.y = .95; top.castShadow = top.receiveShadow = true; g.add(top);
  for (const [a, b] of [[-1.2, -.55], [1.2, -.55], [-1.2, .55], [1.2, .55]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.12, 2.3, .12), wood); p.position.set(a, 1.15, b); p.castShadow = true; g.add(p); }
  const aw = spriteTex((c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff4e0' : col; c.fillRect(i * w / 8, 0, w / 8, h); } }, 256, 64);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.9, .08, 1.7), new THREE.MeshStandardMaterial({ map: aw, roughness: .8 })); roof.position.y = 2.35; roof.rotation.x = .18; roof.castShadow = true; g.add(roof);
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.5, .32, .5), mat('crate', { color: 0xb57a3e, roughness: .9 })); c.position.set(-.8 + i * .8, 1.18, 0); c.castShadow = true; g.add(c); }
  S.scene.add(g); addCol(x, z, 1.5);
}

function well(x, z) {
  const g = new THREE.Group(); g.position.set(x, H(x, z), z);
  const stone = mat('wstone', { color: 0x9a9384, roughness: .95 });
  const w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.05, .9, 18, 1, true), stone); w.position.y = .45; w.castShadow = true; g.add(w);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, .12, 8, 22), stone); rim.rotation.x = Math.PI / 2; rim.position.y = .9; g.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(.95, 20), new THREE.MeshStandardMaterial({ color: 0x3f8fd0, roughness: .1, metalness: .1 })); water.rotation.x = -Math.PI / 2; water.position.y = .6; g.add(water);
  const wood = mat('wood', { color: 0x8a5a2e });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.14, 2.2, .14), wood); p.position.set(s * .95, 1.6, 0); g.add(p); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.6, .9, 4), mat('roofR', { color: 0xa8392a, roughness: .8 })); roof.position.y = 3.05; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  S.scene.add(g); addCol(x, z, 1.2);
}

function plotMesh(x, z) {
  const g = new THREE.Group(); g.position.set(x, H(x, z), z);
  const soil = new THREE.Mesh(new THREE.BoxGeometry(2.6, .22, 2.6), mat('soil', { color: 0x6a4426, roughness: 1 })); soil.position.y = .08; soil.receiveShadow = true; g.add(soil);
  const wet = new THREE.Mesh(new THREE.BoxGeometry(2.62, .23, 2.62), new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: .35, transparent: true, opacity: 0 })); wet.position.y = .08; g.add(wet);
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(2.4, .06, .16), mat('furrow', { color: 0x4a2e16 })); f.position.set(0, .21, -.8 + i * .8); g.add(f); }
  const crop = new THREE.Group(); g.add(crop);
  const lock = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(iconCanvas('lock', 96)), depthWrite: false })); lock.scale.set(.9, .9, 1); lock.position.y = 1.2; g.add(lock);
  const bub = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false })); bub.scale.set(.9, .9, 1); bub.position.y = 2.3; g.add(bub);
  S.scene.add(g);
  return { g, wet, crop, lock, bub, x, z, shown: '' };
}
const BUB = {};
const bubTex = k => BUB[k] || (BUB[k] = new THREE.CanvasTexture(iconCanvas(k, 96)));
function buildCrop(P) {
  const pl = G.plots[P.i], key = pl && pl.c ? pl.c + pl.s : '';
  if (key === P.shown) return; P.shown = key;
  while (P.crop.children.length) P.crop.remove(P.crop.children[0]);
  if (!pl || !pl.c) return;
  const green = mat('leaf', { color: 0x4fae2a }), gold = mat('stalk', { color: 0xd8a83a }), orange = mat('carrot', { color: 0xec7a1c });
  for (let i = 0; i < 9; i++) {
    const x = -.8 + (i % 3) * .8, z = -.8 + Math.floor(i / 3) * .8, s = pl.s;
    if (s === 0) { const o = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 4), mat('seed', { color: 0x3a2412 })); o.position.set(x, .24, z); P.crop.add(o); continue; }
    if (pl.c === 'wheat') {
      const h = [0, .25, .55, .9][s];
      for (let j = 0; j < 4; j++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(.015, .02, h), s === 3 ? gold : green); o.position.set(x + (j - 1.5) * .08, .2 + h / 2, z + ((j * 7) % 3 - 1) * .06); o.rotation.z = (j - 1.5) * .12; P.crop.add(o);
        if (s === 3) { const e = new THREE.Mesh(new THREE.SphereGeometry(.045, 6, 4), gold); e.scale.set(1, 2.4, 1); e.position.set(o.position.x, .2 + h + .06, o.position.z); P.crop.add(e); } }
    } else {
      const h = [0, .18, .32, .42][s];
      for (let j = 0; j < 3; j++) { const o = new THREE.Mesh(new THREE.ConeGeometry(.06, h, 5), green); o.position.set(x + (j - 1) * .07, .2 + h / 2, z); o.rotation.z = (j - 1) * .3; P.crop.add(o); }
      if (s === 3) { const c = new THREE.Mesh(new THREE.ConeGeometry(.08, .18, 8), orange); c.position.set(x, .25, z); c.rotation.x = Math.PI; P.crop.add(c); }
    }
  }
}

function textSprite(lines, icon) {
  const t = spriteTex((c, w, h) => {
    c.fillStyle = 'rgba(12,14,20,.78)'; c.beginPath(); c.roundRect ? c.roundRect(4, 4, w - 8, h - 8, 26) : c.rect(4, 4, w - 8, h - 8); c.fill(); c.strokeStyle = '#f2c230'; c.lineWidth = 4; c.stroke();
    if (icon) c.drawImage(iconCanvas(icon, 110), 18, (h - 110) / 2);
    c.fillStyle = '#fff4dc'; c.font = '800 38px Georgia,serif'; c.textBaseline = 'middle';
    lines.forEach((l, i) => c.fillText(l, icon ? 140 : 24, h / 2 + (i - (lines.length - 1) / 2) * 46));
  }, 512, 160);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(6.4, 2, 1); return s;
}

let ARROW = null, DROP = null, ALERT = null, DEN_DECOR = null;
const site = z => SITES[z.site];
const unlocked = z => G.den >= z.lvl;

export function initDeals() {
  const den = SITES.den, door = SITES.den.door, fwd = V(Math.sin(den.ang), 0, Math.cos(den.ang)), side = V(fwd.z, 0, -fwd.x);
  // cercle de dépôt devant la tanière
  DROP = new THREE.Mesh(new THREE.RingGeometry(2.4, 3, 40), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: .7, depthWrite: false }));
  DROP.rotation.x = -Math.PI / 2; DROP.position.set(door.x, H(door.x, door.z) + .08, door.z); S.scene.add(DROP);
  const dl = textSprite([L('DÉPÔT', 'DROP-OFF')], 'bag'); dl.scale.set(4, 1.25, 1); dl.position.set(door.x, H(door.x, door.z) + 3.4, door.z); S.scene.add(dl);
  // champs et puits : places dégagées devant la tanière
  const cand = [];
  for (let r = 9; r <= 26 && cand.length < 8; r += 3.2) for (let k = -3; k <= 3 && cand.length < 8; k++) {
    const x = door.x + fwd.x * r + side.x * k * 3.2, z = door.z + fwd.z * r + side.z * k * 3.2;
    if (clear(x, z, 1.9) && cand.every(c => Math.hypot(c.x - x, c.z - z) > 3)) cand.push({ x, z });
  }
  cand.forEach((c, i) => { const P = plotMesh(c.x, c.z); P.i = i; R.plots.push(P); });
  while (G.plots.length < R.plots.length) G.plots.push({ c: null, s: 0, wet: false, t: 0 });
  let wp = null; for (let a = 0; a < 12 && !wp; a++) { const ang = den.ang + 1.6 + a * .45, x = door.x + Math.sin(ang) * 9, z = door.z + Math.cos(ang) * 9; if (clear(x, z, 1.6)) wp = { x, z }; }
  R.well = wp || { x: door.x + side.x * 8, z: door.z + side.z * 8 }; well(R.well.x, R.well.z);
  // étals dans chaque zone
  const cols = ['#c0392b', '#2f7fc0', '#3f9a24'];
  ZONES3.forEach((z, zi) => {
    const c = site(z); let n = 0;
    for (let t = 0; t < 40 && n < 3; t++) { const a = t * 2.4, r = 12 + (t % 4) * 4, x = c.x + Math.cos(a) * r, y = c.z + Math.sin(a) * r; if (clear(x, y, 2.2)) { stall(x, y, -a, cols[zi]); n++; } }
    const s = textSprite([L(`Tanière niv. ${z.lvl}`, `Den level ${z.lvl}`), L(z.fr, z.en)], 'lock'); s.position.set(c.x, H(c.x, c.z) + 6, c.z); S.scene.add(s); R.zoneSigns.push({ z, s });
    for (const k of z.dogs) R.dogs.push(makeDog(k, z, R.dogs.length));
  });
  // pommes de départ sur le chemin vers la ferme (tutoriel)
  const toFarm = V(SITES.farm.x - door.x, 0, SITES.farm.z - door.z).normalize();
  if (G.tut === 0) for (const d of [12, 17, 22]) { const x = door.x + toFarm.x * d, z = door.z + toFarm.z * d; spawnItem('apple', x, z); }
  // repères
  ARROW = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.2, 4), new THREE.MeshBasicMaterial({ color: 0xffd34a })); ARROW.rotation.x = Math.PI; S.scene.add(ARROW);
  const at = new THREE.CanvasTexture(iconCanvas('star', 64));
  ALERT = spriteTex((c, w, h) => { c.fillStyle = '#e2452f'; c.beginPath(); c.roundRect ? c.roundRect(w * .3, 6, w * .4, h - 12, 18) : c.rect(w * .3, 6, w * .4, h - 12); c.fill(); c.strokeStyle = '#4a1208'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#fff'; c.fillRect(w * .45, 22, w * .1, h * .5); c.beginPath(); c.arc(w / 2, h - 30, 9, 0, 7); c.fill(); }, 128, 160);
  DEN_DECOR = new THREE.Group(); S.scene.add(DEN_DECOR); denDecor();
  Platform.onAudio && 0;
}

function denDecor() {
  while (DEN_DECOR.children.length) DEN_DECOR.remove(DEN_DECOR.children[0]);
  const den = SITES.den, door = den.door;
  for (let i = 0; i < G.den + 1; i++) {
    const a = den.ang + (i - G.den / 2) * .55, x = den.x + Math.sin(a) * 8.5, z = den.z + Math.cos(a) * 8.5, y = H(x, z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 2), mat('wood', { color: 0x8a5a2e })); post.position.set(x, y + 1, z); DEN_DECOR.add(post);
    const l = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb43a, emissiveIntensity: 2.2 })); l.position.set(x, y + 2.1, z); DEN_DECOR.add(l);
  }
  if (G.den >= 4) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshStandardMaterial({ color: 0xc0392b, side: THREE.DoubleSide })); f.position.set(den.x, H(den.x, den.z) + 6.2, den.z); DEN_DECOR.add(f); const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3), mat('wood')); p.position.set(den.x - .8, H(den.x, den.z) + 5.2, den.z); DEN_DECOR.add(p); }
  if (G.den >= 5) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(.8), new THREE.MeshStandardMaterial({ color: 0xffd34a, emissive: 0xffb000, emissiveIntensity: 1.5, metalness: .6, roughness: .3 })); s.position.set(den.x, H(den.x, den.z) + 8, den.z); s.userData.spin = 1; DEN_DECOR.add(s); }
}

/* ================= Nourriture au sol ================= */
function spawnItem(k, x, z, zone) {
  const g = foodMesh(k); g.position.set(x, H(x, z), z); S.scene.add(g);
  R.items.push({ k, g, x, z, zone, b: Math.random() * 6 });
}
function maintainItems(dt) {
  for (const z of ZONES3) {
    if (!unlocked(z)) continue;
    const have = R.items.filter(i => i.zone === z.id).length, want = 5 + G.den;
    R.spawnT[z.id] = (R.spawnT[z.id] || 0) - dt;
    if (have < want && R.spawnT[z.id] <= 0) {
      R.spawnT[z.id] = have < 3 ? .2 : 4;
      const c = site(z);
      for (let t = 0; t < 12; t++) {
        const a = Math.random() * 6.283, r = 5 + Math.random() * (z.r - 5), x = c.x + Math.cos(a) * r, y = c.z + Math.sin(a) * r;
        if (SITES.pond && Math.hypot(x - SITES.pond.x, y - SITES.pond.z) < SITES.pond.r + 2) continue;
        if (!clear(x, y, .7) || Math.hypot(x - S.P.pos.x, y - S.P.pos.z) < 6) continue;
        spawnItem(z.foods[Math.floor(Math.random() * z.foods.length)], x, y, z.id); break;
      }
    }
  }
}

/* ================= Chiens de garde ================= */
function makeDog(kind, z, i) {
  const v = buildQuad(kind); S.scene.add(v.root);
  const c = site(z), wps = [];
  for (let t = 0; wps.length < 5 && t < 60; t++) { const a = t * 1.3 + i, r = 8 + (t % 5) * (z.r / 6), x = c.x + Math.cos(a) * r, y = c.z + Math.sin(a) * r; if (clear(x, y, .8)) wps.push({ x, z: y }); }
  if (!wps.length) wps.push({ x: c.x, z: c.z });
  const al = new THREE.Sprite(new THREE.SpriteMaterial({ map: ALERT_TEX(), depthWrite: false })); al.scale.set(.7, .9, 1); al.position.y = 2; al.visible = false; v.root.add(al);
  const d = { v, kind, z, wps, wi: 0, pos: V(wps[0].x, 0, wps[0].z), yaw: 0, state: 'patrol', t: 0, lost: 0, cool: 0, spd: 0, al, wait: 0 };
  d.pos.y = H(d.pos.x, d.pos.z); return d;
}
let _alertTex = null;
function ALERT_TEX() { return _alertTex || (_alertTex = spriteTex((c, w, h) => { c.fillStyle = '#e2452f'; c.beginPath(); c.roundRect ? c.roundRect(w * .28, 6, w * .44, h - 12, 18) : c.rect(w * .28, 6, w * .44, h - 12); c.fill(); c.strokeStyle = '#4a1208'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#fff'; c.fillRect(w * .45, 24, w * .1, h * .48); c.beginPath(); c.arc(w / 2, h - 32, 9, 0, 7); c.fill(); }, 128, 160)); }

function moveDog(d, tx, tz, sp, dt) {
  const dx = tx - d.pos.x, dz = tz - d.pos.z, l = Math.hypot(dx, dz);
  if (l < .05) { d.spd = damp(d.spd, 0, 8, dt); return l; }
  const m = Math.min(l, sp * dt); d.pos.x += dx / l * m; d.pos.z += dz / l * m; pushOut(d.pos, .35);
  const ty = Math.atan2(dx, dz); let a = ty - d.yaw; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; d.yaw += a * Math.min(1, dt * 8);
  d.spd = damp(d.spd, sp, 8, dt); return l;
}

function updateDogs(dt) {
  const P = S.P, door = SITES.den.door, crouch = S.input && S.input.stealth, night = nightAmt();
  let anyChase = false;
  for (const d of R.dogs) {
    const on = unlocked(d.z); d.v.root.visible = on; if (!on) continue;
    const c = site(d.z), dP = d2(d.pos, P.pos), inArea = d2(P.pos, c) < d.z.r + 22 && d2(P.pos, door) > 24;
    let vis = (16 - night * 6) * (P.inGrass ? .42 : 1) * (crouch ? .6 : 1);
    d.cool -= dt;
    if (d.state === 'patrol' || d.state === 'return') {
      if (d.cool <= 0 && inArea && dP < vis && R.time > 4) { d.state = 'chase'; d.lost = 0; d.t = 0; SFX.bark(); if (R.time - R.seenT > 14) { R.seenT = R.time; toast(L('Un chien de garde t\'a vu ! Fonce (Maj) ou cache-toi dans les hautes herbes', 'A guard dog saw you! Sprint (Shift) or hide in the tall grass'), 'warn'); } }
    }
    if (d.state === 'patrol') {
      if (d.wait > 0) { d.wait -= dt; d.spd = damp(d.spd, 0, 6, dt); }
      else { const w = d.wps[d.wi]; if (moveDog(d, w.x, w.z, 3.2, dt) < 1.2) { d.wi = (d.wi + 1) % d.wps.length; if (Math.random() < .4) d.wait = RR(1, 3); } }
    } else if (d.state === 'chase') {
      anyChase = true; d.t += dt;
      const hidden = P.inGrass && crouch && dP > 3;
      if (!inArea || dP > 30 || d.t > 12) d.lost = 9; else if (hidden || dP > vis * 1.6) d.lost += dt; else d.lost = 0;
      if (d.lost > 2.2) { d.state = 'return'; d.cool = 2; continue; }
      moveDog(d, P.pos.x, P.pos.z, d.kind === 'dogue' ? 9.6 : 10.4, dt);
      if (dP < 1.7) caught(d);
    } else if (d.state === 'rest') {
      d.t -= dt; d.spd = damp(d.spd, 0, 8, dt); if (d.t <= 0) d.state = 'return';
    } else if (d.state === 'return') {
      const w = d.wps[d.wi]; if (moveDog(d, w.x, w.z, 4.5, dt) < 1.2) d.state = 'patrol';
    }
    d.pos.y = H(d.pos.x, d.pos.z); d.v.root.position.copy(d.pos); d.v.root.rotation.y = d.yaw;
    d.v.anim(dt, d.spd, {}); d.al.visible = d.state === 'chase'; if (d.al.visible) d.al.position.y = 1.9 + Math.sin(R.time * 9) * .08;
  }
  R.chase = anyChase; setChase(anyChase);
}

function caught(d) {
  const P = S.P, n = Math.ceil(R.bag.length / 2), lost = R.bag.splice(R.bag.length - n, n);
  G.stats.caught++; SFX.caught(); S.ui.flash && S.ui.flash();
  const dir = V(P.pos.x - d.pos.x, 0, P.pos.z - d.pos.z); if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize(); P.vel.addScaledVector(dir, 12);
  toast(lost.length ? L(`Attrapé ! Le chien t'a volé ${lost.length} objet${lost.length > 1 ? 's' : ''}`, `Caught! The dog took ${lost.length} item${lost.length > 1 ? 's' : ''}`) : L('Attrapé ! Le chien t\'a repoussé', 'Caught! The dog pushed you back'), 'warn');
  if (R.heistOn) { R.heistOn = false; Tel.send('progression_failed', { step_id: 'heist', reason: 'caught', den_level: G.den, items: lost.length, items_left: R.bag.length, duration_sec: Math.round(Math.min(3600, R.time - R.heistT)) }); }
  for (const o of R.dogs) if (o.state === 'chase') { o.state = 'rest'; o.t = 2.5; o.cool = 6; }
  save();
}

/* ================= Boucle ================= */
export function updateDeals(dt) {
  const P = S.P, s = stats(P); R.time += dt; G.playTime += dt;
  P.food = 100; P.hp = s.maxHp; P.alive = true;
  maintainItems(dt); updateDogs(dt);
  // ramasser
  const cap = BAG[G.den - 1];
  for (let i = R.items.length - 1; i >= 0; i--) {
    const it = R.items[i]; const m = it.g.userData.m; m.rotation.y += dt * 1.6; m.position.y = .15 + Math.sin(R.time * 3 + it.b) * .12; it.g.userData.ring.material.opacity = .4 + Math.sin(R.time * 4 + it.b) * .2;
    if (Math.hypot(it.x - P.pos.x, it.z - P.pos.z) < 1.7) {
      if (R.bag.length >= cap) { if (R.time - R.bagFullT > 5) { R.bagFullT = R.time; toast(L('Sac plein ! Rapporte-le au cercle de dépôt devant la tanière', 'Bag full! Bring it to the drop-off ring at your den'), 'warn'); SFX.no(); } continue; }
      R.bag.push(it.k); S.scene.remove(it.g); R.items.splice(i, 1); G.stats.stolen++; SFX.pick();
      burst(V(it.x, H(it.x, it.z) + .8, it.z), 0xffe27a, 14, 2.4, .12, .8, 2);
      if (!R.heistOn) { R.heistOn = true; R.heistT = R.time; Tel.send('progression_started', { step_id: 'heist', den_level: G.den }); }
    }
  }
  // dépôt
  const door = SITES.den.door;
  if (R.bag.length && Math.hypot(P.pos.x - door.x, P.pos.z - door.z) < 3.2) {
    const n = R.bag.length; for (const k of R.bag) G.pantry[k] = (G.pantry[k] || 0) + 1; R.bag = []; G.stats.deposits++;
    SFX.deposit(); burst(V(door.x, H(door.x, door.z) + 1, door.z), 0xffd34a, 24, 3, .14, 1, 1.5);
    toast(L(`${n} objet${n > 1 ? 's' : ''} rangé${n > 1 ? 's' : ''} au garde-manger. Entre dans la tanière pour vendre ou cuisiner !`, `${n} item${n > 1 ? 's' : ''} stored in the pantry. Enter the den to sell or cook!`), 'gold');
    if (R.heistOn) { R.heistOn = false; Tel.send('progression_completed', { step_id: 'heist', den_level: G.den, items: Math.min(n, 99), duration_sec: Math.round(Math.min(3600, R.time - R.heistT)) }); }
    save();
  }
  // puits
  if (G.water < 6 && Math.hypot(P.pos.x - R.well.x, P.pos.z - R.well.z) < 3.2) { G.water = 6; SFX.water(); toast(L('Arrosoir rempli ! Marche sur un champ pour l\'arroser', 'Watering can filled! Walk onto a field to water it'), 'gold'); }
  // champs
  const now = Date.now(), nUnl = PLOTS[G.den - 1];
  R.plots.forEach((pp, i) => {
    const pl = G.plots[i], open = i < nUnl;
    pp.lock.visible = !open;
    if (pl.c && pl.wet && now >= pl.t && pl.s < 3) { pl.s++; pl.wet = false; }
    buildCrop(pp);
    pp.wet.material.opacity = pl.wet ? .45 : 0;
    const want = !open ? '' : !pl.c ? 'seed' : pl.s === 3 ? 'star' : !pl.wet ? 'drop' : '';
    pp.bub.visible = !!want; if (want && pp.bubK !== want) { pp.bubK = want; pp.bub.material.map = bubTex(want); pp.bub.material.needsUpdate = true; }
    if (want) pp.bub.position.y = 2.3 + Math.sin(R.time * 3 + i) * .12;
    R.plotCd[i] = (R.plotCd[i] || 0) - dt;
    if (open && R.plotCd[i] <= 0 && Math.hypot(P.pos.x - pp.x, P.pos.z - pp.z) < 1.7) { R.plotCd[i] = .9; plotAction(i); }
  });
  // décor qui tourne, repères
  DEN_DECOR.children.forEach(o => { if (o.userData.spin) o.rotation.y += dt; });
  DROP.material.opacity = .45 + Math.sin(R.time * 3) * .25 + (R.bag.length ? .25 : 0);
  R.zoneSigns.forEach(o => { o.s.visible = !unlocked(o.z); });
  updateTut();
  const tg = goal().tg;
  ARROW.visible = !!tg; if (tg) ARROW.position.set(tg.x, H(tg.x, tg.z) + (tg.h || 3.2) + Math.sin(R.time * 4) * .3, tg.z), ARROW.rotation.y += dt * 2;
  // HUD
  R.hudT -= dt; if (R.hudT <= 0) { R.hudT = .12; hud(); }
  const denNear = Math.hypot(P.pos.x - door.x, P.pos.z - door.z) < 6.5;
  $('prompt').classList.toggle('hide', !denNear || !!openPanel);
  // sauvegarde régulière
  R.saveT = (R.saveT || 0) + dt; if (R.saveT > 15) { R.saveT = 0; save(); }
}

function plotAction(i) {
  const pl = G.plots[i];
  if (!pl.c) {
    const cr = CROPS[G.seed] && CROPS[G.seed].lvl <= G.den ? G.seed : 'wheat', c = CROPS[cr];
    if (G.coins < c.cost) { toast(L(`Il faut ${c.cost} pièces pour planter`, `You need ${c.cost} coins to plant`), 'warn'); SFX.no(); return; }
    G.coins -= c.cost; pl.c = cr; pl.s = 0; pl.wet = false; SFX.plant(); toast(L(`${name(cr)} planté${cr === 'carrot' ? 'e' : ''} ! Arrose-le avec l'eau du puits`, `${name(cr)} planted! Water it with water from the well`), 'gold');
    if (G.tut === 2) tutNext(); save(); return;
  }
  if (pl.s === 3) {
    G.pantry[pl.c] = (G.pantry[pl.c] || 0) + 2; SFX.harvest(); toast(L(`+2 ${name(pl.c)} au garde-manger`, `+2 ${name(pl.c)} in the pantry`), 'gold');
    burst(V(R.plots[i].x, H(R.plots[i].x, R.plots[i].z) + 1, R.plots[i].z), 0xffe27a, 18, 2.5, .12, .8, 2);
    pl.c = null; pl.s = 0; pl.wet = false; if (G.tut === 4) tutNext(); save(); return;
  }
  if (!pl.wet) {
    if (G.water <= 0) { toast(L('Ton arrosoir est vide : va au puits', 'Your watering can is empty: go to the well'), 'warn'); SFX.no(); return; }
    G.water--; pl.wet = true; pl.t = Date.now() + CROPS[pl.c].time * 1000; SFX.water();
    burst(V(R.plots[i].x, H(R.plots[i].x, R.plots[i].z) + 1.2, R.plots[i].z), 0x8fd0f0, 16, 1.6, .1, .7, 4);
    if (G.tut === 3) tutNext(); save();
  }
}

/* ================= Tutoriel / objectifs ================= */
function tutNext() { const st = G.tut; G.tut++; Tel.send('tutorial_step', { step_id: ['grab', 'deposit', 'plant', 'water', 'harvest', 'cook', 'den'][st] || 'other', step_index: st + 1 }); if (G.tut === 7) Tel.send('tutorial_completed', { skipped: false, step_index: 7 }); SFX.level(); }
function updateTut() {
  if (G.tut === 0 && R.bag.length) tutNext();
  if (G.tut === 1 && G.stats.deposits > 0) tutNext();
  if (G.tut === 5 && G.cooked.apple_pie) tutNext();
  if (G.tut === 6 && G.den >= 2) tutNext();
  if (!G.won && G.den >= 5 && RECIPES.every(r => G.cooked[r.id])) { G.won = true; save(true); Tel.send('game_completed', { den_level: G.den, play_min: Math.round(G.playTime / 60) }); setTimeout(showVictory, 700); }
}
function nearestItem(k) { let b = null, bd = 1e9; for (const it of R.items) { if (k && it.k !== k) continue; const d = Math.hypot(it.x - S.P.pos.x, it.z - S.P.pos.z); if (d < bd) { bd = d; b = it; } } return b; }
function firstPlot(f) { for (let i = 0; i < Math.min(PLOTS[G.den - 1], R.plots.length); i++) if (f(G.plots[i])) return R.plots[i]; return null; }
function goal() {
  const door = SITES.den.door, t = G.tut;
  if (t === 0) { const it = nearestItem(); return { txt: L('Ramasse la nourriture qui brille : marche dessus', 'Grab the glowing food: walk over it'), icon: 'apple', tg: it ? { x: it.x, z: it.z, h: 2.4 } : null }; }
  if (t === 1) return { txt: L('Rapporte ton butin au cercle doré devant la tanière', 'Bring your loot to the golden ring at your den'), icon: 'bag', tg: { x: door.x, z: door.z } };
  if (t === 2) { const p = firstPlot(p => !p.c); return { txt: L('Marche sur un champ pour planter du blé', 'Walk onto a field to plant wheat'), icon: 'seed', tg: p ? { x: p.x, z: p.z, h: 3.4 } : null }; }
  if (t === 3) { const p = firstPlot(p => p.c && !p.wet && p.s < 3); return G.water > 0 ? { txt: L('Marche sur ton champ pour l\'arroser', 'Walk onto your field to water it'), icon: 'drop', tg: p ? { x: p.x, z: p.z, h: 3.4 } : null } : { txt: L('Remplis ton arrosoir au puits', 'Fill your watering can at the well'), icon: 'drop', tg: { x: R.well.x, z: R.well.z, h: 4.4 } }; }
  if (t === 4) { const r = firstPlot(p => p.s === 3), p = firstPlot(p => p.c && !p.wet && p.s < 3), q = r || p; return { txt: L('Arrose chaque fois que le champ a soif, puis récolte', 'Water whenever the field is thirsty, then harvest'), icon: 'wheat', tg: (!r && p && !G.water) ? { x: R.well.x, z: R.well.z, h: 4.4 } : q ? { x: q.x, z: q.z, h: 3.4 } : null }; }
  if (t === 5) { let tg = { x: door.x, z: door.z }; if ((G.pantry.apple || 0) < 2) { const it = nearestItem('apple'); tg = it ? { x: it.x, z: it.z, h: 2.4 } : { x: SITES.farm.x, z: SITES.farm.z, h: 6 }; } else if ((G.pantry.wheat || 0) < 1) { const p = firstPlot(p => p.c === 'wheat') || firstPlot(p => !p.c); tg = p ? { x: p.x, z: p.z, h: 3.4 } : null; } return { txt: L('Cuisine une tarte aux pommes dans la tanière (2 pommes + 1 blé)', 'Cook an Apple Pie in your den (2 apples + 1 wheat)'), icon: 'apple_pie', tg }; }
  if (t === 6) return { txt: L(`Agrandis ta tanière (${DEN_COST[1]} pièces) pour ouvrir les pâturages`, `Upgrade your den (${DEN_COST[1]} coins) to open the pastures`), icon: 'up', tg: { x: door.x, z: door.z } };
  return { txt: L(`Cuisine les 8 recettes et atteins la tanière niv. 5 : ${Object.keys(G.cooked).length}/8 recettes, tanière ${G.den}/5`, `Cook all 8 recipes and reach den level 5: ${Object.keys(G.cooked).length}/8 recipes, den ${G.den}/5`), icon: 'trophy', tg: null };
}

/* ================= Interface ================= */
let lastHud = '';
function hud() {
  const s = `${G.coins}|${R.bag.length}|${G.water}|${G.den}|${Platform.lang}`;
  if (s !== lastHud) { lastHud = s; $('vCoins').textContent = G.coins; $('vBag').textContent = `${R.bag.length}/${BAG[G.den - 1]}`; $('vWater').textContent = `${G.water}/6`; $('vDen').textContent = L(`Tanière ${G.den}`, `Den ${G.den}`); $('bagFill').style.width = (R.bag.length / BAG[G.den - 1] * 100) + '%'; }
  const g = goal(); if ($('goalT').textContent !== g.txt) $('goalT').textContent = g.txt; const gi = iconURL(g.icon); if ($('goalI').getAttribute('src') !== gi) $('goalI').src = gi;
  // boussole vers l'objectif
  const cmp = $('compass');
  if (g.tg) { const P = S.P, a = Math.atan2(g.tg.x - P.pos.x, g.tg.z - P.pos.z), f = getCamYaw() + Math.PI; let rel = a - f; cmp.style.display = ''; cmp.style.transform = `rotate(${-rel}rad)`; const dist = Math.round(Math.hypot(g.tg.x - P.pos.x, g.tg.z - P.pos.z)); $('dist').textContent = dist > 6 ? dist + ' m' : ''; } else { cmp.style.display = 'none'; $('dist').textContent = ''; }
  const sb = $('seedBtn'); const sk = CROPS[G.seed].lvl <= G.den ? G.seed : 'wheat'; const stxt = L(`Graine : ${name(sk)}`, `Seed: ${name(sk)}`); if (sb.dataset.t !== stxt) { sb.dataset.t = stxt; sb.innerHTML = img(sk) + `<span>${stxt}</span>`; } sb.classList.toggle('hide', G.den < 2);
  drawMap();
}
function drawMap() {
  const c = $('map'), x = c.getContext('2d'), W = c.width, P = S.P, sc = W / 640;
  const tx = v => W / 2 + v * sc;
  x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(W / 2, W / 2, W / 2 - 2, 0, 7); x.clip();
  x.fillStyle = 'rgba(20,34,18,.85)'; x.fillRect(0, 0, W, W);
  for (const z of ZONES3) { const s = site(z); x.beginPath(); x.arc(tx(s.x), tx(s.z), z.r * sc, 0, 7); x.fillStyle = unlocked(z) ? 'rgba(255,210,90,.28)' : 'rgba(150,150,150,.18)'; x.fill(); }
  x.fillStyle = '#ffd34a'; for (const it of R.items) { x.fillRect(tx(it.x) - 1, tx(it.z) - 1, 2, 2); }
  const d = SITES.den; x.drawImage(iconCanvas('den', 48), tx(d.x) - 10, tx(d.z) - 10, 20, 20);
  x.fillStyle = '#e2452f'; for (const g of R.dogs) if (g.v.root.visible) { x.beginPath(); x.arc(tx(g.pos.x), tx(g.pos.z), g.state === 'chase' ? 3.5 : 2.2, 0, 7); x.fill(); }
  const gl = goal().tg; if (gl) { x.drawImage(iconCanvas('star', 48), tx(gl.x) - 7, tx(gl.z) - 7, 14, 14); }
  x.save(); x.translate(tx(P.pos.x), tx(P.pos.z)); x.rotate(-P.yaw + Math.PI); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -7); x.lineTo(5, 5); x.lineTo(-5, 5); x.closePath(); x.fill(); x.restore();
  x.restore(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; x.beginPath(); x.arc(W / 2, W / 2, W / 2 - 2, 0, 7); x.stroke();
}
export function toast(t, cls = '') {
  const box = $('toast'), d = document.createElement('div'); d.className = cls; d.textContent = t; box.appendChild(d);
  while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => d.remove(), 4200);
}

/* ---------- Tanière : garde-manger, cuisine, agrandissement, livre ---------- */
export let openPanel = null;
let tab = 'pantry';
export function openDen(t) { if (t) tab = t; openPanel = 'den'; renderDen(); $('den').classList.remove('hide'); SFX.click(); }
export function closeDen() { if (!openPanel) return; openPanel = null; $('den').classList.add('hide'); SFX.click(); save(); Platform.interstitial(); }
function canCook(r) { for (const k in r.ing) if ((G.pantry[k] || 0) < r.ing[k]) return false; return true; }
function renderDen() {
  document.querySelectorAll('#dTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  let h = '';
  if (tab === 'pantry') {
    const have = FOOD_ORDER.filter(k => G.pantry[k] > 0);
    if (!have.length) h = `<p class="empty">${L('Le garde-manger est vide. Chaparde de la nourriture dans les fermes et rapporte-la au cercle de dépôt !', 'The pantry is empty. Snatch food from the farms and bring it to the drop-off ring!')}</p>`;
    else {
      const total = have.reduce((s, k) => s + FOOD[k].p * G.pantry[k], 0);
      h = have.map(k => `<div class="row">${img(k, 'big')}<div class="info"><b>${name(k)} ×${G.pantry[k]}</b><small>${img('coin')} ${FOOD[k].p} ${L('pièce', 'coin')}${FOOD[k].p > 1 ? 's' : ''} / ${L('unité', 'each')}</small></div><button class="btn or" data-a="sell" data-k="${k}">${L('Vendre', 'Sell')} ${img('coin')} ${FOOD[k].p * G.pantry[k]}</button></div>`).join('');
      h += `<div class="foot"><button class="btn" data-a="sellAll">${L('Tout vendre', 'Sell all')} ${img('coin')} ${total}</button>${Platform.rewardedOK() ? `<button class="btn gold" data-a="sellAll2">${L('Tout vendre ×2 (pub)', 'Sell all ×2 (ad)')} ${img('coin')} ${total * 2}</button>` : ''}</div>
      <p class="tip">${L('Astuce : cuisiner rapporte bien plus que vendre !', 'Tip: cooking earns much more than selling!')}</p>`;
    }
  } else if (tab === 'kitchen') {
    h = RECIPES.map(r => { const ok = canCook(r), first = !G.cooked[r.id], v = first ? Math.round(r.v * 1.5) : r.v;
      return `<div class="row">${img(r.id, 'big')}<div class="info"><b>${name(r.id)}${G.cooked[r.id] ? ' ' + img('check', 'mini') : ''}</b><small>${Object.keys(r.ing).map(k => `<span class="ing ${(G.pantry[k] || 0) < r.ing[k] ? 'miss' : ''}">${img(k)}${G.pantry[k] || 0}/${r.ing[k]}</span>`).join('')}</small></div><button class="btn" data-a="cook" data-k="${r.id}" ${ok ? '' : 'disabled'}>${L('Cuisiner', 'Cook')} ${img('coin')} ${v}</button></div>`; }).join('');
  } else if (tab === 'den') {
    const lv = G.den;
    if (lv < 5) { const cost = DEN_COST[lv], z = ZONES3.find(z => z.lvl === lv + 1), crop = Object.keys(CROPS).find(c => CROPS[c].lvl === lv + 1);
      h = `<div class="up"><h3>${L('Tanière niveau', 'Den level')} ${lv} → ${lv + 1}</h3><ul><li>${L('Sac', 'Bag')} : ${BAG[lv - 1]} → ${BAG[lv]}</li><li>${L('Champs', 'Fields')} : ${Math.min(PLOTS[lv - 1], R.plots.length)} → ${Math.min(PLOTS[lv], R.plots.length)}</li>${z ? `<li>${L('Nouvelle zone', 'New area')} : ${L(z.fr, z.en)}</li>` : ''}${crop ? `<li>${L('Nouvelle graine', 'New seed')} : ${name(crop)}</li>` : ''}${lv + 1 === 5 ? `<li>${L('La légendaire Tanière dorée', 'The legendary Golden Den')}</li>` : ''}</ul><button class="btn" data-a="up" ${G.coins < cost ? 'disabled' : ''}>${img('up')} ${L('Agrandir', 'Upgrade')} ${img('coin')} ${cost}</button></div>`; }
    else h = `<div class="up"><h3>${img('star')} ${L('La Tanière dorée est construite !', 'The Golden Den is built!')}</h3></div>`;
    h += `<p class="tip">${L('Graines', 'Seeds')} : ${Object.keys(CROPS).map(c => `<button class="btn small ${G.seed === c ? 'gold' : ''}" data-a="seed" data-k="${c}" ${CROPS[c].lvl > G.den ? 'disabled' : ''}>${img(c)} ${name(c)} (${img('coin')} ${CROPS[c].cost})</button>`).join(' ')}</p>`;
  } else {
    const n = Object.keys(G.cooked).length;
    h = `<p>${L(`${n} / 8 recettes découvertes`, `${n} / 8 recipes discovered`)}</p><div class="bar"><i style="width:${n / 8 * 100}%"></i></div><div class="grid">` +
      RECIPES.map(r => `<div class="card ${G.cooked[r.id] ? '' : 'unk'}">${img(r.id)}<b>${G.cooked[r.id] ? name(r.id) : '???'}</b><small>${Object.keys(r.ing).map(k => img(k, 'mini')).join('')}</small></div>`).join('') + '</div>';
  }
  $('dBody').innerHTML = h; $('dCoins').textContent = G.coins;
}
export function denClick(a, k) {
  if (a === 'sell') { const c = FOOD[k].p * G.pantry[k]; G.coins += c; G.stats.coinsEarned += c; delete G.pantry[k]; SFX.coin(); }
  else if (a === 'sellAll' || a === 'sellAll2') {
    const doit = mult => { let c = 0; for (const f of FOOD_ORDER) if (G.pantry[f]) { c += FOOD[f].p * G.pantry[f]; delete G.pantry[f]; } c *= mult; G.coins += c; G.stats.coinsEarned += c; SFX.coin(); toast(`+${c}`, 'gold'); renderDen(); save(); };
    if (a === 'sellAll2') { if (!Platform.rewarded(() => doit(2))) doit(1); return; } doit(1);
  } else if (a === 'cook') {
    const r = RECIPES.find(x => x.id === k); if (!canCook(r)) return;
    for (const i in r.ing) { G.pantry[i] -= r.ing[i]; if (!G.pantry[i]) delete G.pantry[i]; }
    const first = !G.cooked[r.id], c = first ? Math.round(r.v * 1.5) : r.v;
    G.coins += c; G.stats.coinsEarned += c; G.cooked[r.id] = (G.cooked[r.id] || 0) + 1; G.stats.cooked++; SFX.cook();
    toast(first ? L(`Nouvelle recette : ${name(r.id)} ! +${c} pièces`, `New recipe: ${name(r.id)}! +${c} coins`) : L(`${name(r.id)} vendu ${c} pièces`, `${name(r.id)} sold for ${c} coins`), 'gold');
    if (first) Tel.send('progression_completed', { step_id: 'recipe', step_index: Object.keys(G.cooked).length, den_level: G.den });
  } else if (a === 'up') {
    const cost = DEN_COST[G.den]; if (G.den >= 5 || G.coins < cost) return;
    G.coins -= cost; G.den++; SFX.level(); denDecor();
    const z = ZONES3.find(z => z.lvl === G.den);
    toast(L(`Tanière niveau ${G.den} !`, `Den level ${G.den}!`) + (z ? ' ' + L(`${z.fr} sont ouvert${z.id === 'ferme' ? 'e' : 's'} !`, `${z.en} is now open!`) : ''), 'gold');
    Tel.send('progression_completed', { step_id: 'den', step_index: G.den, den_level: G.den, play_min: Math.round(G.playTime / 60) });
    burst(V(SITES.den.x, H(SITES.den.x, SITES.den.z) + 3, SITES.den.z), 0xffd34a, 40, 4, .16, 1.2, 1.5);
  } else if (a === 'seed') { if (CROPS[k].lvl <= G.den) G.seed = k; SFX.click(); }
  renderDen(); save();
}
export function setTab(t) { tab = t; renderDen(); SFX.click(); }
export function cycleSeed() { const ks = Object.keys(CROPS).filter(c => CROPS[c].lvl <= G.den); G.seed = ks[(ks.indexOf(G.seed) + 1) % ks.length]; SFX.click(); lastHud = ''; hud(); }

/* ---------- fin de journée, victoire ---------- */
let daySnap = null;
export function onNightfall() {
  const st = G.stats, a = daySnap || { coins: 0, stolen: 0, caught: 0, cooked: 0 }, d = { coins: st.coinsEarned - a.coins, stolen: st.stolen - a.stolen, caught: st.caught - a.caught, cooked: st.cooked - a.cooked };
  const stars = d.coins >= 400 ? 3 : d.coins >= 100 ? 2 : d.coins > 0 ? 1 : 0;
  $('eodT').textContent = L(`Fin de la journée ${G.day}`, `End of day ${G.day}`);
  $('eodS').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  $('eodG').innerHTML = [['coin', '+' + d.coins, L('pièces gagnées', 'coins earned')], ['bag', d.stolen, L('objets chapardés', 'items snatched')], ['pot', d.cooked, L('plats cuisinés', 'dishes cooked')], ['paw', d.caught, L('fois attrapé', 'times caught')]].map(([i, v, l]) => `<div>${img(i)}<b>${v}</b><small>${l}</small></div>`).join('');
  $('eodF').textContent = L('La nuit tombe : les chiens voient moins loin. Bonne chasse !', 'Night falls: the dogs see less far. Happy hunting!');
  $('eod').classList.remove('hide'); setTimeout(() => $('eod').classList.add('hide'), 8000);
  Tel.send('day_completed', { day_index: Math.min(G.day, 30), stars, den_level: G.den, caught: Math.min(d.caught, 99) });
  G.day++; daySnap = { coins: st.coinsEarned, stolen: st.stolen, caught: st.caught, cooked: st.cooked }; SFX.alert(); save();
}
export function startDay() { daySnap = { coins: G.stats.coinsEarned, stolen: G.stats.stolen, caught: G.stats.caught, cooked: G.stats.cooked }; }
function showVictory() {
  $('vicT').textContent = L('Le plus grand chef du royaume !', 'The greatest chef of the realm!');
  $('vicS').textContent = L('Les 8 recettes sont cuisinées et la Tanière dorée brille dans la forêt. Toute la vallée parle du loup malin.', 'All 8 recipes are cooked and the Golden Den shines in the forest. The whole valley talks about the clever wolf.');
  $('vicSt').textContent = L(`Nourriture chapardée : ${G.stats.stolen} · Plats cuisinés : ${G.stats.cooked} · Fois attrapé : ${G.stats.caught}`, `Food snatched: ${G.stats.stolen} · Dishes cooked: ${G.stats.cooked} · Times caught: ${G.stats.caught}`);
  $('vic').classList.remove('hide'); SFX.win();
}
export { GAME_VERSION, RECIPES };
window.__D = { R, G, SITES };
