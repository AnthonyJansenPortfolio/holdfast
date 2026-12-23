// Checks redirecting armies from the send panel and moving everyone at once.
// Usage: node tools/orders.js [screenshot folder]
const path=require('path'),{chromium}=require('playwright'),out=process.argv[2];
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:874,height:402},isMobile:true,hasTouch:true}),errs=[];p.setDefaultTimeout(4000);p.on('pageerror',e=>errs.push(e.message));
const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,c?'':x);if(!c)process.exitCode=1},w=t=>p.waitForTimeout(t),shot=async n=>{if(out)await p.screenshot({path:path.join(out,n+'.png')})};
const scr=(x,y)=>p.evaluate(([x,y])=>{const c=HF.cam;return[(x-c.x)*c.z+innerWidth/2,(y-c.y)*c.z+innerHeight/2]},[x,y]);
await p.addInitScript(()=>localStorage.getItem('holdfast.opt.v1')||localStorage.setItem('holdfast.opt.v1','{"tiers":6,"toured":1}'));await p.goto('file://'+path.resolve(__dirname,'../index.html'));await w(500);await p.tap('[data-m=new]');await p.tap('[data-m=start]');await p.tap('[data-m=teamlead]');await p.tap('[data-m=teamgo]');await w(300);
// Four heroes: one returning, one marching, one gathering, one at home.
const reset=(tr=60)=>p.evaluate(tr=>{const G=HF.G,l=G.lords[0];G.armies=[];G.t=100;l.bl.find(x=>x.k==='keep').l=6;l.b.keep=6;for(const h of l.heroes){h.out=0;h.lv=5;h.p={dmg:2}}l.tr={i:200,a:200,c:200};for(const n of G.nodes){n.back=0;n.amt=n.max}
 const near=(r,i=0)=>G.nodes.filter(n=>n.r===r).sort((a,b)=>Math.hypot(a.x-l.x,a.y-l.y)-Math.hypot(b.x-l.x,b.y-l.y))[i],mk=(k,tg,st,x,y)=>{const a=HF.send(l,k,{i:20,a:20,c:20},tg);a.st=st;a.x=x;a.y=y;return a};
 const [A,B,C]=[near('w'),near('s'),near('f')];mk('bram',{k:'node',id:A.id},'home',l.x+160,l.y-160);mk('wren',{k:'node',id:B.id},'go',l.x+60,l.y-60);mk('saca',{k:'node',id:C.id},'gather',C.x,C.y);l.tr={i:tr/3,a:tr/3,c:tr/3};
 const camp=G.sites.filter(s=>s.k==='camp'&&!s.back).sort((a,b)=>Math.hypot(a.x-l.x,a.y-l.y)-Math.hypot(b.x-l.x,b.y-l.y));HF.cam.x=(l.x+camp[0].x)/2+60;HF.cam.y=(l.y+camp[0].y)/2;HF.cam.z=.8;return{camp:camp[0].id,cx:camp[0].x,cy:camp[0].y,city:[l.x,l.y]}},tr);
