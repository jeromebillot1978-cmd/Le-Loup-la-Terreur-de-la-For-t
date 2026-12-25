// Le Loup : la Grande Évasion — niveaux courts : voler le butin dans une ferme gardée et rejoindre la sortie
// sans se faire attraper par les chiens. Chronomètre, os dorés et 3 étoiles par niveau.
import { THREE, S, V, damp, d2, RR, MOBILE } from './core.js';
import { H, SITES, pushOut, ENV, nightAmt } from './world.js';
import { buildQuad } from './models.js';
import { burst } from './fx.js';
import { stats, getCamYaw, camInput, setWolfTint } from './player.js';
import { SFX, setChase } from './audio.js';
import { Platform, Tel } from './platform.js';
import { img, iconURL, iconCanvas } from './icons.js';

export const L = (fr, en) => Platform.lang === 'fr' ? fr : en;
const $ = id => document.getElementById(id);

/* ================= Niveaux ================= */
// site : zone de la carte ; r : rayon gardé ; dogs : chiens de garde ; night : niveau de nuit ; par : temps pour l'étoile chrono
export const LEVELS = [
  // zone 1 : la ferme
  { site: 'farm', r: 30, dogs: ['chien'], par: 45, fr: 'La ferme endormie', en: 'The sleepy farm', loot: 'sausage' },
  { site: 'farm', r: 34, dogs: ['chien', 'chien'], par: 55, fr: 'Deux gardiens', en: 'Two guards', loot: 'cheese', pw: 1 },
  { site: 'farm', r: 36, dogs: ['chien', 'chien', 'chien'], par: 60, night: true, fr: 'Minuit au poulailler', en: 'Midnight at the henhouse', loot: 'egg', pw: 1 },
  { site: 'farm', r: 36, dogs: ['levrier', 'chien'], par: 55, fr: 'Le lévrier', en: 'The greyhound', loot: 'sausage', pw: 2, alarm: 25 },
  { site: 'farm', r: 40, dogs: ['chien', 'levrier', 'chien', 'chien'], par: 65, fr: 'Ruée vers le jambon', en: 'Ham rush', loot: 'sausage', pw: 2, alarm: 22 },
  // zone 2 : les pâturages
  { site: 'pastA', r: 30, dogs: ['chien', 'chien'], par: 55, fr: 'Les pâturages', en: 'The pastures', loot: 'cheese', pw: 1 },
  { site: 'pastA', r: 34, dogs: ['chien', 'dogue', 'chien'], par: 65, fr: 'Le gros dogue', en: 'The big mastiff', loot: 'sausage', pw: 2 },
  { site: 'pastA', r: 36, dogs: ['dogue', 'chien', 'chien', 'chien'], par: 70, night: true, fr: 'Brouillard sur la bergerie', en: 'Fog over the sheepfold', loot: 'apple', pw: 2, alarm: 25 },
  { site: 'pastA', r: 38, dogs: ['levrier', 'levrier', 'chien'], par: 60, fr: 'Course folle', en: 'Crazy race', loot: 'cheese', pw: 2, alarm: 20 },
  { site: 'pastA', r: 40, dogs: ['dogue', 'levrier', 'chien', 'chien', 'chien'], par: 75, night: true, fr: 'La nuit des lévriers', en: 'Night of the greyhounds', loot: 'egg', pw: 3, alarm: 20 },
  // zone 3 : la vallée de l'ouest
  { site: 'pastB', r: 30, dogs: ['chien', 'chien', 'levrier'], par: 60, fr: 'La vallée de l\'ouest', en: 'The west valley', loot: 'apple', pw: 2, alarm: 24 },
  { site: 'pastB', r: 34, dogs: ['dogue', 'dogue', 'chien'], par: 65, fr: 'Double dogue', en: 'Double mastiff', loot: 'sausage', pw: 2, alarm: 22 },
  { site: 'pastB', r: 36, dogs: ['levrier', 'chien', 'chien', 'chien', 'chien'], par: 70, night: true, fr: 'Lune rousse', en: 'Red moon', loot: 'cheese', pw: 3, alarm: 20 },
  { site: 'pastB', r: 38, dogs: ['dogue', 'levrier', 'levrier', 'chien', 'chien'], par: 75, fr: 'Le grand rodéo', en: 'The great rodeo', loot: 'egg', pw: 3, alarm: 18 },
  // zone 4 : le grand élevage
  { site: 'ranch', r: 36, dogs: ['dogue', 'chien', 'chien'], par: 65, fr: 'Le grand élevage', en: 'The big ranch', loot: 'sausage', pw: 2, alarm: 22 },
  { site: 'ranch', r: 40, dogs: ['dogue', 'dogue', 'chien', 'chien'], par: 75, fr: 'La meute des fermiers', en: "The farmers' pack", loot: 'cheese', pw: 2, alarm: 20 },
  { site: 'ranch', r: 42, dogs: ['dogue', 'dogue', 'dogue', 'chien', 'chien'], par: 85, night: true, fr: 'Le casse du siècle', en: 'The heist of the century', loot: 'sausage', pw: 3, alarm: 20 },
  { site: 'ranch', r: 42, dogs: ['levrier', 'levrier', 'levrier', 'dogue', 'chien'], par: 80, fr: 'Les flèches grises', en: 'The grey arrows', loot: 'apple', pw: 3, alarm: 16 },
  { site: 'ranch', r: 44, dogs: ['dogue', 'dogue', 'levrier', 'levrier', 'chien', 'chien'], par: 90, night: true, fr: 'Coffre-fort à saucisses', en: 'Sausage vault', loot: 'sausage', pw: 3, alarm: 16 },
  // zone 5 : les montagnes enneigées
  { site: 'mountA', r: 26, dogs: ['chien', 'chien', 'levrier'], par: 65, fr: 'Le col enneigé', en: 'The snowy pass', loot: 'cheese', pw: 2, alarm: 20 },
  { site: 'mountA', r: 30, dogs: ['dogue', 'levrier', 'chien', 'chien'], par: 75, night: true, fr: 'Blizzard', en: 'Blizzard', loot: 'egg', pw: 3, alarm: 18 },
  { site: 'mountB', r: 26, dogs: ['dogue', 'dogue', 'levrier', 'chien'], par: 75, fr: 'La grotte de l\'ours', en: "The bear's cave", loot: 'sausage', pw: 3, alarm: 18 },
  { site: 'mountB', r: 30, dogs: ['levrier', 'levrier', 'dogue', 'dogue', 'chien'], par: 85, night: true, fr: 'Le sommet', en: 'The summit', loot: 'apple', pw: 3, alarm: 15 },
  { site: 'farm', r: 44, dogs: ['dogue', 'dogue', 'levrier', 'levrier', 'chien', 'chien', 'chien'], par: 95, night: true, fr: 'Retour à la ferme', en: 'Back to the farm', loot: 'cheese', pw: 3, alarm: 15 },
  // boss
  { site: 'ranch', r: 44, dogs: ['molosse', 'levrier', 'levrier', 'dogue', 'chien'], par: 110, night: true, boss: true, fr: 'BOSS · Le Grand Molosse', en: 'BOSS · The Great Molossus', loot: 'sausage', pw: 3, alarm: 14 },
];
// zones pour l'écran des niveaux
export const ZONES_LV = [[0, 5, 'La ferme', 'The farm'], [5, 10, 'Les pâturages', 'The pastures'], [10, 14, 'La vallée de l\'ouest', 'The west valley'], [14, 19, 'Le grand élevage', 'The big ranch'], [19, 24, 'Les montagnes', 'The mountains'], [24, 25, 'Boss', 'Boss']];

