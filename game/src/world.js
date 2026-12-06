// world.js — the star system itself: it assembles one world from a seed (the
// sun, Halcyon Station, the nine planets, the asteroid belt, fuel pods and
// the anomalies a survey can reveal), keeps the exploration log the HUD
// shows, and draws the furniture of space that is not a planet: sun, station,
// rocks, pods and anomaly markers.

import {
  WORLD_CENTER, SUN_RADIUS, STATION_ORBIT_RADIUS, ASTEROID_BELT_RADIUS,
  ASTEROID_BELT_WIDTH, ASTEROID_COUNT, FUEL_POD_COUNT, FUEL_POD_RADIUS,
} from './config.js';
import { generatePlanets, ANOMALY_FINDINGS } from './planets.js';
import { makeRng } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const planets = generatePlanets(rng);

  const sun = { x: WORLD_CENTER, y: WORLD_CENTER, radius: SUN_RADIUS };

  const stationAngle = rng.range(0, Math.PI * 2);
  const station = {
    name: 'Halcyon Station',
    x: WORLD_CENTER + Math.cos(stationAngle) * STATION_ORBIT_RADIUS,
    y: WORLD_CENTER + Math.sin(stationAngle) * STATION_ORBIT_RADIUS,
    radius: 34,
    spin: 0,
  };

  const asteroids = Array.from({ length: ASTEROID_COUNT }, () => {
    const a = rng.range(0, Math.PI * 2);
    const d = ASTEROID_BELT_RADIUS + rng.range(-ASTEROID_BELT_WIDTH / 2, ASTEROID_BELT_WIDTH / 2);
    return {
      x: WORLD_CENTER + Math.cos(a) * d,
      y: WORLD_CENTER + Math.sin(a) * d,
      radius: rng.range(9, 26),
      spin: rng.range(0, Math.PI * 2),
      spinRate: rng.range(-0.25, 0.25),
      drift: rng.range(0.004, 0.014),
      orbitAngle: a,
      orbitRadius: d,
      seed: rng.range(0, 1000),
    };
  });

  const pods = Array.from({ length: FUEL_POD_COUNT }, () => {
    const planet = rng.pick(planets);
    const a = rng.range(0, Math.PI * 2);
    const d = planet.radius + rng.range(240, 420);
    return {
      x: Math.min(Math.max(planet.x + Math.cos(a) * d, 120), 6280),
      y: Math.min(Math.max(planet.y + Math.sin(a) * d, 120), 6280),
      radius: FUEL_POD_RADIUS,
      taken: false,
    };
  });

  // Every planet hides one anomaly nearby. A completed survey reveals it;
  // flying to it pays bonus data and writes the stranger lines of the log.
  for (const planet of planets) {
    const a = rng.range(0, Math.PI * 2);
    const d = planet.radius + rng.range(210, 330);
    planet.anomaly = {
      x: planet.x + Math.cos(a) * d,
      y: planet.y + Math.sin(a) * d,
      finding: rng.pick(ANOMALY_FINDINGS),
      dataValue: 25 + rng.int(0, 15),
      revealed: false,
      found: false,
    };
  }

  const world = {
    seed,
    sun,
    station,
    planets,
    asteroids,
    pods,
    log: [],
    dataEarned: 0,
    anomaliesFound: 0,

    addLog(clock, kind, text) {
      this.log.unshift({ clock, kind, text });
      if (this.log.length > 40) this.log.pop();
    },
    surveyedCount() {
      return this.planets.filter((planet) => planet.surveyed).length;
    },
    nearestPlanet(x, y) {
      let best = null;
      let bestDist = Infinity;
      for (const planet of this.planets) {
        const dist = Math.hypot(planet.x - x, planet.y - y);
        if (dist < bestDist) { bestDist = dist; best = planet; }
      }
      return { planet: best, dist: bestDist };
    },
  };

  world.addLog(0, 'departure', 'Departed Halcyon Station. Nine worlds await a survey.');
  return world;
}

