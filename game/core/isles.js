// Raiders, and the special rule of each kind of isle.
import {R,dist,fmt} from './base.js';
import {G,id,me,resting,sum} from './state.js';
import {ui} from './hooks.js';
import {BAND,FOOT,HOST,HR,SHIELD,THRONE,TK,dif,frost,has,isFinal,shielded,tw,zero} from './data.js';
import {find} from './crew.js';
import {armyCap,armyOf,fill,heroOf,send,troopsAll} from './rules.js';
import {power} from './fight.js';
import {inFight,predict} from './advice.js';
import {together} from './rivals.js';

// ---------- Raiders ----------
// Camps send out small, reckless bands to steal from resource spots and drive weak garrisons out of villages.
export function raid(dt){
  if(G.t<240||resting()||(G.raidT-=dt)>0)return;G.raidT=20+R()*20;
  const out=G.armies.filter(a=>a.o===BAND&&!a.band);if(out.length>=4)return;
  const camps=G.sites.filter(s=>s.k==='camp'&&!s.back&&G.t-s.ht>15&&sum(s.u)>s.cap*.75&&!out.some(a=>a.from===s.id));if(!camps.length)return;
  const s=camps[Math.floor(R()*camps.length)],n=Math.round(sum(s.u)*.35),near=e=>dist(s,e)<540,T=[];
  for(const e of G.nodes)if(!e.back&&e.amt>60&&near(e)&&!out.some(a=>a.tg.id===e.id)){const w=G.armies.find(a=>a.st==='gather'&&a.tg.id===e.id);if(w&&!w.o&&has(me(),'bandit'))continue;T.push([{k:'node',id:e.id},w]);if(w)T.push([{k:'node',id:e.id},w])}
  for(const e of G.sites)if(e.k==='vil'&&e.o>=0&&!(e.o===0&&has(me(),'bandit'))&&near(e)&&n>sum(e.u)*.9)T.push([{k:'site',id:e.id},e]);
  if(!T.length)return;const [tg,w]=T[Math.floor(R()*T.length)],u={i:n*.4,a:n*.3,c:n*.3};for(const t of FOOT)s.u[t]=Math.max(0,s.u[t]-u[t]);
  G.armies.push({id:id(),o:BAND,h:'raid',from:s.id,hx:s.x,hy:s.y-30,x:s.x,y:s.y,u,n0:n,lost:zero(),load:{f:0,w:0,s:0},st:'go',tg,rage:0,sh:0,hit:0,ht:-99,face:1,ph:R()*9});
  if(w&&w.o===0)ui.toast(w.h?`Bandits are coming for ${HR[w.h].n}`:`Bandits are coming for ${w.n}`,w);
}

