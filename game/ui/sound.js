// Sounds and music.
import {$,R,clamp,dist} from '../core/base.js';
import {G,me,opt,playing} from '../core/state.js';
import './device.js';
import {view} from './input.js';
import {paused} from './panels.js';

// ---------- Sound ----------
export let AC=null,last={};
export function audio(){if(AC){if(AC.state!=='running')AC.resume().catch(()=>{});return}const C=window.AudioContext||window.webkitAudioContext;if(C)try{AC=new C()}catch(e){}}
['pointerup','touchend','click'].forEach(e=>addEventListener(e,audio));
const SFX={tap:[[520,0,.05,'triangle',.06]],march:[[196,0,.16,'sawtooth',.05],[294,.15,.3,'sawtooth',.05]],coin:[[660,0,.08,'triangle',.09],[880,.07,.14,'triangle',.09]],build:[[180,0,.06,'square',.06],[180,.12,.06,'square',.06],[392,.24,.25,'triangle',.1]],skill:[[330,0,.1,'sawtooth',.04],[660,.06,.22,'triangle',.08]],alert:[[330,0,.16,'sawtooth',.06],[247,.18,.28,'sawtooth',.06]],win:[[392,0,.14,'triangle',.1],[494,.13,.14,'triangle',.1],[587,.26,.4,'triangle',.1]],lose:[[294,0,.3,'triangle',.1],[220,.28,.6,'triangle',.1]],hit:[[120,0,.05,'square',.03]]};
export function sfx(n,test){
  if(!AC||!opt.snd||!playing&&!test||AC.state!=='running')return;const t=AC.currentTime;if(t-(last[n]||-9)<(n==='hit'?.18:.12))return;last[n]=t;
  for(const [f,d,l,w,v] of SFX[n]){const o=AC.createOscillator(),g=AC.createGain();o.type=w;o.frequency.value=f*(n==='hit'?.8+R()*.6:1);g.gain.setValueAtTime(v*2*opt.sndV,t+d);g.gain.exponentialRampToValueAtTime(.0008,t+d+l);o.connect(g).connect(AC.destination);o.start(t+d);o.stop(t+d+l+.02)}
}

// ---------- Music ----------
// Written as it plays, one bar at a time: lute chords, a flute tune that varies, and drums in a fight.
const DORIAN=[0,2,3,5,7,9,10],CHORDS=[[0,3,6,0],[0,6,3,0],[0,2,3,4],[2,6,0,0],[0,3,4,0]]; // scale steps of the chord roots
const hz=n=>146.83*2**((DORIAN[(n%7+7)%7]+12*Math.floor(n/7))/12); // step 0 is D3
export let mus={vol:1.3,bus:null,next:0,bar:0,prog:CHORDS[0],tune:[],at:4};
function tone(c,out,f,t,len,type,vol,rise){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+rise);g.gain.exponentialRampToValueAtTime(.0003,t+len);o.connect(g).connect(out);o.start(t);o.stop(t+len+.02)}
function drum(c,out,t,vol){const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(48,t+.14);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0005,t+.28);o.connect(g).connect(out);o.start(t);o.stop(t+.3)}
// Plays one bar of six beats at time t and returns its length. mood: menu, town, map or war.
export function playBar(c,out,t,mood){
  const m=mus,b=mood==='war'?.23:mood==='town'?.29:mood==='menu'?.34:.36,k=m.bar%4;
  if(!k){m.prog=CHORDS[Math.floor(R()*CHORDS.length)];if(m.bar%8===0)m.rest=m.bar>0&&mood!=='menu'&&R()<.35} // now and then the flute rests for two phrases, but never at the start
  const root=m.prog[k],pick=mood==='map'?[0,4,7,9]:[0,4,7,9,7,4];
  pick.forEach((n,i)=>tone(c,out,hz(root+n),t+i*b*(mood==='map'?1.5:1)+R()*.012,1.3,'triangle',(i?.07:.1)*(mood==='map'?1.4:1),.006));
  tone(c,out,hz(root-7),t,b*5.5,'sine',.12,.03);
  if(mood==='menu')[0,4].forEach(n=>tone(c,out,hz(root+n),t,b*6.4,'sine',.05,.5)); // a soft held chord
  if(!m.rest||mood==='war'){
    if(k<2||!m.tune.length){m.tune=[];for(let i=0;i<6;){const len=[1,2,2,3][Math.floor(R()*4)];m.at=clamp(m.at+Math.floor(R()*5)-2,1,10);m.tune.push([i,Math.min(len,6-i),m.at]);i+=len}} // new tune, then an echo of it
    for(const [i,len,n] of m.tune){let q=n;if(!i)q=[0,2,4,7,9].map(x=>x+root).sort((x,y)=>Math.abs(x-n)-Math.abs(y-n))[0];if(k===3&&i+len>=6)q=7;tone(c,out,hz(q+7),t+i*b,len*b*1.05,'sine',mood==='war'?.05:.06,.05)}
  }
  if(mood==='war')[[0,.3],[2,.12],[3,.24],[4,.12],[5,.12]].forEach(([i,v])=>drum(c,out,t+i*b,v));
  m.bar++;return 6*b;
}
export const danger=()=>G.armies.some(a=>a.o===0?a.st!=='flee'&&G.t-a.ht<3:a.tg&&a.tg.k==='city'&&a.tg.id===0&&a.st==='go'&&dist(a,me())<420)||G.t-me().ht<6;
export function music(){
  if(!AC||AC.state!=='running')return;const t=AC.currentTime,m=mus,on=opt.mus&&$('mbox').dataset.k!=='bye';
  if(!m.bus){m.bus=AC.createGain();m.bus.gain.value=0;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=2400;m.bus.connect(f).connect(AC.destination)}
  m.bus.gain.setTargetAtTime(on?m.vol*opt.musV*(playing&&paused&&$('mbox').dataset.k!=='settings'?.45:1):0,t,$('mbox').dataset.k==='settings'?.08:.5);
  if(!on)return;if(m.next<t)m.next=t+.1;
  if(m.next<t+.4)m.next+=playBar(AC,m.bus,m.next,!playing?'menu':G.over?'map':danger()?'war':view);
}
