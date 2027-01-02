// Costs, troops, buildings, heroes, perks, personalities, difficulties, kinds of isles and goals.
import {clock,fmt,pc} from './base.js';
import {G,crewOf,me} from './state.js';

// ---------- Game data ----------
export const W=1800; // the island is W by W
export const RES={f:{n:'Food',c:'#e2574c'},w:{n:'Wood',c:'#a8693a'},s:{n:'Stone',c:'#8d9aa5'}};
export const PATH={
 f:'M12 7c-2-2-7-2-7 4 0 5 3 10 5 10 1 0 1-.6 2-.6s1 .6 2 .6c2 0 5-5 5-10 0-6-5-6-7-4zM12 6c0-2 1-4 4-4 0 3-2 4-4 4z',
 w:'M3 15.5a3.5 3.5 0 0 1 3.5-3.5h11a3.5 3.5 0 0 1 0 7h-11A3.5 3.5 0 0 1 3 15.5zM6 7.5A2.5 2.5 0 0 1 8.5 5h8a2.5 2.5 0 0 1 0 5h-8A2.5 2.5 0 0 1 6 7.5z',
 s:'M3 18l3-8 5-4 6 2 4 7-2 4H5z',
 i:'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z',
 a:'M6 2c9 1 15 7 16 16l-3-1C17 11 13 7 7 5zM3 21l1-5 9-9 2 2-9 9z',
 c:'M6 3c-5 8-3 16 3 18v-4c-3-3-3-8 0-13zM18 3c5 8 3 16-3 18v-4c3-3 3-8 0-13z',
 t:'M2 21l5-9-4-3 1-2 5 2 11-6 1 2-9 6 7 9h-3l-6-7-5 7zM19 8a2.6 2.6 0 1 1 0 5.2A2.6 2.6 0 0 1 19 8z',
 x:'M19 2h3v3L11 16l2 2-2 2-2.5-2.5L5 21l-2-2 3.5-3.5L4 13l2-2 2 2z',
 k:'M3 8l5 4 4-7 4 7 5-4-2 11H5z',h:'M3 12l9-8 9 8h-3v8H6v-8z',m:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z',weapon:'M19 2h3v3L11 16l2 2-2 2-2.5-2.5L5 21l-2-2 3.5-3.5L4 13l2-2 2 2z',armor:'M7 3l3 2h4l3-2 5 4-3 5-1-1v10H6V11l-1 1-3-5z',charm:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'};
