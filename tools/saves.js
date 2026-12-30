// Checks save codes and the conversion of old saves.
// Usage: node tools/saves.js [old save JSON files...]
const path=require('path'),fs=require('fs'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);process.exitCode=1});await p.goto('file://'+path.resolve(__dirname,'../index.html'));
const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)process.exitCode=1};
for(const f of process.argv.slice(2)){const j=fs.readFileSync(f,'utf8'),o=JSON.parse(j);
 const r=await p.evaluate(async j=>{localStorage.setItem('holdfast.save.v1',j);if(!HF.load())return null;const G=HF.G,l=G.lords[0],a={v:G.v,t:G.t,keep:l.b.keep,barracks:l.b.barracks,res:l.res.f,lv:l.heroes[0].lv,sites:G.sites.filter(s=>s.b).length,kept:!!localStorage.getItem('holdfast.save.before-v'+G.v)};G.auto=1.5;for(let i=0;i<6000&&!G.over;i++)HF.step(.1);a.after=G.t;a.nan=JSON.stringify(G).includes('null,')&&!isFinite(l.res.f);return a},j);
 ok(path.basename(f)+' converts and plays on',r&&r.t===o.t&&r.keep===o.lords[0].b.keep&&r.barracks===o.lords[0].b.barracks&&r.res===o.lords[0].res.f&&r.lv===o.lords[0].heroes[0].lv&&r.sites===4&&r.kept&&!r.nan&&r.after>r.t)}
const c=await p.evaluate(async()=>{HF.newGame(1);HF.G.auto=1.5;for(let i=0;i<9000&&!HF.G.over;i++)HF.step(.1);const j=JSON.stringify(HF.G),code=await HF.encode(j),wrapped=code.replace(/(.{70})/g,'$1\n');const same=await HF.decode('My save: '+wrapped)===j&&await HF.decode(code.replace('HOLD1','hold1'))===j&&await HF.decode(code.replace('HOLD1','Hold1')+' thanks!')===j;let bad=0;for(const x of ['','hello',code.slice(0,-9),code.replace('HOLD1','HOLD9'),code.slice(0,200)+'A'+code.slice(201)])try{await HF.decode(x)}catch(e){bad++}
 let shapes=0;for(const x of [null,{},{v:1},{v:99,lords:[1,2,3,4],sites:[],armies:[],nodes:[]},{v:2,lords:[]}])try{HF.migrate(x)}catch(e){shapes++}return{same,bad,shapes,len:code.length,code}});
ok('a code survives line breaks and extra text',c.same);ok('damaged codes are refused',c.bad===5);ok('things that are not saves are refused',c.shapes===5);console.log('  code is',c.len,'characters after 15 minutes');
const tmp=path.join(require('os').tmpdir(),'holdfast-code-'+process.pid+'.txt');fs.writeFileSync(tmp,c.code);const out=require('child_process').execFileSync('node',[path.join(__dirname,'decode.js'),tmp]).toString();ok('decode.js reads the code',/Island 1 \(home\), Normal/.test(out));if(process.env.SHOW)console.log(out);
const root=path.join(__dirname,'..'),V=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/VERSION='([^']+)'/)[1];let live='';try{live=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8')).version}catch(e){}ok('version.json matches the game',live===V);
await saved(b,ok);await b.close()})();

