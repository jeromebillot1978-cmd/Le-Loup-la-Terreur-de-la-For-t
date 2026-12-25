// Le loup du joueur : déplacements (marche, course, sprint, discrétion), saut, bond, morsures en combo,
// attaque féroce, grognement, hurlement, manger, dormir/se relever, caméra à la troisième personne.
import {THREE,S,V,clamp,lerp,damp,angDiff,d2,RR,emit,toast} from './core.js';
import {H,pushOut,inTallGrass,zoneAt,SITES,ENV,FADE_TGT,FADE_R} from './world.js';
import {makeWolf,animWolf} from './models.js';
import {hitAnimal,hitDog,hitRival,shoveFarmer} from './ai.js';
import {SND,blood,burst,shake,shakeOffset} from './fx.js';

export const SKILLS={
  vitesse:{n:'Vitesse',d:'Course et sprint plus rapides',max:5},
  endurance:{n:'Endurance',d:'Plus d\'endurance et de santé',max:5},
  crocs:{n:'Crocs',d:'Morsures plus fortes. Niv. 2 : attaque féroce · niv. 4 : morsure à la gorge (3e coup du combo)',max:5},
  discretion:{n:'Discrétion',d:'Les proies et les humains te repèrent plus tard',max:5},
  hurlement:{n:'Hurlement',d:'Révèle plus longtemps. Niv. 2 : fait fuir les chiens · niv. 4 : intimide les rivaux',max:5},
  chasse:{n:'Instinct de chasse',d:'Flair : proies visibles de plus loin sur la carte, bond plus long',max:5},
};
export function newPlayer(){return{pos:V(),vel:V(),yaw:0,vy:0,air:false,pounce:false,hp:100,food:80,st:100,pw:0,lvl:1,xp:0,pts:0,bones:0,
  skills:{vitesse:0,endurance:0,crocs:0,discretion:0,hurlement:0,chasse:0},size:1,mode:'normal',alive:true,cowsUnlocked:false,
  biteCd:0,biteT:0,dodgeT:0,dodgeCd:0,poise:100,stagT:0,combo:0,comboT:0,eatT:0,growlT:0,growlCd:0,howlT:0,howlCd:0,riseT:0,inv:0,huntT:0,revealT:0,feroceT:0,vis:1,inGrass:false,zone:'foret',side:1,
  hurt(dmg,from){hurtPlayer(dmg,from)}}}
export const stats=P=>{const k=P.skills,l=P.lvl-1;return{maxHp:100+l*6+k.endurance*10,maxSt:100+k.endurance*25,walk:4.4,run:8.6*(1+k.vitesse*.07),sprint:14.5*(1+k.vitesse*.07),bite:(1+k.crocs*.35)*(1+l*.04),reach:2.5*P.size,feroce:k.crocs>=2}};
export const xpNeed=P=>60+(P.lvl-1)*45;

let duelK=0,camRecoil=0,fov=58;const duelPos=V(),duelLook=V();let W,camYaw=Math.PI+.5,camPitch=.3,camDist=7.5,lastDrag=-9;const camT=V();
export function initPlayer(){const P=S.P;W=makeWolf('#ffffff',S.Q.fur);S.scene.add(W.root);P.W=W;const d=SITES.den.door;P.pos.set(d.x+Math.sin(SITES.den.ang)*4,0,d.z+Math.cos(SITES.den.ang)*4);P.pos.y=H(P.pos.x,P.pos.z);P.yaw=SITES.den.ang+Math.PI;camT.copy(P.pos);camYaw=P.yaw+Math.PI}
// change la robe du loup (loups à débloquer) : on reconstruit le modèle à la même place
export function setWolfTint(hex){if(!W)return;const o=W.root;const n=makeWolf(hex,S.Q.fur);n.root.position.copy(o.position);n.root.rotation.copy(o.rotation);n.root.scale.copy(o.scale);S.scene.remove(o);S.scene.add(n.root);W=n;S.P.W=n}
export function camInput(dx,dy,touch){camYaw-=dx*(touch?.008:.0055);camPitch=clamp(camPitch+dy*.004,.04,1.15);lastDrag=S.time}
export function camZoom(d){camDist=clamp(camDist+d,4,16)}