const DOG = { chien: { vis: 15, spd: 11.2, fov: 1.05 }, dogue: { vis: 19, spd: 10.2, fov: .85 },
  levrier: { vis: 12, spd: 13.4, fov: 1.25, model: 'chien', sc: .82 },   // lévrier : voit court mais court très vite
  molosse: { vis: 24, spd: 12.6, fov: 1.0, model: 'dogue', sc: 1.6, boss: true } };   // boss : voit loin, ne lâche pas facilement
// sites des montagnes (près de la grotte de l'ours et du repaire des rivaux)
const MSITE = { mountA: { x: -52, z: -238 }, mountB: { x: 96, z: -248 } };
const siteOf = k => SITES[k] || MSITE[k];
// loups à débloquer : robe et petit talent ; achetés avec les os dorés
export const WOLVES = [
  { id: 'gris', tint: '#ffffff', price: 0, fr: 'Loup gris', en: 'Grey wolf', dfr: 'Le loup de départ, équilibré.', den: 'The starter wolf, balanced.' },
  { id: 'ombre', tint: '#3e3e48', price: 40, fr: 'Loup de l\'ombre', en: 'Shadow wolf', dfr: 'Les chiens le voient 15 % moins loin.', den: 'Dogs see it 15% less far.', vis: .85 },
  { id: 'roux', tint: '#e08a48', price: 70, fr: 'Loup roux', en: 'Red wolf', dfr: 'Court 10 % plus vite.', den: 'Runs 10% faster.', spd: 1.5 },
  { id: 'neige', tint: '#c4dcff', price: 100, fr: 'Loup des neiges', en: 'Snow wolf', dfr: 'Endurance +40 %, se recharge plus vite.', den: 'Stamina +40%, recharges faster.', end: 1.6 },
  { id: 'fantome', tint: '#9effd6', price: 140, fr: 'Loup fantôme', en: 'Ghost wolf', dfr: 'Invisible dans les hautes herbes, même debout.', den: 'Invisible in tall grass, even standing.', grass: .45 },
  { id: 'dore', tint: '#ffd24a', price: 200, fr: 'Loup doré', en: 'Golden wolf', dfr: 'Chaque os doré compte double.', den: 'Every golden bone counts double.', bones: 2 },
  { id: 'alpha', tint: '#a070ff', price: 300, fr: 'Loup alpha', en: 'Alpha wolf', dfr: 'Un peu de tout : vitesse, endurance, discrétion, ruée rechargée plus vite.', den: 'A bit of everything: speed, stamina, stealth, faster dash.', vis: .9, spd: 1, end: 1, dash: .6 },
];
export const wolf = () => WOLVES.find(w => w.id === G.wolf) || WOLVES[0];

/* ================= Sauvegarde ================= */
export const G = { v: 4, unl: 1, stars: {}, best: {}, runs: 0, lang: null, opt: null, bones: 0, wolf: 'gris', owned: ['gris'], adT: 0 };
export const saveScore = d => d && typeof d === 'object' && d.v === 4 ? (d.unl || 0) * 100 + Object.values(d.stars || {}).reduce((s, n) => s + n, 0) * 1000 + (d.runs || 0) : -1;
export function applySave(d) { if (d && d.v === 4) Object.assign(G, d); }
export function save(now) { Platform.save(G, now); }

