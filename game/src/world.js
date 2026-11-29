// The match: two fighters, a timer, best-of-three rounds, projectiles and
// hit sparks. Pure logic, no DOM: the same step function drives the live
// game, the CPU-vs-CPU tests and the fast-forward. All randomness comes
// from the seeded generator passed in, so a seeded fight replays exactly.

import {
  BLOCK_CHIP,
  BODY_HALF_WIDTH,
  FLOOR_Y,
  GRAVITY,
  INPUT,
  JUMP_SPEED,
  MOVES,
  PROJECTILE_DAMAGE,
  ROUND_TIME,
  ROUNDS_TO_WIN,
  STAGE_LEFT,
  STAGE_RIGHT,
  STEP_SECONDS,
  WALK_SPEED,
} from './config.js';
import {
  STATE_BLOCK,
  STATE_HIT,
  STATE_IDLE,
  STATE_JAB,
  STATE_JUMP,
  STATE_KICK,
  STATE_KO,
  STATE_SPECIAL,
  STATE_WALK,
  STATE_WIN,
  createFighter,
  currentMove,
  fighterReset,
  fighterStartAttack,
  fighterTakeHit,
  isAttacking,
  isBlocking,
  isBusy,
} from './fighter.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const INTRO_STEPS = 70;
const ROUND_END_STEPS = 150;
const FIGHT_BANNER_STEPS = 40;

export function createMatch(seed = 1) {
  const match = {
    seed,
    round: 1,
    phase: PHASE_INTRO,
    introT: INTRO_STEPS,
    fightT: 0,
    timer: ROUND_TIME,
    fighters: [createFighter(0, 440), createFighter(1, 840)],
    projectiles: [],
    particles: [],
    hitstop: 0,
    shake: 0,
    winner: -1,
    roundWinner: -1,
    roundEndT: 0,
    cpu: [false, false],
    mode: '2p',
    time: 0,
  };
  return match;
}

/** Reset the match for a fresh round, keeping rounds won and the round number. */
export function matchReset(match) {
  fighterReset(match.fighters[0], 440);
  fighterReset(match.fighters[1], 840);
  match.timer = ROUND_TIME;
  match.projectiles = [];
  match.particles = [];
  match.hitstop = 0;
  match.shake = 0;
  match.phase = PHASE_INTRO;
  match.introT = INTRO_STEPS;
  match.fightT = 0;
  match.roundWinner = -1;
  match.roundEndT = 0;
}

function spawnSparks(match, x, y, color, count, random) {
  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI * 2;
    const speed = 2 + random() * 6;
    match.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      life: 14 + Math.floor(random() * 10),
      maxLife: 24,
      color,
      size: 3 + random() * 4,
    });
  }
}

function updateParticles(match) {
  for (const p of match.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.3;
    p.life -= 1;
  }
  match.particles = match.particles.filter((p) => p.life > 0);
}

function endRound(match, winnerIndex) {
  if (match.phase !== PHASE_FIGHT) return;
  match.phase = PHASE_ROUND_END;
  match.roundWinner = winnerIndex;
  match.roundEndT = ROUND_END_STEPS;
  match.projectiles = [];
  if (winnerIndex >= 0) {
    const winner = match.fighters[winnerIndex];
    winner.roundsWon += 1;
    if (winner.state !== STATE_KO) {
      winner.state = STATE_WIN;
      winner.stateT = 0;
    }
    const loser = match.fighters[1 - winnerIndex];
    if (loser.hp <= 0 && loser.state !== STATE_KO) {
      loser.state = STATE_KO;
      loser.stateT = 0;
    }
  }
}

function endRoundByTime(match) {
  const [f0, f1] = match.fighters;
  if (f0.hp === f1.hp) {
    // A drawn round is replayed: nobody takes the round.
    endRound(match, -1);
    return;
  }
  endRound(match, f0.hp > f1.hp ? 0 : 1);
}

function applyMeleeHit(match, attacker, defender, move, random) {
  const dist = Math.abs(defender.x - attacker.x);
  const inFront = (defender.x - attacker.x) * attacker.facing > 0;
  const vertical = Math.abs(defender.y - attacker.y) < 130;
  if (!inFront || dist > move.reach || !vertical) return;
  const facingEachOther = (attacker.x - defender.x) * defender.facing > 0;
  if (isBlocking(defender) && facingEachOther) {
    fighterTakeHit(defender, 0, {
      blocked: true,
      chip: BLOCK_CHIP,
      knockback: move.knockback,
    });
    attacker.meter = Math.min(100, attacker.meter + 4);
    match.hitstop = 2;
    spawnSparks(match, defender.x - defender.facing * 30, defender.y - 118, '#ffe9a8', 6, random);
    return;
  }
  const result = fighterTakeHit(defender, move.damage, {
    knockback: move.knockback * attacker.facing,
    hitstun: move.hitstun,
  });
  attacker.meter = Math.min(100, attacker.meter + move.meterGain);
  defender.meter = Math.min(100, defender.meter + 4);
  match.hitstop = move.hitstop;
  match.shake = Math.min(10, 4 + move.damage);
  spawnSparks(
    match,
    defender.x - attacker.facing * 24,
    defender.y - 118,
    attacker.def.specialColor,
    10,
    random,
  );
  if (result === 'ko') endRound(match, attacker.index);
}

