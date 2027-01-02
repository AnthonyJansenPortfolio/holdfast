# Rival Isles

A single-player kingdom strategy game for phones and computers: build a city, drag heroes and
armies over an isle, and outlast three computer lords who play by the same
rules. Win every kind of isle, then take the High Throne on the last one.
Target devices: iPhone 16 Pro, horizontal only, and Windows PCs.

- **Play:** https://anthonyjansenportfolio.github.io/holdfast/
  (GitHub Pages, from `main`). On iPhone, open it in Safari, then
  Share → Add to Home Screen.

The game is in `game/`, as plain JavaScript modules without a build step: see The files.
The same page is also the iOS, Android and Steam app: see Apps.

- **Play from this folder:** `npm run play`, or `play.cmd` on Windows. Reloads when a file of the game is saved. Opening `index.html` from the disk does not work: browsers only load modules from a server. PC plans: `docs/PC.md`.
- **All tests, one at a time at low priority:** `node tools/all.js [names]`
- **Quick test:** `node tools/smoke.js [screenshot folder]`
- **Who is suggested, orders and the All card:** `node tools/orders.js [screenshot folder]`
- **Tour:** `node tools/tour.js [screenshot folder]` plays the whole tour by following its own hand
- **Menus and upgrades fit the screen:** `node tools/menus.js [screenshot folder]`
- **Balance:** `node tools/sim.js [matches] [difficulty] [seconds between your decisions]`
  plays whole matches with the computer in every seat. Islands took about 130 game minutes in 0.4.0.
- **City, plots and Market saves:** `node tools/city.js [screenshot folder]`
- **Keyboard, building with keys, weak signal, phone saves:** `node tools/keys.js [screenshot folder]`
- **Computer layout and mouse:** `node tools/pc.js [screenshot folder]`
- **Kinds of isles, the last isle, joint attacks:** `node tools/islands.js [screenshot folder]`
- **Room for troops, perks, changing keys, dropping off troops, gear, army size, dead spots for the mouse:** `node tools/playtest.js [screenshot folder] [files with save codes]`
- **The rules alone, without a browser:** `node tools/core.js` plays whole matches in a few seconds
- **Performance log and stored pictures:** `node tools/perf.js`, see When the game is slow
- **Steam overlay and achievements:** `node tools/steam.js`, see `steam/README.md`
- **Release:** bump `VERSION` in `game/core/base.js` and `version.json`, add a changelog entry,
  then push to `main`. Installed copies show a "Tap to update" button.

## The files, since 0.28.0

| In `game/core/`, the rules | | In `game/ui/`, what the player sees | |
| --- | --- | --- | --- |
| `base.js` | small helpers, `VERSION`, storage keys | `device.js`, `perf.js` | app or browser, storage, computer layout, the performance log |
| `state.js` | `G`, `opt`, `SCHEMA` | `sound.js`, `art.js` | sounds and music, everything drawn |
| `hooks.js` | `ui`: how the rules tell the player things | `map.js`, `town.js` | the camera and map, the city |
| `data.js` | costs, heroes, difficulties, goals | `input.js`, `mouse.js` | touch, the mouse on a computer |
| `crew.js`, `rules.js` | new isles, what everything makes and allows | `panels.js`, `tour.js`, `menus.js` | panels, the tour, title screen and settings |
| `fight.js`, `advice.js` | battles, who is suggested | `keys.js` | keyboard, Android's back button, `begin` |
| `rivals.js`, `isles.js`, `sim.js` | computer lords, kinds of isles, `step` | `saves.js` | saving, old saves, codes, the list |

