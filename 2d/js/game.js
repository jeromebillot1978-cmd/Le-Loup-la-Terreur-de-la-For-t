// Blood Wolf 2D — jeu vu de côté, décors et animaux peints (images Gemini).
// Chaque image déposée dans img/ (et listée dans img/liste.json) remplace la version provisoire.
'use strict';
const $=id=>document.getElementById(id);
const MOBILE=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window);
if(MOBILE)document.body.classList.add('touch');
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),RR=(a,b)=>a+Math.random()*(b-a);
const cv=$('c'),ctx=cv.getContext('2d');let W=0,Hh=0,DPR=1;
function resize(){DPR=Math.min(devicePixelRatio||1,MOBILE?1.5:2);W=cv.width=Math.round(innerWidth*DPR);Hh=cv.height=Math.round(innerHeight*DPR)}addEventListener('resize',resize);resize();

/* ---------- monde ---------- */
const WORLD=9200;
const ZONES=[{id:'tan',n:'La tanière',a:0,b:1300,ground:'foret',bg:'foret'},{id:'ferme',n:'La ferme',a:1300,b:3300,ground:'herbe',bg:'ferme'},{id:'pat',n:'Les pâturages',a:3300,b:4900,ground:'herbe',bg:'champs'},
  {id:'foret',n:'La forêt profonde',a:4900,b:6900,ground:'foret',bg:'foret'},{id:'mont',n:'Les montagnes',a:6900,b:WORLD,ground:'neige',bg:'mont'}];
const zoneAt=x=>ZONES.find(z=>x>=z.a&&x<z.b)||ZONES[ZONES.length-1];
const gy=x=>Math.sin(x*.0021)*22+Math.sin(x*.0057+1.3)*9+(x>6900?Math.min(1,(x-6900)/900)*Math.sin(x*.0013)*40:0);
const DEN_X=300;

/* ---------- images ---------- */
const IMG={};let LIST=[];
const load=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
// noms attendus → repli si l'image n'existe pas encore
const FALL={loup_course1:'loup_repos',loup_course2:'loup_repos',loup_bond:'loup_grogne',loup_morsure:'loup_grogne',loup_hurle:'loup_repos',loup_blesse:'loup_grogne',loup_couche:'loup_repos',
  ours_marche:'ours_repos',ours_frappe:'ours_debout',ours_vaincu:'ours_repos',sanglier_charge:'sanglier_repos',sanglier_vaincu:'sanglier_repos',mouton_course:'mouton_repos',mouton_vaincu:'mouton_repos',
  poule_course:'poule_repos',coq_course:'coq_repos',vache_course:'vache_repos',loup_rival_morsure:'loup_rival'};
function spr(n){if(IMG[n])return IMG[n];const f=FALL[n];return f?spr(f):null}
const BGIMG={};

/* ---------- décors peints (générés si les images Gemini manquent) ---------- */
function off(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c}
function rnd(seed){return()=>((seed=seed*16807%2147483647)-1)/2147483646}
const L={};
function buildLayers(){const r=rnd(7),TW=2400,TH=900;
  L.mont=off(TW,TH,(g,w,h)=>{for(const[col,base,amp,s]of[['#2a3448',.55,.35,3],['#1b2232',.7,.25,9]]){const r2=rnd(s);g.fillStyle=col;g.beginPath();g.moveTo(0,h);let y=h*base;for(let x=0;x<=w;x+=40){y=clamp(y+(r2()-.5)*120,h*(base-amp),h*(base+.05));if(x>=w-40)y=h*base;g.lineTo(x,y)}g.lineTo(w,h);g.fill()}
    const gr=g.createLinearGradient(0,h*.2,0,h*.55);gr.addColorStop(0,'rgba(220,230,245,.55)');gr.addColorStop(1,'rgba(220,230,245,0)');g.globalCompositeOperation='source-atop';g.fillStyle=gr;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';
    const m=g.createLinearGradient(0,h*.6,0,h);m.addColorStop(0,'rgba(120,140,170,0)');m.addColorStop(1,'rgba(120,140,170,.35)');g.fillStyle=m;g.fillRect(0,0,w,h)});
  const pines=(g,w,h,n,hmin,hmax,col,seed,yb)=>{const r2=rnd(seed);for(let i=0;i<n;i++){const x=r2()*w,ht=lerp(hmin,hmax,r2()),wd=ht*.32,y=h*yb+r2()*30;g.fillStyle=col;for(let k=0;k<6;k++){const t=k/6,yy=y-ht*t,ww=wd*(1-t*.8);g.beginPath();g.moveTo(x-ww,yy);g.lineTo(x,yy-ht*.3);g.lineTo(x+ww,yy);g.fill()}g.fillRect(x-wd*.06,y-ht*.15,wd*.12,ht*.2)}};
  L.foretLoin=off(TW,TH,(g,w,h)=>{pines(g,w,h,170,180,330,'#1a2a30',3,.78);const m=g.createLinearGradient(0,h*.5,0,h);m.addColorStop(0,'rgba(140,160,190,0)');m.addColorStop(1,'rgba(140,160,190,.5)');g.fillStyle=m;g.fillRect(0,0,w,h)});
  L.foretPres=off(TW,TH,(g,w,h)=>{pines(g,w,h,60,380,620,'#0c1418',11,.92);const r2=rnd(5);for(let i=0;i<14;i++){const x=r2()*w,tw=18+r2()*26;g.fillStyle='#090d10';g.fillRect(x,0,tw,h)}});
  L.champs=off(TW,TH,(g,w,h)=>{const r2=rnd(21);g.fillStyle='#1e2a22';g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=60)g.lineTo(x,h*.72-Math.sin(x*.004)*30-r2()*8);g.lineTo(w,h);g.fill();
    for(let i=0;i<9;i++){const x=r2()*w,s=60+r2()*50;g.fillStyle='#172018';g.beginPath();g.arc(x,h*.68-s*.4,s,0,7);g.fill();g.fillRect(x-6,h*.68-s*.4,12,s)}
    g.strokeStyle='#3a2c20';g.lineWidth=5;for(let x=0;x<w;x+=110){g.beginPath();g.moveTo(x,h*.8);g.lineTo(x,h*.86);g.stroke()}g.lineWidth=3;g.beginPath();g.moveTo(0,h*.815);g.lineTo(w,h*.815);g.moveTo(0,h*.84);g.lineTo(w,h*.84);g.stroke()});
  L.ferme=off(TW,TH,(g,w,h)=>{const wall=IMG.__mur&&g.createPattern(IMG.__mur,'repeat'),roof=IMG.__tuiles&&g.createPattern(IMG.__tuiles,'repeat'),wood=IMG.__bois&&g.createPattern(IMG.__bois,'repeat');
    const house=(x,y,bw,bh,fill,rf,lit)=>{g.fillStyle=fill||'#3a3630';g.fillRect(x,y-bh,bw,bh);g.fillStyle=rf||'#4a2a22';g.beginPath();g.moveTo(x-20,y-bh);g.lineTo(x+bw/2,y-bh-bh*.6);g.lineTo(x+bw+20,y-bh);g.fill();
      if(lit)for(let i=0;i<3;i++){const wx=x+bw*.2+i*bw*.28,wy=y-bh*.62;g.fillStyle='#ffb050';g.fillRect(wx,wy,bw*.12,bh*.22);const gl=g.createRadialGradient(wx+bw*.06,wy+bh*.1,2,wx+bw*.06,wy+bh*.1,90);gl.addColorStop(0,'rgba(255,170,80,.45)');gl.addColorStop(1,'rgba(255,170,80,0)');g.fillStyle=gl;g.fillRect(wx-90,wy-90,180+bw*.12,180)}
      g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x,y-bh,bw,bh)};
    house(300,h*.8,420,240,wall,roof,1);house(900,h*.8,380,300,wood,roof,0);house(1600,h*.8,300,200,wall,roof,1);g.fillStyle='#262018';g.fillRect(2000,h*.8-260,90,260);g.beginPath();g.arc(2045,h*.8-260,45,Math.PI,0);g.fill();
    g.strokeStyle='#2a2018';g.lineWidth=6;for(let x=0;x<w;x+=90){g.beginPath();g.moveTo(x,h*.8);g.lineTo(x,h*.86);g.stroke()}g.lineWidth=4;g.beginPath();g.moveTo(0,h*.82);g.lineTo(w,h*.82);g.stroke()});
  L.herbeFG=off(TW,300,(g,w,h)=>{const r2=rnd(9);for(let i=0;i<900;i++){const x=r2()*w,ht=20+r2()*90;g.strokeStyle=`rgba(${10+r2()*20|0},${18+r2()*24|0},${12+r2()*14|0},.95)`;g.lineWidth=2+r2()*3;g.beginPath();g.moveTo(x,h);g.quadraticCurveTo(x+(r2()-.5)*30,h-ht*.6,x+(r2()-.5)*40,h-ht);g.stroke()}});
}
const GROUND={};

