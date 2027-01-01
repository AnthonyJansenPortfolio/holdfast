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

## Not there yet

- Achievements and the Steam overlay need the Steamworks SDK. Good first ones: each kind of isle won, and the High Throne on each difficulty (`opt.crowned`, kept in the settings file).
- Controllers: the game has no controller support of its own. On a Steam Deck, use the touch screen or trackpad.
