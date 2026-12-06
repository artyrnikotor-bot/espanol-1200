/* Перевірка автоматичної копії на Google Drive (src/app/drive-sync.js) без браузера і без Google:
   два «пристрої» (окремі сховища) працюють з одним імітованим Google Drive.
   Запуск: node tools/test-sync.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
let fails = 0;
function ok(cond, msg) { if (cond) console.log('  ✓ ' + msg); else { fails++; console.log('  ✗ ' + msg); } }

// ---------- імітація Google Drive (appDataFolder) ----------
const drive = { files: new Map(), seq: 0, calls: [], beforeInfo: null, down: false, status: 0 };
function resp(status, body, headers) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300, status,
    headers: { get: (k) => (headers || {})[k.toLowerCase()] || null },
    json: async () => JSON.parse(text), text: async () => text
  };
}
async function fakeFetch(url, opts) {
  opts = opts || {};
  if (drive.down) throw new TypeError('Failed to fetch');
  const u = new URL(url), method = opts.method || 'GET';
  drive.calls.push(method + ' ' + u.pathname);
  if (drive.status) return resp(drive.status, { error: { message: 'x' } });
  const auth = opts.headers && opts.headers.Authorization;
  if (auth !== 'Bearer good') return resp(401, { error: { message: 'expired' } });
  let m;
  if (method === 'GET' && u.pathname === '/drive/v3/files') {
    if (u.searchParams.get('spaces') !== 'appDataFolder') throw Error('not appDataFolder');
    const files = [...drive.files.entries()].filter(([, f]) => !f.trashed)
      .sort((a, b) => b[1].mod - a[1].mod).map(([id, f]) => ({ id, version: String(f.version), modifiedTime: String(f.mod) }));
    return resp(200, { files });
  }
  if ((m = /^\/drive\/v3\/files\/([\w-]+)$/.exec(u.pathname)) && method === 'GET') {
    const f = drive.files.get(m[1]);
    if (!f) return resp(404, { error: { message: 'not found' } });
    if (u.searchParams.get('alt') === 'media') return resp(200, f.content, { 'content-length': String(Buffer.byteLength(f.content)) });
    if (drive.beforeInfo) { const h = drive.beforeInfo; if (h(m[1]) === 'once') drive.beforeInfo = null; }
    const g = drive.files.get(m[1]);
    return resp(200, { id: m[1], version: String(g.version), trashed: !!g.trashed });
  }
  if ((m = /^\/upload\/drive\/v3\/files\/([\w-]+)$/.exec(u.pathname)) && method === 'PATCH') {
    const f = drive.files.get(m[1]);
    f.content = opts.body; f.version++; f.mod = ++drive.seq;
    return resp(200, { id: m[1], version: String(f.version) });
  }
  if (u.pathname === '/upload/drive/v3/files' && method === 'POST') {
    const boundary = /boundary=(.+)$/.exec(opts.headers['Content-Type'])[1];
    const parts = opts.body.split('--' + boundary);
    const meta = JSON.parse(parts[1].split('\r\n\r\n')[1]);
    if (meta.parents[0] !== 'appDataFolder') throw Error('wrong parent');
    const id = 'file' + (++drive.seq);
    drive.files.set(id, { content: parts[2].split('\r\n\r\n')[1].replace(/\r\n$/, ''), version: 1, mod: drive.seq });
    return resp(200, { id, version: '1' });
  }
  throw Error('unexpected ' + method + ' ' + u.pathname);
}
function remote() {
  const f = [...drive.files.values()].sort((a, b) => b.mod - a.mod)[0];
  return f ? JSON.parse(f.content) : null;
}
function remoteAnswer(id) {
  const r = remote();
  if (!r) return null;
  const m = /^(.+)-(\d{3})$/.exec(id);
  const row = (r.data.a[m[1]] || []).find((x) => x[0] === +m[2]);
  return row ? { c: row[1], w: row[2], last: row[3] } : null;
}

// ---------- «пристрій»: окремий контекст з власним localStorage ----------
function device(name) {
  const mem = new Map();
  const ls = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k), _map: mem
  };
  const ctx = {
    console, setTimeout, clearTimeout, Blob, TextEncoder, TextDecoder, URLSearchParams, URL, AbortController, AbortSignal,
    localStorage: ls, navigator: { onLine: true }, fetch: fakeFetch,
    document: { addEventListener() {}, visibilityState: 'visible' }, addEventListener() {}
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ['src/app/util.js', 'src/app/storage.js', 'src/app/drive-sync.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8') + '\nthis.U = U; this.Store = typeof Store !== "undefined" ? Store : this.Store; if (typeof DriveSync !== "undefined") this.DriveSync = DriveSync;', ctx, { filename: f });
  }
  const d = { name, ctx, ls, token: 'good', lost: 0 };
  ctx.Store.useGoogleProfile('111');
  ctx.DriveSync.init({ getToken: () => d.token, onAuthLost: () => { d.lost++; d.token = ''; }, onChange() {} });
  ctx.DriveSync.enable(true, true);
  d.store = ctx.Store; d.sync = () => ctx.DriveSync.sync(); d.ds = ctx.DriveSync;
  d.answer = (id, right, t) => {
    const s = ctx.Store.get(), a = s.answers[id] || { c: 0, w: 0, last: 0, t: 0 };
    s.answers[id] = { c: a.c + (right ? 1 : 0), w: a.w + (right ? 0 : 1), last: right ? 1 : 0, t };
    ctx.Store.save();
  };
  d.saved = (id) => { const raw = JSON.parse(ls.getItem('espanol-tests-progress-v1-google-111')); return raw.answers[id]; };
  return d;
}

const T = Date.UTC(2026, 11, 1, 10, 0);
const MIN = 60e3;

async function main() {
  console.log('1. Перша копія і відновлення на іншому пристрої');
  const A = device('A'), B = device('B');
  A.answer('greetings-001', true, T);
  ok(A.saved('greetings-001').last === 1, 'відповідь одразу записана в localStorage пристрою');
  ok(A.ds.pending(), 'є зміни, яких немає на Диску');
  ok(await A.sync() === 'ok' && drive.files.size === 1, 'A створив копію в appDataFolder');
  ok(!A.ds.pending() && remoteAnswer('greetings-001').last === 1, 'копія містить відповідь, змін не лишилося');
  ok(await A.sync() === 'ok' && !drive.calls.slice(-2).some((c) => c.startsWith('PATCH')), 'без змін копія не перезаписується');

  B.answer('greetings-002', false, T + 1 * MIN);
  ok(await B.sync() === 'ok', 'B синхронізувався');
  ok(!!B.store.get().answers['greetings-001'] && !!B.store.get().answers['greetings-002'], 'B отримав прогрес A і зберіг свій');
  ok(!!remoteAnswer('greetings-001') && !!remoteAnswer('greetings-002'), 'на Диску об’єднаний прогрес обох пристроїв');
  ok(drive.files.size === 1, 'B не створив другу копію');

  console.log('2. Новіше не затирається старішим');
  A.answer('greetings-001', false, T + 10 * MIN);          // A: новіша неправильна відповідь
  B.answer('greetings-003', true, T + 11 * MIN);
  const bOld = B.store.get().answers['greetings-001'];
  ok(bOld.last === 1, 'у B стара (правильна) відповідь на greetings-001');
  await A.sync();
  ok(remoteAnswer('greetings-001').last === 0, 'A записав новішу відповідь');
  await B.sync();
  ok(B.store.get().answers['greetings-001'].last === 0, 'B взяв новішу відповідь з Диска');
  ok(remoteAnswer('greetings-001').last === 0 && !!remoteAnswer('greetings-003'), 'Диск не повернувся до старішої відповіді, нова відповідь B додана');

  console.log('3. Стара копія на Диску не перезаписує новіший прогрес');
  await A.sync();
  const f = [...drive.files.values()][0];
  const old = JSON.parse(f.content);
  old.data.a.greetings = old.data.a.greetings.map((r) => (r[0] === 1 ? [1, 1, 0, 1, r[4] - 30] : r)); // правильна, але на 30 хв старіша
  old.data.a.greetings = old.data.a.greetings.filter((r) => r[0] !== 3);
  f.content = JSON.stringify(old); f.version++; f.mod = ++drive.seq;
  await A.sync();
  ok(A.store.get().answers['greetings-001'].last === 0, 'A залишив новішу відповідь');
  ok(remoteAnswer('greetings-001').last === 0 && !!remoteAnswer('greetings-003'), 'Диск знову має новіший і повний прогрес');

  console.log('4. Немає інтернету');
  A.ctx.navigator.onLine = false;
  A.answer('pronouns-ser-001', true, T + 20 * MIN);
  ok(await A.sync() === 'offline', 'стан «немає інтернету»');
  ok(A.saved('pronouns-ser-001').last === 1 && A.ds.pending(), 'відповідь збережена на пристрої і чекає копіювання');
  A.ctx.navigator.onLine = true;
  drive.down = true;
  ok(await A.sync() === 'offline', 'збій мережі під час запиту теж означає «немає інтернету»');
  drive.down = false;
  ok(await A.sync() === 'ok' && !!remoteAnswer('pronouns-ser-001'), 'щойно є зв’язок — копія оновилася');

  console.log('5. Доступ до Google закінчився');
  A.token = '';
  A.answer('pronouns-ser-002', false, T + 21 * MIN);
  ok(await A.sync() === 'auth', 'без доступу — стан «auth», без запитів');
  ok(A.saved('pronouns-ser-002').w === 1 && A.ds.pending(), 'локальна відповідь на місці');
  A.token = 'expired';
  ok(await A.sync() === 'auth' && A.lost === 1, 'відповідь 401 — доступ скинуто, просимо увійти знову');
  ok(!!A.saved('pronouns-ser-002'), 'після 401 локальні відповіді не змінились');
  A.token = 'good';
  ok(await A.sync() === 'ok' && !!remoteAnswer('pronouns-ser-002'), 'після поновлення доступу копію оновлено');

  console.log('6. Інший пристрій змінив копію в момент запису');
  B.answer('greetings-004', true, T + 30 * MIN);
  A.answer('greetings-005', true, T + 31 * MIN);
  await B.sync();
  // Поки A об'єднує, B встигає записати ще одну відповідь.
  let injected = false;
  drive.beforeInfo = () => {
    if (injected) return 'once';
    injected = true;
    const g = [...drive.files.values()][0], doc = JSON.parse(g.content);
    doc.data.a.greetings.push([6, 1, 0, 1, Math.round((T + 32 * MIN - Date.UTC(2025, 0, 1)) / MIN)]);
    g.content = JSON.stringify(doc); g.version++; g.mod = ++drive.seq;
    return 'once';
  };
  const calls = drive.calls.length;
  await A.sync();
  ok(!!remoteAnswer('greetings-004') && !!remoteAnswer('greetings-005') && !!remoteAnswer('greetings-006'), 'нічого не загублено: відповіді обох пристроїв на Диску');
  ok(!!A.store.get().answers['greetings-006'], 'A підтягнув відповідь, записану під час синхронізації');
  ok(drive.calls.slice(calls).filter((c) => c.startsWith('GET /drive/v3/files/') ).length >= 3, 'A перечитав копію перед записом');

  console.log('7. Пошкоджена копія не перезаписується');
  const g = [...drive.files.values()][0], keep = g.content;
  g.content = '{"hello":1}'; g.version++; g.mod = ++drive.seq;
  A.answer('greetings-007', true, T + 40 * MIN);
  ok(await A.sync() === 'error' && /не є копією/.test(A.ds.detail()), 'стан «помилка» з поясненням');
  ok(g.content === '{"hello":1}' && !!A.saved('greetings-007'), 'файл на Диску не затерто, локальна відповідь збережена');
  g.content = keep; g.version++; g.mod = ++drive.seq;
  ok(await A.sync() === 'ok', 'після виправлення копії синхронізація відновилась');

  console.log('8. Помилка сервера');
  drive.status = 500;
  A.answer('greetings-008', true, T + 41 * MIN);
  ok(await A.sync() === 'error' && !!A.saved('greetings-008'), '500 — помилка, локальні дані цілі');
  drive.status = 403;
  ok(await A.sync() === 'error', '403 без причини доступу — помилка');
  drive.status = 0;
  ok(await A.sync() === 'ok', 'наступна спроба успішна');

  console.log('9. Дві копії (два пристрої створили одночасно)');
  const C = device('C');
  drive.files.set('dup', { content: JSON.stringify(Object.assign(JSON.parse(keep), {})), version: 1, mod: 0 });
  const dupDoc = JSON.parse(drive.files.get('dup').content);
  dupDoc.data.a.greetings = [[9, 1, 0, 1, dupDoc.data.a.greetings[0][4]]];
  drive.files.get('dup').content = JSON.stringify(dupDoc);
  ok(await C.sync() === 'ok', 'C синхронізувався');
  ok(!!C.store.get().answers['greetings-009'] && !!C.store.get().answers['greetings-008'], 'C об’єднав обидві копії');

  console.log('10. Скидання прогресу');
  A.store.resetAll();
  ok(await A.sync() === 'ok', 'після скидання синхронізація успішна');
  ok(Object.keys(A.store.get().answers).length === 0, 'стара копія з Диска не повернула скинуті відповіді');
  ok(!remoteAnswer('greetings-001'), 'на Диску теж порожньо');

  console.log('11. Профіль змінився під час синхронізації');
  const D = device('D');
  D.answer('greetings-010', true, Date.now());
  const p = D.sync();
  D.store.useGoogleProfile('222');
  await p;
  ok(!D.ls.getItem('espanol-tests-progress-v1-google-222-drive'), 'дані іншого профілю не змішано');

  console.log(fails ? '\nПРОВАЛЕНО: ' + fails : '\nУсі перевірки синхронізації пройдено.');
  process.exit(fails ? 1 : 0);
}

main().catch((e) => { console.error('ЗБІЙ:', e); process.exit(1); });
