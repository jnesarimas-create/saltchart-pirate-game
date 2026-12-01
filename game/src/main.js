// main.js: bootstrap, loop, state machine, autopilot.
import { STEP, BEST_KEY, PLAYER, ECONOMY, SAILING, clamp, angleDiff } from './config.js';
import { setViewport, setCamera, worldToScreen, screenToWorld, getViewport } from './projection.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_CHART, ACTION_DOCK, ACTION_MUTE, ACTION_SHIFT_PREV, ACTION_AMMO0, ACTION_AMMO1, ACTION_AMMO2, ACTION_JETTISON } from './input.js';
import { createAudio } from './audio.js';
import { buildChart } from './data/sectors.js';
import { HULL_TIERS, BOSS_PHASES, HORIZON_SHIPS } from './data/ships.js';
import { CARGO_TYPES, AMMO_TYPES, UPGRADES, cargoWeight } from './data/cargoAndUpgrades.js';
import { stepWind, stepShip, shoalUnder, resolveIslands, pushWake, SAIL_NAMES, pointOfSailFactor } from './sim/sailing.js';
import { activeBattery, fireVolley, stepBalls, resolveImpact, fireMortar, muzzlePosition } from './sim/combat.js';
import { spawnEnemy, spawnBoss, bossPhase, stepEnemy, bossExtras } from './sim/ai.js';
import { stationBonuses, shiftCrew, assignCrew, stepMorale, stepPatching, cargoSpeedMul, sellCargo, buyRum, repairHull, hireCrew, jettisonCargo, currentPrices, reconcileCrew } from './sim/crewAndEconomy.js';
import { drawSky, drawSea, drawFog, drawCompassRose } from './render/oceanAndChart.js';
import { drawShip, drawAimArc, drawBalls, drawParticles, drawPickups, drawNodes, drawHorizonShips, drawMortarWarnings } from './render/entities.js';
import { drawHUD, drawCrewCargoPanel, drawChartOverlay, drawPortModal, drawTitle, drawGameOver, drawVictory } from './render/hudAndPanels.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  setViewport(canvas.width, canvas.height);
}
window.addEventListener('resize', resize);
resize();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off */ }
}

function makePlayer(entry) {
  return {
    x: entry.x, y: entry.y, heading: -Math.PI / 2, speed: 0,
    baseSpeed: PLAYER.baseSpeed, turnRate: PLAYER.turnRate,
    sail: 1, length: PLAYER.length, beam: PLAYER.beam,
    hull: PLAYER.hullMax, hullMax: PLAYER.hullMax,
    crew: PLAYER.crewMax, crewMax: PLAYER.crewMax,
    stations: { helm: 6, gunnery: 6, rigging: 6, carpenter: 6 },
    morale: 80, rumTimer: ECONOMY.rumDrainSeconds, moraleMul: 1,
    gold: PLAYER.goldStart,
    cargo: { spices: 2, silk: 2, bullion: 1, rum: 4, powder: 3, timber: 1 },
    holdMax: HULL_TIERS[0].hold,
    ammo: 0, volley: PLAYER.volley, cannonRange: PLAYER.cannonRange,
    reloadPort: 0, reloadStarboard: 0,
    speedBonus: 0, armour: 0, patchBonus: 0,
    upgradesOwned: [], wake: [], wakeTimer: 0, fire: 0,
    sailStyle: 'ivory', sailFrac: 1,
  };
}

function createState() {
  const chart = buildChart(seed);
  const sector = chart[0];
  const entry = sector.nodes.find((n) => n.kind === 'entry');
  const state = {
    time: 0,
    screen: 'title',
    paused: false,
    endless: false,
    seed,
    chart,
    sectorIndex: 0,
    sector,
    sectorDone: false,
    sectorsCleared: 0,
    player: makePlayer(entry),
    wind: { dir: sector.windDir, strength: sector.windStrength, gust: 1 },
    enemies: [],
    balls: [],
    particles: [],
    pickups: [],
    horizonShips: HORIZON_SHIPS.map((h, i) => ({
      ...h, x: entry.x, y: 0, heading: 0, sailStyle: h.sailStyle,
      slot: getViewport().w * 0.54 + i * 130, sx: getViewport().w * 0.54 + i * 130,
    })),
    // Horizon ships ride fixed slots, >=130px apart.
    autopilot: null,
    spawnTimer: 6,
    message: null,
    loseCause: null,
    best: readBest(),
    stats: { sunk: 0, goldEarned: 0, shotsFired: 0, hits: 0 },
    ui: { hits: [] },
    portName: null,
    shake: 0,
    bossSpawned: false,
  };
  return state;
}

