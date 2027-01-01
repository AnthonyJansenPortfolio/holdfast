// Plays the game from this folder and reloads it whenever a file of it is saved. Usage: node tools/play.js, or double-click play.cmd on Windows.
// The address stays the same every time, so the browser keeps the save. Set PORT to change it, and NOOPEN=1 to open no browser.
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process'),root=path.resolve(__dirname,'..'),port=+process.env.PORT||4700,url=`http://localhost:${port}/`;
const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'},open=new Set();
const LIVE="<script>new EventSource('/_live').onmessage=()=>location.reload()</script>";
const show=()=>{if(process.env.NOOPEN)return;const [c,a]=process.platform==='win32'?['cmd',['/c','start','',url]]:[process.platform==='darwin'?'open':'xdg-open',[url]];spawn(c,a,{stdio:'ignore',detached:true}).on('error',()=>{}).unref()};
const s=http.createServer((q,r)=>{
  let p;try{p=decodeURIComponent(q.url.split('?')[0])}catch(e){return r.writeHead(400).end()}
  if(p==='/_live'){r.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'});r.write('\n');open.add(r);q.on('close',()=>open.delete(r));return}
  const f=path.join(root,path.normalize(p==='/'?'/index.html':p)),rel=path.relative(root,f);
  if(rel.startsWith('..')||rel.split(path.sep).some(x=>x.startsWith('.')))return r.writeHead(404).end();
  fs.readFile(f,(e,d)=>{if(e)return r.writeHead(404).end();if(rel==='index.html')d=d.toString().replace('</body>',()=>LIVE+'\n</body>');r.writeHead(200,{'Content-Type':TYPE[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(d)});
});
s.on('error',e=>{if(e.code!=='EADDRINUSE')throw e;console.log(`Something already runs at ${url}, probably this. Opening it.`);show()});
s.listen(port,'127.0.0.1',()=>{console.log(`Rival Isles runs at ${url}\nIt reloads when index.html or a file in game/ is saved. Close this window to stop.`);show()});
let t;const saved=()=>{clearTimeout(t);t=setTimeout(()=>{for(const r of open)r.write('data: 1\n\n')},150)};fs.watch(root,(e,f)=>{if(f==='index.html')saved()});fs.watch(path.join(root,'game'),{recursive:true},saved);
