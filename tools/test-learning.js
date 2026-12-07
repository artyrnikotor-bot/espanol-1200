/* Перевірка навчальної логіки: відмінювання дієслів, розбір помилок, модель рівня, тест рівня, повторення.
   Запуск: node tools/test-learning.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');

const ctx = { console, Math, Date, JSON };
ctx.window = ctx;
ctx.navigator = {};
vm.createContext(ctx);
function load(rel) { vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel }); }
load('src/app/util.js');
for (const f of ['data/verbs.js', 'data/vocab.js', 'data/placement.js', 'data/story.js']) {
  if (fs.existsSync(path.join(ROOT, f))) load(f);
}
load('src/app/learn.js');
load('src/app/conj.js');
vm.runInContext('this.U = U; this.Learn = Learn; this.Conj = Conj; Conj.init();', ctx);
const { Conj, Learn, U } = ctx;

let failed = 0, passed = 0;
function ok(cond, name) { if (cond) passed++; else { failed++; console.log('  ✗ ' + name); } }
function eq(a, b, name) { ok(JSON.stringify(a) === JSON.stringify(b), name + ': ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function section(t) { console.log(t); }

section('1. Відмінювання: контрольні форми');
const F = (v, t) => Conj.forms(v, t);
const expect = {
  'hablar pres': ['hablo', 'hablas', 'habla', 'hablamos', 'habláis', 'hablan'],
  'comer pres': ['como', 'comes', 'come', 'comemos', 'coméis', 'comen'],
  'vivir pres': ['vivo', 'vives', 'vive', 'vivimos', 'vivís', 'viven'],
  'ser pres': ['soy', 'eres', 'es', 'somos', 'sois', 'son'],
  'tener pres': ['tengo', 'tienes', 'tiene', 'tenemos', 'tenéis', 'tienen'],
  'venir pres': ['vengo', 'vienes', 'viene', 'venimos', 'venís', 'vienen'],
  'decir pres': ['digo', 'dices', 'dice', 'decimos', 'decís', 'dicen'],
  'poder pres': ['puedo', 'puedes', 'puede', 'podemos', 'podéis', 'pueden'],
  'pensar pres': ['pienso', 'piensas', 'piensa', 'pensamos', 'pensáis', 'piensan'],
  'pedir pres': ['pido', 'pides', 'pide', 'pedimos', 'pedís', 'piden'],
  'jugar pres': ['juego', 'juegas', 'juega', 'jugamos', 'jugáis', 'juegan'],
  'seguir pres': ['sigo', 'sigues', 'sigue', 'seguimos', 'seguís', 'siguen'],
  'elegir pres': ['elijo', 'eliges', 'elige', 'elegimos', 'elegís', 'eligen'],
  'conocer pres': ['conozco', 'conoces', 'conoce', 'conocemos', 'conocéis', 'conocen'],
  'oír pres': ['oigo', 'oyes', 'oye', 'oímos', 'oís', 'oyen'],
  'saber pres': ['sé', 'sabes', 'sabe', 'sabemos', 'sabéis', 'saben'],
  'levantarse pres': ['me levanto', 'te levantas', 'se levanta', 'nos levantamos', 'os levantáis', 'se levantan'],
  'acostarse pres': ['me acuesto', 'te acuestas', 'se acuesta', 'nos acostamos', 'os acostáis', 'se acuestan'],
  'vestirse pres': ['me visto', 'te vistes', 'se viste', 'nos vestimos', 'os vestís', 'se visten'],
  'hablar pret': ['hablé', 'hablaste', 'habló', 'hablamos', 'hablasteis', 'hablaron'],
  'comer pret': ['comí', 'comiste', 'comió', 'comimos', 'comisteis', 'comieron'],
  'tener pret': ['tuve', 'tuviste', 'tuvo', 'tuvimos', 'tuvisteis', 'tuvieron'],
  'hacer pret': ['hice', 'hiciste', 'hizo', 'hicimos', 'hicisteis', 'hicieron'],
  'decir pret': ['dije', 'dijiste', 'dijo', 'dijimos', 'dijisteis', 'dijeron'],
  'traer pret': ['traje', 'trajiste', 'trajo', 'trajimos', 'trajisteis', 'trajeron'],
  'conducir pret': ['conduje', 'condujiste', 'condujo', 'condujimos', 'condujisteis', 'condujeron'],
  'ir pret': ['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron'],
  'dar pret': ['di', 'diste', 'dio', 'dimos', 'disteis', 'dieron'],
  'leer pret': ['leí', 'leíste', 'leyó', 'leímos', 'leísteis', 'leyeron'],
  'oír pret': ['oí', 'oíste', 'oyó', 'oímos', 'oísteis', 'oyeron'],
  'caer pret': ['caí', 'caíste', 'cayó', 'caímos', 'caísteis', 'cayeron'],
  'pedir pret': ['pedí', 'pediste', 'pidió', 'pedimos', 'pedisteis', 'pidieron'],
  'dormir pret': ['dormí', 'dormiste', 'durmió', 'dormimos', 'dormisteis', 'durmieron'],
  'sentir pret': ['sentí', 'sentiste', 'sintió', 'sentimos', 'sentisteis', 'sintieron'],
  'seguir pret': ['seguí', 'seguiste', 'siguió', 'seguimos', 'seguisteis', 'siguieron'],
  'buscar pret': ['busqué', 'buscaste', 'buscó', 'buscamos', 'buscasteis', 'buscaron'],
  'llegar pret': ['llegué', 'llegaste', 'llegó', 'llegamos', 'llegasteis', 'llegaron'],
  'empezar pret': ['empecé', 'empezaste', 'empezó', 'empezamos', 'empezasteis', 'empezaron'],
  'jugar pret': ['jugué', 'jugaste', 'jugó', 'jugamos', 'jugasteis', 'jugaron'],
  'pensar pret': ['pensé', 'pensaste', 'pensó', 'pensamos', 'pensasteis', 'pensaron'],
  'ser impf': ['era', 'eras', 'era', 'éramos', 'erais', 'eran'],
  'hablar impf': ['hablaba', 'hablabas', 'hablaba', 'hablábamos', 'hablabais', 'hablaban'],
  'vivir impf': ['vivía', 'vivías', 'vivía', 'vivíamos', 'vivíais', 'vivían'],
  'ver impf': ['veía', 'veías', 'veía', 'veíamos', 'veíais', 'veían'],
  'hablar fut': ['hablaré', 'hablarás', 'hablará', 'hablaremos', 'hablaréis', 'hablarán'],
  'tener fut': ['tendré', 'tendrás', 'tendrá', 'tendremos', 'tendréis', 'tendrán'],
  'hacer fut': ['haré', 'harás', 'hará', 'haremos', 'haréis', 'harán'],
  'oír fut': ['oiré', 'oirás', 'oirá', 'oiremos', 'oiréis', 'oirán'],
  'ir fut': ['iré', 'irás', 'irá', 'iremos', 'iréis', 'irán'],
  'decir cond': ['diría', 'dirías', 'diría', 'diríamos', 'diríais', 'dirían'],
  'poder cond': ['podría', 'podrías', 'podría', 'podríamos', 'podríais', 'podrían'],
  'hablar subj': ['hable', 'hables', 'hable', 'hablemos', 'habléis', 'hablen'],
  'comer subj': ['coma', 'comas', 'coma', 'comamos', 'comáis', 'coman'],
  'tener subj': ['tenga', 'tengas', 'tenga', 'tengamos', 'tengáis', 'tengan'],
  'hacer subj': ['haga', 'hagas', 'haga', 'hagamos', 'hagáis', 'hagan'],
  'conocer subj': ['conozca', 'conozcas', 'conozca', 'conozcamos', 'conozcáis', 'conozcan'],
  'pensar subj': ['piense', 'pienses', 'piense', 'pensemos', 'penséis', 'piensen'],
  'volver subj': ['vuelva', 'vuelvas', 'vuelva', 'volvamos', 'volváis', 'vuelvan'],
  'pedir subj': ['pida', 'pidas', 'pida', 'pidamos', 'pidáis', 'pidan'],
  'dormir subj': ['duerma', 'duermas', 'duerma', 'durmamos', 'durmáis', 'duerman'],
  'sentir subj': ['sienta', 'sientas', 'sienta', 'sintamos', 'sintáis', 'sientan'],
  'preferir subj': ['prefiera', 'prefieras', 'prefiera', 'prefiramos', 'prefiráis', 'prefieran'],
  'jugar subj': ['juegue', 'juegues', 'juegue', 'juguemos', 'juguéis', 'jueguen'],
  'empezar subj': ['empiece', 'empieces', 'empiece', 'empecemos', 'empecéis', 'empiecen'],
  'buscar subj': ['busque', 'busques', 'busque', 'busquemos', 'busquéis', 'busquen'],
  'pagar subj': ['pague', 'pagues', 'pague', 'paguemos', 'paguéis', 'paguen'],
  'seguir subj': ['siga', 'sigas', 'siga', 'sigamos', 'sigáis', 'sigan'],
  'elegir subj': ['elija', 'elijas', 'elija', 'elijamos', 'elijáis', 'elijan'],
  'decir subj': ['diga', 'digas', 'diga', 'digamos', 'digáis', 'digan'],
  'ver subj': ['vea', 'veas', 'vea', 'veamos', 'veáis', 'vean'],
  'oír subj': ['oiga', 'oigas', 'oiga', 'oigamos', 'oigáis', 'oigan'],
  'ser subj': ['sea', 'seas', 'sea', 'seamos', 'seáis', 'sean'],
  'ir subj': ['vaya', 'vayas', 'vaya', 'vayamos', 'vayáis', 'vayan'],
  'hablar perf': ['he hablado', 'has hablado', 'ha hablado', 'hemos hablado', 'habéis hablado', 'han hablado'],
  'hacer perf': ['he hecho', 'has hecho', 'ha hecho', 'hemos hecho', 'habéis hecho', 'han hecho'],
  'leer perf': ['he leído', 'has leído', 'ha leído', 'hemos leído', 'habéis leído', 'han leído'],
  'levantarse perf': ['me he levantado', 'te has levantado', 'se ha levantado', 'nos hemos levantado', 'os habéis levantado', 'se han levantado'],
  'hablar imper': [null, 'habla', 'hable', 'hablemos', 'hablad', 'hablen'],
  'tener imper': [null, 'ten', 'tenga', 'tengamos', 'tened', 'tengan'],
  'hacer imper': [null, 'haz', 'haga', 'hagamos', 'haced', 'hagan'],
  'ir imper': [null, 've', 'vaya', 'vamos', 'id', 'vayan'],
  'ser imper': [null, 'sé', 'sea', 'seamos', 'sed', 'sean'],
  'pensar imper': [null, 'piensa', 'piense', 'pensemos', 'pensad', 'piensen'],
  'pedir imper': [null, 'pide', 'pida', 'pidamos', 'pedid', 'pidan'],
  'oír imper': [null, 'oye', 'oiga', 'oigamos', 'oíd', 'oigan'],
  'dar imper': [null, 'da', 'dé', 'demos', 'dad', 'den'],
  'decir imper': [null, 'di', 'diga', 'digamos', 'decid', 'digan']
};
for (const k of Object.keys(expect)) {
  const [v, t] = k.split(' ');
  eq(F(v, t), expect[k], k);
}
eq(Conj.forms('levantarse', 'imper'), null, 'зворотні дієслова — без наказового');
eq(Conj.forms('poder', 'imper'), null, 'poder — без наказового');
ok(Conj.list().every((v) => Conj.TENSES.every((t) => {
  const f = Conj.forms(v.v, t.id);
  return f === null || f.every((x, i) => (t.id === 'imper' && i === 0 ? x === null : typeof x === 'string' && x.length > 1 && !/undefined/.test(x)));
})), 'усі дієслова × усі часи дають форми');
// Тип неправильності: від нього залежать пояснення, довідник і фільтр «Неправильні».
const irr = { 'ser pres': 'irregular', 'hacer pres': 'irregular', 'tener pres': 'irregular', 'dar subj': 'irregular',
  'pedir pres': 'stem', 'dormir pret': 'stem', 'pensar pres': 'stem',
  'buscar pret': 'spelling', 'llegar subj': 'spelling', 'leer pret': 'spelling',
  'hablar pres': 'regular', 'vivir impf': 'regular' };
for (const k of Object.keys(irr)) {
  const [v, t] = k.split(' ');
  eq(Conj.irregularity(v, t), irr[k], 'тип форм ' + k);
}

section('2. Розбір помилок у формах');
const an = (v, t, p, s) => Conj.analyze(v, t, p, s);
eq(an('hablar', 'pres', 0, 'hablo').verdict, 'ok', 'правильна відповідь');
eq(an('hablar', 'pres', 0, 'Yo hablo').verdict, 'ok', 'займенник перед формою не заважає');
eq(an('hablar', 'pret', 2, 'hablo').kind, 'accent', 'habló без наголосу');
ok(/hablo/.test(an('hablar', 'pret', 2, 'hablo').notes[0]) && /presente|Presente/.test(an('hablar', 'pret', 2, 'hablo').notes[0]), 'пояснення: hablo — це вже інша форма');
eq(an('hablar', 'pres', 2, 'hablas').kind, 'person', 'плутанина особи');
eq(an('hablar', 'pres', 2, 'hablaba').kind, 'tense', 'інший час');
eq(an('tener', 'pres', 0, 'teno').kind, 'regularized', 'tener як правильне');
eq(an('poder', 'pres', 0, 'podo').kind, 'stem', 'пропущене чергування o→ue');
eq(an('levantarse', 'pres', 0, 'levanto').kind, 'refl', 'бракує зворотного займенника');
eq(an('tener', 'pret', 0, 'tení').kind, 'regularized', 'indefinido tener як правильне');
eq(an('hablar', 'pres', 0, 'xyz').verdict, 'no', 'зовсім неправильно');
ok(Conj.distractors('tener', 'pres', 0).length === 3 && Conj.distractors('tener', 'pres', 0).indexOf('tengo') < 0, 'три неправильні варіанти без правильного');

section('3. Модель рівня');
const st = { lvl: { theta: null, n: 0, placed: 0, t: 0, hist: [] }, srs: {}, xp: {} };
for (let i = 0; i < 30; i++) Learn.update(st, { b: 0.2, c: 0.25 }, true);
ok(st.lvl.theta > 1.0, 'багато правильних відповідей на рівні A2 → рівень росте (θ=' + st.lvl.theta.toFixed(2) + ')');
const before = st.lvl.theta;
Learn.update(st, { b: -2, c: 0.25 }, false);
ok(before - st.lvl.theta < 0.3, 'одна випадкова помилка на дуже легкому питанні не обвалює рівень');
const st2 = { lvl: { theta: null, n: 0, placed: 0, t: 0, hist: [] } };
for (let i = 0; i < 30; i++) Learn.update(st2, { b: -1.0, c: 0.25 }, i % 3 === 0);
ok(st2.lvl.theta < -0.8, 'часті помилки на простих питаннях → низький рівень (θ=' + st2.lvl.theta.toFixed(2) + ')');
eq(Learn.band(-2).id, 'A0', 'смуга A0');
eq(Learn.band(0).id, 'A2.1', 'смуга A2.1');
eq(Learn.band(4.5).cefr, 'C2', 'смуга C2');
ok(st.lvl.hist.length === 1 && st.lvl.hist[0][0] === U.today(), 'історія рівня — один запис на день');

section('4. Тест рівня (адаптивний)');
const items = [];
for (let b = -1.8; b <= 4.6; b += 0.15) items.push({ id: 'x' + items.length, b: Math.round(b * 100) / 100 });
function simulate(trueTheta, seed) {
  let r = seed;
  const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  const P = Learn.Placement(items);
  let n = 0;
  while (!P.done() && n < 40) {
    const it = P.next();
    const p = Learn.prob(trueTheta, it.b, 0.25, 0.95);
    P.answer(it, rnd() < p ? 'ok' : 'wrong');
    n++;
  }
  return { est: P.mean(), n };
}
for (const t of [-1.5, 0.2, 1.4, 2.6, 4.0]) {
  let err = 0, nn = 0;
  const N = 30;
  for (let s = 1; s <= N; s++) { const r = simulate(t, s * 7919); err += Math.abs(r.est - t); nn += r.n; }
  ok(err / N < 0.7, 'справжній рівень ' + t + ': середня похибка ' + (err / N).toFixed(2) + ', питань у середньому ' + (nn / N).toFixed(1));
}
const P0 = Learn.Placement(items);
for (let i = 0; i < 7; i++) { const it = P0.next(); P0.answer(it, 'skip'); }
ok(P0.done() && P0.mean() < -1.4, 'новачок, який не знає відповідей, швидко завершує тест на рівні A0–A1');

section('5. Інтервальне повторення');
const s3 = { srs: {}, xp: {} };
Learn.srsReview(s3, 'w:casa', 2);
eq(s3.srs['w:casa'].i, 1, 'перша правильна → завтра');
Learn.srsReview(s3, 'w:casa', 2);
eq(s3.srs['w:casa'].i, 4, 'друга правильна → через 4 дні');
Learn.srsReview(s3, 'w:casa', 2);
ok(s3.srs['w:casa'].i >= 9, 'третя правильна → інтервал росте (' + s3.srs['w:casa'].i + ')');
Learn.srsReview(s3, 'w:casa', 0);
ok(s3.srs['w:casa'].i === 0 && s3.srs['w:casa'].d === U.today() && s3.srs['w:casa'].l === 1, 'помилка → повторити сьогодні');
eq(Learn.due(s3).indexOf('w:casa') >= 0, true, 'потрапляє до повторення на сьогодні');
Learn.addXp(s3, 10); Learn.addXp(s3, 5);
eq(Learn.todayXp(s3), 15, 'XP за день підсумовуються');
eq(Learn.week(s3).length, 7, 'тиждень — 7 днів');

console.log('');
if (failed) { console.log('ПРОВАЛЕНО: ' + failed + ' (пройдено ' + passed + ')'); process.exit(1); }
console.log('Усі перевірки навчальної логіки пройдено (' + passed + ').');
