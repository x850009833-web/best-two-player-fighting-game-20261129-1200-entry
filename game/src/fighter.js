// One fighter's state. A fighter is a small state machine: idle, walk,
// jump, block, one of the three attacks, hit, ko, or win. The match step
// drives it; this module owns the fighter's own transitions and damage.

import {
  BODY_HALF_WIDTH,
  BODY_HEIGHT,
  FIGHTERS,
  FLOOR_Y,
  MOVES,
} from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_BLOCK = 'block';
export const STATE_JAB = 'jab';
export const STATE_KICK = 'kick';
export const STATE_SPECIAL = 'special';
export const STATE_HIT = 'hit';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

export const ATTACK_STATES = [STATE_JAB, STATE_KICK, STATE_SPECIAL];

export function createFighter(index, x) {
  const def = FIGHTERS[index];
  return {
    index,
    def,
    x,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing: index === 0 ? 1 : -1,
    grounded: true,
    hp: 100,
    meter: 0,
    roundsWon: 0,
    state: STATE_IDLE,
    stateT: 0,
    attack: null,
    hasHit: false,
    prevInput: 0,
    blockstun: 0,
    hitstun: 0,
    width: BODY_HALF_WIDTH * 2,
    height: BODY_HEIGHT,
  };
}

/** True while the fighter is holding a guard that can block. */
export function isBlocking(fighter) {
  return fighter.state === STATE_BLOCK && fighter.grounded && fighter.blockstun <= 0;
}

/** True while the fighter is mid-attack. */
export function isAttacking(fighter) {
  return ATTACK_STATES.includes(fighter.state);
}

/** True while the fighter cannot act (hit, KO, or an attack in progress). */
export function isBusy(fighter) {
  return (
    fighter.state === STATE_HIT ||
    fighter.state === STATE_KO ||
    fighter.state === STATE_WIN ||
    isAttacking(fighter)
  );
}

/** The move data for the fighter's current attack, or null. */
export function currentMove(fighter) {
  if (fighter.state === STATE_JAB) return MOVES.jab;
  if (fighter.state === STATE_KICK) return MOVES.kick;
  if (fighter.state === STATE_SPECIAL) return MOVES.special;
  return null;
}

/** Start an attack. Returns false when the fighter cannot attack. */
export function fighterStartAttack(fighter, state) {
  if (!fighter.grounded) return false;
  if (isBusy(fighter)) return false;
  if (state === STATE_SPECIAL && fighter.meter < MOVES.special.cost) return false;
  if (state === STATE_SPECIAL) fighter.meter -= MOVES.special.cost;
  fighter.state = state;
  fighter.stateT = 0;
  fighter.attack = state;
  fighter.hasHit = false;
  fighter.vx = 0;
  return true;
}

/**
 * Apply a hit to a fighter. Blocking turns it into chip damage and a short
 * guard stun; otherwise the fighter takes full damage, hitstun and knockback.
 * Returns 'blocked', 'hit', or 'ko'.
 */
export function fighterTakeHit(fighter, damage, options = {}) {
  const { blocked = false, knockback = 0, hitstun = 0, chip = 0 } = options;
  if (fighter.state === STATE_KO) return 'ko';
  if (blocked) {
    fighter.hp = Math.max(0, fighter.hp - chip);
    fighter.blockstun = 10;
    fighter.vx = knockback * 0.4;
    if (fighter.hp <= 0) {
      fighter.state = STATE_KO;
      fighter.stateT = 0;
      return 'ko';
    }
    return 'blocked';
  }
  fighter.hp = Math.max(0, fighter.hp - damage);
  fighter.vx = knockback;
  if (fighter.hp <= 0) {
    fighter.state = STATE_KO;
    fighter.stateT = 0;
    fighter.hitstun = 0;
    return 'ko';
  }
  fighter.state = STATE_HIT;
  fighter.stateT = 0;
  fighter.hitstun = hitstun;
  fighter.attack = null;
  return 'hit';
}

/** Reset a fighter for a fresh round, keeping rounds won. */
export function fighterReset(fighter, x) {
  fighter.x = x;
  fighter.y = FLOOR_Y;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = fighter.index === 0 ? 1 : -1;
  fighter.grounded = true;
  fighter.hp = 100;
  fighter.meter = 0;
  fighter.state = STATE_IDLE;
  fighter.stateT = 0;
  fighter.attack = null;
  fighter.hasHit = false;
  fighter.prevInput = 0;
  fighter.blockstun = 0;
  fighter.hitstun = 0;
}
