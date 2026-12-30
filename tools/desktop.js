// The desktop app itself: starts, saves to a file, starts again from that file, and fits common screens.
// Usage: npm run web, then node tools/desktop.js [screenshot folder] [built app]   (on a server: xvfb-run -a -s "-screen 0 1920x1080x24" node tools/desktop.js)
const path=require('path'),fs=require('fs'),os=require('os'),{_electron}=require('playwright'),out=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:null,built=process.argv[3],root=path.resolve(__dirname,'..');
const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)process.exitCode=1};
(async()=>{const home=fs.mkdtempSync(path.join(os.tmpdir(),'holdfast-')),real=!!process.env.CI,env={...process.env,...(real?{}:{HOLDFAST_DATA:home})};
const start=async()=>{const a=await _electron.launch({executablePath:built&&path.resolve(built)||require(path.join(root,'node_modules/electron')),args:[...(built?[]:[root]),...(process.platform==='linux'?['--no-sandbox']:[])],env,timeout:40000}),p=await a.firstWindow();p.setDefaultTimeout(5000);p.on('pageerror',e=>ok('page error: '+e.message,false));await p.waitForTimeout(1500);return[a,p]};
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
fs.rmSync(home,{recursive:true,force:true})})();
