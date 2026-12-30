// Checks that every menu fits an iPhone 16 Pro held sideways without scrolling, with its safe areas and the longest texts.
// Usage: node tools/menus.js [screenshot folder]   (keep the folder outside the repo)
const path=require('path'),{chromium}=require('playwright'),out=process.argv[2];
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:874,height:402},isMobile:true,hasTouch:true}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(4000);
await p.addInitScript(()=>localStorage.setItem('holdfast.opt.v1','{"tiers":6,"toured":1,"diff":3}'));await p.goto('file://'+path.resolve(__dirname,'../index.html'));
await p.addStyleTag({content:'#app{--sl:45px!important;--sr:45px!important;--sb:21px!important}'});await p.evaluate(()=>document.fonts.ready);
const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)process.exitCode=1};
const fits=async n=>{const o=await p.evaluate(()=>{const m=document.getElementById('menu');return m.scrollHeight-m.clientHeight});ok(n+' fits'+(o>0?`, ${o} too tall`:''),o<=0);if(out)await p.screenshot({path:path.join(out,'menu-'+n.replace(/ /g,'-')+'.png')})};
const go=k=>p.evaluate(k=>HF.menu(k),k);
await fits('first start');await p.tap('[data-m=new]');await fits('new game, first');await p.tap('[data-m=start]');await fits('governor');await p.tap('[data-m=teamlead]');await fits('leaders');await p.tap('[data-m=teamgo]');
for(const to of ['sail','now']){await p.evaluate(to=>{const l=HF.G.lords[0];for(const h of [l.gov,...l.heroes]){h.lv=30;h.sr=5}HF.pickTeam(to)},to);await fits('governor, '+to);await p.tap('[data-m=teamlead]');await fits('leaders, '+to)}
await p.evaluate(()=>{HF.newGame(3);HF.begin()});
await p.evaluate(()=>{localStorage.setItem('holdfast.save.prev','{}');HF.G.free=1});await go('pause');await fits('pause');
await go('codes');await fits('save codes');await go('help');for(let i=0;i<6;i++){await p.tap(`[data-m=how][data-v="${i}"]`);await fits('help '+(i+1))}
for(const win of [true,false]){await p.evaluate(w=>{HF.G.free=0;HF.G.over={win:w,why:'Every rival city has fallen.'};HF.G.t=12345},win);await go('over');await fits(win?'victory':'defeat')}
for(const tw of [['home'],['winter'],['league'],['bandit'],['crown'],['winter','league']]){await p.evaluate(tw=>{HF.G.tw=tw;HF.G.isl=6;HF.G.troph=tw.length>1?['home','winter','league','bandit','crown']:['home','winter','league','bandit'].filter(k=>k!==tw[0]);HF.G.stars=2;HF.G.over={win:true,why:'Every rival city has fallen.'};HF.menu('over')},tw);await fits('victory on '+tw);await p.evaluate(()=>{HF.G.over=null});await go('pause');await fits('pause on '+tw)}
for(const troph of [[],['home','winter'],['home','winter','league','bandit','crown']]){await p.evaluate(t=>{HF.G.tw=['home'];HF.G.troph=t;HF.pickDest()},troph);await fits('where next, '+troph.length+' won')}
await p.evaluate(()=>{HF.newGame(3);HF.begin()});
await go('main');await fits('main');await p.tap('[data-m=new]');for(let i=0;i<6;i++){await p.tap(`[data-m=diff][data-v="${i}"]`);await fits('new game '+(i+1))}
for(let i=0;i<6;i++){await go('help');await p.tap(`[data-m=how][data-v="${i}"]`);await fits('help from menu '+(i+1))}
// Upgrading any building, and training in the Barracks, without scrolling: in every state it can be in.
await p.evaluate(()=>{HF.newGame(1);HF.begin();HF.setView('town')});
for(const [state,o] of Object.entries({'can upgrade':{},'most expensive':{lv:14,keep:14,res:1e6},'too expensive':{res:2},'short of one':{wood:2},'builders busy':{busy:1},'being upgraded':{self:1},'fully upgraded':{lv:15,keep:15,res:1e6},'training':{tq:1},'needs the Keep':{keep:3,lv:4},'before trebuchets':{keep:3,lv:2}}))for(const k of ['barracks','keep','walls','farm','smithy','armory','hall','hosp','store']){
 await p.evaluate(([k,o])=>{const l=HF.G.lords[0],r=o.res||9000;l.bl=l.bl.filter(x=>x.p<6);['smithy','armory','hall','hosp'].forEach((q,i)=>{l.bl.push({k:q,l:7,p:6+i})});for(const x of l.bl){x.l=x.k==='keep'?o.keep||9:o.lv||7;l.b[x.k]=x.l}l.res={f:r,w:o.wood||r,s:r};l.tr={i:120,a:80,c:45,t:9};
  const me=l.bl.find(x=>x.k===k);l.q=o.self?[{p:me.p,t:42,tot:60}]:o.busy?l.bl.filter(x=>x!==me).slice(0,3).map(x=>({p:x.p,t:60,tot:60})):[];l.tq=o.tq?{k:'i',n:40,p:0}:null;HF.openSheet('b',me.p)},[k,o]);
 const m=await p.evaluate(()=>{const s=document.querySelector('#sheet'),z=s.getBoundingClientRect(),see=q=>[...s.querySelectorAll(q)].map(e=>{const r=e.getBoundingClientRect();return r.top>=z.top&&r.bottom<=z.bottom&&r.width>40&&e.scrollWidth<=e.clientWidth+1});return{up:see('[data-a=build],[data-a=fetch],[data-live=bq]'),bar:!!s.querySelector('[data-live=bq]'),tr:see('[data-t=i] [data-a=train]'),kbd:s.querySelectorAll('kbd').length}});
 const up=m.bar||(state==='fully upgraded'?!m.up.length:m.up.length>0&&m.up.every(x=>x)),tr=k!=='barracks'||m.tr.length===3&&m.tr.every(x=>x);
 if(k==='barracks'||!up||!tr||m.kbd)ok(`${k}, ${state}: upgrade${k==='barracks'?' and first troops':''} without scrolling`,up&&tr&&!m.kbd);if(out&&k==='barracks')await p.screenshot({path:path.join(out,'barracks-'+state.replace(/ /g,'-')+'.png')})}
await p.evaluate(()=>{HF.newGame(1);HF.begin();HF.setView('town');const l=HF.G.lords[0];l.res={f:900,w:900,s:900};HF.openSheet('b',l.bl.find(x=>x.k==='barracks').p)});await p.waitForTimeout(400);await p.tap('#sheet .up [data-a=build]');ok('a tap upgrades the Barracks',await p.evaluate(()=>HF.G.lords[0].q.length===1));
await p.evaluate(()=>{const l=HF.G.lords[0];l.q=[];l.res={f:900,w:1,s:900};HF.openSheet('b',l.bl.find(x=>x.k==='barracks').p)});await p.waitForTimeout(400);await p.tap('#sheet .up [data-a=fetch][data-v=w]');ok('a tap on what is missing sends for it',await p.evaluate(()=>/Timber/.test(document.querySelector('#sheet h2').textContent)));
ok('no page errors',!errs.length);if(errs.length)console.log(errs);await b.close()})();
