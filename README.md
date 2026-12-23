# Holdfast

A single-player kingdom strategy game for phones: build a city, drag heroes and
armies over an island, and outlast three computer lords who play by the same
rules. Target device: iPhone 16 Pro, horizontal only. Working title.

- **Play:** https://anthonyjansenportfolio.github.io/holdfast/
  (GitHub Pages, from `main`). On iPhone, open it in Safari, then
  Share → Add to Home Screen.

Same setup as Spire: everything is in `index.html`, no build step.

- **Test:** `node tools/smoke.js [screenshot folder]`
- **Armies and the All card:** `node tools/orders.js [screenshot folder]`
- **Tour:** `node tools/tour.js [screenshot folder]` plays the whole tour by following its own hand
- **Menus fit the screen:** `node tools/menus.js [screenshot folder]`
- **Balance:** `node tools/sim.js [matches] [difficulty] [seconds between your decisions]`
  plays whole matches with the computer in every seat. Islands took about 130 game minutes in 0.4.0.
- **Release:** bump `VERSION` and `version.json`, add a changelog entry,
  then push to `main`. Installed copies show a "Tap to update" button.

Script order: game data (costs, heroes, personalities, difficulty), state, rules,
fighting, simulation, rival lords (`think`, `pickWar`), sound, art, map, town,
input, panels, menus, save, loop.

The send panel is advice first: `suggest(tg)` picks who goes, `best(tg, hero)` the troops for one hero,
`assign(tg, heroes)` for several, and `predict` plays the fight forward without skills. Heroes in the field
count too (`usable`), but only idle, marching or returning ones are suggested (`spare`). `a.pc` slows an army
so a group arrives together; `order` clears it. Keep `predict` in step with `strike` and `hurt`.

Design rules from the owner:
- The city view must not feel cramped: no hero cards there.
- Tapping a target suggests the ideal hero and troops.
- Horizontal only. iOS ignores the manifest's orientation, so when the phone is
  upright `#app` is turned 90 degrees in CSS and `XY()` turns touches to match.
  Use `XY(e)` for any new pointer code, and the `--sl/--sr/--st/--sb` safe areas.
- No long build timers (3 minutes at most). Gathered loads speed up the builders,
  so there is always a reason to be out on the map.
- It should be a game to get lost in for a long time.

## The tour

`TOUR` lists the steps. `G.tour={at: step id, prac}` is the only saved state, and it is deleted at the end.
Each step's `now()` reads the live game and returns what to say and point at, so it copes with a player who
wanders off; `ok()` says when it is done. The clock stops on steps with `read`. Rivals rest during the tour
(`resting`), at most 10 minutes in a real game. A practice island (`prac`) is never saved and can't end.
`opt.toured` stops new games from starting with it. When a feature it mentions changes, change the step too.
Resource icons are `ART`, layers of color and path used by both the page (`ico`) and the canvas (`tag`).

## Saves and save codes

- `G` is the whole game, plain JSON. `G.v` is its shape (`SCHEMA`), separate from `VERSION`.
- When the shape changes: raise `SCHEMA`, add a step to `migrate`, never remove old steps.
  The raw save is kept once under `holdfast.save.before-v<SCHEMA>`. Loading a code keeps
  the replaced game under `holdfast.save.prev`.
- `G.log` samples the match every few minutes and `G.ev` keeps key events, so a save code
  tells the story of a match. Read one with `node tools/decode.js <file>`.
- `node tools/saves.js [old saves...]` checks codes and conversion.

## Cities

`l.bl` lists buildings as `{k, l, p}`: kind, level, plot (older saves also have an unused `c`). The Keep is plot
-1 and the Walls -2. `l.q` is the builders' queue. `l.b` is only a summary made by `tally`:
the level of one-of-a-kind buildings, the total of all levels for the rest. Call `tally`
after changing `l.bl`. `whyNot` and `whyNoNew` say why something can't be built.
Gear is `h.g[slot] = {k, t}` (kind, tier) and spare pieces are in `l.bag`. `gs(hero, stat)` sums it.

Saves live in `localStorage` under `holdfast.save.v1`; time stops while the game is closed.

## Rules added in 0.9.0

- `SHIELD`: no city can be attacked before this many seconds, by anyone (`shielded()`).
- `STAY`: seconds you may stay after a win. `G.leave` is when time runs out; then `G.over.done` is set and only sailing is left.
- `lvCap`: the highest hero level on an island, 10 + 5 for each island up to 30, for everyone.
- `tierCap`: the best gear tier and skill rank on an island, 2 + 1 for each island up to 5, for everyone.
- `CARRY` and `BAGS`: how much of each material and how many spare pieces go along when sailing or retrying.
- Raiders are armies with `o: BAND` (4). They are not in `G.lords`, so use `lordOf(army)`, `heroOf(army)` and `homeOf(army)`. `raid` sends them; stolen goods wait in `site.loot`.
- `G.past` holds a short record of the last four islands (`history`).
- `node tools/rules.js` checks all of this.

## Rules added in 0.12.0

- Troop type `t` is the trebuchet (`TREB` has its numbers). `TK` is every type, `FOOT` is all but trebuchets. `sum` adds a missing `t` to old troop objects.
- `TR[t].carry` and `.work` decide hauling and gathering speed; `haulers` picks who gathers.
- `s.cap` is a site's own militia (`siteCap`). Troops posted by the owner are `s.g`, also counted in `s.u`. `post` leaves them, `unpost` sends them home through `l.back`. `a.drop` marks an army that will post.
- `l.gov` is the Governor's key; `govOf` returns the hero only while at home. They count in `atkOf`, `defOf`, `eff` and `strike`.
- Since 0.13.0 `GOV` describes what each hero does as Governor. `govPeace(l, k)` is the strength of the peacetime part, 0 until `l.govT`, so swapping back and forth gains nothing. `isGov` is for the defense part. Rivals only use Archimedes.
- `G.siteT` spaces out rival attacks on the player's sites.
- Rivals get Demetrius and Archimedes from island 2. With them on island 1, the scripted player (Normal, a decision every 15 s) won 1 of 10 matches; without, 6 of 12; in 0.11.0, 7 of 10.
- `node tools/garrison.js [screenshot folder]` checks all of this.

## Balance in 0.6.0

These numbers are from before 0.9.0, which removed the `quiet` time per tier and made rivals fight far more.


`DIFF` holds everything a tier changes, in steps of about 10%. The owner finds Easy about right and
found the old Normal (0.5.0) nearly impossible, so Easy is the anchor and Legend is close to the old Normal.
Scripted player on island 1, 12 matches per cell, one decision about every 15 or 25 game seconds:

| Wins of 12 | Easy | Normal | Tough | Hard | Brutal | Legend | old Normal |
|---|---|---|---|---|---|---|---|
| every 15 s | 7 | 10 | 10 | 5 | 4 | 1 | 1 |
| every 25 s | 1 | 1 | 0 | 2 | 0 | 0 | 0 |

Small samples. Matches stop at 225 minutes, and on Easy a non-win is nearly always that limit, not a defeat.
Dropping from 3 survivable breaches to 2 is the biggest single step, so it waits until Brutal.

## Music

`playBar` writes one bar at a time for a mood (menu, town, map or war) and `music` keeps it playing.
`node tools/music.js [folder]` checks loudness and the switches, and saves WAV samples to the folder.
