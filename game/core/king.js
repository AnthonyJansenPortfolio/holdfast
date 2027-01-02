// The High King's fight on the last isle, in three acts. It starts when the third rival city falls (king, called by step).
// 1: three banners, each of one kind of troops. 2: he rides at the player's city. 3: his last stand on the High Throne.
// Before 0.29.0 the throne was a pile of plain guards: the owner farmed 136 camps in peace, sent everyone, and won easily on Legend.
import {clock,dist,fmt} from './base.js';
import {G,id,me,sum} from './state.js';
import {ui} from './hooks.js';
import {BAND,THRONE,TK,TR,zero} from './data.js';
import {crownOf} from './crew.js';
import {atkOf,cityFalls,defOf,hurt,sack,strike,units,wallHit} from './fight.js';

// RIDE: seconds until he rides, whatever still stands. MARK: seconds between the warning on the ground and the charge. R0: how wide the charge is.
// STAND: seconds his last stand may take before he rides at the city again, so that nobody can sit it out.
// WIND: seconds he is open after a charge that hit nobody: he can't hit back and is hit harder (OPEN in fight.js).
export const RIDE=300,MARK=6,R0=135,WIND=8,STAND=200;
// What a difficulty changes: f, how well his men fight next to the player's best leader. def: how much of a blow they shrug off, so that the fight lasts. hit: the part of an army a charge kills. gap: seconds between charges.
export const KING=[{f:.05,def:3.5,hit:.2,gap:22},{f:.06,def:5,hit:.26,gap:20},{f:.07,def:6,hit:.32,gap:18},{f:.08,def:7.2,hit:.38,gap:17},{f:.09,def:8.4,hit:.44,gap:15},{f:.1,def:9.9,hit:.5,gap:14}]; // tuned with tools/king.js. diffText says hit
const BANNERS=[['i','Banner of Iron','a'],['a','Banner of the Bow','c'],['c','Banner of the Horse','i']]; // what stands there, its name, and what beats it
export const weak=s=>TR[BANNERS.find(b=>b[0]===s.kind)[2]].n.toLowerCase();
const all=()=>THRONE(G.diff)+12*Math.min(60,G.t/60); // all his men
// What the player reads about it: the line at the top, and a target.
export function kingLine(){const K=G.king,n=banners().length;return K.mark?`He charges in ${Math.max(1,Math.ceil(K.mark.t-G.t))}: get out of the circle!`:G.t<K.open?`He is open for ${Math.ceil(K.open-G.t)}: strike now!`:K.act===1?`High King: ${n} banner${n===1?'':'s'} left, he rides in ${clock(K.t+RIDE-G.t)}`:K.act===2?`High King: ${fmt(kingLeft())} men${kingArmy()&&kingArmy().st==='go'?'':', regrouping'}`:!K.up?'High King: falling back':`Last stand: ${fmt(kingLeft())} men, fury +${Math.round((K.rage-1)*100)}%`}
export const banners=()=>G.sites.filter(s=>s.k==='ban'),kingArmy=()=>G.armies.find(a=>a.h==='king');
export const kingLeft=()=>{const a=kingArmy(),s=crownOf();return Math.floor(a?sum(a.u):sum(s.u))};
const mix=n=>({i:n*.38,a:n*.35,c:n*.27,t:0});