/* ================= Petits outils 3D ================= */
const M = {};
const mat = (k, o) => M[k] || (M[k] = new THREE.MeshStandardMaterial(Object.assign({ roughness: .7 }, o)));
function spriteTex(draw, w = 128, h = 128) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const tmpV = V();
function clear(x, z, r) { tmpV.set(x, 0, z); const a = tmpV.x, b = tmpV.z; pushOut(tmpV, r); return Math.hypot(tmpV.x - a, tmpV.z - b) < .01 && Math.hypot(x, z) < 300; }
function findClear(cx, cz, ang, dist, r, spread = 1.4) {
  for (let t = 0; t < 40; t++) { const a = ang + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * spread / 20, d = dist + (t % 5 - 2) * 1.5, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (clear(x, z, r)) return { x, z }; }
  return { x: cx + Math.sin(ang) * dist, z: cz + Math.cos(ang) * dist };
}
function badge(draw) { return spriteTex(draw, 128, 160); }
const BADGE = {
  '!': badge((c, w, h) => { c.fillStyle = '#e2452f'; c.beginPath(); c.roundRect(w * .28, 6, w * .44, h - 12, 18); c.fill(); c.strokeStyle = '#4a1208'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#fff'; c.fillRect(w * .45, 24, w * .1, h * .48); c.beginPath(); c.arc(w / 2, h - 32, 9, 0, 7); c.fill(); }),
  '?': badge((c, w, h) => { c.fillStyle = '#f2c230'; c.beginPath(); c.roundRect(w * .22, 6, w * .56, h - 12, 18); c.fill(); c.strokeStyle = '#5a3a04'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#3a2405'; c.font = '900 96px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', w / 2, h / 2 + 4); }),
};
function label(txt, col, icon) {
  const t = spriteTex((c, w, h) => { c.fillStyle = 'rgba(12,14,20,.8)'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill(); c.strokeStyle = col; c.lineWidth = 5; c.stroke(); if (icon) c.drawImage(iconCanvas(icon, 100), 20, (h - 100) / 2); c.fillStyle = '#fff4dc'; c.font = '800 46px Georgia,serif'; c.textBaseline = 'middle'; c.fillText(txt, icon ? 136 : 28, h / 2 + 2); }, 512, 140);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(5.2, 1.42, 1); return s;
}

function lootMesh(k) {
  const g = new THREE.Group(), m = new THREE.Group(); g.add(m);
  const add = (geo, mt, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; m.add(o); return o; };
  if (k === 'apple') { add(new THREE.SphereGeometry(.24, 16, 12), mat('apple', { color: 0xd8261c, roughness: .35 }), 0, .24); add(new THREE.CylinderGeometry(.015, .02, .12), mat('stem', { color: 0x5a3412 }), 0, .5); }
  else if (k === 'egg') add(new THREE.SphereGeometry(.17, 14, 12), mat('egg', { color: 0xf6efe0, roughness: .4 }), 0, .22).scale.set(1, 1.3, 1);
  else if (k === 'cheese') add(new THREE.CylinderGeometry(.3, .3, .24, 3, 1, false, 0, Math.PI * .6), mat('cheese', { color: 0xf5c63a, roughness: .55 }), 0, .14);
  else add(new THREE.CapsuleGeometry(.09, .44, 6, 10), mat('saus', { color: 0xa8432a, roughness: .45 }), 0, .14, 0, 0, Math.PI / 2 + .3);
  m.scale.setScalar(2.4);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1.15, 32), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: .6, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .08; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.18, .45, 9, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.y = 4.6; g.add(beam);
  g.userData = { m, ring }; return g;
}
function boneMesh() {
  const g = new THREE.Group(), gold = mat('gold', { color: 0xffd34a, emissive: 0xb07800, emissiveIntensity: .9, metalness: .5, roughness: .3 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .7, 10), gold); shaft.rotation.z = Math.PI / 2; g.add(shaft);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 8), gold); b.position.set(s * .38, t * .1, 0); g.add(b); }
  g.scale.setScalar(1.3); return g;
}
function exitMesh() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.3, 40), new THREE.MeshBasicMaterial({ color: 0x6fe06a, transparent: true, opacity: .75, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .1; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3, 7, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x8ff08a, transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 3.5; g.add(beam);
  const s = label(L('SORTIE', 'EXIT'), '#6fe06a', 'den'); s.position.y = 5.4; g.add(s);
  g.userData = { ring, beam, s }; return g;
}
// bonus posés sur la carte : éclair (vitesse) et fumigène (les chiens proches perdent le loup)
function powerMesh(k) {
  const g = new THREE.Group(), col = k === 'speed' ? 0x5ad8ff : 0xc9c2d8;
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 1), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .8, roughness: .3, transparent: true, opacity: .9 }));
  orb.position.y = 1.1; g.add(orb);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 28), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .55, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .08; g.add(ring);
  const s = label(k === 'speed' ? L('ÉCLAIR', 'BOLT') : L('FUMÉE', 'SMOKE'), k === 'speed' ? '#5ad8ff' : '#c9c2d8', k === 'speed' ? 'dash' : 'star'); s.scale.set(3.4, .93, 1); s.position.y = 2.4; g.add(s);
  g.userData = { orb, ring }; return g;
}
// cône de vision posé au sol : blanc au calme, jaune quand le chien a un doute, rouge en poursuite
function coneMesh(fov) {
  const geo = new THREE.CircleGeometry(1, 28, Math.PI / 2 - fov, fov * 2); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.renderOrder = 2; return m;
}

/* ================= État de la partie ================= */
const R = { lvl: 0, phase: 'off', t: 0, dogs: [], objs: [], bones: [], pws: [], loot: null, exit: null, start: null, has: false, got: 0, seen: false, caughtN: 0, revived: false, time: 0, hudT: 0, chase: false, arrow: null, alarmT: 0, alarmOn: false, boostT: 0, dashCd: 0, dodges: 0, earned: 0 };
export const state = R;

function clearLevel() {
  for (const o of R.objs) S.scene.remove(o);
  for (const d of R.dogs) S.scene.remove(d.v.root), S.scene.remove(d.cone);
  R.objs = []; R.dogs = []; R.bones = []; R.pws = []; R.loot = null; R.exit = null;
}

