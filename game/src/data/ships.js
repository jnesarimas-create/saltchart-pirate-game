// ships.js: hull tiers, enemy archetypes, boss phases.
import { DIFFICULTY } from '../config.js';


export const HULL_TIERS = [
  { name: 'Sloop', hull: 100, speed: 1.0, guns: 4, hold: 20, price: 0 },
  { name: 'Brig', hull: 140, speed: 0.97, guns: 6, hold: 26, price: 220 },
  { name: 'Frigate', hull: 190, speed: 0.94, guns: 8, hold: 32, price: 480 },
  { name: 'Galleon', hull: 250, speed: 0.9, guns: 10, hold: 40, price: 850 },
];

// Enemy archetypes. `sail` is sail HP vs chain shot.
export const ENEMY_TYPES = {
  sloop: {
    name: 'Patrol Sloop',
    hull: 45, sail: 40, crew: 8, speed: 132, turn: 1.05,
    guns: 2, reload: 4.6, gold: 45, cargo: 'rum',
    length: 52, sailStyle: 'crimson',
  },
  merchantman: {
    name: 'Heavy Merchantman',
    hull: 110, sail: 60, crew: 12, speed: 88, turn: 0.55,
    guns: 3, reload: 5.4, gold: 130, cargo: 'spices',
    length: 78, sailStyle: 'plain',
  },
  mortar: {
    name: 'Mortar Brig',
    hull: 70, sail: 50, crew: 10, speed: 96, turn: 0.7,
    guns: 2, reload: 6.5, gold: 110, cargo: 'powder',
    length: 64, sailStyle: 'black',
  },
  fireship: {
    name: 'Fireship',
    hull: 30, sail: 35, crew: 6, speed: 148, turn: 1.15,
    guns: 0, reload: 99, gold: 30, cargo: 'timber',
    length: 48, sailStyle: 'black',
  },
  ironcrown: {
    name: 'HMS Ironcrown',
    hull: DIFFICULTY.bossHull, sail: 120, crew: 40, speed: 92, turn: 0.5,
    guns: 8, reload: 3.8, gold: 600, cargo: 'bullion',
    length: 110, sailStyle: 'crown',
  },
};

// Boss phases: armour, behaviour, visuals.
export const BOSS_PHASES = [
  {
    name: 'Iron Broadside',
    untilHull: 0.66,
    desc: 'Armoured broadsides. She trades shot for shot and barely feels it.',
    armour: 0.5, // incoming hull damage halved while the armour holds
    mortar: false,
    escorts: 0,
  },
  {
    name: 'Sweeping Mortars',
    untilHull: 0.33,
    desc: 'Her deck mortars open up — watch the red rings and be elsewhere.',
    armour: 0.25,
    mortar: true,
    escorts: 0,
  },
  {
    name: 'The Crown Closes In',
    untilHull: 0,
    desc: 'Escort sloops screen her while she comes about for the kill.',
    armour: 0,
    mortar: true,
    escorts: 2,
  },
];

// Horizon traffic: four ships on fixed slots, >=130px apart.
export const HORIZON_SHIPS = [
  { name: 'Crimson Galleon', sailStyle: 'crimson', speed: 26, length: 96 },
  { name: 'Distant Merchantman', sailStyle: 'plain', speed: 20, length: 84 },
  { name: 'Black Brig', sailStyle: 'black', speed: 30, length: 72 },
  { name: 'Scarlet Frigate', sailStyle: 'crimson', speed: 28, length: 90 },
];
