// input.js: keyboard + mouse, edge-triggered actions.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CHART = 4;
export const ACTION_DOCK = 8;
export const ACTION_MUTE = 32;
export const ACTION_SHIFT_PREV = 64;
export const ACTION_AMMO0 = 256;
export const ACTION_AMMO1 = 512;
export const ACTION_AMMO2 = 1024;
export const ACTION_JETTISON = 2048;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let fireQueued = false;
  let clicked = false;
  let clickX = 0;
  let clickY = 0;

  function code(e) { return e.code; }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(code(e));
    if (code(e) === 'Space' || code(e) === 'Enter') { actions |= ACTION_CONFIRM; e.preventDefault(); }
    if (code(e) === 'Space') fireQueued = true;
    if (code(e) === 'KeyP' || code(e) === 'Escape') actions |= ACTION_PAUSE;
    if (code(e) === 'KeyC' || code(e) === 'Tab') { actions |= ACTION_CHART; e.preventDefault(); }
    if (code(e) === 'KeyE') actions |= ACTION_DOCK;
    if (code(e) === 'KeyM') actions |= ACTION_MUTE;
    if (code(e) === 'KeyQ') actions |= ACTION_SHIFT_PREV;
    if (code(e) === 'Digit1') actions |= ACTION_AMMO0;
    if (code(e) === 'Digit2') actions |= ACTION_AMMO1;
    if (code(e) === 'Digit3') actions |= ACTION_AMMO2;
    if (code(e) === 'KeyJ') actions |= ACTION_JETTISON;
  });
  window.addEventListener('keyup', (e) => keys.delete(code(e)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = e.clientX - r.left;
    mouseY = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    const r = canvas.getBoundingClientRect();
    mouseX = e.clientX - r.left;
    mouseY = e.clientY - r.top;
    mouseDown = true;
    clicked = true;
    clickX = mouseX;
    clickY = mouseY;
  });
  window.addEventListener('mouseup', () => { mouseDown = false; });

  return {
    // Held keys.
    keys,
    mouse() { return { x: mouseX, y: mouseY, down: mouseDown }; },
    // Consume the pending click (one-shot).
    takeClick() {
      if (!clicked) return null;
      clicked = false;
      return { x: clickX, y: clickY };
    },
    // Rudder: -1 port, +1 starboard.
    rudder() {
      let r = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) r -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) r += 1;
      return r;
    },
    // Sail change: +1 raise, -1 reef, edge-triggered.
    sailDelta() {
      let d = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) d += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) d -= 1;
      return d;
    },
    // Consume edge-triggered actions.
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    // Fire held, or a queued Space tap fires the next broadside.
    firing() {
      return fireQueued || keys.has('Space') || mouseDown;
    },
    // Clear a queued tap.
    clearFireQueued() { fireQueued = false; },
  };
}
