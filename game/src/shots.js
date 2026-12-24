// Deterministic screenshot scenes (?shot=1..4): real game state, staged at the four
// moments that show the whole promise — town errand, vale map, sail-cart run, dusk lighthouse.
export function stageShot(name, state, player) {
  state.elapsed = 187;
  state.coins = 9;
  state.score = 145;
  state.banner = null;
  state.dialogue = null;
  for (const npc of state.npcs) { npc.tx = npc.x; npc.ty = npc.y; npc.wait = 99; }

  if (name === '2') {
    // The full vale map mid-journey: two bells lit, route running east to Reed Dock.
    state.questIndex = 4;
    state.bellsLit = new Set(['bell-town', 'bell-bridge']);
    player.x = 2330; player.y = 1560; player.angle = 0.1; player.mode = 'foot';
    return { screen: 'map', tod: 0.50, cam: { x: player.x, y: player.y, zoom: 0.9 } };
  }
  if (name === '3') {
    // Golden-hour sail-cart run toward the Sunken Forum, canvas full, dust flying.
    state.questIndex = 7;
    state.bellsLit = new Set(['bell-town', 'bell-bridge', 'bell-dock', 'bell-oasis']);
    state.score = 260; state.coins = 17;
    player.mode = 'cart';
    player.cart.x = 2050; player.cart.y = 3005; player.cart.angle = -0.08;
    player.cart.vx = 520; player.cart.vy = -40;
    player.x = player.cart.x; player.y = player.cart.y; player.angle = -0.08; player.speed = 522;
    return { screen: 'play', tod: 0.745, cam: { x: 2240, y: 2965, zoom: 1.0 } };
  }
  if (name === '4') {
    // Dusk at Gullspire: skiff beached, lamp lit, keeper waiting, bells glowing behind.
    state.questIndex = 5;
    state.bellsLit = new Set(['bell-town', 'bell-mill', 'bell-bridge', 'bell-dock']);
    state.score = 210; state.coins = 13;
    player.mode = 'foot';
    player.x = 4285; player.y = 885; player.angle = -1.15; player.moving = true; player.walkPhase = 2.2; player.speed = 185;
    player.skiff.x = 4020; player.skiff.y = 1010; player.skiff.angle = -0.55;
    state.elapsed = 193.7;
    return { screen: 'play', tod: 0.838, cam: { x: 4080, y: 745, zoom: 0.95 } };
  }
  // Shot 1 (cover): morning in Brinewick plaza, errand in hand, sail-cart waiting.
  state.questIndex = 2;
  state.bellsLit = new Set(['bell-town']);
  player.mode = 'foot';
  player.x = 1505; player.y = 2085; player.angle = -0.65; player.moving = true; player.walkPhase = 1.4; player.speed = 205;
  player.cart.x = 1648; player.cart.y = 1985; player.cart.angle = -0.4;
  return { screen: 'play', tod: 0.425, cam: { x: 1545, y: 1995, zoom: 0.94 } };
}
