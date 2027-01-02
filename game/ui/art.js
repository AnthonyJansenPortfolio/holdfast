// Everything that is drawn, and the land.
import {$,TAU,clamp,fmt} from '../core/base.js';
import {G,playing,sum} from '../core/state.js';
import {ART,HR,LORDS,PATH,TK,TW,W} from '../core/data.js';
import {carry,loadOf} from '../core/rules.js';
import './sound.js';
import {picture} from './perf.js';

// ---------- Art ----------
// Everything is painted on canvas. Sprites are painted once and cached.
export const cv=$('cv'),cx=cv.getContext('2d'),P2={},A2={};for(const k in PATH)P2[k]=new Path2D(PATH[k]);for(const k in ART)A2[k]=ART[k].map(a=>[a[0],new Path2D(a[1])]);
export let VW=0,VH=0,DPR=1;
const cache={};
function sprite(key,w,h,draw){ // origin is the bottom centre
  let s=cache[key];if(!s){picture();const c=document.createElement('canvas'),q=3;c.width=w*q;c.height=h*q;const g=c.getContext('2d');g.scale(q,q);g.translate(w/2,h-6);g.lineJoin='round';draw(g);s=cache[key]={c,w,h}}return s;
}
export const put=(g,s,x,y,k=1)=>g.drawImage(s.c,x-s.w/2*k,y-(s.h-6)*k,s.w*k,s.h*k);
export function shade(h,f){const m=h[0]==='#'?null:h.match(/\d+/g),n=m?(m[0]<<16|m[1]<<8|m[2]):parseInt(h.slice(1),16),q=v=>clamp(Math.round(f<0?v*(1+f):v+(255-v)*f),0,255);return`rgb(${q(n>>16)},${q(n>>8&255)},${q(n&255)})`}
function poly(g,c,...p){g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()}
export const box=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
export const oval=(g,c,x,y,a,b)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b||a,0,0,TAU);g.fill()};
function house(g,x,y,w,h,roof,wall='#efe2c4'){ // front wall, side wall, gabled roof
  const d=w*.45,r=h*.75;
  oval(g,'rgba(20,40,20,.25)',x+d*.4,y,w*.85,w*.2);
  box(g,wall,x-w/2,y-h,w,h);poly(g,shade(wall,-.2),x+w/2,y-h,x+w/2+d,y-h-d*.35,x+w/2+d,y-d*.35,x+w/2,y);
  poly(g,wall,x-w/2,y-h,x,y-h-r,x+w/2,y-h);
  poly(g,roof,x,y-h-r-1,x+d,y-h-r-d*.35-1,x+w/2+d+2,y-h-d*.35+2,x+w/2+2,y-h+3);
  poly(g,shade(roof,.18),x-w/2-2,y-h+3,x,y-h-r-1,x+1.5,y-h-r+2,x-w/2+1,y-h+5);
  box(g,'#6b4427',x-w*.13,y-h*.55,w*.26,h*.55);
}
function tower(g,x,y,w,h,c,roof){
  oval(g,'rgba(20,40,20,.25)',x+3,y,w*.8,w*.25);
  box(g,c,x-w/2,y-h,w,h);box(g,shade(c,-.18),x+w*.15,y-h,w*.35,h);
  if(roof)poly(g,roof,x-w*.68,y-h,x,y-h-w*1.05,x+w*.68,y-h);
  else for(let i=0;i<3;i++)box(g,c,x-w/2-1+i*(w*.38),y-h-w*.2,w*.26,w*.22);
  box(g,'#3a3f47',x-w*.09,y-h*.72,w*.18,w*.32);
}
function flag(g,x,y,h,c){box(g,'#5a3b22',x-1,y-h,2,h);poly(g,c,x+1,y-h,x+h*.55,y-h*.82,x+1,y-h*.62)}
function paintB(g,k,lv,col){ // one town building, about 80 wide, standing on 0,0
  const s=.82+lv*.035,st=shade('#c9ccc8',-.02);g.scale(s,s);
  if(k==='keep'){tower(g,-25,-4,19,40+lv,st,col);tower(g,25,-4,19,40+lv,st,col);tower(g,0,-10,30,58+lv*2,'#dcdcd4',lv>3?col:null);box(g,st,-26,-26,52,27);box(g,shade('#c9ccc8',-.14),-26,-6,52,7);oval(g,'#4a2f1b',0,-14,8,9);box(g,'#4a2f1b',-8,-14,16,15);flag(g,0,-68-lv*2,26,col)}
  if(k==='farm'){for(let i=0;i<4;i++)poly(g,i%2?'#e8c04a':'#d3a332',-40+i*9,2,-31+i*9,2,-22+i*9,-20,-31+i*9,-20);house(g,18,0,24,17,'#b5482f');if(lv>2)oval(g,'#f0d98a',-26,-1,8,6);if(lv>4)tower(g,40,-8,11,26,'#e2cfa4','#b5482f')}
  if(k==='mill'){house(g,8,0,28,18,'#5d7f3b','#c89a63');for(let i=0;i<3+(lv>3?3:0);i++){const x=-32+(i%3)*9+(i>2?4:0),y=-2-(i>2?7:0);box(g,'#8c5a31',x-2,y-7,9,8);oval(g,'#e6bd83',x+2.5,y-3,4.5)}g.strokeStyle='#d8dde0';g.lineWidth=3;g.beginPath();g.arc(-8,-8,8,Math.PI,TAU);g.stroke()}
  if(k==='quarry'){poly(g,'#7f8b93',-38,2,-28,-26,-8,-36,14,-28,34,2);poly(g,'#a9b4ba',-38,2,-28,-26,-14,-12,-10,2);poly(g,'#5f6a72',14,-28,34,2,6,2);oval(g,'#2f353b',2,-3,9,10);box(g,'#c9d1d5',18,-8,12,10);box(g,'#dfe5e7',27,-5,10,7);if(lv>3)box(g,'#c9d1d5',20,-16,10,8)}
  if(k==='barracks'){house(g,-6,0,44,20,col,'#d9c7a3');flag(g,-32,2,38,col);g.strokeStyle='#5a3b22';g.lineWidth=2;for(let i=0;i<Math.min(4,1+lv/2);i++){g.beginPath();g.moveTo(32+i*4,2);g.lineTo(35+i*4,-20);g.stroke();poly(g,'#dfe5e7',33+i*4,-19,35.5+i*4,-26,37+i*4,-19)}}
  if(k==='smithy'){house(g,0,0,30,19,'#4b5563','#b9a58d');box(g,'#8f5b45',14,-46,9,24);oval(g,'rgba(230,230,230,.6)',19,-53,6);oval(g,'rgba(230,230,230,.4)',25,-62,8);oval(g,'#ff9a3c',-24,-5,5);box(g,'#3a3f47',-32,-5,16,5)}
  if(k==='walls'){for(let i=0;i<5;i++)box(g,st,-34+i*15,-26,9,8);box(g,st,-34,-20,68,21);box(g,shade('#c9ccc8',-.18),-34,-6,68,7);tower(g,-34,2,15,32,st,lv>4?col:null);tower(g,34,2,15,32,st,lv>4?col:null);oval(g,'#4a2f1b',0,-8,9,9);box(g,'#4a2f1b',-9,-8,18,9)}
  if(k==='store'){house(g,-2,0,36,22,'#96683d','#e0c99b');for(const [x,y] of [[-32,0],[-25,0],[-28,-8]].slice(0,1+lv/2)){box(g,'#a87742',x-4,y-8,8,9);box(g,'#6d4a26',x-4,y-5,8,1.5)}}
}
function paintNew(g,k,lv,col){ // the buildings added in 0.4.0
  if(k==='armory'){house(g,-4,0,38,21,'#3f4a59','#a9a49a');oval(g,'#c9d1d5',-4,-32,7,8);oval(g,col,-4,-32,4.5,5.5);box(g,'#2f353b',24,-6,15,5);box(g,'#2f353b',28,-2,7,4);g.strokeStyle='#dfe5e7';g.lineWidth=2.5;g.beginPath();g.moveTo(-34,2);g.lineTo(-28,-22);g.moveTo(-28,2);g.lineTo(-34,-22);g.stroke()}
  if(k==='hosp'){house(g,-2,0,40,20,'#3c8a6a','#f4f1e6');box(g,'#3c8a6a',-14,-15,3.5,10);box(g,'#3c8a6a',-17.2,-11.7,10,3.5);if(lv>4)house(g,-34,2,14,11,'#3c8a6a','#f4f1e6')}
  if(k==='hall'){box(g,'#d8cfb5',-34,-4,68,6);box(g,'#f1ead6',-30,-26,60,23);for(let i=0;i<5;i++){box(g,'#fffaf0',-28+i*12.5,-26,6,23);box(g,'#cfc4a4',-24+i*12.5,-26,2,23)}poly(g,'#e8b32e',-37,-26,0,-46,37,-26);poly(g,'#c99a1e',-24,-29,0,-41,24,-29);flag(g,0,-44,20,col)}
}
export const bSprite=(k,lv,col)=>sprite('b'+k+lv+col,130,130,g=>{paintB(g,k,lv,col);paintNew(g,k,lv,col)});
export const citySprite=(lv,col)=>sprite('city'+lv+col,190,170,g=>{ // a rival or own city on the map
  oval(g,'rgba(20,40,20,.3)',0,-30,84,36);oval(g,'#a5a99f',0,-34,78,34);oval(g,'#cfd1c8',0,-39,78,34);oval(g,'#b9a578',0,-39,70,28);
  const at=(k,x,y,s)=>{g.save();g.translate(x,y);g.scale(s,s);paintB(g,k,lv,col);g.restore()};
  const roofs=['#b5482f','#96683d',col];
  [[-42,-46],[40,-46],[-22,-56],[22,-57]].forEach(([x,y],i)=>house(g,x,y,13,9,roofs[i%3]));
  at('keep',0,-30,.78);[[-50,-28],[46,-28],[-32,-17],[30,-17]].slice(0,1+Math.ceil(lv/2)).forEach(([x,y],i)=>house(g,x,y,15,10,roofs[(i+1)%3]));
  for(let i=0;i<=16;i++){const a=i/16*Math.PI;box(g,'#d9dbd2',Math.cos(a)*78-3.5,-39+Math.sin(a)*34-8,7,11)}
  tower(g,-13,-2,11,22,'#dcdcd4',col);tower(g,13,-2,11,22,'#dcdcd4',col);box(g,'#4a2f1b',-7,-14,14,13);
});
export const villSprite=(col)=>sprite('vil'+col,120,90,g=>{oval(g,'#b9a578',0,-14,50,20);house(g,-24,-20,20,13,'#b5482f');house(g,18,-24,18,12,'#96683d');house(g,-4,-4,22,14,col);flag(g,34,-4,40,col)});
export const landSprite=(b,col)=>sprite('land'+b+col,150,110,g=>{oval(g,'rgba(20,40,20,.25)',2,-10,62,24);
  if(b==='c'){oval(g,'#9ccb62',0,-14,60,24);g.strokeStyle='#8c5a31';g.lineWidth=2.5;g.beginPath();g.ellipse(0,-14,58,22,0,0,TAU);g.stroke();for(const [x,y,c] of [[-26,-14,'#7a5230'],[10,-20,'#d9c7a3'],[26,-6,'#4a3527']]){oval(g,c,x,y-6,9,5);box(g,c,x-7,y-4,2.5,8);box(g,c,x+4,y-4,2.5,8);poly(g,c,x+5,y-8,x+12,y-18,x+17,y-14,x+9,y-5)}}
  if(b==='i'||b==='xp'){const q=b==='i'?['#8a6a58','#a98775','#6d5143']:['#5d6a8a','#7d8cb0','#454f6b'];poly(g,q[0],-56,-4,-34,-44,-14,-56,10,-34,26,-46,58,-4);poly(g,q[1],-56,-4,-34,-44,-14,-56,-18,-20,-28,-4);poly(g,q[2],10,-34,26,-46,58,-4,20,-4);oval(g,'#241d1c',0,-6,12,14);const c=b==='i'?'#c9d1d5':'#6fe0f0';for(const [x,y] of [[-32,-18],[30,-20],[-20,-2],[22,-2]])poly(g,c,x-5,y,x,y-9,x+5,y,x,y+4)}
  if(b==='a'){oval(g,'#5f8f4a',0,-12,60,22);for(const [x,y,s] of [[-34,-20,1.5],[30,-24,1.6],[-8,-30,1.9],[-20,-4,1.3],[24,-4,1.4]])pine(g,x,y,s,'#1f5a44')}
  flag(g,-50,2,42,col);flag(g,52,2,42,col)});
