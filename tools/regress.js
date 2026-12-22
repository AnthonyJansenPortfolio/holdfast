// Checks for bugs that were fixed once. Usage: node holdfast/tools/regress.js
const path=require('path').resolve(__dirname,'../index.html'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:874,height:402},hasTouch:true,isMobile:true}),p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,v,x='')=>console.log((v?'PASS ':'FAIL ')+n,v?'':x);
await p.goto('file://'+path);const has=await p.evaluate(()=>Object.keys(HF).join(' '));console.log(has);
const cdp=await c.newCDPSession(p),T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const click=s=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return false;e.click();return true},s),W=ms=>p.waitForTimeout(ms);
await click('[data-m="new"]');await W(400);
// 3: drag a second hero with one out
const r=await p.evaluate(()=>{const G=HF.G,l=G.lords[0];l.tr={i:80,a:80,c:80};const n=G.nodes.slice().sort((a,b)=>Math.hypot(a.x-l.x,a.y-l.y)-Math.hypot(b.x-l.x,b.y-l.y))[0];const a=HF.send(l,l.heroes[0].k,{i:20,a:0,c:0},{k:'node',id:n.id});return !!a});ok('first hero sent',r);
await W(500);let good=0;for(let k=0;k<4;k++){const box=await p.evaluate(()=>{HF.setView('map');const e=[...document.querySelectorAll('#heroes .hc')][1];if(!e)return null;const q=e.getBoundingClientRect();return{x:q.x+q.width/2,y:q.y+20}});if(!box){console.log('no card');break}
 const to=await p.evaluate(()=>{const G=HF.G,l=G.lords[0],s=G.sites.filter(s=>s.k==='camp').sort((a,b)=>Math.hypot(a.x-l.x,a.y-l.y)-Math.hypot(b.x-l.x,b.y-l.y))[0];HF.cam.x=s.x;HF.cam.y=s.y;return{x:437,y:201}});
 await T('touchStart',box.x,box.y);for(let i=1;i<=12;i++){await T('touchMove',box.x+(to.x-box.x)*i/12,box.y+(to.y-box.y)*i/12);await W(100)}
 await T('touchEnd');await W(450);good+=await p.evaluate(()=>{const s=document.getElementById('sheet');const o=!s.hidden;const x=[...s.querySelectorAll('button')].find(b=>b.dataset.a==='close'||b.getAttribute('aria-label')==='Close');if(x)x.click();return o?1:0});await W(400)}
ok('dragging a second hero works every time ('+good+'/4)',good===4);
// 6 fractions
await p.evaluate(()=>{HF.G.lords[0].tr={i:.6,a:.7,c:.5}});await W(900);ok('fractional troops do not recurse',!errs.length,errs[0]);
// 2 new game asks and backs up; 1 main menu after win keeps the island
await p.evaluate(()=>{const l=HF.G.lords[0];l.tr={i:50,a:50,c:50};HF.G.isl=3;l.heroes[0].lv=12;const cs=HF.G.sites.find(s=>s.k==='crown')||{};cs.o=0;HF.G.crown.o=0;HF.G.crown.t=1e9});await W(300);console.log('  over:',await p.evaluate(()=>JSON.stringify(HF.G.over)));
await click('#bPause');ok('pause is ignored once the match is over',await p.evaluate(()=>!document.querySelector('[data-m="quit"],[data-m="resume"]')));
await p.evaluate(()=>{const e=document.querySelector('[data-m="main"]');if(e)e.click()});await W(1200);await click('[data-m="main"]');await W(300);
const sv=await p.evaluate(()=>{const j=localStorage.getItem('holdfast.save.v1');if(!j)return null;const g=JSON.parse(j);return[g.isl,g.lords[0].heroes[0].lv,!!g.over]});ok('Main menu after winning keeps the save',sv&&sv[0]===3&&sv[1]===12,JSON.stringify(sv));
await click('[data-m="cont"]');await W(400);ok('Continue shows the finished match',await p.evaluate(()=>/Victory/.test(document.getElementById('mbox').innerText)&&HF.G.isl===3));await click('[data-m="main"]');await W(300);await click('[data-m="new"]');const asked=await p.evaluate(()=>/Tap again/.test(document.body.innerText));await click('[data-m="new"]');await W(300);ok('New game asks first and keeps a backup',asked&&await p.evaluate(()=>!!localStorage.getItem('holdfast.save.prev')));
ok('no page errors',!errs.length,errs.slice(0,3).join(' | '));await b.close()})();
