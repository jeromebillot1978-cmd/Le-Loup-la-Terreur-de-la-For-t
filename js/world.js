// Monde : terrain texturé, 5 zones reliées par des chemins, végétation, bâtiments, ciel, jour/nuit, météo.
import {THREE,S,R,rnd,clamp,lerp,V,fbm,ridge,smooth,hash2,emit,MOBILE} from './core.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- textures ---------- */
const TL=new THREE.TextureLoader(),TEXC={};
export function T(name,rep=1){const k=name+'@'+rep;if(TEXC[k])return TEXC[k];const t=TL.load('tex/'+name+'.jpg');t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=4;return TEXC[k]=t}

/* ---------- géographie ---------- */
export const WR=318;
export const SITES={
  den:{x:-82,z:-28,ang:1.1},
  farm:{x:112,z:30},henhouse:{x:132,z:6,ang:-.6},pond:{x:86,z:58,r:9},goatPen:{x:80,z:4,r:10},paddock:{x:150,z:64,r:17},
  pastA:{x:38,z:168,r:34},pastB:{x:-72,z:152,r:30},fold:{x:-18,z:192,ang:Math.PI},
  ranch:{x:186,z:-112,r:46},ranchB:{x:240,z:-88},
  rivalDen:{x:-52,z:-252,ang:.2},bearCave:{x:96,z:-262,ang:-.3},
};
export const ZONES={foret:'La forêt sombre',ferme:'La ferme',paturages:'Les pâturages',elevage:'Le grand élevage',montagnes:'Les montagnes'};
export function zoneAt(x,z){if(z<-178)return'montagnes';if(Math.hypot(x-186,z+110)<88)return'elevage';if(Math.hypot(x-110,z-32)<78)return'ferme';if(z>112)return'paturages';return'foret'}
const FLATS=[[112,30,64,1],[-82,-28,13,1],[38,168,40,.7],[-72,152,35,.7],[-18,194,12,1],[188,-106,62,1],[-52,-252,14,1],[96,-262,12,1]].map(([x,z,r,k])=>({x,z,r,k,h:0}));
function rawH(x,z){let h=(fbm(x*.009+3,z*.009-7)-.5)*30+(fbm(x*.035,z*.035)-.5)*4;const m=smooth(-140,-225,z);if(m>0)h+=m*(24+ridge(x*.0085+9,z*.0085)*70);const d=Math.hypot(x,z);if(d>285)h+=(d-285)**2*.06;return h}
FLATS.forEach(f=>f.h=rawH(f.x,f.z));
export function H(x,z){let h=rawH(x,z);for(const f of FLATS){const d=Math.hypot(x-f.x,z-f.z);if(d<f.r+30){const k=d<f.r?1:1-(d-f.r)/30;h+=(f.h-h)*k*k*(3-2*k)*f.k}}return h}
const PATHS=[[SITES.den,SITES.farm],[SITES.farm,SITES.pastA],[SITES.pastA,SITES.pastB],[SITES.pastB,SITES.den],[SITES.farm,SITES.ranch],[SITES.den,{x:-40,z:-150}],[{x:-40,z:-150},SITES.rivalDen],[SITES.ranch,SITES.bearCave],[SITES.pastA,SITES.fold]];
function segD(px,pz,a,b){const vx=b.x-a.x,vz=b.z-a.z,t=clamp(((px-a.x)*vx+(pz-a.z)*vz)/(vx*vx+vz*vz),0,1);return Math.hypot(px-a.x-vx*t,pz-a.z-vz*t)}
export function pathDist(x,z){let m=1e9;for(const[a,b]of PATHS)m=Math.min(m,segD(x,z,a,b));return m}
export const FENCES=[{...SITES.goatPen,id:'goat',gate:.5},{...SITES.paddock,id:'paddock',gate:3.6},{...SITES.pastA,id:'pastA',gate:2.74},{...SITES.pastB,id:'pastB',gate:.64},{...SITES.ranch,r:46,id:'ranch',gate:.42}];
function blocked(x,z,pad){for(const k of['farm']){if(Math.hypot(x-SITES.farm.x,z-SITES.farm.z)<34+pad)return true}
for(const f of FENCES)if(Math.hypot(x-f.x,z-f.z)<f.r+pad)return true;
for(const k of['den','henhouse','fold','ranchB','rivalDen','bearCave'])if(Math.hypot(x-SITES[k].x,z-SITES[k].z)<12+pad*.6)return true;
if(Math.hypot(x-SITES.ranch.x-30,z-SITES.ranch.z-20)<30)return true;return pathDist(x,z)<3.5}

/* ---------- collisions ---------- */
const GRID=new Map(),CS=8;
export function addCol(x,z,r){const k=Math.floor(x/CS)+','+Math.floor(z/CS);if(!GRID.has(k))GRID.set(k,[]);GRID.get(k).push([x,z,r])}
export function pushOut(p,rad){const cx=Math.floor(p.x/CS),cz=Math.floor(p.z/CS);let hit=false;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=GRID.get((cx+i)+','+(cz+j));if(!a)continue;for(const c of a){const dx=p.x-c[0],dz=p.z-c[1],d=Math.hypot(dx,dz),m=c[2]+rad;if(d<m&&d>1e-4){p.x=c[0]+dx/d*m;p.z=c[1]+dz/d*m;hit=true}}}
const dc=Math.hypot(p.x,p.z);if(dc>WR){p.x*=WR/dc;p.z*=WR/dc}return hit}
function colBox(x,z,ry,w,d){const L=Math.max(w,d),r=Math.min(w,d)/2,n=Math.max(1,Math.round(L/(r*2)));const ax=w>=d?1:0;for(let i=0;i<n;i++){const t=(i+.5)/n-.5,lx=ax?t*w:0,lz=ax?0:t*d;addCol(x+lx*Math.cos(ry)+lz*Math.sin(ry),z-lx*Math.sin(ry)+lz*Math.cos(ry),r*1.05)}}

