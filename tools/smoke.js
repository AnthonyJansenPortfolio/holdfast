// Smoke test on an iPhone 16 Pro screen (874x402), then held upright, where the game turns itself.
// Usage: node tools/smoke.js [screenshot folder]   (keep the folder outside the repo)
const path=require('path'),{chromium}=require('playwright'),out=process.argv[2];
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:874,height:402},isMobile:true,hasTouch:true}),errs=[];p.setDefaultTimeout(4000);
p.on('pageerror',e=>errs.push(e.message));
const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)process.exitCode=1},shot=async n=>{if(out)await p.screenshot({path:path.join(out,n+'.png')})},w=t=>p.waitForTimeout(t);
const scr=(x,y)=>p.evaluate(([x,y])=>{const c=HF.cam;return[(x-c.x)*c.z+innerWidth/2,(y-c.y)*c.z+innerHeight/2]},[x,y]);
const drag=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await p.mouse.move(...b,{steps:4})};
await p.addInitScript(()=>localStorage.getItem('holdfast.opt.v1')||localStorage.setItem('holdfast.opt.v1','{"tiers":6,"toured":1}'));await p.goto(await require('./serve.js')());await w(900);await shot('1menu');
await p.tap('[data-m=new]');await p.tap('[data-m=start]');await p.tap('[data-m=teamlead]');await p.tap('[data-m=teamgo]');await w(500);await shot('2map');
const n=await p.evaluate(()=>{const l=HF.G.lords[0],n=HF.G.nodes.filter(n=>n.r==='w').sort((a,b)=>Math.hypot(a.x-l.x,a.y-l.y)-Math.hypot(b.x-l.x,b.y-l.y))[0];return{x:n.x,y:n.y,id:n.id,cx:l.x,cy:l.y}});
await drag(await scr(n.cx,n.cy),await scr(n.x,n.y));await w(200);await shot('3drag');await p.mouse.up();await w(200);
ok('drag from city opens the march panel',await p.isVisible('[data-a=march]'));await shot('4send');await w(250);
await p.tap('[data-a=march]');await w(300);ok('army is out',await p.evaluate(()=>HF.G.armies.some(a=>a.o===0)));
const h=await p.locator('[data-h=bram]').boundingBox(),camp=await p.evaluate(()=>{const l=HF.G.lords[0],s=HF.G.sites.filter(s=>s.k==='camp').sort((a,b)=>Math.hypot(a.x-l.x,a.y-l.y)-Math.hypot(b.x-l.x,b.y-l.y))[0];return[s.x,s.y]});
await p.evaluate(([x,y])=>{HF.cam.x=x;HF.cam.y=y},camp);await w(100);
await drag([h.x+30,h.y+30],await scr(...camp));await p.mouse.up();await w(200);ok('dragging a hero card opens the march panel',await p.isVisible('[data-a=march]'));await w(250);await p.tap('[data-a=march]');
await w(9000);await shot('5fight');
const a=await p.evaluate(()=>{const a=HF.G.armies.find(a=>a.o===0);if(!a)return null;HF.cam.x=a.x;HF.cam.y=a.y;return a.id});
if(a){await w(60);const q=await p.evaluate(i=>{const a=HF.G.armies.find(x=>x.id===i);return[a.x,a.y]},a),s=await scr(...q);await drag([s[0],s[1]-8],[s[0]+150,s[1]-60]);await p.mouse.up();await w(100);ok('army can be redirected',await p.evaluate(i=>{const a=HF.G.armies.find(x=>x.id===i);return !!a&&(a.tg.k!=='node'||a.st==='go')},a))}
await p.tap('[data-r=s]');await w(450);await shot('5b_fetch');ok('tapping a resource suggests a trip or says why not',await p.isVisible('[data-a=march]')||await p.evaluate(()=>document.querySelector('#toast').children.length>0));if(await p.isVisible('[data-a=close]'))await p.tap('[data-a=close]');
const adv=await p.evaluate(()=>{const l=HF.G.lords[0],keep={...l.tr},out=l.heroes.map(h=>h.out);l.heroes.forEach(h=>h.out=0);l.tr={i:200,a:200,c:200};const s=HF.G.sites.find(s=>s.k==='camp'&&!s.back),was=s.u,r={};for(const t of ['i','a','c']){s.u={i:0,a:0,c:0};s.u[t]=40;const b=HF.best({k:'site',id:s.id},'saca');r[t]=Object.entries(b.u).sort((x,y)=>y[1]-x[1])[0][0]}s.u=was;l.tr=keep;l.heroes.forEach((h,i)=>h.out=out[i]);return r});
ok('best army counters the enemy',adv.i==='a'&&adv.a==='c'&&adv.c==='i');
await p.tap('#bView');await w(500);await shot('6town');
await p.evaluate(()=>{const l=HF.G.lords[0];for(const r in l.res)l.res[r]=900});
const tp=await p.evaluate(()=>[HF.town.x+HF.PLOT[2][0]*HF.town.s,HF.town.y+(HF.PLOT[2][1]-18)*HF.town.s]);await p.tap('#cv',{position:{x:tp[0],y:tp[1]}});await w(450);await shot('7barracks');ok('opening tap does not press Upgrade',await p.evaluate(()=>!HF.G.lords[0].q.length));ok('building panel opens',await p.isVisible('[data-a=build]'));
if(await p.isVisible('[data-a=build]')){await p.tap('[data-a=build]');await w(300);ok('building starts',await p.evaluate(()=>!!HF.G.lords[0].q.length))}
if(await p.isVisible('[data-a=train]')){await p.locator('[data-a=train]').nth(1).tap();ok('training starts',await p.evaluate(()=>!!HF.G.lords[0].tq))}
await p.tap('[data-a=close]');await w(500);const tapPlot=async i=>{const q=await p.evaluate(i=>[HF.town.x+HF.PLOT[i][0]*HF.town.s,HF.town.y+(HF.PLOT[i][1]-14)*HF.town.s],i);await p.tap('#cv',{position:{x:q[0],y:q[1]}});await w(500)};
await p.evaluate(()=>{HF.G.lords[0].q=[];HF.tc.x=100;HF.tc.y=90});await w(600);await tapPlot(7);await shot('7b_plot');ok('an empty plot offers buildings',await p.isVisible('[data-a=place][data-v=farm]'));
await p.tap('[data-a=place][data-v=farm]');ok('a second farm is being built',await p.evaluate(()=>HF.G.lords[0].bl.filter(x=>x.k==='farm').length===2));await p.tap('[data-a=close]');
await p.evaluate(()=>{HF.tc.x=0;HF.tc.y=20});await w(700);await shot('7c_town');ok('farms, mills and quarries fill the stores by themselves',await p.evaluate(()=>{const l=HF.G.lords[0],was=l.res;l.res={f:100,w:100,s:100};for(let i=0;i<100;i++)HF.step(.1);const r=l.res;l.res=was;return r.f>110&&r.w>110&&r.s>110}));
await p.evaluate(()=>{HF.G.auto=true;for(let i=0;i<15000;i++)HF.step(.1);HF.G.auto=false});await p.tap('[data-a=close]').catch(()=>{});await w(400);await shot('8latetown');
await p.tap('#bView');await p.evaluate(()=>{HF.cam.z=.55;HF.cam.x=700;HF.cam.y=1100});await w(400);await shot('9late');
await p.evaluate(()=>{const c=HF.G.sites.find(s=>s.k==='crown');HF.cam.x=c.x;HF.cam.y=c.y;HF.cam.z=1});await w(300);await shot('10crown');
await p.setViewportSize({width:402,height:874});await w(400);
const box=await p.evaluate(()=>[document.querySelector('#app').clientWidth,document.querySelector('#app').clientHeight]);ok('held upright, the game stays horizontal',box[0]===874&&box[1]===402);
const T=([x,y])=>[402-y,x],sc2=(x,y)=>p.evaluate(([x,y])=>{const c=HF.cam;return[(x-c.x)*c.z+437,(y-c.y)*c.z+201]},[x,y]);
await p.evaluate(()=>{const G=HF.G,l=G.lords[0];G.armies=G.armies.filter(a=>a.o);for(const h of l.heroes)h.out=0;for(const k in l.tr)l.tr[k]=40;for(const n of G.nodes){n.back=0;n.amt=400}HF.cam.x=l.x+130;HF.cam.y=l.y-120;HF.cam.z=.8});await w(100);
await drag(T(await sc2(n.cx,n.cy)),T(await sc2(n.x,n.y)));await w(150);await shot('11upright');await p.mouse.up();await w(500);ok('drag works held upright',await p.isVisible('[data-a=march]'));
await p.tap('[data-a=edit]');await w(100);const sl=await p.locator('#r_i').boundingBox(),v0=await p.inputValue('#r_i');await drag([sl.x+sl.width/2,sl.y+sl.height*.5],[sl.x+sl.width/2,sl.y+6]);await p.mouse.up();ok('slider works held upright',await p.inputValue('#r_i')!==v0);
await p.tap('[data-a=march]');await w(200);ok('march works held upright',await p.evaluate(()=>HF.G.armies.some(a=>a.o===0)));
await p.setViewportSize({width:874,height:402});await w(200);await p.evaluate(()=>{const l=HF.G.lords[0];l.mat={iron:99,hide:99,gem:99};l.res={f:9999,w:9999,s:9999};l.heroes[3].g={}});await p.tap('[data-h=saca]');await w(450);await shot('12hero');await p.tap('[data-a=slot][data-v=weapon]');await w(450);await shot('12gear');if(await p.isEnabled('[data-a=forge][data-v=sickle]'))await p.tap('[data-a=forge][data-v=sickle]');ok('gear is forged and worn',await p.evaluate(()=>(HF.G.lords[0].heroes[3].g.weapon||{}).k==='sickle'));await p.tap('[data-a=close]');
await w(300);ok('iron, hide and gems show in the top bar',await p.evaluate(()=>['iron','hide','gem'].every(m=>{const l=HF.G.lords[0];return document.querySelector(`#top [data-r=${m}] b`).textContent===String(Math.floor(l.mat[m]))})));
await p.tap('[data-r=gem]');await w(450);await shot('12gems');ok('tapping gems suggests a bandit camp or says why not',await p.isVisible('#sheet')||await p.evaluate(()=>document.querySelector('#toast').children.length>0));if(await p.isVisible('[data-a=close]'))await p.tap('[data-a=close]');
await p.tap('#bPause');await w(200);ok('pause opens',await p.isVisible('[data-m=resume]'));
await p.tap('[data-m=codes]');await w(500);await shot('12codes');const code=await p.evaluate(()=>HF.encode(JSON.stringify(HF.G))),was=await p.evaluate(()=>[HF.G.t,HF.G.lords[0].bl.length].join());console.log('  code length',code.length);
await p.evaluate(()=>{HF.G.t=1});await p.fill('#xCode',code.slice(0,-40));await p.tap('[data-m=paste]');await w(200);ok('a cut-off code is refused',/missing/.test(await p.textContent('#xMsg')));
await p.fill('#xCode',code);await p.tap('[data-m=paste]');await w(300);ok('a save code brings the game back',await p.evaluate(w=>Math.abs(HF.G.t-w.split(',')[0])<5&&HF.G.lords[0].bl.length==w.split(',')[1],was));await p.tap('#bPause');await w(200);
await p.reload();await w(500);await p.tap('[data-m=cont]');await w(400);ok('save is restored',await p.evaluate(()=>HF.G.t>1400));
await p.evaluate(()=>{const G=HF.G,l=G.lords;l[1].alive=true;l[1].tq=null;l[2].alive=l[3].alive=false;l[0].heroes[0].lv=9;l[1].wall=1;l[1].mil=0;l[1].tr={i:0,a:0,c:0};G.armies=[{id:99999,o:0,h:'bram',x:l[1].x,y:l[1].y+30,u:{i:90,a:90,c:90},n0:270,lost:{i:0,a:0,c:0},load:{f:0,w:0,s:0},st:'go',tg:{k:'city',id:1},rage:0,sh:0,hit:0,ht:-99,face:1,ph:0}]});await w(2200);
await shot('13win');ok('taking the last city wins',await p.isVisible('[data-m=sail]'));await p.tap('[data-m=sail]');await p.tap('[data-m=destgo]');await p.tap('[data-m=teamlead]');await p.tap('[data-m=teamgo]');await w(400);ok('heroes sail to island 2',await p.evaluate(()=>HF.G.isl===2&&HF.LORDS[1].n==='Genghis Khan'&&HF.G.lords[0].heroes[0].lv>=9));
await p.tap('[data-h=bram]');await w(450);await shot('14perk');const np=()=>p.evaluate(()=>Object.values(HF.G.lords[0].heroes[0].p).reduce((a,b)=>a+b,0)),p0=await np();await p.tap('[data-a=perk]');ok('a perk can be picked',await np()===p0+1);
ok('no page errors',!errs.length);if(errs.length)console.log(errs.slice(0,5));await b.close()})();