/* ---------- état ---------- */
const S={state:'loading',t:0,cam:{x:DEN_X,y:15,z:1},shake:0,hitstop:0,slow:0,fx:[],splats:[],flakes:[],ents:[],P:null,foe:null,weather:'clair',wT:120,night:1,muted:false,tips:0,tipT:2};
const P={x:DEN_X+150,y:0,vx:0,vy:0,face:1,hp:100,food:80,st:100,pw:0,lvl:1,xp:0,pts:0,bones:0,kills:0,crouch:false,air:false,pounce:false,biteCd:0,biteT:0,dodgeT:0,dodgeCd:0,inv:0,eatT:0,howlT:0,howlCd:0,growlT:0,growlCd:0,feroT:0,hurtT:0,sleep:false,alive:true,ph:0,lock:null,combo:0,comboT:0,cows:false,
  skills:{vitesse:0,endurance:0,crocs:0,discretion:0}};S.P=P;
const maxHp=()=>100+(P.lvl-1)*8+P.skills.endurance*12,maxSt=()=>100+P.skills.endurance*25,biteDmg=()=>(1+P.skills.crocs*.35)*(1+(P.lvl-1)*.05),xpNeed=()=>60+(P.lvl-1)*45;

/* ---------- créatures ---------- */
const K={
  poule:{img:'poule_repos',run:'poule_course',h:58,hp:1,spd:330,fear:260,food:12,xp:5,zig:1,snd:'cluck',name:'Poule'},
  coq:{img:'coq_repos',run:'coq_course',h:78,hp:1,spd:340,fear:160,food:14,xp:7,zig:1,snd:'cluck',name:'Coq',atk:{dmg:4,reach:70,wind:.25}},
  mouton:{img:'mouton_repos',run:'mouton_course',down:'mouton_vaincu',h:100,hp:2,spd:300,fear:330,food:30,xp:12,herd:1,snd:'bleat',name:'Mouton'},
  vache:{img:'vache_repos',run:'vache_course',h:165,hp:6,spd:200,fear:240,food:70,xp:30,snd:'moo',name:'Vache',locked:1,atk:{dmg:14,reach:130,wind:.5,hurtOnly:1}},
  sanglier:{img:'sanglier_repos',run:'sanglier_charge',down:'sanglier_vaincu',h:115,hp:8,spd:420,fear:0,food:50,xp:30,snd:'grunt',name:'Sanglier',fighter:1,atk:{dmg:15,reach:110,wind:.55,charge:1}},
  ours:{img:'ours_repos',run:'ours_marche',rear:'ours_debout',hit:'ours_frappe',down:'ours_vaincu',h:200,rearH:300,hp:55,spd:300,fear:0,food:0,xp:200,snd:'roar',name:'Ours',fighter:1,flees:1,atk:{dmg:24,reach:150,wind:.75}},
  rival:{img:'loup_rival',run:'loup_rival',h:140,hp:14,spd:420,fear:0,food:40,xp:70,snd:'growl',name:'Loup errant',fighter:1,atk:{dmg:10,reach:120,wind:.4}},
  alpha:{img:'loup_rival',run:'loup_rival',h:180,hp:38,spd:440,fear:0,food:60,xp:300,snd:'growl',name:'Alpha noir',fighter:1,flees:1,atk:{dmg:16,reach:140,wind:.45},tint:'#000'},
  fermier:{h:185,hp:999,spd:200,fear:0,food:0,xp:0,name:'Fermier',human:1,atk:{dmg:14,reach:110,wind:.5}},
};
function ent(k,x,o={}){const d=K[k],e={k,d,x,y:0,vx:0,face:Math.random()<.5?1:-1,hp:d.hp,state:'idle',t:RR(0,3),cd:0,wind:0,stag:0,ph:Math.random()*6,home:x,range:o.range||300,dead:0,hurt:0,alarm:0,...o};S.ents.push(e);return e}
function spawn(){S.ents=[];
  for(let i=0;i<7;i++)ent('poule',RR(1500,2100),{range:350});ent('coq',1850,{range:300});for(let i=0;i<4;i++)ent('vache',RR(2500,3150),{range:300});ent('fermier',2200,{range:700});
  for(let i=0;i<12;i++)ent('mouton',RR(3500,4700),{range:500});
  for(let i=0;i<3;i++)ent('sanglier',RR(5100,6700),{range:400});ent('ours',6000,{range:500});ent('rival',5400,{range:400});ent('rival',6500,{range:400});
  ent('ours',7600,{range:400});ent('rival',8100,{range:350});ent('rival',8300,{range:350});ent('alpha',8700,{range:300})}

/* ---------- sons ---------- */
let AC=null,master=null,NB=null;
function audio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=S.muted?0:.7;master.connect(AC.destination);NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const n=AC.createBufferSource();n.buffer=NB;n.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=350;const g=AC.createGain();g.gain.value=.05;n.connect(f).connect(g).connect(master);n.start()}catch(e){}}
function env(g,t,a,p,h,r){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.setValueAtTime(p,t+a+h);g.gain.linearRampToValueAtTime(0,t+a+h+r)}
function osc(type,f0,f1,dur,v,t0=0,lp=0){if(!AC)return;const t=AC.currentTime+t0,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);env(g,t,.01,v,dur*.4,dur*.6);let n=o;if(lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;o.connect(f);n=f}n.connect(g).connect(master);o.start(t);o.stop(t+dur+.1)}
function noise(dur,v,fr,type='bandpass',t0=0){if(!AC)return;const t=AC.currentTime+t0,n=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();n.buffer=NB;f.type=type;f.frequency.value=fr;env(g,t,.01,v,dur*.3,dur*.7);n.connect(f).connect(g).connect(master);n.start(t,Math.random(),dur+.1)}
const vol=x=>clamp(1-Math.abs(x-P.x)/1400,0,1);
const SND={bite(){noise(.1,.35,2200,'highpass');osc('sine',150,55,.14,.35)},growl(v=1){noise(1,.35*v,170,'lowpass');osc('sawtooth',90,70,1,.12*v,0,300)},hurt(){osc('triangle',700,240,.35,.2)},
  howl(){if(!AC)return;const t=AC.currentTime,dl=AC.createDelay(1);dl.delayTime.value=.35;const fb=AC.createGain();fb.gain.value=.4;dl.connect(fb).connect(dl);dl.connect(master);for(const[m,v]of[[1,.24],[1.5,.07]]){const o=AC.createOscillator(),g=AC.createGain(),l=AC.createOscillator(),lg=AC.createGain();o.frequency.setValueAtTime(280*m,t);o.frequency.linearRampToValueAtTime(520*m,t+.9);o.frequency.linearRampToValueAtTime(580*m,t+2.2);o.frequency.linearRampToValueAtTime(380*m,t+3.3);l.frequency.value=5;lg.gain.value=7*m;l.connect(lg).connect(o.frequency);env(g,t,.5,v,2,.9);o.connect(g);g.connect(master);g.connect(dl);o.start(t);l.start(t);o.stop(t+4);l.stop(t+4)}},
  cluck(x){const v=vol(x);for(let i=0;i<3;i++)osc('triangle',RR(850,1000),560,.08,.1*v,i*.11)},bleat(x){osc('sawtooth',440,380,.55,.12*vol(x),0,1200)},moo(x){osc('sawtooth',120,100,1.1,.16*vol(x),0,600)},
  grunt(x){const v=vol(x);osc('sawtooth',110,70,.3,.16*v,0,500);noise(.3,.1*v,300,'lowpass')},roar(x){const v=vol(x);noise(1.4,.45*v,140,'lowpass');osc('sawtooth',90,55,1.4,.22*v,0,400)},shout(x){osc('sawtooth',260,200,.5,.08*vol(x),0,1500)},
  chime(){[523,659,784,1046].forEach((f,i)=>osc('sine',f,f,.5,.12,i*.09))},thump(){noise(.25,.35,200,'lowpass');osc('sine',90,40,.25,.35)}};

