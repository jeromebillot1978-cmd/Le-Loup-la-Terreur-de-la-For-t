// Partie : 4 jauges, expérience et niveaux, missions, défis quotidiens, territoires, tanière & meute, sauvegarde, interface.
import {S,on,emit,toast,clamp,d2} from './core.js';
import {stats,xpNeed,SKILLS} from './player.js';
import {SP,addPackWolf} from './ai.js';
import {ZONES,SITES,ENV,WEATHER_LABEL,FENCES,WR,zoneAt} from './world.js';
import {SND} from './fx.js';
const $=id=>document.getElementById(id);

export const G={mission:0,mprog:0,mset:{},daily:null,terr:{foret:0,ferme:0,paturages:0,elevage:0,montagnes:0},disc:{},denLvl:1,alpha:false,dominant:false,dist:0,lastPos:null};
const MISSIONS=[
  {t:'Première chasse',d:'Capture 3 poules à la ferme.',goal:3,ev:'kill',f:e=>e.src==='player'&&['poule','coq'].includes(e.a.k)},
  {t:'Le pâturage',d:'Chasse 2 moutons dans les pâturages.',goal:2,ev:'kill',f:e=>['mouton','agneau','belier'].includes(e.a.k)},
  {t:'Le chien de garde',d:'Réussis une chasse sans être repéré : rampe (C), utilise les hautes herbes et la nuit.',goal:1,ev:'kill',f:e=>e.src==='player'&&e.stealth},
  {t:'Le grand prédateur',d:'Atteins le niveau 4 pour débloquer la chasse aux vaches.',goal:4,val:()=>S.P.lvl,done:()=>{S.P.cowsUnlocked=true;toast('La chasse aux vaches est débloquée !','gold')}},
  {t:'Le grand élevage',d:'Chasse une vache ou un veau au grand élevage.',goal:1,ev:'kill',f:e=>['vache','veau'].includes(e.a.k)},
  {t:'La forêt profonde',d:'Chasse un cerf et un sanglier dans la forêt.',goal:2,ev:'kill',set:e=>['cerf','sanglier'].includes(e.a.k)?e.a.k:null},
  {t:'L\'insaisissable',d:'Sème les chiens 3 fois.',goal:3,ev:'escape'},
  {t:'La meute',d:'Recrute 2 loups dans ta tanière.',goal:2,val:()=>S.pack.length},
  {t:'Les montagnes',d:'Vaincs 3 loups rivaux dans les montagnes (au nord).',goal:3,ev:'rival',f:e=>e.k==='rival'},
  {t:'La terreur de la vallée',d:'Vaincs le loup alpha noir et conquiers 3 territoires.',goal:2,val:()=>(G.alpha?1:0)+(Object.values(G.terr).filter(v=>v>=100).length>=3?1:0)},
];
const DAILY=[
  {t:'Chasse 5 poules ou canards',ev:'kill',goal:5,f:e=>['poule','coq','canard'].includes(e.a.k)},{t:'Chasse 3 proies de nuit',ev:'kill',goal:3,f:e=>e.night},
  {t:'Hurle sous la pleine lune',ev:'howl',goal:1,f:e=>e.fullMoon},{t:'Sème les chiens 2 fois',ev:'escape',goal:2},{t:'Réussis 2 chasses sans être repéré',ev:'kill',goal:2,f:e=>e.stealth&&e.src==='player'},
  {t:'Chasse 2 lapins',ev:'kill',goal:2,f:e=>e.a.k==='lapin'},{t:'Chasse un sanglier',ev:'kill',goal:1,f:e=>e.a.k==='sanglier'},{t:'Fais fuir 2 chiens',ev:'dogbeaten',goal:2},{t:'Chasse 4 moutons',ev:'kill',goal:4,f:e=>['mouton','agneau','belier'].includes(e.a.k)},{t:'Chasse un cheval',ev:'kill',goal:1,f:e=>e.a.k==='cheval'},{t:'Terrasse un lynx',ev:'rival',goal:1,f:e=>e.k==='lynx'},{t:'Fais fuir un ours',ev:'rival',goal:1,f:e=>e.k==='ours'},{t:'Terrasse un loup errant',ev:'rival',goal:1,f:e=>e.k==='errant'}];
