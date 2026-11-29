// Visual effects: hit sparks, block clinks, dust, KO blasts, floating damage
// numbers, and ambient forge embers. All particles are seeded-random so ?seed=
// makes screenshot scenes reproducible.

import { VIEW_W, VIEW_H, DMG_NUMBER_SECONDS } from './config.js';

export class Fx {
  constructor(rng) {
    this.rng = rng;
    this.parts = [];   // {x,y,vx,vy,life,max,size,color,grav,drag}
    this.numbers = []; // {x,y,life,text,color,chip}
    this.ambient = [];
    for (let i = 0; i < 40; i++) {
      this.ambient.push({
        x: rng.range(0, VIEW_W), y: rng.range(0, VIEW_H),
        s: rng.range(1, 3), v: rng.range(8, 30),
        ph: rng.range(0, Math.PI * 2),
      });
    }
  }

  spawn(p) { this.parts.push(p); }

  hitSpark(x, y, color) {
    for (let i = 0; i < 14; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(120, 420);
      this.spawn({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0, max: this.rng.range(0.18, 0.4), size: this.rng.range(2, 4.5),
        color: this.rng.pick([color, '#fff2c8', '#ffdf9a']), grav: 900, drag: 4,
      });
    }
  }

  blockSpark(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + this.rng.range(-1.2, 1.2);
      const sp = this.rng.range(160, 380);
      this.spawn({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0, max: this.rng.range(0.12, 0.28), size: this.rng.range(1.5, 3),
        color: this.rng.pick(['#bfe9ff', '#e8fbff', color]), grav: 500, drag: 6,
      });
    }
  }

  dust(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      this.spawn({
        x: x + this.rng.range(-14, 14), y: y - this.rng.range(0, 6),
        vx: this.rng.range(-90, 90), vy: this.rng.range(-140, -30),
        life: 0, max: this.rng.range(0.3, 0.7), size: this.rng.range(3, 7),
        color: 'rgba(160,130,105,0.55)', grav: -60, drag: 3,
      });
    }
  }

  emberBurst(x, y, color = '#ff8a3d') {
    for (let i = 0; i < 22; i++) {
      const a = this.rng.range(-Math.PI, 0);
      const sp = this.rng.range(80, 380);
      this.spawn({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0, max: this.rng.range(0.4, 0.9), size: this.rng.range(2, 5),
        color: this.rng.pick([color, '#ffd23f', '#ff5a2a']), grav: -140, drag: 2,
      });
    }
  }

  dmgNumber(x, y, amount, color, chip) {
    this.numbers.push({
      x, y, life: 0, max: DMG_NUMBER_SECONDS,
      text: chip ? `${amount}` : `${amount}`,
      color, chip,
    });
  }

  update(dt, time) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life += dt;
      if (p.life >= p.max) { this.parts.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      const dr = Math.exp(-p.drag * dt);
      p.vx *= dr; p.vy *= dr;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i];
      n.life += dt; n.y -= 60 * dt;
      if (n.life >= n.max) this.numbers.splice(i, 1);
    }
    for (const e of this.ambient) {
      e.y -= e.v * dt;
      e.x += Math.sin(time * 0.7 + e.ph) * 12 * dt;
      if (e.y < -10) { e.y = VIEW_H + 10; e.x = this.rng.range(0, VIEW_W); }
    }
  }

  drawWorld(ctx) {
    // Ambient forge embers rising through the arena.
    for (const e of this.ambient) {
      const a = 0.25 + 0.2 * Math.sin(e.ph + e.y * 0.02);
      ctx.fillStyle = `rgba(255,140,60,${a.toFixed(3)})`;
      ctx.fillRect(e.x, e.y, e.s, e.s);
    }
  }

  drawFront(ctx) {
    // Impact particles and damage numbers, drawn above the fighters.
    for (const p of this.parts) {
      const k = 1 - p.life / p.max;
      ctx.globalAlpha = Math.max(0, k) * 0.9;
      ctx.fillStyle = p.color;
      const s = p.size * (0.5 + k);
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    for (const n of this.numbers) {
      const k = 1 - n.life / n.max;
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.font = `800 ${n.chip ? 22 : 26}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,5,10,0.8)';
      ctx.strokeText(n.text, n.x, n.y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.x, n.y);
    }
    ctx.globalAlpha = 1;
  }
}
