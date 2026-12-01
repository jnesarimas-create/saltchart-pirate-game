// entities.js: ships, arcs, splashes, nodes, horizon.
import { PALETTE, angleDiff } from '../config.js';
import { worldToScreen, shipScaleAt, getViewport, onScreen } from '../projection.js';
import { drawIcon, nodeIcon } from './hudAndPanels.js';

function sailColor(style) {
  if (style === 'crimson') return { main: PALETTE.sailCrimson, dark: PALETTE.sailCrimsonDark, stripe: PALETTE.sailIvory };
  if (style === 'black') return { main: '#2A2521', dark: PALETTE.sailBlack, stripe: PALETTE.sailCrimson };
  if (style === 'crown') return { main: '#1B1B22', dark: '#0E0E12', stripe: '#FFD166' };
  return { main: PALETTE.sailIvory, dark: PALETTE.sailShade, stripe: PALETTE.sailCrimson };
}


export function drawShip(ctx, ship, opts = {}) {
  const p = worldToScreen(ship.x, ship.y);
  const isBoss = ship.type === 'ironcrown';
  let scale = shipScaleAt(ship.x, ship.y);
  scale *= isBoss ? 1.25 : 1.2; // combat ships read 20% larger
  const L = ship.length * scale * 0.9;
  const B = (isBoss ? ship.beam * 1.3 : ship.beam) * scale * 0.9;
  const sailFrac = ship.sailFrac ?? 1;
  const hullFrac = ship.hullMax ? ship.hull / ship.hullMax : 1;
  const damaged = isBoss && (ship.fire > 0 || hullFrac < 0.5);
  const colors = sailColor(ship.sailStyle ?? (opts.isPlayer ? 'ivory' : 'crimson'));
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(4, 12, 18, 0.4)';
  ctx.beginPath();
  ctx.ellipse(3, 4, L * 0.55, B * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(ship.heading);
  const hullPath = () => {
    ctx.beginPath();
    ctx.moveTo(L * 0.52, 0);
    ctx.quadraticCurveTo(L * 0.42, -B * 0.52, L * 0.05, -B * 0.5);
    ctx.quadraticCurveTo(-L * 0.36, -B * 0.46, -L * 0.5, -B * 0.34);
    ctx.lineTo(-L * 0.5, B * 0.34);
    ctx.quadraticCurveTo(-L * 0.36, B * 0.46, L * 0.05, B * 0.5);
    ctx.quadraticCurveTo(L * 0.42, B * 0.52, L * 0.52, 0);
    ctx.closePath();
  };
  ctx.fillStyle = isBoss ? '#232028' : opts.isPlayer ? PALETTE.hullCedar : PALETTE.enemyHull;
  hullPath();
  ctx.fill();
  if (isBoss) {
    ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
    const rivets = Math.max(4, Math.round(L / 14));
    for (let i = 0; i < rivets; i += 1) {
      const rx = -L * 0.36 + (i / (rivets - 1)) * L * 0.72;
      ctx.beginPath(); ctx.arc(rx, -B * 0.18, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(rx, B * 0.18, 1.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = PALETTE.deckWood;
  ctx.beginPath();
  ctx.ellipse(-L * 0.02, -B * 0.06, L * 0.42, B * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(58, 31, 18, 0.5)';
  ctx.lineWidth = 1;
  for (const dy of [-0.16, 0.02, 0.2]) {
    ctx.beginPath();
    ctx.ellipse(-L * 0.02, -B * 0.06 + B * dy, L * 0.38, B * 0.06, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = opts.isPlayer ? 'rgba(255, 209, 102, 0.55)' : 'rgba(234, 217, 168, 0.3)';
  ctx.lineWidth = 1.5;
  hullPath();
  ctx.stroke();
  ctx.fillStyle = '#1E130B';
  const guns = Math.max(2, Math.round(L / 18));
  const portRows = isBoss ? [0.2, 0.38] : [0.32];
  for (const pr of portRows) {
    for (let i = 0; i < guns; i += 1) {
      const gx = -L * 0.36 + (i / (guns - 1)) * L * 0.72;
      ctx.beginPath();
      ctx.arc(gx, B * pr, 2.2 * scale + 0.8, 0, Math.PI * 2);
      ctx.arc(gx, -B * pr, 2.2 * scale + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = isBoss ? '#17141C' : opts.isPlayer ? PALETTE.hullMahogany : '#33201A';
  ctx.fillRect(-L * 0.5, -B * 0.28, L * 0.14, B * 0.56);
  ctx.fillStyle = 'rgba(255, 209, 102, 0.8)';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(-L * 0.47, -B * 0.2 + i * B * 0.2, 2.5, 2.5);
  }
  ctx.fillStyle = '#3A1F12';
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.lineTo(L * 0.66, -4);
  ctx.lineTo(L * 0.66, 4);
  ctx.closePath();
  ctx.fill();
  ctx.rotate(-ship.heading);
  const mastH = L * 0.95 * (isBoss ? 1.15 : 1);
  const sailH = mastH * sailFrac;
  const tattered = damaged || ship.fire > 0;

  const tilt = Math.max(-0.32, Math.min(0.32, angleDiff(ship.heading, -Math.PI / 2) * 0.28));
  ctx.save();
  ctx.rotate(tilt);
  const sails = [
    { x: 0, y: -mastH * 0.5, w: L * 0.42, h: sailH, yh: mastH, seed: 0 },
    { x: -L * 0.28, y: -mastH * 0.42, w: L * 0.3, h: sailH * 0.8, yh: mastH * 0.8, seed: 1 },
    { x: L * 0.3, y: -mastH * 0.42, w: L * 0.3, h: sailH * 0.8, yh: mastH * 0.8, seed: 2 },
  ];
  for (const s of sails) {
    if (sailFrac <= 0.2) drawFurled(ctx, s.x, s.y, s.w, s.yh, colors);
    else drawSail(ctx, s.x, s.y, s.w, s.h, colors, s.seed, tattered);
  }
  ctx.strokeStyle = 'rgba(42, 26, 16, 0.65)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, -mastH); ctx.lineTo(L * 0.52, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -mastH); ctx.lineTo(-L * 0.5, 2); ctx.stroke();
  ctx.strokeStyle = opts.isPlayer ? PALETTE.gold : PALETTE.sailCrimson;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -mastH);
  ctx.lineTo(10 * scale + 6, -mastH + 4);
  ctx.lineTo(0, -mastH + 8);
  ctx.stroke();
  // Crown emblem on the boss mainsail, drawn last with a dark halo.
  if (isBoss) {
    drawIcon(ctx, 'crown', 0, -mastH * 0.5, Math.max(18, L * 0.26), 'rgba(14, 14, 18, 0.9)');
    drawIcon(ctx, 'crown', 0, -mastH * 0.5, Math.max(15, L * 0.22), '#FFD166');
  }
  ctx.restore();
  // Deck fire on the fore/aft deck, clear of the sails and emblem.
  if (ship.fire > 0 || damaged) {
    const t = performance.now() * 0.001;
    for (let i = 0; i < 3; i += 1) {
      const sx = (i % 2 === 0 ? -1 : 1) * L * 0.40;
      const sy = -mastH * 0.04 - Math.sin(t * 2 + i * 2) * 3;
      ctx.fillStyle = `rgba(40, 36, 44, ${0.5 + 0.1 * Math.sin(t + i)})`;
      ctx.beginPath(); ctx.arc(sx, sy - 16 - i * 4, 8 + i * 2, 0, Math.PI * 2); ctx.fill();
      if (ship.fire > 0 || damaged) {
        const fl = 14 + 5 * Math.sin(t * 6 + i * 2.4);
        ctx.fillStyle = 'rgba(255, 122, 26, 0.9)';
        ctx.beginPath();
        ctx.moveTo(sx - 7, sy + 4);
        ctx.quadraticCurveTo(sx - 11, sy - fl, sx, sy - fl - 6);
        ctx.quadraticCurveTo(sx + 11, sy - fl, sx + 7, sy + 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 213, 61, 0.95)';
        ctx.beginPath();
        ctx.moveTo(sx - 3.5, sy + 4);
        ctx.quadraticCurveTo(sx - 4, sy - fl * 0.6, sx, sy - fl * 0.75);
        ctx.quadraticCurveTo(sx + 4, sy - fl * 0.6, sx + 3.5, sy + 4);
        ctx.fill();
      }
    }
  }
  ctx.restore();
  if (opts.reloadFrac !== undefined && opts.reloadFrac > 0 && opts.reloadFrac < 1) {
    const w = 34 * scale;
    ctx.fillStyle = 'rgba(10, 20, 28, 0.7)';
    ctx.fillRect(p.x - w / 2, p.y - L * 0.55 - 14, w, 5);
    ctx.fillStyle = PALETTE.brassLight;
    ctx.fillRect(p.x - w / 2, p.y - L * 0.55 - 14, w * opts.reloadFrac, 5);
  }
}


// Furled canvas: lashed tight to the yardarm.
function drawFurled(ctx, cx, cy, w, h, colors) {
  const y = cy - h / 2;
  ctx.strokeStyle = '#2A1A10';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.56, y);
  ctx.lineTo(cx + w * 0.56, y);
  ctx.stroke();
  ctx.fillStyle = colors.dark;
  ctx.beginPath();
  ctx.ellipse(cx, y, w * 0.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(42, 26, 16, 0.8)';
  ctx.lineWidth = 1;
  for (const lx of [-0.3, 0, 0.3]) {
    ctx.beginPath();
    ctx.moveTo(cx + w * lx, y - 3);
    ctx.lineTo(cx + w * lx, y + 3);
    ctx.stroke();
  }
  ctx.strokeStyle = '#2A1A10';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + h / 2 + 6);
  ctx.lineTo(cx, y - 4);
  ctx.stroke();
}


function drawSail(ctx, cx, cy, w, h, colors, seed, tattered = false) {
  const billow = Math.sin(performance.now() * 0.0012 + seed * 2.1) * w * 0.10;
  const lee = billow + w * 0.06;
  ctx.fillStyle = colors.main;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy + h / 2);
  ctx.bezierCurveTo(cx - w / 2 - billow * 0.4, cy + h * 0.1, cx - w / 2 - billow * 0.3, cy - h * 0.2, cx - w / 2 + w * 0.08, cy - h / 2);
  ctx.lineTo(cx + w / 2 - w * 0.08, cy - h / 2);
  ctx.bezierCurveTo(cx + w / 2 + lee, cy - h * 0.2, cx + w / 2 + lee * 0.9, cy + h * 0.15, cx + w / 2, cy + h / 2);
  ctx.quadraticCurveTo(cx + w * 0.2, cy + h / 2 - h * 0.06, cx, cy + h / 2);
  ctx.quadraticCurveTo(cx - w * 0.2, cy + h / 2 - h * 0.06, cx - w / 2, cy + h / 2);
  if (tattered) {
    ctx.lineTo(cx + w * 0.28, cy + h * 0.32);
    ctx.lineTo(cx + w * 0.08, cy + h * 0.48);
    ctx.lineTo(cx - w * 0.12, cy + h * 0.3);
    ctx.lineTo(cx - w * 0.3, cy + h * 0.46);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 + w * 0.08, cy - h / 2);
  ctx.bezierCurveTo(cx - w / 2 - billow * 0.3, cy - h * 0.2, cx - w / 2 - billow * 0.4, cy + h * 0.1, cx - w / 2, cy + h / 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.lineWidth = 1;
  for (const fy of [-0.2, 0.15]) {
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.42, cy + h * fy);
    ctx.quadraticCurveTo(cx + billow * 0.5, cy + h * fy + billow * 0.35, cx + w * 0.42 + lee * 0.3, cy + h * fy);
    ctx.stroke();
  }
  ctx.fillStyle = colors.dark;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.moveTo(cx + w * 0.08, cy + h / 2);
  ctx.bezierCurveTo(cx + w / 2 + lee, cy + h * 0.15, cx + w / 2 + lee, cy - h * 0.2, cx + w / 2 - w * 0.08, cy - h / 2);
  ctx.lineTo(cx + w * 0.18, cy - h / 2);
  ctx.bezierCurveTo(cx + w * 0.28 + lee * 0.5, cy, cx + w * 0.28, cy + h * 0.3, cx + w * 0.08, cy + h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.stripe;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.42, cy - h * 0.1);
  ctx.quadraticCurveTo(cx, cy - h * 0.1 + billow * 0.4, cx + w * 0.42, cy - h * 0.1);
  ctx.lineTo(cx + w * 0.42, cy - h * 0.02);
  ctx.quadraticCurveTo(cx, cy - h * 0.02 + billow * 0.4, cx - w * 0.42, cy - h * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.15, cy - h * 0.42);
  ctx.quadraticCurveTo(cx + w * 0.25, cy, cx + w * 0.1, cy + h * 0.42);
  ctx.stroke();
  ctx.strokeStyle = '#2A1A10';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.56, cy - h / 2);
  ctx.lineTo(cx + w * 0.56, cy - h / 2);
  ctx.stroke();
  ctx.strokeStyle = '#2A1A10';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + h / 2 + 6);
  ctx.lineTo(cx, cy - h / 2 - 4);
  ctx.stroke();
}


export function drawAimArc(ctx, fromX, fromY, toX, toY, time) {
  const dist = Math.hypot(toX - fromX, toY - fromY);
  const steps = 26;
  const lifted = [];
  const flat = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const wx = fromX + (toX - fromX) * t;
    const wy = fromY + (toY - fromY) * t;
    const lift = 64 * 4 * t * (1 - t);
    const p = worldToScreen(wx, wy);
    lifted.push({ x: p.x, y: p.y - lift * 0.9 });
    flat.push({ x: p.x, y: p.y });
  }
  const trace = (pts) => {
    ctx.beginPath();
    pts.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
    ctx.stroke();
  };
  ctx.save();
  ctx.strokeStyle = 'rgba(4, 12, 18, 0.30)';
  ctx.lineWidth = 6;
  trace(flat);
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.38)';
  ctx.lineWidth = 12;
  ctx.setLineDash([5, 7]);
  ctx.lineDashOffset = -time * 30;
  trace(lifted);
  ctx.strokeStyle = '#FFD166';
  ctx.lineWidth = 4;
  trace(lifted);
  ctx.setLineDash([]);
  const ip = worldToScreen(toX, toY);
  const pulse = 1 + Math.sin(time * 5) * 0.12;
  const rr = (8 + dist * 0.034) * pulse;
  ctx.fillStyle = 'rgba(255, 209, 102, 0.12)';
  ctx.beginPath();
  ctx.ellipse(ip.x, ip.y, rr * 1.7, rr * 0.77, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(ip.x, ip.y, rr, rr * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.7)';
  ctx.beginPath();
  ctx.ellipse(ip.x, ip.y, rr * 1.7, rr * 0.77, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 209, 102, 0.95)';
  ctx.beginPath();
  ctx.arc(ip.x, ip.y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}


export function drawBalls(ctx, balls) {
  ctx.save();
  for (const b of balls) {
    const p = worldToScreen(b.x, b.y);
    const y = p.y - b.z * 0.9;
    ctx.fillStyle = 'rgba(4, 12, 18, 0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Arc trail: the path already flown, fading tapered segments.
    const arcTrail = (r, g, bl, a0) => {
      const segs = 8;
      for (let k = 0; k < segs; k += 1) {
        const at = (tt) => {
          const x = b.sx + (b.tx - b.sx) * tt;
          const y = b.sy + (b.ty - b.sy) * tt;
          const z = 6 + 34 * 4 * tt * (1 - tt);
          const q = worldToScreen(x, y);
          return { x: q.x, y: q.y - z * 0.9 };
        };
        const p0 = at((b.t * k) / segs);
        const p1 = at((b.t * (k + 1)) / segs);
        const f = (k + 1) / segs; // 0 at the muzzle, 1 at the ball
        ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${(a0 * f * 0.9).toFixed(3)})`;
        ctx.lineWidth = 1 + 3.5 * f;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    };
    const enemy = !!(b.from && b.from.type);
    if (b.ammo === 2) arcTrail(255, 110, 30, 0.85);
    else if (enemy) arcTrail(255, 70, 25, 0.85);
    else arcTrail(190, 190, 190, 0.22);
    // Splash plume: a foam ring swells as the ball closes.
    if ((enemy || b.ammo === 2) && b.t > 0.55) {
      const tp = worldToScreen(b.tx, b.ty);
      const grow = (b.t - 0.55) / 0.45;
      ctx.strokeStyle = `rgba(240, 248, 244, ${(0.25 + 0.45 * grow).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y, 6 + 14 * grow, 3 + 7 * grow, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(220, 245, 250, ${(0.35 * grow).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y - 4 * grow, 4 + 8 * grow, 2 + 5 * grow, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (b.ammo === 1) {
      const from = worldToScreen(b.sx, b.sy);
      const t = Math.max(0, b.t - 0.18);
      const tx = from.x + (p.x - from.x) * t;
      const ty = from.y + (p.y - from.y) * t - b.z * 0.9 * t;
      ctx.strokeStyle = 'rgba(244, 237, 216, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(p.x, y);
      ctx.stroke();
    }
    if (enemy && b.ammo !== 2) {
      ctx.fillStyle = 'rgba(255, 90, 26, 0.35)';
      ctx.beginPath(); ctx.arc(p.x, y, 9, 0, Math.PI * 2); ctx.fill();
    }
    // Mortar shells glow hot.
    if (b.ammo === 2) {
      ctx.fillStyle = 'rgba(255, 110, 30, 0.35)';
      ctx.beginPath(); ctx.arc(p.x, y, 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = b.ammo === 2 ? '#FF7A1A' : enemy ? '#FF3C14' : '#1E130B';
    ctx.beginPath();
    ctx.arc(p.x, y, b.ammo === 2 ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 209, 102, 0.8)';
    ctx.beginPath();
    ctx.arc(p.x - 1.5, y - 1.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Particles: splashes, spray, smoke, fire, splinters.
export function drawParticles(ctx, particles) {
  ctx.save();
  for (const pt of particles) {
    const p = worldToScreen(pt.x, pt.y);
    const y = p.y - (pt.z ?? 0) * 0.9;
    const life = 1 - pt.age / pt.life;
    if (life <= 0) continue;
    if (pt.kind === 'splash') {
      const grow = 1 + (1 - life) * 1.2;
      ctx.fillStyle = `rgba(220, 245, 250, ${(0.85 * life).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.x, y - pt.size * 0.5, pt.size * grow * 0.7, pt.size * 1.8 * grow * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(240, 248, 244, ${(0.5 * life).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, pt.size * grow * 1.5, pt.size * grow * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'smoke') {
      ctx.fillStyle = `rgba(90, 90, 90, ${(0.4 * life).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, y, pt.size * (1 + (1 - life) * 2), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'fire') {
      ctx.fillStyle = `rgba(255, ${Math.round(122 + 100 * life)}, 26, ${(0.9 * life).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, y, pt.size * life + 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'spray') {
      ctx.strokeStyle = `rgba(207, 232, 220, ${(0.7 * life).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x - pt.size, y);
      ctx.lineTo(p.x + pt.size, y - pt.size * 0.7);
      ctx.stroke();
    } else if (pt.kind === 'flash') {
      ctx.strokeStyle = `rgba(255, 209, 102, ${(0.95 * life).toFixed(3)})`;
      ctx.fillStyle = `rgba(255, 236, 170, ${(0.95 * life).toFixed(3)})`;
      ctx.lineWidth = 2.5;
      const r = pt.size * (0.6 + 0.8 * life);
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI + 0.4;
        ctx.beginPath();
        ctx.moveTo(p.x - Math.cos(a) * r, y - Math.sin(a) * r);
        ctx.lineTo(p.x + Math.cos(a) * r, y + Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(p.x, y, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'splinter') {
      ctx.strokeStyle = `rgba(166, 124, 82, ${(0.85 * life).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x - pt.size, y);
      ctx.lineTo(p.x + pt.size, y - pt.size * 0.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p.x - pt.size * 0.6, y + pt.size * 0.5);
      ctx.lineTo(p.x + pt.size * 0.8, y - pt.size * 0.3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Loot pickups.
export function drawPickups(ctx, pickups, time) {
  ctx.save();
  for (const pk of pickups) {
    if (!onScreen(pk.x, pk.y, 40)) continue;
    const p = worldToScreen(pk.x, pk.y);
    const bob = Math.sin(time * 2 + pk.x * 0.01) * 3;
    ctx.fillStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob - 8, 4 + Math.sin(time * 4) * 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7A4A26';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + bob, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A67C52';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + bob - 2, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}


export function drawNodes(ctx, state, time) {
  const { w, h, horizonY } = getViewport();
  ctx.save();
  ctx.textAlign = 'center';
  for (const n of state.sector.nodes) {
    // While Ironcrown is active, no world-node rings at all: her hull,
    // banner and mortar fire mark the fight.
    if (state.bossSpawned && !state.bossSunk) continue;
    if (!onScreen(n.x, n.y, 120)) continue;
    const p = worldToScreen(n.x, n.y);
    // Markers fade within 48px of an edge.
    const fade = Math.min(1, Math.max(0, Math.min(p.x - 48, w - p.x - 48, p.y - horizonY - 40, h - p.y - 80) / 48));
    if (fade <= 0) continue;
    ctx.globalAlpha = fade;
    const pulse = 1 + Math.sin(time * 2.5 + n.x * 0.01) * 0.08;
    const colors = {
      cove: '#7FB069', convoy: '#FFD166', squall: '#8E7CC3', wreck: '#E8D9A0',
      exit: '#FFD166', boss: '#C0392B', entry: '#CFE8DC',
    };
    const col = colors[n.kind] ?? '#EAD9A8';
    ctx.strokeStyle = col;
    ctx.fillStyle = n.done ? 'rgba(127, 176, 105, 0.25)' : 'rgba(16, 34, 44, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawIcon(ctx, nodeIcon(n.kind), p.x, p.y, 22, col);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = 'rgba(234, 217, 168, 0.95)';
    ctx.fillText(n.name, p.x, p.y + 42);
    if (n.done) {
      ctx.fillStyle = '#7FB069';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText('✓ CLEARED', p.x, p.y + 58);
    } else if (n.kind === 'cove' && n.visited) {
      ctx.fillStyle = '#7FB069';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText('OPEN', p.x, p.y + 58);
    }
  }
  ctx.restore();
}


export function drawHorizonShips(ctx, state, time) {
  // No horizon ships while Ironcrown is on the field.
  if (state.bossSpawned && !state.bossSunk) return;
  let i = 0;
  for (const hs of state.horizonShips) {
    const p = worldToScreen(hs.x, hs.y);
    const L = hs.length * 0.72;
    const colors = sailColor(hs.sailStyle);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = '#14100C';
    ctx.beginPath();
    ctx.moveTo(L * 0.52, 0);
    ctx.quadraticCurveTo(L * 0.3, -L * 0.16, -L * 0.2, -L * 0.15);
    ctx.quadraticCurveTo(-L * 0.5, -L * 0.14, -L * 0.52, 0);
    ctx.quadraticCurveTo(-L * 0.5, L * 0.14, -L * 0.2, L * 0.15);
    ctx.quadraticCurveTo(L * 0.3, L * 0.16, L * 0.52, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-L * 0.5, 0);
    ctx.lineTo(L * 0.5, 0);
    ctx.stroke();

    const lean = (i % 2 === 0 ? -1 : 1) * 0.1;
    i += 1;
    ctx.save();
    ctx.rotate(lean);
    ctx.fillStyle = colors.main;
    ctx.beginPath();
    ctx.moveTo(-L * 0.31, -L * 0.02);
    ctx.quadraticCurveTo(-L * 0.38, -L * 0.5, -L * 0.18, -L * 0.58);
    ctx.lineTo(L * 0.14, -L * 0.58);
    ctx.quadraticCurveTo(L * 0.42, -L * 0.48, L * 0.31, -L * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-L * 0.18, -L * 0.58);
    ctx.quadraticCurveTo(-L * 0.38, -L * 0.5, -L * 0.31, -L * 0.02);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.beginPath();
    ctx.moveTo(-L * 0.1, -L * 0.52);
    ctx.quadraticCurveTo(L * 0.14, -L * 0.28, L * 0.08, -L * 0.06);
    ctx.stroke();
    ctx.fillStyle = colors.stripe;
    ctx.beginPath();
    ctx.moveTo(-L * 0.31, -L * 0.36);
    ctx.quadraticCurveTo(0, -L * 0.3, L * 0.31, -L * 0.36);
    ctx.lineTo(L * 0.31, -L * 0.3);
    ctx.quadraticCurveTo(0, -L * 0.24, -L * 0.31, -L * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#14100C';
    ctx.fillRect(-L * 0.33, -L * 0.66, L * 0.04, L * 0.68);
    ctx.fillRect(L * 0.12, -L * 0.66, L * 0.04, L * 0.68);
    ctx.fillRect(-L * 0.4, -L * 0.56, L * 0.8, L * 0.03);
    ctx.strokeStyle = colors.main;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-L * 0.31, -L * 0.66);
    ctx.lineTo(-L * 0.31 + 14, -L * 0.62);
    ctx.lineTo(-L * 0.31, -L * 0.58);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }
}

// Telegraph rings for incoming mortars.
export function drawMortarWarnings(ctx, balls, time) {
  ctx.save();
  for (const b of balls) {
    if (!b.mortar) continue;
    const p = worldToScreen(b.tx, b.ty);
    const frac = 1 - b.t;
    ctx.strokeStyle = `rgba(220, 40, 25, ${0.7 + 0.3 * Math.sin(time * 8)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 70 * frac + 10, 32 * frac + 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