// Saved games: the list, setting games aside, deleting, full storage and damage.
async function saved(b,ok){
const V1='holdfast.save.v1',PREV='holdfast.save.prev',url=await require('./serve.js')(),errs=[],w=t=>p.waitForTimeout(t);let p;
const fresh=async()=>{if(p)await p.context().close();p=await(await b.newContext({viewport:{width:874,height:402},isMobile:true,hasTouch:true})).newPage();p.setDefaultTimeout(4000);p.on('pageerror',e=>errs.push(e.message));await p.goto(url);await p.evaluate(()=>localStorage.setItem('holdfast.opt.v1','{"tiers":6,"toured":1,"diff":1}'));await p.reload()};
const ev=(f,a)=>p.evaluate(f,a),box=()=>p.innerText('#mbox'),tap=async m=>{await p.tap(`[data-m=${m}]`);await w(60)},keys=()=>ev(()=>Object.keys(localStorage).filter(k=>/slot|prev/.test(k)).sort()),raw=k=>ev(k=>localStorage.getItem(k),k);
const listIt=async()=>{await tap('saves');await w(400);return p.$$eval('.sv',r=>r.map(x=>x.innerText.replace(/\n+/g,' ')))};
const row=async(m,k)=>{await p.tap(`[data-m=${m}][data-v="${k}"]`);await w(400)},T=()=>ev(()=>Math.floor(HF.G.t));
// A game as 0.21.0 wrote it: no trace of the list in it.
const make=(isl,t,diff=1)=>ev(([isl,t,diff])=>{const old=HF.G;HF.newGame(diff,isl);const g=HF.G;HF.G=old;g.t=t;g.meta.vers=['0.21.0'];return JSON.stringify(g)},[isl,t,diff]);
const put=(k,v)=>ev(([k,v])=>localStorage.setItem(k,v),[k,v]),slot=(at,by,j)=>`{"at":${at},"by":"${by}","game":${j}}`;
const pause=async()=>{await p.tap('#bPause');await w(100)},start=async()=>{for(const m of ['new','start','teamlead','teamgo'])await tap(m);await w(200)};
const fill=left=>ev(left=>{localStorage.removeItem('fill');let s='',n=6e6;while(n>=1){try{localStorage.setItem('fill',s+'x'.repeat(n));s+='x'.repeat(n)}catch(e){n=Math.floor(n/2)}}localStorage.setItem('fill',s.slice(left))},left);

await fresh();ok('first start: no Continue and no Load game',!await p.isVisible('[data-m=cont]')&&!await p.isVisible('[data-m=saves]'));
// Updating from 0.21.0, with a game and the one it replaced.
const A=await make(3,5000,2),P=await make(2,1234,4);await put(V1,A);await put(PREV,P);await p.reload();
ok('0.21.0: Continue says which game it is',/Continue\s+Island 3, .*Tough, 1 h 23 min played/.test(await box()));
let l=await listIt();ok('0.21.0: the old spare is in the list',l.length===1&&/Island 2, .*Brutal, 20:34 played.*earlier/.test(l[0]));ok('looking changes nothing',await raw(V1)===A&&await raw(PREV)===P);
await tap('savesback');await tap('cont');ok('0.21.0: the game goes on where it was',await T()===5000&&await ev(()=>HF.G.isl===3&&HF.G.lords.length===4));
await pause();await tap('main');await listIt();await row('load',PREV);ok('loading the old spare plays it',await ev(()=>HF.G.isl===2&&HF.G.diff===4&&HF.G.t>=1234&&HF.G.t<1240));
l=await keys();ok('and the other game took its place in the list',l.join()==='holdfast.slot.1'&&JSON.parse(await raw(l[0])).game.isl===3);
await pause();await listIt();await row('load','holdfast.slot.1');await pause();ok('going back and forth never adds entries',(await keys()).length===1&&await ev(()=>HF.G.isl===3));
// Save game
await tap('keep');ok('Save game adds an entry and says so',(await keys()).length===2&&await p.isDisabled('[data-m=keep]')&&/Saved/.test(await box()));
await tap('resume');await w(300);await pause();await tap('keep');ok('saving again right away only updates it',(await keys()).length===2);
await tap('resume');await ev(()=>{HF.G.t+=60});await pause();await tap('keep');ok('saving a minute later is an entry of its own',(await keys()).length===3);
await tap('resume');await w(5600);ok('the game saving itself adds nothing',(await keys()).length===3);
await ev(()=>{HF.G.t+=600});await pause();const far=await T(),mine=(await ev(()=>Object.keys(localStorage).filter(k=>/slot/.test(k)&&localStorage.getItem(k).includes('"by":"you"'))));
await listIt();const at=JSON.parse(await raw(mine[0])).game.t;await row('load',mine[0]);ok('a save point loads and stays in the list',Math.abs(await T()-at)<4&&(await keys()).includes(mine[0]));
ok('and what was played since is not lost',await ev(t=>Object.keys(localStorage).some(k=>/slot/.test(k)&&Math.floor(JSON.parse(localStorage.getItem(k)).game.t)===t),far));
const n0=(await keys()).length;await pause();await listIt();await row('load',mine[1]);ok('looking into save points adds nothing',(await keys()).length===n0);
// New game, winning, losing, sailing and trying again
await fresh();await put(V1,A);await p.reload();await start();ok('a new game puts the current one in the list',await ev(()=>HF.G.isl===1&&HF.G.t<5)&&JSON.stringify(JSON.parse(await raw('holdfast.slot.1')).game)===A&&(await keys()).length===1);
await ev(()=>{HF.G.over={win:true,why:'Every rival city has fallen.'};HF.menu('over')});for(const m of ['sail','destgo','teamlead','teamgo'])await tap(m);ok('sailing on is the same game',await ev(()=>HF.G.isl===2)&&(await keys()).length===1);
await ev(()=>{HF.G.over={win:false,why:'Your city fell.'};HF.menu('over')});for(const m of ['retry','teamlead','teamgo'])await tap(m);ok('trying again too',await ev(()=>HF.G.isl===2&&!HF.G.over)&&(await keys()).length===1);
await ev(()=>{HF.G.over={win:false,why:'Your city fell.'};HF.menu('over')});await tap('main');ok('Continue says the match was lost',/lost/.test(await p.innerText('[data-m=cont]')));await listIt();await row('load','holdfast.slot.1');
await pause();l=await listIt();ok('a finished match is kept as well',l.length===1&&/lost/.test(l[0]));await row('load',(await keys())[0]);ok('and opens at its end, ready to try again',await p.isVisible('[data-m=retry]'));
// The tour's practice island
await tap('main');await tap('help');await tap('tour');await w(300);const k0=(await keys()).join();await p.tap('#bPause');await w(100);ok('a practice island can’t be saved',!await p.isVisible('[data-m=keep]')&&!await p.isVisible('[data-m=saves]'));await tap('main');ok('and leaves the list and the game alone',(await keys()).join()===k0&&/lost/.test(await p.innerText('[data-m=cont]')));
// Save codes
await fresh();await put(V1,A);await p.reload();const code=await ev(j=>HF.encode(j),P);await tap('codes');ok('nothing to bring back yet',!await p.isVisible('[data-m=undo]'));await p.fill('#xCode',code);await tap('paste');await w(300);ok('a code loads and the current game is set aside',await ev(()=>HF.G.isl===2)&&(await keys()).length===1);
await pause();await tap('codes');await tap('undo');await w(100);ok('Bring back the game I replaced',await ev(()=>HF.G.isl===3&&HF.G.t>=5000)&&(await keys()).length===1);await pause();await tap('codes');await tap('undo');ok('and the other way round',await ev(()=>HF.G.isl===2));
// Deleting
await fresh();await put(V1,A);await put(PREV,P);await put('holdfast.slot.1',slot(2e12,'you',P));await p.reload();await listIt();await row('del',PREV);ok('Delete asks first',/for good/.test(await box())&&(await keys()).length===2);
await p.tap('[data-m=delno]');await w(400);await row('del','holdfast.slot.1');await p.keyboard.press('Escape');ok('Esc answers no, then goes back',await p.locator('.sv.ask').count()===0&&(await keys()).length===2);await w(400);
for(const k of [PREV,'holdfast.slot.1']){await row('del',k);await p.tap('[data-m=delyes]');await w(400)}ok('the empty list says so',/No saved games yet/.test(await box()));await p.reload();l=await listIt();ok('deleted games stay gone after a restart, the current one stays',!l.length&&await raw(V1)===A);await p.keyboard.press('Escape');ok('Esc leaves the list',await p.isVisible('[data-m=cont]'));
// Two quick taps on Delete, and the keyboard
await put('holdfast.slot.1',slot(2e12,'you',P));await listIt();const d=await p.locator('[data-m=del]').boundingBox();for(let i=0;i<2;i++)await p.touchscreen.tap(d.x+20,d.y+20);await w(400);ok('two quick taps delete nothing',(await keys()).length===1);
if(await p.isVisible('[data-m=delno]')){await p.tap('[data-m=delno]');await w(400)}await p.focus('[data-m=del]');await p.keyboard.press('Enter');ok('with keys, the question starts on Keep it',await ev(()=>document.activeElement.dataset.m==='delno'));await p.keyboard.press('Shift+Tab');await p.keyboard.press('Enter');await w(50);ok('and Delete works',!(await keys()).length);
// Damage
await put('holdfast.slot.1',slot(2e12,'you',P).slice(0,900));await put('holdfast.slot.2','rubbish');await put('holdfast.slot.3',slot(3e12,'you',JSON.stringify({...JSON.parse(P),meta:null})));await put('holdfast.slot.4',slot(1e12,'you',P));await put('holdfast.slot.5',slot(1e12,'you',JSON.stringify({...JSON.parse(P),v:99})));await tap('savesback');l=await listIt();
ok('damaged entries say so, the others still show',l.length===5&&l.filter(x=>/can.t be read/.test(x)).length===2&&l.filter(x=>/newer version/.test(x)).length===1&&await p.locator('[data-m=load]:disabled').count()===3);
await row('load','holdfast.slot.3');ok('one that only fails when loaded changes nothing',/Nothing has changed/.test(await box())&&await raw(V1)===A&&(await keys()).length===5&&await p.isDisabled('[data-m=load][data-v="holdfast.slot.3"]'));
await row('load','holdfast.slot.4');ok('a good one next to them loads',await ev(()=>HF.G.isl===2));
await fresh();await put(V1,A.slice(0,3000));await p.reload();ok('a damaged current game is named, not hidden',/can.t be read/.test(await box())&&await p.isDisabled('[data-m=cont]'));await start();ok('and kept when a new one starts',(await raw('holdfast.slot.1')).includes(A.slice(0,3000)));
// An older save from the list
const O=JSON.stringify({...JSON.parse(P),v:7});await fresh();await put(V1,A);await put('holdfast.slot.1',slot(1e12,'you',O));await put('holdfast.save.before-v8','mine');await p.reload();await listIt();await row('load','holdfast.slot.1');ok('older saves are brought up to date, and an earlier backup is left alone',await ev(()=>HF.G.v===8&&HF.G.isl===2)&&await raw('holdfast.save.before-v8')==='mine');
// A full list
await fresh();await put(V1,A);for(let i=1;i<=20;i++)await put('holdfast.slot.'+i,slot(1e12+i,i%2?'you':'game',P));await p.reload();const all=(await keys()).join();await start();ok('a full list: a new game asks to make room, and nothing is dropped',/list is full/.test(await box())&&(await keys()).join()===all&&await raw(V1)===A);
await w(400);await row('load','holdfast.slot.1');ok('loading a save point asks as well',/list is full/.test(await box())&&await raw(V1)===A);await row('load','holdfast.slot.2');ok('swapping with a game set aside still works',await ev(()=>HF.G.isl===2)&&(await keys()).length===20);
await pause();await tap('keep');await w(400);ok('Save game asks too',/list is full/.test(await box()));await row('del','holdfast.slot.3');await p.tap('[data-m=delyes]');await w(200);ok('and goes on by itself after a delete',/Saved/.test(await box())&&(await keys()).length===20&&/"by":"you"/.test(await raw('holdfast.slot.2')));
// Full storage
await fresh();await put(V1,A);await put('holdfast.slot.1',slot(1e12,'you',P));await p.reload();for(const left of [0,A.length+5000]){await fill(left);await start();ok(`storage with ${left} characters left: no new game, nothing lost`,/no room/.test(await box())&&await raw(V1)===A&&(await keys()).length===1);await tap('savesback');await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.keyboard.press('Escape')}
await listIt();await row('load','holdfast.slot.1');ok('nor another one loaded',/no room/.test(await box())&&await raw(V1)===A&&(await keys()).length===1);await tap('savesback');
await tap('codes');await p.fill('#xCode',code);await tap('paste');await w(200);ok('nor a code',/no room/.test(await p.textContent('#xMsg'))&&await raw(V1)===A);await tap('main');
await tap('cont');await pause();await tap('keep');ok('Save game says there is no room',/no room/.test(await box())&&(await keys()).length===1);await tap('savesback');await fill(0);await ev(()=>{HF.G.ev=Array(70).fill([1,'x'.repeat(200)]);HF.menu('pause')});ok('and pause says when the game itself is not saved',/not being saved/.test(await box())&&/Leave without/.test(await box()));
await ev(()=>{localStorage.removeItem('fill');HF.menu('pause')});ok('until there is room again',!/not being saved/.test(await box()));
// The Windows app, by a stand-in: a save file it could not read, and files it can't write.
const app=async held=>{await fresh();await put(V1,A);await put('holdfast.slot.1',slot(1e12,'you',P));await p.addInitScript(held=>{window.wrote=[];window.holdfastNative={kind:'desktop',held,store:(k,v)=>{if(window.stuck||held.includes(k))return false;wrote.push(k);return true},remove:k=>!held.includes(k),full(){},isFull:()=>false,onFull(){},quit(){}}},held);await p.reload()};
await app([V1]);ok('a save file that can’t be read: only Try again',await p.isVisible('[data-m=again]')&&/Your game is safe/.test(await box())&&!await p.locator('[data-m=cont],[data-m=new],[data-m=saves],[data-m=codes]').count());
await tap('help');await tap('tour');await w(200);ok('the tour is a practice island then',await ev(()=>HF.G.tour.prac));await p.tap('#bPause');await w(100);await tap('main');ok('and leads back to Try again',await p.isVisible('[data-m=again]')&&!(await ev(()=>wrote)).includes(V1));await tap('again');await w(300);ok('Try again starts the game again',await p.isVisible('[data-m=again]'));
await app(['holdfast.slot.2']);await start();ok('an unreadable saved game is not written over',(await keys()).join()==='holdfast.slot.1,holdfast.slot.3'&&await ev(()=>HF.G.isl===1));
await app([]);await ev(()=>{window.stuck=true});await start();ok('files that can’t be written: no new game, and it does not ask to delete',/could not be written/.test(await box())&&await raw(V1)===A&&(await keys()).length===1);await tap('savesback');for(let i=0;i<3;i++)await p.keyboard.press('Escape');
await tap('codes');await p.fill('#xCode',code);await tap('paste');await w(200);ok('nor a code',/could not be written/.test(await p.textContent('#xMsg'))&&await raw(V1)===A);await tap('main');await tap('saves');await w(400);await row('load','holdfast.slot.1');ok('nor another game',/could not be written/.test(await box())&&await raw(V1)===A);await tap('savesback');
await tap('cont');await pause();ok('and pause says why',/save file can.t be written/.test(await box()));await ev(()=>{window.stuck=false;HF.menu('pause')});ok('until it works again',!/not being saved/.test(await box()));
ok('no page errors'+(errs.length?': '+errs.join('; '):''),!errs.length)}

