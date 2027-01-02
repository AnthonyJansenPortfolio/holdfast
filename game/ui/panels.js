// The panels, the top and the sides of the screen.
import {$,clamp,clock,dist,fmt} from '../core/base.js';
import {G,crewOf,me,opt,playing,sum} from '../core/state.js';
import {ARMS,BAND,BK,BL,FOOT,GEAR,GOALS,GV,HR,LAND,LORDS,MAT,MAXL,PERS,PLOT,RES,SLOT,TIER,TK,TR,addPerk,cold,dif,frost,frozen,ico,isFinal,perk,perkAll,perkPts,perkTip,perksOf,race,shieldFor,shielded,storeCap,tw,waiting,wallMax,winBy,zero} from '../core/data.js';
import {kingLine,weak} from '../core/king.js';
import {byId,crownNeed,find,heroBy,sealed} from '../core/crew.js';
import {armyCap,armyOf,at,away,bcost,better,btime,build,builders,canGear,canRaze,canSk,capOf,carry,countB,equip,fallen,fill,firstSlot,forge,gRate,gcost,catchUp,gearWhy,govP,homeN,isGov,loadOf,lvCap,makes,maxTier,melt,milMax,order,pace,place,plots,plotsAt,post,rate,raze,send,skCost,space,temper,tierCap,trCost,train,troopRoom,troopsAll,unpost,whyNoNew,whyNot,xpNeed} from '../core/rules.js';
import {shaken,sum3,units,wallHit} from '../core/fight.js';
import {assign,backHome,canGo,eta,foeAt,forecast,freeHeroes,inFight,joining,nearestNode,outOf,reachT,roomIn,settle,suggest,usable,whole} from '../core/advice.js';
import {ownSite,sel,tipDraw} from './mouse.js';
import {PCM,words} from './device.js';
import {sfx} from './sound.js';
import {VW,shade} from './art.js';
import {cam,look,lookHome,nameOf,putCut,still} from './map.js';
import {drag,putView,view} from './input.js';
import {hint,menu} from './menus.js';
import {saveOpt} from './saves.js';

function fetchRes(r){
  const n=nearestNode(r);if(!n&&r==='f'&&cold())return toast('The wheat is frozen until winter ends');if(!n)return toast(`No free ${RES[r].n.toLowerCase()} on the map right now`);
  if(!usable({k:'node',id:n.id}).length)return toast('None of your heroes can go right now');
  setView('map');look(n);openSend({k:'node',id:n.id});
}
// Iron, hide and gems come from bandit camps, so suggest the nearest one that is free.
function fetchMat(m){
  const l=me(),s=G.sites.filter(s=>s.k==='camp'&&!s.back&&!armyOf(l).some(a=>a.st==='go'&&a.tg.k==='site'&&a.tg.id===s.id)).sort((a,b)=>dist(a,l)-dist(b,l))[0];
  if(!s)return toast(`${MAT[m].n} comes from bandit camps, and there are none right now`);
  toast(`Bandit camps drop ${MAT[m].n.toLowerCase()}`);setView('map');look(s);openSend({k:'site',id:s.id});
}

// ---------- Panels ----------
export let sheet=null,sheetHtml='',draft=null,paused=false;
export const costHtml=(c,l,m=1)=>'<div class="cost">'+Object.entries(c).map(([r,v])=>`<span class="${l.res[r]<v*m?'no':''}">${ico(r)} ${fmt(v*m)}</span>`).join('')+'</div>';
let openedAt=0; // a tap that opens a panel must not also press the button that appears under the finger
const mats=l=>`<div class="mats">${Object.keys(MAT).map(m=>`<span>${ico(m)} ${Math.floor(l.mat[m])} ${MAT[m].n.toLowerCase()}</span>`).join('')}</div>`;
// What a building gives at a level, as [label, value] rows, so panels can show now and next side by side.
const making=n=>(l,x,lv)=>[[n+' a second',makes(x.k,lv).toFixed(1)]];
export const STAT={keep:(l,x,n)=>[['Other buildings up to level',n+1],['Plots',plotsAt(n)],['Builders',1+(n>=4)+(n>=9)]],farm:making('Food'),mill:making('Wood'),quarry:making('Stone'),
 barracks:(l,x,n)=>[['Room for troops','+'+40*n],['Training speed','+'+20*(l.b.barracks-x.l+n-1)+'%']],smithy:(l,x,n)=>[['Troop damage','+'+6*(n-1)+'%']],walls:(l,x,n)=>[['Wall strength',wallMax(n)],['Militia',Math.round(12*n*milMax(l)/(12*l.b.walls))],['Defender toughness','+'+8*n+'%']],store:(l,x,n)=>[['Holds of each',fmt(storeCap(n))]],
 armory:(l,x,n)=>[['Best gear',TIER[Math.min(tierCap(),1+Math.floor(n/3))][0]]],hosp:(l,x,n)=>[['More fallen recover','+'+2*n+'%']],hall:(l,x,n)=>[['Experience at home',(.07*n).toFixed(2)+'/s'],['Skill rank up to',Math.min(tierCap(),Math.floor((n+1)/2))]]};
