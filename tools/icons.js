// Draws the icon and start pictures of the iOS and Android apps from tools/icon.svg, each at the size it already has.
// Usage: node tools/icons.js   (only needed when icon.svg changes)
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),root=path.resolve(__dirname,'..'),svg=fs.readFileSync(path.join(__dirname,'icon.svg'),'utf8');
const find=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?e.name==='build'?[]:find(path.join(d,e.name)):e.name.endsWith('.png')?[path.join(d,e.name)]:[]);
const castle=svg.replace(/<g id="ground">.*?<\/g>/s,'');
(async()=>{const b=await chromium.launch(),p=await b.newPage();
for(const f of [...find(path.join(root,'android/app/src/main/res')),...find(path.join(root,'ios/App/App/Assets.xcassets'))]){
  const d=fs.readFileSync(f),w=d.readUInt32BE(16),h=d.readUInt32BE(20),n=path.basename(f),art=(s,size,css='')=>`<div style="width:${size}px;height:${size}px;${css}">${s}</div>`;
  const inner=n.startsWith('splash')?art(castle,Math.min(w,h)*(w===2732?.22:.5)):n.includes('foreground')?art(castle,w*.62):art(svg,w,n.includes('round')?'border-radius:50%;overflow:hidden':'');
  await p.setViewportSize({width:w,height:h});
  await p.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;overflow:hidden;${n.startsWith('splash')?'background:#14302c':''}}svg{display:block;width:100%;height:100%}</style>${inner}`);
  await p.screenshot({path:f,omitBackground:n.startsWith('ic_')});
}
await b.close()})();
