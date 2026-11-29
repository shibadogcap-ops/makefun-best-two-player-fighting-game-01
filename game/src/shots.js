// Deterministic screenshot staging for ?shot=title|fight|ko|rematch&seed=N.
// Each scene is posed directly (no key presses needed) and then frozen so the
// coordinator's capture always sees the same frame.

import { resetForRound } from './fighters.js';

export function stageShot(game, name) {
  const [p1, p2] = game.fighters;
  game.paused = false;
  game.projectiles.length = 0;
  game.fx.parts.length = 0;
  game.fx.numbers.length = 0;

  switch (name) {
    case 'title':
      game.state = 'title';
      game.frozen = true;
      break;

    case 'fight': {
      game.state = 'fight';
      game.round = 1;
      game.timer = 47.3;
      resetForRound(p1, 500);
      resetForRound(p2, 780);
      p1.facing = 1; p2.facing = -1;
      p1.hp = 82; p1.hpGhost = 96;
      p2.hp = 71; p2.hpGhost = 88;
      // Mid-exchange: Ash's heavy is landing on Gale.
      p1.state = 'attack';
      p1.move = { name: 'Heavy', startup: 0.2, active: 0.07, recover: 0.42, reach: 138, dmg: 14, hitstun: 0.34, knockback: 430, lunge: 110, chip: 3, shake: 9 };
      p1.moveKind = 'heavy'; p1.t = 0.21; p1.hitDone = true;
      p2.state = 'hit'; p2.t = 0.05; p2.hitstunT = 0.34;
      p2.vx = -260;
      game.fx.hitSpark((p1.x + p2.x) / 2, Math.min(p1.y, p2.y) - 60, p1.def.palette.glow);
      game.fx.dmgNumber((p1.x + p2.x) / 2, p2.y - p2.def.bodyH - 20, 14, '#ffd9a0', false);
      game.shake = 6;
      game.frozen = true;
      break;
    }

    case 'ko': {
      game.state = 'ko';
      game.round = 2;
      game.timer = 42.7; // frozen at the moment of the KO, not reset to 1:00
      game.koT = 0.4;
      resetForRound(p1, 560);
      resetForRound(p2, 760);
      p2.hp = 0;
      p2.state = 'ko'; p2.t = 0.4; p2.vx = -320; p2.vy = -200; p2.onGround = false;
      p1.state = 'win'; p1.t = 0;
      p1.facing = 1;
      game.lastWinner = p1;
      game.lastLoser = p2;
      game.fx.emberBurst(p2.x, p2.y - 60, p2.def.palette.glow);
      game.shake = 10;
      game.frozen = true;
      break;
    }

    case 'rematch': {
      game.state = 'win';
      game.round = 3;
      resetForRound(p1, 500);
      resetForRound(p2, 800);
      p1.wins = 2; p2.wins = 1;
      p1.state = 'win'; p1.facing = 1;
      p2.state = 'idle'; p2.facing = -1;
      game.lastWinner = p1;
      game.lastLoser = p2;
      game.frozen = true;
      break;
    }

    default:
      game.state = 'title';
      game.frozen = true;
  }
  game.time = 1.2;
}
