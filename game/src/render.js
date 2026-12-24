// Rendering: painterly pre-rendered ground, live vector props sorted by depth,
// the courier, neighbours, animals, vehicles, weather light and the golden route trail.
import { WORLD, LANDMARKS } from './data.js';
import { clamp, dist } from './random.js';
import { questTarget } from './quests.js';

// timeOfDay 0..1 (0.30 = morning, 0.50 = noon, 0.72 = golden hour, 0.85 = dusk)
export function darkness(tod) {
  if (tod < 0.24) return 0.55;
  if (tod < 0.34) return 0.55 - (tod - 0.24) * 5.5;
  if (tod < 0.66) return 0;
  if (tod < 0.86) return (tod - 0.66) * 2.6;
  return 0.52;
}
function tintFor(tod) {
  const d = darkness(tod);
  if (tod > 0.62 && tod < 0.82) return `rgba(255,138,61,${0.10 + d * 0.22})`; // golden hour
  if (tod < 0.36) return `rgba(255,170,90,${d * 0.30})`;                      // dawn
  return `rgba(16,24,64,${d * 0.85})`;                                        // night
}

export function drawScene(ctx, view, world, state, player, cam, tod, elapsed, particles, waypoint) {
  const z = cam.zoom;
  const toX = (x) => (x - cam.x) * z + view.w / 2;
  const toY = (y) => (y - cam.y) * z + view.h / 2;
  const viewW = view.w / z, viewH = view.h / z;
  const left = cam.x - viewW / 2 - 160, right = cam.x + viewW / 2 + 160;
  const top = cam.y - viewH / 2 - 220, bottom = cam.y + viewH / 2 + 160;
  const dark = darkness(tod);
  const shadowDx = (tod - 0.5) * 46;

  // Ground: blit the visible slice of the pre-rendered vale.
  ctx.fillStyle = '#7fae5f'; ctx.fillRect(0, 0, view.w, view.h);
  const sx = clamp((cam.x - viewW / 2) / 3, 0, WORLD.w / 3), sy = clamp((cam.y - viewH / 2) / 3, 0, WORLD.h / 3);
  const sw = Math.min(viewW / 3, WORLD.w / 3 - sx), sh = Math.min(viewH / 3, WORLD.h / 3 - sy);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(world.terrain, sx, sy, sw, sh, toX(sx * 3), toY(sy * 3), sw * 3 * z, sh * 3 * z);

  // Animated lake sparkle + river flow lines.
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const seed = i * 137.5;
    const x = 2900 + ((seed * 7.3) % 1500), y = 560 + ((seed * 3.1) % 980);
    if (x < left || x > right || y < top || y > bottom) continue;
    const tw = 0.25 + 0.55 * Math.abs(Math.sin(elapsed * 1.7 + seed));
    ctx.strokeStyle = `rgba(235,250,252,${tw * 0.5})`; ctx.lineWidth = 2.4 * z;
    ctx.beginPath(); ctx.moveTo(toX(x), toY(y)); ctx.lineTo(toX(x + 34), toY(y)); ctx.stroke();
  }
  ctx.restore();

  // Ground detail: grass tufts, flowers, salt sparkle.
  for (const d of world.detail) {
    if (d.x < left || d.x > right || d.y < top || d.y > bottom) continue;
    const x = toX(d.x), y = toY(d.y), s = z;
    if (d.biome === 'flats') { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x, y, 3 * s, 3 * s); continue; }
    if (d.biome === 'dunes' || d.biome === 'canyon') { ctx.fillStyle = 'rgba(120,84,44,.5)'; ctx.beginPath(); ctx.arc(x, y, 3.4 * s, 0, 7); ctx.fill(); continue; }
    ctx.strokeStyle = d.biome === 'pinewood' ? 'rgba(38,80,44,.8)' : 'rgba(66,122,52,.75)';
    ctx.lineWidth = 1.8 * s;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 4 * s, y); ctx.lineTo(x + i * 6 * s, y - (9 + d.seed * 7) * s); ctx.stroke(); }
    if (d.seed > 0.82) { ctx.fillStyle = ['#e86a8a', '#f2c14e', '#f6f0e0'][Math.floor(d.seed * 30) % 3]; ctx.beginPath(); ctx.arc(x + 7 * s, y - 8 * s, 3 * s, 0, 7); ctx.fill(); }
  }

  // Golden route trail toward the current objective (chevrons on the ground).
  const target = questTarget(state);
  drawRouteTrail(ctx, player, target, toX, toY, z, elapsed, '#ffcf4d');
  if (waypoint) drawRouteTrail(ctx, player, waypoint, toX, toY, z, elapsed, '#7ad7e8');

  // Coins.
  for (const coin of state.coinList) {
    if (coin.taken || coin.x < left || coin.x > right || coin.y < top || coin.y > bottom) continue;
    const x = toX(coin.x), y = toY(coin.y) - 8 * z + Math.sin(elapsed * 2.4 + coin.seed * 9) * 3 * z;
    const w = Math.abs(Math.cos(elapsed * 3 + coin.seed * 7)) * 9 + 2;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(toX(coin.x), toY(coin.y) + 4 * z, 9 * z, 3.4 * z, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.ellipse(x, y, w * z, 11 * z, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b9821e'; ctx.lineWidth = 2 * z; ctx.stroke();
    ctx.fillStyle = '#b9821e'; ctx.font = `700 ${11 * z}px Georgia, serif`; ctx.textAlign = 'center'; ctx.fillText('S', x, y + 4 * z);
  }

  // Depth-sorted actors and props.
  const drawables = [];
  for (const p of world.props) if (p.x > left && p.x < right && p.y > top && p.y < bottom) drawables.push({ y: p.y, fn: () => drawProp(ctx, p, toX(p.x), toY(p.y), z, elapsed, dark, shadowDx, state) });
  for (const a of state.animals) if (a.x > left && a.x < right && a.y > top && a.y < bottom) drawables.push({ y: a.y, fn: () => drawAnimal(ctx, a, toX(a.x), toY(a.y), z, elapsed) });
  for (const npc of state.npcs) drawables.push({ y: npc.y, fn: () => drawPerson(ctx, npc, toX(npc.x), toY(npc.y), z, npc.coat, npc.walkPhase, npc.angle, false, shadowDx) });
  if (player.mode !== 'cart') drawables.push({ y: player.cart.y, fn: () => drawCart(ctx, player.cart, toX(player.cart.x), toY(player.cart.y), z, elapsed, false) });
  if (player.mode !== 'skiff') drawables.push({ y: player.skiff.y, fn: () => drawSkiff(ctx, player.skiff, toX(player.skiff.x), toY(player.skiff.y), z, elapsed, false) });
  drawables.push({
    y: player.y + 4, fn: () => {
      if (player.mode === 'cart') drawCart(ctx, player.cart, toX(player.x), toY(player.y), z, elapsed, true);
      else if (player.mode === 'skiff') drawSkiff(ctx, player.skiff, toX(player.x), toY(player.y), z, elapsed, true);
      else drawPerson(ctx, player, toX(player.x), toY(player.y), z, '#c23b2e', player.walkPhase, player.angle, true, shadowDx);
    },
  });
  drawables.sort((a, b) => a.y - b.y).forEach((d) => d.fn());

  // Neighbour name plates + quest marker over the current talk target.
  ctx.textAlign = 'center';
  for (const npc of state.npcs) {
    if (state.hideLabels || dist(player.x, player.y, npc.x, npc.y) > 380) continue;
    const x = toX(npc.x), y = toY(npc.y) - 74 * z;
    ctx.font = `700 ${14 * z}px Georgia, serif`;
    const w = ctx.measureText(npc.name).width + 16 * z;
    ctx.fillStyle = 'rgba(24,32,38,.72)'; roundRect(ctx, x - w / 2, y - 13 * z, w, 22 * z, 7 * z); ctx.fill();
    ctx.fillStyle = '#ffe9b8'; ctx.fillText(npc.name, x, y + 3 * z);
  }
  drawObjectiveBeacon(ctx, target, toX, toY, z, elapsed);

  // Particles (dust, wake, bell sparkles).
  for (const p of particles) {
    ctx.fillStyle = p.color + clamp(p.life, 0, 0.75) + ')';
    ctx.beginPath(); ctx.arc(toX(p.x), toY(p.y), p.size * z * (1.6 - p.life), 0, 7); ctx.fill();
  }

  // Drifting cloud shadows, then birds.
  ctx.fillStyle = 'rgba(30,50,60,.10)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 1730 + elapsed * 26) % (WORLD.w + 900)) - 450, cy = 300 + ((i * 977) % 3000);
    if (cx < left - 300 || cx > right + 300 || cy < top - 200 || cy > bottom + 200) continue;
    ctx.beginPath(); ctx.ellipse(toX(cx), toY(cy), 260 * z, 92 * z, 0.2, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30,40,50,.75)'; ctx.lineWidth = 2.2 * z; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = ((elapsed * 68 + i * 640) % (WORLD.w + 600)) - 300, by = 420 + i * 330 + Math.sin(elapsed + i * 2) * 26;
    if (bx < left || bx > right || by < top || by > bottom) continue;
    const flap = Math.sin(elapsed * 7 + i * 1.7) * 7 * z, x = toX(bx), y = toY(by);
    ctx.beginPath(); ctx.moveTo(x - 13 * z, y + flap); ctx.quadraticCurveTo(x - 4 * z, y - 5 * z, x, y);
    ctx.quadraticCurveTo(x + 4 * z, y - 5 * z, x + 13 * z, y + flap); ctx.stroke();
  }

  // Landmark name carved on the world when you arrive somewhere named.
  for (const lm of LANDMARKS) {
    if (state.hideLabels) break;
    const d = dist(player.x, player.y, lm.x, lm.y);
    if (d > 620) continue;
    ctx.font = `700 ${21 * z}px Georgia, serif`; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,28,34,.55)';
    const label = lm.name.toUpperCase(), w = ctx.measureText(label).width + 30 * z;
    const dy = lm.kind === 'town' ? 238 : 168;
    const lx = clamp(toX(lm.x), w / 2 + 12, view.w - w / 2 - 12);
    roundRect(ctx, lx - w / 2, toY(lm.y) - dy * z, w, 32 * z, 9 * z); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.fillText(label, lx, toY(lm.y) - (dy - 22) * z);
  }

  // Time-of-day light wash, then lamp/bell glows punching through it.
  ctx.fillStyle = tintFor(tod); ctx.fillRect(0, 0, view.w, view.h);
  if (dark > 0.08) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of world.props) {
      if (p.x < left || p.x > right || p.y < top || p.y > bottom) continue;
      const lit = p.kind === 'lamp' || p.kind === 'lighthouse' || (p.kind === 'bell' && state.bellsLit.has(p.id)) || p.kind === 'house';
      if (!lit) continue;
      const r = (p.kind === 'lighthouse' ? 240 : p.kind === 'bell' ? 130 : 74) * z;
      const grad = ctx.createRadialGradient(toX(p.x), toY(p.y) - 30 * z, 2, toX(p.x), toY(p.y) - 30 * z, r);
      grad.addColorStop(0, `rgba(255,196,92,${0.34 * dark + 0.08})`); grad.addColorStop(1, 'rgba(255,196,92,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(toX(p.x), toY(p.y) - 30 * z, r, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  // Soft vignette for a storybook frame.
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,18,24,.30)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, view.w, view.h);
}