const open=(id,who)=>p.evaluate(([id,who])=>{HF.G.sites.find(s=>s.id===id).u={i:10,a:10,c:10};HF.openSend({k:'site',id},who)},[id,who]);
const sts=()=>p.evaluate(()=>Object.fromEntries(HF.G.armies.filter(a=>!a.o).map(a=>[a.h,a.st+':'+a.tg.k+a.tg.id+':'+(a.pc||1).toFixed(2)])));
const picks=()=>p.evaluate(()=>HF.draft.picks.map(x=>x.h).sort().join());
await p.evaluate(()=>{const s=HF.step;window.__n=0});
let c=await reset(0);await p.tap('#bPause').catch(()=>{});
// Tests run with the game paused so nothing moves between steps; the panel still redraws when used.
await p.evaluate(()=>document.querySelector('#menu').hidden=true);
await open(c.camp);await w(400);let pk=await picks();ok('with nobody home, a returning or marching army is suggested',pk==='bram'||pk==='wren',pk);await shot('o1_suggest');
ok('every army shows as a choice',await p.locator('.pick .hc').count()===3);
await p.tap('.pick [data-v=saca]');ok('tapping a gathering hero adds them',(await picks()).includes('saca'));
if(pk){await p.tap(`.pick [data-v=${pk}]`);ok('tapping again takes one out',await picks()==='saca')}
c=await reset(90);await open(c.camp);await w(400);await p.tap('[data-a=all]');ok('All selects all four',await picks()==='bram,isol,saca,wren',await picks());await shot('o2_all');
await p.tap('[data-a=auto]');ok('Best pick goes back to the suggestion',(await picks()).split(',').length<4);await p.tap('[data-a=all]');await p.tap('[data-a=march]');
let s=await sts();ok('all four armies now march on the camp',Object.keys(s).length===4&&Object.values(s).every(x=>x.startsWith('go:site'+c.camp)),JSON.stringify(s));
const arr=await p.evaluate(id=>{const G=HF.G,t={},e=G.sites.find(s=>s.id===id);e.u={i:9999,a:0,c:0};for(const a of G.armies)a.n0=.001;for(let i=0;i<900;i++){HF.step(.1);for(const a of G.armies)if(!a.o&&!t[a.h]&&Math.hypot(a.x-e.x,a.y-e.y)<=58.5)t[a.h]=G.t}return Object.values(t)},c.camp);ok('they arrive together',arr.length===4&&Math.max(...arr)-Math.min(...arr)<1.5,arr.join());
// Gathering takes one army only.
c=await reset(90);await p.evaluate(()=>{const n=HF.G.nodes.filter(n=>!HF.G.armies.some(a=>a.tg.id===n.id))[0];HF.openSend({k:'node',id:n.id},'all')});await w(400);ok('only one army is sent to gather',(await picks()).split(',').length===1&&!await p.isVisible('[data-a=all]'));await shot('o3_gather');
// Strong target: suggests more than one hero when one is not enough.
c=await reset(150);await p.evaluate(id=>{HF.G.sites.find(s=>s.id===id).u={i:60,a:60,c:60};HF.openSend({k:'site',id})},c.camp);await w(400);console.log('  strong target:',await picks(),'|',await p.textContent('#sheet .out'));ok('a hard target suggests several heroes',(await picks()).split(',').length>1);await shot('o4_strong');
await p.tap('[data-a=close]');
// The All card, with the real clock running.
await p.evaluate(()=>{document.querySelector('#menu').hidden=false});await p.tap('[data-m=resume]');c=await reset(90);await w(300);await shot('o5_card');
await p.tap('[data-h=all]');await w(200);await shot('o6_armed');await p.tap('#cv',{position:await scr(c.cx,c.cy).then(([x,y])=>({x,y}))}).catch(e=>ok('camp is on screen',false,e.message));await w(450);ok('All, then a target, opens the panel with everyone',(await picks()).split(',').length===4,await picks());await p.tap('[data-a=march]');await w(200);s=await sts();ok('and sends them',Object.values(s).filter(x=>x.startsWith('go:site')).length===4,JSON.stringify(s));
await p.tap('[data-h=all]');await w(200);const q=await scr(...c.city);await p.tap('#cv',{position:{x:q[0],y:q[1]-15}});await w(200);s=await sts();ok('All, then your city, calls everyone home',Object.values(s).length&&Object.values(s).every(x=>x.startsWith('home')),JSON.stringify(s));
c=await reset(90);await w(200);const h=await p.locator('[data-h=all]').boundingBox(),g=await scr(c.cx,c.cy);await p.mouse.move(h.x+30,h.y+30);await p.mouse.down();await p.mouse.move(300,250,{steps:4});await p.mouse.move(...g,{steps:4});await w(80);await shot('o7_drag');await p.mouse.up();await w(400);ok('dragging All to a target works',await p.isVisible('[data-a=march]')&&(await picks()).split(',').length===4);
// Taking part in the panel while an army comes home
await p.evaluate(()=>{const a=HF.G.armies.find(a=>a.h==='bram');a.x=HF.G.lords[0].x;a.y=HF.G.lords[0].y+30});await w(500);ok('panel survives an army arriving home',(await picks()).includes('bram'));await p.tap('[data-a=march]');
ok('no page errors',!errs.length,errs.slice(0,3).join(' | '));await b.close()})();
