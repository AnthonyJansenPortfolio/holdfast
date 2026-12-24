// Checks that rivals mean it when they march: nobody gives up on your city and comes straight back, over and over.
// Usage: node tools/rivals.js   (plays 8 matches of 50 minutes with the scripted player)
const path=require('path'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,c?'':JSON.stringify(x));if(!c)process.exitCode=1},errs=[],J=[[2,1],[2,2],[4,3],[5,1],[2,1],[2,2],[4,3],[5,1]],R=[];
await Promise.all([0,1,2,3].map(async()=>{let j;while(j=J.pop()){const p=await b.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+path.join(__dirname,'..','index.html'));
R.push(await p.evaluate(([d,isl])=>{HF.newGame(d,isl,null,null,[],{tw:['home']});const G=HF.G;G.auto=5;const was={},gave={},o={marches:0,again:0,fought:0};
while(!G.over&&G.t<3000){HF.step(.1);for(const a of G.armies){if(!(a.o>0&&a.o<4))continue;const on=a.st==='go'&&a.tg.k==='city'&&a.tg.id===0;
if(on&&!was[a.id]){o.marches++;if(G.t-(gave[a.o]??-1e9)<120)o.again++}if(!on&&was[a.id]&&a.st==='home')gave[a.o]=G.t;if(on&&G.lords[0].hit===a.id&&!a.f){a.f=1;o.fought++}was[a.id]=on}}return o},j));await p.close()}}));
const T={marches:0,again:0,fought:0};for(const r of R)for(const k in T)T[k]+=r[k];console.log('  ',JSON.stringify(T));
ok('rivals do march on you',T.marches>0,T);ok('a rival who gave up on your city stays away for 2 minutes',T.again===0,T);ok('at least a third of the marches come to a fight',T.fought>=T.marches/3,T);ok('no page errors',!errs.length,errs);await b.close()})();
