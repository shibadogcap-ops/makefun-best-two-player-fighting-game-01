// EMBER FIST — shared tuning constants: arena size, physics, move frames and
// fighter definitions. Everything gameplay reads from here so balance lives in
// one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 596;
export const WALL_L = 70;
export const WALL_R = 1210;

export const GRAVITY = 1900;          // px/s^2
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;       // best of 3
export const INTRO_SECONDS = 1.7;
export const KO_SLOWMO_SECONDS = 0.9; // real-time slow motion before banner phase ends
export const KO_HOLD_SECONDS = 1.6;   // banner hold before round resolution

// Damage numbers float for this long (seconds).
export const DMG_NUMBER_SECONDS = 0.8;

// Block chip damage: fraction of the hit that still lands through a guard.
export const BLOCK_CHIP = 0.15;
export const BLOCK_STUN = 0.28;

export const FIGHTER_DEFS = {
  ash: {
    key: 'ash',
    name: 'ASH',
    epithet: 'The Ember Knight',
    backstory: 'Last knight of the cinder order, he carries a forge-fire that never dies.',
    hp: 115,
    walkSpeed: 165,
    jumpVel: -660,
    bodyW: 36,
    bodyH: 158,
    palette: {
      skin: '#e8b48a', torso: '#a33327', trim: '#ff8a3d', dark: '#4a1f18',
      accent: '#ffd23f', weapon: '#d8d3c8', glow: '#ff6a2a',
    },
    special: { type: 'projectile', name: 'Cinder Bolt', cooldown: 4.5, startup: 0.22, active: 0.08, recover: 0.38, dmg: 12, speed: 470, radius: 14, color: '#ff8a3d' },
  },
  gale: {
    key: 'gale',
    name: 'GALE',
    epithet: 'The Storm Rogue',
    backstory: 'A storm-summoner who duels for coin and laughs when the thunder answers.',
    hp: 100,
    walkSpeed: 255,
    jumpVel: -720,
    bodyW: 32,
    bodyH: 136,
    palette: {
      skin: '#cfe8e4', torso: '#1d5f66', trim: '#37e0c8', dark: '#123a40',
      accent: '#7df9ff', weapon: '#c8f4ff', glow: '#37e0c8',
    },
    special: { type: 'dash', name: 'Gale Rush', cooldown: 3.4, startup: 0.06, active: 0.2, recover: 0.3, dmg: 10, speed: 860, color: '#7df9ff' },
  },
};

// Melee move table. Times are seconds. `reach` is the forward hit distance
// from the attacker's front edge. `lunge` is a forward velocity impulse.
export const MOVES = {
  jab: {
    name: 'Jab', startup: 0.07, active: 0.05, recover: 0.2,
    reach: 125, dmg: 6, hitstun: 0.2, knockback: 150, lunge: 120, chip: 1, shake: 0,
  },
  heavy: {
    name: 'Heavy', startup: 0.2, active: 0.07, recover: 0.42,
    reach: 138, dmg: 14, hitstun: 0.34, knockback: 430, lunge: 110, chip: 3, shake: 9,
  },
  sweep: {
    name: 'Sweep', startup: 0.26, active: 0.09, recover: 0.46,
    reach: 112, dmg: 9, hitstun: 0.32, knockback: 320, lunge: 60, chip: 0,
    beatsBlock: true, knockdown: true, shake: 5,
  },
  air: {
    name: 'Air Strike', startup: 0.04, active: 0.14, recover: 0.16,
    reach: 100, dmg: 7, hitstun: 0.24, knockback: 190, lunge: 40, chip: 1, shake: 0,
  },
};

export const PALETTE = {
  skyTop: '#1a1030', skyMid: '#4a2350', skyLow: '#b34a2e', horizon: '#ff9a4d',
  far: '#241722', mid: '#33202a', near: '#1c1218',
  wood: '#4a2c1c', woodDark: '#2e1a10', plank: '#5a3a24',
  lantern: '#ffb84d', ember: '#ff7a2a',
  hpGood: '#7de07d', hpMid: '#ffd23f', hpBad: '#ff5a4d',
  ui: '#f4e8d8', uiDim: '#b8a894',
};