function hurtPlayer(dmg,from){const P=S.P;if(P.inv>0||!P.alive||S.state!=='play')return;if(P.mode==='sleep'||P.mode==='howl'){P.mode='normal';P.riseT=.6;toast('Tu es attaqué !','warn')}
  dmg*=1-P.skills.endurance*.04;P.hp-=dmg;P.inv=.55;camRecoil=Math.min(1.2,camRecoil+.7);P.hitT=.22;if(W)W.flashT=.16;S.ui.flash&&S.ui.flash();SND.hurt();blood(V(P.pos.x,P.pos.y+1,P.pos.z),.7);shake(.45);
  const dir=V(P.pos.x-from.x,0,P.pos.z-from.z);if(dir.lengthSq()<1e-4)dir.set(0,0,1);dir.normalize();P.vel.addScaledVector(dir,8);if(P.hp<=0){P.hp=0;P.alive=false;P.mode='sleep';emit('death')}}

// cibles devant le loup
function targets(range,cone){const P=S.P,f=V(Math.sin(P.yaw),0,Math.cos(P.yaw)),out=[];const test=(o,pos,rad,kind)=>{const t=V(pos.x-P.pos.x,0,pos.z-P.pos.z),d=t.length();if(d<range+rad&&(d<rad+.6||t.normalize().dot(f)>cone))out.push({o,d:d-rad,kind})};
  for(const a of S.animals)if(a.state!=='down'&&a.state!=='gone'&&a.state!=='hidden')test(a,a.pos,a.s.rad*(a.s.sc||1),'animal');
  for(const d of S.dogs)if(d.state!=='kennel'&&d.state!=='flee')test(d,d.pos,.4,'dog');for(const r of S.rivals)if(!r.gone&&r.state!=='beaten')test(r,r.pos,r.k==='ours'?1:.6,'rival');for(const fm of S.farmers)if(fm.state!=='off')test(fm,fm.pos,.4,'farmer');
  return out.sort((a,b)=>a.d-b.d)}
function strike(t,dmg,heavy=false){if(!t)return false;const o=t.o;S.hitstop=heavy?.075:.04;if(t.kind==='animal'){hitAnimal(o,dmg,'player');return true}if(t.kind==='dog'){hitDog(o,dmg,heavy);return true}if(t.kind==='rival'){hitRival(o,dmg);if(o.k==='ours')shake(.4);return true}if(t.kind==='farmer'){shoveFarmer(o);if(!S.farmTip){S.farmTip=1;toast('Tu repousses le fermier… mais l\'alerte est donnée !','warn')}return true}return false}

