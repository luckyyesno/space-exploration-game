// shots.js — the staged scenes the entry's screenshots are taken from, the
// same device the kit's starter uses: open the game with ?shot=<name>&seed=7
// and it composes one honest moment of play — real state, real log lines, the
// real HUD — for the maker to capture. Nothing here draws; it only arranges
// the world, the ship and the scanner, and keeps the arrangement alive.

import { VIEW_WIDTH, VIEW_HEIGHT, FUEL_MAX, HULL_MAX } from './config.js';

function planetByType(world, type) {
  return world.planets.find((planet) => planet.type === type);
}

function byOrbit(world) {
  return [...world.planets].sort((a, b) => a.orbit - b.orbit);
}

// Marks a world surveyed the honest way the scanner does: the flag, the
// data, the log line, the revealed anomaly.
function stageSurvey(world, planet, clock) {
  planet.surveyed = true;
  world.dataEarned += planet.dataValue;
  world.addLog(clock, 'survey', `${planet.name} (${planet.type}) charted: ${planet.finding}. +${planet.dataValue} data.`);
  if (planet.anomaly) planet.anomaly.revealed = true;
}

function frameOn(game, x, y, dx = 0, dy = 0) {
  game.camera.x = x - VIEW_WIDTH / 2 + dx;
  game.camera.y = y - VIEW_HEIGHT / 2 + dy;
}

const SCENES = {
  // The cover: the Kestrel sweeping in on the great ringed giant, scan
  // already painting it, one world charted and the log begun.
  cover(game) {
    const { world, ship, scanner } = game;
    const giant = planetByType(world, 'gas giant') ?? world.planets[0];
    const first = byOrbit(world).find((planet) => planet !== giant);
    stageSurvey(world, first, 74);
    ship.x = giant.x - giant.radius - 150;
    ship.y = giant.y + giant.radius * 0.55;
    ship.angle = -0.5;
    ship.thrusting = true;
    ship.fuel = 78;
    ship.hull = HULL_MAX;
    scanner.target = giant;
    scanner.progress = 0.55;
    game.clock = 96;
    frameOn(game, giant.x - 40, giant.y + 30);
  },

  // Mid-survey over an ocean world: four charted, the fifth under the beam,
  // a revealed anomaly winking on the chart.
  survey(game) {
    const { world, ship, scanner } = game;
    const ocean = planetByType(world, 'ocean world') ?? world.planets[1];
    const done = byOrbit(world).filter((planet) => planet !== ocean).slice(0, 4);
    done.forEach((planet, i) => stageSurvey(world, planet, 60 + i * 41));
    ship.x = ocean.x - ocean.radius - 105;
    ship.y = ocean.y - ocean.radius * 0.4;
    ship.angle = 0.35;
    ship.fuel = 54;
    ship.hull = 92;
    scanner.target = ocean;
    scanner.progress = 0.62;
    game.clock = 231;
    frameOn(game, ocean.x - 60, ocean.y);
  },

  // The long way out: boost lit in the asteroid belt, the ember world
  // burning at the frame's edge, an anomaly already in the log.
  voyage(game) {
    const { world, ship } = game;
    const ember = planetByType(world, 'ember world') ?? world.planets[2];
    const done = byOrbit(world).filter((planet) => planet !== ember).slice(0, 6);
    done.forEach((planet, i) => stageSurvey(world, planet, 50 + i * 47));
    const host = done[done.length - 1];
    if (host?.anomaly) {
      host.anomaly.found = true;
      world.anomaliesFound += 1;
      world.dataEarned += host.anomaly.dataValue;
      world.addLog(352, 'anomaly', `Near ${host.name}: ${host.anomaly.finding}. +${host.anomaly.dataValue} data.`);
    }
    ship.x = ember.x + 470;
    ship.y = ember.y + 170;
    ship.angle = Math.atan2(ember.y - ship.y, ember.x - ship.x);
    ship.thrusting = true;
    ship.boosting = true;
    ship.fuel = 41;
    ship.hull = 84;
    // The belt she has just crossed: a scatter of its rocks still around her.
    const rocks = [[-190, -120], [-90, 150], [130, -170], [230, 90], [60, 210], [-260, 40]];
    world.asteroids.slice(0, rocks.length).forEach((rock, i) => {
      rock.x = ship.x + rocks[i][0];
      rock.y = ship.y + rocks[i][1];
    });
    game.clock = 388;
    frameOn(game, ship.x - 170, ship.y - 20);
  },

  // The flight home: every world charted, the Kestrel docked at Halcyon,
  // the end panel over the sunlit station.
  complete(game) {
    const { world, ship } = game;
    for (const planet of world.planets) {
      planet.surveyed = true;
      world.dataEarned += planet.dataValue;
      if (planet.anomaly) planet.anomaly.revealed = true;
    }
    const foundHosts = world.planets.slice(0, 5);
    for (const host of foundHosts) {
      host.anomaly.found = true;
      world.anomaliesFound += 1;
      world.dataEarned += host.anomaly.dataValue;
    }
    const tale = byOrbit(world).slice(5, 8);
    tale.forEach((planet, i) => {
      world.addLog(402 + i * 71, 'survey', `${planet.name} (${planet.type}) charted: ${planet.finding}. +${planet.dataValue} data.`);
    });
    world.addLog(601, 'survey', 'The last world is charted. The Verge is a map now.');
    ship.x = world.station.x + 60;
    ship.y = world.station.y + 26;
    ship.angle = 0.8;
    ship.docked = true;
    ship.fuel = 63;
    ship.hull = 88;
    game.clock = 642;
    game.state = 'complete';
    frameOn(game, world.station.x + 60, world.station.y + 30);
  },
};

export function stageShot(game, name) {
  const scene = SCENES[name] ?? SCENES.cover;
  scene(game);
}

// Keeps a staged scene breathing while the maker frames it: the burn stays
// lit and the exhaust keeps flowing. The scan's progress is left exactly
// where the scene set it — a held moment, not a finished one.
export function animateShot(game, particles) {
  const { ship } = game;
  if (ship.thrusting) {
    const tailX = ship.x - Math.cos(ship.angle) * 16;
    const tailY = ship.y - Math.sin(ship.angle) * 16;
    particles.spawn(tailX, tailY, {
      count: 2,
      colour: ship.boosting ? '#7dd7ff' : '#ffb347',
      speed: 46,
      life: 0.5,
      size: 2.4,
      spread: 0.7,
      angle: ship.angle + Math.PI,
      drag: 2.2,
    });
  }
}
