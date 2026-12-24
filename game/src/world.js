// World generation: biomes, the lake and river, roads, and every prop the courier can bump into.
// The ground is pre-rendered once to an offscreen canvas (a painterly map of the whole vale);
// trees, houses and landmarks are drawn live each frame, sorted by depth.
import { WORLD, LANDMARKS, BELLS } from './data.js';
import { makeRng, makeNoise, clamp, dist } from './random.js';

export const LAKE = { x: 3550, y: 1020, rx: 720, ry: 500 };
export const RIVER = [[2480, -60], [2420, 420], [2500, 860], [2360, 1240], [2330, 1560], [2420, 1980], [2560, 2440], [2680, 2920], [2920, 3300], [3180, 3680]];
export const ROADS = [
  [[1500, 2020], [1780, 1860], [2050, 1700], [2330, 1560], [2720, 1500], [3120, 1450]],           // town -> bridge -> dock
  [[1500, 2020], [1240, 1700], [1020, 1300], [900, 940], [820, 600]],                              // town -> pinewood -> peak
  [[1500, 2020], [1580, 2480], [1700, 2880], [2150, 3000], [2620, 2980], [3200, 2860], [3720, 2780]], // town -> oasis -> forum -> flats
  [[2330, 1560], [2400, 1160], [2480, 840]],                                                       // bridge -> canyon
  [[3120, 1450], [3520, 1660], [4040, 1560], [4300, 1120], [4320, 760]],                           // dock -> lighthouse shore road
  [[1500, 2020], [1240, 2440], [980, 2900]],                                                       // town -> dunes
  [[1780, 1860], [1800, 1760]],                                                                    // mill spur
];
export const BRIDGES = [{ x: 2330, y: 1560, angle: 0.12 }, { x: 2480, y: 860, angle: 0.3 }];

const biomeNoise = makeNoise(7117);
const detailNoise = makeNoise(913);

export function lakeDepth(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  const wobble = 0.10 * (biomeNoise(x / 420, y / 420) - 0.5);
  return 1 - (dx * dx + dy * dy) + wobble;
}
export function riverDist(x, y) {
  let best = 1e9;
  for (let i = 0; i < RIVER.length - 1; i++) best = Math.min(best, segDist(x, y, RIVER[i], RIVER[i + 1]));
  return best;
}
export function segDist(px, py, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const t = clamp(((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy), 0, 1);
  return dist(px, py, a[0] + vx * t, a[1] + vy * t);
}
export function roadDist(x, y) {
  let best = 1e9;
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++) best = Math.min(best, segDist(x, y, road[i], road[i + 1]));
  return best;
}
export const onBridge = (x, y) => BRIDGES.some((b) => dist(x, y, b.x, b.y) < 120);
export function isWater(x, y) {
  if (onBridge(x, y)) return false;
  return lakeDepth(x, y) > 0.02 || riverDist(x, y) < 52;
}

export function biomeAt(x, y) {
  if (lakeDepth(x, y) > 0.02) return 'lake';
  if (riverDist(x, y) < 52) return 'river';
  const n = biomeNoise(x / 650, y / 650);
  if (dist(x, y, 620, 420) < 470 + n * 200) return 'peak';
  if (x < 1750 && y < 1650 && biomeNoise(x / 500 + 9, y / 500) > 0.34) return 'pinewood';
  if (Math.abs(x - 2480) < 300 + biomeNoise(x / 300, y / 300) * 300 && y < 1020 + biomeNoise(x / 300 + 4, y / 300) * 180) return 'canyon';
  if (x > 2900 + biomeNoise(x / 380, y / 380) * 340 && y > 2080 + biomeNoise(x / 380 + 7, y / 380) * 320) return 'flats';
  if (y > 2480 + biomeNoise(x / 360, y / 360) * 300 && x < 1420 + biomeNoise(x / 360 + 3, y / 360) * 300) return 'dunes';
  if (dist(x, y, 1650, 2950) < 330) return 'oasis';
  if (dist(x, y, 2550, 3050) < 430) return 'ruins';
  if (lakeDepth(x, y) > -0.16 || riverDist(x, y) < 110) return 'shore';
  return n > 0.62 ? 'meadow-dark' : 'meadow';
}

const GROUND = {
  lake: [46, 128, 148], river: [62, 142, 158], peak: [216, 222, 228], pinewood: [44, 90, 54],
  canyon: [186, 116, 72], flats: [238, 233, 220], dunes: [226, 178, 106], oasis: [96, 150, 84],
  ruins: [196, 172, 128], shore: [228, 204, 152], meadow: [128, 178, 92], 'meadow-dark': [104, 158, 80],
};

