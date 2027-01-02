// What everything costs, makes and allows, and the orders a lord can give.
import {R,dist} from './base.js';
import {G,id,me,opt,sum} from './state.js';
import {ui} from './hooks.js';
import {BAND,BL,GEAR,HR,K,LORDS,MAKES,MAT,MAXL,PLOT,RES,SLOT,TK,TR,TREB,cold,has,perk,perkAll,perkPts,perkTip,perksOf,storeCap,wealth,zero} from './data.js';
import {find,tally} from './crew.js';

// ---------- Rules ----------
export const bcost=(k,l,have=0)=>Object.fromEntries(Object.entries(BL[k].cost).map(([r,v])=>[r,Math.round(v*(l?1.48**(l-1):1+have*1.2)/5)*5])); // level 0: a new one, dearer for each you have
export const btime=(k,l)=>Math.min(180,BL[k].t*1.33**Math.max(0,l-1)); // never more than 3 minutes
export const at=(l,p)=>l.bl.find(x=>x.p===p),countB=(l,k)=>l.bl.filter(x=>x.k===k).length;
export const plotsAt=n=>Math.min(PLOT.length,6+2*n),plots=l=>plotsAt(l.b.keep), // two more with every Keep level, so all are open at level 8
 builders=l=>1+(l.b.keep>=4)+(l.b.keep>=9)+has(l,'home');
