// The High King's fight without a browser: an army like the owner's when they won, two ways to play it, several times on each difficulty.
// Usage: node tools/king.js [difficulty 0-5, or all] [fights, default 6] [army: 1 is the owner's, .7 a weaker one]. What it prints: wins, minutes, troops lost, charges that hit. Takes a few seconds.
const path=require('path'),{pathToFileURL}=require('url'),at=f=>import(pathToFileURL(path.resolve(__dirname,'../game/core',f+'.js')));
module.exports=async()=>{
const S=await at('state'),C=await at('crew'),M=await at('sim'),R=await at('rules'),A=await at('advice'),D=await at('data'),K=await at('king');const sum=S.sum;
// strong: how the match went before. 1 is the owner's army at minute 36, with the leaders they had.
const begin=(d,strong=1,t=2160)=>{C.newGame(d,7,C.hire(null,'zhen',['saca','khut','spar','deme']),null,[],{tw:['final'],troph:['home','winter','league','bandit','crown']});const G=S.G,l=G.lords[0];G.t=t;G.raidT=1e9;G.hostT=1e9;
  for(const b of l.bl)b.l=Math.min(D.BL[b.k].max>1?10:12,15);for(const k of ['armory','hosp','hall','smithy','barracks'])if(!l.bl.some(b=>b.k===k))l.bl.push({k,l:12,p:20+l.bl.length});C.tally(l);
  l.heroes.forEach((h,i)=>{h.lv=Math.round([17,26,25,24][i]*(.6+.4*strong));h.sr=4;h.p={dmg:3,size:2,spd:1};h.g={weapon:{k:['sickle','lance','spear','spring'][i],t:5},armor:{k:'plate',t:5}}});l.gov.lv=27;
  const n=1650*strong;l.tr={i:n*.27,a:n*.27,c:n*.36,t:n*.1};l.res={f:2e4,w:9e3,s:2e4};l.mil=150;l.wall=D.wallMax(l.b.walls);
  for(const x of G.lords)if(x.id){x.alive=false}G.armies=[];G.sites=G.sites.filter(s=>s.k!=='camp');return G};
// smash: everyone at the nearest thing, always. good: the same, but out of every circle and never alone.
const play=(d,how,strong)=>{const G=begin(d,strong),l=G.lords[0],n0=R.troopsAll(l);let hit=0,trained=0,low=n0,think=0,acts={};const t0=G.t;
  while(!G.over&&G.t-t0<3600){M.step(.1);const k=G.king;if(!k)continue;if(acts.now!==k.act){acts.now=k.act;acts.list=(acts.list||'')+' '+k.act+'@'+Math.round(G.t-t0)}low=Math.min(low,R.troopsAll(l));
    if(!l.tq&&R.space(l)>=10&&l.res.f>500)R.train(l,['i','a','c'][Math.floor(G.t)%3],Math.min(60,R.space(l)));
    const mine=G.armies.filter(a=>!a.o);if(k.mark&&!k.mark.seen){k.mark.seen=1;k.mark.dodge=how==='good'&&G.t}
    if(k.mark&&k.mark.dodge&&G.t>k.mark.dodge+1.2){k.mark.dodge=0;for(const a of mine){const q=Math.hypot(a.x-k.mark.x,a.y-k.mark.y)||1;if(q<k.mark.r+25&&a.st!=='flee'){const s=(k.mark.r+70)/q;R.order(a,{k:'pt',x:k.mark.x+(a.x-k.mark.x||1)*s,y:k.mark.y+(a.y-k.mark.y)*s})}}}
    if(k.mark&&k.mark.seen===1&&G.t>=k.mark.t-.11){k.mark.seen=2;for(const a of mine)if(a.st!=='flee'&&Math.hypot(a.x-k.mark.x,a.y-k.mark.y)<k.mark.r)hit++}
    if((think-=.1)>0||k.mark)continue;think=2;
    const king=K.kingArmy(),B=K.banners(),tg=k.act===1?B[0]&&{k:'site',id:B[0].id}:king?king.safe?null:{k:'army',id:king.id}:k.up?{k:'site',id:C.crownOf().id}:null;if(!tg)continue;
    // good: nobody attacks alone, and a beaten army waits for the others.
    if(how==='good'&&!mine.some(a=>a.st==='go')&&l.heroes.filter(h=>!h.out).length+mine.filter(a=>a.st==='hold').length<3)continue;
    for(const a of mine)if(a.st==='hold')R.order(a,tg);
    const free=l.heroes.filter(h=>!h.out);if(free.length&&sum(l.tr)>150*free.length){const ps=A.assign(tg,free.map(h=>h.k));for(const p of ps||[])if(sum(p.u)>20)R.send(l,p.h,p.u,tg)}}
  return{win:!!(G.over&&G.over.win),min:(G.t-t0)/60,low:low/n0,hit,acts,why:G.over&&G.over.why,left:K.kingLeft()}};
return{play,begin,S,C,M,R,K,A}};
if(require.main===module)(async()=>{const{play}=await module.exports(),ds=!process.argv[2]||process.argv[2]==='all'?[0,1,2,3,4,5]:[+process.argv[2]],n=+process.argv[3]||6,army=+process.argv[4]||1;
for(const d of ds)for(const how of ['smash','good']){const r=Array.from({length:n},()=>play(d,how,army)),av=f=>r.reduce((s,x)=>s+f(x),0)/n;console.log(`difficulty ${d} ${how.padEnd(5)} wins ${r.filter(x=>x.win).length}/${n}, ${av(x=>x.min).toFixed(1)} min, fewest troops left ${Math.round(av(x=>x.low)*100)}%, charges that hit ${av(x=>x.hit).toFixed(1)}, acts${r[0].acts.list} ${r.find(x=>!x.win)?.why||''} ${r.find(x=>!x.win)?.left??''}`)}})();
