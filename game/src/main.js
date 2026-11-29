// Ember Clash — entry point. Owns the canvas, the game loop, the screens
// (title / play), keyboard and mouse input, and the small debug handle the
// local tests drive (window.__ember). The match itself lives in world.js.

import { INPUT } from './config.js';
import { createInput } from './input.js';
import { drawMatch, drawTitle } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, isMuted, setMuted, sfx } from './audio.js';
import { makeRandom } from './random.js';
import {
  PHASE_FIGHT,
  PHASE_MATCH_END,
  cpuActions,
  createMatch,
  matchStep,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();

const BUTTONS = [
  { label: '1p', x: 420, y: 415, w: 440, h: 55 },
  { label: '2p', x: 420, y: 485, w: 440, h: 55 },
];
const REMATCH_BUTTON = { x: 540, y: 420, w: 200, h: 56 };

const ui = { hover: -1 };
let screen = 'title';
let match = null;
let random = makeRandom(1);
let shotMode = false;
let frozenTime = 1000;

// Last-seen state, so the loop can play a sound when something happens.
let lastHp = [100, 100];
let lastProjectiles = 0;
let lastPhase = 'title';

function startMatch(mode) {
  const seed = (Date.now() % 2147483647) || 1;
  match = createMatch(seed);
  random = makeRandom(seed);
  match.mode = mode;
  match.cpu = mode === '1p' ? [false, true] : [false, false];
  screen = 'play';
  lastHp = [100, 100];
  lastProjectiles = 0;
  lastPhase = match.phase;
  sfx.round();
}

function stepOnce() {
  if (!match || screen !== 'play') return;
  const [f0, f1] = match.fighters;
  const edges = input.takeEdges();
  const bits = [
    match.cpu[0] ? cpuActions(match, f0, f1, random) : input.bits[0] | edges[0],
    match.cpu[1] ? cpuActions(match, f1, f0, random) : input.bits[1] | edges[1],
  ];
  matchStep(match, bits, random);
  // Sounds, from what changed this step.
  for (let i = 0; i < 2; i += 1) {
    if (match.fighters[i].hp < lastHp[i]) {
      if (match.fighters[i].state === 'block') sfx.block();
      else if (match.fighters[i].hp === 0) sfx.ko();
      else sfx.jab();
    }
    lastHp[i] = match.fighters[i].hp;
  }
  if (match.projectiles.length > lastProjectiles) sfx.special();
  lastProjectiles = match.projectiles.length;
  if (match.phase !== lastPhase) {
    if (match.phase === PHASE_FIGHT) sfx.round();
    if (match.phase === PHASE_MATCH_END) sfx.ko();
    lastPhase = match.phase;
  }
}

function fastForward(seconds) {
  if (!match) return { phase: 'title', winner: -1 };
  const steps = Math.floor(seconds * 60);
  for (let i = 0; i < steps; i += 1) {
    const [f0, f1] = match.fighters;
    const bits = [
      match.cpu[0] ? cpuActions(match, f0, f1, random) : 0,
      match.cpu[1] ? cpuActions(match, f1, f0, random) : 0,
    ];
    matchStep(match, bits, random);
    if (match.phase === PHASE_MATCH_END) break;
  }
  return { phase: match.phase, winner: match.winner };
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

canvas.addEventListener('mousemove', (event) => {
  if (screen !== 'title') {
    ui.hover = -1;
    return;
  }
  const point = toGameCoords(event);
  ui.hover = BUTTONS.findIndex((button) => inside(point, button));
});

canvas.addEventListener('click', (event) => {
  ensureAudio();
  const point = toGameCoords(event);
  if (screen === 'title') {
    const index = BUTTONS.findIndex((button) => inside(point, button));
    if (index === 0) {
      sfx.select();
      startMatch('1p');
    } else if (index === 1) {
      sfx.select();
      startMatch('2p');
    }
    return;
  }
  if (screen === 'play' && match && match.phase === PHASE_MATCH_END) {
    if (inside(point, REMATCH_BUTTON)) {
      sfx.select();
      startMatch(match.mode);
    }
  }
});

window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
    event.preventDefault();
  }
  ensureAudio();
  if (event.code === 'KeyM' && !event.repeat) {
    setMuted(!isMuted());
    return;
  }
  if (event.code === 'KeyR' && screen === 'play' && match && match.phase === PHASE_MATCH_END) {
    startMatch(match.mode);
    return;
  }
  if (event.code === 'Enter' && screen === 'title') {
    startMatch('2p');
    return;
  }
  input.keyDown(event.code);
});

window.addEventListener('keyup', (event) => {
  input.keyUp(event.code);
});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Staged screenshot mode: ?shot=fight&seed=1 renders one frozen frame.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  const seed = Number(params.get('seed') || '1') || 1;
  const staged = stageShot(shotName, seed);
  screen = staged.screen;
  match = staged.match;
  shotMode = true;
}

let lastTime = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  if (shotMode) {
    if (screen === 'title') drawTitle(ctx, ui, frozenTime);
    else if (match) drawMatch(ctx, match, frozenTime);
    return;
  }
  const delta = Math.min(100, now - lastTime);
  lastTime = now;
  accumulator += delta;
  let steps = 0;
  while (accumulator >= 1000 / 60 && steps < 5) {
    stepOnce();
    accumulator -= 1000 / 60;
    steps += 1;
  }
  if (steps === 5) accumulator = 0;
  if (screen === 'title') drawTitle(ctx, ui, now);
  else if (match) drawMatch(ctx, match, now);
}

requestAnimationFrame(frame);

// Test and tooling handle: the local unit and browser tests drive the game
// through this, and nothing else in the page uses it.
window.__ember = {
  screen: () => screen,
  get match() {
    return match;
  },
  startMatch,
  fastForward,
};
