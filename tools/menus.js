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
ok('no page errors',!errs.length);if(errs.length)console.log(errs);await b.close()})();
