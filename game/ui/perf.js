// The performance log: how smoothly the game runs, so a slowdown on a player's device can be found afterwards. It measures only, and sends nothing anywhere.
// Save codes carry it (perf in the code, never in the save), and the Windows app also writes it to logs/performance.log beside the saves.
import {G} from '../core/state.js';
import {native} from './device.js';

// Every SPAN seconds of play becomes one line of numbers, in the order of COLS. gaps: milliseconds between two frames. work: what the game itself took of that.
// A long gap with little work means the time went elsewhere: the graphics card, the browser or another program.
export const COLS=['clock','game','fps','gapMid','gap95','gapMax','late','workMid','workMax','stepMax','drawMax','hudMax','saveMax','pictures','armies','zoom','town'];
const SPAN=20,LINES=90,now=()=>performance.now(),r1=x=>Math.round(x*10)/10;
const lines=[],slow=[];let last=0,t0=0,lapAt=0,skip=true,gaps=[],work=[],parts={},most={},made=0;
export const picture=()=>{made++}; // a new stored picture was made, which costs graphics memory
const fresh=()=>{gaps=[];work=[];most={};made=0;t0=now()};
// The loop calls these: begin at the start of a frame, lap after each part, end at its end with what was on the screen.
export function perfBegin(){const t=now();parts={};lapAt=t;if(!skip&&t-last<5000)gaps.push(t-last);last=t}
export function lap(k){const t=now();parts[k]=(parts[k]||0)+t-lapAt;lapAt=t}
export function perfEnd(on,see){
  const t=now(),w=t-last,gap=gaps[gaps.length-1];
  if(!on){if(!skip){if(gaps.length>120)flush(see);skip=true}return}
  if(skip){skip=false;fresh();return}
  work.push(w);for(const k in parts)most[k]=Math.max(most[k]||0,parts[k]);
  // The gap before this frame belongs to the frame before, so its work is the one to show.
  if(gap>70){slow.push([Math.round(G.t),Math.round(gap),r1(work[work.length-2]||0),was,see.sheet||'',see.town?1:0]);if(slow.length>40)slow.shift()}
  was=Object.keys(parts).sort((a,b)=>parts[b]-parts[a])[0]||'';
  if(t-t0>SPAN*1000)flush(see);
}
let was='';
function flush(see){
  if(!gaps.length)return fresh();const s=gaps.slice().sort((a,b)=>a-b),w=work.slice().sort((a,b)=>a-b),at=(a,f)=>a[Math.min(a.length-1,Math.floor(a.length*f))]||0,mid=at(s,.5),m=k=>r1(most[k]||0);
  const line=[new Date().toTimeString().slice(0,8),Math.round(G.t),Math.round(s.length/s.reduce((a,b)=>a+b,0)*1000),r1(mid),r1(at(s,.95)),Math.round(at(s,1)),s.filter(x=>x>Math.max(25,mid*1.8)).length,r1(at(w,.5)),r1(at(w,1)),m('step'),m('draw'),m('hud'),m('save'),made,G.armies.length,r1(see.zoom),see.town?1:0];
  lines.push(line);if(lines.length>LINES)lines.shift();
  if(native&&native.log)native.log(JSON.stringify({line,slow:slow.filter(x=>!x.sent).map(x=>{x.sent=1;return x.slice()}),see}));
  fresh();
}
// A page that is not shown gets no frames. That is no slowdown.
document.addEventListener('visibilitychange',()=>{skip=true});
export const perfLog=()=>({cols:COLS.join(),lines,slow,screen:[innerWidth,innerHeight,devicePixelRatio],device:navigator.userAgent.replace(/^Mozilla\/5\.0 /,'').slice(0,160)});
// The save with the log beside it, for a save code. migrate takes the log out again.
export const withPerf=json=>{try{return JSON.stringify({...JSON.parse(json),perf:perfLog()})}catch(e){return json}};
