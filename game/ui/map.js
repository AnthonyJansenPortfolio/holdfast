// The camera and the map.
import {$,R,TAU,clamp,clock,dist,fmt} from '../core/base.js';
import {G,me,opt,playing,sum} from '../core/state.js';
import {MARK} from '../core/king.js';
import {BAND,HR,LORDS,RES,SHIELD,W,cold,frozen,isFinal,shielded,tw,wallMax} from '../core/data.js';
import {find,heroBy,sealed} from '../core/crew.js';
import {armyOf} from '../core/rules.js';
import {units} from '../core/fight.js';
import {outOf} from '../core/advice.js';
import {homeOf} from '../core/sim.js';
import {DPR,FX,LM,LS,VH,VW,WQ,banSprite,bar,campSprite,chargeMark,citySprite,crownSprite,cx,dashLine,deco,drawArmy,drawDeco,drawWood,fx,land,landSprite,nodeSprite,put,putFX,tag,villSprite,woods} from './art.js';
import {DOCK,PANEL,PCM} from './device.js';
import {sfx} from './sound.js';
import {tc} from './town.js';
import {drag,dragAim,pan,pt,view} from './input.js';
import {hov,sel} from './mouse.js';
import {paused} from './panels.js';

// ---------- Drawing the map ----------
export const cam={x:420,y:1370,z:.8};
const Z0=()=>Math.max(.32,Math.min(VW,VH)/1900);
export const toW=(x,y)=>({x:(x-VW/2)/cam.z+cam.x,y:(y-VH/2)/cam.z+cam.y});
// Where the camera may look. On a computer the island fills the screen, so it stops a little past the shore.
export function bound(c){
  if(!PCM||!playing){const m=60;c.x=clamp(c.x,-m,W+m);c.y=clamp(c.y,-m,W+m);return c}
  const s=90,z=c.z,lim=(v,a,b)=>a>b?(a+b)/2:clamp(v,a,b);
  c.x=lim(c.x,-s+(VW/2-DOCK)/z,W+s-(VW/2-PANEL)/z);c.y=lim(c.y,-s+(VH/2-60)/z,W+s-(VH/2-20)/z);return c;
}
export const zoomed=z=>clamp(z,PCM?Math.max(.32,Math.min((VW-DOCK)/(W+180),(VH-80)/(W+180))):Z0(),1.8);
export function camFix(){cam.z=zoomed(cam.z);bound(cam)}
// On a computer the camera never jumps. glide: the place it moves to. spin: the zoom the wheel asked for and the mouse, whose place on the map stays put.
// vel: the speed of the keys. cut: the map was not on the screen until now, so go there at once. camTick moves it all, once a frame.
export let glide=null,spin=null,cut=false;export const vel={x:0,y:0,z:0};
export const still=()=>{glide=spin=null;vel.x=vel.y=vel.z=0};
export function goTo(x,y,chase){ // chase follows a moving point, for the small map
  const p=bound({x,y,z:cam.z});spin=null;if(cut){still();cam.x=p.x;cam.y=p.y;return}
  glide={x:p.x,y:p.y,x0:cam.x,y0:cam.y,t:0,d:clamp(.25+dist(cam,p)*cam.z/3000,.25,.55)/opt.cam,chase};
}
function zoomAt(q,f){camFix();const w=toW(q.x,q.y);cam.z*=f;camFix();const n=toW(q.x,q.y);cam.x+=w.x-n.x;cam.y+=w.y-n.y;bound(cam)}
export function camTick(dt){
  cut=false;if(!PCM||!playing)return;const {x,y,z}=cam;
  if(glide){const g=glide;if(g.chase){const k=1-Math.exp(-dt*22);cam.x+=(g.x-cam.x)*k;cam.y+=(g.y-cam.y)*k;if(dist(cam,g)<.5)glide=null}
    else{g.t=Math.min(1,g.t+dt/g.d);const k=g.t*g.t*(3-2*g.t);cam.x=g.x0+(g.x-g.x0)*k;cam.y=g.y0+(g.y-g.y0)*k;if(g.t===1)glide=null}}
  if(spin){const r=Math.log(spin.z/cam.z),done=Math.abs(r)<.002;zoomAt(spin,Math.exp(done?r:r*(1-Math.exp(-dt*16))));if(done)spin=null}
  if(cam.x===x&&cam.y===y&&cam.z===z)return;
  if(pan&&view==='map')regrab();if(drag&&drag.on)dragAim();
}
// The mouse holds the ground while the camera moves for another reason: hold it where it is now.
export function regrab(){const o=[...pt.values()][0],c=view==='map'?cam:tc;if(pan.mv&&o){pan.x=o.x;pan.y=o.y}pan.cx=c.x;pan.cy=c.y}
// Brings a place into view, left of an open panel.
export function look(e){if(PCM)goTo(e.x+(PANEL-DOCK)/2/cam.z,e.y-20/cam.z);else{cam.x=e.x+150/cam.z;cam.y=e.y}}
export function lookHome(t=me()){if(PCM)goTo(t.x+(VW/2-DOCK-260)/cam.z,t.y-120/cam.z);else{cam.x=t.x+130;cam.y=t.y-120}}
export function drawMap(dt){
  camFix();const g=cx,z=cam.z;g.setTransform(DPR,0,0,DPR,0,0);g.fillStyle='#2f7f8f';g.fillRect(0,0,VW,VH);
  g.translate(VW/2,VH/2);g.scale(z,z);g.translate(-cam.x,-cam.y);
  g.drawImage(land,-LM,-LM,W+LM*2,W+LM*2);
  const a=toW(-60,-60),b=toW(VW+60,VH+120),see=e=>e.x>a.x-80&&e.x<b.x+80&&e.y>a.y-40&&e.y<b.y+90;
  // March lines
  for(const m of G.armies){const e=m.st==='home'||m.st==='flee'?homeOf(m):m.st==='go'?find(m.tg):null;if(!e)continue;const foe=m.o&&m.st==='go'&&(m.tg.k==='city'&&!m.tg.id||e.o===0);
    dashLine(g,m.x,m.y,e.x,e.y,foe?'#ff4a35':m.o?'rgba(255,255,255,.3)':'rgba(255,255,255,.85)',(m.o&&!foe?1.5:2.5)/Math.max(z,.6),-G.t*24)}
  if(G.king&&G.king.mark)chargeMark(g,G.king.mark,(G.king.mark.t-G.t)/MARK);
  const L=[];
  if(z*DPR<=WQ*1.15){for(const o of woods)if(o.x<b.x+60&&o.x+o.w>a.x-20&&o.y<b.y+50&&o.y+o.h>a.y-20)L.push([o.base,()=>drawWood(g,o)])}
  else for(const d of deco)if(see(d))L.push([d.y,()=>drawDeco(g,d)]);
  for(const n of G.nodes)if(!n.back&&see(n))L.push([n.y,()=>put(g,nodeSprite(n.r),n.x,n.y+12)]);
  for(const s of G.sites)if(!s.back&&see(s))L.push([s.y,()=>{const c=s.o<0?'#8b8f86':LORDS[s.o].c;put(g,s.k==='ban'?banSprite(s.kind):s.k==='camp'?campSprite():s.b?landSprite(s.b,c):s.k==='vil'?villSprite(c):crownSprite(c),s.x,s.y+(s.k==='crown'?26:14))}]);
  for(const l of G.lords)if(l.alive&&see(l))L.push([l.y+20,()=>{put(g,citySprite(l.b.keep,LORDS[l.id].c),l.x,l.y+34,.95+l.b.keep*.02);if(shielded()){g.fillStyle='rgba(150,215,255,.16)';g.strokeStyle='rgba(200,238,255,.85)';g.lineWidth=2.5;g.beginPath();g.ellipse(l.x,l.y+8,88,74,0,0,TAU);g.fill();g.stroke()}}]);
  for(const m of G.armies)if(see(m))L.push([m.y+4,()=>drawArmy(g,m,z)]);
  L.sort((p,q)=>p[0]-q[0]).forEach(p=>p[1]());
  if(PCM){const ring=(e,c,w,h)=>{g.strokeStyle=c;g.lineWidth=3/Math.max(z,.6);g.beginPath();g.ellipse(e.x,e.y+(w>60?8:4),w,h,0,0,TAU);g.stroke()};
    for(const k of sel){const h=heroBy(me(),k),a=h&&outOf(h);if(a)ring(a,'#fff',36,19);else if(h)ring(me(),'#fff',96,80)}
    if(hov&&hov.h&&!drag)ring(hov.h.e,hostile(hov.h)?'#ff6a55':'#ffc93c',hov.h.k==='city'?96:hov.h.e.k==='crown'?84:48,hov.h.k==='city'?80:hov.h.e.k==='crown'?50:26)}
  // Labels go over everything
  for(const n of G.nodes)if(!n.back&&see(n)&&z>.42)tag(g,n.x,n.y-42,frozen(n)?'Frozen':fmt(n.amt),frozen(n)?'#5d8fae':'#14302c',z,n.r);
  for(const s of G.sites)if(!s.back&&see(s)){const c=s.royal&&G.king?'#7e4aaa':s.o<0?(s.k==='camp'?'#5a3d33':'#6d736a'):LORDS[s.o].c;tag(g,s.x,s.y-(s.k==='ban'?112:s.k==='crown'?122:s.k==='vil'?(s.b?72:56):44),(s.k==='camp'?'Lv '+s.lv+' · ':s.k==='vil'&&(z>.6||s.b)?s.n+' · ':'')+(sealed(s)?isFinal()?G.king&&G.king.act===1?'High King':'Sealed':clock(G.crownAt-G.t):fmt(sum(s.u))),c,z,s.k==='crown'?'k':'x')}
  for(const l of G.lords)if(l.alive&&see(l)){tag(g,l.x,l.y-88,LORDS[l.id].n+' · '+fmt(sum(units(l,'city'))),LORDS[l.id].c,z);if(shielded()&&z>.5)tag(g,l.x,l.y+84,tw('crown')?'Shield':'Shield '+clock(SHIELD-G.t),'#2b6a8c',z);if(l.wall<wallMax(l.b.walls)-1)bar(g,l.x,l.y+48,l.wall/wallMax(l.b.walls),'#ff8674',z)}
  // Clashes
  if(!paused)for(const e of [...G.armies,...G.sites,...G.lords])if(G.t-e.ht<.2&&see(e)&&R()<dt*14){const s=e.b?55:18;fx({k:'hit',x:e.x+(R()-.5)*s*1.5,y:e.y-6+(R()-.5)*s,t:.35});sfx('hit')}
  if(cold()){g.fillStyle='rgba(238,247,255,.2)';g.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);g.fillStyle='rgba(255,255,255,.9)';const w=b.x-a.x,h=b.y-a.y;for(let i=0;i<70;i++){const x=a.x+((i*137.5+G.t*(14+i%5*5))%w),y=a.y+((i*83.3+G.t*(38+i%7*7))%h);g.fillRect(x,y,3/z,3/z)}}
  drawFX(g,dt,z);
  if(drag&&drag.on){const s=drag.from,t=drag.hit?drag.hit.e:drag.w,bad=drag.hit&&hostile(drag.hit);
    const c=bad?'#ff4a35':'#ffc93c';g.strokeStyle='#14302c';g.lineWidth=9/z;g.lineCap='round';g.beginPath();for(const o of drag.all?[s,...armyOf(me()).filter(a=>a.st!=='flee')]:[s]){g.moveTo(o.x,o.y);g.lineTo(t.x,t.y)}g.stroke();g.strokeStyle=c;g.lineWidth=5/z;g.stroke();
    g.lineWidth=4/z;g.beginPath();g.ellipse(t.x,t.y,drag.hit?46:16/z,drag.hit?26:10/z,0,0,TAU);g.stroke();
    if(drag.hit)tag(g,t.x,t.y+44/Math.min(1,z),nameOf(drag.hit),bad?'#a62c1e':'#14302c',z)}
}
const hostile=h=>h.k==='army'||h.k==='site'?h.e.o!==0:h.k==='city'?h.e.id!==0:false;
export function nameOf(h){const e=h.e;return h.k==='node'?{f:'Wheat field',w:'Timber',s:'Rock face'}[e.r]:h.k==='site'?e.n:h.k==='city'?(e.id?LORDS[e.id].n+'’s city':'Home'):e.h==='king'?'High King':e.o===BAND?'Bandit raiders':e.o?LORDS[e.o].n+'’s army':HR[e.h].n+'’s army'}
export function drawMini(){
  const c=$('mini'),n=PCM?400:184;if(c.width!==n)c.width=c.height=n;const g=c.getContext('2d'),s=n/(W+200);g.setTransform(1,0,0,1,0,0);g.drawImage(land,(LM-100)*LS,(LM-100)*LS,(W+200)*LS,(W+200)*LS,0,0,n,n);
  g.setTransform(s,0,0,s,100*s,100*s);const dot=(e,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(e.x,e.y,r,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=10;g.stroke()};
  for(const n of G.nodes)if(!n.back){g.fillStyle=RES[n.r].c;g.fillRect(n.x-20,n.y-20,40,40)}
  for(const e of G.sites)if(e.k!=='camp')dot(e,e.k==='crown'?58:38,e.royal&&G.king?'#b06be0':e.o<0?'#8b8f86':LORDS[e.o].c);
  for(const l of G.lords)if(l.alive){g.fillStyle='#fff';g.fillRect(l.x-75,l.y-75,150,150);g.fillStyle=LORDS[l.id].c;g.fillRect(l.x-60,l.y-60,120,120)}
  for(const a of G.armies)dot(a,28,LORDS[a.o].c);
  g.strokeStyle='#fff';g.lineWidth=16;g.strokeRect(cam.x-VW/2/cam.z,cam.y-VH/2/cam.z,VW/cam.z,VH/cam.z);
}

export function drawFX(g,dt,z){
  putFX(FX.filter(f=>(f.t-=dt)>0));
  for(const f of FX){if(!!f.town!==(view==='town'))continue;const q=f.t/f.m;g.globalAlpha=Math.min(1,q*2);
    if(f.k==='stone'){const p=1-q,x=f.x0+(f.x-f.x0)*p,y=f.y0+(f.y-f.y0)*p-Math.sin(p*Math.PI)*70;g.globalAlpha=1;g.fillStyle='#4d555b';g.beginPath();g.ellipse(x,y,5,5,0,0,TAU);g.fill();g.fillStyle='#aab6bd';g.beginPath();g.ellipse(x-1.3,y-1.5,2.4,2.4,0,0,TAU);g.fill()}
    else if(f.k==='hit'){g.strokeStyle='#fff6c8';g.lineWidth=2.5;const r=5+9*(1-q);g.beginPath();for(let i=0;i<5;i++){const t=i*TAU/5+f.x;g.moveTo(f.x+Math.cos(t)*r*.4,f.y+Math.sin(t)*r*.4);g.lineTo(f.x+Math.cos(t)*r,f.y+Math.sin(t)*r)}g.stroke()}
    else{g.font=`800 ${15/Math.max(z,.6)}px 'Alegreya Sans',sans-serif`;g.textAlign='center';g.lineWidth=4;g.strokeStyle='#14302c';g.fillStyle=f.c;const y=f.y-22*(1-q)-20;g.strokeText(f.s,f.x,y);g.fillText(f.s,f.x,y)}
    g.globalAlpha=1}
}
// Other files can read these but not replace them, so they call these instead.
export const putGlide=v=>glide=v,putSpin=v=>spin=v,putCut=v=>cut=v;
