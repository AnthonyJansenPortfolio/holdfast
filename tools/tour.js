// Plays the whole tour by doing only what its hand points at: sideways, held upright, on the practice island with a saved game, and with a mouse on a computer.
// Also checks at every step that the talk box covers neither the target nor an open panel.
// Usage: node tools/tour.js [screenshot folder]   (keep the folder outside the repo)
const path=require('path'),{chromium}=require('playwright'),out=process.argv[2];
(async()=>{const b=await chromium.launch(),url=await require('./serve.js')();
const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)process.exitCode=1};
async function play(name,upright,saved,pc){
  const cx=await b.newContext(pc?{viewport:{width:1440,height:810}}:{viewport:upright?{width:402,height:874}:{width:874,height:402},isMobile:true,hasTouch:true}),p=await cx.newPage(),w=t=>p.waitForTimeout(t),tap=q=>pc?p.click(q):p.tap(q),touch=(x,y,o)=>pc?p.mouse.click(x,y,o):p.touchscreen.tap(x,y),errs=[];p.setDefaultTimeout(4000);
  p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(()=>localStorage.getItem('holdfast.opt.v1')||localStorage.setItem('holdfast.opt.v1','{"tiers":6,"spd":3}'));
  await p.goto(url);await p.addStyleTag({content:'#app{--sl:45px!important;--sr:45px!important;--sb:21px!important}'});await w(500);
  if(saved){await p.evaluate(()=>{HF.newGame(4);HF.G.t=777;localStorage.setItem('holdfast.save.v1',JSON.stringify(HF.G))});await tap('[data-m=help]');await w(100);if(out)await p.screenshot({path:path.join(out,name+'-help.png')});await tap('[data-m=tour]')}
  else{await tap('[data-m=new]');await tap('[data-m=start]')}
  const T=([x,y])=>upright?[402-y,x]:[x,y],seen=[],bad=[];let last='',n=0,wandered=0;
  for(const t0=Date.now();Date.now()-t0<75000;){
    await w(380);
    const s=await p.evaluate(()=>{const G=HF.G,q=i=>document.getElementById(i),R=e=>{const r=e.getBoundingClientRect();return innerHeight>innerWidth?{x:r.top,y:innerWidth-r.right,w:r.height,h:r.width}:{x:r.left,y:r.top,w:r.width,h:r.height}};
      if(!G.tour||!HF.tv||q('tour').hidden)return null;const vis=e=>!e.hidden&&e.style.display!=='none';
      return{id:G.tour.at,hand:vis(q('tHand')),fly:!!HF.tv.fly,read:HF.tv.read,text:q('tBox').querySelector('p').textContent,box:R(q('tBox')),hole:vis(q('tHole'))?R(q('tHole')):null,drop:vis(q('tDrop'))?R(q('tDrop')):null,sheet:q('sheet').hidden?null:R(q('sheet')),st:HF.G.t}});
    if(!s){if(await p.evaluate(()=>!HF.G.tour))break;continue}
    if(s.fly&&s.id!=='fight')continue;
    if(!seen.includes(s.id))seen.push(s.id);
    const lap=(a,b)=>a&&b?Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)):0;
    if(lap(s.box,s.hole)>60||lap(s.box,s.drop)>60||lap(s.box,s.sheet)>60||s.box.x<(pc?0:44)||s.box.y<0||s.box.y+s.box.h>(pc?810:402))bad.push(s.id+': '+s.text);
    if(s.text!==last){last=s.text;if(out)await p.screenshot({path:path.join(out,`${name}-${String(++n).padStart(2,'0')}-${s.id}.png`)})}
    if(s.id==='up'&&!wandered&&!s.sheet){wandered=1;await p.evaluate(()=>{HF.setView('map');HF.openSheet('h','bram')});await w(400);await tap('#sheet [data-a=close]');continue} // wander off once
    if(s.read){await tap('#tBox .yes');continue}
    if(!s.hole||!s.hand)continue;
    const c=r=>T([r.x+r.w/2,r.y+r.h/2]);
    if(s.drop){const a=c(s.hole),z=c(s.drop);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+z[0])/2,(a[1]+z[1])/2,{steps:4});await p.mouse.move(...z,{steps:4});await p.mouse.up()}
    else if(s.id==='look')await touch(...T([s.hole.x+s.hole.w*.8,s.hole.y+s.hole.h*.25]));
    else await touch(...c(s.hole),/right-click/.test(s.text)?{button:'right'}:{});
  }
  const all=await p.evaluate(()=>HF.TOUR.map(s=>s.id)),e=await p.evaluate(()=>({tour:HF.G.tour,camps:HF.G.st.camps,bl:HF.G.lords[0].bl.length,t:HF.G.t,opt:JSON.parse(localStorage.getItem('holdfast.opt.v1')).toured,save:JSON.parse(localStorage.getItem('holdfast.save.v1'))}));
  ok(`${name}: every step comes up (${seen.length} of ${all.length}${seen.length<all.length?', stuck at '+last:''})`,seen.join()===all.join());
  ok(`${name}: the talk box never covers what it points at${bad.length?'\n     '+[...new Set(bad)].join('\n     '):''}`,!bad.length);
  ok(`${name}: the tour ends and is remembered`,!e.tour&&e.opt===1);
  if(saved)ok(`${name}: the saved game comes back untouched`,e.t>=777&&e.t<790&&e.save.diff===4&&!e.save.tour);
  else ok(`${name}: the same game goes on, camp beaten and farm built (${Math.round(e.t)} game seconds)`,e.camps>0&&e.bl===9&&!e.save.tour);
  if(!upright&&!saved){await w(1500);await p.reload();await w(400);await tap('[data-m=new]');await tap('[data-m=start]');await tap('[data-m=teamlead]');await tap('[data-m=teamgo]');await w(400);ok('the next new game starts without a tour',await p.evaluate(()=>!HF.G.tour&&document.getElementById('tour').hidden))}
  if(out)await p.screenshot({path:path.join(out,name+'-end.png')});
  ok(`${name}: no page errors`,!errs.length);if(errs.length)console.log(errs.slice(0,4));await cx.close();
}
await Promise.all([play('sideways',false,false),play('upright',true,false),play('practice',false,true),play('mouse',false,false,true)]);await b.close()})();
