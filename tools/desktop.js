// The desktop app itself: starts, saves to a file, starts again from that file, and fits common screens.
// Usage: npm run web, then node tools/desktop.js [screenshot folder] [built app]   (on a server: xvfb-run -a -s "-screen 0 1920x1080x24" node tools/desktop.js)
const path=require('path'),fs=require('fs'),os=require('os'),{_electron}=require('playwright'),out=process.argv[2]&&process.argv[2]!=='-'?process.argv[2]:null,built=process.argv[3],root=path.resolve(__dirname,'..');
const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)process.exitCode=1};
(async()=>{const home=fs.mkdtempSync(path.join(os.tmpdir(),'holdfast-')),env={...process.env,XDG_CONFIG_HOME:home,APPDATA:home,HOME:home,USERPROFILE:home};
const start=async()=>{const a=await _electron.launch({executablePath:built||require(path.join(root,'node_modules/electron')),args:[...(built?[]:[root]),...(process.platform==='linux'?['--no-sandbox']:[])],env}),p=await a.firstWindow();p.setDefaultTimeout(5000);p.on('pageerror',e=>ok('page error: '+e.message,false));await p.waitForTimeout(1500);return[a,p]};
let[a,p]=await start();const dir=path.join(await a.evaluate(({app})=>app.getPath('userData')),'saves');
ok('saves stay in the test folder',dir.startsWith(home));if(!dir.startsWith(home)){await a.close();return}
ok('the title screen has Quit',await p.isVisible('[data-m=quit]'));ok('the game finds the desktop app',await p.evaluate(()=>holdfastNative.kind==='desktop'&&typeof require==='undefined'));
await p.evaluate(()=>{HF.opt.toured=1});for(const m of ['new','start','teamlead','teamgo'])await p.click(`[data-m=${m}]`);await p.waitForTimeout(400);
for(const [w,h] of [[1280,800],[1920,1080],[1280,720]]){await a.evaluate(({BrowserWindow},[w,h])=>{const x=BrowserWindow.getAllWindows()[0];x.setFullScreen(false);x.setContentSize(w,h)},[w,h]);await p.waitForTimeout(700);
  const v=await p.evaluate(()=>[innerWidth,innerHeight,document.querySelector('#cv').width]);ok(`${w} by ${h} shows ${v[0]} by ${v[1]} points, drawn ${v[2]} wide`,v[0]>=890&&v[1]>=530&&v[2]>=w*.97);if(out)await p.screenshot({path:path.join(out,`desktop${w}x${h}.png`)}).catch(()=>{})}
await p.evaluate(()=>{HF.G.lords[0].res.w=777});await p.keyboard.press('Escape');await p.waitForTimeout(200);
const file=path.join(dir,'holdfast.save.v1.json');ok('pausing writes the save file',fs.existsSync(file)&&Math.round(JSON.parse(fs.readFileSync(file,'utf8')).lords[0].res.w)===777);await a.close();
const g=JSON.parse(fs.readFileSync(file,'utf8'));g.lords[0].res.w=555;fs.writeFileSync(file,JSON.stringify(g)); // as if Steam Cloud brought a newer one
[a,p]=await start();await p.click('[data-m=cont]');await p.waitForTimeout(300);ok('a save from another computer is used',Math.abs(await p.evaluate(()=>HF.G.lords[0].res.w)-555)<20);await a.close();
fs.rmSync(home,{recursive:true,force:true})})();
