# SALTROAD — Courier of the Nine Bells

![make.fun entry](https://make.fun/badge/best-open-world-game-20261224-0000.svg)
![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/zalana28/open-world-1140-entry/rank.svg)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/zalana28/open-world-1140-entry/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=open-world-1140-entry)

An original open-world courier game in the browser. The nine road bells of the
Saltroad Vale have gone dark, and night travel with them. You are the courier:
cross the whole vale — Brinewick Town, the Hushpine Forest, Widow Peak, Throat
Canyon, Mirror Lake, the Amber Dunes, Palmshade Oasis, the Sunken Forum and the
White Flats — deliver the parcels, and ring every bell.

**Three ways to cross the world**

- 🥾 **On foot** — walk and sprint (stamina), faster on the packed-earth roads
- ⛵ **By sail-cart** — canvas and momentum; fastest on roads and the salt flats
- 🛶 **By skiff** — sail Mirror Lake to Gullspire Lighthouse

**What's in the vale**

- A 4800×3600 hand-shaped world with 9 biomes and 12 named landmarks
- A 9-errand quest chain with a golden route trail, objective beacon and journal
- Parchment minimap + full vale map (**M**) with landmarks, bells and route
- 8 neighbours with their own lines, sheep and goat flocks, birds, cloud shadows
- A full day cycle: dawn, golden hour, dusk — lamps, lit bells and the
  lighthouse beam take over at night
- Coins, discovery bonuses, score and a completion state
- All art drawn in code, all sound synthesised with WebAudio — no assets, no
  network, works offline from static files

**Controls** — WASD/arrows move · Shift sprint · E talk / ring / board vehicle ·
M map · mouse wheel zoom · click to drop a waypoint · H help · P pause

**Play** — serve `game/` with any static server and open `index.html`
(e.g. `python3 -m http.server -d game 8080`). Desktop Chrome, keyboard + mouse.

**Hand in** — `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22)
copies `game/` + `screenshots/` and writes `dossier.json` via the vendored
make.fun library in `vendor/makefun-game.ts` (unchanged from the kit).

Source layout: `game/src/data.js` (gazetteer, bells, quests) · `world.js`
(biomes, roads, props) · `player.js` (courier + vehicles) · `quests.js`
(rules) · `render.js` (scene) · `hud.js` (journal, maps, screens) ·
`audio.js` (synthesised sound) · `shots.js` (screenshot scenes) · `main.js`
(loop + input). MIT licensed.
