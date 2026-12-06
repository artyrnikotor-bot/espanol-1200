/* Браузерний тест Google-входу й автоматичної копії на Drive (Playwright, емуляція iPhone).
   Збирає сайт із тестовим публічним Client ID у тимчасову теку, роздає його локально з кешуванням
   як у GitHub Pages (max-age=600) і підміняє Google: справжніх запитів до Google немає.
   Запуск: node tools/smoke-google.js   (знімки — у $SHOTS або /tmp/espanol-shots) */
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'espanol-google-'));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'espanol-shots');
fs.mkdirSync(SHOTS, { recursive: true });
const CLIENT = '123456789012-fixture.apps.googleusercontent.com';

let fails = 0;
function ok(cond, msg) { if (cond) console.log('  ✓ ' + msg); else { fails++; console.log('  ✗ ' + msg); } }

function build() {
  execFileSync(process.execPath, [path.join(ROOT, 'tools', 'build.js')], { env: Object.assign({}, process.env, { GOOGLE_CLIENT_ID: CLIENT, BUILD_OUT: OUT }), stdio: 'pipe' });
}

// Локальний «GitHub Pages»: index.html кешується на 10 хвилин, як на справжньому сайті.
function serve() {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(OUT, path.normalize(p));
    if (!file.startsWith(OUT) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    const body = fs.readFileSync(file);
    const etag = '"' + require('crypto').createHash('md5').update(body).digest('hex') + '"';
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag }); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'max-age=600', ETag: etag });
    res.end(body);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

// ---------- імітація Google: GIS (вікно входу) і Drive appDataFolder ----------
const G = { subject: '1001', files: new Map(), seq: 0, valid: new Set(['tok-1']), next: 1, deny401: false, gisBlocked: false, gisHold: null };
function drivePayload() { const f = [...G.files.values()][0]; return f ? JSON.parse(f.content) : null; }
function driveHas(id) {
  const d = drivePayload(); if (!d) return false;
  const m = /^(.+)-(\d{3})$/.exec(id);
  return !!(d.data.a[m[1]] || []).find((r) => r[0] === +m[2]);
}
const GIS = `window.google={accounts:{oauth2:{
  initTokenClient:function(o){return{requestAccessToken:function(over){window.__gisReq=(window.__gisReq||[]).concat([over]);
    var mode=window.__gisMode;
    setTimeout(function(){ if(mode==='close'){o.error_callback({type:'popup_closed'});return;}
      fetch('https://www.googleapis.com/__fixture/token').then(function(r){return r.json()}).then(function(t){
        o.callback({access_token:t.token,expires_in:3600,scope:window.__noDrive?'openid email':o.scope});});},30);}}},
  hasGrantedAllScopes:function(r,s){return String(r.scope).split(' ').indexOf(s)>=0;}}}};`;