- `core/` never imports from `ui/` and never uses the page, so Node can run it: `tools/core.js`. If the rules must show or play something, add it to `ui` in `hooks.js`, and `main.js` fills it in.
- Another file can read an exported `let`, but not replace it. For that the owner of the variable has a `put` function: `putG(g)`, `putPaused(true)`.
- Files may import each other both ways, as long as nothing is used while loading. Each `ui/` file imports the one before it first, so they load, and add their listeners, in one fixed order: device, perf, sound, art, map, town, input, mouse, panels, tour, menus, keys, saves. Keep that first import.
- `version.json` lists every file. `sw.js` keeps them on the phone one version at a time, and only uses a new version when all of it has arrived. A push without a new version number never reaches an installed phone.
- The split was made by a script from 0.27.0. With the same random numbers both versions played the same matches to the last digit.

### When the game is slow, since 0.28.1

- Ask for a save code made in the same sitting: `node tools/decode.js <file>` prints one line for every 20 seconds of play and the longest gaps. On the owner's PC also read `%APPDATA%/Rival Isles/logs/performance.log`, which has the memory and processor time of every part of the app too, and survives closing the game.
- `game/ui/perf.js` says what the columns mean. A long gap with much `work` is the game's own code. A long gap with little work is the graphics card, the browser or another program.
- Measure on the real screen with the real save. The owner's main screen is 4K at 60 Hz, the other two are 2560 by 1440 at 144 Hz.
- What costs is the graphics side, hardly ever the rules. On the canvas avoid shapes that change in every frame, above all dashed lines (`dashLine`), and a new canvas for every new text (`tag`). Things that stay the same are pictures. Sprites on shared sheets were tried and gained nothing.

Inside them: game data (costs, heroes, personalities, difficulty), state, rules,
fighting, simulation, rival lords (`think`, `pickWar`), sound, art, map, town,
input, panels, menus, save, loop.

The send panel is advice first: `suggest(tg)` picks who goes, `best(tg, hero)` the troops for one hero,
`assign(tg, heroes)` for several, and `predict` plays the fight forward without skills. Heroes in the field
count too (`usable`), but not all are suggested: see Who is suggested. `a.pc` slows an army
so a group arrives together; `order` clears it. Keep `predict` in step with `strike` and `hurt`.

### Who is suggested, since 0.21.0

The owner clicks several resources in a row and presses March each time, so an army sent a moment ago must keep its job.

- `spare(hero)` ranks who is free: 0 at home, 1 waiting in the open, 2 coming home, 3 at home with fewer than `FEW` troops left, 4 (`BUSY`) marching where the player sent them, 9 never.
  `best` picks only from the lowest rank there is, and leaves out marching armies unless its `busy` is set. Armies more than 80% full are not suggested for gathering.
- With nobody free, `suggest` returns nobody. The panel says why (`nobody`), March is off, and one tap on a leader sends them instead.
- If the free leaders would lose a fight, `suggest` adds marching armies last, and `leaves` says whose job that ends. It also says so for a leader picked by hand.
- For a fight, `enough` cuts the picks down to the fewest troops that lose at most `SAFE` (12%) by `forecast`, never fewer than `LEAST`. `settle` puts both sizes in the draft (`few`, `max`), and `full` is the player's choice for this order only. Cities, the Crown Keep, All and fights that cost more anyway get everyone.
  In 20 real fights against camps of level 1 to 11 none was lost, and the losses were 10 to 12%.
- Tapping a leader in the march panel adds them. If nobody at home is left for them, they take over from whoever was picked.
- What the player names is never overruled: a leader picked by hand, leaders selected on a computer, and All. For one resource, a group sends its nearest leader without a job.
- `SHARE` is how much of the troops at home one gathering trip may take: 38% with four leaders at home, then 40, 45 and 55%. About 10% stays.
  With 120 troops the four trips get 45, 30, 20 and 13. Before 0.21.0 it was always 60%, so the third got almost nobody. Fights take just enough, see `enough` above.

Design rules from the owner:
- The city view must not feel cramped: no hero cards there.
- Tapping a target suggests the ideal hero and troops.
- Horizontal only. iOS ignores the manifest's orientation, so when the phone is
  upright `#app` is turned 90 degrees in CSS and `XY()` turns touches to match.
  Use `XY(e)` for any new pointer code, and the `--sl/--sr/--st/--sb` safe areas.
