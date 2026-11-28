import { describe, expect, it } from 'vitest';
import { angleDelta, clamp, damp, guideOpacity, normalizeStick, overBudget, p95 } from '../kit/math.js';

describe('math', () => {
  it('damp is frame-rate independent', () => {
    let a = 0, b = 0;
    for (let i = 0; i < 60; i++) a = damp(a, 10, 5, 1 / 60);
    for (let i = 0; i < 120; i++) b = damp(b, 10, 5, 1 / 120);
    expect(a).toBeCloseTo(b, 5);
  });
  it('angleDelta takes the short way round', () => {
    expect(angleDelta(0.1, Math.PI * 2 - 0.1)).toBeCloseTo(-0.2);
    expect(angleDelta(-3, 3)).toBeCloseTo(6 - Math.PI * 2);
  });
  it('the diagonal is no faster than straight ahead', () => {
    const d = normalizeStick(1, 1);
    expect(Math.hypot(d.x, d.y)).toBeCloseTo(1);
    expect(normalizeStick(0.3, 0)).toEqual({ x: 0.3, y: 0 });
  });
  it('guides fade up close and stay visible far away', () => {
    expect(guideOpacity(1)).toBeLessThan(guideOpacity(10));
    expect(guideOpacity(500)).toBeGreaterThanOrEqual(0.35);
    expect(clamp(guideOpacity(10), 0, 1)).toBe(1);
  });
  it('overBudget lists only the rows that are over', () => {
    expect(overBudget({ drawCalls: 200, triangles: 10 }, { drawCalls: 150, triangles: 100, p95FrameMs: 33 }))
      .toEqual([{ key: 'drawCalls', measured: 200, max: 150 }]);
  });
  it('p95 picks the slow tail', () => {
    const frames = Array.from({ length: 100 }, (_, i) => (i < 95 ? 16 : 40));
    expect(p95(frames)).toBe(40);
  });
});
