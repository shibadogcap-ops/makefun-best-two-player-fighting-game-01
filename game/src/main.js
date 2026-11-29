// EMBER FIST — boot and game loop. Owns the match state machine
// (title -> intro -> fight -> ko -> roundend -> win), the round timer, hitstop,
// screen shake, pause and mute, canvas scaling and the ?shot= screenshot hooks.

import {
  VIEW_W, VIEW_H, FIGHTER_DEFS, ROUND_SECONDS,
  INTRO_SECONDS, KO_SLOWMO_SECONDS, KO_HOLD_SECONDS, ROUNDS_TO_WIN,
} from './config.js';
import { makeRng } from './rng.js';
import { Input } from './input.js';
import { createFighter, resetForRound, updateFighter } from './fighters.js';
import { updateCombat } from './combat.js';
import { Fx } from './fx.js';
import { AudioSys } from './audio.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    this.fitCanvas();
    window.addEventListener('resize', () => this.fitCanvas());

    const seed = Number(params.get('seed') || 1) >>> 0;
    this.rng = makeRng(seed);
    this.fx = new Fx(this.rng);
    this.audio = new AudioSys();
    this.input = new Input();
    this.input.attach(window);

    this.fighters = [
      createFighter(FIGHTER_DEFS.ash, 1, 460),
      createFighter(FIGHTER_DEFS.gale, 2, 820),
    ];
    this.projectiles = [];

    this.state = 'title'; // title|intro|fight|ko|roundend|win
    this.paused = false;
    this.frozen = false;   // screenshot staging freezes the sim
    this.round = 1;
    this.timer = ROUND_SECONDS;
    this.introT = 0;
    this.koT = 0;
    this.koSlow = KO_SLOWMO_SECONDS;
    this.koHold = KO_HOLD_SECONDS;
    this.roundEndT = 0;
    this.bannerT = 0;
    this.time = 0;
    this.lastWinner = null;
    this.lastLoser = null;
    this.hitstop = 0;
    this.shake = 0;

    // Audio may only start after a user gesture.
    const gesture = () => { this.audio.ensure(); };
    window.addEventListener('keydown', gesture, { once: false });
    window.addEventListener('pointerdown', gesture);

    const shot = params.get('shot');
    if (shot) stageShot(this, shot);

    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  fitCanvas() {
    const s = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
    this.canvas.style.width = `${Math.floor(VIEW_W * s)}px`;
    this.canvas.style.height = `${Math.floor(VIEW_H * s)}px`;
  }

  addShake(m) { this.shake = Math.min(16, this.shake + m); }
  addHitstop(s) { this.hitstop = Math.max(this.hitstop, s); }

  startMatch() {
    for (const f of this.fighters) f.wins = 0;
    this.round = 1;
    this.beginRound();
    this.audio.ui();
  }

  beginRound() {
    this.projectiles.length = 0;
    this.fx.parts.length = 0;
    resetForRound(this.fighters[0], 460);
    resetForRound(this.fighters[1], 820);
    this.timer = ROUND_SECONDS;
    this.introT = 0;
    this.bannerT = 0;
    this.state = 'intro';
    this.audio.setMusic('fight');
  }

  resolveRound(winner) {
    this.lastWinner = winner;
    this.lastLoser = winner === this.fighters[0] ? this.fighters[1] : this.fighters[0];
    winner.wins += 1;
    winner.state = 'win';
    winner.t = 0;
    this.roundEndT = 0;
    this.bannerT = 0;
    if (winner.wins >= ROUNDS_TO_WIN) {
      this.state = 'win';
      this.audio.setMusic('menu');
      this.audio.ui();
    } else {
      this.round += 1;
      this.state = 'roundend';
      this.audio.ui();
    }
  }

  onKnockout(winner) {
    if (this.state === 'ko') return; // double KO: first call already resolved it
    this.lastWinner = winner;
    this.lastLoser = winner === this.fighters[0] ? this.fighters[1] : this.fighters[0];
    winner.state = 'win';
    winner.t = 0;
    this.state = 'ko';
    this.koT = 0;
    this.bannerT = 0;
    this.addShake(14);
    this.addHitstop(0.12);
    this.audio.ko();
  }

  timeUp() {
    const [a, b] = this.fighters;
    if (a.hp === b.hp) {
      // Perfectly even: replay the round.
      this.beginRound();
      return;
    }
    this.resolveRound(a.hp > b.hp ? a : b);
  }

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    let dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.frozen) {
      this.render();
      return;
    }
    this.time += dt;

    // Global keys.
    if (this.input.global('mute')) {
      this.audio.ensure();
      this.audio.setMuted(!this.audio.muted);
    }
    const inFight = ['intro', 'fight', 'ko', 'roundend'].includes(this.state);
    if (this.input.global('pause') && inFight) {
      this.paused = !this.paused;
      this.audio.ui();
    }

    if (this.paused) {
      this.input.endFrame();
      this.render();
      return;
    }

    // Hitstop freezes the whole sim for a few frames.
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this.input.endFrame();
      this.render();
      return;
    }

    const ctl1 = this.input.player(1);
    const ctl2 = this.input.player(2);

    switch (this.state) {
      case 'title':
        if (this.input.global('confirm')) this.startMatch();
        this.audio.setMusic('menu');
        break;

      case 'intro':
        this.introT += dt;
        this.bannerT = this.introT;
        if (this.introT >= INTRO_SECONDS * 0.55 && !this._sting) {
          this._sting = true;
          this.audio.fightSting();
        }
        if (this.introT >= INTRO_SECONDS) {
          this._sting = false;
          this.state = 'fight';
          this.bannerT = 0;
        }
        break;

      case 'fight': {
        this.timer -= dt;
        if (this.timer <= 0) { this.timer = 0; this.timeUp(); break; }
        updateFighter(this.fighters[0], this.fighters[1], ctl1, dt, this);
        updateFighter(this.fighters[1], this.fighters[0], ctl2, dt, this);
        updateCombat(this, dt);
        break;
      }

      case 'ko': {
        this.koT += dt;
        this.bannerT = this.koT;
        const slow = this.koT < this.koSlow ? 0.22 : 1;
        const wdt = dt * slow;
        updateFighter(this.fighters[0], this.fighters[1], { left: 0, right: 0, up: 0, down: 0, jab: 0, heavy: 0, special: 0 }, wdt, this);
        updateFighter(this.fighters[1], this.fighters[0], { left: 0, right: 0, up: 0, down: 0, jab: 0, heavy: 0, special: 0 }, wdt, this);
        updateCombat(this, wdt);
        if (this.koT >= this.koSlow + this.koHold) this.resolveRound(this.lastWinner);
        break;
      }

      case 'roundend':
        this.roundEndT += dt;
        this.bannerT = this.roundEndT;
        // Let the winner pose and loser settle.
        updateFighter(this.fighters[0], this.fighters[1], { left: 0, right: 0, up: 0, down: 0, jab: 0, heavy: 0, special: 0 }, dt, this);
        updateFighter(this.fighters[1], this.fighters[0], { left: 0, right: 0, up: 0, down: 0, jab: 0, heavy: 0, special: 0 }, dt, this);
        if (this.roundEndT >= 2.2) this.beginRound();
        break;

      case 'win':
        updateFighter(this.fighters[0], this.fighters[1], { left: 0, right: 0, up: 0, down: 0, jab: 0, heavy: 0, special: 0 }, dt, this);
        updateFighter(this.fighters[1], this.fighters[0], { left: 0, right: 0, up: 0, down: 0, jab: 0, heavy: 0, special: 0 }, dt, this);
        if (this.input.global('confirm')) this.startMatch();
        break;
    }

    // Win screen: Esc returns to title.
    if (this.state === 'win' && this.input.pressed('Escape')) {
      this.state = 'title';
      this.audio.setMusic('menu');
    }

    this.fx.update(dt, this.time);
    this.audio.update();
    this.shake = Math.max(0, this.shake - dt * 26);
    this.input.endFrame();
    this.render();
  }

  render() {
    drawGame(this.ctx, this);
  }
}

const canvas = document.getElementById('game');
new Game(canvas);