export const capOf=l=>Math.max(600,l.bl.reduce((s,x)=>s+(x.k==='store'&&x.l?storeCap(x.l):0),0))*(has(l,'winter')?1.3:1);
export const makes=(k,lv)=>1.1*(k==='quarry'?.75+.675*lv:1.05+.75*lv); // the 1.1 stands in for the bonus for neighbors of the same kind, removed in 0.21.0
const can=(l,c,m=1)=>Object.entries(c).every(([r,v])=>l.res[r]>=v*m);
const pay=(l,c,m=1)=>{for(const r in c)l.res[r]-=c[r]*m};
const roomFor=(l,r)=>Math.max(0,capOf(l)-l.res[r]);
export const gain=(l,r,v)=>{l.res[r]=Math.max(0,Math.min(Math.max(l.res[r],capOf(l)),l.res[r]+v))};
const inc=l=>l.id?wealth(G.diff,G.isl,G.tw||['home']):1;
export function rate(l,r){
  const g=1+gp(l,'tam')+.04*gk(l,'rich'),z=(1+3*gp(l,'zhen'))*(has(l,'crown')?1.25:1),ice=r==='f'&&cold();let v=.3;if(!ice)for(const x of l.bl)if(x.l&&MAKES[x.k]===r)v+=makes(x.k,x.l)*g;
  for(const s of G.sites)if(s.o===l.id&&s.k==='vil')v+=(s.r===r?3:1)*z;
  v*=inc(l);return ice?v-troopsAll(l)*(isGov(l,'wuze')?.01:.02):r==='f'?v-Math.max(0,troopsAll(l)-100)*(isGov(l,'wuze')?.005:.01):v; // big armies eat
}
export const troopRoom=l=>60+40*l.b.barracks+15*l.b.keep;
// The share of an army's fallen who recover when it gets home.
export const mends=(l,a)=>Math.min(.85,K.wound+.02*l.b.hosp+.15*perk(heroOf(a),'heal')+gs(heroOf(a),'heal')+1.5*gp(l,'flor')+(a.h==='saca'?.2:0));
// Places kept for the fallen who will recover, so that training can't fill them first. Sacagawea's skill may bring back any of hers.
export const fallen=l=>{let n=l.fell?sum(l.fell):0;for(const a of armyOf(l))for(const t of TK){const u=a.u[t]||0,x=a.lost&&a.lost[t]||0;if(x>0)n+=Math.max(0,Math.floor(u+x*(a.h==='saca'?1:mends(l,a))+.3)-u)}return n};
export const space=l=>Math.max(0,Math.floor(troopRoom(l)-troopsAll(l)-fallen(l)+.001)); // how many more may be trained
export const armyOf=(l)=>G.armies.filter(a=>a.o===l.id);
// Troops of each type away from home: in armies, posted at sites, or walking back from one.
export const away=l=>{const u=zero();for(const x of [...armyOf(l).map(a=>a.u),...G.sites.filter(s=>s.o===l.id&&s.g).map(s=>s.g),...(l.back||[]).map(b=>b.u)])for(const t of TK)u[t]+=x[t]||0;return u};
export const troopsAll=l=>sum(l.tr)+sum(away(l))+(l.tq?l.tq.n:0);
// Villages and lands defend themselves with a small militia (cap). Anything more is troops their owner posts there: s.g, which is also counted in s.u.
export const siteCap=(s,l)=>(s.b?45:30)+(s.b?6:4)*l.b.keep;
export function post(a,s){s.g=s.g||zero();sum(s.u);for(const t of TK){const n=Math.floor(a.u[t]||0);s.g[t]+=n;s.u[t]+=n;a.u[t]=0}a.drop=0;a.st='home'}
export function unpost(l,s){if(s.o!==l.id||!s.g||sum(s.g)<1)return 0;const u=zero();sum(s.u);for(const t of TK){u[t]=Math.floor(s.g[t]);s.u[t]=Math.max(0,s.u[t]-s.g[t])}s.g=null;(l.back=l.back||[]).push({u,t:dist(l,s)/(K.speed*(u.t?TREB.pace:1))});return sum(u)}
// The Governor stays in the city and works from the first minute. govP is their strength: 10%, plus 1% a level and 2% a skill rank.
export const govP=h=>.1+.01*h.lv+.02*h.sr;
export const isGov=(l,k)=>!!l.gov&&l.gov.k===k,gp=(l,k)=>isGov(l,k)?govP(l.gov):0,gk=(l,k)=>l.gov?perk(l.gov,k):0; // strength of Governor k, and their perks
export const trCost=(l,t)=>{const m=t==='t'&&isGov(l,'arch')?.5:1-.75*gp(l,'wuze');return m===1?TR[t].cost:Object.fromEntries(Object.entries(TR[t].cost).map(([r,v])=>[r,Math.max(1,Math.round(v*m))]))};
const ownerOf=h=>G.lords.find(l=>l.heroes.includes(h))||NOBODY;
export const milMax=l=>12*l.b.walls*(isGov(l,'arch')?1.5:1);
// Four leaders with a Governor behind them command as many troops as six heroes used to.
export const armyCap=(l,h)=>Math.round((35+10*l.b.keep+6*h.lv)*(l.gov?1.25:1)*(1+.06*perk(h,'size')+gs(h,'size')+(h.k==='hann'?.15:0)));
export const pace=(h,u)=>K.speed*(cold()?.75:1)*(1+gp(ownerOf(h),'zhen'))*(u&&u.t>=1?TREB.pace:1)*(h.k==='isol'?1.25:1)*(1+.12*perk(h,'spd')+gs(h,'spd'));
export const heroOf=a=>a.o===BAND?RAIDER:G.lords[a.o].heroes.find(h=>h.k===a.h);
const RAIDER={k:'raid',lv:1,xp:0,p:{},g:{},sr:0},NOBODY={id:BAND,alive:true,land:{},mat:{},b:{smithy:0,hosp:0,keep:1}};
export const lordOf=a=>a.o===BAND?NOBODY:G.lords[a.o];
// What a level costs. From level 20 on it stays the same: until 0.29.2 it kept growing, and on the last isle a level took about 20 minutes.
export const xpNeed=lv=>Math.round(45*Math.min(20,lv)**1.5);
// Leaders who are behind your best one learn faster, for each level they are behind. Without it whoever fights least never catches up: the owner's gatherer was 9 levels behind after 7 isles.
export const CATCH=.12,catchUp=(l,h)=>l.heroes.includes(h)?CATCH*Math.max(0,Math.max(...l.heroes.map(x=>x.lv))-h.lv):0;
export const tierCap=(isl=G.isl)=>Math.min(5,2+isl); // best gear tier and skill rank: 3 on the first island, 1 more on each after it. Better things already owned are kept
export const CARRY=100,BAGS=4; // most of each material, and spare pieces of gear, that sail along or survive a defeat
export const lvCap=(isl=G.isl)=>Math.min(30,10+5*isl); // 15 on the first island, 5 more on each after it. Heroes already above it keep their level
export function addXp(l,h,v){if(l===NOBODY)return;if(l.gov&&h!==l.gov){addXp(l,l.gov,v*.3);v*=1+2*gp(l,'flor')+.08*gk(l,'teach')} // the Governor learns along with every leader
  if(h.lv>=lvCap())return;h.xp+=v*(1+gs(h,'xp'))*(l.land.xp?1.25:1)*(1+catchUp(l,h));while(h.lv<lvCap()&&h.xp>=xpNeed(h.lv)){h.xp-=xpNeed(h.lv);h.lv++;if(l.id||G.auto){if(perkPts(h)>0){const k=Object.keys(perksOf(h))[Math.floor(R()*5)];h.p[k]=perk(h,k)+1}}else{const k=opt.perks&&perkPts(h)>0?perkTip(h):'';if(k)perkAll([h]);ui.toast(`${HR[h.k].n} reached level ${h.lv}`+(h.lv===lvCap()&&h.lv<30?', the highest on this isle':'')+(k?`, and picked ${perksOf(h)[k][0]}`:perkPts(h)>0?'. Tap here to pick a perk':''),perkPts(h)>0?()=>ui.openPerks(h.k):null)}}if(h.lv>=lvCap())h.xp=0}
