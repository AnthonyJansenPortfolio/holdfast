// The performance log works and travels in a save code only, and the game does not fill the graphics memory with pictures.
// Usage: node tools/perf.js   (half a minute). For a real measurement on a real screen, play the Windows app and read logs/performance.log beside the saves.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1440,height:810}}),errs=[];p.on('pageerror',e=>errs.push(e.message));const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,c?'':JSON.stringify(x));if(!c)process.exitCode=1},W=ms=>p.waitForTimeout(ms);
await p.addInitScript(()=>{localStorage.setItem('holdfast.opt.v1','{"tiers":6,"toured":1}');window.made=0;const o=document.createElement.bind(document);document.createElement=t=>{if(t==='canvas')made++;return o(t)}});await p.goto(await require('./serve.js')());
// Everyone gathers at once on a grown isle, so that many numbers change all the time.
await p.evaluate(()=>{HF.newGame(3);const G=HF.G;G.auto=1.5;for(let i=0;i<9000&&!G.over;i++)HF.step(.1);G.auto=0;G.over=null;HF.begin();HF.cam.z=.5;HF.cam.x=HF.cam.y=900});await W(3500);
const still=await p.evaluate(async()=>{const a=made;await new Promise(r=>setTimeout(r,5000));return made-a});ok('a map that stands still makes few new pictures',still<=40,still);
await p.mouse.move(700,400);for(let i=0;i<60;i++){await p.mouse.wheel(0,i%20<10?100:-100);await W(60)}const all=await p.evaluate(()=>made);ok('zooming about makes no more than there is room for',all<=300,all);
await W(9000);const L=await p.evaluate(()=>HF.perfLog());ok('the log has a line after 20 seconds of play',L.lines.length>=1&&L.lines[0].length===L.cols.split(',').length&&L.lines[0][2]>0,L);
await p.keyboard.press('Escape');await W(200);const r=await p.evaluate(async()=>{HF.menu('pause');const saved=localStorage.getItem('holdfast.save.v1');document.querySelector('[data-m=codes]').click();await new Promise(r=>setTimeout(r,600));let code='';try{Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{code=t}},configurable:true})}catch(e){}document.querySelector('[data-m=copy]').click();await new Promise(r=>setTimeout(r,300));const g=JSON.parse(await HF.decode(code));return{inSave:/"perf":\{"cols"/.test(saved),lines:g.perf&&g.perf.lines.length,left:!!HF.migrate(g).perf,size:code.length}});
ok('a save code brings the log, the save does not, and it is gone after loading',!r.inSave&&r.lines>=1&&!r.left,r);
ok('no page errors',!errs.length,errs);await b.close()})().catch(e=>{console.log('FAIL '+e.stack);process.exit(1)});
