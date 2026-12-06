/* Екран питання (спільний для всіх режимів) і сесія проходження. */
var QuizView = (function () {
  'use strict';
  var S = null;           // поточна сесія
  var advTimer = null;    // автоперехід після правильної відповіді
  var tick = null;        // таймер іспиту
  var A = {};

  function st() { return Store.get(); }

  function titleFor(mode, topic) {
    var t = topic ? Engine.topicById[topic] : null;
    if (mode === 'exam') return 'Іспит';
    if (mode === 'favorites') return 'Обране';
    if (mode === 'mistakes') return t ? 'Помилки · Тема ' + t.order : 'Мої помилки';
    if (mode === 'review') return t ? 'Помилки · Тема ' + t.order : 'Помилки теми';
    return t ? t.title : 'Тема';
  }

  function newSession(mode, topic, ids, extra) {
    S = {
      mode: mode, topic: topic || null, title: titleFor(mode, topic), ids: ids, i: 0,
      log: [], wrong: 0, ok: 0, started: Date.now(), elapsed: 0, runFrom: Date.now(),
      timeLimit: 0, cur: null, done: false, endReason: null, passed: false
    };
    if (extra) for (var k in extra) S[k] = extra[k];
    return S;
  }

  function elapsed() { return S ? S.elapsed + (S.runFrom ? Date.now() - S.runFrom : 0) : 0; }

  // Зберегти місце: для «Продовжити» і позицію в темі.
  function persist() {
    var s = st();
    if (!S) return;
    if (S.done) {
      s.resume = null;
      if (S.mode === 'topic') delete s.position[S.topic];
    } else {
      var next = S.cur && S.cur.picked >= 0 ? S.i + 1 : S.i;
      s.resume = {
        mode: S.mode, topic: S.topic, ids: S.ids.slice(), i: next,
        log: S.log.map(function (l) { return [l.id, l.pick, l.ok ? 1 : 0]; }),
        wrong: S.wrong, elapsed: elapsed(), timeLimit: S.timeLimit, started: S.started
      };
      if (S.mode === 'topic') s.position[S.topic] = { ids: S.ids.slice(), i: next, ok: S.ok, bad: S.wrong };
    }
    Store.save();
  }

  function open() {
    var c = Router.cur();
    startTick();
    if (c && (c.name === 'summary' || c.name === 'result' || c.name === 'quiz')) Router.replace('quiz');
    else Router.go('quiz');
  }

  // ---------- старт режимів ----------
  function startTopic(tid, opts) {
    opts = opts || {};
    var s = st(), pos = s.position[tid], ids = null, i = 0, ok = 0, bad = 0;
    if (!Engine.qByTopic[tid] || !Engine.qByTopic[tid].length) { UI.toast('У цій темі ще немає питань'); return; }
    if (!opts.restart && pos && pos.i < pos.ids.length) {
      ids = Engine.known(pos.ids);
      var have = {};
      ids.forEach(function (id) { have[id] = 1; });
      Engine.qByTopic[tid].forEach(function (q) { if (!have[q.id]) ids.push(q.id); });   // нові питання теми — в кінець
      i = Math.min(pos.i, ids.length); ok = pos.ok; bad = pos.bad;
    }
    if (!ids || i >= ids.length) {
      ids = Engine.topicOrder(tid, s, s.settings.shuffle);
      i = 0; ok = 0; bad = 0;
    }
    newSession('topic', tid, ids);
    S.i = i; S.ok = ok; S.wrong = bad;
    persist();
    open();
  }

  function startList(mode, topic, ids, emptyMsg) {
    if (!ids.length) { UI.toast(emptyMsg); return; }
    newSession(mode, topic, ids);
    persist();
    open();
  }
  function startReview(tid) { startList('review', tid, Engine.mistakesIds(st(), tid), 'У цій темі немає помилок'); }
  function startMistakes(tid) { startList('mistakes', tid || null, Engine.mistakesIds(st(), tid || null), 'Помилок немає'); }
  function startFavorites() { startList('favorites', null, Engine.favoritesIds(st()), 'Обране порожнє'); }

  function startExam() {
    var s = st(), r = Engine.examIds(s);
    if (!r.ids.length) { UI.toast('Поки що немає питань для іспиту'); return; }
    if (r.fallback) UI.toast('У розпочатих темах замало питань — беремо з усіх тем', 3200);
    newSession('exam', null, r.ids, { timeLimit: s.settings.timer ? s.settings.timerMin * 60000 : 0 });
    persist();
    open();
  }

  function resume(r) {
    var ids = Engine.known(r.ids);
    if (!ids.length || r.i >= ids.length) {
      st().resume = null;
      Store.save();
      UI.toast('Не вдалося відновити тест');
      Router.refresh();
      return;
    }
    // Тема продовжується з власної позиції (там і порядок, і лічильники).
    if (r.mode === 'topic' && r.topic && Engine.qByTopic[r.topic]) { startTopic(r.topic, {}); return; }
    newSession(r.mode, r.topic, ids, { timeLimit: r.timeLimit || 0 });
    var known = {};
    ids.forEach(function (id) { known[id] = 1; });
    S.log = r.log.filter(function (l) { return known[l[0]]; }).map(function (l) { return { id: l[0], pick: l[1], ok: !!l[2] }; });
    S.ok = S.log.filter(function (l) { return l.ok; }).length;
    S.wrong = S.log.length - S.ok;
    S.i = Math.min(r.i, ids.length);
    S.elapsed = r.elapsed || 0;
    S.started = r.started || Date.now();
    if (S.mode === 'exam' && S.timeLimit && elapsed() >= S.timeLimit) S.endReason = 'time';
    open();
  }

  function clear() {
    clearTimeout(advTimer);
    stopTick();
    S = null;
  }

  // ---------- таймер іспиту ----------
  function startTick() {
    stopTick();
    if (S && S.timeLimit && !S.done) tick = setInterval(checkTime, 500);
  }
  function stopTick() { if (tick) { clearInterval(tick); tick = null; } }

  function timeLeft() { return S ? S.timeLimit - elapsed() : 0; }

  function checkTime() {
    if (!S || S.done || !S.timeLimit) { stopTick(); return; }
    var left = timeLeft();
    var el = document.getElementById('q-timer');
    if (el) {
      el.lastChild.textContent = U.fmtDur(Math.max(0, left) / 1000);
      el.classList.toggle('low', left < 60000);
    }
    if (left <= 0) timeUp();
  }

  function timeUp() {
    if (!S || S.done) return;
    clearTimeout(advTimer);
    S.done = true;
    S.endReason = 'time';
    recordExam(false);
    persist();
    var c = Router.cur();
    if (c && c.name === 'quiz') finish();
    else UI.toast('Час іспиту вийшов', 3000);
  }

  document.addEventListener('visibilitychange', function () {
    if (!S || S.done) return;
    if (document.hidden) { S.elapsed = elapsed(); S.runFrom = 0; persist(); }
    else { S.runFrom = Date.now(); checkTime(); }
  });

  // ---------- відповідь ----------
  function curQ() { return S ? Engine.q(S.ids[S.i]) : null; }

  function ensureCur() {
    var q = curQ();
    if (q && (!S.cur || S.cur.qid !== q.id)) {
      S.cur = { qid: q.id, perm: U.shuffle([0, 1, 2, 3]), picked: -1, views: [], locked: false, auto: false };
    }
    return q;
  }

  function recordExam(passed) {
    var s = st();
    S.passed = passed;
    S.elapsed = elapsed();
    S.runFrom = 0;
    var e = { t: Date.now(), mistakes: S.wrong, passed: passed, seconds: Math.round(S.elapsed / 1000), n: S.log.length };
    if (S.endReason === 'time') e.timeout = true;
    s.exams.push(e);
    if (s.exams.length > 100) s.exams = s.exams.slice(-100);
    stopTick();
  }

  function pick(orig) {
    if (!S) return;
    var q = curQ();
    if (!q || !S.cur) return;
    var c = S.cur;
    if (c.picked >= 0) {
      if (c.locked) return;                       // пауза перед автопереходом — ігноруємо
      var base = c.picked === q.correct ? [q.correct] : [c.picked, q.correct];
      c.views = base.indexOf(orig) >= 0 ? base : base.concat([orig]);
      paint(false);
      return;
    }
    if (S.done) return;                           // наприклад, час вийшов
    c.picked = orig;
    var ok = orig === q.correct;
    Engine.record(st(), q.id, ok);
    S.log.push({ id: q.id, pick: orig, ok: ok });
    if (ok) S.ok++; else S.wrong++;
    if (S.mode === 'exam' && S.wrong > Engine.EXAM_MAX_MISTAKES) {
      S.done = true; S.endReason = 'mistakes'; recordExam(false);
    } else if (S.i >= S.ids.length - 1) {
      S.done = true;
      if (S.mode === 'exam') recordExam(S.wrong <= Engine.EXAM_MAX_MISTAKES);
    }
    c.views = ok ? [orig] : [orig, q.correct];
    var delay = st().settings.delay;
    c.auto = ok && delay > 0;
    c.locked = c.auto;
    persist();
    paint(true);
    announce(ok ? 'Правильно.' : 'Неправильно. Правильна відповідь: ' + q.answers[q.correct]);
    if (c.auto) {
      advTimer = setTimeout(function () { c.locked = false; next(); }, delay);
    }
  }

  function next() {
    clearTimeout(advTimer);
    if (!S) return;
    if (S.done) { finish(); return; }
    if (!S.cur || S.cur.picked < 0) return;
    S.i++;
    S.cur = null;
    TTS.stop();
    Router.refresh(true);
  }

  function finish() {
    clearTimeout(advTimer);
    stopTick();
    TTS.stop();
    if (!S) return;
    var s = S;
    if (s.mode === 'exam') {
      var params = {
        passed: s.passed, mistakes: s.wrong, seconds: Math.round(elapsed() / 1000), n: s.log.length, total: s.ids.length,
        timeout: s.endReason === 'time',
        wrong: s.log.filter(function (l) { return !l.ok; }).map(function (l) { return { id: l.id, pick: l.pick }; })
      };
      S = null;
      Router.replace('result', params);
    } else {
      var p = { mode: s.mode, topic: s.topic, ok: s.ok, bad: s.wrong, total: s.ids.length };
      S = null;
      Router.replace('summary', p);
    }
  }

  function announce(msg) {
    var el = document.getElementById('q-live');
    if (el) { el.textContent = ''; setTimeout(function () { el.textContent = msg; }, 30); }
  }

  // ---------- розмітка ----------
  function optHtml(q, orig, k) {
    var c = S.cur, answered = c.picked >= 0;
    var cls = 'opt', mk = String(k + 1), aria = '';
    if (answered) {
      if (orig === q.correct) { cls += ' ok'; mk = ICONS.check; aria = q.answers[orig] + ' — правильна відповідь'; }
      else if (orig === c.picked) { cls += ' bad'; mk = ICONS.cross; aria = q.answers[orig] + ' — ваша відповідь, неправильна'; }
      else cls += ' rest';
      var extra = c.views.length > (c.picked === q.correct ? 1 : 2) ? c.views[c.views.length - 1] : -1;
      if (orig === extra) cls += ' view';
    }
    return '<button type="button" class="' + cls + '" data-act="pick" data-i="' + orig + '"' +
      (aria ? ' aria-label="' + U.esc(aria) + '"' : '') + '><span class="mk">' + mk + '</span><span class="ot">' + U.esc(q.answers[orig]) + '</span></button>';
  }

  function exHtml(q) {
    var c = S.cur;
    if (c.picked < 0 || c.locked) return '';
    var items = c.views.map(function (i) {
      var lab, cls;
      if (i === q.correct && i === c.picked) { lab = 'Правильно!'; cls = 'ok'; }
      else if (i === q.correct) { lab = 'Правильна відповідь'; cls = 'ok'; }
      else if (i === c.picked) { lab = 'Ваша відповідь'; cls = 'bad'; }
      else { lab = 'Інший варіант'; cls = 'neu'; }
      var icon = cls === 'ok' ? ICONS.check : cls === 'bad' ? ICONS.cross : ICONS.info;
      return '<div class="ex-item ' + cls + '"><div class="ex-lab">' + icon + lab + '</div>' +
        '<div class="ex-ans">' + U.esc(q.answers[i]) + '</div><p class="ex-why">' + U.md(q.why[i]) + '</p></div>';
    }).join('');
    var sec = Engine.section(q.theory);
    var tools = '';
    if (sec) tools += '<button type="button" class="chip-btn" data-act="qtheory">' + ICONS.book + '<span>Теорія: ' + U.esc(sec.title) + '</span></button>';
    if (q.say) tools += '<button type="button" class="chip-btn tts" data-act="qsay" aria-label="Озвучити: ' + U.esc(q.say) + '">' + ICONS.speaker + '<span lang="es">' + U.esc(q.say) + '</span></button>';
    var tip = c.views.length === (c.picked === q.correct ? 1 : 2) ? '<p class="ex-tip">Торкніться іншого варіанта, щоб прочитати пояснення до нього.</p>' : '';
    return items + (tools ? '<div class="ex-tools">' + tools + '</div>' : '') + tip;
  }

  function barHtml() {
    var c = S.cur;
    if (c.picked < 0 || c.locked) return '<div class="bar-ph" aria-hidden="true"></div>';
    var label = 'Далі';
    if (S.done) label = S.mode === 'exam' ? (S.endReason === 'mistakes' ? 'Завершити' : 'Результат') : 'Готово';
    return '<button type="button" class="btn btn-dark" data-act="next" id="q-next"><span>' + label + '</span>' + (label === 'Далі' ? ICONS.chevron : '') + '</button>';
  }

  function progHtml() {
    if (S.mode === 'exam') {
      var cells = S.ids.map(function (id, k) {
        var l = S.log[k], cls = l ? (l.ok ? 'ok' : 'bad') : '';
        if (k === S.i) cls += ' cur';
        return '<i class="' + cls + '"></i>';
      }).join('');
      var timer = S.timeLimit
        ? '<span class="timer' + (timeLeft() < 60000 ? ' low' : '') + '" id="q-timer">' + ICONS.timer + '<span>' + U.fmtDur(Math.max(0, timeLeft()) / 1000) + '</span></span>'
        : '';
      var m = S.wrong;
      var mist = '<span class="mcount' + (m ? ' has' : '') + '">Помилок: ' + m + (m <= Engine.EXAM_MAX_MISTAKES ? ' з ' + Engine.EXAM_MAX_MISTAKES + ' допустимих' : '') + '</span>';
      return '<div class="strip" style="grid-template-columns:repeat(' + S.ids.length + ',minmax(0,1fr))" aria-hidden="true">' + cells + '</div>' +
        '<div class="qmeta">' + mist + timer + '</div>';
    }
    var done = S.i + (S.cur && S.cur.picked >= 0 ? 1 : 0);
    return Screens.pbar(U.pct(done, S.ids.length), 'qbar');
  }

  function render() {
    if (!S) {
      return Screens.top({ title: 'Тест', close: true, closeAct: 'home' }) + '<main class="wrap">' +
        '<div class="empty"><h2>Тест завершено</h2><p>Поверніться на головний екран, щоб почати знову.</p>' +
        Screens.btn('На головну', 'home', 'primary') + '</div></main>';
    }
    var q = ensureCur();
    if (!q) { S = null; return render(); }
    var c = S.cur, isFav = st().favorites.indexOf(q.id) >= 0;
    var right = '<button type="button" class="ib fav' + (isFav ? ' on' : '') + '" id="q-fav" data-act="qfav" aria-pressed="' + isFav + '" aria-label="Обране" title="Обране">' + (isFav ? ICONS.starFill : ICONS.star) + '</button>' +
      Screens.ib('qmenu', ICONS.more, 'Більше');
    return Screens.top({ title: S.title, sub: 'Питання ' + (S.i + 1) + ' з ' + S.ids.length, close: true, closeAct: 'qclose', right: right }) +
      '<main class="wrap quiz">' +
      '<div id="q-prog" class="q-prog">' + progHtml() + '</div>' +
      '<div class="card q"><div class="q-type">' + U.esc(Engine.TYPE_LABEL[q.type] || 'Питання') + '</div>' +
      '<p class="q-text" id="q-text" data-focus tabindex="-1">' + U.qtext(q.question, c.picked >= 0 ? q.answers[q.correct] : null) + '</p>' +
      (q.hint ? '<p class="q-hint">' + U.esc(q.hint) + '</p>' : '') + '</div>' +
      '<div class="opts" id="q-opts" role="group" aria-label="Варіанти відповіді">' + c.perm.map(function (orig, k) { return optHtml(q, orig, k); }).join('') + '</div>' +
      '<div class="ex" id="q-ex">' + exHtml(q) + '</div>' +
      '<div class="bar" id="q-bar">' + barHtml() + '</div>' +
      '<div class="sr" id="q-live" aria-live="assertive"></div>' +
      '</main>';
  }

  // Оновити змінні частини екрана без повного перемальовування (зберігає прокрутку й анімації).
  function paint(justAnswered) {
    var q = curQ();
    if (!q) return;
    var c = S.cur;
    var o = document.getElementById('q-opts');
    if (o) o.innerHTML = c.perm.map(function (orig, k) { return optHtml(q, orig, k); }).join('');
    var t = document.getElementById('q-text');
    if (t) t.innerHTML = U.qtext(q.question, c.picked >= 0 ? q.answers[q.correct] : null);
    var ex = document.getElementById('q-ex');
    if (ex) ex.innerHTML = exHtml(q);
    var b = document.getElementById('q-bar');
    if (b) b.innerHTML = barHtml();
    var p = document.getElementById('q-prog');
    if (p) p.innerHTML = progHtml();
    if (justAnswered && ex && ex.firstChild) {
      var r = ex.getBoundingClientRect(), vh = window.innerHeight || 600;
      if (r.top > vh * 0.68) {
        window.scrollBy({ top: r.top - vh * 0.42, behavior: App.reducedMotion() ? 'auto' : 'smooth' });
      }
    }
    if (justAnswered) {
      var nb = document.getElementById('q-next');
      if (nb && !c.auto) U.focus(nb);
    }
  }

  function after() {
    Router.setGuard({ active: function () { return !!S && !S.done; }, prompt: exitPrompt });
    if (S && S.endReason === 'time') {
      if (S.done) finish(); else timeUp();
    }
  }

  function leave() { /* таймер іспиту працює і на екрані теорії */ }

  // ---------- дії ----------
  function exitPrompt() {
    if (!S) { Router.back(true); return; }
    if (S.done) { finish(); return; }
    var exam = S.mode === 'exam';
    UI.modal({
      title: exam ? 'Вийти з іспиту?' : 'Вийти з тесту?',
      text: exam ? 'Результат цього іспиту не буде збережено. Відповіді на окремі питання вже враховано в статистиці.'
        : 'Прогрес збережено — ви зможете продовжити з цього місця.',
      actions: [
        { label: exam ? 'Вийти з іспиту' : 'Вийти', kind: exam ? 'danger' : 'primary', value: true },
        { label: exam ? 'Продовжити іспит' : 'Залишитися', kind: 'ghost', value: false }
      ]
    }).then(function (yes) {
      if (!yes) return;
      clearTimeout(advTimer);
      stopTick();
      TTS.stop();
      if (S && S.mode === 'exam') { st().resume = null; Store.save(); }
      else if (S) persist();
      S = null;
      Router.back(true);
    });
  }

  A.pick = function (el) { pick(+el.getAttribute('data-i')); };
  A.next = function () { next(); };
  A.qclose = function () { exitPrompt(); };
  A.qfav = function (el) {
    var q = curQ();
    if (!q) return;
    var s = st(), i = s.favorites.indexOf(q.id), on = i < 0;
    if (on) s.favorites.push(q.id); else s.favorites.splice(i, 1);
    Store.save();
    el.innerHTML = on ? ICONS.starFill : ICONS.star;
    el.setAttribute('aria-pressed', on ? 'true' : 'false');
    el.classList.toggle('on', on);
    UI.toast(on ? 'Додано в обране' : 'Прибрано з обраного');
  };
  A.qmenu = function () {
    var q = curQ();
    if (!q) return;
    UI.modal({
      title: 'Питання',
      html: '<p>ID питання: <b class="mono">' + U.esc(q.id) + '</b></p><p>Знайшли помилку в питанні? Скопіюйте ID і надішліть його авторові разом із коротким описом.</p>',
      actions: [
        { label: 'Скопіювати ID питання', kind: 'primary', value: 'copy', icon: ICONS.copy },
        { label: 'Закрити', kind: 'ghost', value: null }
      ],
      onOpen: function (box) {
        // копіюємо прямо в обробнику натискання (вимога браузерів до буфера обміну)
        var b = box.querySelector('[data-mi="0"]');
        b.addEventListener('click', function () {
          UI.copyText(q.id).then(function (ok) {
            if (ok) UI.toast('ID скопійовано: ' + q.id);
            else UI.showCopyFallback('ID питання', q.id);
          });
        }, true);
      }
    });
  };
  A.qsay = function () { var q = curQ(); if (q && q.say) TTS.speak(q.say); };
  A.qtheory = function () {
    var q = curQ();
    if (!q) return;
    var sec = Engine.section(q.theory);
    if (sec) Router.go('lesson', { topic: sec.topic, sec: sec.sec, fromQuiz: true });
  };

  // Клавіатура (на комп'ютері): 1–4 — варіант, Enter — «Далі».
  document.addEventListener('keydown', function (e) {
    var c = Router.cur();
    if (!S || !c || c.name !== 'quiz' || UI.isModalOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key >= '1' && e.key <= '4' && S.cur) { pick(S.cur.perm[+e.key - 1]); e.preventDefault(); }
    else if (e.key === 'Enter' && tag !== 'BUTTON') {
      var b = document.getElementById('q-next');
      if (b) { b.click(); e.preventDefault(); }
    }
  });

  function register() {
    Router.reg('quiz', { render: render, after: after, leave: leave });
  }

  return {
    actions: A, register: register, titleFor: titleFor,
    startTopic: startTopic, startReview: startReview, startMistakes: startMistakes,
    startFavorites: startFavorites, startExam: startExam, resume: resume, clear: clear,
    _session: function () { return S; }
  };
})();
