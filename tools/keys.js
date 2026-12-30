// Keyboard on a computer, the Keys page, the save backup in the phone apps, and opening on a weak signal.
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

// The phone apps: a stand-in for Capacitor with a save in the app's storage and none in the page.
{const save=await(async()=>{const q=await b.newPage();await q.goto(url);const s=await q.evaluate(()=>JSON.stringify(HF.G));await q.close();return s})();
const c=await b.newContext({viewport:{width:874,height:402},isMobile:true,hasTouch:true}),q=await c.newPage();q.on('pageerror',e=>errs.push('phone: '+e.message));
await q.exposeFunction('boxSet',(k,v)=>{box[k]=v});await q.exposeFunction('boxAll',()=>box);const box={'holdfast.save.v1':save,'holdfast.opt.v1':'{"tiers":6,"toured":1,"mus":false}'};
await q.addInitScript(()=>{const P={set:async({key,value})=>boxSet(key,value),keys:async()=>({keys:Object.keys(await boxAll())}),get:async({key})=>({value:(await boxAll())[key]??null})},A={addListener:(n,f)=>{window.pressBack=f},minimizeApp:()=>{window.left=true}};window.capacitorExports={Capacitor:{isNativePlatform:()=>true},registerPlugin:n=>n==='App'?A:P}});
await q.addInitScript(fs.readFileSync(path.join(__dirname,'../mobile/bridge.js'),'utf8'));
await q.goto(url);await q.waitForTimeout(900);ok('a save lost from the page comes back from the app',await q.isVisible('[data-m=cont]')&&await q.evaluate(()=>!HF.opt.mus));
await q.evaluate(()=>pressBack());ok('back on the title screen leaves the app',await q.evaluate(()=>window.left===true));
await q.tap('[data-m=cont]');await q.waitForTimeout(300);await q.evaluate(()=>{HF.G.lords[0].res.w=777;Object.defineProperty(document,'hidden',{get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});await q.waitForTimeout(300);
ok('leaving the app stores the save',Math.round(JSON.parse(box['holdfast.save.v1']).lords[0].res.w)===777);
await q.evaluate(()=>pressBack());ok('back closes the pause menu',await q.evaluate(()=>document.querySelector('#menu').hidden));await c.close()}

// A weak signal: the second visit gets no answer, and the stored copy opens anyway.
{let stuck=false;const root=path.resolve(__dirname,'..'),T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
const s=http.createServer((r,a)=>{if(stuck)return;const n=r.url.split('?')[0],f=path.join(root,n==='/'?'index.html':path.normalize(n));fs.readFile(f,(e,d)=>e?a.writeHead(404).end():a.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(d))});await new Promise(r=>s.listen(0,'127.0.0.1',r));
const u=`http://127.0.0.1:${s.address().port}/`,c=await b.newContext(),q=await c.newPage();await q.goto(u);await q.evaluate(async()=>{await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready});await q.waitForTimeout(500);await q.reload();await q.waitForTimeout(300);
stuck=true;const t=Date.now();let up=false;try{await q.goto(u+'?again',{timeout:15000,waitUntil:'commit'});await q.waitForSelector('#mbox h1',{timeout:9000});up=true}catch(e){}ok(`opens on a dead signal (${((Date.now()-t)/1000).toFixed(1)} s)`,up);
s.closeAllConnections();s.close();await c.close()}
ok('no errors'+(errs.length?': '+errs.join('; '):''),!errs.length);await b.close()})();
