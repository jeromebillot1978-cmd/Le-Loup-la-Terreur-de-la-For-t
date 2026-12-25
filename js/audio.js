// Son du jeu : cordes pincées (Karplus-Strong), clochettes FM, bruits filtrés et une petite musique folk composée note par note.
export const OPT={music:true,sound:true,hold:false};
let G_chase=false;export function setChase(v){G_chase=!!v}
/* ====================== Audio ====================== */
const A={ctx:null};
function audioInit(){
 if(A.ctx){if(A.ctx.state==='suspended')A.ctx.resume();return}
 try{const C=new(window.AudioContext||window.webkitAudioContext)();A.ctx=C;
  A.comp=C.createDynamicsCompressor();A.comp.threshold.value=-16;A.comp.ratio.value=4;A.comp.connect(C.destination);
  A.master=C.createGain();A.master.gain.value=.9;A.master.connect(A.comp);
  A.mus=C.createGain();A.mus.gain.value=OPT.music?.3:0;A.mus.connect(A.master);
  A.fx=C.createGain();A.fx.gain.value=OPT.sound?.85:0;A.fx.connect(A.master);
  const len=C.sampleRate*1.8|0,ir=C.createBuffer(2,len,C.sampleRate);
  for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.8)}
  A.rev=C.createConvolver();A.rev.buffer=ir;A.revM=C.createGain();A.revM.gain.value=.22;A.revF=C.createGain();A.revF.gain.value=OPT.sound?.18:0;
  A.revM.connect(A.rev);A.revF.connect(A.rev);A.rev.connect(A.master);A.mus.connect(A.revM);A.fx.connect(A.revF);
  const nb=C.createBuffer(1,C.sampleRate,C.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;A.noise=nb;
  A.ks={};startMusic();
 }catch(e){A.ctx=null}
}
function applyVolumes(){if(!A.ctx)return;A.mus.gain.value=OPT.music?.3:0;A.fx.gain.value=OPT.sound?.85:0;A.revF.gain.value=OPT.sound?.18:0}
const now=()=>A.ctx.currentTime, mf=m=>440*Math.pow(2,(m-69)/12);
function ksBuf(m){if(A.ks[m])return A.ks[m];const C=A.ctx,sr=C.sampleRate,f=mf(m),P=Math.max(2,Math.round(sr/f)),len=sr*1.5|0,b=C.createBuffer(1,len,sr),d=b.getChannelData(0);
 for(let i=0;i<P;i++)d[i]=Math.random()*2-1;for(let k=0;k<2;k++)for(let i=1;i<P;i++)d[i]=(d[i]+d[i-1])*.5;
 const damp=m>84?.990:m>72?.994:.997;d[P]=d[0]*damp;for(let i=P+1;i<len;i++)d[i]=damp*.5*(d[i-P]+d[i-P-1]);A.ks[m]=b;return b}
function pluck(m,t,vol,bus,cut){const C=A.ctx,s=C.createBufferSource();s.buffer=ksBuf(m);const lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=cut||3800;const g=C.createGain();g.gain.value=vol;s.connect(lp).connect(g).connect(bus||A.fx);s.start(t);s.stop(t+1.5)}
function bell(f,t,vol){const C=A.ctx,c=C.createOscillator(),m=C.createOscillator(),mg=C.createGain(),g=C.createGain();c.frequency.value=f;m.frequency.value=f*3.5;mg.gain.setValueAtTime(f*2.2,t);mg.gain.exponentialRampToValueAtTime(f*.05,t+.5);m.connect(mg).connect(c.frequency);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+.8);c.connect(g).connect(A.fx);c.start(t);m.start(t);c.stop(t+.85);m.stop(t+.85)}
function noise(t,dur,type,f0,f1,q,vol,bus,att){const C=A.ctx,s=C.createBufferSource();s.buffer=A.noise;s.loop=true;const f=C.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);
 const g=C.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+(att||.008));g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f).connect(g).connect(bus||A.fx);s.start(t,Math.random()*.5);s.stop(t+dur+.02)}