/* ---------- hautes herbes (cachettes) ---------- */
export const GRASS_PATCHES=[];
export function inTallGrass(x,z){for(const p of GRASS_PATCHES)if((x-p.x)**2+(z-p.z)**2<p.r*p.r)return true;return false}

/* ---------- aides géométrie ---------- */
export function vc(geo,hex,j=.06){const g=geo.index?geo.toNonIndexed():geo;const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){const r=1+(rnd()-.5)*j*2;a[i*3]=c.r*r;a[i*3+1]=c.g*r;a[i*3+2]=c.b*r}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
function uvBox(g,w,h,d,t=2.5){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++){const f=Math.floor(i/4);const[su,sv]=f<2?[d,h]:f<4?[w,d]:[w,h];uv.setXY(i,uv.getX(i)*su/t,uv.getY(i)*sv/t)}return g}
function uvScale(g,s){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*s,uv.getY(i)*s);return g}
function prism(w,h,d){const sh=new THREE.Shape();sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(0,h);sh.lineTo(-w/2,0);const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);g.deleteAttribute('normal');g.computeVertexNormals();return uvScale(g,1/2.4)}
const vcMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true});
export const FADE_TGT={value:new THREE.Vector3()},FADE_R={value:2.8};
function fadeNear(m,dist){m.onBeforeCompile=sh=>{sh.uniforms.uFade={value:dist};sh.uniforms.uTgt=FADE_TGT;sh.uniforms.uR=FADE_R;sh.vertexShader='varying vec3 vFW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvFW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvFW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
  sh.fragmentShader='uniform float uFade,uR;uniform vec3 uTgt;varying vec3 vFW;\n'+sh.fragmentShader.replace('void main() {','void main() {\nvec3 ab=uTgt-cameraPosition;float tt=clamp(dot(vFW-cameraPosition,ab)/max(dot(ab,ab),.001),0.,1.);if(distance(vFW,cameraPosition)<uFade||(tt<.94&&distance(vFW,cameraPosition+ab*tt)<uR))discard;')};m.customProgramCacheKey=()=>'fade'+dist;return m}
const foliageMat=fadeNear(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true}),5.5);
export {vcMat};
const BUCKET={wall:[],roof:[],wood:[],plain:[]};
function placer(x,z,ry){const y=H(x,z),m=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),ry),V(1,1,1));
return(b,g,lx,ly,lz,lry=0)=>{g=g.index?g.toNonIndexed():g;if(b==='plain'&&!g.attributes.color)vc(g,'#444');if(lry)g.rotateY(lry);g.translate(lx,ly,lz);g.applyMatrix4(m);if(b!=='plain'&&g.attributes.color)g.deleteAttribute('color');BUCKET[b].push(g)}}
export const WINDOWS=[];
function win(x,z,ry,lx,ly,lz,lry=0,w=1.1,h=1.1){const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),winMat);const y=H(x,z);const o=new THREE.Object3D();o.position.set(x,y,z);o.rotation.y=ry;o.add(p);p.position.set(lx,ly,lz);p.rotation.y=lry;S.scene.add(o)}
const winMat=new THREE.MeshStandardMaterial({color:0x2a1a08,emissive:0xffaa48,emissiveIntensity:1.2});

