/* Модель навчання: рівень іспанської (θ), тест рівня, інтервальне повторення, щоденні бали (XP).

   Рівень — одне число θ на шкалі, де центри рівнів: A1 −1.0, A2 0.2, B1 1.4, B2 2.6, C1 3.5, C2 4.2.
   Імовірність правильної відповіді на завдання складності b (модель IRT з угадуванням і помилкою неуважності):
     P = c + (d − c) · σ(a · (θ − b)),
   c — шанс угадати (¼ для 4 варіантів, ~0 для введення), d — стеля (люди інколи помиляються випадково).
   Після кожної відповіді θ зсувається на крок за градієнтом правдоподібності — тож легкі завдання майже
   не впливають на рівень сильного учня, а одна випадкова помилка не «обвалює» його.
   Тест рівня — адаптивний (CAT): повна апостеріорна оцінка на сітці θ, наступне питання — найінформативніше. */
var Learn = (function () {
  'use strict';

  var A = 1.2;                 // крутизна кривої
  var CEFR = [
    { id: 'A1', name: 'Початковий', c: -1.0, color: '#4CD964' },
    { id: 'A2', name: 'Елементарний', c: 0.2, color: '#5AC8FA' },
    { id: 'B1', name: 'Середній', c: 1.4, color: '#007AFF' },
    { id: 'B2', name: 'Вище середнього', c: 2.6, color: '#5856D6' },
    { id: 'C1', name: 'Просунутий', c: 3.5, color: '#FF9500' },
    { id: 'C2', name: 'Майстерність', c: 4.2, color: '#FF2D55' }
  ];
  var BANDS = [
    { id: 'A0', cefr: 'A1', lo: -9, hi: -1.6, name: 'Перші кроки', can: 'Знаєте окремі слова. Почнімо з привітань і найпростіших фраз.' },
    { id: 'A1.1', cefr: 'A1', lo: -1.6, hi: -1.0, name: 'Початковий', can: 'Вітаєтеся, знайомитеся, розумієте прості фрази про себе.' },
    { id: 'A1.2', cefr: 'A1', lo: -1.0, hi: -0.4, name: 'Початковий+', can: 'Розповідаєте про себе, сім’ю, місто; замовляєте в кафе.' },
    { id: 'A2.1', cefr: 'A2', lo: -0.4, hi: 0.2, name: 'Елементарний', can: 'Говорите про минуле і плани, вирішуєте побутові справи.' },
    { id: 'A2.2', cefr: 'A2', lo: 0.2, hi: 0.8, name: 'Елементарний+', can: 'Справляєтеся в банку, у лікаря, в ayuntamiento.' },
    { id: 'B1.1', cefr: 'B1', lo: 0.8, hi: 1.4, name: 'Середній', can: 'Підтримуєте розмову на знайомі теми, розумієте суть новин.' },
    { id: 'B1.2', cefr: 'B1', lo: 1.4, hi: 2.0, name: 'Середній+', can: 'Висловлюєте думку, бажання, сумніви (subjuntivo).' },
    { id: 'B2.1', cefr: 'B2', lo: 2.0, hi: 2.6, name: 'Вище середнього', can: 'Вільно говорите з носіями, сперечаєтеся, жартуєте.' },
    { id: 'B2.2', cefr: 'B2', lo: 2.6, hi: 3.2, name: 'Вище середнього+', can: 'Розумієте складні тексти, фільми без субтитрів.' },
    { id: 'C1', cefr: 'C1', lo: 3.2, hi: 3.8, name: 'Просунутий', can: 'Працюєте іспанською, тонко відчуваєте стиль і регістр.' },
    { id: 'C2', cefr: 'C2', lo: 3.8, hi: 9, name: 'Майстерність', can: 'Розумієте все, включно з ідіомами, іронією і грою слів.' }
  ];
  var MIN_T = -3, MAX_T = 6;

  function sig(x) { return 1 / (1 + Math.exp(-x)); }
  function prob(theta, b, c, d) {
    c = c == null ? 0.25 : c; d = d == null ? 0.93 : d;
    return c + (d - c) * sig(A * (theta - b));
  }

  function band(theta) {
    if (theta === null || theta === undefined) return null;
    for (var i = 0; i < BANDS.length; i++) if (theta < BANDS[i].hi) return bandInfo(i, theta);
    return bandInfo(BANDS.length - 1, theta);
  }
  function bandInfo(i, theta) {
    var b = BANDS[i], lo = Math.max(b.lo, -2.2), hi = Math.min(b.hi, 4.6);
    var p = Math.max(0, Math.min(1, (theta - lo) / (hi - lo)));
    var cefr = CEFR.filter(function (c) { return c.id === b.cefr; })[0];
    return { id: b.id, cefr: b.cefr, name: b.name, can: b.can, idx: i, progress: p, next: BANDS[i + 1] ? BANDS[i + 1].id : null, color: cefr.color, cefrName: cefr.name };
  }
  function cefrCenter(id) { var c = CEFR.filter(function (x) { return x.id === id; })[0]; return c ? c.c : 0; }

  // Поточна оцінка рівня (або null, якщо ще не визначали і не відповідали).
  function theta(st) { return st.lvl && typeof st.lvl.theta === 'number' ? st.lvl.theta : null; }
  function known(st) { return theta(st) !== null; }
  // Для підбору завдань, коли рівень ще не відомий, вважаємо, що людина починає з нуля.
  function thetaOr(st) { var t = theta(st); return t === null ? -1.5 : t; }

  function noteHistory(L) {
    var d = U.today(), v = Math.round(L.theta * 100);
    var last = L.hist[L.hist.length - 1];
    if (last && last[0] === d) last[1] = v; else L.hist.push([d, v]);
    if (L.hist.length > 120) L.hist = L.hist.slice(-120);
  }

  // Оновити рівень після відповіді. it: { b, c, d }; ok: true/false.
  function update(st, it, ok) {
    if (!it || typeof it.b !== 'number') return;
    var L = st.lvl;
    if (L.theta === null) { L.theta = -1.5; L.n = 0; }
    var c = it.c == null ? 0.25 : it.c, d = it.d == null ? 0.93 : it.d;
    var s = sig(A * (L.theta - it.b));
    var P = c + (d - c) * s;
    var dP = A * s * (1 - s) * (d - c);
    var g = ok ? dP / Math.max(P, 0.02) : -dP / Math.max(1 - P, 0.02);
    var K = Math.max(0.16, Math.min(1.1, 1.4 / (1 + L.n / 10)));
    var step = Math.max(-0.45, Math.min(0.45, K * g));
    L.theta = Math.max(MIN_T, Math.min(MAX_T, L.theta + step));
    L.n++;
    L.t = Date.now();
    noteHistory(L);
  }

  // ---------- тест рівня (CAT) ----------
  var GRID = [];
  for (var gx = MIN_T; gx <= MAX_T + 1e-9; gx += 0.1) GRID.push(Math.round(gx * 10) / 10);

  function Placement(items) {
    var post = GRID.map(function (t) { var z = (t - 0.4) / 2.0; return Math.exp(-0.5 * z * z); });
    var used = {}, log = [];
    norm();
    function norm() { var s = 0; post.forEach(function (v) { s += v; }); post = post.map(function (v) { return v / s; }); }
    function mean() { var m = 0; post.forEach(function (v, i) { m += v * GRID[i]; }); return m; }
    function sd() { var m = mean(), v = 0; post.forEach(function (p, i) { v += p * (GRID[i] - m) * (GRID[i] - m); }); return Math.sqrt(v); }
    function info(b, t) {
      var c = 0.25, d = 0.95, s = sig(A * (t - b)), P = c + (d - c) * s, dP = A * s * (1 - s) * (d - c);
      return dP * dP / (P * (1 - P));
    }
    function next() {
      var m = mean(), best = null, bestV = -1;
      // Перші два питання — простіші, щоб людина з нуля не злякалася.
      if (log.length === 0) m = Math.min(m, -0.6);
      else if (log.length === 1 && !log[0].ok) m = Math.min(m, -1.2);
      items.forEach(function (it) {
        if (used[it.id]) return;
        // невеликий випадковий шум — щоб тест не був однаковим для всіх
        var v = info(it.b, m) * (0.9 + Math.random() * 0.2);
        if (v > bestV) { bestV = v; best = it; }
      });
      return best;
    }
    // ans: 'ok' | 'wrong' | 'skip' («Не знаю»)
    function answer(it, ans) {
      used[it.id] = 1;
      log.push({ id: it.id, b: it.b, ok: ans === 'ok', skip: ans === 'skip' });
      post = post.map(function (p, i) {
        var t = GRID[i], s = sig(A * (t - it.b));
        var P = 0.25 + (0.95 - 0.25) * s;
        var L = ans === 'ok' ? P : ans === 'skip' ? Math.max(0.02, 1 - s * 0.97) : 1 - P;
        return p * L;
      });
      norm();
    }
    function done() {
      var n = log.length;
      if (n >= 20) return true;
      if (n >= 12 && sd() < 0.42) return true;
      // Новачок: шість поспіль «не знаю/неправильно» на простих питаннях — далі мучити немає сенсу.
      if (n >= 6 && log.slice(-6).every(function (l) { return !l.ok; }) && mean() < -1.6) return true;
      return n >= items.length;
    }
    return { next: next, answer: answer, done: done, mean: mean, sd: sd, log: function () { return log; } };
  }

  function applyPlacement(st, t, n) {
    var L = st.lvl;
    L.theta = Math.max(MIN_T, Math.min(MAX_T, t));
    L.n = Math.max(L.n || 0, 14);
    L.placed = Date.now();
    L.t = Date.now();
    noteHistory(L);
  }
  // «Я починаю з нуля» — без тесту.
  function startFromZero(st) {
    var L = st.lvl;
    L.theta = -2.0; L.n = 4; L.t = Date.now();   // placed лишається 0: тест ще не проходили
    noteHistory(L);
  }

  // ---------- інтервальне повторення (схоже на SM-2) ----------
  // grade: 0 — неправильно, 1 — важко (наголос/описка), 2 — добре, 3 — легко.
  function srsReview(st, key, grade) {
    if (!key) return null;
    var r = st.srs[key] || { r: 0, i: 0, e: 250, d: 0, l: 0, t: 0 };
    var today = U.today();
    if (grade <= 0) {
      r.l++; r.r = 0; r.i = 0; r.e = Math.max(130, r.e - 20); r.d = today;
    } else {
      var i;
      if (r.r === 0) i = grade === 3 ? 3 : 1;
      else if (r.r === 1) i = grade === 1 ? 2 : grade === 3 ? 6 : 4;
      else i = Math.round(r.i * r.e / 100 * (grade === 1 ? 0.6 : grade === 3 ? 1.3 : 1));
      if (r.r > 0) i = Math.max(i, r.i + (grade === 1 ? 0 : 1));
      r.i = Math.max(1, Math.min(3650, i));
      r.e = Math.max(130, Math.min(350, r.e + (grade === 1 ? -15 : grade === 3 ? 10 : 0)));
      r.r++;
      r.d = today + r.i;
    }
    r.t = Date.now();
    st.srs[key] = r;
    return r;
  }
  function isDue(r, today) { return !!r && r.d <= (today || U.today()); }
  // Ключі до повторення: спершу найбільш прострочені, потім ті, де найбільше помилок.
  function due(st, filter) {
    var today = U.today(), out = [];
    for (var k in st.srs) {
      if (!Object.prototype.hasOwnProperty.call(st.srs, k)) continue;
      var r = st.srs[k];
      if (r.d <= today && (!filter || filter(k))) out.push(k);
    }
    out.sort(function (a, b) {
      var x = st.srs[a], y = st.srs[b];
      return (x.d - y.d) || (y.l - x.l) || (x.t - y.t);
    });
    return out;
  }
  // 0 — нове, 1 — вчу, 2 — знайоме, 3 — знаю, 4 — вивчено надовго.
  function strength(r) {
    if (!r || !r.t) return 0;
    if (r.r === 0) return 1;
    if (r.i < 4) return 1;
    if (r.i < 14) return 2;
    if (r.i < 45) return 3;
    return 4;
  }
  var STRENGTH = ['нове', 'вчу', 'знайоме', 'знаю', 'вивчено'];
  function nextDueText(r) {
    if (!r) return '';
    var d = r.d - U.today();
    if (d <= 0) return 'повторимо сьогодні';
    if (d === 1) return 'повторимо завтра';
    return 'повторимо через ' + d + ' ' + U.plural(d, 'день', 'дні', 'днів');
  }

  // ---------- щоденні бали ----------
  var XP = { mcq: 10, input: 15, wrong: 3, accent: 12, card: 5, cardNo: 2, storyOk: 10, storyMeh: 5, scene: 30, placement: 50, lesson: 20 };
  function addXp(st, n) {
    if (!n) return 0;
    var d = U.dayStr();
    st.xp[d] = (st.xp[d] || 0) + n;
    return st.xp[d];
  }
  function todayXp(st) { return st.xp[U.dayStr()] || 0; }
  function totalXp(st) { var s = 0; for (var d in st.xp) if (Object.prototype.hasOwnProperty.call(st.xp, d)) s += st.xp[d]; return s; }
  function week(st) {
    var out = [], t = U.today();
    var names = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    for (var i = 6; i >= 0; i--) {
      var ds = U.dayFromNum(t - i);
      out.push({ day: ds, xp: st.xp[ds] || 0, label: names[new Date(ds + 'T12:00:00').getDay()], today: i === 0 });
    }
    return out;
  }

  return {
    CEFR: CEFR, BANDS: BANDS, prob: prob, band: band, cefrCenter: cefrCenter,
    theta: theta, thetaOr: thetaOr, known: known, update: update,
    Placement: Placement, applyPlacement: applyPlacement, startFromZero: startFromZero,
    srsReview: srsReview, isDue: isDue, due: due, strength: strength, STRENGTH: STRENGTH, nextDueText: nextDueText,
    XP: XP, addXp: addXp, todayXp: todayXp, totalXp: totalXp, week: week
  };
})();
