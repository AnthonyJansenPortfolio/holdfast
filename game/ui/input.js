// Touch and dragging.
import {$,TAU,clamp} from '../core/base.js';
import {G,me,opt,playing} from '../core/state.js';
import {PLOT,W,spot} from '../core/data.js';
import {byId,heroBy} from '../core/crew.js';
import {armyOf,at,order,plots,plotsAt} from '../core/rules.js';
import {outOf} from '../core/advice.js';
import {tc,tcFix,town,townX,townY,townZoom} from './town.js';
import {PCM,UI} from './device.js';
import {sfx} from './sound.js';
import {cv} from './art.js';
import {cam,camFix,goTo,look,putGlide,putSpin,regrab,spin,still,toW,zoomed} from './map.js';
import {command,sel} from './mouse.js';
import {allOn,closeSheet,hud,openSend,openSheet,paused,putAllOn,recallAll,setView,sheet,toast} from './panels.js';

// ---------- Input ----------
// Touches arrive in screen coordinates; when the game is turned (phone upright), turn them too.
export const turned=()=>innerHeight>innerWidth,XY=e=>turned()?{clientX:e.clientY,clientY:document.documentElement.clientWidth-e.clientX,pointerId:e.pointerId,type:e.type}:UI!==1?{clientX:e.clientX/UI,clientY:e.clientY/UI,pointerId:e.pointerId,type:e.type}:e;
export let view='map',drag=null;export const pt=new Map();export let pinch=0,pan=null,held=null;
export function hitAt(w,skip){ // what is under a map point
  let best=null,bd=1e9;const r=Math.max(34,30/cam.z),tryE=(k,e,rr,y=0)=>{const d=Math.hypot(e.x-w.x,e.y+y-w.y);if(d<rr&&d-(k==='army'?14:0)<bd){bd=d-(k==='army'?14:0);best={k,e}}};
  for(const a of G.armies)if(a!==skip&&a.st!=='flee')tryE('army',a,r,-10);
  for(const n of G.nodes)if(!n.back)tryE('node',n,r+10,-8);
  for(const s of G.sites)if(!s.back)tryE('site',s,s.k==='crown'?85:r+14,s.k==='crown'?-30:-10);
  for(const l of G.lords)if(l.alive)tryE('city',l,82,-20);
  return best;
}
export const tgOf=h=>({k:h.k,id:h.e.id});
cv.addEventListener('pointerdown',e=>{if(PCM&&e.button===2){if(playing&&!paused&&!drag)command(e.clientX/UI,e.clientY/UI,e.shiftKey);return}e=XY(e);
  if(!playing)return;try{cv.setPointerCapture(e.pointerId)}catch(x){}
  pt.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pt.size===2){const [a,b]=[...pt.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y);drag=null;pan=null;return}
  if(held)return;drag=null;if(PCM)still();pan={x:e.clientX,y:e.clientY,cx:view==='map'?cam.x:tc.x,cy:view==='map'?cam.y:tc.y,mv:false};
  if(view==='map'){const w=toW(e.clientX,e.clientY),h=hitAt(w);if(h&&((h.k==='city'&&h.e.id===0)||(h.k==='army'&&h.e.o===0)))drag={from:h.e,army:h.k==='army'?h.e:null,hero:null,on:false,sx:e.clientX,sy:e.clientY,w}}
});
cv.addEventListener('pointermove',e=>{e=XY(e);
  if(!pt.has(e.pointerId))return;pt.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pt.size===2&&view==='town'){const [a,b]=[...pt.values()],d=Math.hypot(a.x-b.x,a.y-b.y);tc.z*=d/(pinch||d);pinch=d;tcFix();return}
  if(pt.size===2&&view==='map'){const [a,b]=[...pt.values()],d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,w=toW(mx,my);cam.z*=d/(pinch||d);pinch=d;camFix();const n=toW(mx,my);cam.x+=w.x-n.x;cam.y+=w.y-n.y;return}
  if(drag){dragMove(e);return}
  if(pan){const dx=e.clientX-pan.x,dy=e.clientY-pan.y;if(PCM&&!pan.mv){if(Math.hypot(dx,dy)>4){if(view!=='map'){tc.z=town.s;tc.x=(townX()-town.x)/town.s;tc.y=(townY()-town.y)/town.s;if(sheet)closeSheet()}pan.mv=true;regrab()}return}if(Math.hypot(dx,dy)>8)pan.mv=true;if(pan.mv&&view==='map'){cam.x=pan.cx-dx/cam.z;cam.y=pan.cy-dy/cam.z;camFix()}else if(pan.mv){if(sheet)closeSheet();tc.x=pan.cx-dx/tc.z;tc.y=pan.cy-dy/tc.z;tcFix()}}
});
function dragMove(e){drag.px=e.clientX;drag.py=e.clientY;if(!drag.on&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>10){drag.on=true;closeSheet()}if(drag.on)dragAim()}
export function dragAim(){drag.w=toW(drag.px,drag.py);const h=hitAt(drag.w,drag.army);drag.hit=h&&!(h.k==='army'&&h.e.o===0)&&!(h.k==='city'&&h.e.id===0&&!drag.army&&!drag.all)?h:null}
const allTo=h=>h.k==='city'&&h.e.id===0?recallAll():openSend(tgOf(h),'all');
function dragDrop(){
  const d=drag;drag=null;if(!d.on)return false;
  if(d.all){putAllOn(false);if(d.hit)allTo(d.hit);else{const as=armyOf(me()).filter(a=>a.st!=='flee');as.forEach((a,i)=>order(a,{k:'pt',x:clamp(d.w.x+(as.length>1?Math.cos(i*TAU/as.length)*34:0),20,W-20),y:clamp(d.w.y+(as.length>1?Math.sin(i*TAU/as.length)*24:0),20,W-20)}));if(as.length)sfx('march');else toast('Drop on a resource, camp, village or rival')}return true}
  if(d.army){
    if(!G.armies.includes(d.army)||d.army.st==='flee')return true;
    order(d.army,d.hit?tgOf(d.hit):{k:'pt',x:clamp(d.w.x,20,W-20),y:clamp(d.w.y,20,W-20)});sfx('march');
  }else if(d.hit)openSend(tgOf(d.hit),d.hero);
  else toast('Drop on a resource, camp, village or rival');
  return true;
}
const up=e=>{e=XY(e);
  if(!pt.delete(e.pointerId))return;
  if(pt.size){const o=[...pt.values()][0];pan={x:o.x,y:o.y,cx:view==='map'?cam.x:tc.x,cy:view==='map'?cam.y:tc.y,mv:true};return} // carry on with the other finger
  if(e.type==='pointercancel'){drag=null;pan=null;return}
  if(drag&&dragDrop()){pan=null;return}
  if(pan&&!pan.mv)tapAt(e.clientX,e.clientY);pan=null;
};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{if(PCM&&playing){const f=Math.exp(-clamp(e.deltaY,-600,600)*.0015*opt.cam),q={x:e.clientX/UI,y:e.clientY/UI};if(view!=='map')return townZoom(q,f);putGlide(null);putSpin({...q,z:zoomed((spin?spin.z:cam.z)*f)});return}
  if(view!=='map'){tc.z*=Math.exp(-e.deltaY*.0015);return tcFix()}const q=XY(e),w=toW(q.clientX,q.clientY);cam.z*=Math.exp(-e.deltaY*.0015);camFix();const n=toW(q.clientX,q.clientY);cam.x+=w.x-n.x;cam.y+=w.y-n.y},{passive:true});
