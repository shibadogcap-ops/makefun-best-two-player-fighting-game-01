// Hit resolution: melee active frames vs. the opponent, block chip, the
// unblockable sweep, projectiles (Ash's Cinder Bolt) and Gale's dash. Also
// owns hitstop, screen shake and KO detection.

import { BLOCK_CHIP } from './config.js';
import { centerY, isAttackActive, startHit, startBlockstun } from './fighters.js';

// Is `def` inside `atk`'s reach, in front, at a hittable height?
function inMeleeRange(atk, def, move) {
  const dx = (def.x - atk.x) * atk.facing;
  if (dx < -def.def.bodyW * 0.4 || dx > move.reach + def.def.bodyW * 0.6) return false;
  const dy = Math.abs(centerY(def) - centerY(atk));
  // Air attacks can clip a grounded foe; grounded pokes can't hit a high jumper.
  const maxDy = atk.onGround && def.onGround ? 200 : 220;
  return dy < maxDy;
}

function victimIsBlocking(def) {
  return def.state === 'block';
}

// Apply a landed hit. dir is the attacker's facing (+1/-1).
export function applyHit(game, atk, def, dmg, opts = {}) {
  const dir = atk.facing;
  const blocking = victimIsBlocking(def) && !opts.beatsBlock;
  const cx = (atk.x + def.x) / 2;
  const cy = Math.min(atk.y, def.y) - 60;

  if (blocking) {
    const chip = Math.max(1, Math.round(dmg * BLOCK_CHIP));
    def.hp = Math.max(0, def.hp - chip);
    startBlockstun(def, dir);
    def.vx = dir * (opts.knockback || 120) * 0.3;
    game.fx.blockSpark(cx, cy, def.def.palette.accent);
    game.audio.clink();
    game.fx.dmgNumber(cx, def.y - def.def.bodyH - 20, chip, '#9adcff', true);
    return 'block';
  }

  startHit(def, dmg, opts.knockback || 150, opts.hitstun || 0.25, {
    dir, knockdown: opts.knockdown,
  });
  game.fx.hitSpark(cx, cy, atk.def.palette.glow);
  game.fx.dust(def.x, def.y, 4);
  game.fx.dmgNumber(cx, def.y - def.def.bodyH - 20, dmg, '#ffd9a0', false);
  game.audio.hit(opts.heavy);
  if (opts.shake) game.addShake(opts.shake);
  if (opts.hitstop) game.addHitstop(opts.hitstop);
  return 'hit';
}

// Fire a projectile when a projectile special reaches its active frame.
function maybeSpawnShot(game, f) {
  const s = f.def.special;
  if (s.type !== 'projectile' || f.spawnedShot) return;
  const sx = f.x + f.facing * (f.def.bodyW / 2 + 20);
  const sy = f.y - f.def.bodyH * 0.55;
  game.projectiles.push({
    x: sx, y: sy, vx: f.facing * s.speed,
    r: s.radius, dmg: s.dmg, owner: f, life: 2.2,
    color: s.color, kind: 'ember',
  });
  f.spawnedShot = true;
  game.audio.whoosh();
  game.fx.dust(sx, sy, 5);
}

export function updateCombat(game, dt) {
  const [p1, p2] = game.fighters;

  // Melee attacks.
  for (const atk of game.fighters) {
    const def = atk === p1 ? p2 : p1;
    if (atk.state !== 'attack' || atk.hitDone || !isAttackActive(atk)) continue;
    if (atk.moveKind === 'special' && atk.move.type === 'dash') {
      // Dash hits once per dash.
      if (!inMeleeRange(atk, def, { reach: atk.move.active * atk.move.speed + 30 })) continue;
      if (def.state === 'ko') continue;
      atk.hitDone = true;
      atk.dashHits++;
      applyHit(game, atk, def, atk.move.dmg, {
        knockback: 260, hitstun: 0.3, heavy: false, shake: 6, hitstop: 0.05,
      });
      continue;
    }
    if (atk.moveKind === 'special') continue; // projectile handled below
    const move = atk.move;
    if (!inMeleeRange(atk, def, move)) continue;
    if (def.state === 'ko') continue;
    atk.hitDone = true;
    applyHit(game, atk, def, move.dmg, {
      knockback: move.knockback, hitstun: move.hitstun,
      beatsBlock: move.beatsBlock, knockdown: move.knockdown,
      heavy: atk.moveKind === 'heavy' || atk.moveKind === 'sweep',
      shake: move.shake, hitstop: move.shake ? 0.06 : 0.03,
    });
  }

  // Projectile specials spawn at their active frame.
  for (const f of game.fighters) {
    if (f.state === 'attack' && f.moveKind === 'special' && !f.spawnedShot && f.t >= f.move.startup) {
      maybeSpawnShot(game, f);
    }
  }

  // Projectiles fly and collide.
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const p = game.projectiles[i];
    p.x += p.vx * dt;
    p.life -= dt;
    let dead = p.life <= 0 || p.x < 40 || p.x > 1240;
    const target = p.owner === p1 ? p2 : p1;
    if (!dead && target.state !== 'ko') {
      const dx = p.x - target.x;
      const dy = p.y - centerY(target);
      const rr = p.r + target.def.bodyW * 0.7;
      if (Math.abs(dx) < rr + 10 && Math.abs(dy) < target.def.bodyH * 0.55) {
        applyHit(game, p.owner, target, p.dmg, {
          knockback: 220, hitstun: 0.28, heavy: false, shake: 5, hitstop: 0.05,
        });
        dead = true;
      }
    }
    if (dead) {
      game.fx.hitSpark(p.x, p.y, p.color);
      game.projectiles.splice(i, 1);
    }
  }

  // Separation so fighters don't overlap.
  const [a, b] = game.fighters;
  const minX = (a.def.bodyW + b.def.bodyW) / 2 + 8;
  const dx = b.x - a.x;
  if (Math.abs(dx) < minX && Math.abs(a.y - b.y) < 140) {
    const push = (minX - Math.abs(dx)) / 2 * (dx >= 0 ? 1 : -1);
    a.x -= push; b.x += push;
  }

  // KO check.
  for (const f of game.fighters) {
    if (f.hp <= 0 && f.state !== 'ko') {
      f.state = 'ko'; f.t = 0; f.koT = 0;
      game.onKnockout(f === p1 ? p2 : p1);
    }
  }
}
