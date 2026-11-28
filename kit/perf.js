import { p95 } from './math.js';

// Frame-time and draw-call numbers, measured the same way in your browser and in the headless check
// (scripts/perf-check.mjs reads `window.__kitPerf`). Press P to show the readout.
export function createPerf(renderer) {
  const frames = [];
  const out = { fps: 0, p95FrameMs: 0, drawCalls: 0, triangles: 0, frames: 0 };
  window.__kitPerf = out;

  const el = document.createElement('div');
  el.className = 'kit-perf';
  el.hidden = true;
  document.body.appendChild(el);
  addEventListener('keydown', (e) => { if (e.code === 'KeyP') el.hidden = !el.hidden; });

  let last = performance.now(), shown = 0;
  return {
    stats: out,
    // call right after renderer.render
    tick() {
      const now = performance.now();
      frames.push(now - last);
      last = now;
      if (frames.length > 240) frames.shift();
      out.frames++;
      out.drawCalls = renderer.info.render.calls;
      out.triangles = renderer.info.render.triangles;
      if (now - shown > 500) {
        shown = now;
        const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
        out.fps = Math.round(1000 / avg);
        out.p95FrameMs = +p95(frames).toFixed(1);
        if (!el.hidden) el.textContent = `${out.fps} fps · p95 ${out.p95FrameMs} ms · ${out.drawCalls} calls · ${(out.triangles / 1000).toFixed(0)}k tris`;
      }
    },
  };
}
