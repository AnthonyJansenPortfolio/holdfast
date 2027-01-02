// Runs the tests one after the other at the lowest priority, so the computer stays usable: the owner plays and watches videos on it meanwhile.
// Usage: node tools/all.js [names, such as pc keys]   All of them take about ten minutes.
const os=require('os'),path=require('path'),{spawnSync}=require('child_process');
const ALL=['core','smoke','orders','saves','tour','menus','music','rules','garrison','crew','islands','rivals','city','keys','pc','perf','playtest'],pick=process.argv.slice(2),bad=[];
try{os.setPriority(os.constants.priority.PRIORITY_LOW)}catch(e){} // what it starts has the same priority
const LIMIT=4*60e3; // a suite that takes longer is stuck: it once hung for an hour
for(const t of pick.length?pick:ALL){const t0=Date.now();const r=spawnSync(process.execPath,[path.join(__dirname,t+'.js')],{encoding:'utf8',maxBuffer:1e8,timeout:LIMIT,killSignal:'SIGKILL'}),L=(r.stdout+r.stderr).split('\n'),n=L.filter(l=>l.startsWith('PASS')).length;
  console.log(`${r.status!==0?'FAIL':'PASS'} ${t}, ${n} checks, ${Math.round((Date.now()-t0)/1000)} s${r.error?'. STOPPED: it was stuck':''}`);if(r.status!==0){bad.push(t);console.log(L.filter(l=>l.trim()&&!l.startsWith('PASS')).slice(0,20).map(l=>'  '+l.slice(0,500)).join('\n'))}}
console.log(bad.length?'Failed: '+bad.join(', '):'Everything passes');process.exitCode=bad.length?1:0;
