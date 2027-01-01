// The tour.
import {$,clamp,clock,dist} from '../core/base.js';
import {G,me,opt,playing,prac} from '../core/state.js';
import {BK,BL,HR,LORDS,PLOT,SHIELD,ico,spot} from '../core/data.js';
import {newGame} from '../core/crew.js';
import {armyOf,at,builders,homeN,plots,whyNoNew,whyNot} from '../core/rules.js';
import {freeHeroes,nearestNode} from '../core/advice.js';
import {closeSheet,face,hud,paused,setView,sheet,show} from './panels.js';
import {DOCK,PANEL,PCM,UI} from './device.js';
import {sfx} from './sound.js';
import {VH,VW} from './art.js';
import {bound,cam,putGlide,putSpin} from './map.js';
import {tc,town} from './town.js';
import {drag,pt,turned,view} from './input.js';
import {sel} from './mouse.js';
import {menu} from './menus.js';
import {begin} from './keys.js';
import {hasSave,load,save,saveOpt} from './saves.js';

// ---------- Tour ----------
// A guided first few minutes, played for real. G.tour={at: step id, prac: true on a practice island that is never saved}.
// A step's now() looks at the game as it is and says what to point at next, so wandering off never breaks it:
// {t: text, who: hero, at: target, to: where to drag, read: the clock stops and Next goes on, wait: nothing to tap yet}. ok() is true once it is done.
// Targets: {el: page element}, {p: plot} in the city, {w: [x, y, radius]} on the map.
export let tv=null; // what the tour is showing: step id, camera flight and so on
const qs=q=>document.querySelector(q),xBtn=()=>({el:qs('#sheet [data-a=close]')});
const mark=(e,r=50,up=14)=>({w:[e.x,e.y-up,r]});
const nearSite=f=>G.sites.filter(s=>!s.back&&f(s)).sort((a,b)=>dist(a,me())-dist(b,me()))[0];
const onMap=n=>view==='map'?n():{t:'Tap <b>Map</b> to go back outside.',at:{el:$('bView')}};
const inTown=n=>view==='town'?n():{t:'Tap <b>City</b> to go inside your walls.',at:{el:$('bView')}};
// With the march panel open: point at March if it can be pressed, otherwise at the way out.
const marchNow=(t,who)=>{const b=qs('#sheet [data-a=march]:not(:disabled)');return b?{t,who,at:{el:b}}:{t:'Nobody can go there right now. Close this and try another place.',at:xBtn()}};
const goCamp=()=>G.armies.some(a=>!a.o&&a.st==='go'&&a.tg.k==='site');
export const TOUR=[
 {id:'hello',now:()=>({t:'Welcome! I am <b>Cleopatra</b>, and this is your city. Let me show you how to run it.',at:mark(me(),88,26),read:1,yes:'Show me',no:'Skip the tour'}),fly:()=>me()},
 {id:'wood',fly:()=>nearestNode('w'),ok:()=>G.st.gath>0||armyOf(me()).some(a=>a.tg.k==='node'),now:()=>onMap(()=>{
   if(sheet)return sheet.k==='s'?marchNow('The best hero and troops are already picked. Press <b>March</b>.'):{t:'Close this first.',at:xBtn()};
   const n=nearestNode('w');return{t:'We need wood to build. Tap this <b>timber</b>.',at:n&&mark(n)}})},
 {id:'up',ok:()=>me().q.length>0||me().bl.some(x=>x.l>1),now:()=>inTown(()=>{
   const l=me(),x=l.bl.find(x=>x.k==='farm'&&!whyNot(l,x))||l.bl.find(x=>!whyNot(l,x)),b=qs('#sheet [data-a=build]:not(:disabled)');
   if(sheet)return b?{t:'The green numbers show what the next level gives. Press <b>Upgrade</b>.',at:{el:b}}:{t:'Close this first.',at:xBtn()};
   return x?{t:'They will be a while gathering, so let us build. Tap the <b>'+BL[x.k].n+'</b>.',at:{p:x.p}}:{t:'Your stores are filling up. One moment.',wait:1,at:{el:$('top')}}})},
 {id:'train',ok:()=>!!me().tq||G.st.trained>0,now:()=>inTown(()=>{
   const x=me().bl.find(x=>x.k==='barracks'),b=qs('#sheet [data-a=train]:not(:disabled)');
   if(sheet)return b?{who:'bram',t:'Each kind of troop is strong against one other. Press <b>Train 10</b>.',at:{el:b}}:{who:'bram',t:'Close this first.',at:xBtn()};
   return{who:'bram',t:'<b>Leonidas</b> here. While they build, we need soldiers. Tap the <b>Barracks</b>.',at:{p:x.p}}})},
 {id:'plot',ok:()=>me().bl.length>8,now:()=>inTown(()=>{
   const l=me(),b=qs('#sheet [data-a=place][data-v=farm]:not(:disabled)')||qs('#sheet [data-a=place]:not(:disabled)'),p=PLOT.findIndex((q,i)=>i<plots(l)&&!at(l,i));
   if(sheet)return b?{t:'In time there is room for every kind of building. Pick a <b>'+BL[b.dataset.v].n+'</b> for now.',at:{el:b}}:{t:'Close this first.',at:xBtn()};
   if(l.q.length>=builders(l))return{t:'You have one builder, so one job at a time. This is nearly done.',wait:1,at:{p:l.q[0].p}};
   if(!BK.some(k=>BL[k].d&&!whyNoNew(l,k)))return{t:'Your stores are filling up. One moment.',wait:1,at:{el:$('top')}};
   return{t:'The builder is free again. Tap this <b>empty plot</b>.',at:{p}}})},
 {id:'cards',now:()=>onMap(()=>sheet?{t:'Close this first.',at:xBtn()}:{t:'These are your four <b>leaders</b>, what each is doing and for how long. <b>All</b> gives everyone the same order. I stay here as <b>Governor</b>.',at:{el:$('heroes'),fit:1},read:1})},
 {id:'camp',fly:()=>nearSite(s=>s.k==='camp'),ok:()=>goCamp()||G.st.camps>0,now:()=>onMap(()=>{
   if(sheet&&!(PCM&&sheet.k==='h'&&sel.size))return sheet.k==='s'?marchNow('This box tells you how the fight should go. When you like it, press <b>March</b>.','bram'):{who:'bram',t:'Close this first.',at:xBtn()};
   const h=freeHeroes().sort((a,b)=>(b.k==='bram')-(a.k==='bram'))[0],c=nearSite(s=>s.k==='camp');
   if(!h||!c||homeN()<30&&armyOf(me()).length)return{who:'bram',t:'Now for a fight. We go as soon as our troops are back home.',wait:1,at:{el:$('heroes'),fit:1}};
   if(PCM)return sel.has(h.k)?{who:'bram',t:'Now <b>right-click</b> their camp. A right-click sends whoever you selected.',at:mark(c)}:{who:'bram',t:`Bandits! Click <b>${h.k==='bram'?'my card':HR[h.k].n}</b> to select ${h.k==='bram'?'me':'them'}.`,at:{el:qs(`#heroes [data-h=${h.k}]`)}};
   return{who:'bram',t:`Bandits! Put your finger on <b>${h.k==='bram'?'my card':HR[h.k].n}</b> and drag it onto their <b>camp</b>.`,at:{el:qs(`#heroes [data-h=${h.k}]`)},to:mark(c)}})},
 {id:'fight',ok:()=>!goCamp(),now:()=>{const a=G.armies.find(a=>!a.o&&a.st==='go'&&a.tg.k==='site');return{who:'bram',t:'We march! The number above us is how many soldiers we have left.',chase:view==='map'&&!sheet?a:null}}},
 {id:'loot',now:()=>({who:'bram',read:1,at:{el:qs('#top .mt')},t:(G.st.camps?'Victory! Camps also drop <b>iron, hide and gems</b> for hero gear.':'We are falling back. Bring more troops next time.')+` Remember who beats whom:<span class="beats">${ico('i')}Infantry › ${ico('c')}Cavalry › ${ico('a')}Archers › ${ico('i')}</span>`})},
 {id:'stores',now:()=>({read:1,t:'Your stores, and what comes in each second. Short of something? <b>Tap it</b> and I will suggest who should fetch it.',at:{el:$('top')}})},
 {id:'look',ok:()=>view==='map'&&dist(cam,tv.cam0)>320,now:()=>onMap(()=>sheet?{t:'Close this first.',at:xBtn()}:{t:PCM?'The isle is big. <b>Click the small map</b> to look somewhere else. You can also drag the ground, use W A S D, and zoom with the wheel.':'The isle is big. <b>Touch the small map</b> to look somewhere else. You can also drag the ground, or pinch to zoom.',at:{el:$('mini')}})},
 {id:'village',fly:()=>nearSite(s=>s.k==='vil'&&!s.b),now:()=>{const s=nearSite(s=>s.k==='vil'&&!s.b);return{read:1,t:`This is <b>${s.n}</b>. Take a village and it pays you every second. The special lands further in strengthen your whole kingdom.`,at:mark(s,62,22)}}},
 {id:'rival',fly:()=>G.lords[1],now:()=>({who:'bram',read:1,t:`<b>${LORDS[1].n}</b> is one of three rivals. Every city is <b>shielded for the first ${SHIELD/60} minutes</b>. After that anyone can attack, so keep troops at home and raise your Walls.`,at:mark(G.lords[1],88,26)})},
 {id:'crown',fly:()=>G.sites.find(s=>s.k==='crown'),now:()=>({who:'bram',read:1,t:`The <b>Crown Keep</b> opens in ${clock(G.crownAt-G.t)}. Hold it for 8 minutes and you win. Taking all three rival cities wins too.`,at:mark(G.sites.find(s=>s.k==='crown'),92,40)})},
 {id:'goal',fly:()=>me(),now:()=>({read:1,t:'That is all you need. This line is always your <b>next goal</b>. Tap it and it takes you there. Good luck!',at:{el:$('goal')},yes:prac()?(hasSave()?'Back to my game':'Finish'):'Start playing'})}];