// Resource icons in full color: layers of [color, path], used on the page and on the map.
export const ART={
 f:[['#8a5a12','M11.2 23.5c.3-5 .3-9-.2-14h2c-.5 5-.5 9-.2 14z'],['#e9a820','M12 .8c2 1.7 2.4 4 0 6.2-2.4-2.2-2-4.5 0-6.2zM10.9 11.5C7.3 11.6 5.2 9.7 5 6.2c3.6 0 5.8 1.9 5.9 5.3zM10.9 16.8c-3.6.1-5.7-1.8-5.9-5.3 3.6 0 5.8 1.9 5.9 5.3zM10.9 22c-3.6.1-5.7-1.8-5.9-5.3 3.6 0 5.8 1.9 5.9 5.3z'],['#ffd658','M13.1 11.5c3.6.1 5.7-1.8 5.9-5.3-3.6 0-5.8 1.9-5.9 5.3zM13.1 16.8c3.6.1 5.7-1.8 5.9-5.3-3.6 0-5.8 1.9-5.9 5.3zM13.1 22c3.6.1 5.7-1.8 5.9-5.3-3.6 0-5.8 1.9-5.9 5.3z'],['#fff0b0','M12 .8c2 1.7 2.4 4 0 6.2z']],
 w:[['#8a4f27','M7.5 3h9.5v8H7.5zM4 12h7v9H4zM15 12h7v9h-7z'],['#8a4f27','M5 12.5h12v8.5H5z'],['#b06a37','M8 3h9.5a4 4 0 0 1 0 2.5H8zM5 12.5h13v2.3H5z'],['#f3cd92','M7.8 2.8a4.3 4.3 0 1 0 .01 0zM5.3 12.2a4.5 4.5 0 1 0 .01 0zM17.3 12.2a4.5 4.5 0 1 0 .01 0z'],['#c98a4b','M7.8 4.9a2.2 2.2 0 1 0 .01 0zM5.3 14.4a2.3 2.3 0 1 0 .01 0zM17.3 14.4a2.3 2.3 0 1 0 .01 0z'],['#f3cd92','M7.8 6.1a1 1 0 1 0 .01 0zM5.3 15.7a1 1 0 1 0 .01 0zM17.3 15.7a1 1 0 1 0 .01 0z']],
 s:[['#77858f','M1.5 20.5L3 12.5 8 5l7-2 5.5 5 2 8-2 4.5z'],['#a9b7bf','M3 12.5L8 5l3.5 6.5L8.5 20.5h-7z'],['#dfe7ea','M8 5l7-2 2.5 6-6 2.5z'],['#c1ccd2','M15 3l5.5 5-3 1z'],['#8f9da6','M11.5 11.5l6-2.5 2 11.5h-11z']],
 iron:[['#7595b0','M1.5 19.5L4 11h12l2 8.5z'],['#c6dcec','M4 11l4.5-5H20l-4 5z'],['#55748f','M16 11l4-5 2.8 8.5-4.8 5z'],['#9ab9d2','M4.9 12.5h10.3l1.2 5.2H3.4z'],['#fff','M6.3 10l2.8-3h3.3l-2.8 3z']],
 hide:[['#8c5426','M8.5 2.5L12 4l3.5-1.5 1 3.3L22 4.5l-.5 4.5-3.5 2 .5 4.5 3.5 3-2.5 3.5-4.5-2L12 22.5 9 20l-4.5 2L2 18.5l3.5-3L6 11 2.5 9 2 4.5l5.5 1.3z'],['#d99a58','M9.3 4.5L12 5.6l2.7-1.1.9 3 4.7-1-.3 1.7-3.7 2.2.6 5.9 3 2.7-.9 1.3-4.2-1.9L12 20.5l-2.8-2.1L5 20.3 4.1 19l3-2.7.6-5.9L4 8.2l-.3-1.7 4.7 1z'],['#f0c48c','M12 8c2 1.5 2.5 6 0 9-2.5-3-2-7.5 0-9z']],
 gem:[['#1f9fc4','M6 3.5h12l5 6L12 22 1 9.5z'],['#8fe9fa','M6 3.5L1 9.5h6.5zM18 3.5l5 6h-6.5z'],['#c9f7ff','M6 3.5h12l-1.5 6h-9z'],['#4fcbe6','M7.5 9.5h9L12 22z'],['#2fb2d4','M1 9.5h6.5L12 22z'],['#f4feff','M8 4.5h4l-3 4H8.2z']]};
// Troops: a sword and shield, a bow with an arrow, a horse's head, a trebuchet.
Object.assign(ART,{
 i:[['#dfe6e8','M20.5 1.5l2 2L11 15l-2-2z'],['#c98a3c','M7.2 12.2l4.6 4.6-1.5 1.5-1.6-1.6-3 3-1.9-1.9 3-3-1.1-1.1z'],['#d8dfe2','M9 5.5l7.5 2.4v5.4c0 4.3-3 7.4-7.5 9.2-4.5-1.8-7.5-4.9-7.5-9.2V7.9z'],['#d0452f','M9 7.4l5.7 1.8v4.1c0 3.2-2.1 5.6-5.7 7.2-3.6-1.6-5.7-4-5.7-7.2V9.2z'],['#ffd76a','M8 8.5h2v3.6h3.4v2H10v4.4H8v-4.4H4.6v-2H8z']],
 a:[['#b9773a','M8 .8C17 3 21 7.500 21 12s-4 9-13 11.200l-.6-2.200C14.500 19 17.600 15.800 17.600 12S14.500 5 7.400 3z'],['#f3ead2','M7.300 1.800h1.200v20.400H7.300z'],['#e9d9b0','M3 11.200h16v1.600H3z'],['#dfe6e8','M18.500 8.800L24 12l-5.500 3.200z'],['#e2574c','M0 8.800h3.600L6 12l-2.400 3.200H0L2.200 12z']],
 c:[['#5b3520','M13.500 1L9 3.500C5 7 3 12 3 22h5l2-12z'],['#b87443','M13 1.500l1.200 3.200c3 1 4.600 3.200 5.600 6l2.700 4.200c.6 1.200-.2 2.900-1.600 3.200l-2 .3c-1.200 0-2-.8-2.900-1.600l-2.700-.9c-.6 2.400 1 3.900 1.700 6.100H6c-.4-7 1-13 5.300-16.500z'],['#2a1710','M15 7.800a1.200 1.200 0 1 1 0 2.400 1.200 1.200 0 0 1 0-2.400zM20.300 14.600a.8.8 0 1 1 0 1.600.8.8 0 0 1 0-1.600z'],['#ffd76a','M17.300 8.600l1.300.8-3 6.400-1.400-.5z']],
 t:[['#8a5a30','M1 20h22v2.500H1z'],['#b9773a','M11 9.500h2.400L19 20.500h-2.800L12.200 13l-4 7.500H5.400z'],['#dba45c','M1.700 2.200L3.200.8 20.500 11.500l-1.200 2z'],['#7f8f98','M16.500 11h6v6h-6z'],['#b4c1c8','M16.500 11h6v2h-6z'],['#c3ccd0','M3 .3a2.700 2.700 0 1 1 0 5.400A2.700 2.700 0 0 1 3 .3z']]});
