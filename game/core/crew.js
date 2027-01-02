// Who comes along, and starting a new isle.
import {R,TAU,VERSION} from './base.js';
import {G,SCHEMA,crewOf,id,me,putG} from './state.js';
import {ARMS,BK,CREW,CROWN_AT,CROWN_T,DIFF,FOOT,GOALS,GV,LAND,LK,LORDS,ONE,PG,RES,SHIELD,TK,dif,has,isFinal,nameRivals,perk,perkAll,perkPts,perkSum,tw,wallMax} from './data.js';
import {holdOut} from './isles.js';

export const heroBy=(l,k)=>crewOf(l).find(h=>h.k===k);
const rookie=k=>({k,lv:1,xp:0,p:{},g:{},sr:0,out:0});
// Puts a crew together. A newcomer takes over the level, perks, skill rank and gear of whoever they replace, so switching costs nothing.
export function hire(was,gov,keys){
  const old=was?JSON.parse(JSON.stringify(was)):null,all=old?[old.gov,...old.heroes,...(old.bench||[])]:[];
  const know=k=>all.find(h=>h.k===k)||(all.push(rookie(k)),all[all.length-1]);
  const seat=(k,from)=>{const h=know(k);h.out=0;if(!from||from===h)return h;
    if(from.lv>h.lv){h.lv=from.lv;h.xp=from.xp;if(perkSum(from.p)>=perkSum(h.p))h.p={...from.p}}h.sr=Math.max(h.sr,from.sr);
    if(!GV[k]){h.g=from.g;from.g={};if(h.g.weapon)h.g.weapon.k=ARMS[k]}return h};
  const gone=old?old.heroes.filter(h=>!keys.includes(h.k)):[],here=old?old.heroes.map(h=>h.k):[];
  const heroes=keys.map(k=>here.includes(k)?seat(k):seat(k,gone.shift())),g=seat(gov,old&&old.gov);
  return{gov:g,heroes,bench:all.filter(h=>h!==g&&!heroes.includes(h))};
}
// Rivals: one leader to suit their character and three at random. From the second island on they have a Governor too.
export function rivalCrew(i,isl,best=0){ // best: the level of your best leader, times what the difficulty makes of it
  const lv=Math.min(30,Math.max(1+Math.round((isl-1)*2.5),Math.round(best))),t=Math.min(5,isl-1),pick=a=>a[Math.floor(R()*a.length)];
  const mk=k=>{const h=rookie(k);h.lv=lv;h.sr=t;if(GV[k])for(let n=perkPts(h);n>0;n--){const q=pick(Object.keys(PG));h.p[q]=perk(h,q)+1}
    else{perkAll([h]);if(t)h.g={weapon:{k:ARMS[k],t},armor:{k:'plate',t},charm:{k:'banner',t}}}return h};
  const keys=[['khut'],[isl>1?'deme':'hann'],['saca']][i-1],pool=LK.filter(k=>!keys.includes(k)&&(isl>1||k!=='deme'));
  while(keys.length<4)keys.push(pool.splice(Math.floor(R()*pool.length),1)[0]);
  return{gov:isl<2?null:mk(pick([['sunt','wuze'],['arch','zhen','sunt'],['tam','flor']][i-1])),heroes:keys.map(mk)};
}
export function newGame(diff,isl=1,crew=null,pack=null,past=[],land={}){ // land: the kind of island and what was won before, see TW. crew and pack: heroes (see hire), spare gear and materials carried over from the last island. past: a short record of the islands before
  nameRivals(isl,land.tw);crew=crew||hire(null,CREW.gov,CREW.heroes);
  putG({v:SCHEMA,bench:crew.bench||[],past,raidT:0,t:0,diff,isl,tw:land.tw||['home'],troph:land.troph||[],stars:land.stars||0,hostT:SHIELD,bandT:360,crownAt:CROWN_AT,meta:{born:VERSION,vers:[VERSION],real:0,spd:[0,0,0,0]},log:[],logT:0,logI:120,ev:[],nid:0,seed:Math.floor(R()*1e9),nodes:[],sites:[],armies:[],crown:{o:-1,t:0,sc:[0,0,0,0]},goal:isl>1?GOALS.length-1:0,over:null,st:{gath:0,trained:0,camps:0,vils:0,wins:0,raids:0},lords:[]});
  LORDS.slice(0,4).forEach((d,i)=>G.lords.push({id:i,x:d.x,y:d.y,alive:true,res:{f:320,w:300,s:220},bl:['farm','mill','barracks','quarry','store','smithy'].map((k,p)=>({k,l:1,p})).concat([{k:'keep',l:1,p:-1},{k:'walls',l:1,p:-2}]),q:[],mat:!i&&pack?pack.mat:{iron:0,hide:0,gem:0},bag:!i&&pack?pack.bag:[],land:{},tr:{i:22,a:16,c:8,t:0},tq:null,back:[],...(({gov,heroes})=>({gov,heroes}))(i?rivalCrew(i,isl,isl>1?DIFF[diff].lead*Math.max(...crew.heroes.map(h=>h.lv)):0):crew),wall:wallMax(1),mil:12,hit:0,ht:-99,th:R()*2,grudge:[0,0,0,0],war:null}));
  G.lords.forEach(tally);addLands();if(tw('crown'))G.crownAt=480;if(tw('bandit'))G.crownAt=isFinal()?1e9:0;
  if(has(me(),'winter'))for(const r in RES)me().res[r]*=2;if(has(me(),'league'))for(const t of TK)me().tr[t]*=2;
  const node=(r,x,y,a)=>G.nodes.push({id:id(),r,x:x+(R()-.5)*40,y:y+(R()-.5)*40,amt:a,max:a,back:0});
  for(const l of G.lords){
    const a=Math.atan2(900-l.y,900-l.x);
    [['w',-.85,190],['f',.15,205],['s',1.05,190],['f',-.45,350],['w',.6,350],['s',-.12,430]].forEach(([r,o,d],i)=>node(r,l.x+Math.cos(a+o)*d,l.y+Math.sin(a+o)*d,i<3?450:700));
    camp(l.x+Math.cos(a+1.5)*200,l.y+Math.sin(a+1.5)*200,1);camp(l.x+Math.cos(a-.2)*300,l.y+Math.sin(a-.2)*300,2);
  }
  ['f','w','s','f','w','s'].forEach((r,i)=>node(r,900+Math.cos(i*TAU/6+.3)*230,900+Math.sin(i*TAU/6+.3)*230,1500));
  [[900,250,'w'],[1560,900,'s'],[900,1560,'f'],[240,900,'s']].forEach(([x,y,r],i)=>G.sites.push({id:id(),k:'vil',n:['Northmere','Eastfell','Southwick','Westholt'][i],x,y,r,o:-1,cap:45,u:{i:20,a:15,c:10},hit:0,ht:-99}));
  const k=(1+.25*(isl-1))*(tw('crown')?.35:1);G.sites.push({id:id(),k:'crown',n:isFinal()?'High Throne':tw('bandit')?'Outlaw stronghold':'Crown Keep',x:900,y:900,o:-1,cap:800*k,u:{i:304*k,a:280*k,c:216*k},hit:0,ht:-99});
  if(isFinal()){const s=G.sites.at(-1),n=s.cap=holdOut();s.u={i:n*.38,a:n*.35,c:n*.27,t:0}}
  if(tw('bandit'))for(const s of G.sites)if(s.k==='vil'){s.cap*=1.3;for(const t of FOOT)s.u[t]*=1.3}
}
function camp(x,y,lv){const n=12+lv*14;G.sites.push({id:id(),k:'camp',n:'Bandit camp',lv,x,y,ox:x,oy:y,o:-1,cap:n,u:{i:n*.4,a:n*.3,c:n*.3},hit:0,ht:-99,back:0})}
// The four special lands sit between the Crown Keep and the villages.
export function addLands(){[['c',900,520],['i',1290,900],['a',900,1290],['xp',510,900]].forEach(([b,x,y])=>G.sites.push({id:id(),k:'vil',b,n:LAND[b][0],r:LAND[b][1],x,y,o:-1,cap:100,u:{i:36,a:34,c:30},hit:0,ht:-99}))}
// l.b sums up the city by kind: the level of one-of-a-kind buildings, the total of all levels for the rest.
export function tally(l){const b=Object.fromEntries(BK.map(k=>[k,0]));for(const x of l.bl)b[x.k]=ONE.includes(x.k)?Math.max(b[x.k],x.l):b[x.k]+x.l;l.b=b}
export const byId=(list,i)=>list.find(e=>e.id===i);
// A target is {k:'node'|'site'|'army'|'city'|'pt', id} (or x,y for a point).
export function find(t){
  if(!t)return null;
  if(t.k==='pt')return t;
  if(t.k==='city')return G.lords[t.id].alive?G.lords[t.id]:null;
  const e=byId(t.k==='node'?G.nodes:t.k==='site'?G.sites:G.armies,t.id);
  return e&&!e.back&&e.st!=='flee'?e:null;
}
export const crownNeed=o=>o?dif().hold:CROWN_T; // rivals need longer than you, and can't win this way on Easy
export const crownOf=()=>G.sites.find(s=>s.k==='crown');
export const sealed=s=>s.k==='crown'&&G.t<G.crownAt;
export const REACH={node:26,site:58,army:40,city:76,pt:4};
