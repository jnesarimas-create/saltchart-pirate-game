// combat.js: broadside ballistics, mortars.
import { COMBAT, clamp } from '../config.js';

// Which battery faces the aim point.
export function activeBattery(ship, aimX, aimY) {
  const dx = aimX - ship.x;
  const dy = aimY - ship.y;
  const cross = Math.cos(ship.heading) * dy - Math.sin(ship.heading) * dx;
  return cross >= 0 ? 1 : -1;
}

// Muzzle position for a battery.
export function muzzlePosition(ship, side) {
  const px = -Math.sin(ship.heading) * side;
  const py = Math.cos(ship.heading) * side;
  return {
    x: ship.x + px * (ship.beam * 0.5 + 6) + Math.cos(ship.heading) * 8,
    y: ship.y + py * (ship.beam * 0.5 + 6) + Math.sin(ship.heading) * 8,
  };
}


export function fireVolley(ship, tx, ty, ammo, time) {
  const side = activeBattery(ship, tx, ty);
  const muzzle = muzzlePosition(ship, side);
  const dx = tx - muzzle.x;
  const dy = ty - muzzle.y;
  const dist = Math.max(40, Math.hypot(dx, dy));
  const flight = COMBAT.flightTime * (0.35 + 0.65 * (dist / ship.cannonRange));
  const balls = [];
  const count = ship.volley ?? 4;
  const spreadScale = 0.6 + 1.6 * (dist / ship.cannonRange);
  for (let i = 0; i < count; i += 1) {
    const spread = ((i - (count - 1) / 2) * 16 + (Math.random() - 0.5) * 10) * spreadScale;
    const nx = -dy / dist;
    const ny = dx / dist;
    const ix = tx + nx * spread;
    const iy = ty + ny * spread;
    balls.push({
      x: muzzle.x, y: muzzle.y, z: 6,
      tx: ix, ty: iy, tz: 0,
      t: 0, flight: flight * (0.92 + Math.random() * 0.16),
      sx: muzzle.x, sy: muzzle.y,
      ammo, side, from: ship, time,
    });
  }
  return balls;
}

// Advance balls along parabolas; returns the landed ones.
export function stepBalls(balls, dt) {
  const landed = [];
  for (let i = balls.length - 1; i >= 0; i -= 1) {
    const b = balls[i];
    b.t += dt / b.flight;
    if (b.t >= 1) {
      landed.push(b);
      balls.splice(i, 1);
      continue;
    }
    const t = b.t;
    b.x = b.sx + (b.tx - b.sx) * t;
    b.y = b.sy + (b.ty - b.sy) * t;
    b.z = 6 + 34 * 4 * t * (1 - t);
  }
  return landed;
}


export function resolveImpact(ball, ships, addParticles) {
  const hits = [];
  const radius = COMBAT.splashRadius * (ball.ammo === 2 ? 1.15 : 1);
  for (const s of ships) {
    if (s === ball.from || s.sunk) continue;
    // Enemy fire never hurts enemies.
    if (ball.from.type && s.type) continue;
    const d = Math.hypot(s.x - ball.tx, s.y - ball.ty);
    if (d > radius + s.length * 0.5) continue;
    const falloff = 1 - clamp((d - s.length * 0.3) / radius, 0, 0.6);
    let hull = 0;
    let sail = 0;
    let crew = 0;
    let fire = 0;
    if (ball.ammo === 0) { hull = COMBAT.roundHull * falloff; crew = COMBAT.roundCrew * falloff; }
    if (ball.ammo === 1) { sail = COMBAT.chainSail * falloff; hull = COMBAT.chainHull * falloff; }
    if (ball.ammo === 2) { hull = COMBAT.fireHull * falloff; crew = COMBAT.fireCrew * falloff; fire = COMBAT.fireDuration * Math.max(falloff, 0.5); }
    hits.push({ ship: s, hull, sail, crew, fire });
  }
  addParticles('splash', ball.tx, ball.ty, 10 + radius * 0.25);
  return hits;
}

// A mortar shell: telegraphed ring, then burst.
export function fireMortar(from, tx, ty) {
  return {
    x: from.x, y: from.y, z: 6,
    tx, ty, tz: 0, t: 0, flight: 1.9,
    sx: from.x, sy: from.y,
    ammo: 2, side: 0, from, mortar: true, time: 0,
  };
}
