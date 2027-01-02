// Who is suggested and how a fight would go.
import {dist} from './base.js';
import {G,me,sum} from './state.js';
import {FOOT,HR,K,TK,TR,frozen,zero} from './data.js';
import {REACH,byId,find,heroBy} from './crew.js';
import {armyCap,carry,fill,gRate,gs,hauls,heroOf,homeN,loadOf,mends,pace} from './rules.js';
import {defOf,eff,power,shelling,units} from './fight.js';

// ---------- Advice for the player ----------
// Plays a fight forward without skills. Returns whether you win and how many troops are left.
export function predict(m,e,k,extra=0){
  const u={...m.u},v={...units(e,k)},n0=sum(u);sum(v);let hp=1;if(k==='city'&&v.t>=1){const f=Math.max(0,1-shelling(e,m)/Math.max(1,n0));for(const t of TK)u[t]*=f;if(f<.15)return{win:false,left:0,foe:1}}const full=sum(v);if(full<1)return{win:true,left:n0};
  const boost=1+extra/Math.max(1,power(e,k)); // other armies helping to defend
  const ga=e.all&&e.gov,parts=m.n||1;let rage=0;
  for(let i=0;i<900;i++){
    if(ga&&(rage+=.25*9*(1+gs(ga,'rage'))*parts**.2)>=100){rage=0;const n=sum(u),f=1-Math.min(1/parts,K.hit*eff(e,k,v,u,'army')**.75*(5+1.5*ga.sr)/defOf(m,'army')/Math.max(1,n));for(const t of TK)u[t]*=f} // it hits one army
    const d=K.hit*eff(m,'army',u,v,k)**.75*.25/defOf(e,k)/boost,q=K.hit*(eff(e,k,v,u,'army')*boost)**.75*.25/defOf(m,'army'),n=sum(u),w=sum(v);
    for(const t of TK){v[t]*=Math.max(0,1-d/w);u[t]*=Math.max(0,1-q/n)}
    const stop=k==='army'?full*.15:1;if(sum(v)<=stop)return{win:true,left:sum(u)};if(sum(u)<Math.max(1,n0*.15))return{win:false,left:0,foe:sum(v)/full};
  }
  return{win:false,left:sum(u),foe:sum(v)/full};
}
// A rival's city as you will find it: their armies come home when you march on it, and the Governor strikes too (all: see predict).
// Until 0.29.2 the forecast counted only who was at home: it promised the owner an easy win over 157, and there were 1,800.
export const backHome=e=>G.armies.filter(a=>a.o===e.id&&!(a.host&&a.st==='go')&&!a.dead).reduce((n,a)=>{for(const t of TK)n[t]+=(a.u[t]||0)+(a.lost&&a.lost[t]||0)*mends(e,a);return n},zero());
function withHome(e){const b=backHome(e),tr={...e.tr};for(const t of TK)tr[t]=(tr[t]||0)+b[t];return{...e,tr,all:1}}
// Who has to be beaten at a target: [entity, kind, extra power from helpers] or null.
export function foeAt(tg){
  const e=find(tg);if(!e||tg.k==='pt')return null;
  if(tg.k==='node'){const a=G.armies.find(x=>x.st==='gather'&&x.tg.id===e.id&&x.o);return a?[a,'army',0]:null}
  if(tg.k==='site'){if(e.o===0)return null;return[e,'site',e.o<0?0:G.armies.filter(a=>a.st==='hold'&&a.o===e.o&&dist(a,e)<130).reduce((p,a)=>p+power(a,'army'),0)]}
  if(tg.k==='city')return e.id?[withHome(e),'city',0]:null;
  return e.o?[e,'army',0]:null;
}
export const freeHeroes=()=>me().heroes.filter(h=>!h.out);
// Heroes in the field can be sent somewhere new as well, unless they are fleeing or already on this job.
export const outOf=h=>h.out?byId(G.armies,h.out):null;
const onIt=(a,tg)=>a.tg.k===tg.k&&a.tg.id===tg.id&&a.st!=='home';
export const canGo=(h,tg)=>{const a=outOf(h);return!h.out||!!a&&a.st!=='flee'&&sum(a.u)>=1&&!onIt(a,tg)};
export const usable=tg=>me().heroes.filter(h=>canGo(h,tg));
export const inFight=a=>{const e=find(a.tg);return G.t-a.ht<2||!!e&&e.hit===a.id&&G.t-e.ht<2};
// Who to suggest first: 0 at home, 1 waiting in the open, 2 coming home, 3 at home with almost no troops left, 4 marching where the player sent them,
// 9 never: gathering, guarding, fighting or fleeing. Below 4 is free. A marching army has a job, so nobody takes it off that job without saying so.
export const FEW=6,BUSY=4;
export const spare=h=>{const a=outOf(h);return!a?h.out?9:homeN()<FEW?3:0:inFight(a)?9:a.st==='hold'&&a.tg.k==='pt'?1:a.st==='home'?2:a.st==='go'?BUSY:9};
// How much of the troops at home one gathering trip may take, by how many leaders are at home. Sent one after another, all four get a fair share and about 10% stays to defend.
const SHARE=[0,.55,.45,.4,.38];
const fullness=a=>loadOf(a)/Math.max(1,carry(a));
export const reachT=(h,tg,e,u)=>Math.max(0,dist(outOf(h)||me(),e)-REACH[tg.k])/pace(h,outOf(h)?outOf(h).u:u);
// The best hero and troops for a target. Gathering takes just enough to carry it all; fights try every mix in steps of 10%.
// An army in the field goes as it is. Home troops come from l.tr. only: this hero, whatever they are doing.
// Otherwise the best of those who are most free (see spare), but not skip, and marching armies only if busy is set.
export function best(tg,only,skip=[],busy=false,most=Infinity){ // most: no more troops than this
  const l=me(),e=find(tg),foe=foeAt(tg),have=zero();sum(l.tr);for(const t of TK)have[t]=Math.floor(l.tr[t]);let top=null,ts=-1e9,tr=busy?BUSY:BUSY-1;
  if(!e)return null;
  // Trebuchets go along to break walls or to guard something. Elsewhere they would only slow everyone down, unless they are all you have.
  const foot=have.i+have.a+have.c,engines=tg.k==='city'||tg.k==='site'&&e.o===0||foot<1,all=foot+(engines?have.t:0);
  for(const h of usable(tg)){
    const f=outOf(h),rank=only?0:spare(h);let u,score;if(only?h.k!==only:skip.includes(h.k)||rank>tr)continue;
    if(!only&&f&&!foe&&tg.k==='node'&&fullness(f)>.8)continue; // no room for more: let them unload
    if(!f&&all<1)continue;
    const cap=Math.min(most,armyCap(l,h),foe||tg.k!=='node'?all:Math.max(Math.min(all,FEW),Math.floor(all*SHARE[Math.min(4,freeHeroes().length)]))); // gathering leaves troops at home for other heroes and defense
    if(f){u=zero();sum(f.u);for(const t of TK)u[t]=Math.floor(f.u[t])}
    else if(!foe&&tg.k==='node')u=haulers(l,h,have,cap,e.amt,all);
    else if(!foe){
      const ks=engines?TK:FOOT;let n=cap;u=zero();for(const t of ks){u[t]=Math.min(have[t],Math.floor(have[t]*cap/all));n-=u[t]}
      for(const t of [...ks].sort((a,b)=>have[b]-u[b]-have[a]+u[a])){const q=Math.min(n,have[t]-u[t]);u[t]+=q;n-=q}
    }else{
      const v=units(foe[0],foe[1]),eng=engines?Math.min(have.t,foot<1?cap:Math.round(cap*(h.k==='deme'?.4:.25))):0,room=cap-eng;let bs=-1;
      for(let i=0;i<=10;i++)for(let a=0;a<=10-i;a++){
        const w={i:Math.min(have.i,Math.round(room*i/10)),a:Math.min(have.a,Math.round(room*a/10)),c:0,t:eng};w.c=Math.min(have.c,Math.max(0,cap-w.i-w.a-w.t));let n=cap-sum(w);
        for(const t of engines?TK:FOOT){const q=Math.min(n,have[t]-w[t]);if(q>0){w[t]+=q;n-=q}}
        while(sum(w)>cap){const t=TK.find(t=>w[t]>0);w[t]--}
        const m={o:0,h:h.k,u:w},x=eff(m,'army',w,v,foe[1])/Math.max(.1,eff(foe[0],foe[1],v,w,'army'))*sum(w);if(x>bs){bs=x;u=w}
      }
    }
    const n=sum(u),far=reachT(h,tg,e,u);if(n<1)continue;
    if(foe){const p=predict({o:0,h:h.k,u},...foe);score=p.win?10+p.left/n:1-p.foe}
    else if(tg.k==='node'){const load=Math.min(e.amt,roomIn(h,u));score=load/(far+dist(l,e)/pace(h,u)+load/gRate(l,h,u)+1)}
    else score=n/100;
    // Prefer whoever is close, and whoever keeps the smallest load waiting.
    if(foe||tg.k!=='node')score-=Math.min(.4,far/300)+(f?.5*fullness(f):0);else if(f)score*=1-fullness(f);
    if(rank<tr||score>ts){tr=rank;ts=score;top={h:h.k,u}}
  }
  return top;
}
export const roomIn=(h,u)=>{const f=outOf(h);return Math.max(0,carry({o:0,h:h.k,u})-(f?loadOf(f):0))};
// Who gathers: just enough to carry it all, first from the types you have most of, sparing those a hero at home fights best with.
function haulers(l,h,have,cap,amt,all){
  const u=zero(),need=new Set(freeHeroes().filter(x=>x!==h&&HR[x.k].t).map(x=>HR[x.k].t)),per=carry({o:0,h:h.k,u:{i:1,a:0,c:0}})/TR.i.carry;let left=amt/per;
  const like=t=>(have[t]-u[t])/all*(hauls(h.k,t)/5+TR[t].work)*(need.has(t)?.6:1)*(t==='t'?.1:1);
  for(let n=0;n<cap&&left>0;){const t=TK.filter(t=>have[t]>u[t]&&(t!=='t'||all===have.t)).sort((a,b)=>like(b)-like(a))[0];if(!t)break;const q=Math.min(3,cap-n,have[t]-u[t],Math.ceil(left/hauls(h.k,t)));u[t]+=q;n+=q;left-=q*hauls(h.k,t)}
  return u;
}
// Troops for several heroes at once: armies in the field as they are, then the heroes at home share what is there.
// Two ways are tried, and the one that fights better is used: each takes the best of what is left in turn, or each leaves the others the type they lead best.
export function assign(tg,keys){
  const l=me(),tr=l.tr,foe=foeAt(tg);sum(tr);
  const hs=usable(tg).filter(h=>keys.includes(h.k)).sort((a,b)=>!a.out-!b.out||!HR[a.k].t-!HR[b.k].t||b.lv-a.lv),rest=hs.filter(h=>!h.out);
  const share=kind=>{const out=[];l.tr={...tr};
    hs.forEach(h=>{const all=l.tr;if(kind&&!h.out){l.tr={...all};for(const o of rest.slice(rest.indexOf(h)+1))if(HR[o.k].t&&HR[o.k].t!==HR[h.k].t){const t=HR[o.k].t;l.tr[t]=Math.max(0,l.tr[t]-Math.min(all[t],armyCap(l,o)))}}
      const x=best(tg,h.k);l.tr=all;if(!x)return;out.push(x);if(!h.out)for(const t of TK)l.tr[t]-=x.u[t]});
    if(kind)for(const h of rest){ // then fill the gaps with whoever is left
      const ks=tg.k==='city'||tg.k==='site'&&!foe?TK:FOOT;let x=out.find(x=>x.h===h.k),n=armyCap(l,h)-(x?sum(x.u):0);const u=fill(l,n,ks);if(sum(u)<1)continue;if(!x)out.push(x={h:h.k,u:zero()});for(const t of TK){x.u[t]+=u[t];l.tr[t]-=u[t]}}
    l.tr=tr;return out};
  const one=share(0);if(!foe||rest.length<2)return one;
  const worth=ps=>{if(!ps.length)return 0;const v=units(foe[0],foe[1]),u=whole(ps).u;return ps.reduce((s,p)=>s+eff({o:0,h:p.h,u:p.u},'army',p.u,v,foe[1])**.75,0)/Math.max(.1,eff(foe[0],foe[1],v,u,'army')**.75)*sum(u)},two=share(1);
  return worth(two)>worth(one)?two:one;
}
// What to suggest: one hero if that is enough, otherwise as many as it takes to win, marching armies last. Empty if nobody is free: the player decides
// who leaves a job. any: marching armies will do as well.
export function suggest(tg,any){
  const one=best(tg,null,[],any),foe=foeAt(tg);if(!one)return[];
  if(foe&&!predict(whole([one]),...foe).win){const keys=[one.h];
    for(let n=0;n<3;n++){const b=best(tg,null,keys,true);if(!b)break;keys.push(b.h);const all=assign(tg,keys);if(all.length&&predict(whole(all),...foe).win)return all}}
  return[one];
}
// Just enough of these troops to win safely: the fewest that lose no more than about one in eight (SAFE), so the rest can do something else.
// Everyone if even that loses more, and always for cities and the Crown Keep: walls fall faster to many, and the Crown has to be held. Armies in the field go whole.
const SAFE=.12,LEAST=15;
function enough(tg,ps){
  const foe=foeAt(tg),home=ps.filter(p=>!heroBy(me(),p.h).out),all=home.reduce((n,p)=>n+sum(p.u),0);
  if(!foe||!all||tg.k==='city'||tg.k==='site'&&find(tg).k==='crown')return ps;
  const good=x=>{const f=forecast(tg,x,foe),n=sum(whole(x).u);return f.win&&n-f.left/f.k<=Math.max(1,n*SAFE)};if(!good(ps))return ps;
  const some=n=>{if(ps.length<2){const b=best(tg,ps[0].h,[],false,n);return b?[b]:ps}return ps.map(p=>home.includes(p)?{h:p.h,u:Object.fromEntries(TK.map(t=>[t,Math.ceil((p.u[t]||0)*n/all)]))}:p)};
  let lo=Math.min(LEAST,all),hi=all,got=ps;
  while(lo<hi){const n=Math.floor((lo+hi)/2),x=some(n);if(good(x)){hi=n;got=x}else lo=n+1}
  return got;
}
// Puts picks in a draft: just enough troops, or as many as they can lead if the player asked for that (full). max and few are both sizes, for the button that switches.
export function settle(d,ps,full){const few=full===2?ps:enough(d.tg,ps),n=x=>x.length?sum(whole(x).u):0;d.max=n(ps);d.few=n(few);d.picks=full?ps:few}
export function nearestNode(r){const l=me();return G.nodes.filter(n=>n.r===r&&!n.back&&!frozen(n)&&n.amt>60&&!G.armies.some(a=>a.tg&&a.tg.k==='node'&&a.tg.id===n.id&&a.st!=='home'&&a.st!=='flee')).sort((a,b)=>dist(a,l)-dist(b,l))[0]}
export function eta(a){ // seconds until this army finishes what it is doing
  const h=heroOf(a),l=me(),e=find(a.tg);
  if(a.st==='home'||a.st==='flee')return dist(a,l)/pace(h,a.u)/(a.st==='flee'?1.4:1);
  if(a.st==='gather'&&e)return Math.min(carry(a)-loadOf(a),e.amt)/gRate(l,h,a.u);
  if(a.st==='go'&&e)return Math.max(0,dist(a,e)-REACH[a.tg.k])/pace(h,a.u)/(a.pc||1);
  return 0;
}
// Your armies already on their way to a target, or fighting there.
export const joining=tg=>G.armies.filter(a=>!a.o&&a.tg&&a.tg.k===tg.k&&a.tg.id===tg.id&&(a.st==='go'||a.st==='gather')).reduce((n,a)=>n+sum(a.u),0);
// Several armies treated as one, led by the strongest hero.
export function whole(all){const u=zero();for(const x of all)for(const t of TK)u[t]+=x.u[t]||0;return{o:0,h:all[0].h,u,n:all.length}}
// The fight at a target with these picks, counting your armies already on their way there.
export function forecast(tg,ps,foe){const m=whole(ps),k=1+joining(tg)/sum(m.u);return{k,...predict({...m,u:Object.fromEntries(TK.map(t=>[t,m.u[t]*k]))},...foe)}}