function osc(type,f0,f1,t,dur,vol,bus,cut){const C=A.ctx,o=C.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=C.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 let n=o;if(cut){const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;o.connect(f);n=f}n.connect(g).connect(bus||A.fx);o.start(t);o.stop(t+dur+.02)}
const SFX={
 pick(){if(!A.ctx)return;const t=now();pluck(84,t,.45);pluck(91,t+.07,.4)},
 coin(){if(!A.ctx)return;const t=now();bell(1568,t,.16);bell(2093,t+.08,.13)},
 deposit(){if(!A.ctx)return;const t=now();[72,76,79,84].forEach((m,i)=>pluck(m,t+i*.075,.42));bell(2093,t+.32,.14);bell(2637,t+.4,.1)},
 water(){if(!A.ctx)return;const t=now();noise(t,.55,'bandpass',2600,500,2.5,.5);for(let i=0;i<5;i++)osc('sine',500+Math.random()*300,1100+Math.random()*500,t+.08+i*.07,.07,.12)},
 plant(){if(!A.ctx)return;const t=now();noise(t,.16,'lowpass',700,160,1,.55);pluck(60,t+.03,.3)},
 harvest(){if(!A.ctx)return;const t=now();noise(t,.25,'highpass',1500,5000,.7,.2);[67,72,76,79].forEach((m,i)=>pluck(m,t+.04+i*.035,.35))},
 cook(){if(!A.ctx)return;const t=now();for(let i=0;i<6;i++)noise(t+i*.08,.12,'bandpass',4500,3500,1.2,.18);bell(1046,t+.5,.15);bell(1568,t+.62,.12);[72,79,84].forEach((m,i)=>pluck(m,t+.5+i*.06,.3))},
 woof(t){osc('sawtooth',210,120,t,.16,.28,A.fx,900);noise(t,.12,'bandpass',800,500,2,.35)},
 bark(){if(!A.ctx)return;const t=now();this.woof(t);this.woof(t+.2)},
 caught(){if(!A.ctx)return;const t=now();this.woof(t);[76,72,67,64,60].forEach((m,i)=>pluck(m,t+.18+i*.09,.38))},
 level(){if(!A.ctx)return;const t=now();[60,64,67,72,76,79,84].forEach((m,i)=>pluck(m,t+i*.06,.38));bell(2093,t+.45,.15);bell(2637,t+.55,.12)},
 click(){if(!A.ctx)return;const t=now();osc('sine',1700,900,t,.05,.16);noise(t,.03,'bandpass',3200,2500,3,.12)},
 step(){if(!A.ctx)return;noise(now(),.06,'lowpass',500,200,1,.06)},
 dash(){if(!A.ctx)return;noise(now(),.32,'bandpass',500,3200,1.5,.35)},
 alert(){if(!A.ctx)return;const t=now();pluck(88,t,.3);pluck(93,t+.06,.3)},
 no(){if(!A.ctx)return;const t=now();pluck(50,t,.4);pluck(49,t+.1,.35)},
 win(){if(!A.ctx)return;const t=now();[72,76,79,84,79,84,88,91].forEach((m,i)=>pluck(m,t+i*.11,.4));[0,.4,.8].forEach(d=>bell(2093,t+d,.12))}
};
/* --- music: a little folk tune composed for the game --- */
const CH=[[60,64,67],[55,59,62],[57,60,64],[53,57,60],[60,64,67],[53,57,60],[55,59,62],[60,64,67]];
const MEL=[72,0,76,79,76,0,74,72, 74,0,71,74,79,0,77,74, 76,0,72,76,81,0,79,76, 77,76,74,72,74,0,0,0, 72,0,76,79,84,0,83,81, 81,0,77,81,79,0,77,76, 74,76,77,79,77,76,74,71, 72,0,0,0,67,0,72,0];
const MEL2=[79,0,0,76,77,0,79,0, 74,0,0,71,72,0,74,0, 76,0,0,72,74,0,76,0, 77,0,76,74,72,0,0,0, 79,0,0,84,83,0,79,0, 77,0,0,81,79,0,77,0, 76,0,74,0,77,0,74,71, 72,0,0,0,0,0,0,0];
const STEP=60/104/2;let mStep=0,mNext=0;
function startMusic(){mNext=A.ctx.currentTime+.15;setInterval(()=>{const C=A.ctx;if(!C||C.state!=='running')return;if(mNext<C.currentTime)mNext=C.currentTime+.05;while(mNext<C.currentTime+.3){playStep(mStep,mNext);mNext+=STEP;mStep++}},40)}
function pad(ch,t,dur){const C=A.ctx;const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=1000;const g=C.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05,t+.35);g.gain.setValueAtTime(.05,t+dur-.3);g.gain.linearRampToValueAtTime(.0001,t+dur+.2);f.connect(g).connect(A.mus);
 for(const m of ch)for(const det of[-7,7]){const o=C.createOscillator();o.type='sawtooth';o.frequency.value=mf(m);o.detune.value=det;o.connect(f);o.start(t);o.stop(t+dur+.25)}}
function bass(m,t){osc('triangle',mf(m),mf(m)*.995,t,.5,.32,A.mus,900);osc('sine',mf(m),mf(m),t,.4,.18,A.mus)}
function playStep(s,t){
 const bar=((s/8)|0)%8,pos=s%8,loop=(s/64)|0,ch=CH[bar],ph=loop%4;
 if(pos===0){pad(ch,t,STEP*8);bass(ch[0]-24,t)}
 if(pos===4)bass((bar%2?ch[2]:ch[1])-24,t);
 if(pos===6&&bar%2)bass(ch[0]-24,t);
 const mel=ph===1?MEL2:MEL;const n=mel[bar*8+pos];
 if(ph!==2&&n)pluck(n,t,.36,A.mus,4200);
 if(ph>=1)pluck(ch[(pos*2)%3]+12,t,ph===2?.22:.11,A.mus,2600);
 if(ph===3&&n)pluck(n+12,t+.02,.1,A.mus,5000);
 if(pos%2)noise(t,.05,'highpass',7000,9000,.7,.08,A.mus);
 if(pos===0||pos===4)osc('sine',130,48,t,.16,.3,A.mus);
 if(G_chase){pluck(ch[0]-12+(pos%2?7:0),t,.28,A.mus,1800);noise(t+STEP/2,.04,'highpass',6000,8000,.7,.07,A.mus);if(pos===2||pos===6)noise(t,.1,'bandpass',1800,1200,1.5,.18,A.mus)}
}

export function audioUnlock(){audioInit()}
export function setAudio(o){Object.assign(OPT,o);applyVolumes()}
export function audioSuspend(){if(A.ctx&&A.ctx.state==='running')A.ctx.suspend()}
export function audioResume(){if(A.ctx&&A.ctx.state==='suspended')A.ctx.resume()}
export {SFX};
