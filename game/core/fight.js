// Battles, sieges, and how a match ends.
import {clamp,clock,dist,fmt} from './base.js';
import {G,id,me,opt,prac,sum} from './state.js';
import {ui} from './hooks.js';
import {BAND,BLESS,FOOT,HR,K,LORDS,TK,TR,TREB,dif,has,isFinal,perk,tw,wallMax,zero} from './data.js';
import {byId} from './crew.js';
import {addXp,carry,gain,gk,gp,gs,heroOf,isGov,landHit,loadOf,lordOf,siteCap} from './rules.js';

// ---------- Fighting ----------
const OPEN=1.8; // how much harder the High King is hit after a charge that missed
// A rival whose joint attack you beat is shaken for SHOCK.len seconds: the city hits and holds only this well. Until 0.29.2 it was as strong as ever 15 seconds
// later, with as many troops as you and behind walls, and nobody could take a city on the last isle on Legend.
export const SHOCK={len:90,k:.5},shaken=l=>Math.max(0,(l.shock||0)-G.t),shock=(e,k)=>k==='city'&&e.shock>G.t?SHOCK.k:1;
export const units=(e,k)=>k==='city'?{i:e.tr.i+e.mil,a:e.tr.a,c:e.tr.c,t:e.tr.t||0}:e.u;
const kindOf=e=>e.b?'city':e.h?'army':'site';
export function atkOf(e,k){
  const l=k==='city'?e:e.o>=0?lordOf(e):null;let m=l?1+.06*Math.max(0,l.b.smithy-1):1;
  const h=k==='army'?heroOf(e):k==='city'?e.gov:null;if(h)m*=(1+.03*(h.lv-1))*(1+.15*perk(h,'dmg'));if(k==='army'&&l)m*=(1+gp(l,'sunt')/2)*(l.id===0?1+.03*(G.stars||0)+(has(l,'final')?.1:0):1);
  if(l&&!l.id&&G.free)m*=BLESS;if(e.royal&&G.king)m*=G.king.f*G.king.rage; // the High King's men fight like a leader's
  return m*shock(e,k);
}
export const defOf=(e,k)=>shock(e,k)*(e.royal&&G.king?G.king.def/(G.t<G.king.open?OPEN:1):1)*(k==='army'?1+gs(heroOf(e),'def'):k==='city'?(1+.08*e.b.walls)*(1+(isGov(e,'sunt')?.2:0)+.08*gk(e,'guard')):k==='site'&&e.k!=='camp'?1.15:1);
const trebHit=(e,k,vk)=>k!=='army'||e.st==='hold'&&e.tg.k==='site'?TREB.guard:vk==='army'?TREB.field:TREB.siege;
export const wallHit=(e,u=e.u)=>K.siege*(sum(u)+(TREB.wall-1)*u.t)*atkOf(e,'army')*(e.h==='deme'?1.5:1); // damage to walls a second
export function eff(e,k,u,v,vk){ // troops u of e hitting troops v, who are an army, a site or a city (vk)
  const n=sum(v)||1,m=sum(u)||1,h=k==='army'?heroOf(e):null,lead=h?HR[h.k].t:k==='city'?{wuze:'a',zhen:'c'}[e.gov&&e.gov.k]:null,l=k==='city'?e:e.o>=0?lordOf(e):null;let s=0;
  for(const t of TK)s+=(u[t]||0)*(t==='t'?trebHit(e,k,vk):1)*(lead===t?h?1.25:1.5:1)*(h?1+gs(h,t):1)*(l?landHit(l,t):1)*(1+.4*(v[TR[t].beats]||0)/n);
  if(h){const w=h.k;if(w==='deme'&&vk!=='army')s*=1.2;if(w==='khut'&&vk==='army')s*=1.25;if(w==='hann'&&FOOT.every(t=>(u[t]||0)>=m*.15))s*=1.2;if(w==='spar'&&e.n0)s*=1+.3*clamp(1-m/e.n0,0,1)}
  return s*atkOf(e,k);
}
export const power=(e,k)=>sum(units(e,k))*atkOf(e,k)*defOf(e,k);
export function strike(a,ak,b,bk,dt){
  const ua=units(a,ak),ub=units(b,bk);if(sum(ua)<.5)return;
  b.hit=a.id;b.hk=ak;b.ht=G.t;
  if(G.t<(a.stun||0)||a.royal&&a.k!=='ban'&&G.king&&G.t<G.king.open)return; // surrounded by Hannibal, or the High King after a charge that missed
  const hit=K.hit*eff(a,ak,ua,ub,bk)**.75;let d=hit*dt;const gov=ak==='city'?a.gov:null;
  if(gov||ak==='army'&&a.o!==BAND){ // a city under its Governor strikes back too
    const h=gov||heroOf(a);a.rage=(a.rage||0)+dt*9*(1+gs(h,'rage'));
    if(a.rage>=100){a.rage=0;const f=h.k;
      if(f==='bram')a.sh=5+h.sr;
      else if(f==='saca'){a.seen=a.seen||zero();for(const t of TK){const b=Math.max(0,(a.lost[t]||0)-a.seen[t])*(.35+.06*h.sr);a.u[t]+=b;a.lost[t]-=b;a.seen[t]=a.lost[t]}} // only those who fell since the last time (seen), or her army would never run out
      else if(f==='hann')b.stun=G.t+3+.5*h.sr;
      else if(f==='spar')a.fury=G.t+6+h.sr;
      else if(f==='khut')d+=hit*2+sum(ub)*(.06+.012*h.sr);
      else d+=hit*(5+1.5*h.sr)*(f==='deme'&&bk!=='army'?1.4:1);
      ui.fx({k:'skill',x:a.x,y:a.y-34,t:1.3,s:gov?'Sally':HR[f].sk.split(':')[0],c:'#ffc93c'});if(!(gov?a.id:a.o))ui.sfx('skill')}
    if(G.t<(a.fury||0))d*=1.5;
  }
  hurt(b,bk,d,a,ak);
}
// Several armies at one city or place are all hit at once. The blows are divided, but together they are more: n armies take n to the power ALL
// times what one would. Until 0.29.1 only one of them was hit, so the others fought for nothing: three rivals together took any city.
// At .2 the forecast, which counts them as one army, stays true. At .4 it promised wins that were lost.
export const DEFEND={all:.2};
export function sweep(e,k,near,dt,all=DEFEND.all){const q=near.length**(all-1);for(const x of near)strike(e,k,x,'army',dt*q)}
// Trebuchets in a city fire at whoever marches on it, before they reach the walls. Until 0.29.1 a garrison of them was hardly better than any other.
// Each one more adds less, or a city full of them could not be attacked: 50 fell about 26 in a second, 100 about 40, 400 about 90.
const stones=(l,t)=>shock(l,'city')*t**.6*TREB.stone*(1+.06*Math.max(0,l.b.smithy-1));
export function volley(l,near,dt){
  const t=Math.floor(l.tr.t||0);if(t<1||!near.length)return;const a=near.reduce((p,q)=>dist(q,l)<dist(p,l)?q:p);hurt(a,'army',stones(l,t)*dt,l,'city');
  if(G.t>(l.shot||0)){l.shot=G.t+.45;ui.fx({k:'stone',x0:l.x,y0:l.y-60,x:a.x+(G.t*37%24)-12,y:a.y-6,t:.7});if(!l.id||!a.o)ui.sfx('hit')}
}
// What that costs an army that marches there, for the forecast. 1.35: several armies don't arrive at once, which costs them more (measured).
export const shelling=(l,m)=>stones(l,Math.floor(l.tr.t||0))*(TREB.range-76)/K.speed*1.35/defOf(m,'army');
export function hurt(b,k,d,src,sk){
  if(b.safe)return; // the High King on his way back to the throne
  d/=defOf(b,k);if(b.sh>0)d*=.5;
  const l=sk==='army'?lordOf(src):null;if(l)addXp(l,heroOf(src),d*.9);if(sk==='city'&&src.gov)addXp(src,src.gov,d*.9);
  if(l&&src.h==='spar')src.join=(src.join||0)+Math.min(d,sum(units(b,k)))*.15; // some of the beaten follow him home (dock). They don't fight on the way, or his army would never run out
  let fell=null;if(k==='city'){if(isGov(b,'flor'))fell=b.fell=b.fell||zero();const m=Math.min(b.mil,d);b.mil-=m;d-=m;b=b.tr}
  const u=k==='army'||k==='site'?b.u:b,n=sum(u);if(n<=0)return;
  const f=Math.min(1,d/n);
  for(const t of TK){const q=u[t]*f;u[t]-=q;if(fell)fell[t]+=q*.4;if(k==='army')b.lost[t]=(b.lost[t]||0)+q;if(k==='site'&&b.g)b.g[t]*=1-f}
  if(k==='army'&&b.h!=='king'&&sum(b.u)<Math.max(1,b.n0*.15))rout(b,src,sk);
}
// Battles you won: a rival's army beaten or driven off by your army, your city or a place of yours, once for each army, and every place or city taken from a rival.
const mine=(e,k)=>k==='city'?e.id===0:e.o===0;
function beaten(a){if(a.o<1||a.o===BAND||a.beat)return;a.beat=1;G.st.wins++}
export function drove(a){ // a rival gives up a fight and goes home: a win too, if it was you they were fighting
  if(G.t-a.ht>3)return;const e=a.hk==='city'?G.lords[a.hit]:byId(a.hk==='site'?G.sites:G.armies,a.hit);if(e&&mine(e,a.hk))beaten(a)}
