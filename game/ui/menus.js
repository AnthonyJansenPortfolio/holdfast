// Title screen, pause, settings and choosing the next isle.
import {$,KEY,VERSION,clamp,clock} from '../core/base.js';
import {G,crewOf,me,opt,playing,prac,putPlaying} from '../core/state.js';
import {CREW,DIFF,GK,GV,HR,LK,PAIR,PAIRS,STAY,TIER,TW,dif,diffText,ico,isFinal,isleName,perkAll,waiting,winBy} from '../core/data.js';
import {hire,newGame} from '../core/crew.js';
import {BAGS,CARRY,lvCap,tierCap} from '../core/rules.js';
import {history} from '../core/sim.js';
import {startTour} from './tour.js';
import {PCM,SIZES,desk,keys,native,unread,words} from './device.js';
import {withPerf} from './perf.js';
import {audio,sfx} from './sound.js';
import {paintLand} from './art.js';
import {turned} from './input.js';
import {tipDraw} from './mouse.js';
import {closeSheet,face,govLines,putHudWas,putPaused,toast} from './panels.js';
import {begin,letGo} from './keys.js';
import {broken,contBtn,copyCode,delGame,encode,failing,firstTour,hasSave,isKept,keepGame,list,load,loadGame,lost,noRoom,openSaves,pasteCode,putMyCode,putSv,rawSave,replaced,save,saveOpt,saveOver,savesPage,setAside,sv} from './saves.js';
import {resize} from '../main.js';

// ---------- Menus ----------
// How to play: a few short cards per topic, as [icon, text].
const HOW=[
 ['Orders',[['x','Tap a target. The best hero and just enough troops are picked for you, so just press March. Full sends all they can lead.'],['m','You can also drag to it from your city or a hero card. Drag an army to redirect it.'],['k','The All card sends everyone at once, or calls them all home.']]],
 ['City',[['h','Tap a building to upgrade it, or an empty plot to build. Each Keep level opens two more plots, until there is room for everything.'],['w','Farms, mills and quarries fill your stores by themselves, wherever you put them.'],['f','Short of something? Tap it at the top to send a hero for it. Each load also hurries the builders.']]],
 ['Troops',[['i','Infantry beat cavalry, cavalry beat archers, and archers beat infantry.'],['x','Train them at the Barracks. Past 100, they eat food.'],['t','Trebuchets, from Keep 4, break walls and guard your city from afar. Weak in the open.'],['f','Cavalry carry the most. Infantry gather fastest.']]],
 ['Heroes',[['charm','Leaders learn by gathering and fighting, and your Governor with them. Every 3 levels they can pick a perk: their card glows until you do.'],['armor','Bandit camps drop iron, hide and gems. An Armory makes gear of them.'],['k','A Governor runs your city and four leaders go out. Swap them before each isle: newcomers take over level, perks, skill and gear.']]],
 ['Lands',[['h','Villages pay you every second for as long as you hold them.'],['charm','The four special lands strengthen your whole kingdom and bring in materials.'],['x','Rivals want them too. Tap your own to send troops there: Drop off and return leaves them and brings the hero home.']]],
 ['Winning',[['k','Take all three rival cities, or hold the Crown Keep for 8 minutes once its gates open at minute 30.'],['i','Every city is shielded for the first 15 minutes. If yours is breached you lose supplies. The 4th breach ends your rule, or the 3rd on Brutal and Legend.'],['m','After a win you choose the next isle. Each kind has a rule of its own, and leaves you a lasting reward. Win them all to face the High King on the last isle.']]]];