export const ico=k=>ART[k]?`<svg class="i c" viewBox="0 0 24 24" aria-hidden="true">${ART[k].map(a=>`<path fill="${a[0]}" d="${a[1]}"/>`).join('')}</svg>`:`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATH[k]}"/></svg>`;
// Troops. Each type beats one other: infantry > cavalry > archers > infantry.
// carry: how much each one hauls. work: how fast it gathers. time: how long training takes, against infantry.
export const TR={i:{n:'Infantry',beats:'c',cost:{f:10,w:6},carry:5,work:1.3,d:'Strong against cavalry. The fastest gatherers.'},a:{n:'Archers',beats:'i',cost:{f:8,w:10},carry:4,work:1,d:'Strong against infantry. Carry little.'},c:{n:'Cavalry',beats:'a',cost:{f:14,s:7},carry:7,work:.7,d:'Strong against archers. Carry the most, but gather slowly.'},
 t:{n:'Trebuchets',beats:'',cost:{w:22,s:16},carry:2,work:.3,time:2,at:4,d:'Break walls 5 times faster. At home they fire at attackers on their way to your walls. Slow, and weak in the open.'}};
export const TK=['i','a','c','t'],FOOT=['i','a','c']; // FOOT: everyone but the trebuchets
export const TREB={wall:5,guard:1.6,siege:1.2,field:.5,pace:.75,range:340,stone:2.5}; // range and stone: how far those at home shoot, and how hard (volley). The rest: trebuchets: damage to walls, then to troops when guarding, attacking a place and in the open, and march speed
export const zero=()=>({i:0,a:0,c:0,t:0});
// Buildings: base cost, base seconds, how many you may have (max) and the Keep level that allows them (at).
// The Keep and Walls have fixed places; everything else goes on a plot.
export const BL={
 keep:{n:'Keep',cost:{f:120,w:180,s:140},t:10,max:1,at:1},
 walls:{n:'Walls',cost:{s:110},t:8,max:1,at:1},
 farm:{n:'Farm',cost:{w:45,s:25},t:6,max:4,at:1,d:'Grows food for your city and troops.'},
 mill:{n:'Mill',cost:{w:50,s:25},t:6,max:4,at:1,d:'Cuts wood for buildings and troops.'},
 quarry:{n:'Quarry',cost:{f:30,w:50},t:6,max:4,at:1,d:'Digs stone for buildings and walls.'},
 barracks:{n:'Barracks',cost:{f:60,w:90,s:50},t:7,max:3,at:1,d:'Room for more troops, and faster training.'},
 store:{n:'Storehouse',cost:{f:40,w:70,s:30},t:6,max:2,at:1,d:'Holds more of every resource.'},
 smithy:{n:'Smithy',cost:{f:50,w:70,s:90},t:8,max:1,at:1,d:'All your troops hit harder.'},
 armory:{n:'Armory',cost:{f:80,w:100,s:120},t:10,max:1,at:2,d:'Forges weapons, armor and charms for heroes.'},
 hosp:{n:'Hospital',cost:{f:120,w:100,s:80},t:8,max:2,at:3,d:'More of your fallen troops recover.'},
 hall:{n:'Hero hall',cost:{f:130,w:130,s:130},t:10,max:1,at:3,d:'Heroes at home gain experience. Improves their skills.'}};
