// The computer layout: what is on the screen, selecting, right-click orders, pointing at things, and that a phone never gets any of it.
// Usage: node tools/pc.js [screenshot folder]
const path=require('path'),{chromium}=require('playwright'),out=process.argv[2];
const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch(),url=await require('./serve.js')(),errs=[];
const start=async(w,h,opt='{"tiers":6,"toured":1,"mus":false}')=>{const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(4000);await p.addInitScript(o=>localStorage.getItem('holdfast.opt.v1')||localStorage.setItem('holdfast.opt.v1',o),opt);await p.goto(url);await p.waitForTimeout(400);return p};
const shot=async(p,n)=>{if(out)await p.screenshot({path:path.join(out,n+'.png')})};
const go=async p=>{for(let i=0;i<4;i++){await p.keyboard.press('Enter');await p.waitForTimeout(150)}await p.waitForTimeout(250)};
const over=p=>p.evaluate(()=>{const R=q=>{const e=document.querySelector(q);if(!e||e.hidden||getComputedStyle(e).visibility==='hidden')return null;const r=e.getBoundingClientRect();return r.width?{q,l:r.left,t:r.top,r:r.right,b:r.bottom}:null},a=['#top','#goal','#side','#crownbar','#heroes','#mini','#bView','#sheet'].map(R).filter(Boolean),bad=[];
  for(const x of a){if(x.l<0||x.t<0||x.r>innerWidth||x.b>innerHeight)bad.push(x.q+' is off the screen');for(const y of a)if(x.q<y.q&&x.l<y.r-1&&y.l<x.r-1&&x.t<y.b-1&&y.t<x.b-1)bad.push(x.q+' covers '+y.q)}return bad});
const at=(p,f)=>p.evaluate(f=>{const e=eval('('+f+')')(HF.G),c=HF.cam,u=+getComputedStyle(document.querySelector('#app')).zoom||1;return{x:(e.x-c.x)*c.z*u+innerWidth/2,y:(e.y-c.y)*c.z*u+innerHeight/2}},String(f));
const timber=g=>g.nodes.filter(n=>n.r==='w'&&!n.back).sort((a,b)=>Math.hypot(a.x-300,a.y-1490)-Math.hypot(b.x-300,b.y-1490))[0];

// Nothing overlaps, at the sizes people have.
await Promise.all([[1920,1080],[1440,810],[1366,650],[1180,620],[2560,1080],[2560,1440],[3840,2160]].map(async([w,h])=>{const p=await start(w,h);await shot(p,`pc${w}title`);
  const mid=await p.evaluate(()=>{const r=document.querySelector('#mbox').getBoundingClientRect(),W=(r.left+r.right)/2/innerWidth,H=(r.top+r.bottom)/2/innerHeight;return Math.abs(W-.5)<.01&&Math.abs(H-.5)<.03&&[...document.querySelectorAll('#mbox button')].every(b=>b.scrollWidth<=b.clientWidth+1)});ok(`${w} by ${h}: the title screen is in the middle`,mid);await go(p);
  await p.evaluate(()=>{const l=HF.me?0:HF.G.lords[0];for(const r of 'fws')l.res[r]=900;HF.build(l,-1)});await p.waitForTimeout(250);await shot(p,`pc${w}map`);let bad=await over(p);
  await p.keyboard.press('1');await p.waitForTimeout(250);bad.push(...await over(p));await shot(p,`pc${w}leader`);await p.keyboard.press('Escape');
  await p.evaluate(()=>{const G=HF.G;G.goal=6;G.tw=['winter','league'];for(const r of 'fws')G.lords[0].res[r]=9999;for(const m of ['iron','hide','gem'])G.lords[0].mat[m]=8888});await p.waitForTimeout(250);bad.push(...await over(p));await shot(p,`pc${w}busy`);
  await p.keyboard.press('KeyC');await p.waitForTimeout(700);bad.push(...await over(p));await shot(p,`pc${w}city`);
  await p.click('#heroes [data-go=barracks]');await p.waitForTimeout(700);bad.push(...await over(p));await shot(p,`pc${w}barracks`);
  bad.push(...await p.evaluate(()=>{const e=document.querySelector('#heroes');return e.scrollHeight>e.clientHeight+1?['the left side is cut off by '+(e.scrollHeight-e.clientHeight)]:[]}));
  ok(`${w} by ${h}: everything fits${bad.length?': '+[...new Set(bad)].join('; '):''}`,!bad.length);await p.context().close()}));

