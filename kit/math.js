// Small pure helpers, kept apart from three.js so they can be unit tested.

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Frame-rate independent smoothing: the same feel at 30, 60 or 120 fps.
// `rate` is how many times per second the gap closes by about 63%.
export const damp = (current, target, rate, dt) => current + (target - current) * (1 - Math.exp(-rate * dt));

// Shortest signed difference between two angles, in radians.
export function angleDelta(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export const dampAngle = (current, target, rate, dt) =>
  current + angleDelta(current, target) * (1 - Math.exp(-rate * dt));

// A stick or WASD vector that never goes faster on the diagonal.
export function normalizeStick(x, y) {
  const len = Math.hypot(x, y);
  return len > 1 ? { x: x / len, y: y / len } : { x, y };
}

// Guides stay readable far away and get out of the way up close.
export function guideOpacity(distance, near = 4, far = 60) {
  if (distance <= near) return clamp(distance / near, 0.25, 1);
  return clamp(1 - (distance - far) / far, 0.35, 1);
}

// Compares measured numbers with a budget. Returns the rows that are over.
export function overBudget(measured, budget) {
  return Object.entries(budget)
    .filter(([key, max]) => typeof measured[key] === 'number' && measured[key] > max)
    .map(([key, max]) => ({ key, measured: measured[key], max }));
}

// 95th percentile of a list of frame times.
export function p95(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
}
