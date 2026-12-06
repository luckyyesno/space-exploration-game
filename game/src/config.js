// config.js — every tuning number for Starward Survey in one place: the size of
// the star system, how the ship flies and drinks fuel, what a scan takes and
// pays, and the colours the whole game shares. Nothing here draws or decides;
// it only states the figures the other modules build on.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

// The star system is one square of space with the sun at its centre. Planets
// ride nine orbital rings between the inner and outer radii.
export const WORLD_SIZE = 6400;
export const WORLD_CENTER = WORLD_SIZE / 2;
export const SUN_RADIUS = 92;
export const SUN_HEAT_RADIUS = 300;
export const ORBIT_INNER = 760;
export const ORBIT_OUTER = 2920;
export const PLANET_COUNT = 9;
export const ASTEROID_BELT_RADIUS = 1980;
export const ASTEROID_BELT_WIDTH = 300;
export const ASTEROID_COUNT = 90;
export const FUEL_POD_COUNT = 6;

// The ship: a survey cutter that thrusts, drifts and brakes. Speeds are pixels
// a second, burns are fuel a second.
export const SHIP_TURN_RATE = 3.4;
export const SHIP_THRUST = 165;
export const SHIP_BOOST_MULTIPLIER = 2.1;
export const SHIP_BRAKE_DAMPING = 2.6;
export const SHIP_DRAG = 0.1;
export const SHIP_MAX_SPEED = 360;
export const SHIP_BOOST_MAX_SPEED = 520;
export const FUEL_MAX = 100;
export const FUEL_BURN = 3.1;
export const FUEL_BURN_BOOST = 6.8;
export const HULL_MAX = 100;

// Docking at the station: inside the ring and slower than the limit, fuel and
// hull flow back aboard.
export const STATION_ORBIT_RADIUS = 430;
export const STATION_DOCK_RADIUS = 150;
export const STATION_DOCK_MAX_SPEED = 55;
export const STATION_REFUEL_RATE = 14;
export const STATION_REPAIR_RATE = 5;

// Scanning: hold the key inside a planet's scan ring for SCAN_SECONDS. A full
// survey pays data; the anomaly a survey reveals pays a bonus when visited.
export const SCAN_SECONDS = 2.4;
export const SCAN_RANGE_PAD = 165;
export const ANOMALY_TRIGGER_RADIUS = 64;
export const FUEL_POD_AMOUNT = 30;
export const FUEL_POD_RADIUS = 16;

// Collision damage starts past these impact speeds; the sun's heat is a flat
// rate inside its heat radius.
export const PLANET_SOFT_IMPACT = 75;
export const ASTEROID_SOFT_IMPACT = 65;
export const SUN_HEAT_DAMAGE = 7;

// Shared colours. Light in this system always comes from the sun, so painters
// shade away from it and rim toward it with these.
export const COLOURS = {
  spaceTop: '#05070f',
  spaceBottom: '#0a1130',
  hudPanel: 'rgba(8, 16, 34, 0.72)',
  hudEdge: 'rgba(110, 200, 255, 0.45)',
  hudText: '#cfe8ff',
  hudDim: '#7fa6c9',
  accent: '#6ee7ff',
  good: '#7dffb0',
  warn: '#ffd166',
  bad: '#ff6b6b',
  data: '#ffe066',
};