{const p=await start(1440,810),w=t=>p.waitForTimeout(t);await go(p);
ok('the computer layout is on',await p.evaluate(()=>document.querySelector('#app').classList.contains('pc')));
ok('it says click, not tap',/^Click a wood pile/.test(await p.innerText('#goal')));
const wood=await at(p,g=>g.nodes.filter(n=>n.r==='w'&&!n.back).sort((a,b)=>Math.hypot(a.x-300,a.y-1490)-Math.hypot(b.x-300,b.y-1490))[0]);
await p.mouse.move(wood.x,wood.y);await w(300);let tip=await p.innerText('#tip');ok('pointing at timber says what it is and who would go',/Timber/.test(tip)&&/Brings home/.test(tip));await shot(p,'pcTip');
await p.click('#heroes [data-h=isol]');await w(200);ok('a click selects a leader',await p.isVisible('#heroes .hc.sel[data-h=isol]')&&await p.isVisible('#sheet'));
await p.mouse.move(wood.x,wood.y);await w(300);ok('then it says how to send them',/Joan/.test(await p.innerText('#tip'))&&/Right-click to send/.test(await p.innerText('#tip')));
await p.mouse.click(wood.x,wood.y,{button:'right'});await w(200);
ok('a right-click sends exactly that leader',await p.evaluate(()=>{const a=HF.G.armies.filter(a=>!a.o);return a.length===1&&a[0].h==='isol'&&a[0].tg.k==='node'}));
ok('and nobody stays selected',!await p.locator('#heroes .hc.sel').count()&&!await p.isVisible('#sheet'));await shot(p,'pcSent');
await p.keyboard.press('3');const free=await p.evaluate(()=>{const c=HF.cam,G=HF.G,all=[...G.nodes,...G.sites,...G.lords,...G.armies];let q=null;for(let x=480;x<1000&&!q;x+=20)for(let y=1250;y<1650&&!q;y+=20)if(all.every(e=>Math.hypot(e.x-x,e.y-y)>130))q={x,y};return{x:(q.x-c.x)*c.z+innerWidth/2,y:(q.y-c.y)*c.z+innerHeight/2}});await p.mouse.click(free.x,free.y,{button:'right'});await w(150);
ok('a right-click on the ground moves an army there',await p.evaluate(()=>HF.G.armies.find(a=>!a.o&&a.h==='isol').tg.k==='pt'));
await w(500);await p.keyboard.press('3');const home=await at(p,g=>g.lords[0]);await p.mouse.click(home.x,home.y,{button:'right'});await w(150);
ok('a right-click on the city calls it home',await p.evaluate(()=>{const a=HF.G.armies.find(a=>!a.o&&a.h==='isol');return !a||a.st==='home'||a.tg.k==='city'}));
const lose=await p.evaluate(()=>{const s=HF.G.sites.filter(s=>s.k==='camp'&&!s.back).sort((a,b)=>Math.hypot(a.x-300,a.y-1490)-Math.hypot(b.x-300,b.y-1490))[0];s.u.i+=900;const c=HF.cam;return{x:(s.x-c.x)*c.z+innerWidth/2,y:(s.y-c.y)*c.z+innerHeight/2}});
await p.click('#heroes [data-h=bram]');await p.mouse.click(lose.x,lose.y,{button:'right'});await w(200);
ok('a fight that looks lost asks first',await p.evaluate(()=>!HF.G.armies.some(a=>!a.o&&a.h==='bram'))&&/probably lose/.test(await p.innerText('#sheet')));
ok('messages and icons keep off the leaders',await p.evaluate(()=>{const d=document.querySelector('#heroes').getBoundingClientRect(),s=document.querySelector('#sheet').getBoundingClientRect(),t=[...document.querySelectorAll('#toast button')].map(e=>e.getBoundingClientRect());return t.length>0&&t.every(r=>r.left>=d.right&&r.right<=s.left)&&[...document.querySelectorAll('#heroes .hc span svg')].every(e=>e.getBoundingClientRect().height<20)}));await shot(p,'pcLose');
await p.keyboard.press('Escape');ok('Esc closes and deselects',!await p.isVisible('#sheet')&&!await p.locator('.hc.sel').count());
await p.click('#heroes [data-h=bram]');await p.click('#heroes [data-h=wren]',{modifiers:['Shift']});await w(200);ok('Shift selects a second leader',await p.locator('#heroes .hc.sel').count()===2);
await p.keyboard.press('Escape');await p.keyboard.press('KeyE');await w(150);ok('E selects everyone',await p.locator('#heroes .hc.sel').count()===4);await p.keyboard.press('Escape');
await p.click('#heroes [data-go=barracks]');await w(450);ok('the Barracks opens beside the map',/Map/.test(await p.innerText('#bView'))===false&&/Train troops/.test(await p.innerText('#sheet')));await shot(p,'pcTrain');
await p.click('#sheet [data-a=train]:not(:disabled)');await w(150);ok('and trains from there',await p.evaluate(()=>!!HF.G.lords[0].tq));await p.keyboard.press('Escape');
const z=await p.evaluate(()=>HF.cam.z);await p.mouse.move(700,400);await p.mouse.wheel(0,3000);await w(500);ok('the wheel zooms out to the whole island',await p.evaluate(()=>HF.cam.z)<z*.7);await shot(p,'pcFar');
await p.keyboard.press('KeyH');await p.keyboard.press('KeyC');await w(700);const farm=await p.evaluate(()=>{const s=HF.spot(HF.G.lords[0].bl.find(b=>b.k==='farm').p),t=HF.town;return{x:t.x+s[0]*t.s,y:t.y+(s[1]-18)*t.s}});await p.mouse.move(farm.x,farm.y);await w(300);ok('pointing at a building shows its next level',/Farm 1/.test(await p.innerText('#tip'))&&/→/.test(await p.innerText('#tip')));await shot(p,'pcFarm');
await p.setViewportSize({width:960,height:540});await w(300);ok('a small window gets the phone layout, and the game goes on',await p.evaluate(()=>!document.querySelector('#app').classList.contains('pc')&&document.querySelector('#menu').hidden));
await p.setViewportSize({width:1440,height:810});await w(300);ok('and back',await p.evaluate(()=>document.querySelector('#app').classList.contains('pc')));
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await w(200);await p.context().close()}

