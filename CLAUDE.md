# Notes for Claude

Rival Isles is an original, ad-free solo kingdom strategy game for phones, and since 0.16.0 for computers too.
Read `README.md` first, then the top of `CHANGELOG.md`. For the PC version, also `docs/PC.md`: what is next, and how to work on the owner's PC.

- The owner plays on an iPhone 16 Pro (402×874 points) from the home screen, horizontal only,
  including when the phone is held upright.
  Design for that screen first, and mind the safe areas (Dynamic Island). The same page also runs as an
  iOS, Android and Steam app, so check that new screens work with a mouse and keyboard too:
  computers get their own layout (`PCM`, class `pc`) from 1180 by 620 points, and the phone's layout below that.
- Everything in the game is in `index.html`. The website has no build step and no dependencies. Only the apps
  have them: see "Apps" in `README.md`. Never fork the game for one platform.
- Save through `keep(key, text)`, never `localStorage.setItem`, or the apps lose the save.
- Never load anything from another site.
- Every release bumps `VERSION` in `index.html` and `version.json` to the same
  number and adds a player-facing `CHANGELOG.md` entry.
- GitHub Pages serves `main` at https://anthonyjansenportfolio.github.io/holdfast/
  A change reaches the owner's phone only once it is on `main`.
- The address must not change: installed home-screen apps point at it, and each
  install keeps its own save.
- The game was called Holdfast until 0.17.0. Never rename the `holdfast.*` storage keys, `HOLD1` codes or the address:
  that would lose the owner's save. Players only ever see Rival Isles.
- Never commit screenshots or scratch files.
- Until December 2026 this game lived in the `Portfolio` repo, under `holdfast/`.
- Test with `node tools/smoke.js`, `tools/orders.js`, `tools/saves.js`,
  `tools/tour.js`, `tools/menus.js`, `tools/music.js`, `tools/rules.js`, `tools/garrison.js`, `tools/crew.js`, `tools/islands.js`, `tools/rivals.js`, `tools/city.js`, `tools/keys.js`, `tools/pc.js` and `tools/playtest.js`. They can run at the same time.
  After a change to `desktop/`, `mobile/` or `sw.js`, also `npm run web` and `node tools/desktop.js`. GitHub's Apps workflow builds and starts every app.
- The owner wants finished, tested updates released to `main` without being asked
  each time.