// Every key the player can change, by what it does: c the key it starts with (its code), x more keys that do the same unless the player
// gives them another job, t what the Controls page calls it. Hints on buttons (hint), the Keys page and Controls are made from this list.
// The keys used most are around W A S D, so the left hand can stay there. opt.keys holds what the player changed, as {what: code}.
const KEYS={
 go:{c:'KeyQ',x:['Enter','NumpadEnter'],t:'Yellow button'},
 lead1:{c:'Digit1',t:'First leader'},lead2:{c:'Digit2',t:'Second leader'},lead3:{c:'Digit3',t:'Third leader'},lead4:{c:'Digit4',t:'Fourth leader'},
 all:{c:'KeyE',t:'All leaders'},up:{c:'KeyR',x:['KeyU'],t:'Next upgrade'},train:{c:'KeyT',t:'Train troops'},build:{c:'KeyB',t:'Build'},gear:{c:'KeyV',t:'Forge gear'},perks:{c:'KeyG',t:'Pick perks'},
 city:{c:'KeyC',t:'City and map'},home:{c:'KeyX',x:['KeyH'],t:'Go to your city'},speed:{c:'KeyF',t:'Game speed'},pause:{c:'Space',t:'Pause'},
 north:{c:'KeyW',x:['ArrowUp'],t:'Move up'},west:{c:'KeyA',x:['ArrowLeft'],t:'Move left'},south:{c:'KeyS',x:['ArrowDown'],t:'Move down'},east:{c:'KeyD',x:['ArrowRight'],t:'Move right'},
 zin:{c:'Equal',x:['NumpadAdd'],t:'Zoom in'},zout:{c:'Minus',x:['NumpadSubtract'],t:'Zoom out'}};
