/* Перевірка модуля збереження: код прогресу (експорт → імпорт), контрольна сума,
   запасне розпакування gzip, об'єднання, робота без localStorage.
   Запуск: node tools/test-storage.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
let fails = 0;
function ok(cond, msg) { if (cond) console.log('  ✓ ' + msg); else { fails++; console.log('  ✗ ' + msg); } }

function fakeStorage(broken) {
  const m = new Map();
  return {
    getItem: (k) => { if (broken) throw new Error('denied'); return m.has(k) ? m.get(k) : null; },
    setItem: (k, v) => { if (broken) throw new Error('denied'); m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    _map: m
  };
}

function freshStore(ls) {
  global.window = global;
  global.localStorage = ls;
  for (const f of ['src/app/util.js', 'src/app/storage.js']) {
    vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f });
  }
  return global.Store;
}

async function expectErr(p, code) {
  try { await p; return false; } catch (e) { return e && e.code === code; }
}

async function main() {
  console.log('1. Завантаження і збереження');
  let ls = fakeStorage(false);
  let Store = freshStore(ls);
  let s = Store.load();
  ok(Store.isPersistent(), 'localStorage доступний');
  ok(s.version === 1 && s.settings.delay === 0 && s.settings.goal === 50 && s.lvl.theta === null, 'стан за замовчуванням');
  const now = Date.now();
  s.answers['greetings-001'] = { c: 2, w: 1, last: 1, t: now - 3600e3 };
  s.answers['greetings-002'] = { c: 0, w: 1, last: 0, t: now - 7200e3 };
  s.answers['pronouns-ser-030'] = { c: 1, w: 0, last: 1, t: now };
  s.answers['odd_id'] = { c: 1, w: 0, last: 1, t: now };
  s.favorites = ['greetings-002', 'pronouns-ser-030'];
  s.theoryRead = ['greetings'];
  s.days = ['2026-12-01', '2026-12-02', '2026-12-06'];
  s.exams = [{ t: now - 86400e3, mistakes: 3, passed: false, seconds: 95, n: 7 }, { t: now, mistakes: 1, passed: true, seconds: 400, n: 20 }];
  s.settings.delay = 600;
  s.settings.theme = 'dark';
  Store.save();
  ok(JSON.parse(ls.getItem(Store.KEY)).answers['greetings-001'].c === 2, 'зберігається в localStorage');
  Store = freshStore(ls);
  s = Store.load();
  ok(s.answers['greetings-002'].last === 0 && s.favorites.length === 2, 'після «перезавантаження» дані на місці');

  console.log('2. Код прогресу');
  const code = await Store.exportCode(s);
  ok(/^ESP1Z:[A-Za-z0-9_-]+\.[0-9a-f]{8}$/.test(code), 'стиснений код ESP1Z (' + code.length + ' символів)');
  const p = await Store.parseBackup('Мій код:\n' + code.slice(0, 40) + '\n' + code.slice(40) + '\n');
  const r = p.state;
  ok(Object.keys(r.answers).length === 4, 'усі 4 відповіді (і нестандартний id)');
  ok(Math.abs(r.answers['greetings-001'].t - s.answers['greetings-001'].t) <= 60000, 'час відповіді з точністю до хвилини');
  ok(r.answers['greetings-002'].last === 0 && r.answers['greetings-001'].c === 2 && r.answers['greetings-001'].w === 1, 'лічильники і остання відповідь');
  ok(r.favorites.join() === s.favorites.join() && r.theoryRead.join() === 'greetings', 'обране і теорія');
  ok(r.days.join() === s.days.join(), 'дні занять');
  ok(r.exams.length === 2 && r.exams[1].passed === true && r.exams[0].n === 7, 'історія іспитів');
  ok(p.hasSettings && r.settings.delay === 600 && r.settings.theme === 'dark', 'налаштування');
  ok(p.summary.answers === 4 && p.summary.exams === 2, 'підсумок для екрана імпорту');
  const bad = code.slice(0, 20) + (code[20] === 'A' ? 'B' : 'A') + code.slice(21);
  ok(await expectErr(Store.parseBackup(bad), 'checksum'), 'зіпсований символ → помилка контрольної суми');
  ok(await expectErr(Store.parseBackup(code.slice(0, code.length - 30)), 'checksum'), 'обрізаний код → помилка');
  ok(await expectErr(Store.parseBackup('привіт'), 'format'), 'не код → помилка формату');

  console.log('3. Файл бекапу і код без стиснення');
  const file = Store.exportFile(s);
  const pf = await Store.parseBackup(file);
  ok(Object.keys(pf.state.answers).length === 4 && pf.exportedAt > 0, 'файл JSON читається');
  const CS = global.CompressionStream;
  global.CompressionStream = undefined;
  const plain = await Store.exportCode(s);
  global.CompressionStream = CS;
  ok(/^ESP1:/.test(plain), 'без CompressionStream — код ESP1');
  ok(Object.keys((await Store.parseBackup(plain)).state.answers).length === 4, 'код ESP1 читається');

  console.log('4. Запасне розпакування gzip');
  const samples = [
    Buffer.from(JSON.stringify(Store._buildPayload(s))),
    Buffer.from('a'.repeat(5000) + 'Español · Тести ¿¡ñ'.repeat(200)),
    Buffer.from(Array.from({ length: 4000 }, (_, i) => String.fromCharCode(32 + (i * 7919) % 90)).join('')),
    Buffer.alloc(0)
  ];
  let allOk = true;
  for (const b of samples) {
    for (const level of [0, 1, 6, 9]) {
      const gz = zlib.gzipSync(b, { level });
      const out = Buffer.from(Store._gunzipJS(new Uint8Array(gz)));
      if (!out.equals(b)) { allOk = false; console.log('    розбіжність: розмір ' + b.length + ', рівень ' + level); }
    }
  }
  ok(allOk, 'gunzipJS збігається з zlib (16 варіантів, усі типи блоків)');

  console.log('5. Імпорт: об’єднати і замінити');
  Store = freshStore(fakeStorage(false));
  s = Store.load();
  s.answers['greetings-001'] = { c: 5, w: 0, last: 0, t: now + 600e3 };   // новіша відповідь на цьому пристрої
  s.answers['greetings-010'] = { c: 1, w: 0, last: 1, t: now };
  s.favorites = ['greetings-010'];
  s.settings.delay = 1500;
  Store.applyImport(p, 'merge');
  s = Store.get();
  ok(s.answers['greetings-001'].last === 0 && s.answers['greetings-001'].c === 5 && s.answers['greetings-001'].w === 1, 'об’єднання: новіша відповідь і максимальні лічильники');
  ok(!!s.answers['greetings-010'] && !!s.answers['pronouns-ser-030'], 'об’єднання нічого не губить');
  ok(s.favorites.length === 3 && s.exams.length === 2, 'обране і іспити об’єднано');
  Store.applyImport(p, 'merge');
  ok(Store.get().exams.length === 2, 'повторне об’єднання не дублює іспити');
  Store.applyImport(p, 'replace');
  s = Store.get();
  ok(Object.keys(s.answers).length === 4 && !s.answers['greetings-010'], 'заміна: лише дані з бекапу');
  ok(s.meta.welcomed === true && s.resume === null, 'заміна не показує вітання і скидає незавершений тест');

  console.log('6. Без localStorage і з пошкодженими даними');
  Store = freshStore(fakeStorage(true));
  s = Store.load();
  ok(!Store.isPersistent() && s.version === 1, 'без доступу до сховища — працює в пам’яті');
  ok(Store.save() === false, 'save() не падає');
  ls = fakeStorage(false);
  ls.setItem('espanol-tests-progress-v1', '{зламано');
  Store = freshStore(ls);
  s = Store.load();
  ok(s.version === 1 && [...ls._map.keys()].some((k) => k.indexOf('-damaged-') > 0), 'пошкоджений JSON відкладено в копію, старт з нуля');
  const weird = Store._sanitize({ answers: { 'x-001': { c: -5, w: 'a', last: 7, t: 'z' } }, settings: { delay: 777, theme: 'pink' }, exams: 'nope' });
  ok(weird.settings.delay === 0 && weird.settings.theme === 'system' && Array.isArray(weird.exams), 'перевірка даних при завантаженні');

  console.log('7. Google-профіль, гостьовий прогрес, відбиток стану');
  ls = fakeStorage(false);
  Store = freshStore(ls);
  s = Store.load();
  s.answers['greetings-001'] = { c: 1, w: 0, last: 1, t: now };
  Store.save();
  let calls = 0;
  Store.onSaved(() => calls++);
  Store.useGoogleProfile('123');
  ok(Object.keys(Store.get().answers).length === 0 && Store.profileKey() === 'espanol-tests-progress-v1-google-123', 'профіль Google має окреме сховище');
  ok(Object.keys(Store.peekGuest().answers).length === 1, 'гостьовий прогрес читається без перемикання');
  Store.get().answers['greetings-002'] = { c: 1, w: 0, last: 1, t: now };
  ok(Store.save() === true && calls === 1, 'кожне збереження одразу пишеться і сповіщає синхронізацію');
  ok(JSON.parse(ls.getItem('espanol-tests-progress-v1')).answers['greetings-002'] === undefined, 'гостьовий прогрес не змінено');
  Store.applyImport({ state: Store.peekGuest(), exportedAt: now }, 'merge');
  ok(Object.keys(Store.get().answers).length === 2 && !!ls.getItem('espanol-tests-progress-v1'), 'перенесення: копія в профіль, гостьовий лишився');
  const a1 = Store._sanitize({ answers: { 'b-001': { c: 1, w: 0, last: 1, t: now }, 'a-002': { c: 1, w: 1, last: 0, t: now } }, favorites: ['x', 'y'] });
  const a2 = Store._sanitize({ answers: { 'a-002': { c: 1, w: 1, last: 0, t: now + 500 }, 'b-001': { c: 1, w: 0, last: 1, t: now } }, favorites: ['y', 'x'] });
  ok(Store.fingerprint(a1) === Store.fingerprint(a2), 'відбиток не залежить від порядку і мілісекунд');
  a2.answers['a-002'].last = 1; a2.answers['a-002'].c = 2;
  ok(Store.fingerprint(a1) !== Store.fingerprint(a2), 'відбиток змінюється з відповіддю');
  ok(Store.fingerprint(Store._unpack(Store._buildPayload(a1)).state) === Store.fingerprint(a1), 'відбиток копії = відбиток стану');

  console.log('8. Скидання і старі копії');
  const before = Store._sanitize({ answers: { 'greetings-001': { c: 3, w: 0, last: 1, t: now - 60e3 } }, favorites: ['greetings-001'] });
  Store.resetAll();
  const resetAt = Store.get().meta.resetAt;
  ok(resetAt > 0, 'скидання запам’ятовує час');
  Store.applyImport({ state: before, exportedAt: now - 30e3 }, 'merge');
  ok(Object.keys(Store.get().answers).length === 0 && Store.get().favorites.length === 0, 'старіша копія не повертає скинуте');
  const after = Store._sanitize({ answers: { 'greetings-002': { c: 1, w: 0, last: 1, t: resetAt + 60e3 } } });
  Store.applyImport({ state: after, exportedAt: resetAt + 60e3 }, 'merge');
  ok(!!Store.get().answers['greetings-002'], 'новіші відповіді після скидання об’єднуються');
  ok(Store._sanitize(JSON.parse(JSON.stringify(Store.get()))).meta.resetAt === resetAt, 'час скидання зберігається');

  console.log('9. Рівень, повторення, історії й бали — у копії та при об’єднанні');
  const T0 = Date.UTC(2026, 11, 1, 10, 0);
  const rich = Store._sanitize({
    answers: { 'greetings-001': { c: 1, w: 0, last: 1, t: T0 } },
    lvl: { theta: 0.73, n: 25, placed: T0, t: T0 + 60e3, hist: [['2026-12-01', 73]] },
    srs: { 'w:casa@m': { r: 3, i: 6, e: 240, d: 20429, l: 1, t: T0 }, 'c:ser.pres.0@i': { r: 1, i: 1, e: 210, d: 20424, l: 0, t: T0 } },
    story: { arrival: { s: 2, t: T0 } },
    xp: { '2026-12-01': 120, '2026-12-02': 35 }
  });
  ok(rich.lvl.theta === 0.73 && Object.keys(rich.srs).length === 2 && rich.story.arrival.s === 2 && rich.xp['2026-12-01'] === 120, 'нові поля проходять перевірку');
  const back = Store._unpack(Store._buildPayload(rich)).state;
  ok(Math.abs(back.lvl.theta - 0.73) < 1e-9 && back.lvl.n === 25 && back.lvl.placed > 0, 'рівень зберігається в копії');
  ok(back.srs['w:casa@m'] && back.srs['w:casa@m'].i === 6 && back.srs['w:casa@m'].e === 240 && back.srs['w:casa@m'].d === 20429 && back.srs['c:ser.pres.0@i'].l === 0, 'інтервальне повторення зберігається в копії');
  ok(back.story.arrival && back.story.arrival.s === 2, 'зірки історій зберігаються в копії');
  ok(back.xp['2026-12-01'] === 120 && back.xp['2026-12-02'] === 35, 'бали за дні зберігаються в копії');
  ok(Store.fingerprint(back) === Store.fingerprint(rich), 'відбиток копії з новими полями = відбиток стану');
  const fpA = Store.fingerprint(back);
  back.srs['w:casa@m'].i = 7;
  const fpB = Store.fingerprint(back);
  back.story.arrival.s = 3;
  ok(fpA !== fpB && fpB !== Store.fingerprint(back), 'зміна повторення чи історії змінює відбиток — копія на Drive оновиться');
  const other = Store._sanitize({
    lvl: { theta: 1.2, n: 30, placed: 0, t: T0 + 120e3, hist: [['2026-12-02', 120]] },
    srs: { 'w:casa@m': { r: 4, i: 15, e: 250, d: 20442, l: 2, t: T0 + 3600e3 }, 'w:perro@e': { r: 1, i: 1, e: 250, d: 20425, l: 0, t: T0 } },
    story: { arrival: { s: 1, t: T0 + 3600e3 }, coffee: { s: 3, t: T0 } },
    xp: { '2026-12-01': 80, '2026-12-03': 50 }
  });
  const m = Store._sanitize(Store._merge(rich, other, T0 + 3600e3));
  ok(Math.abs(m.lvl.theta - 1.2) < 1e-9 && m.lvl.n === 30, 'рівень: перемагає новіша оцінка');
  ok(m.srs['w:casa@m'].i === 15 && !!m.srs['w:perro@e'] && !!m.srs['c:ser.pres.0@i'], 'повторення: новіший запис слова, решта додається');
  ok(m.story.arrival.s === 2 && m.story.coffee.s === 3, 'історії: зірки не зменшуються');
  ok(m.xp['2026-12-01'] === 120 && m.xp['2026-12-02'] === 35 && m.xp['2026-12-03'] === 50, 'бали: за кожен день — більше значення');

  console.log(fails ? '\nПРОВАЛЕНО: ' + fails : '\nУсі перевірки сховища пройдено.');
  process.exit(fails ? 1 : 0);
}

main().catch((e) => { console.error('ЗБІЙ:', e); process.exit(1); });
