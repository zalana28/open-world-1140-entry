// SALTROAD — Courier of the Nine Bells. Entry point: input, game loop, screens,
// camera, particles and the day cycle that ties the vale together.
import { WORLD, BELLS, LANDMARKS } from './data.js';
import { buildWorld } from './world.js';
import { newPlayer, updatePlayer, toggleVehicle, nearVehicle } from './player.js';
import { newGameState, interact, updatePickups, makeNpcs, updateNpcs, makeAnimals, updateAnimals, currentQuest } from './quests.js';
import { drawScene } from './render.js';
import { drawHud, drawFullMap, drawTitle, drawHelp, drawPause } from './hud.js';
import { unlockAudio, sfx, updateSong } from './audio.js';
import { stageShot } from './shots.js';
import { clamp, dist } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const world = buildWorld();
const state = newGameState();
state.npcs = makeNpcs();
state.animals = makeAnimals();
const player = newPlayer();
const particles = [];
let screen = 'title'; // title | play | map | help | pause
let tod = 0.40;       // time of day, 0..1; a full cycle takes eight minutes
let waypoint = null;
let toast = null;
const cam = { x: player.x, y: player.y, zoom: 0.94 };
const input = { left: false, right: false, up: false, down: false, sprint: false };

// Screenshot staging: freeze time so the frame is a reproducible render of real state.
const shotName = new URLSearchParams(location.search).get('shot');
const frozen = Boolean(shotName);
if (frozen) {
  const staged = stageShot(shotName, state, player);
  screen = staged.screen; tod = staged.tod;
  Object.assign(cam, staged.cam);
  if (shotName === '3') for (let i = 0; i < 26; i++) {
    particles.push({ x: player.x - 50 - i * 15, y: player.y + 18 + Math.sin(i * 2.4) * 11, vx: 0, vy: 0, life: 0.55 - i * 0.018, size: 7, color: 'rgba(238,222,188,' });
  }
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();
const view = () => ({ w: innerWidth, h: innerHeight });

function burst(x, y, color, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    particles.push({ x, y, vx: Math.cos(a) * (60 + Math.random() * 90), vy: Math.sin(a) * 70 - 60, life: 0.9, size: 6, color });
  }
}

function handleEvents(events, x, y) {
  for (const e of events) {
    if (e === 'bell') { sfx.bell(state.bellsLit.size); burst(x, y - 60, 'rgba(255,207,77,', 30); }
    if (e === 'quest') sfx.chime();
    if (e === 'coin') { sfx.coin(); burst(player.x, player.y - 20, 'rgba(246,201,69,', 10); }
    if (e === 'talk') sfx.talk();
    if (e === 'fanfare') { sfx.fanfare(); burst(player.x, player.y - 70, 'rgba(122,215,232,', 42); }
  }
}

function promptText() {
  if (screen !== 'play') return null;
  if (player.mode === 'cart') return 'E — hop down from the sail-cart';
  if (player.mode === 'skiff') return 'E — step ashore';
  for (const bell of BELLS) if (!state.bellsLit.has(bell.id) && dist(player.x, player.y, bell.x, bell.y) < 78) return `E — ring the ${bell.name} 🔔`;
  for (const npc of state.npcs) if (dist(player.x, player.y, npc.x, npc.y) < 82) return `E — talk with ${npc.name}`;
  const near = nearVehicle(player);
  if (near === 'cart') return 'E — board the sail-cart ⛵';
  if (near === 'skiff') return 'E — board the skiff 🛶';
  return toast && state.elapsed < toast.until ? toast.text : null;
}

function pressInteract() {
  unlockAudio();
  if (player.mode !== 'foot') {
    const msg = toggleVehicle(player);
    if (msg) toast = { text: msg, until: state.elapsed + 3.5 };
    return;
  }
  const events = interact(state, player);
  if (events.length) { handleEvents(events, player.x, player.y); return; }
  const msg = toggleVehicle(player);
  if (msg) toast = { text: msg, until: state.elapsed + 3.5 };
}

