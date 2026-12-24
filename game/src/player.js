// The courier and her two vehicles: a canvas sail-cart for the roads and flats,
// and Old Fen's skiff for Mirror Lake. Each handles differently on purpose.
import { START } from './data.js';
import { clamp, dist, angleLerp } from './random.js';
import { isWater, roadDist, resolveCollisions } from './world.js';
import { sfx } from './audio.js';

export function newPlayer() {
  return {
    x: START.x, y: START.y, vx: 0, vy: 0, angle: -0.5, walkPhase: 0, moving: false,
    stamina: 1, mode: 'foot', stepTimer: 0, splashTimer: 0,
    cart: { x: 1640, y: 2070, angle: -0.35, vx: 0, vy: 0 },
    skiff: { x: 3260, y: 1380, angle: -0.7, vx: 0, vy: 0 },
  };
}

export function nearVehicle(player) {
  if (player.mode !== 'foot') return player.mode;
  if (dist(player.x, player.y, player.cart.x, player.cart.y) < 95) return 'cart';
  if (dist(player.x, player.y, player.skiff.x, player.skiff.y) < 120) return 'skiff';
  return null;
}

export function toggleVehicle(player) {
  if (player.mode === 'cart') {
    player.mode = 'foot';
    player.x = player.cart.x + Math.cos(player.cart.angle + 1.57) * 56;
    player.y = player.cart.y + Math.sin(player.cart.angle + 1.57) * 56;
    player.vx = player.vy = 0; sfx.board(); return 'You hop down from the sail-cart.';
  }
  if (player.mode === 'skiff') {
    // Step ashore at the nearest dry point within reach.
    for (let r = 40; r < 340; r += 24) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, x = player.skiff.x + Math.cos(a) * r, y = player.skiff.y + Math.sin(a) * r;
      if (!isWater(x, y)) {
        player.mode = 'foot'; player.x = x; player.y = y; player.vx = player.vy = 0;
        sfx.splash(); return 'You beach the skiff and step ashore.';
      }
    }
    return 'Too far from shore to step off.';
  }
  const near = nearVehicle(player);
  if (near === 'cart') { player.mode = 'cart'; player.x = player.cart.x; player.y = player.cart.y; sfx.board(); return 'Sail up! WASD to drive the cart, E to hop down.'; }
  if (near === 'skiff') { player.mode = 'skiff'; player.x = player.skiff.x; player.y = player.skiff.y; sfx.splash(); return 'Aboard the skiff. WASD to sail, E near shore to land.'; }
  return null;
}

export function updatePlayer(world, player, input, dt, particles) {
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const mag = Math.hypot(ax, ay) || 1;
  player.moving = ax !== 0 || ay !== 0;

  if (player.mode === 'foot') {
    const sprint = input.sprint && player.stamina > 0.02 && player.moving;
    player.stamina = clamp(player.stamina + (sprint ? -dt / 4.5 : dt / 6), 0, 1);
    const onRoad = roadDist(player.x, player.y) < 30;
    const speed = (sprint ? 335 : 205) * (onRoad ? 1.12 : 1);
    const tx = (ax / mag) * (player.moving ? speed : 0), ty = (ay / mag) * (player.moving ? speed : 0);
    player.vx += (tx - player.vx) * Math.min(1, dt * 10);
    player.vy += (ty - player.vy) * Math.min(1, dt * 10);
    if (player.moving) {
      player.angle = angleLerp(player.angle, Math.atan2(ay, ax), Math.min(1, dt * 14));
      player.walkPhase += dt * (sprint ? 13 : 9.5);
      player.stepTimer -= dt;
      if (player.stepTimer <= 0) { player.stepTimer = sprint ? 0.26 : 0.36; sfx.step(sprint); }
      if (sprint && particles) particles.push({ x: player.x, y: player.y + 14, vx: -player.vx * 0.15, vy: -14, life: 0.5, size: 5, color: 'rgba(230,214,178,' });
    }
    const nx = player.x + player.vx * dt, ny = player.y + player.vy * dt;
    if (!isWater(nx, player.y)) player.x = nx;
    if (!isWater(player.x, ny)) player.y = ny;
    resolveCollisions(world, player, 17);
  } else {
    const v = player.mode === 'cart' ? player.cart : player.skiff;
    const isCart = player.mode === 'cart';
    const accel = isCart ? 520 : 380;
    const maxSpeed = isCart ? (roadDist(v.x, v.y) < 34 ? 620 : 470) : 430;
    if (player.moving) {
      v.vx += (ax / mag) * accel * dt;
      v.vy += (ay / mag) * accel * dt;
      v.angle = angleLerp(v.angle, Math.atan2(v.vy, v.vx), Math.min(1, dt * 5));
    }
    const drag = Math.pow(isCart ? 0.55 : 0.72, dt);
    v.vx *= drag; v.vy *= drag;
    const sp = Math.hypot(v.vx, v.vy);
    if (sp > maxSpeed) { v.vx *= maxSpeed / sp; v.vy *= maxSpeed / sp; }
    const nx = v.x + v.vx * dt, ny = v.y + v.vy * dt;
    // The cart stays dry; the skiff stays wet. Each slides along its boundary.
    const blocked = (x, y) => (isCart ? isWater(x, y) : !isWater(x, y));
    if (!blocked(nx, v.y)) v.x = nx; else v.vx *= 0.4;
    if (!blocked(v.x, ny)) v.y = ny; else v.vy *= 0.4;
    if (isCart) resolveCollisions(world, v, 30);
    v.x = clamp(v.x, 50, 4750); v.y = clamp(v.y, 50, 3550);
    player.x = v.x; player.y = v.y; player.angle = v.angle;
    player.speed = sp;
    if (particles && sp > 130) {
      const back = v.angle + Math.PI;
      particles.push({
        x: v.x + Math.cos(back) * 34, y: v.y + Math.sin(back) * 34 + 10,
        vx: Math.cos(back) * sp * 0.22 + (Math.random() - 0.5) * 30, vy: -26 - Math.random() * 26,
        life: isCart ? 0.8 : 1.1, size: isCart ? 9 : 7,
        color: isCart ? 'rgba(238,222,188,' : 'rgba(220,244,248,',
      });
    }
    if (!isCart && sp > 90) {
      player.splashTimer -= dt;
      if (player.splashTimer <= 0) { player.splashTimer = 0.9; sfx.splash(); }
    }
  }
  if (player.mode === 'foot') player.speed = Math.hypot(player.vx, player.vy);
}
