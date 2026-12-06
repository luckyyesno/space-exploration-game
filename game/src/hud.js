// hud.js — the instruments: everything drawn over the world. The top bar
// carries the figures the brief asks a screenshot to show — data earned,
// fuel and hull as gauges, worlds surveyed, the mission clock — the right
// panel is the exploration log, and the bottom-left is the star chart in
// miniature. Panels are smoked glass with a hairline edge so the space
// behind them still reads.

import { VIEW_WIDTH, WORLD_SIZE, FUEL_MAX, HULL_MAX, PLANET_COUNT, COLOURS } from './config.js';

const LOG_KIND_COLOURS = {
  departure: '#7fa6c9',
  survey: '#6ee7ff',
  hint: '#ff6ec7',
  anomaly: '#ff6ec7',
  warning: '#ffd166',
  damage: '#ff6b6b',
  dock: '#7dffb0',
  pod: '#ffe066',
};

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLOURS.hudPanel;
  ctx.strokeStyle = COLOURS.hudEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function gauge(ctx, x, y, w, label, value, max, colour) {
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = '600 10px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 10, 5);
  ctx.fill();
  const frac = Math.max(0, Math.min(1, value / max));
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, w * frac, 10, 5);
  ctx.fill();
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(value)}`, x + w, y - 4);
  ctx.textAlign = 'left';
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawHUD(ctx, game) {
  const { world, ship, clock } = game;

  // Top-left: the mission figures.
  panel(ctx, 14, 14, 252, 86);
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = '700 15px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('STARWARD SURVEY', 26, 38);
  ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = COLOURS.data;
  ctx.fillText(`DATA  ${world.dataEarned}`, 26, 60);
  ctx.fillStyle = COLOURS.accent;
  ctx.fillText(`SURVEYED  ${world.surveyedCount()} / ${PLANET_COUNT}`, 130, 60);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.fillText(`ANOMALIES  ${world.anomaliesFound}    CLOCK  ${formatClock(clock)}`, 26, 80);

  // Top-right: fuel and hull.
  panel(ctx, VIEW_WIDTH - 266, 14, 252, 86);
  const fuelColour = ship.fuel < 25 ? COLOURS.bad : ship.fuel < 50 ? COLOURS.warn : COLOURS.good;
  const hullColour = ship.hull < 30 ? COLOURS.bad : ship.hull < 60 ? COLOURS.warn : COLOURS.good;
  gauge(ctx, VIEW_WIDTH - 254, 44, 228, 'FUEL', ship.fuel, FUEL_MAX, fuelColour);
  gauge(ctx, VIEW_WIDTH - 254, 78, 228, 'HULL', ship.hull, HULL_MAX, hullColour);

  // Top-centre: the standing objective.
  const objective = game.objectiveText();
  ctx.font = '600 12.5px ui-monospace, Menlo, Consolas, monospace';
  const w = Math.min(430, ctx.measureText(objective).width + 34);
  panel(ctx, (VIEW_WIDTH - w) / 2, 14, w, 34);
  ctx.fillStyle = COLOURS.hudText;
  ctx.textAlign = 'center';
  ctx.fillText(objective, VIEW_WIDTH / 2, 36);
  ctx.textAlign = 'left';

  drawLog(ctx, world);
  drawMinimap(ctx, game);
  drawPrompt(ctx, game);
  drawOffscreenArrow(ctx, game);
}

function drawLog(ctx, world) {
  const x = VIEW_WIDTH - 330;
  const y = 116;
  const w = 316;
  panel(ctx, x, y, w, 300);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = '700 11px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('EXPLORATION LOG', x + 12, y + 20);
  ctx.font = '11.5px ui-monospace, Menlo, Consolas, monospace';
  let cursor = y + 40;
  for (const entry of world.log) {
    if (cursor > y + 284) break;
    ctx.fillStyle = LOG_KIND_COLOURS[entry.kind] ?? COLOURS.hudText;
    ctx.beginPath();
    ctx.arc(x + 16, cursor - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.hudDim;
    ctx.fillText(formatClock(entry.clock), x + 26, cursor);
    ctx.fillStyle = COLOURS.hudText;
    const lines = wrapLines(ctx, entry.text, w - 92).slice(0, 3);
    lines.forEach((line, i) => ctx.fillText(line, x + 78, cursor + i * 14));
    cursor += lines.length * 14 + 8;
  }
}

function drawMinimap(ctx, game) {
  const { world, ship } = game;
  const size = 172;
  const x = 14;
  const y = 800 - size - 14; // VIEW_HEIGHT - size - margin
  const scale = size / WORLD_SIZE;
  panel(ctx, x, y, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 8);
  ctx.clip();
  const px = (wx) => x + wx * scale;
  const py = (wy) => y + wy * scale;

  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(px(world.sun.x), py(world.sun.y), 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6ee7ff';
  ctx.fillRect(px(world.station.x) - 2.5, py(world.station.y) - 2.5, 5, 5);

  for (const pod of world.pods) {
    if (pod.taken) continue;
    ctx.fillStyle = 'rgba(255, 224, 102, 0.8)';
    ctx.fillRect(px(pod.x) - 1.5, py(pod.y) - 1.5, 3, 3);
  }
  for (const planet of world.planets) {
    ctx.fillStyle = planet.surveyed ? '#6ee7ff' : '#8fa3b8';
    ctx.beginPath();
    ctx.arc(px(planet.x), py(planet.y), planet.surveyed ? 4 : 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (planet.anomaly?.revealed && !planet.anomaly.found) {
      ctx.fillStyle = '#ff6ec7';
      ctx.beginPath();
      ctx.arc(px(planet.anomaly.x), py(planet.anomaly.y), 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The ship: a white tick turned the way she faces.
  ctx.save();
  ctx.translate(px(ship.x), py(ship.y));
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, -3.4);
  ctx.lineTo(-4, 3.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();

  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = '600 9.5px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('STAR CHART', x + 8, y + 14);
}

function drawPrompt(ctx, game) {
  const prompt = game.promptText();
  if (!prompt) return;
  ctx.font = '600 13px ui-monospace, Menlo, Consolas, monospace';
  const w = ctx.measureText(prompt).width + 36;
  const x = (VIEW_WIDTH - w) / 2;
  const y = 800 - 52;
  panel(ctx, x, y, w, 36);
  ctx.fillStyle = COLOURS.hudText;
  ctx.textAlign = 'center';
  ctx.fillText(prompt, VIEW_WIDTH / 2, y + 23);
  ctx.textAlign = 'left';
}

function drawOffscreenArrow(ctx, game) {
  const { world, ship, camera } = game;
  let target = null;
  let best = Infinity;
  for (const planet of world.planets) {
    if (planet.surveyed) continue;
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d < best) { best = d; target = planet; }
  }
  if (!target) return;
  const sx = target.x - camera.x;
  const sy = target.y - camera.y;
  if (sx > -40 && sx < VIEW_WIDTH + 40 && sy > -40 && sy < 800 + 40) return;
  const cx = VIEW_WIDTH / 2;
  const cy = 400;
  const angle = Math.atan2(sy - cy, sx - cx);
  const ex = Math.min(Math.max(cx + Math.cos(angle) * (VIEW_WIDTH / 2 - 40), 30), VIEW_WIDTH - 30);
  const ey = Math.min(Math.max(cy + Math.sin(angle) * (400 - 36), 66), 800 - 70);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(110, 231, 255, 0.85)';
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-7, -6);
  ctx.lineTo(-7, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = '600 10px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${target.name} · ${Math.round(best)}m`, ex, ey + 20);
  ctx.textAlign = 'left';
}
