# Holdfast

A single-player kingdom strategy game for phones: build a city, drag heroes and
armies over an island, and outlast three computer lords who play by the same
rules. Target device: iPhone 16 Pro, horizontal only. Working title.

- **Play:** https://anthonyjansenportfolio.github.io/Portfolio/holdfast/
  (GitHub Pages, from `main`). On iPhone, open it in Safari, then
  Share → Add to Home Screen.
- **Also a Claude artifact** with the same `index.html`. Saves are separate.

Same setup as Spire: everything is in `index.html`, no build step.

- **Test:** `node tools/smoke.js [screenshot folder]`
- **Balance:** `node tools/sim.js [matches] [difficulty] [seconds between your decisions]`
  plays whole matches with the computer in every seat. An island took 50-60 minutes.
- **Release:** bump `VERSION` and `version.json`, add a changelog entry,
  then push to `main`. Installed copies show a "Tap to update" button.

Script order: game data (costs, heroes, personalities, difficulty), state, rules,
fighting, simulation, rival lords (`think`, `pickWar`), sound, art, map, town,
input, panels, menus, save, loop.

The send panel is advice first: `best(tg, hero)` picks hero and troops, `predict` plays the
fight forward without skills. Keep `predict` in step with `strike` and `hurt`.

Design rules from the owner:
- The city view must not feel cramped: no hero cards there.
- Tapping a target suggests the ideal hero and troops.
- Horizontal only. iOS ignores the manifest's orientation, so when the phone is
  upright `#app` is turned 90 degrees in CSS and `XY()` turns touches to match.
  Use `XY(e)` for any new pointer code, and the `--sl/--sr/--st/--sb` safe areas.
- No long build timers (3 minutes at most). Gathered loads speed up the builders,
  so there is always a reason to be out on the map.
- It should be a game to get lost in for a long time.

Saves live in `localStorage` under `holdfast.save.v1`; time stops while the game is closed.