function updateFighter(match, fighter, foe, bits, random) {
  fighter.stateT += 1;
  if (fighter.blockstun > 0) fighter.blockstun -= 1;

  // A KO'd fighter just slides to a stop.
  if (fighter.state === STATE_KO || fighter.state === STATE_WIN) {
    fighter.vx *= 0.8;
    fighter.x += fighter.vx;
    fighter.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, fighter.x));
    return;
  }

  // Hitstun: no input, count down, then back to idle.
  if (fighter.state === STATE_HIT) {
    fighter.hitstun -= 1;
    fighter.x += fighter.vx;
    fighter.vx *= 0.85;
    fighter.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, fighter.x));
    if (fighter.hitstun <= 0) {
      fighter.state = STATE_IDLE;
      fighter.stateT = 0;
      fighter.vx = 0;
    }
    return;
  }

  // Attacks: advance the move, strike on the first active frame, recover.
  if (isAttacking(fighter)) {
    const move = currentMove(fighter);
    const total = move.startup + move.active + move.recovery;
    if (!fighter.hasHit && fighter.stateT >= move.startup && fighter.stateT < move.startup + move.active) {
      fighter.hasHit = true;
      if (fighter.state === STATE_SPECIAL) {
        match.projectiles.push({
          x: fighter.x + fighter.facing * 56,
          y: fighter.y - 118,
          vx: fighter.facing * MOVES.special.projectileSpeed,
          owner: fighter.index,
          damage: PROJECTILE_DAMAGE,
          color: fighter.def.specialColor,
          life: 240,
        });
        spawnSparks(match, fighter.x + fighter.facing * 56, fighter.y - 118, fighter.def.specialColor, 8, random);
      } else {
        applyMeleeHit(match, fighter, foe, move, random);
      }
    }
    if (fighter.stateT >= total) {
      fighter.state = STATE_IDLE;
      fighter.stateT = 0;
      fighter.attack = null;
    }
    return;
  }

  // Grounded fighters always turn to face the foe.
  if (fighter.grounded) {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  const prev = fighter.prevInput;
  fighter.prevInput = bits;
  const pressed = bits & ~prev;

  // Blocking: hold guard while grounded and facing the foe.
  if (fighter.state === STATE_BLOCK) {
    if ((bits & INPUT.BLOCK) !== 0 && fighter.grounded && fighter.blockstun <= 0) return;
    fighter.state = STATE_IDLE;
    fighter.stateT = 0;
  }

  // New attacks, on the button's rising edge.
  if ((pressed & INPUT.JAB) !== 0) {
    if (fighterStartAttack(fighter, STATE_JAB)) return;
  }
  if ((pressed & INPUT.KICK) !== 0) {
    if (fighterStartAttack(fighter, STATE_KICK)) return;
  }
  if ((pressed & INPUT.SPECIAL) !== 0) {
    if (fighterStartAttack(fighter, STATE_SPECIAL)) return;
  }
  if ((bits & INPUT.BLOCK) !== 0 && fighter.grounded) {
    fighter.state = STATE_BLOCK;
    fighter.stateT = 0;
    fighter.vx = 0;
    return;
  }

  // Walking.
  let move = 0;
  if ((bits & INPUT.LEFT) !== 0) move -= 1;
  if ((bits & INPUT.RIGHT) !== 0) move += 1;
  if (move !== 0 && fighter.grounded) {
    fighter.vx = move * WALK_SPEED;
    fighter.state = STATE_WALK;
  } else if (fighter.grounded) {
    fighter.vx = 0;
    fighter.state = STATE_IDLE;
  }

  // Jumping, on the button's rising edge.
  if ((pressed & INPUT.JUMP) !== 0 && fighter.grounded) {
    fighter.vy = JUMP_SPEED;
    fighter.grounded = false;
    fighter.state = STATE_JUMP;
    fighter.stateT = 0;
  }

  // Physics.
  fighter.x += fighter.vx;
  if (!fighter.grounded) {
    fighter.y += fighter.vy;
    fighter.vy += GRAVITY;
    if (fighter.y >= FLOOR_Y) {
      fighter.y = FLOOR_Y;
      fighter.vy = 0;
      fighter.grounded = true;
      fighter.state = STATE_IDLE;
      fighter.stateT = 0;
    }
  }
  fighter.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, fighter.x));
}

