// scan.js — the survey itself. Hold the scan key inside a world's scan ring
// and the ship paints it with a sweeping pulse for a few seconds; a completed
// scan charts the world, pays its data, writes the finding into the log and
// reveals the anomaly hiding nearby. Leave the ring and the scan drains.
// Anomalies are not scanned: you fly to them, and arriving is the discovery.

import { SCAN_SECONDS, SCAN_RANGE_PAD, ANOMALY_TRIGGER_RADIUS } from './config.js';

export function createScanner() {
  return { target: null, progress: 0, lastTick: 0 };
}

export function scanRangeOf(planet) {
  return planet.radius + SCAN_RANGE_PAD;
}

// Advances the scan by one step. Returns events for the caller to celebrate:
// 'scanStarted', 'scanTick', 'surveyed' (with the planet) and 'anomalyFound'
// (with the anomaly) — the discovery itself is applied here, to the world.
export function updateScan(scanner, world, ship, input, clock, dt) {
  const events = [];
  const { planet, dist } = world.nearestPlanet(ship.x, ship.y);
  const inRange = planet && !planet.surveyed && dist < scanRangeOf(planet);
  const holding = input.isHeld('e', ' ');

  if (inRange && holding) {
    if (scanner.target !== planet) {
      scanner.target = planet;
      scanner.progress = 0;
      scanner.lastTick = 0;
      events.push({ type: 'scanStarted', planet });
    }
    scanner.progress += dt / SCAN_SECONDS;
    const tick = Math.floor(scanner.progress * 6);
    if (tick > scanner.lastTick) {
      scanner.lastTick = tick;
      events.push({ type: 'scanTick', step: tick });
    }
    if (scanner.progress >= 1) {
      planet.surveyed = true;
      world.dataEarned += planet.dataValue;
      world.addLog(clock, 'survey', `${planet.name} (${planet.type}) charted: ${planet.finding}. +${planet.dataValue} data.`);
      if (planet.anomaly && !planet.anomaly.revealed) {
        planet.anomaly.revealed = true;
        world.addLog(clock, 'hint', `A faint return near ${planet.name}: something is drifting out there.`);
      }
      events.push({ type: 'surveyed', planet });
      scanner.target = null;
      scanner.progress = 0;
    }
  } else {
    if (scanner.progress > 0) scanner.progress = Math.max(0, scanner.progress - dt * 1.6);
    if (!inRange) scanner.target = null;
  }

  // Anomalies are found by arriving, scanned or not.
  for (const host of world.planets) {
    const anomaly = host.anomaly;
    if (!anomaly || !anomaly.revealed || anomaly.found) continue;
    const dx = ship.x - anomaly.x;
    const dy = ship.y - anomaly.y;
    if (dx * dx + dy * dy < ANOMALY_TRIGGER_RADIUS ** 2) {
      anomaly.found = true;
      world.anomaliesFound += 1;
      world.dataEarned += anomaly.dataValue;
      world.addLog(clock, 'anomaly', `Near ${host.name}: ${anomaly.finding}. +${anomaly.dataValue} data.`);
      events.push({ type: 'anomalyFound', anomaly, planet: host });
    }
  }

  return events;
}

// The scan made visible: a ring closing on the world, a rotating sweep, and
// the arc of progress around the planet's limb.
export function drawScan(ctx, scanner, time) {
  const planet = scanner.target;
  if (!planet || scanner.progress <= 0) return;
  const { x, y, radius: r } = planet;
  const reach = scanRangeOf(planet);

  ctx.strokeStyle = 'rgba(110, 231, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, reach, 0, Math.PI * 2);
  ctx.stroke();

  const sweepAngle = time * 2.4;
  const grad = ctx.createConicGradient
    ? ctx.createConicGradient(sweepAngle, x, y)
    : null;
  if (grad) {
    grad.addColorStop(0, 'rgba(110, 231, 255, 0.28)');
    grad.addColorStop(0.12, 'rgba(110, 231, 255, 0)');
    grad.addColorStop(1, 'rgba(110, 231, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, reach, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#6ee7ff';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, r + 22, -Math.PI / 2, -Math.PI / 2 + scanner.progress * Math.PI * 2);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

// The standing invitation: an unsurveyed world in reach wears its scan ring
// so the player can see where to hold position.
export function drawScanInvitation(ctx, world, ship, time) {
  const { planet, dist } = world.nearestPlanet(ship.x, ship.y);
  if (!planet || planet.surveyed || dist >= scanRangeOf(planet)) return;
  ctx.strokeStyle = `rgba(110, 231, 255, ${0.25 + Math.sin(time * 3) * 0.1})`;
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, scanRangeOf(planet), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}