export const BK=Object.keys(BL),MAXL=15,ONE=['keep','walls','smithy','armory','hall'],MAKES={farm:'f',mill:'w',quarry:'s'},MADE={f:'farm',w:'mill',s:'quarry'};
export const wallMax=l=>300+260*l,storeCap=l=>Math.round(1000*1.4**(l-1)/50)*50;
// Plots in the city, in the order they open. There is one for every building in BL. Saves point at them by number: only ever add to the end.
export const PLOT=[[-175,8],[175,8],[-108,-82],[108,-82],[-112,104],[112,104],...[120,60,150,30,180,0,210,330,235,305,258,282].map(d=>[Math.round(Math.cos(d*Math.PI/180)*365),Math.round(Math.sin(d*Math.PI/180)*190)]),[-82,188],[82,188],[-214,-66],[214,-66]];
export const spot=p=>p===-1?[0,14]:p===-2?[0,236]:PLOT[p];
// Materials for gear, found in bandit camps and special lands.
export const MAT={iron:{n:'Iron',c:'#b9c4cc'},hide:{n:'Hide',c:'#d09a5b'},gem:{n:'Gems',c:'#6fd3e8'}};
// Gear: slot s, the stat it raises and how much per tier.
export const SLOT={weapon:['Weapon','iron',7],armor:['Armor','hide',7],charm:['Charm','gem',4]};
export const GEAR={
 spear:{n:'Sarissa',s:'weapon',k:'i',v:.1,d:'infantry damage'},bow:{n:'War bow',s:'weapon',k:'a',v:.1,d:'archer damage'},lance:{n:'Lance',s:'weapon',k:'c',v:.1,d:'cavalry damage'},spring:{n:'Bronze springs',s:'weapon',k:'t',v:.1,d:'trebuchet damage'},sickle:{n:'Golden sickle',s:'weapon',k:'gath',v:.12,d:'gathering speed'},
 plate:{n:'Bronze plate',s:'armor',k:'def',v:.07,d:'army toughness'},cloak:{n:'Rider’s cloak',s:'armor',k:'spd',v:.08,d:'march speed'},robe:{n:'Merchant’s robe',s:'armor',k:'carry',v:.15,d:'carrying'},
 banner:{n:'War banner',s:'charm',k:'size',v:.04,d:'army size'},horn:{n:'Battle horn',s:'charm',k:'rage',v:.15,d:'skill charge speed'},kit:{n:'Healer’s satchel',s:'charm',k:'heal',v:.07,d:'fallen who recover'},ring:{n:'Scholar’s ring',s:'charm',k:'xp',v:.15,d:'experience'}};
export const TIER=[null,['Common','#aeb9b3'],['Fine','#8fdc6b'],['Rare','#6fb7ff'],['Epic','#d294ff'],['Legendary','#ffc93c']];
// Special lands give their owner a kingdom-wide buff and materials.
export const LAND={c:['Horse Pastures','f','hide','Cavalry hit 15% harder'],i:['Iron Hills','s','iron','Infantry hit 15% harder'],a:['Old Yew Forest','w','hide','Archers hit 15% harder'],xp:['Gem Caves','s','gem','Heroes learn 25% faster']};
// Heroes: historical figures (the short keys are internal and stay fixed for saves). For each island you pick one Governor and four leaders.
// Leaders take armies out. t: the troops they lead best. out: what they add on the map from the first minute. war: in any fight. sk: their skill.
export const HR={
 bram:{n:'Leonidas',role:'Infantry',t:'i',col:'#c2553f',hair:'#5b3a22',out:'Infantry with him gather 40% faster',war:'Infantry hit 25% harder',sk:'Shield wall: halves damage for 5 seconds'},
 wren:{n:'Tomoe',role:'Archers',t:'a',col:'#4d8fa8',hair:'#22242b',out:'Archers with her carry twice as much',war:'Archers hit 25% harder',sk:'Volley: a burst of extra damage'},
 isol:{n:'Joan',role:'Cavalry',t:'c',col:'#8b5fb0',hair:'#6b4227',out:'Marches 25% faster',war:'Cavalry hit 25% harder',sk:'Charge: a burst of extra damage'},
 deme:{n:'Demetrius',role:'Siege',col:'#a8763a',hair:'#3a2a1c',out:'His loads hurry the builders twice as much',war:'Hits camps, villages and cities 20% harder. Breaks walls 50% faster',sk:'City taker: a burst, stronger against places'},
 saca:{n:'Sacagawea',role:'Gatherer',col:'#7fb04a',hair:'#1d1a22',skin:'#c98f62',out:'Gathers 50% faster, carries 40% more, learns double',war:'20% more of her fallen recover',sk:'Safe trail: brings back some of those who just fell'},
 hann:{n:'Hannibal',role:'Tactics',col:'#3f6f8f',hair:'#2a1c14',skin:'#b97e54',out:'Leads 15% more troops',war:'Hits 20% harder with infantry, archers and cavalry together',sk:'Encircle: the enemy can’t hit back for 3 seconds'},
 khut:{n:'Khutulun',role:'Hunter',col:'#b0457a',hair:'#1d1a22',skin:'#e3b184',out:'Camps pay her 50% more',war:'Hits armies in the open 25% harder',sk:'Throw: knocks out a share of the enemy'},
 spar:{n:'Spartacus',role:'Recruiter',col:'#6d7a3a',hair:'#4a2f1c',out:'15% of the beaten follow him home',war:'Hits harder as his army shrinks, up to 30%',sk:'Uprising: hits 50% harder for 6 seconds'}};
