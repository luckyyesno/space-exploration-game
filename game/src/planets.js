// planets.js — the nine worlds of the system and how they are painted. Each
// planet gets an archetype (gas giant, ocean, ice, desert, ember, jungle,
// crystal, barren, ringed), a forged name, a place on an orbital ring, and a
// surface baked once to an offscreen canvas by its archetype's painter. In
// play the surface turns slowly under a fixed shading overlay, so every world
// is lit from the sun's side and dark on the far side, and no two share a
// material: bands, cracks, lava, facets, surf.

import { WORLD_CENTER, ORBIT_INNER, ORBIT_OUTER, PLANET_COUNT } from './config.js';
import { forgeUniqueNames } from './random.js';

export const ARCHETYPES = [
  'gas giant', 'ocean world', 'ice world', 'desert world', 'ember world',
  'jungle world', 'crystal world', 'barren world', 'ringed world',
];

// What a full survey of each kind of world can turn up. One line is picked
// when the scan completes and written into the exploration log.
export const FINDINGS = {
  'gas giant': [
    'a storm older than every chart aboard, still turning',
    'diamond rain in the deep bands, ringing like bells',
    'a moonlet hiding in the ring shadow, warm with radio chatter',
  ],
  'ocean world': [
    'black-smoker vents breathing over a reef of glass coral',
    'something vast moving under the swell, pacing the ship',
    'tides that spell a perfect spiral on the shore each dawn',
  ],
  'ice world': [
    'a buried sea, lit green through the ice from below',
    'footprints in the frost, three-toed, a day old at most',
    'singing cracks crossing a frozen lake the size of a country',
  ],
  'desert world': [
    'a city of wind-carved towers, empty for ten thousand years',
    'glass dunes where a storm once turned sand to a mirror',
    'a well of black water at the bottom of a dead canyon',
  ],
  'ember world': [
    'rivers of lava braiding into a lake of fire',
    'obsidian spires humming at a note below hearing',
    'a forge of natural glass, still warm, recently used',
  ],
  'jungle world': [
    'canopy cities of woven light, no builders in sight',
    'rain that falls upward off the hot leaves at noon',
    'a clearing where every plant leans toward the same star',
  ],
  'crystal world': [
    'facets that catch the sun and throw it back in chords',
    'a cavern of singing quartz under the landing flats',
    'frost flowers of pure silicon blooming in the cold',
  ],
  'barren world': [
    'craters inside craters, and in the last one, a cairn',
    'dust that settles into perfect hexagons after each quake',
    'the shadow of a ring that is no longer there',
  ],
  'ringed world': [
    'shepherd moons braiding the ring into ropes of ice',
    'a wreck in the ring plane, old, cold and picked clean',
    'ring-shine bright enough to read by on the night side',
  ],
};

// The bonus a survey reveals nearby: a derelict, a ruin, a wonder.
export const ANOMALY_FINDINGS = [
  'a silent derelict, its holds full of star charts',
  'a beacon still blinking after a thousand years',
  'a garden of stone rings standing in the void',
  'a cold forge, its last work unfinished and perfect',
  'a listening post, powered down, facing home',
];

const SURFACE_SCALE = 2; // surfaces bake at twice their size and draw down smooth

function circleClip(ctx, r) {
  ctx.beginPath();
  ctx.arc(r, r, r, 0, Math.PI * 2);
  ctx.clip();
}

