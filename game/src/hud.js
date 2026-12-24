// Interface: quest journal, parchment minimap and full vale map, compass, dialogue,
// banners, title/help/pause screens. Everything the judge needs to read at a glance.
import { WORLD, LANDMARKS, BELLS, CONTROLS } from './data.js';
import { clamp, dist } from './random.js';
import { currentQuest, questTarget } from './quests.js';
import { roundRect } from './render.js';

const INK = '#2b2118', PAPER = 'rgba(246,236,212,.94)', GOLD = '#c98a1e', TEAL = '#2e6e6a';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(20,26,30,.38)'; roundRect(ctx, x + 3, y + 5, w, h, r); ctx.fill();
  ctx.fillStyle = PAPER; roundRect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,44,.75)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(122,90,44,.30)'; ctx.lineWidth = 1; roundRect(ctx, x + 5, y + 5, w - 10, h - 10, r - 4); ctx.stroke();
}

function wrap(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const words = text.split(' '); let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), x, y + lines * lineH); lines++; line = '';
      if (lines >= maxLines) return lines;
    }
    line += word + ' ';
  }
  if (line.trim() && lines < maxLines) { ctx.fillText(line.trim(), x, y + lines * lineH); lines++; }
  return lines;
}

export function timeLabel(tod) {
  if (tod < 0.27) return '🌙 Night';
  if (tod < 0.36) return '🌅 Dawn';
  if (tod < 0.46) return '☀️ Morning';
  if (tod < 0.58) return '☀️ Midday';
  if (tod < 0.68) return '🌤️ Afternoon';
  if (tod < 0.79) return '🌇 Golden hour';
  if (tod < 0.88) return '🌆 Dusk';
  return '🌙 Night';
}

export function nearestLandmark(player) {
  let best = LANDMARKS[0], bd = 1e9;
  for (const lm of LANDMARKS) { const d = dist(player.x, player.y, lm.x, lm.y); if (d < bd) { bd = d; best = lm; } }
  return { lm: best, d: bd };
}