const today=()=>{const d=new Date();return`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
function rollDaily(){const k=today();if(G.daily&&G.daily.day===k)return;let h=0;for(const c of k)h=(h*31+c.charCodeAt(0))|0;const idx=[];while(idx.length<3){h=(h*1103515245+12345)&0x7fffffff;const i=h%DAILY.length;if(!idx.includes(i))idx.push(i)}G.daily={day:k,list:idx.map(i=>({i,p:0,done:false}))}}

/* ---------- progression ---------- */
export function gainXp(n){const P=S.P;P.xp+=n;while(P.xp>=xpNeed(P)){P.xp-=xpNeed(P);P.lvl++;P.pts++;P.size=Math.min(1.5,1+(P.lvl-1)*.04);P.hp=stats(P).maxHp;SND.chime();toast(`Niveau ${P.lvl} ! +1 point de compétence (tanière)`,'gold');emit('level')}}
function mission(){return MISSIONS[G.mission]}
function advance(ev,e){const m=mission();if(m){if(m.val){G.mprog=m.val()}else if(m.ev===ev){if(m.set){const k=m.set(e);if(k){G.mset[k]=1;G.mprog=Object.keys(G.mset).length}}else if(!m.f||m.f(e))G.mprog++}
    if(G.mprog>=m.goal){m.done&&m.done();gainXp(60+G.mission*25);S.P.bones+=5+G.mission*2;SND.chime();emit('cine','mission');toast(`Mission accomplie : ${m.t} (+${5+G.mission*2} trophées)`,'gold');G.mission++;G.mprog=0;G.mset={};const n=mission();if(n){setTimeout(()=>toast(`Nouvelle mission : ${n.t}`),1800);if(n.val)G.mprog=n.val()}else if(!G.dominant){G.dominant=true;setTimeout(()=>toast('Tu es le prédateur dominant de la région ! Les défis du jour continuent.','gold'),1800)}save()}}
  rollDaily();for(const d of G.daily.list){if(d.done)continue;const D=DAILY[d.i];if(D.ev===ev&&(!D.f||D.f(e))){d.p++;if(d.p>=D.goal){d.done=true;gainXp(50);S.P.bones+=4;toast(`Défi du jour réussi : ${D.t} (+4 trophées)`,'gold')}}}}
const siteOf=z=>z==='ferme'||z==='paturages'||z==='elevage'?z:null;
function conquer(z,n){const was=G.terr[z];G.terr[z]=Math.min(100,G.terr[z]+n);if(was<100&&G.terr[z]>=100){gainXp(120);SND.howl(1.5);toast(`Territoire conquis : ${ZONES[z]} !`,'gold');advance('terr',{})}}
export function initGame(){rollDaily();
  on('kill',e=>{if(e.src==='wild')return;const P=S.P,a=e.a,s=a.s;const st=siteOf(e.zone);if(st)S.threat[st]=Math.min(5,S.threat[st]+.25+s.hp*.18);
    if(e.src==='player'){P.food=Math.min(100,P.food+s.food);P.pw=Math.min(100,P.pw+s.pw);gainXp(Math.round(s.xp*(e.night?1.4:1)));const b=1+(e.night?1:0)+(s.hp>=4?1:0);P.bones+=b;P.eatT=1.6;if(!S.eatTip){S.eatTip=1;toast('Le loup dévore sa proie… (bouge pour interrompre)')}}
    else{P.food=Math.min(100,P.food+s.food*.35);gainXp(Math.round(s.xp*.5));P.bones+=1}
    conquer(e.zone,6+s.hp*3);advance('kill',e)});
  on('escape',e=>{gainXp(20);advance('escape',e)});on('dogbeaten',e=>{gainXp(12);advance('dogbeaten',e)});on('howl',e=>advance('howl',e));on('level',()=>advance('level',{}));
  on('rival',r=>{gainXp({alpha:300,ours:200,lynx:70,errant:80}[r.k]||60);const z=zoneAt(r.pos.x,r.pos.z);conquer(z,r.k==='alpha'?60:r.k==='ours'?30:15);if(r.F.food&&d2(r.pos,S.P.pos)<8){S.P.food=Math.min(100,S.P.food+r.F.food);S.P.pw=Math.min(100,S.P.pw+25);S.P.eatT=1.6;S.P.bones+=2}if(r.k==='alpha')G.alpha=true;advance('rival',r)});
  on('death',()=>{emit('cine','mort');setTimeout(()=>{if(S.state==='cine')document.getElementById('cineSkip').click();S.state='dead';const lost=Math.floor(S.P.bones/2);S.P.bones-=lost;$('deadTxt').textContent=`Les humains ou les prédateurs ont eu raison de toi. Tu perds ${lost} trophée${lost>1?'s':''} mais gardes ton expérience (niveau ${S.P.lvl}).`;$('dead').classList.remove('hide');save()},1200)});
  on('nightfall',full=>toast(full?'La pleine lune se lève. La chasse nocturne commence…':'La nuit tombe, sans lune…',full?'gold':''));
  on('weather',w=>toast({clair:'Le ciel se dégage',brouillard:'Un épais brouillard tombe : idéal pour approcher',pluie:'La pluie couvre ton odeur',orage:'Un orage éclate !'}[w]));
  on('toast',({t,c})=>{const T0=$('toast');if([...T0.children].some(x=>x.textContent===t))return;const d=document.createElement('div');d.textContent=t;if(c)d.className=c;const T=$('toast');T.prepend(d);while(T.children.length>3)T.lastChild.remove();setTimeout(()=>d.remove(),3800)});
  const m=mission();if(m&&m.val)G.mprog=m.val()}
export function respawn(){const P=S.P,s=stats(P);P.alive=true;P.hp=s.maxHp;P.food=Math.max(P.food,50);P.st=s.maxSt;P.mode='normal';const d=SITES.den.door;P.pos.set(d.x,0,d.z);P.vel.set(0,0,0);for(const k in S.threat)S.threat[k]*=.4;for(const k in S.alarm)S.alarm[k]=0;for(const d of S.dogs)if(d.state==='chase')d.state='return';for(const f of S.farmers)if(f.state==='alert')f.state='patrol';$('dead').classList.add('hide');S.state='play'}
export function tickGame(dt){const P=S.P;const cm=mission();if(cm&&cm.val&&cm.val()>=cm.goal)advance('tick',{});for(const k in S.threat)S.threat[k]=Math.max(0,S.threat[k]-dt*.004);
  if(!G.disc[P.zone]){G.disc[P.zone]=1;if(Object.keys(G.disc).length>1){gainXp(35);toast(`Territoire découvert : ${ZONES[P.zone]}`,'gold')}}
  if(G.lastPos){G.dist+=d2(P.pos,G.lastPos);if(G.dist>350){G.dist=0;gainXp(10)}}G.lastPos={x:P.pos.x,z:P.pos.z};
  if(P.mode==='sleep'&&d2(P.pos,SITES.den.door)<9&&P.hp>=stats(P).maxHp-1&&!S.sleptSaved){S.sleptSaved=1;save();toast('Partie sauvegardée')}if(P.mode!=='sleep')S.sleptSaved=0}

/* ---------- sauvegarde ---------- */
const KEY='bloodwolf_save1';
export function save(){const P=S.P;try{localStorage.setItem(KEY,JSON.stringify({lvl:P.lvl,xp:P.xp,pts:P.pts,bones:P.bones,skills:P.skills,cows:P.cowsUnlocked,food:P.food,pack:S.pack.length,day:ENV.day,G:{mission:G.mission,mprog:G.mprog,mset:G.mset,daily:G.daily,terr:G.terr,disc:G.disc,denLvl:G.denLvl,alpha:G.alpha,dominant:G.dominant}}))}catch(e){}}
export function hasSave(){try{return!!localStorage.getItem(KEY)}catch(e){return false}}
export function loadSave(){let d=null;try{d=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}if(!d)return 0;const P=S.P;Object.assign(P,{lvl:d.lvl,xp:d.xp,pts:d.pts||0,bones:d.bones||0,cowsUnlocked:!!d.cows,food:d.food??80});Object.assign(P.skills,d.skills||{});P.size=Math.min(1.5,1+(P.lvl-1)*.04);Object.assign(G,d.G||{});if(typeof d.day==='number')ENV.day=d.day;return d.pack||0}
export function wipeSave(){try{localStorage.removeItem(KEY)}catch(e){}}

/* ---------- interface ---------- */
const bars={};let mapT=0;
export function hud(dt){const P=S.P,s=stats(P);for(const[id,v,m]of[['hpB',P.hp,s.maxHp],['foodB',P.food,100],['stB',P.st,s.maxSt],['pwB',P.pw,100]]){(bars[id]||(bars[id]=$(id).firstElementChild)).style.width=clamp(v/m,0,1)*100+'%'}
  $('xpB').firstElementChild.style.width=clamp(P.xp/xpNeed(P),0,1)*100+'%';$('lvl').textContent='Niv. '+P.lvl;$('bones').textContent=P.bones;
  const m=mission();$('mT').textContent=m?m.t:'Prédateur dominant';$('mD').textContent=m?m.d:'Relève les défis du jour (tanière).';$('mP').textContent=m?`${Math.min(G.mprog,m.goal)} / ${m.goal}`:'';
  $('zN').textContent=ZONES[P.zone];$('envL').textContent=`${ENV.label} · ${WEATHER_LABEL[ENV.weather]}`;
  const chased=S.dogs.some(d=>d.state==='chase'&&d.tgt&&d.tgt.p)||S.farmers.some(f=>f.state==='alert')||S.rivals.some(r=>r.state==='fight');const det=$('detect');
  det.textContent=chased?'Repéré !':P.vis<.3?'Caché':P.vis<.6?'Discret':'Visible';det.className=chased?'red':P.vis<.3?'ok':P.vis<.6?'mid':'';
  const th=Math.max(...Object.values(S.threat));document.querySelectorAll('#menace s').forEach((e,i)=>e.classList.toggle('on',th>i+.05));
  const f=S.foe,fo=f&&f.o,fh=fo?fo.hp:0,show=f&&S.time-f.t<5&&fh>0&&!(fo.state==='down'||fo.state==='beaten'||fo.gone);$('foe').classList.toggle('hide',!show);if(show){$('foeN').textContent=f.n;$('foeB').firstElementChild.style.width=clamp(fh/(f.max||fo.max||1),0,1)*100+'%'}
  const nd=d2(P.pos,SITES.den.door)<6;$('prompt').classList.toggle('hide',!nd||S.state!=='play');
  mapT-=dt;if(mapT<=0){mapT=.15;drawMap()}}
const mc=()=>$('map');
function drawMap(){const c=mc(),g=c.getContext('2d'),W=c.width,r=W/2,P=S.P,k=r/(WR+5);g.clearRect(0,0,W,W);g.save();g.beginPath();g.arc(r,r,r-2,0,7);g.clip();
  g.fillStyle='#1b2a1f';g.fillRect(0,0,W,W);const X=x=>r+x*k,Z=z=>r+z*k;g.fillStyle='rgba(220,230,245,.25)';g.fillRect(0,0,W,Z(-180));
  g.fillStyle='rgba(120,150,70,.5)';for(const f of FENCES){g.beginPath();g.arc(X(f.x),Z(f.z),f.r*k,0,7);g.fill()}
  g.fillStyle='#c9a64a';for(const s of[SITES.farm,SITES.ranchB,SITES.fold,SITES.henhouse])g.fillRect(X(s.x)-3,Z(s.z)-3,6,6);
  g.fillStyle='#f2c230';g.beginPath();g.arc(X(SITES.den.x),Z(SITES.den.z),6,0,7);g.fill();g.fillStyle='#8a5aa0';for(const s of[SITES.rivalDen,SITES.bearCave]){g.beginPath();g.arc(X(s.x),Z(s.z),5,0,7);g.fill()}
  const flair=35+P.skills.chasse*12;for(const a of S.animals)if(a.state!=='gone'&&a.state!=='hidden'&&a.state!=='down'&&(P.revealT>0||d2(a.pos,P.pos)<flair)){g.fillStyle=a.s.locked&&!P.cowsUnlocked?'#9a8a7a':'#f4f1e8';const z=a.s.hp>=4?5:3;g.fillRect(X(a.pos.x)-z/2,Z(a.pos.z)-z/2,z,z)}
  g.fillStyle='#ff5a40';for(const d of S.dogs)if(d.state!=='kennel'&&d.v.root.visible){g.beginPath();g.arc(X(d.pos.x),Z(d.pos.z),3.5,0,7);g.fill()}
  g.fillStyle='#ffa030';for(const f of S.farmers)if(f.state!=='off'){g.beginPath();g.arc(X(f.pos.x),Z(f.pos.z),4,0,7);g.fill()}
  g.fillStyle='#c070ff';for(const v of S.rivals)if(!v.gone&&d2(v.pos,P.pos)<120){g.beginPath();g.arc(X(v.pos.x),Z(v.pos.z),3.5,0,7);g.fill()}
  g.fillStyle='#b9c2d4';for(const p of S.pack)if(!p.out){g.beginPath();g.arc(X(p.pos.x),Z(p.pos.z),3,0,7);g.fill()}
  g.translate(X(P.pos.x),Z(P.pos.z));g.rotate(-P.yaw+Math.PI);g.fillStyle='#fff';g.beginPath();g.moveTo(0,-9);g.lineTo(6,7);g.lineTo(-6,7);g.closePath();g.fill();g.restore()}

/* ---------- tanière ---------- */
let tab='skills';
export function openDen(){S.state='den';renderDen();$('den').classList.remove('hide')}
export function closeDen(){S.state='play';$('den').classList.add('hide');save()}
const recruitCost=()=>12+S.pack.length*10,denCost=()=>10+G.denLvl*10;
export function renderDen(){const P=S.P;$('dRes').innerHTML=`<span>Niveau <b>${P.lvl}</b></span><span>Points de compétence <b>${P.pts}</b></span><span>Trophées <b>${P.bones}</b></span><span>Meute <b>${S.pack.length} / ${G.denLvl}</b></span>`;
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));let h='';
  if(tab==='skills')h=Object.entries(SKILLS).map(([k,v])=>{const l=P.skills[k],full=l>=v.max;return`<div class="up"><div><h3>${v.n}</h3><small>${v.d}</small><div class="pips">${Array.from({length:v.max},(_,i)=>`<i class="${i<l?'on':''}"></i>`).join('')}</div></div><button data-k="sk:${k}" ${full||P.pts<1?'disabled':''}>${full?'Maximum':'Améliorer · 1 point'}</button></div>`}).join('');
  if(tab==='pack')h=`<div class="up"><div><h3>Agrandir la tanière</h3><small>Chaque agrandissement accueille un loup de plus et soigne mieux pendant le sommeil.</small><div class="pips">${Array.from({length:5},(_,i)=>`<i class="${i<G.denLvl?'on':''}"></i>`).join('')}</div></div><button data-k="den" ${G.denLvl>=5||P.bones<denCost()?'disabled':''}>${G.denLvl>=5?'Maximum':'Agrandir · '+denCost()+' trophées'}</button></div>
    <div class="up"><div><h3>Recruter un loup</h3><small>Il te suit, chasse avec toi et se bat contre les chiens et les rivaux.</small></div><button data-k="recruit" ${S.pack.length>=G.denLvl||P.bones<recruitCost()?'disabled':''}>${S.pack.length>=G.denLvl?'Tanière pleine':'Recruter · '+recruitCost()+' trophées'}</button></div>`;
  if(tab==='missions'){rollDaily();h=MISSIONS.map((m,i)=>`<div class="ms ${i<G.mission?'done':i===G.mission?'cur':''}"><b>${i+1}. ${m.t}</b><small>${m.d}</small><span>${i<G.mission?'Accomplie':i===G.mission?`${Math.min(G.mprog,m.goal)} / ${m.goal}`:'À venir'}</span></div>`).join('')+'<h3 class="sub">Défis du jour</h3>'+G.daily.list.map(d=>{const D=DAILY[d.i];return`<div class="ms ${d.done?'done':''}"><b>${D.t}</b><span>${d.done?'Réussi':`${d.p} / ${D.goal}`}</span></div>`}).join('')}
  if(tab==='terr')h=Object.entries(ZONES).map(([k,n])=>`<div class="ms ${G.terr[k]>=100?'done':''}"><b>${n}</b><small>${G.disc[k]?'Découvert':'Inexploré'}</small><div class="bar"><i style="width:${G.terr[k]}%"></i></div><span>${Math.floor(G.terr[k])} %</span></div>`).join('')+'<p class="note">Chasse dans une zone (et vaincs ses prédateurs) pour la dominer.</p>';
  $('dBody').innerHTML=h}
export function denClick(k){const P=S.P;if(k.startsWith('sk:')){const s=k.slice(3);if(P.pts>0&&P.skills[s]<SKILLS[s].max){P.pts--;P.skills[s]++;SND.chime();if(s==='crocs'&&P.skills.crocs===2)toast('Nouvelle attaque : Attaque féroce (R)','gold')}}
  else if(k==='den'){if(P.bones>=denCost()&&G.denLvl<5){P.bones-=denCost();G.denLvl++;SND.chime()}}
  else if(k==='recruit'){if(P.bones>=recruitCost()&&S.pack.length<G.denLvl){P.bones-=recruitCost();addPackWolf(S.pack.length);SND.howl(.6);toast('Un loup rejoint ta meute !','gold');advance('recruit',{})}}
  save();renderDen()}
export function setTab(t){tab=t;renderDen()}