function drawRouteTrail(ctx, from, target, toX, toY, z, elapsed, color) {
  const d = dist(from.x, from.y, target.x, target.y);
  if (d < 70) return;
  const steps = Math.min(26, Math.floor(d / 95));
  ctx.save(); ctx.fillStyle = color;
  for (let i = 1; i <= steps; i++) {
    const t = i / (steps + 1);
    const x = from.x + (target.x - from.x) * t, y = from.y + (target.y - from.y) * t;
    const pulse = 0.35 + 0.45 * Math.abs(Math.sin(elapsed * 2.6 - i * 0.55));
    ctx.globalAlpha = pulse * (1 - t * 0.35);
    ctx.fillStyle = 'rgba(255,250,235,.9)'; ctx.beginPath(); ctx.arc(toX(x), toY(y), (8 - t * 2) * z, 0, 7); ctx.fill();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(toX(x), toY(y), (5.5 - t * 1.6) * z, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawObjectiveBeacon(ctx, target, toX, toY, z, elapsed) {
  const x = toX(target.x), y = toY(target.y);
  if (x < -80 || y < -160) return;
  const bob = Math.sin(elapsed * 3) * 7 * z;
  const grad = ctx.createLinearGradient(x, y - 190 * z, x, y);
  grad.addColorStop(0, 'rgba(255,207,77,0)'); grad.addColorStop(1, 'rgba(255,207,77,.34)');
  ctx.fillStyle = grad; ctx.fillRect(x - 15 * z, y - 190 * z, 30 * z, 190 * z);
  ctx.save(); ctx.translate(x, y - 118 * z + bob); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffcf4d'; ctx.strokeStyle = '#8a5c10'; ctx.lineWidth = 2.4 * z;
  const s = 15 * z; ctx.fillRect(-s / 2, -s / 2, s, s); ctx.strokeRect(-s / 2, -s / 2, s, s);
  ctx.restore();
  ctx.fillStyle = '#5c3d08'; ctx.font = `900 ${15 * z}px Georgia, serif`; ctx.textAlign = 'center';
  ctx.fillText('!', x, y - 112 * z + bob);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function shadow(ctx, x, y, rx, z, dx = 0) {
  ctx.fillStyle = 'rgba(20,34,30,.26)';
  ctx.beginPath(); ctx.ellipse(x + dx * z, y, rx * z, rx * 0.34 * z, 0, 0, 7); ctx.fill();
}

export function drawPerson(ctx, p, x, y, z, coat, phase, angle, isPlayer, shadowDx = 0) {
  const moving = isPlayer ? p.moving : true;
  const swing = moving ? Math.sin(phase) * 11 * z : 0;
  shadow(ctx, x, y + 4 * z, 21, z, shadowDx);
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#3d3a4a'; ctx.lineWidth = 8.5 * z;
  ctx.beginPath(); ctx.moveTo(x - 6 * z, y - 22 * z); ctx.lineTo(x - 7 * z + swing, y + 2 * z); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6 * z, y - 22 * z); ctx.lineTo(x + 7 * z - swing, y + 2 * z); ctx.stroke();
  // Coat with a swinging hem.
  const hem = moving ? Math.sin(phase * 2) * 2.4 * z : 0;
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 15 * z, y - 18 * z + hem); ctx.lineTo(x - 11 * z, y - 52 * z); ctx.lineTo(x + 11 * z, y - 52 * z);
  ctx.lineTo(x + 15 * z, y - 18 * z - hem); ctx.quadraticCurveTo(x, y - 11 * z, x - 15 * z, y - 18 * z + hem); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.20)'; ctx.fillRect(x - 2.2 * z, y - 52 * z, 4.4 * z, 34 * z);
  // Arms.
  ctx.strokeStyle = coat; ctx.lineWidth = 7.5 * z;
  ctx.beginPath(); ctx.moveTo(x - 11 * z, y - 48 * z); ctx.lineTo(x - 18 * z - swing * 0.7, y - 26 * z); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 11 * z, y - 48 * z); ctx.lineTo(x + 18 * z + swing * 0.7, y - 26 * z); ctx.stroke();
  // Satchel (the courier's parcels).
  if (isPlayer) {
    ctx.fillStyle = '#8a5c33'; roundRect(ctx, x + 9 * z, y - 40 * z, 17 * z, 15 * z, 3 * z); ctx.fill();
    ctx.fillStyle = '#f2e3c2'; ctx.fillRect(x + 12 * z, y - 46 * z, 11 * z, 8 * z);
  }
  // Head, hair, and the courier's red scarf streaming behind.
  if (isPlayer) {
    const bx = -Math.cos(angle), by = -Math.sin(angle);
    ctx.strokeStyle = '#e0452f'; ctx.lineWidth = 7 * z;
    ctx.beginPath(); ctx.moveTo(x, y - 56 * z);
    ctx.quadraticCurveTo(x + bx * 26 * z, y - 52 * z + by * 16 * z + Math.sin(phase * 1.6) * 4 * z,
      x + bx * 46 * z, y - 44 * z + by * 26 * z + Math.sin(phase * 1.6 + 1) * 6 * z); ctx.stroke();
  }
  ctx.fillStyle = '#eec39a'; ctx.beginPath(); ctx.arc(x, y - 63 * z, 12.5 * z, 0, 7); ctx.fill();
  ctx.fillStyle = isPlayer ? '#4a2e1e' : '#5a4632';
  ctx.beginPath(); ctx.arc(x, y - 67 * z, 12.5 * z, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  if (isPlayer) { ctx.fillStyle = '#2e6e6a'; ctx.fillRect(x - 14 * z, y - 72 * z, 28 * z, 5 * z); ctx.fillRect(x - 9 * z, y - 80 * z, 18 * z, 9 * z); }
  // Eyes look toward travel direction.
  const ex = Math.cos(angle) * 4 * z;
  ctx.fillStyle = '#26303a';
  ctx.beginPath(); ctx.arc(x - 4.4 * z + ex, y - 62 * z, 1.7 * z, 0, 7); ctx.arc(x + 4.4 * z + ex, y - 62 * z, 1.7 * z, 0, 7); ctx.fill();
}

function drawAnimal(ctx, a, x, y, z, elapsed) {
  const graze = Math.sin(elapsed * 0.7 + a.phase) > 0.35;
  shadow(ctx, x, y + 3 * z, 20, z);
  ctx.strokeStyle = '#4a4038'; ctx.lineWidth = 4.4 * z; ctx.lineCap = 'round';
  for (const dx of [-11, 11]) { ctx.beginPath(); ctx.moveTo(x + dx * z, y - 12 * z); ctx.lineTo(x + dx * z, y + 2 * z); ctx.stroke(); }
  const body = a.kind === 'sheep' ? '#f2ead8' : '#b8a58c';
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(x, y - 20 * z, 21 * z, 14 * z, 0, 0, 7); ctx.fill();
  if (a.kind === 'sheep') for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + (i - 2) * 8 * z, y - 30 * z + Math.abs(i - 2) * 2 * z, 7.5 * z, 0, 7); ctx.fill(); }
  const hx = x + 22 * z, hy = y - (graze ? 8 : 26) * z;
  ctx.fillStyle = a.kind === 'sheep' ? '#6b5a48' : '#8a7558';
  ctx.beginPath(); ctx.ellipse(hx, hy, 8 * z, 6.4 * z, 0.5, 0, 7); ctx.fill();
  if (a.kind === 'goat') { ctx.strokeStyle = '#e8dcc2'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.arc(hx - 3 * z, hy - 7 * z, 6 * z, Math.PI, Math.PI * 1.9); ctx.stroke(); }
}

