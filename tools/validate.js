/* Перевірка даних курсу. Запуск: node tools/validate.js
   Помилки (ERR) зупиняють збірку, попередження (WARN) — ні. */
'use strict';
const { load } = require('./course');

const TYPES = ['gap', 'ua-es', 'es-ua', 'form', 'sentence', 'situation', 'error', 'sound'];
const LEVELS = ['A1', 'A2', 'B1'];
const BLOCKS = ['p', 'table', 'examples', 'remember', 'mistakes'];

let errors = 0, warnings = 0;
function err(where, msg) { errors++; console.log('ERR  ' + where + ': ' + msg); }
function warn(where, msg) { warnings++; console.log('WARN ' + where + ': ' + msg); }
const str = (v) => typeof v === 'string' && v.trim().length > 0;
const norm = (s) => String(s).toLowerCase().replace(/[¿?¡!.,;:«»"—–\-…]/g, ' ').replace(/\s+/g, ' ').trim();

function checkMarkup(where, text) {
  if (!str(text)) { err(where, 'порожній текст'); return; }
  if (/[<>]/.test(text)) warn(where, 'містить < або > (розмітка не підтримується)');
  const stars = (text.match(/\*\*/g) || []).length;
  if (stars % 2) err(where, 'непарна кількість ** (жирний шрифт)');
  if (/(^|[^*])\*([^*]|$)/.test(text)) warn(where, 'одинарна * — підтримується лише **жирний**');
}

function checkSpanishPunct(where, s) {
  if (!str(s)) return;
  const q1 = (s.match(/¿/g) || []).length, q2 = (s.match(/\?/g) || []).length;
  const e1 = (s.match(/¡/g) || []).length, e2 = (s.match(/!/g) || []).length;
  if (q1 !== q2) warn(where, 'кількість ¿ і ? не збігається: «' + s + '»');
  if (e1 !== e2) warn(where, 'кількість ¡ і ! не збігається: «' + s + '»');
}

const { COURSE } = load();
if (!COURSE || !Array.isArray(COURSE.topics)) { console.log('ERR  COURSE.topics відсутній'); process.exit(1); }

// ---------- теми ----------
const topicIds = new Set(), orders = new Set();
for (const t of COURSE.topics) {
  const w = 'topics/' + (t && t.id);
  if (!t || !str(t.id) || !/^[a-z0-9-]+$/.test(t.id)) { err(w, 'неправильний id теми'); continue; }
  if (topicIds.has(t.id)) err(w, 'id теми повторюється');
  topicIds.add(t.id);
  if (typeof t.order !== 'number') err(w, 'order має бути числом');
  else if (orders.has(t.order)) err(w, 'order повторюється'); else orders.add(t.order);
  if (LEVELS.indexOf(t.level) < 0) err(w, 'level має бути A1/A2/B1');
  if (!str(t.title)) err(w, 'немає title');
  if (typeof t.target !== 'number' || t.target < 1) err(w, 'target має бути додатним числом');
}

// ---------- теорія ----------
const sections = {};   // topic → Set(section ids)
for (const tid of Object.keys(COURSE.theory || {})) {
  const th = COURSE.theory[tid], w = 'theory/' + tid;
  if (!topicIds.has(tid)) err(w, 'теми немає в topics.js');
  if (!th || th.topic !== tid) err(w, 'поле topic не збігається з назвою файлу');
  if (!str(th && th.title)) err(w, 'немає title');
  if (!Array.isArray(th && th.sections) || !th.sections.length) { err(w, 'немає sections'); continue; }
  const ids = new Set();
  th.sections.forEach((s, i) => {
    const ws = w + '#' + (s && s.id || i);
    if (!s || !/^s\d+$/.test(s.id || '')) err(ws, 'id розділу має бути s1, s2…');
    else if (ids.has(s.id)) err(ws, 'id розділу повторюється'); else ids.add(s.id);
    if (!str(s && s.title)) err(ws, 'немає title');
    if (!Array.isArray(s && s.blocks) || !s.blocks.length) { err(ws, 'немає blocks'); return; }
    s.blocks.forEach((b, j) => {
      const wb = ws + ' блок ' + (j + 1);
      if (!b || BLOCKS.indexOf(b.type) < 0) { err(wb, 'невідомий тип блоку ' + (b && b.type)); return; }
      if (b.type === 'p' || b.type === 'remember') checkMarkup(wb, b.text);
      if (b.type === 'table') {
        if (!Array.isArray(b.rows) || !b.rows.length) err(wb, 'таблиця без rows');
        const n = b.head ? b.head.length : (b.rows && b.rows[0] ? b.rows[0].length : 0);
        (b.rows || []).forEach((r, k) => {
          if (!Array.isArray(r) || r.length !== n) err(wb, 'рядок ' + (k + 1) + ' має іншу кількість клітинок');
          else r.forEach((c) => checkMarkup(wb, c));
        });
      }
      if (b.type === 'examples') {
        if (!Array.isArray(b.items) || !b.items.length) err(wb, 'examples без items');
        (b.items || []).forEach((x, k) => {
          if (!x || !str(x.es) || !str(x.ua)) err(wb, 'приклад ' + (k + 1) + ': потрібні es і ua');
          else checkSpanishPunct(wb + ' приклад ' + (k + 1), x.es);
        });
      }
      if (b.type === 'mistakes') {
        if (!Array.isArray(b.items) || !b.items.length) err(wb, 'mistakes без items');
        (b.items || []).forEach((x, k) => {
          if (!x || !str(x.wrong) || !str(x.right)) err(wb, 'помилка ' + (k + 1) + ': потрібні wrong і right');
        });
      }
    });
  });
  sections[tid] = ids;
}

// ---------- питання ----------
const allIds = new Set(), seenText = new Map(), report = [];
for (const tid of Object.keys(COURSE.questions || {})) {
  const list = COURSE.questions[tid], w0 = 'questions/' + tid;
  if (!topicIds.has(tid)) err(w0, 'теми немає в topics.js');
  if (!Array.isArray(list)) { err(w0, 'має бути масив'); continue; }
  if (!sections[tid]) warn(w0, 'для теми ще немає теорії');
  const types = new Set();
  let prevNum = 0;
  list.forEach((q, i) => {
    const w = w0 + '[' + i + '] ' + (q && q.id);
    if (!q) { err(w, 'порожній запис'); return; }
    const m = /^(.+)-(\d{3})$/.exec(q.id || '');
    if (!m || m[1] !== tid) err(w, 'id має бути «' + tid + '-NNN»');
    else {
      const num = +m[2];
      if (num <= prevNum) err(w, 'номери id мають зростати');
      else if (num !== prevNum + 1) warn(w, 'пропуск у номерах id');
      prevNum = num;
    }
    if (allIds.has(q.id)) err(w, 'id повторюється'); allIds.add(q.id);
    if (q.topic !== tid) err(w, 'topic не збігається з файлом');
    if (TYPES.indexOf(q.type) < 0) err(w, 'невідомий type ' + q.type); else types.add(q.type);
    if (!str(q.question)) err(w, 'немає question');
    if (q.hint !== undefined && !str(q.hint)) err(w, 'hint порожній');
    if (!Array.isArray(q.answers) || q.answers.length !== 4) err(w, 'answers — рівно 4 варіанти');
    else {
      if (!q.answers.every(str)) err(w, 'порожній варіант відповіді');
      const set = new Set(q.answers.map((a) => String(a).trim().toLowerCase()));
      if (set.size !== 4) err(w, 'варіанти відповіді повторюються');
    }
    if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct > 3) err(w, 'correct має бути 0–3');
    if (!Array.isArray(q.why) || q.why.length !== 4 || !q.why.every(str)) err(w, 'why — рівно 4 непорожні пояснення');
    if (!str(q.say)) err(w, 'немає say (текст для озвучки)'); else checkSpanishPunct(w + ' say', q.say);
    if (!str(q.theory)) err(w, 'немає theory');
    else {
      const tm = /^([a-z0-9-]+)#(s\d+)$/.exec(q.theory);
      if (!tm) err(w, 'theory має бути «тема#sN»');
      else if (!sections[tm[1]] || !sections[tm[1]].has(tm[2])) err(w, 'розділ теорії ' + q.theory + ' не існує');
    }
    // Підказка-видача: правильна відповідь значно довша за інші.
    if (Array.isArray(q.answers) && q.answers.length === 4 && Number.isInteger(q.correct)) {
      const lens = q.answers.map((a) => String(a).length);
      const others = lens.filter((_, k) => k !== q.correct);
      const maxOther = Math.max.apply(null, others);
      if (lens[q.correct] > maxOther * 1.6 && lens[q.correct] - maxOther > 8) warn(w, 'правильна відповідь помітно довша за інші');
    }
    // Дублікати: однакове питання з однаковою правильною відповіддю.
    if (str(q.question) && Array.isArray(q.answers)) {
      const key = norm(q.question) + ' => ' + norm(q.answers[q.correct]);
      if (seenText.has(key)) err(w, 'дублікат питання ' + seenText.get(key));
      else seenText.set(key, q.id);
    }
  });
  if (types.size < 3) err(w0, 'менше 3 типів питань (' + [...types].join(', ') + ')');
  report.push([tid, list.length, types.size]);
}

// ---------- звіт ----------
console.log('\nТеми з питаннями:');
let total = 0, target = 0;
for (const t of COURSE.topics.slice().sort((a, b) => a.order - b.order)) {
  target += t.target;
  const r = report.find((x) => x[0] === t.id);
  if (!r) continue;
  total += r[1];
  console.log('  ' + String(t.order).padStart(2) + '. ' + t.title + ' — ' + r[1] + '/' + t.target + ' питань, типів: ' + r[2] +
    (sections[t.id] ? ', теорія: ' + sections[t.id].size + ' розд.' : ', теорії немає'));
}
console.log('Разом: ' + total + ' з ' + target + ' запланованих питань, тем: ' + report.length + ' з ' + COURSE.topics.length);
console.log((errors ? 'ПОМИЛОК: ' + errors : 'Помилок немає') + ', попереджень: ' + warnings);
process.exit(errors ? 1 : 0);