export const PAN={north:[0,-1],south:[0,1],west:[-1,0],east:[1,0],zin:0,zout:0}; // held down, they move the camera
const codeOf=k=>opt.keys[k]||KEYS[k].c;
export let JOB={}; // what each key does right now, by its code
function bindKeys(){
  const o=opt.keys&&typeof opt.keys==='object'?opt.keys:{};opt.keys={};for(const k in KEYS)if(typeof o[k]==='string'&&canBind(o[k])&&o[k]!==KEYS[k].c)opt.keys[k]=o[k];
  if(new Set(Object.keys(KEYS).map(codeOf)).size<Object.keys(KEYS).length)opt.keys={}; // no key has two jobs: settings like that are broken
  JOB={};for(const k in KEYS)JOB[codeOf(k)]=k;
  for(const k in KEYS){for(const c of KEYS[k].x||[])JOB[c]=JOB[c]||k}
}
// Esc, Enter, Tab, the arrows and the F keys always do the same.
const canBind=c=>!!c&&!/^(Escape|Enter|NumpadEnter|Tab|Arrow.*|F\d+|(Shift|Control|Alt|Meta|OS).*|CapsLock|ContextMenu|Unidentified)$/.test(c);
// Gives an action a key. Whoever had that key gets the old one, so nothing is ever left without.
function setKey(k,c){const other=Object.keys(KEYS).find(q=>q!==k&&codeOf(q)===c),old=codeOf(k);opt.keys[k]=c;if(other)opt.keys[other]=old;bindKeys();saveOpt();putHudWas({});return other}
const KEYN={Space:'Space',Equal:'+',Minus:'−',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Backslash:'\\',Backquote:'`',NumpadAdd:'Num +',NumpadSubtract:'Num −',NumpadMultiply:'Num *',NumpadDivide:'Num /',NumpadDecimal:'Num .',Delete:'Del',PageUp:'PgUp',PageDown:'PgDn'};
const keyName=c=>KEYN[c]||c.replace(/^(Digit|Key)/,''),keyOf=k=>keyName(codeOf(k)),esc=t=>t.replace(/</g,'&lt;');
bindKeys();
// The small key on a button, on the computer layout only. 'pick': the number of a choice in a panel, i from 0, or 's0' with Shift.
export function hint(k,i=0){return PCM?`<kbd>${k==='pick'?String(i).startsWith('s')?'⇧'+(+i.slice(1)+1):i+1:esc(keyOf(k))}</kbd>`:''}
const keyRows=()=>[[['go'],'The yellow button: send, upgrade, continue. Enter too'],[['lead1','lead2','lead3','lead4'],'Your leaders. Shift adds one'],[['all'],'Everyone, like the All card'],[['perks'],'Pick waiting perks'],[['up'],'Next building to upgrade'],[['build'],'Build something new'],[['train'],'Train troops'],['1 to 9','Choose in an open list. Shift trains as many as fit'],[['gear'],'Forge and upgrade gear'],[['city'],'City and map'],[['home'],'Back to your city on the map'],[['speed'],'Game speed'],[['pause'],'Pause and resume'],[['north','west','south','east'],'Move around. Arrows work too'],[['zin','zout'],'Zoom, or use the wheel'],['Esc','Close, go back, pause'],...(desk?[['F11','Full screen on and off']]:[])].map(([k,t])=>[typeof k==='string'?k:k.map(keyOf).map(esc).join(' '),t+'.']);
export let binding=null,bindSay=''; // the action waiting for a key on the Controls page, and what happened last
function ctrlPage(){
  return`<div class="r"><h2>Controls</h2><button data-m="unbind" style="flex:none" ${Object.keys(opt.keys).length?'':'disabled'}>Reset all</button><button data-m="settings" style="flex:none">Back</button></div><p class="ver">${bindSay||'Click an action, then press the key you want for it. Enter, Esc, the arrows and 1 to 9 in lists always work.'}</p><div class="ctrl">${Object.keys(KEYS).map(k=>`<button data-m="bind" data-v="${k}" class="${binding===k?'on':''}"><span>${KEYS[k].t}</span><kbd>${binding===k?'Press a key':esc(keyOf(k))}</kbd></button>`).join('')}</div>`;
}
export function bindTo(c){
  const k=binding;if(c==='Escape'){binding=null;bindSay='';return menu('ctrl')}
  if(!canBind(c)){if(!/^(Shift|Control|Alt|Meta|OS)/.test(c)){bindSay='That key always does the same. Choose another one.';menu('ctrl')}return}
  binding=null;const o=setKey(k,c);bindSay=`${KEYS[k].t} is now ${esc(keyOf(k))}.${o?` ${KEYS[o].t} moved to ${esc(keyOf(o))}.`:''}`;menu('ctrl');
}
const MOUSE=['Orders',[['k','Click a leader, then right-click a target to send them. Hold Shift to pick several. If the fight looks lost, you are asked first.'],['x','Or click a target. They take just enough troops to win safely. Full in the panel, or Shift and a right-click, sends all they can lead.'],['m','Point at anything to see what it is and how a fight there would go. Right-click the ground to move an army, or your city to call it home.'],['h','The builders and the Barracks on the left work from the map too.']]];
// The page about winning starts with how this isle is won, not the first one.
const winCard=()=>playing?[['k',`${isleName(G.tw)}: ${winBy(G.tw)[0].toLowerCase()+winBy(G.tw).slice(1)}${G.tw.some(k=>TW[k].win.includes('Crown Keep for'))?' once its gates open':''}.`],...HOW[5][1].slice(1)]:HOW[5][1];
const how=()=>[...(PCM?[MOUSE,...HOW.slice(1,5)]:HOW.slice(0,5)),['Winning',winCard()],...(keys?[['Keys',keyRows()]]:[])];
let howAt=0;
// The two pages before an island: a Governor, then four leaders. to: what happens after, 'new', 'sail', 'retry' or 'now' (a save from before 0.14.0).
export let team=null,dest=null; // dest: where to sail, {tw, diff}
export const wonHere=()=>{const one=G.tw.length===1,t=[...new Set([...(G.troph||[]),...(one?G.tw:[])])];return{troph:t,stars:(G.stars||0)+(one?0:1)}};
export const choices=()=>{const left=Object.keys(TW).filter(k=>k!=='home'&&k!=='final'&&!wonHere().troph.includes(k)).map(k=>[k]);return left.length?left:wonHere().troph.includes('final')?PAIRS:[['final'],...PAIRS]};
export function pickDest(){const c=choices();dest={tw:c.find(x=>x.join()!==G.tw.join())||c[0],diff:G.diff};menu('dest')}
function destPage(){
  const c=choices();
  const same=dest.diff===G.diff?'like':(dest.diff>G.diff?'harder':'easier')+' than',tier=`<b>${DIFF[dest.diff].n}, ${same} isle ${G.isl}:</b> ${diffText(dest.diff,G.isl+1,dest.tw,!PCM)}`; // a phone has no room for it below
  return`<div class="bar3"><div><h2>Where next? Isle ${G.isl+1}</h2><p class="${PCM?'':'tier'}">${!PCM?tier:c===PAIRS?'Every isle is yours. Sail on for as long as you like, two kinds at a time.':c[0][0]==='final'?'You have won every kind. The High King waits on the last isle, or make yourself stronger on two kinds at once first.':`Every isle plays differently, and winning leaves you something for good. Win ${c.length>1?`these ${c.length}`:'this one'} to reach the last isle.`}</p></div><button data-m="over">Back</button><button class="go" data-m="destgo">Next</button></div>
  <div class="team ${c.length>4?'five':''}" style="grid-template-columns:repeat(${Math.max(2,c.length)},1fr)">${c.map((t,i)=>{const on=dest.tw.join()===t.join();return`<button data-m="isle" data-v="${i}" class="isle ${on?'on':''}" aria-pressed="${on}"><span>${isleName(t)}${t.map(k=>t.length>1?`<small>${PAIR[k]}.</small>`:(!PCM&&k==='final'?['Your three greatest rivals serve the High King. He wakes once their cities have fallen']:TW[k].rule).map(x=>`<small>${x}.</small>`).join('')).join('')}<small><em>Win:</em> ${winBy(t)}.</small><small><em>Reward:</em> ${t.length>1?'armies hit 3% harder':`${TW[t[0]].gift}, ${TW[t[0]].what}`}.</small></span></button>`}).join('')}</div>
  <div class="seg">${DIFF.map((x,i)=>`<button data-m="ddiff" data-v="${i}" class="${i===dest.diff?'on':''}">${x.n}</button>`).join('')}</div>${PCM?`<p class="ver tier">${tier} The reward is the same on every difficulty.</p>`:''}`;
}
export function pickTeam(to){
  const c=to==='new'?opt.crew:{gov:me().gov.k,heroes:me().heroes.map(h=>h.k)},fit=c&&GV[c.gov]&&Array.isArray(c.heroes)&&c.heroes.length===4&&c.heroes.every(k=>LK.includes(k));
  team={to,was:to==='new'?null:{gov:me().gov,heroes:me().heroes,bench:G.bench},...(fit?{gov:c.gov,heroes:[...c.heroes]}:{gov:CREW.gov,heroes:[...CREW.heroes]})};menu('gov');
}
function teamPage(k){
  const t=team,on=k==='gov'?[t.gov]:t.heroes,n=t.heroes.length,isl=t.to==='sail'?G.isl+1:t.to==='new'?1:G.isl,next=hire(t.was,t.gov,n===4?t.heroes:t.was?t.was.heroes.map(h=>h.k):CREW.heroes),g=next.gov;
  const card=(k,m,txt)=>`<button data-m="${m}" data-v="${k}" class="${on.includes(k)?'on':''}" aria-pressed="${on.includes(k)}"><span>${face(k)}</span><span>${HR[k].n} <em>${HR[k].role}</em>${txt}</span></button>`;
  const back=k==='lead'||t.to!=='now'?'<button data-m="teamback">Back</button>':'';
  if(k==='gov')return`<div class="bar3"><div><h2>Choose your Governor for isle ${isl}</h2><p>${t.to==='now'?'New: one Governor and four leaders for each isle. Everyone is back home.':'They run your city from the first minute and never leave it.'}</p></div>${back}<button class="go" data-m="teamlead">Next</button></div><div class="team" style="grid-template-columns:repeat(3,1fr)">${GK.map(k=>card(k,'tgov',govLines({...g,k}).map((x,i)=>`<small ${i===2?'style="color:var(--mute)"':''}>${i===2?'Attacked: '+x[1][0].toLowerCase()+x[1].slice(1):x[1]}</small>`).join(''))).join('')}</div>`;
  const go={new:'Start',sail:'Set sail',retry:'Try again',now:'Continue'}[t.to];
  return`<div class="bar3"><div><h2>Choose four leaders: ${n} of 4</h2><p>${n<4?`Pick ${4-n} more.`:t.was?'Tap one to swap them out. Newcomers take over their level, perks, skill and gear.':'Tap one to swap them out.'}</p></div>${back}<button class="go" data-m="teamgo" ${n===4?'':'disabled'}>${go}</button></div><div class="team" style="grid-template-columns:repeat(4,1fr)">${LK.map(k=>card(k,'tlead',`<small>${HR[k].out}</small><small style="color:var(--mute)">${HR[k].war}</small>`)).join('')}</div>`;
}
function teamGo(){
  const t=team;if(t.heroes.length!==4)return;if(t.to==='new'){const r=setAside();if(r.why)return noRoom(r.why,teamGo,'lead')}opt.crew={gov:t.gov,heroes:[...t.heroes]};saveOpt();const c=hire(t.was,t.gov,t.heroes);team=null;
  if(t.to==='now'){const l=me();l.gov=c.gov;l.heroes=c.heroes;G.bench=c.bench;delete G.choose;return begin()}
  const pack=()=>({mat:Object.fromEntries(Object.entries(me().mat).map(([k,v])=>[k,Math.min(CARRY,v)])),bag:[...me().bag].sort((a,b)=>b.t-a.t).slice(0,BAGS)});
  if(t.to==='new')newGame(opt.diff,1,c);
  if(t.to==='sail')newGame(dest.diff,G.isl+1,c,pack(),history(),{tw:dest.tw,...wonHere()});
  if(t.to==='retry')newGame(G.diff,G.isl,c,pack(),G.past,G);
  begin();
}
// Settings. The phone has only the volumes: the rest is for a mouse, keys and a window. A slider changes things while it moves and saves when it is let go.
const SET={mus:['Music',0,100,5],snd:['Sounds',0,100,5],cam:['Camera speed',50,200,10]};
const setAt=k=>Math.round(100*(k==='cam'?opt.cam:opt[k]?opt[k+'V']:0)),setTxt=k=>setAt(k)?setAt(k)+'%':'Off';
const isFull=()=>desk?native.isFull():!!document.fullscreenElement||matchMedia('(display-mode:fullscreen)').matches;
function settingsPage(){
  const line=k=>`<label class="set"><span>${SET[k][0]}</span><input type="range" data-set="${k}" min="${SET[k][1]}" max="${SET[k][2]}" step="${SET[k][3]}" value="${setAt(k)}" aria-valuetext="${setTxt(k)}"><b>${setTxt(k)}</b></label>`;
  const pick=(name,m,a,on)=>`<div class="set" role="group" aria-label="${name}"><span>${name}</span><div class="seg" style="grid-template-columns:repeat(${a.length},1fr)">${a.map((x,i)=>`<button data-m="${m}" data-v="${i}" class="${i===on?'on':''}" aria-pressed="${i===on}">${x}</button>`).join('')}</div></div>`;
  return`<div class="r"><h2>Settings</h2><button data-m="${playing?'pause':'main'}" style="flex:none">Back</button></div>${line('mus')}${line('snd')}${pick('Perks','perks',['I pick','Pick for me'],+!!opt.perks)}${keys?'<button data-m="ctrl">Controls: see and change keys</button>':''}${PCM?`${line('cam')}${pick('Interface size','size',SIZES.map(x=>x[0]),SIZES[opt.size]?opt.size:1)}${pick('Screen','screen',['Window','Full screen'],+isFull())}<p class="ver">Camera speed is for the wheel, the keys and gliding to a place.</p>`:''}`;
}
$('mbox').addEventListener('input',e=>{const k=e.target.dataset.set;if(!k)return;const v=+e.target.value/100;
  if(k==='cam')opt.cam=v;else{opt[k]=v>0;if(v)opt[k+'V']=v}e.target.nextElementSibling.textContent=setTxt(k);e.target.setAttribute('aria-valuetext',setTxt(k))});
