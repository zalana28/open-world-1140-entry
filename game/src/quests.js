// Quest chain, bells, coins and neighbours: the rules that turn a pretty vale into a game.
import { QUESTS, BELLS, NPCS } from './data.js';
import { makeRng, dist } from './random.js';
import { isWater, roadDist } from './world.js';

export function newGameState() {
  const rng = makeRng(987654);
  const coins = [];
  let guard = 0;
  while (coins.length < 60 && guard++ < 4000) {
    const x = 150 + rng() * 4500, y = 150 + rng() * 3300;
    if (isWater(x, y) || roadDist(x, y) > 260) continue;
    coins.push({ x, y, taken: false, seed: rng() });
  }
  return {
    questIndex: 0, bellsLit: new Set(), coins: 0, coinList: coins, score: 0,
    elapsed: 0, finished: false, banner: null, dialogue: null, visited: new Set(['brinewick']),
  };
}

export const currentQuest = (s) => QUESTS[Math.min(s.questIndex, QUESTS.length - 1)];

export function questTarget(s) {
  const q = currentQuest(s);
  if (q.kind !== 'allbells') return q.target;
  const dark = BELLS.filter((b) => !s.bellsLit.has(b.id));
  return dark.length ? dark[0] : q.target;
}

function advance(s, events) {
  const q = currentQuest(s);
  s.score += q.reward;
  s.banner = { title: `✓ ${q.title}  +${q.reward}`, text: q.done, until: s.elapsed + 6 };
  events.push('quest');
  if (s.questIndex < QUESTS.length - 1) s.questIndex++;
  else if (!s.finished) { s.finished = true; events.push('fanfare'); }
}

// Returns event names ('bell', 'quest', 'coin', 'fanfare') for sound and particles.
export function interact(state, player) {
  const events = [];
  const q = currentQuest(state);
  // Ring a bell you are standing beside.
  for (const bell of BELLS) {
    if (dist(player.x, player.y, bell.x, bell.y) < 78 && !state.bellsLit.has(bell.id)) {
      state.bellsLit.add(bell.id); state.score += 25; events.push('bell');
      state.banner = { title: `🔔 ${bell.name} lit  (${state.bellsLit.size}/9)`, text: 'Its note rolls across the vale. One more light on the Saltroad.', until: state.elapsed + 4.5 };
      if ((q.kind === 'bell' && q.bell === bell.id) || (q.kind === 'allbells' && state.bellsLit.size === 9)) advance(state, events);
      return events;
    }
  }
  // Talk to a neighbour.
  for (const npc of state.npcs) {
    if (dist(player.x, player.y, npc.x, npc.y) < 82) {
      state.dialogue = { name: npc.name, role: npc.role, line: npc.line, until: state.elapsed + 7 };
      events.push('talk');
      if (q.kind === 'talk' && q.npc === npc.name) advance(state, events);
      return events;
    }
  }
  return events;
}

export function updatePickups(state, player) {
  const events = [];
  for (const coin of state.coinList) {
    if (!coin.taken && dist(player.x, player.y, coin.x, coin.y) < 42) {
      coin.taken = true; state.coins++; state.score += 5; events.push('coin');
    }
  }
  return events;
}

export function makeNpcs() {
  const rng = makeRng(13579);
  return NPCS.map((n) => ({
    ...n, tx: n.x, ty: n.y, wait: rng() * 3, angle: rng() * 6.28, walkPhase: rng() * 6.28, seed: rng(),
  }));
}

export function updateNpcs(npcs, dt, rng) {
  for (const npc of npcs) {
    npc.wait -= dt;
    const d = dist(npc.x, npc.y, npc.tx, npc.ty);
    if (d < 8) {
      if (npc.wait <= 0) {
        const a = rng() * Math.PI * 2, r = rng() * npc.home;
        npc.tx = npc.x + Math.cos(a) * r; npc.ty = npc.y + Math.sin(a) * r;
        npc.tx = Math.max(npc.x - npc.home, Math.min(npc.x + npc.home, npc.tx));
        npc.wait = 1.5 + rng() * 3.5;
      }
    } else {
      const sp = 46;
      npc.angle = Math.atan2(npc.ty - npc.y, npc.tx - npc.x);
      npc.x += Math.cos(npc.angle) * sp * dt;
      npc.y += Math.sin(npc.angle) * sp * dt;
      npc.walkPhase += dt * 7;
    }
  }
}

// Sheep and goats drift in flocks; birds cross the sky. Pure ambience, cheap and alive.
export function makeAnimals() {
  const rng = makeRng(24680);
  const flocks = [[1050, 1500, 'sheep'], [2050, 2350, 'sheep'], [760, 620, 'goat'], [3350, 2050, 'goat']];
  const animals = [];
  for (const [cx, cy, kind] of flocks) for (let i = 0; i < 7; i++) {
    animals.push({ kind, x: cx + (rng() - 0.5) * 320, y: cy + (rng() - 0.5) * 240, cx, cy, angle: rng() * 6.28, phase: rng() * 6.28, wait: rng() * 4 });
  }
  return animals;
}

export function updateAnimals(animals, dt, rng) {
  for (const a of animals) {
    a.wait -= dt; a.phase += dt * 3;
    if (a.wait <= 0) { a.angle = Math.atan2(a.cy - a.y, a.cx - a.x) + (rng() - 0.5) * 2.4; a.wait = 2 + rng() * 5; }
    if (a.wait > 1.2) { a.x += Math.cos(a.angle) * 26 * dt; a.y += Math.sin(a.angle) * 26 * dt; }
  }
}
