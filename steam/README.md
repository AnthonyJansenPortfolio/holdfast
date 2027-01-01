# Putting the game on Steam

You need a Steamworks account and an App ID. Replace `APP_ID` and `DEPOT_WINDOWS` in `app_build.vdf`.

1. Get `rival-isles-windows` from the Apps workflow (Artifacts) and unpack it into `dist/win-unpacked/`, or run `npm run desktop:build` on Windows.
2. Upload: `steamcmd +login <account> +run_app_build <full path>/steam/app_build.vdf +quit`
3. Launch option in Steamworks: `RivalIsles.exe`. Windows only: a Steam Deck runs it through Proton, which has not been tried yet.

## Steam Cloud

Use Auto-Cloud, which needs no code. Root `WinAppDataRoaming`, subdirectory `Rival Isles/saves`, pattern `*.json`. The game reads these files when it starts and they win over anything older.

- `holdfast.save.v1.json` is the game being played, `holdfast.slot.1.json` and up are the saved games (at most 20), and `holdfast.opt.v1.json` the settings.
- Deleting a saved game deletes its file, and a file that is gone at the start is gone from the list, so a delete travels to other computers too.
- A save is about 25 to 30 KB. A quota of 50 files and 10 MB is plenty.

## Overlay and achievements

`desktop/steam.js` uses steamworks.js. `RIVAL_STEAM=480` turns it on with Spacewar, Valve's game for tests, which shows up as played on the account.
`npm run web`, then `node tools/steam.js` with Steam running checks it in the real window: an achievement is unlocked and taken back, and the overlay is found on the screen.
Tested on January 1, 2027, on the owner's PC: all of it works. Not tested: notifications popping up, and an app started from the Steam library.
The overlay needs the graphics to run inside the main process (`in-process-gpu`), which `electronEnableSteamOverlay` sets.

## Not there yet

- An App ID: put it in `APP` in `desktop/steam.js`. Until then Steam is off in the app.
- The achievements themselves: make them in Steamworks, then let the game call `achieve(name)` through `desktop/preload.js`, which does not pass it on yet. Good first ones: each kind of isle won, and the High Throne on each difficulty (`opt.crowned`, kept in the settings file).
- There will be no controller support: the owner does not want it. Say so on the store page.
