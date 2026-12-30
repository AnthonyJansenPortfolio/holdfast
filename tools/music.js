// Checks the music: loudness of each mood, the switches, and that it plays on without piling up.
// Usage: node tools/music.js [folder for WAV files]
const path=require('path'),fs=require('fs'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),p=await b.newPage({viewport:{width:874,height:402}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,x);if(!c)process.exitCode=1},W=ms=>p.waitForTimeout(ms);
await p.goto(await require('./serve.js')());await p.evaluate(()=>localStorage.setItem('holdfast.opt.v1','{"tiers":6,"toured":1}'));await p.reload(); // set once: an init script runs again on the last reload and can undo the switch
for(const mood of ['menu','town','map','war']){const r=await p.evaluate(async mood=>{const c=new OfflineAudioContext(1,44100*30,44100),g=c.createGain(),f=c.createBiquadFilter();g.gain.value=HF.mus.vol;f.type='lowpass';f.frequency.value=2400;g.connect(f).connect(c.destination);let t=.1,n=0;while(t<27){t+=HF.playBar(c,g,t,mood);n++}
 const d=(await c.startRendering()).getChannelData(0);let pk=0,sq=0,quiet=0;for(let i=0;i<d.length;i++){pk=Math.max(pk,Math.abs(d[i]));sq+=d[i]*d[i]}for(let s=0;s<26;s++){let m=0;for(let i=s*44100;i<(s+1)*44100;i++)m=Math.max(m,Math.abs(d[i]));if(m<.01)quiet++}
 return{pk,rms:Math.sqrt(sq/d.length),quiet,n,pcm:Array.from(d.filter((_,i)=>i%2===0),v=>Math.round(Math.max(-1,Math.min(1,v))*32767))}},mood);
 ok(mood+' is audible and never clips',r.pk<.9&&r.pk>.2&&r.rms>.04&&!r.quiet,`peak ${r.pk.toFixed(2)}, average ${r.rms.toFixed(3)}, ${r.n} bars`);
 if(process.argv[2]){const h=Buffer.alloc(44),d=Buffer.from(Int16Array.from(r.pcm).buffer);h.write('RIFF',0);h.writeUInt32LE(36+d.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(22050,24);h.writeUInt32LE(44100,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(d.length,40);fs.writeFileSync(path.join(process.argv[2],mood+'.wav'),Buffer.concat([h,d]))}}
const st=()=>p.evaluate(()=>({s:HF.AC&&HF.AC.state,g:HF.mus.bus&&HF.mus.bus.gain.value,bar:HF.mus.bar,ahead:HF.mus.next-HF.AC.currentTime}));
await p.click('h1');await W(3000);let a=await st();ok('the menu has music after the first tap',a.s==='running'&&a.bar>0&&a.g>1,JSON.stringify(a));
const vol=(k,v)=>p.locator(`[data-set=${k}]`).fill(String(v)),says=k=>p.innerText(`.set:has([data-set=${k}]) b`);
await p.click('[data-m="settings"]');await vol('mus',50);await W(1500);const half=(await st()).g;ok('the slider makes it quieter',half>a.g*.4&&half<a.g*.6,half.toFixed(2)+' of '+a.g.toFixed(2));
await vol('mus',0);await W(2500);ok('all the way down turns it off',(await st()).g<.05&&await says('mus')==='Off');await vol('mus',100);await p.click('[data-m="main"]');
await p.click('[data-m="help"]');await p.click('[data-m="tour"]');await W(3000);a=await st();await W(3000);let q=await st();ok('the tour has music',await p.evaluate(()=>!!HF.G.tour)&&q.bar>a.bar&&q.g>1,JSON.stringify(q));
await p.click('[data-t="end"]');await W(400);await p.evaluate(()=>HF.menu('main'));await p.click('[data-m="new"]');await p.click('[data-m="start"]');await p.click('[data-m="teamlead"]');await p.click('[data-m="teamgo"]');await W(3000);a=await st();await W(5000);let c=await st();ok('plays on by itself',a.s==='running'&&c.bar>a.bar&&c.bar-a.bar<6&&c.ahead<3&&c.g>1,JSON.stringify(c));
ok('calm at the start, drums when an army is hit',await p.evaluate(()=>{const calm=!HF.danger(),l=HF.G.lords[0],m=HF.send(l,'bram',{i:10,a:0,c:0},{k:'node',id:HF.G.nodes[0].id});m.ht=HF.G.t;return calm&&HF.danger()}));
await p.click('#bPause');await W(200);await p.click('[data-m="settings"]');await vol('mus',0);await W(2500);c=await st();ok('the slider turns it off, and leaves sounds on',c.g<.05&&await says('mus')==='Off'&&await says('snd')==='100%','level '+c.g.toFixed(3));
if(process.argv[2])await p.screenshot({path:path.join(process.argv[2],'settings.png')});
await p.reload();ok('the choice is remembered',await p.evaluate(()=>JSON.parse(localStorage.getItem('holdfast.opt.v1')).mus===false));ok('no page errors',!errs.length,errs[0]||'');await b.close()})();
