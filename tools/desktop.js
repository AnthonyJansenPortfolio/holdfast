// The desktop app itself: starts, saves to a file, starts again from that file, and fits common screens.
// Usage: npm run web, then node tools/desktop.js [screenshot folder] [built app]   (on a server: xvfb-run -a -s "-screen 0 1920x1080x24" node tools/desktop.js)
const path=require('path'),fs=require('fs'),os=require('os'),{_electron}=require('playwright'),out=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:null,built=process.argv[3],root=path.resolve(__dirname,'..');
const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)process.exitCode=1};
(async()=>{const home=fs.mkdtempSync(path.join(os.tmpdir(),'holdfast-')),real=!!process.env.CI,env={...process.env,...(real?{}:{HOLDFAST_DATA:home})};
const start=async()=>{const a=await _electron.launch({executablePath:built&&path.resolve(built)||require(path.join(root,'node_modules/electron')),args:[...(built?[]:[root]),...(process.platform==='linux'?['--no-sandbox']:[])],env,timeout:40000});a.process().stderr.on('data',d=>{if(/Could not/.test(d))console.log('  app: '+String(d).trim())});const p=await a.firstWindow();p.setDefaultTimeout(5000);p.on('pageerror',e=>ok('page error: '+e.message,false));await p.waitForTimeout(1500);await p.waitForSelector('#mbox h1');return[a,p]};
let[a,p]=await start();const dir=path.join(await a.evaluate(({app})=>app.getPath('userData')),'saves');
// GitHub's machines are thrown away, so there the real folder is used and checked against the ones in steam/README.md.
const want=real?path.join({win32:process.env.APPDATA,darwin:path.join(os.homedir(),'Library/Application Support')}[process.platform]||process.env.XDG_CONFIG_HOME||path.join(os.homedir(),'.config'),'Rival Isles','saves'):path.join(home,'saves');
ok(`saves go to ${dir}`,dir===want);if(dir!==want){await a.close();return}
ok('the title screen has Quit',await p.isVisible('[data-m=quit]'));ok('the game finds the desktop app',await p.evaluate(()=>holdfastNative.kind==='desktop'&&typeof require==='undefined'));
await p.click('[data-m=settings]');const pressed=()=>p.getAttribute('[data-m=screen][data-v="1"]','aria-pressed'),full=()=>a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFullScreen());
for(const v of [0,1,0]){await p.click(`[data-m=screen][data-v="${v}"]`);await p.waitForTimeout(1200);const r=[await full(),await pressed()];ok(`Settings: ${v?'full screen':'window'}, and the page knows (${r})`,r[0]===!!v&&r[1]===String(!!v))}
await p.locator('[data-set=mus]').fill('30');ok('settings are written to a file',JSON.parse(fs.readFileSync(path.join(dir,'holdfast.opt.v1.json'),'utf8')).musV===.3);await p.click('[data-m=main]');
await p.evaluate(()=>{HF.opt.toured=1});for(const m of ['new','start','teamlead','teamgo'])await p.click(`[data-m=${m}]`);await p.waitForTimeout(400);
for(const [w,h] of [[1280,800],[1920,1080],[1280,720]]){await a.evaluate(({BrowserWindow},[w,h])=>{const x=BrowserWindow.getAllWindows()[0];x.setFullScreen(false);x.setContentSize(w,h)},[w,h]);await p.waitForTimeout(700);
  const v=await p.evaluate(()=>[innerWidth,innerHeight,document.querySelector('#cv').width]);ok(`${w} by ${h} shows ${v[0]} by ${v[1]} points, drawn ${v[2]} wide`,v[0]>=890&&v[1]>=530&&v[2]>=w*.97);ok(`${w} by ${h} has the computer layout, with the city in view`,await p.evaluate(()=>{const c=HF.cam,x=(300-c.x)*c.z+innerWidth/2,y=(1490-c.y)*c.z+innerHeight/2;return !!document.querySelector('#app.pc')&&x>300&&x<innerWidth-60&&y>60&&y<innerHeight-60}));
  if(out)fs.writeFileSync(path.join(out,`desktop${w}x${h}.png`),Buffer.from(await a.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64')),'base64'))}
await p.evaluate(()=>{HF.G.lords[0].res.w=777});await p.keyboard.press('Escape');await p.waitForTimeout(200);
const file=path.join(dir,'holdfast.save.v1.json');ok('pausing writes the save file',fs.existsSync(file)&&Math.round(JSON.parse(fs.readFileSync(file,'utf8')).lords[0].res.w)===777);await a.close();
const g=JSON.parse(fs.readFileSync(file,'utf8'));g.lords[0].res.w=555;fs.writeFileSync(file,JSON.stringify(g)); // as if Steam Cloud brought a newer one
[a,p]=await start();await p.click('[data-m=cont]');await p.waitForTimeout(300);ok('a save from another computer is used',Math.abs(await p.evaluate(()=>HF.G.lords[0].res.w)-555)<20);await a.close();
// Save and quit in the pause menu.
[a,p]=await start();await p.click('[data-m=cont]');await p.waitForTimeout(300);await p.evaluate(()=>{HF.G.lords[0].res.w=432});await p.keyboard.press('Escape');{const gone=new Promise(r=>{a.on('close',()=>r(true));setTimeout(()=>r(false),8000)});await p.click('[data-m=quit]').catch(()=>{});const closed=await gone;ok('Save and quit in the pause menu closes the app',closed);if(!closed)await a.close();ok('and the game is in the file',Math.abs(JSON.parse(fs.readFileSync(file,'utf8')).lords[0].res.w-432)<5)}
// Saved games are files of their own. Deleting one deletes its file, and it stays gone.
const slot=n=>path.join(dir,`holdfast.slot.${n}.json`);
[a,p]=await start();await p.click('[data-m=cont]');await p.waitForTimeout(300);await p.keyboard.press('Escape');await p.click('[data-m=keep]');ok('Save game works, and the game says so',/Saved/.test(await p.innerText('#mbox'))&&!/not being saved/.test(await p.innerText('#mbox')));ok('Save game writes a file',fs.existsSync(slot(1))&&JSON.parse(fs.readFileSync(slot(1),'utf8')).game.lords.length===4);
await a.close();fs.copyFileSync(slot(1),slot(2)); // as if Steam Cloud brought one more
[a,p]=await start();await p.click('[data-m=saves]');await p.waitForTimeout(400);ok('a saved game from another computer is in the list',await p.locator('.sv').count()===2);
await p.click('[data-m=del][data-v="holdfast.slot.1"]');await p.waitForTimeout(400);await p.click('[data-m=delyes]');await p.waitForTimeout(200);ok('Delete takes it out of the list',await p.locator('.sv').count()===1&&!/could not/.test(await p.innerText('#mbox')));ok('Delete deletes the file',!fs.existsSync(slot(1))&&fs.existsSync(slot(2)));await a.close();
[a,p]=await start();await p.click('[data-m=saves]');await p.waitForTimeout(400);ok('it is still gone after a restart',await p.locator('.sv').count()===1);await a.close();
fs.rmSync(slot(2));[a,p]=await start();await p.click('[data-m=saves]');await p.waitForTimeout(400);ok('one deleted on another computer goes too, and the game being played stays',await p.locator('.sv').count()===0&&await p.evaluate(()=>!!localStorage.getItem('holdfast.save.v1')));
// A new game puts the current one in the list, and loading that one swaps them.
await p.evaluate(()=>{HF.menu('main');HF.opt.toured=1});for(const m of ['new','start','teamlead','teamgo'])await p.click(`[data-m=${m}]`);await p.waitForTimeout(300);ok('a new game starts, and the current one gets a file in the list',await p.evaluate(()=>HF.G.t<5&&document.querySelector('#menu').hidden)&&fs.existsSync(slot(1)));
const kept=JSON.parse(fs.readFileSync(slot(1),'utf8')).game.seed;await p.keyboard.press('Escape');await p.click('[data-m=saves]');await p.waitForTimeout(400);await p.click('[data-m=load]');await p.waitForTimeout(300);ok('loading it swaps the two files',await p.evaluate(()=>HF.G.seed)===kept&&JSON.parse(fs.readFileSync(file,'utf8')).seed===kept&&[1,2,3].filter(n=>fs.existsSync(slot(n))).length===1);
await p.keyboard.press('Escape');await p.click('[data-m=main]');for(const n of [1,2,3])fs.rmSync(slot(n),{force:true});
// Something else holds the save file. A byte lock, because opening it for one's own use alone does not stop an administrator on
// GitHub's machines from reading it. hold(ms) lets go by itself, hold() when told to: free(ms) says so and waits ms more.
if(process.platform==='win32'){await a.close();const KEY='holdfast.save.v1',look=()=>{try{return fs.readFileSync(file,'utf8')}catch(e){return e.code}};
  const hold=async ms=>{const c=require('child_process').spawn('powershell',['-NoProfile','-Command',`$f=[IO.File]::Open('${file}','Open','Read','None');$f.Lock(0,1000000);'held';${ms?'':'$w=[int][Console]::In.ReadLine();'}Start-Sleep -Milliseconds ${ms||'$w'};$f.Close()`]),end=new Promise(r=>c.on('exit',r));await new Promise(r=>c.stdout.once('data',r));if(look()!=='EBUSY')ok('the test really holds the file: '+look().slice(0,20),false);return{end,free:(w=0)=>{c.stdin.write(w+'\n');return end}}};
  const own=JSON.parse(fs.readFileSync(file,'utf8')),set=n=>{own.lords[0].res.w=n;fs.writeFileSync(file,JSON.stringify(own))},wood=()=>p.evaluate(()=>Math.round(JSON.parse(localStorage.getItem('holdfast.save.v1')).lords[0].res.w));
  set(444);let h=await hold(1500);[a,p]=await start();ok('a save file held for a moment is still read',await wood()===444&&await p.isVisible('[data-m=cont]'));await a.close();await h.end;
  // Held for good: the page still has the older game with 444 wood, which must not be played or written.
  set(333);const was=look();h=await hold();[a,p]=await start();
  ok('one that can’t be read offers to try again, and nothing that would replace it',await p.isVisible('[data-m=again]')&&!await p.locator('[data-m=cont],[data-m=new],[data-m=saves],[data-m=codes]').count());
  const force=()=>p.evaluate(()=>{HF.newGame(1);HF.begin();HF.menu('pause');const r=[HF.load(),holdfastNative.store('holdfast.save.v1','{}'),holdfastNative.remove('holdfast.save.v1'),document.querySelector('#mbox').innerText];HF.menu('main');return r});
  const r1=await force();await p.click('[data-m=again]');await p.waitForTimeout(3500);ok('trying again too early changes nothing',await p.isVisible('[data-m=again]'));
  await h.free();const r2=await force();ok('it is never written over or deleted, not even once it is free',look()===was&&[r1,r2].every(r=>!r[0]&&!r[1]&&!r[2]&&/not being saved/.test(r[3])));
  await p.click('[data-m=again]');await p.waitForTimeout(1500);ok('trying again then brings back the right game',await wood()===333&&await p.isVisible('[data-m=cont]')&&look()===was);
  // Held while the game writes.
  const put=n=>p.evaluate(([k,n])=>{const g=JSON.parse(localStorage.getItem(k));g.lords[0].res.w=n;const t=performance.now(),r=holdfastNative.store(k,JSON.stringify(g));return[r,Math.round(performance.now()-t)]},[KEY,n]),has=n=>look().includes('"w":'+n+',');
  h=await hold();const end=h.free(100),w1=await put(222);await end;ok(`a file blocked for a moment is still written (${w1})`,w1[0]&&has(222));
  h=await hold();const w2=await put(111),w3=await put(111);await h.free();ok(`one that stays blocked is reported, without a long wait each time (${w2}, ${w3})`,!w2[0]&&!w3[0]&&w2[1]<1500&&w3[1]<150);
  ok('and the old file is whole',has(222)&&JSON.parse(look()).lords.length===4);const w4=await put(111);ok('until it can be written again',w4[0]&&has(111))}
// A file that can't be written: a folder stands in its place.
fs.mkdirSync(slot(1)+'.tmp');const cur=fs.readFileSync(file,'utf8');await p.evaluate(()=>{HF.menu('main');HF.opt.toured=1});for(const m of ['new','start','teamlead','teamgo'])await p.click(`[data-m=${m}]`);await p.waitForTimeout(200);
ok('a new game does not start if the current one can’t be written to the list',/could not be written/.test(await p.innerText('#mbox'))&&fs.readFileSync(file,'utf8')===cur&&!fs.existsSync(slot(1))&&await p.evaluate(()=>!localStorage.getItem('holdfast.slot.1')));await a.close();
if(!real)fs.rmSync(home,{recursive:true,force:true})})();
