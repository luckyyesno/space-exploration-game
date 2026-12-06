// random.js — a seeded random number generator (mulberry32) and the small
// helpers every generator in the game shares, plus the planet name forge.
// A world is built from one seed, so a seed always raises the same system:
// the screenshot scenes and a player's new game both lean on that.

export function makeRng(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min, max) => min + next() * (max - min),
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (probability) => next() < probability,
    shuffle: (list) => {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
}

// Planet names are forged from syllables so no two systems christen their
// worlds alike: two or three syllables, the first capitalised.
const NAME_SYLLABLES = [
  'tha', 'om', 'ka', 've', 'ny', 'ze', 'ru', 'ael', 'sar', 'bel',
  'cor', 'dra', 'esh', 'fal', 'gor', 'hal', 'ith', 'jor', 'kel', 'lum',
  'mir', 'nor', 'oth', 'pel', 'rath', 'sol', 'ume', 'vel', 'wor', 'xan',
  'yor', 'zan', 'bri', 'tus', 'wen', 'ilo', 'ara', 'une',
];

export function forgePlanetName(rng) {
  const parts = rng.int(2, 3);
  let name = '';
  for (let i = 0; i < parts; i++) name += rng.pick(NAME_SYLLABLES);
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// Names already taken in a system are skipped, so all nine worlds differ.
export function forgeUniqueNames(rng, count) {
  const names = new Set();
  while (names.size < count) names.add(forgePlanetName(rng));
  return [...names];
}