export const hauls=(k,t)=>TR[t].carry*(k==='wren'&&t==='a'?2:1),holds=(u,k)=>TK.reduce((n,t)=>n+(u[t]||0)*hauls(k,t),0),works=u=>TK.reduce((n,t)=>n+(u[t]||0)*TR[t].work,0);
export const carry=a=>holds(a.u,a.h)*(a.h==='saca'?1.4:1)*(1+gp(lordOf(a),'tam')+.15*perk(heroOf(a),'gath')+gs(heroOf(a),'carry')),loadOf=a=>a.load.f+a.load.w+a.load.s;
export const gRate=(l,h,u)=>(5+works(u)*.07)*(h.k==='saca'?1.5:h.k==='bram'?1+.4*(u.i||0)/(sum(u)||1):1)*(1+.02*h.lv)*(1+.15*perk(h,'gath')+gs(h,'gath'))*inc(l);
// Why a building can't go up a level right now, or '' if it can.
export function whyNot(l,x){
  if(x.l>=MAXL)return'Fully upgraded';
  if(x.k!=='keep'&&x.l>l.b.keep)return`Needs Keep level ${x.l}`;
  if(l.q.some(q=>q.p===x.p))return'Under construction';
  const c=bcost(x.k,x.l);if(Object.values(c).some(v=>v>capOf(l)))return'Needs more storage';
  if(l.q.length>=builders(l))return'All builders are busy';
  return can(l,c)?'':'short';
}
export function build(l,p){const x=at(l,p);if(!x||whyNot(l,x))return false;pay(l,bcost(x.k,x.l));const t=btime(x.k,x.l);l.q.push({p,t,tot:t});return true}
export function whyNoNew(l,k){
  if(l.b.keep<BL[k].at)return`Needs Keep level ${BL[k].at}`;const n=countB(l,k);if(n>=BL[k].max)return BL[k].max>1?`You have all ${n}`:'Already built';
  if(l.q.length>=builders(l))return'All builders are busy';return can(l,bcost(k,0,n))?'':'short';
}
export function place(l,k,p){if(p<0||p>=plots(l)||at(l,p)||whyNoNew(l,k))return false;pay(l,bcost(k,0,countB(l,k)));const t=BL[k].t*1.5;l.bl.push({k,l:0,p});l.q.push({p,t,tot:t});return true}
export function raze(l,p){const x=at(l,p);if(p<0||!x||l.q.some(q=>q.p===p))return false;for(let n=0;n<x.l;n++){const c=bcost(x.k,n);for(const r in c)gain(l,r,c[r]*.4)}l.bl=l.bl.filter(y=>y!==x);tally(l);return true}
export const canRaze=(l,x)=>x.p>=0&&!(x.k==='barracks'&&countB(l,'barracks')<2)&&!(x.k==='store'&&countB(l,'store')<2)&&!l.q.some(q=>q.p===x.p);
// Gear
export const gs=(h,k)=>{let v=0;for(const s in h.g){const g=GEAR[h.g[s].k];if(g.k===k)v+=g.v*h.g[s].t}return v};
export const maxTier=l=>l.b.armory?Math.min(tierCap(),1+Math.floor(l.b.armory/3)):0;
export const gcost=(k,t)=>{const m=SLOT[GEAR[k].s],v=120*2**(t-1);return{res:{w:v,s:v},mat:[m[1],m[2]*t*t]}}; // to make tier t
export const canGear=(l,k,t)=>{const c=gcost(k,t);return t<=maxTier(l)&&can(l,c.res)&&l.mat[c.mat[0]]>=c.mat[1]};
const payGear=(l,k,t)=>{const c=gcost(k,t);pay(l,c.res);l.mat[c.mat[0]]-=c.mat[1]};
export function equip(l,h,g){const s=GEAR[g.k].s;l.bag=l.bag.filter(x=>x!==g);if(h.g[s])l.bag.push(h.g[s]);h.g[s]=g}
export function forge(l,h,k){if(!canGear(l,k,1))return false;payGear(l,k,1);const o=h.g[GEAR[k].s];if(o&&o.t>1)l.bag.push({k,t:1});else equip(l,h,{k,t:1});return true} // never swaps out something better
export function melt(l,g){const m=SLOT[GEAR[g.k].s];let v=0;for(let t=1;t<=g.t;t++)v+=m[2]*t*t;l.mat[m[1]]+=Math.floor(v/2);l.bag=l.bag.filter(x=>x!==g)}
export function temper(l,h,s){const g=h.g[s];if(!g||g.t>=5||!canGear(l,g.k,g.t+1))return false;payGear(l,g.k,g.t+1);g.t++;return true}
// Whether a leader could get something better in this slot right now, the slot to show first, and why a piece can't be made.
export const better=(l,h,s)=>h.g[s]?h.g[s].t<5&&canGear(l,h.g[s].k,h.g[s].t+1):Object.keys(GEAR).some(k=>GEAR[k].s===s&&canGear(l,k,1));
export const firstSlot=(l,h)=>Object.keys(SLOT).find(s=>better(l,h,s))||Object.keys(SLOT).find(s=>!h.g[s])||'weapon';
export const gearWhy=(l,k,t)=>{if(t>maxTier(l))return'Build an Armory first';const c=gcost(k,t),m=Object.keys(c.res).filter(r=>l.res[r]<c.res[r]).map(r=>RES[r].n.toLowerCase());if(l.mat[c.mat[0]]<c.mat[1])m.push(MAT[c.mat[0]].n.toLowerCase());return'Not enough '+m.join(' and ')};
// Skills go up to rank 5 at the Hero hall.
export const skCost=h=>4*(h.sr+1)**2,canSk=(l,h)=>h.sr<tierCap()&&l.b.hall>=h.sr*2+1&&l.mat.gem>=skCost(h);
export const landHit=(l,t)=>l.land[t]?1.15:1;
export function train(l,t,n){
  if(l.b.keep<(TR[t].at||1))return 0;n=Math.min(n,space(l));const cost=trCost(l,t);for(const r in cost)n=Math.min(n,Math.floor(l.res[r]/cost[r]));
  n=Math.floor(n);if(n<1||(l.tq&&l.tq.k!==t))return 0;
  pay(l,cost,n);if(l.tq)l.tq.n+=n;else l.tq={k:t,n,p:0};return n;
}
export function fill(l,cap,ks=TK){ // even share of these types at home
  const u=zero(),n=ks.reduce((s,t)=>s+(l.tr[t]||0),0),f=n?Math.min(1,cap/n):0;for(const t of ks)u[t]=Math.floor((l.tr[t]||0)*f);return u;
}
export function send(l,hk,u,tg){
  const h=l.heroes.find(x=>x.k===hk);if(!h||h.out||sum(u)<1)return null;
  sum(l.tr);for(const t of TK)u[t]=Math.min(u[t]||0,Math.floor(l.tr[t]));if(sum(u)<1)return null;for(const t of TK)l.tr[t]-=u[t];
  const a={id:id(),o:l.id,h:hk,x:l.x,y:l.y+34,u,n0:sum(u),lost:zero(),load:{f:0,w:0,s:0},st:'go',tg,rage:0,sh:0,hit:0,ht:-99,face:1,ph:R()*9};
  h.out=a.id;G.armies.push(a);warn(a);return a;
}
export function order(a,tg){if(a.st==='flee')return;a.pc=1;a.drop=0;a.tg=tg;a.st=tg.k==='city'&&tg.id===a.o?'home':'go';warn(a)}
function warn(a){ // tell the player when a rival marches on something of theirs, once per army and target
  if(!a.o)return;const w=a.tg.k+a.tg.id;if(a.warned===w)return;a.warned=w;if(a.host)return;const e=find(a.tg),n=LORDS[a.o].n;if(!e)return;
  if(a.tg.k==='city'&&a.tg.id===0)ui.toast(`${n} is marching on your city!`,a,1);
  else if(a.tg.k==='army'&&e.o===0)ui.toast(`${n} is hunting ${HR[e.h].n}!`,e,1);
  else if(a.tg.k==='site'&&e.o===0)ui.toast(`${n} is marching on ${e.n}!`,e,1);
}
export const homeN=()=>TK.reduce((n,t)=>n+Math.floor(me().tr[t]||0),0);