function paintTerrain() {
  const S = 1 / 3, c = document.createElement('canvas');
  c.width = WORLD.w * S; c.height = WORLD.h * S;
  const g = c.getContext('2d');
  const cell = 4;
  for (let py = 0; py < c.height; py += cell) {
    for (let px = 0; px < c.width; px += cell) {
      const x = px / S, y = py / S;
      const b = biomeAt(x, y);
      let [r, gg, bl] = GROUND[b];
      const v = detailNoise(x / 90, y / 90) * 0.16 + detailNoise(x / 26, y / 26) * 0.07 - 0.115;
      if (b === 'lake' || b === 'river') {
        const depth = b === 'lake' ? clamp(lakeDepth(x, y), 0, 1) : 0.45;
        r = 74 - depth * 44; gg = 168 - depth * 62; bl = 178 - depth * 40;
      }
      if (b === 'peak') { const h = clamp(1 - dist(x, y, 620, 420) / 620, 0, 1); if (h < 0.30) { r = 96; gg = 116; bl = 88; } else if (h < 0.48) { r = 148; gg = 132; bl = 118; } else { r = 165 + h * 85; gg = 172 + h * 78; bl = 182 + h * 70; } }
      if (b === 'canyon') { const strata = Math.sin(y / 64 + detailNoise(x / 240, y / 240) * 3); const k = strata * 16; r += k; gg += k * 0.55; bl += k * 0.25; }
      if (b === 'dunes') { const ridge = Math.sin((x + y * 0.6) / 130 + detailNoise(x / 300, y / 300) * 4); const k = ridge * 14; r += k; gg += k * 0.8; bl += k * 0.4; }
      if (b === 'flats') { const crack = detailNoise(x / 55, y / 55); if (crack > 0.72) { r -= 26; gg -= 24; bl -= 18; } }
      g.fillStyle = `rgb(${clamp(r * (1 + v), 0, 255) | 0},${clamp(gg * (1 + v), 0, 255) | 0},${clamp(bl * (1 + v), 0, 255) | 0})`;
      g.fillRect(px, py, cell + 1, cell + 1);
    }
  }
  g.save(); g.scale(S, S);
  // Farm fields south-west of town.
  const rng = makeRng(4242);
  const crops = ['#c9a94e', '#8fae4e', '#b57e3e', '#7d9c52', '#d4b968'];
  for (let i = 0; i < 9; i++) {
    g.save(); g.translate(980 + (i % 3) * 240, 2260 + Math.floor(i / 3) * 210); g.rotate(-0.06 + rng() * 0.12);
    g.fillStyle = crops[i % crops.length]; g.fillRect(-105, -85, 210, 170);
    g.strokeStyle = 'rgba(90,70,30,.35)'; g.lineWidth = 3;
    for (let r2 = -75; r2 < 85; r2 += 18) { g.beginPath(); g.moveTo(-105, r2); g.lineTo(105, r2); g.stroke(); }
    g.restore();
  }
  // Roads: pale packed earth with a darker worn centre.
  for (const [w, style] of [[46, 'rgba(214,190,146,.9)'], [30, 'rgba(226,205,164,.95)'], [3, 'rgba(150,124,84,.5)']]) {
    g.strokeStyle = style; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round';
    for (const road of ROADS) { g.beginPath(); road.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  }
  // Town plaza.
  g.fillStyle = '#d8c49c'; g.beginPath(); g.arc(1500, 2020, 190, 0, 7); g.fill();
  g.strokeStyle = 'rgba(140,116,78,.55)'; g.lineWidth = 4;
  for (const r2 of [60, 115, 168]) { g.beginPath(); g.arc(1500, 2020, r2, 0, 7); g.stroke(); }
  g.restore();
  return c;
}

const HOUSES = [
  [1330, 1900, '#b5533c'], [1420, 1855, '#c97b4a'], [1600, 1865, '#a84a5e'], [1690, 1960, '#b5533c'],
  [1300, 2050, '#8a6a9e'], [1315, 2190, '#c97b4a'], [1450, 2220, '#4a7a8c'], [1610, 2200, '#b5533c'],
  [1700, 2110, '#7a8c4a'], [1520, 1830, '#c2a24a'], [1240, 1970, '#a86a4a'], [1760, 2030, '#5e7a9e'],
];

export function buildWorld() {
  const rng = makeRng(20261224);
  const props = [], colliders = [];
  const add = (p, r) => { props.push(p); if (r) colliders.push({ x: p.x, y: p.y, r }); };
  const clearOfRoads = (x, y, m) => roadDist(x, y) > m && !isWater(x, y);

  for (const [x, y, roof] of HOUSES) add({ kind: 'house', x, y, roof, s: 0.9 + rng() * 0.35, seed: rng() }, 52);
  add({ kind: 'mill', x: 1780, y: 1720, seed: 0.4 }, 58);
  add({ kind: 'lighthouse', x: 4320, y: 680, seed: 0.7 }, 46);
  add({ kind: 'fountain', x: 1500, y: 2020, seed: 0.2 }, 40);
  for (const b of BELLS) add({ kind: 'bell', x: b.x, y: b.y, id: b.id, name: b.name, seed: rng() }, 20);
  // Sunken Forum pillar grid, some fallen.
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    if (rng() < 0.18) continue;
    add({ kind: 'pillar', x: 2320 + i * 130 + (rng() - 0.5) * 24, y: 2880 + j * 120 + (rng() - 0.5) * 24, broken: rng() < 0.35, seed: rng() }, 22);
  }
  // Dock planks reaching into the lake.
  add({ kind: 'dock', x: 3180, y: 1420, seed: 0.5 }, 0);

  let guard = 0;
  const scatter = (count, accept, make) => {
    let placed = 0;
    while (placed < count && guard++ < count * 60) {
      const x = 80 + rng() * (WORLD.w - 160), y = 80 + rng() * (WORLD.h - 160);
      if (!accept(x, y)) continue;
      make(x, y); placed++;
    }
    guard = 0;
  };
  scatter(340, (x, y) => biomeAt(x, y) === 'pinewood' && clearOfRoads(x, y, 42), (x, y) => add({ kind: 'pine', x, y, s: 0.8 + rng() * 0.9, seed: rng() }, 15));
  scatter(150, (x, y) => biomeAt(x, y).startsWith('meadow') && clearOfRoads(x, y, 48) && dist(x, y, 1500, 2020) > 300, (x, y) => add({ kind: 'tree', x, y, s: 0.8 + rng() * 0.8, seed: rng() }, 16));
  scatter(46, (x, y) => (biomeAt(x, y) === 'oasis' || (biomeAt(x, y) === 'shore' && y > 2400)) && clearOfRoads(x, y, 40), (x, y) => add({ kind: 'palm', x, y, s: 0.8 + rng() * 0.6, seed: rng() }, 13));
  scatter(70, (x, y) => biomeAt(x, y) === 'dunes' && clearOfRoads(x, y, 40), (x, y) => add({ kind: 'cactus', x, y, s: 0.7 + rng() * 0.7, seed: rng() }, 13));
  scatter(80, (x, y) => ['canyon', 'peak'].includes(biomeAt(x, y)) && clearOfRoads(x, y, 40), (x, y) => add({ kind: 'rock', x, y, s: 0.5 + rng() * 0.9, seed: rng() }, 18));
  scatter(16, (x, y) => biomeAt(x, y) === 'ruins' && clearOfRoads(x, y, 46), (x, y) => add({ kind: 'rock', x, y, s: 0.4 + rng() * 0.5, seed: rng() }, 14));
  scatter(90, (x, y) => biomeAt(x, y) === 'flats' && clearOfRoads(x, y, 36), (x, y) => add({ kind: 'crystal', x, y, s: 0.6 + rng() * 1.1, seed: rng() }, 12));
  scatter(130, (x, y) => biomeAt(x, y) === 'shore' && lakeDepth(x, y) > -0.22, (x, y) => add({ kind: 'reeds', x, y, s: 0.8 + rng() * 0.7, seed: rng() }, 0));
  scatter(26, (x, y) => clearOfRoads(x, y, 34) && (dist(x, y, 1500, 2020) < 460 || dist(x, y, 3180, 1420) < 300), (x, y) => add({ kind: 'crate', x, y, s: 0.7 + rng() * 0.6, seed: rng() }, 14));
  // Road lamps: the bells' smaller cousins, lit at dusk.
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++) {
    const [ax, ay] = road[i], [bx, by] = road[i + 1], len = dist(ax, ay, bx, by);
    for (let d = 160; d < len; d += 320) {
      const t = d / len, side = (d / 320) % 2 ? 1 : -1;
      const nx = -(by - ay) / len, ny = (bx - ax) / len;
      add({ kind: 'lamp', x: ax + (bx - ax) * t + nx * 34 * side, y: ay + (by - ay) * t + ny * 34 * side, seed: rng() }, 8);
    }
  }
  // Ground detail that never collides: tufts, flowers, stones.
  const detail = [];
  scatter(900, (x, y) => !isWater(x, y), (x, y) => detail.push({ x, y, seed: rng(), biome: biomeAt(x, y) }));
  props.sort((a, b) => a.y - b.y);
  return { terrain: paintTerrain(), props, colliders, detail, landmarks: LANDMARKS };
}

// Push a circle actor out of every collider it overlaps; returns true if it touched anything.
export function resolveCollisions(world, actor, radius) {
  let hit = false;
  for (const c of world.colliders) {
    const dx = actor.x - c.x, dy = actor.y - c.y, rr = radius + c.r;
    if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
    const d = Math.hypot(dx, dy);
    if (d > 0.001 && d < rr) { actor.x = c.x + (dx / d) * rr; actor.y = c.y + (dy / d) * rr; hit = true; }
  }
  actor.x = clamp(actor.x, 50, WORLD.w - 50);
  actor.y = clamp(actor.y, 50, WORLD.h - 50);
  return hit;
}
