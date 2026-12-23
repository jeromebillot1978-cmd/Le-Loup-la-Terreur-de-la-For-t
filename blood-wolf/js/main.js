// Démarrage, commandes (clavier/souris + tactile), boucle de jeu.
import {THREE,S,MOBILE,loadQuality,saveQuality,QUALITY,toast,on,emit} from './core.js';
import {buildWorld,updateEnv,ENV,SITES} from './world.js';
import {initFx,updFx,audioInit,ambience,setMuted,muted,SND} from './fx.js';
import {loadModels,updMixers} from './models.js';
import {spawnAll,updAI,addPackWolf} from './ai.js';
import {newPlayer,initPlayer,updatePlayer,updateCamera,camInput,camZoom} from './player.js';
import {loadCine} from './cine.js';
import {initGame,tickGame,hud,save,loadSave,hasSave,wipeSave,respawn,openDen,closeDen,renderDen,denClick,setTab,G} from './game.js';
const $=id=>document.getElementById(id);
if(MOBILE)document.body.classList.add('touch');

/* ---------- rendu ---------- */
loadQuality();
// création robuste du contexte WebGL : plusieurs essais, puis message clair si le navigateur l'a bloqué
const DOWN={high:'medium',medium:'mobile',mobile:'mobile'};
function glFail(msg){const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:#0b0d10;color:#e8e2d6;font:16px/1.5 system-ui;padding:24px;text-align:center';
  d.innerHTML='<div style="max-width:520px"><h2 style="color:#d23a2a;margin:0 0 12px">Affichage 3D indisponible</h2><p>'+msg+'</p><p style="opacity:.75;font-size:14px">Le jeu repassera automatiquement en qualité plus légère.</p><button style="margin-top:14px;padding:10px 18px;background:#7a1414;color:#fff;border:0;border-radius:8px;font-size:15px" onclick="location.reload()">Réessayer</button></div>';document.body.appendChild(d)}
function stepDown(){try{localStorage.setItem('bw_quality',DOWN[S.qName]||'mobile')}catch(e){}}
let renderer=null;
for(const o of[{antialias:!MOBILE&&S.qName==='high',powerPreference:'high-performance'},{antialias:false,powerPreference:'default'},{antialias:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:false}]){try{renderer=new THREE.WebGLRenderer({canvas:$('c'),...o});break}catch(e){console.warn('WebGL',e)}}
if(!renderer){stepDown();glFail('Le navigateur a bloqué WebGL pour cette page après un plantage de la carte graphique. Ferme <b>complètement</b> le navigateur (toutes les fenêtres) puis rouvre-le, ou vérifie que l’accélération matérielle est activée dans les paramètres.');throw new Error('WebGL indisponible')}
// perte de contexte (carte graphique saturée) : on baisse la qualité et on relance au lieu de rester bloqué
$('c').addEventListener('webglcontextlost',e=>{e.preventDefault();stepDown();try{save()}catch(_){}glFail('La carte graphique a été saturée. Ta partie est sauvegardée.');setTimeout(()=>location.reload(),2500)},false);
renderer.setPixelRatio(Math.min(devicePixelRatio,S.Q.pr));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
renderer.shadowMap.enabled=S.Q.shadow;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
S.renderer=renderer;S.scene=new THREE.Scene();S.camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,1500);
addEventListener('resize',()=>{S.camera.aspect=innerWidth/innerHeight;S.camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

/* ---------- commandes ---------- */
const inp={mx:0,mz:0,sprint:false,walk:false,stealth:false,act:new Set()};S.input=inp;const keys=new Set();let sprintT=false;
const ACT={Space:'jump',KeyF:'bite',KeyH:'howl',KeyR:'feroce',KeyG:'growl',KeyX:'sleep',KeyV:'dodge'};
addEventListener('keydown',e=>{if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(e.repeat)return;keys.add(e.code);
  if(S.state==='play'){if(ACT[e.code])inp.act.add(ACT[e.code]);if(e.code==='KeyC'||e.code==='ControlLeft')toggleStealth();if(e.code==='KeyE')useKey();if(e.code==='KeyL'){S.lockOff=!S.lockOff;toast(S.lockOff?'Verrouillage de l\'adversaire désactivé (L)':'Verrouillage de l\'adversaire activé (L)')}if(e.code==='Escape'||e.code==='KeyP')pause(true)}
  else if(S.state==='pause'&&(e.code==='Escape'||e.code==='KeyP'))pause(false);else if(S.state==='den'&&(e.code==='Escape'||e.code==='KeyE'))closeDen()});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
function toggleStealth(){inp.stealth=!inp.stealth;$('bStealth').classList.toggle('on',inp.stealth);if(inp.stealth){sprintT=false;$('bSprint').classList.remove('on')}}
function useKey(){if(Math.hypot(S.P.pos.x-SITES.den.door.x,S.P.pos.z-SITES.den.door.z)<6)openDen();else toast('Rien à faire ici (la tanière est le cercle doré sur la carte)')}
function readKeys(){let x=0,z=0;if(keys.has('KeyW')||keys.has('ArrowUp'))z+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))z-=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))x-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))x+=1;
  if(joy.id!==null){x+=joy.vx;z-=joy.vy}inp.mx=x;inp.mz=z;inp.sprint=keys.has('ShiftLeft')||keys.has('ShiftRight')||sprintT;inp.walk=keys.has('AltLeft')}