/* ---------- effets ---------- */
function burst(x,y,col,n,spd,size,life=.8,grav=900){for(let i=0;i<n;i++){const a=RR(-Math.PI,0),v=spd*RR(.3,1);S.fx.push({x,y,vx:Math.cos(a)*v,vy:-Math.sin(a)*v,col,s:size*RR(.6,1.3),l:life*RR(.6,1.2),m:life,g:grav})}}
function blood(x,y,a=1){burst(x,y,'#7a0a0c',Math.round(10*a),420,5,.7,1400);burst(x,y,'#a8141a',Math.round(5*a),300,3.5,.6,1400);if(S.splats.length>30)S.splats.shift();S.splats.push({x:x+RR(-20,20),w:RR(30,70)*a,l:22})}
const shake=a=>S.shake=Math.max(S.shake,a);
function toast(t,c=''){const T=$('toast');if([...T.children].some(x=>x.textContent===t))return;const d=document.createElement('div');d.textContent=t;if(c)d.className=c;T.prepend(d);while(T.children.length>3)T.lastChild.remove();setTimeout(()=>d.remove(),3600)}

/* ---------- missions ---------- */
const MISSIONS=[{t:'Première chasse',d:'Capture 3 poules à la ferme (à droite).',goal:3,f:e=>e.k==='poule'||e.k==='coq'},{t:'Le pâturage',d:'Chasse 2 moutons dans les pâturages.',goal:2,f:e=>e.k==='mouton'},
  {t:'Le grand prédateur',d:'Atteins le niveau 4 pour débloquer la chasse aux vaches.',goal:4,val:()=>P.lvl,done:()=>{P.cows=true;toast('La chasse aux vaches est débloquée !','gold')}},{t:'Le troupeau',d:'Chasse une vache à la ferme.',goal:1,f:e=>e.k==='vache'},
  {t:'La forêt profonde',d:'Terrasse un sanglier.',goal:1,f:e=>e.k==='sanglier'},{t:'Le duel',d:'Vaincs 2 loups errants.',goal:2,f:e=>e.k==='rival'},{t:'Le colosse',d:'Fais fuir un ours.',goal:1,f:e=>e.k==='ours'},{t:'La terreur de la vallée',d:'Vaincs l\'alpha noir au sommet des montagnes.',goal:1,f:e=>e.k==='alpha'}];
const G={m:0,p:0};
function advance(e){const m=MISSIONS[G.m];if(!m)return;if(m.val)G.p=m.val();else if(e&&m.f(e))G.p++;if(G.p>=m.goal){m.done&&m.done();gainXp(60+G.m*30);P.bones+=5+G.m*2;SND.chime();toast(`Mission accomplie : ${m.t}`,'gold');G.m++;G.p=0;const n=MISSIONS[G.m];if(n){setTimeout(()=>toast('Nouvelle mission : '+n.t),1800);if(n.val)G.p=n.val()}else setTimeout(()=>toast('Tu es le prédateur dominant de la vallée !','gold'),1800);save()}}
function gainXp(n){P.xp+=n;while(P.xp>=xpNeed()){P.xp-=xpNeed();P.lvl++;P.pts++;P.hp=maxHp();SND.chime();toast(`Niveau ${P.lvl} ! +1 point de compétence (tanière)`,'gold');advance(null)}}

/* ---------- sauvegarde ---------- */
const KEY='bloodwolf2d_1';
function save(){try{localStorage.setItem(KEY,JSON.stringify({lvl:P.lvl,xp:P.xp,pts:P.pts,bones:P.bones,skills:P.skills,cows:P.cows,m:G.m,p:G.p,kills:P.kills}))}catch(e){}}
function loadSave(){try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(!d)return;Object.assign(P,{lvl:d.lvl,xp:d.xp,pts:d.pts,bones:d.bones,cows:d.cows,kills:d.kills||0});Object.assign(P.skills,d.skills||{});G.m=d.m||0;G.p=d.p||0}catch(e){}}

/* ---------- commandes ---------- */
const keys=new Set(),act=new Set();let sprintT=false;
const KA={Space:'jump',KeyF:'bite',KeyR:'feroce',KeyG:'growl',KeyH:'howl',KeyV:'dodge',KeyX:'sleep',KeyE:'use'};
addEventListener('keydown',e=>{if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.repeat)return;keys.add(e.code);audio();
  if(S.state==='play'){if(KA[e.code])act.add(KA[e.code]);if(e.code==='KeyC'||e.code==='ControlLeft'||e.code==='ArrowDown')P.crouch=!P.crouch,$('tStealth').classList.toggle('on',P.crouch);if(e.code==='Escape'||e.code==='KeyP')pause(true)}
  else if(S.state==='pause'&&(e.code==='Escape'||e.code==='KeyP'))pause(false);else if(S.state==='den'&&(e.code==='Escape'||e.code==='KeyE'))closeDen()});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
cv.addEventListener('pointerdown',e=>{if(S.state!=='play'||e.pointerType==='touch')return;audio();if(e.button===2)act.add('dodge');else act.add('bite')});cv.addEventListener('contextmenu',e=>e.preventDefault());
const hold={l:false,r:false};
document.querySelectorAll('[data-a]').forEach(b=>{const a=b.dataset.a;const down=e=>{e.preventDefault();audio();if(a==='left')hold.l=true;else if(a==='right')hold.r=true;else if(a==='sprint'){sprintT=!sprintT;b.classList.toggle('on',sprintT)}else if(a==='stealth'){P.crouch=!P.crouch;b.classList.toggle('on',P.crouch)}else act.add(a)};
  const up=e=>{if(a==='left')hold.l=false;if(a==='right')hold.r=false};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up)});

