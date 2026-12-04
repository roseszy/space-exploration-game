# EMBERFALL: The Last Light of Veyra — v1 dossier

## Build
- Bounty: `best-space-exploration-game-20261204-1200` ("Make the best space exploration game", $175, 50 paid places, FREE)
- Anchor: `makefun anchor 8a6c8c16effbe045828614c35cf1c263d37a2bbd round 34527555` (kit init ran first, before any write, in a session started after the 20:00 WITA opening)
- Commit: (see git log in `~/workspace/makefun/space-exploration-game-build/` — committed locally only; not pushed, not submitted)

## What was built
A complete space exploration game, all original code, no engine, no network requests, seeded RNG (`?seed=N`, fixed 1/60 s steps):
- **Hero/world:** pilot Nara Voss, ship SS Kestrel, the dying red giant Veyra Prime with 6 worlds (Cinder, Glacier-9, Verdant, Dune, Hollow Ring, Bral) plus the colony Haven. 12-day deadline to the supernova.
- **10 systems, all live and in the HUD/log:** Newtonian flight + drift; fuel (burns on thrust, refuel at stations, rescue tug on empty); time (every trip/scan/mine costs hours, star countdown in HUD); mining (land, hold SPACE on a vein); trading (sell ore, fuel, repairs, 4 upgrades); scanning (ping + revealed sites, always answers in the log); combat (pirate drones, blaster, shields, hull); discovery log (timestamped, always visible); quest chain (5 Ember Shards, 5 different challenges: asteroid field, ice-cave mining, pirate nest, storm hold, derelict anomalies); star map (click a planet, fuel + time cost shown before committing).
- **Endings:** Ark Gate evacuation at Haven with 5/5 shards (win); star dies at day 12 or hull destroyed (lose).
- **Files:** `main.ts` (own-words entrypoint), `serve.ts`, `game/index.html`, 15 game modules under `game/src/` (one job each), `vendor/makefun-game.ts` (kit copy, unchanged), `shots.json`, `README.md` (3 live make.fun badges), `LICENSE` (MIT, from init).

## Local main.ts check
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` → exit 0, `out/dossier.json` 421,703 bytes (max 1,572,864). Second run to `out2/` → exit 0, `diff -r out out2` → **byte-identical**.
- Screenshots: 4 JPEGs, 1280×720, 72,353 / 62,578 / 69,029 / 43,142 bytes (all < 256 KiB). Each staged deterministically with `?shot=<name>&seed=1`; re-taken twice and compared **byte-identical**.

## Playtest evidence (real Chromium, real keyboard/mouse events, CDP driver)
- **Win path — PASS:** full playthrough by an in-page bot driving real input events: 5/5 Ember Shards, Ark Gate evacuation, ending `win`, day 4 of 12 (87 elapsed hours), 487 CR, 26 ore mined, 3 drones destroyed, 6 scans. **0 console errors.** Final frame verified visually ("THE ARK GATE OPENS", 5/5 shards).
- **Lose path (star) — PASS:** clock fast-forwarded to day 12 + scans to 288h → ending `lose-star`. **0 console errors.**
- **Lose path (hull) — PASS:** hull set to 2 + drone ram → ending `lose-hull`. **0 console errors.**
- Playtesting found and fixed 7 real bugs before sign-off: missing `START_SEED` export; cover-stage crash (nest lookup on a planet with no nest); HUD text overlap; audio-context warnings before any gesture; arrival point outside the near-planet radius (map re-plot loop); scan that could return nothing while sites stayed hidden; nest waking only on top of the site; trade number keys unmapped for synthetic events; bot trade loop (sell step skipped); Dune storm draining the tank (fuel burn 1.6→1.1/s, storm push 170→110, hold radius 90→110px); spawn outside interaction range; and a crash on the final step — `tryEvacuate(state)` called without its planet argument, which threw and froze the game exactly when pressing G at Haven with 5 shards.

## Honest comparison vs the house starter (Block Dodger, house game #2)
The starter is a plain dodge-and-collect: one mechanic, no story, no map, no resources, no log. EMBERFALL v1 is visibly deeper on every judge criterion: a complete game (ship + map + planets + resource figures + always-visible log) in all four screenshots; fuel/time that make every route a decision; discoveries that change the next move (scan → sites → shard blockers); visible thrust/drift, a scan that answers, discoveries that land in the log; original art (nebula, dying star, six distinct palettes, the Kestrel silhouette) and fiction-fitting HUD; and source split into 15 single-job files with descriptive names.
**Verdict: LAYAK.** v1 is a genuine, complete, winnable game, clearly richer than the starter.

## Known-weak for v2 (round 2+)
- Cover shot is good but the frame is dark and the ship small; a closer, denser combat framing would read better on the judge's contact sheet.
- The star clock only advances on actions (travel/scan/mine); a player who idles in space never dies — turn-based time is defensible, but a slow real-time tick would make the countdown feel alive.
- No music track (SFX only); no minimap in the play view (the star map covers it, but a corner minimap would help orientation).
- The bot's playthrough took ~6 minutes of real time for 5 shards; a first-time human will be slower, but the 12-day budget still leaves ~8 days of margin.
- Repo `rosesy/space-exploration-game` still needs creating on GitHub (gh CLI is not authenticated in this session) and the About/README set before the parent pushes + submits.
