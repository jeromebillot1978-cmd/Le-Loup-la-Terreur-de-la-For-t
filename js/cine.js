// Cinématiques vidéo : chaque vidéo listée dans cine/liste.json se joue au moment fort correspondant.
import {S,on} from './core.js';
const $=id=>document.getElementById(id);
export const CINE={
  intro:{txt:'La pleine lune se lève sur la vallée…'},
  ours:{txt:'Un ours se dresse devant toi !',cd:180},
  lynx:{txt:'Un lynx surgit des fourrés !',cd:180},
  sanglier:{txt:'Un sanglier te barre la route !',cd:180},
  alpha:{txt:'L\'alpha noir défend son territoire',cd:600},
  loups:{txt:'Un loup rival te défie !',cd:180},
  mise:{txt:'Mise à mort',cd:90},
  mission:{txt:'Mission accomplie',cd:60},
  mort:{txt:'Le loup s\'effondre…',cd:120},
};
let avail=[],last={},prevState='play';
export async function loadCine(){try{const r=await fetch('cine/liste.json',{cache:'no-store'});if(r.ok){const l=await r.json();if(Array.isArray(l))avail=l}}catch(e){}
  const v=$('cineV');v.addEventListener('ended',stop);$('cineSkip').addEventListener('click',stop);$('cine').addEventListener('click',e=>{if(e.target.id!=='cineSkip')stop()});
  addEventListener('keydown',e=>{if(S.state==='cine'&&(e.code==='Escape'||e.code==='Space'||e.code==='Enter')){e.preventDefault();stop()}},true);
  on('cine',k=>play(k))}
const FALLBACK={alpha:'loups',errant:'loups',rival:'loups'};
export function play(k){if(!avail.includes(k)&&FALLBACK[k]){const t=k==='alpha'?CINE.alpha.txt:null;k=FALLBACK[k];if(t&&S.state!=='cine'){const ok=play(k);if(ok)$('cineT').textContent=t;return ok}}const c=CINE[k];if(!c||!avail.includes(k)||S.state==='cine')return false;if(last[k]&&S.time-last[k]<(c.cd||0))return false;last[k]=S.time;
  prevState=S.state;S.state='cine';const v=$('cineV');v.src=`cine/${k}.mp4`;v.currentTime=0;$('cineT').textContent=c.txt;$('cine').classList.remove('hide');v.play().catch(()=>{v.muted=true;v.play().catch(stop)});return true}
function stop(){const v=$('cineV');if(S.state!=='cine')return;v.pause();$('cine').classList.add('hide');S.state=prevState==='cine'?'play':prevState}