export const crownSprite=(col)=>sprite('crown'+col,190,190,g=>{oval(g,'rgba(20,40,20,.3)',0,-18,80,32);poly(g,'#8d958c',-74,-14,-50,-44,52,-44,76,-12,40,8,-40,8);poly(g,'#a9b0a3',-74,-14,-50,-44,52,-44,60,-32,-60,-10);tower(g,-42,-22,24,58,'#e4e0d2','#c99a1e');tower(g,42,-22,24,58,'#e4e0d2','#c99a1e');tower(g,0,-28,36,88,'#f1eee2','#e8b32e');box(g,'#d6d2c4',-42,-46,84,36);oval(g,'#4a2f1b',0,-20,10,12);box(g,'#4a2f1b',-10,-20,20,12);flag(g,-54,0,52,col);flag(g,58,0,52,col)});
// A tall royal banner on a stone foot; the sign on it says which troops stand there.
export const banSprite=k=>sprite('ban'+k,100,130,g=>{oval(g,'rgba(20,40,20,.3)',0,-6,38,13);poly(g,'#8d958c',-30,-4,-22,-18,22,-18,30,-4,18,4,-18,4);poly(g,'#b4bab0',-30,-4,-22,-18,22,-18,14,-8);box(g,'#5a3b22',-2.5,-108,5,94);box(g,'#5a3b22',-25,-104,50,4);poly(g,'#7e4aaa',-23,-100,23,-100,23,-44,0,-32,-23,-44);poly(g,'#5f3485',-23,-100,-16,-100,-16,-41,-23,-44);g.strokeStyle='#e8b32e';g.lineWidth=2.5;g.beginPath();g.moveTo(-23,-44);g.lineTo(0,-32);g.lineTo(23,-44);g.stroke();oval(g,'#e8b32e',0,-110,5);
  g.save();g.translate(-15,-90);g.scale(1.25,1.25);for(const [c,q] of A2[k]){g.fillStyle=c;g.fill(q)}g.restore()});
