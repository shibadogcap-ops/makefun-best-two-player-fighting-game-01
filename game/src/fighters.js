// Fighter state: creation, the per-frame state machine (idle/walk/jump/block/
// attack/hit/blockstun/ko), and attack timing helpers. Damage resolution lives
// in combat.js; drawing lives in render.js.

import { GRAVITY, GROUND_Y, MOVES, WALL_L, WALL_R, BLOCK_STUN } from './config.js';

export function createFighter(def, side, x) {
  return {
    def, side,
    name: def.name,
    x, y: GROUND_Y,       // y is the feet position
    vx: 0, vy: 0,
    facing: side === 1 ? 1 : -1,
    hp: def.hp, maxHp: def.hp,
    hpGhost: def.hp,      // trailing damage bar
    state: 'idle',        // idle|attack|block|hit|blockstun|ko|win
    t: 0,                 // seconds in current state
    move: null,           // active MOVES entry or special def
    moveKind: null,       // 'jab'|'heavy'|'sweep'|'air'|'special'
    hitDone: false,       // this attack already connected
    spawnedShot: false,
    airAttackUsed: false,
    onGround: true,
    walkPhase: 0,
    blockHeld: false,
    specialCd: 0,
    dashHits: 0,
    wins: 0,
    flashT: 0,            // white hit flash
    koT: 0,
  };
}

export function resetForRound(f, x) {
  f.x = x; f.y = GROUND_Y; f.vx = 0; f.vy = 0;
  f.facing = f.side === 1 ? 1 : -1;
  f.hp = f.maxHp; f.hpGhost = f.maxHp;
  f.state = 'idle'; f.t = 0; f.move = null; f.moveKind = null;
  f.hitDone = false; f.spawnedShot = false; f.airAttackUsed = false;
  f.onGround = true; f.blockHeld = false; f.specialCd = 0; f.dashHits = 0;
  f.flashT = 0; f.koT = 0;
}

export function centerY(f) { return f.y - f.def.bodyH / 2; }

export function isNeutral(f) {
  return f.state === 'idle' || f.state === 'block';
}

export function isAttackActive(f) {
  if (!f.move || !f.moveKind) return false;
  const m = f.move;
  return f.t >= m.startup && f.t < m.startup + m.active;
}

export function attackTotal(f) {
  return f.move ? f.move.startup + f.move.active + f.move.recover : 0;
}

// Begin an attack. kind: 'jab'|'heavy'|'sweep'|'air'|'special'.
export function startAttack(f, kind) {
  if (kind === 'special') {
    const s = f.def.special;
    if (f.specialCd > 0) return false;
    f.specialCd = s.cooldown;
    f.move = s; f.moveKind = 'special';
    f.hitDone = false; f.spawnedShot = false; f.dashHits = 0;
    f.state = 'attack'; f.t = 0;
    f.vx = f.facing * (s.type === 'dash' ? s.speed * 0.4 : 0);
    return true;
  }
  const move = MOVES[kind];
  if (!move) return false;
  f.move = move; f.moveKind = kind;
  f.hitDone = false; f.spawnedShot = false;
  f.state = 'attack'; f.t = 0;
  f.vx = f.facing * move.lunge;
  return true;
}

export function startHit(f, dmg, knockback, hitstun, opts = {}) {
  if (f.state === 'ko') return;
  f.hp = Math.max(0, f.hp - dmg);
  f.flashT = 0.12;
  if (opts.knockdown) {
    f.state = 'hit'; f.t = 0;
    f.vx = (opts.dir || -f.facing) * knockback;
    f.vy = -260;
    f.onGround = false;
    f.move = null; f.moveKind = null;
    f.hitstunT = hitstun * 1.6;
    return;
  }
  f.state = 'hit'; f.t = 0;
  f.vx = (opts.dir || -f.facing) * knockback;
  f.hitstunT = hitstun;
}

export function startBlockstun(f, chipDir) {
  f.state = 'blockstun'; f.t = 0;
  f.vx = chipDir * 60;
}

function tryStartAttack(f, opp, ctl) {
  // One air attack per jump.
  if (!f.onGround && f.airAttackUsed && (ctl.jab || ctl.heavy || ctl.special)) return false;

  if (ctl.jab) {
    // Blocking + jab stays a fast poke out of guard.
    if (!f.onGround) f.airAttackUsed = true;
    return startAttack(f, f.onGround ? 'jab' : 'air');
  }
  if (ctl.heavy) {
    // Block + heavy is the low sweep: it beats a standing guard.
    if (ctl.down && f.onGround) return startAttack(f, 'sweep');
    if (!f.onGround) f.airAttackUsed = true;
    return startAttack(f, f.onGround ? 'heavy' : 'air');
  }
  if (ctl.special) {
    if (!f.onGround) f.airAttackUsed = true;
    return startAttack(f, 'special');
  }
  return false;
}

