// The rules by themselves, without a browser: game/core must load in plain Node and play whole matches. Takes a few seconds.
// Also checks that version.json lists every file of the game, because phones keep exactly those for playing offline.
// Usage: node tools/core.js
const path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),root=path.resolve(__dirname,'..'),at=f=>import(pathToFileURL(path.join(root,'game/core',f+'.js')));
const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,c?'':JSON.stringify(x));if(!c)process.exitCode=1};
(async()=>{
const v=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8')),all=fs.readdirSync(path.join(root,'game'),{recursive:true}).map(f=>'./game/'+f.replace(/\\/g,'/')).filter(f=>/\.\w+$/.test(f)),listed=v.files.filter(f=>f.startsWith('./game/'));
ok('version.json lists every file in game/',all.slice().sort().join()===listed.slice().sort().join(),{missing:all.filter(f=>!listed.includes(f)),gone:listed.filter(f=>!all.includes(f))});
ok('and everything it lists is there',v.files.every(f=>fs.existsSync(path.join(root,f))),v.files.filter(f=>!fs.existsSync(path.join(root,f))));
ok('the rules use no file of the interface',fs.readdirSync(path.join(root,'game/core')).every(f=>!/from '\.\.\//.test(fs.readFileSync(path.join(root,'game/core',f),'utf8'))));
const S=await at('state'),{newGame}=await at('crew'),{step}=await at('sim'),{VERSION}=await at('base'),{ui}=await at('hooks');
ok('version.json has the version of the game',v.version===VERSION,[v.version,VERSION]);
let said=0;ui.toast=()=>said++;
for(const [d,isl] of [[0,1],[2,2],[5,4]]){newGame(d,isl);const G=S.G;G.auto=1.5;const t0=Date.now();for(let i=0;i<135000&&!G.over;i++)step(.1);
  const bad=JSON.stringify(G,(k,x)=>typeof x==='number'&&!isFinite(x)?'BAD':x).includes('"BAD"');ok(`difficulty ${d}, isle ${isl}: a whole match in ${((Date.now()-t0)/1000).toFixed(1)} s, over after ${Math.round(G.t/60)} minutes`,!!G.over&&!bad,{t:G.t,over:G.over,bad})}
ok('and the rules told the player things',said>0,said);
})().catch(e=>{console.log('FAIL '+e.stack);process.exitCode=1});
