// Intelligence des créatures : proies (fuite, refuge, défense), chiens, fermiers (alerte), loups rivaux, ours, meute.
import {THREE,S,V,clamp,lerp,damp,angDiff,d2,RR,R,rnd,emit,toast} from './core.js';
import {H,SITES,FENCES,zoneAt,pushOut,inTallGrass,WR} from './world.js';
import {ENV} from './world.js';
import {buildQuad,buildBird,buildFarmer,makeWolf,animWolf} from './models.js';
import {blood,splat,burst,SND,animalSnd,shake,dotTex} from './fx.js';

/* ---------- espèces ---------- */
export const SP={
  poule:  {vis:'bird',hp:1,spd:8.4,fear:11,rad:.3, food:12,xp:5, pw:5, snd:'cluck',zig:1,home:'hen',le:'La poule',un:'une poule'},
  coq:    {vis:'bird',hp:1,spd:8.8,fear:6, rad:.35,food:14,xp:7, pw:6, snd:'cluck',zig:1,home:'hen',le:'Le coq',un:'le coq',atk:{r:4.5,dmg:4,spd:9}},
  canard: {vis:'bird',hp:1,spd:6,  fear:12,rad:.3, food:12,xp:6, pw:5, snd:'quack',zig:1,home:'pond',le:'Le canard',un:'un canard'},
  lapin:  {vis:'quad',hp:1,spd:10, fear:14,rad:.2, food:10,xp:6, pw:5, snd:'bleat',zig:1,le:'Le lapin',un:'un lapin',mute:1},
  agneau: {vis:'quad',q:'mouton',sc:.6,hp:1,spd:6.8,fear:14,rad:.35,food:18,xp:7,pw:6,snd:'bleat',home:'fold',herd:1,le:"L'agneau",un:'un agneau'},
  mouton: {vis:'quad',hp:2,spd:8,  fear:16,rad:.5, food:30,xp:12,pw:10,snd:'bleat',home:'fold',herd:1,le:'Le mouton',un:'un mouton'},
  belier: {vis:'quad',sc:1.12,hp:3,spd:7.6,fear:5,rad:.55,food:38,xp:18,pw:12,snd:'bleat',home:'fold',herd:1,le:'Le bélier',un:'le bélier',atk:{r:8,dmg:11,spd:10}},
  chevre: {vis:'quad',hp:2,spd:8.5,fear:13,rad:.4, food:26,xp:11,pw:9, snd:'bleat',le:'La chèvre',un:'une chèvre',atk:{r:4,dmg:7,spd:8.5,hurtOnly:1}},
  cheval: {vis:'quad',hp:5,spd:13, fear:16,rad:.8, food:60,xp:26,pw:18,snd:'neigh',le:'Le cheval',un:'un cheval',atk:{r:3.2,dmg:16,spd:6,hurtOnly:1,kick:1}},
  vache:  {vis:'quad',hp:6,spd:5.6,fear:12,rad:1,  food:70,xp:30,pw:20,snd:'moo',le:'La vache',un:'une vache',locked:1,atk:{r:6,dmg:14,spd:7.5,hurtOnly:1}},
  veau:   {vis:'quad',q:'vache',sc:.6,hp:3,spd:6.4,fear:14,rad:.6,food:36,xp:15,pw:10,snd:'moo',le:'Le veau',un:'un veau',locked:1},
  cerf:   {vis:'quad',hp:4,spd:13.5,fear:26,rad:.6,food:55,xp:24,pw:16,snd:'neigh',le:'Le cerf',un:'un cerf',atk:{r:5,dmg:14,spd:9,hurtOnly:1}},
  sanglier:{vis:'quad',hp:7,spd:10,fear:4, rad:.6, food:50,xp:30,pw:20,snd:'grunt',le:'Le sanglier',un:'un sanglier',atk:{r:12,dmg:15,spd:11},fierce:1},
};