// A big monitor in a browser: everything is enlarged, and the mouse still lands where it points.
{const p=await start(2560,1440),w=t=>p.waitForTimeout(t),scale=()=>p.evaluate(()=>+getComputedStyle(document.querySelector('#app')).zoom);const u=await scale();ok(`everything is enlarged on a big monitor (${u.toFixed(2)})`,u>1.7);
await p.click('[data-m=settings]');await p.click('[data-m=size][data-v="2"]');ok('the size setting makes it larger',await scale()>u*1.1);await p.click('[data-m=size][data-v="0"]');ok('or smaller',await scale()<u*.9);await p.click('[data-m=size][data-v="1"]');ok('and back',Math.abs(await scale()-u)<.01);await p.click('[data-m=main]');
await go(p);let t=await at(p,timber);await p.mouse.move(t.x,t.y);await w(300);ok('pointing works there',/Timber/.test(await p.innerText('#tip')));await shot(p,'pc2560tip');
const home=await at(p,g=>g.lords[0]);await p.mouse.move(home.x,home.y);await p.mouse.down();await p.mouse.move(t.x+20,t.y-60,{steps:4});await p.mouse.move(t.x,t.y,{steps:4});await p.mouse.up();await w(200);ok('dragging works there',/Timber/.test(await p.innerText('#sheet')));await p.keyboard.press('Escape');
await p.click('#heroes [data-h=saca]');await p.mouse.click(t.x,t.y,{button:'right'});await w(200);ok('right-click works there',await p.evaluate(()=>HF.G.armies.some(a=>!a.o&&a.h==='saca'&&a.tg.k==='node')));
const m=await p.locator('#mini').boundingBox();await p.mouse.click(m.x+m.width*.8,m.y+m.height*.2);await w(700);ok('the small map works there',await p.evaluate(()=>HF.cam.x>1100&&HF.cam.y<700));
await p.keyboard.press('Escape');await w(200);await shot(p,'pc2560pause');ok('the pause buttons fit',await p.evaluate(()=>[...document.querySelectorAll('#mbox button')].every(b=>b.scrollWidth<=b.clientWidth+1)));
await p.click('[data-m=full]');await w(300);ok('Full screen works in a browser',await p.evaluate(()=>!!document.fullscreenElement));await p.context().close()}