const state = createState();
window.__saltchart = {
  state,
  worldToScreen,
  screenToWorld,
  version: 'saltchart-rev3',
};

function announce(message) { status.textContent = message; }
function banner(text, seconds = 4) {
  state.message = { text, until: state.time + seconds };
}

function addParticles(kind, x, y, n, size = 5) {
  for (let i = 0; i < n; i += 1) {
    state.particles.push({
      kind, x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 20,
      z: kind === 'fire' ? 8 + Math.random() * 20 : 0,
      vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20,
      age: 0, life: 0.5 + Math.random() * 0.7, size: size * (0.6 + Math.random() * 0.8),
    });
  }
  if (state.particles.length > 400) state.particles.splice(0, state.particles.length - 400);
}

function applyHits(hits, ball) {
  for (const h of hits) {
    const s = h.ship;
    if (s.sunk) continue;
    if (s === state.player) {
      const armour = 1 - (state.player.armour ?? 0) * 0.5;
      s.hull -= h.hull * armour;
      // Boss crew casualties cut 60%, 2.75 s cooldown; hull untouched.
      let crewHit = h.crew;
      if (ball?.from?.type === 'ironcrown') {
        if (state.time < (s.casualtyImmuneUntil ?? 0)) crewHit = 0;
        else { crewHit *= 0.4; s.casualtyImmuneUntil = state.time + 2.75; }
      }
      s.crew = Math.max(0, s.crew - crewHit);
    } else {
      const armour = 1 - (s.armour ?? 0);
      s.hull -= h.hull * armour;
      s.sail -= h.sail;
      s.crew = Math.max(0, s.crew - h.crew);
      if (h.fire > 0) s.fire = Math.max(s.fire, h.fire);
    }
    if (h.hull > 0 || h.sail > 0) state.stats.hits += 1;
    if (h.hull > 0) addParticles('splinter', s.x, s.y, 4, 5);
    if (s.fire > 0) addParticles('fire', s.x, s.y, 3, 6);
    if (s.hull <= 0 && !s.sunk) sinkShip(s);
    else if (s.crew <= 0 && s !== state.player && !s.sunk && s.type !== 'ironcrown') {
      // The boss is never crew-captured: a surrender soft-locks the win.
      s.sunk = true;
      captureShip(s);
    }
  }
  reconcileCrew(state.player);
}

function sinkShip(s) {
  s.sunk = true;
  addParticles('splash', s.x, s.y, 26, 9);
  addParticles('smoke', s.x, s.y, 12, 10);
  audio.boom();
  if (s === state.player) return;
  state.stats.sunk += 1;
  const gold = s.loot ?? 40;
  state.pickups.push({ x: s.x + 30, y: s.y + 10, kind: 'gold', amount: gold });
  state.pickups.push({ x: s.x - 30, y: s.y - 10, kind: 'cargo', amount: s.cargoKind ?? 'timber' });
  if (s.type === 'ironcrown') {
    banner('HMS IRONCROWN IS SUNK! The Crown is broken — fill the hold to 1,000 doubloons to win!', 6);
    state.sector.nodes.find((n) => n.kind === 'boss').done = true;
    state.bossSunk = true;
    state.sectorsCleared = 5;
    checkVictory();
  } else {
    banner(`${s.name} sunk! +${gold} doubloons in the water — sail over it to claim.`, 4);
  }
}

function captureShip(s) {
  state.stats.sunk += 1;
  const gold = Math.floor((s.loot ?? 40) * 0.6);
  state.player.gold += gold;
  state.stats.goldEarned += gold;
  banner(`${s.name} strikes her colours! Cargo taken, +${gold} doubloons.`, 4);
}

function checkVictory() {
  if (state.endless) return;
  if (state.bossSunk && state.player.gold >= 1000) {
    state.screen = 'victory';
    if (Math.floor(state.player.gold) > state.best) {
      state.best = Math.floor(state.player.gold);
      saveBest(state.best);
    }
    announce('Victory. The Shattered Shoals are yours.');
    audio.bell();
  }
}

