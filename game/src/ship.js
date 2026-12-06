// ship.js — the survey cutter Kestrel: how she flies and how she is drawn.
// Flight is Newtonian with a whisper of drag: thrust along the nose, drift
// that carries you past your mark, a brake that costs nothing but time, and a
// boost that drinks fuel. She bumps off worlds and rocks — gently if you come
// in slow, at the price of hull if you do not — takes heat near the sun, and
// docks at Halcyon Station to take on fuel and repairs.

import {
  SHIP_TURN_RATE, SHIP_THRUST, SHIP_BOOST_MULTIPLIER, SHIP_BRAKE_DAMPING,
  SHIP_DRAG, SHIP_MAX_SPEED, SHIP_BOOST_MAX_SPEED, FUEL_MAX, FUEL_BURN,
  FUEL_BURN_BOOST, HULL_MAX, SUN_HEAT_RADIUS, SUN_HEAT_DAMAGE,
  PLANET_SOFT_IMPACT, ASTEROID_SOFT_IMPACT, STATION_DOCK_RADIUS,
  STATION_DOCK_MAX_SPEED, STATION_REFUEL_RATE, STATION_REPAIR_RATE,
  WORLD_SIZE,
} from './config.js';

export const SHIP_RADIUS = 15;

export function createShip(world) {
  const { station } = world;
  return {
    x: station.x + 90,
    y: station.y + 40,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    thrusting: false,
    boosting: false,
    braking: false,
    docked: false,
    wasDocked: false,
    heatWarned: false,
  };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

function bounceOff(ship, body, softSpeed, events) {
  const dx = ship.x - body.x;
  const dy = ship.y - body.y;
  const dist = Math.hypot(dx, dy) || 0.001;
  const minDist = body.radius + SHIP_RADIUS;
  if (dist >= minDist) return;
  const nx = dx / dist;
  const ny = dy / dist;
  ship.x = body.x + nx * minDist;
  ship.y = body.y + ny * minDist;
  const into = ship.vx * nx + ship.vy * ny;
  if (into < 0) {
    const impact = -into;
    ship.vx -= (1.7 * into) * nx;
    ship.vy -= (1.7 * into) * ny;
    if (impact > softSpeed) {
      events.push({ type: 'collision', damage: Math.min(24, (impact - softSpeed) / 6), x: ship.x, y: ship.y });
    } else {
      events.push({ type: 'softTouch', x: ship.x, y: ship.y });
    }
  }
}

// Flies the ship for one step. Returns the events the step raised (collision,
// docking, pickups are the caller's to celebrate); thrust and flame state are
// left on the ship for the drawing and the sound bench.
export function updateShip(ship, world, input, dt, particles) {
  const events = [];
  const speed = shipSpeed(ship);

  // Docking is a state, not a switch: slow, inside the ring, she is held.
  const distStation = Math.hypot(ship.x - world.station.x, ship.y - world.station.y);
  ship.docked = distStation < STATION_DOCK_RADIUS && speed < STATION_DOCK_MAX_SPEED;
  if (ship.docked && !ship.wasDocked) events.push({ type: 'docked' });
  ship.wasDocked = ship.docked;
  if (ship.docked) {
    ship.fuel = Math.min(FUEL_MAX, ship.fuel + STATION_REFUEL_RATE * dt);
    ship.hull = Math.min(HULL_MAX, ship.hull + STATION_REPAIR_RATE * dt);
    if (Math.random() < dt * 6) {
      particles.spawn(ship.x, ship.y, { count: 1, colour: '#6ee7ff', speed: 22, life: 0.8, size: 1.6 });
    }
  }

  // Steering: A/D or the arrows turn her; the mouse, held down, both turns
  // her toward the pointer and burns.
  if (input.isHeld('a', 'arrowleft')) ship.angle -= SHIP_TURN_RATE * dt;
  if (input.isHeld('d', 'arrowright')) ship.angle += SHIP_TURN_RATE * dt;

  const mouseAim = input.mouse.down;
  ship.thrusting = false;
  ship.boosting = false;
  if (mouseAim) {
    // The caller translates the pointer into world space on ship.aimAngle.
    if (typeof ship.aimAngle === 'number') {
      let turn = ship.aimAngle - ship.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      ship.angle += Math.max(-SHIP_TURN_RATE * dt, Math.min(SHIP_TURN_RATE * dt, turn));
    }
  }

  const wantThrust = input.isHeld('w', 'arrowup') || mouseAim;
  const wantBoost = input.isHeld('shift');
  if (wantThrust && ship.fuel > 0) {
    ship.thrusting = true;
    ship.boosting = wantBoost && ship.fuel > 0;
    const accel = SHIP_THRUST * (ship.boosting ? SHIP_BOOST_MULTIPLIER : 1);
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    ship.fuel = Math.max(0, ship.fuel - (ship.boosting ? FUEL_BURN_BOOST : FUEL_BURN) * dt);
    const tailX = ship.x - Math.cos(ship.angle) * 16;
    const tailY = ship.y - Math.sin(ship.angle) * 16;
    particles.spawn(tailX, tailY, {
      count: ship.boosting ? 3 : 2,
      colour: ship.boosting ? '#7dd7ff' : '#ffb347',
      speed: 46,
      life: 0.5,
      size: 2.4,
      spread: 0.7,
      angle: ship.angle + Math.PI,
      drag: 2.2,
    });
  }

  ship.braking = input.isHeld('s', 'arrowdown');
  const damp = ship.braking ? SHIP_BRAKE_DAMPING : SHIP_DRAG;
  const dampFactor = Math.max(0, 1 - damp * dt);
  ship.vx *= dampFactor;
  ship.vy *= dampFactor;

  const cap = ship.boosting ? SHIP_BOOST_MAX_SPEED : SHIP_MAX_SPEED;
  const nowSpeed = shipSpeed(ship);
  if (nowSpeed > cap) {
    ship.vx = (ship.vx / nowSpeed) * cap;
    ship.vy = (ship.vy / nowSpeed) * cap;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.min(Math.max(ship.x, SHIP_RADIUS), WORLD_SIZE - SHIP_RADIUS);
  ship.y = Math.min(Math.max(ship.y, SHIP_RADIUS), WORLD_SIZE - SHIP_RADIUS);

  // The sun is a wall of heat: inside its glow the hull cooks.
  const distSun = Math.hypot(ship.x - world.sun.x, ship.y - world.sun.y);
  if (distSun < SUN_HEAT_RADIUS) {
    ship.hull -= SUN_HEAT_DAMAGE * dt;
    events.push({ type: 'heat' });
    if (Math.random() < dt * 10) {
      particles.spawn(ship.x, ship.y, { count: 1, colour: '#ff9a3c', speed: 30, life: 0.5, size: 2 });
    }
  }
  bounceOff(ship, world.sun, 30, events);
  for (const planet of world.planets) bounceOff(ship, planet, PLANET_SOFT_IMPACT, events);
  for (const rock of world.asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    if (dx * dx + dy * dy < 90 * 90) bounceOff(ship, rock, ASTEROID_SOFT_IMPACT, events);
  }

  // Fuel pods are caught by flying through them.
  for (const pod of world.pods) {
    if (pod.taken) continue;
    const dx = ship.x - pod.x;
    const dy = ship.y - pod.y;
    if (dx * dx + dy * dy < (pod.radius + SHIP_RADIUS + 6) ** 2) {
      pod.taken = true;
      events.push({ type: 'pod', x: pod.x, y: pod.y });
    }
  }

  return events;
}

export function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  if (ship.thrusting) {
    const flicker = 0.8 + Math.random() * 0.45;
    const length = (ship.boosting ? 34 : 24) * flicker;
    const flame = ctx.createLinearGradient(-14, 0, -14 - length, 0);
    flame.addColorStop(0, 'rgba(255, 240, 200, 0.95)');
    flame.addColorStop(0.35, ship.boosting ? 'rgba(125, 215, 255, 0.8)' : 'rgba(255, 154, 60, 0.8)');
    flame.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -5);
    ctx.lineTo(-14 - length, 0);
    ctx.lineTo(-13, 5);
    ctx.closePath();
    ctx.fill();
  }

  // The hull: a long dart with swept fins, pale over a dark outline, so the
  // silhouette reads at a glance against any world.
  ctx.beginPath();
  ctx.moveTo(21, 0);
  ctx.lineTo(6, -6);
  ctx.lineTo(-8, -15);
  ctx.lineTo(-13, -14);
  ctx.lineTo(-10, -4);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-10, 4);
  ctx.lineTo(-13, 14);
  ctx.lineTo(-8, 15);
  ctx.lineTo(6, 6);
  ctx.closePath();
  const hullGrad = ctx.createLinearGradient(0, -15, 0, 15);
  hullGrad.addColorStop(0, '#f2f7fc');
  hullGrad.addColorStop(0.5, '#b9c9d9');
  hullGrad.addColorStop(1, '#71879c');
  ctx.fillStyle = hullGrad;
  ctx.fill();
  ctx.strokeStyle = '#22384e';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#ff8a4a'; // survey stripe
  ctx.beginPath();
  ctx.moveTo(2, -5);
  ctx.lineTo(10, 0);
  ctx.lineTo(2, 5);
  ctx.closePath();
  ctx.fill();

  const canopy = ctx.createRadialGradient(9, -2, 1, 8, 0, 7);
  canopy.addColorStop(0, '#c8f4ff');
  canopy.addColorStop(1, '#1d6f8e');
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.ellipse(8, 0, 6.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Running lights: port red, starboard green, blinking in turn.
  ctx.fillStyle = Math.sin(time * 4) > 0 ? '#ff5a5a' : '#5c1d1d';
  ctx.beginPath();
  ctx.arc(-9, -13, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = Math.sin(time * 4) > 0 ? '#1d5c2d' : '#5aff8a';
  ctx.beginPath();
  ctx.arc(-9, 13, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  if (ship.docked) {
    ctx.strokeStyle = 'rgba(125, 255, 176, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 26 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}
