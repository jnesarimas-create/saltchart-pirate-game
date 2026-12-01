// oceanAndChart.js: golden-hour sea, sky, islands, rhumb lines.
import { PALETTE } from '../config.js';
import { worldToScreen, getViewport, onScreen } from '../projection.js';

// Jagged coastline: seeded jitter around an ellipse, smooth closed curve.
export function jagged(ctx, cx, cy, rx, ry, seed, jag = 0.24, n = 18) {
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const h = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const r = 1 + jag * (h - Math.floor(h) - 0.5) * 2;
    pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
  }
  ctx.beginPath();
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i += 1) {
    const p = pts[i];
    const nx = mid(p, pts[(i + 1) % n]);
    ctx.quadraticCurveTo(p[0], p[1], nx[0], nx[1]);
  }
  ctx.closePath();
}


export function drawSky(ctx, time, sectorIndex = 0) {
  const { w, h, horizonY } = getViewport();
  const storm = sectorIndex === 4;
  const g = ctx.createLinearGradient(0, 0, 0, horizonY + 2);
  if (storm) {
    g.addColorStop(0, '#241E33');
    g.addColorStop(0.55, '#4A3A5A');
    g.addColorStop(0.85, '#8A5A3A');
    g.addColorStop(1, '#C98A4A');
  } else {
    g.addColorStop(0, PALETTE.skyDusk);
    g.addColorStop(0.55, '#7A6A58');
    g.addColorStop(0.85, PALETTE.skyAmber);
    g.addColorStop(1, PALETTE.skyGold);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, horizonY + 2);
  const sunX = w * (0.68 + Math.sin(time * 0.01) * 0.04);
  const sg = ctx.createRadialGradient(sunX, horizonY - 6, 2, sunX, horizonY - 6, 120);
  sg.addColorStop(0, 'rgba(255, 236, 170, 0.9)');
  sg.addColorStop(0.4, 'rgba(242, 192, 99, 0.35)');
  sg.addColorStop(1, 'rgba(242, 192, 99, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, w, horizonY + 2);

  if (storm) {
    ctx.save();
    ctx.translate(w * 0.62, horizonY * 0.4);
    ctx.rotate(-0.5);
    const bg = ctx.createLinearGradient(0, -70, 0, 70);
    bg.addColorStop(0, 'rgba(255, 214, 140, 0)');
    bg.addColorStop(0.5, 'rgba(255, 214, 140, 0.16)');
    bg.addColorStop(1, 'rgba(255, 214, 140, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(-260, -70, 520, 140);
    ctx.restore();
  }
  // Cloud strata: continuous horizontal banks, never round dots, never
  // touching the horizon.
  const len = Math.floor(w * 1.1);
  const stratum = (cy, th, speed, off, top, mid, bot) => {
    const x0 = ((off + time * speed) % len) - len / 2;
    const g2 = ctx.createLinearGradient(0, cy - th * 1.7, 0, cy + th * 1.6);
    g2.addColorStop(0, top);
    g2.addColorStop(0.55, mid);
    g2.addColorStop(1, bot);
    ctx.fillStyle = g2;
    for (const cx of [x0 - len, x0, x0 + len]) {
      ctx.beginPath();
      ctx.moveTo(cx - len / 2, cy + th * 0.3);
      ctx.bezierCurveTo(cx - len * 0.32, cy - th * 1.7, cx - len * 0.08, cy - th * 1.4, cx + len * 0.12, cy - th * 0.9);
      ctx.bezierCurveTo(cx + len * 0.3, cy - th * 1.5, cx + len * 0.46, cy - th * 0.2, cx + len / 2, cy + th * 0.4);
      ctx.bezierCurveTo(cx + len * 0.3, cy + th * 1.6, cx - len * 0.05, cy + th * 1.5, cx - len * 0.28, cy + th * 0.9);
      ctx.bezierCurveTo(cx - len * 0.42, cy + th * 1.3, cx - len * 0.5, cy + th * 0.7, cx - len / 2, cy + th * 0.3);
      ctx.closePath();
      ctx.fill();
    }
  };
  const banks = storm ? 3 : 2;
  for (let b = 0; b < banks; b += 1) {
    const cy = horizonY * (0.18 + b * 0.2) + (storm ? 4 : 0);
    const th = 13 + b * 5;
    if (storm) stratum(cy, th, 3 + b, b * 521, 'rgba(58, 48, 84, 0.62)', 'rgba(88, 66, 110, 0.5)', 'rgba(201, 138, 74, 0.3)');
    else stratum(cy, th, 3 + b, b * 521, 'rgba(255, 233, 184, 0.62)', 'rgba(244, 190, 130, 0.5)', 'rgba(138, 122, 158, 0.32)');
  }
  // Thin windswept cirrus streaks.
  ctx.strokeStyle = storm ? 'rgba(214, 186, 140, 0.35)' : 'rgba(255, 240, 200, 0.4)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 2; i += 1) {
    const yy = horizonY * (0.1 + i * 0.12);
    const xx = ((i * 521 + time * 6) % (w + 300)) - 150;
    ctx.beginPath();
    ctx.moveTo(xx, yy);
    ctx.bezierCurveTo(xx + 90, yy - 4, xx + 190, yy + 3, xx + 280, yy - 2);
    ctx.stroke();
  }

  const haze = ctx.createLinearGradient(0, horizonY - 34, 0, horizonY + 2);
  haze.addColorStop(0, 'rgba(242, 192, 99, 0)');
  haze.addColorStop(1, storm ? 'rgba(201, 138, 74, 0.22)' : 'rgba(242, 192, 99, 0.20)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizonY - 34, w, 36);
}

// The sea: gradient, swell troughs, rhumb lines, reef rings.
export function drawSea(ctx, state, time) {
  const { w, h, horizonY } = getViewport();
  const g = ctx.createLinearGradient(0, horizonY, 0, h);
  g.addColorStop(0, state.sector.tint);
  g.addColorStop(0.6, PALETTE.seaMid);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Sun glints: curved ripples on wave crests, fading with distance.
  const sunX = w * (0.68 + Math.sin(time * 0.01) * 0.04);
  for (let i = 0; i < 22; i += 1) {
    const ry = horizonY + 14 + i * 9;
    const spread = 16 + i * 3.4;
    const segs = 2 + (i % 2);
    for (let k = 0; k < segs; k += 1) {
      const cxp = sunX + Math.sin(time * 0.9 + i * 1.3 + k * 2.4) * spread * 0.55 + (k - (segs - 1) / 2) * spread * 0.5;
      const len = (12 + (i % 4) * 7) * (0.7 + 0.3 * Math.sin(time * 1.7 + i + k));
      const gc = i < 8 ? '255, 214, 133' : i < 15 ? '247, 178, 106' : '244, 162, 97';
      const a = Math.max(0.08, 0.5 * (1 - i / 24) * (0.6 + 0.4 * Math.sin(time * 2.3 + i * 1.9 + k)));
      ctx.strokeStyle = `rgba(${gc}, ${a.toFixed(3)})`;
      ctx.lineWidth = 2.2 + (i % 3) * 0.8;
      ctx.beginPath();
      ctx.moveTo(cxp - len / 2, ry);
      ctx.quadraticCurveTo(cxp, ry + 3 + (i % 3), cxp + len / 2, ry);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(207, 232, 220, 0.10)';
  ctx.lineWidth = 2;
  const swellCount = 9;
  for (let i = 0; i < swellCount; i += 1) {
    const baseY = horizonY + 30 + ((i * 71 + time * 14) % (h - horizonY - 40));
    const amp = 5 + (i % 3) * 3;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 32) {
      const y = baseY + Math.sin(x * 0.008 + i * 1.7 + time * 0.7) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }


  if (state.sectorIndex === 4) {
    ctx.strokeStyle = 'rgba(207, 232, 220, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const baseY = horizonY + 50 + ((i * 113 + time * 26) % (h - horizonY - 60));
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const y = baseY + Math.sin(x * 0.02 + i * 2.3 + time * 1.4) * 7;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  if (state.sectorIndex === 4) {

    ctx.strokeStyle = 'rgba(220, 228, 240, 0.38)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 150; i += 1) {
      const rx = ((i * 97 + time * 180) % (w + 40)) - 20;
      const ry = horizonY + ((i * 53 + time * 260) % (h - horizonY));
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 16, ry + 28);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(240, 248, 244, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const wx = (i * 211 + Math.sin(time * 1.1 + i) * 12) % w;
      const wy = horizonY + 40 + ((i * 97) % (h - horizonY - 60));
      ctx.beginPath();
      ctx.moveTo(wx - 12, wy);
      ctx.quadraticCurveTo(wx, wy - 6, wx + 12, wy - 1);
      ctx.stroke();
    }
  }

  drawRhumbLines(ctx, state, time);
  drawTradeRoutes(ctx, state, time);
  drawShoals(ctx, state);
  drawIslands(ctx, state);
  drawWakes(ctx, state);
}


function drawRhumbLines(ctx, state, time) {
  const { w, h, horizonY } = getViewport();
  const c = worldToScreen(2800, 1900);
  const cx = c.x;
  const cy = c.y;
  ctx.save();
  ctx.strokeStyle = 'rgba(201, 162, 39, 0.42)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * w);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(201, 162, 39, 0.30)';
  for (const r of [140, 280, 430]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(201, 162, 39, 0.30)';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 44 : 28;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a - 0.07) * len, cy + Math.sin(a - 0.07) * len);
    ctx.lineTo(cx + Math.cos(a + 0.07) * len, cy + Math.sin(a + 0.07) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Engraved compass watermark across the center ocean.
  const wx = w * 0.42;
  const wy = horizonY + 200;
  ctx.save();
  ctx.strokeStyle = 'rgba(201, 162, 39, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(wx, wy, 170, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(wx, wy, 125, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const len = i % 4 === 0 ? 170 : i % 2 === 0 ? 145 : 118;
    ctx.beginPath();
    ctx.moveTo(wx + Math.cos(a) * 55, wy + Math.sin(a) * 55);
    ctx.lineTo(wx + Math.cos(a) * len, wy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(201, 162, 39, 0.18)';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', wx, wy - 180);
  ctx.restore();
  ctx.fillStyle = 'rgba(234, 217, 168, 0.5)';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'left';
  for (let y = horizonY + 40; y < h - 52; y += 64) {
    ctx.fillRect(8, y, 14, 1);
    ctx.fillText(`${Math.round((y - horizonY) / 8)}°`, 26, y + 4);
  }
}


function drawTradeRoutes(ctx, state, time) {
  const { w, h, horizonY } = getViewport();
  ctx.save();
  ctx.strokeStyle = 'rgba(201, 162, 39, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 7]);
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 220);
  ctx.quadraticCurveTo(w * 0.5, horizonY + 120, w, horizonY + 260);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 380);
  ctx.quadraticCurveTo(w * 0.45, horizonY + 300, w, horizonY + 420);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// Reef bands: turquoise shallows, ochre flat, foam ring; clipped to the sea.
function drawShoals(ctx, state) {
  const { w, h, horizonY } = getViewport();
  for (const s of state.sector.shoals) {
    if (!onScreen(s.x, s.y, 200)) continue;
    const p = worldToScreen(s.x, s.y);
    const rx = s.r * 0.485;
    const ry = s.r * 0.303;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, horizonY, w, h - horizonY); ctx.clip();
    ctx.fillStyle = 'rgba(30, 140, 150, 0.30)';
    jagged(ctx, p.x, p.y, rx, ry, s.x, 0.2); ctx.fill();
    ctx.fillStyle = 'rgba(201, 162, 39, 0.22)';
    jagged(ctx, p.x, p.y, rx * 0.68, ry * 0.68, s.x + 5, 0.24); ctx.fill();
    ctx.strokeStyle = 'rgba(240, 248, 244, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    jagged(ctx, p.x, p.y, rx, ry, s.x, 0.2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

// Charted islands: apron, surf, sand, cliff ridge, label; clipped to the sea.
function drawIslands(ctx, state) {
  const { w, h, horizonY } = getViewport();
  for (const is of state.sector.islands) {
    if (!onScreen(is.x, is.y, 240)) continue;
    const p = worldToScreen(is.x, is.y);
    const rx = is.r * 0.485;
    const ry = is.r * 0.303;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, horizonY, w, h - horizonY); ctx.clip();
    ctx.fillStyle = 'rgba(30, 140, 150, 0.30)';
    jagged(ctx, p.x, p.y, rx * 1.35, ry * 1.35, is.x, 0.2); ctx.fill();
    ctx.strokeStyle = 'rgba(201, 162, 39, 0.30)';
    ctx.lineWidth = 1;
    ctx.setLineDash([1, 6]);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 1.6, ry * 1.6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 1.9, ry * 1.9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(240, 248, 244, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 8]);
    jagged(ctx, p.x, p.y, rx * 1.14, ry * 1.14, is.x + 3, 0.18); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#E8D9A0';
    jagged(ctx, p.x, p.y, rx, ry, is.x + 7, 0.22); ctx.fill();
    ctx.fillStyle = '#5A7A45';
    jagged(ctx, p.x, p.y - ry * 0.2, rx * 0.8, ry * 0.68, is.x + 11, 0.26); ctx.fill();
    ctx.fillStyle = '#6B4A26';
    jagged(ctx, p.x, p.y - ry * 0.35, rx * 0.42, ry * 0.34, is.x + 17, 0.3); ctx.fill();

    ctx.strokeStyle = 'rgba(44, 82, 48, 0.7)';
    ctx.lineWidth = 1;
    jagged(ctx, p.x, p.y - ry * 0.3, rx * 0.55, ry * 0.45, is.x + 23, 0.28); ctx.stroke();
    ctx.strokeStyle = '#2C5230';
    ctx.lineWidth = 1.5;
    for (const [ox, oy] of [[-0.3, -0.35], [0.05, -0.5], [0.32, -0.3]]) {
      ctx.beginPath();
      ctx.moveTo(p.x + rx * ox, p.y + ry * oy);
      ctx.lineTo(p.x + rx * ox, p.y + ry * oy - 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p.x + rx * ox, p.y + ry * oy - 7);
      ctx.lineTo(p.x + rx * ox - 4, p.y + ry * oy - 4);
      ctx.moveTo(p.x + rx * ox, p.y + ry * oy - 7);
      ctx.lineTo(p.x + rx * ox + 4, p.y + ry * oy - 4);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(90, 74, 51, 0.8)';
    for (const [ox, oy] of [[-0.55, 0.25], [0.5, 0.3], [0.1, 0.45]]) {
      ctx.beginPath(); ctx.arc(p.x + rx * ox, p.y + ry * oy, 2, 0, Math.PI * 2); ctx.fill();
    }
    if (is.name === 'Isle of Wrecks') {
      // Wreck mast + storm-lantern glow.
      const mx = p.x - rx * 0.1;
      const my = p.y - ry * 0.32;
      ctx.strokeStyle = '#2A1D12';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(mx, my + 6); ctx.lineTo(mx + 5, my - 16); ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(mx + 5, my - 16); ctx.lineTo(mx - 6, my - 10); ctx.stroke();
      const glow = ctx.createRadialGradient(mx + 5, my - 18, 1, mx + 5, my - 18, 14);
      glow.addColorStop(0, 'rgba(255, 190, 90, 0.9)');
      glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(mx + 5, my - 18, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath(); ctx.arc(mx + 5, my - 18, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    if (is.name) {
      // Island labels clamp inside the open sea.
      const labelY = p.y + ry + 16 > h - 14 ? p.y - ry - 10 : p.y + ry + 16;
      const labelX = Math.max(80, Math.min(w - 360, p.x));
      ctx.font = 'italic 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(4, 12, 18, 0.75)';
      ctx.fillText(is.name, labelX + 1, labelY + 1);
      ctx.fillStyle = 'rgba(234, 217, 168, 0.95)';
      ctx.fillText(is.name, labelX, labelY);
    }
    ctx.restore();
  }
}


function drawWakes(ctx, state) {
  const ships = [state.player, ...state.enemies];
  ctx.save();
  for (const s of ships) {
    if (!s.wake) continue;
    for (const wk of s.wake) {
      const p = worldToScreen(wk.x, wk.y);
      const fade = Math.max(0, 1 - wk.age / 2.2);
      const v = wk.v ?? 0.5;
      if (fade <= 0.01 || v <= 0.05) continue;
      const dir = (wk.heading ?? 0) + Math.PI; // backward from the stern
      const len = (12 + 22 * v) * fade;
      const spread = 0.42;

      for (const side of [-1, 1]) {
        const a = dir + side * spread;
        ctx.strokeStyle = `rgba(240, 248, 244, ${(0.45 * v * fade).toFixed(3)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(p.x + Math.cos(a) * len * 0.45, p.y + Math.sin(a) * len * 0.28 + side * 4, p.x + Math.cos(a) * len, p.y + Math.sin(a) * len * 0.6);
        ctx.stroke();
      }
      const sa = Math.atan2(Math.sin(dir) * 0.6, Math.cos(dir));
      ctx.strokeStyle = `rgba(240, 248, 244, ${(0.4 * v * fade).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 + wk.age * 2, sa - 0.8, sa + 0.8);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Lantern Fog: grey veil thickening toward the horizon.
export function drawFog(ctx, state) {
  const fog = state.sector.fog;
  if (!fog) return;
  const { w, h, horizonY } = getViewport();
  const g = ctx.createLinearGradient(0, horizonY, 0, h);
  g.addColorStop(0, `rgba(180, 190, 195, ${fog})`);
  g.addColorStop(1, 'rgba(180, 190, 195, 0.06)');
  ctx.fillStyle = g;
  ctx.fillRect(0, horizonY, w, h - horizonY);
}


export function drawCompassRose(ctx, wind, time, cx, cy) {
  const { w, horizonY } = getViewport();
  cx = cx ?? w - 150;
  cy = cy ?? horizonY + 66;
  const R = 36;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(201, 162, 39, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(201, 162, 39, 0.7)';
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const len = i % 4 === 0 ? R : i % 2 === 0 ? R * 0.82 : R * 0.65;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.06) * len, Math.sin(a - 0.06) * len);
    ctx.lineTo(Math.cos(a + 0.06) * len, Math.sin(a + 0.06) * len);
    ctx.closePath();
    ctx.fill();
  }
  const wl = 24 + wind.strength * 11;
  ctx.rotate(wind.dir);
  ctx.strokeStyle = '#FFD166';
  ctx.fillStyle = '#FFD166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-wl * 0.4, 0);
  ctx.lineTo(wl, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(wl + 9, 0);
  ctx.lineTo(wl - 3, -6);
  ctx.lineTo(wl - 3, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#EAD9A8';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - R - 8);
}