export function drawCart(ctx, cart, x, y, z, elapsed, driven) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(cart.angle);
  ctx.fillStyle = 'rgba(20,34,30,.26)'; ctx.beginPath(); ctx.ellipse(4 * z, 16 * z, 52 * z, 15 * z, 0, 0, 7); ctx.fill();
  // Wheels with spokes.
  for (const wy of [-30, 30]) {
    ctx.fillStyle = '#5c4028'; ctx.beginPath(); ctx.arc(-6 * z, wy * z, 17 * z, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3 * z;
    for (let i = 0; i < 4; i++) { const a = elapsed * 2 + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(-6 * z, wy * z); ctx.lineTo((-6 + Math.cos(a) * 15) * z, (wy + Math.sin(a) * 15) * z); ctx.stroke(); }
  }
  // Bed, rails, parcels and salt sacks.
  ctx.fillStyle = '#8a5c33'; roundRect(ctx, -44 * z, -27 * z, 88 * z, 54 * z, 8 * z); ctx.fill();
  ctx.fillStyle = '#a87347'; roundRect(ctx, -40 * z, -23 * z, 80 * z, 46 * z, 6 * z); ctx.fill();
  ctx.fillStyle = '#e8dcc2'; roundRect(ctx, -38 * z, -19 * z, 26 * z, 17 * z, 5 * z); ctx.fill();
  ctx.fillStyle = '#c9b18a'; roundRect(ctx, -38 * z, 2 * z, 26 * z, 17 * z, 5 * z); ctx.fill();
  ctx.fillStyle = '#b5533c'; roundRect(ctx, -8 * z, 6 * z, 20 * z, 15 * z, 3 * z); ctx.fill();
  // Mast and the big cream sail with its red road-stripe.
  ctx.strokeStyle = '#5c4028'; ctx.lineWidth = 5 * z; ctx.beginPath(); ctx.moveTo(8 * z, 0); ctx.lineTo(8 * z, -104 * z); ctx.stroke();
  const billow = Math.sin(elapsed * 2.2) * 6 * z;
  ctx.fillStyle = '#f6ecd4';
  ctx.beginPath(); ctx.moveTo(10 * z, -102 * z);
  ctx.quadraticCurveTo((-38 * z) + billow, -64 * z, -34 * z, -16 * z);
  ctx.lineTo(10 * z, -16 * z); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 2 * z; ctx.stroke();
  ctx.fillStyle = '#c23b2e';
  ctx.beginPath(); ctx.moveTo(10 * z, -78 * z); ctx.quadraticCurveTo((-26 * z) + billow, -60 * z, -30 * z, -44 * z);
  ctx.lineTo(10 * z, -52 * z); ctx.closePath(); ctx.fill();
  // Pennant.
  ctx.fillStyle = '#2e6e6a';
  ctx.beginPath(); ctx.moveTo(8 * z, -104 * z); ctx.lineTo((8 + 30 + Math.sin(elapsed * 6) * 4) * z, -98 * z); ctx.lineTo(8 * z, -92 * z); ctx.fill();
  ctx.restore();
  if (driven) drawPerson(ctx, { moving: false }, x + Math.cos(cart.angle) * 24 * z, y + Math.sin(cart.angle) * 24 * z - 6 * z, z * 0.92, '#c23b2e', 0, cart.angle, true);
}