function loseGame(cause) {
  if (state.screen === 'gameover') return;
  state.screen = 'gameover';
  state.loseCause = cause;
  if (Math.floor(state.player.gold) > state.best) {
    state.best = Math.floor(state.player.gold);
    saveBest(state.best);
  }
  announce(`Lost at sea. ${cause}`);
}

function advanceSector() {
  if (state.sectorIndex >= 4) return;
  state.sectorIndex += 1;
  state.sectorsCleared = Math.max(state.sectorsCleared, state.sectorIndex);
  state.sector = state.chart[state.sectorIndex];
  state.sectorDone = false;
  const entry = state.sector.nodes.find((n) => n.kind === 'entry');
  const p = state.player;
  p.x = entry.x;
  p.y = entry.y;
  p.heading = -Math.PI / 2;
  p.speed = 0;
  p.fire = 0;
  state.enemies = [];
  state.balls = [];
  state.autopilot = null;
  state.bossSpawned = false;
  state.bossSunk = false;
  state.wind.dir = state.sector.windDir;
  state.wind.strength = state.sector.windStrength;
  banner(`${state.sector.name} — ${state.sector.blurb}`, 5);
  audio.bell();
}

function arriveAtNode(node) {
  if (node.kind === 'cove') node.visited = true;
  else if (node.kind !== 'boss') node.done = true;
  const p = state.player;
  if (node.kind === 'cove') {
    state.portName = node.name;
    state.screen = 'port';
    announce(`${node.name}. The ledger is open.`);
    audio.bell();
  } else if (node.kind === 'convoy') {
    for (let i = 0; i < 2; i += 1) {
      state.enemies.push(spawnEnemy('merchantman', p, Math.random, state.time));
    }
    banner('A merchant convoy! Take her cargo — watch for her escort.', 4);
  } else if (node.kind === 'squall') {
    state.wind.strength = Math.min(1.8, state.wind.strength + 0.7);
    state.squallTimer = 25;
    const gold = 40 + Math.floor(Math.random() * 60);
    p.gold += gold;
    state.stats.goldEarned += gold;
    banner(`Rode out the ${node.name}! Flotsam recovered: +${gold} doubloons.`, 4);
  } else if (node.kind === 'wreck') {
    const gold = 100 + Math.floor(Math.random() * 70);
    const kind = ['spices', 'silk', 'bullion'][Math.floor(Math.random() * 3)];
    p.gold += gold;
    p.cargo[kind] = (p.cargo[kind] ?? 0) + 2;
    state.stats.goldEarned += gold;
    banner(`Salvaged the wreck! +${gold} doubloons and 2 ${CARGO_TYPES[kind].name}.`, 4);
  } else if (node.kind === 'exit') {
    advanceSector();
  } else if (node.kind === 'boss') {
    if (!state.bossSpawned) {
      state.bossSpawned = true;
      const boss = spawnBoss(p, state.time);
      boss.phaseName = BOSS_PHASES[0].name;
      state.enemies.push(boss);
      banner('HMS IRONCROWN — all hands to battle stations!', 5);
      audio.bell();
    }
  }
}


function obstacleOnCourse(ship, target, sector) {
  let best = null;
  let bestD = Infinity;
  const tx = target.x - ship.x;
  const ty = target.y - ship.y;
  const len2 = tx * tx + ty * ty;
  const check = (o, margin) => {
    const ox = o.x - ship.x;
    const oy = o.y - ship.y;
    const along = len2 > 0 ? (ox * tx + oy * ty) / len2 : 0;
    if (along < 0.05 || along > 1) return;
    const cx = ship.x + tx * along;
    const cy = ship.y + ty * along;
    const clearance = Math.hypot(o.x - cx, o.y - cy) - o.r - margin;
    if (clearance < 0) {
      const d = Math.hypot(ox, oy);
      if (d < bestD) { bestD = d; best = o; }
    }
  };
  for (const is of sector.islands) check(is, 70);
  return best;
}

// Is a waypoint clear of every island and shoal?
function waypointClear(wp, sector) {
  for (const is of sector.islands) {
    if (Math.hypot(wp.x - is.x, wp.y - is.y) < is.r + 80) return false;
  }
  for (const sh of sector.shoals) {
    if (Math.hypot(wp.x - sh.x, wp.y - sh.y) < sh.r + 40) return false;
  }
  return wp.x > 120 && wp.x < 5480 && wp.y > 120 && wp.y < 3680;
}

