// Steam in the desktop app, with Spacewar (480), Valve's own game for tests: achievements, the overlay, and the game without Steam.
// Needs Windows with Steam running and signed in, so it is not part of tools/all.js. Takes about half a minute. Do not use the mouse meanwhile.
// Usage: npm run web, then node tools/steam.js [screenshot folder] [built app]
const path=require('path'),fs=require('fs'),os=require('os'),{execFileSync}=require('child_process'),{_electron}=require('playwright'),root=path.resolve(__dirname,'..'),out=process.argv[2]&&process.argv[2]!=='-'?path.resolve(process.argv[2]):null,built=process.argv[3];
const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n+(x===''?'':': '+x));if(!c)process.exitCode=1},W=ms=>new Promise(r=>setTimeout(r,ms)),home=fs.mkdtempSync(path.join(os.tmpdir(),'holdfast-steam-')),dir=out||home;
const until=async(f,ms)=>{for(const t=Date.now();Date.now()-t<ms;await W(250))if(await f())return true;return false};
const start=async id=>{const env={...process.env,HOLDFAST_DATA:home};delete env.RIVAL_STEAM;if(id)env.RIVAL_STEAM=id;
  const a=await _electron.launch({executablePath:built?path.resolve(built):require(path.join(root,'node_modules/electron')),args:built?[]:[root],env,timeout:40000});let log='';a.process().stderr.on('data',d=>log+=d);a.log=()=>log;
  const p=await a.firstWindow();await p.waitForSelector('[data-m=settings]');await a.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.setFullScreen(false);w.setContentSize(1280,720);w.center();w.setAlwaysOnTop(true);w.focus()});await W(1000);return[a,p]};
// The main process has no require of its own here, so the module is found among the loaded ones.
const ask=(a,f,x)=>a.evaluate((_,[f,x])=>{const c=process.mainModule.constructor._cache,k=Object.keys(c).find(k=>/desktop[\\/]steam\.js$/.test(k));return new Function('S','x','return '+f)(c[k].exports,x)},[f,x]);
// What is really on the screen, because the page does not know about the overlay. Only the game's own window is taken.
const screen=async(a,name)=>{const r=await a.evaluate(({BrowserWindow,screen})=>{const w=BrowserWindow.getAllWindows()[0];return screen.dipToScreenRect(w,w.getContentBounds())}),f=path.join(dir,name+'.png');
  execFileSync('powershell',['-NoProfile','-Command',`Add-Type -A System.Drawing;Add-Type '[System.Runtime.InteropServices.DllImport("user32.dll")]public static extern bool SetProcessDPIAware();' -Name D -Namespace W;[void][W.D]::SetProcessDPIAware();$b=New-Object Drawing.Bitmap ${r.width},${r.height};[Drawing.Graphics]::FromImage($b).CopyFromScreen(${r.x},${r.y},0,0,$b.Size);$b.Save('${f}')`]);return f};
const differ=(a,f,g)=>a.evaluate(({nativeImage},[f,g])=>{const A=nativeImage.createFromPath(f).toBitmap(),B=nativeImage.createFromPath(g).toBitmap();let n=0,t=0;for(let i=0;i<A.length;i+=64){t++;if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])>40)n++}return n/t},[f,g]);
// Windows gives a window that has just opened no frames for a moment, so this first waits until they come steadily.
const fps=async p=>{await p.evaluate(()=>new Promise(r=>{let n=0;const f=()=>++n<60?requestAnimationFrame(f):r();requestAnimationFrame(f)}));return p.evaluate(()=>new Promise(r=>{let n=0;const t=performance.now(),f=()=>{n++;performance.now()-t<3000?requestAnimationFrame(f):r(Math.round(n/3))};requestAnimationFrame(f)}))};
(async()=>{
let[a,p]=await start();ok('without an App ID the game runs and Steam is off',await ask(a,'!S.on()&&!S.achieve("ACH_WIN_ONE_GAME")'));const plain=await fps(p);ok('and it draws smoothly',plain>=50,plain+' frames a second');await a.close();
[a,p]=await start('480');const on=await ask(a,'S.on()');ok('the app connects to Steam',on,on?'':await ask(a,'S.why()'));
if(on){const A='ACH_WIN_ONE_GAME',had=await ask(a,'S.api().achievement.isActivated(x)',A);
  ok('a wrong achievement name is refused',!await ask(a,'S.achieve("../x")')&&!await ask(a,'S.achieve("NOT_THERE")'));
  ok('an achievement unlocks',await ask(a,'S.achieve(x)',A)&&await ask(a,'S.api().achievement.isActivated(x)',A));
  if(!had)ok('and the test takes it back',await ask(a,'S.api().achievement.clear(x)',A)&&!await ask(a,'S.api().achievement.isActivated(x)',A));
  const n=await fps(p);ok('the game stays as smooth with Steam on',n>=plain*.9,`${n} frames a second, ${plain} without`);
  await W(4000);const one=await screen(a,'steam-before'),two=await screen(a,'steam-still'),idle=await differ(a,one,two);
  await ask(a,'S.api().overlay.activateDialog(6)');let d=0;await until(async()=>(d=await differ(a,one,await screen(a,'steam-overlay')))>idle+.3,12000);
  ok('the overlay shows over the game',d>idle+.3,`${Math.round(d*100)}% of the window changed, ${Math.round(idle*100)}% by itself`)}
await a.close();if(!out)fs.rmSync(home,{recursive:true,force:true})})().catch(e=>{console.log('FAIL '+e.stack);process.exit(1)});
