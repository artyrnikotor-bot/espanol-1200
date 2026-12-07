/* Перевірка даних курсу: теми, теорія, питання, словник, дієслова, тест рівня, історії.
   Запуск: node tools/validate.js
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
    // «Знайдіть помилку»: say — виправлений варіант, його показуємо як «так правильно».
    if (q.type === 'error' && str(q.say) && Array.isArray(q.answers) && Number.isInteger(q.correct) &&
        norm(q.say) === norm(q.answers[q.correct])) err(w, 'say має бути виправленим реченням, а не самою помилкою');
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

// ---------- словник ----------
const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const COLORS = ['blue', 'gray', 'green', 'ink', 'orange', 'pink', 'purple', 'red', 'teal', 'white', 'yellow'];
const ICON_NAMES = (() => {
  // Назви іконок беремо з самого додатка, щоб не тримати другий список.
  const fs = require('fs'), path = require('path'), vm = require('vm');
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'app', 'icons.js'), 'utf8') + ';this.I = ICONS;', ctx);
  return new Set(Object.keys(ctx.I || {}));
})();
const ID_RE = /^[a-z0-9-]+$/;
const extra = [];

if (COURSE.vocab !== undefined) {
  const cats = new Set();
  (COURSE.vocabCats || []).forEach((c, i) => {
    const w = 'vocabCats[' + i + '] ' + (c && c.id);
    if (!c || !str(c.id) || !ID_RE.test(c.id)) { err(w, 'неправильний id категорії'); return; }
    if (cats.has(c.id)) err(w, 'id категорії повторюється'); cats.add(c.id);
    if (!str(c.title)) err(w, 'немає title');
    if (!ICON_NAMES.has(c.icon)) err(w, 'невідома іконка ' + c.icon);
    if (COLORS.indexOf(c.color) < 0) err(w, 'невідомий колір ' + c.color);
  });
  const ids = new Set(), seenEs = new Map(), perCat = {};
  (COURSE.vocab || []).forEach((r, i) => {
    const w = 'vocab[' + i + '] ' + (Array.isArray(r) ? r[0] : '');
    if (!Array.isArray(r) || (r.length !== 7 && r.length !== 8)) { err(w, 'рядок має бути [id, es, ua, рівень, тема, приклад, переклад(, рід)]'); return; }
    const [id, es, ua, lvl, cat, ex, exUa, g] = r;
    if (!str(id) || !ID_RE.test(id)) err(w, 'неправильний id слова');
    else if (ids.has(id)) err(w, 'id слова повторюється'); else ids.add(id);
    if (!str(es)) err(w, 'немає іспанського слова');
    if (!str(ua)) err(w, 'немає перекладу');
    if (CEFR.indexOf(lvl) < 0) err(w, 'рівень має бути A1…C2');
    if (!cats.has(cat)) err(w, 'категорії ' + cat + ' немає у vocabCats'); else perCat[cat] = (perCat[cat] || 0) + 1;
    if (!str(ex)) err(w, 'немає прикладу'); else checkSpanishPunct(w + ' приклад', ex);
    if (!str(exUa)) err(w, 'немає перекладу прикладу');
    if (r.length === 8 && g !== 'm' && g !== 'f') err(w, 'рід-виняток має бути m або f');
    if (str(es)) {
      const k = norm(es);
      if (seenEs.has(k)) warn(w, 'слово вже є: ' + seenEs.get(k)); else seenEs.set(k, id);
    }
  });
  for (const c of cats) if ((perCat[c] || 0) < 4) warn('vocabCats ' + c, 'менше 4 слів — замало для варіантів відповіді');
  extra.push('Словник: ' + ids.size + ' слів у ' + cats.size + ' темах');
}

// ---------- дієслова ----------
if (COURSE.verbs !== undefined) {
  const seen = new Set();
  const STEMS = ['e>ie', 'o>ue', 'e>i', 'u>ue'];
  (COURSE.verbs || []).forEach((v, i) => {
    const w = 'verbs[' + i + '] ' + (v && v.v);
    if (!v || !str(v.v) || !/^[a-zñáéíóú]*(ar|er|ir|ír)(se)?$/.test(v.v)) { err(w, 'неправильний інфінітив'); return; }
    if (seen.has(v.v)) err(w, 'дієслово повторюється'); seen.add(v.v);
    if (!str(v.ua)) err(w, 'немає перекладу');
    if (CEFR.indexOf(v.lvl) < 0) err(w, 'рівень має бути A1…C2');
    if (v.stem !== undefined && STEMS.indexOf(v.stem) < 0) err(w, 'невідоме чергування ' + v.stem);
    for (const t of ['pres', 'pret', 'impf', 'subj']) {
      const f = v[t];
      if (f === undefined) continue;
      if (t === 'pret' && typeof f === 'string') { if (!str(f)) err(w, 'порожня основа pret'); continue; }
      if (!Array.isArray(f) || f.length !== 6 || !f.every(str)) err(w, t + ' — рівно 6 непорожніх форм');
    }
    for (const k of ['yo', 'fut', 'pp', 'tu', 'impNos']) if (v[k] !== undefined && !str(v[k])) err(w, k + ' порожнє');
    if (v.noImp !== undefined && typeof v.noImp !== 'boolean') err(w, 'noImp має бути true/false');
  });
  extra.push('Дієслова: ' + seen.size);
}

// ---------- тест рівня ----------
if (COURSE.placement !== undefined) {
  const ids = new Set(), order = [];
  (COURSE.placement || []).forEach((p, i) => {
    const w = 'placement[' + i + '] ' + (p && p.id);
    const m = /^(a1|a2|b1|b2|c1|c2)-\d+$/.exec(p && p.id || '');
    if (!m) { err(w, 'id має бути «a1-1», «b2-3»…'); return; }
    if (ids.has(p.id)) err(w, 'id повторюється'); ids.add(p.id);
    if (typeof p.b !== 'number' || p.b < -3 || p.b > 5) err(w, 'b (складність) має бути числом від -3 до 5');
    else order.push([p.b, CEFR.indexOf(m[1].toUpperCase()), p.id]);
    if (!str(p.q)) err(w, 'немає q');
    else {
      const blanks = (p.q.match(/_{3,}/g) || []).length;
      if (blanks > 1) err(w, 'більше одного пропуску ___');
      if (blanks) checkSpanishPunct(w, p.q);
    }
    if (p.hint !== undefined && !str(p.hint)) err(w, 'hint порожній');
    if (!Array.isArray(p.a) || p.a.length !== 4 || !p.a.every(str)) err(w, 'a — рівно 4 непорожні варіанти (правильний перший)');
    else if (new Set(p.a.map((x) => norm(x))).size !== 4) err(w, 'варіанти повторюються');
    if (!str(p.why)) err(w, 'немає why');
  });
  // Складність має зростати разом із рівнем: завдання A2 не легше за A1 тощо.
  order.sort((x, y) => x[0] - y[0]);
  for (let k = 1; k < order.length; k++) {
    if (order[k][1] < order[k - 1][1]) warn('placement ' + order[k][2], 'легше за ' + order[k - 1][2] + ', хоча рівень нижчий');
  }
  extra.push('Тест рівня: ' + ids.size + ' завдань');
}

// ---------- історії ----------
if (COURSE.story !== undefined) {
  const chap = new Set();
  (COURSE.storyChapters || []).forEach((c, i) => {
    const w = 'storyChapters[' + i + '] ' + (c && c.id);
    if (!c || !str(c.id) || !ID_RE.test(c.id)) { err(w, 'неправильний id розділу'); return; }
    if (chap.has(c.id)) err(w, 'id розділу повторюється'); chap.add(c.id);
    if (CEFR.indexOf(c.cefr) < 0) err(w, 'cefr має бути A1…C2');
    if (!str(c.title)) err(w, 'немає title');
  });
  const ids = new Set();
  let steps = 0;
  (COURSE.story || []).forEach((sc, i) => {
    const w = 'story[' + i + '] ' + (sc && sc.id);
    if (!sc || !str(sc.id) || !ID_RE.test(sc.id)) { err(w, 'неправильний id сцени'); return; }
    if (ids.has(sc.id)) err(w, 'id сцени повторюється'); ids.add(sc.id);
    if (!chap.has(sc.chapter)) err(w, 'розділу ' + sc.chapter + ' немає у storyChapters');
    for (const k of ['title', 'place', 'emoji', 'goal', 'intro', 'outro']) if (!str(sc[k])) err(w, 'немає ' + k);
    if (!sc.npc || !str(sc.npc.name) || !str(sc.npc.emoji)) err(w, 'npc: потрібні name і emoji');
    if (!sc.doc || !str(sc.doc.es) || !str(sc.doc.ua) || !str(sc.doc.icon)) err(w, 'doc: потрібні es, ua, icon');
    else if (!/^#[0-9a-fA-F]{6}$/.test(sc.doc.color || '')) err(w, 'doc.color має бути #RRGGBB');
    if (!Array.isArray(sc.phrases) || !sc.phrases.length) warn(w, 'немає фраз зі сцени');
    else sc.phrases.forEach((ph, k) => {
      if (!Array.isArray(ph) || ph.length !== 2 || !ph.every(str)) err(w, 'фраза ' + (k + 1) + ': потрібна пара [es, ua]');
    });
    if (!Array.isArray(sc.steps) || !sc.steps.length) { err(w, 'немає steps'); return; }
    sc.steps.forEach((st, j) => {
      const ws = w + ' крок ' + (j + 1);
      steps++;
      if (!st || !str(st.npc) || !str(st.ua)) { err(ws, 'потрібні npc і ua'); return; }
      checkSpanishPunct(ws, st.npc);
      if (!Array.isArray(st.options) || st.options.length < 2) { err(ws, 'потрібно щонайменше 2 варіанти'); return; }
      if (!st.options.some((o) => o && o.g === 'ok')) err(ws, 'немає жодного варіанта g: "ok"');
      if (new Set(st.options.map((o) => norm(o && o.es))).size !== st.options.length) err(ws, 'варіанти повторюються');
      st.options.forEach((o, k) => {
        const wo = ws + ' варіант ' + (k + 1);
        if (!o || !str(o.es) || !str(o.ua) || !str(o.why)) { err(wo, 'потрібні es, ua і why'); return; }
        if (['ok', 'meh', 'wrong'].indexOf(o.g) < 0) err(wo, 'g має бути ok / meh / wrong');
        checkSpanishPunct(wo, o.es);
        checkMarkup(wo + ' why', o.why);
        if (o.r !== undefined && (!str(o.r) || o.r.indexOf(' — ') < 0)) err(wo, 'r має бути «репліка — переклад»');
      });
    });
  });
  extra.push('Історії: ' + ids.size + ' сцен, ' + steps + ' реплік');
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
extra.forEach((line) => console.log(line));
console.log((errors ? 'ПОМИЛОК: ' + errors : 'Помилок немає') + ', попереджень: ' + warnings);
process.exit(errors ? 1 : 0);