/* ---------- apparition ---------- */
function visual(k){const s=SP[k];if(s.vis==='bird')return buildBird(k);return buildQuad(s.q||k,s.sc||1)}
function spawnAnimal(k,area,home=null){const v=visual(k);S.scene.add(v.root);const a={k,s:SP[k],v,area,home,pos:V(),yaw:rnd()*6.28,hp:SP[k].hp,state:'graze',t:0,tx:0,tz:0,cd:0,angry:0,stag:0,flee:0,snd:R(3,20),dead:0,acc:0,spd:0};placeAnimal(a);S.animals.push(a);return a}
function placeAnimal(a){const A=a.area;for(let i=0;i<10;i++){const an=rnd()*6.28,r=Math.sqrt(rnd())*A.r*.8;a.pos.set(A.x+Math.cos(an)*r,0,A.z+Math.sin(an)*r);if(!pushOut(a.pos.clone(),a.s.rad))break}a.pos.y=H(a.pos.x,a.pos.z);a.hp=a.s.hp;a.state='graze';a.dead=0;a.v.root.visible=true;a.v.root.rotation.set(0,0,0);if(a.v.body)a.v.body.position.y=0;a.angry=0;pickGraze(a)}
function pickGraze(a){const A=a.area;let cx=A.x,cz=A.z,r=A.r*.8;if(a.s.herd&&a.herdC){cx=lerp(A.x,a.herdC.x,.7);cz=lerp(A.z,a.herdC.z,.7);r=A.r*.4}const an=rnd()*6.28,d=Math.sqrt(rnd())*r;a.tx=cx+Math.cos(an)*d;a.tz=cz+Math.sin(an)*d;a.t=R(3,9)}
export function spawnAll(){
  const F=FENCES,hen=SITES.henhouse,hA={x:hen.x-6,z:hen.z+8,r:15},pond={x:SITES.pond.x,z:SITES.pond.z,r:15};
  for(let i=0;i<7;i++)spawnAnimal('poule',hA,'hen');spawnAnimal('coq',hA,'hen');for(let i=0;i<5;i++)spawnAnimal('canard',pond,'pond');
  for(let i=0;i<5;i++)spawnAnimal('chevre',{...F[0],fence:F[0]});for(let i=0;i<3;i++)spawnAnimal('cheval',{...F[1],fence:F[1]});
  const pA={...F[2],fence:F[2],herdId:'A'},pB={...F[3],fence:F[3],herdId:'B'};for(let i=0;i<8;i++)spawnAnimal('mouton',pA,'fold');spawnAnimal('belier',pA,'fold');for(let i=0;i<3;i++)spawnAnimal('agneau',pA,'fold');
  for(let i=0;i<6;i++)spawnAnimal('mouton',pB,'fold');for(let i=0;i<2;i++)spawnAnimal('agneau',pB,'fold');
  const rc={...F[4],fence:F[4],herdId:'C'};for(let i=0;i<9;i++)spawnAnimal('vache',rc);for(let i=0;i<3;i++)spawnAnimal('veau',rc);
  const forest=()=>{for(let t=0;t<50;t++){const an=rnd()*6.28,r=R(30,230),x=Math.cos(an)*r-30,z=Math.sin(an)*r*.55-10;if(zoneAt(x,z)==='foret')return{x,z}}return{x:-60,z:20}};
  for(let i=0;i<12;i++)spawnAnimal('lapin',{...forest(),r:22});for(let i=0;i<6;i++)spawnAnimal('cerf',{...forest(),r:40});for(let i=0;i<5;i++)spawnAnimal('sanglier',{...forest(),r:30});
  for(let i=0;i<5;i++)spawnAnimal('chevre',{x:20,z:-228,r:38});
  // chiens
  const dog=(type,site,home,area)=>{const v=buildQuad(type==='garde'?'dogue':'chien');S.scene.add(v.root);const C=DUEL[type];
    const warn=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,color:0xff2a1a,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));warn.position.y=1.5;warn.scale.setScalar(.7);warn.visible=false;v.root.add(warn);
    const d={type,site,home,area,v,warn,C,pos:V(home.x,0,home.z),vel:V(),yaw:0,state:'kennel',hp:0,cd:0,t:0,a:rnd()*6.28,tgt:null,lost:0,bark:0,spd:0,hes:0,sta:C.sta,poise:C.poise,act:'idle',at:0,adur:0,atype:'bite',dealt:0,inv:0,dec:0,orbit:1};d.v.root.visible=false;S.dogs.push(d)};
  const FH={x:SITES.farm.x+6,z:SITES.farm.z-10},RH={x:SITES.ranchB.x-14,z:SITES.ranchB.z-4};
  for(let i=0;i<3;i++)dog('garde','ferme',FH,{x:SITES.farm.x,z:SITES.farm.z,r:30});
  for(let i=0;i<2;i++)dog('berger','paturages',{x:SITES.fold.x,z:SITES.fold.z-6},{...F[2]});for(let i=0;i<2;i++)dog('berger','paturages',{x:SITES.fold.x,z:SITES.fold.z-6},{...F[3]});
  for(let i=0;i<4;i++)dog('garde','elevage',RH,{...F[4]});
  // fermiers
  const farmer=(site,c,i)=>{const v=buildFarmer(i);S.scene.add(v.root);v.root.visible=false;S.farmers.push({site,c,v,pos:V(c.x,0,c.z),yaw:0,state:'off',t:0,cd:0,tx:c.x,tz:c.z,i,stag:0,spd:0,seen:null})};
  for(let i=0;i<3;i++)farmer('ferme',{x:SITES.farm.x,z:SITES.farm.z+4,r:32},i);for(let i=0;i<2;i++)farmer('paturages',{x:SITES.fold.x,z:SITES.fold.z-8,r:50},i+1);for(let i=0;i<3;i++)farmer('elevage',{x:SITES.ranchB.x-6,z:SITES.ranchB.z+8,r:55},i+2);
  // loups rivaux + alpha + ours
  const RD=SITES.rivalDen,BC=SITES.bearCave;for(let i=0;i<4;i++)fighter(i===0?'alpha':'rival',{x:RD.x,z:RD.z+10});fighter('ours',{x:BC.x,z:BC.z+12});
  const fz=[[-150,40],[-30,90],[60,-90],[-120,-120],[150,-30],[-180,-40],[0,-140]];fighter('ours',{x:fz[0][0],z:fz[0][1]});fighter('ours',{x:fz[3][0],z:fz[3][1]});
  for(const k of[1,2,4])fighter('lynx',{x:fz[k][0],z:fz[k][1]});fighter('lynx',{x:-10,z:-200});for(const k of[5,6])fighter('errant',{x:fz[k][0],z:fz[k][1]})}
export const FT={rival:{n:'Loup rival',hp:10,dmg:8,spd:12,wind:.35,reach:3,aggro:45,leash:90,roam:18},alpha:{n:'Alpha noir',hp:36,dmg:15,spd:12.5,wind:.45,reach:3.4,aggro:50,leash:95,roam:14,sc:1.3},
  ours:{n:'Ours',hp:55,dmg:24,spd:9,wind:.6,reach:3.9,aggro:20,leash:55,roam:30,quad:'ours',sc:1.3},lynx:{n:'Lynx',hp:12,dmg:9,spd:14,wind:.3,reach:6.5,aggro:18,leash:60,roam:40,quad:'lynx',lethal:1,food:35},
  errant:{n:'Loup errant',hp:15,dmg:10,spd:12.5,wind:.35,reach:3,aggro:30,leash:80,roam:60,lethal:1,food:40,tint:'#7a7066'}};
function fighter(k,home){const F=FT[k];let w;if(F.quad){w=buildQuad(F.quad,F.sc||1)}else{w=makeWolf(F.tint||(k==='alpha'?'#5a5a62':'#9a9aa2'),2);w.root.scale.setScalar(F.sc||.95)}S.scene.add(w.root);
  const warn=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,color:0xff2a1a,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));warn.position.y=2.4;warn.scale.setScalar(.9);warn.visible=false;w.root.add(warn);
  S.rivals.push({k,F,n:F.n,w,warn,home,pos:V(home.x+RR(-5,5),0,home.z+RR(-5,5)),yaw:0,hp:F.hp,max:F.hp,state:'idle',cd:0,t:RR(1,4),dmg:F.dmg,spd:F.spd,gone:0,wind:0,drip:0,tx:home.x,tz:home.z})}