export const govLines=h=>{const V=GV[h.k],p=govP(h);return[['City',V.do(p)],['Armies',V.aid(p)],['Under attack',V.def]]},leadLines=k=>[['On the map',HR[k].out],['In a fight',HR[k].war],['Skill',HR[k].sk]];
const lines=a=>a.map(([x,y])=>`<p><b style="color:var(--acc)">${x}:</b> ${y}.</p>`).join('');
const NEWB=BK.filter(k=>BL[k].d),needs=(l,c)=>{const m=Object.keys(c).filter(r=>l.res[r]<c[r]);return m.length?'Not enough '+m.map(r=>RES[r].n.toLowerCase()).join(' and '):''};
// Marks a button as choice number i of a panel, for the number keys (an s in front: with Shift). why: what the key says when the choice is off.
export const pickKey=(i,why)=>`data-k="${i}"${why?` data-why="${why}" disabled`:''}`,picking=()=>!!sheet&&(sheet.k==='n'||sheet.k==='p'||sheet.k==='g'||sheet.k==='b'&&(at(me(),sheet.v)||{}).k==='barracks'&&at(me(),sheet.v).l>0);
export function openSheet(k,v){openedAt=performance.now();sheet={k,v};sheetHtml='';if(k!=='g')drawSheet()}
export const noGo=(tg,e)=>tg.k==='site'&&sealed(e)||tg.k==='city'&&shielded()||tg.k==='node'&&(frozen(e)||G.armies.some(a=>!a.o&&a.st==='gather'&&a.tg.id===e.id)); // closed, or already being gathered
export function closeSheet(){sheet=null;sheetHtml='';$('sheet').hidden=true;$('app').classList.remove('open')}
// Opens a panel from another one. Back, and Esc, return to where it was opened.
function goSheet(k,v,more={}){const from=sheet;openSheet(k,v);Object.assign(sheet,more,{from});sheetHtml='';drawSheet()}
export function backSheet(){const f=sheet.from;openedAt=performance.now();sheet={...f};sheetHtml='';drawSheet()}
function head(t,sub){return`<header>${sheet&&sheet.from?'<button class="x" data-a="back" aria-label="Back">‹</button>':''}<div><h2>${t}</h2>${sub?`<p>${sub}</p>`:''}</div><button class="x" data-a="close" aria-label="Close">✕</button></header>`}
function sheetBody(){
  const l=me(),v=sheet.v;
  if(sheet.k==='b'){
    const x=at(l,v);if(!x){closeSheet();return''}
    const n=x.l,B=BL[x.k],busy=l.q.some(q=>q.p===v),why=whyNot(l,x),c=bcost(x.k,n),miss=Object.keys(c).filter(r=>l.res[r]<c[r]),now=n?STAT[x.k](l,x,n):[],nx=n<MAXL?STAT[x.k](l,x,n+1):null;
    const bar=n&&x.k==='barracks',short=n<MAXL&&why==='short',lack=miss.map(r=>RES[r].n.toLowerCase()).join(' and '),go=`data-a="build" data-v="${v}" ${why?'disabled':''}>${why||`Upgrade, ${clock(btime(x.k,n))}${hint('go')}`}</button>`;
    let h=head(`${B.n}${n?' '+n:''}`,busy?(n?`Building level ${n+1}`:'Being built'):n>=MAXL?'Fully upgraded':bar?fallen(l)>=1?`${Math.round(fallen(l))} places are kept for the wounded`:short?'Not enough to upgrade yet':'':B.d||'');
    // The Barracks has a lot below, so its upgrade is one row at the top. Nobody should scroll for it, nor for the first troops.
    if(bar&&!busy&&n<MAXL)h+=`<div class="up">${short?Object.keys(c).map(r=>miss.includes(r)?`<button data-a="fetch" data-v="${r}">Get ${ico(r)} ${fmt(c[r])}</button>`:`<span>${ico(r)} ${fmt(c[r])}</span>`).join(''):costHtml(c,l)+'<button class="go" '+go}</div>`;
    if(n)h+=now.map((y,i)=>`<div class="gain"><span>${y[0]}</span><b>${y[1]}${nx&&nx[i][1]!==y[1]?` <em>→ ${nx[i][1]}</em>`:''}</b></div>`).join('');
    if(busy)h+=`<div class="bar"><i data-live="bq"></i></div><p>Ready in <b data-live="bt"></b>.${bar?'':' Loads brought home make it quicker.'}</p>`;
    else if(n<MAXL&&!bar){
      h+=costHtml(c,l);
      if(short)h+=`<p>Short of ${lack}. Send a hero to fetch some:</p><div class="r">${miss.map(r=>`<button data-a="fetch" data-v="${r}">${ico(r)} Get ${RES[r].n.toLowerCase()}</button>`).join('')}</div>`;
      else h+='<button class="go" style="position:static" '+go;
    }
    if(bar){
      h+=`<h2 style="font-size:19px">Train troops, ${fmt(troopsAll(l))} of ${troopRoom(l)}</h2>`;
      const out=away(l),own=t=>Math.floor(l.tr[t]||0)+Math.round(out[t])+(l.tq&&l.tq.k===t?l.tq.n:0),most=Math.max(1,...TK.map(own));
      for(const t of TK){const T=TR[t],no=l.tq&&l.tq.k!==t,lock=l.b.keep<(T.at||1),tn=l.tq&&l.tq.k===t?l.tq.n:0,where=[`${Math.floor(l.tr[t]||0)} home`];if(Math.round(out[t]))where.push(`${Math.round(out[t])} out`);if(tn)where.push(`${tn} in training`);
        h+=`<div class="tr" data-t="${t}"><div class="r"><b>${ico(t)} ${own(t)} ${T.n.toLowerCase()}</b><small class="where">${where.join(', ')}</small></div><div class="bar"><i style="width:${Math.round(own(t)/most*100)}%"></i></div><p>${T.d}</p>${lock?`<p>Needs Keep level ${T.at}.</p>`:`${costHtml(trCost(l,t),l)}<div class="r">${[10,25,100].map((n,i)=>{const w=no?'Finish the current training first':space(l)<1?'No room for more troops':needs(l,trCost(l,t));return`<button data-a="train" data-v="${t}" data-n="${n}" ${i===1?w?'disabled':'':pickKey((i?'s':'')+TK.indexOf(t),w)}>${n<100?'Train '+n:'Max'}${i===1?'':hint('pick',i?'s'+TK.indexOf(t):TK.indexOf(t))}</button>`}).join('')}</div>`}</div>`}
    }
    if(x.k==='keep')h+=`<h2 style="font-size:19px">Governor</h2><div class="rows"><button data-a="hero2" data-v="${l.gov.k}" style="grid-template-columns:40px 1fr"><span style="width:40px;height:40px">${face(l.gov.k)}</span><span>${HR[l.gov.k].n}, level ${l.gov.lv}${perkPts(l.gov)>0?' <b style="color:var(--good)">Pick a perk</b>':''}<small>${govLines(l.gov).map(x=>x[1]).slice(0,2).join('. ')}.</small></span></button></div>`;
    if(n&&(x.k==='armory'||x.k==='hall'))h+=(x.k==='armory'?mats(l)+`<p>Choose a leader to forge and upgrade their gear.${tierCap()<5?` ${TIER[tierCap()][0]} is the best on this isle.`:''}</p>`:mats(l)+`<p>Choose a hero to improve their skill.${tierCap()<5?` Rank ${tierCap()} is the highest on this isle.`:''}</p>`)+`<div class="rows">${(x.k==='hall'?crewOf(l):l.heroes).map(y=>`<button data-a="${x.k==='armory'?'gear':'hero2'}" data-v="${y.k}"><span style="width:40px;height:40px">${face(y.k)}</span><span>${HR[y.k].n}<small>${x.k==='armory'?Object.keys(SLOT).map(s=>y.g[s]?`${TIER[y.g[s].t][0]} ${s}`:`no ${s}`).join(', '):`Level ${y.lv}, skill rank ${y.sr}${GV[y.k]?', Governor':''}`}</small></span>${x.k==='armory'&&Object.keys(SLOT).some(s=>better(l,y,s))?'<b class="tip">Can improve</b>':''}</button>`).join('')}</div>`;
    if(n&&canRaze(l,x))h+=sheet.sure?`<div class="r"><button data-a="keepit">Keep it</button><button data-a="raze" data-v="${v}" style="background:#7d2219">Tear it down</button></div><p>You get back 40% of what it cost.</p>`:`<button data-a="sure" style="background:none;color:var(--mute)">Tear down</button>`;
    return h;
  }
  if(sheet.k==='n'){
    if(at(l,v)){sheet={k:'b',v};return sheetBody()}
    return head('Build here',`${l.bl.filter(x=>x.p>=0).length} of ${plots(l)} plots used.${plots(l)<PLOT.length?' The Keep opens more.':''}`)+`<div class="rows">${NEWB.map(k=>{const have=countB(l,k),why=whyNoNew(l,k);return[why&&why!=='short'?1:0,`<button data-a="place" data-v="${k}" ${pickKey(NEWB.indexOf(k),why==='short'?needs(l,bcost(k,0,have)):why&&`${BL[k].n}: ${why[0].toLowerCase()+why.slice(1)}`)}><span>${BL[k].n}<small>${have} of ${BL[k].max}${hint('pick',NEWB.indexOf(k))}</small></span><small>${BL[k].d}</small>${why&&why!=='short'?`<small>${why}</small>`:costHtml(bcost(k,0,have),l)}</button>`]}).sort((a,b)=>a[0]-b[0]).map(a=>a[1]).join('')}</div>`;
  }
  if(sheet.k==='h'){
    const h=heroBy(l,v),H=HR[v],gov=h===l.gov,a=h.out&&byId(G.armies,h.out);
    let s=head(`${H.n}, level ${h.lv}`,gov?`Governor: ${H.role.toLowerCase()}. Always in the city, and learns along with your leaders.`:`${H.role}. Leads up to ${armyCap(l,h)} troops.`);
    if(perkPts(h)>0)s+=`<h2 class="pk">${perkPts(h)>1?`Pick ${perkPts(h)} perks`:'Pick a perk'}</h2>`+perkRows(h);
    if(a)s+=`<div class="out"><b>${TXT[a.st]}</b> with ${Math.floor(sum(a.u))} troops, carrying ${fmt(loadOf(a))} of ${fmt(carry(a))}.${a.join>=1?` ${Math.floor(a.join)} recruits will follow ${H.n} home.`:''}</div>`+(a.st==='flee'||a.st==='home'?'':`<button class="go" style="position:static" data-a="recall" data-v="${a.id}">Call home</button>`)+(a.st==='hold'&&a.tg.k==='site'&&(find(a.tg)||{}).o===0?`<button data-a="stay" data-v="${a.id}">Leave the troops here, ${H.n} comes home</button>`:'');
    s+=`<div class="bar"><i style="width:${h.lv>=lvCap()?100:Math.min(100,Math.round(h.xp/xpNeed(h.lv)*100))}%"></i></div><p>${h.lv>=30?'Highest level.':h.lv>=lvCap()?`Level ${lvCap()} is the highest on this isle. ${h.lv<lvCap(G.isl+1)?`Win and sail on to reach ${lvCap(G.isl+1)}.`:'Win and sail on to raise it.'}`:`${Math.floor(h.xp)} of ${xpNeed(h.lv)} experience, from fights, camps and gathering.${!gov&&catchUp(l,h)>0?` Learns ${Math.round(catchUp(l,h)*100)}% faster while behind your best leader.`:''}`}</p>`;
    s+=`<div class="out">${lines(gov?govLines(h):leadLines(v))}</div>`;
    if(!gov)s+=slots(l,h,'slot');
    const have=Object.entries(h.p).filter(x=>x[1]).map(([k,n])=>perksOf(h)[k][0]+(n>1?' '+n:'')).join(', ');
    s+=`<div class="tr"><b>Skill rank ${h.sr} of 5</b><p>${gov?'Each rank makes everything they give stronger.':'Each rank makes the skill stronger.'}${have?` Perks: ${have}.`:''}</p>${h.sr<5?`<button data-a="skup" data-v="${v}" ${canSk(l,h)?'':'disabled'}>${h.sr>=tierCap()?`Rank ${h.sr+1} needs isle ${h.sr-1}`:!l.b.hall?'Needs a Hero hall':l.b.hall<h.sr*2+1?`Needs Hero hall level ${h.sr*2+1}`:`Improve skill, ${skCost(h)} gems (you have ${Math.floor(l.mat.gem)})`}</button>`:''}</div>`;
    return s;
  }
  if(sheet.k==='p'){ // perks, for one hero after the other
    const ws=waiting();if(!ws.length){closeSheet();return''}let h=ws.find(x=>x.k===v);if(!h)sheet.v=(h=ws[0]).k;const n=ws.reduce((s,x)=>s+perkPts(x),0);
    return head('Pick a perk',`${HR[h.k].n}, level ${h.lv}. They keep it for good.${perkPts(h)>1?` ${perkPts(h)} to pick.`:''}`)+(ws.length>1?tabs(ws,h,'ph'):'')+perkRows(h,1)+(n>1?`<button data-a="perkall">Pick all ${n} suggested perks</button>`:'');
  }
  if(sheet.k==='g'){ // one gear slot of one hero
    const h=l.heroes.find(x=>x.k===v),sl=sheet.s,g=h.g[sl],eff=(k,t)=>`+${Math.round(GEAR[k].v*t*100)}% ${GEAR[k].d}`,price=(k,t)=>{const c=gcost(k,t);return`<div class="cost">${Object.entries(c.res).map(([r,q])=>`<span class="${l.res[r]<q?'no':''}">${ico(r)} ${fmt(q)}</span>`).join('')}<span class="${l.mat[c.mat[0]]<c.mat[1]?'no':''}">${ico(c.mat[0])} ${c.mat[1]} ${MAT[c.mat[0]].n.toLowerCase()}</span></div>`};
    let s=head(`${HR[v].n}’s gear`,l.b.armory?'':'Build an Armory in your city first.')+tabs(l.heroes,h,'gh')+slots(l,h,'gs',sl)+mats(l);
    if(g){const up=canGear(l,g.k,g.t+1);s+=`<div class="tr" style="border:2px solid ${TIER[g.t][1]}"><b>${TIER[g.t][0]} ${GEAR[g.k].n}</b><p>${eff(g.k,g.t)}</p>`;
      if(g.t<5)s+=`${price(g.k,g.t+1)}<button data-a="temper" ${up?'class="go" style="position:static"':'disabled'}>${g.t>=tierCap()?`${TIER[g.t+1][0]} needs isle ${g.t-1}`:g.t+1>maxTier(l)?l.b.armory?`${TIER[g.t+1][0]} needs Armory level ${g.t*3}`:'Needs an Armory':`Upgrade to ${TIER[g.t+1][0]}: ${eff(g.k,g.t+1)}${up?hint('go'):''}`}</button>`;s+='</div>'}
    const bag=l.bag.map((x,i)=>[x,i]).filter(x=>GEAR[x[0].k].s===sl);
    if(bag.length)s+=`<h2 style="font-size:19px">Spare</h2><div class="rows">${bag.map(([x,i])=>`<div class="r"><button data-a="equip" data-v="${i}" style="flex:2"><span>${TIER[x.t][0]} ${GEAR[x.k].n}<small>${eff(x.k,x.t)}</small></span></button><button data-a="melt" data-v="${i}">Melt</button></div>`).join('')}</div>`;
    return s+`<div><h2 style="font-size:19px">Forge new</h2>${g&&g.t>1?`<p>Goes to your spare pieces, because this ${GEAR[g.k].n} is better.</p>`:''}</div><div class="rows">${Object.keys(GEAR).filter(k=>GEAR[k].s===sl).map((k,i)=>`<button data-a="forge" data-v="${k}" ${pickKey(i,canGear(l,k,1)?'':gearWhy(l,k,1))}><span>${GEAR[k].n}${sl==='weapon'&&ARMS[v]===k?' <b class="tip">Suits them</b>':''}<small>${eff(k,1)}</small></span><span>${hint('pick',i)}</span>${price(k,1)}</button>`).join('')}</div>`;
  }
  return'';
}
// The three pieces of gear of a leader. on: the one that is open.
const slots=(l,h,a,on)=>`<div class="slots">${Object.keys(SLOT).map(k=>{const g=h.g[k],can=better(l,h,k);return`<button data-a="${a}" data-v="${k}" class="${on===k?'on':''}" ${on?`aria-pressed="${on===k}"`:''} style="${g?`border-color:${TIER[g.t][1]}`:''}">${ico(k)}<span>${g?GEAR[g.k].n:SLOT[k][0]}</span><small class="${can?'can':''}">${can?g?'Can upgrade':'Can forge':g?TIER[g.t][0]:'Empty'}</small></button>`}).join('')}</div>`;
// Five perks to choose from. key: with their number keys.
const perkRows=(h,key)=>`<div class="rows perks">${Object.entries(perksOf(h)).map(([k,x],i)=>`<button data-a="perk" data-v="${k}" data-h="${h.k}" ${key?`data-k="${i}"`:''}><span>${x[0]}${perk(h,k)?` <small class="n">have ${perk(h,k)}</small>`:''}<small>${x[1]}</small></span><span></span><span>${perkTip(h)===k?'<b class="tip">Suggested</b>':''}${key?hint('pick',i):''}</span></button>`).join('')}</div>`;
// A row of faces to go from one hero to the next.
const tabs=(hs,on,a)=>`<div class="tabs">${hs.map(h=>`<button data-a="${a}" data-v="${h.k}" class="${h===on?'on':''}" aria-pressed="${h===on}" aria-label="${HR[h.k].n}">${face(h.k)}<small>${HR[h.k].n}</small></button>`).join('')}</div>`;
export function openGear(k){openSheet('g',k);sheet.s=firstSlot(me(),heroBy(me(),k));drawSheet()}
export function openPerks(k){const ws=waiting();if(!ws.length)return;sel.clear();openSheet('p',(ws.find(h=>h.k===k)||ws[0]).k);hud()}
function drawSheet(){
  if(!sheet)return;if(sheet.k==='s')return drawSend();
  const h=sheetBody();if(!sheet)return;
  if(h!==sheetHtml){const first=!sheetHtml;sheetHtml=h;show($('sheet'),h);$('sheet').hidden=false;if(first)$('sheet').scrollTop=0}
  const q=sheet.k==='b'&&me().q.find(q=>q.p===sheet.v);if(q)document.querySelectorAll('#sheet [data-live]').forEach(e=>{if(e.dataset.live==='bq')e.style.width=(1-q.t/q.tot)*100+'%';else e.textContent=clock(q.t)});
}
// What a target is, in a line or two.
export function about(tg,e){
  if(tg.k==='node'){const a=G.armies.find(x=>x.st==='gather'&&x.tg.id===e.id);return frozen(e)?'Frozen until winter ends':`${fmt(e.amt)} ${RES[e.r].n.toLowerCase()} left`+(a?a.o?`, ${a.o===BAND?'being robbed by bandits':'guarded by '+LORDS[a.o].n} with ${Math.floor(sum(a.u))} troops`:`, ${HR[a.h].n} is gathering here`:'')}
  if(tg.k==='site'){const help=e.o>0?G.armies.filter(a=>a.st==='hold'&&a.o===e.o&&dist(a,e)<130).reduce((n,a)=>n+sum(a.u),0):0,n=Math.floor(sum(e.u))+(help?` and an army of ${Math.floor(help)}`:'');return e.k==='camp'?`${n} bandits. Pays ${60+35*e.lv} of each resource, plus iron, hide and gems${e.loot&&sum3(e.loot)>=1?`, and ${fmt(sum3(e.loot))} stolen goods`:''}`:e.k==='vil'&&!e.o?`Yours, ${n} defenders${e.g&&sum(e.g)>=1?`, ${Math.floor(sum(e.g))} posted`:''}`:e.k==='vil'?`${e.o<0?'Neutral':e.o?'Held by '+LORDS[e.o].n:'Yours'}, ${n} defenders. Gives +3 ${RES[e.r].n.toLowerCase()} and +1 of the others a second${e.b?`. ${LAND[e.b][3]}, and it brings in ${MAT[LAND[e.b][2]].n.toLowerCase()}`:''}`:e.k==='ban'?`${n} of the High King’s men, all ${TR[e.kind].n.toLowerCase()}. ${weak(e)[0].toUpperCase()+weak(e).slice(1)} beat them. While it stands, they will join him when he rides`:isFinal()&&e.o<0?G.king?sealed(e)?'The gates are shut. The High King must be beaten outside first':`${n} guards, and the High King himself. Finish him, and every isle is yours`:`${n} guards, more every minute. The High King wakes once all three cities have fallen`:tw('bandit')&&e.o<0?`${n} outlaws, more every minute. Each camp you beat makes them 3% weaker, up to ${Math.round(100-100*dif().firm)}%. Take it to win`:sealed(e)?`Its gates open in ${clock(G.crownAt-G.t)}. ${tw('crown')?'Your time there adds up: 10 minutes to win':'Then hold it for 8 minutes to win'}`:`${e.o<0?'Neutral':e.o?'Held by '+LORDS[e.o].n:'Yours'}, ${n} defenders. ${tw('bandit')?'':tw('crown')?`You have ${clock(G.crown.sc[0])} of 10 min`:'Hold it for 8 minutes to win'}`}
  if(tg.k==='city')return`${LORDS[e.id].n} the ${PERS[e.id].t}. Keep ${e.b.keep}, ${Math.floor(sum(units(e,'city')))} defenders${(b=>b>=1?`, ${fmt(b)} more come home`:'')(Math.floor(sum(backHome(e))))}, walls ${Math.ceil(e.wall/wallMax(e.b.walls)*100)}%${shielded()?`. Every city is shielded ${shieldFor()}, but armies outside are fair game`:shaken(e)?`. Shaken: half strength for ${clock(shaken(e))}`:''}`;
  return`${Math.floor(e.u.i)} infantry, ${Math.floor(e.u.a)} archers, ${Math.floor(e.u.c)} cavalry${e.u.t>=1?`, ${Math.floor(e.u.t)} trebuchets`:''}`;
}
export function openSend(tg,hero){draft={tg,picks:[],own:false,edit:false};openedAt=performance.now();sheet={k:'s'};sheetHtml='';advise(hero)}
// Sorts out who goes: 'all', one hero, a list of heroes, or nobody named for the best pick.
export const group=tg=>tg.k!=='node'||!!foeAt(tg); // only one army fits at a resource
export function advise(who){
  const d=draft;if(!find(d.tg))return closeSheet();
  const keys=who==='all'?usable(d.tg).map(h=>h.k):who?[].concat(who):null;
  settle(d,keys&&(who!=='all'||group(d.tg))?assign(d.tg,keys):suggest(d.tg,who==='all'),who==='all'?2:d.full);d.best=!keys;d.all=who==='all';d.own=false;d.edit=false;
  if(who==='all'&&!group(d.tg))toast('Only one army can gather at a spot');
  sheetHtml='';drawSend();
}
function setSize(f){const l=me(),p=draft.picks[0];p.u=fill(l,Math.max(1,armyCap(l,l.heroes.find(x=>x.k===p.h))*f),draft.tg.k==='city'||find(draft.tg).o===0?TK:FOOT);draft.own=true;drawSend()}
// One step up or down to a round number, or by one with Shift.
function nudge(t,up,n){
  const l=me(),p=draft.picks[0],h=heroBy(l,p.h),free=armyCap(l,h)-sum(p.u),was=p.u[t],to=up?Math.floor(was/n)*n+n:Math.max(0,Math.ceil(was/n)*n-n);
  if(up&&free<1)return toast(`${HR[p.h].n} can lead ${armyCap(l,h)} troops at most`);
  p.u[t]=Math.min(to,was+(up?free:0),Math.floor(l.tr[t]));draft.own=true;drawSend();
}
// Keeps the picks true while the panel is open: armies fight, come home or run while you decide.
function freshen(d){
  const l=me(),tr=zero();sum(l.tr);for(const t of TK)tr[t]=Math.floor(l.tr[t]);
  d.picks=d.picks.filter(p=>{const h=l.heroes.find(x=>x.k===p.h);if(!canGo(h,d.tg))return false;const a=outOf(h);
    for(const t of TK){if(a)p.u[t]=Math.floor(a.u[t]||0);else{p.u[t]=Math.min(p.u[t],tr[t]);tr[t]-=p.u[t]}}
    return sum(p.u)>=1||d.own});
}
// Why nobody is suggested, and what this order would take someone away from.
export function nobody(tg,tip){
  const can=usable(tg),n=homeN(),back=me().heroes.map(outOf).filter(a=>a&&a.st==='home').sort((a,b)=>eta(a)-eta(b))[0];
  if(!can.some(h=>h.out||n>=1))return n<1&&freeHeroes().length?'No troops at home. Train some at the Barracks.':joining(tg)?'Everyone who can go is already on the way.':'None of your heroes can go right now.';
  return(n<1&&freeHeroes().length?'No troops at home, and everyone else has a job.':'Everyone has a job.')+(back?` ${HR[back.h].n} is home in ${clock(eta(back))}.`:'')+(tip?'':' Tap a hero to send them here instead.');
}
const jobOf=a=>{const e=a&&a.st!=='home'&&a.st!=='flee'&&a.tg.k!=='pt'&&find(a.tg),n=e&&nameOf({k:a.tg.k,e});return!e?'':a.tg.k==='node'||e.k==='camp'?'the '+n.toLowerCase():a.tg.k==='army'&&e.o===BAND?'the '+n.toLowerCase():e.k==='crown'?'the '+n:n};
function leaves(ps){
  const x=ps.map(p=>[HR[p.h].n,jobOf(outOf(heroBy(me(),p.h)))]).filter(x=>x[1]);
  return x.length?` <b class="odds e">${x.length>2?x.length+' armies leave their jobs':x.map(q=>`${q[0]} leaves ${q[1]}`).join(', ')}.</b>`:'';
}
export function drawSend(){
  const l=me(),d=draft,e=find(d.tg);if(!e)return closeSheet();
  freshen(d);if(d.best&&!d.picks.length)settle(d,suggest(d.tg),d.full); // someone came home while the panel was open
  const can=usable(d.tg).filter(x=>x.out||homeN()>=1||d.picks.some(p=>p.h===x.k)),shut=noGo(d.tg,e);
  let h=head(nameOf({k:d.tg.k,e}),d.edit&&!PCM?ownSite(d.tg)&&d.picks.length?outcome(e):'':about(d.tg,e)+'.'); // a phone has no room for both while you adjust
  const mine=d.tg.k==='site'&&e.o===0&&e.k!=='camp',left=mine&&e.g?Math.floor(sum(e.g)):0;
  if(mine&&!can.length&&left)h+=`<button data-a="unpost">Call back ${left}</button>`;
  if(shut);
  else if(!can.length)h+=`<div class="out">${nobody(d.tg)}</div>`;
  else{
    const ps=d.picks,p0=ps.length===1?ps[0]:null,home1=p0&&!l.heroes.find(x=>x.k===p0.h).out;if(!home1)d.edit=false;
    const u=ps.length?whole(ps).u:zero(),out=`<div class="out">${ps.length?outcome(e):nobody(d.tg)}</div>`;
    if(d.edit)h+=(!PCM&&ownSite(d.tg)?'':out)+TK.filter(t=>l.tr[t]>=1).map(t=>`<div class="amt"><span>${ico(t)}</span><button data-a="less" data-v="${t}" aria-label="10 fewer ${TR[t].n.toLowerCase()}">−</button><input type="range" id="r_${t}" data-t="${t}" aria-label="${TR[t].n}" min="0" max="${Math.floor(l.tr[t])}"><button data-a="more" data-v="${t}" aria-label="10 more ${TR[t].n.toLowerCase()}">+</button><span class="n">${d.picks[0].u[t]}</span></div>`).join('')+`<div class="two five"><button data-a="none">None</button><button data-a="size" data-v=".5">Half</button><button data-a="size" data-v="1">Full</button><button data-a="best">${foeAt(d.tg)?'Enough':'Best'}</button><button data-a="edit">Done</button></div>`;
    else h+=`<div class="pick">${can.map(x=>{const a=outOf(x),on=ps.some(p=>p.h===x.k);return`<button class="hc ${on?'on':''}" aria-pressed="${on}" data-a="hero" data-v="${x.k}">${face(x.k)}<span>${HR[x.k].n}</span><span class="${a?'busy':''}">${a?inFight(a)?'Fighting':TXT[a.st]:'Lv '+x.lv}</span></button>`}).join('')}</div><div class="mix">${TK.map(t=>`<div class="${u[t]?'':'z'}" aria-label="${u[t]} ${TR[t].n.toLowerCase()}">${ico(t)}<span>${u[t]}</span><small>${TR[t].n}</small></div>`).join('')}</div>`+out;
    const many=can.length,multi=group(d.tg)&&many>1,every=ps.length>=many||d.all;
    // At a place of yours the yellow button leaves the troops there and brings the leader home, in one order. The Crown Keep is held by a leader.
    const some=ps.length&&sum(u)>=1,post=mine&&e.k==='vil',drop=c=>`<button ${c} data-a="leave" ${some?'':'disabled'}>Drop off and return${c?hint('go'):''}</button>`,stay=c=>`<button ${c} data-a="march" ${some?'':'disabled'}>${mine?'Guard it':'March'}${c?hint('go'):''}</button>`,Y='class="go"';
    const fix=home1&&!d.edit?'<button data-a="edit">Adjust</button>':'',first=(d.edit?'':(post?'':fix)+(d.few<d.max&&!d.all?`<button data-a="full">${d.full?'Enough':'Full'} ${d.full?d.few:d.max}</button>`:'')+(multi?every?'<button data-a="auto">Best pick</button>':`<button data-a="all">All ${many}</button>`:''));
    if(mine)h+=`<div class="r">${left&&!d.edit?`<button data-a="unpost">Call back ${left}</button>`:''}${post?d.edit?'':fix+stay(''):drop('')}</div>`;
    h+=`<div class="two">${first}${post?(d.edit?stay(''):'')+drop(Y):stay(Y)}</div>`;
  }
  if(h!==sheetHtml){const first=!sheetHtml;sheetHtml=h;show($('sheet'),h);$('sheet').hidden=false;if(first)$('sheet').scrollTop=0}
  if(d.edit)for(const t of TK){const i=$('r_'+t);if(i&&+i.value!==d.picks[0].u[t])i.value=d.picks[0].u[t]}
}
export function outcome(e,d=draft){
  const l=me(),ps=d.picks,hs=ps.map(p=>l.heroes.find(x=>x.k===p.h)),h=hs[0],m=whole(ps),n=sum(m.u),foe=foeAt(d.tg),sec=Math.max(...ps.map((p,i)=>reachT(hs[i],d.tg,e,p.u))),many=ps.length>1;
  if(!n)return'Pick some troops.';
  const off=d.all&&many?'':leaves(ps);
  const few=!d.own&&!d.full&&d.few<d.max;let s=d.own?'':d.best?`<b class="odds e">Best pick${few?', just enough troops':''}.</b> `:few?'<b class="odds e">Just enough troops.</b> ':'';const go=many?` They arrive together in ${clock(sec)}.`:` ${clock(sec)} away.`;
  if(foe){
    const more=joining(d.tg),p=forecast(d.tg,ps,foe),left=p.left/p.k,lost=Math.round(n-left),wall=d.tg.k==='city'?` Then ${clock(e.wall*(isGov(e,'tam')?2:1)/Math.max(.01,ps.reduce((s,q)=>s+wallHit({o:0,h:q.h},q.u),0)*p.left/n))} to break the walls.`:'';
    if(more)s+=`With your ${fmt(more)} already going: `;
    s+=p.win?`<b class="odds ${left>n*.5?'w':'e'}">${left>n*.5?'You should win':'A close win'}</b>, losing about ${lost} of ${n}.${wall}`:`<b class="odds l">You will probably lose</b>. About ${Math.round(p.foe*100)}% of them would be left. ${!d.all&&ps.length<usable(d.tg).length?'Add more heroes.':'Train more troops first.'}`;
    return s+go+off;
  }
  if(d.tg.k==='node'){const q=Math.min(e.amt,roomIn(h,m.u));return q<1?s+`${HR[h.k].n} has no room left to carry more. Let them unload at home first.`:s+`Brings home <b>${fmt(q)} ${RES[e.r].n.toLowerCase()}</b> in about ${clock(sec+dist(l,e)/pace(h,m.u)+q/gRate(l,h,m.u))}.`+off}
  return s+`${n} troops will guard it.${go}${off}`;
}
// Sends every pick. Armies in the field turn around; several armies slow down to match the last one, so they arrive together.
export function marchAll(drop){
  const l=me(),d=draft,e=find(d.tg);if(!e)return 0;freshen(d);const go=d.picks.filter(p=>sum(p.u)>=1).map(p=>{const h=l.heroes.find(x=>x.k===p.h);return{p,h,t:reachT(h,d.tg,e,p.u)}}),last=Math.max(...go.map(x=>x.t));let n=0;
  for(const {p,h,t} of go){let a=outOf(h);if(a)order(a,{...d.tg});else a=send(l,h.k,{...p.u},{...d.tg});if(a){n++;if(drop)a.drop=1;if(go.length>1&&last>0)a.pc=clamp(t/last,.05,1)}}
  return n;
}
// Everyone at once: tap or drag the All card, then a target or your own city.
export let allOn=false;
export function recallAll(){const as=armyOf(me()).filter(a=>a.st!=='flee'&&a.st!=='home');for(const a of as)order(a,{k:'city',id:0});if(as.length)sfx('march');toast(as.length?'Everyone is coming home':'Nobody is out to call home')}
$('sheet').addEventListener('input',e=>{const t=e.target.dataset.t;if(!t)return;const l=me(),p=draft.picks[0];if(!p)return;const cap=armyCap(l,l.heroes.find(x=>x.k===p.h));p.u[t]=0;p.u[t]=Math.min(+e.target.value,cap-sum(p.u));e.target.value=p.u[t];draft.own=true;drawSend()});
$('sheet').addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b||b.disabled||performance.now()-openedAt<350)return;const a=b.dataset.a,v=b.dataset.v,l=me();sfx('tap');
  if(a==='close'){sel.clear();closeSheet()}
  if(a==='build'&&build(l,+v)){sfx('build');drawSheet()}
  if(a==='train'){if(!train(l,v,+b.dataset.n===100?9999:+b.dataset.n))toast(l.tq&&l.tq.k!==v?'Finish the current training first':'No room for more troops');drawSheet()}
  if(a==='stay'){const m=byId(G.armies,+v),s=m&&find(m.tg);if(m&&m.st==='hold'&&s&&s.o===0){const n=Math.floor(sum(m.u));post(m,s);toast(`${n} troops now guard ${s.n}`)}closeSheet()}
  if(a==='unpost'){const s=find(draft.tg),n=s?unpost(l,s):0;if(n){toast(`${n} troops are walking home`);sfx('march')}sheetHtml='';advise()}
  if(a==='leave'){if(marchAll(1)){sfx('march');closeSheet()}}
  if(a==='recall'){const m=byId(G.armies,+v);if(m)order(m,{k:'city',id:0});closeSheet()}
  if(a==='perk'){const h=heroBy(l,b.dataset.h);if(perkPts(h)>0){addPerk(h,v);sfx('skill')}openedAt=performance.now();drawSheet();hud()}if(a==='perkall'){perkAll(waiting());sfx('skill');closeSheet();hud()}if(a==='ph'){sheet.v=v;drawSheet()}
  if(a==='place'&&place(l,v,sheet.v)){sfx('build');sheet={k:'b',v:sheet.v};drawSheet()}
  if(a==='sure'){sheet.sure=1;openedAt=performance.now();drawSheet()}if(a==='keepit'){sheet.sure=0;drawSheet()}
  if(a==='raze'&&raze(l,+v)){sfx('hit');closeSheet()}
  if(a==='back')backSheet();if(a==='hero2')goSheet('h',v);
  if(a==='slot')goSheet('g',sheet.v,{s:v});if(a==='gear')goSheet('g',v,{s:firstSlot(l,heroBy(l,v))});
  if(a==='gh'){sheet.v=v;sheet.s=sheet.s||'weapon';drawSheet()}if(a==='gs'){sheet.s=v;drawSheet()}
  if(['forge','equip','temper'].includes(a)){const h=l.heroes.find(x=>x.k===sheet.v),done=a==='forge'?forge(l,h,v):a==='temper'?temper(l,h,sheet.s):(equip(l,h,l.bag[+v]),1);if(done){sfx('skill');const g=a==='temper'?h.g[sheet.s]:null;toast(a==='forge'?h.g[GEAR[v].s].k===v&&h.g[GEAR[v].s].t===1?`${HR[h.k].n} now has the ${GEAR[v].n}`:`The ${GEAR[v].n} is with your spare pieces`:g?`${GEAR[g.k].n} is now ${TIER[g.t][0]}`:`${HR[h.k].n} changed gear`)}openedAt=performance.now();drawSheet()}
  if(a==='melt'&&l.bag[+v]){melt(l,l.bag[+v]);sfx('hit');drawSheet()}
  if(a==='skup'){const h=heroBy(l,v);if(canSk(l,h)){l.mat.gem-=skCost(h);h.sr++;sfx('skill')}drawSheet()}
  if(a==='fetch')fetchRes(v);
  if(a==='edit'){draft.edit=!draft.edit;drawSend()}
  if(a==='best'&&draft.picks[0]){draft.full=false;advise(draft.picks[0].h);if(draft.picks.length){draft.edit=true;drawSend()}}
  if(a==='full'){draft.full=!draft.full;advise(draft.best?undefined:draft.picks.map(p=>p.h))}
  if(a==='all')advise('all');if(a==='auto')advise();
  if(a==='hero'){const on=draft.picks.map(p=>p.h),had=on.includes(v);if(!group(draft.tg))advise(v);else if(!had||on.length>1){advise(had?on.filter(k=>k!==v):[...on,v]);const got=()=>draft.picks.some(p=>p.h===v);
    if(!had&&!got()){advise(v);toast(got()?`${HR[v].n} goes instead`:`No troops left at home for ${HR[v].n}`)}}} // the others had everyone at home: whoever was tapped last goes
  if(a==='size')setSize(+v);if(a==='none'&&draft.picks[0]){draft.picks[0].u=zero();draft.own=true;drawSend()}
  if((a==='less'||a==='more')&&draft.picks[0])nudge(v,a==='more',e.shiftKey?1:10);
  if(a==='march'){if(!draft.picks.some(p=>sum(p.u)>=1))return toast('Pick some troops first');if(marchAll()){sfx('march');sel.clear();closeSheet()}}
});
export function face(k){const h=HR[k],hat={
   tam:`<path d="M10 33V18Q12 8 22 8t12 10v15h-5V20H15v13z" fill="${h.hair}"/><path d="M12 15q10-4 20 0v3q-10-4-20 0z" fill="#ffc93c"/><circle cx="22" cy="14" r="2.4" fill="#2ba6a0"/><path d="M10 36q12 9 24 0l-2 6H12z" fill="#ffc93c"/>`,
   bram:`<path d="M15 26q7 12 14 0v7q-7 9-14 0z" fill="${h.hair}"/><path d="M11 31V18q3-9 11-9t11 9v13l-6-3v-7H17v7z" fill="#c9913a"/><path d="M20.5 19h3v8h-3z" fill="#c9913a"/><path d="M10 12Q22-2 34 12l-3 1Q22 5 13 13z" fill="#8e1f1a"/>`,
   wren:`<path d="M10 36Q7 8 22 8t12 28h-4V20q-8-4-16 0v16z" fill="${h.hair}"/><path d="M13 17q9-4 18 0v3q-9-4-18 0z" fill="#f6f7ee"/><circle cx="22" cy="16.8" r="2" fill="#d63c31"/>`,
   isol:`<path d="M12 29Q9 10 22 10t10 19l-3-1v-8q-7-4-14 0v8z" fill="${h.hair}"/><path d="M12 19Q13 7 22 7t10 12q-10-6-20 0z" fill="#cfd6da"/><path d="M12 36q10-6 20 0l3 8H9z" fill="#cfd6da"/><path d="M21 37h2v2h2v2h-2v3h-2v-3h-2v-2h2z" fill="#8b5fb0"/>`,
   deme:`<path d="M12 22Q10 9 22 9t10 13q-4-7-10-7t-10 7z" fill="${h.hair}"/><path d="M11 17q11-7 22 0v3q-11-6-22 0z" fill="#ffc93c"/><path d="M12 36q10-6 20 0l3 8H9z" fill="#c9913a"/>`,
   arch:`<path d="M13 25q0 14 9 14t9-14q-4 6-9 6t-9-6z" fill="${h.hair}"/><path d="M12 22Q11 13 16 12q-3 5-2 10zM32 22q1-9-4-10 3 5 2 10z" fill="${h.hair}"/><path d="M14 36q8 8 18 0l4 8H10z" fill="#f6f7ee"/>`,
   saca:`<path d="M12 40Q9 9 22 9t10 31h-4V22q-6-7-12 0v18z" fill="${h.hair}"/><path d="M12.5 17q9-4 19 0v3q-10-4-19 0z" fill="#c2553f"/><path d="M29 14Q31 3 36 2q0 8-5 13z" fill="#f6f7ee"/>`,
   hann:`<path d="M13 25q0 12 9 13t9-13q-4 5-9 5t-9-5z" fill="${h.hair}"/><path d="M11 24V17q2-9 11-9t11 9v7l-4-6H15z" fill="#aeb8bd"/><path d="M20 3h4v7h-4z" fill="#ffc93c"/><path d="M11 17h22v2.5H11z" fill="#ffc93c"/>`,
   khut:`<path d="M13 21h3v17h-4zM28 21h3l1 17h-4z" fill="${h.hair}"/><path d="M12 18q10-5 20 0v4q-10-4-20 0z" fill="#6b4427"/><path d="M13 17Q15 9 22 3q7 6 9 14-9-4-18 0z" fill="#ffc93c"/>`,
   spar:`<path d="M12 22Q10 10 22 10t10 12q-3-6-10-6t-10 6z" fill="${h.hair}"/><path d="M14 27q1 9 8 9t8-9q-4 4-8 4t-8-4z" fill="${h.hair}"/><path d="M12 17q10-4 20 0v2.6q-10-4-20 0z" fill="#c2553f"/>`,
   sunt:`<path d="M12 22Q12 11 22 11t10 11q-4-6-10-6t-10 6z" fill="${h.hair}"/><path d="M18 5h8v7h-8z" fill="${h.hair}"/><path d="M16 9h12v2.5H16z" fill="#ffc93c"/><path d="M20 30h4l-2 10z" fill="${h.hair}"/>`,
   wuze:`<path d="M11 28Q8 9 22 9t11 19l-4-2v-6q-7-5-14 0v6z" fill="${h.hair}"/><path d="M12 13l2-9 4 6 4-8 4 8 4-6 2 9q-10-4-20 0z" fill="#ffc93c"/><circle cx="22" cy="10" r="1.8" fill="#d63c31"/>`,
   flor:`<path d="M12 28Q10 11 22 11t10 17l-3-4q-1-6-7-8-6 2-7 8z" fill="${h.hair}"/><path d="M12 17Q13 7 22 7t10 10q-10-6-20 0z" fill="#f6f7ee"/><path d="M14 36q8 6 16 0l3 8H11z" fill="#f6f7ee"/>`,
   zhen:`<path d="M12 20q10-5 20 0v-6H12z" fill="#22242b"/><path d="M15 14V7h14v7z" fill="#22242b"/><path d="M4 15h8v3H4zM32 15h8v3h-8z" fill="#22242b"/><circle cx="22" cy="12" r="2" fill="#ffc93c"/>`}[k];
  return`<svg viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" rx="10" fill="${h.col}"/><path d="M6 44q2-12 16-12t16 12z" fill="${shade(h.col,-.45)}"/><circle cx="22" cy="23" r="9" fill="${h.skin||'#f0c9a0'}"/>${hat}<circle cx="18.5" cy="23" r="1.3" fill="#2a1c14"/><circle cx="25.5" cy="23" r="1.3" fill="#2a1c14"/></svg>`}