/* ---------- joueur ---------- */
function updatePlayer(dt){const busy=P.eatT>0||P.howlT>0||P.sleep||!P.alive;
  for(const k of['biteCd','biteT','dodgeT','dodgeCd','inv','howlCd','growlT','growlCd','feroT','hurtT','comboT'])P[k]-=dt;if(P.eatT>0)P.eatT-=dt;if(P.howlT>0)P.howlT-=dt;if(P.comboT<=0)P.combo=0;
  let dir=(keys.has('KeyD')||keys.has('ArrowRight')||hold.r?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')||hold.l?1:0);
  if(P.sleep&&(dir||act.size)){P.sleep=false;act.clear();toast('Le loup se relève')}if(dir&&(P.eatT>0||P.howlT>0)){P.eatT=0;P.howlT=0}
  const sprint=(keys.has('ShiftLeft')||keys.has('ShiftRight')||sprintT)&&dir&&P.st>2&&!P.crouch;const base=(260+P.skills.vitesse*22)*(P.food<=0?.75:1);
  let tv=busy?0:dir*(P.crouch?base*.45:sprint?base*2.2:base*1.35);
  if(!P.air&&P.dodgeT<=0)P.vx=damp(P.vx,tv,dir?8:10,dt);
  // regard : vers l'adversaire verrouillé, sinon vers le mouvement
  const L=P.lock;if(L&&!(sprint&&Math.sign(dir)!==Math.sign(L.x-P.x)))P.face=Math.sign(L.x-P.x)||P.face;else if(dir&&!busy)P.face=dir;
  if(sprint&&Math.abs(P.vx)>300)P.st-=dt*20;else P.st=Math.min(maxSt(),P.st+dt*(P.crouch?16:12));P.st=Math.max(0,P.st);
  P.food-=dt*(.14+(sprint?.1:0))*(P.sleep?.4:1);if(P.food<=0){P.food=0;hurtP(dt*1.4,null,true)}else if(P.food>30)P.hp=Math.min(maxHp(),P.hp+dt*(P.sleep?(Math.abs(P.x-DEN_X)<160?10:4):1));P.pw=Math.max(0,P.pw-dt*.15);
  // actions
  if(act.has('bite')&&!busy&&P.biteCd<=0){const t=nearestTarget(P.lock?520:180);const d=t?Math.abs(t.x-P.x):1e9;
    if(t&&d>170&&d<520&&!P.air&&P.st>=10){P.st-=10;P.biteCd=.5;P.air=true;P.pounce=true;P.vy=520;P.face=Math.sign(t.x-P.x);P.vx=P.face*(d-90)/.55;SND.growl(.6);dust(P.x,20)}
    else{P.biteCd=.4;P.biteT=.3;P.combo=P.comboT>0?P.combo+1:1;P.comboT=1.1;P.st=Math.max(0,P.st-3);SND.bite();if(!P.air)P.vx+=P.face*180;let dmg=biteDmg();if(P.combo>=3){dmg*=1.8;P.combo=0}if(t&&d<180+t.d.h*.3)strike(t,dmg)}}
  if(act.has('jump')&&!busy&&!P.air){const fast=Math.abs(P.vx)>420;const c=fast?14:7;if(P.st>=c){P.st-=c;P.air=true;P.pounce=fast;P.vy=fast?560:640;if(fast)P.vx=P.face*Math.max(Math.abs(P.vx),620);dust(P.x,14)}}
  if(act.has('dodge')&&!busy&&!P.air&&P.dodgeCd<=0){if(P.st<15)toast('Trop essoufflé pour esquiver');else{P.st-=15;P.dodgeCd=.55;P.dodgeT=.3;P.inv=.42;P.vx=-P.face*900;P.vy=0;dust(P.x,12)}}
  if(act.has('feroce')&&!busy){if(P.skills.crocs<2)toast('Attaque féroce : améliore tes Crocs au niveau 2 (tanière)');else if(P.pw<40)toast('Puissance insuffisante (40 requis)');else if(P.feroT<=0){P.pw-=40;P.feroT=.6;P.biteT=.6;P.vx=P.face*1100;SND.growl();SND.bite();shake(14);const t=nearestTarget(300);if(t){const low=t.hp<=t.d.hp*.35;if(low&&!t.d.human){strike(t,999);S.slow=.8;toast('Mise à mort !','gold')}else strike(t,biteDmg()*4)}}}
  if(act.has('growl')&&!busy&&P.growlCd<=0){P.growlCd=5;P.growlT=1.4;SND.growl();for(const e of S.ents)if(Math.abs(e.x-P.x)<420&&e.state!=='down'){e.stag=Math.max(e.stag,e.d.fighter?.6:1.2);e.wind=0}}
  if(act.has('howl')&&!busy&&!P.air){if(P.howlCd>0)toast(`Encore ${Math.ceil(P.howlCd)} s avant de hurler`);else{P.howlCd=18;P.howlT=3;SND.howl();P.pw=Math.min(100,P.pw+20);toast('Ton hurlement résonne dans la vallée')}}
  if(act.has('sleep')&&!busy&&!P.air){P.sleep=true;P.vx=0;toast(Math.abs(P.x-DEN_X)<160?'Tu dors dans ta tanière':'Tu t\'endors… tu es vulnérable')}
  if(act.has('use')){if(Math.abs(P.x-DEN_X)<170)openDen();else toast('La tanière est tout à gauche de la vallée')}
  act.clear();
  // physique
  P.x=clamp(P.x+P.vx*dt,40,WORLD-40);const g=gy(P.x);if(P.air){P.vy-=1900*dt;P.y+=P.vy*dt;if(P.y<=0){P.y=0;P.air=false;dust(P.x,10);if(P.pounce){P.pounce=false;const t=nearestTarget(190);if(t){strike(t,biteDmg()*2.4);shake(12)}P.vx*=.25}}}
  // verrouillage
  let best=null,bd=1e9;for(const e of S.ents){if(e.state==='down'||e.gone)continue;const engaged=e.state==='fight'||e.wind>0||e.state==='charge'||(e.state==='alert'&&e.d.human);const d=Math.abs(e.x-P.x);if(engaged&&d<900&&d<bd){bd=d;best=e}}P.lock=best;
  P.ph+=dt*Math.abs(P.vx)*.018;
  if(P.lock)S.foe=P.lock}
function nearestTarget(r){let b=null,bd=1e9;for(const e of S.ents){if(e.state==='down'||e.gone||e.hidden)continue;const d=(e.x-P.x)*P.face;if(d>-40&&d<r+e.d.h*.35&&Math.abs(e.x-P.x)<bd){bd=Math.abs(e.x-P.x);b=e}}return b}
function strike(e,dmg){S.hitstop=.07;shake(7);P.pw=Math.min(100,P.pw+6);
  if(e.d.human){e.stag=1.4;e.x+=P.face*120;e.state='alert';alarm();SND.shout(e.x);if(!S.ftip){S.ftip=1;toast('Tu repousses le fermier… l\'alerte est donnée !','warn')}return}
  if(e.d.locked&&!P.cows){toast('La vache est trop imposante pour toi… (mission « Le grand prédateur »)','warn');e.angry=3;return}
  e.hp-=dmg;e.hurt=.25;e.stag=e.d.fighter?(e.k==='ours'?.12:.35):.5;e.wind=0;e.x+=P.face*(e.k==='ours'?20:70);blood(e.x,e.y+e.d.h*.55,e.k==='ours'?1.4:1);sndOf(e);
  if(e.d.fighter&&e.state!=='fight'){e.state='fight';S.foe=e}else if(!e.d.fighter){e.state='flee';e.t=5;if(e.d.atk&&Math.random()<.5)e.angry=3}
  S.foe=e;if(e.hp<=0)defeat(e,'p')}
function defeat(e,src){e.hp=0;S.splats.push({x:e.x,w:e.d.h*.7,l:25});
  if(e.d.flees&&!(e.k==='ours'&&false)){if(e.k==='alpha'){e.state='down';e.dead=10}else{e.state='beaten';e.t=6}toast(e.k==='ours'?'L\'ours, en sang, s\'enfuit !':'L\'alpha noir s\'effondre ! La vallée est à toi','gold')}
  else{e.state='down';e.dead=9;if(e.d.fighter)toast(`${e.d.name} est terrassé !`,'gold')}
  if(src==='p'){P.food=Math.min(100,P.food+e.d.food);P.pw=Math.min(100,P.pw+15);gainXp(e.d.xp);P.bones+=e.d.fighter?3:1;P.kills++;if(e.d.food)P.eatT=1.5;advance(e)}}
function sndOf(e){(SND[e.d.snd]||SND.bleat)(e.x)}
function hurtP(dmg,from,silent){if(!silent){if(P.inv>0||!P.alive)return;if(P.sleep){P.sleep=false}P.inv=.5;P.hurtT=.3;SND.hurt();blood(P.x,P.y+80,.8);shake(12);if(from)P.vx=Math.sign(P.x-from.x||1)*520}P.hp-=dmg*(1-P.skills.endurance*.04);if(P.hp<=0&&P.alive){P.hp=0;P.alive=false;setTimeout(die,1200)}}
function dust(x,n){const z=zoneAt(x);burst(x,6,z.ground==='neige'?'#eef2f8':'#6a5a48',n,260,6,.5,600)}
function alarm(){if(S.alarm>0)return;S.alarm=20;toast('« Au loup ! » La ferme donne l\'alerte !','warn');SND.shout(P.x)}

/* ---------- IA ---------- */
function updEnts(dt){S.alarm=Math.max(0,(S.alarm||0)-dt);const vis=(P.crouch?.45*(1-P.skills.discretion*.08):1)*(1-S.night*.3)*(P.sleep?.6:1)*(Math.abs(P.vx)>500?1.3:1);
  for(const e of S.ents){const d=e.d;e.cd-=dt;e.stag-=dt;e.hurt-=dt;e.t-=dt;e.angry=(e.angry||0)-dt;const dx=P.x-e.x,dist=Math.abs(dx);let sp=0;
    if(e.gone>0){e.gone-=dt;if(e.gone<=0&&Math.abs(P.x-e.home)>900){e.gone=0;e.hp=d.hp;e.state='idle';e.x=e.home}continue}
    if(e.state==='down'){e.dead-=dt;if(e.dead<=0)e.gone=d.fighter?400:90;continue}
    if(e.state==='beaten'){e.face=Math.sign(e.x-P.x)||1;e.x+=e.face*d.spd*1.1*dt;if((e.t-=0)<0||Math.abs(e.x-P.x)>1500)e.gone=500;e.ph+=dt*8;continue}
    if(e.hidden){e.hidden-=dt;if(e.hidden<=0&&dist>500)e.hidden=0;continue}
    if(e.stag>0){e.x+=e.vx*dt;e.vx*=.9;continue}
    if(e.wind>0){e.wind-=dt;e.face=Math.sign(dx)||e.face;if(e.wind<=0){e.cd=d.atk.wind+1.1+Math.random()*.6;e.hitT=.35;
        if(d.atk.charge){e.dash=.45}else{e.x+=e.face*40;if(dist<d.atk.reach+60+(e.k==='ours'?40:0)){if(P.inv>0&&P.dodgeT>-.2)toast('Esquivé !','gold');hurtP(d.atk.dmg,e)}}if(e.k==='ours'){SND.roar(e.x);shake(14);burst(e.x+e.face*80,20,'#eef2f8',14,420,6,.7)}else sndOf(e)}continue}
    if(e.dash>0){e.dash-=dt;e.x+=e.face*d.spd*2*dt;sp=d.spd*2;if(Math.abs(P.x-e.x)<d.atk.reach&&!e.hitDone){e.hitDone=1;hurtP(d.atk.dmg,e)}if(e.dash<=0)e.hitDone=0;dust(e.x,1);e.ph+=dt*12;continue}
    if(d.human){// fermier
      const sees=dist<520*vis||S.alarm>0&&dist<900;if(sees&&P.alive){if(e.state!=='alert'){e.state='alert';alarm()}e.face=Math.sign(dx)||1;if(dist>d.atk.reach*.8){sp=d.spd*1.6;e.x+=e.face*sp*dt}else if(e.cd<=0)e.wind=d.atk.wind}
      else{e.state='idle';if(e.t<=0){e.tx=e.home+RR(-e.range,e.range);e.t=RR(4,9)}const s=Math.sign(e.tx-e.x);if(Math.abs(e.tx-e.x)>10){e.face=s;sp=d.spd*.6;e.x+=s*sp*dt}}
      e.ph+=dt*sp*.02;continue}
    if(d.fighter){if(e.state==='fight'||(dist<(d.fear||0)+ (e.k==='ours'?380:560)*vis&&P.alive&&Math.abs(P.x-e.home)<e.range+500)){if(e.state!=='fight'){e.state='fight';S.foe=e;if(e.k==='ours'){SND.roar(e.x);e.wind=.9;toast('Un ours se dresse devant toi !','warn')}else{sndOf(e);toast(`${d.name} te défie !`,'warn')}}
        if(!P.alive||Math.abs(e.x-e.home)>e.range+700){e.state='idle';continue}e.face=Math.sign(dx)||1;
        if(dist>d.atk.reach*(d.atk.charge?2.2:.85)){sp=d.spd;e.x+=e.face*sp*dt}else if(e.cd<=0&&e.wind<=0)e.wind=d.atk.wind;else if(!d.atk.charge&&e.k!=='ours'){e.x-=e.face*Math.sin(S.t*3+e.home)*60*dt}}
      else{if(e.t<=0){e.tx=e.home+RR(-e.range,e.range);e.t=RR(3,8)}const s=Math.sign(e.tx-e.x);if(Math.abs(e.tx-e.x)>10){e.face=s;sp=d.spd*.3;e.x+=s*sp*dt}}
      e.ph+=dt*sp*.02;continue}
    // proies
    if(d.atk&&e.cd<=0&&dist<d.atk.reach*2.5&&P.alive&&(e.angry>0||(!d.atk.hurtOnly&&dist<d.atk.reach*1.5*vis+30))){e.face=Math.sign(dx)||1;if(dist>d.atk.reach*.7){sp=d.spd*.8;e.x+=e.face*sp*dt}else e.wind=d.atk.wind;e.state='charge';e.ph+=dt*sp*.03;continue}
    const fear=d.fear*vis;if(dist<fear||e.state==='flee'&&e.t>0){if(e.state!=='flee'){e.state='flee';e.t=4;if(Math.random()<.6)sndOf(e)}
      let s=-Math.sign(dx)||1;if(d.zig&&Math.random()<dt*1.5)e.zz=-(e.zz||1);if(d.zig)s*=(e.zz||1);sp=d.spd;e.face=s;e.x+=s*sp*dt;
      if(e.k==='poule'&&Math.abs(e.x-1550)<40&&!e.hidden&&Math.random()<.5){e.hidden=RR(15,30);if(!S.htip){S.htip=1;toast('Les poules se cachent dans le poulailler…')}}}
    else{e.state='idle';if(e.t<=0){e.tx=e.home+RR(-e.range,e.range);e.t=RR(3,9)}const s=Math.sign(e.tx-e.x);if(Math.abs(e.tx-e.x)>10){e.face=s;sp=d.spd*.12;e.x+=s*sp*dt}}
    e.x=clamp(e.x,e.home-e.range-200,e.home+e.range+200);e.ph+=dt*sp*.03}}

/* ---------- rendu ---------- */
let sc=1,baseY=0;
const SX=x=>(x-S.cam.x)*sc+W/2,SY=y=>baseY-(y-S.cam.y)*sc;
function zoneW(x,id){let w=0;for(const z of ZONES)if(z.bg===id){const f=340;w=Math.max(w,clamp(Math.min(x-z.a+f,z.b+f-x)/(2*f),0,1))}return w}
function drawLayer(img,fac,yOff,hgt,alpha){if(!img||alpha<=.01)return;const h=hgt*sc,w=img.width*(h/img.height);let x0=-((S.cam.x*fac*sc)%w);if(x0>0)x0-=w;ctx.globalAlpha=alpha;const y=SY(yOff)-h;for(let x=x0;x<W;x+=w)ctx.drawImage(img,x,y,w+1,h);ctx.globalAlpha=1}
function drawSky(){const sky=BGIMG.fond_ciel||IMG.__ciel;if(sky){const h=Hh*1.05,w=sky.width*(h/(sky.height*(BGIMG.fond_ciel?1:.55)));let x0=-((S.cam.x*.03*sc)%w);if(x0>0)x0-=w;for(let x=x0;x<W;x+=w)ctx.drawImage(sky,0,0,sky.width,BGIMG.fond_ciel?sky.height:sky.height*.55,x,0,w+1,h)}else{ctx.fillStyle='#0b1220';ctx.fillRect(0,0,W,Hh)}}
function groundPat(z){return GROUND[z]}
function drawGround(){const step=24;const x0=S.cam.x-W/2/sc-50,x1=S.cam.x+W/2/sc+50;
  for(const z of ZONES){const a=Math.max(x0,z.a-200),b=Math.min(x1,z.b+200);if(a>=b)continue;ctx.save();const grd=ctx.createLinearGradient(SX(z.a-200),0,SX(z.b+200),0);
    ctx.beginPath();ctx.moveTo(SX(a),Hh);for(let x=a;x<=b+step;x+=step)ctx.lineTo(SX(x),SY(gy(x)));ctx.lineTo(SX(b),Hh);ctx.closePath();
    const p=groundPat(z.ground);ctx.globalAlpha=1;if(p){p.setTransform(new DOMMatrix().translateSelf(SX(0),SY(0)).scaleSelf(sc*.6,sc*.6));ctx.fillStyle=p}else ctx.fillStyle='#2a2a22';ctx.fill();ctx.restore()}
  const g=ctx.createLinearGradient(0,SY(0),0,Hh);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');ctx.fillStyle=g;ctx.fillRect(0,SY(40),W,Hh);
  for(const s of S.splats){ctx.fillStyle=`rgba(110,8,10,${clamp(s.l/8,0,.75)})`;ctx.beginPath();ctx.ellipse(SX(s.x),SY(gy(s.x))+3*sc,s.w*sc*.5,s.w*sc*.09,0,0,7);ctx.fill()}}
function drawSprite(img,x,y,h,face,o={}){if(!img)return;const s=h/img.height*sc,w=img.width*s,hh=img.height*s;ctx.save();ctx.translate(SX(x),SY(gy(x)+y));
  ctx.globalAlpha=o.alpha??1;ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,-(y?0:-2),w*.38,hh*.05,0,0,7);if(!y)ctx.fill();
  if(o.rot)ctx.rotate(o.rot);ctx.scale(face*(o.sx||1),o.sy||1);if(o.filter)ctx.filter=o.filter;ctx.drawImage(img,-w/2,-hh,w,hh);ctx.filter='none';
  if(o.flash>0){ctx.globalAlpha=o.flash;ctx.filter='brightness(1.3) sepia(1) saturate(8) hue-rotate(-45deg)';ctx.drawImage(img,-w/2,-hh,w,hh);ctx.filter='none';ctx.globalAlpha=1}
  if(o.warn){const r=hh*.22*(1+Math.sin(S.t*30)*.2);const gr=ctx.createRadialGradient(0,-hh*1.05,0,0,-hh*1.05,r);gr.addColorStop(0,'rgba(255,60,30,.95)');gr.addColorStop(1,'rgba(255,60,30,0)');ctx.fillStyle=gr;ctx.fillRect(-r,-hh*1.05-r,r*2,r*2)}
  ctx.restore()}
