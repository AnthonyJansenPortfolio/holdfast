# The PC version: where it stands and what is next

Written on December 30, 2026, and last updated at version 0.29.2. Work in a copy of this repo on the owner's PC.
How the computer layout works in code: "The computer layout" in `README.md`. Update this file as things get done.

## What the owner wants

- Basically the same game, but done properly for PC, to be sold on Steam. It must feel like a finished PC game, in full screen.
- One shared game. A remake in Godot, like WasteAway Inc., was considered and not chosen: the same rules would have to be kept up twice.
- Fast rounds of trying things on the PC, without downloading a build or waiting for GitHub each time.
- The owner's main monitor is 4K at 150% and 60 Hz, which the game sees as 2560 by 1440. The other two are 2560 by 1440 at 144 Hz. Check every screen at that size first, then 1920 by 1080 and 1280 by 720.

## Working on the PC

1. Needs Git and Node 24. Clone the repo; the game itself needs no install.
2. Double-click `play.cmd`, or run `npm run play`. The game opens at http://localhost:4700/ and reloads whenever a file of the game is saved. It keeps its own save there, apart from the installed app and the website. Save codes move a game across.
3. The real Windows app from the same files: `npm ci` once, then `npm run desktop`. Do this for anything about the window itself: full screen, Quit, save files.
4. Tests use Playwright, which is not in `package.json`: `npm i --no-save playwright`, then `npx playwright install chromium`. Run `node tools/pc.js` after any change to the computer layout, and all of the tests in `CLAUDE.md` before a release.
5. Try things locally first. A push to `main` updates the live game on every device within a minute or so, the owner's phone too.

`play.cmd` works on the owner's Windows PC. Run tests with `node tools/all.js`, one at a time at the lowest priority: several at once max out every core, tests time out, and the owner's videos and games stutter.

## Done in 0.18.0

- Leaders, builders and Barracks on the left, panels on the right, a bigger small map, tooltips, right-click orders, more keys.
- Everything grows with the monitor. Sizes Small, Normal and Large.
- Menus in the middle of the screen, and a Full screen button in the browser too.

## Done in 0.19.0

- The camera: the wheel, W A S D, H, the small map and dragging are all smooth, the city stays put when a panel opens, and armies are drawn between steps. `tools/pc.js` checks it frame by frame.
- Not checked: how it feels to the owner on the real monitor. Ask. The numbers to change are in `goTo`, `camTick` and `keyPan`.

## Done in 0.20.0

- A Settings page from the title screen and from pause: music, sounds, camera speed, interface size, full screen.

## Done in 0.21.0

- Keys for building, upgrading and training, and 1 to 9 inside those panels. `tools/keys.js` checks them. They moved closer to W A S D in 0.25.0.

## Done in 0.22.0

- Continue says which game it is. Load game on the title screen and in the pause menu, Save game in the pause menu. How it works: "Saved games" in `README.md`.
- The spare save from before is in the list. `tools/saves.js`, `tools/keys.js` (phone apps) and `tools/desktop.js` check all of it.
- Not checked: real phones, and Steam Cloud between two computers.

## Done in 0.24.0

- Save and quit in the pause menu, on every device. In a browser it closes the page if the browser allows it, and otherwise says to close it.

## Done in 0.25.0

- From the owner's first long playtest on the PC: keys around the left hand, a Controls page, perks that glow, dropping off troops in one order, one panel for gear. `tools/playtest.js` checks them.
- The Desktop shortcut "Rival Isles" starts the Windows app from the owner's project folder, without a terminal. It builds `www/` first, so it always runs what is in that folder. Its icon is in `dist/`.

## Done in 0.25.1 to 0.26.1

- Battles won counts every battle, the whole map answers the mouse, the leader you pick is the one who goes, just enough troops for a fight, and no army that never runs out.
- All of it came from the owner playing in the Windows app and sending save codes.

## Done in 0.27.0

- A last isle with an ending, and harder difficulties with attacks by all rivals together.
- Much faster drawing of armies. To measure: start the app with `--disable-gpu-vsync --disable-frame-rate-limit` and count frames.
- Not checked: how hard Brutal, Legend and Throne Isle feel to the owner. Ask for a save code.

## Done in 0.28.0

- The game is split into files: "The files" in `README.md`. Nothing about playing changed.
- Steam tested with Valve's test game: the app connects, achievements unlock, and the overlay draws over the game. Off until there is an App ID.
- The owner wants Windows through Steam, iOS and Android. No controller support.

## Done in 0.28.1

- The owner said the game lagged, with 13 armies out. It could not be made to stutter here, but the graphics process was busy for 7 to 10 ms of every frame. Now about 4. The owner's log afterwards: 27 minutes with up to 17 armies, 60 frames a second, not one late.

## Done in 0.29.0

- The owner won Throne Isle on Legend and called the end anticlimactic: 20 quiet minutes, 136 camps, then everyone at once. Now the High King's fight, see "The High King" in `README.md`.
- Not checked: how hard it feels to a person. `tools/king.js` plays it with perfect dodging or none at all. Ask for a save code.
- Also from the owner: hunting armies on the road cost nothing, and that won every match. Armies now hit back on the move, and rivals help each other's armies (`rescue`), learn from losses (`l.hunt`) and come home when you march on a city.
- 0.29.1: the owner then lost on Legend at minute 15, before the High King, to 893 allied troops against 573, because the city hit one army at a time. With 720 at home it now holds, before it never did. The High King himself has not been played by a person yet. Trebuchets at home were hardly better than soldiers, so now they shoot at who comes (`volley`, `TREB.stone`).
- 0.29.2: the owner held for 71 minutes on Legend and saw no way to win: no city could fall, and the march panel promised wins against armies it did not count. Now a beaten joint attack leaves a city shaken, the forecast counts who comes home, the goal line names the city to strike, and leaders who are behind catch up (`CATCH`). Still not played by a person: the High King.

## Next

None of these has been started.

- The finale as a Steam achievement, and one for each difficulty: `opt.crowned` has the highest one won.
- The whole city beside the map.
- The owner's Steamworks account and App ID. The overlay and achievements work in a test, see `steam/README.md`.
- The Windows app is not signed, so Windows warns about an unknown publisher.
