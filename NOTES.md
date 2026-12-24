# SALTROAD — build notes

Entry for make.fun `best-open-world-game-20261224-0000` ($175, top 50,
deadline 2026-12-27T00:00:00Z). Built locally only — not submitted, no repo
created yet (parent handles repo + submit; submit was blocked by session loss).

## Design
Original top-down open world: **SALTROAD — Courier of the Nine Bells**.
A 4800×3600 vale with 9 biomes (meadow, pinewood, snow peak, canyon, lake,
river, dunes, oasis, ruins, salt flats) and 12 named landmarks. The courier
crosses it three ways — on foot (sprint + stamina), by canvas **sail-cart**
(momentum, fastest on roads/flats), and by **skiff** across Mirror Lake —
following a 9-errand quest chain that ends with ringing all nine road bells
(any order; journal tracks them). Golden route trail + objective beacon +
off-screen arrow, parchment minimap and full vale map (M) with landmarks,
bells, route and legend, 8 wandering neighbours with dialogue, sheep/goat
flocks, birds, cloud shadows, coins, discovery bonuses, score/completion,
full day cycle (dawn → golden hour → dusk; lamps, lit bells and the rotating
lighthouse beam at night), pause/help/title screens, and fully synthesised
WebAudio sound (bells, footsteps, sails, water, pentatonic road-song).
No assets, no libraries, no network: plain ES modules under `game/src/`
(data, world, player, quests, render, hud, audio, shots, main, random).

## Controls
WASD/arrows move · Shift sprint · E talk / ring bell / board-leave vehicle ·
M vale map · mouse wheel zoom · click world/map = waypoint · H help ·
P/Esc pause · Enter/click start.

## Screenshots (real renders, `?shot=1..4` deterministic staging in shots.js)
1. `1-brinewick-morning.jpg` — cover: town plaza, courier, sail-cart, Town
   Bell lit, quest journal, minimap with route.
2. `2-vale-map.jpg` — full parchment map: all landmarks labelled, dashed
   route to Reed Dock, bells, legend, compass.
3. `3-sail-cart-run.jpg` — golden-hour sail-cart run past Palmshade Oasis
   toward the Sunken Forum bell, dust trail, route dots.
4. `4-gullspire-dusk.jpg` — dusk at Gullspire Lighthouse: skiff on Mirror
   Lake, keeper waiting, lamp beam, lit-bell pips.

Taken with Playwright stock Chromium (headless shell) at 1280×720, JPEG q84,
serving `game/` via `python3 -m http.server`. Each visually inspected;
fixes after first pass: lighthouse moved onto land east of the lake, cart
made visible on the cover, organic biome boundaries on the map, bell-pip /
coin overlap, landmark label clamping, title-screen label suppression.

## Verification (2026-12-24)
- `node --check` clean on all 9 game modules.
- Playwright play-test: title → Enter → walk → board sail-cart (E) → drive
  east (443 m/min, discovery banner) → map (M) → help (H) → Esc.
  Zero console/page errors, zero non-localhost requests.
- `MAKEFUN_OUTPUT_DIR=/tmp/open-world-out node main.ts` run twice into two
  dirs: `diff -r` byte-identical; `dossier.json` present (673,363 bytes,
  4 images, source text 95,819 bytes under the 163,840 cap), game/ and
  screenshots/ copied.
- Screenshots: 4 × 1280×720 JPEG, 82,730–127,051 bytes (cap 262,144;
  long side 1280, short side 720 ≥ 480).
- `grep http://|https:// game/` — no network references in game code
  (badge URLs live only in README.md).
- `vendor/makefun-game.ts` md5 identical to kit starter copy
  (2da03e097f2d64ae65e3d1c3586e652a).
- `.makefun/owner.json` = {"wallet": "9UUSuZVY8tTuAuUs2tr93miyp6fQb7vFhCvQXZyo3fcg"}.
- MIT LICENSE at root; README carries the three exact make.fun badges for
  `zalana28/open-world-1140-entry`.
- Deterministic: seeded world generation; `main.ts` output has no
  Date/random; screenshot scenes freeze time and NPC wander.