/* ---------- duel loup contre chien (posture, endurance, préparation / frappe / récupération, contre-morsure, esquive) ---------- */
const DUEL={garde:{name:'Chien de garde',hp:7,sta:110,poise:130,bite:13,lunge:20,reach:2.15,spd:6.3,pref:2.5},berger:{name:'Chien de berger',hp:4,sta:100,poise:90,bite:8,lunge:13,reach:2.0,spd:7,pref:2.8}};
let clashCd=0;
function dogAttack(d,type){if(d.act==='windup'||d.act==='active'||d.act==='dodge')return;const c=type==='lunge'?34:18;if(d.sta<c)return;d.sta-=c;d.act='windup';d.atype=type;d.at=0;d.adur=type==='lunge'?.36:.22;d.dealt=0;d.warn.visible=true}
function dogDodge(d){if(d.act==='dodge'||d.sta<22)return;d.sta-=22;d.act='dodge';d.at=0;d.adur=.28;d.inv=.22;const a=d.yaw+Math.PI+(Math.random()-.5)*1.6;d.vel.set(Math.sin(a),0,Math.cos(a)).multiplyScalar(13.5)}
function clash(d,dir){clashCd=.35;d.vel.copy(dir).multiplyScalar(-9);S.P.vel.addScaledVector(dir,9);S.hitstop=.06;shake(.35);burst(V((d.pos.x+S.P.pos.x)/2,d.pos.y+.9,(d.pos.z+S.P.pos.z)/2),0xfff2d0,10,5,.25,.3,0);SND.bite();SND.bite();d.act='recovery';d.at=0;d.adur=.3;d.warn.visible=false;toast('Choc des crocs !','gold')}
function dogHit(d,dir,dist){const P=S.P;
  if(P.biteT>.12&&clashCd<=0){clash(d,dir);return}
  if(P.inv>0){if(P.dodgeT>-.3)toast('Esquivé !','gold');return}
  const lunge=d.atype==='lunge';P.hurt(lunge?d.C.lunge:d.C.bite,d.pos);P.vel.addScaledVector(dir,lunge?12.5:6.2);
  P.poise-=lunge?42:24;if(P.poise<=0&&P.alive){P.poise=60;P.stagT=.52;toast('Tu es déséquilibré !','warn')}}
// renvoie true si le chien est en duel avec le loup ce tour-ci
function dogDuel(d,dt){const P=S.P,C=d.C,dx=P.pos.x-d.pos.x,dz=P.pos.z-d.pos.z,dist=Math.max(.001,Math.hypot(dx,dz)),dir=V(dx/dist,0,dz/dist);
  if(!P.alive||dist>8||d.hes>0&&d.act!=='windup'&&d.act!=='active'){if(d.act!=='idle'){d.act='idle';d.warn.visible=false}return false}
  d.inv=Math.max(0,d.inv-dt);d.sta=Math.min(C.sta,d.sta+(d.act==='idle'?24:9)*dt);d.poise=Math.min(C.poise,d.poise+14*dt);
  const face=Math.atan2(dx,dz);
  if(d.act==='idle'){d.yaw+=angDiff(d.yaw,face)*Math.min(1,dt*9);d.dec-=dt;
    if(d.dec<=0){d.dec=.25+Math.random()*.35;d.orbit=Math.random()<.5?-1:1;
      if(dist<=C.reach*1.05+.3&&d.sta>=18)dogAttack(d,'bite');else if(dist>3.6&&dist<7.2&&d.sta>=34&&Math.random()<.45)dogAttack(d,'lunge');else if(P.biteT>0&&dist<3.4&&d.sta>=22&&Math.random()<.3)dogDodge(d)}
    if(d.act==='idle'){const des=V();if(dist>C.pref+.8)des.add(dir);else if(dist<C.pref-.9)des.sub(dir);des.add(V(-dir.z,0,dir.x).multiplyScalar(d.orbit*.55));if(des.lengthSq()>0)des.normalize();d.vel.lerp(des.multiplyScalar(C.spd*.72*(1+S.threat[d.site]*.05)),Math.min(1,dt*7))}}
  else if(d.act==='windup'){d.yaw+=angDiff(d.yaw,face)*Math.min(1,dt*12);d.vel.lerp(V(),Math.min(1,dt*14));d.at+=dt;d.warn.scale.setScalar(.5+d.at/d.adur*.5+Math.sin(S.time*30)*.15);
    if(d.at>=d.adur){d.act='active';d.at=0;d.adur=d.atype==='lunge'?.24:.14;d.vel.copy(dir).multiplyScalar(d.atype==='lunge'?16.5:8.2);d.warn.visible=false;(d.type==='garde'?SND.bigbark:SND.bark)(d.pos)}}
  else if(d.act==='active'){d.at+=dt;if(!d.dealt&&dist<=C.reach+(d.atype==='lunge'?.85:.2)+S.P.size*.4){d.dealt=1;dogHit(d,dir,dist)}if(d.at>=d.adur&&d.act==='active'){d.act='recovery';d.at=0;d.adur=d.atype==='lunge'?.42:.26}}
  else{d.vel.lerp(V(),Math.min(1,dt*9));d.at+=dt;if(d.at>=d.adur)d.act='idle'}
  d.pos.addScaledVector(d.vel,dt);
  // séparation des corps
  const sep=1.65*Math.max(1,S.P.size*.9),dd=d2(d.pos,P.pos);if(dd<sep&&dd>.001){const push=(sep-dd)*.5;d.pos.x-=dir.x*push;d.pos.z-=dir.z*push;P.pos.x+=dir.x*push;P.pos.z+=dir.z*push}
  return true}

/* ---------- perception ---------- */
function threats(){const a=[{pos:S.P.pos,p:1}];for(const w of S.pack)if(!w.out)a.push({pos:w.pos,w});return a}
function nearestThreat(pos){let b=null,bd=1e9;for(const t of threats()){const d=d2(t.pos,pos);if(d<bd){bd=d;b=t}}return[b,bd]}
const doorOf=h=>h==='hen'?SITES.henhouse.door:h==='fold'?SITES.fold.door:h==='pond'?SITES.pond:null;
function gatePt(f,out=0){return{x:f.x+Math.cos(f.gate)*(f.r+out),z:f.z+Math.sin(f.gate)*(f.r+out)}}
function moveTo(e,tx,tz,sp,dt,turn=8){const dx=tx-e.pos.x,dz=tz-e.pos.z,d=Math.hypot(dx,dz);if(d<.25)return d;e.yaw+=angDiff(e.yaw,Math.atan2(dx,dz))*Math.min(1,dt*turn);const st=Math.min(d,sp*dt);e.pos.x+=Math.sin(e.yaw)*st;e.pos.z+=Math.cos(e.yaw)*st;return d}
export const P_VIS=()=>S.P?S.P.vis:1;