export const TXT={go:'Marching',gather:'Gathering',home:'Returning',flee:'Fleeing',hold:'Holding'};
// Refresh a part of the page without replacing buttons: a replaced button loses the tap or drag in progress.
function sync(a,b){
  const x=[...a.childNodes],y=[...b.childNodes];
  y.forEach((n,i)=>{const o=x[i];if(!o)return a.append(n);
    if(o.nodeType!==n.nodeType||o.nodeName!==n.nodeName||(n.dataset&&(o.dataset.a!==n.dataset.a||o.dataset.v!==n.dataset.v||o.dataset.h!==n.dataset.h||o.dataset.go!==n.dataset.go)))return o.replaceWith(n);
    if(n.nodeType===3){if(o.data!==n.data)o.data=n.data;return}
    for(const t of [...o.attributes])if(!n.hasAttribute(t.name))o.removeAttribute(t.name);for(const t of n.attributes)if(o.getAttribute(t.name)!==t.value)o.setAttribute(t.name,t.value);
    sync(o,n)});
  x.slice(y.length).forEach(o=>o.remove());
}
export function show(e,h){const t=document.createElement('template');t.innerHTML=words(h);sync(e,t.content)}
let hudWas={};
// The last goal: how this isle is won, and the rival city that is easiest to take right now: one that is shaken, or the one with the fewest troops, at home and out. A tap on it opens the march there.
const soft=()=>G.free||G.king||shielded()?null:G.lords.filter(l=>l.id&&l.alive).map(l=>({l,s:shaken(l),n:Math.floor(sum(units(l,'city'))+sum(backHome(l)))})).sort((a,b)=>(b.s>20)-(a.s>20)||a.n-b.n)[0]||null;
function winGoal(){
  if(G.king)return'To win: '+['break his banners, then beat the High King','get out of the red circles when he charges, and beat him','finish the High King on his throne'][G.king.act-1];
  const w=winBy(G.tw),s=soft();return`To win: ${w[0].toLowerCase()+w.slice(1)}${s?`<small class="w">${s.s>20?`${LORDS[s.l.id].n}’s city is shaken for ${clock(s.s)}: strike now!`:`${LORDS[s.l.id].n} is weakest, with ${fmt(s.n)} troops`}</small>`:''}`}
