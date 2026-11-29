// Everything drawn to the canvas: the parallax forge-bridge arena, the two
// fighters (procedural vector sprites), projectiles, HUD (health, pips, timer,
// cooldowns), centre banners and the title/pause/win screens.

import { VIEW_W, VIEW_H, GROUND_Y, PALETTE, FIGHTER_DEFS } from './config.js';

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// ---------------------------------------------------------------- background

function drawBackground(ctx, game) {
  const t = game.time;
  // Sky gradient: dusk over the forge.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(0.85, PALETTE.skyLow);
  sky.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);

  // A huge low forge-sun smoulder on the horizon.
  const sunX = 640 + Math.sin(t * 0.05) * 6;
  const sun = ctx.createRadialGradient(sunX, GROUND_Y - 130, 10, sunX, GROUND_Y - 130, 340);
  sun.addColorStop(0, 'rgba(255,170,80,0.55)');
  sun.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  drawFarSilhouette(ctx, t);
  drawBridge(ctx, t);

  // Ground: dark planks with warm rim light.
  ctx.fillStyle = PALETTE.near;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = 'rgba(255,150,70,0.25)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 40; x < VIEW_W; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y + 4); ctx.lineTo(x - 14, VIEW_H); ctx.stroke();
  }

  // Vignette.
  const v = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(8,4,12,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawFarSilhouette(ctx, t) {
  ctx.fillStyle = PALETTE.far;
  // Distant forge towers and crane arms, slow parallax drift.
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  const pts = [
    [0, 430], [60, 430], [60, 380], [90, 380], [90, 350], [120, 350], [120, 400],
    [200, 400], [200, 330], [215, 330], [215, 300], [235, 300], [235, 340], [260, 340], [260, 410],
    [420, 410], [420, 360], [470, 360], [470, 320], [490, 320], [490, 355], [520, 355], [520, 415],
    [760, 415], [760, 350], [800, 350], [800, 300], [830, 300], [830, 340], [860, 340], [860, 420],
    [1040, 420], [1040, 360], [1090, 360], [1090, 310], [1115, 310], [1115, 345], [1145, 345], [1145, 425],
    [VIEW_W, 425], [VIEW_W, GROUND_Y],
  ];
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();

  // Tiny furnace windows glowing in the silhouette.
  ctx.fillStyle = 'rgba(255,150,60,0.8)';
  const flick = 0.6 + 0.4 * Math.sin(t * 7);
  for (const [x, y, w, h] of [[95, 360, 8, 12], [480, 330, 10, 14], [815, 315, 9, 13], [1100, 325, 9, 13]]) {
    ctx.globalAlpha = flick * (0.5 + ((x * 7) % 10) / 20);
    ctx.fillRect(x, y, w, h);
  }
  ctx.globalAlpha = 1;
}

function drawBridge(ctx, t) {
  // Mid layer: the rope bridge deck and posts the fighters stand on.
  ctx.fillStyle = PALETTE.mid;
  ctx.fillRect(0, GROUND_Y - 26, VIEW_W, 26);
  ctx.fillStyle = PALETTE.woodDark;
  for (let x = 0; x < VIEW_W; x += 46) {
    ctx.fillRect(x, GROUND_Y - 26, 4, 26);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(0, GROUND_Y - 26, VIEW_W, 4);

  // Posts with hanging lanterns.
  const lanterns = [90, 330, 640, 950, 1190];
  for (const lx of lanterns) {
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(lx, GROUND_Y - 26); ctx.lineTo(lx, GROUND_Y - 150); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, GROUND_Y - 150); ctx.lineTo(lx + 26, GROUND_Y - 138); ctx.stroke();
    const sway = Math.sin(t * 1.3 + lx) * 0.12;
    ctx.save();
    ctx.translate(lx + 26, GROUND_Y - 132);
    ctx.rotate(sway);
    // lantern body
    ctx.fillStyle = '#3a2417';
    ctx.fillRect(-9, -14, 18, 26);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
    glow.addColorStop(0, 'rgba(255,190,90,0.85)');
    glow.addColorStop(1, 'rgba(255,140,50,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-46, -46, 92, 92);
    ctx.fillStyle = PALETTE.lantern;
    ctx.fillRect(-5, -9, 10, 16);
    ctx.restore();
  }

  // Rope rails.
  ctx.strokeStyle = 'rgba(30,18,12,0.9)';
  ctx.lineWidth = 4;
  for (const ry of [GROUND_Y - 96, GROUND_Y - 60]) {
    ctx.beginPath();
    ctx.moveTo(0, ry + 14);
    for (let x = 0; x <= VIEW_W; x += 40) {
      ctx.lineTo(x, ry + Math.sin(x * 0.02 + t) * 3 + 14);
    }
    ctx.stroke();
  }
}

// ------------------------------------------------------------------ fighters

function drawShadow(ctx, f) {
  const airH = Math.max(0, GROUND_Y - f.y);
  const k = Math.max(0.3, 1 - airH / 500);
  ctx.fillStyle = `rgba(0,0,0,${0.35 * k})`;
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 8, Math.max(0, f.def.bodyW * 0.9 * k + 8), Math.max(0, 9 * k + 3), 0, 0, Math.PI * 2);
  ctx.fill();
}

// Attack extension 0..1 for posing.
function attackExt(f) {
  if (f.state !== 'attack' || !f.move) return 0;
  const m = f.move;
  if (f.t < m.startup) return -0.4;             // wind-up
  if (f.t < m.startup + m.active) return 1;     // extended
  const r = (f.t - m.startup - m.active) / m.recover;
  return Math.max(0, 1 - r * 1.4);              // retract
}

function drawFighter(ctx, f, time) {
  const p = f.def.palette;
  const h = f.def.bodyH;
  const isAsh = f.def.key === 'ash';
  const legH = h * 0.34;
  const torsoH = h * 0.4;
  const headR = h * 0.085;
  const hipY = -legH;
  const shY = hipY - torsoH;
  const headY = shY - headR * 1.6;

  // Pose modifiers.
  let crouch = 0, lean = 0, ext = 0, lowArm = 0;
  const bob = f.onGround && (f.state === 'idle') ? Math.sin(time * 2.4 + f.side) * 2 : 0;

  if (f.state === 'attack') {
    const m = f.move;
    if (f.moveKind === 'sweep') { crouch = 26; lowArm = 1; ext = attackExt(f); }
    else if (f.moveKind === 'special' && m.type === 'dash') { lean = 10; ext = 0.6; }
    else { ext = attackExt(f); lean = ext * 8; }
  } else if (f.state === 'block') {
    crouch = 10;
  } else if (f.state === 'hit') {
    lean = -14;
  } else if (f.state === 'ko') {
    // handled by rotation below
  } else if (f.state === 'win') {
    ext = 0.8;
  } else if (!f.onGround) {
    crouch = 6; // tucked
  }
  if (f.blockHeld && f.state !== 'block') crouch = Math.max(crouch, 8);

  drawShadow(ctx, f);

  ctx.save();
  ctx.translate(f.x, f.y + bob * 0.3);

  if (f.state === 'ko') {
    ctx.rotate(f.facing * 1.45);
    ctx.translate(0, -10);
  }
  ctx.scale(f.facing, 1);

  const hipYY = hipY + crouch;
  const shYY = shY + crouch * 0.7;
  const headYY = headY + crouch * 0.5;
  const moving = Math.abs(f.vx) > 20 && f.onGround;
  const step = moving ? Math.sin(f.walkPhase) * 12 : 0;

  // Legs.
  const legW = isAsh ? 13 : 10;
  if (f.onGround) {
    limb(ctx, 0, hipYY, 10 + step, -2, legW, p.dark);
    limb(ctx, 0, hipYY, -9 - step, -2, legW, p.dark);
    // boots
    limb(ctx, 10 + step, -2, 16 + step, -2, legW * 0.7, p.trim);
    limb(ctx, -9 - step, -2, -15 - step, -2, legW * 0.7, p.trim);
  } else {
    limb(ctx, 0, hipYY, 12, -hipYY * 0.5, legW, p.dark);
    limb(ctx, 0, hipYY, -10, -hipYY * 0.35, legW, p.dark);
  }

  // Torso (leans into attacks).
  ctx.save();
  ctx.translate(0, hipYY);
  ctx.rotate((lean * Math.PI) / 180 * 0.4);
  limb(ctx, 0, 0, 4, shYY - hipYY, f.def.bodyW * 0.78, p.torso);
  // belt / trim
  limb(ctx, -f.def.bodyW * 0.42, hipYY * -0.82, f.def.bodyW * 0.42, hipYY * -0.82, 7, p.trim);
  // shoulder pad
  ctx.fillStyle = p.trim;
  ctx.beginPath(); ctx.arc(6, shYY - hipYY - 4, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Head + headgear.
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(lean * 0.5 + 2, headYY, headR, 0, Math.PI * 2); ctx.fill();
  if (isAsh) {
    // horned helm + ember plume
    ctx.fillStyle = p.dark;
    ctx.beginPath();
    ctx.arc(2, headYY - 3, headR + 2, Math.PI * 0.9, Math.PI * 2.05);
    ctx.fill();
    limb(ctx, -4, headYY - headR - 4, -12, headYY - headR - 16, 4, p.accent);
    limb(ctx, 4, headYY - headR - 5, 12, headYY - headR - 18, 4, p.accent);
    // eye slit glow
    ctx.fillStyle = p.glow;
    ctx.fillRect(4, headYY - 2, 7, 3);
  } else {
    // storm hood + lightning crest
    ctx.fillStyle = p.dark;
    ctx.beginPath();
    ctx.arc(0, headYY - 2, headR + 3, Math.PI * 0.95, Math.PI * 2.02);
    ctx.fill();
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(0, headYY - headR - 12);
    ctx.lineTo(5, headYY - headR - 2);
    ctx.lineTo(-1, headYY - headR - 2);
    ctx.lineTo(4, headYY - headR + 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.glow;
    ctx.fillRect(4, headYY - 2, 7, 3);
  }

  // ---- arms / weapon ----
  const shX = 6, shYY2 = shYY;
  const reachMul = isAsh ? 1.25 : 0.95; // Ash has longer arms
  if (f.state === 'block' || f.state === 'blockstun') {
    // Guard pose: forearms vertical in front of chest.
    limb(ctx, shX, shYY2, 20, shYY2 + 18, 9, p.skin);
    limb(ctx, 20, shYY2 + 18, 26, shYY2 + 4, 8, p.dark);
    limb(ctx, shX - 4, shYY2 + 4, 16, shYY2 + 22, 8, p.skin);
    // weapon held across
    limb(ctx, 26, shYY2 + 4, 44, shYY2 - 6, 5, p.weapon);
  } else if (f.state === 'ko') {
    limb(ctx, shX, shYY2, shX + 16, shYY2 + 22, 9, p.skin);
    limb(ctx, shX - 4, shYY2 + 4, shX + 8, shYY2 + 26, 8, p.skin);
  } else {
    // Punching arm: extension drives fist forward.
    const extC = Math.max(0, ext);
    const wind = ext < 0 ? -ext : 0;
    const fistX = 14 + extC * 46 * reachMul + wind * -10;
    const fistY = shYY2 + 16 - extC * (lowArm ? 30 : 8) + (lowArm ? 26 : 0);
    limb(ctx, shX, shYY2, (shX + fistX) / 2 + 6, (shYY2 + fistY) / 2 - 6, 9, p.skin);
    limb(ctx, (shX + fistX) / 2 + 6, (shYY2 + fistY) / 2 - 6, fistX, fistY, 8, p.skin);
    // weapon in fist
    const wl = isAsh ? 74 : 36;
    const wy = fistY - (isAsh ? 4 : 8);
    if (isAsh) {
      limb(ctx, fistX, wy, fistX + wl * (0.4 + extC * 0.6), wy - 4, 7, p.weapon);
      limb(ctx, fistX - 8, wy + 2, fistX + 4, wy - 10, 5, p.trim); // guard
    } else {
      limb(ctx, fistX, wy, fistX + wl * (0.5 + extC * 0.5), wy - 6, 4, p.weapon);
    }
    // rear arm
    limb(ctx, shX - 4, shYY2 + 4, shX + 4 + extC * 20, shYY2 + 26 - extC * 10, 8, p.dark);
  }

  // Hit flash.
  if (f.flashT > 0) {
    ctx.globalAlpha = Math.min(0.8, f.flashT * 6);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(8, (hipYY + headYY) / 2, Math.max(0, f.def.bodyW * 0.9), Math.max(0, Math.abs(headYY - hipYY) * 0.55), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  // Special cooldown shimmer on the fighter.
  if (f.specialCd > 0 && f.state !== 'ko') {
    const c = f.def.special.cooldown;
    const k = 1 - f.specialCd / c;
    ctx.strokeStyle = `rgba(255,255,255,${0.25 * (1 - k)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, (hipYY + headYY) / 2, f.def.bodyH * 0.75, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// ------------------------------------------------------------ projectiles

function drawProjectiles(ctx, game) {
  for (const p of game.projectiles) {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r * 3);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.35, p.color);
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.55, 0, Math.PI * 2); ctx.fill();
  }
}

// --------------------------------------------------------------------- HUD

function hpColor(k) {
  return k > 0.5 ? PALETTE.hpGood : k > 0.25 ? PALETTE.hpMid : PALETTE.hpBad;
}

function drawFighterHud(ctx, game, f, leftSide) {
  const x0 = leftSide ? 36 : VIEW_W - 36 - 560;
  const y = 22;
  const w = 560, h = 26;
  const p = f.def.palette;

  ctx.textAlign = leftSide ? 'left' : 'right';
  ctx.font = `800 22px ${FONT}`;
  ctx.fillStyle = PALETTE.ui;
  ctx.fillText(f.name, leftSide ? x0 : x0 + w, y - 4);
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = PALETTE.uiDim;
  ctx.fillText(f.def.epithet, leftSide ? x0 : x0 + w, y + 14);

  // Round-win pips.
  for (let i = 0; i < 2; i++) {
    const px = leftSide ? x0 + i * 20 : x0 + w - 14 - i * 20;
    ctx.fillStyle = i < f.wins ? p.accent : 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.moveTo(px + 7, y + 22); ctx.lineTo(px + 14, y + 29); ctx.lineTo(px + 7, y + 36); ctx.lineTo(px, y + 29);
    ctx.closePath(); ctx.fill();
  }

  // Health bar: ghost (recent damage) then live.
  const bw = w - 90;
  const bx = leftSide ? x0 + 90 : x0;
  const k = f.hp / f.maxHp;
  const kg = f.hpGhost / f.maxHp;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, bx - 3, y + 20, bw + 6, h + 6, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, bx, y + 23, bw * kg, h, 4); ctx.fill();
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, hpColor(k));
  grad.addColorStop(1, p.glow);
  ctx.fillStyle = grad;
  rr(ctx, bx, y + 23, Math.max(0, bw * k), h, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
  rr(ctx, bx - 3, y + 20, bw + 6, h + 6, 6); ctx.stroke();

  // Special cooldown bar.
  const sc = f.def.special;
  const sw = 90;
  const scx = leftSide ? x0 + 90 : x0 + bw - sw;
  const ready = f.specialCd <= 0;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(scx, y + 52, sw, 6);
  ctx.fillStyle = ready ? sc.color : 'rgba(255,255,255,0.25)';
  const frac = ready ? 1 : 1 - f.specialCd / sc.cooldown;
  ctx.fillRect(scx, y + 52, sw * frac, 6);
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = ready ? PALETTE.ui : PALETTE.uiDim;
  ctx.textAlign = leftSide ? 'left' : 'right';
  ctx.fillText(`${sc.name}${ready ? '' : '…'}`, leftSide ? scx + sw + 8 : scx - 8, y + 58);
}

function drawHud(ctx, game) {
  const [p1, p2] = game.fighters;
  drawFighterHud(ctx, game, p1, true);
  drawFighterHud(ctx, game, p2, false);

  // Timer.
  const t = Math.max(0, game.timer);
  const mm = Math.floor(t / 60), ss = Math.floor(t % 60);
  const label = `${mm}:${ss.toString().padStart(2, '0')}`;
  ctx.textAlign = 'center';
  ctx.font = `800 34px ${FONT}`;
  const urgent = t <= 10 && game.state === 'fight';
  ctx.fillStyle = urgent && Math.floor(game.time * 4) % 2 ? '#ff6a5a' : PALETTE.ui;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 5;
  ctx.strokeText(label, VIEW_W / 2, 48);
  ctx.fillText(label, VIEW_W / 2, 48);
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = PALETTE.uiDim;
  ctx.fillText(`ROUND ${game.round}`, VIEW_W / 2, 68);

  // Corner control hints during the fight.
  if (game.state === 'fight') {
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(244,232,216,0.4)';
    ctx.fillText('P1  A/D move · W jump · S block · F jab · G heavy · H special · S+G sweep', 36, VIEW_H - 14);
    ctx.textAlign = 'right';
    ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , . / attack · ↓+. sweep · Esc pause · M mute', VIEW_W - 36, VIEW_H - 14);
  }
}

// ----------------------------------------------------------------- banners

function drawBanner(ctx, game) {
  let text = null, sub = null, color = PALETTE.ui, scale = 1;
  if (game.state === 'intro') {
    if (game.introT < 0.5) { text = `ROUND ${game.round}`; }
    else { text = 'FIGHT!'; color = '#ffb84d'; scale = 1.25; }
  } else if (game.state === 'ko') {
    text = 'K.O.!'; color = '#ff4a3d'; scale = 1.5;
  } else if (game.state === 'roundend') {
    const w = game.lastWinner;
    if (w) { text = `${w.name} TAKES THE ROUND`; sub = w.def.epithet; color = w.def.palette.accent; }
  }
  if (!text) return;
  const pop = Math.min(1, game.bannerT * 6);
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H * 0.4);
  ctx.scale(scale * (0.6 + 0.4 * pop), scale * (0.6 + 0.4 * pop));
  ctx.textAlign = 'center';
  ctx.font = `900 72px ${FONT}`;
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(10,5,10,0.85)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = `600 20px ${FONT}`;
    ctx.fillStyle = PALETTE.uiDim;
    ctx.fillText(sub, 0, 44);
  }
  ctx.restore();
}

// --------------------------------------------------------------- overlays

function drawTitle(ctx, game) {
  drawBackground(ctx, game);
  ctx.fillStyle = 'rgba(10,6,14,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center';
  // Logo
  const lg = ctx.createLinearGradient(0, 120, 0, 210);
  lg.addColorStop(0, '#ffd9a0'); lg.addColorStop(0.5, '#ff8a3d'); lg.addColorStop(1, '#c93a1e');
  ctx.font = `900 96px ${FONT}`;
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(20,8,8,0.9)';
  ctx.strokeText('EMBER FIST', VIEW_W / 2, 190);
  ctx.fillStyle = lg;
  ctx.fillText('EMBER FIST', VIEW_W / 2, 190);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = PALETTE.uiDim;
  ctx.fillText('two duelists · one bridge · best of three', VIEW_W / 2, 228);

  // Fighter cards.
  const defs = [FIGHTER_DEFS.ash, FIGHTER_DEFS.gale];
  defs.forEach((d, i) => {
    const cx = i === 0 ? 330 : 950;
    const cy = 360;
    ctx.fillStyle = 'rgba(20,12,18,0.78)';
    rr(ctx, cx - 250, cy - 110, 500, 250, 14); ctx.fill();
    ctx.strokeStyle = d.palette.accent; ctx.lineWidth = 2; ctx.globalAlpha = 0.7;
    rr(ctx, cx - 250, cy - 110, 500, 250, 14); ctx.stroke(); ctx.globalAlpha = 1;

    // portrait: simple bust
    ctx.save();
    ctx.translate(cx - 190, cy + 10);
    ctx.fillStyle = d.palette.torso;
    rr(ctx, -30, -60, 60, 90, 12); ctx.fill();
    ctx.fillStyle = d.palette.skin;
    ctx.beginPath(); ctx.arc(0, -82, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.palette.dark;
    ctx.beginPath(); ctx.arc(0, -88, 26, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.palette.glow;
    ctx.fillRect(-10, -86, 20, 5);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.font = `900 40px ${FONT}`;
    ctx.fillStyle = d.palette.accent;
    ctx.fillText(d.name, cx - 130, cy - 62);
    ctx.font = `600 17px ${FONT}`;
    ctx.fillStyle = PALETTE.ui;
    ctx.fillText(d.epithet, cx - 130, cy - 38);
    ctx.font = `500 16px ${FONT}`;
    ctx.fillStyle = PALETTE.uiDim;
    wrapText(ctx, d.backstory, cx - 130, cy - 8, 360, 22);
    ctx.font = `600 15px ${FONT}`;
    ctx.fillStyle = d.palette.glow;
    ctx.fillText(`Special — ${d.special.name}`, cx - 130, cy + 62);
    ctx.fillStyle = PALETTE.uiDim;
    ctx.fillText(`${d.hp} HP · ${d.special.type === 'projectile' ? 'ranged bolt' : 'gap-closing dash'}`, cx - 130, cy + 86);
  });

  // Controls block.
  ctx.textAlign = 'center';
  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = PALETTE.ui;
  ctx.fillText('PLAYER 1 — ASH', 330, 640);
  ctx.font = `500 15px ${FONT}`;
  ctx.fillStyle = PALETTE.uiDim;
  ctx.fillText('A / D move      W jump      S block', 330, 664);
  ctx.fillText('F jab      G heavy      H special      S+G sweep', 330, 686);

  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = PALETTE.ui;
  ctx.fillText('PLAYER 2 — GALE', 950, 640);
  ctx.font = `500 15px ${FONT}`;
  ctx.fillStyle = PALETTE.uiDim;
  ctx.fillText('← / → move      ↑ jump      ↓ block', 950, 664);
  ctx.fillText(', jab   . heavy   / special   ↓+. sweep', 950, 686);

  ctx.font = `800 22px ${FONT}`;
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('PRESS ENTER TO FIGHT', VIEW_W / 2, 552);
  }
  ctx.font = `500 14px ${FONT}`;
  ctx.fillStyle = 'rgba(244,232,216,0.5)';
  ctx.fillText('best of 3 rounds · 60 seconds each · block chips, sweep beats guard · Esc pause · M mute', VIEW_W / 2, 582);
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy); line = w; yy += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(8,5,10,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = `900 56px ${FONT}`;
  ctx.fillStyle = PALETTE.ui;
  ctx.fillText('PAUSED', VIEW_W / 2, 300);
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = PALETTE.uiDim;
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G heavy · H special · S+G sweep', VIEW_W / 2, 360);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / special · ↓+. sweep', VIEW_W / 2, 388);
  ctx.fillText('Esc / P resume · M mute', VIEW_W / 2, 428);
}

function drawWin(ctx, game) {
  const w = game.lastWinner;
  if (!w) return;
  drawBackground(ctx, game);
  ctx.fillStyle = 'rgba(8,5,10,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = `900 84px ${FONT}`;
  const blink = Math.floor(game.time * 2) % 2 === 0;
  ctx.fillStyle = w.def.palette.accent;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 10;
  ctx.strokeText(`${w.name} WINS`, VIEW_W / 2, 280);
  ctx.fillText(`${w.name} WINS`, VIEW_W / 2, 280);
  ctx.font = `600 24px ${FONT}`;
  ctx.fillStyle = PALETTE.ui;
  ctx.fillText(w.def.epithet, VIEW_W / 2, 322);
  // pips
  for (const f of game.fighters) {
    for (let i = 0; i < f.wins; i++) {
      const px = VIEW_W / 2 + (f === game.fighters[0] ? -1 : 1) * (30 + i * 26) - (f === game.fighters[0] ? 0 : 0);
      ctx.fillStyle = f.def.palette.accent;
      ctx.beginPath();
      ctx.moveTo(px, 360); ctx.lineTo(px + 9, 369); ctx.lineTo(px, 378); ctx.lineTo(px - 9, 369);
      ctx.closePath(); ctx.fill();
    }
  }
  if (blink) {
    ctx.font = `800 26px ${FONT}`;
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('PRESS ENTER TO REMATCH', VIEW_W / 2, 450);
  }
  ctx.font = `500 15px ${FONT}`;
  ctx.fillStyle = PALETTE.uiDim;
  ctx.fillText('Esc returns to title', VIEW_W / 2, 486);
}

// -------------------------------------------------------------------- main

export function drawGame(ctx, game) {
  ctx.save();
  // screen shake (deterministic wobble so ?shot= frames are reproducible)
  if (game.shake > 0.2) {
    const s = game.shake;
    const t = game.time;
    ctx.translate(Math.sin(t * 91.7) * s * 0.6, Math.cos(t * 83.3) * s * 0.6);
  }
  drawBackground(ctx, game);

  if (game.state === 'title') {
    ctx.restore();
    drawTitle(ctx, game);
    return;
  }
  if (game.state === 'win') {
    ctx.restore();
    drawWin(ctx, game);
    return;
  }

  // KO zoom: slowly push in on the loser.
  if (game.state === 'ko' && game.lastLoser) {
    const l = game.lastLoser;
    const zx = (l.x - VIEW_W / 2) * 0.06;
    const zy = (l.y - VIEW_H * 0.55) * 0.06;
    ctx.translate(zx, zy);
    const sc = 1 + Math.min(0.12, game.koT * 0.12);
    ctx.translate(VIEW_W / 2, VIEW_H / 2);
    ctx.scale(sc, sc);
    ctx.translate(-VIEW_W / 2, -VIEW_H / 2);
  }

  game.fx.drawWorld(ctx);

  // fighters far to near (lower y first doesn't matter; draw both)
  const sorted = [...game.fighters].sort((a, b) => a.y - b.y);
  for (const f of sorted) drawFighter(ctx, f, game.time);
  drawProjectiles(ctx, game);
  game.fx.drawFront(ctx);
  ctx.restore();

  drawHud(ctx, game);
  drawBanner(ctx, game);
  if (game.paused) drawPause(ctx, game);
}