// Nearest island to the ship (edge distance).
function nearestIsland(ship, sector) {
  let best = null;
  let bestD = Infinity;
  for (const is of sector.islands) {
    const d = Math.hypot(is.x - ship.x, is.y - ship.y) - is.r;
    if (d < bestD) { bestD = d; best = is; }
  }
  return best;
}

function nearestNode(x, y, maxDist, forDock = false) {
  let best = null;
  let bestD = maxDist;
  for (const n of state.sector.nodes) {
    if (n.kind === 'entry') continue;
    if (n.done) continue;
    if (n.kind === 'cove' && n.visited && !forDock) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

function stepGame(dt) {
  const p = state.player;
  state.time += dt;
  const bonuses = stationBonuses(p);
  stepWind(state.wind, dt, state.time, state.sector);
  if (state.squallTimer > 0) state.squallTimer -= dt;

  const rudder = input.rudder();
  const sailDelta = input.sailDelta();
  if (sailDelta !== 0 && !stepGame._sailHeld) {
    p.sail = clamp(p.sail + (sailDelta > 0 ? 1 : -1), 0, 2);
    // No sail toast: the top-left HUD already shows sail state always.
  }
  stepGame._sailHeld = sailDelta !== 0;
  let autoRudder = 0;
  if (state.autopilot) {
    const t = state.autopilot;
    const dest = t.detour ?? t;
    const block = obstacleOnCourse(p, dest, state.sector);
    if (block && block !== t.detourFor) {
      const bearing = Math.atan2(dest.y - p.y, dest.x - p.x);
      let chosen = null;
      let bestScore = Infinity;
      for (const side of [1, -1]) {
        const px = -Math.sin(bearing) * side;
        const py = Math.cos(bearing) * side;
        const wp = { x: block.x + px * (block.r + 240), y: block.y + py * (block.r + 240) };
        const clear = waypointClear(wp, state.sector);
        const turn = Math.abs(angleDiff(p.heading, Math.atan2(wp.y - p.y, wp.x - p.x)));
        const score = (clear ? 0 : 1000) + turn;
        if (score < bestScore) { bestScore = score; chosen = wp; }
      }
      t.detour = chosen;
      t.detourFor = block;
    }
    const target = t.detour ?? t;
    const upwind = state.wind.dir + Math.PI;
    const toTarget = Math.atan2(target.y - p.y, target.x - p.x);
    const tackAngle = 1.0;
    const vmgOf = (h) => pointOfSailFactor(h, state.wind.dir) * Math.cos(angleDiff(h, toTarget));
    const vDirect = vmgOf(toTarget);
    const vPort = vmgOf(upwind + tackAngle);
    const vStar = vmgOf(upwind - tackAngle);
    const vals = { direct: vDirect, port: vPort, starboard: vStar };
    let mode = t.sailMode ?? 'direct';
    let bestV = vals[mode];
    for (const m of ['direct', 'port', 'starboard']) {
      if (vals[m] > bestV * 1.2) { mode = m; bestV = vals[m]; }
    }
    t.sailMode = mode;
    const bearing = mode === 'direct' ? toTarget : mode === 'port' ? upwind + tackAngle : upwind - tackAngle;
    const diff = angleDiff(p.heading, bearing);
    autoRudder = diff > 0.08 ? 1 : diff < -0.08 ? -1 : 0;
    const distToTarget = Math.hypot(target.x - p.x, target.y - p.y);
    if (state.time < (t.escapeUntil ?? 0)) p.sail = 1;
    else if (Math.abs(diff) > 1.8) p.sail = 0;
    else if (Math.abs(diff) > 0.9) p.sail = 1;
    else p.sail = distToTarget < 250 ? 0 : distToTarget < 500 ? 1 : 2;
    if (t.detour) {
      const dd = Math.hypot(t.detour.x - p.x, t.detour.y - p.y);
      if (dd < 130) { t.detour = null; t.detourFor = null; }
    } else {
      const d = Math.hypot(t.x - p.x, t.y - p.y);
      if (d < 130) {
        const node = state.sector.nodes.find((n) => n.id === t.nodeId);
        state.autopilot = null;
        if (node) arriveAtNode(node);
      }
    }
    if (Math.abs(p.speed) < 15) {
      t.stuckTimer = (t.stuckTimer ?? 0) + dt;
      if (t.stuckTimer > 1.5 && state.time > (t.escapeCooldownUntil ?? 0)) {
        t.stuckTimer = 0;
        t.escapeUntil = state.time + 2.0;
        t.escapeCooldownUntil = state.time + 5.0;
        const is = nearestIsland(p, state.sector);
        if (is) {
          const dx = p.x - is.x;
          const dy = p.y - is.y;
          const d = Math.hypot(dx, dy) || 1;
          t.detour = { x: p.x + (dx / d) * 600, y: p.y + (dy / d) * 600 };
          t.detourFor = is;
        } else {
          const side = Math.random() < 0.5 ? 1 : -1;
          t.detour = {
            x: p.x + -Math.sin(bearing) * side * 500,
            y: p.y + Math.cos(bearing) * side * 500,
          };
          t.detourFor = null;
        }
      }
    } else {
      t.stuckTimer = 0;
    }
  }
  stepShip(p, state.wind, dt, {
    rudder: state.autopilot ? autoRudder : rudder,
    speedBonus: bonuses.speed * (1 + (p.speedBonus ?? 0)),
    turnBonus: bonuses.turn * p.moraleMul,
    cargoMul: cargoSpeedMul(p),
  });
  const shoal = shoalUnder(p, state.sector.shoals);
  if (shoal && Math.abs(p.speed) > 60) {
    p.hull -= (SAILING.shoalDamage * (1 - (p.armour ?? 0) * 0.4)) * dt;
    if (Math.random() < dt * 2) addParticles('spray', p.x, p.y, 1, 6);
  }
  const impact = resolveIslands(p, state.sector.islands);
  if (impact > 40) {
    p.hull -= 14 * (1 - (p.armour ?? 0) * 0.4);
    addParticles('spray', p.x, p.y, 8, 8);
    banner('Rammed the rocks! The hull complains.', 2);
  }
  pushWake(p, dt);
  const mutiny = stepMorale(p, dt);
  if (mutiny) { loseGame('The rum ran dry and the crew mutinied. The ledger closes.'); return; }
  stepPatching(p, dt, bonuses);
  if (p.fire > 0) {
    p.fire -= dt;
    p.hull -= 2 * dt;
    // A burning deck costs hands at 0.4/s, nothing inside the cooldown.
    if (state.time >= (p.casualtyImmuneUntil ?? 0)) p.crew = Math.max(0, p.crew - 0.4 * dt);
    if (Math.random() < dt * 8) addParticles('fire', p.x, p.y, 1, 6);
  }
  p.reloadPort = Math.max(0, p.reloadPort - dt * bonuses.reload * p.moraleMul);
  p.reloadStarboard = Math.max(0, p.reloadStarboard - dt * bonuses.reload * p.moraleMul);

  const mouse = input.mouse();
  const aim = screenToWorld(mouse.x, mouse.y);
  const side = activeBattery(p, aim.x, aim.y);
  const reload = side === 1 ? p.reloadStarboard : p.reloadPort;
  if (input.firing() && reload <= 0 && state.screen === 'sailing') {
    const dist = Math.hypot(aim.x - p.x, aim.y - p.y);
    if (dist < p.cannonRange * 1.15 && dist > 60) {
      if (p.ammo === 2 && (p.cargo.powder ?? 0) <= 0) {
        banner('Out of powder! Fire pots need a keg — buy powder at a cove.', 2.5);
      } else {
        if (p.ammo === 2) p.cargo.powder -= 1;
        const balls = fireVolley(p, aim.x, aim.y, p.ammo, state.time);
        for (const b of balls) state.balls.push(b);
        const mz = muzzlePosition(p, side);
        addParticles('flash', mz.x, mz.y, 1, 11);
        input.clearFireQueued();
        state.stats.shotsFired += 1;
        if (side === 1) p.reloadStarboard = 4.2;
        else p.reloadPort = 4.2;
        audio.boom();
        state.shake = Math.max(state.shake, 0.25);
      }
    }
  }

  state.spawnTimer -= dt;
  const maxEnemies = [3, 4, 4, 5, 6][state.sectorIndex];
  if (state.spawnTimer <= 0 && state.enemies.filter((e) => !e.sunk).length < maxEnemies && !state.bossSpawned) {
    state.spawnTimer = [14, 12, 11, 10, 9][state.sectorIndex];
    const table = state.sector.spawnTable;
    const r = Math.random();
    let type = 'sloop';
    let acc = 0;
    for (let i = 0; i < table.length; i += 1) {
      acc += table[i];
      if (r <= acc) { type = ['sloop', 'merchantman', 'mortar', 'fireship'][i]; break; }
    }
    state.enemies.push(spawnEnemy(type, p, Math.random, state.time));
  }
  for (const e of state.enemies) {
    if (e.sunk) continue;
    const action = stepEnemy(e, p, dt, state.time, Math.random);
    pushWake(e, dt);
    if (e.fire > 0) {
      e.fire -= dt;
      e.hull -= 2 * dt;
      e.crew = Math.max(0, e.crew - dt);
      if (Math.random() < dt * 8) addParticles('fire', e.x, e.y, 1, 6);
      if (e.hull <= 0) sinkShip(e);
    }
    if (action?.explode) {
      addParticles('fire', action.x, action.y, 20, 9);
      addParticles('smoke', action.x, action.y, 10, 10);
      p.hull -= 18;
      // Toast only while the burst renders, never in a boss fight.
      if (!state.bossSpawned || state.bossSunk) banner('The fireship blew up against your hull!', 1.2);
      audio.boom();
      continue;
    }
    if (action?.fire) {
      const sideE = activeBattery(e, action.fire.tx, action.fire.ty);
      const balls = fireVolley(e, action.fire.tx, action.fire.ty, action.fire.ammo, state.time);
      for (const b of balls) state.balls.push(b);
      const mzE = muzzlePosition(e, sideE);
      addParticles('flash', mzE.x, mzE.y, 1, 9);
      audio.boom();
    }
    if (action?.mortar) {
      state.balls.push(fireMortar(e, action.mortar.tx, action.mortar.ty));
    }
    if (e.type === 'ironcrown') {
      const phase = bossPhase(e);
      if (phase) {
        e.phaseName = phase.name;
        banner(`HMS Ironcrown — ${phase.name}: ${phase.desc}`, 5);
        audio.bell();
        if (phase.escorts > 0) {
          for (let i = 0; i < phase.escorts; i += 1) state.enemies.push(spawnEnemy('sloop', p, Math.random, state.time));
        }
      }
      for (const ex of bossExtras(e, p, dt, state.time, Math.random)) {
        if (ex.mortar) state.balls.push(fireMortar(e, ex.mortar.tx, ex.mortar.ty));
      }
    }
  }
  state.enemies = state.enemies.filter((e) => {
    if (!e.sunk) return true;
    if (e.type === 'ironcrown') return true;
    e.sunkAt = e.sunkAt ?? state.time;
    return state.time - e.sunkAt < 8;
  });

  const landed = stepBalls(state.balls, dt);
  for (const b of landed) {
    audio.splash();
    const ships = [p, ...state.enemies];
    const hits = resolveImpact(b, ships, (kind, x, y, n) => addParticles(kind, x, y, n));
    applyHits(hits, b);
  }

  for (const pt of state.particles) {
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.z = Math.max(0, (pt.z ?? 0) - 12 * dt);
  }
  state.particles = state.particles.filter((pt) => pt.age < pt.life);
  for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
    const pk = state.pickups[i];
    const d = Math.hypot(pk.x - p.x, pk.y - p.y);
    if (d < 70) {
      if (pk.kind === 'gold') {
        p.gold += pk.amount;
        state.stats.goldEarned += pk.amount;
        banner(`Claimed ${pk.amount} doubloons from the wreck.`, 3);
      } else {
        const w = cargoWeight(p.cargo);
        if (w < p.holdMax * 1.5) {
          p.cargo[pk.amount] = (p.cargo[pk.amount] ?? 0) + 1;
          banner(`Salvaged a crate of ${CARGO_TYPES[pk.amount].name}.`, 3);
        } else {
          banner('Hold is full — no room for the salvage.', 3);
        }
      }
      state.pickups.splice(i, 1);
    }
  }
  for (const hs of state.horizonShips) {
    hs.sx = hs.slot + Math.sin(state.time * 0.12 + hs.slot * 0.013) * 10;
    hs.x = screenToWorld(hs.sx, 150).x;
    hs.y = p.y - 1380;
  }

  if (!state.autopilot) {
    const node = nearestNode(p.x, p.y, 130);
    if (node) arriveAtNode(node);
  }

  reconcileCrew(p);
  if (p.hull <= 0) { loseGame('Your hull gave out under the guns. The sea takes the Saltchart.'); return; }
  // The HUD shows whole hands, so fewer than one living hand is a lost
  // ship — a 0-crew ghost ship can never sail or fire.
  if (Math.floor(p.crew) <= 0) { loseGame('Your crew is gone — the ship is overrun and the ledger closes.'); return; }
  if (state.bossSunk && p.gold >= 1000) checkVictory();

  const cam = { x: p.x, y: p.y };
  setCamera(cam.x, cam.y);
  state.shake = Math.max(0, state.shake - dt);
}

function handleClick(click) {
  const hits = state.ui.hits;
  for (let i = hits.length - 1; i >= 0; i -= 1) {
    const h = hits[i];
    if (click.x >= h.x && click.x <= h.x + h.w && click.y >= h.y && click.y <= h.y + h.h) {
      audio.click();
      return doAction(h.action, h.data);
    }
  }
  return false;
}

function doAction(action, data) {
  const p = state.player;
  const prices = currentPrices(state.sectorIndex);
  switch (action) {
    case 'start':
      audio.ensure();
      audio.resume();
      resetRun();
      state.screen = 'sailing';
      input.clearFireQueued();
      announce('Sailing. Wind at your back, captain.');
      return true;
    case 'endless':
      audio.ensure();
      state.endless = true;
      state.screen = 'sailing';
      return true;
    case 'ammo':
      p.ammo = data;
      banner(`${AMMO_TYPES[data].name} loaded.`, 1.5);
      return true;
    case 'station':
      if (assignCrew(p, data)) banner(`A hand moves to the ${data} station.`, 1.5);
      return true;
    case 'hire':
      if (hireCrew(p)) banner('A new hand signs on.', 2);
      return true;
    case 'sell': {
      const earned = sellCargo(p, data, prices);
      if (earned > 0) {
        state.stats.goldEarned += earned;
        banner(`Sold ${CARGO_TYPES[data].name} for ${earned} doubloons.`, 2);
      }
      return true;
    }
    case 'upgrade': {
      const u = UPGRADES.find((x) => x.id === data);
      if (u && p.gold >= u.price && !p.upgradesOwned.includes(u.id)) {
        p.gold -= u.price;
        p.upgradesOwned.push(u.id);
        u.apply(p);
        banner(`${u.name} fitted!`, 2.5);
      }
      return true;
    }
    case 'repair': {
      const fixed = repairHull(p, Math.floor(p.hullMax - p.hull));
      if (fixed > 0) banner(`Hull patched: +${fixed}.`, 2);
      return true;
    }
    case 'buyRum':
      if (buyRum(p)) banner('A barrel of rum comes aboard.', 2);
      return true;
    case 'chartNode': {
      const node = state.sector.nodes.find((n) => n.id === data);
      if (node && !node.done) {
        state.autopilot = { x: node.x, y: node.y, nodeId: node.id };
        state.screen = 'sailing';
        banner(`Course set for ${node.name}. The helm has her.`, 3);
      }
      return true;
    }
    case 'closeChart':
      state.screen = 'sailing';
      return true;
    case 'closePort':
      state.screen = 'sailing';
      announce('Under way again.');
      return true;
    default:
      return false;
  }
}

function resetRun() {
  const fresh = createState();
  for (const k of Object.keys(fresh)) state[k] = fresh[k];
  state.best = readBest();
}

function handleActions() {
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) {
    const muted = audio.toggleMute();
    banner(muted ? 'Sound off.' : 'Sound on.', 1.5);
  }
  if (actions & ACTION_CONFIRM) {
    if (state.screen === 'title' || state.screen === 'gameover') {
      audio.ensure();
      audio.resume();
      resetRun();
      state.screen = 'sailing';
      input.clearFireQueued();
      announce('Sailing. Wind at your back, captain.');
    } else if (state.screen === 'victory') {
      resetRun();
      state.screen = 'sailing';
    }
  }
  if (actions & ACTION_PAUSE) {
    if (state.screen === 'sailing') {
      state.paused = !state.paused;
      announce(state.paused ? 'Paused.' : 'Playing.');
    } else if (state.screen === 'port' || state.screen === 'chart') {
      state.screen = 'sailing';
    }
  }
  if (actions & ACTION_CHART) {
    if (state.screen === 'sailing') { state.screen = 'chart'; audio.click(); }
    else if (state.screen === 'chart') state.screen = 'sailing';
  }
  if (actions & ACTION_DOCK) {
    if (state.screen === 'sailing') {
      const node = nearestNode(state.player.x, state.player.y, 220, true);
      if (node?.kind === 'cove') arriveAtNode(node);
      else shiftCrew(state.player, 1);
    }
  }
  if (actions & ACTION_SHIFT_PREV) shiftCrew(state.player, -1);
  if (actions & ACTION_AMMO0) state.player.ammo = 0;
  if (actions & ACTION_AMMO1) state.player.ammo = 1;
  if (actions & ACTION_AMMO2) state.player.ammo = 2;
  if (actions & ACTION_JETTISON) {
    const kind = jettisonCargo(state.player);
    if (kind) banner(`Jettisoned ${CARGO_TYPES[kind].name} — the ship lightens and runs.`, 2.5);
  }
}