export function updateWorld(world, dt) {
  world.station.spin += dt * 0.15;
  for (const rock of world.asteroids) {
    rock.orbitAngle += rock.drift * dt * 0.05;
    rock.x = WORLD_CENTER + Math.cos(rock.orbitAngle) * rock.orbitRadius;
    rock.y = WORLD_CENTER + Math.sin(rock.orbitAngle) * rock.orbitRadius;
    rock.spin += rock.spinRate * dt;
  }
}

export function drawSun(ctx, sun, time) {
  const pulse = 1 + Math.sin(time * 0.8) * 0.02;
  const glow = ctx.createRadialGradient(sun.x, sun.y, sun.radius * 0.4, sun.x, sun.y, sun.radius * 4.4 * pulse);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.5)');
  glow.addColorStop(0.35, 'rgba(255, 150, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.radius * 4.4 * pulse, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createRadialGradient(
    sun.x - sun.radius * 0.3, sun.y - sun.radius * 0.3, sun.radius * 0.1,
    sun.x, sun.y, sun.radius,
  );
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.55, '#ffd166');
  body.addColorStop(0.9, '#ff9a3c');
  body.addColorStop(1, '#f07f2e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.radius, 0, Math.PI * 2);
  ctx.fill();
}

export function drawStation(ctx, station, time) {
  const { x, y } = station;
  ctx.save();
  ctx.translate(x, y);
  // The dock ring the HUD and the docking rule both mean.
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.28)';
  ctx.setLineDash([5, 9]);
  ctx.lineDashOffset = -time * 10;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 150, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.rotate(station.spin);
  ctx.fillStyle = '#9fb6c9';
  ctx.strokeStyle = '#5b748c';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { // solar wings
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 3);
    ctx.fillStyle = '#2c4a73';
    ctx.fillRect(20, -7, 30, 14);
    ctx.strokeRect(20, -7, 30, 14);
    ctx.restore();
  }
  ctx.fillStyle = '#c7d6e2';
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5b748c';
  ctx.stroke();
  ctx.fillStyle = '#6ee7ff';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  const blink = Math.sin(time * 3) > 0 ? '#7dffb0' : '#1d5c38';
  ctx.fillStyle = blink;
  ctx.beginPath();
  ctx.arc(0, -20, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.spin);
  ctx.beginPath();
  const points = 8;
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const wobble = 0.78 + ((Math.sin(rock.seed + i * 2.7) + 1) / 2) * 0.4;
    const px = Math.cos(a) * rock.radius * wobble;
    const py = Math.sin(a) * rock.radius * wobble;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#6d6156';
  ctx.fill();
  ctx.strokeStyle = '#8d7f6e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(rock.radius * 0.25, rock.radius * 0.3, rock.radius * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFuelPod(ctx, pod, time) {
  if (pod.taken) return;
  const bob = Math.sin(time * 2 + pod.x) * 3;
  ctx.save();
  ctx.translate(pod.x, pod.y + bob);
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.5)';
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, pod.radius + 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#9a7414';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-9, -12, 18, 24, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7a5a10';
  ctx.fillRect(-4, -16, 8, 5);
  ctx.fillStyle = '#fff3c4';
  ctx.fillRect(-5, -7, 10, 3);
  ctx.restore();
}

export function drawAnomaly(ctx, anomaly, time) {
  if (!anomaly.revealed || anomaly.found) return;
  const { x, y } = anomaly;
  const pulse = 1 + Math.sin(time * 2.6) * 0.15;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(255, 110, 199, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 20 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(time * 0.4);
  ctx.fillStyle = '#8d99ae';
  ctx.beginPath(); // a derelict shard, turning slowly
  ctx.moveTo(-14, -5);
  ctx.lineTo(10, -9);
  ctx.lineTo(15, 4);
  ctx.lineTo(-4, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = Math.sin(time * 4) > 0 ? '#ff6ec7' : '#5c2147';
  ctx.beginPath();
  ctx.arc(8, -4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