// Governors never leave the city. do: their work from the first minute, with p their strength. aid: what they give your armies. def: when the city is attacked.
export const GV={
 tam:{n:'Cleopatra',role:'Wealth',col:'#2f8f86',hair:'#1d1a22',do:p=>`Farms, mills and quarries make ${pc(p)} more`,aid:p=>`Armies carry ${pc(p)} more`,def:'Walls hold twice as long'},
 arch:{n:'Archimedes',role:'Building',col:'#5a7d8c',hair:'#d9d6cc',do:p=>`Buildings go up ${pc(2*p)} faster`,aid:()=>'Trebuchets cost half and train twice as fast',def:'50% more militia'},
 sunt:{n:'Sun Tzu',role:'Training',col:'#a34a3a',hair:'#2a2422',skin:'#e3b184',do:p=>`Troops train ${pc(2*p)} faster`,aid:p=>`Armies hit ${pc(p/2)} harder`,def:'Defenders are 20% tougher'},
 wuze:{n:'Wu Zetian',role:'Upkeep',col:'#b98a2c',hair:'#1d1a22',skin:'#f0cda6',do:p=>`Troops cost ${pc(.75*p)} less`,aid:()=>'Big armies eat half as much',def:'Archers in the city hit 50% harder'},
 flor:{n:'Nightingale',role:'Healing',col:'#6a6fa8',hair:'#5a3b22',do:p=>`Leaders learn ${pc(2*p)} faster`,aid:p=>`${pc(1.5*p)} more of the fallen recover`,def:'40% of fallen defenders recover'},
 zhen:{n:'Zheng He',role:'Travel',col:'#2f6fa1',hair:'#2a2422',skin:'#dba878',do:p=>`Armies march ${pc(p)} faster`,aid:p=>`Villages and lands pay ${pc(3*p)} more`,def:'Cavalry in the city hit 50% harder'}};
export const LK=Object.keys(HR),GK=Object.keys(GV);for(const k of GK)HR[k]=GV[k];
export const ARMS={bram:'spear',wren:'bow',isol:'lance',deme:'spring',saca:'sickle',hann:'bow',khut:'lance',spar:'spear'}; // the weapon that suits each leader
export const CREW={gov:'tam',heroes:['bram','wren','isol','saca']}; // who goes unless you choose, and in the tour
HR.raid={n:'Bandits',col:'#3a2c26'}; // leads the raiders that camps send out
HR.king={n:'The High King',col:'#e8b32e'}; // see king.js
// Perks: a hero picks one every 3 levels. PK for leaders, PG for Governors.
const PK={dmg:['Fierce','Army hits 15% harder'],size:['Commander','Leads 6% more troops'],spd:['Swift','Marches 12% faster'],gath:['Provider','Gathers 15% faster, carries 15% more'],heal:['Healer','15% more of the fallen recover']};
export const PG={rich:['Treasurer','Farms, mills and quarries make 4% more'],mason:['Mason','Buildings go up 8% faster'],drill:['Drillmaster','Troops train 8% faster'],teach:['Teacher','Leaders learn 8% faster'],guard:['Warden','Defenders are 8% tougher']};
export const perksOf=h=>GV[h.k]?PG:PK;
export const perk=(h,k)=>h.p[k]||0,perkPts=h=>Math.floor(h.lv/3)-Object.values(h.p).reduce((a,b)=>a+b,0);
// Which perk is suggested next, by how many a hero has. Starts over after five.
const LIKE={bram:['dmg','size','dmg','heal','spd'],wren:['dmg','size','dmg','gath','heal'],isol:['dmg','spd','dmg','size','heal'],deme:['dmg','size','dmg','spd','heal'],saca:['gath','spd','gath','size','heal'],hann:['size','dmg','size','dmg','heal'],khut:['dmg','spd','dmg','heal','size'],spar:['dmg','heal','dmg','size','spd'],
 tam:['rich','mason','rich','guard','teach'],arch:['mason','rich','mason','guard','drill'],sunt:['drill','guard','drill','rich','teach'],wuze:['rich','drill','guard','rich','mason'],flor:['teach','guard','teach','rich','drill'],zhen:['rich','guard','mason','rich','drill']};
