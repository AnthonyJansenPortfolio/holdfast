// Starts the game: screen size, the loop, updates. The only file index.html loads; HF is for tools/.
import {$,VERSION,dist} from './core/base.js';
import {G,crewOf,opt,playing,putG} from './core/state.js';
import {ui} from './core/hooks.js';
import {BL,CREW,DIFF,GEAR,GK,GV,LK,LORDS,MAKES,PAIRS,PLOT,SHIELD,STAY,THRONE,TR,TW,W,cold,diffText,frost,isleName,race,spot,tw,wallMax,winBy} from './core/data.js';
import {hire,newGame,rivalCrew,sealed} from './core/crew.js';
import {CARRY,addXp,at,away,build,builders,capOf,carry,equip,forge,gRate,govP,gp,homeN,lvCap,milMax,order,pace,place,plots,post,rate,raze,send,siteCap,temper,tierCap,trCost,train,troopsAll,unpost,whyNoNew,whyNot} from './core/rules.js';
import {eff,hurt,power,strike,wallHit} from './core/fight.js';
import {assign,best,foeAt,predict,suggest} from './core/advice.js';
import {holdOut,march,pact,raid} from './core/isles.js';
import {KING,kingArmy,kingLeft} from './core/king.js';
import {attacker,history,step} from './core/sim.js';
import {decode,encode,load,migrate,save,saveOpt} from './ui/saves.js';
import {PCM,SIZES,UI,native,putPCM,putUI,roomy} from './ui/device.js';
import {lap,perfBegin,perfEnd,perfLog} from './ui/perf.js';
import {AC,danger,mus,music,playBar,sfx} from './ui/sound.js';
import {DPR,FX,VH,VW,cv,fx,paintLand,putDPR,putVH,putVW,tagFrame} from './ui/art.js';
import {cam,camFix,camTick,drawMap,drawMini,still} from './ui/map.js';
import {drawTown,tc,town} from './ui/town.js';
import {drag,dragAim,view} from './ui/input.js';
import {putHov,sel} from './ui/mouse.js';
import {advise,draft,hud,openPerks,openSend,openSheet,paused,putHudWas,putSheetHtml,recallAll,scene,setView,sheet,status,toast} from './ui/panels.js';
import {TOUR,tourTick,tv} from './ui/tour.js';
import {choices,dest,menu,pickDest,pickTeam,team,wonHere} from './ui/menus.js';
import {begin,keyPan} from './ui/keys.js';

// ---------- Loop ----------
export function resize(){const was=PCM,vw=VW,vh=VH;putPCM(roomy());$('app').classList.toggle('pc',PCM);
  const w=innerWidth,h=innerHeight;putUI(PCM?Math.min(Math.max(1,Math.min(w/1440,h/810))*(SIZES[opt.size]||SIZES[1])[1],w/1180,h/620):1);$('app').style.zoom=UI===1?'':UI;$('app').classList.toggle('short',h/UI<780);
  if(was!==PCM){still();$('goal').style.left=$('crownbar').style.maxWidth='';sel.clear();putHov(null);putHudWas({});putSheetHtml('');if(!$('menu').hidden&&$('mbox').dataset.k&&!$('xCode'))menu($('mbox').dataset.k)}putVW($('app').clientWidth);putVH($('app').clientHeight);putDPR(Math.min(PCM?4:3,(devicePixelRatio||1)*UI));cv.width=Math.round(VW*DPR);cv.height=Math.round(VH*DPR);
  if(PCM&&was&&vw){cam.x+=(VW-vw)/2/cam.z;cam.y-=(VH-vh)/2/cam.z;camFix()}} // the lower left corner of the view stays where it was
