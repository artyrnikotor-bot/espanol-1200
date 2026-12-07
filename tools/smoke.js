/* Димовий тест зібраного додатка в Chromium (Playwright), екран 390×844 — новий інтерфейс у стилі iOS.
   Збірка без Client ID: вхід через Google не вимагається, тож перевіряємо навчальну частину.
   Анімації вимкнено системним «Зменшенням руху» (швидше й стабільніше); окремий розділ вмикає їх
   і перевіряє інтро та переходи.
   Запуск: node tools/smoke.js   (знімки — у теку $SHOTS або /tmp/espanol-shots) */
'use strict';
const path = require('path');
const os = require('os');
const fs = require('fs');
const { chromium } = require('playwright');

const URL = 'file://' + path.resolve(__dirname, '..', 'dist', 'index.html');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'espanol-shots');
fs.mkdirSync(SHOTS, { recursive: true });

let fails = 0;
function ok(cond, msg) {
  if (cond) console.log('  ✓ ' + msg);
  else { fails++; console.log('  ✗ ' + msg); }
}

async function main() {
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /Дублікат дії|duplicate/i.test(m.text()))) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  const screen = () => page.evaluate(() => (Router.cur() || {}).name);
  const shot = (name, full) => page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !!full });
  const wait = (ms) => page.waitForTimeout(ms);
  // Клік лише в межах поточного екрана, панелі розділів або діалогу.
  async function act(name, extra) {
    const sel = '[data-act="' + name + '"]' + (extra || '');
    await page.locator('#app .page:last-child ' + sel + ', #tabbar ' + sel + ', .alert-back:not(.out) ' + sel).first().click({ timeout: 5000 });
    await wait(120);
  }
  const dialogBtn = async (label) => { await page.locator('.alert-back:not(.out) [data-mi]', { hasText: label }).first().click(); await wait(150); };
  const store = () => page.evaluate(() => JSON.parse(JSON.stringify(Store.get())));
  const session = () => page.evaluate(() => {
    const S = QuizView._session();
    if (!S || !S.cur) return null;
    const it = S.cur.it;
    return { mode: S.mode, key: S.cur.key, kind: it.kind, correct: it.correct, n: it.opts ? it.opts.length : 0, accept: it.accept || null, answered: S.cur.answered, done: S.done, i: S.i, len: S.ids.length };
  });
  const sub = () => page.textContent('#q-nav .nav-t small').catch(() => '');
  const noOverflow = async (label) => {
    const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(w <= 0, 'без горизонтальної прокрутки: ' + label + (w > 0 ? ' (+' + w + 'px)' : ''));
  };
  // Відповісти на поточне завдання будь-якого типу.
  async function answer(right) {
    const it = await session();
    if (!it || it.answered) return it;
    if (it.kind === 'mcq') await page.click('.opt[data-i="' + (right ? it.correct : (it.correct + 1) % it.n) + '"]');
    else if (it.kind === 'input') { await page.fill('#q-field', right ? it.accept[0] : 'zzzz'); await page.click('#q-check'); }
    else if (await page.locator('[data-act="qself"]').count()) await page.click('[data-act="qself"][data-v="' + (right ? 'ok' : 'no') + '"]');
    else await page.evaluate((r) => QuizView.actions.qself({ getAttribute: () => (r ? 'ok' : 'no') }), right);   // мікрофон у тесті недоступний
    await wait(80);
    return it;
  }
  // Пройти заняття до кінця: кожна n-та відповідь — неправильна.
  async function finishSession(wrongEvery) {
    for (let k = 0; k < 80; k++) {
      const it = await session();
      if (!it) break;
      await answer(!(wrongEvery && k % wrongEvery === 0));
      if (await page.locator('#q-next').count()) await act('next');
      if ((await screen()) !== 'quiz') break;
    }
  }

  // ---------- 1. Перший запуск ----------
  console.log('1. Перший запуск');
  await page.goto(URL);
  await page.waitForFunction(() => window.Router && Router.cur() && !document.getElementById('splash') && !document.getElementById('intro'));
  ok(await screen() === 'onboard', 'перший екран — «звідки почнемо»');
  ok(await page.evaluate(() => document.getElementById('tabbar').hidden), 'на першому екрані немає панелі розділів');
  await shot('01-onboard');
  await act('onbZero');
  ok(await screen() === 'home', '«Я починаю з нуля» → головний екран');
  let s = await store();
  ok(s.lvl.theta !== null && s.lvl.theta < -1.6 && !s.lvl.placed, 'рівень A0, тест рівня ще не проходили');
  ok((await page.textContent('.hero-big')).trim() === 'A0', 'на головному — рівень A0');
  ok(await page.$$eval('#tabbar .tab', (e) => e.length) === 5, 'панель із 5 розділів');
  await noOverflow('головний');
  await shot('02-home');

  // ---------- 2. Тема: правильна й неправильна відповідь, пояснення ----------
  console.log('2. Тренування теми');
  await page.evaluate(() => Router.go('topic', { id: 'greetings' }));
  await wait(150);
  ok(await screen() === 'topic', 'відкрито картку теми');
  await act('startTopic');
  ok(await screen() === 'quiz', 'відкрито тест');
  ok(await page.evaluate(() => document.getElementById('tabbar').hidden), 'у завданні панель розділів схована (модальний екран)');
  ok((await sub()).indexOf('1 з 30') >= 0, 'лічильник «1 з 30»');
  await noOverflow('питання');
  await shot('03-question');
  await answer(true);
  ok(await page.$$eval('.opt.ok', (e) => e.length) === 1 && await page.$$eval('.opt.bad', (e) => e.length) === 0, 'правильна: одна зелена картка, без червоних');
  ok(await page.$('#q-fb .fb-ok') !== null, 'похвала й коротке пояснення');
  await act('next');
  ok((await sub()).indexOf('2 з 30') >= 0, '«Далі» → питання 2');
  await answer(false);
  ok(await page.$$eval('.opt.bad', (e) => e.length) === 1 && await page.$$eval('.opt.ok', (e) => e.length) === 1, 'неправильна: червона + зелена');
  ok(await page.$('#q-fb .fb-bad') !== null, 'розбір помилки');
  const fbText = await page.textContent('#q-fb');
  ok(/Чому не|Правильно/i.test(fbText), 'пояснення: чому не мій варіант і чому правильний');
  ok(await page.isVisible('#q-next'), 'кнопка «Далі»');
  await shot('04-wrong', true);
  const restI = await page.$eval('.opt.rest', (e) => e.getAttribute('data-i')).catch(() => null);
  if (restI !== null) {
    await page.click('.opt[data-i="' + restI + '"]');
    ok(await page.evaluate(() => { const d = document.querySelector('#q-fb details.fb-more'); return !d || d.open; }), 'торкання іншого варіанта розгортає його пояснення');
  }
  ok(await page.$$eval('.opt.bad', (e) => e.length) === 1, 'відповідь не змінилася');
  await act('qfav');
  ok((await store()).favorites.length === 1, 'питання додано в обране');

  // ---------- 3. Урок із завдання і назад ----------
  console.log('3. Урок із завдання');
  if (await page.locator('#q-fb [data-act="qtheory"]').count()) await act('qtheory');
  else await page.evaluate(() => QuizView.actions.qtheory());
  await wait(400);
  ok(await screen() === 'lesson', 'відкрито урок');
  ok(await page.evaluate(() => document.getElementById('tabbar').hidden), 'урок поверх завдання — без панелі розділів');
  ok(await page.isVisible('text=Повернутися до завдання'), 'кнопка «Повернутися до завдання»');
  await act('back');
  await wait(200);
  ok(await screen() === 'quiz', 'повернулися до завдання');
  ok(await page.$$eval('.opt.bad', (e) => e.length) === 1, 'стан завдання збережено');
  await act('next');
  ok((await sub()).indexOf('3 з 30') >= 0, '«Далі» → питання 3');

  // ---------- 4. Перезавантаження: прогрес і «Продовжити» ----------
  console.log('4. Перезавантаження');
  await page.reload();
  await page.waitForFunction(() => window.Router && Router.cur() && !document.getElementById('intro'));
  ok(await screen() === 'home', 'після перезавантаження — головний');
  s = await store();
  ok(Object.keys(s.answers).length === 2, 'збережено 2 відповіді');
  ok(s.favorites.length === 1, 'обране збережено');
  ok(Object.keys(s.xp).length === 1 && Object.values(s.xp)[0] > 0, 'бали за день записано');
  await act('continue');
  ok(await screen() === 'quiz' && (await sub()).indexOf('3 з 30') >= 0, '«Продовжити» → те саме місце (питання 3)');
  await page.goBack();
  await wait(250);
  ok(await screen() === 'home' && !(await page.locator('.alert-back:not(.out)').count()), 'системне «Назад» без нових відповідей — просто вихід, без запитань');
  await act('continue');
  ok(await screen() === 'quiz' && (await sub()).indexOf('3 з 30') >= 0, 'місце в темі збережено');
  await answer(true);
  await page.goBack();
  await wait(250);
  ok(await page.$('.alert-back:not(.out) .alert') !== null, 'системне «Назад» у занятті питає підтвердження');
  await dialogBtn('Залишитися');
  ok(await screen() === 'quiz', '«Залишитися» — заняття триває');
  await act('qclose');
  await dialogBtn('Вийти');
  await wait(200);
  ok(await screen() !== 'quiz', '«Закрити» → «Вийти» — заняття закрито');

  // ---------- 5. Розумне тренування і підсумок ----------
  console.log('5. Розумне тренування');
  await page.evaluate(() => Router.tab('home'));
  await wait(150);
  await page.evaluate(() => QuizView.startSmart());
  await wait(150);
  ok(await screen() === 'quiz' && (await session()).mode === 'smart', 'розумне тренування запущено');
  await finishSession(3);
  ok(await screen() === 'summary', 'після заняття — підсумок');
  ok(await page.$('.big-ring') !== null || await page.$('.ring') !== null, 'кільце з відсотком правильних');
  ok(await page.$$eval('.review', (e) => e.length) > 0, 'список помилок «запам’ятайте правильно»');
  await shot('05-summary', true);
  await act('fixWrong');
  ok(await screen() === 'quiz' && (await session()).mode === 'weak', '«Попрацювати над помилками» — нове заняття з помилок');
  await finishSession(0);
  ok(await screen() === 'summary', 'робота над помилками завершена');
  await act('done');

  // ---------- 6. Слова: картки, тест, письмо ----------
  console.log('6. Слова');
  await act('tab', '[data-tab="train"]');
  ok(await screen() === 'train', 'розділ «Тренування»');
  await shot('06-train');
  await act('go', '[data-to="vocab"]');
  ok(await screen() === 'vocab', 'екран слів');
  await noOverflow('слова');
  await act('vocabCat', '[data-id="basics"]').catch(() => act('vocabCat'));
  ok(await screen() === 'cards', 'картки');
  await act('cardFlip');
  ok(await page.$('.fc.flip, .fc.flipped, .fc.back') !== null || await page.evaluate(() => /flip/.test(document.querySelector('.fc').className)), 'картка перевертається');
  await shot('07-card-back');
  for (let k = 0; k < 30 && (await screen()) === 'cards'; k++) await act(k % 4 === 0 ? 'cardNo' : 'cardYes');
  ok(await screen() === 'summary', 'після колоди — підсумок');
  s = await store();
  ok(Object.keys(s.srs).some((k) => /^w:/.test(k)), 'картки записані в інтервальне повторення');
  await act('done');
  ok(await screen() === 'vocab', 'назад до слів');
  await act('vocabMode', '[data-v="write"]');
  ok(await page.getAttribute('[data-act="vocabMode"][data-v="write"]', 'aria-pressed') === 'true', 'обрано режим «Письмо»');
  await act('vocabCat');
  ok(await screen() === 'quiz' && (await session()).kind === 'input', 'письмо: поле для відповіді');
  const w1 = await session();
  await page.fill('#q-field', w1.accept[0].replace(/^(el|la|los|las) /, ''));
  await page.click('#q-check');
  const w1fb = await page.textContent('#q-fb');
  ok(/Майже|артикл/i.test(w1fb) || !/^(el|la|los|las) /.test(w1.accept[0]), 'слово без артикля — «майже» з поясненням про артикль');
  await act('next');
  await page.click('[data-act="qkey"][data-k="ñ"]');
  ok((await page.inputValue('#q-field')).indexOf('ñ') >= 0, 'кнопка «ñ» вставляє літеру');
  await act('qclose');
  if (await page.locator('.alert-back:not(.out)').count()) await dialogBtn('Вийти');

  // ---------- 7. Дієслова ----------
  console.log('7. Дієслова');
  await page.evaluate(() => Router.tab('train'));
  await wait(150);
  await act('go', '[data-to="conj"]');
  ok(await screen() === 'conj', 'налаштування тренажера дієслів');
  await act('conjGo');
  ok(await screen() === 'quiz' && (await session()).mode === 'conj', 'тренажер запущено');
  await answer(false);
  const cfb = await page.textContent('#q-fb');
  ok(/yo|tú|nosotros/.test(cfb), 'після помилки — таблиця форм');
  await shot('08-conj-wrong', true);
  await act('next');
  await finishSession(0);
  ok(await screen() === 'summary', 'підсумок тренажера');
  await act('done');
  await act('go', '[data-to="verbs"]');
  ok(await screen() === 'verbs', 'довідник дієслів');
  await page.locator('#app .page:last-child [data-act="verb"][data-v="ser"]').click();
  await wait(150);
  ok(await screen() === 'verb', 'сторінка дієслова');
  const vtext = await page.textContent('#app .page:last-child');
  ok(/soy/.test(vtext) && /fui/.test(vtext) && /неправильн/i.test(vtext), 'ser: усі часи, позначено «неправильні форми»');
  ok(!/зміна правопису/i.test(vtext.split('Pretérito')[0]), 'ser у presente не названо «зміною правопису»');
  await shot('09-verb');

  // ---------- 8. Аудіювання, диктант, вимова ----------
  console.log('8. Слух і вимова');
  for (const m of ['listen', 'dict', 'speak']) {
    await page.evaluate(() => Router.tab('train'));
    await wait(150);
    await act(m);
    ok(await screen() === 'quiz' && (await session()).mode === m, 'режим ' + m);
    await finishSession(2);
    ok(await screen() === 'summary', m + ': підсумок');
    await act('done');
  }

  // ---------- 9. «Нове життя в Іспанії» ----------
  console.log('9. Історія');
  await act('tab', '[data-tab="story"]');
  ok(await screen() === 'story', 'розділ «Історії»');
  await shot('10-story');
  await act('scene');
  ok(await screen() === 'scene', 'сцена відкрита');
  for (let k = 0; k < 60; k++) {
    if (await page.locator('#sc-end .btn').count()) break;
    const ch = page.locator('#choices [data-act="sceneChoose"]:not([disabled])');
    if (await ch.count()) { await ch.first().click(); await wait(250); } else await wait(250);
  }
  ok(await page.locator('#sc-end .pass').count() === 1, 'наприкінці — документ у папку');
  s = await store();
  ok(Object.values(s.story).some((r) => r.s >= 1), 'зірки сцени збережено');
  await shot('11-scene-end', true);
  await act('done');
  await act('go', '[data-to="wallet"]').catch(() => page.evaluate(() => Router.go('wallet')));
  await wait(150);
  ok(await screen() === 'wallet', 'папка документів');
  await page.locator('.pass[data-act="passOpen"]').first().click({ position: { x: 60, y: 24 } });
  ok(await page.$('.pass.open') !== null, 'документ розгортається');
  await shot('12-wallet');

  // ---------- 10. Тест рівня ----------
  console.log('10. Тест рівня');
  await act('tab', '[data-tab="progress"]');
  await act('placement');
  if (await page.locator('.alert-back:not(.out)').count()) await dialogBtn('Почати тест');
  ok(await screen() === 'quiz' && (await session()).mode === 'placement', 'адаптивний тест запущено');
  await finishSession(2);
  ok(await screen() === 'level', 'екран рівня');
  s = await store();
  ok(s.lvl.placed > 0 && typeof s.lvl.theta === 'number', 'рівень записано');
  await shot('13-level', true);
  await act('levelDone');
  ok(await screen() === 'progress', 'назад до прогресу');
  ok(await page.isVisible('text=Пройти тест рівня ще раз'), 'тепер — «Пройти тест рівня ще раз»');
  await noOverflow('прогрес');
  await shot('14-progress', true);

  // ---------- 11. Іспит ----------
  console.log('11. Іспит');
  await page.evaluate(() => { Store.get().settings.timer = false; Store.save(); });
  await page.evaluate(() => QuizView.startExam());
  await wait(150);
  ok(await screen() === 'quiz' && await page.$$eval('.strip i', (e) => e.length) === 20, 'іспит: смужка з 20 клітинок');
  for (let k = 0; k < 3; k++) { await answer(false); if (k < 2) await act('next'); }
  ok((await page.textContent('#q-next')).indexOf('Завершити') >= 0, 'після 3-ї помилки — «Завершити»');
  await act('next');
  ok(await screen() === 'result' && /Не склав/.test(await page.textContent('#app .page:last-child')), 'результат «Не склав»');
  await act('exam');
  for (let k = 0; k < 20; k++) { await answer(true); await act('next'); }
  ok(await screen() === 'result' && /Склав/.test(await page.textContent('#app .page:last-child')), '20 правильних → «Склав»');
  s = await store();
  ok(s.exams.length === 2 && s.exams[1].passed === true, 'іспити записано в історію');
  await act('done');

  // ---------- 11b. «Знайдіть помилку»: правильний вибір — речення З помилкою ----------
  console.log('11b. Знайдіть помилку');
  const favBefore = (await store()).favorites.slice();
  await page.evaluate(() => { Store.get().favorites = ['greetings-005']; Store.save(); QuizView.startFavorites(); });
  await wait(200);
  await answer(false);
  const errFb = (await page.textContent('#q-fb')).replace(/\s+/g, ' ');
  ok(/Так правильно/.test(errFb) && /Buenas tardes/.test(errFb), 'показано виправлене речення «Buenas tardes»');
  ok(/помилки немає/.test(errFb) && /Помилка тут: «Buenos tardes»/.test(errFb), 'обраний варіант — «помилки немає», правильний — «помилка тут»');
  ok(!/Правильно: «Buenos tardes»/.test(errFb), 'помилкове речення не назване «правильним»');
  ok(await page.$eval('.opt.ok .opt-t', (e) => !!e.querySelector('s') && /Buenas tardes/.test(e.textContent)), 'у зеленій картці: закреслено помилку → виправлення');
  await act('next');
  await wait(200);
  ok(/помилка: Buenos tardes → Buenas tardes/.test((await page.textContent('#app .page:last-child')).replace(/\s+/g, ' ')), 'у підсумку — «помилка: … → …», а не «✓ Buenos tardes»');
  await act('done');
  await page.evaluate((f) => { Store.get().favorites = f; Store.save(); }, favBefore);

  // ---------- 12. Налаштування, бекап, скидання ----------
  console.log('12. Налаштування і бекап');
  await act('tab', '[data-tab="settings"]');
  ok(await screen() === 'settings', 'налаштування');
  await act('set', '[data-k="goal"][data-v="100"]');
  ok((await store()).settings.goal === 100, 'ціль дня 100 XP');
  ok(await page.getAttribute('[data-act="set"][data-k="goal"][data-v="100"]', 'aria-pressed') === 'true', 'перемикач оновився на місці');
  await act('toggle', '[data-k="shuffle"]');
  ok((await store()).settings.shuffle === true, 'перемикач «Перемішувати» працює');
  const snap = await store();
  await act('go', '[data-to="backup"]');
  ok(await screen() === 'backup', 'екран бекапу');
  await page.waitForFunction(() => /^ESP1/.test((document.getElementById('bk-code') || {}).value || ''));
  const code = await page.inputValue('#bk-code');
  ok(/^ESP1Z?:/.test(code), 'код створено (' + code.length + ' символів)');
  await act('back');
  await wait(200);
  await act('resetAll');
  await dialogBtn('Скинути');
  await wait(150);
  await page.locator('.alert-back:not(.out) [data-mi]').filter({ hasText: /Скинути|Так/ }).first().click();
  await wait(300);
  s = await store();
  ok(Object.keys(s.answers).length === 0 && s.exams.length === 0 && Object.keys(s.srs).length === 0, 'після подвійного підтвердження прогрес скинуто');
  ok(await screen() === 'onboard', 'після скидання — «звідки почнемо»');
  await act('onbZero');
  await act('tab', '[data-tab="settings"]');
  await act('go', '[data-to="backup"]');
  await page.fill('#bk-in', 'ESP1Z:abc.12345678');
  await act('bkCheck');
  await wait(300);
  ok(await page.$('#bk-result .imp.err') !== null, 'зіпсований код — зрозуміла помилка');
  await page.fill('#bk-in', code);
  await act('bkCheck');
  await page.waitForSelector('#bk-result .imp.ok');
  await act('bkReplace');
  await dialogBtn('Замінити');
  await wait(400);
  s = await store();
  ok(Object.keys(s.answers).length === Object.keys(snap.answers).length, 'відповіді відновлено (' + Object.keys(s.answers).length + ')');
  ok(Object.keys(s.srs).length === Object.keys(snap.srs).length && Object.keys(s.story).length === Object.keys(snap.story).length, 'повторення й історії відновлено');
  ok(Math.abs((s.lvl.theta || 0) - (snap.lvl.theta || 0)) < 0.01, 'рівень відновлено');

  // ---------- 13. Темна тема і вузький екран ----------
  console.log('13. Темна тема, 320px');
  await page.evaluate(() => Router.tab('settings'));
  await wait(150);
  await act('set', '[data-k="theme"][data-v="dark"]');
  ok(await page.evaluate(() => document.documentElement.classList.contains('dark')), 'увімкнено темну тему');
  await act('tab', '[data-tab="home"]');
  await shot('15-home-dark');
  await page.setViewportSize({ width: 320, height: 640 });
  await wait(150);
  for (const t of ['home', 'train', 'story', 'progress', 'settings']) {
    await page.evaluate((x) => Router.tab(x), t);
    await wait(120);
    await noOverflow(t + ' 320px');
  }
  await page.evaluate(() => QuizView.startTopic('pronouns-ser'));
  await wait(150);
  await answer(false);
  await noOverflow('завдання 320px');
  await shot('16-narrow-wrong', true);
  await page.setViewportSize({ width: 390, height: 844 });

  // ---------- 14. Анімації: інтро і переходи ----------
  console.log('14. Анімації');
  const actx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const ap = await actx.newPage();
  ap.on('pageerror', (e) => errors.push(e.message));
  ap.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await ap.goto(URL);
  ok(await ap.locator('#intro.launch').count() === 1, 'під час відкриття грає інтро');
  await ap.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 4000 });
  ok(await ap.evaluate(() => Router.cur().name) === 'onboard', 'після інтро — перший екран');
  await ap.click('[data-act="onbZero"]');
  await ap.waitForTimeout(900);
  await ap.click('#tabbar [data-tab="train"]');
  await ap.waitForTimeout(700);
  await ap.click('[data-act="go"][data-to="vocab"]');
  await ap.waitForTimeout(120);
  ok(await ap.locator('.page.anim-push-in').count() === 1, 'перехід «вперед» зі зсувом, як в iOS');
  await ap.waitForTimeout(800);
  await ap.click('[data-act="back"]');
  await ap.waitForTimeout(120);
  ok(await ap.locator('.page.anim-pop-out').count() === 1, 'перехід «назад»');
  await ap.waitForTimeout(800);
  ok(await ap.evaluate(() => Router.cur().name) === 'train' && await ap.locator('.page').count() === 1, 'після анімації лишається один екран');
  await actx.close();

  ok(errors.length === 0, 'немає помилок у консолі' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fails ? '\nПРОВАЛЕНО перевірок: ' + fails : '\nУсі перевірки пройдено. Знімки: ' + SHOTS);
  process.exit(fails ? 1 : 0);
}

main().catch((e) => { console.error('ЗБІЙ ТЕСТУ:', e); process.exit(1); });
