// projection.js: the one shared 2.5D projection.
import { WORLD } from './config.js';

const NORTH_RANGE = WORLD.northRange;
const SOUTH_RANGE = WORLD.southRange;
const X_SQUASH = 1.6;
const MIN_SCALE = 0.45;

let W = 1280;
let H = 720;
let horizonY = H * 0.2;
let SY = (H - horizonY) / (NORTH_RANGE + SOUTH_RANGE);
let SX = SY * X_SQUASH;
let camX = WORLD.width / 2;
let camY = WORLD.height / 2;

// Recompute on resize, before any projection.
export function setViewport(w, h) {
  W = Math.max(320, w);
  H = Math.max(240, h);
  horizonY = H * 0.2;
  SY = (H - horizonY) / (NORTH_RANGE + SOUTH_RANGE);
  SX = SY * X_SQUASH;
}

// Smooth-follow camera target; call every frame.
export function setCamera(x, y) {
  camX = x;
  camY = y;
}

export function getViewport() { return { w: W, h: H, horizonY }; }
// World point -> screen point.
export function worldToScreen(wx, wy) {
  return {
    x: W / 2 + (wx - camX) * SX,
    y: horizonY + (wy - camY + NORTH_RANGE) * SY,
  };
}

// Screen point -> world point.
export function screenToWorld(sx, sy) {
  return {
    x: (sx - W / 2) / SX + camX,
    y: (sy - horizonY) / SY + camY - NORTH_RANGE,
  };
}

// Depth scale for a billboard at screen height sy.
export function depthScale(sy) {
  const t = (sy - horizonY) / (H - horizonY);
  const s = 0.45 + 0.55 * t;
  return s < MIN_SCALE ? MIN_SCALE : s > 1 ? 1 : s;
}

// Depth scale for a ship at world (wx, wy).
export function shipScaleAt(wx, wy) {
  return depthScale(worldToScreen(wx, wy).y);
}

// Is a world point (plus margin) on screen?
export function onScreen(wx, wy, margin = 80) {
  const p = worldToScreen(wx, wy);
  return p.x > -margin && p.x < W + margin && p.y > horizonY - margin && p.y < H + margin;
}