// ---------- What each kind of island does ----------
export function island(dt){
  const f=frost();
  if(f){if(f.on&&!G.ice){G.ice=1;ui.toast('Winter is here. Farms stop and every soldier eats',null,1)}else if(!f.on&&G.ice){G.ice=0;ui.toast('The snow melts. Your farms are back')}
    else if(!f.on&&f.left<=60&&f.left+dt>60)ui.toast('Winter comes in a minute. Fill your stores with food',null,1)}
  if(resting())return;
  if(tw('league')&&G.t>=G.hostT-60&&G.t-dt<G.hostT-60){ // in time to come home and train
    const n=G.lords.reduce((s,l)=>{const h=l.id&&l.alive&&[...l.heroes].sort((a,b)=>b.lv-a.lv)[0];return h?s+Math.min(troopsAll(l)*hostPart(),armyCap(l,h)):s},0);
    if(n>=12)ui.toast(`The League marches in a minute, with about ${fmt(n)} troops. You have ${fmt(troopsAll(me()))}: bring them home and train more`,me(),1)}
  if(tw('league')&&G.t>=G.hostT){G.hostT+=HOST;march()}
  if(tw('bandit')){
    const s=G.sites.find(s=>s.k==='crown');
    if(s.o<0&&!G.king){s.cap=holdOut();if(sum(s.u)>s.cap){const k=s.cap/sum(s.u);for(const t of FOOT)s.u[t]*=k}
      if((G.bandT-=dt)<=0){G.bandT=130+R()*50;
        const L=G.lords.filter(l=>l.alive),l=L[Math.floor(R()*L.length)],n=Math.round((25+G.t/60*7)*(1+.15*(G.isl-1))*(G.lords[1]===l||l.id?1:.7+.12*G.diff));
        G.armies.push({id:id(),o:BAND,h:'raid',band:1,from:s.id,hx:s.x,hy:s.y,x:s.x,y:s.y+30,u:{i:n*.4,a:n*.3,c:n*.3,t:0},n0:n,lost:zero(),load:{f:0,w:0,s:0},st:'go',tg:{k:'city',id:l.id},rage:0,sh:0,hit:0,ht:-99,face:1,ph:R()*9});
        if(!l.id)ui.toast(`${n} ${isFinal()?'of the High King’s guards':'outlaws'} are coming to rob your city!`,s,1)}}}
}
// Defenders of the outlaw stronghold: more every minute, 3% fewer for each camp you beat.
export const holdOut=()=>isFinal()?THRONE(G.diff)+12*G.t/60:(800+16*G.t/60)*(1+.25*(G.isl-1))*Math.max(dif().firm,.97**G.st.camps);
// The League: every rival sends part of their troops, more each time, timed to arrive together.
const hostPart=()=>Math.min(.55,.26+.015*G.diff+.03*(G.hosts||0))*(G.tw.length>1?.8:1);
export function march(tg={k:'city',id:0},part=0){
  const out=[];if(!part){part=hostPart();G.hosts=(G.hosts||0)+1}
  for(const l of G.lords){const h=l.id&&l.alive&&[...l.heroes].filter(h=>!h.out).sort((a,b)=>b.lv-a.lv)[0],n=sum(l.tr)*part;if(!h||n<12)continue; // one big army each: many small ones at once would be too strong for any city
    const a=send(l,h.k,fill(l,n),{...tg});if(a){a.host=1;out.push(a)}}
  if(!out.length)return;together(out);
  ui.toast(`${tw('league')?'The League is marching on':'Your rivals march together on'} ${tg.k==='city'?'you':'the Crown Keep'} with ${fmt(out.reduce((n,a)=>n+sum(a.u),0))} troops!`,out[0],1);return out.length;
}
// From Tough on, rivals who are not allies still strike together when that can win: at your city, or at the Crown Keep while you hold it.
// Their leaders are nearly always out gathering, so they all come home first (muster). They say so PACT seconds before (G.pact: when they set out),
// and there is time for you to come home too. D.share of their troops at home goes, and more the longer it takes (bold), or a player who only digs in would never see them.
const PACT=45,bold=()=>Math.min(.92,dif().share+.014*Math.max(0,G.t-SHIELD)/60),pactAt=()=>{const cr=G.sites.find(s=>s.k==='crown');return cr.o===0&&!tw('bandit')?{k:'site',id:cr.id}:shielded()||G.t<(me().truce||0)?null:{k:'city',id:0}};
export function pact(){
  const D=dif();if(!D.pact||tw('league')||G.free||G.t<SHIELD+60)return;
  if(G.pact){if(G.t<G.pact)return;G.pact=0;const tg=pactAt();G.pactT=G.t+(tg&&march(tg,bold())?D.pact:60);me().warT=G.t;return}
  if(G.t<(G.pactT||0))return;G.pactT=G.t+40;const tg=pactAt();if(!tg)return;
  const u=zero();let lead=null,n=0;for(const l of G.lords){const h=l.id&&l.alive&&[...l.heroes].sort((a,b)=>b.lv-a.lv)[0];if(!h)continue;const all={...l.tr};sum(all);for(const a of armyOf(l))if(a.st!=='flee'&&!inFight(a))for(const t of TK)all[t]+=a.u[t]||0;if(sum(all)*bold()<30)continue;n++;for(const t of TK)u[t]+=all[t]*bold();if(!lead||h.lv>heroOf(lead).lv)lead={o:l.id,h:h.k}}
  const e=find(tg);if(n<2||!predict({...lead,u},e,tg.k,tg.k==='site'?G.armies.filter(a=>!a.o&&a.st==='hold'&&dist(a,e)<130).reduce((s,a)=>s+power(a,'army'),0):0).win)return;
  G.pact=G.t+PACT;ui.toast(`Your rivals gather to march on ${tg.k==='city'?'your city':'the Crown Keep'} together in ${PACT} seconds!`,e,1);
}
export const muster=l=>!!G.pact&&!!l.id||tw('league')&&(G.hostT-G.t<50||!l.id&&G.t>SHIELD&&HOST-(G.hostT-G.t)<50); // allies gather at home before they march, and the simulator's player waits for them there