function drawFarmer(e){const x=SX(e.x),y=SY(gy(e.x)),h=e.d.h*sc,bob=Math.abs(Math.sin(e.ph*6))*4*sc;ctx.save();ctx.translate(x,y-bob);ctx.scale(e.face,1);ctx.fillStyle='#0d0f12';
  ctx.fillRect(-h*.08,-h*.5,h*.07,h*.5);ctx.fillRect(h*.01,-h*.5,h*.07,h*.5);ctx.beginPath();ctx.roundRect(-h*.13,-h*.88,h*.26,h*.42,h*.05);ctx.fill();ctx.beginPath();ctx.arc(0,-h*.93,h*.08,0,7);ctx.fill();ctx.fillRect(-h*.17,-h*1.0,h*.34,h*.03);ctx.fillRect(-h*.08,-h*1.08,h*.16,h*.09);
  const a=e.wind>0?-2.2:e.hitT>0?.6:e.state==='alert'?-1.2:-.4;ctx.save();ctx.translate(h*.1,-h*.8);ctx.rotate(a);ctx.fillRect(-h*.03,0,h*.06,h*.32);ctx.fillStyle='#4a3420';ctx.fillRect(-h*.02,h*.28,h*.04,h*.32);
  const fl=S.night>.3;if(fl){const gr=ctx.createRadialGradient(0,h*.62,0,0,h*.62,h*.5);gr.addColorStop(0,'rgba(255,190,90,.95)');gr.addColorStop(.25,'rgba(255,120,40,.5)');gr.addColorStop(1,'rgba(255,120,40,0)');ctx.fillStyle=gr;ctx.fillRect(-h*.5,h*.12,h,h)}ctx.restore();ctx.restore()}