export function updatePlayer(dt,inp){const P=S.P,s=stats(P);const busy=P.eatT>0||P.howlT>0||P.mode==='sleep'||P.riseT>0||P.stagT>0;P.poise=Math.min(100,P.poise+14*dt);
  // timers
  for(const k of['stagT','dodgeT','dodgeCd','biteCd','biteT','comboT','growlT','growlCd','howlCd','riseT','inv','huntT','revealT','feroceT'])P[k]-=dt;if(P.howlT>0)P.howlT-=dt;if(P.eatT>0)P.eatT-=dt;if(P.comboT<=0)P.combo=0;
  // verrouillage sur l'adversaire en combat
  let lk=null,ld=1e9;const okL=o=>o&&!o.gone&&!['down','beaten','gone','hidden','flee','kennel','return','patrol'].includes(o.state)&&(o.hp===undefined||o.hp>0);
  if(okL(P.lock)&&Math.hypot(P.lock.pos.x-P.pos.x,P.lock.pos.z-P.pos.z)<22){lk=P.lock}else{for(const r of S.rivals){if((r.state==='fight'||r.wind>0)&&!r.gone&&r.w.root.visible){const d=d2(r.pos,P.pos);if(d<16&&d<ld){ld=d;lk=r}}}
    if(!lk)for(const d of S.dogs){if(d.state==='chase'&&d.act&&d.v.root.visible){const dd=d2(d.pos,P.pos);if(dd<8&&dd<ld){ld=dd;lk=d}}}
    if(!lk)for(const a of S.animals){if((a.state==='charge'||(a.angry>0&&a.s.atk))&&a.state!=='down'){const d=d2(a.pos,P.pos);if(d<14&&d<ld){ld=d;lk=a}}}}
  if(S.lockOff)lk=null;if(lk!==P.lock){P.lock=lk;P.duelSide=0}
  P.fx=(P.fx||0)-dt;if(P.fx<=0){P.fx=1.1;const cold=ENV.night>.5||P.zone==='montagnes';if(cold){const f=V(Math.sin(P.yaw),0,Math.cos(P.yaw)),hp=V(P.pos.x+f.x*1.25*P.size,P.pos.y+1.25*P.size,P.pos.z+f.z*1.25*P.size);burst(hp,0xdfe6f0,3,.8,.35,.9,-.3);if(P.lock){const L=P.lock,a=L.yaw||0,sz=L.k==='ours'?2.3:1.1;burst(V(L.pos.x+Math.sin(a)*sz,L.pos.y+sz*.9,L.pos.z+Math.cos(a)*sz),0xdfe6f0,3,.8,.4,.9,-.3)}}}
  // déplacement
  let ix=inp.mx,iz=inp.mz;const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
  const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw);let mx=fx*iz-fz*ix,mz=fz*iz+fx*ix;const mag=Math.hypot(mx,mz);
  if(P.mode==='sleep'&&P.alive&&(mag>.2||inp.act.size)){P.mode='normal';P.riseT=1;inp.act.clear();toast('Le loup se relève')}
  if(P.eatT>0&&mag>.3){P.eatT=0}
  if(P.howlT>0&&mag>.3){P.howlT=0}
  const crouch=inp.stealth&&!P.air;const sprint=inp.sprint&&mag>.2&&P.st>2&&!crouch;
  let tsp=crouch?s.walk*.75:sprint?s.sprint:(inp.walk||il<.55)?s.walk:s.run;if(P.food<=0)tsp*=.75;if(busy)tsp=0;
  if(!P.air&&P.dodgeT<=0){const k=mag>.05?7:10;P.vel.x=damp(P.vel.x,mx/Math.max(mag,1e-3)*Math.min(mag,1)*tsp,k,dt);P.vel.z=damp(P.vel.z,mz/Math.max(mag,1e-3)*Math.min(mag,1)*tsp,k,dt);let face=mag>.1?Math.atan2(mx,mz):null;if(P.lock&&!busy){const la=Math.atan2(P.lock.pos.x-P.pos.x,P.lock.pos.z-P.pos.z);if(face===null||!(sprint&&Math.cos(face-la)<-.2))face=la}if(face!==null&&!busy)P.yaw+=angDiff(P.yaw,face)*Math.min(1,dt*(sprint?6:10))}
  const spd=Math.hypot(P.vel.x,P.vel.z);
  // jauges
  if(sprint&&spd>9)P.st-=dt*20;else P.st=Math.min(s.maxSt,P.st+dt*(P.mode==='sleep'?30:crouch?16:spd<1?14:8));P.st=Math.max(0,P.st);
  P.food-=dt*(.14+(spd>9?.12:0))*(P.mode==='sleep'?.4:1);if(P.food<=0){P.food=0;P.hp-=dt*1.4;if(P.hp<=0&&P.alive){P.hp=0;P.alive=false;emit('death')}}
  else if(P.food>30)P.hp=Math.min(s.maxHp,P.hp+dt*(P.mode==='sleep'?(d2(P.pos,SITES.den.door)<9?10:4):.9));
  P.pw=Math.max(0,P.pw-dt*.15);
  // actions
  const A=inp.act;
  if(A.has('bite')&&P.lock&&!P.air&&!busy&&P.alive&&P.biteCd<=0){const L=P.lock,d=d2(L.pos,P.pos);if(d>3.3&&d<8&&P.st>=10){A.delete('bite');P.st-=10;P.biteCd=.5;P.air=true;P.pounce=true;P.vy=5.2;const dir=V(L.pos.x-P.pos.x,0,L.pos.z-P.pos.z).normalize();P.yaw=Math.atan2(dir.x,dir.z);P.vel.copy(dir.multiplyScalar((d-1.2)/.5));SND.growl();burst(V(P.pos.x,P.pos.y+.2,P.pos.z),P.zone==='montagnes'?0xeef2f8:0x6a5a48,10,4,.5,.5)}}
  if(A.has('bite')&&P.biteCd<=0&&!busy&&P.alive){P.biteCd=.42;P.biteT=.3;P.combo=P.comboT>0?P.combo+1:1;P.comboT=1.1;P.side=-P.side;P.st=Math.max(0,P.st-3);P.huntT=8;SND.bite();
    const f=V(Math.sin(P.yaw),0,Math.cos(P.yaw));if(!P.air)P.vel.addScaledVector(f,4);let dmg=s.bite;if(P.combo>=3){dmg*=P.skills.crocs>=4?2.6:1.7;P.combo=0;burst(V(P.pos.x+f.x*2,P.pos.y+.9,P.pos.z+f.z*2),0xffffff,6,4,.25,.3,0)}
    const t=targets(s.reach,.3)[0];if(strike(t,dmg)){P.pw=Math.min(100,P.pw+6);shake(.22)}}
  if(A.has('jump')&&!P.air&&!busy&&P.alive){const fast=spd>7.5;const cost=fast?14:7;if(P.st>=cost){P.st-=cost;P.air=true;P.pounce=fast;P.vy=fast?7.6:8.4;if(fast){const f=V(Math.sin(P.yaw),0,Math.cos(P.yaw));P.vel.copy(f.multiplyScalar(Math.max(s.sprint*(1+P.skills.chasse*.05),spd+5)));P.huntT=8}SND.growl&&fast&&SND.bite()}}
  if(A.has('dodge')&&!P.air&&P.alive&&P.mode!=='sleep'&&P.dodgeCd<=0){if(P.st<15)toast('Trop essoufflé pour esquiver');else{P.st-=15;P.dodgeCd=.55;P.dodgeT=.3;P.inv=Math.max(P.inv,.4);P.eatT=0;P.howlT=0;const d=mag>.2?V(mx/mag,0,mz/mag):V(-Math.sin(P.yaw),0,-Math.cos(P.yaw));P.vel.copy(d.multiplyScalar(17));burst(V(P.pos.x,P.pos.y+.2,P.pos.z),0x7a6a58,8,3,.5,.4)}}
  if(A.has('feroce')&&!busy&&P.alive){if(!s.feroce)toast('Attaque féroce : améliore tes Crocs au niveau 2 (tanière)');else if(P.pw<40)toast('Puissance insuffisante (40 requis)');else if(P.feroceT<=0){P.pw-=40;P.feroceT=.6;P.biteT=.6;P.huntT=8;SND.growl();SND.bite();shake(.8);const f=V(Math.sin(P.yaw),0,Math.cos(P.yaw));P.vel.copy(f.multiplyScalar(18));
    const ts=targets(s.reach+3,.2);ts.slice(0,2).forEach((t,i)=>{const o=t.o,low=t.kind==='rival'?o.hp<=o.max*.35:t.kind==='animal'?o.hp<=o.s.hp*.4:false;if(i===0&&low){strike(t,999);S.slowmo=.7;shake(1.2);toast('Mise à mort !','gold');emit('cine','mise')}else strike(t,s.bite*4,true)});for(const d of S.dogs)if(d.state==='chase'&&d2(d.pos,P.pos)<14){d.hes=3}toast('Attaque féroce !','gold')}}
  if(A.has('growl')&&P.growlCd<=0&&!busy&&P.alive){P.growlCd=6;P.growlT=1.6;SND.growl();shake(.2);for(const d of S.dogs)if(d.state==='chase'&&d2(d.pos,P.pos)<16){d.hes=1.5;if(d2(d.pos,P.pos)<6.5&&d.act==='idle'){d.poise=Math.max(0,d.poise-18);toast(`${d.C.name} est intimidé`)}}for(const a of S.animals)if(a.state==='graze'&&d2(a.pos,P.pos)<14){a.stag=1.2}for(const r of S.rivals)if(r.state==='fight'&&d2(r.pos,P.pos)<10&&r.k!=='ours')r.stag=.8;emit('growl')}
  if(A.has('howl')&&!P.air&&P.alive){if(P.howlCd>0)toast(`Encore ${Math.ceil(P.howlCd)} s avant de hurler`);else{P.howlCd=20;P.howlT=3.3;P.revealT=15+P.skills.hurlement*6;SND.howl(1+P.skills.hurlement*.2);emit('howl',{fullMoon:ENV.night>.5&&ENV.fullMoon});
    for(const p of S.pack){p.state='follow';p.tgt=null}if(P.skills.hurlement>=2)for(const d of S.dogs)if(d.state!=='kennel'&&d2(d.pos,P.pos)<28){d.state='flee';d.t=12}if(P.skills.hurlement>=4)for(const r of S.rivals)if(d2(r.pos,P.pos)<30)r.stag=2;
    if(ENV.night>.5&&ENV.fullMoon){P.pw=Math.min(100,P.pw+25);toast('Hurlement à la pleine lune : ta puissance grandit','gold')}else toast('Ton hurlement révèle les proies sur la carte')}}
  if(A.has('sleep')&&!P.air&&!busy&&P.alive){P.mode='sleep';P.vel.set(0,0,0);toast(d2(P.pos,SITES.den.door)<9?'Tu dors dans ta tanière, à l\'abri':'Tu t\'endors… reste caché, tu es vulnérable')}
  A.clear();
  if(P.lock&&spd>7){P.kick=(P.kick||0)-dt;if(P.kick<=0){P.kick=.12;burst(V(P.pos.x,P.pos.y+.15,P.pos.z),P.zone==='montagnes'?0xeef2f8:0x6a5a48,4,3,.35,.45)}}
  // physique
  P.pos.x+=P.vel.x*dt;P.pos.z+=P.vel.z*dt;pushOut(P.pos,.55*P.size);const gy=H(P.pos.x,P.pos.z);
  if(P.air){P.vy-=22*dt;P.pos.y+=P.vy*dt;if(P.pos.y<=gy){P.pos.y=gy;P.air=false;burst(V(P.pos.x,gy+.2,P.pos.z),0x7a6a58,6,3,.5,.5);if(P.pounce){P.pounce=false;const t=targets(2.6*P.size+P.skills.chasse*.3,-1)[0];if(t&&t.d<2.6*P.size+P.skills.chasse*.3){strike(t,s.bite*2.5,true);shake(.7);P.pw=Math.min(100,P.pw+10)}P.vel.multiplyScalar(.3)}}}
  else P.pos.y=damp(P.pos.y,gy,25,dt);
  // état
  P.inGrass=inTallGrass(P.pos.x,P.pos.z);P.zone=zoneAt(P.pos.x,P.pos.z);
  P.mode=P.mode==='sleep'?'sleep':P.dodgeT>0?'air':P.howlT>0?'howl':P.eatT>0?'eat':P.feroceT>0||P.biteT>0?'bite':P.air?(P.pounce?'pounce':'air'):P.growlT>0?'growl':crouch?'crouch':'normal';
  let v=1;if(P.mode==='crouch')v*=.5*(1-P.skills.discretion*.08);if(P.inGrass)v*=P.mode==='crouch'||P.skills.discretion>=3?.18:.65;v*=1-ENV.night*.35;v*=1-ENV.fog*.35-ENV.rain*.15;if(P.mode==='sleep')v*=.6;if(spd>12)v*=1.3;if(P.mode==='howl')v*=2.5;P.vis=v;
  // visuel
  W.root.position.copy(P.pos);W.root.rotation.y=P.yaw;W.root.scale.setScalar(P.size);animWolf(W,dt,P.mode==='normal'||P.mode==='crouch'?spd:spd*.3,{mode:P.mode,side:P.side,stagger:P.stagT>0,hit:(P.hitT-=dt)>0,tired:P.st<30,snarl:S.alarm.ferme>0||S.rivals.some(r=>r.state==='fight')});
  if(W.eyeGlow)W.eyeGlow.forEach(g=>g.material.opacity=.2+ENV.night*.5);
  return spd}