function separateBodies(match) {
  const [f0, f1] = match.fighters;
  if (f0.state === STATE_KO || f1.state === STATE_KO) return;
  if (Math.abs(f0.y - f1.y) > 130) return;
  const minDist = BODY_HALF_WIDTH * 2;
  const dx = f1.x - f0.x;
  if (Math.abs(dx) >= minDist) return;
  const push = (minDist - Math.abs(dx)) / 2;
  const dir = dx >= 0 ? 1 : -1;
  f0.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f0.x - push * dir));
  f1.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f1.x + push * dir));
}

function updateProjectiles(match, random) {
  for (const p of match.projectiles) {
    p.x += p.vx;
    p.life -= 1;
    const foe = match.fighters[1 - p.owner];
    if (foe.state !== STATE_KO && Math.abs(p.x - foe.x) < 44 && p.y > foe.y - 150 && p.y < foe.y + 4) {
      const facingEachOther = (match.fighters[p.owner].x - foe.x) * foe.facing > 0;
      if (isBlocking(foe) && facingEachOther) {
        fighterTakeHit(foe, 0, { blocked: true, chip: BLOCK_CHIP, knockback: 4 });
        match.hitstop = 2;
      } else {
        const result = fighterTakeHit(foe, p.damage, {
          knockback: 6 * Math.sign(p.vx),
          hitstun: 16,
        });
        match.hitstop = 6;
        match.shake = 8;
        spawnSparks(match, p.x, p.y, p.color, 12, random);
        if (result === 'ko') endRound(match, p.owner);
      }
      p.life = 0;
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < 1320);
}

/** Advance the match one 1/60s step. `inputs` is [bitsP1, bitsP2]. */
export function matchStep(match, inputs, random) {
  match.time += 1;
  if (match.shake > 0.2) match.shake *= 0.85;
  else match.shake = 0;

  if (match.phase === PHASE_INTRO) {
    match.introT -= 1;
    updateParticles(match);
    if (match.introT <= 0) {
      match.phase = PHASE_FIGHT;
      match.fightT = FIGHT_BANNER_STEPS;
    }
    return;
  }
  if (match.phase === PHASE_ROUND_END) {
    match.roundEndT -= 1;
    updateParticles(match);
    if (match.roundEndT <= 0) {
      const winner = match.roundWinner;
      if (winner >= 0 && match.fighters[winner].roundsWon >= ROUNDS_TO_WIN) {
        match.phase = PHASE_MATCH_END;
        match.winner = winner;
      } else {
        match.round += 1;
        matchReset(match);
      }
    }
    return;
  }
  if (match.phase === PHASE_MATCH_END) {
    updateParticles(match);
    return;
  }

  // PHASE_FIGHT
  if (match.fightT > 0) match.fightT -= 1;
  match.timer -= STEP_SECONDS;
  if (match.timer <= 0) {
    match.timer = 0;
    endRoundByTime(match);
    return;
  }
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    updateParticles(match);
    return;
  }
  const [f0, f1] = match.fighters;
  updateFighter(match, f0, f1, inputs[0] || 0, random);
  if (match.phase !== PHASE_FIGHT) return;
  updateFighter(match, f1, f0, inputs[1] || 0, random);
  if (match.phase !== PHASE_FIGHT) return;
  separateBodies(match);
  updateProjectiles(match, random);
  updateParticles(match);
}

/**
 * A simple CPU brain: approach from far away, strike up close, guard when
 * the foe winds up, and spend meter on a projectile now and then. All of its
 * choices come from the seeded generator, so it replays deterministically.
 */
export function cpuActions(match, self, foe, random) {
  if (match.phase !== PHASE_FIGHT) return 0;
  if (isBusy(self) || !self.grounded) return 0;
  if (self.blockstun > 0) return INPUT.BLOCK;
  const dist = Math.abs(foe.x - self.x);
  const toward = foe.x > self.x ? INPUT.RIGHT : INPUT.LEFT;
  const away = foe.x > self.x ? INPUT.LEFT : INPUT.RIGHT;
  const r = random();

  if (isAttacking(foe) && dist < 230 && r < 0.35) return INPUT.BLOCK;
  if (dist > 200) {
    if (r < 0.7) return toward;
    if (r < 0.76 && self.meter >= MOVES.special.cost) return INPUT.SPECIAL;
    if (r < 0.82) return toward | INPUT.JUMP;
    return toward;
  }
  if (dist > 165) {
    if (r < 0.55) return toward;
    if (r < 0.62 && self.meter >= MOVES.special.cost) return INPUT.SPECIAL;
    if (r < 0.7) return away;
    return toward;
  }
  if (r < 0.36) return INPUT.JAB;
  if (r < 0.53) return INPUT.KICK;
  if (r < 0.61 && self.meter >= MOVES.special.cost) return INPUT.SPECIAL;
  if (r < 0.7) return INPUT.BLOCK;
  if (r < 0.8) return away;
  return toward;
}