/* ---------- dégâts ---------- */
export function hitAnimal(a,dmg,src='player'){if(a.state==='down'||a.dead)return false;const s=a.s;
  if(s.locked&&!S.P.cowsUnlocked&&src==='player'){toast(`${s.le} est trop imposante pour toi… (mission « Le grand prédateur »)`,'warn');a.angry=4;return false}
  a.hp-=dmg;a.stag=.5;a.flee=5;if(src==='player'&&s.hp>=3)S.foe={n:s.le.replace(/^(Le |La |L')/,'').replace(/^./,c=>c.toUpperCase()),o:a,t:S.time,max:s.hp};const bp=V(a.pos.x,a.pos.y+(s.vis==='bird'?.4:.8)*(s.sc||1),a.pos.z);blood(bp,s.vis==='bird'?.6:1);if(s.vis==='bird')burst(bp,s.k==='canard'?0xf2efe8:0xa5582a,10,4,.3,1,2);animalSnd(s.snd,a.pos);
  const dir=V(a.pos.x-S.P.pos.x,0,a.pos.z-S.P.pos.z).normalize();a.pos.addScaledVector(dir,.8);if(s.atk&&Math.random()<.6)a.angry=4;
  if(a.hp<=0){a.state='down';a.dead=8;splat(a.pos.x,a.pos.z,s.vis==='bird'?.8:1.6);emit('kill',{a,src,zone:zoneAt(a.pos.x,a.pos.z),stealth:!anyAlert(a.pos),night:ENV.night>.5});return true}return false}
function anyAlert(p){return S.dogs.some(d=>d.state==='chase'&&d.tgt&&d.tgt.p)||S.farmers.some(f=>f.state==='alert'&&d2(f.pos,p)<80)}
export function hitDog(d,dmg,heavy=false){if(d.state==='kennel'||d.state==='flee')return;const dir=V(d.pos.x-S.P.pos.x,0,d.pos.z-S.P.pos.z).normalize();
  if(d.act==='active'&&clashCd<=0){clash(d,dir.clone().negate());return}
  if(d.inv>0){toast(`${d.C.name} esquive !`);return}
  d.poise-=heavy?42:24;d.vel.addScaledVector(dir,heavy?12.5:6.2);if(d.poise<=0&&d.hp-dmg>0){d.poise=d.C.poise*.6;d.act='stagger';d.at=0;d.adur=.52;d.warn.visible=false;toast(`${d.C.name} vacille !`,'gold')}else if(d.act==='windup'&&heavy){d.act='recovery';d.at=0;d.adur=.3;d.warn.visible=false}
  if(d.state!=='chase'){d.state='chase';d.tgt={pos:S.P.pos,p:1}}
  d.hp-=dmg;d.stag=0;blood(V(d.pos.x,d.pos.y+.6,d.pos.z),.6);SND.hurt();S.foe={n:d.C.name,o:{hp:Math.max(0,d.hp),max:d.C.hp,get state(){return d.state==='flee'?'beaten':'fight'}},t:S.time,max:d.C.hp};if(d.hp<=0){d.state='flee';d.act='idle';d.warn.visible=false;d.t=40;emit('dogbeaten',d);toast(d.type==='garde'?'Le chien de garde s\'enfuit, vaincu':'Le chien de berger s\'enfuit en couinant')}}
export function hitRival(r,dmg,src='player'){if(r.gone||r.state==='beaten'||r.state==='down')return;r.hp-=dmg;if(r.w)r.w.flashT=.15;r.stag=r.k==='ours'?.15:.4;r.wind=0;r.warn.visible=false;if(r.state!=='fight'){r.state='fight';r.prey=null}
  blood(V(r.pos.x,r.pos.y+1,r.pos.z),r.k==='ours'?1.4:1.1);const dir=V(r.pos.x-S.P.pos.x,0,r.pos.z-S.P.pos.z).normalize();r.pos.addScaledVector(dir,r.k==='ours'?.4:1.4);S.foe={n:r.n,o:r,t:S.time};
  if(r.hp<=0){splat(r.pos.x,r.pos.z,r.k==='ours'?2:1.4);if(r.F.lethal){r.state='down';r.t=9;toast(`${r.n} est terrassé !`,'gold')}else{r.state='beaten';r.t=6;toast(r.k==='alpha'?'L\'alpha noir se soumet ! Les montagnes sont à toi':r.k==='ours'?'L\'ours, en sang, bat en retraite !':'Le loup rival s\'enfuit, vaincu','gold')}emit('rival',r)}}
export function shoveFarmer(f){f.stag=1.6;const dir=V(f.pos.x-S.P.pos.x,0,f.pos.z-S.P.pos.z).normalize();f.pos.addScaledVector(dir,2.5);SND.shout(f.pos);if(f.state!=='alert'){f.state='alert';alarm(f.site,S.P.pos)}}
export function alarm(site,pos){const was=S.alarm[site]>0;S.alarm[site]=22;S.lastSeen[site]={x:pos.x,z:pos.z};if(!was){SND.bell();emit('alarm',site);toast({ferme:'La cloche de la ferme sonne l\'alerte !',paturages:'Le berger donne l\'alerte !',elevage:'Alerte au grand élevage !'}[site],'warn')}
  for(const d of S.dogs)if(d.site===site&&(d.state==='patrol'||d.state==='return')){d.state='chase';d.tgt={pos:S.P.pos,p:1}}}

/* ---------- proies ---------- */
const herdC={};
function updAnimal(a,dt){const s=a.s,v=a.v;
  if(a.state==='down'){a.dead-=dt;v.anim(dt,0,{down:true});if(a.dead<2)a.pos.y-=dt*.4;if(a.dead<=0){a.state='gone';v.root.visible=false;a.resp=RR(70,130)}v.root.position.copy(a.pos);return}
  if(a.state==='gone'){a.resp-=dt;if(a.resp<=0&&d2(S.P.pos,a.area)>70)placeAnimal(a);return}
  if(a.state==='hidden'){a.t-=dt;if(a.t<=0&&d2(S.P.pos,a.pos)>25){a.state='return';v.root.visible=true}return}
  if(a.hp<a.s.hp*.6){a.drip=(a.drip||0)-dt;if(a.drip<=0){a.drip=.4;burst(V(a.pos.x,a.pos.y+.5*(a.s.sc||1),a.pos.z),0x7a0a0c,1,1,.13,.6,10)}}
  const[th,nd]=nearestThreat(a.pos),vis=th&&th.p?P_VIS():1;a.flee-=dt;a.cd-=dt;a.angry-=dt;a.stag-=dt;a.snd-=dt;
  const fear=(s.fear+S.threat[zoneAt(a.pos.x,a.pos.z)]*.0)*vis,dP=d2(S.P.pos,a.pos),A=s.atk;let sp=0,mode={};
  if(a.stag>0){sp=0;mode.stagger=1}
  else if(A&&a.cd<=0&&dP<A.r*2.6&&S.P.alive&&(a.angry>0||(!A.hurtOnly&&dP<A.r*vis+1))){
    if(a.state!=='charge'){a.state='charge';animalSnd(s.snd,a.pos);if(a.k==='sanglier')emit('cine','sanglier');if(S.time-(S.chargeT||-9)>5){S.chargeT=S.time;toast(`${s.le} te charge !`,'warn')}}
    if(A.kick&&dP<A.r){a.yaw+=angDiff(a.yaw,Math.atan2(a.pos.x-S.P.pos.x,a.pos.z-S.P.pos.z))*Math.min(1,dt*8);if(Math.abs(angDiff(a.yaw,Math.atan2(a.pos.x-S.P.pos.x,a.pos.z-S.P.pos.z)))<.6){S.P.hurt(A.dmg,a.pos);a.cd=2.5;a.angry=0;a.flee=3;a.state='flee';shake(.6)}}
    else{sp=A.spd;moveTo(a,S.P.pos.x,S.P.pos.z,sp,dt,7);mode.charge=1;if(dP<s.rad*(s.sc||1)+.9*S.P.size+.4){S.P.hurt(A.dmg,a.pos);shake(.5);if(s.fierce&&a.hp>s.hp*.3){a.cd=1.5;a.angry=4;a.pos.addScaledVector(V(Math.sin(a.yaw),0,Math.cos(a.yaw)),-2)}else{a.cd=2.4;a.angry=0;a.flee=2.5;a.state='flee'}}}}
  else if(nd<fear||a.flee>0){if(a.state!=='flee'&&a.state!=='home'){a.state=a.home?'home':'flee';if(!s.mute&&Math.random()<.7)animalSnd(s.snd,a.pos)}
    sp=s.spd*(a.stag>0?.5:1);const door=doorOf(a.home);
    if(a.state==='home'&&door){const f=a.area.fence;let tx=door.x,tz=door.z;if(f&&d2(a.pos,f)<f.r+1&&d2(door,f)>f.r){const g=gatePt(f,-1.5),go=gatePt(f,2);if(d2(a.pos,g)>2.2&&!a.outGate){tx=g.x;tz=g.z}else{a.outGate=1;tx=go.x;tz=go.z;if(d2(a.pos,go)<1.5)a.outGate=2}}
      if(a.outGate===2||!f){tx=door.x;tz=door.z}
      const d=moveTo(a,tx+(s.zig?Math.sin(S.time*7+a.snd)*1.2:0),tz,sp,dt,9);if(d2(a.pos,door)<(a.home==='pond'?3:1.6)){if(a.home==='pond'){a.flee=0;a.state='graze'}else{a.state='hidden';a.t=RR(18,35);v.root.visible=false;a.outGate=0;if(!S.hidTip){S.hidTip=1;toast(a.home==='hen'?'Les poules se réfugient dans le poulailler…':'Le troupeau rentre à la bergerie…')}}}}
    else{const ang=Math.atan2(a.pos.x-th.pos.x,a.pos.z-th.pos.z)+(s.zig?Math.sin(S.time*7+a.snd)*1.3:Math.sin(S.time*2+a.snd)*.4);a.yaw+=angDiff(a.yaw,ang)*Math.min(1,dt*(s.zig?10:6));a.pos.x+=Math.sin(a.yaw)*sp*dt;a.pos.z+=Math.cos(a.yaw)*sp*dt}
    if(nd>fear*1.7&&a.flee<=0&&a.state==='flee'){a.state='graze';pickGraze(a)}}
  else if(a.state==='return'){const f=a.area.fence;let tx=a.area.x,tz=a.area.z;if(f&&d2(a.pos,f)>f.r-1){const g=gatePt(f,1.5),gi=gatePt(f,-3);if(!a.inGate){tx=g.x;tz=g.z;if(d2(a.pos,g)<1.5)a.inGate=1}else{tx=gi.x;tz=gi.z}}if(f&&d2(a.pos,f)<f.r-2){a.state='graze';a.inGate=0;pickGraze(a)}else if(!f&&d2(a.pos,a.area)<a.area.r*.7){a.state='graze';pickGraze(a)}sp=s.spd*.35;moveTo(a,tx,tz,sp,dt,4)}
  else{a.state='graze';a.t-=dt;const d=Math.hypot(a.tx-a.pos.x,a.tz-a.pos.z);if(d>.5){sp=s.zig&&s.vis==='bird'?1.3:s.k==='lapin'?2:1;moveTo(a,a.tx,a.tz,sp,dt,3)}else mode.graze=1;if(a.t<=0)pickGraze(a);if(a.snd<=0){a.snd=R(10,35);if(!s.mute&&dP<50)animalSnd(s.snd,a.pos)}}
  const f=a.area.fence;if(f&&(a.state==='graze'||a.state==='flee'||a.state==='charge')){const dx=a.pos.x-f.x,dz=a.pos.z-f.z,dd=Math.hypot(dx,dz),m=f.r-.8-s.rad;if(dd>m){a.pos.x=f.x+dx/dd*m;a.pos.z=f.z+dz/dd*m}}
  if(!f){const dd=d2(a.pos,a.area);if(dd>a.area.r*2.2&&a.state==='graze'){a.tx=a.area.x;a.tz=a.area.z}}
  pushOut(a.pos,s.rad);a.spd=sp;a.pos.y=H(a.pos.x,a.pos.z);v.root.position.copy(a.pos);v.root.rotation.y=a.yaw;if(a.state==='flee'||a.state==='charge')mode.flee=1;else if(a.state==='graze'&&dP<fear*1.5){mode.alert=1;mode.graze=0}if(a.hp<s.hp)mode.hurt=1;v.anim(dt,sp,mode)}

/* ---------- chiens ---------- */
function updDogs(dt){const want={ferme:1+Math.floor(S.threat.ferme/1.6),paturages:2+Math.floor(S.threat.paturages/1.6),elevage:2+Math.floor(S.threat.elevage/1.6)},cnt={ferme:0,paturages:0,elevage:0};
  for(const d of S.dogs){cnt[d.site]++;if(d.state==='kennel'){if(cnt[d.site]<=want[d.site]){d.state='patrol';d.hp=d.C.hp;d.sta=d.C.sta;d.poise=d.C.poise;d.act='idle';d.pos.set(d.home.x,0,d.home.z);d.v.root.visible=true}else continue}
    d.cd-=dt;d.stag-=dt;d.hes-=dt;let sp=0;const st=d.v.root;
    if(d.stag>0){}
    else if(d.state==='patrol'){d.a+=dt*.1;const A=d.area,r=(A.r||20)+3,tx=A.x+Math.cos(d.a)*r,tz=A.z+Math.sin(d.a)*r;sp=d.type==='garde'?3.2:4;moveTo(d,tx,tz,sp,dt,5);
      const[th,nd]=nearestThreat(d.pos),range=(d.type==='garde'?30:26)*(th&&th.p?P_VIS():1)*(1+S.threat[d.site]*.08);if(th&&nd<range){d.state='chase';d.tgt=th;d.lost=0;(d.type==='garde'?SND.bigbark:SND.bark)(d.pos);if(th.p&&!S.dogTip){S.dogTip=1;toast('Un chien t\'a repéré ! Fuis, cache-toi ou mords-le','warn')}if(d.type==='garde')alarm(d.site,th.pos)}}
    else if(d.state==='chase'){const t=d.tgt;if(!t||(t.w&&t.w.out)){d.state='return';continue}const nd=d2(t.pos,d.pos);
      if(t.p&&dogDuel(d,dt)){sp=d.vel.length();d.bark-=dt;if(d.bark<=0){d.bark=RR(1.2,2.6);(d.type==='garde'?SND.bigbark:SND.bark)(d.pos)}pushOut(d.pos,.35);d.pos.y=H(d.pos.x,d.pos.z);st.position.copy(d.pos);st.rotation.y=d.yaw;d.v.anim(dt,sp,{stagger:d.act==='stagger',charge:d.act==='windup'});continue}
      if(d.hes>0){sp=0;d.yaw+=angDiff(d.yaw,Math.atan2(t.pos.x-d.pos.x,t.pos.z-d.pos.z))*dt*4}
      else{sp=(d.type==='garde'?10.6:11.6)+S.threat[d.site]*.4;moveTo(d,t.pos.x,t.pos.z,sp,dt,9)}
      d.bark-=dt;if(d.bark<=0){d.bark=RR(.8,2.2);(d.type==='garde'?SND.bigbark:SND.bark)(d.pos)}
      if(!t.p&&nd<2&&d.cd<=0&&d.hes<=0){d.cd=1.15;{t.w.hp-=8;t.w.pos.addScaledVector(V(t.pos.x-d.pos.x,0,t.pos.z-d.pos.z).normalize(),2)}}
      const vis=t.p?P_VIS():1,far=nd>(d.type==='garde'?30:26)*vis*2+8||d2(d.pos,d.area)>120;d.lost=far?d.lost+dt:0;if(d.lost>3){d.state='return';if(t.p&&S.P.alive){emit('escape',d);toast('Tu as semé le chien !','gold')}}}
    else if(d.state==='return'){sp=6;if(moveTo(d,d.area.x,d.area.z,sp,dt,6)<(d.area.r||20))d.state='patrol'}
    else if(d.state==='flee'){d.t-=dt;sp=9;if(moveTo(d,d.home.x,d.home.z,sp,dt,6)<1.5){st.visible=false;if(d.t<=0){st.visible=true;d.state='patrol';d.hp=d.C.hp;d.act='idle'}}}
    pushOut(d.pos,.35);d.pos.y=H(d.pos.x,d.pos.z);st.position.copy(d.pos);st.rotation.y=d.yaw;d.v.anim(dt,sp,{stagger:d.stag>0})}}

/* ---------- fermiers ---------- */
function updFarmers(dt){const want={ferme:1+Math.floor(S.threat.ferme/1.8),paturages:1+Math.floor(S.threat.paturages/2.2),elevage:2+Math.floor(S.threat.elevage/2)},cnt={ferme:0,paturages:0,elevage:0};
  for(const f of S.farmers){cnt[f.site]++;if(f.state==='off'){if(cnt[f.site]<=want[f.site]){f.state='patrol';f.pos.set(f.c.x+RR(-3,3),0,f.c.z+RR(-3,3));f.v.root.visible=true}else continue}
    f.cd-=dt;f.stag-=dt;f.t-=dt;let sp=0,mode={};const dP=d2(S.P.pos,f.pos);f.v.tool.set(ENV.night>.35||ENV.storm>.5);
    if(f.stag>0){mode.alert=1}
    else if(f.state==='patrol'){if(f.t<=0){const an=RR(0,6.28),r=RR(4,f.c.r);f.tx=f.c.x+Math.cos(an)*r;f.tz=f.c.z+Math.sin(an)*r;f.t=RR(6,14)}sp=moveTo(f,f.tx,f.tz,2.4,dt,4)>.4?2.4:0;
      if(S.P.alive&&dP<24*P_VIS()){f.state='alert';SND.shout(f.pos);toast('« Au loup ! » Un fermier t\'a vu','warn');alarm(f.site,S.P.pos)}else if(S.alarm[f.site]>0)f.state='alert'}
    else if(f.state==='alert'){mode.alert=1;const sees=dP<30*P_VIS()+4;const tg=sees?S.P.pos:S.lastSeen[f.site]||f.c;if(sees)S.lastSeen[f.site]={x:S.P.pos.x,z:S.P.pos.z};sp=dP>1.8?5.8+S.threat[f.site]*.3:0;moveTo(f,tg.x,tg.z,sp,dt,6);
      if(sees&&dP<2.3*S.P.size+.3&&f.cd<=0){f.cd=1.3;mode.attack=1;S.P.hurt(13+S.threat[f.site]*2,f.pos);burst(V(S.P.pos.x,S.P.pos.y+1.2,S.P.pos.z),0xff8a30,10,5,.4,.5)}if(f.cd>.9)mode.attack=1;
      if(S.alarm[f.site]<=0&&!sees){f.state='patrol';f.t=0}}
    pushOut(f.pos,.4);f.pos.y=H(f.pos.x,f.pos.z);f.v.root.position.copy(f.pos);f.v.root.rotation.y=f.yaw;f.v.anim(dt,sp,mode)}}

/* ---------- loups rivaux et ours ---------- */
function updRivals(dt){for(const r of S.rivals){const w=r.w,F=r.F;
    if(r.gone>0){r.gone-=dt;w.root.visible=false;if(r.gone<=0&&r.k!=='alpha'){r.hp=r.max;r.state='idle';r.pos.set(r.home.x+RR(-6,6),0,r.home.z+RR(-6,6));r.pos.y=H(r.pos.x,r.pos.z);w.root.rotation.set(0,0,0);w.root.visible=true}continue}
    if(r.state==='down'){r.t-=dt;if(r.anim)r.anim();if(F.quad)w.anim(dt,0,{down:true});else{w.root.rotation.z=damp(w.root.rotation.z,1.4,6,dt);animWolf(w,dt,0,{mode:'sleep'})}if(r.t<2)r.pos.y-=dt*.4;w.root.position.copy(r.pos);if(r.t<=0)r.gone=400;continue}
    if(d2(r.pos,S.P.pos)>S.Q.far*.8&&r.state!=='fight'){w.root.visible=false;continue}w.root.visible=true;
    r.cd-=dt;r.stag=(r.stag||0)-dt;r.t-=dt;let sp=0,mode='normal';const dP=d2(S.P.pos,r.pos),home=d2(S.P.pos,r.home);
    if(r.hp<r.max*.5){r.drip-=dt;if(r.drip<=0){r.drip=.35;burst(V(r.pos.x,r.pos.y+.7,r.pos.z),0x7a0a0c,1,1,.16,.6,10)}}
    // cible : le joueur ou un loup de la meute
    let tgt={pos:S.P.pos,p:1},td=dP;for(const pk of S.pack)if(!pk.out){const d=d2(pk.pos,r.pos);if(d<td-2){td=d;tgt={pos:pk.pos,w:pk}}}
    if(r.state==='beaten'){sp=10;moveTo(r,r.home.x,r.home.z,sp,dt,6);if(d2(r.pos,r.home)<3||r.t<0){r.gone=r.k==='alpha'?1e9:r.k==='ours'?500:300}}
    else if(r.stag>0){}
    else if(r.wind>0){r.wind-=dt;mode='growl';r.yaw+=angDiff(r.yaw,Math.atan2(tgt.pos.x-r.pos.x,tgt.pos.z-r.pos.z))*Math.min(1,dt*10);r.warn.visible=true;r.warn.scale.setScalar(.6+Math.sin(S.time*30)*.25+(F.wind-r.wind));
      if(r.wind<=0){r.warn.visible=false;r.bite=r.k==='ours'?.55:.35;r.cd=F.wind+1.1+Math.random()*.5;const reach=F.reach+.9;
        if(r.k==='lynx'){r.leap=.35}else{r.pos.addScaledVector(V(Math.sin(r.yaw),0,Math.cos(r.yaw)),1.2)}
        if(td<reach){if(tgt.p){S.P.hurt(r.dmg,r.pos);if(S.P.inv>0&&S.P.dodgeT>0)toast('Esquivé !','gold')}else{tgt.w.hp-=r.dmg;blood(V(tgt.pos.x,tgt.pos.y+1,tgt.pos.z),.8)}}
        if(r.k==='ours'){SND.roar(r.pos);shake(.9);burst(V(r.pos.x+Math.sin(r.yaw)*2,r.pos.y+.3,r.pos.z+Math.cos(r.yaw)*2),0xe8eef6,14,5,.5,.8)}else SND.bite()}}
    else if(r.state==='idle'||r.state==='hunt'||r.state==='eat'){
      if(S.P.alive&&home<F.leash*.7&&td<F.aggro*Math.max(tgt.p?P_VIS():1,.45)){r.state='fight';r.prey=null;S.foe={n:r.n,o:r,t:S.time};emit('cine',r.k);if(r.k==='ours'){SND.roar(r.pos);r.wind=.9;toast('Un ours se dresse devant toi !','warn')}else if(r.k==='lynx')toast('Un lynx bondit des fourrés !','warn');else{SND.growl();toast(`${r.n} te défie !`,'warn')}}
      else if(r.state==='eat'){mode='eat';if(r.t<=0)r.state='idle'}
      else if(r.state==='hunt'){const a=r.prey;if(!a||a.state==='down'||a.state==='gone'||a.state==='hidden'){r.state=a&&a.state==='down'?'eat':'idle';r.t=6}else{sp=r.spd*.85;const d=moveTo(r,a.pos.x,a.pos.z,sp,dt,8);if(d<1.6+a.s.rad&&r.cd<=0){r.cd=.9;r.bite=.3;hitAnimal(a,1.5,'wild')}}}
      else{if(r.t<=0){const an=RR(0,6.28),rr=RR(0,F.roam);r.tx=r.home.x+Math.cos(an)*rr;r.tz=r.home.z+Math.sin(an)*rr;r.t=RR(4,10);
          if(r.k!=='alpha'&&Math.random()<.35){let b=null,bd=40;for(const a of S.animals){if(a.state!=='graze'||a.s.hp>3)continue;const d=d2(a.pos,r.pos);if(d<bd){bd=d;b=a}}if(b){r.prey=b;r.state='hunt'}}}
        sp=moveTo(r,r.tx,r.tz,2.6,dt,4)>.4?2.6:0}}
    else if(r.state==='fight'){if(!S.P.alive||d2(r.pos,r.home)>F.leash){r.state='idle';r.warn.visible=false;continue}
      const ang=Math.atan2(tgt.pos.x-r.pos.x,tgt.pos.z-r.pos.z);
      if(td>F.reach){sp=r.spd;moveTo(r,tgt.pos.x,tgt.pos.z,sp,dt,8)}else{r.yaw+=angDiff(r.yaw,ang)*dt*8;if(!F.quad){r.circ=(r.circ||0)+dt;r.pos.x+=Math.cos(ang)*dt*2.2*Math.sin(r.circ);r.pos.z-=Math.sin(ang)*dt*2.2*Math.sin(r.circ);mode='growl'}}
      if(td<F.reach+.3&&r.cd<=0)r.wind=F.wind}
    if(r.state==='fight'&&sp>6){r.kick=(r.kick||0)-dt;if(r.kick<=0){r.kick=.15;burst(V(r.pos.x,r.pos.y+.15,r.pos.z),zoneAt(r.pos.x,r.pos.z)==='montagnes'?0xeef2f8:0x6a5a48,4,3,.4,.45)}}
    if(r.leap>0){r.leap-=dt;r.pos.addScaledVector(V(Math.sin(r.yaw),0,Math.cos(r.yaw)),dt*16);sp=16}
    r.bite=(r.bite||0)-dt;if(r.bite>0)mode='bite';
    pushOut(r.pos,.6);r.pos.y=H(r.pos.x,r.pos.z);w.root.position.copy(r.pos);w.root.rotation.y=r.yaw;
    if(F.quad)w.anim(dt,sp,r.k==='ours'?{stagger:r.stag>0,rear:r.wind>0||r.bite>.05,swipe:r.bite>0}:{stagger:r.stag>0,charge:r.wind>0});else animWolf(w,dt,sp,{mode,snarl:r.state==='fight'})}}

/* ---------- meute ---------- */
export function addPackWolf(i){const tints=['#c8c8d0','#8a8a92','#e4dccc','#a89a88'];const w=makeWolf(tints[i%4],2);w.root.scale.setScalar(.9);S.scene.add(w.root);const p={w,pos:V(S.P.pos.x+RR(-3,3),0,S.P.pos.z+RR(-3,3)),yaw:0,state:'follow',tgt:null,hp:40,cd:0,out:0,eat:0,i,mode:'normal'};S.pack.push(p);return p}
function updPack(dt){S.pack.forEach((p,i)=>{const w=p.w;if(p.out>0){p.out-=dt;w.root.visible=false;if(p.out<=0){p.hp=40;p.pos.set(SITES.den.door.x,0,SITES.den.door.z);w.root.visible=true}return}
  if(p.hp<=0){p.out=90;toast('Un loup de ta meute, blessé, retourne à la tanière');return}p.cd-=dt;let sp=0,mode='normal';
  if(p.eat>0){p.eat-=dt;mode='eat'}
  else if(p.state==='follow'){const a=S.P.yaw+Math.PI+(i-(S.pack.length-1)/2)*.7,tx=S.P.pos.x+Math.sin(a)*(3+i*.6),tz=S.P.pos.z+Math.cos(a)*(3+i*.6),d=Math.hypot(tx-p.pos.x,tz-p.pos.z),ps=Math.hypot(S.P.vel.x,S.P.vel.z);sp=d>1?Math.min(15,Math.max(ps,d*2.2)):0;moveTo(p,tx,tz,sp,dt,8);if(d<1.2)p.yaw+=angDiff(p.yaw,S.P.yaw)*dt*4;if(S.P.mode==='crouch')mode='crouch';if(S.P.mode==='sleep'&&d<2)mode='sleep';if(S.P.mode==='howl')mode='howl';
    if(S.P.huntT>0){let best=null,bd=32;for(const a of S.animals){if(a.state==='down'||a.state==='gone'||a.state==='hidden'||a.s.locked&&!S.P.cowsUnlocked)continue;const dd=d2(a.pos,p.pos)+a.s.hp*4;if(dd<bd){bd=dd;best=a}}for(const d of S.dogs)if(d.state==='chase'&&d2(d.pos,p.pos)<25){best=d;break}for(const r of S.rivals)if((r.state==='fight'||r.wind>0)&&d2(r.pos,p.pos)<30){best=r;break}if(best){p.tgt=best;p.state='hunt'}}}
  else if(p.state==='hunt'){const t=p.tgt,alive=t&&(t.s?t.state!=='down'&&t.state!=='gone'&&t.state!=='hidden':t.hp>0&&t.state!=='flee'&&t.state!=='beaten'&&t.state!=='down'&&!t.gone);if(!alive||d2(p.pos,S.P.pos)>60){p.state='follow';p.tgt=null}else{sp=13;const d=moveTo(p,t.pos.x,t.pos.z,sp,dt,9);if(d<1.5+(t.s?t.s.rad:.6)&&p.cd<=0){p.cd=.85;mode='bite';SND.bite();if(t.s){if(hitAnimal(t,1,'pack')){p.eat=1.4;p.state='follow';p.tgt=null}}else if(t.type)hitDog(t,1);else hitRival(t,1.5)}}}
  pushOut(p.pos,.6);p.pos.y=damp(p.pos.y,H(p.pos.x,p.pos.z),20,dt);w.root.position.copy(p.pos);w.root.rotation.y=p.yaw;animWolf(w,dt,p.eat>0?0:sp,{mode})})}

/* ---------- boucle ---------- */
export function updAI(dt){const far=S.Q.far*.75;clashCd=Math.max(0,clashCd-dt);
  for(const a of S.animals){const d=d2(a.pos,S.P.pos);if(d>far&&a.state!=='gone'){a.acc+=dt;a.v.root.visible=false;if(a.acc<.5)continue;updAnimalCheap(a,a.acc);a.acc=0;continue}if(a.state!=='hidden'&&a.state!=='gone')a.v.root.visible=true;updAnimal(a,dt)}
  updDogs(dt);updFarmers(dt);updRivals(dt);updPack(dt);for(const k in S.alarm)S.alarm[k]=Math.max(0,S.alarm[k]-dt)}
function updAnimalCheap(a,dt){if(a.state==='gone'){a.resp-=dt;if(a.resp<=0)placeAnimal(a)}else if(a.state==='hidden'){a.t-=dt;if(a.t<=0)a.state='return'}else if(a.state==='down'){a.dead-=dt;if(a.dead<=0){a.state='gone';a.resp=RR(70,130)}}}
