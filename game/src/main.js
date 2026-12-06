// main.js — the flight director. It builds the world and the ship, runs the
// loop, feeds input to the ship and the scanner, turns their events into
// sound, sparks and log lines, watches for the ways a flight ends, and draws
// each frame in order: starfield, sun, worlds, ship, instruments. With
// ?shot=<scene> in the address it instead stages one composed moment of play
// for the maker's screenshots and holds it, breathing.

import { VIEW_WIDTH, VIEW_HEIGHT, WORLD_SIZE, FUEL_POD_AMOUNT } from './config.js';
import { makeRng } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createStarfield } from './starfield.js';
import { createWorld, updateWorld, drawSun, drawStation, drawAsteroid, drawFuelPod, drawAnomaly } from './world.js';
import { drawPlanet } from './planets.js';
import { createShip, updateShip, drawShip, shipSpeed } from './ship.js';
import { createScanner, updateScan, drawScan, drawScanInvitation, scanRangeOf } from './scan.js';
import { createParticles } from './particles.js';
import { drawHUD } from './hud.js';
import { drawTitleScreen, drawEndScreen } from './screens.js';
import { stageShot, animateShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const startSeed = Number(params.get('seed')) || 7;

const input = createInput(canvas);
const audio = createAudio();

const game = {
  state: 'title',
  seed: startSeed,
  clock: 0,
  camera: { x: 0, y: 0 },
  world: null,
  ship: null,
  scanner: null,
  particles: null,
  starfield: null,
  strandedTimer: 0,
  pendingComplete: 0,
  lowFuelWarned: false,
  heatLogCooldown: 0,
  alarmCooldown: 0,

  objectiveText() {
    const { world, ship } = this;
    const count = world.surveyedCount();
    if (count >= world.planets.length) return 'Survey complete — bring the Kestrel home';
    const { planet, dist } = world.nearestPlanet(ship.x, ship.y);
    const next = planet.surveyed
      ? world.planets.find((p) => !p.surveyed)
      : planet;
    if (!next) return 'Survey complete — bring the Kestrel home';
    const d = Math.hypot(next.x - ship.x, next.y - ship.y);
    return `Chart the Verge — ${count} of ${world.planets.length} worlds · next: ${next.name}, ${Math.round(d)}m`;
  },

  promptText() {
    const { world, ship, scanner } = this;
    if (ship.docked) return 'Docked at Halcyon Station — fuel and hull restoring';
    if (scanner.target) return `Scanning ${scanner.target.name}… hold position in the ring`;
    const { planet, dist } = world.nearestPlanet(ship.x, ship.y);
    if (planet && !planet.surveyed && dist < scanRangeOf(planet)) {
      return `Hold E or SPACE to scan ${planet.name}`;
    }
    if (ship.fuel <= 0) return 'Out of fuel — drifting on what speed you have left';
    if (ship.fuel < 25) return 'Fuel low — Halcyon Station or a gold pod, soon';
    const nearAnomaly = world.planets.some((p) =>
      p.anomaly?.revealed && !p.anomaly.found &&
      Math.hypot(p.anomaly.x - ship.x, p.anomaly.y - ship.y) < 520);
    if (nearAnomaly) return 'Anomaly signal nearby — follow the magenta mark';
    if (this.clock < 14) return 'W thrust · A/D steer · S brake · SHIFT boost · E scan · mouse: hold to fly';
    return '';
  },
};

function newWorld(seed, state) {
  game.seed = seed;
  game.world = createWorld(seed);
  game.ship = createShip(game.world);
  game.scanner = createScanner();
  game.particles = createParticles();
  game.starfield = createStarfield(makeRng(seed * 7919 + 13));
  game.clock = 0;
  game.strandedTimer = 0;
  game.pendingComplete = 0;
  game.lowFuelWarned = false;
  game.heatLogCooldown = 0;
  game.state = state;
  centreCameraOnShip();
}

function centreCameraOnShip() {
  game.camera.x = clamp(game.ship.x - VIEW_WIDTH / 2, 0, WORLD_SIZE - VIEW_WIDTH);
  game.camera.y = clamp(game.ship.y - VIEW_HEIGHT / 2, 0, WORLD_SIZE - VIEW_HEIGHT);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// --- events: the ship and the scanner report, the director celebrates ---

function handleShipEvents(events) {
  const { world, ship } = game;
  for (const event of events) {
    if (event.type === 'collision') {
      ship.hull -= event.damage;
      audio.thud();
      game.particles.spawn(event.x, event.y, { count: 14, colour: '#ffb347', speed: 120, life: 0.6, size: 2.6 });
      game.particles.spawn(event.x, event.y, { count: 8, colour: '#8d99ae', speed: 70, life: 0.8, size: 3 });
      if (event.damage >= 3) {
        world.addLog(game.clock, 'damage', `A hard strike — hull down ${Math.round(event.damage)}. Come in slower.`);
      }
    } else if (event.type === 'pod') {
      ship.fuel = Math.min(100, ship.fuel + FUEL_POD_AMOUNT);
      audio.pickup();
      game.particles.spawn(event.x, event.y, { count: 16, colour: '#ffe066', speed: 90, life: 0.7, size: 2.4 });
      world.addLog(game.clock, 'pod', `Recovered a fuel pod. +${FUEL_POD_AMOUNT} fuel.`);
    } else if (event.type === 'docked') {
      audio.dock();
      world.addLog(game.clock, 'dock', 'Docked at Halcyon Station. Tanks and plates, topped up.');
    } else if (event.type === 'heat') {
      if (game.heatLogCooldown <= 0) {
        world.addLog(game.clock, 'warning', 'Too close to the sun — the hull is cooking.');
        game.heatLogCooldown = 8;
      }
      if (game.alarmCooldown <= 0) {
        audio.alarm();
        game.alarmCooldown = 1.4;
      }
    }
  }
}

function handleScanEvents(events) {
  for (const event of events) {
    if (event.type === 'scanStarted') audio.scanStart();
    else if (event.type === 'scanTick') audio.scanTick(event.step);
    else if (event.type === 'surveyed') {
      audio.discovery();
      const planet = event.planet;
      game.particles.spawn(planet.x, planet.y, {
        count: 30, colour: '#6ee7ff', speed: 150, life: 0.9, size: 2.6,
      });
      if (game.world.surveyedCount() >= game.world.planets.length) {
        game.pendingComplete = 1.8;
      }
    } else if (event.type === 'anomalyFound') {
      audio.anomaly();
      game.particles.spawn(event.anomaly.x, event.anomaly.y, {
        count: 26, colour: '#ff6ec7', speed: 130, life: 0.9, size: 2.6,
      });
    }
  }
}

// --- the loop ---

let lastTime = performance.now();
let framesRendered = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const time = now / 1000;

  if (shotName) {
    updateWorld(game.world, dt);
    game.particles.update(dt);
    animateShot(game, game.particles);
    render(time);
    framesRendered += 1;
    if (framesRendered === 45) window.__shotReady = true;
    requestAnimationFrame(frame);
    return;
  }

  if (input.wasPressed('m')) audio.toggleMute();

  if (game.state === 'title') {
    if (input.mouse.clicked || input.wasPressed('enter')) {
      audio.wake();
      audio.click();
      game.state = 'playing';
    }
    updateWorld(game.world, dt);
    const t = time * 0.05;
    game.camera.x = game.world.station.x + Math.cos(t) * 260 - VIEW_WIDTH / 2;
    game.camera.y = game.world.station.y + Math.sin(t * 1.3) * 150 - VIEW_HEIGHT / 2;
  } else if (game.state === 'playing') {
    game.clock += dt;
    game.heatLogCooldown = Math.max(0, game.heatLogCooldown - dt);
    game.alarmCooldown = Math.max(0, game.alarmCooldown - dt);

    // The pointer, in world space, for mouse flight.
    game.ship.aimAngle = Math.atan2(
      input.mouse.y + game.camera.y - game.ship.y,
      input.mouse.x + game.camera.x - game.ship.x,
    );
    if (input.mouse.down || input.wasPressed('w')) audio.wake();

    updateWorld(game.world, dt);
    handleShipEvents(updateShip(game.ship, game.world, input, dt, game.particles));
    handleScanEvents(updateScan(game.scanner, game.world, game.ship, input, game.clock, dt));
    game.particles.update(dt);
    centreCameraOnShip();

    if (!game.lowFuelWarned && game.ship.fuel > 0 && game.ship.fuel < 25) {
      game.world.addLog(game.clock, 'warning', 'Fuel at a quarter tank. The station, or a pod, soon.');
      game.lowFuelWarned = true;
    }
    if (game.ship.fuel > 45) game.lowFuelWarned = false;

    if (game.pendingComplete > 0) {
      game.pendingComplete -= dt;
      if (game.pendingComplete <= 0) {
        game.state = 'complete';
        audio.fanfare();
      }
    } else if (game.ship.hull <= 0) {
      game.ship.hull = 0;
      game.state = 'destroyed';
      game.particles.spawn(game.ship.x, game.ship.y, { count: 60, colour: '#ff9a3c', speed: 220, life: 1.2, size: 3.2 });
      audio.thud();
    } else if (game.ship.fuel <= 0 && shipSpeed(game.ship) < 6 && !game.ship.docked) {
      game.strandedTimer += dt;
      if (game.strandedTimer > 3) game.state = 'stranded';
    } else {
      game.strandedTimer = 0;
    }
  } else {
    // An end screen: the world idles behind the panel.
    updateWorld(game.world, dt);
    game.particles.update(dt);
    if (input.wasPressed('enter') || input.mouse.clicked) {
      audio.wake();
      audio.click();
      newWorld(game.seed + 1, 'playing');
    }
  }

  render(time);
  input.endFrame();
  requestAnimationFrame(frame);
}

function render(time) {
  const { world, ship, camera } = game;
  game.starfield.draw(ctx, camera, time);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawSun(ctx, world.sun, time);
  for (const pod of world.pods) drawFuelPod(ctx, pod, time);
  for (const rock of world.asteroids) drawAsteroid(ctx, rock);
  for (const planet of world.planets) {
    if (planet.x + planet.radius * 2.4 < camera.x || planet.x - planet.radius * 2.4 > camera.x + VIEW_WIDTH ||
        planet.y + planet.radius * 2.4 < camera.y || planet.y - planet.radius * 2.4 > camera.y + VIEW_HEIGHT) continue;
    drawPlanet(ctx, planet, world.sun, time);
  }
  for (const planet of world.planets) if (planet.anomaly) drawAnomaly(ctx, planet.anomaly, time);
  drawStation(ctx, world.station, time);
  drawScanInvitation(ctx, world, ship, time);
  drawScan(ctx, game.scanner, time);
  game.particles.draw(ctx);
  if (game.state !== 'destroyed') drawShip(ctx, ship, time);
  ctx.restore();

  if (game.state === 'playing' || shotName) drawHUD(ctx, game);
  if (game.state === 'title') drawTitleScreen(ctx, time);
  if (game.state === 'complete' || game.state === 'destroyed' || game.state === 'stranded') {
    drawEndScreen(ctx, game, game.state);
  }

  // A soft vignette to seat the frame.
  const vignette = ctx.createRadialGradient(
    VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.45,
    VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.95,
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

// --- boot ---

newWorld(startSeed, shotName ? 'playing' : 'title');
if (shotName) stageShot(game, shotName);
window.__game = game;
requestAnimationFrame(frame);
