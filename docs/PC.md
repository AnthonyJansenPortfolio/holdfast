# The PC version: where it stands and what is next

Written on December 30, 2026, and last updated at version 0.19.0. Work in a copy of this repo on the owner's PC.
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

## Next, in this order

The owner asked for the first three on December 30, 2026. None of them has been started.

### 1. A proper settings menu

- One Settings page, from the title screen and from pause: music volume, sound volume, interface size, full screen, camera speed. Later: changing keys.
- Now there are only on and off buttons: `opt.mus`, `opt.snd` and `opt.size`, saved with `saveOpt`. Music volume is `mus.vol`; `sfx` has no volume yet.
- Phones keep their short menus. There is little height there, and `tools/menus.js` checks that they fit.

### 2. Continue, and loading earlier saves

- Continue exists and appears once there is a save. It should say which game it is: island, difficulty, time played.
- Add Load game: a list with island, difficulty, time played and date, with Load and Delete (ask first), and Save game in the pause menu.
- Now there is one save, `holdfast.save.v1`, and one spare, `holdfast.save.prev`, which holds the game that a new one replaced. Never lose either, and never rename the keys.
- Starting or loading another game should put the current one in the list first.
- Write with `keep(key, text)`, under names like `holdfast.slot.1`. The Windows app accepts any `holdfast.` name and Steam Cloud takes every `*.json`. There is no way to delete a key through `keep` yet.
- Saves from the list go through `migrate`, like any other.

### 3. Quit

- The Windows app has Quit on the title screen only. Add it to the pause menu.
- In a browser, a page often may not close itself. Show Quit only in the Windows app and the installed web app, and say to press Alt+F4 if closing fails. Not tried yet.

### 4. Later

- The whole city beside the map.
- Controller support.
- Steam achievements and overlay, which need the Steamworks SDK and the owner's account. See `steam/README.md`.
- The Windows app is not signed, so Windows warns about an unknown publisher.
