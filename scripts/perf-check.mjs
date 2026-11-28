// Loads every example in a real browser, runs the character for a few seconds, and fails if a number in
// perf-budget.json is exceeded. Run with `pnpm perf`. Raise a budget only on purpose, in its own commit.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { overBudget } from '../kit/math.js';

const budget = JSON.parse(readFileSync(new URL('../perf-budget.json', import.meta.url)));
const PAGES = ['examples/01-walk/?look=dusk', 'examples/01-walk/?look=night', 'examples/02-quest/'];

const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.KIT_CHROME || undefined,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});

const results = {};
let failed = false;
try {
  for (const path of PAGES) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(base + path);
    await page.waitForFunction(() => window.__kitPerf?.frames > 30, null, { timeout: 30000 });
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(3000);
    await page.keyboard.up('KeyW');
    const stats = await page.evaluate(() => ({ ...window.__kitPerf }));
    const over = overBudget(stats, budget);
    results[path] = { ...stats, over, errors };
    const flag = over.length || errors.length ? 'OVER' : 'ok';
    if (flag !== 'ok') failed = true;
    console.log(`${flag.padEnd(4)} ${path.padEnd(32)} ${stats.drawCalls} calls  ${(stats.triangles / 1000).toFixed(0)}k tris  p95 ${stats.p95FrameMs} ms`);
    for (const o of over) console.log(`     ${o.key}: ${o.measured} over ${o.max}`);
    for (const e of errors) console.log(`     error: ${e}`);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
writeFileSync(new URL('../perf-result.json', import.meta.url), JSON.stringify(results, null, 2));
process.exit(failed ? 1 : 0);
