/* Екрани додатка в стилі iOS 7–8: панель вкладок (Шлях · Тренування · Історії · Прогрес · Налаштування),
   згруповані таблиці, підсумок заняття, результат іспиту й тесту рівня, теми, теорія, помилки, обране.
   Екран завдання — у quiz-view.js, тренажери — у train.js, історії — у story.js, бекап — у backup.js, вхід — у google.js. */
var Screens = (function () {
  'use strict';
  var A = {};

  function st() { return Store.get(); }

  // ---------- спільні шматки розмітки ----------

  // Навігаційна панель: { title, sub, back: true | 'Назва', backAct, left, right, prog, cls, id, focus }
  function nav(o) {
    var left = o.left || '';
    if (!left && o.back) {
      var label = o.back === true ? Router.prevTitle() : o.back;
      left = '<button type="button" class="nav-back" data-act="' + (o.backAct || 'back') + '" aria-label="Назад: ' + U.esc(label) + '">' +
        ICONS.chevBack + '<span>' + U.esc(label) + '</span></button>';
    }
    return '<header class="nav' + (o.cls ? ' ' + o.cls : '') + '"' + (o.id ? ' id="' + o.id + '"' : '') + '><div class="nav-in">' +
      '<div class="nav-l">' + left + '</div>' +
      '<h1 class="nav-t"' + (o.focus ? ' data-focus tabindex="-1"' : '') + '>' + U.esc(o.title || '') + (o.sub ? '<small>' + o.sub + '</small>' : '') + '</h1>' +
      '<div class="nav-r">' + (o.right || '') + '</div></div>' +
      (typeof o.prog === 'number' ? '<div class="nav-prog" role="presentation"><i style="width:' + Math.max(0, Math.min(100, o.prog)) + '%"></i></div>' : '') +
      '</header>';
  }

  function btn(label, act, kind, attrs, icon) {
    return '<button type="button" class="btn btn-' + (kind || 'ghost') + '" data-act="' + act + '"' + (attrs || '') + '>' + (icon || '') + '<span>' + label + '</span></button>';
  }

  function ib(act, icon, label, attrs) {
    return '<button type="button" class="nav-btn nav-ico" data-act="' + act + '" aria-label="' + U.esc(label) + '"' + (attrs || '') + '>' + icon + '</button>';
  }

  function pbar(p, cls) {
    return '<div class="pbar' + (cls ? ' ' + cls : '') + '" role="presentation"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>';
  }

  function sw(key, on, label) {
    return '<button type="button" class="switch" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + U.esc(label) + '" data-act="toggle" data-k="' + key + '"></button>';
  }

  function seg(key, opts, label) {
    var cur = st().settings[key];
    return '<div class="seg" role="group" aria-label="' + U.esc(label) + '">' + opts.map(function (o) {
      return '<button type="button" data-act="set" data-k="' + key + '" data-v="' + U.esc(String(o[0])) + '" aria-pressed="' + (cur === o[0] ? 'true' : 'false') + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  function icon(name, color, extra) {
    return '<span class="ic ic-' + (color || 'gray') + (extra ? ' ' + extra : '') + '" aria-hidden="true">' + (ICONS[name] || name || '') + '</span>';
  }

  // Рядок таблиці: { act, attrs, ic, color, icHtml, t, s, v, badge, bcls, right, pbar, pcls, cls, chev }
  function cell(o) {
    var tag = o.act ? 'button' : 'div';
    var ic = o.icHtml || (o.ic ? icon(o.ic, o.color) : '');
    return '<' + tag + (o.act ? ' type="button" data-act="' + o.act + '"' : '') + ' class="cell' + (ic ? ' has-ic' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (o.attrs || '') + '>' +
      ic + '<span class="cell-b"><span class="cell-t">' + o.t + '</span>' + (o.s ? '<span class="cell-s">' + o.s + '</span>' : '') +
      (typeof o.pbar === 'number' ? pbar(o.pbar, o.pcls) : '') + '</span>' +
      (o.badge ? '<span class="badge' + (o.bcls ? ' ' + o.bcls : '') + '">' + o.badge + '</span>' : '') +
      (o.v !== undefined && o.v !== null && o.v !== '' ? '<span class="cell-v">' + o.v + '</span>' : '') + (o.right || '') +
      (o.act && o.chev !== false ? '<span class="chev" aria-hidden="true"></span>' : '') + '</' + tag + '>';
  }

  function group(title, cells, foot, cls) {
    if (!cells) return '';
    return '<section class="group' + (cls ? ' ' + cls : '') + '">' + (title ? '<h2 class="group-h">' + title + '</h2>' : '') +
      '<div class="cells">' + cells + '</div>' + (foot ? '<p class="group-f">' + foot + '</p>' : '') + '</section>';
  }

  function segCell(label, ctrl, note) {
    return '<div class="cell col"><span class="cell-t">' + label + '</span>' + ctrl + (note ? '<span class="cell-s">' + note + '</span>' : '') + '</div>';
  }

  function empty(ic, color, title, text, action) {
    return '<div class="empty">' + icon(ic, color) + '<h2>' + U.esc(title) + '</h2><p>' + U.esc(text) + '</p>' + (action || '') + '</div>';
  }

  // Кільце прогресу (SVG); заповнюється з анімацією після показу екрана.
  function ring(p, size, stroke, color, cls) {
    var r = (size - stroke) / 2, C = 2 * Math.PI * r, off = C * (1 - Math.max(0, Math.min(1, p))), h = size / 2;
    return '<svg class="ring' + (cls ? ' ' + cls : '') + '" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true" focusable="false">' +
      '<g transform="rotate(-90 ' + h + ' ' + h + ')"><circle class="rt" cx="' + h + '" cy="' + h + '" r="' + r + '" stroke-width="' + stroke + '"/>' +
      '<circle class="rv" cx="' + h + '" cy="' + h + '" r="' + r + '" stroke-width="' + stroke + '" stroke="' + color + '" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-off="' + off.toFixed(1) + '"/></g></svg>';
  }

  function say(text, cls) {
    return '<button type="button" class="say tts' + (cls ? ' ' + cls : '') + '" data-act="say" data-say="' + U.esc(text) + '" aria-label="Озвучити: ' + U.esc(text) + '">' + ICONS.speaker + '</button>';
  }

  function banner(kind, ic, color, title, text, action, closeAct) {
    return '<div class="banner' + (kind ? ' ' + kind : '') + '" role="note">' + icon(ic, color) +
      '<div class="bn-b"><b>' + U.esc(title) + '</b><p>' + U.esc(text) + '</p>' + (action || '') + '</div>' +
      (closeAct ? '<button type="button" class="x" data-act="' + closeAct + '" aria-label="Закрити">' + ICONS.close + '</button>' : '') + '</div>';
  }

  // Після показу екрана: смужки, кільця, маркер шкали й числа «доїжджають» до своїх значень.
  function animateIn(root) {
    root = root || Router.page();
    if (!root) return;
    function each(sel, fn) { Array.prototype.forEach.call(root.querySelectorAll(sel), fn); }
    function apply() {
      each('[data-w]', function (el) { el.style.width = el.getAttribute('data-w') + '%'; });
      each('[data-off]', function (el) { el.style.strokeDashoffset = el.getAttribute('data-off'); });
      each('[data-left]', function (el) { el.style.left = el.getAttribute('data-left') + '%'; });
    }
    each('[data-count]', function (el) { U.countUp(el, +el.getAttribute('data-count'), 900); });
    if (!App.animations() || !window.requestAnimationFrame) { apply(); return; }
    requestAnimationFrame(function () { requestAnimationFrame(apply); });
  }

  // Шкала рівнів A1…C2 з маркером.
  var EDGES = [-2.2, -0.4, 0.8, 2.0, 3.2, 3.8, 4.6];
  function scalePos(th) {
    if (th === null || th === undefined) return 0;
    for (var i = 0; i < 6; i++) {
      if (th < EDGES[i + 1] || i === 5) {
        var f = Math.max(0, Math.min(1, (th - EDGES[i]) / (EDGES[i + 1] - EDGES[i])));
        return Math.max(1, Math.min(99, (i + f) / 6 * 100));
      }
    }
    return 0;
  }
  function scaleHtml(th) {
    var b = Learn.band(th), on = b ? ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(b.cefr) : -1;
    return '<div class="scale" role="img" aria-label="' + (b ? 'Рівень ' + b.id + ' на шкалі від A1 до C2' : 'Рівень ще не визначено') + '">' +
      Learn.CEFR.map(function (c, i) { return '<i' + (i <= on ? ' class="on" style="--c:' + c.color + '"' : '') + '></i>'; }).join('') +
      (b ? '<span class="marker" data-left="' + scalePos(th).toFixed(1) + '" style="left:0;border-color:' + b.color + '"></span>' : '') + '</div>' +
      '<div class="scale-l" aria-hidden="true">' + Learn.CEFR.map(function (c, i) { return i === on ? '<b>' + c.id + '</b>' : '<span>' + c.id + '</span>'; }).join('') + '</div>';
  }
  function shade(hex) {
    var n = parseInt(String(hex).slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function d(v) { return Math.max(0, Math.round(v * 0.72)); }
    return 'rgb(' + d(r) + ',' + d(g) + ',' + d(b) + ')';
  }
  function badgeBg(color) { return 'background:linear-gradient(160deg,' + color + ',' + shade(color) + ')'; }

  // ---------- панель вкладок ----------
  var TABS = [
    ['home', 'tabPath', 'Шлях'], ['train', 'tabTrain', 'Тренування'], ['story', 'tabStory', 'Історії'],
    ['progress', 'tabProgress', 'Прогрес'], ['settings', 'tabSettings', 'Налаштування']
  ];
  function tabbar(cur) {
    var due = Learn.due(st()).length;
    return TABS.map(function (t) {
      var on = cur === t[0];
      var badge = t[0] === 'train' && due ? '<span class="tab-badge"><span class="sr">На повторення: </span>' + (due > 99 ? '99+' : due) + '</span>' : '';
      return '<button type="button" class="tab' + (on ? ' on' : '') + '" data-act="tab" data-tab="' + t[0] + '"' + (on ? ' aria-current="page"' : '') + '>' +
        '<span class="tab-i">' + ICONS[t[1]] + badge + '</span><span class="tab-l">' + t[2] + '</span></button>';
    }).join('');
  }
  A.tab = function (el) { Router.tab(el.getAttribute('data-tab')); };

  // ---------- «Шлях» (головна) ----------
  function resumable(s) {
    var r = s.resume;
    return r && r.i < r.ids.length && Items.known(r.ids).length ? r : null;
  }
  function nextAction(s) {
    var r = resumable(s);
    if (r) { var ri = QuizView.resumeInfo(r); return { label: 'Продовжити', sub: ri.title + ' · ' + ri.sub }; }
    if (!Learn.known(s)) return { label: 'Визначити мій рівень', sub: 'Адаптивний тест · до 20 питань · 5 хвилин' };
    var due = Learn.due(s).length, b = Learn.band(Learn.theta(s));
    return { label: 'Розумне тренування', sub: due ? '12 завдань · ' + due + ' на повторення' : '12 завдань під рівень ' + b.id };
  }
  A.continue = function () {
    var s = st(), r = resumable(s);
    if (r) { QuizView.resume(r); return; }
    if (!Learn.known(s)) { QuizView.startPlacement(); return; }
    QuizView.startSmart();
  };

  function needBackup(s) {
    var ids = Object.keys(s.answers);
    if (!ids.length || GoogleProgress.backedUpRecently() || GoogleProgress.signedIn()) return false;
    var ref = s.lastBackupAt;
    if (!ref) {
      ref = Date.now();
      ids.forEach(function (id) { var t = s.answers[id].t; if (t && t < ref) ref = t; });
    }
    var week = 7 * 864e5, now = Date.now();
    return now - ref > week && now - (s.meta.backupHiddenAt || 0) > week;
  }

  function banners() {
    var s = st(), out = '';
    var g = GoogleProgress.banner();
    if (g) {
      out += banner('warn', 'backup', 'orange', g.title, g.text,
        '<button type="button" class="link" data-act="' + g.act + '"' + (g.to ? ' data-to="' + g.to + '"' : '') + '>' + U.esc(g.label) + '</button>', g.close || null);
    }
    if (!Store.isPersistent()) {
      out += banner('warn', 'warn', 'red', 'Прогрес у цьому браузері не зберігається',
        'Після закриття сторінки відповіді зникнуть. Перед виходом зробіть експорт коду прогресу.',
        '<button type="button" class="link" data-act="go" data-to="backup">Відкрити бекап</button>', null);
    }
    if (App.newTopics.length) {
      var names = App.newTopics.map(function (id) { var t = Engine.topicById[id]; return t ? '«' + t.title + '»' : ''; }).filter(Boolean).join(', ');
      out += banner('', 'sparkle', 'blue', 'Додано нові теми', names, null, 'dismissNew');
    }
    if (needBackup(s)) {
      out += banner('', 'backup', 'teal', 'Зробіть бекап прогресу', 'Останній бекап: ' + U.ago(s.lastBackupAt) + '. Це займе пів хвилини.',
        '<button type="button" class="link" data-act="go" data-to="backup">Зробити бекап</button>', 'dismissBackup');
    }
    return out;
  }
  A.dismissNew = function () {
    st().meta.knownTopics = Engine.topics.map(function (t) { return t.id; });
    App.newTopics = [];
    Store.save();
    Router.refresh();
  };
  A.dismissBackup = function () {
    st().meta.backupHiddenAt = Date.now();
    Store.save();
    Router.refresh();
  };

  // Підпис рівня за європейською шкалою без повтору назви: «Рівень A1», «Рівень A1 · Початковий».
  function cefrLine(b) {
    if (b.id === 'A0') return 'Шлях до A1';
    return 'Рівень ' + b.cefr + (b.cefrName !== b.name ? ' · ' + b.cefrName : '');
  }
  function hs(ic, value, label, count) {
    return '<div class="hs">' + ic.replace('<svg ', '<svg class="fl" ') + '<span class="hs-v"><b' + (count ? ' data-count="' + count + '"' : '') + '>' + value + '</b><span>' + label + '</span></span></div>';
  }

  function goalCell(s, act) {
    var goal = s.settings.goal || 50, xp = Learn.todayXp(s), done = xp >= goal;
    return cell({
      act: act, attrs: act === 'tab' ? ' data-tab="progress"' : '',
      icHtml: '<span class="goal-ic">' + ring(xp / goal, 29, 4, done ? 'var(--green)' : 'var(--orange)', 'light') + '</span>',
      t: 'Ціль дня', s: done ? 'Виконано! ' + xp + ' XP — так тримати' : xp + ' з ' + goal + ' XP · ще ' + (goal - xp) + ' XP',
      v: done ? '<span class="ok-t">' + ICONS.check + '</span>' : Math.round(xp * 100 / goal) + '%'
    });
  }

  function renderHome() {
    var s = st(), th = Learn.theta(s), b = Learn.band(th), g = U.greeting();
    var goal = s.settings.goal || 50, xp = Learn.todayXp(s), streak = Engine.streak(s), ws = Items.wordStats(s), nx = nextAction(s);
    var lvl = b
      ? '<div class="hero-lvl"><span class="hero-big">' + b.id + '</span><span class="hero-name">' + U.esc(b.name) + '<small>' + U.esc(cefrLine(b)) + '</small></span></div>' +
        '<div class="hero-prog" role="presentation"><i data-w="' + Math.round(b.progress * 100) + '" style="width:0"></i></div>' +
        '<p class="hero-next">' + (b.next ? 'До рівня ' + b.next + ': ' + Math.round(b.progress * 100) + '%' : 'Найвищий рівень — <span lang="es">¡enhorabuena!</span>') + '</p>'
      : '<div class="hero-lvl"><span class="hero-big">?</span><span class="hero-name">Рівень ще не визначено<small>Пройдіть короткий тест — і завдання підлаштуються під вас</small></span></div>';
    var hero = '<div class="hero-wrap"><section class="hero"><div class="hero-in">' +
      '<p class="hero-hi"><b lang="es">' + g.es + '</b> ' + g.ua + '</p>' + lvl +
      '<div class="hero-stats">' +
      hs(ICONS.flame, streak, U.plural(streak, 'день', 'дні', 'днів') + ' поспіль', streak) +
      hs(ICONS.bolt, xp + '<small>/' + goal + '</small>', 'XP сьогодні') +
      hs(ICONS.cards, ws.learned, U.plural(ws.learned, 'слово', 'слова', 'слів') + ' вивчено', ws.learned) + '</div>' +
      '<button type="button" class="hero-go" data-act="continue"><span class="go-b"><b>' + nx.label + '</b><small>' + U.esc(nx.sub) + '</small></span>' +
      '<span class="go-i">' + ICONS.play + '</span></button>' +
      '</div></section></div>';

    var due = Learn.due(s).length, areas = Items.weakAreas(s);
    var today = goalCell(s, 'tab') +
      cell({ act: 'srs', ic: 'repeat', color: 'orange', t: 'Повторення', s: due ? 'Слова, дієслова й питання, які саме час освіжити' : 'На сьогодні все повторено', badge: due ? String(due) : null });
    if (areas.length) {
      today += cell({ act: 'go', attrs: ' data-to="weak"', ic: 'weak', color: 'red', t: 'Слабкі місця', s: U.esc(areas.slice(0, 2).map(function (a) { return a.title; }).join(' · ')) });
    }
    var sc = window.Story && Story.nextScene ? Story.nextScene(s) : null;
    if (sc) {
      today += cell({ act: 'scene', attrs: ' data-id="' + U.esc(sc.id) + '"', icHtml: '<span class="ic ic-purple ic-emoji" aria-hidden="true">' + sc.emoji + '</span>',
        t: 'Історія: ' + U.esc(sc.title), s: 'Нове життя в Іспанії · ' + U.esc(sc.chapter) });
    }

    var rec = Engine.recommended(s), course = '';
    if (rec) {
      var ts = Engine.topicStats(rec.id, s);
      course += cell({ act: 'topic', attrs: ' data-id="' + U.esc(rec.id) + '"', icHtml: '<span class="ic ic-blue ic-num" aria-hidden="true">' + rec.order + '</span>',
        t: U.esc(rec.title) + ' <span class="pill pill-blue">далі</span>', s: U.esc(rec.description), pbar: U.pct(ts.learned, ts.total) });
    }
    var doneTopics = Engine.topics.filter(function (t) { return Engine.topicStats(t.id, s).status === 'done'; }).length;
    course += cell({ act: 'go', attrs: ' data-to="topics"', ic: 'topics', color: 'blue', t: 'Усі теми', s: 'Пройдено ' + doneTopics + ' з ' + Engine.topics.length });
    var thCount = Engine.topics.filter(function (t) { return Engine.theory[t.id]; }).length;
    var readCount = Engine.topics.filter(function (t) { return Engine.theory[t.id] && s.theoryRead.indexOf(t.id) >= 0; }).length;
    course += cell({ act: 'go', attrs: ' data-to="theory"', ic: 'book', color: 'teal', t: 'Теорія', s: thCount ? 'Прочитано ' + readCount + ' з ' + thCount + ' уроків' : 'Уроки готуються' });

    var mist = Engine.mistakesIds(s).length, fav = Engine.favoritesIds(s).length;
    var more = cell({ act: 'exam', ic: 'exam', color: 'purple', t: 'Іспит', s: '20 питань з усіх тем, не більше двох помилок' }) +
      cell({ act: 'go', attrs: ' data-to="mistakes"', ic: 'mistakes', color: 'red', t: 'Мої помилки', badge: mist ? String(mist) : null, v: mist ? '' : 'немає' }) +
      cell({ act: 'go', attrs: ' data-to="favorites"', ic: 'star', color: 'yellow', t: 'Обране', v: fav ? String(fav) : 'порожньо' });

    return nav({ title: 'Español', focus: true }) + hero +
      '<div class="pg">' + banners() +
      group('Сьогодні', today) + group('Курс', course) + group('Перевірка', more) +
      '<p class="foot">' + U.esc(GoogleProgress.storageNote()) + '<br>Версія ' + U.esc(App.version()) + '</p></div>';
  }

  A.go = function (el) { Router.go(el.getAttribute('data-to')); };
  A.back = function () { Router.back(); };
  A.done = function () { Router.back(true); };
  A.home = function () { Router.home(); };
  A.exam = function () { QuizView.startExam(); };
  A.srs = function () { QuizView.startSrs(); };
  A.smart = function () { QuizView.startSmart(); };
  A.topic = function (el) { Router.go('topic', { id: el.getAttribute('data-id') }); };
  A.scene = function (el) { if (window.Story) Story.open(el.getAttribute('data-id')); };
  A.placement = function () {
    var s = st();
    if (!Learn.known(s)) { QuizView.startPlacement(); return; }
    UI.confirm(s.lvl.placed ? 'Пройти тест рівня ще раз?' : 'Пройти тест рівня?', 'До 20 питань, близько 5 хвилин. Оцінка рівня оновиться за результатом.', 'Почати тест', 'Скасувати')
      .then(function (yes) { if (yes) QuizView.startPlacement(); });
  };

  // ---------- перший вхід: звідки починаємо ----------
  function renderOnboard() {
    var g = U.greeting();
    function opt(act, ic, color, t, d) {
      return '<button type="button" class="onb-opt" data-act="' + act + '">' + icon(ic, color, 'ic-lg') +
        '<span class="onb-b"><b>' + t + '</b><span>' + d + '</span></span><span class="chev" aria-hidden="true"></span></button>';
    }
    return '<div class="pg onb"><div class="onb-top"><span class="app-icon">' + ICONS.logo + '</span>' +
      '<h1 data-focus tabindex="-1"><span lang="es">¡Bienvenido!</span></h1>' +
      '<p>' + g.ua + '! Звідки почнемо? Завдання, пояснення й історії підлаштуються під ваш рівень і змінюватимуться разом із вами.</p></div>' +
      '<div class="onb-opts stagger">' +
      opt('onbZero', 'sparkle', 'green', 'Я починаю з нуля', 'Почнемо з привітань, вимови й перших слів. Пояснення — простими словами.') +
      opt('onbTest', 'target', 'blue', 'Я вже трохи знаю', 'Адаптивний тест визначить рівень від A1 до C2: до 20 питань, близько 5 хвилин.') +
      '</div>' +
      '<p class="note">Рівень можна будь-коли уточнити в «Налаштуваннях». Він також оновлюється після кожної відповіді.</p></div>';
  }
  function finishOnboard(msg) {
    st().meta.welcomed = true;
    Store.save();
    Router.start('home', {}, 'fade');
    if (msg) setTimeout(function () { UI.hud(msg, 'check'); }, 250);
  }
  A.onbZero = function () {
    Learn.startFromZero(st());
    finishOnboard('Почнімо з нуля!');
  };
  A.onbTest = function () { QuizView.startPlacement(); };

  // ---------- результат тесту рівня ----------
  function renderLevel(p) {
    var b = Learn.band(p.theta), wrong = (p.log || []).filter(function (l) { return !l.ok; });
    var acc = p.sd ? (p.sd < 0.45 ? 'Оцінка точна' : p.sd < 0.7 ? 'Оцінка приблизна — уточниться під час занять' : 'Оцінка орієнтовна — уточниться після кількох занять') : '';
    var review = wrong.slice(0, 8).map(function (l) {
      var it = Items.resolve(l.id);
      if (!it || !it.p) return '';
      var P = it.p, pick = l.pick;
      return '<div class="cell col review">' +
        '<span class="cell-t">' + U.qtext(P.q, P.a[0]) + '</span>' +
        (typeof pick === 'number' && pick !== 4 && P.a[pick] ? '<span class="cell-s bad-t">' + ICONS.cross + ' Ваша відповідь: <span lang="es">' + U.esc(P.a[pick]) + '</span></span>' : '<span class="cell-s">Ви обрали «Не знаю»</span>') +
        '<span class="cell-s ok-t">' + ICONS.check + ' <span lang="es">' + U.esc(P.a[0]) + '</span></span>' +
        (P.why ? '<span class="cell-s">' + U.md(P.why) + '</span>' : '') + '</div>';
    }).join('');
    return nav({ title: 'Ваш рівень', right: '<button type="button" class="nav-btn b" data-act="levelDone">Готово</button>' }) +
      '<div class="pg"><div class="lvl-hero">' +
      '<div class="lvl-badge" style="' + badgeBg(b.color) + '"><b>' + b.id + '</b><span>' + U.esc(cefrLine(b)) + '</span></div>' +
      '<h1 data-focus tabindex="-1">' + U.esc(b.name) + '</h1><p>' + U.esc(b.can) + '</p>' +
      (p.xp ? '<div class="xp-burst">' + ICONS.bolt + '+' + p.xp + ' XP</div>' : '') + '</div>' +
      scaleHtml(p.theta) +
      '<p class="note">' + U.esc(acc) + (p.n ? ' · ' + p.n + ' ' + U.plural(p.n, 'питання', 'питання', 'питань') : '') + '</p>' +
      group('Що далі', cell({ cls: 'col', t: 'Завдання тепер підібрані під рівень ' + b.id, s: 'Розумне тренування поєднує повторення, ваші помилки й нове. Складність і глибина пояснень змінюються після кожної відповіді.' })) +
      (review ? group('Варто підтягнути', review) : '') +
      '<div class="wrap stack">' + btn('Почати навчання', 'levelDone', 'primary', '', ICONS.play) + btn('Пройти тест ще раз', 'placement', 'ghost') + '</div></div>';
  }
  A.levelDone = function () {
    if (Router.root() === 'onboard') { finishOnboard(''); return; }
    Router.back(true);
  };

  // ---------- підсумок заняття ----------
  function keyLine(key) {
    var it = Items.resolve(key);
    if (!it) return null;
    if (it.t === 'q') {
      var ans = it.q.answers[it.q.correct];
      // Якщо в питанні немає пропуску, правильну відповідь показуємо окремим рядком.
      return { t: U.qtext(it.q.question, ans), s: /_{3,}/.test(it.q.question) ? '' : '<span class="ok-t">✓ ' + Engine.answerHtml(it.q) + '</span>' };
    }
    if (it.t === 'w') return { t: '<span lang="es">' + U.esc(it.w.es) + '</span> — ' + U.esc(it.w.ua), s: '<span lang="es">' + U.esc(it.w.ex) + '</span>' };
    if (it.t === 'c') return { t: '<span lang="es">' + U.esc(it.target) + '</span>', s: U.esc(it.vb.v + ' · ' + Conj.tense(it.tense).name) };
    return null;
  }
  var lastWrong = [];
  function renderSummary(p) {
    var s = st(), total = p.total || (p.ok + p.bad), pc = U.pct(p.ok, total);
    var verdict = pc >= 90 ? '¡Excelente!' : pc >= 70 ? '¡Muy bien!' : pc >= 50 ? '¡Bien!' : 'Є над чим попрацювати';
    var t = p.topic ? Engine.topicById[p.topic] : null;
    var lvl = '';
    if (typeof p.theta1 === 'number') {
      var b1 = Learn.band(p.theta1), b0 = typeof p.theta0 === 'number' ? Learn.band(p.theta0) : null;
      var up = b0 && b1.idx > b0.idx, down = b0 && b1.idx < b0.idx;
      lvl = cell({
        icHtml: '<span class="ic ic-blue ic-num" aria-hidden="true">' + b1.cefr + '</span>',
        t: up ? 'Новий рівень: ' + b1.id + ' 🎉' : 'Рівень ' + b1.id + ' · ' + U.esc(b1.name),
        s: up ? 'Було ' + b0.id + '. Завдання стануть трохи складнішими.' : down ? 'Було ' + b0.id + '. Нічого страшного — закріпимо основи.' : (b1.next ? 'До ' + b1.next + ': ' + Math.round(b1.progress * 100) + '%' : 'Найвищий рівень'),
        pbar: Math.round(b1.progress * 100)
      });
    }
    var wrongKeys = (p.wrong || []).filter(function (k) { return !!Items.resolve(k); });
    var wl = wrongKeys.slice(0, 12).map(function (k) {
      var L = keyLine(k);
      return L ? '<div class="cell col review"><span class="cell-t">' + L.t + '</span>' + (L.s ? '<span class="cell-s">' + L.s + '</span>' : '') + '</div>' : '';
    }).join('');
    var acts = '';
    if (p.mode === 'topic' && t) {
      var ts = Engine.topicStats(t.id, s), nx = Engine.nextTopic(t.id), id = ' data-id="' + U.esc(t.id) + '"';
      if (ts.status === 'done') verdict = 'Тему пройдено!';
      if (ts.wrong) acts += btn('Повторити помилки теми (' + ts.wrong + ')', 'reviewTopic', 'primary', id, ICONS.mistakes);
      if (Engine.theory[t.id]) acts += btn('Теорія теми', 'lesson', 'ghost', id, ICONS.book);
      if (nx) acts += btn('Наступна тема: ' + U.esc(nx.title), 'nextTopic', ts.wrong ? 'ghost' : 'primary', ' data-id="' + U.esc(nx.id) + '"');
    } else if (p.mode === 'mistakes' || p.mode === 'review') {
      var left = Engine.mistakesIds(s, p.topic || null).length;
      if (left) acts += btn('Пройти помилки ще раз (' + left + ')', p.mode === 'review' ? 'reviewTopic' : (p.topic ? 'mistakesTopic' : 'mistakesAll'), 'primary', p.topic ? ' data-id="' + U.esc(p.topic) + '"' : '', ICONS.mistakes);
    } else if (wrongKeys.length) {
      acts += btn('Попрацювати над помилками (' + wrongKeys.length + ')', 'fixWrong', 'primary', '', ICONS.mistakes);
    }
    var againModes = { smart: 1, srs: 1, weak: 1, listen: 1, dict: 1, speak: 1, conj: 1 };
    if (againModes[p.mode]) acts += btn(p.mode === 'smart' ? 'Ще одне заняття' : 'Ще раз', 'again', wrongKeys.length ? 'ghost' : 'primary', ' data-mode="' + p.mode + '"', ICONS.play);
    else if (p.mode === 'favorites') acts += btn('Пройти обране ще раз', 'favAll', 'ghost', '', ICONS.play);
    acts += btn('Готово', 'done', 'ghost');
    lastWrong = wrongKeys;
    var color = pc >= 70 ? 'var(--green)' : pc >= 50 ? 'var(--orange)' : 'var(--red)';
    return nav({ title: p.title || 'Підсумок', right: '<button type="button" class="nav-btn b" data-act="done">Готово</button>' }) +
      '<div class="pg"><div class="result-hero"><div class="big-ring">' + bigRing(pc, color) +
      '<span><b data-count="' + pc + '">' + pc + '</b>%</span></div>' +
      '<h1 data-focus tabindex="-1">' + verdict + '</h1><p>Правильно ' + p.ok + ' з ' + total + '</p>' +
      (p.xp ? '<div class="xp-burst">' + ICONS.bolt + '+' + p.xp + ' XP</div>' : '') + '</div>' +
      group('', goalCell(s, '') + lvl) +
      (wl ? group('Помилки — запам’ятайте правильно', wl, wrongKeys.length > 12 ? 'І ще ' + (wrongKeys.length - 12) : '') : '') +
      '<div class="wrap stack">' + acts + '</div></div>';
  }
  function bigRing(pc, color) {
    var C = 2 * Math.PI * 65;
    return '<svg viewBox="0 0 150 150" aria-hidden="true" focusable="false"><circle class="rt" cx="75" cy="75" r="65"/>' +
      '<circle class="rv" cx="75" cy="75" r="65" style="stroke:' + color + '" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-off="' + (C * (1 - pc / 100)).toFixed(1) + '"/></svg>';
  }
  A.fixWrong = function () { QuizView.startKeys('weak', lastWrong.slice(), 'Робота над помилками'); };
  A.again = function (el) {
    var m = el.getAttribute('data-mode');
    var fn = { smart: 'startSmart', srs: 'startSrs', weak: 'startWeak', listen: 'startListen', dict: 'startDict', speak: 'startSpeak', conj: 'startConj' }[m];
    if (fn) QuizView[fn]();
  };
  A.nextTopic = function (el) { Router.replace('topic', { id: el.getAttribute('data-id') }); };

  // ---------- результат іспиту ----------
  function renderResult(p) {
    var items = (p.wrong || []).map(function (w) {
      var q = Engine.q(w.id);
      if (!q) return '';
      var sec = Engine.section(q.theory);
      return '<div class="cell col review"><span class="cell-t">' + U.qtext(q.question, q.answers[q.correct]) + '</span>' +
        (w.pick !== 4 && q.answers[w.pick] !== undefined ? '<span class="cell-s bad-t">' + ICONS.cross + ' ' + U.esc(q.answers[w.pick]) + ' — ' + U.md(q.why[w.pick]) + '</span>' : '<span class="cell-s">Ви обрали «Не знаю»</span>') +
        '<span class="cell-s ok-t">' + ICONS.check + ' ' + Engine.answerHtml(q) + ' — ' + U.md(q.why[q.correct]) + '</span>' +
        (sec ? '<button type="button" class="link small" data-act="lessonSec" data-ref="' + U.esc(q.theory) + '">Теорія: ' + U.esc(sec.title) + '</button>' : '') + '</div>';
    }).join('');
    return nav({ title: 'Іспит', right: '<button type="button" class="nav-btn b" data-act="done">Готово</button>' }) +
      '<div class="pg"><div class="result-hero"><div class="verdict ' + (p.passed ? 'ok' : 'bad') + '">' + (p.passed ? ICONS.checkBig : ICONS.cross) + '</div>' +
      '<h1 data-focus tabindex="-1">' + (p.passed ? 'Склав!' : 'Не склав') + '</h1>' +
      '<p>' + (p.timeout ? 'Час вийшов. ' : '') + 'Помилок: ' + p.mistakes + ' · відповідей: ' + p.n + ' з ' + p.total + ' · час: ' + U.fmtDur(p.seconds) + '</p></div>' +
      (items ? group('Помилки в цьому іспиті', items) : '') +
      '<div class="wrap stack">' + btn('Ще раз', 'exam', 'primary', '', ICONS.play) + btn('Готово', 'done', 'ghost') + '</div></div>';
  }
  A.lessonSec = function (el) {
    var ref = String(el.getAttribute('data-ref')).split('#');
    Router.go('lesson', { topic: ref[0], sec: ref[1] });
  };

  // ---------- теми ----------
  function topicCell(t, s, rec) {
    var ts = Engine.topicStats(t.id, s), read = s.theoryRead.indexOf(t.id) >= 0;
    var color = ts.status === 'done' ? 'green' : ts.status === 'progress' ? 'blue' : 'gray';
    var sub = 'Вивчено ' + ts.learned + ' з ' + ts.total + (ts.wrong ? ' · помилок: ' + ts.wrong : '') + (read ? ' · теорію прочитано' : '');
    return cell({ act: 'topic', attrs: ' data-id="' + U.esc(t.id) + '"',
      icHtml: '<span class="ic ic-' + color + ' ic-num" aria-hidden="true">' + (ts.status === 'done' ? ICONS.check : t.order) + '</span>',
      t: U.esc(t.title) + (rec && rec.id === t.id ? ' <span class="pill pill-blue">далі</span>' : ''), s: sub, pbar: U.pct(ts.learned, ts.total), pcls: ts.status === 'done' ? 'green' : '' });
  }
  function renderTopics() {
    var s = st(), rec = Engine.recommended(s), out = '';
    Engine.LEVELS.forEach(function (L) {
      var list = Engine.topics.filter(function (t) { return t.level === L.id; });
      if (!list.length) return;
      out += group(L.id + ' · ' + U.esc(L.name), list.map(function (t) { return topicCell(t, s, rec); }).join(''));
    });
    var left = Engine.allTopics.length - Engine.topics.length;
    return nav({ title: 'Теми', back: true, focus: true }) + '<div class="pg">' + out +
      (left > 0 ? '<p class="note">Курс наповнюється: ще ' + left + ' ' + U.plural(left, 'тема', 'теми', 'тем') + ' в плані.</p>' : '') + '</div>';
  }

  function renderTopic(p) {
    var s = st(), t = Engine.topicById[p.id];
    if (!t || !Engine.qByTopic[t.id] || !Engine.qByTopic[t.id].length) {
      return nav({ title: 'Тема', back: true }) + '<div class="pg">' + empty('info', 'gray', 'Тему не знайдено', 'Можливо, вона ще готується.', '') + '</div>';
    }
    var ts = Engine.topicStats(t.id, s), pos = s.position[t.id];
    var hasPos = pos && pos.i > 0 && pos.i < pos.ids.length;
    var read = s.theoryRead.indexOf(t.id) >= 0, hasTheory = !!Engine.theory[t.id];
    var id = ' data-id="' + U.esc(t.id) + '"';
    var acts = hasPos
      ? btn('Продовжити · питання ' + (pos.i + 1) + ' з ' + pos.ids.length, 'startTopic', 'primary', id, ICONS.play) + btn('Почати спочатку', 'restartTopic', 'ghost', id)
      : btn('Почати тест · ' + U.nq(ts.total), 'startTopic', 'primary', id, ICONS.play);
    var more = '';
    if (hasTheory) more += cell({ act: 'lesson', attrs: id, ic: 'book', color: 'teal', t: 'Теорія теми', v: read ? 'прочитано' : '' });
    if (ts.wrong) more += cell({ act: 'reviewTopic', attrs: id, ic: 'mistakes', color: 'red', t: 'Повторити помилки теми', badge: String(ts.wrong) });
    more += cell({ t: 'Перемішати питання', s: 'Нові й помилкові однаково йдуть першими', ic: 'shuffle', color: 'gray', right: sw('shuffle', s.settings.shuffle, 'Перемішати питання') });
    return nav({ title: 'Тема ' + t.order, back: true }) + '<div class="pg">' +
      '<div class="wrap"><div class="card t-head"><span class="pill pill-blue">' + t.level + ' · ' + U.esc(Engine.levelName(t.level)) + '</span>' +
      '<h2 data-focus tabindex="-1">' + U.esc(t.title) + '</h2><p class="muted">' + U.esc(t.description) + '</p>' +
      '<div class="pbar lg' + (ts.status === 'done' ? ' green' : '') + '" role="presentation"><i data-w="' + U.pct(ts.learned, ts.total) + '" style="width:0"></i></div>' +
      '<div class="figs3"><div><b>' + ts.learned + '<small>/' + ts.total + '</small></b><span>вивчено</span></div>' +
      '<div><b>' + (ts.attempts ? ts.accuracy + '%' : '—') + '</b><span>точність</span></div>' +
      '<div><b>' + ts.wrong + '</b><span>з помилкою</span></div></div></div>' +
      '<div class="stack top-gap">' + acts + '</div></div>' +
      group('', more) + '</div>';
  }
  A.startTopic = function (el) { QuizView.startTopic(el.getAttribute('data-id'), {}); };
  A.restartTopic = function (el) {
    var id = el.getAttribute('data-id');
    UI.confirm('Почати тему спочатку?', 'Позицію в темі буде скинуто. Ваші відповіді й статистика збережуться.', 'Почати спочатку', 'Скасувати')
      .then(function (yes) { if (yes) QuizView.startTopic(id, { restart: true }); });
  };
  A.reviewTopic = function (el) { QuizView.startReview(el.getAttribute('data-id')); };
  A.lesson = function (el) { Router.go('lesson', { topic: el.getAttribute('data-id') }); };

  // ---------- теорія ----------
  function renderTheoryList() {
    var s = st(), list = Engine.topics.filter(function (t) { return Engine.theory[t.id]; });
    var body = list.length ? group('Уроки', list.map(function (t) {
      var th = Engine.theory[t.id], n = (th.sections || []).length, read = s.theoryRead.indexOf(t.id) >= 0;
      return cell({ act: 'lesson', attrs: ' data-id="' + U.esc(t.id) + '"',
        icHtml: '<span class="ic ic-' + (read ? 'green' : 'teal') + ' ic-num" aria-hidden="true">' + (read ? ICONS.check : t.order) + '</span>',
        t: U.esc(th.title), s: n + ' ' + U.plural(n, 'розділ', 'розділи', 'розділів') + (read ? ' · прочитано' : '') });
    }).join(''), 'Правила, таблиці, приклади з озвучкою і типові помилки. Посилання на потрібний розділ є і в поясненнях до відповідей.')
      : empty('book', 'teal', 'Уроки готуються', 'Теорія з’явиться разом із темами.', '');
    return nav({ title: 'Теорія', back: true, focus: true }) + '<div class="pg">' + body + '</div>';
  }

  function block(b) {
    switch (b.type) {
      case 'p': return '<p>' + U.md(b.text) + '</p>';
      case 'table':
        return '<div class="tbl"><table><thead><tr>' + (b.head || []).map(function (h) { return '<th scope="col">' + U.md(h) + '</th>'; }).join('') +
          '</tr></thead><tbody>' + (b.rows || []).map(function (r) {
            return '<tr>' + r.map(function (c) { return '<td>' + U.md(c) + '</td>'; }).join('') + '</tr>';
          }).join('') + '</tbody></table></div>';
      case 'examples':
        return '<div class="exs">' + (b.items || []).map(function (x) {
          return '<div class="exi"><div><div class="es" lang="es">' + U.esc(x.es) + '</div><div class="ua">' + U.esc(x.ua) + '</div></div>' + say(x.es) + '</div>';
        }).join('') + '</div>';
      case 'remember':
        return '<div class="remember"><div class="rem-t">' + ICONS.bulb + 'Запам’ятайте</div><p>' + U.md(b.text) + '</p></div>';
      case 'mistakes':
        return '<div class="mist"><div class="mist-t">' + ICONS.warn + 'Типові помилки</div>' + (b.items || []).map(function (m) {
          return '<div class="mist-i"><div class="w"><span class="sr">Неправильно: </span>' + ICONS.cross + '<s lang="es">' + U.esc(m.wrong) + '</s></div>' +
            '<div class="r"><span class="sr">Правильно: </span>' + ICONS.check + '<span lang="es">' + U.esc(m.right) + '</span></div>' +
            (m.note ? '<div class="n">' + U.md(m.note) + '</div>' : '') + '</div>';
        }).join('') + '</div>';
      default: return '';
    }
  }

  function renderLesson(p) {
    var s = st(), th = Engine.theory[p.topic], t = Engine.topicById[p.topic];
    if (!th || !t) return nav({ title: 'Урок', back: true }) + '<div class="pg">' + empty('book', 'teal', 'Урок готується', 'Теорія для цієї теми з’явиться пізніше.', '') + '</div>';
    var read = s.theoryRead.indexOf(t.id) >= 0, id = ' data-id="' + U.esc(t.id) + '"';
    var toc = '<nav class="chips scroll toc" aria-label="Розділи уроку">' + th.sections.map(function (x, i) {
      return '<button type="button" class="chip" data-act="toSec" data-sec="' + U.esc(x.id) + '">' + (i + 1) + '. ' + U.esc(x.title) + '</button>';
    }).join('') + '</nav>';
    var secs = th.sections.map(function (x, i) {
      return '<section class="sec" id="sec-' + U.esc(x.id) + '"><h2>' + (i + 1) + '. ' + U.esc(x.title) + '</h2>' + (x.blocks || []).map(block).join('') + '</section>';
    }).join('');
    var bottom = p.fromQuiz
      ? btn('Повернутися до завдання', 'back', 'primary', '', '')
      : btn(read ? 'Прочитано ✓' : 'Позначити як прочитане', 'markRead', read ? 'ghost' : 'primary', id, read ? '' : ICONS.check) +
        btn('Перевірити себе', 'checkSelf', 'ghost', id, ICONS.play);
    return nav({ title: 'Тема ' + t.order, back: true }) +
      '<div class="pg"><div class="wrap lesson"><h1 data-focus tabindex="-1">' + U.esc(th.title) + '</h1>' + toc + secs +
      '<div class="stack lesson-end">' + bottom + '</div></div></div>';
  }
  function afterLesson(p) {
    if (!p.sec) return;
    var el = document.getElementById('sec-' + p.sec);
    if (!el) return;
    setTimeout(function () {
      var y = el.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo(0, Math.max(0, y));
      el.classList.add('hl');
    }, 30);
  }
  A.toSec = function (el) {
    var sec = document.getElementById('sec-' + el.getAttribute('data-sec'));
    if (!sec) return;
    var y = sec.getBoundingClientRect().top + window.scrollY - 64;
    window.scrollTo({ top: Math.max(0, y), behavior: App.animations() ? 'smooth' : 'auto' });
  };
  A.markRead = function (el) {
    var s = st(), id = el.getAttribute('data-id'), i = s.theoryRead.indexOf(id);
    if (i >= 0) s.theoryRead.splice(i, 1);
    else { s.theoryRead.push(id); Learn.addXp(s, Learn.XP.lesson); UI.hud('Урок прочитано · +' + Learn.XP.lesson + ' XP', 'check'); }
    Store.save();
    Router.refresh();
  };
  A.checkSelf = function (el) { QuizView.startTopic(el.getAttribute('data-id'), {}); };
  A.say = function (el) { TTS.speak(el.getAttribute('data-say'), null, el); };

  // ---------- мої помилки ----------
  function renderMistakes() {
    var s = st(), ids = Engine.mistakesIds(s);
    if (!ids.length) {
      return nav({ title: 'Помилки', back: true, focus: true }) + '<div class="pg">' +
        empty('check', 'green', 'Помилок немає', 'Тут з’являться питання, на які ви відповіли неправильно. Щойно відповісте правильно — питання зникне зі списку.', '') + '</div>';
    }
    var rows = Engine.topics.map(function (t) {
      var n = Engine.mistakesIds(s, t.id).length;
      return n ? cell({ act: 'mistakesTopic', attrs: ' data-id="' + U.esc(t.id) + '"', icHtml: '<span class="ic ic-red ic-num" aria-hidden="true">' + t.order + '</span>', t: U.esc(t.title), badge: String(n) }) : '';
    }).join('');
    return nav({ title: 'Помилки', back: true, focus: true }) + '<div class="pg">' +
      '<div class="wrap"><p class="lead">' + U.nq(ids.length) + ', на які остання відповідь була неправильна. Відповіли правильно — питання зникає зі списку.</p>' +
      btn('Пройти всі · ' + ids.length, 'mistakesAll', 'primary', '', ICONS.play) + '</div>' +
      group('За темами', rows) + '</div>';
  }
  A.mistakesAll = function () { QuizView.startMistakes(null); };
  A.mistakesTopic = function (el) { QuizView.startMistakes(el.getAttribute('data-id')); };

  // ---------- обране ----------
  function renderFavorites() {
    var s = st(), ids = Engine.favoritesIds(s);
    if (!ids.length) {
      return nav({ title: 'Обране', back: true, focus: true }) + '<div class="pg">' +
        empty('star', 'yellow', 'Обране порожнє', 'Під час заняття торкніться зірочки ☆ угорі, щоб зберегти питання сюди.', '') + '</div>';
    }
    var rows = ids.map(function (id) {
      var q = Engine.q(id), t = Engine.topicById[q.topic];
      return '<div class="cell col review"><span class="cell-s">Тема ' + t.order + ' · ' + U.esc(Engine.TYPE_LABEL[q.type] || '') + '</span>' +
        '<span class="cell-t">' + U.qtext(q.question, q.answers[q.correct]) + '</span>' +
        '<span class="cell-s ok-t">' + ICONS.check + ' ' + Engine.answerHtml(q) + '</span>' +
        '<button type="button" class="link small" data-act="unfav" data-id="' + U.esc(id) + '">Прибрати з обраного</button></div>';
    }).join('');
    return nav({ title: 'Обране', back: true, focus: true }) + '<div class="pg">' +
      '<div class="wrap">' + btn('Пройти всі · ' + ids.length, 'favAll', 'primary', '', ICONS.play) + '</div>' + group('', rows) + '</div>';
  }
  A.favAll = function () { QuizView.startFavorites(); };
  A.unfav = function (el) {
    var s = st(), id = el.getAttribute('data-id'), i = s.favorites.indexOf(id);
    if (i >= 0) s.favorites.splice(i, 1);
    Store.save();
    UI.toast('Прибрано з обраного');
    Router.refresh();
  };

  // ---------- «Прогрес» ----------
  function weekBars(s) {
    var w = Learn.week(s), goal = s.settings.goal || 50;
    var max = Math.max(goal, Math.max.apply(null, w.map(function (d) { return d.xp; })));
    return '<div class="bars" role="img" aria-label="Бали за останні 7 днів">' + w.map(function (d, i) {
      var h = d.xp ? Math.max(5, Math.round(d.xp / max * 78)) : 0;
      return '<div class="b' + (d.xp >= goal ? ' goal' : '') + (d.today ? ' today' : '') + '"><em>' + (d.xp || '') + '</em><i style="height:' + h + '%;animation-delay:' + (i * 0.05).toFixed(2) + 's"></i><span>' + d.label + '</span></div>';
    }).join('') + '</div>';
  }
  function spark(hist) {
    var pts = hist.slice(-40);
    if (pts.length < 2) return '';
    var W = 300, H = 90, vals = pts.map(function (p) { return p[1] / 100; });
    var lo = Math.min.apply(null, vals) - 0.15, hi = Math.max.apply(null, vals) + 0.15;
    var xy = vals.map(function (v, i) { return [i / (vals.length - 1) * W, H - 6 - (v - lo) / (hi - lo) * (H - 12)]; });
    var d = xy.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<path class="a" d="' + d + ' L' + W + ' ' + H + ' L0 ' + H + ' Z"/><path class="l" d="' + d + '"/></svg>' +
      '<div class="spark-l"><span>' + Learn.band(vals[0]).id + ' · ' + U.fmtDate(new Date(pts[0][0] + 'T12:00:00').getTime()) + '</span><span>' + Learn.band(vals[vals.length - 1]).id + ' · сьогодні</span></div>';
  }
  function renderProgress() {
    var s = st(), th = Learn.theta(s), b = Learn.band(th), ov = Engine.overall(s), streak = Engine.streak(s), ws = Items.wordStats(s), cs = Items.conjStats(s);
    var lvl = b
      ? '<div class="lvl-row"><span class="lvl-badge sm" style="' + badgeBg(b.color) + '"><b>' + b.id + '</b></span>' +
        '<span class="lvl-txt"><b>' + U.esc(b.name) + '</b><span>' + U.esc(b.can) + '</span></span></div>' + scaleHtml(th)
      : '<div class="lvl-row"><span class="lvl-badge sm"><b>?</b></span><span class="lvl-txt"><b>Рівень ще не визначено</b><span>Пройдіть тест — і завдання підлаштуються під вас.</span></span></div>' + scaleHtml(null);
    var levelGroup = group('Рівень', '<div class="cell col lvl-cell">' + lvl + '</div>' +
      cell({ act: 'placement', ic: 'target', color: 'blue', t: !b ? 'Визначити рівень' : s.lvl.placed ? 'Пройти тест рівня ще раз' : 'Пройти тест рівня', s: b && !s.lvl.placed ? 'Якщо ви вже трохи знаєте іспанську — щоб не починати з азів' : '' }),
      b ? 'Рівень уточнюється після кожної відповіді: складні завдання, розв’язані правильно, піднімають його сильніше.' : '');
    var sp = spark(s.lvl && s.lvl.hist ? s.lvl.hist : []);
    var total = Learn.totalXp(s);
    var week = Learn.week(s).reduce(function (a, d) { return a + d.xp; }, 0);
    function fig(v, l, count) { return '<div class="fig"><b' + (count !== undefined ? ' data-count="' + count + '"' : '') + '>' + v + '</b><span>' + l + '</span></div>'; }
    var figs = '<div class="figs4">' +
      fig(streak, U.plural(streak, 'день', 'дні', 'днів') + ' поспіль', streak) +
      fig(s.days.length, U.plural(s.days.length, 'день', 'дні', 'днів') + ' занять', s.days.length) +
      fig(ov.attempts ? ov.accuracy + '%' : '—', 'правильних відповідей') +
      fig(total, 'XP усього', total) + '</div>';
    var legend = ['#C7C7CC', '#FF9500', '#FFCC00', '#5AC8FA', '#4CD964'];
    var sbar = '<div class="sbar" role="img" aria-label="Слова за міцністю запам’ятовування">' + ws.by.map(function (n, i) {
      return n ? '<i style="flex:' + n + ';background:' + legend[i] + '"></i>' : '';
    }).join('') + '</div><div class="legend">' + ws.by.map(function (n, i) {
      return '<span><i style="background:' + legend[i] + '"></i>' + Learn.STRENGTH[i] + ' <b>' + n + '</b></span>';
    }).join('') + '</div>';
    var topics = Engine.topics.map(function (t) {
      var ts = Engine.topicStats(t.id, s);
      return cell({ act: 'topic', attrs: ' data-id="' + U.esc(t.id) + '"', t: t.order + '. ' + U.esc(t.title),
        s: ts.attempts ? 'вивчено ' + ts.learned + ' з ' + ts.total + ' · ' + ts.accuracy + '% правильних' : 'ще не почато', pbar: U.pct(ts.learned, ts.total), pcls: ts.status === 'done' ? 'green' : '' });
    }).join('');
    var passed = s.exams.filter(function (e) { return e.passed; }).length;
    var ex = s.exams.slice(-5).reverse().map(function (e) {
      return cell({ icHtml: '<span class="ic ic-' + (e.passed ? 'green' : 'red') + '" aria-hidden="true">' + (e.passed ? ICONS.check : ICONS.cross) + '</span>',
        t: e.passed ? 'Склав' : 'Не склав', s: U.fmtDate(e.t) + ' · ' + e.mistakes + ' ' + U.plural(e.mistakes, 'помилка', 'помилки', 'помилок') + ' · ' + U.fmtDur(e.seconds) + (e.timeout ? ' · час вийшов' : '') });
    }).join('');
    var docs = window.Story && Story.docsCount ? Story.docsCount(s) : null;
    return nav({ title: 'Прогрес', focus: true }) + '<div class="pg">' + levelGroup +
      group('Цей тиждень', '<div class="cell col chart-cell">' + weekBars(s) + '</div>' + goalCell(s, ''),
        'За 7 днів: ' + week + ' XP. Зелені стовпчики — ціль дня виконано.') +
      figs +
      (sp ? group('Як змінювався рівень', '<div class="cell col chart-cell">' + sp + '</div>') : '') +
      group('Слова', '<div class="cell col">' + sbar + '</div>' +
        cell({ act: 'go', attrs: ' data-to="vocab"', ic: 'cards', color: 'orange', t: 'Слова за темами', v: ws.learned + ' з ' + ws.total }),
        'Слово «вивчене», коли ви правильно згадали його кілька разів із наростаючими інтервалами.') +
      group('Дієслова', cell({ act: 'go', attrs: ' data-to="conj"', ic: 'verb', color: 'purple', t: 'Форми дієслів', s: cs.practiced ? 'тренували ' + cs.practiced + ' ' + U.plural(cs.practiced, 'форму часу', 'форми часу', 'форм часу') + ' · впевнено: ' + cs.good : 'ще не тренували' })) +
      (docs ? group('Нове життя в Іспанії', cell({ act: 'go', attrs: ' data-to="wallet"', ic: 'wallet', color: 'ink', t: 'Документи', v: docs.got + ' з ' + docs.total })) : '') +
      group('Питання курсу', topics, 'Вивчено ' + ov.learned + ' з ' + ov.total + ' питань.') +
      group('Іспити', cell({ t: 'Складено: ' + passed + ' · не складено: ' + (s.exams.length - passed) }) + ex) +
      '</div>';
  }

  // ---------- «Налаштування» ----------
  function renderSettings() {
    var s = st().settings, signed = GoogleProgress.signedIn();
    var acc = cell({ act: 'go', attrs: ' data-to="google"', icHtml: '<span class="ic ic-white" aria-hidden="true">' + ICONS.google + '</span>',
      t: U.esc(GoogleProgress.settingsLabel()), s: signed ? 'Резервна копія на Google Drive' : 'Увійдіть, щоб зберігати прогрес у хмарі', cls: 'cell-big' });
    var learn = segCell('Ціль на день', seg('goal', [[20, '20 XP'], [50, '50 XP'], [100, '100 XP'], [150, '150 XP']], 'Ціль на день'), 'Приблизно: 20 XP — 5 хвилин, 50 — 10–15 хвилин, 100 — пів години.') +
      segCell('Пояснення до відповідей', seg('explain', [['auto', 'Під рівень'], ['short', 'Коротко'], ['full', 'Детально']], 'Пояснення'),
        s.explain === 'auto' ? 'Після помилки — повний розбір, після легкої правильної відповіді — коротко.' : s.explain === 'full' ? 'Завжди повний розбір із правилом і прикладами.' : 'Коротко, але помилки все одно пояснюються.') +
      segCell('Після відповіді', seg('delay', [[0, 'Кнопка «Далі»'], [1500, 'Далі за 1,5 с'], [3000, 'Далі за 3 с']], 'Після відповіді'), 'Будь-яке торкання зупиняє автоперехід, щоб дочитати пояснення.') +
      cell({ ic: 'shuffle', color: 'gray', t: 'Перемішувати питання тем', right: sw('shuffle', s.shuffle, 'Перемішувати питання') });
    var exam = cell({ ic: 'timer', color: 'orange', t: 'Таймер іспиту', s: s.timer ? s.timerMin + ' хв на іспит' : 'вимкнено', right: sw('timer', s.timer, 'Таймер іспиту') }) +
      (s.timer ? segCell('Тривалість', seg('timerMin', [[10, '10 хв'], [15, '15 хв'], [20, '20 хв'], [30, '30 хв']], 'Тривалість')) : '') +
      segCell('Питання для іспиту', seg('examSource', [['all', 'Усі теми'], ['started', 'Лише розпочаті']], 'Питання для іспиту'));
    var look = segCell('Оформлення', seg('theme', [['system', 'Як у системі'], ['light', 'Світле'], ['dark', 'Темне']], 'Оформлення')) +
      segCell('Розмір тексту', seg('font', [['normal', 'Звичайний'], ['large', 'Великий']], 'Розмір тексту')) +
      cell({ ic: 'sparkle', color: 'pink', t: 'Анімації', s: App.reducedMotion() ? 'У системі ввімкнено «Зменшення руху»' : 'Переходи, інтро, кільця прогресу', right: sw('anim', s.anim, 'Анімації') });
    var voice = TTS.supported
      ? cell({ ic: 'speaker', color: 'blue', t: 'Озвучка іспанською', right: sw('tts', s.tts, 'Озвучка') }) +
        segCell('Швидкість озвучки', seg('ttsRate', [['normal', 'Звичайна'], ['slow', 'Повільна']], 'Швидкість озвучки')) +
        cell({ act: 'ttsTest', ic: 'play', color: 'teal', t: 'Прослухати приклад', chev: false })
      : cell({ ic: 'speaker', color: 'gray', t: 'Озвучка', s: 'Цей браузер не підтримує озвучку' });
    var lvl = cell({ act: 'placement', ic: 'target', color: 'blue', t: 'Пройти тест рівня' }) +
      cell({ act: 'fromZero', ic: 'repeat', color: 'gray', t: 'Почати з нуля', s: 'Скинути оцінку рівня (відповіді збережуться)' });
    var data = cell({ act: 'go', attrs: ' data-to="backup"', ic: 'backup', color: 'teal', t: 'Бекап прогресу' }) +
      cell({ act: 'howto', ic: 'phone', color: 'gray', t: 'Як додати на головний екран' }) +
      cell({ act: 'resetAll', t: 'Скинути весь прогрес', cls: 'danger', chev: false });
    return nav({ title: 'Налаштування', focus: true }) + '<div class="pg settings">' +
      group('Профіль', acc) + group('Навчання', learn) + group('Іспит', exam) + group('Вигляд', look) + group('Озвучка', voice) +
      group('Рівень', lvl) + group('Дані', data) +
      '<p class="foot">«Español», версія ' + U.esc(App.version()) + '<br>' + Engine.topics.length + ' ' + U.plural(Engine.topics.length, 'тема', 'теми', 'тем') + ' · ' + U.nq(Engine.total) +
      ' · ' + Items.words().length + ' слів · ' + Conj.list().length + ' дієслів<br>' + U.esc(GoogleProgress.storageNote()) + '</p></div>';
  }

  A.set = function (el) {
    var k = el.getAttribute('data-k'), raw = el.getAttribute('data-v'), s = st().settings, cur = s[k];
    s[k] = typeof cur === 'number' ? Number(raw) : typeof cur === 'boolean' ? raw === 'true' : raw;
    Store.save();
    App.applyPrefs();
    // Перемикаємо на місці, щоб не губилася анімація; підпис під рядком оновлюємо перемальовуванням.
    Array.prototype.forEach.call(el.parentNode.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b === el ? 'true' : 'false'); });
    if (k === 'explain' || k === 'timerMin') setTimeout(function () { Router.refresh(); }, 180);
  };
  A.toggle = function (el) {
    var k = el.getAttribute('data-k'), s = st().settings;
    s[k] = !s[k];
    Store.save();
    el.setAttribute('aria-checked', s[k] ? 'true' : 'false');
    App.applyPrefs();
    if (k === 'timer') setTimeout(function () { Router.refresh(); }, 320);
  };
  A.ttsTest = function () { TTS.speak('¡Hola! Me llamo Lucía. ¿Cómo estás?'); };
  A.fromZero = function () {
    UI.confirm('Почати з нуля?', 'Оцінка рівня стане «з нуля», завдання знову почнуться з найпростішого. Відповіді, слова й статистика збережуться.', 'Почати з нуля', 'Скасувати')
      .then(function (yes) {
        if (!yes) return;
        Learn.startFromZero(st());
        Store.save();
        UI.hud('Рівень скинуто', 'check');
        Router.refresh();
      });
  };

  A.howto = function () {
    UI.modal({
      title: 'Як додати на головний екран',
      html: '<ol class="steps">' +
        '<li><b>iPhone (Safari):</b> кнопка «Поділитися» (квадрат зі стрілкою) → «На початковий екран» → «Додати».</li>' +
        '<li><b>Android (Chrome):</b> меню ⋮ → «Додати на головний екран» або «Установити застосунок».</li></ol>' +
        '<p>Якщо сторінку відкрито всередині іншого застосунку (Telegram, Instagram), спершу відкрийте її в Safari або Chrome.</p>' +
        '<p><b>Важливо:</b> на iPhone іконка з головного екрана має окреме сховище. Увійдіть там через Google — прогрес підтягнеться з Google Drive.</p>',
      actions: [{ label: 'Зрозуміло', kind: 'primary', value: true }]
    });
  };

  A.resetAll = function () {
    var cloud = GoogleProgress.signedIn() ? ' Копія на Google Drive теж стане порожньою, а старіші копії не повернуть скинуті відповіді.' : '';
    UI.confirm('Скинути весь прогрес?', 'Усі відповіді, слова, рівень, історії, обране й історія іспитів будуть видалені з цього пристрою.' + cloud, 'Скинути', 'Скасувати', true)
      .then(function (yes) {
        if (!yes) return null;
        return UI.confirm('Точно скинути?', 'Цю дію не можна скасувати. Якщо прогрес може знадобитися, спершу зробіть бекап.', 'Так, скинути все', 'Ні, залишити', true);
      })
      .then(function (yes) {
        if (!yes) return;
        QuizView.clear();
        Store.resetAll();
        App.applyPrefs();
        UI.hud('Прогрес скинуто', 'check');
        Router.start('onboard', {}, 'fade');
      });
  };

  function register() {
    Router.setTabbar(tabbar);
    Router.reg('home', { render: renderHome, after: function () { animateIn(); }, tab: 'home', title: 'Шлях' });
    Router.reg('progress', { render: renderProgress, after: function () { animateIn(); }, tab: 'progress', title: 'Прогрес' });
    Router.reg('settings', { render: renderSettings, tab: 'settings', title: 'Налаштування' });
    Router.reg('onboard', { render: renderOnboard, root: 'onboard', title: 'Вітаємо' });
    Router.reg('level', { render: renderLevel, after: function () { animateIn(); }, modal: true, title: 'Рівень' });
    Router.reg('summary', { render: renderSummary, after: function () { animateIn(); }, modal: true, title: 'Підсумок' });
    Router.reg('result', { render: renderResult, modal: true, title: 'Іспит' });
    Router.reg('topics', { render: renderTopics, tab: true, title: 'Теми' });
    Router.reg('topic', { render: renderTopic, after: function () { animateIn(); }, tab: true, title: function (p) { var t = Engine.topicById[p.id]; return t ? 'Тема ' + t.order : 'Тема'; } });
    Router.reg('theory', { render: renderTheoryList, tab: true, title: 'Теорія' });
    Router.reg('lesson', { render: renderLesson, after: afterLesson, tab: true, title: 'Урок' });
    Router.reg('mistakes', { render: renderMistakes, tab: true, title: 'Помилки' });
    Router.reg('favorites', { render: renderFavorites, tab: true, title: 'Обране' });
  }

  return {
    actions: A, register: register, nav: nav, btn: btn, ib: ib, pbar: pbar, sw: sw, seg: seg, icon: icon, cell: cell, group: group,
    segCell: segCell, empty: empty, ring: ring, say: say, banner: banner, animateIn: animateIn, scaleHtml: scaleHtml, shade: shade,
    badgeBg: badgeBg, tabbar: tabbar
  };
})();