function drawEnt(e){const d=e.d;if(e.gone>0||e.hidden)return;if(d.human)return drawFarmer(e);
  let n=d.img,h=d.h,rot=0,sx=1,sy=1,alpha=1,y=0;const moving=Math.abs(e.state==='idle'?0:1)>0;
  if(e.state==='down'){n=d.down||d.img;if(!d.down&&!IMG[d.down]){rot=-.25*e.face;sy=.55;y=-4}alpha=clamp(e.dead/2,0,1)}
  else if(e.k==='ours'&&(e.wind>0||e.hitT>0)){n=e.hitT>0?d.hit:d.rear;h=d.rearH}
  else if(e.dash>0||e.state==='flee'||e.state==='fight'||e.state==='charge'||e.state==='beaten'){n=d.run||d.img;const b=Math.sin(e.ph);y=Math.abs(b)*h*.05;rot=b*.04}
  else{y=Math.abs(Math.sin(e.ph))*h*.02}
  if(e.wind>0&&e.k!=='ours'){sx=1.04;sy=.94;rot=-.06}
  e.hitT=(e.hitT||0)-.016;
  drawSprite(spr(n),e.x,y,h,e.face,{rot,sx,sy,alpha,flash:e.hurt>0?.55:0,warn:e.wind>0,filter:d.tint?'brightness(.55) contrast(1.2)':null})}
function drawWolf(){let n='loup_repos',h=150,rot=0,sx=1,sy=1,y=P.y;const spd=Math.abs(P.vx);
  if(!P.alive||P.sleep){n='loup_couche';if(!IMG.loup_couche){rot=-.08;sy=.6}}else if(P.howlT>0)n='loup_hurle';else if(P.air)n=P.pounce?'loup_bond':'loup_bond';else if(P.biteT>0||P.feroT>0)n='loup_morsure';else if(P.growlT>0||P.crouch)n='loup_grogne';else if(P.hurtT>0)n='loup_blesse';
  else if(spd>60){n=(Math.floor(P.ph*2)%2)?'loup_course1':'loup_course2';if(!IMG.loup_course1){y+=Math.abs(Math.sin(P.ph*3))*10;rot=Math.sin(P.ph*3)*.035;sy=1+Math.sin(P.ph*6)*.02}}
  if(P.crouch&&!IMG.loup_grogne){sy=.85}if(P.air&&!IMG.loup_bond){rot=-P.vy/2500;sx=1.08}if((P.biteT>0||P.feroT>0)&&!IMG.loup_morsure){sx=1.06;rot=.05}if(P.eatT>0&&!P.howlT){rot=.12}
  const sp=spr(n);if(P.dodgeT>0){ctx.globalAlpha=.5;drawSprite(sp,P.x-P.vx*.05,y,h,P.face,{rot,sx,sy,alpha:.35});ctx.globalAlpha=1}
  drawSprite(sp,P.x,y,h,P.face,{rot,sx,sy,flash:P.hurtT>0?.5:0});
  if(S.night>.5&&!P.sleep){const ex=SX(P.x+P.face*h*.42),ey=SY(gy(P.x)+y+h*.78);const gr=ctx.createRadialGradient(ex,ey,0,ex,ey,14*sc);gr.addColorStop(0,'rgba(255,200,60,.5)');gr.addColorStop(1,'rgba(255,200,60,0)');ctx.fillStyle=gr;ctx.fillRect(ex-14*sc,ey-14*sc,28*sc,28*sc)}}