export function startLevel(i) {
  clearLevel(); closePanels();
  const lv = LEVELS[i], c = siteOf(lv.site), den = SITES.den;
  R.lvl = i; R.has = false; R.got = 0; R.seen = false; R.caughtN = 0; R.revived = false; R.t = 0; R.phase = 'play'; R.alarmT = 0; R.alarmOn = false; R.boostT = 0; R.dashCd = 0; R.dodges = 0; R.earned = 0;
  // départ côté forêt (vers la tanière), sortie de l'autre côté
  const toDen = Math.atan2(den.x - c.x, den.z - c.z);
  R.start = findClear(c.x, c.z, toDen, lv.r + 26, 1.5);
  R.exitP = findClear(c.x, c.z, toDen + Math.PI * (i % 2 ? .75 : -.75), lv.r + 24, 3.4);
  R.lootP = findClear(c.x, c.z, toDen + Math.PI + (i % 3 - 1) * .5, lv.r * .35, 1.2, 6);
  const lm = lootMesh(lv.loot); lm.position.set(R.lootP.x, H(R.lootP.x, R.lootP.z), R.lootP.z); S.scene.add(lm); R.objs.push(lm); R.loot = lm;
  const ex = exitMesh(); ex.position.set(R.exitP.x, H(R.exitP.x, R.exitP.z), R.exitP.z); S.scene.add(ex); R.objs.push(ex); R.exit = ex;
  // 3 os dorés à mi-chemin, sur les côtés de la zone gardée
  for (let k = 0; k < 3; k++) {
    const p = findClear(c.x, c.z, toDen + 1.1 + k * 2.05 + i * .37, lv.r * (.55 + (k % 2) * .3), .8, 3);
    const b = boneMesh(); b.position.set(p.x, H(p.x, p.z) + 1, p.z); S.scene.add(b); R.objs.push(b); R.bones.push({ g: b, x: p.x, z: p.z, ok: false });
  }
  // bonus : éclair et fumigène, entre le départ et le butin
  for (let k = 0; k < (lv.pw || 0); k++) {
    const kind = k % 2 ? 'smoke' : 'speed', p = findClear(c.x, c.z, toDen + (k - 1) * .9 + .4, lv.r * (.75 + (k % 2) * .25), .8, 3);
    const m = powerMesh(kind); m.position.set(p.x, H(p.x, p.z), p.z); S.scene.add(m); R.objs.push(m); R.pws.push({ g: m, x: p.x, z: p.z, k: kind, ok: false });
  }
  // chiens : rondes en boucle autour du butin
  lv.dogs.forEach((k, j) => {
    const cfg = DOG[k], v = buildQuad(cfg.model || k, cfg.sc || 1); S.scene.add(v.root); const cone = coneMesh(cfg.fov); S.scene.add(cone);
    const wps = [], n = 4, a0 = j * 6.283 / lv.dogs.length + i, rad = lv.r * (.35 + (j % 3) * .2);
    for (let w = 0; w < n; w++) { const a = a0 + w * 6.283 / n * (j % 2 ? 1 : -1); const p = findClear(R.lootP.x, R.lootP.z, a, rad, .9, 2); wps.push(p); }
    const al = new THREE.Sprite(new THREE.SpriteMaterial({ map: BADGE['?'], depthWrite: false })); al.scale.set(.8, 1, 1); al.visible = false; S.scene.add(al); R.objs.push(al);
    R.dogs.push({ v, k, cone, al, wps, wi: 1, pos: V(wps[0].x, H(wps[0].x, wps[0].z), wps[0].z), yaw: 0, state: 'patrol', sus: 0, lost: 0, spd: 0, wait: 0, look: 0, t: 0, cfg: DOG[k] });
  });
  // le loup au départ, face au butin, caméra derrière lui
  const P = S.P; P.pos.set(R.start.x, H(R.start.x, R.start.z), R.start.z); P.vel.set(0, 0, 0); P.vy = 0; P.air = false; P.st = stats(P).maxSt;
  P.yaw = Math.atan2(R.lootP.x - P.pos.x, R.lootP.z - P.pos.z);
  let want = P.yaw + Math.PI, cur = getCamYaw(), da = want - cur; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; camInput(-da / .0055, 0, false);
  // nuit ou jour
  ENV.day = lv.night ? .62 : .3;
  applyWolf();
  setChase(false);
  $('lvlName').textContent = `${L('Niveau', 'Level')} ${i + 1} · ${L(lv.fr, lv.en)}`;
  banner(lv.boss ? 'BOSS' : `${L('Niveau', 'Level')} ${i + 1}`, L(lv.fr, lv.en), lv.boss ? L('Le Grand Molosse voit très loin et ne lâche jamais : cache-toi, ruée, fumée !', 'The Great Molossus sees far and never gives up: hide, dash, smoke!') : i === 0 ? L('Vole le butin doré et file vers la sortie sans te faire attraper', 'Steal the golden loot and run to the exit without getting caught') : lv.alarm && !G.stars[i] ? L(`Nouveau : une fois le butin volé, l'alarme sonne au bout de ${lv.alarm} s !`, `New: once the loot is stolen, the alarm rings after ${lv.alarm} s!`) : L('Vole le butin doré et file vers la sortie', 'Steal the golden loot and run to the exit'));
  Tel.send('progression_started', { step_id: 'level', step_index: i + 1, attempt: Math.min(99, (G.runs || 0) + 1) });
  Platform.start(); G.runs = (G.runs || 0) + 1;
}

/* ================= Chiens ================= */
function moveDog(d, tx, tz, sp, dt) {
  const dx = tx - d.pos.x, dz = tz - d.pos.z, l = Math.hypot(dx, dz);
  if (l < .05) { d.spd = damp(d.spd, 0, 8, dt); return l; }
  const m = Math.min(l, sp * dt); d.pos.x += dx / l * m; d.pos.z += dz / l * m; pushOut(d.pos, .35);
  turn(d, Math.atan2(dx, dz), dt * 7); d.spd = damp(d.spd, sp, 8, dt); return l;
}
function turn(d, ty, k) { let a = ty - d.yaw; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; d.yaw += a * Math.min(1, k); }

function sees(d, P, crouch) {
  const dx = P.pos.x - d.pos.x, dz = P.pos.z - d.pos.z, dist = Math.hypot(dx, dz);
  const w = wolf(), vis = d.cfg.vis * (1 - nightAmt() * .38) * (w.vis || 1) * (P.inGrass ? (crouch ? .3 : w.grass ? .3 : .6) : (crouch ? .7 : 1)) * (R.boostT > 0 ? 1.1 : 1);
  if (dist < (crouch ? 2.2 : 3.6)) return { yes: true, dist, vis };
  if (dist > vis) return { yes: false, dist, vis };
  let a = Math.atan2(dx, dz) - d.yaw; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
  return { yes: Math.abs(a) < d.cfg.fov, dist, vis };
}