// Settings, from the title screen and from pause.
{const p=await start(1440,810,'{"tiers":6,"toured":1,"mus":false}'),w=t=>p.waitForTimeout(t),O=()=>p.evaluate(()=>({now:{...HF.opt},kept:JSON.parse(localStorage.getItem('holdfast.opt.v1'))})),set=(k,v)=>p.locator(`[data-set=${k}]`).fill(String(v)),txt=k=>p.innerText(`[data-set=${k}]+b`);
await p.click('[data-m=settings]');await shot(p,'pcSettings');ok('music that was off before shows as Off, and sounds at full',await txt('mus')==='Off'&&await txt('snd')==='100%');
await set('mus',40);await set('snd',25);await set('cam',200);let o=await O();ok('the sliders change and keep their settings',o.kept.mus&&o.kept.musV===.4&&o.kept.sndV===.25&&o.kept.cam===2&&o.now.musV===.4&&await txt('mus')==='40%');
await w(900);const loud=await p.evaluate(()=>HF.mus.bus&&HF.mus.bus.gain.value/HF.mus.vol);ok(`the music gets quieter (${loud&&loud.toFixed(2)})`,Math.abs(loud-.4)<.03);
await set('mus',0);o=await O();ok('0 is off, and remembers the volume',!o.kept.mus&&o.kept.musV===.4&&await txt('mus')==='Off');
await p.click('[data-m=screen][data-v="1"]');await w(500);ok('full screen from Settings',await p.evaluate(()=>!!document.fullscreenElement)&&await p.getAttribute('[data-m=screen][data-v="1"]','aria-pressed')==='true');await p.click('[data-m=screen][data-v="0"]');await w(500);ok('and back to a window',await p.evaluate(()=>!document.fullscreenElement)&&await p.getAttribute('[data-m=screen][data-v="0"]','aria-pressed')==='true');
await p.keyboard.press('Escape');ok('Esc goes back to the title screen',await p.isVisible('[data-m=new]'));await go(p);
const run=async()=>{await p.keyboard.press('KeyH');await w(700);const a=await p.evaluate(()=>HF.cam.x);await p.keyboard.down('KeyD');await w(350);await p.keyboard.up('KeyD');await w(500);return await p.evaluate(()=>HF.cam.x)-a},fast=await run();
await p.keyboard.press('Escape');await shot(p,'pcPause');await p.click('[data-m=settings]');await set('cam',50);await p.keyboard.press('Escape');ok('Esc from Settings goes back to pause',await p.isVisible('[data-m=resume]'));await p.keyboard.press('Escape');const slow=await run();ok(`camera speed changes the keys (${fast.toFixed(0)} and ${slow.toFixed(0)})`,fast>slow*2.2);
await p.keyboard.press('Escape');await p.evaluate(()=>{window.close=()=>{window.closed_=1}});await p.click('[data-m=quit]');await shot(p,'pcQuit');ok('Save and quit in a browser asks it to close, and says so if it stays',await p.evaluate(()=>window.closed_===1)&&/saved/.test(await p.innerText('#mbox'))&&/close this window/.test(await p.innerText('#mbox')));await p.keyboard.press('Escape');ok('Esc goes back to pause',await p.isVisible('[data-m=resume]'));
await p.reload();await w(400);await p.click('[data-m=settings]');ok('settings are there the next time',await txt('cam')==='50%'&&await txt('snd')==='25%');
await p.locator('[data-set=cam]').focus();await p.keyboard.press('ArrowRight');ok('arrow keys move a slider',await txt('cam')==='60%');
for(const [x,y] of [[1180,620],[2560,1440],[3840,2160]])for(const v of [0,2]){await p.setViewportSize({width:x,height:y});await w(150);await p.click(`[data-m=size][data-v="${v}"]`);await w(150);ok(`Settings fits ${x} by ${y}, ${v?'Large':'Small'}`,await p.evaluate(()=>{const r=document.querySelector('#mbox').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&[...document.querySelectorAll('#mbox button')].every(b=>b.scrollWidth<=b.clientWidth+1)}))}await p.context().close()}

