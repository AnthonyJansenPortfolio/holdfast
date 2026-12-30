// Checks the city: room for every building, no Market, no bonus for neighbors, and old saves with a Market.
// Usage: node tools/city.js [screenshot folder]   (keep the folder outside the repo)
const path=require('path'),{chromium}=require('playwright'),out=process.argv[2];
(async()=>{const b=await chromium.launch(),errs=[],ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,c?'':JSON.stringify(x));if(!c)process.exitCode=1};
const open=async o=>{const c=await b.newContext(o),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(4000);await p.addInitScript(()=>localStorage.getItem('holdfast.opt.v1')||localStorage.setItem('holdfast.opt.v1','{"tiers":6,"toured":1}'));await p.goto('file://'+path.resolve(__dirname,'../index.html'));return p};
const p=await open({viewport:{width:874,height:402},isMobile:true,hasTouch:true}),W=ms=>p.waitForTimeout(ms),shot=async(q,n)=>{if(out)await q.screenshot({path:path.join(out,n+'.png')})};
// Room for everything
let r=await p.evaluate(()=>{const need=Object.values(HF.BL).reduce((s,x)=>s+(x.d?x.max:0),0);HF.newGame(1);const l=HF.G.lords[0],keep=l.bl.find(x=>x.k==='keep'),rich=()=>{l.res={f:1e6,w:1e6,s:1e6}},left=()=>Object.keys(HF.BL).filter(k=>HF.BL[k].d&&l.bl.filter(x=>x.k===k).length<HF.BL[k].max);
 const done=()=>{for(const q of l.q)l.bl.find(x=>x.p===q.p).l++;l.q=[];l.b.keep=keep.l};let stuck=[],all=0;
 // The worst case: fill every plot at once with the first thing on the list, and never tear anything down.
 for(let n=1;n<=15;n++){keep.l=l.b.keep=n;const news=Object.keys(HF.BL).filter(k=>HF.BL[k].at===n&&n>1),room=HF.plots(l)-l.bl.filter(x=>x.p>=0).length;if(room<news.length)stuck.push(n);
  for(let i=0;i<HF.plots(l);i++)if(!HF.at(l,i)){const k=left().find(k=>{rich();return HF.place(l,k,i)});if(k)done()}if(!left().length&&!all)all=n}
 return{need,plots:HF.PLOT.length,stuck,all,left:left(),n:l.bl.filter(x=>x.p>=0).length}});
ok('every building fits, without tearing anything down',r.need===r.plots&&!r.left.length&&r.n===r.need,r);ok('and all of them by Keep level 8',r.all===8,r);ok('a new kind always finds a free plot when it unlocks',!r.stuck.length,r);
r=await p.evaluate(()=>[1,2,7,8,9,15].map(n=>HF.plots({b:{keep:n}})).join());ok('two plots for each Keep level',r==='8,10,20,22,22,22',r);
r=await p.evaluate(()=>HF.PLOT.slice(0,18).join(' '));ok('the first 18 plots are where they always were',r==='-175,8 175,8 -108,-82 108,-82 -112,104 112,104 -182,165 183,165 -316,95 316,95 -365,0 365,0 -316,-95 316,-95 -209,-156 209,-156 -76,-186 76,-186',r);
// A full city, by touch and by mouse
const full=q=>q.evaluate(()=>{HF.newGame(1);const l=HF.G.lords[0];l.bl.find(x=>x.k==='keep').l=l.b.keep=12;for(const x of l.bl)x.l=12;for(const k in HF.BL)while(l.bl.filter(x=>x.k===k).length<HF.BL[k].max){let i=0;while(HF.at(l,i))i++;l.bl.push({k,l:12,p:i})}l.res={f:900,w:900,s:900};HF.begin();HF.setView('town')});
const taps=(q,touch)=>q.evaluate(async touch=>{const bad=[],cv=document.getElementById('cv'),z=+getComputedStyle(document.getElementById('app')).zoom||1;for(let i=-2;i<HF.PLOT.length;i++){const [a,c]=HF.spot(i),x=(HF.town.x+a*HF.town.s)*z,y=(HF.town.y+(c-14)*HF.town.s)*z;
 for(const t of ['pointerdown','pointerup'])cv.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,pointerId:7,bubbles:true,button:0,pointerType:touch?'touch':'mouse'}));await new Promise(r=>setTimeout(r,30));const s=document.getElementById('sheet'),k=HF.at(HF.G.lords[0],i).k;if(s.hidden||!s.innerText.includes(HF.BL[k].n))bad.push(i+k);
 document.querySelector('[data-a=close]').click();HF.tc.x=0;HF.tc.y=20;for(let n=0,was;n<40&&was!==(was=[HF.town.x,HF.town.y].map(Math.round).join());n++)await new Promise(r=>setTimeout(r,60))}return bad},touch);
