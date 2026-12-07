/* Дрібні допоміжні функції: екранування, розмітка, дати, відмінювання, порівняння відповідей. */
var U = (function () {
  'use strict';

  // Перенести фокус (для екранних читалок і клавіатури). У вбудованій рамці браузер забороняє фокус
  // без дії користувача і пише помилку в консоль, тож там без натискання фокус не чіпаємо.
  function focus(el) {
    if (!el || !el.focus) return;
    try {
      var ua = navigator.userActivation;
      if (ua && !ua.isActive && window.self !== window.top) return;
      el.focus({ preventScroll: true });
    } catch (e) { /* ignore */ }
  }

  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  // Будь-який текст із даних спершу екрануємо — лише потім додаємо власну розмітку.
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; });
  }

  // Дозволена розмітка в текстах — лише **жирний**.
  function md(s) {
    return esc(s).replace(/\*\*([^*]+?)\*\*/g, '<b>$1</b>');
  }

  // Текст питання: ___ — пропуск (після відповіді в ньому показуємо правильний варіант), \n — новий рядок.
  function qtext(s, fill) {
    var h = md(s);
    h = h.replace(/_{3,}/g, function () {
      return fill != null
        ? '<span class="blank filled">' + esc(fill) + '</span>'
        : '<span class="blank" role="img" aria-label="пропуск"></span>';
    });
    return h.replace(/\n/g, '<br>');
  }

  // Речення з заповненим пропуском як простий текст (для озвучки й розбору).
  function filled(s, fill) {
    return String(s || '').replace(/_{3,}/g, fill || '').replace(/\n/g, ' ');
  }

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sample(a, n) { return shuffle(a).slice(0, n); }
  function pick(a) { return a.length ? a[Math.floor(Math.random() * a.length)] : undefined; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function uniq(a) {
    var seen = {}, out = [];
    a.forEach(function (x) { var k = typeof x + ':' + x; if (!seen[k]) { seen[k] = 1; out.push(x); } });
    return out;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // Локальна дата у форматі РРРР-ММ-ДД (не toISOString — та дає дату за UTC).
  function dayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  // Номер дня для підрахунку різниці між датами.
  function dayNum(str) {
    var p = String(str).split('-');
    return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5);
  }
  function today() { return dayNum(dayStr()); }
  function dayFromNum(n) {
    var d = new Date(n * 864e5);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }

  // Українські форми множини: 1 питання / 2 питання / 5 питань.
  function plural(n, f1, f2, f5) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return f5;
    if (b > 1 && b < 5) return f2;
    if (b === 1) return f1;
    return f5;
  }

  function nq(n) { return n + ' ' + plural(n, 'питання', 'питання', 'питань'); }

  function fmtDur(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + pad(s);
  }

  var MONTHS = ['січ.', 'лют.', 'бер.', 'квіт.', 'трав.', 'черв.', 'лип.', 'серп.', 'вер.', 'жовт.', 'лист.', 'груд.'];

  function fmtDate(t, withTime) {
    var d = new Date(t);
    var s = d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
    return withTime === false ? s : s + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function ago(t) {
    if (!t) return 'ще не робили';
    var days = dayNum(dayStr()) - dayNum(dayStr(new Date(t)));
    if (days <= 0) return 'сьогодні';
    if (days === 1) return 'вчора';
    return days + ' ' + plural(days, 'день', 'дні', 'днів') + ' тому';
  }

  function pct(a, b) { return b ? Math.round(a * 100 / b) : 0; }

  // ---------- порівняння відповідей ----------
  // Без наголосів, але ñ лишається ñ (año ≠ ano).
  function noAccents(s) {
    var t = String(s || '');
    try { t = t.normalize('NFD').replace(/([nN])̃/g, function (m, n) { return n === 'n' ? 'ñ' : 'Ñ'; }).replace(/[̀-ͯ]/g, ''); }
    catch (e) { /* старі браузери: залишаємо як є */ }
    return t;
  }
  // Для порівняння: малі літери, без розділових знаків і зайвих пробілів.
  function normText(s) {
    return String(s || '').toLowerCase().replace(/[¿?¡!.,;:"«»“”()…\-–—]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  // Відстань Левенштейна (для пошуку дрібних описок).
  function lev(a, b) {
    a = String(a); b = String(b);
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }
  // Оцінка введеної відповіді: 'ok' — точно; 'accent' — правильно, але без / з неправильним наголосом;
  // 'typo' — одна описка в довгому слові; 'no' — неправильно.
  function grade(input, accepted) {
    var a = normText(input);
    if (!a) return { verdict: 'no', match: accepted[0] };
    for (var i = 0; i < accepted.length; i++) if (normText(accepted[i]) === a) return { verdict: 'ok', match: accepted[i] };
    for (i = 0; i < accepted.length; i++) {
      if (noAccents(normText(accepted[i])) === noAccents(a)) return { verdict: 'accent', match: accepted[i] };
    }
    for (i = 0; i < accepted.length; i++) {
      var t = noAccents(normText(accepted[i]));
      if (t.length >= 7 && lev(t, noAccents(a)) === 1) return { verdict: 'typo', match: accepted[i] };
    }
    return { verdict: 'no', match: accepted[0] };
  }
  // Розбір сказаного (розпізнавання мовлення): які слова збіглися.
  function wordMatch(target, said) {
    var t = normText(target).split(' ').filter(Boolean);
    var s = noAccents(normText(said)).split(' ').filter(Boolean);
    var used = {}, hit = 0;
    var words = t.map(function (w) {
      var plain = noAccents(w), ok = false;
      for (var i = 0; i < s.length; i++) {
        if (!used[i] && (s[i] === plain || (plain.length > 4 && lev(s[i], plain) <= 1))) { used[i] = 1; ok = true; break; }
      }
      if (ok) hit++;
      return { w: w, ok: ok };
    });
    return { words: words, score: t.length ? Math.round(hit * 100 / t.length) : 0 };
  }

  // Плавний підрахунок числа (наприклад, XP у підсумку).
  function countUp(el, to, ms) {
    if (!el) return;
    var from = 0, start = 0;
    ms = ms || 700;
    if (!window.requestAnimationFrame || (window.App && !App.animations())) { el.textContent = String(to); return; }
    function step(t) {
      if (!start) start = t;
      var k = Math.min(1, (t - start) / ms);
      k = 1 - Math.pow(1 - k, 3);
      el.textContent = String(Math.round(from + (to - from) * k));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // Привітання за іспанським розпорядком дня (обід о 14–15, вечеря о 21).
  function greeting(d) {
    var h = (d || new Date()).getHours();
    if (h >= 6 && h < 14) return { es: '¡Buenos días!', ua: 'Доброго ранку' };
    if (h >= 14 && h < 21) return { es: '¡Buenas tardes!', ua: 'Добрий день' };
    return { es: '¡Buenas noches!', ua: 'Добрий вечір' };
  }

  return {
    esc: esc, md: md, qtext: qtext, filled: filled, shuffle: shuffle, sample: sample, pick: pick, clamp: clamp, uniq: uniq, pad: pad,
    dayStr: dayStr, dayNum: dayNum, today: today, dayFromNum: dayFromNum, plural: plural, nq: nq,
    fmtDur: fmtDur, fmtDate: fmtDate, ago: ago, pct: pct, focus: focus,
    noAccents: noAccents, normText: normText, lev: lev, grade: grade, wordMatch: wordMatch, countUp: countUp, greeting: greeting
  };
})();
