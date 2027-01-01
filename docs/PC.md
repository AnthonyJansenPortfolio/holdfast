# The PC version: where it stands and what is next

Written on December 30, 2026, and last updated at version 0.25.0. Work in a copy of this repo on the owner's PC.
How the computer layout works in code: "The computer layout" in `README.md`. Update this file as things get done.

## What the owner wants

- Basically the same game, but done properly for PC, to be sold on Steam. It must feel like a finished PC game, in full screen.
- One shared game. A remake in Godot, like WasteAway Inc., was considered and not chosen: the same rules would have to be kept up twice.
- Fast rounds of trying things on the PC, without downloading a build or waiting for GitHub each time.
- The owner's monitor is 2560 by 1440. Check every screen at that size first, then 1920 by 1080 and 1280 by 720.

## Working on the PC

1. Needs Git and Node 24. Clone the repo; the game itself needs no install.
2. Double-click `play.cmd`, or run `npm run play`. The game opens at http://localhost:4700/ and reloads whenever `index.html` is saved. It keeps its own save there, apart from the installed app and the website. Save codes move a game across.
3. The real Windows app from the same files: `npm ci` once, then `npm run desktop`. Do this for anything about the window itself: full screen, Quit, save files.
4. Tests use Playwright, which is not in `package.json`: `npm i --no-save playwright`, then `npx playwright install chromium`. Run `node tools/pc.js` after any change to the computer layout, and all of the tests in `CLAUDE.md` before a release.
5. Try things locally first. A push to `main` updates the live game on every device within a minute or so, the owner's phone too.

`play.cmd` works on the owner's Windows PC. Starting all the tests at once there can make one time out while loading; run them in two groups.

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

- Keys for building, upgrading and training: B, T, U, and 1 to 9 inside those panels. `tools/keys.js` checks them.

## Done in 0.22.0

- Continue says which game it is. Load game on the title screen and in the pause menu, Save game in the pause menu. How it works: "Saved games" in `README.md`.
- The spare save from before is in the list. `tools/saves.js`, `tools/keys.js` (phone apps) and `tools/desktop.js` check all of it.
- Not checked: real phones, and Steam Cloud between two computers.

## Done in 0.24.0

- Save and quit in the pause menu, on every device. In a browser it closes the page if the browser allows it, and otherwise says to close it.

## Done in 0.25.0

- From the owner's first long playtest on the PC: keys around the left hand, a Controls page, perks that glow, dropping off troops in one order, one panel for gear. `tools/playtest.js` checks them.
- The Desktop shortcut "Rival Isles" starts the Windows app from the owner's project folder, without a terminal. It builds `www/` first, so it always runs what is in that folder. Its icon is in `dist/`.

## Next

None of these has been started.

### Later

- The whole city beside the map.
- Controller support.
- Steam achievements and overlay, which need the Steamworks SDK and the owner's account. See `steam/README.md`.
- The Windows app is not signed, so Windows warns about an unknown publisher.