export function startTour(practice){newGame(practice?0:opt.diff);G.tour={at:TOUR[0].id,prac:!!practice};begin()}
function endTour(){
  const p=prac();opt.toured=1;saveOpt();tv=null;
  if(p){if(load()){begin();if(G.over)menu('over')}else menu('main');return}
  delete G.tour;hud();save();
}
function tourNext(){const i=TOUR.findIndex(s=>s.id===G.tour.at);if(i+1>=TOUR.length){sfx('win');return endTour()}G.tour.at=TOUR[i+1].id;tv=null;save()}
const flyTo=e=>bound({z:.85,x:e.x-(PCM?0:60/.85),y:e.y-10}); // keeps the target right of the talk box
// Page boxes in the game's own coordinates, also when it is turned.
const rectOf=e=>{const r=e.getBoundingClientRect();return turned()?{x:r.top,y:document.documentElement.clientWidth-r.right,w:r.height,h:r.width}:{x:r.left/UI,y:r.top/UI,w:r.width/UI,h:r.height/UI}};
function aim(t,c=cam){ // a target as a box on the screen
  if(!t)return null;
  if(t.el){let r=rectOf(t.el);if(t.fit&&t.el.lastElementChild){const e=rectOf(t.el.lastElementChild);r={...r,w:e.x+e.w-r.x}}return r.w?{x:r.x-5,y:r.y-5,w:r.w+10,h:r.h+10}:null}
  let x,y,q;if(t.w){q=t.w[2]*c.z;x=(t.w[0]-c.x)*c.z+VW/2;y=(t.w[1]-c.y)*c.z+VH/2}
  else{const o=spot(t.p);q=50*town.s;x=town.x+o[0]*town.s;y=town.y+(o[1]-14)*town.s}
  return{x:x-q,y:y-q,w:q*2,h:q*2,round:1};
}
const lap=(a,b)=>a&&b?Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)):0;
export function tourTick(dt){
  const T=G.tour,on=!!T&&playing&&!paused&&!G.over;$('tour').hidden=!on;$('app').classList.toggle('touring',on);if(!on)return;
  const i=TOUR.findIndex(s=>s.id===T.at),s=TOUR[i];if(!s)return endTour();
  if(!tv){tv={id:s.id,cam0:{...cam},age:0,html:'',ask:false,fly:null};if(!drag)closeSheet();const e=s.fly&&s.fly();if(e){if(view!=='map')setView('map');tv.fly=flyTo(e)}}
  tv.age+=dt;if(s.ok&&tv.age>.3&&!(drag&&drag.on)&&s.ok()){sfx('coin');return tourNext()}
  const n=s.now(),busy=pt.size||drag;tv.read=!!n.read||tv.ask;
  // Move the camera: to the step's place, after an army, or back to a target that was scrolled out of sight.
  if(n.chase)tv.fly=flyTo(n.chase);if(busy)tv.fly=null;
  const goal=n.to||n.at;
  if(!busy&&!tv.fly&&!sheet&&goal&&!n.read){const b=aim(goal);if(b&&!goal.el&&(b.x+b.w/2<20||b.x+b.w/2>VW-20||b.y+b.h/2<60||b.y+b.h/2>VH-20)){if(goal.w)tv.fly=flyTo({x:goal.w[0],y:goal.w[1]});else{const o=spot(goal.p);tc.x=o[0];tc.y=o[1]}}}
  if(tv.fly&&view==='map'){putGlide(putSpin(null));const k=Math.min(1,dt*5),f=tv.fly;cam.x+=(f.x-cam.x)*k;cam.y+=(f.y-cam.y)*k;cam.z+=(f.z-cam.z)*k;if(dist(cam,f)<1.5&&Math.abs(cam.z-f.z)<.01)tv.fly=null}
  const html=tv.ask?`${face('tam')}<p>End the tour here? You can take it again from <b>How to play</b>.</p><footer><span></span><button data-t="stay">Keep going</button><button class="yes" data-t="end">End tour</button></footer>`
   :`${face(n.who||'tam')}<p>${n.t}</p><footer><span>${i+1} of ${TOUR.length}</span>${i+1<TOUR.length?`<button data-t="${n.no?'end':'ask'}">${n.no||'End tour'}</button>`:''}${n.read?`<button class="yes" data-t="next">${n.yes||'Next'}</button>`:'<button data-t="next">Skip step</button>'}</footer>`;
  const fresh=html!==tv.html;if(fresh){tv.html=html;show($('tBox'),html);tv.since=performance.now()}
  // Bring a button that is further down in a panel into view.
  if(fresh&&n.at&&n.at.el&&$('sheet').contains(n.at.el)){const e=n.at.el,p=$('sheet'),y=e.offsetTop;if(y<p.scrollTop||y+e.offsetHeight>p.scrollTop+p.clientHeight)p.scrollTop=y-p.clientHeight/2}
  const quiet=tv.ask||drag&&drag.on,box=quiet?null:aim(n.at),to=quiet?null:aim(n.to),H=$('tHole'),D=$('tDrop'),h=$('tHand');
  H.hidden=!box;if(box){H.style.cssText=`left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;${box.round?'border-radius:50%':''}`;H.classList.toggle('clear',!!to)}
  D.hidden=!to;if(to)D.style.cssText=`left:${to.x}px;top:${to.y}px;width:${to.w}px;height:${to.h}px`;
  const tap=box&&!n.read&&!n.wait;h.style.display=tap?'':'none';
  if(tap){const still=matchMedia('(prefers-reduced-motion:reduce)').matches,t=still?0:tv.age;let x=box.x+box.w/2,y=box.y+box.h*.55+Math.abs(Math.sin(t*3.4))*9;
    if(to){const q=clamp((t%2.6-.5)/1.3,0,1),k=still?1:q*q*(3-2*q);y=box.y+box.h/2;x+=(to.x+to.w/2-x)*k;y+=(to.y+to.h/2-y)*k}
    h.style.transform=`translate(${x-20}px,${y-4}px)`}
  // Put the talk box where it hides neither the target nor an open panel, and leave it there.
  const B=$('tBox'),w=B.offsetWidth,bh=B.offsetHeight,sh=sheet&&!$('sheet').hidden?rectOf($('sheet')):null,c=tv.fly||cam,a1=aim(n.at,c),a2=aim(n.to,c),L=PCM?DOCK:Math.max(10,rectOf($('top')).x);
  const cost=(x,y)=>{const b={x:x-6,y:y-6,w:w+12,h:bh+12};return lap(b,a1)*9+lap(b,a2)*9+lap(b,sh)*9+lap(b,rectOf($('heroes')))+(x<L-1||y+bh>VH?1e6:0)};
  if(fresh||!tv.pos||cost(...tv.pos)>0&&!busy){let m=1e12;for(const p of [[L,PCM?72:60],[L,VH-bh-100],[(VW-w)/2,PCM?72:60],[PCM?VW-w-PANEL:VW-w-112-L,PCM?72:60],[(VW-w)/2,VH-bh-12]]){const q=cost(...p);if(q<m-1){m=q;tv.pos=p}}}
  B.style.transform=`translate(${tv.pos[0]}px,${tv.pos[1]}px)`;
}
$('tBox').addEventListener('click',e=>{
  const b=e.target.closest('[data-t]');if(!b||!tv||performance.now()-tv.since<300)return;sfx('tap');const k=b.dataset.t;
  if(k==='ask')tv.ask=true;if(k==='stay')tv.ask=false;if(k==='end')endTour();if(k==='next')tourNext();
});
// Other files can read these but not replace them, so they call these instead.
export const putTv=v=>tv=v;