function rise(){
  const s=crownOf(),l=me(),best=Math.max(...l.heroes.map(h=>atkOf({o:0,h:h.k},'army')));
  G.king={act:1,t:G.t,f:best*KING[G.diff].f,def:KING[G.diff].def,open:0,rage:1,next:0,mark:null,full:all()*.62};G.crownAt=1e9;s.royal=1;s.u=mix(G.king.full);s.cap=G.king.full;
  for(const [k,n] of BANNERS){const p=place(),u=zero();u[k]=all()*.2;G.sites.push({id:id(),k:'ban',kind:k,royal:1,n,x:p.x,y:p.y,o:-1,cap:u[k],u,hit:0,ht:-99})}
  ui.scene('The High King wakes',`Three banners call his men. Break them before he rides out in ${RIDE/60} minutes, or they join him`,s);
}
// Around the throne, away from everything else and from each other.
function place(){
  let best=null,far=-1;const E=[...G.sites,...G.nodes,...G.lords.filter(l=>l.alive)];
  for(let a=0;a<48;a++)for(const r of [330,400,470]){const p={x:900+Math.cos(a/48*Math.PI*2)*r,y:900+Math.sin(a/48*Math.PI*2)*r},d=Math.min(...E.map(e=>dist(p,e)*(e.k==='ban'?.28:1)));if(d>far){far=d;best=p}}
  return best;
}
function ride(){
  const K=G.king,s=crownOf(),late=banners(),u=s.u;for(const b of late)for(const t of TK)u[t]=(u[t]||0)+(b.u[t]||0);G.sites=G.sites.filter(x=>x.k!=='ban');
  for(const a of G.armies)if(!a.o&&a.tg.k==='site'&&!G.sites.some(x=>x.id===a.tg.id))a.st='home';
  const n=sum(u),again=K.act===3;K.act=2;K.rage=1;K.t=G.t;K.next=G.t+14;K.full=n;s.u=zero();s.cap=0;
  G.armies.push({id:id(),o:BAND,h:'king',royal:1,from:s.id,hx:s.x,hy:s.y,x:s.x,y:s.y+40,u,n0:n,lost:zero(),load:{f:0,w:0,s:0},st:'go',tg:{k:'city',id:0},pc:.38,rage:0,sh:0,hit:0,ht:-99,face:1,ph:0});
  for(const a of G.armies)if(!a.o&&a.tg.k==='site'&&a.tg.id===s.id)a.st='home';
  ui.scene(again?'The High King rides again':'The High King rides out',late.length?`${late.length} banner${late.length>1?'s':''} joined him. He comes for your city with ${fmt(n)} men`:`He comes for your city with ${fmt(n)} men. Get out of the red circles before he charges`,s);
}
function stand(a){ // he is back on his throne
  const K=G.king,s=crownOf();s.u=mix(sum(a.u)+K.full*.22);s.cap=sum(s.u);K.full=s.cap;K.t=G.t;K.next=G.t+12;K.up=1;a.dead=true;G.crownAt=G.t;
  for(const x of G.armies)if(!x.o&&x.tg.k==='army'&&x.tg.id===a.id){x.tg={k:'site',id:s.id};x.st='go'}
  ui.scene('The last stand','The gates are open. He grows more furious every second: finish him!',s);
}
// His army, in place of tickArmy: he fights whoever is near, all of them at once, and goes on to the city when nobody is.
export function tickKing(a,dt,move){
  const K=G.king,s=crownOf(),c=me();
  if(K.act===3){if(move(a,s.x,s.y+30,14,dt))stand(a);return}
  if(a.st==='hold'){if(G.t>a.wait){a.st='go';ui.toast('The High King rides at your city again!',a,1)}}
  const near=G.armies.filter(x=>!x.o&&!x.dead&&x.st!=='flee'&&dist(x,a)<(x.st==='home'?60:115));
  if(near.length){sweep(a,'army',near,dt);return}
  if(a.st==='home'){if(move(a,s.x,s.y+40,14,dt)){a.st='hold';a.wait=G.t+45}return}
  if(a.st!=='go'||!move(a,c.x,c.y,76,dt))return;
  if(G.t-c.ht>20)ui.toast('The High King is at your city!',c,1);
  if(sum(units(c,'city'))>=1)strike(a,'army',c,'city',dt);
  else{c.hit=a.id;c.hk='army';c.ht=G.t;c.wall-=wallHit(a)*.5*dt;if(c.wall<=0)(G.sacks||0)<KSACK()?sack(a,c):cityFalls(a,c)}
}
const KSACK=()=>G.diff>3?1:2;
// Several armies at once do not share his blows: each takes most of them.
function sweep(e,k,near,dt){const q=near.length**-.35;for(const x of near)strike(e,k,x,'army',dt*q)}
function charge(at){
  const K=G.king,D=KING[G.diff],m=K.mark;
  if(m){if(G.t<m.t)return;K.mark=null;K.next=G.t+D.gap*(K.act===3?.75:1);let n=0;
    for(const x of [...G.armies])if(!x.o&&x.st!=='flee'&&dist(x,m)<m.r){n++;hurt(x,'army',sum(x.u)*D.hit*defOf(x,'army'),crownOf(),'site')}
    if(!n)K.open=G.t+WIND;
    ui.fx({k:'skill',x:m.x,y:m.y-30,t:1.4,s:n?'Charge!':'He is open!',c:n?'#ff6a55':'#9be070'});ui.sfx(n?'alert':'coin');return}
  if(G.t<K.next)return;const T=G.armies.filter(x=>!x.o&&x.st!=='flee'&&x.st!=='home'&&dist(x,at)<380).sort((p,q)=>sum(q.u)-sum(p.u))[0];if(!T)return;
  K.mark={x:T.x,y:T.y,r:R0,t:G.t+MARK};ui.sfx('alert');if(!K.told){K.told=1;ui.toast('He will charge the red circle. Move your armies out!',T,1)}
}
export function king(dt){
  if(!G.king){if(!G.free&&!G.over&&me().alive&&G.lords.every(l=>!l.id||!l.alive))rise();return}
  const K=G.king,s=crownOf();
  if(K.act===1){if(!banners().length||G.t>K.t+RIDE)ride();return}
  const a=kingArmy();
  if(K.act===2){
    if(sum(a.u)<=K.full*.48){K.act=3;a.safe=1;a.pc=1.5;a.st='go';K.mark=null;ui.toast('The High King falls back to his throne!',a,1);return}
    charge(a);return}
  if(!K.up)return;
  K.rage=Math.min(1.6,K.rage+.004*dt);
  if(G.t>K.t+STAND){G.crownAt=1e9;K.up=0;K.mark=null;return ride()}
  const near=G.armies.filter(x=>!x.o&&!x.dead&&x.st==='go'&&x.tg.k==='site'&&x.tg.id===s.id&&dist(x,s)<100);if(near.length>1)sweep(s,'site',near.filter(x=>x.id!==s.hit),dt);
  charge(s);
}
