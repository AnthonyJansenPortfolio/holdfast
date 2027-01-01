// The app or browser the game runs in: storage, the computer layout, and the saved settings.
import {OPT} from '../core/base.js';
import {opt} from '../core/state.js';

// ---------- State ----------
// The iOS, Android and desktop apps set window.holdfastNative before this script; in a browser it is null. See "Apps" in README.md.
export const native=window.holdfastNative||null,desk=!!native&&native.kind==='desktop',keys=desk||matchMedia('(hover:hover) and (pointer:fine)').matches;
// Everything worth keeping goes through here, so the apps can also write it to a file of their own.
// It throws when the page's storage is full, and is false when the app could not write its file.
export const keep=(k,v)=>{localStorage.setItem(k,v);return!native||native.store(k,v)!==false};
// Saves the desktop app found but could not read, because another program holds the file. It refuses to write them, and the title screen offers to try again.
export const unread=native&&native.held||[];
// The one way to delete something kept. False if it is still there.
export const drop=k=>{try{if(native&&native.remove(k)===false)return false;localStorage.removeItem(k);return true}catch(e){return false}};
// The computer layout: a mouse and room for it. Everything it changes hangs on PCM or the class pc; phones never get it.
export let PCM=false;
export const roomy=()=>matchMedia('(hover:hover) and (pointer:fine)').matches&&innerWidth>=1180&&innerHeight>=620;
// UI: how much the whole game is enlarged on a computer, so it looks the same on every monitor. The size setting changes it a little.
export let UI=1;export const SIZES=[['Small',.85],['Normal',1],['Large',1.15]];
export const words=h=>PCM?h.replace(/\bTap\b/g,'Click').replace(/\btap\b/g,'click'):h;
export const DOCK=270,PANEL=396; // what the left side and an open panel cover
try{Object.assign(opt,{tiers:3},JSON.parse(localStorage.getItem(OPT)||'{"tiers":6}'))}catch(e){}
if(opt.tiers!==6){if(opt.diff===2)opt.diff=3;opt.tiers=6} // before 0.6.0 there were three tiers and Hard was number 2
// Other files can read these but not replace them, so they call these instead.
export const putPCM=v=>PCM=v,putUI=v=>UI=v;
