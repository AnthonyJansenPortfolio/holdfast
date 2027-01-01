// Keyboard on a computer, building and training with keys, the Keys page, the save backup in the phone apps, and opening on a weak signal.
// Usage: node tools/keys.js [screenshot folder]
const path=require('path'),fs=require('fs'),http=require('http'),{chromium}=require('playwright'),out=process.argv[2];
const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch(),url=await require('./serve.js')(),errs=[];
const c=await b.newContext({viewport:{width:1280,height:720}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(4000);
const w=t=>p.waitForTimeout(t),key=async k=>{await p.keyboard.press(k);await w(180)},shut=()=>p.evaluate(()=>document.querySelector('#menu').hidden),box=()=>p.evaluate(()=>document.querySelector('#mbox').dataset.k),shot=async n=>{if(out)await p.screenshot({path:path.join(out,n+'.png')})};
await p.addInitScript(()=>localStorage.getItem('holdfast.opt.v1')||localStorage.setItem('holdfast.opt.v1','{"tiers":6,"toured":1}'));
const far=[];p.on('request',r=>{if(!r.url().startsWith(new URL(url).origin))far.push(r.url())});
await p.goto(url);await w(500);ok('nothing is loaded from other sites',!far.length);
ok('the fonts load',await p.evaluate(async()=>{await document.fonts.ready;return document.fonts.check("700 60px 'Grenze Gotisch'")&&[...document.fonts].some(f=>f.status==='loaded')}));
await key('Escape');ok('Esc does nothing on the title screen',await box()==='main'&&!await shut());
await p.click('[data-m=help]');await p.click('.seg button:last-child');await shot('keys1help');ok('the Keys page fits',await p.evaluate(()=>{const m=document.querySelector('#menu');return m.scrollHeight<=m.clientHeight+1&&[...document.querySelectorAll('.seg button')].every(b=>b.scrollWidth<=b.clientWidth+1)}));
await key('Escape');ok('Esc goes back from a page',await box()==='main');
for(let i=0;i<4;i++)await key('Enter');ok('Enter starts a new game',await shut());await shot('keys2map');
await key('Space');ok('Space pauses',await box()==='pause'&&!await shut());await key('Space');ok('Space resumes',await shut());
const s0=await p.evaluate(()=>HF.opt.spd);await key('KeyF');ok('F changes the speed',await p.evaluate(()=>HF.opt.spd)!==s0);
const cam=()=>p.evaluate(()=>[HF.cam.x,HF.cam.y,HF.cam.z]);
let a=await cam();await p.keyboard.down('KeyD');await w(400);await p.keyboard.up('KeyD');await w(500);let z=await cam();ok('D moves right',z[0]>a[0]+30&&z[1]===a[1]);await w(100);ok('and stops when let go',(await cam())[0]===z[0]);
a=await cam();await p.keyboard.down('Equal');await w(300);await p.keyboard.up('Equal');ok('+ zooms in',(await cam())[2]>a[2]);
await key('1');ok('1 opens the first leader',await p.isVisible('#sheet'));await key('Escape');ok('Esc closes the panel',!await p.isVisible('#sheet')&&await shut());
await key('KeyE');ok('E picks everyone',await p.evaluate(()=>!!document.querySelector('.hc.all.on')));await key('Escape');
const city=()=>p.evaluate(()=>/Map/.test(document.querySelector('#bView').textContent));
await key('KeyC');ok('C opens the city',await city());await shot('keys3city');await key('Escape');ok('Esc leaves the city',!await city());
await p.click('#bView');await key('Space');ok('Space pauses after a click on a button',await box()==='pause'&&!await shut()&&await city());
await p.click('[data-m=codes]');await p.click('#xCode');await p.keyboard.type('f c 1');ok('typing in the save code box is only typing',await p.inputValue('#xCode')==='f c 1');
await key('Escape');await key('Escape');ok('Esc twice goes from save codes to the game',await shut());await c.close();

// Building, upgrading and training without the mouse, on the computer layout and in a window too small for it.
await Promise.all([[1440,810],[1000,560]].map(async([W,H])=>{const c=await b.newContext({viewport:{width:W,height:H}}),p=await c.newPage(),N=W+': ';p.on('pageerror',e=>errs.push(W+': '+e.message));p.setDefaultTimeout(4000);await p.goto(url);await p.waitForTimeout(400);
const T=(n,c)=>ok(N+n,c),w=t=>p.waitForTimeout(t),key=async k=>{await p.keyboard.press(k);await w(60)},ev=(f,a)=>p.evaluate(f,a),head=()=>ev(()=>{const s=document.querySelector('#sheet');return s.hidden?'':s.querySelector('h2').textContent}),me=f=>p.evaluate(`(${f})(HF.G.lords[0])`),said=t=>p.locator('#toast button',{hasText:t}).count().then(n=>n>0);
const fresh=(keep=1,res=5000)=>ev(([k,r])=>{HF.newGame(1);HF.begin();const l=HF.G.lords[0];l.bl.find(x=>x.k==='keep').l=l.b.keep=k;l.res={f:r,w:r,s:r};document.querySelector('#toast').innerHTML=''},[keep,res]),none=()=>me(l=>!l.q.length&&!l.tq&&l.bl.length===8);
const pc=W>1180;
await fresh();await key('b');T('B opens the build list',await head()==='Build here');await key('b');T('and closes it',await head()==='');
await p.keyboard.press('b');await p.keyboard.press('2');await w(60);T('B 2 builds a mill at once',await me(l=>l.q.length===1&&l.bl.some(x=>x.k==='mill'&&!x.l)));
await key('1');T('then 1 is a leader again',/Leonidas/.test(await head()));
await key('b');await key('6');T('a choice that is off says why',await me(l=>l.bl.length===9)&&await said('Smithy: already built')&&await head()==='Build here');await key('3');T('no builder free: says so',await said('all builders are busy')&&await me(l=>l.bl.length===9));
await fresh(1,10);await key('b');await key('1');T('too poor to build: says so',await said('Not enough wood and stone')&&await none());
await fresh();await key('t');T('T opens the Barracks',/^Barracks/.test(await head()));await key('t');T('and closes it',await head()==='');
await key('t');await key('2');T('2 trains 10 archers',await me(l=>l.tq&&l.tq.k==='a'&&l.tq.n===10));await key('2');T('again trains 10 more',await me(l=>l.tq.n===20));await key('1');T('other troops wait, and it says why',await said('Finish the current training first')&&await me(l=>l.tq.k==='a'&&l.tq.n===20));
await key('Shift+Digit2');T('Shift 2 trains all there is room for',await me(l=>l.tq.n>35));await key('4');T('no trebuchets yet: 4 does nothing',await me(l=>l.tq.k==='a')&&/^Barracks/.test(await head()));
await fresh(4);await key('t');await key('Shift+Digit4');T('Shift 4 trains trebuchets once they are open',await me(l=>l.tq&&l.tq.k==='t'&&l.tq.n>25));
T('the button of the key is in view',await ev(()=>{const s=document.querySelector('#sheet').getBoundingClientRect(),r=document.querySelector('[data-k="s3"]').getBoundingClientRect();return r.top>=s.top&&r.bottom<=s.bottom}));
await p.keyboard.press('Enter');await w(60);T('Enter upgrades the Barracks',await me(l=>l.q.length===1&&l.bl.find(x=>x.p===l.q[0].p).k==='barracks'));
await fresh(4);const seen=[];for(let i=0;i<9;i++){await key('u');seen.push(await head())}T('U goes through every building and starts over ('+seen.join(', ')+')',new Set(seen.slice(0,8)).size===8&&seen[8]===seen[0]&&/^Keep/.test(seen[7]));
await fresh();await p.keyboard.press('u');await p.keyboard.press('Enter');await w(60);T('U Enter upgrades at once',await me(l=>l.q.length===1));await key('u');T('U with no builder free says so',await said('All builders are busy'));
await fresh(1,10);await key('u');T('U when too poor says so',await said('Gather more')&&await head()==='');
if(pc){await fresh(4);await w(150);const kb=q=>p.locator(q).allInnerTexts();T('leaders, builders and Barracks show their keys',(await kb('#heroes kbd')).join('')==='1234EBRT');await key('t');T('in the Barracks the numbers move to its buttons',(await kb('#heroes kbd')).join('')==='EBRT'&&(await kb('#sheet kbd')).join(' ')==='Q 1 ⇧1 2 ⇧2 3 ⇧3 4 ⇧4');await shotOf('keysTrain');
await key('b');T('and in the build list to its rows',(await kb('#heroes kbd')).join('')==='EBRT'&&(await kb('#sheet kbd')).sort().join('')==='123456789');await shotOf('keysBuild');await key('Escape');T('and go back when it closes',(await kb('#heroes kbd')).join('')==='1234EBRT')}
else T('no hints on the small layout',await p.locator('kbd').count()===0);
async function shotOf(n){if(out)await p.screenshot({path:path.join(out,n+'.png')})}
// Where keys must do nothing.
const press=async()=>{for(const k of 'but1i')await key(k)};
await fresh();await key('Space');await press();T('nothing in a menu',await none()&&await head()===''&&!await ev(()=>document.querySelector('#menu').hidden));
await p.click('[data-m=codes]');await p.click('#xCode');await p.keyboard.type('but12');T('only typing in a text box',await p.inputValue('#xCode')==='but12'&&await none());
await fresh();await w(100);const card=await p.locator('#heroes [data-h=bram]').boundingBox();await p.mouse.move(card.x+20,card.y+20);await p.mouse.down();await p.mouse.move(W/2,H/2,{steps:4});await press();T('nothing during a drag',await none()&&await head()==='');await p.mouse.move(card.x+20,card.y+20);await p.mouse.up();
await fresh();await key('t');await ev(()=>{HF.G.over={win:false,why:'Test.'}});await p.keyboard.press('Enter');await p.keyboard.press('1');await p.keyboard.press('u');T('nothing after the match',await none());
// The tour's city steps with keys only.
await ev(()=>HF.menu('help'));await p.click('[data-m=tour]');await w(300);await ev(()=>{HF.G.tour.at='up';for(const r of 'fws')HF.G.lords[0].res[r]=900});await w(400);const at=()=>ev(()=>HF.G.tour&&HF.G.tour.at);
await key('u');await w(300);T('tour: U shows a building and the hand points at Upgrade',/Press Upgrade/.test(await p.innerText('#tBox')));await key('Enter');await w(1500);T('tour: Enter does that step',await at()!=='up');
await ev(()=>{HF.G.tour.at='train';HF.G.lords[0].tq=null;HF.G.st.trained=0});await w(400);await key('Escape');await key('t');await w(300);T('tour: T shows the Barracks',/Press Train 10/.test(await p.innerText('#tBox')));await key('1');await w(1500);T('tour: 1 does that step',await at()!=='train');
await ev(()=>{HF.G.tour.at='plot';HF.G.lords[0].q=[];for(const r of 'fws')HF.G.lords[0].res[r]=900});await w(400);await key('b');await w(300);T('tour: B shows the build list',/Pick a/.test(await p.innerText('#tBox')));await c.close()}));

// The phone apps: a stand-in for Capacitor with a save in the app's storage and none in the page.
{const save=await(async()=>{const q=await b.newPage();await q.goto(url);const s=await q.evaluate(()=>JSON.stringify(HF.G));await q.close();return s})();
const c=await b.newContext({viewport:{width:874,height:402},isMobile:true,hasTouch:true}),q=await c.newPage();q.on('pageerror',e=>errs.push('phone: '+e.message));
await q.exposeFunction('boxSet',(k,v)=>{box[k]=v});await q.exposeFunction('boxAll',()=>box);await q.exposeFunction('boxDel',k=>{delete box[k]});const box={'holdfast.save.v1':save,'holdfast.opt.v1':'{"tiers":6,"toured":1,"mus":false}'};
await q.addInitScript(()=>{const P={set:async({key,value})=>boxSet(key,value),remove:async({key})=>boxDel(key),keys:async()=>({keys:Object.keys(await boxAll())}),get:async({key})=>({value:(await boxAll())[key]??null})},A={addListener:(n,f)=>{window.pressBack=f},minimizeApp:()=>{window.left=true},exitApp:()=>{window.exited=true}};window.capacitorExports={Capacitor:{isNativePlatform:()=>true,getPlatform:()=>'android'},registerPlugin:n=>n==='App'?A:P}});
await q.addInitScript(fs.readFileSync(path.join(__dirname,'../mobile/bridge.js'),'utf8'));
await q.goto(url);await q.waitForTimeout(900);ok('a save lost from the page comes back from the app',await q.isVisible('[data-m=cont]')&&await q.evaluate(()=>!HF.opt.mus));
await q.evaluate(()=>pressBack());ok('back on the title screen leaves the app',await q.evaluate(()=>window.left===true));
await q.tap('[data-m=cont]');await q.waitForTimeout(300);await q.evaluate(()=>{HF.G.lords[0].res.w=777;Object.defineProperty(document,'hidden',{get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});await q.waitForTimeout(300);
ok('leaving the app stores the save',Math.round(JSON.parse(box['holdfast.save.v1']).lords[0].res.w)===777);
await q.evaluate(()=>pressBack());ok('back closes the pause menu',await q.evaluate(()=>document.querySelector('#menu').hidden));
// A game saved to the list reaches the app's storage, and one that was deleted does not come back when the page's storage is lost.
const slots=()=>Object.keys(box).filter(k=>/slot/.test(k)).length,leave=async()=>{await q.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await q.waitForTimeout(300)};
await leave();await q.tap('[data-m=keep]');await leave();ok('a saved game is copied to the app',slots()===1);
await q.tap('[data-m=saves]');await q.waitForTimeout(400);await q.tap('[data-m=del]');await q.evaluate(()=>pressBack());ok('back answers no to Delete',await q.isVisible('[data-m=load]'));
await q.waitForTimeout(400);await q.tap('[data-m=del]');await q.waitForTimeout(400);await q.tap('[data-m=delyes]');await q.waitForTimeout(200);ok('deleting takes it out of the app at once',slots()===0);
await q.evaluate(()=>{HF.begin();HF.G.lords[0].res.w=654;HF.menu('pause')});await q.tap('[data-m=quit]');await q.waitForTimeout(400);ok('Save and quit closes the Android app, with the save stored first',await q.evaluate(()=>window.exited===true)&&Math.round(JSON.parse(box['holdfast.save.v1']).lords[0].res.w)===654);
await q.evaluate(()=>localStorage.clear());await q.goto('about:blank');await q.goto(url);await q.waitForTimeout(900);ok('and it stays gone after the page loses its storage',await q.isVisible('[data-m=cont]')&&await q.evaluate(()=>!Object.keys(localStorage).some(k=>/slot/.test(k))));await c.close()}

// A weak signal: the second visit gets no answer, and the stored copy opens anyway.
{let stuck=false,next=null,hang='';const root=path.resolve(__dirname,'..'),T={'.css':'text/css','.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const s=http.createServer((r,a)=>{if(stuck)return;const n=r.url.split('?')[0],f=path.join(root,n==='/'?'index.html':path.normalize(n));if(hang&&n.endsWith(hang))return;fs.readFile(f,(e,d)=>{if(!e&&next&&/(version\.json|base\.js)$/.test(n))d=d.toString().replace(/\d+\.\d+\.\d+/,next);e?a.writeHead(404).end():a.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(d)})});await new Promise(r=>s.listen(0,'127.0.0.1',r));
const u=`http://127.0.0.1:${s.address().port}/`,c=await b.newContext(),q=await c.newPage();await q.goto(u);await q.evaluate(async()=>{await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready});await q.waitForTimeout(500);await q.reload();await q.waitForTimeout(300);
stuck=true;const t=Date.now();let up=false;try{await q.goto(u+'?again',{timeout:15000,waitUntil:'commit'});await q.waitForSelector('#mbox h1',{timeout:9000});up=true}catch(e){}ok(`opens on a dead signal (${((Date.now()-t)/1000).toFixed(1)} s)`,up);
// An update of which one file never arrives: the version before opens whole. Once everything arrives, the new one does.
const ver=()=>q.evaluate(()=>HF.VERSION),was=await ver();s.closeAllConnections();stuck=false;next='99.0.0';hang='ui/panels.js';await q.goto(u+'?half',{timeout:15000});await q.waitForSelector('#mbox h1',{timeout:9000}).catch(()=>{});ok('half an update is never used',await ver().catch(e=>e.message)===was);
hang='';s.closeAllConnections();let got='';for(let i=0;i<4&&got!=='99.0.0';i++){await q.goto(u+'?whole'+i,{timeout:15000});await q.waitForSelector('#mbox h1',{timeout:9000}).catch(()=>{});got=await ver().catch(e=>e.message)}ok('a whole one is',got==='99.0.0');
stuck=true;await q.goto(u+'?off',{timeout:15000,waitUntil:'commit'}).catch(()=>{});await q.waitForSelector('#mbox h1',{timeout:9000}).catch(()=>{});ok('and it opens without a signal too',await ver().catch(e=>e.message)==='99.0.0');
s.closeAllConnections();s.close();await c.close()}
ok('no errors'+(errs.length?': '+errs.join('; '):''),!errs.length);await b.close()})();