function drawFx(dt){for(const p of S.fx){p.l-=dt;p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.y<0){p.y=0;p.vx*=.5;p.vy=0}}
  S.fx=S.fx.filter(p=>p.l>0);for(const p of S.fx){ctx.globalAlpha=clamp(p.l/p.m,0,1);ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(SX(p.x),SY(gy(p.x)+p.y),p.s*sc,0,7);ctx.fill()}ctx.globalAlpha=1;
  for(const s of S.splats)s.l-=dt;S.splats=S.splats.filter(s=>s.l>0)}
function drawWeather(dt){const z=zoneAt(S.cam.x);const snow=z.id==='mont',rain=S.weather==='pluie';if(!snow&&!rain){S.flakes.length=0;return}
  while(S.flakes.length<(snow?160:220))S.flakes.push({x:Math.random()*W,y:Math.random()*Hh,v:RR(.5,1)});ctx.fillStyle=snow?'rgba(240,245,255,.85)':'rgba(170,190,220,.5)';ctx.strokeStyle='rgba(170,190,220,.45)';
  for(const f of S.flakes){if(snow){f.y+=dt*90*f.v*DPR;f.x+=Math.sin(S.t+f.v*9)*.6*DPR;ctx.beginPath();ctx.arc(f.x,f.y,1.6*f.v*DPR,0,7);ctx.fill()}else{f.y+=dt*900*f.v*DPR;f.x-=dt*80*DPR;ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo(f.x-3*DPR,f.y+16*DPR);ctx.stroke()}if(f.y>Hh){f.y=-10;f.x=Math.random()*W}if(f.x<0)f.x+=W}}
function render(dt){const portrait=Hh>W;sc=Math.min(Hh/(820/S.cam.z),W/((portrait?760:1100)/S.cam.z));baseY=portrait?Hh*.66:Hh*.8;ctx.setTransform(1,0,0,1,0,0);
  const sh=S.shake>0?S.shake*DPR:0;ctx.translate(RR(-sh,sh),RR(-sh,sh));drawSky();
  // lune et halo
  const mx=W*.72-((S.cam.x*.01*sc)%W),my=Hh*.18;const gr=ctx.createRadialGradient(mx,my,0,mx,my,Hh*.35);gr.addColorStop(0,'rgba(220,230,255,.22)');gr.addColorStop(1,'rgba(220,230,255,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,W,Hh);
  const x=S.cam.x;drawLayer(BGIMG.fond_montagnes||L.mont,.12,40,560,1);
  drawLayer(BGIMG.fond_foret||L.foretLoin,.3,10,440,Math.max(zoneW(x,'foret'),zoneW(x,'mont')*.8,.35));
  drawLayer(BGIMG.fond_ferme||L.ferme,.55,-10,420,zoneW(x,'ferme'));drawLayer(BGIMG.fond_champs||L.champs,.55,-10,420,zoneW(x,'champs'));
  drawLayer(L.foretPres,.65,-20,560,zoneW(x,'foret')*.9);
  // brume
  const fog=ctx.createLinearGradient(0,SY(260),0,SY(-20));fog.addColorStop(0,'rgba(150,165,190,0)');fog.addColorStop(1,`rgba(150,165,190,${S.weather==='brouillard'?.5:.25})`);ctx.fillStyle=fog;ctx.fillRect(0,SY(260),W,SY(-20)-SY(260));
  drawGround();
  // tanière
  drawDen();
  const ents=S.ents.filter(e=>Math.abs(e.x-x)<W/sc*.7);for(const e of ents)drawEnt(e);drawWolf();drawFx(dt);
  drawLayer(L.herbeFG,1.25,-60,110,.9);
  // étalonnage nocturne + vignette
  ctx.globalCompositeOperation='multiply';ctx.fillStyle=S.weather==='orage'?'rgb(120,130,160)':'rgb(150,165,205)';ctx.fillRect(-20,-20,W+40,Hh+40);ctx.globalCompositeOperation='source-over';
  if(S.flash>0){ctx.fillStyle=`rgba(220,230,255,${S.flash*.5})`;ctx.fillRect(0,0,W,Hh)}
  const v=ctx.createRadialGradient(W/2,Hh*.55,Hh*.3,W/2,Hh*.55,Hh*1.05);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.6)');ctx.fillStyle=v;ctx.fillRect(-20,-20,W+40,Hh+40);
  drawWeather(dt)}
function drawDen(){const x=SX(DEN_X),y=SY(gy(DEN_X));if(x<-600*sc||x>W+600*sc)return;const r=IMG.__roche;ctx.save();ctx.fillStyle=r?ctx.createPattern(r,'repeat'):'#4a4a48';
  ctx.beginPath();ctx.moveTo(x-260*sc,y);ctx.quadraticCurveTo(x-240*sc,y-260*sc,x-40*sc,y-300*sc);ctx.quadraticCurveTo(x+200*sc,y-300*sc,x+250*sc,y);ctx.fill();ctx.fillStyle='rgba(0,0,0,.4)';ctx.fill();
  ctx.fillStyle='#030304';ctx.beginPath();ctx.ellipse(x+10*sc,y,95*sc,120*sc,0,Math.PI,0);ctx.fill();ctx.restore();
  if(Math.abs(P.x-DEN_X)<170&&S.state==='play'){$('prompt').classList.remove('hide')}else $('prompt').classList.add('hide')}

/* ---------- caméra, météo, interface ---------- */
function updCam(dt){const L=P.lock;let tx=P.x+P.face*120,tz=1;if(L){tx=(P.x+L.x)/2;tz=clamp(900/(Math.abs(L.x-P.x)+500),.85,1.35)*(L.k==='ours'?.9:1)}
  S.cam.x=damp(S.cam.x,tx,L?4:5,dt);S.cam.z=damp(S.cam.z,tz,2.5,dt);S.cam.y=damp(S.cam.y,gy(S.cam.x)+15+(P.y*.3),4,dt);S.shake=Math.max(0,S.shake-dt*40);S.flash=Math.max(0,(S.flash||0)-dt*3)}
function updWeather(dt){S.wT-=dt;if(S.wT<=0){S.wT=RR(90,180);const w=['clair','clair','brouillard','pluie','orage'][Math.floor(Math.random()*5)];if(w!==S.weather){S.weather=w;toast({clair:'Le ciel se dégage',brouillard:'Le brouillard tombe : idéal pour approcher',pluie:'La pluie couvre ton odeur',orage:'Un orage éclate !'}[w])}}
  if(S.weather==='orage'&&Math.random()<dt*.12){S.flash=1;setTimeout(()=>{noise(2.5,.5,90,'lowpass')},700)}}
