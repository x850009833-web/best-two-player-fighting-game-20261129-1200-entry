// Staged scenes for the entry's screenshots. Each one sets a fresh seeded
// match into a fixed, readable pose — a real render of the game's own code,
// never an edited or borrowed image. The query is ?shot=<name>&seed=<n>.

import { STATE_JAB, STATE_KO, STATE_WIN } from './fighter.js';
import { PHASE_FIGHT, PHASE_ROUND_END, createMatch, matchStep } from './world.js';
import { makeRandom } from './random.js';
import { MOVES } from './config.js';

/**
 * Stage one scene. Returns { screen, match } for the game to render frozen.
 * screen is 'title' for the title shot, 'play' for the rest.
 */
export function stageShot(name, seed = 1) {
  const random = makeRandom(seed);
  if (name === 'title') {
    return { screen: 'title', match: null };
  }
  const match = createMatch(seed);
  match.phase = PHASE_FIGHT;
  match.fightT = 0;
  const [f0, f1] = match.fighters;

  if (name === 'fight') {
    // Mid-exchange: Ember's jab is out, Tide is reeling, sparks flying.
    match.timer = 47;
    f0.x = 560; f1.x = 660;
    f0.hp = 100; f1.hp = 78;
    f0.meter = 62; f1.meter = 34;
    f0.state = STATE_JAB;
    f0.stateT = MOVES.jab.startup;
    f0.hasHit = true;
    f1.state = 'hit';
    f1.stateT = 2;
    f1.hitstun = 12;
    match.particles.push(
      { x: 636, y: 478, vx: 3, vy: -3, life: 20, maxLife: 24, color: '#ff7a1a', size: 6 },
      { x: 646, y: 468, vx: -4, vy: -2, life: 18, maxLife: 24, color: '#ffe66d', size: 5 },
      { x: 630, y: 488, vx: 2, vy: 2, life: 16, maxLife: 24, color: '#ff7a1a', size: 4 },
      { x: 656, y: 482, vx: -2, vy: -4, life: 22, maxLife: 24, color: '#ffffff', size: 3 },
    );
    match.shake = 0;
    return { screen: 'play', match };
  }

  if (name === 'fireball') {
    // Ember's special is racing across the stage at Tide.
    match.timer = 32;
    f0.x = 380; f1.x = 880;
    f0.hp = 64; f1.hp = 71;
    f0.meter = 50; f1.meter = 88;
    f0.state = 'special';
    f0.stateT = MOVES.special.startup + MOVES.special.active + 4;
    match.projectiles.push({
      x: 640, y: 482, vx: 9, owner: 0, damage: 10, color: f0.def.specialColor, life: 200,
    });
    f1.state = 'block';
    return { screen: 'play', match };
  }

  if (name === 'ko') {
    // The round is over: Tide is down, Ember stands victorious, K.O. up.
    match.phase = PHASE_ROUND_END;
    match.roundWinner = 0;
    match.timer = 12;
    f0.x = 600; f1.x = 720;
    f0.hp = 58; f1.hp = 0;
    f0.meter = 40; f1.meter = 20;
    f0.roundsWon = 1;
    f0.state = STATE_WIN;
    f1.state = STATE_KO;
    match.particles.push(
      { x: 700, y: 475, vx: 4, vy: -4, life: 20, maxLife: 24, color: '#ff7a1a', size: 6 },
      { x: 716, y: 465, vx: -3, vy: -3, life: 18, maxLife: 24, color: '#ffe66d', size: 5 },
      { x: 690, y: 487, vx: 2, vy: 1, life: 16, maxLife: 24, color: '#ff5340', size: 4 },
    );
    return { screen: 'play', match };
  }

  // Unknown shot name: a plain mid-fight frame.
  match.timer = 55;
  f0.x = 500; f1.x = 780;
  return { screen: 'play', match };
}