function rout(b,src,sk){
  if(b.o>0&&b.o!==BAND&&b.st!=='flee'&&mine(src,sk)){const l=G.lords[b.o];l.hunt=Math.min(4,(l.hunt||0)+1)} // they learn from it: see think
  b.st='flee';b.sh=0;b.join=0;if(mine(src,sk))beaten(b);
  if(sk==='army'){
    let room=carry(src)-loadOf(src);for(const r in b.load){const q=Math.min(room,b.load[r]);if(q>0){src.load[r]+=q;room-=q}}
    {const w=lordOf(src).mat,q=2+Math.floor(b.n0/25);w.iron+=q;w.hide+=q}
    if(!src.o&&b.o===BAND)G.st.raids++;
    if(b.o!==BAND&&src.o!==BAND)G.lords[b.o].grudge[src.o]+=1;
  }
  b.load={f:0,w:0,s:0};
  if(b.o===BAND){b.dead=true;if(sk==='army'&&!src.o)ui.toast(`${HR[src.h].n} wiped out the raiders`);return}
  if(!b.o)ui.toast(`${HR[b.h].n}'s army was beaten and is falling back`,b,1);
  else if(mine(src,sk)){const l=G.lords[b.o],weak=b.host&&l.alive&&!tw('crown');if(weak)l.shock=G.t+SHOCK.len;
    ui.toast(`${sk==='army'?HR[src.h].n:sk==='city'?'Your city':src.n} beat ${LORDS[b.o].n}'s army${weak?`. ${LORDS[b.o].n}'s city is shaken for ${clock(SHOCK.len)}: strike now!`:''}`,weak?l:undefined)}
}
export const sum3=x=>x.f+x.w+x.s;
export function siteFalls(a,s){
  if(a.o===BAND){ // raiders drive the owner out and stay, so it is neutral again
    if(!s.o)ui.toast(`Bandits overran ${s.n}!`,s,1);s.o=-1;s.g=null;s.u={...a.u};a.dead=true;a.st='flee';return}
  const l=G.lords[a.o],h=heroOf(a);
  if(s.k==='ban'){ // one of the High King's banners, see king.js
    addXp(l,h,150);G.sites=G.sites.filter(x=>x!==s);a.st='home';const n=G.sites.filter(x=>x.k==='ban').length;ui.toast(`${s.n} has fallen! ${n?`${n} left`:'The High King stands alone'}`,s);ui.sfx('win');return;
  }
  if(s.k==='camp'){
    addXp(l,h,25*s.lv);const more=(h.k==='khut'?1.5:1)*(has(l,'bandit')?1.25:1),v=Math.round((60+35*s.lv)*more);for(const r in a.load)a.load[r]+=v+(s.loot?s.loot[r]:0);const got=s.loot?sum3(s.loot):0;s.loot=null;
    const M={iron:Math.ceil((2+s.lv)*more),hide:Math.ceil((2+s.lv)*more),gem:Math.ceil(s.lv/2*more)};for(const k in M)l.mat[k]+=M[k];
    s.back=G.t+70;if(!a.o){G.st.camps++;ui.toast(`Camp beaten: ${v} of each resource, ${M.iron} iron, ${M.hide} hide, ${M.gem} gem${M.gem>1?'s':''}${got>=1?`, and ${fmt(got)} stolen goods`:''}`);ui.sfx('win')}
    a.st='home';return;
  }
  if(s.o>=0)G.lords[s.o].grudge[a.o]+=1.5;if(!a.o&&s.o>0)G.st.wins++;
  if(s.o===0)ui.toast(`${LORDS[a.o].n} took ${s.n} from you!`,s,1);
  else if(!a.o){ui.toast(`${s.n} is yours`,s);ui.sfx('win')}
  else if(s.k==='crown')ui.toast(`${LORDS[a.o].n} took the Crown Keep!`,s,1);
  s.o=a.o;s.g=null;if(s.k==='vil')s.cap=siteCap(s,l);{const g=s.k==='vil'?2:1;s.u={i:s.cap*.12*g,a:s.cap*.1*g,c:s.cap*.08*g,t:0}}addXp(l,h,60);
  if(!a.o)G.st.vils++;
  if(s.k==='crown'&&tw('bandit')&&!a.o)end(true,isFinal()?'The High King has fallen.':'The outlaw king has fallen.');
  if(s.k==='crown'){G.crown={o:a.o,t:0,sc:G.crown.sc};a.st='hold'}else a.st='home';
}
export function cityFalls(a,c){
  if(a.h==='king'){c.alive=false;return end(false,'The High King took your city.')}
  const l=G.lords[a.o];c.alive=false;if(!a.o&&c.id)G.st.wins++;
  for(const r in l.res)gain(l,r,c.res[r]*.6);
  G.armies=G.armies.filter(x=>{if(x.o===c.id)return false;return true});
  for(const s of G.sites)if(s.o===c.id){s.o=-1;s.g=null;if(s.k==='crown')G.crown={o:-1,t:0,sc:G.crown.sc}}
  G.sites.push({id:id(),k:'vil',n:(c.id?LORDS[c.id].n+'’s old city':'Your old city'),x:c.x,y:c.y,r:'f',o:a.o,cap:45,u:{i:15,a:10,c:5},hit:0,ht:-99});
  for(const x of G.armies)if(x.tg&&x.tg.k==='city'&&x.tg.id===c.id)x.st='home';
  if(!c.id)end(false,`${LORDS[a.o].n} took your city.`);
  else{ui.toast(a.o?`${LORDS[a.o].n} destroyed ${LORDS[c.id].n}'s city`:`${LORDS[c.id].n}'s city has fallen!`,c);ui.sfx('win');
    if(G.lords.every(x=>!x.id||!x.alive)&&me().alive){if(!isFinal())end(true,'Every rival city has fallen.')}} // on the last isle the High King wakes: see king.js
}
export function sack(a,c){ // a first defeat costs you supplies, not the island
  G.sacks=(G.sacks||0)+1;c.warT=G.t;c.truce=G.t+600;c.wall=wallMax(c.b.walls)*.6;c.ht=-99;
  for(const r in c.res)c.res[r]*=.6;
  for(const x of G.armies)if(x.tg.k==='city'&&x.tg.id===c.id&&x.o!==c.id)x.st='home';
  ui.toast(`${a.h==='king'?'The High King':LORDS[a.o].n} sacked your city and took supplies!${G.sacks<dif().sacks?'':' The next breach ends your rule.'}`,c,1);
}
export function end(win,why){if(G.over||prac()||(win&&G.free))return;G.over={win,why};if(win&&isFinal()){opt.crowned=Math.max(opt.crowned??-1,G.diff);ui.saveOpt()}ui.sfx(win?'win':'lose')}