// The line at the top: what this island is about right now.
export function status(){
  if(G.free)return`Your ships sail in ${clock(G.leave-G.t)} · Troops hit 25% harder`;if(G.king)return kingLine();const o=[],f=frost(),c=G.crown;
  if(f)o.push(f.on?`Winter, ${clock(f.left)} left`:`Winter in ${clock(f.left)}`);
  if(G.pact)o.push(`Joint attack in ${clock(G.pact-G.t)}`);
  if(tw('league')&&G.lords.some(l=>l.id&&l.alive))o.push(`League attack in ${clock(G.hostT-G.t)}`);
  if(tw('bandit')){const s=G.sites.find(s=>s.k==='crown');if(s.o<0){const n=G.lords.filter(l=>l.id&&l.alive).length;o.push(isFinal()?n?`High Throne: ${n} ${n>1?'cities':'city'} to go`:`High Throne: ${fmt(sum(s.u))} guards`:`Stronghold: ${fmt(sum(s.u))} outlaws`)}}
  else if(tw('crown')){if(G.t<G.crownAt)o.push(`Crown opens in ${clock(G.crownAt-G.t)}`);else{const b=[1,2,3].sort((a,b)=>c.sc[b]-c.sc[a])[0];o.push(`You ${clock(c.sc[0])} of 10 min${c.sc[b]>0?`, ${LORDS[b].n} ${clock(c.sc[b])} of ${race(b)/60}`:''}`)}}
  else if(c.o>=0){const n=crownNeed(c.o);o.push(n===Infinity?`${c.o?LORDS[c.o].n+' holds':'You hold'} the Crown Keep`:`${c.o?LORDS[c.o].n+' wins':'You win'} in ${clock(n-c.t)}`)}
  return o.join(' · ');
}
const setH=(i,h)=>{if(hudWas[i]!==h){hudWas[i]=h;show($(i),h)}};
export function hud(){
  $('app').classList.toggle('open',!!sheet);$('app').classList.toggle('town',view==='town');
  const l=me(),cap=capOf(l);
  setH('top',['f','w','s'].map(r=>`<button data-r="${r}" aria-label="${RES[r].n}: send a hero for more" class="${l.res[r]>=cap-1?'full':''}">${ico(r)}<b>${fmt(l.res[r])}</b><small>${l.res[r]>=cap-1?'Full':(rate(l,r)<0?'−':'+')+Math.abs(rate(l,r)).toFixed(1)}</small></button>`).join('')+`<button data-r="t" aria-label="Troops">${ico('x')}<b>${fmt(troopsAll(l))}</b><small>of ${troopRoom(l)}</small></button><span class="mt">${Object.keys(MAT).map(m=>`<button data-r="${m}" aria-label="${MAT[m].n}: ${Math.floor(l.mat[m])}. Find more">${ico(m)}<b>${fmt(l.mat[m])}</b></button>`).join('')}</span>`);
  const idle=freeHeroes().length,free=builders(l)-l.q.length,open=plots(l)-l.bl.filter(x=>x.p>=0).length,ups=free>0?l.bl.filter(x=>!whyNot(l,x)).length+(open>0&&canNew(l)?open:0):0;
  if(PCM)setH('heroes',leftSide(l,free,ups));
  else if(view==='map')setH('heroes',l.heroes.map(h=>{const a=h.out&&byId(G.armies,h.out),war=a&&a.st!=='flee'&&G.t-a.ht<1,t=a?eta(a):0;return`<button class="hc ${a?'out':''} ${war?'war':''} ${perkPts(h)>0?'perk':''}" data-h="${h.k}" aria-label="${HR[h.k].n}">${face(h.k)}<span>${war?'Fighting':a?TXT[a.st]:HR[h.k].n}</span><span style="color:${a?'var(--mute)':'var(--good)'}">${a?(t>=1?clock(t):'&nbsp;'):perkPts(h)>0?'Perk!':'Ready'}</span>${star(h)}</button>`}).join('')+(`<button class="hc all ${allOn?'on':''}" data-h="all" aria-pressed="${allOn}" aria-label="All leaders">${ico('x')}<span>All</span><span>${allOn?'Tap target':'leaders'}</span></button>`));
  else{const soon=[...l.q].sort((a,b)=>a.t-b.t)[0];
    setH('heroes',`<div class="st">${perkPts(l.gov)>0?`<button data-go="gov" class="free perk">${ico('charm')}<span>${HR[l.gov.k].n}<small>Pick a perk</small></span></button>`:''}<button data-go="${free>0?'free':soon.p}" class="${free>0?'free':''}">${ico('h')}<span>${free>0?`${free} builder${free>1?'s':''} free<small>${ups?ups+' thing'+(ups>1?'s':'')+' to build':'Gather more to build'}</small>`:`${BL[at(l,soon.p).k].n} to ${at(l,soon.p).l+1}<small>${clock(soon.t)} left</small>`}</span></button><button data-go="barracks" class="${l.tq?'':'free'}">${ico('x')}<span>${l.tq?`Training ${l.tq.n}<small>${TR[l.tq.k].n}</small>`:`Barracks idle<small>${space(l)} spaces for troops</small>`}</span></button></div>`)}
  const g=GOALS[G.goal];setH('goal',g?`${g[0]==='end'?winGoal():g[1]}${g[3]?` <small>+${g[3]} ${RES[g[2]].n.toLowerCase()}</small>`:''}`:'');$('goal').hidden=!g||g[0]==='end'&&!!G.free||!!G.tour&&G.tour.at!=='goal';
  setH('bView',(view==='map'?ico('h')+' City'+(ups&&G.goal>1?`<span class="badge">${ups}</span>`:''):ico('m')+' Map'+(idle?`<span class="badge">${idle}</span>`:''))+hint('city'));$('mini').style.visibility=view==='map'?'':'hidden';$('heroes').style.visibility=view!=='map'&&sheet&&!PCM?'hidden':'';
  {const n=G.tour?0:waiting().reduce((n,h)=>n+perkPts(h),0);$('bPerk').hidden=!n;if(n)setH('bPerk',`${ico('charm')}<span>${n>1?n+' perks to pick':'Pick a perk'}</span>${hint('perks')}`)}
  setH('bSpeed',opt.spd+'×');const bar=status();$('crownbar').hidden=!bar;$('crownbar').textContent=bar;
  if(PCM){const g=$('goal'),x=$('top').offsetLeft+$('top').offsetWidth+8;g.style.left=x+'px';$('crownbar').style.maxWidth=VW-116-x-(g.hidden?0:g.offsetWidth+8)+'px'}
  tipDraw();
  drawSheet();
}
const star=h=>perkPts(h)>0?`<i class="star">${ico('charm')}</i>`:''; // a perk is waiting, whatever they are doing
// The left side on a computer: every leader, what they are doing and with how many, then the builders and the Barracks.
function leftSide(l,free,ups){
  const st=a=>{const e=find(a.tg);return a.st==='go'&&e&&a.tg.k!=='pt'?'To '+nameOf({k:a.tg.k,e}):a.st==='gather'&&e?'Gathering '+RES[e.r].n.toLowerCase():a.st==='hold'&&e&&a.tg.k==='site'?'Guarding '+e.n:TXT[a.st]};
  return l.heroes.map((h,i)=>{const a=outOf(h),war=a&&a.st!=='flee'&&G.t-a.ht<1,t=a?eta(a):0;
    return`<button class="hc ${a?'out':''} ${war?'war':''} ${sel.has(h.k)?'sel':''} ${perkPts(h)>0?'perk':''}" data-h="${h.k}" aria-pressed="${sel.has(h.k)}" aria-label="${HR[h.k].n}">${face(h.k)}<span class="nm">${HR[h.k].n}</span><span>${a?`${ico('x')} ${Math.floor(sum(a.u))}`:'Lv '+h.lv}</span><span class="st2 ${a?'':'ok'}">${war?'Fighting':a?st(a)+(t>=1?', '+clock(t):''):perkPts(h)>0?'Pick a perk!':'Ready'}</span>${picking()?'':hint('lead'+(i+1))}${star(h)}</button>`}).join('')
  +`<button class="hc all ${allOn?'on':''}" data-h="all" aria-pressed="${allOn}"><span>${allOn?'Right-click a target':'All leaders'}</span>${hint('all')}</button><div class="st">`
  +`<button data-go="gov" class="${perkPts(l.gov)>0?'free perk':''}"><span class="fc">${face(l.gov.k)}</span><span>${HR[l.gov.k].n}<small>${perkPts(l.gov)>0?'Pick a perk':'Governor, level '+l.gov.lv}</small></span></button>`
  +[...l.q].sort((a,b)=>a.t-b.t).map(q=>`<button data-go="${q.p}">${ico('h')}<span>${BL[at(l,q.p).k].n} to ${at(l,q.p).l+1}<small>${clock(q.t)} left</small><div class="bar"><i style="width:${Math.round((1-q.t/q.tot)*100)}%"></i></div></span></button>`).join('')
  +(free>0?`<button data-go="free" class="free">${ico('h')}<span>${free} builder${free>1?'s':''} free<small>${ups?ups+' thing'+(ups>1?'s':'')+' to build':'Gather more to build'}</small></span>${canNew(l)?hint('build'):''}${canUp(l).length?hint('up'):''}</button>`:'')
  +`<button data-go="barracks" class="${l.tq?'':'free'}">${ico('x')}<span>${l.tq?`Training ${l.tq.n}<small>${TR[l.tq.k].n}</small>`:`Barracks idle<small>${space(l)} spaces for troops</small>`}</span>${hint('train')}</button></div>`;
}
let toasts=[];
export function toast(s,e,bad){
  s=words(s);  if(!playing)return;if(bad||/yours|fallen|beat |joined/.test(s)){G.ev.push([+(G.t/60).toFixed(1),s]);if(G.ev.length>70)G.ev.shift()}if(bad)sfx('alert');const old=[...$('toast').children].find(b=>b.textContent===s);if(old)return;
  const b=document.createElement('button');b.textContent=s;if(bad)b.className='bad';
  b.onclick=()=>{if(typeof e==='function')e();else if(e){setView('map');if(PCM)look(e);else{cam.x=e.x;cam.y=e.y}}b.remove()};$('toast').append(b);while($('toast').children.length>2)$('toast').firstChild.remove();setTimeout(()=>b.remove(),bad?5000:3000);
}
// A moment everyone should see: a big title in the middle for a few seconds, and the view goes there.
export function scene(h,t,e){
  if(!playing)return;G.ev.push([+(G.t/60).toFixed(1),h]);sfx('skill');sfx('lose');if($('scene'))$('scene').remove();const d=document.createElement('div');d.id='scene';d.setAttribute('role','status');d.innerHTML=`<h2>${h}</h2><p>${words(t)}</p>`;$('app').append(d);setTimeout(()=>d.remove(),7000);
  if(e&&!drag){setView('map');look(e)}
}
export function setView(v,keep){if(v!==view){still();putCut(true)}putView(v);allOn=false;if(!keep)closeSheet();hud()}
$('bPerk').onclick=()=>{sfx('tap');openPerks()};
$('bView').onclick=()=>{sfx('tap');setView(view==='map'?'town':'map');if(view==='map')lookHome()};
$('top').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b||!playing)return;sfx('tap');if(b.dataset.r==='t')toBarracks();else if(MAT[b.dataset.r])fetchMat(b.dataset.r);else fetchRes(b.dataset.r)});
$('heroes').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;sfx('tap');const l=me(),v=b.dataset.go;if(v==='barracks')return toBarracks();if(v==='gov')return perkPts(l.gov)>0?openPerks(l.gov.k):openSheet('h',l.gov.k);if(v!=='free')return openSheet('b',+v);
  if(canNew(l))openSheet('n',freePlot(l));else{const x=canUp(l)[0];openSheet('b',x?x.p:-1)}});
