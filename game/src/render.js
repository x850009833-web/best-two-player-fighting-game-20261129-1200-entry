// All drawing: the lantern-rooftop stage, the two fighters (drawn
// procedurally, so the game ships no image files), the HUD, and the title
// screen. Canvas 2D only, no assets, no network.

import { FLOOR_Y, FIGHTERS, STAGE_HEIGHT, STAGE_WIDTH } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

const OUTLINE = '#1c1410';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, time) {
  // Night sky.
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE_HEIGHT);
  sky.addColorStop(0, '#1b1440');
  sky.addColorStop(0.55, '#4b2a5e');
  sky.addColorStop(0.78, '#8a3d55');
  sky.addColorStop(1, '#2a1a2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 70; i += 1) {
    const sx = (i * 173) % STAGE_WIDTH;
    const sy = (i * 97) % 260;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time / 900 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Moon.
  ctx.fillStyle = '#ffeec2';
  ctx.beginPath();
  ctx.arc(1105, 100, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d491';
  ctx.beginPath();
  ctx.arc(1088, 88, 9, 0, Math.PI * 2);
  ctx.arc(1120, 114, 6, 0, Math.PI * 2);
  ctx.fill();

  // Distant city silhouette with lit windows.
  ctx.fillStyle = '#241a33';
  const buildings = [
    [0, 300, 90, 240], [90, 340, 70, 200], [160, 280, 110, 260], [270, 360, 60, 180],
    [330, 310, 90, 230], [420, 380, 70, 160], [490, 320, 100, 220], [590, 370, 60, 170],
    [650, 300, 110, 240], [760, 360, 70, 180], [830, 320, 90, 220], [920, 380, 60, 160],
    [980, 330, 90, 210], [1070, 370, 70, 170], [1140, 310, 140, 230],
  ];
  for (const [bx, by, bw, bh] of buildings) {
    ctx.fillRect(bx, by, bw, bh);
  }
  ctx.fillStyle = '#ffd76a';
  for (let i = 0; i < 90; i += 1) {
    const wx = (i * 137) % STAGE_WIDTH;
    const wy = 300 + ((i * 61) % 180);
    ctx.globalAlpha = 0.25 + ((i * 7) % 10) / 20;
    ctx.fillRect(wx, wy, 5, 7);
  }
  ctx.globalAlpha = 1;

  // Paper lantern strings across the sky.
  for (const [y0, count, phase] of [[150, 6, 0], [205, 8, 2]]) {
    ctx.strokeStyle = 'rgba(20,12,20,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(STAGE_WIDTH / 2, y0 + 46, STAGE_WIDTH, y0);
    ctx.stroke();
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const lx = t * STAGE_WIDTH;
      const ly = y0 + 46 * 4 * t * (1 - t) + 14;
      const sway = Math.sin(time / 700 + phase + i * 1.3) * 3;
      const glow = i % 2 === 0;
      ctx.fillStyle = glow ? '#ff9d3c' : '#ff5a5a';
      ctx.beginPath();
      ctx.ellipse(lx + sway, ly, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(lx + sway - 2, ly - 20, 4, 5);
      ctx.fillRect(lx + sway - 2, ly + 15, 4, 5);
    }
  }

  // Rooftop floor: wooden planks and a low parapet.
  ctx.fillStyle = '#5d3a24';
  ctx.fillRect(0, FLOOR_Y, STAGE_WIDTH, STAGE_HEIGHT - FLOOR_Y);
  ctx.fillStyle = '#6e452c';
  for (let x = 0; x < STAGE_WIDTH; x += 86) {
    ctx.fillRect(x, FLOOR_Y, 4, STAGE_HEIGHT - FLOOR_Y);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, FLOOR_Y, STAGE_WIDTH, 6);
  ctx.fillStyle = '#3d2716';
  ctx.fillRect(0, FLOOR_Y - 26, STAGE_WIDTH, 26);
  ctx.fillStyle = '#4a2f1c';
  for (let x = 40; x < STAGE_WIDTH; x += 120) {
    ctx.fillRect(x, FLOOR_Y - 26, 8, 26);
  }
}

function drawShadow(ctx, fighter) {
  const squash = fighter.grounded ? 1 : Math.max(0.4, 1 - (FLOOR_Y - fighter.y) / 400);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, FLOOR_Y + 12, 60 * squash, 12 * squash, 0, 0, Math.PI * 2);
  ctx.fill();
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = width + 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const bob = fighter.state === 'idle' ? Math.sin(time / 300 + fighter.index * 2) * 2 : 0;
  drawShadow(ctx, fighter);

  ctx.save();
  ctx.translate(fighter.x, fighter.y + bob);
  ctx.scale(1.3 * fighter.facing, 1.3);

  if (fighter.state === 'ko') {
    // Lying flat on the rooftop, stars circling the head.
    ctx.rotate(0.06);
    ctx.fillStyle = def.top;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    roundRect(ctx, -58, -26, 96, 26, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.pants;
    roundRect(ctx, 34, -24, 52, 22, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(-72, -14, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.arc(-80, -20, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe66d';
    for (let i = 0; i < 3; i += 1) {
      const a = time / 240 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(-72 + Math.cos(a) * 26, -44 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const walkSwing = fighter.state === 'walk' ? Math.sin(fighter.stateT / 4) * 14 : 0;
  const lean =
    fighter.state === 'hit' ? -0.22 : fighter.state === 'kick' ? 0.18 : fighter.state === 'block' ? -0.08 : 0;
  ctx.rotate(lean);

  // Legs.
  const hipY = -72;
  if (fighter.state === 'jump') {
    limb(ctx, 0, hipY, -16, -30, 11, def.pants);
    limb(ctx, 0, hipY, 18, -38, 11, def.pants);
  } else if (fighter.state === 'kick') {
    limb(ctx, 0, hipY, -14, -6, 11, def.pants);
    limb(ctx, 0, hipY, 84, -58, 11, def.pants);
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(88, -58, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    limb(ctx, 0, hipY, -12 + walkSwing, -4, 11, def.pants);
    limb(ctx, 0, hipY, 12 - walkSwing, -4, 11, def.pants);
  }

  // Torso.
  ctx.fillStyle = def.top;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  roundRect(ctx, -22, -118, 44, 50, 12);
  ctx.fill();
  ctx.stroke();
  // Sash.
  ctx.fillStyle = def.sash;
  ctx.fillRect(-22, -84, 44, 8);
  // Chest emblem.
  ctx.fillStyle = def.accent;
  ctx.beginPath();
  ctx.arc(0, -100, 7, 0, Math.PI * 2);
  ctx.fill();

  // Arms.
  const shoulderY = -108;
  if (fighter.state === 'jab') {
    limb(ctx, -4, shoulderY, -22, -88, 9, def.skin);
    limb(ctx, 4, shoulderY, 66, -104, 9, def.skin);
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(70, -104, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (fighter.state === 'special') {
    limb(ctx, -4, shoulderY, -18, -86, 9, def.skin);
    limb(ctx, 4, shoulderY, 44, -98, 9, def.skin);
    const glow = ctx.createRadialGradient(52, -98, 2, 52, -98, 26);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.4, def.specialColor);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(52, -98, 26, 0, Math.PI * 2);
    ctx.fill();
  } else if (fighter.state === 'block') {
    limb(ctx, -4, shoulderY, 26, -96, 9, def.skin);
    limb(ctx, 4, shoulderY, 24, -78, 9, def.skin);
  } else if (fighter.state === 'hit') {
    limb(ctx, -4, shoulderY, -24, -128, 9, def.skin);
    limb(ctx, 4, shoulderY, 20, -130, 9, def.skin);
  } else if (fighter.state === 'win') {
    limb(ctx, -4, shoulderY, -22, -88, 9, def.skin);
    limb(ctx, 4, shoulderY, 16, -142, 9, def.skin);
  } else {
    const guardSwing = fighter.state === 'walk' ? walkSwing * 0.4 : 0;
    limb(ctx, -4, shoulderY, 22, -92 + guardSwing, 9, def.skin);
    limb(ctx, 4, shoulderY, 18, -78 - guardSwing, 9, def.skin);
  }

  // Head.
  ctx.fillStyle = def.skin;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(2, -134, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Eyes: determined, looking toward the foe.
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.arc(10, -136, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Hair: Ember's flame spikes, Tide's wave crest.
  ctx.fillStyle = def.hair;
  if (fighter.index === 0) {
    ctx.beginPath();
    ctx.moveTo(-14, -140);
    ctx.lineTo(-20, -162);
    ctx.lineTo(-8, -152);
    ctx.lineTo(-4, -168);
    ctx.lineTo(4, -152);
    ctx.lineTo(12, -164);
    ctx.lineTo(16, -146);
    ctx.lineTo(18, -134);
    ctx.lineTo(-12, -132);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-14, -138);
    ctx.quadraticCurveTo(-6, -168, 8, -160);
    ctx.quadraticCurveTo(20, -152, 18, -136);
    ctx.quadraticCurveTo(8, -146, -4, -142);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(6, -158, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Headband.
  ctx.fillStyle = def.sash;
  ctx.fillRect(-14, -146, 32, 5);
  ctx.restore();
}

function drawProjectile(ctx, p) {
  const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 30);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.35, p.color);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function healthColor(hp) {
  if (hp > 50) return '#7ddc4f';
  if (hp > 25) return '#ffc93c';
  return '#ff5340';
}

function drawHealthBar(ctx, x, y, w, hp, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 4, y - 4, w + 8, 28, 6);
  ctx.fill();
  ctx.fillStyle = '#3a2020';
  ctx.fillRect(x, y, w, 20);
  const frac = Math.max(0, hp / 100);
  ctx.fillStyle = healthColor(hp);
  if (flip) {
    ctx.fillRect(x + w * (1 - frac), y, w * frac, 20);
  } else {
    ctx.fillRect(x, y, w * frac, 20);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, w, 6);
}

function drawHud(ctx, match) {
  const [f0, f1] = match.fighters;
  drawHealthBar(ctx, 40, 30, 520, f0.hp, false);
  drawHealthBar(ctx, 720, 30, 520, f1.hp, true);
  ctx.font = 'bold 22px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(f0.def.name, 44, 74);
  ctx.textAlign = 'right';
  ctx.fillText(f1.def.name, 1236, 74);
  ctx.textAlign = 'center';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(f0.def.specialName, 300, 96);
  ctx.fillText(f1.def.specialName, 880, 96);

  // Timer.
  ctx.fillStyle = '#241a33';
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Arial Black", Arial, sans-serif';
  ctx.fillText(String(Math.ceil(match.timer)), 640, 62);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < f0.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(70 + i * 28, 92, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < f1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1210 - i * 28, 92, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText(`ROUND ${match.round}`, 640, 118);

  // Meter bars.
  for (const [fighter, mx, flip] of [[f0, 40, false], [f1, 940, true]]) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, mx - 3, 684 - 3, 306, 16, 5);
    ctx.fill();
    ctx.fillStyle = '#22303f';
    ctx.fillRect(mx, 684, 300, 10);
    ctx.fillStyle = fighter.def.specialColor;
    const mw = (300 * fighter.meter) / 100;
    if (flip) ctx.fillRect(mx + 300 - mw, 684, mw, 10);
    else ctx.fillRect(mx, 684, mw, 10);
    if (fighter.meter >= 50) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Arial, sans-serif';
      ctx.textAlign = flip ? 'right' : 'left';
      ctx.fillText(fighter.def.specialName.toUpperCase() + ' READY', flip ? mx + 300 : mx, 676);
      ctx.textAlign = 'center';
    }
  }
}

function banner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = 'bold 96px "Arial Black", Arial, sans-serif';
  ctx.fillText(text, 640, 330);
  if (sub) {
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 640, 380);
  }
  ctx.restore();
}

export function drawMatch(ctx, match, time) {
  ctx.save();
  if (match.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, time);
  for (const p of match.projectiles) drawProjectile(ctx, p);
  const [f0, f1] = match.fighters;
  drawFighter(ctx, f0, time);
  drawFighter(ctx, f1, time);
  drawParticles(ctx, match);
  ctx.restore();

  drawHud(ctx, match);
  if (match.phase === PHASE_INTRO) {
    banner(ctx, `ROUND ${match.round}`, `${f0.def.name}  vs  ${f1.def.name}`, '#ffd23f');
  } else if (match.fightT > 0 && match.phase === PHASE_FIGHT) {
    banner(ctx, 'FIGHT!', '', '#ff5340');
  } else if (match.phase === PHASE_ROUND_END) {
    if (match.roundWinner >= 0) {
      banner(ctx, 'K.O.!', `${match.fighters[match.roundWinner].def.name} takes the round`, '#ff5340');
    } else {
      banner(ctx, 'DRAW', 'The round is replayed', '#ffd23f');
    }
  } else if (match.phase === PHASE_MATCH_END) {
    const winner = match.fighters[match.winner];
    banner(ctx, `${winner.def.name} WINS!`, 'Press R or click REMATCH to fight again', '#ffd23f');
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1c1410';
    roundRect(ctx, 540, 420, 200, 56, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('REMATCH', 640, 456);
    ctx.restore();
  }
}

export function drawTitle(ctx, ui, time) {
  drawStage(ctx, time);
  // Two fighters facing off under the logo.
  const ghost0 = {
    index: 0, def: FIGHTERS[0], x: 330, y: FLOOR_Y, facing: 1, state: 'idle', stateT: 0,
  };
  const ghost1 = {
    index: 1, def: FIGHTERS[1], x: 950, y: FLOOR_Y, facing: -1, state: 'idle', stateT: 0,
  };
  drawFighter(ctx, ghost0, time);
  drawFighter(ctx, ghost1, time);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 22;
  const grad = ctx.createLinearGradient(0, 130, 0, 230);
  grad.addColorStop(0, '#ffb347');
  grad.addColorStop(0.5, '#ff5a1f');
  grad.addColorStop(1, '#2fb7ff');
  ctx.fillStyle = grad;
  ctx.font = 'bold 92px "Arial Black", Arial, sans-serif';
  ctx.fillText('EMBER CLASH', 640, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('A TWO-PLAYER FIGHTING GAME', 640, 255);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('Ember, flame of the rooftops  —  versus  —  Tide, caller of the harbour', 640, 290);
  ctx.restore();

  const buttons = [
    { label: '1 PLAYER — VS CPU', y: 415 },
    { label: '2 PLAYERS', y: 485 },
  ];
  buttons.forEach((button, i) => {
    const hover = ui.hover === i;
    ctx.fillStyle = hover ? '#ffd23f' : '#1c1410';
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    roundRect(ctx, 420, button.y, 440, 55, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hover ? '#1c1410' : '#ffd23f';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(button.label, 640, button.y + 36);
  });

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '16px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P1: A / D move · W jump · S block · F jab · G kick · H special', 640, 590);
  ctx.fillText('P2: ← / → move · ↑ jump · ↓ block · K jab · L kick · ; special', 640, 616);
  ctx.fillText('Best of 3 rounds · 60 seconds a round · M mutes sound', 640, 642);
}