// The camera moves smoothly. rec holds every frame: x, y, zoom, and the city's x, y, zoom.
{const p=await start(2560,1440),w=t=>p.waitForTimeout(t);await go(p);
await p.evaluate(()=>{window.rec=[];const f=()=>{const c=HF.cam,t=HF.town;rec.push([c.x,c.y,c.z,t.x,t.y,t.s]);requestAnimationFrame(f)};f()});
const film=async(f,t=900)=>{await w(100);await p.evaluate(()=>{rec=rec.slice(-1)});await f();await w(t);return p.evaluate(()=>rec)};
const far=(r,i=0)=>Math.hypot(r.at(-1)[i]-r[0][i],r.at(-1)[i+1]-r[0][i+1]),most=(r,i=0)=>Math.max(...r.slice(1).map((b,n)=>Math.hypot(b[i]-r[n][i],b[i+1]-r[n][i+1])));
const under=(r,x,y,u)=>[(x-1280)/u/r[2]+r[0],(y-720)/u/r[2]+r[1]],u=await p.evaluate(()=>+getComputedStyle(document.querySelector('#app')).zoom),near=(a,b,d)=>Math.hypot(a[0]-b[0],a[1]-b[1])<d;
await p.mouse.move(1500,600);let r=await film(()=>p.mouse.wheel(0,-100));const steps=new Set(r.map(q=>q[2])).size;ok(`one notch of the wheel takes several frames (${steps})`,steps>4&&Math.abs(r.at(-1)[2]/r[0][2]-Math.exp(.15))<.001);
ok('and the place under the mouse stays there, in every frame',r.every(q=>near(under(q,1500,600,u),under(r[0],1500,600,u),.5)));
const m=await p.locator('#mini').boundingBox();r=await film(()=>p.mouse.click(m.x+m.width*.8,m.y+m.height*.2));ok('the small map glides there',far(r)>300&&most(r)<far(r)*.45);
r=await film(()=>p.keyboard.press('KeyH'));ok('H glides home',far(r)>300&&most(r)<far(r)*.45);
await p.keyboard.press('KeyC');await w(100);r=await film(()=>p.keyboard.press('KeyH'));ok('coming from the city, the map is there at once',new Set(r.slice(-20).map(q=>q[0])).size===1);
await p.mouse.click(m.x+m.width*.8,m.y+m.height*.2);await w(60);await p.mouse.move(1300,500);await p.mouse.down();r=await film(()=>p.mouse.up(),300);ok('pressing the ground stops a glide',far(r)<1);await p.keyboard.press('KeyH');await w(800);await p.evaluate(()=>document.querySelector('[data-a=close]')?.click());
await p.mouse.move(1500,300);await p.mouse.down();r=await film(async()=>{for(let i=1;i<=30;i++){await p.mouse.move(1500-i*4,300);await w(16)}},100);ok('a drag starts without a skip',far(r)>50&&most(r)*r[0][2]*u<30);
const held=under(r.at(-1),1380,300,u);await p.mouse.wheel(0,-100);await w(400);await p.mouse.move(1370,300);await p.mouse.move(1380,300);await w(100);r=await p.evaluate(()=>rec.slice(-1));ok('and keeps hold of the ground while zooming',near(under(r[0],1380,300,u),held,2));await p.mouse.up();
await p.keyboard.press('KeyC');await w(700);await p.mouse.move(1300,700);r=await film(()=>p.mouse.wheel(0,-100));const spot=(q,x,y)=>[(x/u-q[3])/q[5],(y/u-q[4])/q[5]];ok('in the city the wheel zooms around the mouse',r.at(-1)[5]>r[0][5]*1.1&&r.every(q=>near(spot(q,1300,700),spot(r[0],1300,700),.5)));await shot(p,'pcCityZoom');
await p.mouse.wheel(0,3000);await w(700);const seen=await p.evaluate(()=>{const b=HF.G.lords[0].bl.map(b=>({p:b.p,x:HF.town.x+HF.spot(b.p)[0]*HF.town.s,y:HF.town.y+HF.spot(b.p)[1]*HF.town.s}));b.sort((a,c)=>a.x-c.x);const e=b.filter(q=>q.x>400&&q.x<900&&q.y>200&&q.y<700);return{a:e[0].p,b:b.at(-1).p}});
r=await film(()=>p.evaluate(p=>HF.openSheet('b',p),seen.a));ok('opening a building in view leaves the city where it is',far(r,3)<1);
const worst=await p.evaluate(()=>{let bad=[];for(const b of HF.G.lords[0].bl)bad.push(b.p);return bad});let hid=[];for(const q of worst){await p.evaluate(p=>HF.openSheet('b',p),q);await w(500);const o=await p.evaluate(q=>{const u=+getComputedStyle(document.querySelector('#app')).zoom,s=document.querySelector('#sheet').getBoundingClientRect(),d=document.querySelector('#heroes').getBoundingClientRect(),x=(HF.town.x+HF.spot(q)[0]*HF.town.s)*u;return x<s.left&&x>d.right},q);if(!o)hid.push(q)}
ok('and the panel never covers the building it is about'+(hid.length?': '+hid:''),!hid.length);await shot(p,'pcCityPanel');
await p.keyboard.press('Escape');await p.evaluate(()=>HF.setView('map'));
// The ring around the player's army, a picture of 180 by 114, shows where it is drawn.
const still=await p.evaluate(()=>new Promise(done=>{const l=HF.G.lords[0],a=HF.send(l,l.heroes[0].k,{i:10,a:0,c:0,t:0},{k:'pt',x:l.x+400,y:l.y-300})||HF.G.armies.find(a=>!a.o),P=CanvasRenderingContext2D.prototype,o=P.drawImage;let d=null,n=0;P.drawImage=function(c,x,y,...q){if(c.width===180&&c.height===114)d=[x,y];return o.call(this,c,x,y,...q)};const seen=[],f=()=>{if(d)seen.push(d);d=null;if(seen.length<60&&++n<600)return requestAnimationFrame(f);P.drawImage=o;if(seen.length<60)return done(99);done(seen.slice(11).filter((v,i)=>Math.hypot(v[0]-seen[i+10][0],v[1]-seen[i+10][1])<.001).length)};requestAnimationFrame(f)}));ok('a marching army moves in every frame ('+still+' still)',still<4);
await p.context().close()}

