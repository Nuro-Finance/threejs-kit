import { normalizeStick } from './math.js';

// One input state for keyboard, gamepad and touch. Read it once per frame with `input.read()`.
//
//   move   stick vector, x right and y forward, never longer than 1
//   look   camera turn this frame from the right stick or a drag, in radians
//   run    true unless Shift (or the left trigger) asks to walk
//   jump   true for exactly one frame per press
export function createInput(dom = window) {
  const keys = new Set();
  let jumpQueued = false;
  const look = { x: 0, y: 0 };
  const touch = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
  const drag = { id: null, x: 0, y: 0 };

  const onKey = (down) => (e) => {
    if (e.repeat) return;
    if (down && e.code === 'Space') jumpQueued = true;
    down ? keys.add(e.code) : keys.delete(e.code);
  };
  addEventListener('keydown', onKey(true));
  addEventListener('keyup', onKey(false));
  addEventListener('blur', () => keys.clear());

  // Touch: the left half of the screen is a floating stick, the right half turns the camera, a tap there jumps.
  const target = dom === window ? document.body : dom;
  target.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') {
      if (e.button === 0) { drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; }
      return;
    }
    if (e.clientX < innerWidth / 2 && touch.id === null) {
      Object.assign(touch, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    } else if (drag.id === null) {
      Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY, start: performance.now(), moved: 0 });
    }
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerId === touch.id) {
      touch.x = (e.clientX - touch.ox) / 60;
      touch.y = -(e.clientY - touch.oy) / 60;
    } else if (e.pointerId === drag.id) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      look.x -= dx * 0.005; look.y -= dy * 0.004;
      drag.moved = (drag.moved || 0) + Math.abs(dx) + Math.abs(dy);
      drag.x = e.clientX; drag.y = e.clientY;
    }
  });
  const end = (e) => {
    if (e.pointerId === touch.id) touch.id = null;
    if (e.pointerId === drag.id) {
      if (e.pointerType !== 'mouse' && drag.moved < 8 && performance.now() - drag.start < 250) jumpQueued = true;
      drag.id = null;
    }
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);

  let padJumpWas = false;
  const deadzone = (v) => (Math.abs(v) < 0.15 ? 0 : v);

  return {
    read(dt = 1 / 60) {
      let x = 0, y = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      let walk = keys.has('ShiftLeft') || keys.has('ShiftRight');

      if (touch.id !== null) { x += touch.x; y += touch.y; }

      const pad = navigator.getGamepads?.().find(Boolean);
      if (pad) {
        x += deadzone(pad.axes[0] || 0);
        y -= deadzone(pad.axes[1] || 0);
        look.x -= deadzone(pad.axes[2] || 0) * 2.6 * dt;
        look.y -= deadzone(pad.axes[3] || 0) * 1.8 * dt;
        const a = !!pad.buttons[0]?.pressed;
        if (a && !padJumpWas) jumpQueued = true;
        padJumpWas = a;
        if ((pad.buttons[6]?.value || 0) > 0.5) walk = true;
      }

      const move = normalizeStick(x, y);
      const out = { move, look: { ...look }, run: !walk, jump: jumpQueued };
      jumpQueued = false;
      look.x = 0; look.y = 0;
      return out;
    },
  };
}