export const perkSum=p=>Object.values(p).reduce((a,b)=>a+b,0),perkTip=h=>LIKE[h.k][perkSum(h.p)%5];
export const addPerk=(h,k)=>{if(perkPts(h)>0)h.p[k]=perk(h,k)+1};
export const waiting=()=>crewOf(me()).filter(h=>perkPts(h)>0); // your heroes with a perk to pick
export function perkAll(hs){for(const h of hs)while(perkPts(h)>0)addPerk(h,perkTip(h))}
export const LORDS=[{n:'You',c:'#2f7de1',x:300,y:1490},{n:'Attila',c:'#d63c31',x:1500,y:1500},{n:'Alexander',c:'#8e44c9',x:1490,y:300},{n:'Croesus',c:'#ef8e1f',x:310,y:310}];
export const BAND=4;LORDS.push({n:'Bandits',c:'#5a3d33'}); // raiders belong to nobody on G.lords; lordOf gives them a stand-in
// Each island has its own rivals, one per personality: raider, conqueror, wealthy.
const RIVALS=[['Attila','Alexander','Croesus'],['Genghis Khan','Julius Caesar','Mansa Musa'],['Boudica','Napoleon','Kublai Khan'],['Tamerlane','Cyrus','Suleiman'],['Ramesses','Charlemagne','Harun al-Rashid']];
export const nameRivals=(isl,t)=>(t&&t[0]==='final'?FOES:RIVALS[(isl-1)%RIVALS.length]).forEach((n,i)=>LORDS[i+1].n=n);
// Rival personalities: war = eagerness to attack, army = share of troop room to fill, guard = share kept home, b = building tastes.
export const PERS=[
 {war:.6,army:.8,guard:.2,b:{farm:1.2,mill:1.3,quarry:1.2,barracks:1.1,smithy:.9,walls:.9,store:.8,keep:1.3,armory:.8,hosp:.6,hall:.7}},
 {t:'raider',war:1,army:1,guard:.15,b:{farm:1.2,mill:1.1,quarry:1,barracks:1.4,smithy:1.3,walls:.6,store:.7,keep:1.2,armory:1.1,hosp:.8,hall:.6}},
 {t:'conqueror',war:.6,army:.85,guard:.2,b:{farm:1.2,mill:1.3,quarry:1.3,barracks:1.2,smithy:1,walls:.8,store:.8,keep:1.5,armory:.8,hosp:.6,hall:.8}},
 {t:'wealthy',war:.35,army:.75,guard:.4,b:{farm:1.4,mill:1.4,quarry:1.4,barracks:1,smithy:.9,walls:1.4,store:1.2,keep:1.3,armory:.7,hosp:.6,hall:.8}}];
// Difficulty: every number moves about 10% per tier, so each tier is one small step up from the last.
// inc = rivals' income, war = their eagerness, rest = seconds they
// leave your city alone between attacks, sacks = breaches you survive, hold = seconds a rival must hold the Crown to win,
// gang = how much they team up on you late, edge = strength they want before taking the Crown from you (lower is bolder),
// lead = how close their leaders' level is to your best leader's when an isle starts, pact = seconds between attacks by all of them together
// and share = how much of their troops at home comes along (see pact),
// firm = how much of the outlaw stronghold is left at the very least, however many camps you beat.
export const DIFF=[
 {n:'Easy',  inc:.7, war:.5, rest:480,sacks:3,hold:Infinity,gang:0,  edge:1,  lead:0,  pact:0,  firm:.35},
 {n:'Normal',inc:.77,war:.55,rest:440,sacks:3,hold:3600,    gang:.05,edge:.95,lead:.5, pact:0,  firm:.35},
 {n:'Tough', inc:.85,war:.6, rest:400,sacks:3,hold:3300,    gang:.1, edge:.9, lead:.65,pact:600,share:.42,firm:.42},
 {n:'Hard',  inc:.93,war:.67,rest:365,sacks:3,hold:3000,    gang:.15,edge:.85,lead:.8, pact:480,share:.48,firm:.5},
 {n:'Brutal',inc:1.08,war:.73,rest:330,sacks:2,hold:2700,    gang:.2, edge:.8, lead:.9, pact:390,share:.54,firm:.57},
 {n:'Legend',inc:1.25,war:.85,rest:270,sacks:2,hold:2400,    gang:.25,edge:.75,lead:1,  pact:250,share:.68,firm:.65}];
