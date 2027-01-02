// How the computer lords think.
import {R,clamp,dist} from './base.js';
import {G,crewOf,me,sum} from './state.js';
import {ARMS,AUTO,BAND,BK,BL,FOOT,K,MAXL,PERS,PLOT,SHIELD,SLOT,TK,TR,dif,frozen,shielded,tw,wallMax,zero} from './data.js';
import {find} from './crew.js';
import {armyCap,armyOf,at,bcost,build,builders,canSk,carry,countB,fill,forge,heroOf,isGov,loadOf,order,pace,place,plots,send,skCost,temper,train,troopRoom,troopsAll} from './rules.js';
import {drove,power} from './fight.js';
import {inFight,predict} from './advice.js';
import {muster} from './isles.js';
import {attacker} from './sim.js';

// ---------- Rival lords ----------
// Setting out and turning back use the same forecast (predict), or armies would march and turn around over and over.
// Whoever gives up on a target leaves it alone for a while: l.skip holds until when, by target.
const tkey=t=>t.k+t.id,skips=(l,t)=>((l.skip||{})[tkey(t)]||0)>G.t;
function skip(l,t,s){l.skip=l.skip||{};for(const k in l.skip)if(l.skip[k]<=G.t)delete l.skip[k];l.skip[tkey(t)]=G.t+s}
const guards=(e,o)=>e.k?G.armies.filter(a=>a.st==='hold'&&a.o===e.o&&a.o!==o&&dist(a,e)<130).reduce((s,a)=>s+power(a,'army'),0):0; // armies on guard at a place
function hopeless(as,t,most=.1){ // would these armies together lose at this target, with more than this share of its defenders left?
  const e=find(t);if(!e)return false;const u=zero();for(const a of as)for(const k of TK)u[k]+=a.u[k]||0;
  const lead=[...as].sort((a,b)=>heroOf(b).lv-heroOf(a).lv)[0],p=predict({...lead,u},e,t.k,guards(e,as[0].o));return!p.win&&p.foe>most;
}
function callOff(l,a){ // everyone sent at this target turns back
  const t=a.tg,war=t.k==='city',s=war?dif().rest*.6:90;skip(l,t,s);if(war&&!t.id&&l.id)me().warT=G.t;
  if(l.war&&tkey(l.war.tg)===tkey(t))l.war=null;
  for(const x of armyOf(l))if(x.st==='go'&&!x.host&&x.tg.k===t.k&&x.tg.id===t.id){drove(x);order(x,{k:'city',id:l.id})}
}
export function think(l){
  const P=PERS[l.id],D=l.id?dif():AUTO,mine=armyOf(l);
  for(let i=0;i<4;i++)l.grudge[i]*=.997;
  // hunt: how many of their armies you beat lately, 0 to 4, half of it gone after 5 minutes. wary: what they make of it, by difficulty.
  if(l.hunt)l.hunt*=.995;const wary=l.id?(l.hunt||0)*WARY[G.diff]:0;
  // Build the best-liked building, saving up for it if it is nearly affordable.
  let saving=null;
  if(l.q.length<builders(l)){
    const o=l.bl.filter(x=>x.l&&x.l<MAXL&&(x.k==='keep'||x.l<=l.b.keep)&&!l.q.some(q=>q.p===x.p)).map(x=>[P.b[x.k]/x.l*(x.k==='keep'&&l.bl.filter(y=>y.l>=l.b.keep).length>5?1.6:1),x.p,bcost(x.k,x.l)]);
    const free=PLOT.map((q,i)=>i).filter(i=>i<plots(l)&&!at(l,i));
    if(free.length)for(const k of BK){const n=countB(l,k);if(n>=BL[k].max||l.b.keep<BL[k].at)continue;o.push([P.b[k]/(1+n*1.3),free[0],bcost(k,0,n),k])}
    for(const [,p,c,k] of o.sort((a,b)=>b[0]-a[0]).slice(0,4)){if(k?place(l,k,p):build(l,p))break;saving=saving||c}
  }
  if(l.b.armory&&R()<.12){const h=l.heroes[Math.floor(R()*l.heroes.length)],sl=Object.keys(SLOT)[Math.floor(R()*3)];
    if(h.g[sl])temper(l,h,sl);else forge(l,h,sl==='weapon'?ARMS[h.k]:sl==='armor'?(h.k==='saca'?'robe':'plate'):h.k==='saca'?'kit':'banner')}
  if(l.b.hall&&R()<.1){const c=crewOf(l),h=c[Math.floor(R()*c.length)];if(canSk(l,h)){l.mat.gem-=skCost(h);h.sr++}}
  if(!l.tq&&troopsAll(l)<troopRoom(l)*P.army){
    if(tw('winter')&&G.t>150&&l.res.f<troopsAll(l)*2.4*(isGov(l,'wuze')?.5:1)*.8){}else{const keep=saving||{},t=l.b.keep>=TR.t.at&&(l.tr.t||0)<troopsAll(l)*.15&&R()<.15?'t':FOOT[Math.floor(R()*3)],rich=Object.keys(TR[t].cost).every(r=>l.res[r]>TR[t].cost[r]*8+(troopsAll(l)>50?(keep[r]||0)*.5:0));
    if(rich)train(l,t,8+4*l.b.barracks)}
  }
  // Defend home, and leave fights that can't be won.
  const hitHome=G.t-l.ht<3,siege=hitHome?G.armies.filter(x=>x.o!==l.id&&x.st==='go'&&x.tg.k==='city'&&x.tg.id===l.id&&dist(x,l)<150):[],able=mine.filter(a=>a.st!=='flee');
  const pow=as=>as.reduce((s,a)=>s+power(a,'army'),0),relief=siege.length&&pow(able)+power(l,'city')>pow(siege)*.9; // together with the garrison
  for(const a of able){
    if(a.host&&a.st==='go'&&a.tg.k==='site'&&(find(a.tg)||{}).o>0){a.host=0;order(a,{k:'city',id:l.id});continue} // one of them has the Crown already
    if(a.host&&a.st==='go')continue;if(muster(l)&&a.st!=='home'&&!inFight(a)){order(a,{k:'city',id:l.id});continue}
    if(siege.length&&a.tg.k!=='army'&&!(a.tg.k==='city'&&a.st==='go'&&dist(a,find(a.tg)||a)<130)){
      if(a.st==='go'&&a.tg.k==='city'&&a.tg.id!==l.id)callOff(l,a);if(relief)order(a,{k:'army',id:siege[0].id});else if(a.st==='gather')order(a,{k:'city',id:l.id});continue}
    if(a.st==='home')continue;
    const e=find(a.tg),k=a.tg.k,mates=able.filter(x=>x.st!=='home'&&x.tg.k===k&&x.tg.id===a.tg.id),here=mates.filter(x=>dist(x,a)<150);
    // Someone stronger is on this army or about to be.
    const foe=attacker(a)||G.armies.find(x=>x.o!==l.id&&x.st==='go'&&dist(x,a)<200&&(x.tg.k==='army'&&x.tg.id===a.id||a.st==='gather'&&x.tg.k==='node'&&x.tg.id===a.tg.id));
    if(foe&&power(foe,'army')>pow(here)*1.35&&!(a.st==='go'&&k==='army'&&foe.id===a.tg.id)){if(a.st==='go'&&k!=='node')callOff(l,a);else{drove(a);order(a,{k:'city',id:l.id})}continue}
    // The target has grown too strong, or the fight for it is being lost.
    if(e&&a.st==='go'&&(k==='site'||k==='army'||k==='city'&&e!==l)&&!(k==='site'&&e.o===l.id)&&hopeless([a,...mates.filter(x=>x!==a&&x.st==='go')],a.tg,k==='city'?.45:.25)){callOff(l,a);continue}
    if(k==='city'&&a.st==='go'&&e&&e.id!==l.id&&loadOf(a)>carry(a)*.95&&e.wall>wallMax(e.b.walls)*.6&&P.t==='raider')order(a,{k:'city',id:l.id});
  }
  // Your army is on its way to their city: everyone who can comes home in time, instead of when it stands at the gates.
  if(l.id&&G.diff>1&&!siege.length&&!shielded()){const c=G.armies.filter(x=>!x.o&&x.st==='go'&&x.tg.k==='city'&&x.tg.id===l.id);if(c.length&&pow(c)>power(l,'city')*.5){for(const a of able)if(a.st!=='home'&&!a.host&&!inFight(a))order(a,{k:'city',id:l.id});return}}
  if(hitHome||muster(l))return;
  if(l.id&&G.diff>1)rescue(l,able,pow);
  const idle=l.heroes.filter(h=>!h.out);if(!idle.length)return;
  if(l.war&&(G.t>l.war.t||!find(l.war.tg)||(l.war.tg.k==='site'&&find(l.war.tg).o===l.id)))l.war=null;
  if(!l.war)l.war=pickWar(l,P,D);
  const sent=[];
  for(const h of idle.sort((a,b)=>(a.k==='saca')-(b.k==='saca'))){
    const home=sum(l.tr),spare=l.war?home*.9:home*(1-Math.min(.6,P.guard+.05*wary));if(spare<12)return;
    const cap=armyCap(l,h);
    if(l.war&&h.k!=='saca'){const a=send(l,h.k,fill(l,Math.min(spare,cap),l.war.tg.k==='city'?TK:FOOT),{...l.war.tg});if(a)sent.push(a);continue}
    const n=Math.min(spare,h.k==='saca'||idle.length>1?cap*Math.min(1,.6+.12*wary):cap),p=n*(1+.06*Math.max(0,l.b.smithy-1))*(1+.03*(h.lv-1));
    let best=null,bs=0;const pick=(s,tg)=>{if(s>bs&&!skips(l,tg)){bs=s;best=tg}};
    const low=Math.min(l.res.f,l.res.w,l.res.s);
    for(const e of G.nodes){if(e.back||e.amt<60||frozen(e)||G.armies.some(a=>a.tg&&a.tg.k==='node'&&a.tg.id===e.id&&a.st!=='home'&&a.st!=='flee'))continue;
      pick((l.res[e.r]<=low+60?1.5:.9)*Math.min(e.amt,n*K.carry)/(200+dist(l,e)*(1+.35*wary))*(h.k==='saca'?1.4:.8),{k:'node',id:e.id})}
    if(h.k!=='saca')for(const s of G.sites){if(s.back||s.o===l.id||s.k==='crown'||s.o===0&&G.t<(G.siteT||0)||s.o>0&&l.id&&tw('league'))continue;const q=p/power(s,'site');
      if(q>1.35&&!mine.some(a=>a.tg.id===s.id))pick((s.k==='camp'?1.1:P.t==='conqueror'?2.6:1.7)*(s.b?1.5:1)*200/(200+dist(l,s))*(s.o<0?1:s.o===0?.7+.6*D.war:1.2),{k:'site',id:s.id})}
    if(h.k!=='saca'&&G.t>SHIELD&&home>120)for(const s of G.sites)if(s.b&&s.o===l.id&&!(s.g&&sum(s.g)>25)&&!mine.some(a=>a.tg.id===s.id))pick(.5*200/(200+dist(l,s)),{k:'site',id:s.id,post:1}); // leave some troops at a land
    if(h.k!=='saca'&&G.t>150)for(const a of G.armies){if(a.o===l.id||a.st!=='gather'||tw('league')&&l.id&&a.o&&a.o!==BAND)continue;const d=dist(l,a);if(d<620&&p>power(a,'army')*1.4)pick((a.o===BAND?1.1:P.war*D.war*1.5)*(1+(l.grudge[a.o]||0)*.2)*300/(200+d)*(loadOf(a)>50?1.2:.8),{k:'army',id:a.id})}
    for(const s of G.sites)if(s.o===l.id&&G.t-s.ht<3&&h.k!=='saca'){const f=attacker(s);if(f&&p>power(f,'army')*1.2)pick(4,{k:'army',id:f.id})} // relieve a village
    if(best&&best.post){const a=send(l,h.k,fill(l,Math.min(70,n)),{k:'site',id:best.id});if(a)a.drop=1}else if(best&&best.k!=='node'&&hopeless([{o:l.id,h:h.k,u:fill(l,Math.floor(n),FOOT)}],best))skip(l,best,45);
    else if(best){const s=best.k==='site'&&find(best);if(send(l,h.k,fill(l,Math.floor(n),FOOT),best)&&l.id&&s&&s.o===0)G.siteT=G.t+dif().rest*(.3+R()*.4)}
  }
  together(sent);
}
// You are hunting one of their armies: whoever is at home or near goes after the hunter, if together they are stronger.
const WARY=[0,.4,.7,.9,1,1.15];
function rescue(l,able,pow){
  for(const x of G.armies){if(x.o||x.st!=='go'||x.tg.k!=='army')continue;const prey=able.find(a=>a.id===x.tg.id);if(!prey||dist(x,prey)>260||dist(x,l)>900)continue;
    const tg={k:'army',id:x.id};if(skips(l,tg)||able.some(a=>a.tg.k==='army'&&a.tg.id===x.id))continue;
    const near=able.filter(a=>a!==prey&&!a.host&&!inFight(a)&&dist(a,x)<420),hs=l.heroes.filter(h=>!h.out&&h.k!=='saca').sort((a,b)=>b.lv-a.lv).slice(0,2);let left=sum(l.tr)*.85;
    const plan=hs.map(h=>{const n=Math.min(left,armyCap(l,h));left-=n;return{o:l.id,h:h.k,u:fill(l,n,FOOT)}}).filter(p=>sum(p.u)>=12),there=G.armies.filter(a=>!a.o&&a!==x&&a.st!=='home'&&a.st!=='flee'&&dist(a,x)<200);
    if(pow([prey,...near,...plan])<pow([x,...there])*1.1){skip(l,tg,20);continue}
    for(const a of near)order(a,{...tg});for(const p of plan)send(l,p.h,p.u,{...tg})}
}
// Armies of one attack arrive at the same time.
export function together(as){if(as.length<2)return;const T=as.map(a=>dist(a,find(a.tg))/pace(heroOf(a),a.u)),m=Math.max(...T);as.forEach((a,i)=>a.pc=clamp(T[i]/m,.05,1))}
function pickWar(l,P,D){
  const fit=l.heroes.filter(h=>!h.out&&h.k!=='saca'),cap=fit.sort((a,b)=>b.lv-a.lv).reduce((s,h)=>s+armyCap(l,h),0),n=Math.min(sum(l.tr)*.9,cap);
  if(n<45||!fit.length)return null;
  const p=n*(1+.06*Math.max(0,l.b.smithy-1))*1.08,cr=G.sites.find(s=>s.k==='crown');
  const held=cr.o>=0&&cr.o!==l.id;
  if(cr.o!==l.id&&!skips(l,{k:'site',id:cr.id})&&!(tw('bandit')&&l.id)&&!(tw('league')&&l.id&&cr.o>0)&&(held?G.crown.t>25:G.t>G.crownAt+(tw('crown')?20:120))){
    const guard=G.armies.filter(a=>a.st==='hold'&&a.o===cr.o&&dist(a,cr)<130).reduce((s,a)=>s+power(a,'army'),0);
    if(p>(power(cr,'site')+guard)*(held?(G.crown.t>240?.75:1)*(cr.o?1:dif().edge):1.3)&&!hopeless([{o:l.id,h:fit[0].k,u:fill(l,n)}],{k:'site',id:cr.id}))return{tg:{k:'site',id:cr.id},t:G.t+60};
  }
  if(shielded()||tw('league')&&l.id||R()>.25*P.war*D.war)return null;
  let best=null,bs=0;
  const late=G.t>2400,allies=G.lords.filter(x=>x.id&&x.alive).length;
  for(const c of G.lords){if(c===l||!c.alive||skips(l,{k:'city',id:c.id})||c.id&&l.id&&G.diff>2)continue; // from Hard on they leave each other's cities alone: there is you to deal with
    let need=c.id&&l.id?1.6+1.7*dif().gang:1.25; // rivals are choosier about each other, more so on hard tiers
    if(!c.id){if(G.t<(c.truce||0))continue;const s=G.t-(c.warT??-1e9);if(s<dif().rest&&!(late&&s<40))continue;if(late)need=1.25/(1+(allies-1)*dif().gang)}
    const z=predict({o:l.id,h:fit[0].k,u:fill(l,n)},c,'city',armyOf(c).filter(a=>a.st!=='flee'&&dist(a,c)<450).reduce((s,a)=>s+power(a,'army'),0)*.3);if(!z.win||z.left/n<(need-1)*.6)continue;const q=1+z.left/n; // only a fight it expects to win, even if armies nearby come home
    const s=q*(1+l.grudge[c.id]*.3)*900/(500+dist(l,c))*(.7+R()*.6)*(c.id?1:1+1.4*dif().gang);if(s>bs){bs=s;best=c}}
  if(best&&!best.id&&G.t-(best.warT??-1e9)>40)best.warT=G.t;
  return best?{tg:{k:'city',id:best.id},t:G.t+45}:null;
}