- No long build timers (3 minutes at most). Gathered loads speed up the builders,
  so there is always a reason to be out on the map.
- It should be a game to get lost in for a long time.

## Apps

One game, `index.html` and `game/`, in three wrappers. `tools/web.js` copies it to `www/` (never committed) and gives every app the version in `version.json`.

| | Made with | Folder | Saves |
| --- | --- | --- | --- |
| iPhone, iPad | Capacitor | `ios/`, `mobile/bridge.js` | page storage, copied to UserDefaults |
| Android | Capacitor | `android/`, `mobile/bridge.js` | page storage, copied to SharedPreferences |
| Windows, for Steam | Electron | `desktop/` | files, see `steam/README.md` |

- `window.holdfastNative` is how the game talks to its app: `kind`, `store(key, text)` (false if the file could not be written), `remove(key)`, and `full()`, `isFull()`, `onFull(call)` on desktop. `quit()` is there on desktop and Android; without it `quitGame` saves and shows how to close the game. The game sets `back` for Android's back button. It is missing in a browser.
- The desktop window zooms the page to 1440 by 810 points, the size the computer layout is drawn for. Zoom never goes below 80%.
- Node 24 is needed. `npm ci` once, then:
  - `npm run desktop` plays it on this computer, `npm run desktop:build` on Windows makes `dist/win-unpacked/`.
  - `npm run mobile` updates both phone projects. Then `npx cap open ios` (a Mac with Xcode) or `npx cap open android` (Android Studio).
- `.github/workflows/apps.yml` builds and starts all of them on every push. The builds are under Artifacts: the `.apk` can be installed on an Android phone as it is.
- `node tools/icons.js` redraws the app icons from `tools/icon.svg`.
- An app only changes when a new version goes to its store. The website still updates on every push to `main`.

### Before the first release

1. **Check the name** in every store and in the trademark search at uspto.gov. A web search in December 2026 found no other game called Rival Isles.
2. **Settle the app ID**, `io.github.anthonyjansenportfolio.rivalisles`, in `capacitor.config.json`, `electron-builder.json`, `android/` and `ios/`. It can never change after the first upload.
3. **Accounts:** Apple Developer Program, Google Play Console, and Steamworks with its fee per game.
4. **Signing:** Xcode does it for iOS once you pick your team. For Android, make a keystore and `android/keystore.properties` with `storeFile`, `storePassword`, `keyAlias` and `keyPassword`. Neither is ever committed. Keep a backup.
5. **Store pages:** screenshots, a description, an age rating, and the privacy policy at `/holdfast/privacy.html`.

## The computer layout, since 0.18.0

One game, two layouts. `resize` sets `PCM` and the class `pc` on `#app` when `roomy()`: a mouse, and at least 1180 by 620 points.
It can change while playing, when the window changes size. Phones and tablets never get it, so keep phone behavior in the other branch.