export const AUTO={war:.8}; // how the simulator plays your seat, the same on every tier
export const dif=()=>DIFF[G.diff];
const pct=x=>Math.round(Math.abs(x-1)*100);
export const wealth=(d,isl,t)=>DIFF[d].inc*(1+.2*Math.min(3,isl-1))*(t[0]==='final'?.85+.07*Math.max(0,d-3):t.includes('league')?.62:1); // rivals earn more on every new island, up to the fourth, and less where they are allies, who lose nothing to each other
// What a difficulty changes on this kind of island, in the numbers the game uses.
export function diffText(d,isl=1,t=['home'],few){ // few: the shortest form, for choosing an isle on a phone
  const D=DIFF[d],k=wealth(d,isl,t),o=[`Rivals earn ${pct(k)?`${pct(k)}% ${k<1?'less':'more'} than you`:'as much as you'}`],T=k=>t.includes(k)||t[0]==='final'&&k!=='crown'&&k!=='winter';
  if(T('crown'))o.push(`A rival needs ${RACE[d]/60} minutes at the Crown, you need 10`);
  else{if(!T('bandit'))o[0]+=D.hold===Infinity?' and can’t win by the Crown':` and need ${Math.round(D.hold/60)} minutes at the Crown to win`;
    if(T('league'))o.push(`Their first joint attack brings ${Math.round((.26+1.5*d/100)*(t.length>1?.8:1)*100)}% of their troops, later ones more`);else if(isl>1)o.push(`They rest about ${Math.round(D.rest/60)} minutes between attacks on your city`);
    o.push(`Breach ${D.sacks+1} ends your rule`)}
  if(isl>1&&D.lead)o.push(`Their leaders start at ${D.lead<1?`${Math.round(D.lead*100)}% of `:''}your best leader’s level`);if(D.pact&&!T('league'))o.push(T('crown')?'They march on the Crown together when you hold it':'They strike together when they can win');
  if(t[0]==='final')o.push(`The High King leads ${fmt(THRONE(d))} men, and his charge kills ${Math.round((.2+.06*d)*100)}% of an army`);else if(T('bandit'))o.push(`Outlaw bands that rob you are ${Math.round((.7+.12*d)*100)}% of full size`);
  if(few)return[`Rivals earn ${pct(k)}% ${k<1?'less':'more'}`,...(isl>1&&D.lead?[`leaders ${Math.round(D.lead*100)}% of your best`]:[]),...(T('crown')?[`${RACE[d]/60} min at the Crown`]:[`breach ${D.sacks+1} ends it`]),...(t[0]==='final'?[`${fmt(THRONE(d))} guards`]:D.pact&&!T('league')?['strike together']:[])].join(', ')+'.';
  return o.join('. ')+'.';
}
export const CROWN_T=480,CROWN_AT=1800; // seconds to hold the Crown Keep, and when its gates open (saved per game as G.crownAt)
export const SHIELD=900,shielded=()=>G.t<SHIELD||tw('crown'); // no city can be attacked before this, yours or theirs
export const shieldFor=()=>tw('crown')?'as long as the Crown calls':`for ${clock(SHIELD-G.t)}`;
// Islands. Each kind has a rule that changes how you play, and leaves you something for good when you win there. G.tw lists the kinds of this island:
// one, or two at once after all of them are won. G.troph lists what you have won, G.stars counts the islands won since then.
export const TW={
 home:{n:'Home Isle',rule:['Three rivals, one crown'],win:'Take all three rival cities, or hold the Crown Keep for 8 minutes',gift:'Royal charter',what:'one more builder'},
 winter:{n:'Frost Isle',ic:'f',rule:['Winter comes every 6 minutes and lasts 2','Farms stop, armies slow down and every soldier eats. Without food they desert'],win:'Take all three rival cities, or hold the Crown Keep for 8 minutes',gift:'Deep cellars',what:'stores hold 30% more, and twice the supplies to start',tint:'rgba(236,246,255,.5)'},
 league:{n:'League Isle',ic:'x',rule:['Your rivals are allies','From minute 15 they attack your city together every 6 minutes. Each one you beat is shaken for 90 seconds: strike then'],win:'Take all three rival cities, or hold the Crown Keep for 8 minutes',gift:'Old guard',what:'you start with twice the troops',tint:'rgba(96,70,130,.26)'},
 bandit:{n:'Outlaw Isle',ic:'armor',rule:['An outlaw king sits in the middle and grows stronger','His warbands rob every city, yours too. Each camp you beat makes his stronghold 3% weaker'],win:'Take the outlaw stronghold, or all three rival cities',gift:'Outlaw friends',what:'raiders leave you alone, and camps pay 25% more',tint:'rgba(196,112,44,.26)'},
 crown:{n:'Crown Isle',ic:'k',rule:['No city can be attacked','The Crown Keep opens at minute 8. Your time there adds up, even if you lose it, 25% faster for each special land you hold'],win:'Be first to fill your time at the Crown, 10 minutes for you',gift:'Royal seal',what:'villages and lands pay 25% more',tint:'rgba(232,176,40,.2)'}};