/* ---------- bâtiments ---------- */
function farmhouse(x,z,ry){const P=placer(x,z,ry);
P('wall',uvBox(new THREE.BoxGeometry(10,5,7),10,5,7),0,2.5,0);P('roof',prism(11.6,3.4,8.2),0,5,0,Math.PI/2*0);
P('wall',uvBox(new THREE.BoxGeometry(1,3,1),1,3,1),2.8,7,1.2);P('plain',vc(new THREE.BoxGeometry(1.4,2.4,.2),'#3a2616'),0,1.2,3.52);
for(const lx of[-3,3])win(x,z,ry,lx,2.7,3.52);for(const lx of[-3,0,3])win(x,z,ry,lx,2.7,-3.52,Math.PI);
P('wood',uvBox(new THREE.BoxGeometry(4,.2,2),4,.2,2),0,2.6,4.4);for(const lx of[-1.8,1.8])P('wood',uvBox(new THREE.BoxGeometry(.2,2.6,.2),.2,2.6,.2),lx,1.3,5.2);
colBox(x,z,ry,10.5,7.5)}
function barn(x,z,ry,w=9,d=12,h=6){const P=placer(x,z,ry);P('wood',uvBox(new THREE.BoxGeometry(w,h,d),w,h,d),0,h/2,0);const r=prism(w+1.2,h*.55,d+.8);r.rotateY(Math.PI/2);P('roof',r,0,h,0,Math.PI/2);
P('plain',vc(new THREE.BoxGeometry(3.4,4,.2),'#2a1a10'),0,2,d/2+.02,0);for(let i=0;i<3;i++)P('plain',vc(new THREE.CylinderGeometry(.8,.8,1.5,12),'#c9a64a',.1),w/2+1.6,.75,-d/3+i*1.8,0);colBox(x,z,ry,w+.5,d+.5)}
function henhouse(s){const P=placer(s.x,s.z,s.ang);for(const[lx,lz]of[[-1.3,-1],[1.3,-1],[-1.3,1],[1.3,1]])P('wood',uvBox(new THREE.BoxGeometry(.2,.8,.2),.2,.8,.2),lx,.4,lz);
P('wood',uvBox(new THREE.BoxGeometry(3,2,2.6),3,2,2.6),0,1.8,0);const r=prism(3.5,1.4,3);r.rotateY(Math.PI/2);P('roof',r,0,2.8,0,Math.PI/2);P('plain',vc(new THREE.BoxGeometry(.8,.9,.1),'#0c0806'),0,1.35,1.32);
const rp=new THREE.BoxGeometry(.7,.06,1.6);rp.rotateX(.55);P('wood',uvBox(rp,.7,.06,1.6),0,.45,2);s.door={x:s.x+Math.sin(s.ang)*2.8,z:s.z+Math.cos(s.ang)*2.8};colBox(s.x,s.z,s.ang,3,2.6)}
function sheepfold(s){const P=placer(s.x,s.z,s.ang);P('wall',uvBox(new THREE.BoxGeometry(14,3.4,6),14,3.4,6),0,1.7,0);const r=prism(7,2.4,15);P('roof',r,0,3.4,0,Math.PI/2);
P('plain',vc(new THREE.BoxGeometry(2.6,2.6,.2),'#0c0806'),0,1.3,3.02);s.door={x:s.x+Math.sin(s.ang)*4.5,z:s.z+Math.cos(s.ang)*4.5};colBox(s.x,s.z,s.ang,14,6);win(s.x,s.z,s.ang,4,2,3.02,0,.8,.6);win(s.x,s.z,s.ang,-4,2,3.02,0,.8,.6)}
function silo(x,z){const P=placer(x,z,0);P('plain',vc(new THREE.CylinderGeometry(2.4,2.4,10,16),'#8a8f94',.04),0,5,0);P('plain',vc(new THREE.ConeGeometry(2.6,2,16),'#6a6e72'),0,11,0);addCol(x,z,2.6)}
function doghouse(x,z,ry){const P=placer(x,z,ry);P('wood',uvBox(new THREE.BoxGeometry(1.4,1.1,1.6),1.4,1.1,1.6),0,.55,0);const r=prism(1.7,.8,1.8);r.rotateY(Math.PI/2);P('roof',r,0,1.1,0,Math.PI/2);P('plain',vc(new THREE.BoxGeometry(.6,.7,.05),'#080605'),0,.4,.82)}
const fenceSets=[];
function fence(f,gateAng=null){const segs=Math.round(f.r*2*Math.PI/3);for(let i=0;i<segs;i++){const a=i/segs*6.283,a2=(i+1)/segs*6.283;const x=f.x+Math.cos(a)*f.r,z=f.z+Math.sin(a)*f.r,x2=f.x+Math.cos(a2)*f.r,z2=f.z+Math.sin(a2)*f.r;fenceSets.push({x,z,x2,z2,gate:gateAng!==null&&Math.abs(((a+a2)/2-gateAng+Math.PI*3)%(Math.PI*2)-Math.PI)<.09})}}
function rockMound(x,z,ry,big=1,dark=false){const parts=[];for(let i=0;i<16;i++){const a=Math.PI*.17+i/15*Math.PI*1.66,r=R(4,5.5)*big,g=new THREE.IcosahedronGeometry(1,1);const s=R(1.6,3)*big;g.scale(s,s*R(.9,1.5),s);g.translate(Math.sin(a)*r,s*.6,Math.cos(a)*r-1);parts.push(g)}
for(let i=0;i<5;i++){const g=new THREE.IcosahedronGeometry(1,1);const s=R(2.4,3.2)*big;g.scale(s,s*.8,s);g.translate(R(-3,3)*big,(5+R(0,1.5))*big,R(-5,-1)*big);parts.push(g)}
const m=new THREE.Mesh(mergeGeometries(parts),rockMat);m.position.set(x,H(x,z),z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;S.scene.add(m);
const hole=new THREE.Mesh(new THREE.SphereGeometry(3.2*big,16,10,0,6.3,0,1.6),new THREE.MeshBasicMaterial({color:0x020203,side:THREE.BackSide}));hole.scale.set(1,.85,1.1);m.add(hole);
const mouth=new THREE.Mesh(new THREE.CircleGeometry(2.5*big,20,0,Math.PI),new THREE.MeshBasicMaterial({color:0x020203}));mouth.position.set(0,.05,2.1*big);m.add(mouth);
for(let i=0;i<10;i++){const a=Math.PI*.17+i/9*Math.PI*1.66;addCol(x+Math.sin(a+ry)*5*big,z+Math.cos(a+ry)*5*big-0,1.6*big)}return m}
let rockMat;

/* ---------- ciel ---------- */
const SKY_VS=`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`;
const SKY_FS=`uniform sampler2D tN,tS;uniform float uNight,uSun,uStorm,uFlash,uCloud;uniform vec3 uTop,uHor;varying vec3 vDir;
void main(){vec3 d=normalize(vDir);float u=atan(d.z,d.x)/6.2831853+.5;float v=asin(clamp(d.y,-1.,1.))/3.14159265+.5;vec2 tc=vec2(u,max(v,.505));
vec3 day=mix(uHor,uTop,pow(max(d.y,0.),.55));vec3 sun=texture2D(tS,tc).rgb*1.1;vec3 nig=texture2D(tN,tc).rgb*1.25;
vec3 c=mix(day,sun,uSun);c=mix(c,nig*(1.-uCloud*.55),uNight);float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l)*.5,uStorm);c+=uFlash*vec3(.75,.8,.95);
if(d.y<0.)c*=1.+d.y*2.;gl_FragColor=vec4(max(c,0.),1.);
#include <colorspace_fragment>
}`;
export const MOON_DIR=V(.566,.66,.493).normalize();
const SUN_HIGH=V(-.3,.9,.25).normalize(),SUN_LOW=V(.97,.18,0).normalize();

/* ---------- environnement (jour/nuit/météo) ---------- */
export const ENV={day:.40,nights:0,weather:'clair',rain:0,fog:0,storm:0,flash:0,label:'',night:0,fullMoon:true,wT:180,lT:8};
const WEATHERS=[['clair',4],['brouillard',2],['pluie',2],['orage',1]];
const WTARGET={clair:[0,0,0],brouillard:[0,1,0],pluie:[1,.3,0],orage:[1,.4,1]};
let sky,hemi,key,rain,rainPos,farmLight,ranchLight,grassMats=[];
const bell=(x,c,w)=>Math.max(0,1-Math.abs(x-c)/w);
export function nightAmt(d=ENV.day){if(d<.4)return 0;if(d<.48)return(d-.4)/.08;if(d<.94)return 1;return 1-(d-.94)/.06}
function sunAmt(d){return Math.max(bell(d,.44,.06),bell(d,.995,.06),bell(d,-.005,.06))}
export function phaseLabel(){const d=ENV.day;if(d>.94||d<.06)return'Lever du soleil';if(d<.4)return'Journée';if(d<.48)return'Coucher du soleil';return ENV.fullMoon?'Nuit de pleine lune':'Nuit noire'}
export const WEATHER_LABEL={clair:'Ciel clair',brouillard:'Brouillard',pluie:'Pluie',orage:'Orage'};

const cDay=new THREE.Color('#9fbbd8'),cDayH=new THREE.Color('#c9d6e0'),cSet=new THREE.Color('#c07a5a'),cNight=new THREE.Color('#131c30'),tmpC=new THREE.Color(),tmpV=V();
export function updateEnv(dt,focus){
  const prev=ENV.day;ENV.day=(ENV.day+dt/480)%1;if(prev<.47&&ENV.day>=.47){ENV.nights++;ENV.fullMoon=ENV.nights%2===1;emit('nightfall',ENV.fullMoon)}
  ENV.wT-=dt;if(ENV.wT<=0){let tot=WEATHERS.reduce((a,w)=>a+w[1],0),r=Math.random()*tot;for(const[w,p]of WEATHERS){r-=p;if(r<=0){if(w!==ENV.weather){ENV.weather=w;emit('weather',w)}break}}ENV.wT=150+Math.random()*130}
  const tg=WTARGET[ENV.weather];ENV.rain=lerp(ENV.rain,tg[0],dt*.25);ENV.fog=lerp(ENV.fog,tg[1],dt*.2);ENV.storm=lerp(ENV.storm,tg[2],dt*.25);
  if(ENV.storm>.5){ENV.lT-=dt;if(ENV.lT<=0){ENV.flash=1;ENV.lT=5+Math.random()*10;setTimeout(()=>emit('thunder'),600+Math.random()*1800)}}
  ENV.flash=Math.max(0,ENV.flash-dt*3.5);const fl=ENV.flash>0.2&&Math.random()<.5?ENV.flash:ENV.flash*.3;
  const n=nightAmt(),s=sunAmt(ENV.day)*(1-n*.6);ENV.night=n;
  const u=sky.material.uniforms;u.uNight.value=n;u.uSun.value=s;u.uStorm.value=Math.max(ENV.storm*.8,ENV.rain*.35,ENV.fog*.3);u.uFlash.value=fl;u.uCloud.value=ENV.fullMoon?0:1;
  sky.position.copy(S.camera.position);
  // couleur du brouillard ≈ horizon
  tmpC.copy(cDayH).lerp(cSet,s).lerp(cNight,n);const g=Math.max(ENV.storm*.8,ENV.fog*.4,ENV.rain*.3);const l=tmpC.r*.3+tmpC.g*.59+tmpC.b*.11;tmpC.lerp(new THREE.Color(l,l,l).multiplyScalar(.8),g);
  S.scene.fog.color.copy(tmpC);const far=S.Q.far*(1-n*.25)*(1-ENV.rain*.35)*(1-ENV.fog*.72);S.scene.fog.far=far;S.scene.fog.near=lerp(25,2,ENV.fog);
  // lumières
  const dir=tmpV.copy(SUN_HIGH).lerp(SUN_LOW,clamp(s*1.4,0,1));if(n>.5)dir.copy(MOON_DIR);dir.normalize();
  key.position.copy(focus).addScaledVector(dir,90);key.target.position.copy(focus);
  key.color.set(n>.5?'#b9c8ee':'#fff2dc').lerp(new THREE.Color('#ffb070'),n>.5?0:s);
  key.intensity=(n>.5?(ENV.fullMoon?2.1:1.0):lerp(2.7,1.6,s))*(1-ENV.storm*.55)*(1-ENV.fog*.3)+fl*2;
  hemi.color.copy(cDay).lerp(cSet,s*.5).lerp(new THREE.Color('#5068a0'),n);hemi.groundColor.set('#4a4a34').lerp(new THREE.Color('#1a2234'),n);hemi.intensity=lerp(1.05,ENV.fullMoon?1.35:1.0,n)*(1-ENV.storm*.3)+fl*1.5;
  winMat.emissiveIntensity=.2+n*1.6;if(farmLight){farmLight.intensity=n*16;ranchLight.intensity=n*16}
  for(const m of grassMats)if(m.userData.u)m.userData.u.uTime.value=S.time,m.userData.u.uWind.value=.6+ENV.rain*.8+ENV.storm*1.2;
  // pluie
  rain.visible=ENV.rain>.05;if(rain.visible){rain.material.opacity=ENV.rain*.55;const p=rainPos,c=S.camera.position;for(let i=0;i<p.count;i+=2){let x=p.getX(i),y=p.getY(i)-dt*28,z=p.getZ(i);if(y<c.y-14||Math.abs(x-c.x)>32||Math.abs(z-c.z)>32){x=c.x+(Math.random()-.5)*64;z=c.z+(Math.random()-.5)*64;y=c.y+10+Math.random()*16}p.setXYZ(i,x,y,z);p.setXYZ(i+1,x+.05,y+.9,z)}p.needsUpdate=true}
  ENV.label=phaseLabel();
}

/* ---------- construction ---------- */
export function buildWorld(){
  const scene=S.scene,Q=S.Q;
  scene.fog=new THREE.Fog(0x0b1220,20,Q.far);
  hemi=new THREE.HemisphereLight(0x3a4d78,0x0a0d14,1);scene.add(hemi);
  key=new THREE.DirectionalLight(0xbfd0ff,1.4);key.castShadow=Q.shadow;if(Q.shadow){key.shadow.mapSize.set(Q.map,Q.map);const sd=Q.shadowDist||30;Object.assign(key.shadow.camera,{left:-sd,right:sd,top:sd,bottom:-sd,near:1,far:220});key.shadow.bias=-.0006;key.shadow.normalBias=.04}
  scene.add(key,key.target);
  // ciel
  sky=new THREE.Mesh(new THREE.SphereGeometry(900,48,24),new THREE.ShaderMaterial({vertexShader:SKY_VS,fragmentShader:SKY_FS,side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{tN:{value:T('ciel_nuit')},tS:{value:T('ciel_couchant')},uNight:{value:1},uSun:{value:0},uStorm:{value:0},uFlash:{value:0},uCloud:{value:0},uTop:{value:new THREE.Color('#5d86b8')},uHor:{value:new THREE.Color('#c9d6e0')}}}));
  sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
  rockMat=fadeNear(new THREE.MeshStandardMaterial({map:T('roche',1),roughness:.95}),3.2);
  // terrain texturé (mélange herbe / sol forestier / chemin / roche / neige)
  const TS=660,TN=Q.res,tg=new THREE.PlaneGeometry(TS,TS,TN,TN);tg.rotateX(-Math.PI/2);
  const p=tg.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,H(p.getX(i),p.getZ(i)));tg.computeVertexNormals();
  const nm=tg.attributes.normal,W=new Float32Array(p.count*4),SN=new Float32Array(p.count);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),sl=1-nm.getY(i),zn=zoneAt(x,z);
    let g=1,f=0,d=0,r=0;if(zn==='foret'||zn==='montagnes'){f=.6+fbm(x*.05,z*.05)*.8;g=.5-f*.3}
    if(zn==='paturages')g=1.3;const pd=pathDist(x,z);d=smooth(4.5,1.2,pd)*1.6+(Math.hypot(x-SITES.farm.x,z-SITES.farm.z)<26?.7+fbm(x*.2,z*.2)*.5:0)+(Math.hypot(x-SITES.den.x,z-SITES.den.z)<14?1:0);
    r=smooth(.18,.42,sl)*3+(zn==='montagnes'?smooth(20,40,y)*1.2:0);let t=g+f+d+r;g/=t;f/=t;d/=t;r/=t;W.set([Math.max(g,0),f,d,r],i*4);SN[i]=smooth(46,60,y)*(1-smooth(.5,.75,sl))}
  tg.setAttribute('aW',new THREE.BufferAttribute(W,4));tg.setAttribute('aSnow',new THREE.BufferAttribute(SN,1));
  const gm=new THREE.MeshStandardMaterial({roughness:1,color:0xffffff});
  gm.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{tG:{value:T('herbe')},tF:{value:T('sol_foret')},tD:{value:T('chemin')},tR:{value:T('roche')},tS:{value:T('neige')}});
    sh.vertexShader='attribute vec4 aW;attribute float aSnow;varying vec4 vW;varying float vSnow;varying vec3 vWp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=aW;vSnow=aSnow;vWp=position;');
    sh.fragmentShader='uniform sampler2D tG,tF,tD,tR,tS;varying vec4 vW;varying float vSnow;varying vec3 vWp;\nvec3 tx(sampler2D t,vec2 p){return mix(texture2D(t,p*.16).rgb,texture2D(t,p*.037+.31).rgb,.4);}\n'+sh.fragmentShader.replace('#include <map_fragment>','vec2 q=vWp.xz;vec3 col=tx(tG,q)*vW.x+tx(tF,q)*vW.y+tx(tD,q)*vW.z+tx(tR,q*.7)*vW.w;col=mix(col,tx(tS,q),vSnow);diffuseColor.rgb*=col;')};
  const ground=new THREE.Mesh(tg,gm);ground.receiveShadow=true;scene.add(ground);
  // montagnes lointaines
  {const parts=[];for(let i=0;i<60;i++){const a=i/60*6.283+R(-.05,.05),r=R(430,560),h=R(90,220),g=new THREE.ConeGeometry(R(60,120),h,7,4);g.translate(0,h/2-20,0);const gg=g.toNonIndexed(),pp=gg.attributes.position,c=new Float32Array(pp.count*3),cc=new THREE.Color();for(let k=0;k<pp.count;k++){const t=(pp.getY(k)+20)/h;cc.set(t>.68?'#dfe6f0':t>.55?'#7a8496':'#1e2636');c.set([cc.r,cc.g,cc.b],k*3)}gg.setAttribute('color',new THREE.BufferAttribute(c,3));gg.rotateY(rnd()*6);gg.translate(Math.cos(a)*r,0,Math.sin(a)*r);parts.push(gg)}
   const m=new THREE.Mesh(mergeGeometries(parts),new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));scene.add(m)}
  // arbres
  const bark=fadeNear(new THREE.MeshStandardMaterial({map:T('bois_grange',1),color:0x6a5a4a,roughness:1}),3);
  const pineF=(()=>{const parts=[[2.4,3.6,2.2],[1.9,3.2,4],[1.4,2.8,5.6],[.85,2.2,7],[.4,1.4,8.2]].map(([r,h,y])=>{const g=new THREE.ConeGeometry(r,h,9,1);g.translate(0,y+h/2,0);return g.toNonIndexed()});const g=mergeGeometries(parts),pp=g.attributes.position,c=new Float32Array(pp.count*3),cc=new THREE.Color();for(let i=0;i<pp.count;i++){const t=pp.getY(i)/10;cc.set('#10201a').lerp(new THREE.Color('#2a4733'),t+rnd()*.15);c.set([cc.r,cc.g,cc.b],i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g})();
  const oakF=(()=>{const parts=[];for(let i=0;i<9;i++){const g=new THREE.IcosahedronGeometry(R(1.6,2.4),1);g.translate(R(-2.2,2.2),R(4.5,7.5),R(-2.2,2.2));parts.push(g)}const g=mergeGeometries(parts),pp=g.attributes.position,c=new Float32Array(pp.count*3),cc=new THREE.Color();for(let i=0;i<pp.count;i++){cc.set('#2a4a1e').lerp(new THREE.Color('#5a7a2e'),(pp.getY(i)-3)/6+rnd()*.2);c.set([cc.r,cc.g,cc.b],i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g})();
  const trunkG=new THREE.CylinderGeometry(.18,.34,3,7);trunkG.translate(0,1.5,0);
  const NP=Math.round(2600*Q.trees),NO=Math.round(260*Q.trees);
  const tP=new THREE.InstancedMesh(trunkG,bark,NP+NO),fP=new THREE.InstancedMesh(pineF,foliageMat,NP),fO=new THREE.InstancedMesh(oakF,foliageMat,NO);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=V(),ps=V(),col=new THREE.Color();let np=0,no=0,nt=0;
  for(let t=0;t<(NP+NO)*5&&(np<NP||no<NO);t++){const a=rnd()*6.283,r=Math.sqrt(rnd())*WR,x=Math.cos(a)*r,z=Math.sin(a)*r,zn=zoneAt(x,z),y=H(x,z);
    let dens=zn==='foret'?.95:zn==='montagnes'?(y<44?.4:0):zn==='paturages'?.1:.06;if(zn==='foret'&&fbm(x*.02+11,z*.02)<.36)dens*=.25;if(rnd()>dens||blocked(x,z,8))continue;
    const oak=zn!=='foret'&&zn!=='montagnes'?rnd()<.75:rnd()<.04;if(oak&&no>=NO||!oak&&np>=NP)continue;
    const s=oak?R(.75,1.25):zn==='foret'?R(1.1,2.1):R(.8,1.4);ps.set(x,y-.2,z);q.setFromAxisAngle(V(0,1,0),rnd()*6.28);sc.set(s,s*R(.9,1.2),s);m4.compose(ps,q,sc);
    tP.setMatrixAt(nt++,m4);if(oak){fO.setMatrixAt(no,m4);col.setHSL(R(.22,.3),R(.3,.5),R(.7,1));fO.setColorAt(no++,col)}else{fP.setMatrixAt(np,m4);col.setHSL(R(.38,.46),R(.1,.3),R(.7,1.05));fP.setColorAt(np++,col)}addCol(x,z,.42*s)}
  tP.count=nt;fP.count=np;fO.count=no;for(const m of[tP,fP,fO]){m.castShadow=Q.shadow&&!MOBILE;m.receiveShadow=true;scene.add(m)}
  // rochers
  {const N=320,M=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),rockMat,N);let n=0;for(let t=0;t<N*5&&n<N;t++){const a=rnd()*6.283,r=Math.sqrt(rnd())*WR,x=Math.cos(a)*r,z=Math.sin(a)*r;if(blocked(x,z,5))continue;const zn=zoneAt(x,z),s=(zn==='montagnes'?R(1,5):rnd()<.15?R(1.8,3.6):R(.4,1.3));q.setFromEuler(new THREE.Euler(R(-.3,.3),rnd()*6,R(-.3,.3)));m4.compose(V(x,H(x,z)-s*.3,z),q,V(s,s*R(.6,1),s));M.setMatrixAt(n++,m4);if(s>1)addCol(x,z,s*.85)}M.count=n;M.castShadow=Q.shadow;M.receiveShadow=true;scene.add(M)}
  // herbe courte + hautes herbes (cachettes), ondulant au vent
  const windMat=hex=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide});m.onBeforeCompile=sh=>{sh.uniforms.uTime={value:0};sh.uniforms.uWind={value:1};m.userData.u=sh.uniforms;sh.vertexShader='uniform float uTime,uWind;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 ip=instanceMatrix[3];transformed.x+=sin(uTime*1.7+ip.x*.35+ip.z*.2)*.12*uWind*position.y;transformed.z+=cos(uTime*1.3+ip.z*.3)*.08*uWind*position.y;')};grassMats.push(m);return m};
  const blade=(h,w)=>{const g=new THREE.PlaneGeometry(w,h,1,2);g.translate(0,h/2,0);const p2=g.attributes.position;for(let i=0;i<p2.count;i++)if(p2.getY(i)>h*.9)p2.setX(i,0);return vc(g,'#ffffff',0)};
  {const tries=[[SITES.pastA,16],[SITES.pastB,14],[SITES.farm,10],[SITES.ranch,8],[SITES.den,6]];for(const[s,n]of tries)for(let i=0;i<n;i++){const a=rnd()*6.28,r=R(s.r?s.r+8:22,s.r?s.r+40:70),x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r;if(!blocked(x,z,2)&&Math.hypot(x,z)<WR-20)GRASS_PATCHES.push({x,z,r:R(4,8)})}
   for(let i=0;i<18;i++){const a=rnd()*6.28,r=R(40,200),x=Math.cos(a)*r-20,z=Math.sin(a)*r*.6;if(zoneAt(x,z)==='foret'&&!blocked(x,z,2))GRASS_PATCHES.push({x,z,r:R(4,7)})}
   let tot=0;GRASS_PATCHES.forEach(p=>tot+=Math.round(p.r*p.r*7*Q.grass));const M=new THREE.InstancedMesh(blade(1.3,.18),windMat(),tot);let n=0;
   for(const pt of GRASS_PATCHES){const c=Math.round(pt.r*pt.r*7*Q.grass);for(let i=0;i<c;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*pt.r,x=pt.x+Math.cos(a)*r,z=pt.z+Math.sin(a)*r,s=R(.7,1.3);q.setFromEuler(new THREE.Euler(R(-.2,.2),rnd()*6.28,R(-.2,.2)));m4.compose(V(x,H(x,z)-.05,z),q,V(s,s*R(.8,1.2),s));M.setMatrixAt(n,m4);col.setHSL(R(.12,.22),R(.35,.55),R(.3,.5));M.setColorAt(n++,col)}}
   M.count=n;scene.add(M)}
  {const N=Math.round(16000*Q.grass),M=new THREE.InstancedMesh(blade(.5,.12),windMat(),N);let n=0;for(let t=0;t<N*2&&n<N;t++){const a=rnd()*6.28,r=Math.sqrt(rnd())*WR*.92,x=Math.cos(a)*r,z=Math.sin(a)*r,y=H(x,z);if(y>44||pathDist(x,z)<2)continue;const s=R(.6,1.4);q.setFromEuler(new THREE.Euler(R(-.3,.3),rnd()*6,R(-.3,.3)));m4.compose(V(x,y-.03,z),q,V(s,s,s));M.setMatrixAt(n,m4);const zn=zoneAt(x,z);col.setHSL(zn==='foret'?R(.14,.24):R(.18,.28),R(.3,.5),zn==='foret'?R(.15,.3):R(.25,.42));M.setColorAt(n++,col)}M.count=n;scene.add(M)}
  {const N=Math.round(1400*Q.grass),M=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07,0),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8}),N);let n=0;for(let t=0;t<N*4&&n<N;t++){const s=[SITES.pastA,SITES.pastB,SITES.farm][t%3],a=rnd()*6.28,r=Math.sqrt(rnd())*60,x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r;m4.compose(V(x,H(x,z)+.18,z),q.identity(),V(1,1,1));M.setMatrixAt(n,m4);col.set(rnd()<.8?'#f4f1e6':'#f2d24a');M.setColorAt(n++,col)}M.count=n;scene.add(M)}
  // ferme
  const F=SITES.farm;farmhouse(F.x,F.z,-.3);barn(F.x+20,F.z+16,-.3);barn(F.x-16,F.z+20,.4,7,9,5);henhouse(SITES.henhouse);doghouse(F.x+6,F.z-10,-.3);
  {const P=placer(F.x-4,F.z-14,0);P('plain',vc(new THREE.CylinderGeometry(1,1,1,14),'#6b6b66'),0,.5,0);P('wood',uvBox(new THREE.BoxGeometry(.2,2.4,.2),.2,2.4,.2),-1,1.2,0);P('wood',uvBox(new THREE.BoxGeometry(.2,2.4,.2),.2,2.4,.2),1,1.2,0);P('wood',uvBox(new THREE.BoxGeometry(2.4,.2,.2),2.4,.2,.2),0,2.4,0);addCol(F.x-4,F.z-14,1.2)}
  fence(FENCES[0],FENCES[0].gate);fence(FENCES[1],FENCES[1].gate);fence({x:SITES.henhouse.x,z:SITES.henhouse.z,r:7},null);
  // mare
  {const s=SITES.pond,w=new THREE.Mesh(new THREE.CircleGeometry(s.r,32),new THREE.MeshStandardMaterial({color:0x1d2f3a,roughness:.08,metalness:.6}));w.rotation.x=-Math.PI/2;w.position.set(s.x,H(s.x,s.z)+.08,s.z);scene.add(w);const P=placer(s.x,s.z,0);for(let i=0;i<40;i++){const a=rnd()*6.28,r=s.r+R(-.5,1),g=new THREE.ConeGeometry(.05,R(.8,1.6),3);P('plain',vc(g,'#4a5a2a'),Math.cos(a)*r,.5,Math.sin(a)*r)}}
  // pâturages + bergerie
  fence(FENCES[2],FENCES[2].gate);fence(FENCES[3],FENCES[3].gate);sheepfold(SITES.fold);
  // grand élevage
  const RB=SITES.ranchB;fence(FENCES[4],FENCES[4].gate);barn(RB.x,RB.z,.6,12,18,7.5);barn(RB.x-10,RB.z+24,.6,10,14,6.5);silo(RB.x+12,RB.z-14);silo(RB.x+17,RB.z-8);doghouse(RB.x-14,RB.z-4,.6);
  {const P=placer(SITES.ranch.x,SITES.ranch.z+10,0);P('wood',uvBox(new THREE.BoxGeometry(6,.8,1.2),6,.8,1.2),0,.4,0)}
  // tanière + grottes des montagnes
  S.denRock=rockMound(SITES.den.x,SITES.den.z,SITES.den.ang,1);rockMound(SITES.rivalDen.x,SITES.rivalDen.z,SITES.rivalDen.ang,1.2);rockMound(SITES.bearCave.x,SITES.bearCave.z,SITES.bearCave.ang,1.5);
  SITES.den.door={x:SITES.den.x+Math.sin(SITES.den.ang)*7,z:SITES.den.z+Math.cos(SITES.den.ang)*7};
  // clôtures (instanciées, bois)
  {const woodMat=new THREE.MeshStandardMaterial({map:T('bois_grange',1),roughness:1});const post=uvBox(new THREE.BoxGeometry(.2,1.4,.2),.2,1.4,.2,1.4);post.translate(0,.7,0);const rail=uvBox(new THREE.BoxGeometry(.09,.16,1),.09,.16,1,1.4);
   const PM=new THREE.InstancedMesh(post,woodMat,fenceSets.length),RM=new THREE.InstancedMesh(rail,woodMat,fenceSets.length*2);let k=0;
   fenceSets.forEach((f,i)=>{m4.compose(V(f.x,H(f.x,f.z),f.z),q.identity(),V(1,1,1));PM.setMatrixAt(i,m4);if(f.gate)return;const mx=(f.x+f.x2)/2,mz=(f.z+f.z2)/2,len=Math.hypot(f.x2-f.x,f.z2-f.z),yy=H(mx,mz);q.setFromAxisAngle(V(0,1,0),Math.atan2(f.x2-f.x,f.z2-f.z));for(const hh of[.55,1.1]){m4.compose(V(mx,yy+hh,mz),q,V(1,1,len));RM.setMatrixAt(k++,m4)}});
   RM.count=k;PM.castShadow=RM.castShadow=Q.shadow&&!MOBILE;scene.add(PM,RM)}
  // fusion des bâtiments par matériau
  const mats={wall:new THREE.MeshStandardMaterial({map:T('mur_pierre'),roughness:.95}),roof:new THREE.MeshStandardMaterial({map:T('tuiles'),roughness:.9}),wood:new THREE.MeshStandardMaterial({map:T('bois_grange'),roughness:.95}),plain:vcMat};
  for(const k in BUCKET){if(!BUCKET[k].length)continue;const m=new THREE.Mesh(mergeGeometries(BUCKET[k]),mats[k]);m.castShadow=Q.shadow;m.receiveShadow=true;scene.add(m)}
  farmLight=new THREE.PointLight(0xffa850,0,40,1.6);farmLight.position.set(F.x,H(F.x,F.z)+3,F.z+5);ranchLight=new THREE.PointLight(0xffa850,0,40,1.6);ranchLight.position.set(RB.x,H(RB.x,RB.z)+4,RB.z+10);scene.add(farmLight,ranchLight);
  // pluie
  const N=MOBILE?700:1600,rg=new THREE.BufferGeometry();rainPos=new THREE.BufferAttribute(new Float32Array(N*6),3);rg.setAttribute('position',rainPos);rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xa8b8d0,transparent:true,opacity:.5,fog:false}));rain.frustumCulled=false;scene.add(rain);
}