- `UI` enlarges `#app` with CSS zoom so 1440 by 810 points fill the screen, times the player's size setting (`SIZES`). Mouse positions are divided by it: use `XY(e)`, and `rectOf` for page boxes. Sizes in `VW` and `VH` are already in the game's own points. For heights use the class `short`, not a media query.
- Styles start with `.pc`. `DOCK` and `PANEL` are the widths the left side and an open panel cover; the camera (`bound`, `look`, `lookHome`, `drawTown`) keeps things between them.
- The camera never jumps: `goTo` glides (`look` and `lookHome` use it), the wheel sets `spin`, the keys have a speed in `vel`, and `camTick` moves it all once a frame. `still()` stops it. After `setView` or `begin` the first `goTo` arrives at once (`cut`). Tests must wait about half a second before reading `HF.cam`.
- `settingsPage` is the Settings menu. The phone gets the two volumes and who picks perks, a computer all of it, with `ctrlPage` for the keys. `SET` lists its sliders. `opt.musV` and `opt.sndV` are the volumes, never 0: off is still `opt.mus` and `opt.snd`, so a volume comes back where it was. `opt.cam` is the camera speed.
- In the city, `uncover` moves the view only if the panel or the left side would cover the building, and `townZoom` zooms around the mouse.
- `drawSmooth` draws armies between their last two steps. It puts the real places back right after drawing.
- `leftSide` draws the leaders, builders and Barracks. `sel` holds the selected leaders and is emptied after an order.
- `command` is the right-click. It sends just enough at once if `forecast` says the fight can be won, all they can lead with Shift, and opens the march panel otherwise, or at a village of yours to ask how many. `plan` picks the troops.
- `#right` is as tall as the screen, so it lets the mouse through and only what is in it takes it. A box without anything in it must never cover the map: `tools/playtest.js` looks for dead spots.
- `tipText` writes the box beside the mouse. It uses `about`, `outcome` and `STAT`, like the panels.
- `KEYS` is the one list of keys a player can change: what each starts with, and extra keys (`x`) that also work until they are given another job. `opt.keys` holds the changes, `bindKeys` turns both into `JOB` (code to action), and `setKey` swaps when a key is taken. `hint(what)` writes the small key on a button, on this layout only.
  The keys used most sit around W A S D, because the owner's left hand should not have to move. Esc, Enter, Tab, the arrows and the F keys are fixed (`canBind`). `PAN` has the directions of the camera's keys.
- B, T, R and V are `keyBuild`, `keyTrain`, `keyUp` and `keyGear`. While the build list, the Barracks, perks or gear is open (`picking`), 1 to 9 press the button with that number in `data-k` (`s` in front: with Shift), and the leaders' numbers are off and hidden.
  A kind keeps its number wherever it stands in the list. A choice that is off carries its reason in `data-why`.
- Write texts with "tap". `words` turns that into "click" on a computer.
- Still to come: the whole city beside the map. There will be no controller support: the owner does not want it.

## Rules added in 0.25.0

- Say "isle" to players, never "island". The code and these notes keep both.
- `fallen(l)` counts the places kept for the wounded who will recover, and `space(l)` is how many more can be trained. Always train against `space`. `dock` never brings back more than fits. Older saves above their room keep what they have.
- `waiting()` lists heroes with a perk to pick, `LIKE` the order in which perks are suggested, and `opt.perks` picks them alone. `hire` passes perks on to a newcomer.
- `goSheet` opens a panel from another one and `backSheet` returns. `sheet.from` is where it came from.
- At your own village the yellow button is `leave` (drop off and return). At the Crown Keep it stays `march`, because a leader holds it.
- `BLESS`: while `G.free` is set, after any win, everything of the player hits 25% harder.
- `diffText(difficulty, isle number, kinds)` says what a difficulty changes, from the same numbers the rules use (`wealth`, `RACE`, `DIFF`, `THRONE`). Keep it in step with `march`, `pact` and `island`.
- `G.st.wins` goes up through `beaten` (once for each rival army, routed or given up against you: `drove`) and for each place or city taken from a rival.
- No army may live forever in the field. `a.join` holds Spartacus's recruits until `dock`, and `a.seen` keeps Sacagawea's skill from reviving the same fallen twice. Before 0.26.1 both beat 40 camps in a row without going home; the other leaders manage 9 to 20. `tools/playtest.js` checks all eight.

## The last isle and the difficulties, since 0.27.0