export const freePlot=l=>PLOT.findIndex((q,i)=>i<plots(l)&&!at(l,i)),canNew=l=>freePlot(l)>=0&&NEWB.some(k=>!whyNoNew(l,k)),canUp=l=>l.bl.filter(x=>!whyNot(l,x)).sort((a,b)=>a.l-b.l||a.p-b.p);
export const toCity=()=>{if(!PCM||G.tour)setView('town')}; // a big enough screen shows these panels beside the map
const toBarracks=()=>{toCity();openSheet('b',me().bl.find(x=>x.k==='barracks').p)};
$('goal').onclick=()=>{const l=me(),g=GOALS[G.goal];if(!g)return;const near=f=>G.sites.filter(s=>!s.back&&s.o!==0&&f(s)).sort((a,b)=>dist(a,l)-dist(b,l)||0)[0];
  if(g[0]==='train')return toBarracks();if(g[0]==='wood')return fetchRes('w');if(g[0]==='gear'||g[0]==='fine')return openGear((l.heroes.find(h=>!Object.keys(h.g).length)||l.heroes[0]).k);
  const s0={camp:near(s=>s.k==='camp'&&s.lv===1)||near(s=>s.k==='camp'),vil:near(s=>s.k==='vil'&&!s.b),land:near(s=>s.b)}[g[0]];if(s0){setView('map');look(s0);return openSend({k:'site',id:s0.id})}
  if(g[0]==='end'){const s=soft(),k=G.king&&(G.sites.find(x=>x.k==='ban')||G.armies.find(a=>a.h==='king'));setView('map');if(k)return look(k);if(s){look(s.l);return openSend({k:'city',id:s.l.id})}}
  if(g[5])return setView('town');setView('map');const t=g[0]==='end'?{x:760,y:960}:g[0]==='land'?{x:510,y:1290}:l;lookHome(t)};
$('bSpeed').onclick=()=>{opt.spd=opt.spd%3+1;saveOpt();sfx('tap');hud()};
$('bPause').onclick=()=>{if(G.over)return;sfx('tap');menu('pause')};
// Other files can read these but not replace them, so they call these instead.
export const putSheetHtml=v=>sheetHtml=v,putDraft=v=>draft=v,putPaused=v=>paused=v,putOpenedAt=v=>openedAt=v,putAllOn=v=>allOn=v,putHudWas=v=>hudWas=v;