const KEYMAP = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
};
addEventListener('keydown', (e) => {
  unlockAudio();
  if (KEYMAP[e.code]) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.sprint = true;
  if (e.repeat) return;
  if (screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) screen = 'play';
  else if (e.code === 'KeyM') screen = screen === 'map' ? 'play' : screen === 'play' ? 'map' : screen;
  else if (e.code === 'KeyH') screen = screen === 'help' ? 'play' : screen === 'play' ? 'help' : screen;
  else if (e.code === 'KeyP' || e.code === 'Escape') {
    if (screen === 'play') screen = 'pause';
    else if (screen === 'pause' || screen === 'map' || screen === 'help') screen = 'play';
  } else if (e.code === 'KeyE' && screen === 'play') pressInteract();
});
addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.sprint = false;
});
addEventListener('wheel', (e) => { cam.zoom = clamp(cam.zoom * (e.deltaY < 0 ? 1.09 : 0.92), 0.52, 1.55); }, { passive: true });
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  if (screen === 'title') { screen = 'play'; return; }
  const v = view();
  if (screen === 'map') {
    const w = Math.min(v.w - 70, 1120), h = Math.min(v.h - 56, 760);
    const mx = v.w / 2 - w / 2 + 34, my = v.h / 2 - h / 2 + 96, mw = w - 68, mh = h - 196;
    if (e.clientX > mx && e.clientX < mx + mw && e.clientY > my && e.clientY < my + mh) {
      waypoint = { x: ((e.clientX - mx) / mw) * WORLD.w, y: ((e.clientY - my) / mh) * WORLD.h };
      sfx.chime();
    }
    return;
  }
  if (screen === 'play') {
    waypoint = { x: cam.x + (e.clientX - v.w / 2) / cam.zoom, y: cam.y + (e.clientY - v.h / 2) / cam.zoom };
    sfx.chime();
  }
});

let last = performance.now();
let statusTimer = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const v = view();

  if (!frozen && (screen === 'play' || screen === 'map')) {
    state.elapsed += dt;
    tod = (tod + dt / 480) % 1;
    if (screen === 'play') {
      updatePlayer(world, player, input, dt, particles);
      handleEvents(updatePickups(state, player), player.x, player.y);
      if (waypoint && dist(player.x, player.y, waypoint.x, waypoint.y) < 55) { waypoint = null; sfx.chime(); }
      for (const lm of LANDMARKS) {
        if (!state.visited.has(lm.id) && dist(player.x, player.y, lm.x, lm.y) < 330) {
          state.visited.add(lm.id); state.score += 10;
          state.banner = { title: `✦ ${lm.name} discovered  +10`, text: lm.blurb, until: state.elapsed + 4.5 };
          sfx.chime();
        }
      }
    }
    updateNpcs(state.npcs, dt, Math.random);
    updateAnimals(state.animals, dt, Math.random);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 22 * dt; p.life -= dt * 1.15;
      if (p.life <= 0) particles.splice(i, 1);
    }
    updateSong(dt, screen === 'play');
    // Camera follows with a look-ahead in the direction of travel.
    const look = player.mode === 'foot' ? 0.16 : 0.42;
    const tx = player.x + (player.vx || 0) * look + (player.mode !== 'foot' ? Math.cos(player.angle) * 90 : 0);
    const ty = player.y + (player.vy || 0) * look + (player.mode !== 'foot' ? Math.sin(player.angle) * 60 : 0);
    cam.x += (clamp(tx, v.w / cam.zoom / 2 - 240, WORLD.w - v.w / cam.zoom / 2 + 240) - cam.x) * Math.min(1, dt * 4.2);
    cam.y += (clamp(ty, v.h / cam.zoom / 2 - 200, WORLD.h - v.h / cam.zoom / 2 + 200) - cam.y) * Math.min(1, dt * 4.2);
    statusTimer -= dt;
    if (statusTimer <= 0) {
      statusTimer = 2;
      statusEl.textContent = `${currentQuest(state).task}. Bells lit: ${state.bellsLit.size} of 9. Score ${state.score}.`;
    }
  }

  state.hideLabels = screen === 'title';
  drawScene(ctx, v, world, state, player, cam, tod, state.elapsed, particles, waypoint);
  if (screen === 'title') drawTitle(ctx, v, state.elapsed + now / 1000);
  else {
    drawHud(ctx, v, world, state, player, tod, waypoint, promptText(), cam);
    if (screen === 'map') drawFullMap(ctx, v, world, state, player, waypoint, state.elapsed);
    if (screen === 'help') drawHelp(ctx, v);
    if (screen === 'pause') drawPause(ctx, v);
  }
}
requestAnimationFrame(frame);