await full(p);await W(900);await shot(p,'city-phone');await p.evaluate(()=>{HF.tc.z=.1});await W(700);await shot(p,'city-phone-far');
r=await taps(p,true);ok('every building in a full city can be tapped, even zoomed out',!r.length,r);
r=await p.evaluate(()=>{const s=HF.town.s,o=[];for(let i=0;i<HF.PLOT.length;i++)for(let j=0;j<i;j++){const d=Math.hypot(HF.PLOT[i][0]-HF.PLOT[j][0],HF.PLOT[i][1]-HF.PLOT[j][1])*s;if(d<50)o.push([i,j,Math.round(d)])}return o});ok('plots are at least 50 points apart there',!r.length,r);
const m=await open({viewport:{width:2560,height:1440}});await full(m);await m.waitForTimeout(900);await shot(m,'city-pc');r=await taps(m,false);ok('and clicked on a computer',!r.length,r);await m.close();
// No Market, no neighbors
r=await p.evaluate(()=>{HF.newGame(1);HF.begin();HF.setView('town');const l=HF.G.lords[0];l.res={f:900,w:900,s:900};HF.openSheet('n',6);const list=document.getElementById('sheet').innerText;HF.openSheet('b',0);const farm=document.getElementById('sheet').innerText;return{kind:!!HF.BL.market,list,farm}});
ok('there is no Market to build',!r.kind&&!/Market|Swap/.test(r.list),r.list);ok('nothing talks about neighbors',!/% here|other |eighbor/.test(r.list)&&!/eighbor|other farms/.test(r.farm),r);
r=await p.evaluate(()=>{const f=k=>{HF.newGame(1);const l=HF.G.lords[0];l.bl=l.bl.filter(x=>x.p<0);k.forEach((p,i)=>l.bl.push({k:'farm',l:5,p}));return+HF.rate(l,'f').toFixed(3)};
 HF.newGame(1);return{near:f([0,4,6,8]),far:f([0,3,9,17]),want:+(.3+4*1.1*(1.05+.75*5)*(1+HF.gp(HF.G.lords[0],'tam'))).toFixed(3)}});ok('a farm makes the same anywhere, 10% above the old base',r.near===r.far&&r.near===r.want,r);
r=await p.evaluate(()=>{HF.newGame(3);const G=HF.G;G.auto=1.5;for(let i=0;i<24000&&!G.over;i++)HF.step(.1);return G.lords.filter(l=>l.alive).map(l=>{const ps=l.bl.map(x=>x.p);return{n:ps.length,twice:new Set(ps).size!==ps.length,over:ps.some(p=>p>=HF.plots(l))}})});ok('rivals fill their cities by the same rules',r.every(x=>x.n>12&&!x.twice&&!x.over),r);
// Old saves. A level 3 Market costs 110+110+165 wood and 60+60+90 stone; the level on the way comes back too.
const old=(lv,busy)=>p.evaluate(async([lv,busy])=>{HF.newGame(1);const g=JSON.parse(JSON.stringify(HF.G));g.v=7;for(const l of [g.lords[0],g.lords[2]]){l.bl.find(x=>x.k==='keep').l=l.b.keep=3;l.bl.push({k:'farm',l:2,p:6},{k:'market',l:lv,p:7},{k:'hosp',l:1,p:8});l.b.market=lv;l.res={f:500,w:900,s:900};l.q=[{p:6,t:5,tot:9}];if(busy)l.q.push({p:7,t:4,tot:12})}
 const raw=JSON.stringify(g),code=await HF.encode(raw),viaCode=HF.migrate(JSON.parse(await HF.decode(code)));localStorage.setItem('holdfast.save.v1',raw);const loaded=HF.load(),G=HF.G,view=l=>({w:l.res.w,s:l.res.s,f:l.res.f,q:l.q.map(q=>q.p).join(),bl:l.bl.map(x=>x.k+x.l+'@'+x.p).join(' '),b:'market'in l.b,free:!HF.at(l,7)}),you=view(G.lords[0]),riv=view(G.lords[2]);
 const kept=!!localStorage.getItem('holdfast.save.before-v8'),same=JSON.stringify(viaCode.lords)===JSON.stringify(G.lords);const l=G.lords[0];l.q=[];const again=HF.place(l,'mill',7);HF.begin();HF.setView('town');for(let i=0;i<3000;i++)HF.step(.1);return{loaded,v:G.v,you,riv,kept,same,again,fine:isFinite(l.res.f)&&l.bl.find(x=>x.p===7).l>0}},[lv,busy]);
const city='farm1@0 mill1@1 barracks1@2 quarry1@3 store1@4 smithy1@5 keep3@-1 walls1@-2 farm2@6 hosp1@8';
const check=(n,r,w,s)=>{ok(n+' loads, and its plot is free',r.loaded&&r.v===8&&r.kept&&r.you.free&&!r.you.b&&r.you.bl===city&&r.you.q==='6'&&r.riv.free&&r.riv.q==='6'&&r.riv.bl===city,r);ok(n+' gives back all it cost',r.you.w===w&&r.you.s===s&&r.you.f===500&&r.riv.w===w,r.you);ok(n+' works as a save code and plays on',r.same&&r.again&&r.fine,r)};
check('a save with a Market',await old(3,false),900+385,900+210);check('a save with a Market being built',await old(0,true),1010,960);check('a save with a Market being upgraded',await old(1,true),1120,1020);
ok('no page errors',!errs.length,errs);await b.close()})();
