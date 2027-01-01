// The keyboard, the back button on Android, and begin().
import {$} from '../core/base.js';
import {G,me,opt,playing,putPlaying} from '../core/state.js';
import {PLOT,SLOT,waiting} from '../core/data.js';
import {byId} from '../core/crew.js';
import {at,better,builders,plots} from '../core/rules.js';
import {JOB,PAN,bindTo,binding,menu,pickTeam} from './menus.js';
import {PCM,native} from './device.js';
import {audio,sfx} from './sound.js';
import {paintLand,putFX} from './art.js';
import {cam,camFix,lookHome,putCut,putGlide,putSpin,regrab,still,vel} from './map.js';
import {TZ,putFolk,tc,tcFix,town} from './town.js';
import {drag,dragAim,pan,pickAll,pickHero,pt,putDrag,putHeld,putPan,putView,view} from './input.js';
import {putHov,sel} from './mouse.js';
import {allOn,backSheet,canUp,closeSheet,freePlot,hud,openGear,openPerks,openSheet,picking,putAllOn,putHudWas,putOpenedAt,putPaused,setView,sheet,toCity,toast} from './panels.js';
import {putTv} from './tour.js';
import {save} from './saves.js';

// ---------- Keyboard, and the back button on Android ----------
// One step back: close what is open, or pause. False on the title screen and at the end of a match, where there is nothing to go back to.
function goBack(){
  if(!$('menu').hidden){
    const k=$('mbox').dataset.k;if(k==='main'||k==='over')return false;
    const b=$('mbox').querySelector('[data-m=delno]')||$('mbox').querySelector(k==='ctrl'?'[data-m=settings]':k==='pause'?'[data-m=resume]':'[data-m=savesback],[data-m=teamback],[data-m=over],[data-m=pause],[data-m=main]');if(b)b.click();return true;
  }
  if(drag||allOn){letGo();putAllOn(false);sel.clear();hud();return true}
  if(sheet&&sheet.from){backSheet();hud();return true}
  if(sheet||sel.size){sel.clear();closeSheet();hud();return true}
  if(view!=='map'){setView('map');return true}
  if(!G.over)menu('pause');return true;
}
if(native)native.back=goBack;
// A click leaves no focus behind, so Space and Enter belong to the game unless someone moves around with Tab.
addEventListener('click',e=>{const b=document.activeElement;if(e.detail&&b&&b.tagName==='BUTTON')b.blur()});
const down=new Map(); // the camera's keys that are held, by code
addEventListener('keyup',e=>down.delete(e.code));addEventListener('blur',()=>down.clear());
addEventListener('keydown',e=>{
  const f=document.activeElement,c=e.code.replace(/^Numpad(?=\d)/,'Digit'),job=JOB[c],is=k=>job===k;
  if(binding&&!$('menu').hidden){e.preventDefault();if(!e.repeat)bindTo(c);return}
  if(e.ctrlKey||e.metaKey||e.altKey)return;audio();
  if(c==='Escape'){e.preventDefault();if(!e.repeat)goBack();return}
  if(f&&f.tagName==='TEXTAREA'||f&&f.tagName==='INPUT'&&c.startsWith('Arrow'))return;
  if((c==='Enter'||c==='Space')&&f&&f.tagName==='BUTTON')return;
  const open=!$('menu').hidden,press=b=>{putOpenedAt(-1e9);b.click()}; // a key can't land on the wrong button, so it need not wait
  const num=!open&&playing&&!G.over&&!drag&&picking()&&/^Digit[1-9]$/.test(c)?c.slice(5)-1:-1;
  if(num>=0){ // numbers belong to the panel until it closes; the leaders' keys are hidden meanwhile
    if(e.repeat)return;const q=i=>$('sheet').querySelector(`[data-k="${i}"]`),b=e.shiftKey&&q('s'+num)||q(num);
    if(b&&b.disabled)toast(b.dataset.why);else if(b)press(b);if(b)b.scrollIntoView({block:'nearest'});hud();return}
  if(job in PAN){down.set(e.code,job);return}
  if(e.repeat)return;
  if(is('go')){const b=(open?$('mbox'):$('sheet')).querySelector('.go:not(:disabled)');if(b&&(open||sheet&&!G.over&&!drag)){e.preventDefault();press(b)}return}
  if(is('pause')){e.preventDefault();if(!open)$('bPause').click();else if($('mbox').dataset.k==='pause')goBack();return}
  if(open||!playing||G.over||drag)return;
  if(is('speed'))$('bSpeed').click();
  if(is('city'))$('bView').click();
  if(is('home')){setView('map');lookHome()}
  if(is('all')){sfx('tap');pickAll()}
  if(is('build'))keyBuild();if(is('train'))keyTrain();if(is('up'))keyUp();if(is('gear'))keyGear();
  if(is('perks')){if(sheet&&sheet.k==='p')closeSheet();else if(waiting().length){sfx('tap');openPerks()}else toast('No perks to pick right now')}
  const h=/^lead/.test(job)&&me().heroes[job.slice(4)-1];if(h){sfx('tap');pickHero(h.k,h.out?byId(G.armies,h.out):null,PCM&&e.shiftKey)}
});
function keyGear(){
  if(sheet&&sheet.k==='g')return closeSheet();const l=me();if(!l.b.armory)return toast('Build an Armory first');
  const now=sheet&&sheet.k==='h'&&l.heroes.find(h=>h.k===sheet.v);sfx('tap');sel.clear();openGear((now||l.heroes.find(h=>Object.keys(SLOT).some(s=>better(l,h,s)))||l.heroes[0]).k);hud();
}
// Build and Train open their panel, and close it again. Next upgrade goes from one building that can be upgraded to the next, lowest level first.
function keyPanel(k,v){sfx('tap');putAllOn(false);toCity();openSheet(k,v);hud()}
function keyBuild(){
  if(sheet&&sheet.k==='n')return closeSheet();const l=me(),p=freePlot(l);
  if(p<0)return toast(plots(l)<PLOT.length?'Every plot is in use. The Keep opens more':'Every plot is in use');keyPanel('n',p);
}
function keyTrain(){const b=me().bl.find(x=>x.k==='barracks');if(picking()&&sheet.k==='b')return closeSheet();keyPanel('b',b.p)}
function keyUp(){
  const l=me(),all=canUp(l),x=sheet&&sheet.k==='b'&&at(l,sheet.v),next=x&&all.find(y=>y.l>x.l||y.l===x.l&&y.p>x.p)||all[0];
  if(!next)return toast(l.q.length>=builders(l)?'All builders are busy':'Nothing can be upgraded yet. Gather more');
  if(next===x)return toast('Nothing else can be upgraded right now');keyPanel('b',next.p);
}
export function keyPan(dt){
  if(!playing||!$('menu').hidden){vel.x=vel.y=vel.z=0;return}if(!down.size&&!(PCM&&(vel.x||vel.y||vel.z)))return;let x=0,y=0,held=[...down.values()],z=held.includes('zin')-held.includes('zout');
  for(const c of held)if(PAN[c]){x+=PAN[c][0];y+=PAN[c][1]}
  const c=view==='map'?cam:tc;
  if(PCM){ // speeds up and slows down instead of starting and stopping dead
    x=Math.sign(x);y=Math.sign(y);const n=x&&y?Math.SQRT1_2:1,k=1-Math.exp(-dt*14),to=(o,v,e)=>{vel[o]+=(v-vel[o])*k;if(!v&&Math.abs(vel[o])<e)vel[o]=0};
    if(x||y)putGlide(null);if(z)putGlide(putSpin(null));to('x',x*n*620*opt.cam,6);to('y',y*n*620*opt.cam,6);to('z',z*1.4*opt.cam,.02);
    c.z*=Math.exp(vel.z*dt);c.x+=vel.x*dt/c.z;c.y+=vel.y*dt/c.z;if(view==='map')camFix();else tcFix();if(pan)regrab();if(drag&&drag.on)dragAim();return}
  c.z*=Math.exp(z*1.4*dt);c.x+=Math.sign(x)*560*dt/c.z;c.y+=Math.sign(y)*560*dt/c.z;if(view==='map')camFix();else tcFix();
}
// Forget every finger, for when the phone never reports one lifting.
export function letGo(){pt.clear();putDrag(null);putPan(null);putHeld(null)}
export function begin(){letGo();paintLand();tc.x=0;tc.y=20;tc.z=PCM?Math.min(1.5,TZ()):.84;sel.clear();putHov(null);town.s=0;putFolk([]);putFX([]);$('toast').innerHTML='';putPlaying(true);putPaused(false);putAllOn(false);putTv(null);$('app').classList.remove('idle');putView('map');cam.z=.8;still();putCut(true);lookHome();$('menu').hidden=true;putHudWas({});closeSheet();hud();save();if(G.choose&&!G.over)pickTeam('now')}
