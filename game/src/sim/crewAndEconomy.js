// crewAndEconomy.js: stations, morale, cargo, trading.
import { ECONOMY, clamp } from '../config.js';
import { CARGO_TYPES, cargoWeight, cargoSlowdown, covePrices } from '../data/cargoAndUpgrades.js';


export function reconcileCrew(player) {
  const s = player.stations;
  let total = s.helm + s.gunnery + s.rigging + s.carpenter;
  const alive = Math.max(0, Math.floor(player.crew));
  const order = ['helm', 'gunnery', 'rigging', 'carpenter'];
  while (total > alive) {
    let fullest = order[0];
    for (const k of order) if (s[k] > s[fullest]) fullest = k;
    if (s[fullest] <= 0) break;
    s[fullest] -= 1;
    total -= 1;
  }
  return total;
}


export function crewSnapshot(player) {
  reconcileCrew(player);
  const s = player.stations;
  const total = s.helm + s.gunnery + s.rigging + s.carpenter;
  const alive = Math.max(0, Math.floor(player.crew));
  return {
    crew: alive,
    crewMax: player.crewMax,
    stations: { helm: s.helm, gunnery: s.gunnery, rigging: s.rigging, carpenter: s.carpenter },
    unassigned: Math.max(0, alive - total),
  };
}

// Station bonuses from the crew split.
export function stationBonuses(player) {
  const s = player.stations;
  const total = Math.max(1, s.helm + s.gunnery + s.rigging + s.carpenter);
  return {
    turn: 1 + (s.helm / total) * 0.5,
    reload: 1 + (s.gunnery / total) * 0.55,
    speed: 1 + (s.rigging / total) * 0.3,
    patch: (s.carpenter / total) * (3.4 + (player.patchBonus ?? 0)),
  };
}

// Move one hand to the next (Q) or previous (E) station.
export function shiftCrew(player, dir) {
  const order = ['helm', 'gunnery', 'rigging', 'carpenter'];
  const from = player.stations;
  let fullest = order[0];
  for (const k of order) if (from[k] > from[fullest]) fullest = k;
  if (from[fullest] <= 0) return null;
  const idx = order.indexOf(fullest);
  const to = order[(idx + dir + order.length) % order.length];
  from[fullest] -= 1;
  from[to] += 1;
  return { from: fullest, to };
}

// Set a station directly: move one hand from the fullest.
export function assignCrew(player, station) {
  const order = ['helm', 'gunnery', 'rigging', 'carpenter'];
  if (!order.includes(station)) return false;
  let fullest = null;
  for (const k of order) {
    if (k !== station && player.stations[k] > 0 && (fullest === null || player.stations[k] > player.stations[fullest])) fullest = k;
  }
  if (fullest === null) return false;
  player.stations[fullest] -= 1;
  player.stations[station] += 1;
  return true;
}


export function stepMorale(player, dt) {
  player.rumTimer = (player.rumTimer ?? ECONOMY.rumDrainSeconds) - dt;
  if (player.rumTimer <= 0) {
    player.rumTimer = ECONOMY.rumDrainSeconds;
    if ((player.cargo.rum ?? 0) > 0) {
      player.cargo.rum -= 1;
      player.morale = clamp(player.morale + 2, 0, 100);
    }
  }
  const rum = player.cargo.rum ?? 0;
  if (rum <= 0) player.morale = clamp(player.morale - dt * 1.2, 0, 100);
  else if (player.morale < 55) player.morale = clamp(player.morale + dt * 0.25, 0, 100);
  player.moraleMul = 0.9 + (player.morale / 100) * 0.2;
  return rum <= 0 && player.morale <= 0;
}

// Carpenter patches the hull when not taking fire.
export function stepPatching(player, dt, bonuses) {
  if (player.hull < player.hullMax && player.hull > 0) {
    player.hull = Math.min(player.hullMax, player.hull + bonuses.patch * dt);
  }
}

// Cargo speed multiplier from hold weight.
export function cargoSpeedMul(player) {
  return cargoSlowdown(cargoWeight(player.cargo), player.holdMax);
}

// Sell one unit of cargo at a cove.
export function sellCargo(player, kind, prices) {
  if ((player.cargo[kind] ?? 0) <= 0) return 0;
  player.cargo[kind] -= 1;
  const earned = prices[kind] ?? CARGO_TYPES[kind].baseValue;
  player.gold += earned;
  return earned;
}

// Buy one barrel of rum at a cove.
export function buyRum(player) {
  if (player.gold < ECONOMY.rumPrice || (player.cargo.rum ?? 0) >= 10) return false;
  player.gold -= ECONOMY.rumPrice;
  player.cargo.rum = (player.cargo.rum ?? 0) + 1;
  return true;
}

// Repair hull at a cove: 1 doubloon per 2 hull.
export function repairHull(player, points) {
  const missing = Math.floor(player.hullMax - player.hull);
  const per = ECONOMY.repairCostPerHull;
  const want = Math.min(points, missing, Math.floor(player.gold / per));
  if (want <= 0) return 0;
  const cost = Math.ceil(want * per);
  player.gold -= cost;
  player.hull += want;
  return want;
}


export function hireCrew(player) {
  if (player.gold < ECONOMY.crewPrice || player.crew >= player.crewMax) return false;
  player.gold -= ECONOMY.crewPrice;
  player.crew += 1;
  const order = ['helm', 'gunnery', 'rigging', 'carpenter'];
  let thinnest = order[0];
  for (const k of order) if (player.stations[k] < player.stations[thinnest]) thinnest = k;
  player.stations[thinnest] += 1;
  return true;
}

// Jettison cargo: dump the heaviest stack for speed.
export function jettisonCargo(player) {
  let heaviest = null;
  for (const [kind, n] of Object.entries(player.cargo)) {
    if (n > 0 && (heaviest === null || CARGO_TYPES[kind].weight * n > CARGO_TYPES[heaviest].weight * player.cargo[heaviest])) heaviest = kind;
  }
  if (heaviest === null) return null;
  player.cargo[heaviest] -= 1;
  return heaviest;
}

// Prices at this sector's coves.
export function currentPrices(sectorIndex) {
  return covePrices(sectorIndex);
}
