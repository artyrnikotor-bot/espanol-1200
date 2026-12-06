/* Димовий тест зібраного додатка в Chromium (Playwright), екран 390×844.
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
  const browser = await chromium.launch(process.env.CHROMIUM ? {executablePath: process.env.CHROMIUM} : {});
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  const screen = () => page.getAttribute('#app', 'data-screen');
  const shot = (name, full) => page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: full !== false });
  const click = async (sel) => { await page.click(sel); await page.waitForTimeout(120); };
  const act = (name, extra) => click('[data-act="' + name + '"]' + (extra || ''));
  const modalBtn = (i) => click('#modal-root [data-mi="' + i + '"]');
  const store = () => page.evaluate(() => JSON.parse(JSON.stringify(Store.get())));
  const correctIdx = () => page.evaluate(() => { var S = QuizView._session(); return Engine.q(S.cur.qid).correct; });
  const subText = () => page.textContent('.top-sub').catch(() => '');
  const noOverflow = async (label) => {
    const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(w <= 0, 'без горизонтальної прокрутки: ' + label + (w > 0 ? ' (+' + w + 'px)' : ''));
  };
  async function answer(right) {
    const c = await correctIdx();
    await click('.opt[data-i="' + (right ? c : (c + 1) % 4) + '"]');
  }

  // ---------- 1. Перший запуск ----------
  console.log('1. Перший запуск');
  await page.goto(URL);
  await page.waitForTimeout(300);
  ok(await screen() === 'welcome', 'показано вітальний екран');
  await shot('01-welcome');
  await act('welcomeDone');
  ok(await screen() === 'home', 'після «Почати» — головний екран');
  await noOverflow('головний');
  await shot('02-home');

  // ---------- 2. Тема: правильна і неправильна відповідь ----------
  console.log('2. Тренування теми');
  await act('topic', '[data-id="greetings"]');
  ok(await screen() === 'topic', 'відкрито картку теми');
  await act('startTopic');
  ok(await screen() === 'quiz', 'відкрито тест');
  ok((await subText()).indexOf('Питання 1 з 30') >= 0, 'лічильник «Питання 1 з 30»');
  await noOverflow('питання');
  await shot('03-question');
  await answer(true);
  ok(await page.$$eval('.opt.ok', (e) => e.length) === 1 && await page.$$eval('.opt.bad', (e) => e.length) === 0, 'правильна: одна зелена картка, без червоних');
  await shot('04-correct', false);
  await page.waitForTimeout(1300);
  ok((await subText()).indexOf('Питання 2 з 30') >= 0, 'автоперехід до питання 2 після паузи');
  await answer(false);
  ok(await page.$$eval('.opt.bad', (e) => e.length) === 1 && await page.$$eval('.opt.ok', (e) => e.length) === 1, 'неправильна: червона + зелена');
  ok(await page.$$eval('#q-ex .ex-item', (e) => e.length) === 2, 'два пояснення (моє і правильне)');
  ok(await page.isVisible('#q-next'), 'кнопка «Далі»');
  await shot('05-wrong');
  const restI = await page.$eval('.opt.rest', (e) => e.getAttribute('data-i'));
  await click('.opt[data-i="' + restI + '"]');
  ok(await page.$$eval('#q-ex .ex-item', (e) => e.length) === 3, 'натиск на інший варіант показує його пояснення');
  const before = await page.$$eval('.opt.bad', (e) => e.length);
  ok(before === 1, 'відповідь не змінилася');

  // Обране
  await act('qfav');
  ok((await store()).favorites.length === 1, 'питання додано в обране');

  // ---------- 3. Теорія з питання і назад ----------
  console.log('3. Теорія з питання');
  await act('qtheory');
  ok(await screen() === 'lesson', 'відкрито урок');
  await page.waitForTimeout(400);
  ok(await page.$('.sec.hl') !== null, 'потрібний розділ підсвічено');
  ok(await page.isVisible('text=Повернутися до питання'), 'кнопка «Повернутися до питання»');
  await shot('06-lesson-from-quiz', false);
  await act('back');
  await page.waitForTimeout(200);
  ok(await screen() === 'quiz', 'повернулися до тесту');
  ok(await page.$$eval('.opt.bad', (e) => e.length) === 1 && await page.$$eval('#q-ex .ex-item', (e) => e.length) >= 2, 'стан питання збережено');
  await act('next');
  ok((await subText()).indexOf('Питання 3 з 30') >= 0, '«Далі» → питання 3');

  // ---------- 4. Збереження після перезавантаження ----------
  console.log('4. Перезавантаження');
  await page.reload();
  await page.waitForTimeout(300);
  ok(await screen() === 'home', 'після перезавантаження — головний (без вітання)');
  let s = await store();
  ok(Object.keys(s.answers).length === 2, 'збережено 2 відповіді');
  ok(s.favorites.length === 1, 'обране збережено');
  await act('continue');
  ok(await screen() === 'quiz' && (await subText()).indexOf('Питання 3 з 30') >= 0, '«Продовжити» → те саме місце (питання 3)');

  // Системна кнопка «Назад» під час тесту
  await page.goBack();
  await page.waitForTimeout(250);
  ok(await page.$('#modal-root .modal') !== null, 'системне «Назад» у тесті питає підтвердження');
  await shot('07-exit-modal', false);
  await modalBtn(1);
  ok(await screen() === 'quiz', '«Залишитися» — тест триває');
  await act('qclose');
  await modalBtn(0);
  await page.waitForTimeout(300);
  ok(await screen() === 'home', '✕ → «Вийти» → головний');

  // ---------- 5. Іспит: третя помилка ----------
  console.log('5. Іспит — не склав');
  await act('exam');
  ok(await screen() === 'quiz' && await page.$$eval('.strip i', (e) => e.length) === 20, 'іспит: смужка з 20 клітинок');
  await shot('08-exam');
  for (let k = 0; k < 3; k++) {
    await answer(false);
    if (k < 2) await act('next');
  }
  ok((await page.textContent('#q-next')).indexOf('Завершити') >= 0, 'після 3-ї помилки кнопка «Завершити»');
  await act('next');
  ok(await screen() === 'result', 'екран результату');
  ok((await page.textContent('.result h1')).indexOf('Не склав') >= 0, 'результат «Не склав»');
  await shot('09-exam-fail');
  s = await store();
  ok(s.exams.length === 1 && s.exams[0].passed === false, 'іспит записано в історію');
  await act('home');
  await page.waitForTimeout(250);

  // ---------- 6. Іспит: склав (без паузи) ----------
  console.log('6. Іспит — склав');
  await act('go', '[data-to="settings"]');
  ok(await screen() === 'settings', 'налаштування');
  await shot('10-settings');
  await act('set', '[data-k="delay"][data-v="0"]');
  ok((await store()).settings.delay === 0, 'пауза «вимк.» збережена');
  await act('back');
  await page.waitForTimeout(250);
  await act('exam');
  for (let k = 0; k < 20; k++) {
    await answer(true);
    await act('next');
  }
  ok(await screen() === 'result' && (await page.textContent('.result h1')).indexOf('Склав') >= 0, '20 правильних → «Склав»');
  await shot('11-exam-pass', false);
  await act('home');
  await page.waitForTimeout(250);

  // ---------- 7. Помилки, обране, статистика, теорія ----------
  console.log('7. Інші екрани');
  for (const to of ['mistakes', 'favorites', 'stats', 'theory']) {
    await act('go', '[data-to="' + to + '"]');
    ok(await screen() === to, 'екран ' + to);
    await noOverflow(to);
    await shot('12-' + to);
    await act('back');
    await page.waitForTimeout(250);
  }
  await act('go', '[data-to="theory"]');
  await act('lesson', '[data-id="pronouns-ser"]');
  ok(await screen() === 'lesson', 'урок відкрито зі списку теорії');
  await act('markRead');
  ok((await store()).theoryRead.indexOf('pronouns-ser') >= 0, 'позначка «прочитано»');
  await shot('13-lesson');
  await act('back');
  await page.waitForTimeout(250);
  await act('back');
  await page.waitForTimeout(250);
  ok(await screen() === 'home', '«Назад» з уроку → список теорії → головний');

  // ---------- 8. Експорт → скидання → імпорт ----------
  console.log('8. Бекап');
  const snap = await store();
  await act('go', '[data-to="settings"]');
  await act('go', '[data-to="backup"]');
  ok(await screen() === 'backup', 'екран бекапу');
  await page.waitForFunction(() => /^ESP1/.test(document.getElementById('bk-code').value));
  const code = await page.inputValue('#bk-code');
  ok(/^ESP1Z?:/.test(code), 'код створено (' + code.length + ' символів)');
  await shot('14-backup');
  await act('back');
  await page.waitForTimeout(250);
  await act('resetAll');
  await modalBtn(0);
  await page.waitForTimeout(150);
  await modalBtn(0);
  await page.waitForTimeout(300);
  s = await store();
  ok(Object.keys(s.answers).length === 0 && s.exams.length === 0, 'після подвійного підтвердження прогрес скинуто');
  ok(await screen() === 'home', 'після скидання — головний');
  await act('go', '[data-to="settings"]');
  await act('go', '[data-to="backup"]');
  await page.fill('#bk-in', 'ESP1Z:abc.12345678');
  await act('bkCheck');
  await page.waitForTimeout(300);
  ok(await page.$('#bk-result .imp.err') !== null, 'зіпсований код — зрозуміла помилка');
  await page.fill('#bk-in', code);
  await act('bkCheck');
  await page.waitForSelector('#bk-result .imp.ok');
  ok(true, 'код розпізнано');
  await shot('15-import-check', false);
  await act('bkReplace');
  await modalBtn(0);
  await page.waitForTimeout(400);
  s = await store();
  ok(Object.keys(s.answers).length === Object.keys(snap.answers).length, 'відповіді відновлено (' + Object.keys(s.answers).length + ')');
  ok(s.exams.length === snap.exams.length && s.favorites.length === snap.favorites.length, 'іспити й обране відновлено');
  ok(s.theoryRead.indexOf('pronouns-ser') >= 0, 'позначки теорії відновлено');

  // ---------- 9. Темна тема ----------
  console.log('9. Темна тема');
  await act('go', '[data-to="settings"]');
  await act('set', '[data-k="theme"][data-v="dark"]');
  ok(await page.evaluate(() => document.documentElement.classList.contains('dark')), 'увімкнено темну тему');
  await act('set', '[data-k="delay"][data-v="1000"]');
  await act('back');
  await page.waitForTimeout(250);
  await shot('16-home-dark');
  await act('topic', '[data-id="pronouns-ser"]');
  await act('startTopic');
  await answer(false);
  await shot('17-wrong-dark');
  await act('qclose');
  await modalBtn(0);
  await page.waitForTimeout(250);

  // ---------- 10. Вузький екран 320px ----------
  console.log('10. Екран 320px');
  await page.setViewportSize({ width: 320, height: 640 });
  await act('set', '[data-k="theme"][data-v="light"]').catch(() => {});
  await page.evaluate(() => { Store.get().settings.theme = 'light'; Store.save(); App.applyPrefs(); Router.start('home'); });
  await page.waitForTimeout(200);
  await noOverflow('головний 320px');
  await act('topic', '[data-id="greetings"]');
  await act('startTopic');
  await answer(false);
  await noOverflow('питання 320px');
  await shot('18-narrow-wrong');

  ok(errors.length === 0, 'немає помилок у консолі' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fails ? '\nПРОВАЛЕНО перевірок: ' + fails : '\nУсі перевірки пройдено. Знімки: ' + SHOTS);
  process.exit(fails ? 1 : 0);
}

main().catch((e) => { console.error('ЗБІЙ ТЕСТУ:', e); process.exit(1); });
