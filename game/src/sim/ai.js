// ai.js: enemy steering, broadsides, boss patterns.
import { ENEMY_TYPES, BOSS_PHASES } from '../data/ships.js';
import { COMBAT, clamp, angleDiff, angleLerp } from '../config.js';
import { muzzlePosition } from './combat.js';

let nextId = 1;

// Spawn an enemy just inside the horizon, off the bow.
export function spawnEnemy(type, player, rng, time) {
  const def = ENEMY_TYPES[type];
  const ang = player.heading + (rng() - 0.5) * 1.8 - 0.6;
  const dist = 1150 + rng() * 250;
  const e = {
    id: nextId++,
    type,
    name: def.name,
    x: player.x + Math.cos(ang) * dist,
    y: player.y + Math.sin(ang) * dist,
    heading: Math.atan2(player.y - (player.y + Math.sin(ang) * dist), player.x - (player.x + Math.cos(ang) * dist)),
    speed: 0,
    baseSpeed: def.speed,
    turnRate: def.turn,
    length: def.length,
    beam: 20,
    hull: def.hull,
    hullMax: def.hull,
    sail: def.sail,
    sailMax: def.sail,
    crew: def.crew,
    crewMax: def.crew,
    guns: def.guns,
    volley: def.guns,
    reload: 0,
    reloadTime: def.reload,
    cannonRange: COMBAT.enemyRange,
    sailState: 2,
    fire: 0,
    sunk: false,
    loot: def.gold,
    cargoKind: def.cargo,
    state: 'approach',
    mortarTimer: 4,
    wake: [],
    wakeTimer: 0,
    armour: 0,
    phase: 0,
  };
  return e;
}

// Spawn the boss in sector 5.
export function spawnBoss(player, time) {
  const boss = spawnEnemy('ironcrown', player, () => 0.5, time);
  boss.x = player.x + 700;
  boss.y = player.y - 900;
  boss.heading = Math.atan2(player.y - boss.y, player.x - boss.x);
  boss.phase = 0;
  boss.armour = BOSS_PHASES[0].armour;
  return boss;
}

// Boss phase from hull fraction: thresholds are the phase's untilHull.
export function bossPhase(boss) {
  const f = boss.hull / boss.hullMax;
  let p = 0;
  if (f <= BOSS_PHASES[0].untilHull) p = 1;
  if (f <= BOSS_PHASES[1].untilHull) p = 2;
  if (p !== boss.phase) {
    boss.phase = p;
    boss.armour = BOSS_PHASES[p].armour;
    return BOSS_PHASES[p];
  }
  return null;
}


export function stepEnemy(e, player, dt, time, rng) {
  if (e.sunk) return null;
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy);
  const toPlayer = Math.atan2(dy, dx);
  const sailFrac = clamp(e.sail / e.sailMax, 0.25, 1);
  const fireMul = e.fire > 0 ? 0.8 : 1;
  const targetSpeed = e.baseSpeed * sailFrac * fireMul;
  e.speed += (targetSpeed - e.speed) * Math.min(1, dt * 0.5);

  let want = toPlayer;
  if (e.type === 'fireship') {
    want = toPlayer;
  } else if (e.type === 'mortar') {
    want = dist > 640 ? toPlayer : dist < 480 ? toPlayer + Math.PI : toPlayer + Math.PI / 2;
  } else if (dist > e.cannonRange * 0.9) {
    want = toPlayer;
  } else {
    const abeam = toPlayer + Math.PI / 2;
    const other = toPlayer - Math.PI / 2;
    want = Math.abs(angleDiff(e.heading, abeam)) < Math.abs(angleDiff(e.heading, other)) ? abeam : other;
    if (dist < 220) want = toPlayer + Math.PI;
  }
  // Hold the weather gauge: never drift south into the controls bar.
  if (e.y - player.y > 150) want = -Math.PI / 2;
  e.heading = angleLerp(e.heading, want, Math.min(1, dt * e.turnRate * 1.4));
  e.x += Math.cos(e.heading) * e.speed * dt;
  e.y += Math.sin(e.heading) * e.speed * dt;

  if (e.type === 'fireship' && dist < 70) {
    e.sunk = true;
    return { explode: true, x: e.x, y: e.y };
  }

  e.reload -= dt;
  if (e.type === 'mortar') {
    e.mortarTimer -= dt;
    if (e.mortarTimer <= 0 && dist < 800) {
      e.mortarTimer = 6 + rng() * 3;
      return { mortar: { tx: player.x + Math.cos(player.heading) * player.speed * 0.7, ty: player.y + Math.sin(player.heading) * player.speed * 0.7 } };
    }
    return null;
  }
  if (e.guns === 0 || e.reload > 0) return null;
  const rel = Math.abs(angleDiff(toPlayer, e.heading + Math.PI / 2));
  const rel2 = Math.abs(angleDiff(toPlayer, e.heading - Math.PI / 2));
  const abeam = Math.min(rel, rel2);
  if (dist < e.cannonRange && abeam < 0.55) {
    e.reload = e.reloadTime * (0.85 + rng() * 0.3);
    const lead = 0.7;
    const err = 25 + dist * 0.2;
    return {
      fire: {
        tx: player.x + Math.cos(player.heading) * player.speed * lead + (rng() - 0.5) * 2 * err,
        ty: player.y + Math.sin(player.heading) * player.speed * lead + (rng() - 0.5) * 2 * err,
        ammo: 0,
      },
    };
  }
  return null;
}

// Boss extras per phase: mortars, escorts.
export function bossExtras(boss, player, dt, time, rng) {
  const phase = BOSS_PHASES[boss.phase];
  const out = [];
  if (phase.mortar) {
    boss.mortarTimer = (boss.mortarTimer ?? 3) - dt;
    if (boss.mortarTimer <= 0) {
      boss.mortarTimer = 5 + rng() * 2;
      for (let i = -1; i <= 1; i += 1) {
        out.push({
          mortar: {
            tx: player.x + Math.cos(player.heading) * player.speed * 1.4 + Math.cos(player.heading + Math.PI / 2) * i * 90,
            ty: player.y + Math.sin(player.heading) * player.speed * 1.4 + Math.sin(player.heading + Math.PI / 2) * i * 90,
          },
        });
      }
    }
  }
  return out;
}

