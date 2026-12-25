// Démarrage, commandes (clavier/souris + tactile), boucle. Le joueur entre directement dans le jeu, sans écran titre.
import { THREE, S, MOBILE, loadQuality, saveQuality, QUALITY } from './core.js';
import { buildWorld, updateEnv, ENV, SITES } from './world.js';
import { initFx, updFx } from './fx.js';
import { loadModels, updMixers } from './models.js';
import { spawnAll, updAI, SP } from './ai.js';
import { newPlayer, initPlayer, updatePlayer, updateCamera, camInput, camZoom } from './player.js';
import { on } from './core.js';
import { audioUnlock, setAudio, OPT, audioSuspend, audioResume, SFX } from './audio.js';
const SFXc = () => { try { SFX.click(); } catch (e) { } };
import { Platform, Tel, GAME_VERSION } from './platform.js';
import { G, L, LEVELS, initEscape, updateEscape, startLevel, save, saveScore, applySave, showLevels, closePanels, resultClick, panel, toast, __R, dash, showShop, shopClick, wearWolf } from './escape.js';
import { iconURL } from './icons.js';
const $ = id => document.getElementById(id);
if (MOBILE) document.body.classList.add('touch');

/* ---------- rendu (création robuste du contexte WebGL) ---------- */
loadQuality();
const DOWN = { high: 'medium', medium: 'mobile', mobile: 'mobile' };
const stepDown = () => { try { localStorage.setItem('bw_quality', DOWN[S.qName] || 'mobile'); } catch (e) { } };
let renderer = null;
for (const o of [{ antialias: !MOBILE && S.qName === 'high', powerPreference: 'high-performance' }, { antialias: false }, { antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false }]) {
  try { renderer = new THREE.WebGLRenderer(Object.assign({ canvas: $('c') }, o)); if (renderer.getContext()) break; } catch (e) { renderer = null; }
}
if (!renderer) { $('loadT').textContent = L('Affichage 3D indisponible : ferme complètement le navigateur et rouvre-le.', '3D display unavailable: fully close the browser and reopen it.'); throw new Error('no webgl'); }
$('c').addEventListener('webglcontextlost', e => { e.preventDefault(); stepDown(); try { save(true); } catch (_) { } setTimeout(() => location.reload(), 1500); }, false);
renderer.setPixelRatio(Math.min(devicePixelRatio, S.Q.pr)); renderer.setSize(innerWidth, innerHeight); renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.32; renderer.shadowMap.enabled = S.Q.shadow; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
S.renderer = renderer; S.scene = new THREE.Scene(); S.camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .1, 1500);
addEventListener('resize', () => { S.camera.aspect = innerWidth / innerHeight; S.camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
S.ui.flash = () => { const f = $('flash'); f.style.opacity = 1; setTimeout(() => f.style.opacity = 0, 260); };

/* ---------- commandes ---------- */
const inp = { mx: 0, mz: 0, sprint: false, walk: false, stealth: false, act: new Set() }; S.input = inp; const keys = new Set(); let sprintT = false;
addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; keys.add(e.code);
  if (S.state === 'play') { if (e.code === 'KeyC' || e.code === 'ControlLeft') toggleCrouch(); if (e.code === 'KeyR' && __R.phase === 'play') startLevel(__R.lvl); if (e.code === 'Space' && !panel) dash(); if (e.code === 'Escape' || e.code === 'KeyP') pause(true); }
  else if ((panel === 'levels' || panel === 'shop') && e.code === 'Escape') { closeMenu(); }
  else if (S.state === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) pause(false);
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function toggleCrouch() { inp.stealth = !inp.stealth; $('bCrouch').classList.toggle('on', inp.stealth); if (inp.stealth) { sprintT = false; $('bSprint').classList.remove('on'); } }
function readKeys() {
  let x = 0, z = 0; if (keys.has('KeyW') || keys.has('KeyZ') || keys.has('ArrowUp')) z += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) z -= 1; if (keys.has('KeyA') || keys.has('KeyQ') || keys.has('ArrowLeft')) x -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (joy.id !== null) { x += joy.vx; z -= joy.vy; } inp.mx = x; inp.mz = z; inp.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || sprintT; inp.walk = false; inp.act.clear(); if (S.dashReq) { S.dashReq = false; inp.act.add('dodge'); }
}
const canvas = $('c'), joy = { id: null, x: 0, y: 0, vx: 0, vy: 0 }, look = { id: null };
canvas.addEventListener('pointerdown', e => {
  if (S.state !== 'play') return;
  if (e.pointerType === 'touch' && e.clientX < innerWidth * .45 && joy.id === null) { joy.id = e.pointerId; joy.x = e.clientX; joy.y = e.clientY; joy.vx = joy.vy = 0; const j = $('joy'); j.classList.remove('hide'); j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; $('knob').style.transform = ''; return; }
  if (look.id === null) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' });
});
addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) { let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const l = Math.hypot(dx, dy), m = 52; if (l > m) { dx *= m / l; dy *= m / l; } joy.vx = dx / m; joy.vy = dy / m; $('knob').style.transform = `translate(${dx}px,${dy}px)`; return; }
  if (e.pointerId === look.id) { const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; camInput(dx, dy, look.touch); }
});
const endP = e => { if (e.pointerId === joy.id) { joy.id = null; joy.vx = joy.vy = 0; $('joy').classList.add('hide'); } if (e.pointerId === look.id) look.id = null; };
addEventListener('pointerup', endP); addEventListener('pointercancel', endP);
canvas.addEventListener('wheel', e => camZoom(e.deltaY * .01), { passive: true }); canvas.addEventListener('contextmenu', e => e.preventDefault());
$('bSprint').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); sprintT = !sprintT; $('bSprint').classList.toggle('on', sprintT); if (sprintT && inp.stealth) toggleCrouch(); });
$('bCrouch').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); toggleCrouch(); });
$('bDash').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (S.state === 'play' && !panel) dash(); });
// le son ne peut démarrer qu'après un premier geste du joueur
const unlock = () => { audioUnlock(); ['pointerdown', 'keydown', 'touchstart'].forEach(ev => removeEventListener(ev, unlock, true)); };
['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, unlock, true));

/* ---------- menus ---------- */
$('resB').addEventListener('click', e => { const b = e.target.closest('button[data-r]'); if (b) { SFXc(); resultClick(b.dataset.r); } });
$('lvGrid').addEventListener('click', e => { const b = e.target.closest('button[data-l]'); if (b && !b.disabled) { SFXc(); closePanels(); Platform.interstitial(); startLevel(+b.dataset.l); } });
function closeMenu() { closePanels(); if (__R.phase !== 'play') startLevel(__R.lvl); }
$('lvClose').addEventListener('click', () => { SFXc(); closeMenu(); });
$('shClose').addEventListener('click', () => { SFXc(); closeMenu(); });
$('shGrid').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { SFXc(); shopClick(b); } });
$('bShop').addEventListener('click', () => { SFXc(); if (S.state === 'play') showShop(); });
$('bLevels').addEventListener('click', () => { SFXc(); if (S.state === 'play') showLevels(); });
$('bRetry').addEventListener('click', () => { SFXc(); if (S.state === 'play' && __R.phase === 'play') startLevel(__R.lvl); });
$('bPause').addEventListener('click', () => pause(true));
$('resume').addEventListener('click', () => pause(false));
let resetArm = false;
function renderPause() {
  $('pBody').innerHTML = `
    <div class="opt"><span>${L('Musique', 'Music')}</span><button class="btn small ${OPT.music ? '' : 'off'}" data-o="music">${OPT.music ? L('Oui', 'On') : L('Non', 'Off')}</button></div>
    <div class="opt"><span>${L('Bruitages', 'Sound effects')}</span><button class="btn small ${OPT.sound ? '' : 'off'}" data-o="sound">${OPT.sound ? L('Oui', 'On') : L('Non', 'Off')}</button></div>
    <div class="opt"><span>${L('Qualité graphique', 'Graphics quality')}</span><span>${Object.keys(QUALITY).map(q => `<button class="btn small ${S.qName === q ? 'gold' : ''}" data-q="${q}">${{ high: L('Élevée', 'High'), medium: L('Moyenne', 'Medium'), mobile: 'Mobile' }[q]}</button>`).join(' ')}</span></div>
    <div class="opt"><span>${L('Langue', 'Language')}</span><span><button class="btn small ${Platform.lang === 'fr' ? 'gold' : ''}" data-l="fr">Français</button> <button class="btn small ${Platform.lang === 'en' ? 'gold' : ''}" data-l="en">English</button></span></div>
    <p class="keys">${MOBILE ? L('Joystick à gauche pour bouger, glisse à droite pour tourner la caméra.', 'Joystick on the left to move, swipe on the right to turn the camera.') : L('Bouger : ZQSD / WASD / flèches · Courir : Maj · Ruée : Espace · Se cacher : C · Recommencer : R · Caméra : souris', 'Move: WASD / arrows · Sprint: Shift · Dash: Space · Crouch: C · Restart: R · Camera: mouse')}</p>
    <p class="ver"><button class="btn small off" data-r="1">${resetArm ? L('Touche encore pour tout effacer', 'Tap again to erase everything') : L('Effacer la partie', 'Reset progress')}</button> · ${L('Version', 'Version')} ${GAME_VERSION}</p>`;
}
$('pBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.o) { setAudio({ [b.dataset.o]: !OPT[b.dataset.o] }); G.opt = { music: OPT.music, sound: OPT.sound }; save(); }
  if (b.dataset.q) { if (b.dataset.q !== S.qName) { saveQuality(b.dataset.q); save(true); setTimeout(() => location.reload(), 400); } }
  if (b.dataset.l) { Platform.lang = b.dataset.l; G.lang = b.dataset.l; save(); applyTexts(); }
  if (b.dataset.r) { if (!resetArm) resetArm = true; else { Platform.wipe().then(() => location.reload()); return; } }
  renderPause();
});
function pause(on) {
  if (on && S.state === 'play') { S.state = 'pause'; Platform.pause(); resetArm = false; renderPause(); $('pause').classList.remove('hide'); save(true); }
  else if (!on && S.state === 'pause') { S.state = 'play'; Platform.resume(); $('pause').classList.add('hide'); }
}
function applyTexts() {
  document.documentElement.lang = Platform.lang;
  document.querySelectorAll('[data-fr]').forEach(e => e.textContent = L(e.dataset.fr, e.dataset.en) + (e.dataset.key && !MOBILE ? e.dataset.key : ''));
  document.querySelectorAll('img[data-i]').forEach(e => e.src = iconURL(e.dataset.i));
}
// pause de la plateforme (pub, onglet caché) : le jeu et le son s'arrêtent
let platHold = false;
Platform.onPause = () => { platHold = true; setAudio({ hold: true }); save(true); };
Platform.onResume = () => { platHold = false; setAudio({ hold: false }); };
Platform.onAudio = on => setAudio({ hold: !on || platHold });
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(true); audioSuspend(); } else audioResume(); });
addEventListener('pagehide', () => save(true));
document.addEventListener('freeze', () => save(true));

