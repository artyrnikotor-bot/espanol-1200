// Long automated run (tiny viewport, hazards ignored) that drives the dog around for a few
// minutes of game time and checks that nothing escapes the house or throws.
// Usage: node test/soak.mjs [gameSeconds]
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(path.join(here, '..', 'index.html')).href;
const target = Number(process.argv[2] || 140);
const NOISE = /GPU stall due to ReadPixels/;
const problems = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 360, height: 240 }, deviceScaleFactor: 1 });
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !NOISE.test(m.text())) problems.push(m.text()); });
page.on('pageerror', (e) => problems.push(e.message));
await page.goto(url);
await page.waitForFunction(() => !document.getElementById('btn-play').disabled, null, { timeout: 120000 });
await page.click('#btn-play');
await page.evaluate(() => window.__tt.setGod(true));

const B = { minX: -7.85, maxX: 7.85, minZ: -5.85, maxZ: 4.35 };
let maxItems = 0, escapes = 0, below = 0, seen = new Set(), dogMin = { x: 99, z: 99 }, dogMax = { x: -99, z: -99 };
const keys = ['KeyW', 'KeyD', 'KeyW', 'KeyA', 'KeyW', 'KeyS', 'KeyD', 'KeyW'];
let i = 0;
const started = Date.now();
while (true) {
  const s = await page.evaluate(() => ({ t: window.__tt.time, st: window.__tt.state }));
  if (s.t >= target || s.st !== 'playing' || Date.now() - started > 540000) break;
  const k = keys[i % keys.length];
  await page.keyboard.down(k);
  if (i % 2 === 0) await page.keyboard.down('ShiftLeft');
  if (i % 5 === 2) await page.keyboard.down('KeyQ');
  await sleep(350);
  if (i % 3 === 1) await page.keyboard.press('Space');
  await sleep(350);
  await page.keyboard.up(k);
  await page.keyboard.up('ShiftLeft');
  await page.keyboard.up('KeyQ');
  const snap = await page.evaluate(() => ({ d: window.__tt.dog(), items: window.__tt.items() }));
  const d = snap.d;
  dogMin = { x: Math.min(dogMin.x, d.x), z: Math.min(dogMin.z, d.z) };
  dogMax = { x: Math.max(dogMax.x, d.x), z: Math.max(dogMax.z, d.z) };
  if (d.x < B.minX || d.x > B.maxX || d.z < B.minZ || d.z > B.maxZ || d.y < -0.01) escapes++;
  maxItems = Math.max(maxItems, snap.items.length);
  for (const it of snap.items) {
    seen.add(it.type);
    if (it.x < B.minX || it.x > B.maxX || it.z < B.minZ || it.z > B.maxZ) escapes++;
    if (it.y < -0.01) below++;
  }
  i++;
}
const end = await page.evaluate(() => ({ t: window.__tt.time, level: window.__tt.level, score: window.__tt.score, state: window.__tt.state, info: window.__tt.info() }));
await browser.close();
console.log(`game time ${end.t.toFixed(1)} s, level ${end.level}, score ${end.score}, state ${end.state}`);
console.log(`max items ${maxItems}, types seen: ${[...seen].sort().join(', ')}`);
console.log(`dog range x ${dogMin.x.toFixed(2)}..${dogMax.x.toFixed(2)}, z ${dogMin.z.toFixed(2)}..${dogMax.z.toFixed(2)}`);
console.log(`escapes ${escapes}, below floor ${below}, problems ${problems.length}`);
for (const p of problems.slice(0, 10)) console.log('  ', p);
process.exit(escapes || below || problems.length || end.state !== 'playing' ? 1 : 0);