async function wire(ctx) {
  await ctx.route('https://accounts.google.com/gsi/client**', async (r) => {
    if (G.gisBlocked) return r.abort();
    if (G.gisHold) await G.gisHold;
    return r.fulfill({ contentType: 'text/javascript', body: GIS });
  });
  await ctx.route('https://www.googleapis.com/**', async (r) => {
    const req = r.request(), url = new URL(req.url()), method = req.method();
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS', 'access-control-expose-headers': 'content-length' };
    if (method === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (url.pathname === '/__fixture/token') { const t = 'tok-' + (++G.next); G.valid.add(t); return r.fulfill({ headers, json: { token: t } }); }
    const auth = (req.headers().authorization || '').replace('Bearer ', '');
    if (G.deny401 || !G.valid.has(auth)) return r.fulfill({ status: 401, headers, json: { error: { message: 'expired' } } });
    if (url.pathname === '/oauth2/v3/userinfo') return r.fulfill({ headers, json: { sub: G.subject, email: 'user' + G.subject + '@example.com', email_verified: true } });
    let m;
    if (method === 'GET' && url.pathname === '/drive/v3/files') {
      assert.equal(url.searchParams.get('spaces'), 'appDataFolder');
      return r.fulfill({ headers, json: { files: [...G.files.entries()].map(([id, f]) => ({ id, version: String(f.version) })) } });
    }
    if ((m = /^\/drive\/v3\/files\/([\w-]+)$/.exec(url.pathname)) && method === 'GET') {
      const f = G.files.get(m[1]);
      if (!f) return r.fulfill({ status: 404, headers, json: {} });
      if (url.searchParams.get('alt') === 'media') return r.fulfill({ headers, contentType: 'application/json', body: f.content });
      return r.fulfill({ headers, json: { id: m[1], version: String(f.version) } });
    }
    if ((m = /^\/upload\/drive\/v3\/files\/([\w-]+)$/.exec(url.pathname)) && method === 'PATCH') {
      const f = G.files.get(m[1]); f.content = req.postData(); f.version++;
      return r.fulfill({ headers, json: { id: m[1], version: String(f.version) } });
    }
    if (url.pathname === '/upload/drive/v3/files' && method === 'POST') {
      const boundary = req.headers()['content-type'].split('boundary=')[1];
      const parts = req.postData().split('--' + boundary);
      assert.deepEqual(JSON.parse(parts[1].split('\r\n\r\n')[1].trim()).parents, ['appDataFolder']);
      const id = 'f' + (++G.seq);
      G.files.set(id, { content: parts[2].split('\r\n\r\n')[1].trim(), version: 1 });
      return r.fulfill({ headers, json: { id, version: '1' } });
    }
    throw Error('unexpected ' + method + ' ' + url.pathname);
  });
}

async function main() {
  build();
  const server = await serve();
  const URL0 = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const iphone = Object.assign({}, devices['iPhone 13']);
  const errors = [];
  async function newPage(opts) {
    const ctx = await browser.newContext(Object.assign({}, iphone, { serviceWorkers: 'block' }, opts || {}));
    await wire(ctx);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    return { ctx, page };
  }
  const screen = (p) => p.getAttribute('#app', 'data-screen');
  const act = (p, name, extra) => p.locator('[data-act="' + name + '"]' + (extra || '')).first().click();
  async function answerOne(p) {
    await act(p, 'continue');
    await p.waitForSelector('#app[data-screen="quiz"]');
    const c = await p.evaluate(() => Engine.q(QuizView._session().cur.qid).correct);
    await p.click('.opt[data-i="' + c + '"]');
    const id = await p.evaluate(() => QuizView._session().cur.qid);
    await p.waitForTimeout(150);
    await act(p, 'qclose');
    await p.locator('#modal-root [data-mi="0"]').click();
    await p.waitForSelector('#app[data-screen="home"]');
    return id;
  }
  async function until(p, fn, ms, label) {
    try { await p.waitForFunction(fn, null, { timeout: ms || 8000 }); return true; } catch (e) { console.log('    (не дочекалися: ' + label + ')'); return false; }
  }
  async function untilNode(fn, ms) {
    const end = Date.now() + (ms || 8000);
    while (Date.now() < end) { if (fn()) return true; await new Promise((r) => setTimeout(r, 100)); }
    return false;
  }

  // ---------- 1. Екран входу і кнопка Google на «iPhone» ----------
  console.log('1. Екран «Увійти через Google» (iPhone 13, повільне завантаження Google)');
  let release; G.gisHold = new Promise((r) => { release = r; });
  const { ctx: ctx1, page: p } = await newPage();
  await p.goto(URL0, { waitUntil: 'domcontentloaded' });
  await act(p, 'welcomeDone');
  ok(await screen(p) === 'signin', 'після «Почати» — окремий екран входу');
  ok((await p.textContent('h1')).includes('Увійти через Google'), 'заголовок «Увійти через Google»');
  const btn = p.locator('#google-signin');
  ok(await btn.isVisible(), 'кнопка Google видима, поки бібліотека ще вантажиться');
  ok((await btn.textContent()).includes('Завантажуємо') && await btn.isDisabled(), 'поки вантажиться — пояснення на кнопці');
  release(); G.gisHold = null;
  ok(await until(p, () => !document.getElementById('google-signin').disabled, 5000, 'кнопка'), 'після завантаження кнопка активна');
  const box = await btn.boundingBox(), logo = await p.locator('#google-signin .g-logo').boundingBox();
  ok(box && box.height >= 44 && box.width > 200, 'кнопка має нормальний розмір (' + (box && Math.round(box.width) + '×' + Math.round(box.height)) + ')');
  ok(logo && logo.width === 20 && logo.height === 20, 'логотип Google 20×20');
  ok((await btn.textContent()).trim() === 'Увійти через Google', 'текст кнопки');
  await p.screenshot({ path: path.join(SHOTS, 'g1-signin-iphone.png') });
  await act(p, 'googleGuestChoice');
  ok(await screen(p) === 'home', '«Продовжити без входу» — на головний');

  // ---------- 2. Гість відповідає, потім входить і погоджується перенести ----------
  console.log('2. Гостьовий прогрес і вхід');
  const q1 = await answerOne(p);
  ok(await p.evaluate((id) => !!JSON.parse(localStorage.getItem('espanol-tests-progress-v1')).answers[id], q1), 'гостьова відповідь одразу в localStorage');
  await act(p, 'go', '[data-to="settings"]');
  await act(p, 'go', '[data-to="google"]');
  await act(p, 'googleIn');
  await p.getByText('Перенести гостьовий прогрес?').waitFor();
  await p.screenshot({ path: path.join(SHOTS, 'g2-transfer.png') });
  await p.getByRole('button', { name: 'Перенести', exact: true }).click();
  ok(await untilNode(() => driveHas(q1)), 'після згоди прогрес у профілі й на Google Drive');
  ok(await p.evaluate(() => Store.profileKey()) === 'espanol-tests-progress-v1-google-1001', 'відкрито Google-профіль');
  ok(await p.evaluate((id) => !!JSON.parse(localStorage.getItem('espanol-tests-progress-v1')).answers[id], q1), 'гостьовий прогрес не видалено');
  ok(await until(p, () => /Копію на Google Drive оновлено|актуальна/.test(document.body.textContent), 5000, 'статус'), 'статус: копію оновлено');
  await p.screenshot({ path: path.join(SHOTS, 'g3-profile.png') });

  // ---------- 3. Після перезавантаження профіль на місці; автокопія ----------
  console.log('3. Перезавантаження і автоматична копія');
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForSelector('#app[data-screen="home"]');
  ok(await p.evaluate(() => Store.profileKey()).then((k) => k.endsWith('google-1001')), 'після перезавантаження — той самий профіль');
  ok(await until(p, () => !document.getElementById('google-signin') && document.readyState === 'complete', 3000, 'ready'), 'гостьовий режим не ввімкнувся сам');
  const q2 = await answerOne(p);
  ok(await p.evaluate((id) => !!Store.get().answers[id] && !!JSON.parse(localStorage.getItem(Store.profileKey())).answers[id], q2), 'відповідь одразу на пристрої');
  ok(await untilNode(() => driveHas(q2), 9000), 'за кілька секунд відповідь у копії на Drive (без натискань)');

  // ---------- 4. Немає інтернету ----------
  console.log('4. Немає інтернету');
  await ctx1.setOffline(true);
  const q3 = await answerOne(p);
  ok(await until(p, () => /Немає інтернету/.test(document.querySelector('.home').textContent), 9000, 'банер'), 'банер «Немає інтернету» з поясненням');
  ok(await p.evaluate((id) => !!JSON.parse(localStorage.getItem(Store.profileKey())).answers[id], q3), 'відповідь збережена локально');
  await p.screenshot({ path: path.join(SHOTS, 'g4-offline.png') });
  await ctx1.setOffline(false);
  ok(await untilNode(() => driveHas(q3), 9000), 'інтернет з’явився — копія оновилася сама');
  ok(await until(p, () => !/Немає інтернету/.test(document.querySelector('.home').textContent), 5000, 'банер зник'), 'банер зник');

  // ---------- 5. Доступ до Google закінчився ----------
  console.log('5. Доступ закінчився');
  G.valid.clear();
  const q4 = await answerOne(p);
  ok(await until(p, () => /Доступ до Google закінчився/.test(document.querySelector('.home').textContent), 9000, 'банер auth'), 'банер «Доступ до Google закінчився»');
  ok(await p.evaluate((id) => !!JSON.parse(localStorage.getItem(Store.profileKey())).answers[id], q4), 'локальні відповіді збережено');
  await p.screenshot({ path: path.join(SHOTS, 'g5-expired.png') });
  await act(p, 'googleReauth');
  ok(await untilNode(() => driveHas(q4), 9000), '«Продовжити копіювання» — копію оновлено');
  ok(await p.evaluate(() => window.__gisReq.slice(-1)[0].prompt === '' && /user1001/.test(window.__gisReq.slice(-1)[0].login_hint)), 'повторний доступ без вибору акаунта (login_hint)');

  // ---------- 6. Інший пристрій: вхід і відновлення ----------
  console.log('6. Інший пристрій');
  const { ctx: ctx2, page: p2 } = await newPage();
  await p2.goto(URL0, { waitUntil: 'domcontentloaded' });
  await act(p2, 'welcomeDone');
  await p2.waitForSelector('#google-signin:not([disabled])');
  await act(p2, 'googleIn');
  await p2.waitForSelector('#app[data-screen="home"]', { timeout: 10000 });
  ok(await p2.evaluate((ids) => ids.every((id) => !!Store.get().answers[id]), [q1, q2, q3, q4]), 'прогрес з Drive відновлено автоматично');
  ok(!(await p2.getByText('Перенести гостьовий прогрес?').count()), 'без гостьового прогресу — нічого не питаємо');
  await ctx2.close();

  // ---------- 7. Наявний користувач: екран входу перед вправою ----------
  console.log('7. Екран входу перед вправами для наявного гостя');
  const { ctx: ctx3, page: p3 } = await newPage();
  await p3.goto(URL0, { waitUntil: 'domcontentloaded' });
  await p3.evaluate(() => { localStorage.setItem('espanol-tests-progress-v1', JSON.stringify({ meta: { welcomed: true, knownTopics: ['greetings', 'pronouns-ser'] }, answers: { 'greetings-001': { c: 1, w: 0, last: 1, t: Date.now() } } })); });
  await p3.reload({ waitUntil: 'domcontentloaded' });
  ok(await screen(p3) === 'home', 'головний екран');
  await act(p3, 'continue');
  ok(await screen(p3) === 'signin', '«Продовжити» спершу відкриває екран входу');
  ok((await p3.textContent('.signin')).includes('гостьовий прогрес (1'), 'пояснення, що гостьовий прогрес не зникне');
  await act(p3, 'googleGuestChoice');
  ok(await screen(p3) === 'quiz', 'після вибору одразу відкривається вправа');
  await act(p3, 'qclose');
  await p3.locator('#modal-root [data-mi="0"]').click();
  ok(await screen(p3) === 'home', 'з вправи «Назад» — на головний (екран входу не повторюється)');
  await act(p3, 'continue');
  ok(await screen(p3) === 'quiz', 'вдруге екран входу не показується');
  await ctx3.close();

  // ---------- 8. Google недоступний / вікно закрито / Drive не дозволено ----------
  console.log('8. Збої Google');
  G.gisBlocked = true;
  const { ctx: ctx4, page: p4 } = await newPage();
  await p4.goto(URL0, { waitUntil: 'domcontentloaded' });
  await act(p4, 'welcomeDone');
  ok(await until(p4, () => /Не вдалося завантажити вхід Google/.test(document.body.textContent), 5000, 'помилка'), 'заблокований Google — зрозуміле пояснення');
  ok(await p4.locator('#google-signin').isVisible(), 'кнопка лишається видимою');
  await p4.screenshot({ path: path.join(SHOTS, 'g6-blocked.png') });
  G.gisBlocked = false;
  await act(p4, 'googleRetry');
  ok(await until(p4, () => !document.getElementById('google-signin').disabled, 5000, 'retry'), '«Спробувати ще раз» — кнопка ожила');
  await p4.evaluate(() => { window.__gisMode = 'close'; });
  await act(p4, 'googleIn');
  ok(await until(p4, () => /Вікно Google закрито/.test(document.querySelector('.signin [role=status]').textContent), 3000, 'closed'), 'закрите вікно — пояснення');
  ok(!(await p4.locator('#google-signin').isDisabled()), 'після закриття вікна кнопку можна натиснути знову');
  await p4.evaluate(() => { window.__gisMode = ''; window.__noDrive = true; });
  G.subject = '2002';
  await act(p4, 'googleIn');
  await p4.waitForSelector('#app[data-screen="home"]', { timeout: 10000 });
  ok(await until(p4, () => /Копія на Google Drive вимкнена/.test(document.body.textContent), 3000, 'nodrive'), 'без дозволу Drive — профіль працює, банер пояснює');
  await ctx4.close();

  // ---------- 9. Оновлення сайту ----------
  // Примітка: з page.route Playwright вимикає HTTP-кеш, тож поведінку кешу Safari тут не відтворити;
  // перевіряємо роботу service worker, сповіщення про нову версію і перехід на неї.
  console.log('9. Оновлення сайту (service worker, сповіщення про нову версію)');
  const { ctx: ctx5, page: p5 } = await newPage({ serviceWorkers: 'allow' });
  await p5.goto(URL0, { waitUntil: 'domcontentloaded' });
  await p5.evaluate(() => navigator.serviceWorker.ready);
  await p5.reload({ waitUntil: 'domcontentloaded' });
  ok(await p5.evaluate(() => !!navigator.serviceWorker.controller), 'service worker керує сторінкою');
  const oldBuild = await p5.evaluate(() => APP_BUILD_ID);
  fs.writeFileSync(path.join(ROOT, 'src', 'app', 'version.js'), fs.readFileSync(path.join(ROOT, 'src', 'app', 'version.js'), 'utf8') + '\n/* test-update */\n');
  try { build(); } finally {
    fs.writeFileSync(path.join(ROOT, 'src', 'app', 'version.js'), fs.readFileSync(path.join(ROOT, 'src', 'app', 'version.js'), 'utf8').replace('\n/* test-update */\n', ''));
  }
  await p5.evaluate(() => { App._updater.check(); });
  ok(await until(p5, () => !document.getElementById('update-bar').hidden, 5000, 'bar'), 'відкрита сторінка помічає нову версію і пропонує «Оновити»');
  await p5.screenshot({ path: path.join(SHOTS, 'g7-update.png') });
  await p5.goto('about:blank');
  await p5.goto(URL0, { waitUntil: 'domcontentloaded' });   // звичайний перехід, а не примусове оновлення: HTTP-кеш дозволив би стару сторінку
  const newBuild = await p5.evaluate(() => APP_BUILD_ID);
  ok(newBuild !== oldBuild, 'після оновлення сайту відкривається нова версія');
  ok(await p5.evaluate(() => !!document.getElementById('google-signin') || document.querySelector('#app').dataset.screen === 'welcome'), 'нова версія працює');
  await ctx5.close();

  ok(errors.length === 0, 'немає помилок JavaScript' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await ctx1.close();
  await browser.close();
  server.close();
  fs.rmSync(OUT, { recursive: true, force: true });
  console.log(fails ? '\nПРОВАЛЕНО: ' + fails : '\nУсі перевірки Google-входу пройдено. Знімки: ' + SHOTS);
  process.exit(fails ? 1 : 0);
}

main().catch((e) => { console.error('ЗБІЙ:', e); process.exit(1); });
