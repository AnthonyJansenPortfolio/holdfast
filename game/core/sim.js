// One step of the game: step(dt).
import {R,clamp,dist,fmt} from './base.js';
import {G,crewOf,me,resting,sum} from './state.js';
import {ui} from './hooks.js';
import {BAND,BL,FOOT,GOALS,HR,LAND,LORDS,RES,SHIELD,TK,TR,TREB,cold,dif,frozen,isFinal,race,shieldFor,shielded,tw,wallMax,zero} from './data.js';
import {REACH,byId,crownNeed,find,sealed,tally} from './crew.js';
import {addXp,armyOf,at,carry,fallen,gRate,gain,gk,gp,heroOf,isGov,loadOf,lordOf,mends,milMax,pace,post,rate,troopRoom,troopsAll} from './rules.js';
import {cityFalls,end,sack,siteFalls,strike,sum3,sweep,units,volley,wallHit} from './fight.js';
import {think} from './rivals.js';
import {island,pact,raid} from './isles.js';
import {king,tickKing} from './king.js';

// ---------- Simulation ----------
function move(a,x,y,r,dt){
  const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy);if(d<=r)return true;
  const v=pace(heroOf(a),a.u)*(a.st==='flee'?1.4:a.st==='go'?a.pc||1:1)*dt,q=Math.min(1,v/d);
  a.x+=dx*q;a.y+=dy*q;if(Math.abs(dx)>2)a.face=dx<0?-1:1;a.mv=G.t;return false;
}
function dock(a,l){
  if(a.o===BAND){ // back at camp: the loot waits there for whoever beats it
    const s=byId(G.sites,a.from);a.dead=true;if(!s||s.back)return;s.loot=s.loot||{f:0,w:0,s:0};for(const r in a.load)s.loot[r]+=a.load[r];
    const k=clamp((s.cap-sum(s.u))/Math.max(1,sum(a.u)),0,1);for(const t of FOOT)s.u[t]+=a.u[t]*k;return}
  const got=loadOf(a);for(const r in a.load)gain(l,r,a.load[r]);
  // The fallen who recover never go over the room for troops: their places were kept, but gear or a perk may have changed since.
  {const f=mends(l,a),lost=a.lost,back=TK.reduce((n,t)=>n+(lost[t]||0)*f,0);a.lost=zero();const room=Math.max(0,troopRoom(l)-troopsAll(l)-fallen(l)),k=back>room+4?room/back:1;
  for(const t of TK)l.tr[t]=(l.tr[t]||0)+Math.floor((a.u[t]||0)+(lost[t]||0)*f*k+.3)}
  const more=a.join?Math.floor(Math.max(0,Math.min(a.join,troopRoom(l)-troopsAll(l)+sum(a.u)-fallen(l)))):0;for(let i=0;i<more;i++)l.tr[FOOT[i%3]]++; // Spartacus's recruits, as far as there is room
  if(more&&!l.id)ui.toast(`${more} recruit${more>1?'s':''} came home with ${HR[a.h].n}`);
  heroOf(a).out=0;a.dead=true;
  if(got>5){
    for(const q of l.q)q.t-=Math.min(8,1+got/60)*(a.h==='deme'?2:1); // each load brought home hurries the builders
    if(!l.id){if(got>30)G.st.gath++;ui.toast(`${HR[a.h].n} brought home ${fmt(got)} resources`+(l.q.length?' and hurried the builders':''));ui.sfx('coin')}
  }
}
export const homeOf=a=>a.o===BAND?{x:a.hx,y:a.hy}:G.lords[a.o];
const MOVING=.75,FLEE=.4; // how hard an army hits back while it marches, and while it runs
function tickArmy(a,dt){
  if(a.h==='king')return tickKing(a,dt,move);
  const l=lordOf(a),home=homeOf(a);if(a.sh>0)a.sh-=dt;
  // Hit back at whoever is attacking, also on the move. Until 0.29.0 an army on its way never did, so hunting them cost nothing.
  // One that breaks leaves a rearguard for 2 seconds, although whoever beat it has turned for home by then.
  const foe=a.st==='flee'?a.hk==='army'&&G.t-a.ht<2?[byId(G.armies,a.hit)].find(x=>x&&x.st!=='flee'&&dist(x,a)<130):null:G.t-a.ht<.6?attacker(a):null,back=k=>{if(foe)strike(a,'army',foe,'army',dt*k)};
  if(a.st==='flee'||a.st==='home'){back(a.st==='flee'?FLEE:MOVING);if(move(a,home.x,home.y+30,12,dt))dock(a,l);return}
  if(a.st==='hold'){
    const s=find(a.tg);let e=foe;
    if(!e&&s&&s.u&&G.t-s.ht<.6)e=attacker(s);
    if(e&&dist(a,e)<130)strike(a,'army',e,'army',dt);
    if(a.tg.k==='site'&&(!s||s.o!==a.o)){if(s)a.st='go';else a.st='home'}
    return;
  }
  const e=find(a.tg),k=a.tg.k;
  if(!e){a.st='home';return}
  if(a.st==='gather'){
    if(frozen(e)){a.st='home';return}
    if(foe){strike(a,'army',foe,'army',dt);return}
    const room=carry(a)-loadOf(a),h=heroOf(a);
    const q=Math.min(gRate(l,h,a.u)*dt,room,e.amt);
    a.load[e.r]+=q;e.amt-=q;addXp(l,h,q*(h.k==='saca'?.1:.05));
    if(e.amt<=.5||(e.amt<40&&room<=q+.01)){e.back=G.t+50+R()*40}
    if(e.back||room<=q+.01)a.st='home';
    return;
  }
  if(!move(a,e.x,e.y,REACH[k],dt)){a.fight=0;if(foe!==e)back(MOVING);return}
  if(k==='pt'){a.st='hold';return}
  if(k==='node'){
    const other=G.armies.find(x=>x!==a&&x.st==='gather'&&x.tg.id===e.id);
    if(!other)a.st=frozen(e)?'home':'gather';else if(other.o===a.o||tw('league')&&a.o&&other.o&&a.o<BAND&&other.o<BAND)a.st='home';else strike(a,'army',other,'army',dt);
    return;
  }
  if(k==='army'){if(e.o===a.o)a.st='home';else strike(a,'army',e,'army',dt);return}
  if(k==='site'){
    if(sealed(e)){if(!a.o)ui.toast(`The ${e.n} is still sealed`);a.st='home';return}
    if(e.o===a.o){if(a.drop&&e.k!=='camp'){const n=Math.floor(sum(a.u));post(a,e);if(!a.o)ui.toast(`${n} troops now guard ${e.n}`,e)}else a.st='hold';return}
    if(foe&&!e.u.i&&!e.u.a)strike(a,'army',foe,'army',dt);else strike(a,'army',e,'site',dt);
    if(sum(e.u)<1&&a.st!=='flee')siteFalls(a,e);
    return;
  }
  if(k==='city'){
    if(shielded()&&a.o!==BAND){if(!a.o)ui.toast(`Every city is shielded ${shieldFor()}`);a.st='home';return}
    if(G.t-e.ht>20&&!e.id)ui.toast('Your city is under attack!',e,1);
    if(sum(units(e,k))>=1)strike(a,'army',e,'city',dt);
    else{ // garrison beaten: break the walls and carry off supplies
      e.hit=a.id;e.hk='army';e.ht=G.t;if(a.o!==BAND)e.wall-=wallHit(a)/(isGov(e,'tam')?2:1)*dt;
      const room=carry(a)-loadOf(a);if(room>0)for(const r in a.load){const q=Math.min((a.o===BAND?5:3)*dt,e.res[r],room/3);a.load[r]+=q;e.res[r]-=q}
      if(a.o===BAND){a.rob=(a.rob||0)+dt;if(a.rob>40||room<1||sum3(e.res)<1)a.st='home';return} // a warband robs the city for a while and leaves
      if(e.wall<=0){if(!e.id&&(G.sacks||0)<dif().sacks)sack(a,e);else cityFalls(a,e)}
    }
  }
}
export function attacker(e){if(e.hk!=='army')return null;const a=byId(G.armies,e.hit);return a&&a.st!=='flee'&&a.st!=='home'&&dist(a,e)<130?a:null}
// Everyone who is attacking this city or place right now.
function besiegers(e,k){const a=attacker(e),near=G.armies.filter(x=>!x.dead&&x.st==='go'&&x.o!==(k==='city'?e.id:e.o)&&x.tg.k===k&&x.tg.id===e.id&&dist(x,e)<REACH[k]+12);if(a&&!near.includes(a))near.push(a);return near}
export function step(dt){
  if(G.over)return;G.t+=dt;
  for(const l of G.lords){
    if(!l.alive)continue;
    for(const r in RES)gain(l,r,rate(l,r)*dt);
    const work=1+2*gp(l,'arch')+.08*gk(l,'mason');if(l.sh>0)l.sh-=dt;
    for(const b of l.back||[])if((b.t-=dt)<=0){sum(l.tr);for(const t of TK)l.tr[t]+=b.u[t]}if(l.back&&l.back.length)l.back=l.back.filter(b=>b.t>0);
    for(const q of [...l.q]){q.t-=dt*work;if(q.t>0)continue;
      const x=at(l,q.p);l.q=l.q.filter(y=>y!==q);if(!x)continue;x.l++;tally(l);if(x.k==='walls')l.wall+=260;if(l.id)continue;
      ui.toast(x.l>1?`${BL[x.k].n} upgraded to level ${x.l}`:`${BL[x.k].n} built`);ui.sfx('build');
      if(x.k==='keep'&&(x.l===4||x.l===9))ui.toast('You have another builder');
    }
    if(l.b.hall)for(const h of l.heroes)if(!h.out)addXp(l,h,.07*l.b.hall*dt);
    if(l.tq){l.tq.p+=dt*(1+.2*(l.b.barracks-1))*.9*(1+2*gp(l,'sunt')+.08*gk(l,'drill'))*(l.tq.k==='t'&&isGov(l,'arch')?2:1)/(TR[l.tq.k].time||1);while(l.tq&&l.tq.p>=1){l.tq.p--;l.tr[l.tq.k]=(l.tr[l.tq.k]||0)+1;if(!l.id)G.st.trained++;if(--l.tq.n<=0)l.tq=null}}
    if(cold()&&l.res.f<=0&&rate(l,'f')<0){const f=1-.003*dt;for(const u of [l.tr,...armyOf(l).map(a=>a.u)])for(const t of TK)u[t]=(u[t]||0)*f;if(!l.id&&!(G.t<l.hungry)){l.hungry=G.t+30;ui.toast('No food left! Your troops are deserting',null,1)}}
    if(l.tr.t>=1)volley(l,G.armies.filter(a=>!a.dead&&!a.safe&&a.o!==l.id&&a.st==='go'&&a.tg.k==='city'&&a.tg.id===l.id&&!(shielded()&&a.o!==BAND)&&dist(a,l)<TREB.range&&dist(a,l)>REACH.city+4),dt);
    const calm=G.t-l.ht>8;
    if(calm&&l.fell){sum(l.tr);for(const t of TK)l.tr[t]+=l.fell[t];l.fell=null}
    if(calm){l.mil=Math.min(milMax(l),l.mil+.5*dt);l.wall=Math.min(wallMax(l.b.walls),l.wall+6*dt)}
    else{const near=G.t-l.ht<.6?besiegers(l,'city'):[];if(near.length&&sum(units(l,'city'))>=1)sweep(l,'city',near,dt)}
    if((l.id?!resting():G.auto)&&(l.th-=dt)<=0){l.th=(l.id?1.5:+G.auto||1.5)*(1+R()*.7);think(l)}
    if(G.over)return;
  }
  for(const l of G.lords)l.land={};
  for(const s of G.sites)if(s.b&&s.o>=0){const l=G.lords[s.o];l.land[s.b]=1;l.mat[LAND[s.b][2]]+=dt/(s.b==='xp'?40:20)}
  for(const s of G.sites){
    if(G.king&&s.k==='camp'&&s.back){s.back=G.t+70;continue} // nothing to farm while the High King is out
    if(s.back){if(G.t>s.back){s.back=0;s.lv=Math.max(s.lv,Math.min(12,1+Math.floor(G.t/240),s.lv+1));const n=s.cap=12+s.lv*14;s.u={i:n*.4,a:n*.3,c:n*.3};s.x=s.ox+(R()-.5)*50;s.y=s.oy+(R()-.5)*50}continue}
    if(G.t-s.ht>8){const n=sum(s.u)-(s.g?sum(s.g):0);if(n<s.cap){const q=(s.o>=0?2:.5)*dt/3;for(const t of FOOT)s.u[t]+=q}}
    else{const near=G.t-s.ht<.6?besiegers(s,'site'):[];if(near.length)sweep(s,'site',near,dt,s.royal&&s.k==='crown'?.65:undefined)}
  }
  for(const n of G.nodes)if(n.back&&G.t>n.back){n.back=0;n.amt=Math.round(n.max*(1+Math.min(5,G.t/900)))}
  for(const a of [...G.armies]){if(G.over)return;if(!a.dead&&lordOf(a).alive)tickArmy(a,dt)}
  G.armies=G.armies.filter(a=>!a.dead);
  raid(dt);island(dt);if(isFinal())king(dt);if(!resting())pact();
  if(G.t>=SHIELD&&G.t-dt<SHIELD&&!tw('crown'))ui.toast('The shields are down. Cities can be attacked now!',null,1);
  if(G.free&&G.t>=G.leave){G.over={win:true,why:'The isle is yours, and your ships are ready.',done:1};return}
  if(!G.opened&&G.t>=G.crownAt){G.opened=1;if(!tw('bandit'))ui.toast('The gates of the Crown Keep are open!',{x:900,y:900},1)}
  if(G.crown.o>=0&&tw('crown')){const o=G.crown.o,l=G.lords[o];G.crown.t+=dt;G.crown.sc[o]+=dt*(1+.25*G.sites.filter(s=>s.b&&s.o===o).length);if(!G.free&&G.crown.sc[o]>=race(o))end(!o,o?`${LORDS[o].n} filled their time at the Crown.`:'You filled your time at the Crown.')}
  else if(G.crown.o>=0&&!tw('bandit')){G.crown.t+=dt;if(!G.free&&G.crown.t>=crownNeed(G.crown.o))end(!G.crown.o,G.crown.o?`${LORDS[G.crown.o].n} held the Crown Keep.`:'You held the Crown Keep.')}
  const g=GOALS[G.goal];if(g&&g[4]()){me().res[g[2]]+=g[3];ui.toast(`Goal done: +${g[3]} ${RES[g[2]].n.toLowerCase()}`);G.goal++}
  if(G.t>=G.logT)record()
}

// A small history kept in the save, so a save code shows how the match went. See tools/decode.js.
function record(){
  G.log.push([+(G.t/60).toFixed(1),...['f','w','s'].map(r=>Math.floor(me().res[r])),...G.lords.flatMap(l=>l.alive?[l.b.keep,Math.floor(troopsAll(l)),l.bl.reduce((s,x)=>s+x.l,0)]:[0,0,0])]);
  if(G.log.length>90){G.log=G.log.filter((x,i)=>i%2===0);G.logI*=2}G.logT=G.t+G.logI;
}

// The record of this island, thinned out, and of the few before it. It travels with the save when you sail.
export function history(){
  const k=Math.ceil(G.log.length/20);
  return[...(G.past||[]),{isl:G.isl,tw:G.tw,diff:G.diff,t:Math.round(G.t),why:G.won?G.won.why:G.over?G.over.why:'',won:G.won||null,st:G.st,heroes:crewOf(me()).map(h=>[h.k,h.lv,h.sr]),log:G.log.filter((x,i)=>i%k===0),ev:G.ev.slice(-15)}].slice(-4);
}
