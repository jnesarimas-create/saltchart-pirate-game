// hudAndPanels.js: HUD, crew/cargo panel, chart, ledger.
import { PALETTE, STATIONS, ECONOMY, mulberry32 } from '../config.js';
import { AMMO_TYPES, CARGO_TYPES, UPGRADES, cargoWeight, covePrices } from '../data/cargoAndUpgrades.js';
import { SECTOR_NAMES } from '../data/sectors.js';
import { SAIL_NAMES } from '../sim/sailing.js';
import { crewSnapshot } from '../sim/crewAndEconomy.js';
import { getViewport } from '../projection.js';
import { jagged } from './oceanAndChart.js';

function panelWidth() {
  const { w } = getViewport();
  return Math.min(280, Math.floor(w * 0.22));
}


export function drawIcon(ctx, name, cx, cy, s, color = '#EAD9A8') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.2, s * 0.11);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const u = s / 2; // half-size unit
  switch (name) {
    case 'anchor': {
      ctx.beginPath(); ctx.arc(0, -u * 0.62, u * 0.22, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -u * 0.4); ctx.lineTo(0, u * 0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 0.5, -u * 0.08); ctx.lineTo(u * 0.5, -u * 0.08); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 0.62, -u * 0.28);
      ctx.quadraticCurveTo(-u * 0.72, u * 0.62, 0, u * 0.74);
      ctx.quadraticCurveTo(u * 0.72, u * 0.62, u * 0.62, -u * 0.28); ctx.stroke();
      break; }
    case 'wheel': {
      ctx.beginPath(); ctx.arc(0, 0, u * 0.7, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * u * 0.2, Math.sin(a) * u * 0.2);
        ctx.lineTo(Math.cos(a) * u * 0.95, Math.sin(a) * u * 0.95);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, u * 0.22, 0, Math.PI * 2); ctx.fill();
      break; }
    case 'cannon': {
      ctx.beginPath();
      ctx.moveTo(-u * 0.8, u * 0.12); ctx.lineTo(u * 0.5, -u * 0.48);
      ctx.lineTo(u * 0.82, -u * 0.2); ctx.lineTo(-u * 0.42, u * 0.42);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(-u * 0.22, u * 0.55, u * 0.34, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(-u * 0.22, u * 0.55, u * 0.1, 0, Math.PI * 2); ctx.fill();
      break; }
    case 'sail': {
      ctx.beginPath();
      ctx.moveTo(0, -u * 0.9);
      ctx.quadraticCurveTo(u * 0.8, -u * 0.2, u * 0.12, u * 0.78);
      ctx.quadraticCurveTo(-u * 0.55, u * 0.2, 0, -u * 0.9);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -u * 0.9); ctx.lineTo(0, u * 0.85); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -u * 0.9); ctx.lineTo(u * 0.55, -u * 0.72); ctx.lineTo(0, -u * 0.58); ctx.stroke();
      break; }
    case 'mallet': {
      ctx.save(); ctx.rotate(-0.6);
      ctx.fillRect(-u * 0.16, -u * 0.75, u * 0.32, u * 1.15);
      ctx.fillRect(-u * 0.62, -u * 0.98, u * 1.24, u * 0.46);
      ctx.restore();
      break; }
    case 'barrel': {
      ctx.beginPath();
      ctx.moveTo(-u * 0.62, -u * 0.8);
      ctx.quadraticCurveTo(-u * 0.85, 0, -u * 0.62, u * 0.8);
      ctx.lineTo(u * 0.62, u * 0.8);
      ctx.quadraticCurveTo(u * 0.85, 0, u * 0.62, -u * 0.8);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-u * 0.78, -u * 0.35); ctx.lineTo(u * 0.78, -u * 0.35); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 0.78, u * 0.35); ctx.lineTo(u * 0.78, u * 0.35); ctx.stroke();
      break; }
    case 'coin': {
      ctx.beginPath(); ctx.arc(0, 0, u * 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8A6D3B';
      ctx.beginPath(); ctx.arc(0, 0, u * 0.55, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#8A6D3B';
      ctx.beginPath();
      ctx.moveTo(0, -u * 0.4); ctx.lineTo(u * 0.24, 0); ctx.lineTo(0, u * 0.4); ctx.lineTo(-u * 0.24, 0);
      ctx.closePath(); ctx.fill();
      break; }
    case 'crown': {
      ctx.beginPath();
      ctx.moveTo(-u * 0.8, u * 0.6); ctx.lineTo(-u * 0.8, -u * 0.3);
      ctx.lineTo(-u * 0.4, u * 0.08); ctx.lineTo(0, -u * 0.7);
      ctx.lineTo(u * 0.4, u * 0.08); ctx.lineTo(u * 0.8, -u * 0.3);
      ctx.lineTo(u * 0.8, u * 0.6); ctx.closePath(); ctx.fill();
      break; }
    case 'warning': {
      ctx.beginPath();
      ctx.moveTo(0, -u * 0.8); ctx.lineTo(u * 0.85, u * 0.65); ctx.lineTo(-u * 0.85, u * 0.65);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -u * 0.35); ctx.lineTo(0, u * 0.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, u * 0.48, u * 0.09, 0, Math.PI * 2); ctx.fill();
      break; }
    case 'diamond': {
      ctx.beginPath();
      ctx.moveTo(0, -u * 0.85); ctx.lineTo(u * 0.7, 0); ctx.lineTo(0, u * 0.85); ctx.lineTo(-u * 0.7, 0);
      ctx.closePath(); ctx.fill();
      break; }
    case 'cloud': {
      ctx.beginPath(); ctx.arc(-u * 0.4, -u * 0.1, u * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(u * 0.1, -u * 0.3, u * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(u * 0.55, -u * 0.05, u * 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-u * 0.5, u * 0.45); ctx.lineTo(-u * 0.5, u * 0.8);
      ctx.moveTo(0, u * 0.45); ctx.lineTo(0, u * 0.8);
      ctx.moveTo(u * 0.5, u * 0.45); ctx.lineTo(u * 0.5, u * 0.8);
      ctx.stroke();
      break; }
    case 'star': {
      ctx.beginPath();
      ctx.moveTo(0, -u * 0.85); ctx.quadraticCurveTo(u * 0.18, -u * 0.18, u * 0.85, 0);
      ctx.quadraticCurveTo(u * 0.18, u * 0.18, 0, u * 0.85);
      ctx.quadraticCurveTo(-u * 0.18, u * 0.18, -u * 0.85, 0);
      ctx.quadraticCurveTo(-u * 0.18, -u * 0.18, 0, -u * 0.85);
      ctx.closePath(); ctx.fill();
      break; }
    case 'arrow': {
      ctx.beginPath();
      ctx.moveTo(-u * 0.55, -u * 0.65); ctx.lineTo(u * 0.55, 0); ctx.lineTo(-u * 0.55, u * 0.65);
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 0.7, 0); ctx.lineTo(u * 0.35, 0); ctx.stroke();
      break; }
    case 'circle': {
      ctx.beginPath(); ctx.arc(0, 0, u * 0.7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.2, 0, Math.PI * 2); ctx.fill();
      break; }
    default: {
      ctx.beginPath(); ctx.arc(0, 0, u * 0.7, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}

// Icon name for a chart node kind.
export function nodeIcon(kind) {
  return { cove: 'anchor', convoy: 'coin', squall: 'cloud', wreck: 'star', exit: 'arrow', boss: 'crown', entry: 'circle' }[kind] ?? 'circle';
}

function drawButton(ctx, x, y, w, h, label, opts = {}) {
  ctx.save();
  ctx.fillStyle = opts.disabled ? 'rgba(60, 60, 60, 0.8)' : opts.hot ? '#C9A227' : 'rgba(42, 33, 24, 0.92)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
  let font = opts.font ?? 15;
  const maxTextW = w - (opts.icon ? 44 : 16) - 8 - (opts.coin ? 22 : 0);
  ctx.font = `bold ${font}px Georgia, serif`;
  while (font > 10 && ctx.measureText(label).width > maxTextW) {
    font -= 1;
    ctx.font = `bold ${font}px Georgia, serif`;
  }
  ctx.fillStyle = opts.disabled ? '#888' : opts.hot ? '#2A2118' : '#EAD9A8';
  ctx.textAlign = 'center';
  const textX = x + w / 2 + (opts.icon ? 10 : 0);
  ctx.fillText(label, textX, y + h / 2 + font * 0.35);
  if (opts.coin) {
    drawIcon(ctx, 'coin', textX + ctx.measureText(label).width / 2 + 11, y + h / 2 + 1, 12, opts.disabled ? '#888' : opts.hot ? '#2A2118' : '#FFD166');
  }
  if (opts.icon) {
    drawIcon(ctx, opts.icon, x + 18, y + h / 2, Math.min(20, h * 0.55), opts.disabled ? '#888' : opts.hot ? '#2A2118' : '#EAD9A8');
  }
  ctx.restore();
  return { x, y, w, h };
}

function drawBar(ctx, x, y, w, h, frac, color, bg = 'rgba(0,0,0,0.5)') {
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(234, 217, 168, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

// Price text + drawn coin icon. Returns next x.
function drawPriceText(ctx, text, x, y, coinColor = '#D4A017') {
  ctx.fillText(text, x, y);
  const tw = ctx.measureText(text).width;
  drawIcon(ctx, 'coin', x + tw + 9, y - 5, 12, coinColor);
  return x + tw + 20;
}


export function drawHUD(ctx, state) {
  const { w, h, horizonY } = getViewport();
  const p = state.player;
  const hits = state.ui.hits;
  ctx.save();
  // Top-left HUD hides behind full-screen modals.
  if (state.screen !== 'port' && state.screen !== 'chart') {
    ctx.fillStyle = 'rgba(10, 20, 28, 0.72)';
    ctx.fillRect(12, 12, 300, 74);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 12, 300, 74);
    ctx.textAlign = 'left';
    drawIcon(ctx, 'anchor', 24, 30, 17, '#EAD9A8');
    ctx.fillStyle = '#EAD9A8';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(`${state.sector.name}`, 42, 36);
    drawIcon(ctx, 'coin', 24, 52, 15, '#FFD166');
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#FFD166';
    ctx.fillText(`${Math.floor(p.gold)} doubloons`, 42, 57);
    ctx.fillStyle = '#EAD9A8';
    ctx.fillText(`Hull ${Math.ceil(p.hull)} / ${p.hullMax}`, 24, 78);
    drawBar(ctx, 150, 66, 150, 12, p.hull / p.hullMax, p.hull > 50 ? PALETTE.healthGreen : p.hull > 25 ? '#D99B52' : PALETTE.healthRed);
    const rowY = 92;
    const rowH = 36;
    ctx.fillStyle = 'rgba(10, 20, 28, 0.72)';
    ctx.fillRect(12, rowY, 300, rowH);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(12, rowY, 300, rowH);
    ctx.fillStyle = '#EAD9A8';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(`Sails: ${SAIL_NAMES[p.sail]}  (W/S)`, 24, rowY + 24);
    AMMO_TYPES.forEach((a, i) => {
      const bx = 330 + i * 108;
      const r = drawButton(ctx, bx, rowY, 100, rowH, `${a.key} ${a.name}`, { hot: p.ammo === a.id, font: 14 });
      hits.push({ ...r, action: 'ammo', data: a.id });
    });
  }
  const boss = state.enemies.find((e) => e.type === 'ironcrown' && !e.sunk);
  if (boss) {
    const bw = 420;
    const bx = (w - bw) / 2;
    const by = horizonY + 16;
    ctx.fillStyle = 'rgba(10, 20, 28, 0.8)';
    ctx.fillRect(bx - 10, by - 8, bw + 20, 46);
    ctx.strokeStyle = '#C0392B';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 10, by - 8, bw + 20, 46);
    ctx.fillStyle = '#EAD9A8';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    const title = `HMS IRONCROWN — ${boss.phaseName ?? 'Iron Broadside'}`;
    const tw = ctx.measureText(title).width;
    drawIcon(ctx, 'crown', w / 2 - tw / 2 - 18, by + 4, 17, '#FFD166');
    ctx.fillText(title, w / 2, by + 10);
    drawBar(ctx, bx, by + 18, bw, 12, boss.hull / boss.hullMax, '#C0392B');
  }
  if (state.message && state.time < state.message.until) {
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(state.message.text).width;
    ctx.fillStyle = 'rgba(10, 20, 28, 0.78)';
    ctx.fillRect(w / 2 - tw / 2 - 18, h - 116, tw + 36, 36);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(w / 2 - tw / 2 - 18, h - 116, tw + 36, 36);
    ctx.fillStyle = '#FFD166';
    ctx.fillText(state.message.text, w / 2, h - 91);
  }
  ctx.fillStyle = 'rgba(8, 22, 32, 0.80)';
  ctx.fillRect(0, h - 30, w, 30);
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#CFE8DC';
  ctx.fillText('W/S sails · A/D rudder · Mouse aim, Click/Space fire · 1/2/3 ammo · Q/E crew · C chart · E dock · M sound', 12, h - 12);
  ctx.restore();
}


export function drawCrewCargoPanel(ctx, state) {
  const { w, h } = getViewport();
  const pw = panelWidth();
  const x = w - pw - 10;
  const y = 244;
  const p = state.player;
  const snap = crewSnapshot(p);
  const hits = state.ui.hits;
  ctx.save();
  ctx.fillStyle = PALETTE.panelBg;
  ctx.fillRect(x, y, pw, h - y - 16);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, pw, h - y - 16);
  let cy = y + 26;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFD166';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('CREW & CARGO', x + 12, cy);
  cy += 26;
  ctx.fillStyle = '#EAD9A8';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`Crew ${snap.crew} / ${snap.crewMax}`, x + 12, cy);
  cy += 8;
  ctx.fillStyle = '#CFE8DC';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Morale ${Math.round(p.morale)}`, x + 12, cy + 12);
  drawBar(ctx, x + 100, cy + 2, pw - 112, 10, p.morale / 100, p.morale > 40 ? PALETTE.healthGreen : PALETTE.healthRed);
  cy += 22;
  drawIcon(ctx, 'barrel', x + 22, cy - 2, 15, '#EAD9A8');
  ctx.fillStyle = '#CFE8DC';
  ctx.fillText(`Rum ${p.cargo.rum ?? 0} / 10`, x + 40, cy + 4);
  drawBar(ctx, x + 112, cy - 6, pw - 124, 10, (p.cargo.rum ?? 0) / 10, '#B5651D');
  cy += 20;
  for (const s of STATIONS) {
    const n = snap.stations[s.id];
    const row = { x: x + 8, y: cy - 14, w: pw - 16, h: 30 };
    ctx.fillStyle = 'rgba(234, 217, 168, 0.08)';
    ctx.fillRect(row.x, row.y, row.w, row.h);
    drawIcon(ctx, s.icon, x + 22, cy + 1, 17, '#EAD9A8');
    ctx.fillStyle = '#EAD9A8';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(`${s.name}`, x + 40, cy + 6);
    ctx.textAlign = 'right';
    ctx.fillText(`${n} hands`, x + pw - 16, cy + 6);
    ctx.textAlign = 'left';
    hits.push({ ...row, action: 'station', data: s.id });
    cy += 30;
  }
  if (snap.unassigned > 0) {
    const row = { x: x + 8, y: cy - 14, w: pw - 16, h: 30 };
    ctx.fillStyle = 'rgba(255, 209, 102, 0.10)';
    ctx.fillRect(row.x, row.y, row.w, row.h);
    drawIcon(ctx, 'circle', x + 22, cy + 1, 15, '#FFD166');
    ctx.fillStyle = '#FFD166';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('Unassigned', x + 40, cy + 6);
    ctx.textAlign = 'right';
    ctx.fillText(`${snap.unassigned} hands`, x + pw - 16, cy + 6);
    ctx.textAlign = 'left';
    cy += 30;
  }
  cy += 2;
  ctx.fillStyle = '#FFD166';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('CARGO HOLD', x + 12, cy);
  cy += 20;
  const prices = covePrices(state.sectorIndex);
  let weight = 0;
  for (const [key, c] of Object.entries(CARGO_TYPES)) {
    const n = p.cargo[key] ?? 0;
    weight += c.weight * n;
    ctx.fillStyle = '#EAD9A8';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`${c.name} ×${n}`, x + 14, cy + 4);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFD166';
    ctx.fillText(`${prices[key]}`, x + pw - 34, cy + 4);
    ctx.textAlign = 'left';
    drawIcon(ctx, 'coin', x + pw - 22, cy - 2, 14, '#FFD166');
    cy += 22;
  }
  ctx.fillStyle = '#CFE8DC';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Weight ${weight} / ${p.holdMax} — heavier is slower`, x + 12, cy + 6);
  cy += 22;
  ctx.fillStyle = '#EAD9A8';
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Powder kegs: ${p.cargo.powder ?? 0}`, x + 12, cy + 4);
  ctx.restore();
  return { x, y, w: pw, h: h - y - 16 };
}


export function drawChartOverlay(ctx, state) {
  const { w, h } = getViewport();
  const hits = state.ui.hits;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 22, 0.55)';
  ctx.fillRect(0, 0, w, h);
  const cw = Math.min(1080, w - 80);
  const ch = Math.min(620, h - 80);
  const cx = (w - cw) / 2;
  const cy = (h - ch) / 2;
  drawParchment(ctx, cx, cy, cw, ch);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('THE SHATTERED SHOALS', w / 2, cy + 40);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText('Click a charted node to set your course — the helm sails you there.', w / 2, cy + 64);

  const mapX0 = cx + 40;
  const mapY0 = cy + 84;
  const mapW = cw - 80;
  const mapH = 396;
  const zoneW = mapW / 5;
  const midY = mapY0 + mapH / 2 + 10;
  // One parchment tint across the map, thin sector dividers.
  ctx.fillStyle = 'rgba(30, 90, 107, 0.05)';
  ctx.fillRect(mapX0, mapY0, mapW, mapH);
  ctx.strokeStyle = 'rgba(138, 109, 59, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(mapX0, mapY0 + 300); ctx.lineTo(mapX0 + mapW, mapY0 + 60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mapX0, mapY0 + 60); ctx.lineTo(mapX0 + mapW, mapY0 + 330); ctx.stroke();
  for (let i = 0; i < 5; i += 1) {
    ctx.strokeStyle = 'rgba(138, 109, 59, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mapX0 + i * zoneW, mapY0, zoneW, mapH);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(SECTOR_NAMES[i], mapX0 + i * zoneW + zoneW / 2, mapY0 + 20);
    ctx.font = 'italic 11px Georgia, serif';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(`Sector ${i + 1}`, mapX0 + i * zoneW + zoneW / 2, mapY0 + 36);
    // Shoal stippling, seeded per sector.
    const arng = mulberry32(7919 + i * 104729);
    ctx.fillStyle = 'rgba(138, 109, 59, 0.4)';
    for (let k = 0; k < 8; k += 1) {
      const dx = mapX0 + i * zoneW + 14 + arng() * (zoneW - 28);
      const dy = mapY0 + 44 + arng() * (mapH - 88);
      ctx.beginPath(); ctx.arc(dx, dy, 1.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  drawEngravedRose(ctx, cx + cw - 62, cy + 40, 26);

  const route = (x1, y1, x2, y2, style) => {
    if (style === 'crimson') { ctx.strokeStyle = 'rgba(122, 28, 28, 0.85)'; ctx.lineWidth = 2.5; ctx.setLineDash([]); }
    else if (style === 'crimsonDash') { ctx.strokeStyle = 'rgba(122, 28, 28, 0.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); }
    else if (style === 'sepia') { ctx.strokeStyle = 'rgba(138, 109, 59, 0.8)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); }
    else { ctx.strokeStyle = 'rgba(138, 109, 59, 0.35)'; ctx.lineWidth = 1; ctx.setLineDash([2, 5]); }
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([]);
  };
  // Long node names split into two balanced lines.
  const labelLines = (name) => {
    if (name.length <= 13) return [name];
    const words = name.split(' ');
    if (words.length < 2) return [name];
    let best = 1;
    for (let k = 1; k < words.length; k += 1) {
      const a = words.slice(0, k).join(' ').length;
      const b = words.slice(0, best).join(' ').length;
      if (Math.abs(a - name.length / 2) < Math.abs(b - name.length / 2)) best = k;
    }
    return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
  };
  for (let i = 0; i < 5; i += 1) {
    const zx = mapX0 + i * zoneW;
    const entryX = zx + 14;
    const exitX = zx + zoneW - 14;
    const isCurrent = i === state.sectorIndex;
    const isDone = i < state.sectorIndex;
    const isBossZone = i === 4;
    const middle = state.chart[i].nodes.filter((n) => n.kind !== 'entry' && n.kind !== 'exit' && n.kind !== 'boss');
    const bossNode = state.chart[i].nodes.find((n) => n.kind === 'boss');
    const exitNode = state.chart[i].nodes.find((n) => n.kind === 'exit');
    // Two-lane DAG: first two nodes upper, last two lower, converging on the exit.
    const nRng = mulberry32(7919 + i * 104729);
    const pos = middle.map((n, j) => {
      const fx = j % 2 === 0 ? 0.25 : 0.75;
      const nx = zx + fx * zoneW + (nRng() - 0.5) * 24;
      const lane = j < 2 ? -1 : 1;
      const k = j % 2;
      return { n, x: nx, y: midY + lane * (55 + k * 55 + nRng() * 15), lane };
    });
    // Upper-lane nodes stay clear of the sector header.
    for (const p of pos) if (p.lane < 0) p.y = Math.max(p.y, mapY0 + 109);
    // A node is next when undone and first in its lane, or its lane predecessor is done.
    pos.forEach((p, j) => {
      const prev = j % 2 === 1 ? pos[j - 1] : null;
      const prevDone = !prev || prev.n.done || (prev.n.kind === 'cove' && prev.n.visited);
      p.next = !p.n.done && !(p.n.kind === 'cove' && p.n.visited) && prevDone;
    });
    const exitPoint = bossNode
      ? { x: zx + zoneW - 56, y: midY, node: bossNode }
      : { x: exitX, y: midY, node: null };
    // Ship token beside the entry dot (or last charted node); the label
    // sits above-right, clear of rings and routes.
    const doneNodes = pos.filter(({ n }) => n.done || (n.kind === 'cove' && n.visited));
    const anchor = doneNodes.length > 0 ? doneNodes[doneNodes.length - 1] : null;
    const tokSide = 1;
    const tok = anchor
      ? { x: anchor.x + 40, y: anchor.y }
      : { x: entryX + 40, y: midY };
    const tLabel = anchor
      ? { x: anchor.x + 68, y: anchor.y - 28 }
      : { x: entryX + 68, y: midY - 28 };
    // Chart isles: exact drawn pill rects (measured text + 14px padding),
    // so mid/upper pockets open too.
    const keepOut = [{ x0: zx + zoneW / 2 - 70, x1: zx + zoneW / 2 + 70, y0: mapY0 + 6, y1: mapY0 + 42 }];
    ctx.font = 'bold 11px Georgia, serif';
    for (const p of pos) {
      const lines = labelLines(p.n.name);
      const r = isCurrent ? 19 : 15;
      lines.forEach((ln, li) => {
        const half = ctx.measureText(ln).width / 2;
        const lx = Math.max(zx + half + 6, Math.min(zx + zoneW - half - 6, p.x));
        const ly = p.lane < 0 ? p.y - r - 13 - (lines.length - 1 - li) * 13 : p.y + r + 13 + li * 13;
        keepOut.push({ x0: lx - half - 5, x1: lx + half + 5, y0: ly - 10, y1: ly + 4 });
      });
    }
    if (isCurrent) {
      keepOut.push({ x0: tok.x - 45, x1: tok.x + 45, y0: tok.y - 29, y1: tok.y + 36 });
      const tLX = Math.max(zx + 40, Math.min(zx + zoneW - 40, tLabel.x));
      keepOut.push({ x0: tLX - 52, x1: tLX + 52, y0: tLabel.y - 4, y1: tLabel.y + 18 });
    }
    if (isBossZone) keepOut.push({ x0: exitPoint.x - 60, x1: exitPoint.x + 60, y0: exitPoint.y + 26, y1: exitPoint.y + 56 });
    // Node circles keep isles off the markers themselves.
    const circles = pos.map((p) => ({ x: p.x, y: p.y, r: (isCurrent ? 19 : 15) + 8 }));
    circles.push({ x: entryX, y: midY, r: 15 });
    circles.push({ x: exitPoint.x, y: exitPoint.y, r: exitPoint.node ? 30 : 15 });
    const irng = mulberry32(424242 + i * 7919);
    // Attempts rotate top / mid / bottom, so sectors read balanced.
    for (let k = 0, placed = 0; k < 60 && placed < 3; k += 1) {
      const band = k % 3;
      const ix = mapX0 + i * zoneW + 26 + irng() * (zoneW - 52);
      const iy = band === 0 ? mapY0 + 44 + irng() * 48 : band === 1 ? mapY0 + 150 + irng() * 70 : mapY0 + mapH - 84 + irng() * 56;
      const ir = 12 + irng() * 8;
      // 12px off labels and nodes.
      const clear = keepOut.every((q) => {
        const cx = Math.max(q.x0, Math.min(ix, q.x1));
        const cy = Math.max(q.y0, Math.min(iy, q.y1));
        return Math.hypot(ix - cx, iy - cy) >= ir + 12;
      }) && circles.every((c) => Math.hypot(ix - c.x, iy - c.y) >= ir + c.r + 12);
      if (!clear) continue;
      placed += 1;
      ctx.save();
      // Antique-ink isles: warm olive-ochre fill, crisp dark-sepia
      // coastline, shore-ripple hatching — visible at a glance.
      ctx.fillStyle = 'rgba(185, 171, 128, 0.55)';
      jagged(ctx, ix, iy, ir, ir * 0.55, k * 31 + i, 0.3); ctx.fill();
      ctx.strokeStyle = 'rgba(90, 70, 44, 0.95)';
      ctx.lineWidth = 1.2;
      jagged(ctx, ix, iy, ir, ir * 0.55, k * 31 + i, 0.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(90, 70, 44, 0.6)';
      ctx.lineWidth = 1;
      for (let s = 0; s < 4; s += 1) {
        ctx.beginPath();
        ctx.moveTo(ix - ir * 0.6 + s * ir * 0.4, iy + ir * 0.3);
        ctx.lineTo(ix - ir * 0.4 + s * ir * 0.4, iy + ir * 0.1);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Two sailed lanes converging on the exit, one cross-link.
    const upStyle = isDone ? 'crimson' : isBossZone ? 'crimsonDash' : isCurrent ? 'sepia' : 'faint';
    const lowStyle = isDone ? 'faint' : isBossZone ? 'crimsonDash' : isCurrent ? 'sepia' : 'faint';
    const chain = (pts, style) => { for (let k = 0; k < pts.length - 1; k += 1) route(pts[k].x, pts[k].y, pts[k + 1].x, pts[k + 1].y, style); };
    const ent = { x: entryX, y: midY };
    chain([ent, pos[0], pos[1], exitPoint], upStyle);
    chain([ent, pos[2], pos[3], exitPoint], lowStyle);
    if (pos[1] && pos[3]) route(pos[1].x, pos[1].y, pos[3].x, pos[3].y, 'faint');
    ctx.fillStyle = isDone ? '#7FB069' : isCurrent ? '#C0392B' : '#C9B184';
    ctx.beginPath(); ctx.arc(entryX, midY, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.5; ctx.stroke();
    if (exitPoint.node) {
      const bn = exitPoint.node;
      ctx.fillStyle = 'rgba(234, 217, 168, 0.92)';
      ctx.beginPath(); ctx.arc(exitPoint.x, exitPoint.y, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7A1C1C'; ctx.lineWidth = 3; ctx.stroke();
      drawIcon(ctx, 'crown', exitPoint.x, exitPoint.y, 24, '#7A1C1C');
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      const bossLabelX = Math.max(zx + 52, Math.min(zx + zoneW - 52, exitPoint.x));
      const bhw = ctx.measureText('HMS Ironcrown').width / 2;
      ctx.fillStyle = 'rgba(236, 224, 195, 0.90)';
      ctx.beginPath();
      ctx.roundRect(bossLabelX - bhw - 5, exitPoint.y + 27, bhw * 2 + 10, 15, 6);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText('HMS Ironcrown', bossLabelX, exitPoint.y + 38);
      if (bn.done) {
        ctx.fillStyle = '#5A7A45';
        ctx.font = 'bold 11px Georgia, serif';
        ctx.fillText('✓ SUNK', bossLabelX, exitPoint.y + 52);
      }
      if (isCurrent && !bn.done) {
        const hr = { x: exitPoint.x - 26, y: exitPoint.y - 26, w: 52, h: 52 };
        hits.push({ ...hr, action: 'chartNode', data: bn.id });
      }
    } else {
      ctx.fillStyle = '#7FB069';
      ctx.beginPath(); ctx.arc(exitX, midY, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PALETTE.ink; ctx.stroke();
      if (isCurrent && exitNode && !exitNode.done) {
        const hr = { x: exitX - 22, y: midY - 22, w: 44, h: 44 };
        hits.push({ ...hr, action: 'chartNode', data: exitNode.id });
      }
    }
    for (const { n, x, y, lane, next } of pos) {
      const r = isCurrent ? 19 : 15;
      const done = n.done || (n.kind === 'cove' && n.visited);
      const col = done ? '#7FB069' : (isCurrent && next) ? '#C0392B' : '#C9B184';
      ctx.fillStyle = 'rgba(234, 217, 168, 0.92)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
      drawIcon(ctx, nodeIcon(n.kind), x, y, r * 1.05, col);

      if (done) {
        ctx.fillStyle = '#5A7A45';
        ctx.beginPath(); ctx.arc(x + r * 0.7, y - r * 0.7, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#EAD9A8';
        ctx.font = 'bold 10px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('✓', x + r * 0.7, y - r * 0.7 + 3.5);
      }
      // Name on a parchment pill: upper above, lower below.
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      const lines = labelLines(n.name);
      lines.forEach((ln, li) => {
        const half = ctx.measureText(ln).width / 2;
        const lx = Math.max(zx + half + 6, Math.min(zx + zoneW - half - 6, x));
        const ly = lane < 0 ? y - r - 13 - (lines.length - 1 - li) * 13 : y + r + 13 + li * 13;
        ctx.fillStyle = 'rgba(236, 224, 195, 0.90)';
        ctx.beginPath();
        ctx.roundRect(lx - half - 5, ly - 10, half * 2 + 10, 14, 6);
        ctx.fill();
        ctx.fillStyle = PALETTE.ink;
        ctx.fillText(ln, lx, ly);
      });
      if (isCurrent && !n.done) {
        const hr = { x: x - 22, y: y - 22, w: 44, h: 44 };
        hits.push({ ...hr, action: 'chartNode', data: n.id });
      }
    }

    if (isCurrent) {
      if (anchor) {
        ctx.strokeStyle = 'rgba(192, 57, 43, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(anchor.x, anchor.y, 25, 0, Math.PI * 2); ctx.stroke();
      }
      drawIcon(ctx, 'sail', tok.x, tok.y, 22, '#C0392B');
      ctx.fillStyle = '#7A1C1C';
      ctx.beginPath();
      if (tokSide > 0) { ctx.moveTo(tok.x, tok.y - 22); ctx.lineTo(tok.x - 6, tok.y - 12); ctx.lineTo(tok.x + 6, tok.y - 12); }
      else { ctx.moveTo(tok.x, tok.y + 22); ctx.lineTo(tok.x - 6, tok.y + 12); ctx.lineTo(tok.x + 6, tok.y + 12); }
      ctx.closePath(); ctx.fill();
      ctx.font = 'bold 10px Georgia, serif';
      ctx.textAlign = 'center';
      const tLabelX = Math.max(zx + 40, Math.min(zx + zoneW - 40, tLabel.x));
      const tW = ctx.measureText('YOU ARE HERE').width / 2;
      const labTop = tLabel.y;
      const labTextY = tLabel.y + 10;
      ctx.fillStyle = 'rgba(236, 224, 195, 0.90)';
      ctx.beginPath();
      ctx.roundRect(tLabelX - tW - 5, labTop, tW * 2 + 10, 14, 6);
      ctx.fill();
      ctx.fillStyle = '#7A1C1C';
      ctx.fillText('YOU ARE HERE', tLabelX, labTextY);
    }
  }
  const bannerY = cy + ch - 88;
  ctx.fillStyle = 'rgba(122, 28, 28, 0.08)';
  ctx.fillRect(cx + 40, bannerY, cw - 80, 28);
  ctx.strokeStyle = '#7A1C1C';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx + 40, bannerY, cw - 80, 28);
  ctx.fillStyle = '#7A1C1C';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  const warn = 'Storm warnings: Glass Reefs shoals · Lantern Fog visibility · Bounty Strait hunters';
  const warnW = ctx.measureText(warn).width;
  drawIcon(ctx, 'warning', w / 2 - warnW / 2 - 16, bannerY + 14, 16, '#7A1C1C');
  ctx.fillText(warn, w / 2, bannerY + 19);
  const br = drawButton(ctx, w / 2 - 90, cy + ch - 52, 180, 40, 'SET SAIL', { hot: true, font: 17, icon: 'anchor' });
  hits.push({ ...br, action: 'closeChart' });
  ctx.restore();
}

// Aged stitched parchment for chart and ledger.
function drawParchment(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(90, 74, 51, 0.06)';
  let g = 1234567;
  const rnd = () => { g = (g * 1103515245 + 12345) % 2147483648; return g / 2147483648; };
  for (let i = 0; i < 90; i += 1) {
    ctx.fillRect(x + rnd() * w, y + rnd() * h, 2 + rnd() * 3, 1);
  }
  ctx.strokeStyle = '#8A6D3B';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(138, 109, 59, 0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
  ctx.fillStyle = '#C9A227';
  for (const [rx, ry] of [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]) {
    ctx.beginPath(); ctx.arc(rx, ry, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8A6D3B'; ctx.lineWidth = 1; ctx.stroke();
  }
}

// Engraved ink compass rose for the chart.
function drawEngravedRose(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(42, 33, 24, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(42, 33, 24, 0.75)';
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const len = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.8 : r * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.05) * len, Math.sin(a - 0.05) * len);
    ctx.lineTo(Math.cos(a + 0.05) * len, Math.sin(a + 0.05) * len);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(42, 33, 24, 0.9)';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -r - 4);
  ctx.restore();
}


export function drawPortModal(ctx, state) {
  const { w, h } = getViewport();
  const hits = state.ui.hits;
  const p = state.player;
  const snap = crewSnapshot(p);
  const prices = covePrices(state.sectorIndex);
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 22, 0.6)';
  ctx.fillRect(0, 0, w, h);
  const cw = Math.min(860, w - 100);
  const ch = Math.min(640, h - 60);
  const cx = (w - cw) / 2;
  const cy = (h - ch) / 2;
  drawParchment(ctx, cx, cy, cw, ch);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px Georgia, serif';
  const title = `${state.portName ?? "Smuggler's Cove"}`;
  const titleW = ctx.measureText(title).width;
  drawIcon(ctx, 'anchor', w / 2 - titleW / 2 - 20, cy + 34, 22, PALETTE.ink);
  ctx.fillText(title, w / 2, cy + 42);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(`Your purse: ${Math.floor(p.gold)} doubloons · Hull ${Math.ceil(p.hull)}/${p.hullMax} · Crew ${snap.crew}`, w / 2, cy + 66);
  const colW = (cw - 80) / 2;
  const leftX = cx + 30;
  const rightX = cx + 40 + colW;
  let ly = cy + 100;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Crew', leftX, ly);
  ly += 28;
  ctx.font = '15px Georgia, serif';
  for (const s of STATIONS) {
    ctx.fillStyle = PALETTE.ink;
    drawIcon(ctx, s.icon, leftX + 9, ly - 5, 16, PALETTE.ink);
    ctx.fillText(`${s.name}: ${snap.stations[s.id]} hands`, leftX + 24, ly);
    const r = drawButton(ctx, leftX + colW - 92, ly - 18, 92, 24, '+ assign', { font: 13 });
    hits.push({ ...r, action: 'station', data: s.id });
    ly += 30;
  }
  if (snap.unassigned > 0) {
    ctx.fillStyle = PALETTE.ink;
    drawIcon(ctx, 'circle', leftX + 9, ly - 5, 14, '#7A1C1C');
    ctx.fillText(`Unassigned: ${snap.unassigned} hands`, leftX + 24, ly);
    ly += 30;
  }
  const hr = drawButton(ctx, leftX, ly + 4, 170, 32, `Hire hand — ${ECONOMY.crewPrice}`, { font: 14, coin: true, disabled: p.gold < ECONOMY.crewPrice || p.crew >= p.crewMax });
  hits.push({ ...hr, action: 'hire' });
  ly += 52;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Sell cargo', leftX, ly);
  ly += 26;
  ctx.font = '15px Georgia, serif';
  for (const [key, c] of Object.entries(CARGO_TYPES)) {
    const n = p.cargo[key] ?? 0;
    ctx.fillStyle = PALETTE.ink;
    const sellX = drawPriceText(ctx, `${c.name} ×${n} — ${prices[key]}`, leftX, ly);
    ctx.fillText(' each', sellX, ly);
    if (n > 0) {
      const r = drawButton(ctx, leftX + colW - 92, ly - 18, 92, 24, 'Sell 1', { font: 13 });
      hits.push({ ...r, action: 'sell', data: key });
    }
    ly += 30;
  }
  let ry = cy + 100;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Shipwright & stores', rightX, ry);
  ry += 28;
  for (const u of UPGRADES) {
    const owned = p.upgradesOwned?.includes(u.id);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = PALETTE.ink;
    if (owned) ctx.fillText(`${u.name} — owned ✓`, rightX, ry);
    else drawPriceText(ctx, `${u.name} — ${u.price}`, rightX, ry);
    if (!owned) {
      const r = drawButton(ctx, rightX + colW - 92, ry - 18, 92, 24, 'Buy', { font: 13, disabled: p.gold < u.price, hot: p.gold >= u.price });
      hits.push({ ...r, action: 'upgrade', data: u.id });
    }
    ry += 30;
  }
  ry += 8;
  const missing = Math.floor(p.hullMax - p.hull);
  const afford = Math.min(missing, Math.floor(p.gold / ECONOMY.repairCostPerHull));
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.ink;
  const repX = drawPriceText(ctx, `Repairs: ${missing} hull to mend — ${ECONOMY.repairCostPerHull}`, rightX, ry);
  ctx.fillText(' per point', repX, ry);
  ry += 26;
  const repairLabel = afford >= missing
    ? `Repair +${missing} Hull — ${Math.ceil(missing * ECONOMY.repairCostPerHull)}`
    : `Repair +${afford} Hull — ${Math.ceil(afford * ECONOMY.repairCostPerHull)}`;
  const rr = drawButton(ctx, rightX, ry - 16, 260, 30, repairLabel, { font: 14, coin: true, disabled: missing <= 0 || afford <= 0, hot: afford > 0 });
  hits.push({ ...rr, action: 'repair' });
  ry += 46;
  const rumX = drawPriceText(ctx, `Rum: ${p.cargo.rum ?? 0} barrels — ${ECONOMY.rumPrice}`, rightX, ry);
  ctx.fillText(' each', rumX, ry);
  ry += 26;
  const br = drawButton(ctx, rightX, ry - 16, 260, 30, `Buy rum — ${ECONOMY.rumPrice}`, { font: 14, coin: true, disabled: p.gold < ECONOMY.rumPrice || (p.cargo.rum ?? 0) >= 10 });
  hits.push({ ...br, action: 'buyRum' });
  ry += 46;
  drawBlueprintCard(ctx, rightX, ry, colW, 148, state);
  const sr = drawButton(ctx, w / 2 - 90, cy + ch - 54, 180, 40, 'SET SAIL', { hot: true, font: 17, icon: 'anchor' });
  hits.push({ ...sr, action: 'closePort' });
  ctx.restore();
}

// Blueprint card: sepia side profile beside live gauges.
function drawBlueprintCard(ctx, x, y, w, h, state) {
  const p = state.player;
  ctx.save();
  ctx.fillStyle = 'rgba(42, 33, 24, 0.06)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8A6D3B';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('SHIP BLUEPRINT — SLOOP', x + 12, y + 22);
  const d = y + 92;
  const x0 = x + 14;
  const ink = '#3A2A1A';
  ctx.fillStyle = 'rgba(58, 42, 26, 0.08)';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, d - 6);
  ctx.quadraticCurveTo(x0 + 60, d - 14, x0 + 118, d - 12);
  ctx.quadraticCurveTo(x0 + 128, d - 10, x0 + 126, d + 2);
  ctx.quadraticCurveTo(x0 + 110, d + 26, x0 + 64, d + 32);
  ctx.quadraticCurveTo(x0 + 24, d + 30, x0 + 2, d + 16);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(58, 42, 26, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0 + 6, d + 2);
  ctx.quadraticCurveTo(x0 + 60, d - 4, x0 + 120, d);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0 + 8, d + 12);
  ctx.quadraticCurveTo(x0 + 60, d + 8, x0 + 116, d + 10);
  ctx.stroke();

  ctx.fillStyle = ink;
  for (const gx of [30, 54, 78, 102]) {
    ctx.beginPath(); ctx.arc(x0 + gx, d + 13 - Math.abs(gx - 66) * 0.06, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(58, 42, 26, 0.08)';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x0, d - 6);
  ctx.lineTo(x0, d - 22);
  ctx.lineTo(x0 + 22, d - 22);
  ctx.lineTo(x0 + 22, d - 10);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = ink;
  ctx.fillRect(x0 + 7, d - 18, 8, 5);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0 + 118, d - 12); ctx.lineTo(x0 + 138, d - 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0 + 58, d - 10); ctx.lineTo(x0 + 58, d - 62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0 + 94, d - 11); ctx.lineTo(x0 + 94, d - 48); ctx.stroke();
  ctx.lineWidth = 1.5;
  for (const [my, mx1, mx2] of [[d - 56, x0 + 36, x0 + 80], [d - 36, x0 + 42, x0 + 74], [d - 44, x0 + 78, x0 + 110]]) {
    ctx.beginPath(); ctx.moveTo(mx1, my); ctx.lineTo(mx2, my); ctx.stroke();
    ctx.fillStyle = 'rgba(58, 42, 26, 0.6)';
    ctx.beginPath(); ctx.ellipse((mx1 + mx2) / 2, my, (mx2 - mx1) * 0.32, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(58, 42, 26, 0.6)';
  ctx.lineWidth = 0.75;
  ctx.beginPath(); ctx.moveTo(x0 + 58, d - 62); ctx.lineTo(x0 + 118, d - 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0 + 58, d - 62); ctx.lineTo(x0 + 11, d - 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0 + 94, d - 48); ctx.lineTo(x0 + 138, d - 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0 + 94, d - 48); ctx.lineTo(x0 + 58, d - 62); ctx.stroke();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x0, y + h - 8); ctx.lineTo(x0 + 126, y + h - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0, y + h - 12); ctx.lineTo(x0, y + h - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0 + 126, y + h - 12); ctx.lineTo(x0 + 126, y + h - 4); ctx.stroke();
  ctx.fillStyle = ink;
  ctx.font = '10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('24 m', x0 + 63, y + h - 12);
  ctx.textAlign = 'left';
  const gx = x + 158;
  const gw = w - 170;
  let gy = y + 34;
  const row = (label, frac, color, value) => {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '13px Georgia, serif';
    ctx.fillText(label, gx, gy);
    ctx.fillStyle = '#5A4A33';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 12, gy);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(42, 33, 24, 0.18)';
    ctx.fillRect(gx, gy + 5, gw, 7);
    ctx.fillStyle = color;
    ctx.fillRect(gx, gy + 5, gw * Math.max(0, Math.min(1, frac)), 7);
    gy += 26;
  };
  const weight = cargoWeight(p.cargo);
  row('Hull', p.hull / p.hullMax, p.hull > 50 ? '#7FB069' : p.hull > 25 ? '#D99B52' : '#C0392B', `${Math.ceil(p.hull)} / ${p.hullMax}`);
  row('Cannon', Math.min(1, (p.volley ?? 4) / 8), '#C9A227', `${p.volley ?? 4} guns · ${p.cannonRange} range`);
  row('Sails', Math.min(1, 0.5 + (p.speedBonus ?? 0)), '#3F6B8A', p.upgradesOwned?.includes('sails') ? 'Royal Canvas' : 'Plain canvas');
  row('Cargo', weight / p.holdMax, '#8A6D3B', `${weight} / ${p.holdMax} weight`);
  ctx.restore();
}

// Title screen over the live ocean.
export function drawTitle(ctx, state) {
  const { w, h } = getViewport();
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 22, 0.45)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFD166';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('SALTCHART', w / 2, h * 0.3);
  ctx.fillStyle = '#EAD9A8';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText("Privateer's Ledger of the Shattered Shoals", w / 2, h * 0.3 + 40);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#CFE8DC';
  ctx.fillText('Sail five sectors, outgun the Crown, and sink HMS Ironcrown with 1,000 doubloons in your hold.', w / 2, h * 0.3 + 76);
  ctx.fillText('W/S sails · A/D rudder · Mouse aims the broadside · Click or Space fires · Q/E shifts crew · C opens the chart', w / 2, h * 0.3 + 104);
  const r = drawButton(ctx, w / 2 - 130, h * 0.3 + 140, 260, 52, 'SET SAIL', { hot: true, font: 20, icon: 'anchor' });
  state.ui.hits.push({ ...r, action: 'start' });
  if (state.best > 0) {
    ctx.fillStyle = '#FFD166';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(`Best haul: ${state.best} doubloons`, w / 2, h * 0.3 + 240);
  }
  ctx.restore();
}

// Lost at Sea ledger.
export function drawGameOver(ctx, state) {
  const { w, h } = getViewport();
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 22, 0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#C0392B';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('LOST AT SEA', w / 2, h * 0.32);
  ctx.fillStyle = '#EAD9A8';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText(state.loseCause ?? 'The sea keeps what it takes.', w / 2, h * 0.32 + 40);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#CFE8DC';
  const s = state.stats;
  ctx.fillText(`Sectors charted: ${state.sectorsCleared ?? 0} / 5 · Ships sunk: ${s.sunk} · Doubloons earned: ${Math.floor(s.goldEarned)} · Shots fired: ${s.shotsFired} · Hits: ${s.hits}`, w / 2, h * 0.32 + 84);
  const r = drawButton(ctx, w / 2 - 130, h * 0.32 + 120, 260, 52, 'SAIL AGAIN', { hot: true, font: 20, icon: 'anchor' });
  state.ui.hits.push({ ...r, action: 'start' });
  ctx.restore();
}

// Captain's Log victory screen.
export function drawVictory(ctx, state) {
  const { w, h } = getViewport();
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 22, 0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFD166';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText("CAPTAIN'S LOG", w / 2, h * 0.28);
  ctx.fillStyle = '#EAD9A8';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('HMS Ironcrown lies beneath the waves. The Shattered Shoals are yours.', w / 2, h * 0.28 + 40);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#CFE8DC';
  const s = state.stats;
  const rank = s.sunk >= 12 ? 'Legend of the Shoals' : s.sunk >= 8 ? 'Dread Captain' : s.sunk >= 5 ? 'Seasoned Privateer' : 'Lucky Corsair';
  ctx.fillText(`Rank: ${rank}`, w / 2, h * 0.28 + 84);
  ctx.fillText(`Haul: ${Math.floor(state.player.gold)} doubloons · Ships sunk: ${s.sunk} · Sectors: ${state.sectorsCleared ?? 5} / 5 · Time: ${Math.floor(state.time / 60)}:${String(Math.floor(state.time % 60)).padStart(2, '0')}`, w / 2, h * 0.28 + 114);
  const r1 = drawButton(ctx, w / 2 - 270, h * 0.28 + 150, 250, 52, 'PLAY AGAIN', { hot: true, font: 19, icon: 'anchor' });
  state.ui.hits.push({ ...r1, action: 'start' });
  const r2 = drawButton(ctx, w / 2 + 20, h * 0.28 + 150, 250, 52, 'ENDLESS VOYAGE', { font: 19, icon: 'sail' });
  state.ui.hits.push({ ...r2, action: 'endless' });
  ctx.restore();
}