function updateDogs(dt) {
  const P = S.P, crouch = S.input && S.input.stealth; let anyChase = false;
  for (const d of R.dogs) {
    const s = sees(d, P, crouch);
    if (d.state === 'patrol' || d.state === 'search') {
      // doute : le chien s'arrête, regarde, puis fonce si le loup reste visible
      if (s.yes) { d.sus += dt * (R.has ? 3.2 : 1.6) * (1 + (1 - s.dist / Math.max(1, s.vis)) * 2); turn(d, Math.atan2(P.pos.x - d.pos.x, P.pos.z - d.pos.z), dt * 3); }
      else d.sus = Math.max(0, d.sus - dt * .6);
      if (d.sus >= 1) { d.state = 'chase'; d.lost = 0; d.t = 0; SFX.bark(); if (!R.seen) { R.seen = true; toast(MOBILE ? L('Repéré ! Ruée, sprint ou cache-toi dans les hautes herbes', 'Spotted! Dash, sprint or hide in the tall grass') : L('Repéré ! Ruée (Espace), sprint (Maj) ou cache-toi accroupi (C) dans les hautes herbes', 'Spotted! Dash (Space), sprint (Shift) or crouch (C) in the tall grass'), 'warn'); } }
      else if (d.sus > .05) { d.spd = damp(d.spd, 0, 8, dt); }
      else if (d.state === 'search') { if (R.alarmOn && d.look === 0) { d.lx = S.P.pos.x; d.lz = S.P.pos.z; } if (moveDog(d, d.lx, d.lz, R.alarmOn ? 8.5 : 4.2, dt) < 1) { d.look += dt; turn(d, d.yaw + 2, dt); if (d.look > 3) d.state = 'patrol'; } }
      else if (d.wait > 0) { d.wait -= dt; d.spd = damp(d.spd, 0, 6, dt); turn(d, d.yaw + Math.sin(R.time * .8 + d.wi) * .8, dt); }
      else { const w = d.wps[d.wi]; if (moveDog(d, w.x, w.z, 3.3, dt) < 1.1) { d.wi = (d.wi + 1) % d.wps.length; d.wait = RR(.8, 2.4); } }
    } else if (d.state === 'chase') {
      anyChase = true; d.t += dt;
      const hidden = P.inGrass && crouch && s.dist > 3;
      if (hidden || !s.yes && s.dist > s.vis * .8 || s.dist > s.vis * 1.9) d.lost += dt; else d.lost = 0;
      if (d.lost > (d.cfg.boss ? 3.5 : 2)) { d.state = 'search'; d.sus = 0; d.look = 0; d.lx = P.pos.x; d.lz = P.pos.z; SFX.no(); continue; }
      moveDog(d, P.pos.x, P.pos.z, d.cfg.spd, dt);
      if (s.dist < 1.6 && R.phase === 'play') { caught(d); return; }
    } else if (d.state === 'rest') { d.t -= dt; d.spd = damp(d.spd, 0, 8, dt); if (d.t <= 0) d.state = 'patrol'; }
    d.pos.y = H(d.pos.x, d.pos.z); d.v.root.position.copy(d.pos); d.v.root.rotation.y = d.yaw; d.v.anim(dt, d.spd, {});
    // cône de vision
    const vis = d.cfg.vis * (1 - nightAmt() * .38);
    d.cone.position.set(d.pos.x, d.pos.y + .35, d.pos.z); d.cone.rotation.y = d.yaw; d.cone.scale.setScalar(vis);
    d.cone.material.color.setHex(d.state === 'chase' ? 0xff3b2a : d.sus > .05 || d.state === 'search' ? 0xffc83a : 0xffffff);
    d.cone.material.opacity = d.state === 'chase' ? .2 : d.sus > .05 ? .22 + d.sus * .15 : .13;
    // pastille ? ou !
    const show = d.state === 'chase' || d.sus > .05 || d.state === 'search';
    d.al.visible = show; if (show) { const m = d.state === 'chase' ? BADGE['!'] : BADGE['?']; if (d.al.material.map !== m) { d.al.material.map = m; d.al.material.needsUpdate = true; } d.al.position.set(d.pos.x, d.pos.y + 2.2 + Math.sin(R.time * 9) * .08, d.pos.z); }
  }
  if (anyChase !== R.chase) { R.chase = anyChase; setChase(anyChase); }
}

function caught(d) {
  R.caughtN++; SFX.caught(); S.ui.flash && S.ui.flash();
  R.hadLoot = R.has; R.phase = 'fail'; setChase(false);
  Tel.send('progression_failed', { step_id: 'level', step_index: R.lvl + 1, reason: 'caught', has_loot: R.has ? 1 : 0, duration_sec: Math.round(Math.min(3600, R.t)) });
  setTimeout(() => showResult(false), 700);
}

/* ================= Boucle ================= */
export function updateEscape(dt) {
  const P = S.P; R.time += dt; P.food = 100; P.hp = stats(P).maxHp; P.alive = true;
  if (!R.loot) return;
  if (R.phase === 'play') R.t += dt;
  updateDogs(dt);
  // butin
  const lm = R.loot.userData; lm.m.rotation.y += dt * 1.5; lm.m.position.y = .2 + Math.sin(R.time * 3) * .15; lm.ring.material.opacity = .45 + Math.sin(R.time * 4) * .2;
  if (!R.has && R.phase === 'play' && Math.hypot(P.pos.x - R.lootP.x, P.pos.z - R.lootP.z) < 1.8) {
    R.has = true; R.loot.visible = false; SFX.pick(); SFX.alert();
    burst(V(R.lootP.x, H(R.lootP.x, R.lootP.z) + 1, R.lootP.z), 0xffd34a, 30, 3.5, .16, 1, 2);
    toast(L('Butin volé ! Maintenant, file vers la sortie verte', 'Loot stolen! Now run to the green exit'), 'gold');
    // les chiens proches deviennent méfiants
    for (const d of R.dogs) if (d.state === 'patrol' && d2(d.pos, P.pos) < 18) d.sus = Math.max(d.sus, .55);
    const lv = LEVELS[R.lvl]; if (lv.alarm) R.alarmT = lv.alarm;
  }
  // os dorés
  for (const b of R.bones) {
    if (b.ok) continue; b.g.rotation.y += dt * 2; b.g.position.y = H(b.x, b.z) + 1 + Math.sin(R.time * 3 + b.x) * .15;
    if (Math.hypot(P.pos.x - b.x, P.pos.z - b.z) < 1.6) { b.ok = true; b.g.visible = false; R.got++; const n = wolf().bones || 1; G.bones += n; R.earned += n; SFX.coin(); burst(V(b.x, H(b.x, b.z) + 1, b.z), 0xffe27a, 18, 2.5, .12, .8, 2); toast(L(`Os doré ${R.got}/3`, `Golden bone ${R.got}/3`), 'gold'); }
  }
  // bonus
  for (const w of R.pws) {
    if (w.ok) continue; const u = w.g.userData; u.orb.rotation.y += dt * 2; u.orb.position.y = 1.1 + Math.sin(R.time * 3 + w.x) * .15; u.ring.material.opacity = .4 + Math.sin(R.time * 5) * .2;
    if (R.phase === 'play' && Math.hypot(P.pos.x - w.x, P.pos.z - w.z) < 1.7) { w.ok = true; w.g.visible = false; usePower(w.k, w); }
  }
  if (R.boostT > 0) { R.boostT -= dt; P.st = stats(P).maxSt; if (R.boostT <= 0) toast(L('Fin de l\'éclair', 'Bolt over'), ''); }
  R.dashCd = Math.max(0, R.dashCd - dt);
  // alarme : une fois le butin volé, tous les chiens accourent quand le compte à rebours arrive à zéro
  if (R.alarmT > 0 && R.phase === 'play') {
    R.alarmT -= dt;
    if (R.alarmT <= 0) { R.alarmOn = true; SFX.alert(); SFX.bark(); toast(L('ALARME ! Tous les chiens arrivent : file vers la sortie !', 'ALARM! All dogs are coming: run to the exit!'), 'warn'); for (const d of R.dogs) if (d.state !== 'chase') { d.state = 'search'; d.lx = P.pos.x; d.lz = P.pos.z; d.look = 0; d.sus = .6; } }
  }
  applyWolf();
  // sortie
  const ex = R.exit.userData; ex.ring.material.opacity = R.has ? .6 + Math.sin(R.time * 5) * .3 : .3; ex.beam.material.opacity = R.has ? .22 : .07;
  if (R.phase === 'play' && Math.hypot(P.pos.x - R.exitP.x, P.pos.z - R.exitP.z) < 3.2) {
    if (R.has) win(); else if (!R.exitHint || R.time - R.exitHint > 6) { R.exitHint = R.time; toast(L('Il faut d\'abord voler le butin doré !', 'Steal the golden loot first!'), 'warn'); SFX.no(); }
  }
  // flèche d'objectif
  const tg = R.has ? R.exitP : R.lootP; R.tg = tg;
  R.arrow.visible = R.phase === 'play'; R.arrow.position.set(tg.x, H(tg.x, tg.z) + (tg.gate ? 3.2 : R.has ? 7.4 : 5.4) + Math.sin(R.time * 4) * .3, tg.z); R.arrow.rotation.y += dt * 2;
  R.hudT -= dt; if (R.hudT <= 0) { R.hudT = .1; hud(); }
}