const canvas=$('c'),joy={id:null,x:0,y:0,vx:0,vy:0},look={id:null};
canvas.addEventListener('pointerdown',e=>{if(S.state!=='play')return;audioInit();
  if(e.pointerType==='touch'&&e.clientX<innerWidth*.45&&joy.id===null){joy.id=e.pointerId;joy.x=e.clientX;joy.y=e.clientY;joy.vx=joy.vy=0;const j=$('joy');j.classList.remove('hide');j.style.left=e.clientX+'px';j.style.top=e.clientY+'px';$('knob').style.transform='';return}
  if(e.button===2){inp.act.add('dodge');return}
  if(look.id===null)Object.assign(look,{id:e.pointerId,x:e.clientX,y:e.clientY,moved:0,btn:e.button,touch:e.pointerType==='touch'})});
addEventListener('pointermove',e=>{if(e.pointerId===joy.id){let dx=e.clientX-joy.x,dy=e.clientY-joy.y;const l=Math.hypot(dx,dy),m=52;if(l>m){dx*=m/l;dy*=m/l}joy.vx=dx/m;joy.vy=dy/m;$('knob').style.transform=`translate(${dx}px,${dy}px)`;return}
  if(e.pointerId===look.id){const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;look.moved+=Math.abs(dx)+Math.abs(dy);if(look.moved>6)camInput(dx,dy,look.touch)}});
const endP=e=>{if(e.pointerId===joy.id){joy.id=null;joy.vx=joy.vy=0;$('joy').classList.add('hide')}if(e.pointerId===look.id){if(look.moved<=6&&!look.touch&&look.btn===0&&S.state==='play')inp.act.add('bite');look.id=null}};
addEventListener('pointerup',endP);addEventListener('pointercancel',endP);
canvas.addEventListener('wheel',e=>camZoom(e.deltaY*.01),{passive:true});canvas.addEventListener('contextmenu',e=>e.preventDefault());
document.querySelectorAll('#pads [data-a]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();audioInit();const a=b.dataset.a;if(a==='sprint'){sprintT=!sprintT;b.classList.toggle('on',sprintT)}else if(a==='stealth')toggleStealth();else if(a==='use')useKey();else inp.act.add(a)}));
$('prompt').addEventListener('click',()=>openDen());

/* ---------- menus ---------- */
function pause(on){if(on&&S.state==='play'){S.state='pause';$('pause').classList.remove('hide');renderQ()}else if(!on&&S.state==='pause'){S.state='play';$('pause').classList.add('hide')}}
$('resume').onclick=()=>pause(false);$('bPause').onclick=()=>pause(true);$('bMute').onclick=()=>{setMuted(!muted);$('bMute').style.opacity=muted?.4:1};
function renderQ(){document.querySelectorAll('.qbtn').forEach(b=>b.classList.toggle('on',b.dataset.q===S.qName))}
document.querySelectorAll('.qbtn').forEach(b=>b.onclick=()=>{if(b.dataset.q===S.qName)return;saveQuality(b.dataset.q);if(S.P&&S.state!=='title')save();location.reload()});
$('respawn').onclick=respawn;$('leave').onclick=closeDen;$('sleepBtn').onclick=()=>{closeDen();S.P.mode='sleep';S.P.vel.set(0,0,0);toast('Tu dors dans ta tanière. Bouge pour te relever.')};
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTab(b.dataset.t)});$('dBody').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b&&!b.disabled)denClick(b.dataset.k)});