$('mbox').addEventListener('change',e=>{const k=e.target.dataset.set;if(!k)return;saveOpt();audio();if(k==='snd')sfx('coin',true)});
// The browser's own sliders do not follow a finger while the game is turned, so move them here: the settings and the troops in the send panel.
let slide=null;
const isSlide=e=>turned()&&e.target.matches&&e.target.matches('input[type=range]:not(:disabled)');
function slideTo(e){
  const s=slide.el,r=s.getBoundingClientRect(),was=s.value;s.value=+s.min+clamp((e.clientY-r.top-8)/(r.height-16),0,1)*(s.max-s.min); // 8: half the knob
  if(s.value!==was)s.dispatchEvent(new Event('input',{bubbles:true}));
}
addEventListener('touchstart',e=>{if(isSlide(e)&&e.cancelable)e.preventDefault()},{passive:false});
addEventListener('pointerdown',e=>{if(slide||e.pointerType==='mouse'||!isSlide(e))return;slide={el:e.target,id:e.pointerId,was:e.target.value};slideTo(e)});
addEventListener('pointermove',e=>{if(slide&&e.pointerId===slide.id)slideTo(e)});
for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(!slide||e.pointerId!==slide.id)return;const s=slide;slide=null;if(s.el.value!==s.was)s.el.dispatchEvent(new Event('change',{bubbles:true}))});
// Full screen can also change from outside: F11, Esc or Alt+Enter.
const reSet=()=>{if(!$('menu').hidden&&$('mbox').dataset.k==='settings')menu('settings')};
if(desk)native.onFull(reSet);document.addEventListener('fullscreenchange',reSet);matchMedia('(display-mode:fullscreen)').addEventListener('change',reSet);
export function menu(k){
  putPaused(true);letGo();closeSheet();save();$('menu').hidden=false;$('menu').classList.toggle('wide',k==='gov'||k==='lead'||k==='dest'||k==='saves');$('menu').classList.toggle('list',k==='saves');$('app').classList.toggle('idle',k==='main'||!playing);const box=$('mbox'),d=opt.diff;
  const seg=`<div class="seg">${DIFF.map((x,i)=>`<button data-m="diff" data-v="${i}" class="${i===d?'on':''}">${x.n}</button>`).join('')}</div><p class="ver">${diffText(d)}</p>`;
  if(k==='main'){putPlaying(false);box.innerHTML=`<h1>Rival Isles</h1><p>${opt.crowned>=0?`Ruler of every isle, on ${DIFF[opt.crowned].n}`:'New isles. New rivals. One crown.'}</p>${unread.includes(KEY)?'<p>Another program is using your save file, so it can’t be opened yet. Your game is safe.</p><button class="go" data-m="again">Try again</button>':contBtn()+(hasSave()||list().length?'<div class="r"><button data-m="new">New game</button><button data-m="saves">Load game</button></div>':'<button class="go" data-m="new">New game</button>')}<div class="r"><button data-m="help">How to play</button>${unread.includes(KEY)?'':'<button data-m="codes">Save codes</button>'}<button data-m="settings">Settings</button></div>${desk||PCM?`<div class="r"><button data-m="full">Full screen</button>${desk?'<button data-m="quit">Quit</button>':''}</div>`:''}<p class="ver">Version ${VERSION}</p>`}
  if(k==='new')box.innerHTML=`<div class="r"><h2>New game</h2><button data-m="main" style="flex:none">Back</button></div>${seg}${hasSave()?'<p class="ver">Your current game is kept. You find it under Load game.</p>':''}<button class="go" data-m="start">Start</button>`;
  if(k==='pause')box.innerHTML=`<h2>Paused</h2><p>${failing?'<b style="color:var(--bad)">Your game is not being saved:</b> '+(lost==='file'?'the save file can’t be written. The game keeps trying.':'this device has no room. Delete a game under Load game.'):prac()?'Practice isle. Your own game is safe.':`Isle ${G.isl}, ${isleName(G.tw)}. ${clock(G.t)} played, ${dif().n}.`}</p>${prac()||G.isl<2?'':`<p class="ver">${G.tw.map(k=>TW[k].rule[1]||TW[k].rule[0]).join('. ')}.${G.troph.length&&G.tw.length<2?` Won so far: ${G.troph.map(k=>TW[k].gift).join(', ')}${G.stars?`, armies hit ${3*G.stars}% harder`:''}.`:''}</p>`}<button class="go" data-m="resume">Resume</button>${prac()?'':`<div class="r"><button data-m="keep" ${isKept()?'disabled>Saved':'>Save game'}</button><button data-m="saves">Load game</button><button data-m="codes">Save codes</button></div>`}<div class="r"><button data-m="settings">Settings</button>${desk||PCM?'<button data-m="full">Full screen</button>':''}<button data-m="help">How to play</button></div><div class="r">${G.free?`<button data-m="sail">Sail to isle ${G.isl+1}</button>`:''}<button data-m="main">${prac()?'Leave the tour':failing?'Leave without saving':'Main menu'}</button><button data-m="quit">${prac()||failing?'Quit':'Save and quit'}</button></div>`;
  if(k==='unsaved')box.innerHTML=`<h2>Quit without saving?</h2><p>${lost==='file'?'The save file can’t be written':'This device has no room'}, so what you did since the last save would be lost.</p><button class="go" data-m="pause">Keep playing</button><button data-m="quit" data-v="1">Quit without saving</button>`;
  if(k==='bye')box.innerHTML=`<h2>${failing?'You can leave now':'Your game is saved'}</h2><p>${keys?'You can close this window now.':'Swipe up from the bottom of the screen to close Rival Isles.'}</p><button class="go" data-m="${playing?'pause':'main'}">Back to the game</button>`;
  if(k!=='ctrl'){binding=null;bindSay=''}if(k==='ctrl')box.innerHTML=ctrlPage();
  if(k==='settings')box.innerHTML=settingsPage();
  if(k==='saves'){const was=box.dataset.k===k&&box.querySelector('.saves'),y=was?was.scrollTop:0;box.innerHTML=savesPage();box.querySelector('.saves').scrollTop=y}
  if(k==='codes'){box.innerHTML=`<h2>Save codes</h2><p class="ver" id="xMsg">Copy a code to back up your kingdom, move it, or share it to talk about balance. To load one, paste it here.</p><textarea id="xCode" aria-label="Save code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste a save code"></textarea><div class="r"><button class="go" data-m="copy" ${playing||hasSave()?'':'disabled'}>Copy my code</button><button data-m="paste">Load pasted code</button></div>${replaced()?'<button data-m="undo">Bring back the game I replaced</button>':''}<button data-m="${playing?'pause':'main'}">Back</button>`;
    putMyCode('');const src=playing?JSON.stringify(G):rawSave();if(src)encode(withPerf(src)).then(c=>putMyCode(c))}
  if(k==='help')box.innerHTML=`<div class="r"><h2>How to play</h2>${G.tour&&playing?'':'<button data-m="tour" style="flex:none;background:var(--acc);color:#2b2100;border-color:var(--acc)">Take the tour</button>'}<button data-m="${playing?'pause':'main'}" style="flex:none">Back</button></div><div class="seg" style="grid-template-columns:repeat(${how().length},1fr)">${how().map((x,i)=>`<button data-m="how" data-v="${i}" class="${i===howAt?'on':''}">${x[0]}</button>`).join('')}</div><div class="how${how()[howAt][0]==='Keys'?' keys':''}">${how()[howAt][1].map(x=>`<div>${how()[howAt][0]==='Keys'?`<kbd>${x[0]}</kbd>`:ico(x[0])}<span>${x[1]}</span></div>`).join('')}</div>${how()[howAt][0]==='Keys'?'<button data-m="ctrl">Change keys</button>':hasSave()&&!(G.tour&&playing)?'<p class="ver">The tour uses a practice isle. Your game is kept as it is.</p>':''}`;
  if(k==='dest')box.innerHTML=destPage();
  if(k==='gov'||k==='lead')box.innerHTML=teamPage(k);
  if(k==='over'&&isFinal()&&G.over.win&&!G.over.done){box.innerHTML=`<h1 class="fin">Every isle is yours</h1><div class="crew">${crewOf(me()).map(h=>face(h.k)).join('')}</div><p>The High King has fallen after ${clock(G.t)}, on ${dif().n}. ${G.isl-1} isles lie behind you, and nobody is left to challenge you.</p>${(G.troph||[]).includes('final')?'':`<p><b style="color:var(--acc)">You won the ${TW.final.gift}:</b> ${TW.final.what}, for good.</p>`}<button class="go" data-m="sail">Sail on, for as long as you like</button><button data-m="stay">Stay ${STAY/60} more minutes<small>With the crown, all your troops hit 25% harder</small></button><button data-m="main">Main menu</button>`;saveOver()}
  else if(k==='over'){box.innerHTML=`<h1>${G.over.win?'Victory':'Defeat'}</h1><p>${G.over.why} The match took ${clock(G.t)}. Battles won: ${G.st.wins}. Camps beaten: ${G.st.camps}.</p>${G.over.win||G.free?`<p>${G.tw.length>1?'Your armies now hit 3% harder.':(G.troph||[]).includes(G.tw[0])?'':`<b style="color:var(--acc)">You won the ${TW[G.tw[0]].gift}:</b> ${TW[G.tw[0]].what}, for good.`} Heroes keep everything, ships hold ${CARRY} of each material. Next, stronger rivals${lvCap(G.isl+1)>lvCap()?`, level ${lvCap(G.isl+1)} heroes`:''}${tierCap(G.isl+1)>tierCap()?` and ${TIER[tierCap(G.isl+1)][0]} gear`:''}.</p><button class="go" data-m="sail">Sail to isle ${G.isl+1}</button>${G.over.win&&!G.over.done?`<button data-m="stay">Stay ${STAY/60} more minutes<small>With the crown, all your troops hit 25% harder</small></button>`:''}`:`<button class="go" data-m="retry">Try isle ${G.isl} again</button>`}<button data-m="main">Main menu</button>`;saveOver()}
  if(PCM)box.innerHTML=words(box.innerHTML);box.dataset.k=k;tipDraw();
}
$('mbox').addEventListener('click',e=>{
  const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m,box0=$('mbox').dataset.k;sfx('tap');
  if(m==='diff'){opt.diff=+b.dataset.v;saveOpt();const k=$('mbox').dataset.k;menu(k)}
  if(m==='new')menu('new');
  if(m==='start'){if(opt.toured)pickTeam('new');else firstTour()}
  if(m==='sail')pickDest();if(m==='retry'||m==='destgo')pickTeam(m==='retry'?m:'sail');
  if(m==='isle'){dest.tw=choices()[+b.dataset.v];menu('dest')}if(m==='ddiff'){dest.diff=+b.dataset.v;menu('dest')}if(m==='over')menu(G.over?'over':'pause');
  if(m==='tgov'){team.gov=b.dataset.v;menu('gov')}
  if(m==='tlead'){const v=b.dataset.v,h=team.heroes;if(h.includes(v))team.heroes=h.filter(k=>k!==v);else if(h.length<4)h.push(v);menu('lead')}
  if(m==='teamlead')menu('lead');if(m==='teamgo')teamGo();
  if(m==='teamback')menu(box0==='lead'?'gov':team.to==='sail'?'dest':team.to==='new'?'new':G.over?'over':'pause');
  if(m==='again')location.reload();if(m==='tour')startTour(hasSave()||unread.includes(KEY));if(m==='how'){howAt=+b.dataset.v;menu('help')}
  if(m==='stay'){G.won={t:G.t,why:G.over.why,lv:crewOf(me()).map(h=>h.lv)};G.over=null;G.free=1;G.leave=G.t+STAY;begin();toast('You wear the crown: all your troops hit 25% harder until your ships sail')}
  if(m==='codes')menu('codes');
  if(m==='full')fullScreen();if(m==='quit')quitGame(!!b.dataset.v);
  if(m==='copy')copyCode();
  if(m==='paste')pasteCode();
  if(m==='undo'){const e=replaced();if(e)loadGame(e.k,'codes')}
  if(m==='cont'){if(load()){begin();if(G.over)menu('over')}else{broken.add(rawSave());menu('main')}}
  if(m==='saves')openSaves(playing?'pause':'main');if(m==='savesback'){const k=sv.back;putSv(null);menu(k)}
  if(m==='keep')keepGame();
  if(b.closest('.sv')){const k=b.dataset.v;if(e.detail&&performance.now()-sv.t<350)return; // the rows just moved under the finger
    if(m==='load')loadGame(k,sv.back);if(m==='del'||m==='delno'){sv.ask=m==='del'?k:null;sv.t=performance.now();menu('saves');if(!e.detail)$('mbox').querySelector(`[data-m=${m==='del'?'delno':'del'}][data-v="${k}"]`).focus()}if(m==='delyes')delGame(k,!e.detail)}
  if(m==='resume'){putPaused(false);$('menu').hidden=true}
  if(m==='settings')menu(m);if(m==='screen'&&+b.dataset.v!==+isFull())fullScreen();
  if(m==='size'){opt.size=+b.dataset.v;saveOpt();resize();menu('settings');if(!e.detail)$('mbox').querySelector(`[data-m=size][data-v="${opt.size}"]`).focus()}
  if(m==='ctrl'||m==='bind'){binding=m==='bind'?b.dataset.v:null;bindSay='';menu('ctrl')}if(m==='unbind'){opt.keys={};bindKeys();saveOpt();putHudWas({});bindSay='Every key is back to how it was.';menu('ctrl')}
  if(m==='perks'){opt.perks=+b.dataset.v;saveOpt();if(opt.perks&&playing)perkAll(waiting());menu('settings')}
  if(m==='help'||m==='pause')menu(m);
  if(m==='main'){save();const done=G.over;putPlaying(false);if(done)newGame(1);menu('main');paintLand()}
});
// The Windows and Android apps close. A page may only close itself if the browser agrees, and an iPhone never does: the game is saved, and 'bye' says how to close it.
function quitGame(sure){
  save();if(playing&&!prac()&&failing&&!sure)return menu('unsaved');
  if(native&&native.quit)return native.quit();
  menu('bye');if(!keys)return;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});window.close();
}
// In a browser too. Esc belongs to the game there where the browser allows it; holding it still leaves full screen.
async function fullScreen(){
  if(desk)return native.full();
  try{if(document.fullscreenElement)return await document.exitFullscreen();await document.documentElement.requestFullscreen();if(navigator.keyboard&&navigator.keyboard.lock)await navigator.keyboard.lock(['Escape'])}catch(e){}
}