// Advance one fighter. ctl is the Input.player() snapshot; game supplies fx
// hooks (spawnDust) and the opponent for facing.
export function updateFighter(f, opp, ctl, dt, game) {
  f.t += dt;
  if (f.flashT > 0) f.flashT -= dt;
  if (f.specialCd > 0) f.specialCd -= dt;
  if (f.hpGhost > f.hp) f.hpGhost = Math.max(f.hp, f.hpGhost - f.maxHp * dt * 0.9);
  else if (f.hpGhost < f.hp) f.hpGhost = f.hp;

  if (f.state === 'ko' || f.state === 'win') {
    f.vx *= Math.pow(0.001, dt);
    integrate(f, dt, false, game);
    return;
  }

  // Hit / blockstun timers.
  if (f.state === 'hit' || f.state === 'blockstun') {
    const dur = f.state === 'blockstun' ? BLOCK_STUN : (f.hitstunT || 0.3);
    if (f.t >= dur) { f.state = 'idle'; f.t = 0; f.move = null; f.moveKind = null; }
    f.vx *= Math.pow(0.02, dt);
    integrate(f, dt, true, game);
    return;
  }

  // Attack states run their timeline.
  if (f.state === 'attack') {
    const total = attackTotal(f);
    if (f.t >= total) {
      f.state = 'idle'; f.t = 0; f.move = null; f.moveKind = null; f.vx = 0;
    } else {
      // Lunge impulse decays fast; dash specials keep speed while active.
      if (f.moveKind === 'special' && f.move.type === 'dash') {
        if (f.t < f.move.startup + f.move.active) {
          f.vx = f.facing * f.move.speed;
        } else {
          f.vx *= Math.pow(0.0001, dt);
        }
      } else {
        f.vx *= Math.pow(0.001, dt);
      }
      integrate(f, dt, true, game);
      return;
    }
  }

  // Neutral states: block, move, jump, attack.
  const wantBlock = ctl.down && f.onGround;
  if (wantBlock && f.state !== 'block') { f.state = 'block'; f.t = 0; }
  if (!wantBlock && f.state === 'block') { f.state = 'idle'; f.t = 0; }
  f.blockHeld = wantBlock;

  if (isNeutral(f)) {
    // Face the opponent while free to act.
    const dirTo = Math.sign(opp.x - f.x) || f.facing;
    f.facing = dirTo;

    if (ctl.up && f.onGround) {
      f.vy = f.def.jumpVel;
      f.onGround = false;
      f.state = 'idle'; f.t = 0;
      game.fx.dust(f.x, f.y, 6);
    } else if (tryStartAttack(f, opp, ctl)) {
      // attack started; facing locked at launch
    } else {
      const dir = (ctl.right ? 1 : 0) - (ctl.left ? 1 : 0);
      const speed = f.def.walkSpeed * (f.onGround ? 1 : 0.65);
      f.vx = dir * speed;
      if (dir !== 0) f.walkPhase += dt * 10;
      if (!f.onGround && Math.abs(f.vy) < 40 && f.y >= GROUND_Y) {
        // landing handled in integrate
      }
    }
  }

  integrate(f, dt, f.state === 'attack', game);
}

function integrate(f, dt, keepFacing, game) {
  // Horizontal walls.
  f.x += f.vx * dt;
  if (f.x < WALL_L + f.def.bodyW / 2) { f.x = WALL_L + f.def.bodyW / 2; f.vx = 0; }
  if (f.x > WALL_R - f.def.bodyW / 2) { f.x = WALL_R - f.def.bodyW / 2; f.vx = 0; }

  if (!f.onGround || f.vy !== 0) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= GROUND_Y) {
      const fell = f.vy;
      f.y = GROUND_Y; f.vy = 0; f.onGround = true;
      if (fell > 500) game.fx.dust(f.x, f.y, Math.min(10, Math.floor(fell / 120)));
    }
  }
}

// Push overlapping fighters apart so bodies never intersect.
export function separate(f1, f2) {
  const minDist = (f1.def.bodyW + f2.def.bodyW) / 2 + 6;
  const dx = f2.x - f1.x;
  if (Math.abs(dx) < minDist && Math.abs(f1.y - f2.y) < 120) {
    const push = (minDist - Math.abs(dx)) / 2 * (dx >= 0 ? 1 : -1);
    f1.x -= push; f2.x += push;
    f1.x = Math.max(WALL_L + f1.def.bodyW / 2, Math.min(WALL_R - f1.def.bodyW / 2, f1.x));
    f2.x = Math.max(WALL_L + f2.def.bodyW / 2, Math.min(WALL_R - f2.def.bodyW / 2, f2.x));
  }
}
