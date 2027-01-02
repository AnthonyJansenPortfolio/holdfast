// Reads a save code and prints how the match has gone, for balance work.
// Usage: node tools/decode.js <file with a code> [--json]
const fs=require('fs'),z=require('zlib'),txt=fs.readFileSync(process.argv[2],'utf8').replace(/\s+/g,'');
const m=/[Hh][Oo][Ll][Dd]1-([zp])-([\d.]+)-([0-9a-z]+)-([A-Za-z0-9~_]+)/.exec(txt);if(!m){console.log('No save code found');process.exit(1)}
let b=Buffer.from(m[4].replace(/~/g,'+').replace(/_/g,'/'),'base64');if(m[1]==='z')b=z.inflateRawSync(b);const g=JSON.parse(b);
if(process.argv[3]==='--json'){console.log(JSON.stringify(g,null,1));process.exit()}
const L=g.lords[0],n=x=>Math.floor(x),sum=u=>n(u.i+u.a+u.c+(u.t||0));
console.log(`Saved by ${m[2]}. Started on ${g.meta.born}, played on ${g.meta.vers.join(', ')}. Schema ${g.v}`);
console.log(`Island ${g.isl}${g.tw?' ('+g.tw.join('+')+')':''}, ${(g.v<3?['Easy','Normal','Hard']:['Easy','Normal','Tough','Hard','Brutal','Legend'])[g.diff]}. ${n(g.t/60)} game minutes, ${n(g.meta.real/60)} real. Real minutes at 1x/2x/3x: ${g.meta.spd.slice(1).map(x=>n(x/60)).join('/')}`);
if(g.over)console.log('Over:',g.over.win?'won,':'lost,',g.over.why);
console.log('Resources',n(L.res.f),n(L.res.w),n(L.res.s),'| materials',JSON.stringify(L.mat,(k,v)=>typeof v==='number'?n(v):v));
console.log('Buildings',L.bl.map(x=>x.k+x.l).join(' '));
console.log('Heroes',(L.gov&&L.gov.k?[L.gov]:[]).concat(L.heroes).map(h=>`${h.k} L${h.lv} skill${h.sr} perks ${JSON.stringify(h.p)} gear ${Object.values(h.g).map(x=>x.k+x.t).join('+')||'-'}`).join('\n       '));
console.log('Stats',JSON.stringify(g.st),'goal',g.goal);
g.lords.forEach((l,i)=>console.log(`Lord ${i}`,l.alive?`keep ${l.b.keep}, levels ${l.bl.reduce((s,x)=>s+x.l,0)}, home troops ${sum(l.tr)}, wall ${n(l.wall)}`:'out'));
for(const q of g.past||[])console.log(`\nBefore this, island ${q.isl}${q.tw?' ('+q.tw.join('+')+')':''}: ${n(q.t/60)} minutes. ${q.why}${q.won?` Won at ${n(q.won.t/60)} min with hero levels ${q.won.lv.join('/')}.`:''} Left with ${q.heroes.map(h=>`${h[0]} L${h[1]} skill${h[2]}`).join(', ')}\n  Stats ${JSON.stringify(q.st)}\n  ${q.ev.map(e=>e.join(' ')).join('\n  ')}`);
console.log('\nmin | food wood stone | keep/troops/levels: you, raider, conqueror, wealthy');for(const e of g.log)console.log(String(e[0]).padStart(5),'|',e.slice(1,4).join(' ').padEnd(18),'|',[0,1,2,3].map(i=>e.slice(4+i*3,7+i*3).join('/')).join('  '));
console.log('\nEvents');for(const e of g.ev)console.log(e[0],e[1]);
// How smoothly it ran, since 0.28.1. What the columns mean: game/ui/perf.js.
if(g.perf){const P=g.perf,C=P.cols.split(',');console.log(`\nPerformance, one line for 20 seconds. Screen ${P.screen.join(' x ')}. ${P.device}`);console.log(C.map(c=>c.padStart(9)).join(''));for(const r of P.lines)console.log(r.map(x=>String(x).padStart(9)).join(''));
  console.log('\nLong gaps: game second, gap in ms, the work of the game in it, its biggest part, open panel, in the city');for(const r of P.slow)console.log('  '+r.join(' | '))}
