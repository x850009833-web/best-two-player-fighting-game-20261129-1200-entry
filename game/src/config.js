// Ember Clash — shared tuning and fighter definitions.
// Everything the match logic and the renderer agree on lives here, so a
// balance tweak is one number in one place.

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;
export const FLOOR_Y = 600;
export const STAGE_LEFT = 56;
export const STAGE_RIGHT = 1224;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 0.9;
export const JUMP_SPEED = -16.5;
export const WALK_SPEED = 4.4;
export const BODY_HALF_WIDTH = 34;
export const BODY_HEIGHT = 150;

// One step of simulation is 1/60 of a second.
export const STEP_SECONDS = 1 / 60;

// Input bit flags. One bitmask per fighter per step.
export const INPUT = {
  LEFT: 1,
  RIGHT: 2,
  JUMP: 4,
  BLOCK: 8,
  JAB: 16,
  KICK: 32,
  SPECIAL: 64,
};

// Moves: distinct reach, speed and recovery, so each one is a real choice.
// reach is the centre-to-centre distance at which the move still connects.
export const MOVES = {
  jab: {
    damage: 5,
    startup: 4,
    active: 3,
    recovery: 9,
    reach: 132,
    hitstop: 5,
    knockback: 4,
    hitstun: 14,
    meterGain: 8,
  },
  kick: {
    damage: 8,
    startup: 9,
    active: 4,
    recovery: 15,
    reach: 162,
    hitstop: 8,
    knockback: 8,
    hitstun: 20,
    meterGain: 10,
  },
  special: {
    damage: 10,
    startup: 12,
    active: 2,
    recovery: 20,
    reach: 0,
    hitstop: 6,
    knockback: 6,
    hitstun: 16,
    meterGain: 10,
    cost: 50,
    projectileSpeed: 9,
  },
};

export const BLOCK_CHIP = 1;
export const BLOCKSTUN = 10;
export const PROJECTILE_DAMAGE = 10;

// The two fighters. Original characters, drawn procedurally: a flame
// brawler from the lantern rooftops against a tide caller from the harbour.
export const FIGHTERS = [
  {
    name: 'EMBER',
    title: 'Flame of the Rooftops',
    skin: '#f2b28a',
    hair: '#ff5a1f',
    hairDark: '#c22e00',
    top: '#d92626',
    topDark: '#8f1414',
    pants: '#3a2a1e',
    accent: '#ffb347',
    sash: '#ffd23f',
    specialColor: '#ff7a1a',
    specialName: 'Ember Bolt',
  },
  {
    name: 'TIDE',
    title: 'Caller of the Harbour',
    skin: '#e8c39a',
    hair: '#1f7ae0',
    hairDark: '#0d4d99',
    top: '#1f6fd6',
    topDark: '#123f7d',
    pants: '#17324f',
    accent: '#5ad1e6',
    sash: '#7ef0d4',
    specialColor: '#2fb7ff',
    specialName: 'Tide Surge',
  },
];