/* ---------- boucle ---------- */
// garde-fou : une position invalide ramène le loup devant sa tanière au lieu de figer l'image
function safePos() { const p = S.P.pos; if (Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) return; const d = SITES.den.door; p.set(d.x, 0, d.z); S.P.vel.set(0, 0, 0); S.P.vy = 0; S.P.air = false; }
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; S.time += dt;
  const live = S.state === 'play' && !panel && !platHold;
  if (live) {
    readKeys(); const spd = updatePlayer(dt, inp); safePos(); updAI(dt); updateEnv(dt, S.P.pos); updFx(dt); updMixers(dt); updateEscape(dt); updateCamera(dt, spd);
  } else updateEnv(0, S.P.pos);
  Tel.frame(now, live);
  renderer.render(S.scene, S.camera);
}
async function boot() {
  const status = (t, p) => { $('loadT').textContent = t; if (p !== undefined) $('loadB').style.width = p + '%'; };
  await Platform.init();
  applyTexts(); status(L('Création du monde…', 'Building the world…'), 15);
  const saved = await Platform.load(saveScore); if (saved) applySave(saved);
  if (G.lang) Platform.lang = G.lang; if (G.opt) setAudio(G.opt); applyTexts();
  await new Promise(r => setTimeout(r, 30));
  // un monde paisible : les animaux de la ferme ne chargent pas et il n'y a ni prédateurs ni fermiers armés
  for (const k in SP) delete SP[k].atk;
  buildWorld(); initFx(); status(L('Chargement des animaux…', 'Loading the animals…'), 45);
  await loadModels((a, b) => status(L(`Chargement ${a}/${b}…`, `Loading ${a}/${b}…`), 45 + a / Math.max(1, b) * 30));
  spawnAll();
  for (const arr of [S.dogs, S.farmers, S.rivals, S.pack]) { for (const o of arr) { const r = (o.v && o.v.root) || (o.w && o.w.root); if (r) S.scene.remove(r); } arr.length = 0; }
  S.P = newPlayer(); initPlayer(); S.P.hurt = () => { };
  status(L('Le loup se réveille…', 'The wolf wakes up…'), 85);
  initEscape(); wearWolf(); startLevel(Math.min(G.unl, LEVELS.length) - 1);
  S.state = 'play'; requestAnimationFrame(frame);
  status('', 100); $('loading').classList.add('hide'); $('hud').classList.remove('hide'); if (MOBILE) $('touch').classList.remove('hide');
  Platform.ready(); Platform.start();
  setTimeout(() => toast(MOBILE ? L('Joystick à gauche pour bouger, glisse à droite pour regarder autour', 'Joystick on the left to move, swipe right to look around') : L('ZQSD / WASD pour bouger · Maj pour courir · Espace pour la ruée · C pour te cacher · souris pour la caméra', 'WASD to move · Shift to sprint · Space to dash · C to crouch · mouse for the camera'), 'gold'), 1200);
}
window.__W = { S, G };
boot();