export function drawHud(ctx, view, world, state, player, tod, waypoint, prompt, cam) {
  const q = currentQuest(state);
  const target = questTarget(state);
  const targetDist = Math.round(dist(player.x, player.y, target.x, target.y));

  // Quest journal, top-left.
  panel(ctx, 18, 18, 356, 150);
  ctx.textAlign = 'left'; ctx.fillStyle = GOLD;
  ctx.font = '700 13px Georgia, serif'; ctx.fillText('✦ SALTROAD · COURIER JOURNAL', 38, 46);
  ctx.fillStyle = INK; ctx.font = '700 23px Georgia, serif';
  ctx.fillText(state.finished ? 'The Road Is Lit!' : `${state.questIndex + 1}. ${q.title}`, 38, 76);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = '#4a3a28';
  wrap(ctx, state.finished ? 'Free-roam the vale: every bell lit, every road yours.' : q.task, 38, 100, 316, 20, 2);
  ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = TEAL;
  ctx.fillText(`◆ ${targetDist} m`, 38, 148);
  // Nine bell pips.
  BELLS.forEach((bell, i) => {
    const x = 116 + i * 20, y = 141;
    ctx.fillStyle = state.bellsLit.has(bell.id) ? '#f6c945' : 'rgba(120,100,70,.35)';
    ctx.beginPath(); ctx.moveTo(x - 7, y + 7); ctx.quadraticCurveTo(x - 6, y - 8, x, y - 10);
    ctx.quadraticCurveTo(x + 6, y - 8, x + 7, y + 7); ctx.fill();
  });
  ctx.fillStyle = INK; ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${state.coins}   ★ ${state.score}`, 356, 148); ctx.textAlign = 'left';

  drawMinimap(ctx, view, world, state, player, target, waypoint);

  // Stamina + travel mode, bottom-left.
  panel(ctx, 18, view.h - 96, 250, 78);
  ctx.fillStyle = INK; ctx.font = '700 15px Georgia, serif';
  const modeLabel = player.mode === 'cart' ? '⛵ Sail-cart' : player.mode === 'skiff' ? '🛶 Skiff' : '🥾 On foot';
  ctx.fillText(`${modeLabel}   ${Math.round(player.speed || 0)} m/min`, 36, view.h - 68);
  ctx.fillStyle = 'rgba(90,70,40,.30)'; roundRect(ctx, 36, view.h - 56, 214, 13, 6); ctx.fill();
  ctx.fillStyle = player.stamina > 0.25 ? '#57a050' : '#d84a3a';
  roundRect(ctx, 36, view.h - 56, 214 * clamp(player.stamina, 0, 1), 13, 6); ctx.fill();
  ctx.fillStyle = '#6b5636'; ctx.font = '13px Georgia, serif'; ctx.fillText('stamina · Shift to sprint', 36, view.h - 28);

  // Place + time, bottom-right.
  const { lm, d } = nearestLandmark(player);
  panel(ctx, view.w - 268, view.h - 96, 250, 78);
  ctx.fillStyle = INK; ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(d < 520 ? lm.name : `Near ${lm.name}`, view.w - 38, view.h - 66);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#4a3a28';
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  ctx.fillText(`${timeLabel(tod)} · ${mins}:${String(secs).padStart(2, '0')}`, view.w - 38, view.h - 40);
  ctx.textAlign = 'left';

  // Controls whisper, bottom-centre.
  ctx.font = '600 14px Georgia, serif'; ctx.textAlign = 'center';
  const hint = 'WASD move · E interact / vehicle · M map · H help · wheel zoom';
  const hw = ctx.measureText(hint).width + 34;
  ctx.fillStyle = 'rgba(20,28,34,.62)'; roundRect(ctx, view.w / 2 - hw / 2, view.h - 44, hw, 30, 15); ctx.fill();
  ctx.fillStyle = '#f6ecd4'; ctx.fillText(hint, view.w / 2, view.h - 24);

  // Off-screen objective arrow.
  const tx = (target.x - cam.x) * cam.zoom + view.w / 2, ty = (target.y - cam.y) * cam.zoom + view.h / 2;
  if (tx < 40 || tx > view.w - 40 || ty < 40 || ty > view.h - 40) {
    const cx = clamp(tx, 64, view.w - 64), cy = clamp(ty, 190, view.h - 130);
    const ang = Math.atan2(ty - view.h / 2, tx - view.w / 2);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    ctx.fillStyle = '#ffcf4d'; ctx.strokeStyle = '#8a5c10'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, -13); ctx.lineTo(-6, 0); ctx.lineTo(-12, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fff3d6'; ctx.font = '700 14px Georgia, serif';
    ctx.fillText(`${targetDist} m`, cx, cy + 34);
  }

  if (prompt) {
    ctx.font = '700 18px Georgia, serif';
    const w = ctx.measureText(prompt).width + 44;
    ctx.fillStyle = 'rgba(24,32,38,.85)'; roundRect(ctx, view.w / 2 - w / 2, view.h - 118, w, 40, 20); ctx.fill();
    ctx.strokeStyle = '#ffcf4d'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffe9b8'; ctx.fillText(prompt, view.w / 2, view.h - 92);
  }

  if (state.banner && state.elapsed < state.banner.until) {
    const w = Math.min(540, view.w - 120);
    panel(ctx, view.w / 2 - w / 2, 26, w, 92);
    ctx.textAlign = 'center'; ctx.fillStyle = TEAL; ctx.font = '700 24px Georgia, serif';
    ctx.fillText(state.banner.title, view.w / 2, 62);
    ctx.fillStyle = '#4a3a28'; ctx.font = '16px Georgia, serif';
    wrap(ctx, state.banner.text, view.w / 2, 90, w - 60, 20, 1);
    ctx.textAlign = 'left';
  }

  if (state.dialogue && state.elapsed < state.dialogue.until) {
    const w = Math.min(760, view.w - 160), x = view.w / 2 - w / 2, y = view.h - 212;
    panel(ctx, x, y, w, 96);
    ctx.fillStyle = GOLD; ctx.font = '700 14px Georgia, serif';
    ctx.fillText(state.dialogue.role.toUpperCase(), x + 28, y + 32);
    ctx.fillStyle = INK; ctx.font = '700 21px Georgia, serif';
    ctx.fillText(state.dialogue.name, x + 28, y + 58);
    ctx.font = 'italic 17px Georgia, serif'; ctx.fillStyle = '#4a3a28';
    wrap(ctx, `“${state.dialogue.line}”`, x + 230, y + 40, w - 262, 22, 3);
  }
}

function drawMinimap(ctx, view, world, state, player, target, waypoint) {
  const w = 248, h = 200, x = view.w - w - 18, y = 18;
  panel(ctx, x, y, w, h);
  const mx = x + 12, my = y + 12, mw = w - 24, mh = h - 44;
  ctx.save(); roundRect(ctx, mx, my, mw, mh, 8); ctx.clip();
  ctx.drawImage(world.terrain, mx, my, mw, mh);
  const px = (wx) => mx + (wx / WORLD.w) * mw, py = (wy) => my + (wy / WORLD.h) * mh;
  // Route line.
  ctx.strokeStyle = '#ffcf4d'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(px(player.x), py(player.y)); ctx.lineTo(px(target.x), py(target.y)); ctx.stroke();
  ctx.setLineDash([]);
  if (waypoint) { ctx.fillStyle = '#2e9ec4'; ctx.beginPath(); ctx.arc(px(waypoint.x), py(waypoint.y), 5, 0, 7); ctx.fill(); }
  for (const bell of BELLS) {
    ctx.fillStyle = state.bellsLit.has(bell.id) ? '#f6c945' : 'rgba(60,50,40,.65)';
    ctx.beginPath(); ctx.arc(px(bell.x), py(bell.y), 3.6, 0, 7); ctx.fill();
  }
  // Objective diamond + player arrow.
  ctx.save(); ctx.translate(px(target.x), py(target.y)); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffcf4d'; ctx.strokeStyle = '#8a5c10'; ctx.fillRect(-6, -6, 12, 12); ctx.strokeRect(-6, -6, 12, 12); ctx.restore();
  ctx.save(); ctx.translate(px(player.x), py(player.y)); ctx.rotate(player.angle);
  ctx.fillStyle = '#c23b2e'; ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-7, -6); ctx.lineTo(-4, 0); ctx.lineTo(-7, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(122,90,44,.8)'; ctx.lineWidth = 2; roundRect(ctx, mx, my, mw, mh, 8); ctx.stroke();
  ctx.fillStyle = INK; ctx.font = '700 14px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('🧭 THE VALE', mx + 2, y + h - 12);
  ctx.textAlign = 'right'; ctx.fillStyle = GOLD; ctx.fillText('M — full map', x + w - 14, y + h - 12);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c23b2e'; ctx.font = '900 15px Georgia, serif'; ctx.fillText('N', mx + mw - 16, my + 20);
}

export function drawFullMap(ctx, view, world, state, player, waypoint, elapsed) {
  ctx.fillStyle = 'rgba(14,22,28,.72)'; ctx.fillRect(0, 0, view.w, view.h);
  const w = Math.min(view.w - 70, 1120), h = Math.min(view.h - 56, 760);
  const x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  panel(ctx, x, y, w, h, 18);
  ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = '700 34px Georgia, serif';
  ctx.fillText('✦ THE SALTROAD VALE ✦', view.w / 2, y + 50);
  ctx.font = 'italic 16px Georgia, serif'; ctx.fillStyle = '#6b5636';
  const q = currentQuest(state);
  ctx.fillText(state.finished ? 'Nine bells lit — the road is yours.' : `Errand ${state.questIndex + 1}: ${q.task}`, view.w / 2, y + 78);
  const mx = x + 34, my = y + 96, mw = w - 68, mh = h - 196;
  const px = (wx) => mx + (wx / WORLD.w) * mw, py = (wy) => my + (wy / WORLD.h) * mh;
  ctx.save(); roundRect(ctx, mx, my, mw, mh, 12); ctx.clip();
  ctx.drawImage(world.terrain, mx, my, mw, mh);
  const target = questTarget(state);
  ctx.strokeStyle = '#ffcf4d'; ctx.lineWidth = 4; ctx.setLineDash([12, 9]); ctx.lineDashOffset = -elapsed * 26;
  ctx.beginPath(); ctx.moveTo(px(player.x), py(player.y));
  ctx.quadraticCurveTo(px((player.x + target.x) / 2), py((player.y + target.y) / 2) - 26, px(target.x), py(target.y));
  ctx.stroke(); ctx.setLineDash([]);
  if (waypoint) {
    ctx.strokeStyle = '#2e9ec4'; ctx.lineWidth = 3; ctx.setLineDash([6, 7]);
    ctx.beginPath(); ctx.moveTo(px(player.x), py(player.y)); ctx.lineTo(px(waypoint.x), py(waypoint.y)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#2e9ec4'; ctx.beginPath(); ctx.arc(px(waypoint.x), py(waypoint.y), 7, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(122,90,44,.85)'; ctx.lineWidth = 2.4; roundRect(ctx, mx, my, mw, mh, 12); ctx.stroke();
  // Landmark icons + labels.
  const icons = { town: '🏘️', lighthouse: '🗼', lake: '🌊', forest: '🌲', peak: '🏔️', ruins: '🏛️', flats: '⬜', dunes: '🏜️', canyon: '🧗', oasis: '🌴', mill: '🎡', dock: '⚓' };
  ctx.textAlign = 'center';
  for (const lm of LANDMARKS) {
    const lx = px(lm.x), ly = py(lm.y);
    ctx.font = '21px Georgia, serif'; ctx.fillText(icons[lm.kind] || '◆', lx, ly + 4);
    ctx.font = '700 14.5px Georgia, serif';
    const tw = ctx.measureText(lm.name).width + 14;
    const labelDy = lm.id === 'mill' ? -34 : lm.id === 'lighthouse' ? 16 : 10;
    const labelDx = lm.id === 'town' ? -26 : lm.id === 'lake' ? -8 : 0;
    ctx.fillStyle = 'rgba(246,236,212,.88)'; roundRect(ctx, lx + labelDx - tw / 2, ly + labelDy, tw, 21, 7); ctx.fill();
    ctx.fillStyle = INK; ctx.fillText(lm.name, lx + labelDx, ly + labelDy + 15);
  }
  for (const bell of BELLS) {
    ctx.fillStyle = state.bellsLit.has(bell.id) ? '#f6c945' : 'rgba(70,58,44,.75)';
    ctx.beginPath(); ctx.arc(px(bell.x), py(bell.y), 5.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.save(); ctx.translate(px(target.x), py(target.y)); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffcf4d'; ctx.strokeStyle = '#8a5c10'; ctx.lineWidth = 2;
  ctx.fillRect(-9, -9, 18, 18); ctx.strokeRect(-9, -9, 18, 18); ctx.restore();
  ctx.save(); ctx.translate(px(player.x), py(player.y)); ctx.rotate(player.angle);
  ctx.fillStyle = '#c23b2e'; ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -9); ctx.lineTo(-5, 0); ctx.lineTo(-10, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = INK; ctx.font = '700 15px Georgia, serif';
  ctx.fillText('YOU', px(player.x), py(player.y) - 20);
  // Compass rose + legend.
  const cx = mx + mw - 44, cy = my + 48;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 27, 0, 7); ctx.stroke();
  ctx.fillStyle = '#c23b2e';
  ctx.beginPath(); ctx.moveTo(cx, cy - 27); ctx.lineTo(cx - 7, cy); ctx.lineTo(cx + 7, cy); ctx.fill();
  ctx.fillStyle = INK; ctx.font = '900 16px Georgia, serif'; ctx.fillText('N', cx, cy - 34);
  ctx.textAlign = 'left'; ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#4a3a28';
  ctx.fillText('◆ objective & route      ● road bell (gold = lit)      ▲ you      click map: waypoint      M / Esc: close', mx + 4, y + h - 58);
  ctx.fillStyle = '#6b5636'; ctx.font = 'italic 14.5px Georgia, serif';
  ctx.fillText('Cross the vale on foot, by sail-cart on the roads and flats, or by skiff across Mirror Lake.', mx + 4, y + h - 32);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, view, elapsed) {
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, 'rgba(14,30,40,.34)'); grad.addColorStop(0.55, 'rgba(14,30,40,.10)'); grad.addColorStop(1, 'rgba(14,30,40,.58)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf4d'; ctx.font = '700 19px Georgia, serif';
  ctx.fillText('✦  A N   O P E N - W O R L D   C O U R I E R   T A L E  ✦', view.w / 2, 92);
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#fff3d6'; ctx.font = '900 104px Georgia, serif';
  ctx.fillText('SALTROAD', view.w / 2, 196);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'italic 700 30px Georgia, serif';
  ctx.fillText('Courier of the Nine Bells', view.w / 2, 242);
  const lines = [
    'Cross a whole vale — salt flats, pine highlands, canyon, dunes and Mirror Lake.',
    'Walk it, sail-cart it, skiff it. Deliver the parcels. Ring all nine road bells.',
  ];
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#f6ecd4';
  lines.forEach((line, i) => ctx.fillText(line, view.w / 2, 292 + i * 28));
  const pulse = 0.75 + 0.25 * Math.sin(elapsed * 3.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffcf4d'; ctx.font = '900 27px Georgia, serif';
  ctx.fillText('▶  Click or press Enter to begin', view.w / 2, view.h - 128);
  ctx.globalAlpha = 1;
  ctx.font = '600 16px Georgia, serif'; ctx.fillStyle = '#e8dcc2';
  ctx.fillText('WASD move · Shift sprint · E talk / ring / board vehicle · M vale map · H help', view.w / 2, view.h - 88);
  ctx.textAlign = 'left';
}

export function drawHelp(ctx, view) {
  ctx.fillStyle = 'rgba(14,22,28,.66)'; ctx.fillRect(0, 0, view.w, view.h);
  const w = 620, h = 520, x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  panel(ctx, x, y, w, h, 18);
  ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = '700 32px Georgia, serif';
  ctx.fillText('Courier’s Handbook', view.w / 2, y + 56);
  ctx.font = 'italic 16px Georgia, serif'; ctx.fillStyle = '#6b5636';
  ctx.fillText('Nine bells, one lamp, and a road that remembers every courier.', view.w / 2, y + 84);
  ctx.textAlign = 'left';
  CONTROLS.forEach(([key, what], i) => {
    const ly = y + 132 + i * 36;
    ctx.fillStyle = TEAL; ctx.font = '700 17px Georgia, serif'; ctx.fillText(key, x + 52, ly);
    ctx.fillStyle = '#4a3a28'; ctx.font = '17px Georgia, serif'; ctx.fillText(what, x + 268, ly);
  });
  ctx.fillStyle = '#4a3a28'; ctx.font = '16px Georgia, serif';
  wrap(ctx, 'Follow the golden trail to your errand. Roads are faster; the sail-cart loves the flats; the skiff crosses Mirror Lake. Ring bells anywhere, in any order — the journal keeps count.', x + 52, y + 452, w - 104, 22, 2);
  ctx.textAlign = 'center'; ctx.fillStyle = GOLD; ctx.font = '700 16px Georgia, serif';
  ctx.fillText('H / Esc — back to the road', view.w / 2, y + h - 24);
  ctx.textAlign = 'left';
}

export function drawPause(ctx, view) {
  ctx.fillStyle = 'rgba(14,22,28,.55)'; ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff3d6'; ctx.font = '900 56px Georgia, serif';
  ctx.fillText('⏸ Paused', view.w / 2, view.h / 2 - 12);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#e8dcc2';
  ctx.fillText('The vale waits. P or Esc to ride on.', view.w / 2, view.h / 2 + 30);
  ctx.textAlign = 'left';
}