- `G.tw=['final']` is Throne Isle. `tw` says yes to `league` and `bandit` there, so it has allied attacks, guards that rob you and a throne that ends the match. `G.crownAt` is far away until the third city falls (`cityFalls`). `THRONE(d)` is the High King's guard at the start, and `holdOut` adds 12 a minute. With four leaders of level 20 and 1,350 troops it takes one or two waves.
- `choices` offers it with the pairs once all kinds are won, until it is won. `opt.crowned` is the highest difficulty it was won on.
- The owner beat Legend in 18 to 29 minutes an isle with leaders of level 20 against level 10. So `DIFF` got `lead` (rival leaders' level as a share of yours), `pact` and `share` (attacks by all rivals together) and `firm` (how far camps weaken the outlaws). Easy has none of it.
- With 870 troops at home against rivals of 750 to 980 each, a joint attack breaks in on Hard after 2 minutes and on Legend within one. The scripted player, who never reacts to a warning, lasts about 55 minutes on Tough and Hard and 42 on Brutal and Legend, on isles 1 and 5 alike.
- Before this, rivals hardly attacked, because their leaders were nearly always out gathering and a war needs one at home. `pact` calls everyone home first (`muster`).
- Drawing: `man` and `tag` keep pictures instead of painting shapes in every frame. In the Windows app without a frame limit, four big armies together went from 350 to 560 frames a second, and 16 armies with glowing cards from 135 to 360. Animate only `opacity` or `transform`: an animated `box-shadow` paints the whole card again every time.

## The High King, since 0.29.0

- `game/core/king.js`, called by `step` on the last isle once all three rivals are out. `G.king` is its state: `act` 1 banners, 2 riding, 3 last stand.
- His men fight with `f` of the player's best leader and shrug off `def` (both in `KING`), so levels and gear gained by farming do not make him trivial. What decides it is dodging: on Legend an army like the owner's wins about 1 in 10 without and 10 in 10 with it, in about 10 minutes.
- `node tools/king.js [difficulty] [fights] [army]` plays it in seconds, without a browser. Run it after any change to fighting, leaders or `KING`, and keep `diffText` in step with `hit`.
- Since 0.29.1 every city and place hits all its attackers (`sweep`, `DEFEND`), he harder than others. Changing `DEFEND.all` changes what joint attacks are worth on both sides: keep the forecast honest.
- Since 0.29.2 a rival whose joint attack the player beats is shaken (`SHOCK`, `shaken` in `game/core/fight.js`): the city fights at half strength for 90 seconds. Rivals have as many troops as the player on Legend and bring them all home, so without it no city could be taken there. After any change to sieges, rivals coming home or recovery, check both sides: that the player's city holds, and that a rival's city can still fall.
- The forecast for a city counts the armies that would come home and the Governor's strike (`backHome`, `withHome` in `game/core/advice.js`). When testing attacks by hand, send the armies through `together`, as the March button does: one by one they always lose.

## The old name

The game was called Holdfast until 0.17.0. The old name stays, on purpose, where changing it would lose saves or break links:
the web address and this repo, the `holdfast.*` storage keys, `HOLD1` save codes, and `window.holdfastNative`.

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
  The raw save is kept once under `holdfast.save.before-v<SCHEMA>`.
- `SCHEMA` is 9 since 0.27.0. Nothing in `G` changed shape, but older versions don't know the last isle and would break on it.
- `G.log` samples the match every few minutes and `G.ev` keeps key events, so a save code
  tells the story of a match. Read one with `node tools/decode.js <file>`.
- `node tools/saves.js [old saves...]` checks codes, conversion and saved games.

### Saved games, since 0.22.0

- `holdfast.save.v1` is always the game being played. The others are `holdfast.slot.1` and up, each `{"at": when, "by": "you" or "game", "game": the save}`. At most `SLOTS`, 20.
- "you" is a save point from Save game. It stays until it is deleted, also after loading it.
- "game" was set aside because a new game, another save or a code took its place (`setAside`). Loading it takes it out of the list, so going back and forth never adds entries.
- `holdfast.save.prev` is where versions before 0.22.0 kept the game a new one replaced. It is shown, loaded and deleted like a game set aside, and never written again.
- `G.meta.from` says which save point a game was last saved to or loaded from. Within 10 game seconds of it, saving updates that entry and setting aside adds nothing.
- Nothing is ever dropped to make room. With a full list or full storage `noRoom` opens the list, and what the player was doing goes on after a delete.
- `takeOver` is the one way another save becomes the game being played. The old one is in the list before that, and a failed write puts everything back.
- Use `putSafe` for anything that must not be lost and `drop` to delete. `addSlot` also checks that the game being played still has room to grow.
- If saving itself fails, the game says so once, and the pause menu says so for as long as it lasts.
- In the Windows app the files decide: a `holdfast.slot` without a file is taken out of the page's storage at the start. No other key is.
- A file that something else holds is read again for 2 seconds. If it still can't be read, `desktop/main.js` never writes over or deletes it until the next start (`locked`), and tells the page (`holdfastNative.held`, `unread` in the game).
  If it is the game being played, the title screen offers only Try again, which reloads: the page's own copy may be older. A write is tried again for 0.4 seconds, but only once while the file stays blocked.
- `lost` says why the last write failed: no `room` in the page's storage, or the app could not write its `file`.
- To test a file that can't be read, lock its bytes. Opening it for one's own use alone (`FileShare.None`) does not stop reading on GitHub's Windows machines.

## Cities

`l.bl` lists buildings as `{k, l, p}`: kind, level, plot (older saves also have an unused `c`). The Keep is plot
-1 and the Walls -2. `l.q` is the builders' queue. `l.b` is only a summary made by `tally`:
the level of one-of-a-kind buildings, the total of all levels for the rest. Call `tally`
after changing `l.bl`. `whyNot` and `whyNoNew` say why something can't be built.

Rules since 0.21.0, from the owner: every building fits in one city, and nothing in the city needs fiddling with.

- `PLOT` has 22 places, one for each building in `BL` up to its `max`. A new kind of building needs a new plot. Saves point at plots by number, so only add to the end and never move one.
- `plotsAt(keep)` is 6 + 2 for each Keep level: 8 at the start, all 22 at level 8. So a new kind always finds a free plot when it unlocks.
- Where a building stands does not matter. `makes(kind, level)` has a fixed 10% in it, in place of the old bonus of 10% for each neighbor of the same kind. A careful player could average 13%, a random city 4%, and rivals got almost nothing.
- There is no Market. `migrate` pays back all it cost, to rivals too, and frees its plot.
- `node tools/city.js [screenshot folder]` checks all of this.
- Upgrading never needs scrolling. The Barracks has training below, so its upgrade is one row at the top (`.up`): cost and button, or a button for each thing that is missing.
  The buttons of the first troops must stay on the screen too, at 874 by 402. `tools/menus.js` checks every building in every state.

Scripted player, island 1, one decision every 15 s, wins of 80, before and after: Easy 52 and 55, Normal 60 and 52. That is within chance.
Cities grow faster: at 45 minutes on Normal the player earns about 24% more and rivals about 68% more, because rivals fill new plots at once and used to get almost no neighbor bonus.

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
- `G.siteT` spaces out rival attacks on the player's sites.
- `node tools/garrison.js [screenshot folder]` checks all of this.

## The team, since 0.14.0

The owner's rules: no juggling many heroes in one run, every hero useful at every stage, no obvious best pick.

- `HR` describes the eight leaders, `GV` the six Governors (also added to `HR` for names and colors). `LK` and `GK` are their keys.
- `l.gov` is the Governor, a hero object who never leaves the city. `l.heroes` are the four leaders. `G.bench` holds the player's other heroes who have been along before. `crewOf(l)` is all five, `heroBy(l, key)` finds one.
- `hire(was, gov, leaders)` puts a team together. A newcomer takes over level, perks, skill rank and gear from whoever they replace. Governors have no gear.
- `pickTeam(to)` opens the two pages; `to` is `new`, `sail`, `retry` or `now`. `now` is for older saves, which carry `G.choose` until the player has chosen.
- `gp(l, key)` is a Governor's strength if that one governs, otherwise 0. `govP` is 10% plus 1% a level and 2% a skill rank. `gk(l, perk)` counts Governor perks (`PG`).
- Leaders' effects sit where they apply: `eff`, `gRate`, `carry`, `pace`, `armyCap`, `dock`, `hurt`, `siteFalls`, and skills in `strike`.
- `rivalCrew` picks rivals' teams. On island 1 they have no Governor and no Demetrius: with one, the scripted player's wins on Normal fell from 14 to 3 of 20.
- `armyCap` is 25% higher with a Governor, because four leaders replaced six.
- `node tools/crew.js [screenshot folder]` checks all of this.

Scripted player on Normal, island 1, one decision every 15 s, wins of 16. Each Governor with Leonidas, Tomoe, Joan and Spartacus:
Cleopatra 14, Archimedes 10, Sun Tzu 13, Wu Zetian 13, Nightingale 13, Zheng He 11.
A leader added to a strong team under Zheng He: Leonidas 13, Tomoe 15, Joan 15, Demetrius 15, Sacagawea 9 (the script never
sends her to war), Hannibal 15, Khutulun 14, Spartacus 12. Small samples: 2 or 3 wins apart means nothing.
Default team: Easy 7 of 12, Normal 13, Hard 7 of 12, Legend 5 of 8. 0.13.0: Easy 14 of 20, Normal 14 of 20, Hard 10 of 20.

## Kinds of islands, since 0.15.0

`TW` lists the kinds. `G.tw` holds the kinds of this island (one, a pair from `PAIRS`, or `final`, see The last isle), `tw(k)` asks for one, `G.troph` holds
the kinds won and `has(l,k)` whether a lord (only the player) has that reward. `G.stars` counts wins on pairs, +3% army damage each.
Island 1 is always `home`. `choices()` offers the kinds not won yet, then the last isle and the pairs.

- `winter`: `frost()` and `cold()`. Farms make nothing, wheat can't be gathered, marches are 25% slower, soldiers eat 0.02 a second (half with Wu Zetian), 0.3% a second desert without food.
- `league`: rivals never fight each other. `march()` sends one army from each every `HOST` seconds from minute 15, timed to arrive together, with a growing share of their troops. They earn 38% less here, since allies lose nothing to each other.
- `bandit`: the Crown Keep is the outlaw stronghold, `holdOut()` its size, which beaten camps bring down to `firm` of the difficulty. `island()` sends warbands (`a.band`), which rob for 40 seconds and never break walls. Taking it ends the match.
- `crown`: cities stay shielded, `G.crown.sc` adds up each lord's time, `race(o)` is what they need. The keep opens at minute 8 with a small garrison.

Scripted player in 0.15.0, one decision every 5 s, wins of 6 to 8. It plays far worse than a person, who beat Tough in 30 to 45 minutes:

| Island | Difficulty | Wins |
| --- | --- | --- |
| Frost, 2 | Tough | 7 of 8 |
| League, 2 | Tough | 3 of 6 |
| League, 3 | Brutal | 0 of 6, lost at 46 to 71 min |
| Outlaw, 2 | Tough | 6 of 6 |
| Crown, 3 | Tough | 4 of 8 |
| Crown, 3 | Brutal | 0 of 8 |
| Frost and League, 6 | Tough | 5 of 6 |
| League and Outlaw, 6 | Tough | 2 of 6 |

## How rivals attack, since 0.15.1

`pickWar`, `hopeless` and the send screen all judge a fight with `predict`. Never decide to set out with one measure and to turn back with another:
that made armies march and return every second or two. `callOff` turns back everyone sent at a target and `skip` keeps that lord away from it for a while.
Attacks by all rivals together are `pact`, since 0.27.0: see The last isle and the difficulties.
`tools/rivals.js` checks this. If rivals get too careful, look at how often they reach the player's city, not only how often they march.

## Balance in 0.6.0

These numbers are from before 0.9.0, which removed the `quiet` time per tier and made rivals fight far more. For today's tiers see The last isle and the difficulties.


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
