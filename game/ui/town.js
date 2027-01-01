// The city view.
import {$,R,TAU,clamp,clock} from '../core/base.js';
import {me} from '../core/state.js';
import {BL,LORDS,PLOT,spot} from '../core/data.js';
import {at,plots,plotsAt,whyNot} from '../core/rules.js';
import {drawFX,regrab} from './map.js';
import {DOCK,PANEL,PCM} from './device.js';
import {DPR,VH,VW,bSprite,bar,box,cx,oval,put,rng,tag,treeSprite} from './art.js';
import {pan,pt} from './input.js';
import {sheet} from './panels.js';

// ---------- Drawing the town ----------
// tc is the town camera: the point looked at and the zoom. A panel narrows the view and slides to its building.
// On a computer the view stays where it is and only moves over when the panel would cover the building.
export const tc={x:0,y:20,z:.84};export let town={s:0,x:0,y:0},folk=[];
export const TZ=()=>Math.max(.5,Math.min((PCM?VW-DOCK:VW)/960,(VH-(PCM?70:46))/560));
export function tcFix(){tc.z=clamp(tc.z,TZ(),1.7);tc.x=clamp(tc.x,-400,400);tc.y=clamp(tc.y,-230,240)}
export const townX=()=>(PCM?VW+DOCK:VW)/2,townY=()=>46+(VH-46)/2;
export function townZoom(q,f){ // around the mouse
  const wx=(q.x-town.x)/town.s,wy=(q.y-town.y)/town.s;tc.z*=f;tcFix();tc.x=wx+(townX()-q.x)/tc.z;tc.y=wy+(townY()-q.y)/tc.z;tcFix();if(pan)regrab();
}
function uncover([x,y]){
  const z=tc.z,l=DOCK+75,r=VW-PANEL-75,X=townX()+(x-tc.x)*z,Y=townY()+(y-tc.y)*z;
  tc.x+=(X-clamp(X,l,r))/z;tc.y+=(Y-clamp(Y,150,VH-60))/z;tcFix();
}
export function drawTown(dt,real){
  const g=cx,l=me(),col=LORDS[0].c;tcFix();g.setTransform(DPR,0,0,DPR,0,0);g.fillStyle='#79ad50';g.fillRect(0,0,VW,VH);
  const side=sheet&&!$('sheet').hidden,room=VW-(side?365:0),sel=side&&(sheet.k==='b'||sheet.k==='n')?spot(sheet.v):null,k=!town.s?1:PCM?1-Math.exp(-real*14):Math.min(1,real*10);
  if(PCM){const on=sel?sheet.k+sheet.v:'';if(on&&on!==town.on)uncover(sel);town.on=on}
  const z=tc.z,hold=PCM?pan&&pan.mv:pt.size;
  const X=PCM?townX()-tc.x*z:room/2-(sel?sel[0]:tc.x)*z,Y=townY()-(sel&&!PCM?clamp(sel[1],-140,170):tc.y)*z;town.s+=(z-town.s)*(hold?1:k);town.x+=(X-town.x)*(hold?1:k);town.y+=(Y-town.y)*(hold?1:k);
  g.translate(town.x,town.y);g.scale(town.s,town.s);
  const q=rng(77);for(let i=0;i<80;i++){const a=q()*TAU,d=480+q()*430;oval(g,i%2?'#86b858':'#6fa349',Math.cos(a)*d,Math.sin(a)*d*.66,50+q()*60,24+q()*30)}
  oval(g,'rgba(30,50,20,.3)',6,18,452,268);oval(g,'#a5a99f',0,9,446,262);oval(g,'#d3d5cb',0,-2,446,262);oval(g,'#a4c06c',0,0,430,247);
  g.strokeStyle='#dcc48d';g.lineCap='round';g.lineWidth=16;const n=plots(l),soon=plotsAt(l.b.keep+1);
  g.beginPath();for(let i=0;i<n;i++){g.moveTo(0,16);g.lineTo(PLOT[i][0],PLOT[i][1]+2)}g.moveTo(0,16);g.lineTo(0,300);g.stroke();oval(g,'#dcc48d',0,16,72,36);
  for(let i=0;i<64;i++){const a=i/64*TAU+.03;if(Math.abs(a-Math.PI/2)<.1)continue;box(g,'#e6e8df',Math.cos(a)*438-6,Math.sin(a)*254-13,12,14)}
  for(let i=0;i<60;i++){const a=q()*TAU,d=1.14+q()*.5;put(g,treeSprite(i%3),Math.cos(a)*446*d,Math.sin(a)*262*d+10,1.2)}
  const stops=l.bl.filter(x=>x.p>=0);
  if(!folk.length)for(let i=0;i<14;i++)folk.push({x:0,y:16,to:null,c:['#c2553f','#4d8fa8','#7fb04a','#e0a83c'][i%4],w:R()*4,ph:R()*9});
  const L=[];
  for(const f of folk){if(f.w>0)f.w-=dt;else if(!f.to){const b=stops[Math.floor(R()*stops.length)],o=b?spot(b.p):[0,16];f.to=Math.hypot(f.x,f.y-16)>24?[0,16]:[o[0]*.86,o[1]*.86+4]}else{const dx=f.to[0]-f.x,dy=f.to[1]-f.y,d=Math.hypot(dx,dy);if(d<3){f.to=null;f.w=R()*3}else{f.x+=dx/d*24*dt;f.y+=dy/d*24*dt;f.ph+=dt*9}}
    L.push([f.y,()=>{oval(g,'rgba(20,40,20,.25)',f.x,f.y,3.5,1.5);const b=f.to?Math.abs(Math.sin(f.ph))*1.5:0;oval(g,f.c,f.x,f.y-4-b,2.8,4);oval(g,'#f0c9a0',f.x,f.y-9.5-b,2.3)}])}
  for(let i=0;i<soon;i++)if(!at(l,i)){const [x,y]=PLOT[i],open=i<n;L.push([y-20,()=>{oval(g,open?'#c9b078':'#8fb05c',x,y-8,42,21);g.strokeStyle=open?'#fff6c8':'rgba(255,255,255,.45)';g.lineWidth=2.5;g.setLineDash([7,6]);g.beginPath();g.ellipse(x,y-8,42,21,0,0,TAU);g.stroke();g.setLineDash([]);
    if(open){box(g,'#fff6c8',x-3,y-18,6,20);box(g,'#fff6c8',x-10,y-11,20,6)}tag(g,x,y+16,open?'Build':'Keep '+(l.b.keep+1),open?'#3c8a2e':'#5b7c45',town.s)}])}
  for(const b of l.bl){const [x,y]=spot(b.p),q=l.q.find(q=>q.p===b.p);L.push([y,()=>{
    if(sel&&sheet.v===b.p){g.strokeStyle='#ffc93c';g.lineWidth=4;g.beginPath();g.ellipse(x,y-4,54,24,0,0,TAU);g.stroke()}
    if(b.l)put(g,bSprite(b.k,b.l,col),x,y,b.k==='keep'?1.25:1.05);else oval(g,'#c9b078',x,y-6,40,18);
    if(q){g.strokeStyle='#8c5a31';g.lineWidth=2.5;for(let i=0;i<4;i++){g.beginPath();g.moveTo(x-33+i*22,y+3);g.lineTo(x-33+i*22,y-46);g.stroke()}for(const h of [-18,-38]){g.beginPath();g.moveTo(x-37,y+h);g.lineTo(x+37,y+h);g.stroke()}}}])}
  L.sort((a,b)=>a[0]-b[0]).forEach(p=>p[1]());
  for(const b of l.bl){const [x,y]=spot(b.p),q=l.q.find(q=>q.p===b.p),up=!q&&!whyNot(l,b);
    tag(g,x,y+16,BL[b.k].n+(b.l?' '+b.l:'')+(up&&town.s>.75?' ▲':''),up?'#3c8a2e':'#14302c',town.s);
    if(q){bar(g,x,y+32,1-q.t/q.tot,'#ffc93c',town.s);tag(g,x,y+44,clock(q.t),'#14302c',town.s)}
    else if(b.k==='barracks'&&l.tq&&b===l.bl.find(z=>z.k==='barracks'))tag(g,x,y+36,'Training '+l.tq.n,'#a8693a',town.s);
  }
  drawFX(g,real,town.s);
}
// Other files can read these but not replace them, so they call these instead.
export const putFolk=v=>folk=v;