// The last isle, open once every kind has been won. It has the rules of the League and the Outlaws too: see tw.
TW.final={n:'Throne Isle',ic:'k',rule:['Your three greatest rivals serve the High King. They attack your city together every 6 minutes from minute 15. Beat them, and their cities are shaken for 90 seconds: strike then','Once all three cities have fallen the High King wakes. Break his banners, get out of the red circles when he charges, and finish him on his throne'],win:'Take all three cities, then beat the High King',gift:'High crown',what:'all your troops hit 10% harder',tint:'rgba(126,74,170,.22)'};
export const THRONE=d=>1400+380*d; // the High King's guard at the start, 12 more every minute
export const FOES=['Genghis Khan','Alexander','Mansa Musa'],isFinal=()=>tw('final');
export const PAIR={winter:'Winters stop your farms, and every soldier eats',league:'Rivals are allies and attack you together every 6 minutes from minute 15',bandit:'An outlaw king grows stronger and robs every city. Beaten camps weaken him',crown:'Cities are safe. Time at the Crown adds up, faster with special lands'}; // short, for two at once
export const PAIRS=[['winter','league'],['winter','crown'],['league','bandit'],['winter','bandit']];
export const tw=k=>!!G&&((G.tw||['home']).includes(k)||(k==='league'||k==='bandit')&&(G.tw||[])[0]==='final'),has=(l,k)=>!l.id&&(G.troph||[]).includes(k);
export const isleName=t=>t.length>1?t.map(k=>TW[k].n.replace(' Isle','')).join(' and ')+' Isle':TW[t[0]].n;
export const winBy=t=>TW[t.find(k=>k==='bandit'||k==='crown')||t[0]].win;
// Winter: the first after 5 minutes, then every 6, for 2 minutes.
export const FROST={from:300,every:360,len:120},frost=()=>{if(!tw('winter'))return null;const x=G.t-FROST.from,y=(x%FROST.every+FROST.every)%FROST.every,on=x>=0&&y<FROST.len;return{on,left:on?FROST.len-y:x<0?-x:FROST.every-y}};
export const cold=()=>{const f=frost();return!!f&&f.on},frozen=n=>n.r==='f'&&cold();
export const HOST=360,RACE=[1800,1500,1320,1200,1080,960]; // seconds between attacks by the League, and what a rival needs at the Crown on Crown Isle, by difficulty
export const race=o=>o?RACE[G.diff]:600;
export const BLESS=1.25; // after a win, all your troops hit this much harder while you stay
export const STAY=300; // seconds you may stay on an island after winning it
export const K={speed:50,carry:5,hit:.2,siege:.05,wound:.4};
// Goals: id, text, reward, amount, done when, 1 if it is done in the city.
export const GOALS=[
 ['wood','Tap a wood pile, or drag to it from your city','w',80,()=>G.st.gath>0||me().heroes.some(h=>h.out)],
 ['load','Bring a full load home','s',80,()=>G.st.gath>0],
 ['up','Open your city and upgrade a building','f',120,()=>me().bl.some(x=>x.l>1),1],
 ['plot','Put a new building on an empty plot','w',150,()=>me().bl.filter(x=>x.l).length>8,1],
 ['train','Train 10 troops at the Barracks','w',120,()=>G.st.trained>=10,1],
 ['camp','Beat a bandit camp','s',150,()=>G.st.camps>0],
 ['keep3','Raise your Keep to level 3 for more plots and troops','f',250,()=>me().b.keep>2,1],
 ['vil','Capture a village for steady income','w',300,()=>G.st.vils>0],
 ['arm','Build an Armory','s',250,()=>me().b.armory>0,1],
 ['gear','Forge gear for a hero','f',300,()=>me().heroes.some(h=>Object.keys(h.g).length)],
 ['win','Win a battle against a rival','s',300,()=>G.st.wins>0],
 ['keep5','Raise your Keep to level 5 for more plots and troops','f',500,()=>me().b.keep>4,1],
 ['land','Capture a special land for its buff','w',800,()=>G.sites.some(s=>s.b&&s.o===0)],
 ['skill','Improve a hero’s skill at the Hero hall','f',800,()=>crewOf(me()).some(h=>h.sr>0),1],
 ['fine','Upgrade a piece of gear to Rare','s',1500,()=>me().heroes.some(h=>Object.values(h.g).some(g=>g.t>2))],
 ['keep10','Raise your Keep to level 10','f',3000,()=>me().b.keep>9,1],
 ['end','Take every rival city, or hold the Crown Keep for 8 minutes','f',0,()=>false]];
