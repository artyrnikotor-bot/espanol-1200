// Headless smoke test: loads the built index.html, plays a short scripted round and
// fails on any console error or warning. Usage: npm test  (SHOTS=dir to save screenshots)
// Waits are measured in game time, so a slow software renderer does not break the checks.
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(path.join(here, '..', 'index.html')).href;
const shots = process.env.SHOTS || '';
if (shots) fs.mkdirSync(shots, { recursive: true });

// Chrome's software GL driver reports screenshot read-backs as "performance" warnings; they are not from the page.
const NOISE = /GPU stall due to ReadPixels/;
const problems = [];
let failures = 0;
function check(cond, label) {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}`);
  if (!cond) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function watch(page, tag) {
  page.on('console', (m) => {
    if ((m.type() === 'error' || m.type() === 'warning') && !NOISE.test(m.text())) problems.push(`[${tag}] console.${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`[${tag}] pageerror: ${e.message}`));
}

const tt = (page, expr) => page.evaluate(`window.__tt.${expr}`);
/** Waits until `seconds` of game time have passed (or the round stops). */
async function gameWait(page, seconds) {
  const start = await tt(page, 'time');
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    const [t, s] = await page.evaluate(() => [window.__tt.time, window.__tt.state]);
    if (t - start >= seconds || s !== 'playing') return;
    await sleep(30);
  }
}
async function until(page, fn, timeout = 60000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await page.evaluate(fn)) return true;
    await sleep(50);
  }
  return false;
}

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  // ---------- desktop ----------
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  watch(page, 'desktop');
  await page.goto(url);
  await page.waitForFunction(() => !document.getElementById('btn-play').disabled, null, { timeout: 120000 });
  check(true, 'loads and enables Play');
  await sleep(1500);
  if (shots) await page.screenshot({ path: path.join(shots, 'menu.png') });

  await page.fill('#dog-name', 'Biscuit');
  await page.click('#btn-play');
  await sleep(200);
  check(await tt(page, 'state') === 'playing', 'Play starts a round');
  await page.evaluate(() => window.__tt.setDrops(false));
  await gameWait(page, 1.2);

  const p0 = await tt(page, 'dog()');
  await page.keyboard.down('KeyW');
  await gameWait(page, 0.8);
  await page.keyboard.up('KeyW');
  const p1 = await tt(page, 'dog()');
  const moved = Math.hypot(p1.x - p0.x, p1.z - p0.z);
  check(moved > 1.5, `W moves the dog (${moved.toFixed(2)} m in 0.8 s)`);
  await gameWait(page, 0.6);

  await page.keyboard.down('Space');
  let peak = 0;
  const jt = await tt(page, 'time');
  while ((await tt(page, 'time')) - jt < 0.5) peak = Math.max(peak, (await tt(page, 'dog()')).y);
  await page.keyboard.up('Space');
  check(peak > 0.6, `Space jumps (peak ${peak.toFixed(2)} m)`);
  await gameWait(page, 0.8);

  await page.evaluate(() => window.__tt.spawnAtDog('cake'));
  await gameWait(page, 0.7);
  check(await tt(page, 'score') === 1, 'catching a cake scores +1');
  if (shots) await page.screenshot({ path: path.join(shots, 'play.png') });

  await page.evaluate(() => window.__tt.spawnAtDog('pencil'));
  await gameWait(page, 0.6);
  check(await tt(page, 'lives') === 2, 'a pencil costs one heart');
  await page.evaluate(() => window.__tt.spawnAtDog('pushpin'));
  await gameWait(page, 0.6);
  check(await tt(page, 'lives') === 2, 'invulnerability frames ignore a second hit');
  await gameWait(page, 1.0);

  await page.keyboard.press('KeyP');
  await sleep(150);
  check(await tt(page, 'state') === 'paused', 'P pauses');
  if (shots) await page.screenshot({ path: path.join(shots, 'pause.png') });
  await page.keyboard.press('KeyP');
  await sleep(150);
  check(await tt(page, 'state') === 'playing', 'P resumes');

  await page.evaluate(() => window.__tt.spawnAtDog('knife'));
  check(await until(page, () => window.__tt.state === 'dying', 30000), 'a knife ends the game (even with i-frames)');
  if (shots) {
    await sleep(800);
    await page.screenshot({ path: path.join(shots, 'dying.png') });
  }
  check(await until(page, () => window.__tt.state === 'over', 60000), 'game over screen appears');
  check(await page.isVisible('#over'), 'game over card is visible');
  const reason = await page.textContent('#over-reason');
  check(reason.includes('Biscuit'), `reason uses the dog's name: "${reason}"`);
  await sleep(1200);
  if (shots) await page.screenshot({ path: path.join(shots, 'over.png') });

  await page.click('#btn-again');
  await sleep(200);
  const st = await page.evaluate(() => ({ s: window.__tt.state, score: window.__tt.score, lives: window.__tt.lives }));
  check(st.s === 'playing' && st.score === 0 && st.lives === 3, 'Play again resets score and hearts');

  // let the real game run with drops on, steering around
  await page.evaluate(() => window.__tt.setDrops(true));
  let maxItems = 0;
  const keys = ['KeyW', 'KeyD', 'KeyW', 'KeyA', 'KeyS', 'KeyW', 'KeyE', 'KeyQ'];
  const fps = await page.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 1000) requestAnimationFrame(f); else r(n); }; requestAnimationFrame(f); }));
  const info = await tt(page, 'info()');
  console.log(`info headless SwiftShader: ${fps} fps, ${info.calls} draw calls, ${info.tris} triangles, ${info.geos} geometries, ${info.tex} textures, pixel ratio ${info.pr}`);
  const g0 = await tt(page, 'time');
  for (let i = 0; i < 400; i++) {
    const k = keys[i % keys.length];
    await page.keyboard.down(k);
    if (i % 3 === 0) await page.keyboard.down('ShiftLeft');
    await gameWait(page, 0.45);
    await page.keyboard.up(k);
    await page.keyboard.up('ShiftLeft');
    if (i % 4 === 1) await page.keyboard.press('Space');
    maxItems = Math.max(maxItems, await tt(page, 'itemCount()'));
    const s = await tt(page, 'state');
    if (s === 'over') await page.click('#btn-again');
    else if (s !== 'playing') await sleep(300);
    if ((await tt(page, 'time')) - g0 > 14 || (s === 'playing' && (await tt(page, 'time')) < g0 - 1)) break;
  }
  check(maxItems > 0, `owner drops items (max on screen ${maxItems})`);
  if (shots) await page.screenshot({ path: path.join(shots, 'busy.png') });
  await ctx.close();

  // ---------- phone ----------
  const phone = await browser.newContext({ ...devices['iPhone 13'] });
  const mp = await phone.newPage();
  watch(mp, 'phone');
  await mp.goto(url);
  await mp.waitForFunction(() => !document.getElementById('btn-play').disabled, null, { timeout: 120000 });
  await sleep(1500);
  if (shots) await mp.screenshot({ path: path.join(shots, 'phone-menu.png') });
  const btn = await mp.locator('#btn-play').boundingBox();
  const vh = mp.viewportSize().height;
  check(btn && btn.y + btn.height <= vh, 'Play button is on screen without scrolling (phone)');
  await mp.tap('#btn-play');
  await sleep(1500);
  check(await mp.isVisible('#touch'), 'touch controls show on a phone');
  if (shots) await mp.screenshot({ path: path.join(shots, 'phone-play.png') });
  await phone.close();

  // ---------- short landscape phone ----------
  const land = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const lp = await land.newPage();
  watch(lp, 'landscape');
  await lp.goto(url);
  await lp.waitForFunction(() => !document.getElementById('btn-play').disabled, null, { timeout: 120000 });
  await sleep(1200);
  if (shots) await lp.screenshot({ path: path.join(shots, 'landscape-menu.png') });
  const lb = await lp.locator('#btn-play').boundingBox();
  check(lb && lb.y + lb.height <= 390, 'Play button is on screen without scrolling (landscape)');
  await land.close();
} finally {
  await browser.close();
}

for (const p of problems) console.log(p);
check(problems.length === 0, `no console errors or warnings (${problems.length})`);
process.exit(failures ? 1 : 0);
