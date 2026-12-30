# The PC version: where it stands and what is next

Written on December 30, 2026, at version 0.18.0, for the next session, which should work in a copy of this repo on the owner's PC.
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

`play.cmd` was written on Linux and has not been run on Windows yet. The server behind it was tested.

## Done in 0.18.0

- Leaders, builders and Barracks on the left, panels on the right, a bigger small map, tooltips, right-click orders, more keys.
- Everything grows with the monitor. Sizes Small, Normal and Large.
- Menus in the middle of the screen, and a Full screen button in the browser too.

## Next, in this order

The owner asked for the first four on December 30, 2026. None of them has been started.

### 1. The camera is "very glitchy"

The owner most likely saw this in 0.17.0, where a 1440p window could hardly zoom out (the furthest zoom was .76, and a game starts at .8). 0.18.0 fixed that limit. Ask whether it still feels bad, and when.
Measured in 0.18.0 at 2560 by 1440, frame by frame:

| Action | What happens |
| --- | --- |
| One notch of the wheel | zoom jumps 15% in a single frame, no easing |
| H, or going to a place | the view jumps up to 1141 points in a single frame |
| W A S D | starts and stops at full speed, 560 points a second |
| Dragging | the map skips 8 points when the drag starts (`pan.mv`) |

No frame went backwards. Frame times came from a machine without a graphics card, so measure speed on the PC.

Ideas, for the computer layout only:
- Ease the wheel toward a target zoom while the place under the mouse stays put.
- Glide in `look` and `lookHome`, and cancel the glide on any drag, key or wheel. `begin` should still snap.
- Ease W A S D in and out, and start a drag from where it was recognized.
- In the city, `drawTown` slides the whole view when a panel opens. Move it only if the panel would cover the chosen building. The city's wheel zoom also ignores where the mouse is.
- The game runs at 30 steps a second and armies are drawn where the last step left them, so they may look jerky on a fast monitor. Draw them between steps if so.

`tools/pc.js` reads `HF.cam` right after some actions, so it will need short waits.

### 2. A proper settings menu

- One Settings page, from the title screen and from pause: music volume, sound volume, interface size, full screen, camera speed. Later: changing keys.
- Now there are only on and off buttons: `opt.mus`, `opt.snd` and `opt.size`, saved with `saveOpt`. Music volume is `mus.vol`; `sfx` has no volume yet.
- Phones keep their short menus. There is little height there, and `tools/menus.js` checks that they fit.

### 3. Continue, and loading earlier saves

- Continue exists and appears once there is a save. It should say which game it is: island, difficulty, time played.
- Add Load game: a list with island, difficulty, time played and date, with Load and Delete (ask first), and Save game in the pause menu.
- Now there is one save, `holdfast.save.v1`, and one spare, `holdfast.save.prev`, which holds the game that a new one replaced. Never lose either, and never rename the keys.
- Starting or loading another game should put the current one in the list first.
- Write with `keep(key, text)`, under names like `holdfast.slot.1`. The Windows app accepts any `holdfast.` name and Steam Cloud takes every `*.json`. There is no way to delete a key through `keep` yet.
- Saves from the list go through `migrate`, like any other.

### 4. Quit

- The Windows app has Quit on the title screen only. Add it to the pause menu.
- In a browser, a page often may not close itself. Show Quit only in the Windows app and the installed web app, and say to press Alt+F4 if closing fails. Not tried yet.

### 5. Later

- The whole city beside the map.
- Controller support.
- Steam achievements and overlay, which need the Steamworks SDK and the owner's account. See `steam/README.md`.
- The Windows app is not signed, so Windows warns about an unknown publisher.
