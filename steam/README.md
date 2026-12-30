# Putting the game on Steam

You need a Steamworks account and an App ID. Replace `APP_ID` and the depot numbers in `app_build.vdf`.

1. Get the Windows, Linux and Mac builds from the Apps workflow (Artifacts) or `npm run desktop:build`, and unpack them into `dist/`.
2. Upload: `steamcmd +login <account> +run_app_build <full path>/steam/app_build.vdf +quit`
3. Launch options in Steamworks: `Holdfast.exe` (Windows), `holdfast` (Linux), `Holdfast.app` (macOS).

macOS builds must also be signed and notarized with an Apple Developer account. Windows and Linux alone are fine to start with.

## Steam Cloud

Use Auto-Cloud, which needs no code. Root paths, each with subdirectory `Holdfast/saves` and pattern `*.json`:

| System | Root |
| --- | --- |
| Windows | `WinAppDataRoaming` |
| macOS | `MacAppSupport` |
| Linux | `LinuxXdgConfigHome` |

Set Windows as the main one and the others as root overrides, so all three share one save. The game reads these files when it starts and they win over anything older.

## Not there yet

- Achievements and the Steam overlay need the Steamworks SDK.
- Controllers: the game has no controller support of its own. On a Steam Deck the touch screen and trackpad work.