export function updateCamera(dt,spd){const P=S.P;if(camT.distanceTo(P.pos)>25){camT.copy(P.pos);camT.y+=1.4*P.size}camT.x=damp(camT.x,P.pos.x,12,dt);camT.z=damp(camT.z,P.pos.z,12,dt);camT.y=damp(camT.y,P.pos.y+1.4*P.size,8,dt);
  if(spd>2&&S.time-lastDrag>1.5&&!P.air)camYaw+=angDiff(camYaw,P.yaw+Math.PI)*Math.min(1,dt*1.1);
  camRecoil=Math.max(0,camRecoil-dt*3);let dist=(camDist+camRecoil)*Math.sqrt(P.size)*(P.mode==='sleep'?.8:1);for(let t=.12;t<=1.001;t+=.08){const px=camT.x+Math.sin(camYaw)*Math.cos(camPitch)*dist*t,pz=camT.z+Math.cos(camYaw)*Math.cos(camPitch)*dist*t,py=camT.y+Math.sin(camPitch)*dist*t;if(H(px,pz)+.6>py){dist*=Math.max(.35,t-.1);break}}const cx=camT.x+Math.sin(camYaw)*Math.cos(camPitch)*dist,cz=camT.z+Math.cos(camYaw)*Math.cos(camPitch)*dist;let cy=camT.y+Math.sin(camPitch)*dist;cy=Math.max(cy,H(cx,cz)+.7);
  const L=P.lock;duelK=damp(duelK,L&&P.alive?1:0,2.6,dt);const look=V(camT.x,camT.y+.3,camT.z),pos=V(cx,cy,cz);
  if(duelK>.01&&L){const mx=(P.pos.x+L.pos.x)/2,mz=(P.pos.z+L.pos.z)/2,dx=L.pos.x-P.pos.x,dz=L.pos.z-P.pos.z,d=Math.hypot(dx,dz)||1,px=-dz/d,pz=dx/d;
    if(!P.duelSide)P.duelSide=((cx-mx)*px+(cz-mz)*pz)>=0?1:-1;const big=L.k==='ours'?1.5:1,dist=clamp(d*1.0+4.2*big,5.5,11)*Math.sqrt(P.size),bx=mx+px*P.duelSide*dist-dx/d*1.2,bz=mz+pz*P.duelSide*dist-dz/d*1.2;
    duelPos.set(bx,Math.max(H(bx,bz)+1.1,(P.pos.y+L.pos.y)/2+1.6*big),bz);duelLook.set(mx,(P.pos.y+L.pos.y)/2+1.05*big,mz);pos.lerp(duelPos,duelK);look.lerp(duelLook,duelK);
    if(duelK>.5)camYaw=Math.atan2(pos.x-duelLook.x,pos.z-duelLook.z)}
  const tf=58+clamp((spd-9)/7,0,1)*9-duelK*2+camRecoil*2;fov=damp(fov,tf,4,dt);if(Math.abs(S.camera.fov-fov)>.05){S.camera.fov=fov;S.camera.updateProjectionMatrix()}
  S.camera.position.copy(pos).add(shakeOffset());S.camera.lookAt(look);FADE_TGT.value.copy(look);FADE_R.value=2.8+duelK*3.2}
export const getCamYaw=()=>camYaw;
