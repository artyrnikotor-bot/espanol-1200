/* Дрібні допоміжні функції: екранування, розмітка, дати, відмінювання. */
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

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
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

  return {
    esc: esc, md: md, qtext: qtext, shuffle: shuffle, pad: pad,
    dayStr: dayStr, dayNum: dayNum, plural: plural, nq: nq,
    fmtDur: fmtDur, fmtDate: fmtDate, ago: ago, pct: pct, focus: focus
  };
})();