function render() {
  const p = state.player;
  state.ui.hits = [];
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 14);
  }
  drawSky(ctx, state.time, state.sectorIndex);
  drawSea(ctx, state, state.time);
  drawNodes(ctx, state, state.time);
  drawHorizonShips(ctx, state, state.time);
  drawPickups(ctx, state.pickups, state.time);
  for (const e of state.enemies) {
    if (e.sunk) continue;
    drawShip(ctx, { ...e, sailFrac: Math.max(0.12, [0.12, 0.65, 1][e.sailState ?? 2] * (0.55 + 0.45 * (e.sail / e.sailMax))) }, { isPlayer: false });
  }
  const reloadFrac = Math.max(p.reloadPort, p.reloadStarboard) > 0
    ? 1 - Math.max(p.reloadPort, p.reloadStarboard) / 4.2 : 1;
  drawShip(ctx, { ...p, sailFrac: [0.12, 0.65, 1][p.sail] }, { isPlayer: true, reloadFrac });
  drawBalls(ctx, state.balls);
  drawParticles(ctx, state.particles);
  drawMortarWarnings(ctx, state.balls, state.time);
  if (state.screen === 'sailing' && !state.paused) {
    const mouse = input.mouse();
    const panelW = Math.min(280, Math.floor(canvas.width * 0.22)) + 10;
    if (mouse.x < canvas.width - panelW) {
      const aim = screenToWorld(mouse.x, mouse.y);
      const dist = Math.hypot(aim.x - p.x, aim.y - p.y);
      if (dist < p.cannonRange * 1.15 && dist > 60) {
        drawAimArc(ctx, p.x, p.y, aim.x, aim.y, state.time);
      }
    }
  }
  drawFog(ctx, state);
  ctx.restore();
  if (state.screen !== 'title') {
    const panelW = Math.min(280, Math.floor(canvas.width * 0.22));
    drawCompassRose(ctx, state.wind, state.time, canvas.width - panelW / 2 - 5, 192);
    drawHUD(ctx, state);
    // No crew panel under a modal: its sliced text bled out past the parchment.
    if (state.screen === 'sailing') drawCrewCargoPanel(ctx, state);
  }
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'chart') drawChartOverlay(ctx, state);
  if (state.screen === 'port') drawPortModal(ctx, state);
  if (state.screen === 'gameover') drawGameOver(ctx, state);
  if (state.screen === 'victory') drawVictory(ctx, state);
  if (state.paused && state.screen === 'sailing') {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 16, 22, 0.6)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#EAD9A8';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BECALMED — PAUSED', canvas.width / 2, canvas.height / 2);
    ctx.restore();
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dtMs = now - (frame._last ?? now);
  frame._last = now;
  let accumulator = frame._acc ?? 0;
  accumulator += Math.min(dtMs / 1000, MAX_FRAME);
  handleActions();
  const click = input.takeClick();
  if (click) handleClick(click);
  if (state.screen === 'sailing' && !state.paused) {
    while (accumulator >= STEP) {
      stepGame(STEP);
      accumulator -= STEP;
      if (state.screen !== 'sailing') break;
    }
  } else {
    if (state.screen === 'title') {
      state.time += Math.min(dtMs / 1000, MAX_FRAME);
      stepWind(state.wind, Math.min(dtMs / 1000, MAX_FRAME), state.time, state.sector);
      setCamera(state.player.x, state.player.y);
    }
    accumulator = 0;
  }
  frame._acc = accumulator;
  render();
}

announce('Saltchart. Press Space or click to set sail.');
requestAnimationFrame(frame);
