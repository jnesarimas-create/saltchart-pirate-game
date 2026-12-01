// sailing.js: wind, point of sail, sail states.
import { SAILING, WORLD, clamp, angleDiff } from '../config.js';

export const SAIL_NAMES = ['Furl', 'Battle', 'Full'];

// Point-of-sail speed factor.
export function pointOfSailFactor(heading, windDir) {
  const rel = Math.abs(angleDiff(heading, windDir + Math.PI));
  if (rel < SAILING.inIronsArc) return 0.18;
  if (rel < SAILING.closeReach) return 0.55;
  if (rel < 1.9) return SAILING.beamReach;
  if (rel < 2.5) return SAILING.broadReach;
  return SAILING.run;
}

// Wind wanders: slow drift plus sector gusts.
export function stepWind(wind, dt, time, sector) {
  const target = sector.windDir + Math.sin(time * 0.021) * 0.35 + Math.sin(time * 0.008 + 2) * 0.25;
  wind.dir += angleDiff(wind.dir, target) * Math.min(1, dt * 0.12);
  const gust = 1 + Math.sin(time * 0.11) * 0.18 + Math.sin(time * 0.043 + 1) * 0.12;
  wind.strength = sector.windStrength * gust;
  wind.gust = gust;
}


export function stepShip(ship, wind, dt, opts) {
  const sailSpeed = SAILING.sailSpeed[ship.sail] * (opts.speedBonus ?? 1);
  const turnMul = SAILING.sailTurn[ship.sail] * (opts.turnBonus ?? 1);
  const point = pointOfSailFactor(ship.heading, wind.dir);
  const targetSpeed = ship.baseSpeed * sailSpeed * point * wind.strength * (opts.cargoMul ?? 1);
  ship.speed += (targetSpeed - ship.speed) * Math.min(1, dt * 0.55);
  ship.heading += opts.rudder * ship.turnRate * turnMul * dt * (0.35 + 0.65 * Math.min(1, Math.abs(ship.speed) / 60));
  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  ship.x = clamp(ship.x, 80, WORLD.width - 80);
  ship.y = clamp(ship.y, 80, WORLD.height - 80);
  return { speed: ship.speed };
}

// Shoal grounding: true over a shoal at speed.
export function shoalUnder(ship, shoals) {
  for (const s of shoals) {
    const d = Math.hypot(ship.x - s.x, ship.y - s.y);
    if (d < s.r) return s;
  }
  return null;
}

// Island collision: push out; returns impact speed (0 if none).
export function resolveIslands(ship, islands) {
  let impact = 0;
  for (const is of islands) {
    const dx = ship.x - is.x;
    const dy = ship.y - is.y;
    const d = Math.hypot(dx, dy);
    const min = is.r + 26;
    if (d < min && d > 0.001) {
      const push = min - d;
      ship.x += (dx / d) * push;
      ship.y += (dy / d) * push;
      impact = Math.max(impact, Math.abs(ship.speed));
      ship.speed *= 0.4;
    }
  }
  return impact;
}


export function pushWake(ship, dt) {
  ship.wakeTimer = (ship.wakeTimer ?? 0) - dt;
  if (Math.abs(ship.speed) > 20 && ship.wakeTimer <= 0) {
    ship.wakeTimer = 0.09;
    const bx = ship.x - Math.cos(ship.heading) * ship.length * 0.5;
    const by = ship.y - Math.sin(ship.heading) * ship.length * 0.5;
    ship.wake.push({
      x: bx, y: by, age: 0,
      v: clamp(Math.abs(ship.speed) / (ship.baseSpeed || 150), 0, 1.2),
      heading: ship.heading,
    });
    if (ship.wake.length > 26) ship.wake.shift();
  }
  for (const w of ship.wake) w.age += dt;
  while (ship.wake.length > 0 && ship.wake[0].age > 2.2) ship.wake.shift();
}