// The Barracks upgrade and the first troops need no scrolling, over the map and in the city. Keys fit on their buttons, and so does the Keys page.
await Promise.all([[1180,620],[1440,810],[2560,1440]].map(async([w,h])=>{const p=await start(w,h);await go(p);const bad=[];
  for(const v of ['map','town'])for(const wood of [9000,2])for(const k of ['t','b']){await p.evaluate(([v,wood])=>{const l=HF.G.lords[0];l.b.keep=l.bl.find(x=>x.k==='keep').l=9;l.bl.find(x=>x.k==='barracks').l=8;l.res={f:9000,w:wood,s:9000};HF.setView(v)},[v,wood]);await p.keyboard.press(k);await p.waitForTimeout(200);await shot(p,`pc${w}${v}${k}${wood}`);
    bad.push(...await over(p),...await p.evaluate(()=>{const s=document.querySelector('#sheet'),z=s.getBoundingClientRect();return[...[...s.querySelectorAll('.up button,[data-t=i] button')].filter(e=>e.getBoundingClientRect().bottom>z.bottom).map(e=>e.textContent+' is below the edge'),...[...document.querySelectorAll('#sheet button,#heroes button')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent+' is too long')]}))}
  await p.evaluate(()=>HF.menu('help'));await p.click('.seg button:last-child');await shot(p,`pc${w}keys`);if(await p.evaluate(()=>{const m=document.querySelector('#menu');return m.scrollHeight>m.clientHeight+1}))bad.push('the Keys page scrolls');
  ok(`${w} by ${h}: Barracks, build list and keys fit${bad.length?': '+[...new Set(bad)].join(', '):''}`,!bad.length);await p.context().close()}));

// The tour's fight, played with the mouse.
{const p=await start(1440,810,'{"tiers":6,"toured":1,"mus":false}'),w=t=>p.waitForTimeout(t);await p.click('[data-m=help]');await shot(p,'pcHelp');await p.click('[data-m=tour]');await w(400);await shot(p,'pcTour1');
await p.evaluate(()=>{HF.G.tour.at='camp'});await p.click('#tBox [data-t=next],#tBox [data-t=ask]').catch(()=>{});await p.evaluate(()=>{HF.G.tour.at='camp'});await w(2500);
await shot(p,'pcTour2');ok('the tour talks about clicking',/Click/.test(await p.innerText('#tBox')));await p.click('#heroes [data-h=bram]');await w(700);ok('and then right-clicking',/right-click/.test(await p.innerText('#tBox')));await shot(p,'pcTour3');
const c=await at(p,g=>g.sites.filter(s=>s.k==='camp'&&!s.back).sort((a,b)=>Math.hypot(a.x-300,a.y-1490)-Math.hypot(b.x-300,b.y-1490))[0]);await p.mouse.click(c.x,c.y,{button:'right'});await w(400);
ok('which sends the army',await p.evaluate(()=>HF.G.armies.some(a=>!a.o&&a.tg.k==='site')||!!document.querySelector('#sheet [data-a=march]')));await p.context().close()}

{const c=await b.newContext({viewport:{width:1366,height:1024},isMobile:true,hasTouch:true}),p=await c.newPage();await p.goto(url);ok('a tablet keeps the touch layout',await p.evaluate(()=>!document.querySelector('#app').classList.contains('pc')));await c.close()}
ok('no errors'+(errs.length?': '+[...new Set(errs)].join('; '):''),!errs.length);await b.close()})();