function speckle(ctx, rng, r, count, colour, alpha, maxSize = 2.2) {
  ctx.fillStyle = colour;
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const d = Math.sqrt(rng.next()) * r * 0.96;
    ctx.globalAlpha = alpha * rng.range(0.4, 1);
    ctx.beginPath();
    ctx.arc(r + Math.cos(a) * d, r + Math.sin(a) * d, rng.range(0.6, maxSize), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function craters(ctx, rng, r, count, rim, pit) {
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const d = Math.sqrt(rng.next()) * r * 0.82;
    const x = r + Math.cos(a) * d;
    const y = r + Math.sin(a) * d;
    const cr = rng.range(r * 0.05, r * 0.16);
    ctx.fillStyle = pit;
    ctx.beginPath();
    ctx.arc(x, y, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(1, cr * 0.18);
    ctx.beginPath();
    ctx.arc(x, y, cr, Math.PI * 0.9, Math.PI * 1.7);
    ctx.stroke();
  }
}

const PAINTERS = {
  'gas giant'(ctx, rng, r) {
    const bands = ['#d9b48a', '#b87f52', '#e8d3ac', '#a86748', '#e3c491', '#96603f', '#d9b48a', '#c08d5c'];
    let y = 0;
    let i = 0;
    while (y < r * 2) {
      const h = rng.range(r * 0.1, r * 0.24);
      ctx.fillStyle = bands[i++ % bands.length];
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= r * 2; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 3);
      ctx.lineTo(r * 2, y + h + 4);
      ctx.lineTo(0, y + h + 4);
      ctx.fill();
      y += h;
    }
    // The great storm: a rust-red eye that has outlived every chart.
    ctx.fillStyle = 'rgba(178, 74, 44, 0.85)';
    ctx.beginPath();
    ctx.ellipse(r * 1.25, r * 1.22, r * 0.3, r * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 205, 160, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r * 1.25, r * 1.22, r * 0.36, r * 0.21, 0, 0, Math.PI * 2);
    ctx.stroke();
    speckle(ctx, rng, r, 130, '#fff2d8', 0.1);
  },

  'ocean world'(ctx, rng, r) {
    const sea = ctx.createLinearGradient(0, 0, r * 0.6, r * 2);
    sea.addColorStop(0, '#1d6ea6');
    sea.addColorStop(0.55, '#155a8c');
    sea.addColorStop(1, '#0e3d66');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, r * 2, r * 2);
    speckle(ctx, rng, r, 160, '#2f83b8', 0.35, 6); // shallow swirls
    for (let i = 0; i < 6; i++) { // continents: soft-edged landmasses
      const cx = rng.range(r * 0.3, r * 1.7);
      const cy = rng.range(r * 0.35, r * 1.65);
      for (const [scale, colour] of [[1.25, 'rgba(46, 125, 100, 0.55)'], [1, '#35936e'], [0.62, '#48a877']]) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        for (let j = 0; j < 7; j++) {
          const a = (j / 7) * Math.PI * 2;
          const d = rng.range(r * 0.12, r * 0.3) * scale;
          const x = cx + Math.cos(a) * d;
          const y = cy + Math.sin(a) * d * 0.72;
          if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.20)'; // cloud streaks, long and soft
    for (let i = 0; i < 6; i++) {
      ctx.lineWidth = rng.range(3, 8);
      ctx.beginPath();
      const y = rng.range(r * 0.2, r * 1.8);
      ctx.moveTo(rng.range(-r * 0.2, r * 0.3), y);
      ctx.bezierCurveTo(r * 0.8, y - 16, r * 1.3, y + 16, rng.range(r * 1.6, r * 2.2), y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,250,255,0.9)'; // polar caps
    ctx.beginPath();
    ctx.ellipse(r, r * 0.06, r * 0.55, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    speckle(ctx, rng, r, 90, '#bfe6ff', 0.14);
  },

  'ice world'(ctx, rng, r) {
    ctx.fillStyle = '#cfe6ef';
    ctx.fillRect(0, 0, r * 2, r * 2);
    speckle(ctx, rng, r, 260, '#ffffff', 0.5, 3);
    speckle(ctx, rng, r, 120, '#9fc6dd', 0.4, 4);
    ctx.strokeStyle = 'rgba(110, 170, 205, 0.55)';
    for (let i = 0; i < 12; i++) { // cracks
      ctx.lineWidth = rng.range(0.8, 2);
      let x = rng.range(0, r * 2);
      let y = rng.range(0, r * 2);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 4; j++) {
        x += rng.range(-r * 0.3, r * 0.3);
        y += rng.range(-r * 0.3, r * 0.3);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(70, 140, 190, 0.35)'; // a frozen sea showing through
    ctx.beginPath();
    ctx.ellipse(r * 0.7, r * 1.35, r * 0.42, r * 0.22, 0.4, 0, Math.PI * 2);
    ctx.fill();
  },

  'desert world'(ctx, rng, r) {
    ctx.fillStyle = '#c98f4e';
    ctx.fillRect(0, 0, r * 2, r * 2);
    for (let i = 0; i < 10; i++) { // dune sweeps
      ctx.strokeStyle = i % 2 ? 'rgba(160, 100, 50, 0.5)' : 'rgba(232, 178, 110, 0.55)';
      ctx.lineWidth = rng.range(4, 12);
      ctx.beginPath();
      const y = rng.range(0, r * 2);
      ctx.moveTo(-10, y);
      ctx.bezierCurveTo(r * 0.6, y - r * 0.3, r * 1.4, y + r * 0.3, r * 2 + 10, y - r * 0.1);
      ctx.stroke();
    }
    speckle(ctx, rng, r, 150, '#8a5a2e', 0.3, 5);
    craters(ctx, rng, r, 7, 'rgba(240, 200, 140, 0.7)', 'rgba(120, 74, 34, 0.5)');
  },

  'ember world'(ctx, rng, r) {
    ctx.fillStyle = '#2b2226';
    ctx.fillRect(0, 0, r * 2, r * 2);
    speckle(ctx, rng, r, 200, '#453038', 0.6, 6);
    speckle(ctx, rng, r, 90, '#171216', 0.7, 5);
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) { // lava rivers
      let x = rng.range(0, r * 2);
      let y = rng.range(0, r * 2);
      ctx.strokeStyle = '#ff7a26';
      ctx.shadowColor = '#ff5a00';
      ctx.shadowBlur = 12;
      ctx.lineWidth = rng.range(2, 4.5);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 5; j++) {
        x += rng.range(-r * 0.35, r * 0.35);
        y += rng.range(-r * 0.35, r * 0.35);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 196, 90, 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    speckle(ctx, rng, r, 60, '#ffb347', 0.8, 2);
  },

  'jungle world'(ctx, rng, r) {
    ctx.fillStyle = '#2e6b34';
    ctx.fillRect(0, 0, r * 2, r * 2);
    speckle(ctx, rng, r, 420, '#1d4a24', 0.55, 7);
    speckle(ctx, rng, r, 260, '#4c9450', 0.5, 6);
    speckle(ctx, rng, r, 90, '#8fce6a', 0.35, 4);
    ctx.strokeStyle = 'rgba(90, 170, 220, 0.65)'; // a river
    ctx.lineWidth = r * 0.05;
    ctx.beginPath();
    ctx.moveTo(r * 0.1, r * 1.9);
    ctx.bezierCurveTo(r * 0.7, r * 1.2, r * 1.1, r * 1.5, r * 1.85, r * 0.35);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; // cloud wisps
    for (let i = 0; i < 6; i++) {
      ctx.lineWidth = rng.range(3, 7);
      ctx.beginPath();
      const y = rng.range(r * 0.2, r * 1.8);
      ctx.moveTo(rng.range(0, r * 0.6), y);
      ctx.lineTo(rng.range(r * 1.2, r * 2), y + rng.range(-8, 8));
      ctx.stroke();
    }
  },

  'crystal world'(ctx, rng, r) {
    ctx.fillStyle = '#4b3577';
    ctx.fillRect(0, 0, r * 2, r * 2);
    const facets = ['#6a4fa3', '#7d5fb5', '#59408c', '#8668c4', '#3f2c66'];
    for (let i = 0; i < 26; i++) { // facets
      const cx = rng.range(0, r * 2);
      const cy = rng.range(0, r * 2);
      const s = rng.range(r * 0.12, r * 0.34);
      ctx.fillStyle = rng.pick(facets);
      ctx.beginPath();
      ctx.moveTo(cx, cy - s);
      ctx.lineTo(cx + s * 0.8, cy + s * 0.5);
      ctx.lineTo(cx - s * 0.8, cy + s * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 200, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    speckle(ctx, rng, r, 130, '#e9dcff', 0.7, 1.8);
  },

  'barren world'(ctx, rng, r) {
    ctx.fillStyle = '#7a6f63';
    ctx.fillRect(0, 0, r * 2, r * 2);
    speckle(ctx, rng, r, 300, '#5d5348', 0.5, 5);
    speckle(ctx, rng, r, 200, '#97897a', 0.45, 4);
    craters(ctx, rng, r, 16, 'rgba(210, 196, 178, 0.75)', 'rgba(52, 44, 38, 0.55)');
  },

  'ringed world'(ctx, rng, r) {
    ctx.fillStyle = '#b39a72';
    ctx.fillRect(0, 0, r * 2, r * 2);
    speckle(ctx, rng, r, 240, '#8f774f', 0.45, 6);
    speckle(ctx, rng, r, 160, '#d3ba8d', 0.4, 5);
    craters(ctx, rng, r, 9, 'rgba(235, 220, 190, 0.7)', 'rgba(96, 78, 52, 0.5)');
  },
};

const ATMOSPHERE = {
  'gas giant': '#e8c491', 'ocean world': '#5fb2ff', 'ice world': '#bfe8ff',
  'desert world': '#f0b269', 'ember world': '#ff8a4a', 'jungle world': '#6fe08a',
  'crystal world': '#b79aff', 'barren world': '#c9b896', 'ringed world': '#ecd9ae',
};

const RINGED = new Set(['gas giant', 'ringed world']);

function bakeSurface(planet, rng) {
  const size = Math.ceil(planet.radius * 2 * SURFACE_SCALE);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.scale(SURFACE_SCALE, SURFACE_SCALE);
  ctx.save();
  circleClip(ctx, planet.radius);
  PAINTERS[planet.type](ctx, rng, planet.radius);
  ctx.restore();
  return canvas;
}

function bakeGlow(colour, radius) {
  const pad = radius * 0.55;
  const size = Math.ceil((radius + pad) * 2);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(radius + pad, radius + pad, radius * 0.92, radius + pad, radius + pad, radius + pad);
  gradient.addColorStop(0, colour + '55');
  gradient.addColorStop(0.45, colour + '22');
  gradient.addColorStop(1, colour + '00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return { image: canvas, pad };
}

// Builds the nine planets for a seed: archetypes shuffled onto the rings so
// the gas giant is not always the neighbour, names forged unique.
export function generatePlanets(rng) {
  const names = forgeUniqueNames(rng, PLANET_COUNT);
  const types = rng.shuffle(ARCHETYPES);
  const planets = [];
  let angle = rng.range(0, Math.PI * 2);
  for (let i = 0; i < PLANET_COUNT; i++) {
    const orbit = ORBIT_INNER + ((ORBIT_OUTER - ORBIT_INNER) * i) / (PLANET_COUNT - 1) + rng.range(-70, 70);
    angle += rng.range(0.55, 1.05);
    const radius = types[i] === 'gas giant' ? rng.range(96, 118) : rng.range(46, 78);
    const planet = {
      id: i,
      name: names[i],
      type: types[i],
      x: WORLD_CENTER + Math.cos(angle) * orbit,
      y: WORLD_CENTER + Math.sin(angle) * orbit,
      orbit,
      radius,
      spin: rng.range(0, Math.PI * 2),
      spinRate: rng.range(0.008, 0.03) * (rng.chance(0.5) ? 1 : -1),
      dataValue: 40 + Math.round(((orbit - ORBIT_INNER) / (ORBIT_OUTER - ORBIT_INNER)) * 45) + rng.int(0, 12),
      finding: rng.pick(FINDINGS[types[i]]),
      surveyed: false,
      hasRing: RINGED.has(types[i]),
      atmosphere: ATMOSPHERE[types[i]],
      anomaly: null, // world.js plants it once the planet exists
    };
    planet.surface = bakeSurface(planet, rng);
    const glow = bakeGlow(planet.atmosphere, radius);
    planet.glow = glow.image;
    planet.glowPad = glow.pad;
    planets.push(planet);
  }
  return planets;
}

// Draws one planet in world space: ring behind, glow, the turning surface,
// the fixed shading (dark away from the sun, a bright limb toward it), ring
// in front, and a dashed survey ring once the world is charted.
export function drawPlanet(ctx, planet, sun, time) {
  const { x, y, radius: r } = planet;
  const sunAngle = Math.atan2(sun.y - y, sun.x - x);

  if (planet.hasRing) drawRing(ctx, planet, true);
  ctx.drawImage(planet.glow, x - r - planet.glowPad, y - r - planet.glowPad);

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(planet.spin + time * planet.spinRate);
  ctx.drawImage(planet.surface, -r, -r, r * 2, r * 2);
  ctx.restore();

  // Terminator: a soft dark that deepens away from the sun.
  const shade = ctx.createRadialGradient(
    x + Math.cos(sunAngle) * r * 1.05, y + Math.sin(sunAngle) * r * 1.05, r * 0.25,
    x, y, r * 2.05,
  );
  shade.addColorStop(0, 'rgba(2, 4, 14, 0)');
  shade.addColorStop(0.55, 'rgba(2, 4, 14, 0.12)');
  shade.addColorStop(1, 'rgba(2, 4, 14, 0.68)');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // The lit limb: a bright crescent on the sunward edge.
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r - 1.5, sunAngle - 1.15, sunAngle + 1.15);
  ctx.stroke();

  if (planet.hasRing) drawRing(ctx, planet, false);

  if (planet.surveyed) {
    ctx.strokeStyle = 'rgba(110, 231, 255, 0.75)';
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -time * 12;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r + 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawRing(ctx, planet, behind) {
  const { x, y, radius: r } = planet;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.3);
  ctx.scale(1, 0.34);
  for (const [ringR, width, alpha] of [[1.95, 7, 0.5], [1.72, 4, 0.65], [1.55, 2.5, 0.4]]) {
    ctx.strokeStyle = `rgba(232, 217, 190, ${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    if (behind) ctx.arc(0, 0, r * ringR, Math.PI, Math.PI * 2);
    else ctx.arc(0, 0, r * ringR, 0, Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}
