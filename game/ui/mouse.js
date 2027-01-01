// The mouse on a computer: selecting, right-click, tooltips.
import {$,TAU,clamp,clock,dist,fmt} from '../core/base.js';
import {G,me,playing,sum} from '../core/state.js';
import {BL,HR,MAT,MAXL,RES,TK,TR,W} from '../core/data.js';
import {find,heroBy} from '../core/crew.js';
import {armyCap,at,bcost,btime,capOf,carry,fallen,homeN,loadOf,order,plots,rate,troopRoom,troopsAll,whyNot} from '../core/rules.js';
import {BUSY,assign,foeAt,forecast,outOf,reachT,settle,spare,suggest} from '../core/advice.js';
import {drag,hitAt,plotAt,pt,tgOf,view} from './input.js';
import {PCM,UI} from './device.js';
import {sfx} from './sound.js';
import {VH,VW,cv,fx} from './art.js';
import {nameOf,toW} from './map.js';
import {town} from './town.js';
import {STAT,TXT,about,closeSheet,costHtml,draft,drawSend,group,hud,marchAll,noGo,nobody,openSend,outcome,paused,putAllOn,putDraft,show,toast} from './panels.js';

// ---------- Mouse on a computer ----------
// sel: the leaders the next right-click is for. hov: what the mouse is over, {x, y, h: map target, p: plot, el: page element}.
export const sel=new Set();export let hov=null,tipFor='',tipAt=0,tipHtml='';
// Who would go to a target: these leaders, or the best pick. Empty if nobody can.
function plan(tg,keys,full){
  const e=find(tg),d={tg,picks:[],own:false,best:!keys.length,all:false};if(!e||noGo(tg,e))return d;
  d.picks=keys.length?assign(tg,keys):suggest(tg);
  if(keys.length>1&&d.picks.length>1&&!group(tg)){const b=d.picks.map(p=>{const h=heroBy(me(),p.h);return{p,r:spare(h),t:reachT(h,tg,e,p.u)}}).sort((a,b)=>(a.r>=BUSY)-(b.r>=BUSY)||a.t-b.t)[0];d.picks=[b.p]} // the nearest, but someone without a job first
  d.full=!!full;settle(d,d.picks,d.full);return d;
}
export const ownSite=tg=>tg.k==='site'&&find(tg).o===0&&find(tg).k==='vil'; // how many to leave there is the question, so the panel opens
export function command(x,y,full){ // full: with Shift, as many troops as they can lead
  if(view!=='map')return closeSheet();
  const w=toW(x,y);let h=hitAt(w);if(h&&h.k==='army'&&!h.e.o&&dist(w,me())<82)h={k:'city',e:me()}; // your city, not the army at its gate
  const own=h&&h.k==='city'&&h.e.id===0,free=!h||h.k==='army'&&h.e.o===0,keys=[...sel],as=keys.map(k=>outOf(heroBy(me(),k))).filter(a=>a&&a.st!=='flee'),done=()=>{sel.clear();putAllOn(false);closeSheet();hud()};
  if(!keys.length){if(!own&&!free){sfx('tap');openSend(tgOf(h))}else closeSheet();return}
  if(own||free){
    if(!as.length)return toast(own?'They are already home':'Right-click a resource, camp, village or rival');
    as.forEach((a,i)=>order(a,own?{k:'city',id:0}:{k:'pt',x:clamp(w.x+(as.length>1?Math.cos(i*TAU/as.length)*34:0),20,W-20),y:clamp(w.y+(as.length>1?Math.sin(i*TAU/as.length)*24:0),20,W-20)}));
    sfx('march');if(own)toast(as.length>1?'They are coming home':`${HR[as[0].h].n} is coming home`);return done();
  }
  // Straight away if it can be won. Otherwise the panel opens, with the forecast and the way to change it.
  const tg=tgOf(h),d=plan(tg,keys,full),f=foeAt(tg);
  if(!d.picks.length||f&&!forecast(tg,d.picks,f).win||ownSite(tg)){sfx('tap');openSend(tg,keys);if(draft.picks.length===1&&ownSite(tg)&&!heroBy(me(),draft.picks[0].h).out){draft.edit=true;drawSend()}return}
  putDraft(d);if(marchAll()){sfx('march');fx({k:'txt',x:h.e.x,y:h.e.y,s:d.picks.map(p=>HR[p.h].n).join(', '),c:'#ffe9a8',t:1.2});done()}
}
const tipBox=(t,p,k)=>`<b class="t">${t}</b>${[].concat(p).filter(Boolean).map(x=>`<p>${x}</p>`).join('')}${k?`<p class="k">${k}</p>`:''}`;
function tipText(){
  const l=me(),{h,el}=hov;
  if(el){
    const r=el.dataset.r;if(r==='t')return tipBox('Troops',[`${fmt(troopsAll(l))} of ${troopRoom(l)}, ${homeN()} of them at home.`,fallen(l)>=1?`${Math.round(fallen(l))} more places are kept for the wounded, who recover when their army gets home.`:''],'Click to train more');
    if(MAT[r])return tipBox(MAT[r].n,'From bandit camps and special lands. For gear and skills.','Click for the nearest camp');
    if(RES[r])return tipBox(RES[r].n,[`${fmt(l.res[r])} of ${fmt(capOf(l))}.`,`${rate(l,r)<0?'−':'+'}${Math.abs(rate(l,r)).toFixed(1)} a second.`],'Click to send a leader for more');
    const k=el.dataset.h,x=k&&heroBy(l,k);if(x){const a=outOf(x);return tipBox(`${HR[k].n}, level ${x.lv}`,[a?`${TXT[a.st]} with ${TK.filter(t=>a.u[t]>=1).map(t=>`${Math.floor(a.u[t])} ${TR[t].n.toLowerCase()}`).join(', ')||'nobody'}. Carrying ${fmt(loadOf(a))} of ${fmt(carry(a))}.${a.join>=1?` ${Math.floor(a.join)} recruits will come home too.`:''}`:`In the city. Leads up to ${armyCap(l,x)} troops.`,HR[k].out+'.'],'Click, then right-click a target. Shift adds more leaders')}
    return'';
  }
  if(hov.p!=null){
    const x=at(l,hov.p);if(!x)return tipBox(hov.p<plots(l)?'Empty plot':'Closed plot',hov.p<plots(l)?'':`Opens at Keep level ${l.b.keep+1}.`,hov.p<plots(l)?'Click to build':'');
    const q=l.q.find(q=>q.p===x.p),n=x.l,why=whyNot(l,x),a=n?STAT[x.k](l,x,n):[],b=n<MAXL?STAT[x.k](l,x,n+1):null;
    return`<b class="t">${BL[x.k].n}${n?' '+n:''}</b>`+a.map((y,i)=>`<div class="gain"><span>${y[0]}</span><b>${y[1]}${b&&b[i][1]!==y[1]?` <em>→ ${b[i][1]}</em>`:''}</b></div>`).join('')+(q?`<p>Ready in ${clock(q.t)}.</p>`:n<MAXL?costHtml(bcost(x.k,n),l)+`<p>${why&&why!=='short'?why:`Takes ${clock(btime(x.k,n))}`}.</p>`:'');
  }
  if(!h)return'';const e=h.e,tg=tgOf(h),keys=[...sel],who=keys.map(k=>HR[k].n).join(', ');
  if(h.k==='city'&&!e.id)return tipBox('Your city',`${homeN()} troops at home.`,keys.length?'Right-click to call them home':'Click to go inside');
  if(h.k==='army'&&!e.o)return tipBox(nameOf(h),`${TXT[e.st]}. ${about(tg,e)}.`,'Click to select');
  const d=plan(tg,keys),ps=d.picks,txt=ps.length?`<b>${ps.map(p=>HR[p.h].n).join(', ')}</b>, ${ps.reduce((n,p)=>n+sum(p.u),0)} troops: ${outcome(e,{...d,best:false})}`:noGo(tg,e)?'':keys.length?`${who} can’t go there right now.`:nobody(tg,1),f=foeAt(tg),bad=f&&ps.length&&!forecast(tg,ps,f).win;
  return tipBox(nameOf(h),[about(tg,e)+'.',txt],noGo(tg,e)?'':keys.length&&ps.length&&ownSite(tg)?'Right-click to choose how many to leave there':keys.length&&ps.length&&!bad?d.few<d.max?`Right-click to send, with Shift all ${d.max}. Click to choose`:'Right-click to send. Click to choose troops':'Click to plan it');
}
export function tipDraw(){
  const t=$('tip');if(!PCM||!hov||drag||pt.size||paused||!playing||G.over||G.tour){t.hidden=true;tipFor='';cv.style.cursor='';return}
  if(!hov.el){hov.h=null;hov.p=null;if(view==='map')hov.h=hitAt(toW(hov.x,hov.y));else hov.p=plotAt((hov.x-town.x)/town.s,(hov.y-town.y)/town.s)}
  cv.style.cursor=hov.h||hov.p!=null?'pointer':'';
  const id=hov.el?'e'+(hov.el.dataset.r||hov.el.dataset.h):hov.h?hov.h.k+hov.h.e.id+[...sel]:hov.p!=null?'p'+hov.p:'',now=performance.now();
  if(!id){t.hidden=true;tipFor='';return}
  if(id!==tipFor||now-tipAt>500){tipFor=id;tipAt=now;const h=tipText();if(h!==tipHtml){tipHtml=h;show(t,h)}}
  t.hidden=!tipHtml;if(t.hidden)return;
  // Beside the mouse, on whichever side has room.
  const w=t.offsetWidth,h=t.offsetHeight;let x=hov.x+18,y=hov.y+18;if(x+w>VW-8)x=hov.x-w-14;if(y+h>VH-8)y=Math.max(8,hov.y-h-14);
  t.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;
}
addEventListener('pointermove',e=>{
  if(!PCM||e.pointerType==='touch')return;const el=e.target.closest&&e.target.closest('#top [data-r],#heroes [data-h]:not(.all)');
  hov=el||e.target===cv?{x:e.clientX/UI,y:e.clientY/UI,el,h:hov&&!el?hov.h:null,p:null}:null;tipDraw();
});
document.documentElement.addEventListener('pointerleave',()=>{hov=null;tipDraw()});
addEventListener('contextmenu',e=>{if(PCM&&e.target.tagName!=='TEXTAREA')e.preventDefault()});
// Other files can read these but not replace them, so they call these instead.
export const putHov=v=>hov=v;