const bars={};
function hud(){const set=(id,v,m)=>{(bars[id]||(bars[id]=$(id).firstElementChild)).style.width=clamp(v/m,0,1)*100+'%'};set('hpB',P.hp,maxHp());set('foodB',P.food,100);set('stB',P.st,maxSt());set('pwB',P.pw,100);set('xpB',P.xp,xpNeed());
  $('lvl').textContent='Niv. '+P.lvl;$('bones').textContent=P.bones;$('zN').textContent=zoneAt(P.x).n;const m=MISSIONS[G.m];$('mT').textContent=m?m.t:'Prédateur dominant';$('mD').textContent=m?m.d:'';$('mP').textContent=m?`${Math.min(G.p,m.goal)} / ${m.goal}`:'';
  const f=S.foe,show=f&&f.hp>0&&f.state!=='down'&&f.state!=='beaten'&&!f.gone&&Math.abs(f.x-P.x)<1000&&!f.d.human&&(f.state==='fight'||f.d.hp>=3||f.state==='charge');$('foe').classList.toggle('hide',!show);if(show){$('foeN').textContent=f.d.name;set('foeB',f.hp,f.d.hp)}
  const spotted=S.ents.some(e=>(e.state==='fight'||e.state==='alert')&&Math.abs(e.x-P.x)<900);const det=$('detect');det.textContent=spotted?'Repéré !':P.crouch?'Discret':'Visible';det.className=spotted?'red':P.crouch?'ok':'';
  // carte de la vallée
  const mp=$('mapbar');if(mp){const c=mp.getContext('2d'),w=mp.width,h=mp.height;c.clearRect(0,0,w,h);ZONES.forEach((z,i)=>{c.fillStyle=['#2a3a2e','#3a4a2a','#4a5a32','#1f2e24','#c8d0dc'][i];c.fillRect(z.a/WORLD*w,0,(z.b-z.a)/WORLD*w,h)});
    c.fillStyle='#f2c230';c.fillRect(DEN_X/WORLD*w-2,0,4,h);for(const e of S.ents){if(e.gone>0||e.state==='down')continue;c.fillStyle=e.d.fighter?'#ff4a3a':e.d.human?'#ffa030':'#f4f1e8';c.fillRect(e.x/WORLD*w-1,h*.3,2,h*.4)}c.fillStyle='#fff';c.beginPath();c.arc(P.x/WORLD*w,h/2,4,0,7);c.fill()}}

/* ---------- tanière ---------- */
const SK={vitesse:'Vitesse',endurance:'Endurance',crocs:'Crocs (niv. 2 : attaque féroce)',discretion:'Discrétion'};
function openDen(){S.state='den';P.hp=Math.min(maxHp(),P.hp+maxHp()*.25);renderDen();$('den').classList.remove('hide')}
function closeDen(){S.state='play';$('den').classList.add('hide');save()}
function renderDen(){$('dRes').innerHTML=`<span>Niveau <b>${P.lvl}</b></span><span>Points <b>${P.pts}</b></span><span>Trophées <b>${P.bones}</b></span>`;
  $('dBody').innerHTML=Object.entries(SK).map(([k,n])=>`<div class="up"><div><h3>${n}</h3><div class="pips">${Array.from({length:5},(_,i)=>`<i class="${i<P.skills[k]?'on':''}"></i>`).join('')}</div></div><button data-k="${k}" ${P.pts<1||P.skills[k]>=5?'disabled':''}>${P.skills[k]>=5?'Maximum':'Améliorer'}</button></div>`).join('')+
  '<h3 class="sub">Missions</h3>'+MISSIONS.map((m,i)=>`<div class="ms ${i<G.m?'done':i===G.m?'cur':''}"><b>${i+1}. ${m.t}</b><small>${m.d}</small><span>${i<G.m?'Accomplie':i===G.m?`${Math.min(G.p,m.goal)} / ${m.goal}`:'À venir'}</span></div>`).join('')}
$('dBody').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b||b.disabled)return;P.pts--;P.skills[b.dataset.k]++;SND.chime();if(b.dataset.k==='crocs'&&P.skills.crocs===2)toast('Nouvelle attaque : attaque féroce (R)','gold');save();renderDen()});
$('leave').onclick=closeDen;$('sleepBtn').onclick=()=>{closeDen();P.sleep=true;toast('Tu dors dans ta tanière. Bouge pour te relever.')};$('prompt').onclick=openDen;
function pause(on){if(on&&S.state==='play'){S.state='pause';$('pause').classList.remove('hide')}else if(!on&&S.state==='pause'){S.state='play';$('pause').classList.add('hide')}}
$('resume').onclick=()=>pause(false);$('bPause').onclick=()=>pause(true);$('bMute').onclick=()=>{S.muted=!S.muted;if(master)master.gain.value=S.muted?0:.7;$('bMute').style.opacity=S.muted?.4:1};
function die(){S.state='dead';const lost=Math.floor(P.bones/2);P.bones-=lost;$('deadTxt').textContent=`Tu perds ${lost} trophée${lost>1?'s':''} mais gardes ton expérience (niveau ${P.lvl}).`;$('dead').classList.remove('hide');save()}
$('respawn').onclick=()=>{P.alive=true;P.hp=maxHp();P.food=Math.max(P.food,50);P.st=maxSt();P.x=DEN_X+150;P.vx=0;S.alarm=0;for(const e of S.ents)if(e.state==='fight'||e.state==='alert')e.state='idle';$('dead').classList.add('hide');S.state='play'};

/* ---------- boucle ---------- */
let last=performance.now();
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;if(S.hitstop>0){S.hitstop-=dt;dt*=.08}else if(S.slow>0){S.slow-=dt;dt*=.35}S.t+=dt;
  if(S.state==='play'){updatePlayer(dt);updEnts(dt);updWeather(dt);hud();S.saveT=(S.saveT||20)-dt;if(S.saveT<=0){S.saveT=20;save()}
    S.tipT-=dt;if(S.tipT<=0&&S.tips<3){S.tipT=8;toast([MOBILE?'Flèches pour courir, boutons à droite pour attaquer':'Q/D ou flèches pour courir · Maj sprint · Clic mordre · Espace bondir · V esquive','Approche-toi d\'un adversaire et mords : de loin, la morsure devient un bond à la gorge','Une lueur rouge annonce une attaque : esquive (V / clic droit) !'][S.tips++])}}
  if(S.state!=='loading'){updCam(dt);render(dt)}}
async function boot(){$('play').textContent='Chargement des images…';
  try{const r=await fetch('img/liste.json',{cache:'no-store'});if(r.ok)LIST=await r.json()}catch(e){}
  await Promise.all(LIST.map(async n=>{const i=await load('img/'+n+'.png');if(i){if(n.startsWith('fond_')||n.startsWith('sol_'))BGIMG[n]=i;else IMG[n]=i}}));
  const T=[['__ciel','tex/ciel_nuit.jpg'],['__mur','tex/mur_pierre.jpg'],['__tuiles','tex/tuiles.jpg'],['__bois','tex/bois_grange.jpg'],['__roche','tex/roche.jpg'],['__herbe','tex/herbe.jpg'],['__neige','tex/neige.jpg'],['__foret','tex/sol_foret.jpg']];
  await Promise.all(T.map(async([k,s])=>IMG[k]=await load(s)));buildLayers();
  const gp=(img)=>img?ctx.createPattern(img,'repeat'):null;GROUND.herbe=gp(BGIMG.sol_herbe||IMG.__herbe);GROUND.neige=gp(BGIMG.sol_neige||IMG.__neige);GROUND.foret=gp(IMG.__foret);
  spawn();loadSave();S.state='title';requestAnimationFrame(frame);$('play').textContent=localStorage.getItem(KEY)?'Reprendre la chasse':'Commencer la chasse';$('play').disabled=false}
$('play').onclick=()=>{$('title').classList.add('hide');$('hud').classList.remove('hide');if(MOBILE)$('touch').classList.remove('hide');S.state='play';audio();SND.howl();P.hp=maxHp();P.st=maxSt();toast('La pleine lune se lève. Le loup a faim…','gold');if(MOBILE&&innerHeight>innerWidth)setTimeout(()=>toast('Tourne ton téléphone à l\'horizontale pour mieux voir le combat'),1200)};
$('newGame').onclick=()=>{try{localStorage.removeItem(KEY)}catch(e){}location.reload()};
window.__S=S;boot();
