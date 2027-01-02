// Small helpers, the version and the storage keys. Uses nothing else.

// Bump VERSION here and in version.json together, and add a CHANGELOG.md entry.
export const VERSION='0.29.1',KEY='holdfast.save.v1',OPT='holdfast.opt.v1';
export const $=i=>document.getElementById(i),R=Math.random,TAU=Math.PI*2;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const fmt=n=>{n=Math.floor(n);return n<10000?String(n):(n/1000).toFixed(1)+'k'};
export const clock=s=>{s=Math.max(0,Math.ceil(s));return s<60?s+'s':s>=3600?Math.floor(s/3600)+' h '+Math.floor(s%3600/60)+' min':Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
export const pc=x=>Math.round(x*100)+'%';