function tapAt(x,y){
  if(view==='town')return tapTown((x-town.x)/town.s,(y-town.y)/town.s);
  const h=hitAt(toW(x,y)),all=allOn;putAllOn(false);if(!h){sel.clear();return closeSheet()}sfx('tap');
  if(all&&!(h.k==='army'&&h.e.o===0))return allTo(h);
  if(h.k==='city'&&h.e.id===0)return setView('town');
  if(h.k==='army'&&h.e.o===0){if(PCM)return pickHero(h.e.h,null);return openSheet('h',h.e.h)}
  openSend(tgOf(h),PCM&&sel.size?[...sel]:undefined);
}
export function plotAt(wx,wy){
  const l=me();let b=null,bd=60;
  const soon=plotsAt(l.b.keep+1),try1=(p,o)=>{const d=Math.hypot(o[0]-wx,o[1]-18-wy);if(d<bd){bd=d;b=p}};
  for(const x of l.bl)try1(x.p,spot(x.p));for(let i=0;i<soon;i++)if(!at(l,i))try1(i,PLOT[i]);
  return b;
}
function tapTown(wx,wy){
  const l=me(),n=plots(l),b=plotAt(wx,wy);
  if(b===null)return closeSheet();sfx('tap');
  if(at(l,b))openSheet('b',b);else if(b<n)openSheet('n',b);else toast(`This plot opens at Keep level ${l.b.keep+1}`);
}
// Hero cards can be dragged straight onto the map.
$('heroes').addEventListener('pointerdown',e=>{const q=XY(e);
  const b=e.target.closest('.hc');if(!b||!playing||e.button>0)return;
  if(b.dataset.h==='all'){try{b.setPointerCapture(e.pointerId)}catch(x){}drag={from:me(),army:null,all:true,hero:null,on:false,sx:q.clientX,sy:q.clientY,w:{x:0,y:0}};held={id:e.pointerId,a:null,k:'all'};return}
  const h=me().heroes.find(x=>x.k===b.dataset.h);
  const a=h.out?byId(G.armies,h.out):null;try{b.setPointerCapture(e.pointerId)}catch(x){}
  drag={from:a||me(),army:a,hero:h.k,on:false,sx:q.clientX,sy:q.clientY,w:{x:0,y:0}};held={id:e.pointerId,a,k:h.k};
});
addEventListener('pointermove',e=>{if(!held||e.pointerId!==held.id||!drag)return;const was=drag.on;dragMove(XY(e));if(drag.on&&!was&&view!=='map')setView('map',true)});
addEventListener('pointerup',e=>{if(!held||e.pointerId!==held.id)return;const {a,k}=held;held=null;if(!drag||dragDrop())return;drag=null;sfx('tap');if(k==='all')pickAll();else pickHero(k,a,e.shiftKey||e.ctrlKey||e.metaKey)});
export function pickAll(){putAllOn(!allOn);closeSheet();sel.clear();if(PCM&&allOn)for(const h of me().heroes)sel.add(h.k);hud();if(allOn)toast(PCM?'Now right-click a target for everyone, or your city to call them home':'Now tap a target for everyone, or your city to call them home')}
let lastPick={k:'',t:0};
export function pickHero(k,a,more){
  if(PCM){ // choose who the next right-click is for; twice in a row goes to them
    const now=performance.now(),twice=!more&&lastPick.k===k&&now-lastPick.t<450;lastPick={k,t:now};putAllOn(false);
    if(more){if(!sel.delete(k))sel.add(k);closeSheet();return hud()}
    sel.clear();sel.add(k);if(twice){const h=heroBy(me(),k);setView('map');look(outOf(h)||me())}openSheet('h',k);return hud();
  }
  putAllOn(false);if(a){setView('map');look(a)}openSheet('h',k)}
addEventListener('pointercancel',e=>{if(held&&e.pointerId===held.id){held=null;drag=null}});
$('mini').addEventListener('pointerdown',e=>{const r=$('mini').getBoundingClientRect(),go=ev=>{const t=turned(),fx=t?(ev.clientY-r.top)/r.height:(ev.clientX-r.left)/r.width,fy=t?(r.right-ev.clientX)/r.width:(ev.clientY-r.top)/r.height;const x=fx*(W+200)-100,y=(.5+(fy-.5)*Math.min(r.width,r.height)/Math.max(r.width,r.height))*(W+200)-100;if(PCM)return goTo(x,y,ev!==e);cam.x=x;cam.y=y;camFix()};go(e);$('mini').setPointerCapture(e.pointerId);$('mini').onpointermove=go;$('mini').onpointerup=$('mini').onpointercancel=()=>{$('mini').onpointermove=null}});
// Other files can read these but not replace them, so they call these instead.
export const putView=v=>view=v,putDrag=v=>drag=v,putPan=v=>pan=v,putHeld=v=>held=v;
