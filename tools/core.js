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
for(const [d,isl] of [[0,1],[2,2],[5,4]]){let G;const t0=Date.now();for(let n=0;n<3&&!(G&&G.over);n++){newGame(d,isl);G=S.G;G.auto=1.5;for(let i=0;i<135000&&!G.over;i++)step(.1)} // three tries: on Easy about one match in seven never ends with the computer in charge of everyone, also in older versions
  
  const bad=JSON.stringify(G,(k,x)=>typeof x==='number'&&!isFinite(x)?'BAD':x).includes('"BAD"');ok(`difficulty ${d}, isle ${isl}: a whole match in ${((Date.now()-t0)/1000).toFixed(1)} s, over after ${Math.round(G.t/60)} minutes`,!!G.over&&!bad,{t:G.t,over:G.over,bad})}
// Hunting armies on the move must cost something. Until 0.29.0 they never hit back, and that won the owner every match.
{const{send}=await at('rules'),hunt=(st,help)=>{newGame(3,3);const G=S.G,l=G.lords[0],e=G.lords[1];G.raidT=1e9;G.t=400;for(const x of G.lords)x.th=1e9;e.tr={i:help?300:60,a:help?300:0,c:0,t:0};l.tr={i:150,a:0,c:0,t:0};l.b.keep=e.b.keep=10;
  const g=send(e,e.heroes[0].k,{i:60,a:0,c:0,t:0},{k:'pt',x:900,y:900}),a=send(l,l.heroes[0].k,{i:150,a:0,c:0,t:0},{k:'army',id:g.id});for(let i=0;i<20;i++)step(.1);a.x=g.x+30;a.y=g.y;if(st==='flee'){g.u.i=10;g.n0=60}if(help)e.th=0;for(let i=0;i<60;i++)step(.1);return{lost:150-S.sum(a.u),sent:G.armies.filter(x=>x.o===1&&x.tg.k==='army'&&x.tg.id===a.id).length}};
 const go=hunt('go').lost,run=hunt('flee').lost,r=hunt('go',1);ok('an army on its way hits back',go>1,go);ok('one that breaks gets a few blows in too',run>.05&&run<go,[run,go]);ok('from Tough on, rivals come to help an army you hunt',r.sent>0,r)}
// Defenders hit everyone who attacks them. Until 0.29.1 only one army at a time, and three rivals together took any city.
{const{send}=await at('rules');newGame(3,3);const G=S.G,l=G.lords[0];G.raidT=G.hostT=1e9;G.t=1500;for(const x of G.lords)x.th=1e9;l.tr={i:300,a:0,c:0,t:0};const as=[1,2,3].map(n=>{const e=G.lords[n];e.tr={i:100,a:0,c:0,t:0};const a=send(e,e.heroes[0].k,{i:100,a:0,c:0,t:0},{k:'city',id:0});a.x=l.x+20*n;a.y=l.y+50;return a});for(let i=0;i<15;i++)step(.1);
 ok('a city hits every army that attacks it',as.every(a=>S.sum(a.u)<99.5),as.map(a=>S.sum(a.u)))}
// Trebuchets at home fire at who marches on the city, and the forecast counts it.
{const{send}=await at('rules'),{predict}=await at('advice'),run=t=>{newGame(3,3);const G=S.G,l=G.lords[0],e=G.lords[1];G.raidT=G.hostT=1e9;G.t=1500;for(const x of G.lords)x.th=1e9;l.tr={i:0,a:0,c:0,t};l.mil=0;e.tr={i:200,a:0,c:0,t:0};e.b.keep=10;const a=send(e,e.heroes[0].k,{i:200,a:0,c:0,t:0},{k:'city',id:0});a.x=l.x+330;a.y=l.y;for(let i=0;i<30;i++)step(.1);return 200-S.sum(a.u)},two=run(50),four=run(100),none=run(0);
 ok('trebuchets fire at an army on its way, and twice as many do less than twice as much',none===0&&two>20&&four>two&&four<two*1.8,[none,two,four]);
 newGame(3,3);const e=S.G.lords[1],m={o:0,h:S.G.lords[0].heroes[0].k,u:{i:300,a:0,c:0,t:0}};e.tr={i:100,a:0,c:0,t:0};const p=predict(m,e,'city').left;e.tr={i:60,a:0,c:0,t:40};ok('and the forecast counts it',predict(m,e,'city').left<p-20,[p,predict(m,e,'city').left])}
// Experience: whoever is behind learns faster, the best one does not, and levels from 20 on cost the same.
{const{addXp,xpNeed,catchUp}=await at('rules');newGame(3,7);const l=S.G.lords[0],[a,b]=l.heroes;for(const h of l.heroes){h.lv=25;h.xp=0}b.lv=18;addXp(l,a,100);addXp(l,b,100);
 ok('a leader 7 levels behind learns 84% faster',Math.abs(b.xp/a.xp-1.84)<.001&&catchUp(l,a)===0,[a.xp,b.xp]);ok('from level 20 on every level costs the same',xpNeed(20)===xpNeed(29)&&xpNeed(19)<xpNeed(20))}
// A joint attack that you beat leaves that rival's city shaken, and the forecast counts the armies that would come home. Until 0.29.2 two equal kingdoms could never
// take a city from each other, and the forecast promised easy wins that were lost every time.
{const{send}=await at('rules'),{forecast,foeAt,assign}=await at('advice'),{shaken,SHOCK}=await at('fight');newGame(3,3);const G=S.G,l=G.lords[0],e=G.lords[1];G.tw=['league'];G.raidT=G.hostT=1e9;G.t=1500;for(const x of G.lords)x.th=1e9;l.tr={i:900,a:0,c:0,t:0};e.b.keep=10;e.tr={i:100,a:0,c:0,t:0};
 const a=send(e,e.heroes[0].k,{i:60,a:0,c:0,t:0},{k:'city',id:0});a.host=1;a.x=l.x+20;a.y=l.y+50;for(let i=0;i<100&&a.st==='go';i++)step(.1);ok('beating a joint attack leaves that city shaken, and no other',shaken(e)>SHOCK.len-12&&!shaken(G.lords[2])&&!shaken(l),G.lords.map(shaken));
 const tg={k:'city',id:1},left=()=>forecast(tg,assign(tg,l.heroes.map(h=>h.k)),foeAt(tg)).left;G.armies=[];l.tr={i:400,a:0,c:0,t:0};e.tr={i:100,a:0,c:0,t:0};e.heroes[0].out=0;const weak=left();e.shock=0;const firm=left();ok('the forecast knows that a shaken city is weaker',weak>firm+5,[weak,firm]);
 const e2=e.heroes[1].k;e.tr.i=180;send(e,e2,{i:80,a:0,c:0,t:0},{k:'pt',x:900,y:900});const out=left();ok('and counts the armies that would come home',out<firm-20,[firm,out])}
ok('and the rules told the player things',said>0,said);
})().catch(e=>{console.log('FAIL '+e.stack);process.exitCode=1});