function starsFor() { const lv = LEVELS[R.lvl]; return 1 + (R.t <= lv.par ? 1 : 0) + (R.got === 3 ? 1 : 0); }
function win() {
  R.phase = 'win'; setChase(false); SFX.win();
  const lv = LEVELS[R.lvl], st = starsFor(), id = R.lvl + 1;
  const first = !G.stars[id], newStars = Math.max(0, st - (G.stars[id] || 0)), gain = 2 + newStars * 3;
  G.bones += gain; R.earned += gain;
  G.stars[id] = Math.max(G.stars[id] || 0, st); G.best[id] = Math.min(G.best[id] || 9999, Math.round(R.t * 10) / 10);
  if (G.unl < Math.min(LEVELS.length, id + 1)) G.unl = id + 1;
  Tel.send('progression_completed', { step_id: 'level', step_index: id, stars: st, duration_sec: Math.round(Math.min(3600, R.t)), bones: R.got, spotted: R.seen ? 1 : 0 });
  if (first && id === 1) Tel.send('tutorial_completed', { skipped: false, step_index: 1 });
  if (id === LEVELS.length && first) Tel.send('game_completed', { stars: Object.values(G.stars).reduce((s, n) => s + n, 0) });
  save(true);
  burst(V(S.P.pos.x, S.P.pos.y + 1.5, S.P.pos.z), 0x8ff08a, 40, 4, .16, 1.2, 1.5);
  setTimeout(() => showResult(true), 600);
}

/* ================= Interface ================= */
const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function hud() {
  const P = S.P, lv = LEVELS[R.lvl];
  $('vTime').textContent = fmt(R.t); $('vTime').classList.toggle('over', R.t > lv.par);
  $('vPar').textContent = fmt(lv.par);
  $('vBones').textContent = `${R.got}/3`;
  $('stamFill').style.width = (P.st / stats(P).maxSt * 100) + '%';
  $('stamFill').classList.toggle('low', P.st < 25);
  const gate = R.tg && R.tg.gate, txt = gate ? L('Passe par l\'ouverture de la clôture', 'Go through the gap in the fence') : R.has ? L('Rejoins la sortie verte !', 'Reach the green exit!') : L('Vole le butin doré', 'Steal the golden loot');
  if ($('goalT').textContent !== txt) { $('goalT').textContent = txt; $('goalI').src = iconURL(gate ? 'arrow' : R.has ? 'den' : lv.loot); }
  const tg = R.tg || R.lootP, a = Math.atan2(tg.x - P.pos.x, tg.z - P.pos.z), rel = a - (getCamYaw() + Math.PI);
  $('compass').style.transform = `rotate(${-rel}rad)`; const dist = Math.round(Math.hypot(tg.x - P.pos.x, tg.z - P.pos.z)); $('dist').textContent = dist + ' m';
  const st = R.dogs.some(d => d.state === 'chase') ? 'chase' : R.alarmOn ? 'chase' : R.dogs.some(d => d.sus > .05 || d.state === 'search') ? 'sus' : R.alarmT > 0 ? 'sus' : P.inGrass && S.input.stealth ? 'hid' : '';
  const al = R.alarmT > 0 ? Math.ceil(R.alarmT) : 0, dtxt = [al ? L(`Alarme dans ${al} s`, `Alarm in ${al} s`) : '', ({ chase: R.alarmOn && !R.dogs.some(d => d.state === 'chase') ? L('ALARME !', 'ALARM!') : L('POURSUIVI !', 'CHASED!'), sus: al && !R.dogs.some(d => d.sus > .05 || d.state === 'search') ? L('file !', 'run!') : L('Un chien a un doute…', 'A dog is suspicious…'), hid: L('Caché', 'Hidden'), '': '' }[st]), R.boostT > 0 ? L(`Éclair ${Math.ceil(R.boostT)} s`, `Bolt ${Math.ceil(R.boostT)} s`) : ''].filter(Boolean).join(' · ');
  const ds = $('detect'); if (ds.dataset.s !== st) { ds.dataset.s = st; ds.className = 'pane ' + st; ds.classList.toggle('hide', !st && !(R.boostT > 0)); } if (ds.textContent !== dtxt) ds.textContent = dtxt; if (!st && R.boostT > 0) ds.classList.remove('hide');
  const dc = $('dashCd'); if (dc) dc.style.height = (R.dashCd / dashMax() * 100) + '%';
  drawMap();
}
function drawMap() {
  const c = $('map'), x = c.getContext('2d'), W = c.width, P = S.P, sc = W / 120;
  const tx = v => W / 2 + (v - P.pos.x) * sc, tz = v => W / 2 + (v - P.pos.z) * sc;
  x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(W / 2, W / 2, W / 2 - 2, 0, 7); x.clip();
  x.fillStyle = 'rgba(20,34,18,.85)'; x.fillRect(0, 0, W, W);
  for (const d of R.dogs) {
    const vis = d.cfg.vis * (1 - nightAmt() * .38) * sc, a = Math.PI / 2 - d.yaw;
    x.fillStyle = d.state === 'chase' ? 'rgba(255,60,40,.35)' : d.sus > .05 ? 'rgba(255,200,60,.35)' : 'rgba(255,255,255,.16)';
    x.beginPath(); x.moveTo(tx(d.pos.x), tz(d.pos.z)); x.arc(tx(d.pos.x), tz(d.pos.z), vis, a - d.cfg.fov, a + d.cfg.fov); x.closePath(); x.fill();
    x.fillStyle = '#e2452f'; x.beginPath(); x.arc(tx(d.pos.x), tz(d.pos.z), 5, 0, 7); x.fill();
  }
  for (const b of R.bones) if (!b.ok) x.drawImage(iconCanvas('bone', 48), tx(b.x) - 8, tz(b.z) - 8, 16, 16);
  if (!R.has) x.drawImage(iconCanvas(LEVELS[R.lvl].loot, 64), tx(R.lootP.x) - 12, tz(R.lootP.z) - 12, 24, 24);
  if (R.tg && R.tg.gate) { x.fillStyle = '#ffd34a'; x.beginPath(); x.arc(tx(R.tg.x), tz(R.tg.z), 6, 0, 7); x.fill(); }
  x.strokeStyle = '#6fe06a'; x.lineWidth = 4; x.beginPath(); x.arc(tx(R.exitP.x), tz(R.exitP.z), 9, 0, 7); x.stroke();
  x.save(); x.translate(W / 2, W / 2); x.rotate(-P.yaw + Math.PI); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -9); x.lineTo(7, 7); x.lineTo(-7, 7); x.closePath(); x.fill(); x.restore();
  x.restore(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 3; x.beginPath(); x.arc(W / 2, W / 2, W / 2 - 2, 0, 7); x.stroke();
}
export function toast(t, cls = '') { const box = $('toast'), d = document.createElement('div'); d.className = cls; d.textContent = t; box.appendChild(d); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => d.remove(), 3800); }
function banner(a, b, c) { $('banA').textContent = a; $('banB').textContent = b; $('banC').textContent = c; const e = $('banner'); e.classList.remove('hide'); clearTimeout(banner.t); banner.t = setTimeout(() => e.classList.add('hide'), 3600); }

