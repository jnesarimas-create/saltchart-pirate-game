// config.js: palette, physics, difficulty, helpers.
export const TAU = Math.PI * 2;
export const STEP = 1 / 60;
export const BEST_KEY = 'saltchart-best-doubloons';

// Seeded RNG (mulberry32): same seed, same sea.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
// Shortest signed angle from a to b, in (-PI, PI].
export function angleDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d <= -Math.PI) d += TAU;
  return d;
}
export function angleLerp(a, b, t) { return a + angleDiff(a, b) * t; }
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

export const PALETTE = {
  seaDeep: '#0E2A38',
  seaMid: '#164254',
  seaShallow: '#1E5A6B',
  seaFoam: '#CFE8DC',
  skyAmber: '#D99B52',
  skyDusk: '#3A5468',
  skyGold: '#F2C063',
  brass: '#C9A227',
  brassLight: '#FFD166',
  parchment: '#EAD9A8',
  parchmentDark: '#C9B184',
  ink: '#2A2118',
  inkSoft: '#5A4A33',
  hullCedar: '#7A4A26',
  hullMahogany: '#5E2F1B',
  hullDark: '#3A1F12',
  deckWood: '#A67C52',
  sailIvory: '#F4EDD8',
  sailShade: '#D8C9A3',
  sailCrimson: '#A31621',
  sailCrimsonDark: '#6E0E18',
  sailBlack: '#1E1B18',
  enemyHull: '#4A2320',
  fireOrange: '#FF7A1A',
  fireYellow: '#FFC53D',
  healthGreen: '#7FB069',
  healthRed: '#C0392B',
  gold: '#FFD166',
  rum: '#B5651D',
  panelBg: 'rgba(16, 34, 44, 0.92)',
  panelEdge: '#C9A227',
};

export const WORLD = {
  width: 5600,
  height: 3800,
  // World units visible north of the player to the horizon.
  northRange: 1400,
  southRange: 500,
};

export const PLAYER = {
  length: 64,
  beam: 22,
  hullMax: 100,
  crewMax: 24,
  rumMax: 10,
  goldStart: 120,
  // Base speed (world units / second) at full sail, beam reach.
  baseSpeed: 150,
  // Turn rate (rad / second) at battle sail.
  turnRate: 0.85,
  // Cannon range in world units.
  cannonRange: 560,
  // Balls per broadside volley.
  volley: 4,
  // Seconds to reload one battery.
  reloadTime: 4.2,
};

export const SAILING = {
  // Sail speed multipliers: FURL, BATTLE, FULL.
  sailSpeed: [0.45, 0.8, 1.15],
  // Turn-rate multipliers per sail state.
  sailTurn: [1.35, 1.0, 0.62],
  // Point of sail: speed factor by heading vs wind.
  inIronsArc: 0.35, // radians either side of dead upwind: barely any drive
  closeReach: 0.55,
  beamReach: 1.0,
  broadReach: 0.92,
  run: 0.7,
  // Shoal scrape: hull damage per second aground at speed.
  shoalDamage: 3,
  // Island ram: hull damage on a hard collision.
  islandDamage: 14,
};

export const COMBAT = {
  roundHull: 8,
  roundCrew: 1,
  chainSail: 26,
  chainHull: 2,
  fireHull: 3,
  fireCrew: 3,
  fireDuration: 6,
  // Arc flight time at max range, seconds.
  flightTime: 1.15,
  // Splash damage radius at impact (world units).
  splashRadius: 46,
  // Enemy broadside range.
  enemyRange: 480,
  // Enemy volley cooldown range, seconds.
  enemyReload: [3.6, 5.2],
};

export const STATIONS = [
  { id: 'helm', name: 'Helm', icon: 'helm' },
  { id: 'gunnery', name: 'Gunnery', icon: 'cannon' },
  { id: 'rigging', name: 'Rigging', icon: 'sail' },
  { id: 'carpenter', name: 'Carpenter', icon: 'mallet' },
];

export const ECONOMY = {
  winDoubloons: 1000,
  rumDrainSeconds: 150, // one rum per this many seconds of sailing
  rumMorale: 6, // morale per rum shared at port
  repairCostPerHull: 2, // doubloons per hull point at a cove
  rumPrice: 8,
  crewPrice: 10,
};

export const DIFFICULTY = {
  spawnInterval: [7, 6, 5.5, 5, 4.5], // seconds between spawns, per sector
  maxEnemies: [3, 4, 4, 5, 6],
  bossHull: 420,
};