/* ---------- démarrage ---------- */
let last=performance.now(),frames=0;
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;if(S.hitstop>0){S.hitstop-=dt;dt*=.1}else if(S.slowmo>0){S.slowmo-=dt;dt*=.35}S.time+=dt;
  if(S.state==='play'){readKeys();const spd=updatePlayer(dt,inp);updAI(dt);const sleeping=S.P.mode==='sleep'&&S.P.alive;updateEnv(dt*(sleeping?10:1),S.P.pos);updFx(dt);updMixers(dt);tickGame(dt);hud(dt);ambience(ENV.rain,ENV.storm);updateCamera(dt,spd);S.saveT=(S.saveT||20)-dt;if(S.saveT<=0){S.saveT=20;save()}}
  else if(S.state==='title'||S.state==='dead'||S.state==='den'||S.state==='pause'){updateEnv(S.state==='title'?dt:0,S.P.pos);if(S.state==='title'){S.camera.position.set(S.P.pos.x+Math.sin(S.time*.05)*14,S.P.pos.y+5,S.P.pos.z+Math.cos(S.time*.05)*14);S.camera.lookAt(S.P.pos.x,S.P.pos.y+1,S.P.pos.z)}}
  renderer.render(S.scene,S.camera)}
async function boot(){const status=t=>$('play').textContent=t;status('Création du monde…');await new Promise(r=>setTimeout(r,30));
  buildWorld();initFx();status('Chargement des modèles…');await loadModels((a,b)=>status(`Chargement des modèles ${a}/${b}…`));
  status('Les animaux arrivent…');await new Promise(r=>setTimeout(r,10));spawnAll();S.P=newPlayer();initPlayer();initGame();await loadCine();
  S.state='title';requestAnimationFrame(frame);
  if(hasSave()){$('newGame').classList.remove('hide');status('Reprendre la chasse')}else status('Commencer la chasse');$('play').disabled=false;
  $('play').onclick=()=>start(false);$('newGame').onclick=()=>start(true);renderQ()}
function start(fresh){if(fresh)wipeSave();else{const pk=loadSave();for(let i=0;i<pk;i++)addPackWolf(i)}const P=S.P;P.hp=100+(P.lvl-1)*6+P.skills.endurance*10;P.st=100+P.skills.endurance*25;
  $('title').classList.add('hide');$('hud').classList.remove('hide');if(MOBILE)$('touch').classList.remove('hide');S.state='play';audioInit();SND.howl(1);
  toast(P.lvl===1&&G.mission===0?'Tu es le loup. Ta première proie t\'attend à la ferme, à l\'est.':'Le loup est de retour…','gold');
  setTimeout(()=>toast(MOBILE?'Joystick à gauche, glisse à droite pour la caméra. Rampe dans les hautes herbes pour te cacher.':'ZQSD bouger · Maj sprint · C ramper · Clic mordre · Espace bondir · H hurler'),2500)}
S.ui.flash=()=>window.__flash&&window.__flash();window.__BW=S;S.ENV=ENV;boot();
