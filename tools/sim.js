// Balance simulator: plays whole matches with the computer in charge of all four lords.
// Usage: node tools/sim.js [matches] [difficulty 0-5] [seconds between your decisions, default 1.5]
const path=require('path'),{chromium}=require('playwright');
(async()=>{const n=+process.argv[2]||10,d=+(process.argv[3]??1),t=+process.argv[4]||1.5,b=await chromium.launch(),p=await b.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));await p.addInitScript(()=>localStorage.getItem('holdfast.opt.v1')||localStorage.setItem('holdfast.opt.v1','{"tiers":6,"toured":1}'));await p.goto('file://'+path.resolve(__dirname,'../index.html'));
for(let i=0;i<n;i++)console.log(await p.evaluate(([d,t])=>{HF.newGame(d);const G=HF.G;G.auto=t;const log=[],al=new Set([0,1,2,3]);let cr=-1;const snap=[];
 while(!G.over&&G.t<13500){HF.step(.1);for(const l of G.lords)if(!l.alive&&al.delete(l.id))log.push(HF.LORDS[l.id].n+' out '+Math.round(G.t/60));if(G.crown.o!==cr){cr=G.crown.o;log.push('crown:'+(cr<0?'-':HF.LORDS[cr].n)+' '+Math.round(G.t/60))}
  if(Math.floor(G.t/600)>snap.length){snap.push(G.lords.map(l=>l.b.keep+'/'+Math.round(HF.troopsAll(l))).join(' '))}}
 return Math.round(G.t/60)+'min '+(G.over?G.over.why:'NO END')+' | '+log.join(', ')+'\n    every 10 min keep/troops: '+snap.join(' | ')},[d,t]));
await b.close()})();
