// Steam: the overlay (Shift+Tab) and achievements, through steamworks.js. Only the main process talks to Steam, never the page.
// APP is the game's App ID once there is one. Until then Steam is off, unless RIVAL_STEAM has an ID: 480 is Spacewar, Valve's own
// game for tests, which every account may use. See steam/README.md.
const APP = 0, id = +process.env.RIVAL_STEAM || APP;

// The game must run just as well without Steam, so nothing here may throw.
let steam = null, why = id ? '' : 'no App ID yet';
if (id) try {
  const works = require('steamworks.js');
  steam = works.init(id);
  works.electronEnableSteamOverlay(); // has to come before the app is ready
} catch (e) { why = e.message; console.error('Steam is off:', why); }

module.exports = {
  on: () => !!steam,
  why: () => why,
  // True when Steam has it, also when it was there before.
  achieve(name) {
    if (!steam || typeof name !== 'string' || !/^[A-Z0-9_]{1,64}$/.test(name)) return false;
    try { return steam.achievement.isActivated(name) || steam.achievement.activate(name); } catch (e) { console.error('Achievement:', e.message); return false; }
  },
  api: () => steam, // for tools/steam.js
};