export let panel = null;
export function closePanels() { panel = null; for (const id of ['result', 'levels', 'shop']) $(id).classList.add('hide'); }
const starRow = n => [0, 1, 2].map(i => `<span class="${i < n ? 'on' : ''}">★</span>`).join('');
function showResult(ok) {
  panel = 'result'; const lv = LEVELS[R.lvl], id = R.lvl + 1, st = ok ? starsFor() : 0;
  $('resT').textContent = ok ? L('Évasion réussie !', 'Clean getaway!') : L('Attrapé !', 'Caught!');
  $('resT').className = ok ? 'ok' : 'ko';
  $('resS').innerHTML = ok ? starRow(st) : '';
  $('resL').innerHTML = ok ? [
    [true, L('Butin volé et sortie atteinte', 'Loot stolen, exit reached')],
    [R.t <= lv.par, L(`Temps ${fmt(R.t)} (record visé ${fmt(lv.par)})`, `Time ${fmt(R.t)} (target ${fmt(lv.par)})`)],
    [R.got === 3, L(`Os dorés ${R.got}/3`, `Golden bones ${R.got}/3`)],
  ].map(([k, t]) => `<li class="${k ? 'ok' : ''}">${img(k ? 'check' : 'close', 'mini')} ${t}</li>`).join('') + `<li class="ok earn">${img('bone', 'mini')} ${L(`+${R.earned} os dorés (total ${G.bones})`, `+${R.earned} golden bones (total ${G.bones})`)}${R.dodges ? ` · ${L(`${R.dodges} esquive${R.dodges > 1 ? 's' : ''}`, `${R.dodges} dodge${R.dodges > 1 ? 's' : ''}`)}` : ''}</li>` + nextWolfHint() : `<li>${L('Le chien t\'a attrapé. Astuce : accroupi (C) dans les hautes herbes, les chiens te perdent de vue. Le sprint (Maj) vide ton endurance : garde-en pour fuir.', 'The dog caught you. Tip: crouch (C) in the tall grass and dogs lose sight of you. Sprint (Shift) drains stamina: save it to escape.')}</li>` + (R.earned ? `<li class="ok earn">${img('bone', 'mini')} ${L(`+${R.earned} os dorés gardés`, `+${R.earned} golden bones kept`)}</li>` : '') + `<li>${MOBILE ? L('Astuce : le bouton Ruée te fait bondir hors de portée d\'un chien.', 'Tip: the Dash button leaps you out of a dog\'s reach.') : L('Astuce : la ruée (Espace) te fait bondir hors de portée d\'un chien.', 'Tip: the dash (Space) leaps you out of a dog\'s reach.')}</li>`;
  const next = ok && id < LEVELS.length, revive = !ok && !R.revived && Platform.rewardedOK();
  $('resB').innerHTML = (revive ? `<button class="btn gold" data-r="revive">${img('star')} ${L('Continuer (pub)', 'Continue (ad)')}</button>` : '') +
    `<button class="btn ${ok ? 'off' : ''}" data-r="retry">${L('Rejouer', 'Retry')}</button>` + `<button class="btn off" data-r="shop">${img('wolfhead')} ${L('Loups', 'Wolves')}</button>` + (next ? `<button class="btn" data-r="next">${L('Niveau suivant', 'Next level')} ›</button>` : '') + `<button class="btn off" data-r="levels">${L('Niveaux', 'Levels')}</button>`;
  if (ok && id === LEVELS.length) $('resL').innerHTML += `<li class="ok">${img('trophy', 'mini')} ${L('Tu as fini la Grande Évasion ! Vise les 3 étoiles partout.', 'You beat the Great Escape! Go for 3 stars everywhere.')}</li>`;
  $('result').classList.remove('hide');
}
export function resultClick(a) {
  if (a === 'revive') { Platform.rewarded(() => revive()); return; }
  closePanels();
  if (a === 'levels') { showLevels(); return; }
  if (a === 'shop') { showShop(); return; }
  Platform.interstitial();
  startLevel(a === 'next' ? R.lvl + 1 : R.lvl);
}
function revive() {
  R.revived = true; closePanels(); R.phase = 'play';
  for (const d of R.dogs) { d.state = 'rest'; d.t = 3; d.sus = 0; }
  // le loup repart un peu en arrière, loin du chien
  const P = S.P; const d = R.dogs.reduce((a, b) => d2(a.pos, P.pos) < d2(b.pos, P.pos) ? a : b);
  const dir = V(P.pos.x - d.pos.x, 0, P.pos.z - d.pos.z).normalize(); P.pos.x += dir.x * 8; P.pos.z += dir.z * 8; pushOut(P.pos, .6); P.st = stats(P).maxSt;
  toast(L('Les chiens reprennent leur souffle : file !', 'The dogs catch their breath: run!'), 'gold');
}
export function showLevels() {
  panel = 'levels';
  const total = Object.values(G.stars).reduce((s, n) => s + n, 0);
  $('lvTot').innerHTML = `${total} / ${LEVELS.length * 3} ★`;
  $('lvGrid').innerHTML = LEVELS.map((lv, i) => { const id = i + 1, open = id <= G.unl, z = ZONES_LV.find(z => z[0] === i);
    return (z ? `<h3 class="zh">${L(z[2], z[3])}</h3>` : '') + `<button class="lv ${open ? '' : 'lock'} ${lv.night ? 'night' : ''} ${lv.boss ? 'boss' : ''}" data-l="${i}" ${open ? '' : 'disabled'}><b>${id}</b><span class="nm">${L(lv.fr, lv.en)}</span><span class="st">${open ? starRow(G.stars[id] || 0) : img('lock', 'mini')}</span>${G.best[id] ? `<small>${fmt(G.best[id])}</small>` : ''}</button>`; }).join('');
  $('levels').classList.remove('hide');
}
/* ================= Ruée, bonus, loups ================= */
const dashMax = () => 1.8 * (wolf().dash || 1);
export function dash() {
  const P = S.P; if (R.phase !== 'play' || R.dashCd > 0 || P.st < 15) { if (P.st < 15 && R.phase === 'play') SFX.no(); return false; }
  R.dashCd = dashMax(); S.dashReq = true; SFX.dash && SFX.dash();
  // esquive : un chien en poursuite tout près
  if (R.dogs.some(d => d.state === 'chase' && d2(d.pos, P.pos) < 4.5)) { R.dodges++; toast(L('Esquive !', 'Dodge!'), 'gold'); }
  return true;
}
function usePower(k, w) {
  const P = S.P;
  if (k === 'speed') { R.boostT = 7; SFX.level(); burst(V(w.x, H(w.x, w.z) + 1, w.z), 0x5ad8ff, 30, 4, .16, 1, 2); toast(L('Éclair ! Endurance infinie et vitesse pendant 7 s', 'Bolt! Unlimited stamina and speed for 7 s'), 'gold'); }
  else {
    let n = 0; for (const d of R.dogs) if (d2(d.pos, P.pos) < 16) { d.state = 'rest'; d.t = 3.5; d.sus = 0; n++; }
    burst(V(w.x, H(w.x, w.z) + 1, w.z), 0xbfb8cc, 60, 6, .5, 1.6, .6); SFX.whoosh ? SFX.whoosh() : SFX.no();
    toast(n ? L(`Fumigène ! ${n} chien${n > 1 ? 's' : ''} sonné${n > 1 ? 's' : ''} 3 s`, `Smoke bomb! ${n} dog${n > 1 ? 's' : ''} dazed for 3 s`) : L('Fumigène ! Aucun chien assez près', 'Smoke bomb! No dog close enough'), 'gold');
  }
}
function applyWolf() { const w = wolf(), P = S.P; if (!P || !P.skills) return; P.skills.vitesse = (w.spd || 0) + (R.boostT > 0 ? 4 : 0); P.skills.endurance = w.end || 0; }
function nextWolfHint() {
  const nx = WOLVES.find(w => !G.owned.includes(w.id)); if (!nx) return '';
  return G.bones >= nx.price ? `<li class="ok earn">${img('wolfhead', 'mini')} ${L(`Tu peux débloquer le ${nx.fr} ! (bouton Loups)`, `You can unlock the ${nx.en}! (Wolves button)`)}</li>` : `<li>${img('wolfhead', 'mini')} ${L(`Prochain loup : ${nx.fr} à ${nx.price} os (${nx.price - G.bones} de plus)`, `Next wolf: ${nx.en} at ${nx.price} bones (${nx.price - G.bones} more)`)}</li>`;
}
let curTint = null;
export function wearWolf() { const w = wolf(); if (curTint !== w.tint) { curTint = w.tint; setWolfTint(w.tint); } applyWolf(); }
export function showShop() {
  panel = 'shop';
  $('shBones').innerHTML = `${img('bone', 'mini')} ${G.bones}`;
  const adOK = Platform.rewardedOK(), adWait = Math.max(0, Math.ceil((G.adT + 120000 - Date.now()) / 1000));
  $('shGrid').innerHTML = WOLVES.map(w => { const own = G.owned.includes(w.id), on = G.wolf === w.id;
    return `<div class="wf ${on ? 'on' : ''}"><i style="background:${w.tint}"></i><b>${L(w.fr, w.en)}</b><small>${L(w.dfr, w.den)}</small>${on ? `<button class="btn small off" disabled>${L('Équipé', 'Equipped')}</button>` : own ? `<button class="btn small" data-w="${w.id}">${L('Équiper', 'Equip')}</button>` : `<button class="btn small gold" data-b="${w.id}" ${G.bones >= w.price ? '' : 'disabled'}>${img('bone')} ${w.price}</button>`}</div>`; }).join('') +
    (adOK ? `<div class="wf ad"><b>${L('+15 os dorés', '+15 golden bones')}</b><small>${L('Regarde une courte pub', 'Watch a short ad')}</small><button class="btn small or" data-ad="1" ${adWait ? 'disabled' : ''}>${img('star')} ${adWait ? `${adWait} s` : L('Pub', 'Ad')}</button></div>` : '');
  $('shop').classList.remove('hide');
}
export function shopClick(b) {
  if (b.dataset.b) { const w = WOLVES.find(x => x.id === b.dataset.b); if (w && G.bones >= w.price && !G.owned.includes(w.id)) { G.bones -= w.price; G.owned.push(w.id); G.wolf = w.id; wearWolf(); SFX.win(); toast(L(`${w.fr} débloqué !`, `${w.en} unlocked!`), 'gold'); Tel.send('progression_completed', { step_id: 'wolf', wolf: w.id, price: w.price }); save(true); } }
  if (b.dataset.w) { G.wolf = b.dataset.w; wearWolf(); SFX.pick(); save(true); }
  if (b.dataset.ad) { Platform.rewarded(() => { G.bones += 15; G.adT = Date.now(); save(true); toast(L('+15 os dorés !', '+15 golden bones!'), 'gold'); showShop(); }); return; }
  showShop();
}
export function initEscape() {
  R.arrow = new THREE.Mesh(new THREE.ConeGeometry(.6, 1.3, 4), new THREE.MeshBasicMaterial({ color: 0xffd34a })); R.arrow.rotation.x = Math.PI; S.scene.add(R.arrow);
}
export { R as __R };