// The High King's crown, over his army.
const crownMark=(g,x,y)=>put(g,sprite('kcrown',50,40,g=>{poly(g,'#c99a1e',-17,0,-20,-17,-9,-9,0,-22,9,-9,20,-17,17,0);poly(g,'#ffdb6e',-14,-3,-16,-12,-8,-6,0,-16,8,-6,16,-12,14,-3);oval(g,'#d63c31',0,-6,2.6);oval(g,'#fff6c8',-20,-18,2.4);oval(g,'#fff6c8',0,-23,2.6);oval(g,'#fff6c8',20,-18,2.4)}),x,y);
// Where he is about to charge: it fills up until he comes.
export function chargeMark(g,m,left){
  const q=clamp(1-left,0,1);g.fillStyle='rgba(214,60,49,.2)';g.beginPath();g.ellipse(m.x,m.y,m.r,m.r,0,0,TAU);g.fill();g.fillStyle='rgba(214,60,49,.34)';g.beginPath();g.ellipse(m.x,m.y,m.r*q,m.r*q,0,0,TAU);g.fill();
  g.strokeStyle='#ff4a35';g.lineWidth=5;g.beginPath();g.ellipse(m.x,m.y,m.r,m.r,0,0,TAU);g.stroke();
}
export const campSprite=()=>sprite('camp',100,80,g=>{oval(g,'#8a7a52',0,-10,40,16);for(const [x,y,c] of [[-20,-14,'#6b4a3a'],[18,-16,'#7d5a3f'],[-2,-4,'#5a3d33']]){poly(g,c,x-16,y,x,y-26,x+16,y);poly(g,shade(c,-.35),x-5,y,x,y-18,x+5,y)}oval(g,'#ff9a3c',26,-4,5,6);oval(g,'#ffe08a',26,-3,2.5,3);flag(g,-34,-4,34,'#33302f')});
export const nodeSprite=(r)=>sprite('n'+r,100,80,g=>{
  if(r==='w'){for(const [x,y,s] of [[-26,-16,1],[24,-18,1.1],[-6,-24,1.2]])pine(g,x,y,s,'#2f6b46');for(let i=0;i<5;i++){const x=-12+(i%3)*11+(i>2?5:0),y=-1-(i>2?8:0);box(g,'#8c5a31',x,y-9,18,9);oval(g,'#e6bd83',x,y-4.5,4.5)}}
  if(r==='f'){for(let j=0;j<4;j++)for(let i=0;i<9;i++){const x=-34+i*8+j*2,y=-24+j*8;box(g,'#b98a24',x,y-9,1.6,10);oval(g,j%2?'#f3cf55':'#e8bb3d',x+.8,y-10,2.8,5)}}
  if(r==='s'){poly(g,'#7f8b93',-36,0,-28,-22,-10,-32,4,-14,8,0);poly(g,'#aab6bd',-28,-22,-10,-32,-8,-12,-20,-6);poly(g,'#8e9aa2',0,0,8,-20,24,-24,36,-6,34,0);poly(g,'#c4ced3',8,-20,24,-24,20,-10);box(g,'#d6dee1',-14,-7,12,8)}
});
function pine(g,x,y,s,c){oval(g,'rgba(20,40,20,.25)',x+2*s,y,9*s,3*s);box(g,'#6b4427',x-1.5*s,y-6*s,3*s,6*s);for(let i=0;i<3;i++)poly(g,shade(c,i*.08),x-(10-i*2.5)*s,y-(5+i*7)*s,x,y-(19+i*6)*s,x+(10-i*2.5)*s,y-(5+i*7)*s)}
export const treeSprite=i=>sprite('t'+i,40,48,g=>i<2?pine(g,0,0,.95+i*.2,'#4b8a4f'):(oval(g,'rgba(20,40,20,.22)',2,0,10,3),box(g,'#7a5230',-1.5,-9,3,9),oval(g,'#5f9e4d',0,-17,10,10),oval(g,'#7db75f',-3,-20,6,5)));
export const rockSprite=()=>sprite('rk',40,30,g=>{poly(g,'#8fa08a',-12,0,-7,-9,3,-12,11,-3,12,0);poly(g,'#b4c1a8',-7,-9,3,-12,1,-4)});
export function rng(s){return()=>{s=s*1664525+1013904223>>>0;return s/4294967296}}
export let land=null,deco=[],woods=[],landSeed=0;
export const LM=260,LS=.7; // margin of sea painted round the island, and paint scale
export function paintLand(){
  if(land&&landSeed===G.seed)return;landSeed=G.seed;const q=rng(G.seed);
  land=land||document.createElement('canvas');const n=Math.round((W+LM*2)*LS);land.width=land.height=n;
  const g=land.getContext('2d');g.scale(LS,LS);g.translate(LM,LM);g.fillStyle='#2f7f8f';g.fillRect(-LM,-LM,W+LM*2,W+LM*2);
  const ph=[q()*6,q()*6,q()*6];
  const shore=(o)=>{g.beginPath();for(let i=0;i<=120;i++){const a=i/120*TAU,c=Math.cos(a),s=Math.sin(a),r=(W/2+50+o)/Math.max(Math.abs(c),Math.abs(s))**.72+Math.sin(a*5+ph[0])*22+Math.sin(a*9+ph[1])*13+Math.sin(a*17+ph[2])*7;g.lineTo(W/2+c*r,W/2+s*r)}g.closePath()};
  for(const [o,c] of [[78,'#3b95a2'],[46,'#58b3b5'],[18,'#ecd9a0'],[-6,'#86b858']]){shore(o);g.fillStyle=c;g.fill()}
  g.save();shore(-6);g.clip();
  for(let i=0;i<230;i++){const x=q()*W,y=q()*W,r=50+q()*150,c=['122,176,76','150,196,98','104,160,78','176,200,104'][i%4],gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${c},.5)`);gr.addColorStop(1,`rgba(${c},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  g.lineCap='round';
  const road=(a,b,k)=>{const mx=(a[0]+b[0])/2+(q()-.5)*180,my=(a[1]+b[1])/2+(q()-.5)*180;for(const [w,c] of [[k+7,'rgba(120,130,60,.35)'],[k,'#d8c188']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(...a);g.quadraticCurveTo(mx,my,...b);g.stroke()}};
  for(const l of LORDS)road([l.x,l.y],[900,900],15);
  const V=[[900,250],[1560,900],[900,1560],[240,900]];
  V.forEach((v,i)=>{road(v,[LORDS[[3,2,1,0][i]].x,LORDS[[3,2,1,0][i]].y],9);road(v,[LORDS[[2,1,0,3][i]].x,LORDS[[2,1,0,3][i]].y],9)});
  {const t=G.tw.map(k=>TW[k].tint).filter(Boolean);for(const c of t){g.fillStyle=c;g.fillRect(-LM,-LM,W+LM*2,W+LM*2)}}
  for(let i=0;i<1500;i++){const x=q()*W,y=q()*W;g.strokeStyle=i%3?'rgba(70,120,50,.45)':'rgba(230,240,150,.5)';g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+2,y-5);g.moveTo(x+4,y);g.lineTo(x+4,y-6);g.stroke()}
  g.restore();
  deco=[];woods=[];const busy=[...LORDS.slice(0,4).map(l=>[l.x,l.y,130]),...V.map(v=>[...v,85]),[900,900,130],...G.nodes.map(n=>[n.x,n.y,55]),...G.sites.map(s=>[s.x,s.y,70])];
  for(let i=0;i<70;i++){const X=60+q()*(W-120),Y=60+q()*(W-120),n=2+Math.floor(q()*7),from=deco.length;for(let j=0;j<n;j++){const x=X+(q()-.5)*110,y=Y+(q()-.5)*80;if(busy.every(b=>Math.hypot(x-b[0],y-b[1])>b[2]))deco.push({x,y,k:q()<.1?3:Math.floor(q()*3)})}wood(deco.slice(from))}
}
// Trees and rocks never move, and there are hundreds. So each group is also painted as one picture, WQ pixels to a point, for when the map is
// too far away to need more (see drawMap): a few dozen pictures in a frame instead of hundreds.
export const WQ=2;
export const drawDeco=(g,d)=>put(g,d.k<3?treeSprite(d.k):rockSprite(),d.x,d.y);
function wood(ds){
  if(!ds.length)return;const xs=ds.map(d=>d.x),ys=ds.map(d=>d.y),x=Math.min(...xs)-22,y=Math.min(...ys)-44,w=Math.max(...xs)+22-x,h=Math.max(...ys)+8-y;
  woods.push({ds,x,y,w,h,base:ys.reduce((a,b)=>a+b)/ys.length});
}
export function drawWood(g,o){
  if(!o.c){picture();o.c=document.createElement('canvas');o.c.width=Math.ceil(o.w*WQ);o.c.height=Math.ceil(o.h*WQ);const t=o.c.getContext('2d');t.scale(WQ,WQ);t.translate(-o.x,-o.y);o.ds.slice().sort((a,b)=>a.y-b.y).forEach(d=>drawDeco(t,d))}
  g.drawImage(o.c,o.x,o.y,o.c.width/WQ,o.c.height/WQ);
}
// One soldier; t is the troop type, f the way they face. Painted once and reused: four big armies together are a hundred of them in every frame.
const shadow=(g,x,y)=>put(g,sprite('shade',14,12,g=>oval(g,'rgba(20,40,20,.3)',0,0,4.5,1.8)),x,y+.5);
const man=(g,x,y,c,t,ph,mv,f)=>put(g,sprite('man'+t+f+c,48,40,g=>soldier(g,0,0,c,t,f)),x,y-(mv?Math.abs(Math.sin(ph))*2:0));
// A dashed line that runs, as one stretched picture of dashes. As a real dashed line the graphics card had to work out a new shape for it in
// every frame, and kept the old ones: with 13 armies out at 4K, lines, rings and flags as pictures took the work of a frame from 7 to 4 ms
// and the graphics memory from over 1 GB to 560 MB.
const DASH=17,DASHES=130;
export function dashLine(g,x1,y1,x2,y2,c,w,off){
  const d=Math.hypot(x2-x1,y2-y1);if(d<1)return;const s=dashes(c);g.save();g.translate(x1,y1);g.rotate(Math.atan2(y2-y1,x2-x1));const o=((off%DASH)+DASH)%DASH;
  for(let x=0;x<d;){const n=Math.min(d-x,DASH*(DASHES-1));g.drawImage(s,o*2,0,n*2,12,x,-w*1.5,n,w*3);x+=n}g.restore();
}
const strips={};
function dashes(c){let s=strips[c];if(!s){picture();s=strips[c]=document.createElement('canvas');s.width=DASH*DASHES*2;s.height=12;const g=s.getContext('2d');g.fillStyle=c;for(let i=0;i<DASHES;i++)g.fillRect(i*DASH*2,4,18,4)}return s}
function soldier(g,x,y,c,t,f){
  if(t==='t'){g.strokeStyle='#6b4527';g.lineWidth=2.2;g.beginPath();g.moveTo(x-8,y);g.lineTo(x,y-12);g.lineTo(x+8,y);g.moveTo(x-9,y-1);g.lineTo(x+9,y-1);g.stroke();
    g.strokeStyle='#a8743f';g.lineWidth=2;g.beginPath();g.moveTo(x+f*6,y-8);g.lineTo(x-f*10,y-20);g.stroke();box(g,c,x+f*6-3,y-9,6,6);oval(g,'#9aa3a6',x-f*10,y-20,2.4);return}
  if(t==='c'){oval(g,'#7a5230',x,y-5,6.5,3.5);box(g,'#5f3f25',x-5,y-4,1.8,4);box(g,'#5f3f25',x+3,y-4,1.8,4);oval(g,'#7a5230',x+f*7,y-9,2.5,2.5);y-=6}
  oval(g,c,x,y-5,3.2,4.5);oval(g,'#f0c9a0',x,y-10.5,2.5);oval(g,'#aeb6bb',x,y-11.7,2.7,1.7);
  g.strokeStyle='#5a3b22';g.lineWidth=1.2;g.beginPath();
  if(t==='a')g.arc(x+f*3,y-6,4.5,-1.3*1,1.3);else{g.moveTo(x+f*4,y);g.lineTo(x+f*5,y-15)}g.stroke();
  if(t==='i')oval(g,'#f6f7ee',x-f*2.5,y-5,2.2,3);
}
export function drawArmy(g,a,z){
  if(a.h==='king'&&!a.big){ // twice the size, in his own purple, with the crown above
    g.save();g.translate(a.x,a.y);g.scale(1.9,1.9);g.translate(-a.x,-a.y);put(g,sprite('kring',80,50,g=>{g.strokeStyle='#ffc93c';g.lineWidth=2.4;g.beginPath();g.ellipse(0,-18,34,17,0,0,TAU);g.stroke()}),a.x,a.y+16);drawArmy(g,{...a,big:1},z);g.restore();
    crownMark(g,a.x,a.y-64);tag(g,a.x,a.y-112,'High King · '+fmt(sum(a.u)),'#7e4aaa',z,'k');return}
  const c=a.big?'#7e4aaa':LORDS[a.o].c,mv=G.t-(a.mv||-9)<.15,n=sum(a.u),k=clamp(Math.round(2+n/14),2,9),ph=G.t*9+a.ph,f=a.face;
  if(a.st==='gather'||a.st==='go'&&G.t-a.ht<1||a.st==='hold');
  const u=[];let left=k;for(const t of TK){const q=n>0?Math.round((a.u[t]||0)/n*k):0;for(let i=0;i<q&&left>0;i++,left--)u.push(t)}
  if(a.sh>0){g.strokeStyle='rgba(255,201,60,.9)';g.lineWidth=3;g.beginPath();g.ellipse(a.x,a.y-6,32,20,0,0,TAU);g.stroke()}
  if(!a.o)put(g,sprite('ring',60,38,g=>{g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=2;g.beginPath();g.ellipse(0,-13,27,13,0,0,TAU);g.stroke()}),a.x,a.y+13);
  g.globalAlpha=a.st==='flee'?.55:1;
  const at=i=>[a.x-f*(6+Math.floor(i/3)*11)+((i%3)-1)*3,a.y+((i%3)-1)*8];u.forEach((t,i)=>shadow(g,...at(i)));shadow(g,a.x+f*12,a.y+1); // all shadows first: pictures of one kind in a row are drawn together
  u.forEach((t,i)=>man(g,...at(i),c,t,ph+i*1.7,mv,f));
  man(g,a.x+f*12,a.y+1,HR[a.h].col,'c',ph,mv,f);put(g,sprite('flag'+c,50,60,g=>flag(g,0,0,31,c)),a.x+f*2,a.y-2);
  g.globalAlpha=1;
  if(loadOf(a)>10){box(g,'#8c5a31',a.x-7,a.y+9,14,6);oval(g,'#e8bb3d',a.x,a.y+9,6,3)}
  if(!a.big)tag(g,a.x,a.y-42,fmt(Math.max(1,n)),c,z);
  if(a.st==='gather')bar(g,a.x,a.y+22,loadOf(a)/carry(a),'#ffc93c',z);
}
// Labels that stay the same are kept as pictures. A new picture costs graphics memory that comes back only much later, so there are at most POOL
// of them, used again and again, and a label gets one only after it was drawn KEEP times: numbers that count up or down are simply drawn.
// (Before 0.28.1 every number got a picture of its own, 90 a second with nobody touching the game.)
const POOL=160,KEEP=90,tags=new Map(),pool=[],seen=new Map();let tick=0;
export const tagFrame=()=>{tick++;if(seen.size>1500)seen.clear()}; // once a frame, before any label
export function tag(g,x,y,s,c,z,ic){
  const k=1/Math.max(.55,Math.min(z,1.1)),q=Math.min(6,Math.ceil(k*z*DPR*2)/2),id=s+c+(ic||'')+q;let t=tags.get(id);
  if(!t){const n=(seen.get(id)||0)+1;if(n>=KEEP&&document.fonts.status==='loaded')t=keepTag(id,s,c,ic,q);if(!t){seen.set(id,n);g.save();g.translate(x,y);g.scale(k,k);label(g,0,0,s,c,ic);g.restore();return}}
  t.at=tick;g.drawImage(t.e,0,0,t.pw,t.ph,x-t.w/2*k,y-15*k,t.w*k,t.h*k);
}
function keepTag(id,s,c,ic,q){
  let t;if(pool.length<POOL){picture();t={e:document.createElement('canvas')};t.e.width=t.e.height=1;pool.push(t)}
  else{t=pool.reduce((a,b)=>b.at<a.at?b:a);if(tick-t.at<2)return null;tags.delete(t.id)} // all of them are on the screen
  cx.save();cx.font=TAGF;const w=cx.measureText(s).width+52;cx.restore();const pw=Math.ceil(w*q),ph=Math.ceil(30*q),h=t.e.getContext('2d');
  if(t.e.width<pw||t.e.height<ph){t.e.width=Math.max(t.e.width,Math.ceil(pw/128)*128);t.e.height=Math.max(t.e.height,Math.ceil(ph/32)*32)}
  h.setTransform(1,0,0,1,0,0);h.clearRect(0,0,t.e.width,t.e.height);h.scale(q,q);label(h,w/2,15,s,c,ic);
  Object.assign(t,{id,pw,ph,w:pw/q,h:ph/q,at:tick});tags.set(id,t);seen.delete(id);return t;
}
const TAGF="800 13px 'Alegreya Sans',sans-serif";
function label(g,x,y,s,c,ic){
  g.save();g.translate(x,y);g.font=TAGF;const w=g.measureText(s).width+(ic?A2[ic]?32:28:14);
  g.fillStyle=c;g.beginPath();g.roundRect(-w/2,-9,w,18,9);g.fill();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.3;g.stroke();
  g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.fillText(s,-w/2+(ic?A2[ic]?25:21:7),.8);
  if(A2[ic]){g.translate(-w/2+1,-11);g.scale(.92,.92);for(const [c,q] of A2[ic]){g.fillStyle=c;g.fill(q)}}
  else if(ic){g.translate(-w/2+5,-7);g.scale(.58,.58);g.fill(P2[ic])}g.restore();
}
export function bar(g,x,y,f,c,z){const k=1/Math.max(.55,Math.min(z,1.1)),w=44*k,h=6*k;g.fillStyle='#14302c';g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,h/2);g.fill();g.fillStyle=c;g.beginPath();g.roundRect(x-w/2+1,y-h/2+1,Math.max(h-2,(w-2)*clamp(f,0,1)),h-2,h/2-1);g.fill()}
export let FX=[];export const fx=o=>{if(playing&&FX.length<80)FX.push({...o,m:o.t})};
// Other files can read these but not replace them, so they call these instead.
export const putVW=v=>VW=v,putVH=v=>VH=v,putDPR=v=>DPR=v,putFX=v=>FX=v;