addEventListener('resize',resize);
let was=0,acc=0,hudT=0,saveT=0,mt=0;
// The game moves 30 times a second. On a computer armies are drawn between their last two places, so they are smooth on a fast monitor too.
const trail=new WeakMap();
function drawSmooth(dt){
  if(!PCM||!playing)return drawMap(dt);const real=[],f=Math.min(1,acc*30);
  for(const a of G.armies){const p=trail.get(a);if(!p||dist(p,a)>30)continue;real.push([a,a.x,a.y]);a.x=p.x+(a.x-p.x)*f;a.y=p.y+(a.y-p.y)*f}
  try{drawMap(dt)}finally{for(const [a,x,y] of real){a.x=x;a.y=y}}
}
function frame(now){
  requestAnimationFrame(frame);perfBegin();tagFrame();const dt=Math.min(.1,(now-was)/1000||0);was=now;
  if(playing&&!paused&&!G.over&&!(G.tour&&tv&&tv.read)){
    acc+=dt*(G.king&&G.king.mark?1:opt.spd);G.meta.real+=dt;G.meta.spd[opt.spd]=(G.meta.spd[opt.spd]||0)+dt;while(acc>=1/30){if(PCM)for(const a of G.armies)trail.set(a,{x:a.x,y:a.y});step(1/30);acc-=1/30}lap('step');
    if(G.over){save();setTimeout(()=>{if(playing&&G.over)menu('over')},900)}
    if((saveT+=dt)>5){saveT=0;save();lap('save')}
  }
  if(drag&&drag.on){const e=46;let mx=0,my=0;if(drag.px<e)mx=-1;if(drag.px>VW-e)mx=1;if(drag.py<e+12)my=-1;if(drag.py>VH-e)my=1;if(mx||my){const v=340*(PCM?opt.cam:1)*dt/cam.z;cam.x+=mx*v;cam.y+=my*v;camFix();dragAim()}}
  keyPan(dt);camTick(dt);
  if(!playing){mt+=dt;cam.z=.72;cam.x=LORDS[0].x+Math.sin(mt*.1)*40+290;cam.y=LORDS[0].y-20;if(PCM){cam.z=VH/1500;cam.x=W/2+Math.sin(mt*.1)*60;cam.y=W/2+Math.cos(mt*.07)*40}}
  tourTick(dt);lap('move');
  if(view==='town'&&playing)drawTown(paused?0:dt,dt);else drawSmooth(dt);lap('draw');
  if((hudT+=dt)>.12){hudT=0;music();if(playing){hud();if(view==='map')drawMini()}lap('hud')}
  perfEnd(playing&&!paused&&!G.over,{zoom:view==='town'?town.s:cam.z,town:view==='town',sheet:sheet&&sheet.k});
}
export async function checkUpdate(){
  if(native||location.protocol==='file:')return; // the stores update the apps
  try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=String((await r.json()).version||'');if(v&&v!==VERSION){$('upd').textContent=`Tap to update to ${v}`;$('upd').hidden=false}}catch(e){}
}
$('upd').onclick=()=>{save();location.reload()};
if('serviceWorker' in navigator&&location.hostname.endsWith('github.io'))navigator.serviceWorker.register('sw.js').catch(()=>{});
Object.assign(ui,{scene,toast,sfx,fx,openPerks,saveOpt});
window.HF={perfLog,KING,kingArmy,kingLeft,THRONE,pact,winBy,isleName,diffText,sealed,TW,PAIRS,tw,frost,cold,race,holdOut,march,status,builders,capOf,choices,wonHere,pickDest,get dest(){return dest},pickTeam,get team(){return team},TR,post,unpost,troopsHome:()=>homeN(),away,wallHit,assign,gp,govP,GV,LK,GK,CREW,hire,crewOf,rivalCrew,strike,eff,carry,gRate,rate,pace,hurt,trCost,opt,milMax,wallMax,siteCap,tierCap,CARRY,lvCap,addXp,SHIELD,STAY,raid,history,attacker,power,menu,get tv(){return tv},TOUR,get draft(){return draft},advise,suggest,recallAll,DIFF,playBar,music,danger,mus,get AC(){return AC},openSheet,get G(){return G},newGame,step,cam,LORDS,begin,troopsAll,openSend,setView,PLOT,spot,best,build,place,raze,forge,equip,temper,plots,at,whyNot,whyNoNew,encode,decode,migrate,load,train,send,order,MAKES,BL,GEAR,tc,VERSION,set G(g){putG(g)},best,predict,foeAt,get town(){return town},get FX(){return FX}}; // used by tools/
newGame(1);resize();paintLand();menu('main');requestAnimationFrame(frame);checkUpdate();
