// screens.js — the full-screen moments: the title the player launches from,
// and the three ways a flight can end (the survey complete, the ship lost,
// the ship stranded). Each is drawn over the world it belongs to, dimmed, so
// the last thing the player sees is still their own system.

import { VIEW_WIDTH, VIEW_HEIGHT, PLANET_COUNT, COLOURS } from './config.js';
import { formatClock } from './hud.js';

function dim(ctx) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.62)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function centrePanel(ctx, w, h) {
  const x = (VIEW_WIDTH - w) / 2;
  const y = (VIEW_HEIGHT - h) / 2;
  ctx.fillStyle = 'rgba(7, 14, 30, 0.88)';
  ctx.strokeStyle = COLOURS.hudEdge;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  return { x, y };
}

function centred(ctx, text, y, font, colour) {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_WIDTH / 2, y);
  ctx.textAlign = 'left';
}

export function drawTitleScreen(ctx, time) {
  dim(ctx);
  const { y } = centrePanel(ctx, 620, 430);
  centred(ctx, 'S T A R W A R D   S U R V E Y', y + 74, '700 40px ui-monospace, Menlo, Consolas, monospace', '#eaf6ff');
  centred(ctx, 'Chart nine worlds. Bring back what they hide.', y + 108, '15px ui-monospace, Menlo, Consolas, monospace', COLOURS.hudDim);

  const lines = [
    'You fly the survey cutter Kestrel out of Halcyon Station.',
    'Burn fuel to reach each world, hold position in its ring, and scan.',
    'Every survey pays data and wakes something stranger nearby.',
    'Fuel and hull come back at the station — if you can still reach it.',
  ];
  ctx.font = '13.5px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = COLOURS.hudText;
  lines.forEach((line, i) => {
    const w = ctx.measureText(line).width;
    ctx.fillText(line, (VIEW_WIDTH - w) / 2, y + 152 + i * 22);
  });

  const controls = 'W / ↑ thrust · A D steer · S brake · SHIFT boost · E / SPACE scan · mouse: hold to fly to pointer · M mute';
  centred(ctx, controls, y + 268, '12px ui-monospace, Menlo, Consolas, monospace', COLOURS.hudDim);

  const pulse = 0.65 + Math.sin(time * 2.4) * 0.35;
  ctx.globalAlpha = pulse;
  centred(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', y + 322, '700 17px ui-monospace, Menlo, Consolas, monospace', COLOURS.accent);
  ctx.globalAlpha = 1;
  centred(ctx, 'An original game of exploration, fuel and findings.', y + 356, '11.5px ui-monospace, Menlo, Consolas, monospace', COLOURS.hudDim);
}

function statRows(ctx, game, x, y) {
  const { world, ship, clock } = game;
  const rows = [
    ['Worlds surveyed', `${world.surveyedCount()} / ${PLANET_COUNT}`],
    ['Anomalies found', `${world.anomaliesFound}`],
    ['Data brought home', `${world.dataEarned}`],
    ['Mission clock', formatClock(clock)],
    ['Hull remaining', `${Math.max(0, Math.ceil(ship.hull))}%`],
    ['Fuel remaining', `${Math.max(0, Math.ceil(ship.fuel))}%`],
  ];
  ctx.font = '14px ui-monospace, Menlo, Consolas, monospace';
  rows.forEach(([label, value], i) => {
    ctx.fillStyle = COLOURS.hudDim;
    ctx.fillText(label, x, y + i * 26);
    ctx.fillStyle = COLOURS.hudText;
    ctx.textAlign = 'right';
    ctx.fillText(value, x + 330, y + i * 26);
    ctx.textAlign = 'left';
  });
}

function surveyorRank(world) {
  if (world.surveyedCount() < PLANET_COUNT) return null;
  if (world.anomaliesFound >= 7) return 'Grand Surveyor of the Verge';
  if (world.anomaliesFound >= 4) return 'Chief Surveyor';
  if (world.anomaliesFound >= 1) return 'Surveyor, First Class';
  return 'Surveyor';
}

export function drawEndScreen(ctx, game, kind) {
  dim(ctx);
  const { x, y } = centrePanel(ctx, 480, 400);
  if (kind === 'complete') {
    centred(ctx, 'SURVEY COMPLETE', y + 66, '700 30px ui-monospace, Menlo, Consolas, monospace', COLOURS.good);
    centred(ctx, `Rank: ${surveyorRank(game.world)}`, y + 96, '14px ui-monospace, Menlo, Consolas, monospace', COLOURS.data);
  } else if (kind === 'destroyed') {
    centred(ctx, 'KESTREL LOST', y + 66, '700 30px ui-monospace, Menlo, Consolas, monospace', COLOURS.bad);
    centred(ctx, 'The hull gave out. The log, at least, drifts on.', y + 96, '13.5px ui-monospace, Menlo, Consolas, monospace', COLOURS.hudDim);
  } else {
    centred(ctx, 'ADRIFT', y + 66, '700 30px ui-monospace, Menlo, Consolas, monospace', COLOURS.warn);
    centred(ctx, 'Out of fuel and out of drift. The Verge keeps its secrets.', y + 96, '13.5px ui-monospace, Menlo, Consolas, monospace', COLOURS.hudDim);
  }
  statRows(ctx, game, x + 74, y + 146);
  centred(ctx, 'PRESS ENTER FOR A NEW SYSTEM', y + 348, '700 14.5px ui-monospace, Menlo, Consolas, monospace', COLOURS.accent);
}
