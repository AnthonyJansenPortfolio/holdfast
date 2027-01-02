// Saving, old saves, save codes and the list of saved games.
import {$,KEY,OPT,VERSION,clock,fmt} from '../core/base.js';
import {G,SCHEMA,opt,playing,prac,putG} from '../core/state.js';
import {BAND,CROWN_AT,DIFF,FOOT,GOALS,K,PG,SHIELD,STAY,TK,isleName,nameRivals,perk,perkPts} from '../core/data.js';
import {addLands,tally} from '../core/crew.js';
import {gain,post,siteCap} from '../core/rules.js';
import {begin} from './keys.js';
import {drop,keep,native,unread} from './device.js';
import {AC} from './sound.js';
import {paused,toast} from './panels.js';
import {startTour} from './tour.js';
import {menu} from './menus.js';
import {checkUpdate} from '../main.js';

// ---------- Save ----------
export const saveOpt=()=>{try{keep(OPT,JSON.stringify(opt))}catch(e){}};
export const rawSave=()=>{try{return localStorage.getItem(KEY)}catch(e){return null}},putSave=j=>{try{const ok=keep(KEY,j);lost=ok?'':'file';return ok}catch(e){lost='room';return false}};
export let lost=''; // why the last write failed: no 'room' in the page's storage, or the app could not write its 'file'
export let failing=false; // the last save did not work. Said once, and in the pause menu for as long as it lasts
export function save(){if(!playing||!G||prac())return;const ok=putSave(JSON.stringify(G)),told=failing;failing=!ok;if(!ok&&!told)toast(`Your game can’t be saved: ${lost==='file'?'the save file can’t be written':'no room on this device'}`,null,true)}
export const saveOver=()=>putSave(JSON.stringify(G)); // keeps the heroes for the next island
export const hasSave=()=>!!rawSave();
function shape(g){
  if(!g||typeof g!=='object'||!(g.v>=1)||!Array.isArray(g.lords)||g.lords.length!==4||!Array.isArray(g.sites)||!Array.isArray(g.armies)||!Array.isArray(g.nodes))throw Error('This is not a Rival Isles save.');
  if(g.v>SCHEMA)throw Error('This save is from a newer version. Update the game first.');
}
export function migrate(g){
  shape(g);delete g.perf; // a code brings its performance log along, see ui/perf.js
  if(g.v===1){ // 0.1 to 0.3: one of each building, no gear
    const OLD=['wood','load','up','train','camp','keep3','vil','win','keep5','end'],spots=['farm','mill','barracks','quarry','store','smithy'];
    for(const l of g.lords){
      l.bl=spots.map((k,p)=>({k,l:l.b[k],p})).concat([{k:'keep',l:l.b.keep,p:-1},{k:'walls',l:l.b.walls,p:-2}]);
      l.q=l.bq?[{p:l.bl.find(x=>x.k===l.bq.k).p,t:l.bq.t,tot:l.bq.tot}]:[];delete l.bq;
      l.mat={iron:0,hide:0,gem:0};l.bag=[];l.land={};for(const h of l.heroes){h.g={};h.sr=0;h.p=h.p||{}}
    }
    putG(g);for(const l of g.lords)tally(l);addLands();
    g.crownAt=2400;g.goal=Math.max(0,GOALS.findIndex(x=>x[0]===OLD[g.goal]));if(OLD[g.goal]==='end')g.goal=GOALS.length-1;
    g.meta={born:'0.3 or earlier',vers:[],real:0,spd:[0,0,0,0]};g.log=[];g.logT=g.t;g.logI=120;g.ev=[];g.v=2;
  }
  if(g.v===2){if(g.diff===2)g.diff=3;g.v=3} // 0.4 and 0.5: three tiers, Hard was number 2
  if(g.v===3){g.past=[];g.raidT=0;g.st.raids=0;if(g.free)g.leave=g.t+STAY;g.v=4} // 0.9.0: raiders, and a time limit after winning
  if(g.v===4){ // 0.12.0: trebuchets, two more heroes, governors, and small militias at sites instead of big free garrisons
    for(const l of g.lords){l.tr.t=0;l.back=[];l.gov=null;const top=Math.max(...l.heroes.map(h=>h.lv));
      for(const k of ['deme','arch'])if(!l.heroes.some(h=>h.k===k)){const lv=l.id?top:Math.max(1,Math.floor(top/2));l.heroes.push({k,lv,xp:0,p:l.id&&lv>2?{dmg:Math.floor(lv/3)}:{},g:{},sr:0,out:0})}}
    for(const s of g.sites)if(s.k==='vil'&&s.o>=0){s.cap=siteCap(s,g.lords[s.o]);const n=s.u.i+s.u.a+s.u.c,f=n>s.cap?s.cap/n:1;for(const t of FOOT)s.u[t]*=f}
    g.v=5;
  }
  if(g.v===5){ // 0.14.0: one Governor and four leaders for each island. Everyone comes home first, and you choose again.
    g.bench=[];
    for(const l of g.lords){
      for(const a of g.armies)if(a.o===l.id){const s=a.st==='hold'&&a.tg.k==='site'&&g.sites.find(s=>s.id===a.tg.id&&s.o===l.id);if(s)post(a,s);
        for(const t of TK)l.tr[t]=(l.tr[t]||0)+Math.floor((a.u[t]||0)+(a.lost[t]||0)*K.wound);for(const r in a.load)gain(l,r,a.load[r])}
      const of=k=>l.heroes.find(h=>h.k===k),open=h=>h.got||l.b.keep>={tam:1,bram:1,wren:3,isol:5,deme:6,arch:7}[h.k],low=Math.min(...l.heroes.filter(open).map(h=>h.lv));
      for(const h of l.heroes){h.out=0;if(!open(h))h.lv=Math.max(h.lv,low);delete h.got}
      const tam=of('tam'),arch=of('arch'),deme=of('deme'),saca={...JSON.parse(JSON.stringify(tam)),k:'saca'},gov=l.gov==='arch'?arch:tam;
      l.bag.push(...Object.values(arch.g),...Object.values(deme.g));deme.g={};
      for(const h of [tam,arch]){h.g={};h.p={};if(l.id)for(let n=perkPts(h);n>0;n--){const q=Object.keys(PG)[n%5];h.p[q]=perk(h,q)+1}}
      if(!l.id)g.bench=[gov===tam?arch:tam,deme];l.heroes=[of('bram'),of('wren'),of('isol'),saca];l.gov=gov;delete l.govT;
    }
    g.armies=g.armies.filter(a=>a.o===BAND);if(!g.over)g.choose=1;g.v=6;
  }
  if(g.v===6){ // 0.15.0: kinds of islands. The ones before were all alike
    g.tw=['home'];g.troph=(g.past||[]).some(p=>p.won||/fallen|You held/.test(p.why||''))?['home']:[];g.stars=0;g.hostT=SHIELD;g.bandT=360;g.crown.sc=[0,0,0,0];g.crownAt=Math.min(g.crownAt,Math.max(CROWN_AT,g.t+300));g.v=7;
  }
  if(g.v===7){ // 0.21.0: no more Markets. Everything paid for one comes back, even above what the stores hold, and its plot is free again
    for(const l of g.lords){
      for(const x of l.bl.filter(x=>x.k==='market')){const q=l.q.some(q=>q.p===x.p);
        for(const [r,v] of [['w',110],['s',60]])for(let n=0;n<x.l+(q?1:0);n++)l.res[r]+=Math.round(v*(n?1.48**(n-1):1)/5)*5;
        l.q=l.q.filter(q=>q.p!==x.p)}
      l.bl=l.bl.filter(x=>x.k!=='market');tally(l);
    }
    g.v=8;
  }
  if(g.v===9)g.v=10; // 0.29.0: the High King's fight, which older versions would break on
  if(g.v===8)g.v=10; // 0.27.0: the last isle. Older versions don't know it, so they must not open such a save
  if(g.tour&&g.tour.prac)delete g.tour; // a code copied on the practice island becomes a normal game
  if(!g.meta.vers.includes(VERSION))g.meta.vers.push(VERSION);
  return g;
}
export function load(){
  const raw=rawSave(),old=G;if(!raw||unread.includes(KEY))return false; // unread: the page may have an older copy, which is not the one to play
  try{const g=JSON.parse(raw);if(g.v<SCHEMA)try{keep('holdfast.save.before-v'+SCHEMA,raw)}catch(e){}putG(migrate(g));nameRivals(G.isl,G.tw);return true}catch(e){putG(old);return false}
}
// ---------- Saved games ----------
// KEY is always the game being played. Every other game is an entry: holdfast.slot.1 and up, and PREV, where versions before 0.22.0 put
// the game a new one replaced. PREV is read, loaded and deleted like the rest, and never written again.
// An entry is {"at": when, "by": "you" or "game", "game": the save}. "you" is a save point and stays until it is deleted.
// "game" was set aside because another game took its place. Loading it takes it out of the list again, so going back and forth never adds entries.
const PREV='holdfast.save.prev',SPOT='holdfast.slot.',SLOTS=20,HEAD=/^\{"at":(\d+),"by":"(you|game)","game":/;
export const broken=new Set(); // saves that look fine but would not load
const peek=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
// Writes something that must not be lost: either it is in the page's storage and in the app's, or everything is as it was.
function putSafe(k,v){
  const was=peek(k);try{if(keep(k,v)){lost='';return true}lost='file'}catch(e){lost='room'}
  try{if(was===null)localStorage.removeItem(k);else localStorage.setItem(k,was)}catch(e){}return false;
}
function entry(k){const s=peek(k);if(s===null)return null;const h=HEAD.exec(s);return{k,at:h?+h[1]:0,by:h?h[2]:'game',raw:h?s.slice(h[0].length,-1):s}}
// Newest first. Reading and parsing 20 long games takes about a millisecond.
export function list(){let ks=[];try{ks=Object.keys(localStorage)}catch(e){}return ks.filter(k=>k===PREV||k.startsWith(SPOT)&&/^\d+$/.test(k.slice(SPOT.length))).map(entry).filter(e=>e).sort((a,b)=>b.at-a.at)}
// What a save is, without loading it: {name, text}, or {bad: why not}.
function saveInfo(raw){
  let g;try{g=JSON.parse(raw);if(broken.has(raw))throw 0;shape(g);const isl=+g.isl||1,t=+g.t||0;
    return{name:`Isle ${isl}, ${isleName(g.tw||['home'])}`,text:`${DIFF[g.v<3&&g.diff===2?3:g.diff].n}, ${clock(t)} played${g.over?g.over.win?', won':', lost':''}`,t,over:!!g.over,from:g.meta&&g.meta.from}}
  catch(e){return{bad:g&&g.v>SCHEMA?'From a newer version. Update the game first':'This save can’t be read'}}
}
// meta.from: the save point this game was last saved to or loaded from, {at, t}. Within 10 seconds of it nothing new is worth an entry.
function kept(raw){const a=saveInfo(raw),f=a.from;return list().find(e=>e.raw===raw||f&&!a.over&&e.by==='you'&&e.at===f.at&&a.t>=f.t&&a.t-f.t<10&&!saveInfo(e.raw).bad)}
export const isKept=()=>{const f=G.meta.from;return!!f&&f.t===G.t&&list().some(e=>e.at===f.at)};
// Adds an entry, {k, at}, or says {why} not: the list is 'full', or why nothing could be written (lost). going: an entry about to leave the list.
function addSlot(by,raw,going){
  const all=list();if(all.length-(going?1:0)>=SLOTS)return{why:'full'};
  let n=1,at=Date.now();while(peek(SPOT+n)!==null||unread.includes(SPOT+n))n++;while(all.some(e=>e.at===at))at++;
  if(!putSafe(SPOT+n,`{"at":${at},"by":"${by}","game":${raw}}`))return{why:lost};
  // The game being played needs room to grow, or it would stop being saved. Only tried out, not kept, so not through keep.
  let fits=true;try{localStorage.setItem('holdfast.room',' '.repeat(Math.max(1e5,raw.length*2)))}catch(e){fits=false}localStorage.removeItem('holdfast.room');
  if(!fits){drop(SPOT+n);return{why:'room'}}return{k:SPOT+n,at};
}
// Puts the game being played in the list before another takes its place, unless it is there already. Gives {k} if it added an entry, {why} if it could not.
export function setAside(going){const raw=playing&&!prac()?JSON.stringify(G):rawSave();return raw&&!kept(raw)?addSlot('game',raw,going):{}}
export const replaced=()=>list().find(e=>e.by==='game'&&!saveInfo(e.raw).bad);
// The one way another save becomes the game being played. False if the device would not store it, and then nothing has changed.
function takeOver(g,aside){
  if(!putSafe(KEY,JSON.stringify(g))){if(aside.k)drop(aside.k);return false}
  putG(g);nameRivals(G.isl,G.tw);begin();if(G.over)menu('over');return true;
}
export let sv=null; // the list on the screen. back: where Back goes, ask: the entry to delete, note: what is wrong, then: what to go on with after a delete, t: when the rows last moved
export function openSaves(back,note='',then=null){sv={back,note,then,ask:null,t:performance.now()};menu('saves')}
export function noRoom(why,then,back){
  if(why==='file')return openSaves(back,'The save file could not be written. Nothing has changed. Try again in a moment.');
  openSaves(back,why==='full'?`The list is full. Delete a game to make room${then?', then it goes on by itself':''}.`:list().length?'This device has no room for another save. Delete a game first.':'This device would not store the save. Nothing has changed.',then);
}
export function firstTour(){const r=setAside();if(r.why)return noRoom(r.why,firstTour,'new');startTour(false)}
export function keepGame(){
  const raw=JSON.stringify(G),e=kept(raw);let at=Date.now();
  if(e&&e.by==='you'){if(!putSafe(e.k,`{"at":${at},"by":"you","game":${raw}}`))return noRoom(lost,keepGame,'pause')}
  else{const r=addSlot('you',raw);if(r.why)return noRoom(r.why,keepGame,'pause');at=r.at}
  G.meta.from={at,t:G.t};menu('pause');
}
export function loadGame(k,back){
  const e=entry(k),old=G;let g;if(!e)return openSaves(back);
  try{g=JSON.parse(e.raw);const B='holdfast.save.before-v'+SCHEMA;if(g.v<SCHEMA&&peek(B)===null)try{keep(B,e.raw)}catch(x){}g=migrate(g)}catch(x){putG(old);broken.add(e.raw);return openSaves(back,'That save can’t be read. Nothing has changed.')}putG(old);
  const mine=e.by==='you',aside=setAside(!mine);if(aside.why)return noRoom(aside.why,()=>loadGame(k,back),back);
  if(mine)g.meta.from={at:e.at,t:g.t};
  if(!takeOver(g,aside))return noRoom(lost,()=>loadGame(k,back),back);
  if(!mine)drop(k);
}
export function delGame(k,byKey){
  const gone=drop(k),then=sv.then;sv.ask=null;sv.t=performance.now();if(gone&&then){sv.then=null;return then()}
  if(gone)sv.note='';else sv.note='That game could not be deleted.';menu('saves');if(byKey)($('mbox').querySelector('.sv button:not(:disabled)')||$('mbox').querySelector('[data-m=savesback]')).focus();
}
export const contBtn=()=>{const raw=rawSave();if(!raw)return'';const a=saveInfo(raw);return`<button class="go" data-m="cont" ${a.bad?'disabled':''}>Continue<small>${a.bad||`${a.name}. ${a.text}`}</small></button>`};
export function savesPage(){
  const all=list(),date=t=>new Date(t).toLocaleString('en',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'});
  const row=e=>{const a=saveInfo(e.raw),name=a.name||'Unreadable game',when=e.at?(e.by==='you'?'Saved ':'Set aside ')+date(e.at):'Set aside earlier',v=`data-v="${e.k}"`;
    return sv.ask===e.k?`<div class="sv ask"><div><b>Delete this game for good?</b><small>${name}. ${a.text||when}</small></div><button class="del" data-m="delyes" ${v}>Delete</button><button data-m="delno" ${v}>Keep it</button></div>`
     :`<div class="sv"><div><b>${name}</b><small>${a.bad||a.text}. ${when}</small></div><button data-m="load" ${v} ${a.bad?'disabled':''} aria-label="Load ${name}">Load</button><button data-m="del" ${v} aria-label="Delete ${name}">Delete</button></div>`};
  const say=all.length?`${all.length} of ${SLOTS}.${hasSave()?' Loading one puts the game you are playing in this list.':''}`:'';
  return`<div class="bar3"><div><h2>Load game</h2><p class="${sv.note?'warn':''}">${sv.note||say}</p></div><button data-m="savesback">Back</button></div><div class="saves">${all.map(row).join('')||'<p>No saved games yet. Save game in the pause menu puts one here, and so does starting a new game.</p>'}</div>`;
}
// Save codes: HOLD1, z (compressed) or p (plain), the game version, a checksum and the data, split by dots... see tools/decode.js.
const hash=b=>{let h=2166136261;for(const x of b)h=Math.imul(h^x,16777619)>>>0;return h.toString(36)};
async function squash(b,Kind){const r=new Response(new Blob([b]).stream().pipeThrough(new Kind('deflate-raw')));return new Uint8Array(await r.arrayBuffer())}
export async function encode(json){
  let b=new TextEncoder().encode(json),k='p';if(window.CompressionStream)try{b=await squash(b,CompressionStream);k='z'}catch(e){}
  let t='';for(let i=0;i<b.length;i+=8192)t+=String.fromCharCode(...b.subarray(i,i+8192));
  return`HOLD1-${k}-${VERSION}-${hash(b)}-${btoa(t).replace(/\+/g,'~').replace(/\//g,'_').replace(/=+$/,'')}-end`;
}
export async function decode(code){
  const m=/[Hh][Oo][Ll][Dd]1-([zp])-([\d.]+)-([0-9a-z]+)-([A-Za-z0-9~_]+)/.exec(code.replace(/\s+/g,''));if(!m)throw Error('That is not a Rival Isles save code.');
  let b;try{b=Uint8Array.from(atob(m[4].replace(/~/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}catch(e){throw Error('Part of the code is missing. Copy all of it.')}
  if(hash(b)!==m[3])throw Error('Part of the code is missing. Copy all of it.');
  if(m[1]==='z'){if(!window.DecompressionStream)throw Error('This browser is too old to read the code.');b=await squash(b,DecompressionStream)}
  return new TextDecoder().decode(b);
}
let myCode='';const say=t=>{if($('xMsg'))$('xMsg').textContent=t};
export async function copyCode(){
  if(!myCode)return say('Still preparing the code. Try again in a second.');
  try{await navigator.clipboard.writeText(myCode);say(`Copied, ${fmt(myCode.length)} characters. Paste it somewhere safe${native?'':', or to Claude'}.`)}
  catch(e){$('xCode').value=myCode;$('xCode').focus();$('xCode').select();say('Select all of the text and copy it.')}
}
export async function pasteCode(){
  try{const old=G,j=await decode($('xCode').value);let g;try{g=migrate(JSON.parse(j))}finally{putG(old)}
    const r=setAside();if(r.why)return say(r.why==='full'?'Your list of saved games is full. Delete one under Load game first.':r.why==='file'?'The save file could not be written. Nothing has changed. Try again in a moment.':'This device has no room for another save. Nothing has changed.');
    if(!takeOver(g,r))say('This device would not store the save. Nothing has changed.')}
  catch(e){say(e.message||'That code could not be read.')}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(AC)AC.suspend().catch(()=>{});if(playing&&!paused&&!G.over)menu('pause')}else{checkUpdate();if(AC)AC.resume().catch(()=>{})}});
addEventListener('pagehide',save);
// Other files can read these but not replace them, so they call these instead.
export const putSv=v=>sv=v,putMyCode=v=>myCode=v;
