// The game being played (G) and the settings (opt). G can only be replaced with putG.

export let G=null,playing=false,opt={snd:true,mus:true,musV:1,sndV:1,cam:1,diff:1,spd:1,size:1,perks:0,keys:{}}; // perks: 1 picks the suggested ones by itself. keys: what the player changed in Controls. musV and sndV: volumes above 0, kept while mus and snd are off. cam: camera speed
export const me=()=>G.lords[0],sum=u=>{u.t??=0;return u.i+u.a+u.c+u.t}; // adds the trebuchets that older saves don't have
export const id=()=>++G.nid;
// l.gov is the Governor, l.heroes the four leaders, G.bench your heroes who sat this island out.
export const crewOf=l=>l.gov?[l.gov,...l.heroes]:l.heroes;
export const prac=()=>!!(G&&G.tour&&G.tour.prac);
export const resting=()=>!!G.tour&&(G.tour.prac||G.t<600); // rivals wait while you learn, for up to 10 minutes
// The shape of G. It goes up whenever that changes: add a step to migrate in ui/saves.js and never remove one.
export const SCHEMA=10;
// Other files can read these but not replace them, so they call these instead.
export const putG=v=>G=v,putPlaying=v=>playing=v;