export function drawSkiff(ctx, skiff, x, y, z, elapsed, driven) {
  ctx.save(); ctx.translate(x, y + Math.sin(elapsed * 1.8) * 2.4 * z); ctx.rotate(skiff.angle);
  ctx.fillStyle = 'rgba(16,60,74,.30)'; ctx.beginPath(); ctx.ellipse(0, 12 * z, 54 * z, 16 * z, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a4a2c';
  ctx.beginPath(); ctx.moveTo(-48 * z, -16 * z); ctx.quadraticCurveTo(30 * z, -24 * z, 58 * z, 0);
  ctx.quadraticCurveTo(30 * z, 24 * z, -48 * z, 16 * z); ctx.quadraticCurveTo(-58 * z, 0, -48 * z, -16 * z); ctx.fill();
  ctx.fillStyle = '#a87347';
  ctx.beginPath(); ctx.moveTo(-42 * z, -11 * z); ctx.quadraticCurveTo(28 * z, -17 * z, 50 * z, 0);
  ctx.quadraticCurveTo(28 * z, 17 * z, -42 * z, 11 * z); ctx.quadraticCurveTo(-50 * z, 0, -42 * z, -11 * z); ctx.fill();
  ctx.fillStyle = '#5c4028'; ctx.fillRect(-16 * z, -14 * z, 9 * z, 28 * z); ctx.fillRect(18 * z, -13 * z, 9 * z, 26 * z);
  ctx.strokeStyle = '#5c4028'; ctx.lineWidth = 4.4 * z; ctx.beginPath(); ctx.moveTo(2 * z, 0); ctx.lineTo(2 * z, -86 * z); ctx.stroke();
  const billow = Math.sin(elapsed * 2.6 + 1) * 5 * z;
  ctx.fillStyle = '#eef4f2';
  ctx.beginPath(); ctx.moveTo(4 * z, -84 * z); ctx.quadraticCurveTo((-34 * z) + billow, -50 * z, -28 * z, -12 * z);
  ctx.lineTo(4 * z, -12 * z); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e6e6a';
  ctx.beginPath(); ctx.moveTo(4 * z, -64 * z); ctx.quadraticCurveTo((-22 * z) + billow, -48 * z, -25 * z, -36 * z);
  ctx.lineTo(4 * z, -42 * z); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (driven) drawPerson(ctx, { moving: false }, x - Math.cos(skiff.angle) * 18 * z, y - Math.sin(skiff.angle) * 18 * z - 8 * z, z * 0.92, '#c23b2e', 0, skiff.angle, true);
}

function drawProp(ctx, p, x, y, z, elapsed, dark, shadowDx, state) {
  const s = (p.s || 1) * z;
  ctx.lineCap = 'round';
  switch (p.kind) {
    case 'pine': {
      shadow(ctx, x, y, 26 * (p.s || 1), z, shadowDx);
      ctx.fillStyle = '#5c4028'; ctx.fillRect(x - 4 * s, y - 26 * s, 8 * s, 26 * s);
      const greens = ['#2e5e3e', '#38704a', '#44855a'];
      for (let i = 0; i < 3; i++) {
        const w = (44 - i * 11) * s, base = y - (18 + i * 30) * s, tip = base - 46 * s;
        ctx.fillStyle = greens[i];
        ctx.beginPath(); ctx.moveTo(x - w, base); ctx.lineTo(x, tip); ctx.lineTo(x + w, base);
        ctx.quadraticCurveTo(x, base - 10 * s, x - w, base); ctx.fill();
      }
      if (p.y < 820) { ctx.fillStyle = 'rgba(245,248,250,.9)'; ctx.beginPath(); ctx.moveTo(x - 11 * s, y - 116 * s); ctx.lineTo(x, y - 140 * s); ctx.lineTo(x + 11 * s, y - 116 * s); ctx.fill(); }
      break;
    }
    case 'tree': {
      shadow(ctx, x, y, 34 * (p.s || 1), z, shadowDx);
      ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 9 * s;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4 * s, y - 34 * s, x - 2 * s, y - 58 * s); ctx.stroke();
      const blobs = [[0, -86, 40], [-30, -66, 30], [30, -68, 31], [-12, -104, 30], [16, -102, 28]];
      const greens = ['#4a8c46', '#57a050', '#68b45c', '#57a050', '#7cc46a'];
      blobs.forEach(([dx, dy, r], i) => { ctx.fillStyle = greens[i]; ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill(); });
      ctx.fillStyle = '#d84a3a';
      for (let i = 0; i < 6; i++) { const a = p.seed * 9 + i * 1.13; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 34 * s, y - 84 * s + Math.sin(a) * 26 * s, 3.6 * s, 0, 7); ctx.fill(); }
      break;
    }
    case 'palm': {
      shadow(ctx, x, y, 26 * (p.s || 1), z, shadowDx);
      ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 8 * s;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14 * s, y - 52 * s, x + 30 * s, y - 88 * s); ctx.stroke();
      ctx.strokeStyle = '#3f9455'; ctx.lineWidth = 6 * s;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + p.seed;
        ctx.beginPath(); ctx.moveTo(x + 30 * s, y - 88 * s);
        ctx.quadraticCurveTo(x + (30 + Math.cos(a) * 34) * s, y + (-88 + Math.sin(a) * 16 - 14) * s,
          x + (30 + Math.cos(a) * 56) * s, y + (-88 + Math.sin(a) * 30 + 16) * s); ctx.stroke();
      }
      ctx.fillStyle = '#c98a3a'; ctx.beginPath(); ctx.arc(x + 24 * s, y - 80 * s, 6 * s, 0, 7); ctx.arc(x + 36 * s, y - 79 * s, 6 * s, 0, 7); ctx.fill();
      break;
    }
    case 'cactus': {
      shadow(ctx, x, y, 16 * (p.s || 1), z, shadowDx);
      ctx.fillStyle = '#3f7d4e';
      roundRect(ctx, x - 9 * s, y - 64 * s, 18 * s, 64 * s, 9 * s); ctx.fill();
      roundRect(ctx, x - 26 * s, y - 46 * s, 12 * s, 26 * s, 6 * s); ctx.fill();
      roundRect(ctx, x + 14 * s, y - 54 * s, 12 * s, 30 * s, 6 * s); ctx.fill();
      ctx.fillStyle = '#e86a8a'; ctx.beginPath(); ctx.arc(x, y - 66 * s, 5 * s, 0, 7); ctx.fill();
      break;
    }
    case 'rock': {
      shadow(ctx, x, y, 30 * (p.s || 1), z, shadowDx);
      ctx.fillStyle = p.y < 1100 ? '#9a8a7c' : '#a08b74';
      ctx.beginPath();
      ctx.moveTo(x - 34 * s, y); ctx.lineTo(x - 20 * s, y - 34 * s); ctx.lineTo(x + 4 * s, y - 48 * s);
      ctx.lineTo(x + 30 * s, y - 26 * s); ctx.lineTo(x + 36 * s, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.beginPath(); ctx.moveTo(x - 20 * s, y - 34 * s); ctx.lineTo(x + 4 * s, y - 48 * s); ctx.lineTo(x + 12 * s, y - 18 * s); ctx.lineTo(x - 8 * s, y - 14 * s); ctx.fill();
      break;
    }
    case 'crystal': {
      shadow(ctx, x, y, 18 * (p.s || 1), z, shadowDx);
      for (const [dx, h, tilt] of [[-12, 34, -0.3], [0, 52, 0.05], [13, 28, 0.35]]) {
        ctx.save(); ctx.translate(x + dx * s, y); ctx.rotate(tilt);
        ctx.fillStyle = 'rgba(190,232,238,.92)';
        ctx.beginPath(); ctx.moveTo(-8 * s, 0); ctx.lineTo(0, -h * s); ctx.lineTo(8 * s, 0); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        ctx.beginPath(); ctx.moveTo(0, -h * s); ctx.lineTo(8 * s, 0); ctx.lineTo(0, 0); ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'reeds': {
      ctx.strokeStyle = '#4a8c5a'; ctx.lineWidth = 3 * s;
      for (let i = -2; i <= 2; i++) {
        const sway = Math.sin(elapsed * 1.6 + p.seed * 8 + i) * 4 * s;
        ctx.beginPath(); ctx.moveTo(x + i * 7 * s, y); ctx.quadraticCurveTo(x + i * 7 * s + sway, y - 30 * s, x + i * 9 * s + sway * 1.6, y - 52 * s); ctx.stroke();
      }
      ctx.fillStyle = '#8a5c33'; ctx.beginPath(); ctx.ellipse(x, y - 48 * s, 4 * s, 9 * s, 0.2, 0, 7); ctx.fill();
      break;
    }
    case 'crate': {
      shadow(ctx, x, y, 18 * (p.s || 1), z, shadowDx);
      ctx.fillStyle = '#a87347'; roundRect(ctx, x - 16 * s, y - 30 * s, 32 * s, 30 * s, 3 * s); ctx.fill();
      ctx.strokeStyle = '#7a4f2a'; ctx.lineWidth = 3 * s; ctx.strokeRect(x - 16 * s, y - 30 * s, 32 * s, 30 * s);
      ctx.beginPath(); ctx.moveTo(x - 16 * s, y - 30 * s); ctx.lineTo(x + 16 * s, y); ctx.moveTo(x + 16 * s, y - 30 * s); ctx.lineTo(x - 16 * s, y); ctx.stroke();
      break;
    }
    case 'lamp': {
      ctx.strokeStyle = '#3a4149'; ctx.lineWidth = 4.4 * z;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 62 * z); ctx.stroke();
      ctx.fillStyle = dark > 0.1 ? '#ffd98a' : '#e8e2cc';
      roundRect(ctx, x - 8 * z, y - 78 * z, 16 * z, 19 * z, 4 * z); ctx.fill();
      ctx.strokeStyle = '#3a4149'; ctx.lineWidth = 2.4 * z; ctx.stroke();
      break;
    }
    case 'house': {
      shadow(ctx, x, y + 8 * z, 62 * (p.s || 1), z, shadowDx);
      const w = 104 * s, h = 74 * s;
      ctx.fillStyle = '#f2e3c8'; roundRect(ctx, x - w / 2, y - h, w, h, 5 * s); ctx.fill();
      ctx.fillStyle = 'rgba(160,120,80,.35)'; ctx.fillRect(x - w / 2, y - 14 * s, w, 14 * s);
      // Roof with ridge shading and chimney smoke.
      ctx.fillStyle = p.roof;
      ctx.beginPath(); ctx.moveTo(x - w / 2 - 13 * s, y - h + 4 * s); ctx.lineTo(x, y - h - 52 * s); ctx.lineTo(x + w / 2 + 13 * s, y - h + 4 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      ctx.beginPath(); ctx.moveTo(x, y - h - 52 * s); ctx.lineTo(x + w / 2 + 13 * s, y - h + 4 * s); ctx.lineTo(x, y - h + 4 * s); ctx.fill();
      ctx.fillStyle = '#8a7a6a'; ctx.fillRect(x + w * 0.24, y - h - 44 * s, 15 * s, 30 * s);
      for (let i = 0; i < 3; i++) {
        const t = (elapsed * 0.24 + p.seed + i / 3) % 1;
        ctx.fillStyle = `rgba(245,245,245,${0.5 * (1 - t)})`;
        ctx.beginPath(); ctx.arc(x + w * 0.24 + 8 * s + t * 26 * s, y - h - 50 * s - t * 44 * s, (7 + t * 13) * s, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#6b4a2e'; roundRect(ctx, x - 12 * s, y - 44 * s, 24 * s, 44 * s, 9 * s); ctx.fill();
      ctx.fillStyle = '#ffcf4d'; ctx.beginPath(); ctx.arc(x + 7 * s, y - 22 * s, 2.6 * s, 0, 7); ctx.fill();
      for (const dx of [-34, 34]) {
        ctx.fillStyle = dark > 0.12 ? '#ffd98a' : '#9fd4e0';
        roundRect(ctx, x + (dx - 10) * s, y - 56 * s, 20 * s, 22 * s, 3 * s); ctx.fill();
        ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 2.6 * s; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + dx * s, y - 56 * s); ctx.lineTo(x + dx * s, y - 34 * s); ctx.stroke();
      }
      break;
    }
    case 'mill': {
      shadow(ctx, x, y + 8 * z, 58, z, shadowDx);
      ctx.fillStyle = '#e8d8b8';
      ctx.beginPath(); ctx.moveTo(x - 46 * z, y); ctx.lineTo(x - 30 * z, y - 150 * z); ctx.lineTo(x + 30 * z, y - 150 * z); ctx.lineTo(x + 46 * z, y); ctx.fill();
      ctx.fillStyle = 'rgba(160,120,80,.4)'; ctx.fillRect(x - 40 * z, y - 46 * z, 80 * z, 10 * z);
      ctx.fillStyle = '#7a4a5e';
      ctx.beginPath(); ctx.moveTo(x - 40 * z, y - 148 * z); ctx.lineTo(x, y - 196 * z); ctx.lineTo(x + 40 * z, y - 148 * z); ctx.fill();
      ctx.fillStyle = '#6b4a2e'; roundRect(ctx, x - 13 * z, y - 48 * z, 26 * z, 48 * z, 10 * z); ctx.fill();
      ctx.fillStyle = dark > 0.12 ? '#ffd98a' : '#9fd4e0'; roundRect(ctx, x - 10 * z, y - 118 * z, 20 * z, 24 * z, 4 * z); ctx.fill();
      // Turning sails.
      ctx.save(); ctx.translate(x, y - 162 * z); ctx.rotate(elapsed * 0.55);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#f6ecd4';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(13 * z, -18 * z); ctx.lineTo(15 * z, -104 * z); ctx.lineTo(0, -112 * z); ctx.fill();
        ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -112 * z); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#5c4028'; ctx.beginPath(); ctx.arc(x, y - 162 * z, 9 * z, 0, 7); ctx.fill();
      break;
    }
    case 'lighthouse': {
      shadow(ctx, x, y + 8 * z, 52, z, shadowDx);
      // Rotating beam at dusk.
      if (dark > 0.1) {
        const a = elapsed * 0.5;
        const grad = ctx.createRadialGradient(x, y - 218 * z, 4, x, y - 218 * z, 430 * z);
        grad.addColorStop(0, `rgba(255,230,160,${0.4 * dark})`); grad.addColorStop(1, 'rgba(255,230,160,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.moveTo(x, y - 218 * z);
        ctx.arc(x, y - 218 * z, 430 * z, a - 0.16, a + 0.16); ctx.closePath(); ctx.fill();
      }
      for (let i = 0; i < 5; i++) {
        const w0 = 44 - i * 4.4, y0 = y - i * 40 * z;
        ctx.fillStyle = i % 2 ? '#c23b2e' : '#f6f0e0';
        ctx.beginPath(); ctx.moveTo(x - w0 * z, y0); ctx.lineTo(x - (w0 - 4.4) * z, y0 - 40 * z);
        ctx.lineTo(x + (w0 - 4.4) * z, y0 - 40 * z); ctx.lineTo(x + w0 * z, y0); ctx.fill();
      }
      ctx.fillStyle = '#3a4149'; ctx.fillRect(x - 34 * z, y - 208 * z, 68 * z, 10 * z);
      ctx.fillStyle = dark > 0.08 ? '#ffe9a8' : '#bfe3ea'; roundRect(ctx, x - 19 * z, y - 238 * z, 38 * z, 32 * z, 4 * z); ctx.fill();
      ctx.strokeStyle = '#3a4149'; ctx.lineWidth = 3 * z; ctx.stroke();
      ctx.fillStyle = '#c23b2e';
      ctx.beginPath(); ctx.moveTo(x - 27 * z, y - 238 * z); ctx.lineTo(x, y - 272 * z); ctx.lineTo(x + 27 * z, y - 238 * z); ctx.fill();
      ctx.fillStyle = '#6b4a2e'; roundRect(ctx, x - 12 * z, y - 42 * z, 24 * z, 42 * z, 9 * z); ctx.fill();
      break;
    }
    case 'fountain': {
      shadow(ctx, x, y + 6 * z, 52, z, shadowDx);
      ctx.fillStyle = '#b8a888'; ctx.beginPath(); ctx.ellipse(x, y, 54 * z, 30 * z, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#5fb2c4'; ctx.beginPath(); ctx.ellipse(x, y - 4 * z, 45 * z, 24 * z, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#cbbd9c'; ctx.fillRect(x - 6 * z, y - 52 * z, 12 * z, 50 * z);
      ctx.beginPath(); ctx.ellipse(x, y - 54 * z, 20 * z, 9 * z, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(200,240,248,.85)'; ctx.lineWidth = 2.6 * z;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(x, y - 66 * z);
        ctx.quadraticCurveTo(x + i * 16 * z, y - 88 * z, x + i * 21 * z, y - 14 * z); ctx.stroke();
      }
      break;
    }
    case 'bell': {
      const lit = state.bellsLit.has(p.id);
      shadow(ctx, x, y, 30, z, shadowDx);
      ctx.strokeStyle = '#5c4028'; ctx.lineWidth = 8 * z;
      ctx.beginPath(); ctx.moveTo(x - 30 * z, y); ctx.lineTo(x - 26 * z, y - 96 * z); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 30 * z, y); ctx.lineTo(x + 26 * z, y - 96 * z); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 38 * z, y - 96 * z); ctx.lineTo(x + 38 * z, y - 96 * z); ctx.stroke();
      ctx.fillStyle = '#7a4a5e';
      ctx.beginPath(); ctx.moveTo(x - 44 * z, y - 96 * z); ctx.lineTo(x, y - 128 * z); ctx.lineTo(x + 44 * z, y - 96 * z); ctx.fill();
      const sway = lit ? Math.sin(elapsed * 2.2 + p.seed * 7) * 0.10 : Math.sin(elapsed * 0.9 + p.seed * 7) * 0.03;
      ctx.save(); ctx.translate(x, y - 96 * z); ctx.rotate(sway);
      ctx.fillStyle = lit ? '#f6c945' : '#a89878';
      ctx.beginPath(); ctx.moveTo(-7 * z, 0); ctx.quadraticCurveTo(-20 * z, 26 * z, -24 * z, 48 * z);
      ctx.lineTo(24 * z, 48 * z); ctx.quadraticCurveTo(20 * z, 26 * z, 7 * z, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(-13 * z, 12 * z, 6 * z, 30 * z);
      ctx.fillStyle = '#6b4a2e'; ctx.beginPath(); ctx.arc(0, 54 * z, 6 * z, 0, 7); ctx.fill();
      ctx.restore();
      if (lit) {
        ctx.strokeStyle = `rgba(255,207,77,${0.35 + 0.3 * Math.sin(elapsed * 3 + p.seed * 9)})`;
        ctx.lineWidth = 3 * z;
        ctx.beginPath(); ctx.arc(x, y - 62 * z, (40 + Math.sin(elapsed * 3 + p.seed * 9) * 7) * z, 0, 7); ctx.stroke();
      }
      break;
    }
    case 'pillar': {
      shadow(ctx, x, y, 24 * (p.s || 1), z, shadowDx);
      if (p.broken) {
        ctx.fillStyle = '#d8c8a8'; roundRect(ctx, x - 34 * s, y - 20 * s, 68 * s, 20 * s, 8 * s); ctx.fill();
        ctx.strokeStyle = 'rgba(130,110,80,.6)'; ctx.lineWidth = 3 * s;
        for (const dx of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y - 20 * s); ctx.lineTo(x + dx * s, y); ctx.stroke(); }
      } else {
        ctx.fillStyle = '#e2d4b2'; ctx.fillRect(x - 15 * s, y - 104 * s, 30 * s, 104 * s);
        ctx.fillStyle = 'rgba(150,128,92,.45)'; ctx.fillRect(x + 4 * s, y - 104 * s, 11 * s, 104 * s);
        ctx.fillStyle = '#cbbd9c'; ctx.fillRect(x - 21 * s, y - 116 * s, 42 * s, 13 * s); ctx.fillRect(x - 21 * s, y - 12 * s, 42 * s, 12 * s);
        ctx.strokeStyle = 'rgba(130,110,80,.5)'; ctx.lineWidth = 2.4 * s;
        for (const dx of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y - 100 * s); ctx.lineTo(x + dx * s, y - 14 * s); ctx.stroke(); }
      }
      break;
    }
    case 'dock': {
      ctx.fillStyle = '#8a6a44';
      for (let i = 0; i < 7; i++) ctx.fillRect(x + i * 30 * z, y - 26 * z, 26 * z, 52 * z);
      ctx.strokeStyle = '#5c4028'; ctx.lineWidth = 3 * z;
      for (let i = 0; i < 7; i++) ctx.strokeRect(x + i * 30 * z, y - 26 * z, 26 * z, 52 * z);
      ctx.fillStyle = '#5c4028';
      for (const dx of [10, 100, 190]) { ctx.beginPath(); ctx.arc(x + dx * z, y + 34 * z, 7 * z, 0, 7); ctx.fill(); }
      break;
    }
    default: break;
  }
}
