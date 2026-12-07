/* Екран завдання (спільний для всіх режимів) і сесія проходження.
   Режими: topic, review, mistakes, favorites, exam — питання курсу;
   smart, srs, weak, vocab, conj, listen, dict, speak — тренування під рівень; placement — адаптивний тест рівня.
   Кожна відповідь одразу записується (статистика, повторення, рівень, бали) і зберігається на пристрої. */
var QuizView = (function () {
  'use strict';
  var S = null;           // поточна сесія
  var advTimer = null;    // автоперехід
  var tick = null;        // таймер іспиту
  var A = {};
  var REQUEUE = { smart: 1, srs: 1, weak: 1, vocab: 1, conj: 1, listen: 1, dict: 1 };
  var RESUMABLE = { topic: 1, review: 1, mistakes: 1, favorites: 1, exam: 1, smart: 1, srs: 1, weak: 1, vocab: 1, conj: 1, listen: 1, dict: 1 };
  var PLACEMENT_MAX = 20;
  var ACC = ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'];

  function st() { return Store.get(); }
  function base(k) { return String(k).replace(/~\d+$/, ''); }

  function titleFor(mode, topic, extra) {
    var t = topic ? Engine.topicById[topic] : null;
    switch (mode) {
      case 'exam': return 'Іспит';
      case 'favorites': return 'Обране';
      case 'mistakes': return t ? 'Помилки · Тема ' + t.order : 'Мої помилки';
      case 'review': return t ? 'Помилки · Тема ' + t.order : 'Помилки теми';
      case 'smart': return 'Розумне тренування';
      case 'srs': return 'Повторення';
      case 'weak': return 'Слабкі місця';
      case 'vocab': return extra || 'Слова';
      case 'conj': return 'Дієслова';
      case 'listen': return 'Аудіювання';
      case 'dict': return 'Диктант';
      case 'speak': return 'Вимова';
      case 'placement': return 'Тест рівня';
      default: return t ? t.title : 'Тема';
    }
  }

  function newSession(mode, topic, ids, extra) {
    S = {
      mode: mode, topic: topic || null, title: titleFor(mode, topic, extra && extra.title), ids: ids.slice(), i: 0,
      log: [], wrong: 0, ok: 0, xp: 0, started: Date.now(), elapsed: 0, runFrom: Date.now(),
      timeLimit: 0, cur: null, done: false, endReason: null, passed: false, again: {},
      theta0: Learn.theta(st()), place: null
    };
    if (extra) for (var k in extra) if (k !== 'title') S[k] = extra[k];
    return S;
  }

  function elapsed() { return S ? S.elapsed + (S.runFrom ? Date.now() - S.runFrom : 0) : 0; }

  // Зберегти місце для «Продовжити» (і позицію в темі). Відповіді вже записані в стан.
  function persist() {
    var s = st();
    if (!S) return;
    if (RESUMABLE[S.mode]) {
      if (S.done) {
        s.resume = null;
        if (S.mode === 'topic') delete s.position[S.topic];
      } else {
        var next = S.cur && S.cur.answered ? S.i + 1 : S.i;
        s.resume = {
          mode: S.mode, topic: S.topic, ids: S.ids.slice(), i: next,
          log: S.log.map(function (l) { return [l.id, l.pick, l.ok ? 1 : 0]; }),
          wrong: S.wrong, elapsed: elapsed(), timeLimit: S.timeLimit, started: S.started
        };
        if (S.mode === 'topic') s.position[S.topic] = { ids: S.ids.slice(), i: next, ok: S.ok, bad: S.wrong };
      }
    }
    Store.save();
  }

  function open() {
    var c = Router.cur();
    startTick();
    if (c && (c.name === 'summary' || c.name === 'result' || c.name === 'quiz' || c.name === 'level')) Router.replace('quiz');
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

  function startList(mode, topic, ids, emptyMsg, extra) {
    if (!ids.length) { UI.toast(emptyMsg); return false; }
    newSession(mode, topic, ids, extra);
    persist();
    open();
    return true;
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
  function startSmart() { startList('smart', null, Items.smart(st(), 12), 'Поки що немає завдань'); }
  function startSrs() { return startList('srs', null, Items.srsSession(st(), 20), 'На сьогодні все повторено!'); }
  function startWeak(area) { startList('weak', null, Items.weakSession(st(), 12, area || null), 'Слабких місць не знайдено — так тримати!'); }
  function startVocab(o) {
    o = o || {};
    var c = o.cat ? Items.cat(o.cat) : null;
    startList('vocab', null, Items.vocabSession(st(), o), 'У цій темі ще немає слів', { title: c ? c.title : 'Слова' });
  }
  function startConj(o) { startList('conj', null, Items.conjSession(st(), o || {}), 'Оберіть хоча б одне дієслово і час'); }
  function startListen() { startList('listen', null, Items.listenSession(st(), 10), 'Немає слів для аудіювання'); }
  function startDict() { startList('dict', null, Items.dictSession(st(), 10), 'Немає слів для диктанту'); }
  function startSpeak() { startList('speak', null, Items.speakSession(st(), 6), 'Немає фраз для вимови'); }
  function startKeys(mode, keys, title) { startList(mode, null, keys, 'Немає завдань', { title: title }); }
  function startPlacement() {
    var cat = Learn.Placement(Items.placementItems());
    var first = cat.next();
    if (!first) { UI.toast('Тест рівня недоступний'); return; }
    newSession('placement', null, ['p:' + first.id], { place: cat });
    open();
  }

  function resume(r) {
    var ids = r.mode === 'topic' ? Engine.known(r.ids) : r.ids.filter(function (k) { return !!Items.resolve(k); });
    if (!ids.length || r.i >= ids.length) {
      st().resume = null;
      Store.save();
      UI.toast('Не вдалося відновити заняття');
      Router.refresh();
      return;
    }
    if (r.mode === 'topic' && r.topic && Engine.qByTopic[r.topic]) { startTopic(r.topic, {}); return; }
    newSession(r.mode, r.topic, ids, { timeLimit: r.timeLimit || 0 });
    var known = {};
    ids.forEach(function (id) { known[id] = 1; });
    S.log = r.log.filter(function (l) { return known[l[0]]; }).map(function (l) { return { id: l[0], pick: l[1], ok: !!l[2] }; });
    S.ok = S.log.filter(function (l) { return l.ok; }).length;
    S.wrong = S.log.length - S.ok;
    ids.forEach(function (k) { if (/~\d+$/.test(k)) S.again[base(k)] = 1; });
    S.i = Math.min(r.i, ids.length);
    S.elapsed = r.elapsed || 0;
    S.started = r.started || Date.now();
    if (S.mode === 'exam' && S.timeLimit && elapsed() >= S.timeLimit) S.endReason = 'time';
    open();
  }

  function resumeInfo(r) {
    if (!r || r.i >= r.ids.length) return null;
    return { title: titleFor(r.mode, r.topic), sub: 'завдання ' + (r.i + 1) + ' з ' + r.ids.length };
  }

  function clear() {
    clearTimeout(advTimer);
    stopTick();
    Speech.stop();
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

  // ---------- поточне завдання ----------
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  function ensureCur() {
    while (S && S.i < S.ids.length) {
      var key = S.ids[S.i];
      if (S.cur && S.cur.key === key) return S.cur.it;
      var it = Items.resolve(key);
      if (it) {
        var shuffle = it.kind === 'mcq' && (it.t === 'q' || it.t === 'p');
        S.cur = {
          key: key, it: it, perm: it.kind === 'mcq' ? (shuffle ? U.shuffle(range(it.opts.length)) : range(it.opts.length)) : null,
          answered: false, pick: -1, ans: null, locked: false, auto: false, attempt: /~\d+$/.test(key) ? 1 : 0, fb: '', input: '', rec: false
        };
        return it;
      }
      S.i++;   // завдання зникло з курсу — пропускаємо
    }
    return null;
  }
  function cur() { return S && S.cur ? S.cur.it : null; }
  function canSkip(it) { return S.mode !== 'exam' && (it.skip || S.mode !== 'topic'); }

  // ---------- відповідь ----------
  function pick(i) {
    if (!S || !S.cur) return;
    var c = S.cur, it = c.it;
    if (!it || it.kind !== 'mcq') return;
    if (c.answered) { if (!c.locked) showOption(i); return; }
    if (S.done) return;
    var ok = i !== 4 && i === it.correct;
    answer({ v: ok ? 'ok' : 'no', pick: i });
  }

  function check() {
    if (!S || !S.cur || S.cur.answered || S.done) return;
    var it = S.cur.it;
    if (it.kind !== 'input') return;
    var f = document.getElementById('q-field');
    var val = f ? f.value : S.cur.input;
    if (!String(val || '').trim()) { if (f) f.focus(); return; }
    S.cur.input = val;
    var g = it.check(val);
    g.input = val;
    g.pick = -1;
    answer(g);
  }

  function giveUp() {
    if (!S || !S.cur || S.cur.answered || S.done) return;
    var it = S.cur.it;
    if (it.kind === 'mcq') { pick(4); return; }
    answer({ v: 'no', pick: 4, input: it.kind === 'input' ? '' : null });
  }

  function answer(ans) {
    var c = S.cur, it = c.it, s = st();
    c.answered = true; c.pick = ans.pick; c.ans = ans;
    var ok = ans.v === 'ok', mid = ans.v === 'mid';
    var res = { srs: null, xp: 0 };
    if (S.mode === 'placement') S.place.answer(it.p, ans.pick === 4 ? 'skip' : ok ? 'ok' : 'wrong');
    else res = Items.record(s, it, ans);
    S.xp += res.xp;
    S.log.push({ id: c.key, pick: ans.pick, ok: ok || mid, v: ans.v });
    if (ok || mid) S.ok++; else S.wrong++;
    var again = false;
    if (!ok && !mid && REQUEUE[S.mode] && !S.again[base(c.key)]) {
      S.again[base(c.key)] = 1;
      S.ids.push(base(c.key) + '~2');
      again = true;
    }
    if (S.mode === 'exam' && S.wrong > Engine.EXAM_MAX_MISTAKES) {
      S.done = true; S.endReason = 'mistakes'; recordExam(false);
    } else if (S.mode === 'placement') {
      var nx = S.place.done() || S.ids.length >= PLACEMENT_MAX ? null : S.place.next();
      if (nx) S.ids.push('p:' + nx.id); else S.done = true;
    } else if (S.i >= S.ids.length - 1) {
      S.done = true;
      if (S.mode === 'exam') recordExam(S.wrong <= Engine.EXAM_MAX_MISTAKES);
    }
    c.fb = it.noFb ? '' : it.explain(ans, { item: it, xp: res.xp, srs: res.srs, attempt: c.attempt, again: again });
    var delay = s.settings.delay;
    if (S.mode === 'placement') delay = 650;
    c.auto = (ok || S.mode === 'placement') && delay > 0;
    c.locked = c.auto && S.mode === 'placement';
    persist();
    paint(true);
    if (it.t === 'w' && it.kind !== 'speak' && s.settings.tts) TTS.speak(it.w.es);
    announce(ok ? 'Правильно.' : mid ? 'Майже правильно.' : 'Неправильно.');
    if (c.auto) advTimer = setTimeout(function () { c.locked = false; next(); }, delay);
  }

  // Торкнулися іншого варіанта після відповіді — показати пояснення до нього.
  function showOption(i) {
    var det = document.querySelector('#q-fb details.fb-more');
    if (!det) return;
    det.open = true;
    var row = det.querySelectorAll('.fb-opt')[i];
    if (row) {
      var r = row.getBoundingClientRect();
      window.scrollBy({ top: r.top - (window.innerHeight || 600) * 0.35, behavior: App.animations() ? 'smooth' : 'auto' });
      row.classList.remove('flash');
      void row.offsetWidth;
      row.classList.add('flash');
    }
  }

  function cancelAuto() {
    if (!S || !S.cur || !S.cur.auto || S.cur.locked) return;
    clearTimeout(advTimer);
    S.cur.auto = false;
    var b = document.getElementById('q-bar');
    if (b) b.innerHTML = barHtml();
  }

  function next() {
    clearTimeout(advTimer);
    if (!S) return;
    if (S.done) { finish(); return; }
    if (!S.cur || !S.cur.answered) return;
    S.i++;
    S.cur = null;
    TTS.stop();
    Speech.stop();
    Router.refresh(true);
  }

  function finish() {
    clearTimeout(advTimer);
    stopTick();
    TTS.stop();
    Speech.stop();
    if (!S) return;
    var s = S, stt = st();
    S = null;
    if (s.mode === 'exam') {
      Router.replace('result', {
        passed: s.passed, mistakes: s.wrong, seconds: Math.round((s.elapsed || 0) / 1000), n: s.log.length, total: s.ids.length,
        timeout: s.endReason === 'time',
        wrong: s.log.filter(function (l) { return !l.ok; }).map(function (l) { return { id: l.id, pick: l.pick }; })
      });
      return;
    }
    if (s.mode === 'placement') {
      var th = s.place.mean();
      Learn.applyPlacement(stt, th);
      Learn.addXp(stt, Learn.XP.placement);
      Store.save();
      Router.replace('level', { theta: th, sd: s.place.sd(), n: s.log.length, log: s.log.map(function (l) { return { id: l.id, pick: l.pick, ok: l.ok }; }), xp: Learn.XP.placement });
      return;
    }
    var wrongKeys = U.uniq(s.log.filter(function (l) { return !l.ok; }).map(function (l) { return base(l.id); }));
    var answered = s.log.length;
    Router.replace('summary', {
      mode: s.mode, topic: s.topic, title: s.title, ok: s.ok, bad: s.wrong, total: answered, xp: s.xp,
      wrong: wrongKeys, theta0: s.theta0, theta1: Learn.theta(stt)
    });
  }

  function announce(msg) {
    var el = document.getElementById('q-live');
    if (el) { el.textContent = ''; setTimeout(function () { el.textContent = msg; }, 30); }
  }

  // ---------- розмітка ----------
  function optHtml(it, orig, k) {
    var c = S.cur, answered = c.answered;
    var cls = 'opt', mk = String(k + 1), aria = '';
    if (answered) {
      cls += ' answered';
      if (orig === it.correct) { cls += ' ok'; mk = ICONS.check; aria = it.opts[orig] + (it.q && Engine.isErrorQ(it.q) ? ' — тут помилка, правильно: ' + it.q.say : ' — правильна відповідь'); }
      else if (orig === c.pick) { cls += ' bad'; mk = ICONS.cross; aria = it.opts[orig] + ' — ваша відповідь, неправильна'; }
      else cls += ' rest';
    }
    // «Знайдіть помилку»: після відповіді закреслюємо помилкове речення і показуємо виправлене.
    var txt = answered && orig === it.correct && it.q && Engine.isErrorQ(it.q)
      ? '<s>' + U.esc(it.opts[orig]) + '</s> → ' + U.esc(it.q.say)
      : U.esc(it.opts[orig]);
    return '<button type="button" class="' + cls + '" data-act="pick" data-i="' + orig + '"' + (aria ? ' aria-label="' + U.esc(aria) + '"' : '') + '>' +
      '<span class="opt-k">' + mk + '</span><span class="opt-t"' + (it.optLang === 'es' || (it.q && Engine.isErrorQ(it.q)) ? ' lang="es"' : '') + '>' + txt + '</span></button>';
  }

  function optsHtml(it) {
    var c = S.cur;
    var h = c.perm.map(function (orig, k) { return optHtml(it, orig, k); }).join('');
    if (canSkip(it) && (!c.answered || c.pick === 4)) {
      h += '<button type="button" class="opt skip' + (c.answered ? ' answered' : '') + '" data-act="pick" data-i="4"' + (c.answered ? ' disabled' : '') + '><span class="opt-t">' + (c.answered ? 'Ви обрали «Не знаю»' : 'Не знаю') + '</span></button>';
    }
    return h;
  }

  function inputHtml(it) {
    var c = S.cur, a = c.ans;
    var cls = 'q-field' + (a ? (a.v === 'ok' ? ' ok' : a.v === 'mid' ? ' accent' : ' bad') : '');
    return '<input id="q-field" class="' + cls + '" type="text" lang="es" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done"' +
      ' aria-label="Ваша відповідь" placeholder="' + U.esc(it.placeholder || 'Відповідь…') + '" value="' + U.esc(c.input || '') + '"' + (c.answered ? ' readonly' : '') + '>' +
      (c.answered ? '' : '<div class="acc-keys" role="group" aria-label="Іспанські літери">' + ACC.map(function (k) {
        return '<button type="button" data-act="qkey" data-k="' + k + '" aria-label="Вставити ' + k + '">' + k + '</button>';
      }).join('') + '</div>');
  }

  function speakHtml(it) {
    var c = S.cur;
    if (c.answered) return '';
    if (Speech.supported()) return '<p class="muted small center">Послухайте зразок, натисніть «Сказати» і вимовте фразу.</p>';
    return '<p class="muted small center">Цей браузер не розпізнає мовлення. Послухайте зразок, скажіть фразу вголос і чесно оцініть себе.</p>';
  }

  function barHtml() {
    var c = S.cur, it = c.it;
    if (!c.answered) {
      if (it.kind === 'input') {
        return '<div class="q-bar-in row2">' +
          '<button type="button" class="btn btn-ghost" data-act="qskip"><span>Не знаю</span></button>' +
          '<button type="button" class="btn btn-primary" data-act="qcheck" id="q-check"><span>Перевірити</span></button></div>';
      }
      if (it.kind === 'speak') {
        if (Speech.supported()) {
          return '<div class="q-bar-in row2">' +
            '<button type="button" class="btn btn-ghost" data-act="qplay">' + ICONS.speaker + '<span>Зразок</span></button>' +
            '<button type="button" class="btn btn-primary' + (c.rec ? ' rec' : '') + '" data-act="qmic" id="q-mic">' + ICONS.mic + '<span>' + (c.rec ? 'Слухаю…' : 'Сказати') + '</span></button></div>';
        }
        return '<div class="q-bar-in row2">' +
          '<button type="button" class="btn btn-ghost" data-act="qself" data-v="no"><span>Ще тренуюся</span></button>' +
          '<button type="button" class="btn btn-green" data-act="qself" data-v="ok"><span>Вийшло!</span></button></div>';
      }
      return '';
    }
    var label = 'Далі';
    if (S.done) label = S.mode === 'exam' ? (S.endReason === 'mistakes' ? 'Завершити' : 'Результат') : S.mode === 'placement' ? 'Мій рівень' : 'Готово';
    var auto = c.auto ? '<i class="auto" style="animation-duration:' + (S.mode === 'placement' ? 650 : st().settings.delay) + 'ms"></i>' : '';
    return '<div class="q-bar-in"><button type="button" class="btn btn-primary" data-act="next" id="q-next"><span>' + label + '</span>' + (label === 'Далі' ? ICONS.chevron : '') + auto + '</button></div>';
  }

  function progressPct() {
    if (S.mode === 'placement') return Math.min(100, Math.round(S.log.length * 100 / Math.max(12, Math.min(PLACEMENT_MAX, S.log.length + 6))));
    return U.pct(S.log.length, Math.max(1, S.ids.length));
  }
  function progressText() {
    if (S.mode === 'placement') return 'питання ' + (S.i + 1);
    return (S.i + 1) + ' з ' + S.ids.length;
  }

  function examHtml() {
    if (S.mode !== 'exam') return '';
    var cells = S.ids.map(function (id, k) {
      var l = S.log[k], cls = l ? (l.ok ? 'ok' : 'bad') : '';
      if (k === S.i) cls += ' cur';
      return '<i class="' + cls + '"></i>';
    }).join('');
    var timer = S.timeLimit
      ? '<span class="timer' + (timeLeft() < 60000 ? ' low' : '') + '" id="q-timer">' + ICONS.timer + '<span>' + U.fmtDur(Math.max(0, timeLeft()) / 1000) + '</span></span>'
      : '';
    var m = S.wrong;
    return '<div id="q-strip"><div class="strip" style="grid-template-columns:repeat(' + S.ids.length + ',minmax(0,1fr))" aria-hidden="true">' + cells + '</div>' +
      '<div class="qmeta"><span class="mcount' + (m ? ' has' : '') + '">Помилок: ' + m + (m <= Engine.EXAM_MAX_MISTAKES ? ' з ' + Engine.EXAM_MAX_MISTAKES + ' допустимих' : '') + '</span>' + timer + '</div></div>';
  }

  var LVL_COLOR = { A1: '#4CD964', A2: '#5AC8FA', B1: '#007AFF', B2: '#5856D6', C1: '#FF9500', C2: '#FF2D55' };

  function cardHtml(it) {
    var c = S.cur;
    var pill = it.lvl ? '<span class="pill" style="background:' + (LVL_COLOR[it.lvl] || 'var(--gray)') + '">' + U.esc(it.lvl) + '</span>' : '';
    var tag = it.tag ? '<span>· ' + U.esc(it.tag) + '</span>' : '';
    var audio = '';
    if (it.listen || it.kind === 'speak') {
      audio = '<div class="q-audio"><button type="button" class="big-say" data-act="qplay" aria-label="Прослухати">' + ICONS.speaker + '</button>' +
        '<button type="button" class="slow-say" data-act="qplay" data-slow="1" aria-label="Прослухати повільно">' + ICONS.turtle + '</button></div>';
    }
    var tools = '';
    if (!it.listen && it.kind !== 'speak' && it.t === 'w' && it.mode === 'm') {
      tools = '<div class="q-tools"><button type="button" class="chip tts" data-act="qplay">' + ICONS.speaker + '<span>Послухати</span></button></div>';
    }
    var showHint = it.hint && !(it.listen && !c.answered);
    return '<div class="q-card" id="q-card">' +
      '<div class="q-type"><span>' + U.esc(it.label) + '</span>' + pill + tag + '</div>' + audio +
      '<p class="q-text" id="q-text" data-focus tabindex="-1">' + it.prompt(c.answered) + '</p>' +
      (showHint ? '<p class="q-hint">' + U.esc(it.hint) + '</p>' : '') + tools + '</div>';
  }

  function render() {
    if (!S) {
      return Screens.nav({ title: 'Заняття', left: '<button type="button" class="nav-btn" data-act="home">Закрити</button>' }) +
        '<div class="pg">' + Screens.empty('check', 'green', 'Заняття завершено', 'Поверніться на головний екран, щоб почати нове.', Screens.btn('На головну', 'home', 'primary')) + '</div>';
    }
    var it = ensureCur();
    if (!it) {
      S.done = true;
      setTimeout(finish, 0);
      return '<div class="pg"></div>';
    }
    var c = S.cur, s = st();
    var right = '';
    if (it.fav) {
      var isFav = s.favorites.indexOf(it.fav) >= 0;
      right += '<button type="button" class="nav-btn nav-ico' + (isFav ? ' on' : '') + '" id="q-fav" data-act="qfav" aria-pressed="' + isFav + '" aria-label="Обране">' + (isFav ? ICONS.starFill : ICONS.star) + '</button>';
    }
    if (it.t === 'q') right += '<button type="button" class="nav-btn nav-ico" data-act="qmenu" aria-label="Більше">' + ICONS.more + '</button>';
    var area = it.kind === 'mcq' ? '<div class="opts" id="q-opts" role="group" aria-label="Варіанти відповіді">' + optsHtml(it) + '</div>'
      : it.kind === 'input' ? '<div class="q-input" id="q-input">' + inputHtml(it) + '</div>'
      : '<div class="q-input" id="q-input">' + speakHtml(it) + '</div>';
    return Screens.nav({
      left: '<button type="button" class="nav-btn" data-act="qclose">' + (S.mode === 'exam' || S.mode === 'placement' ? 'Вийти' : 'Закрити') + '</button>',
      title: S.title, sub: progressText(), right: right, prog: progressPct(), id: 'q-nav'
    }) +
      '<div class="pg quiz">' + examHtml() + cardHtml(it) + area +
      '<div id="q-fb">' + c.fb + '</div>' +
      '<div class="sr" id="q-live" aria-live="assertive"></div></div>' +
      '<div class="q-bar' + (barHtml() ? '' : ' hide') + '" id="q-bar">' + barHtml() + '</div>';
  }

  // Оновити змінні частини без повного перемальовування (зберігає прокрутку й анімації).
  function paint(justAnswered) {
    var it = cur();
    if (!it) return;
    var c = S.cur;
    var o = document.getElementById('q-opts');
    if (o) o.innerHTML = optsHtml(it);
    var inp = document.getElementById('q-input');
    if (inp) inp.innerHTML = it.kind === 'input' ? inputHtml(it) : speakHtml(it);
    var card = document.getElementById('q-card');
    if (card && justAnswered) {
      var t = document.getElementById('q-text');
      if (t) t.innerHTML = it.prompt(true);
      if (it.hint && it.listen) {
        if (!card.querySelector('.q-hint')) t.insertAdjacentHTML('afterend', '<p class="q-hint">' + U.esc(it.hint) + '</p>');
      }
    }
    var fb = document.getElementById('q-fb');
    if (fb) fb.innerHTML = c.fb;
    var b = document.getElementById('q-bar');
    if (b) { var h = barHtml(); b.innerHTML = h; b.classList.toggle('hide', !h); }
    var nav = document.getElementById('q-nav');
    if (nav) {
      var pi = nav.querySelector('.nav-prog i');
      if (pi) pi.style.width = progressPct() + '%';
      var sm = nav.querySelector('.nav-t small');
      if (sm) sm.textContent = progressText();
    }
    var strip = document.getElementById('q-strip');
    if (strip) strip.outerHTML = examHtml();
    if (justAnswered && fb && fb.firstChild) {
      var r = fb.getBoundingClientRect(), vh = window.innerHeight || 600;
      if (r.top > vh * 0.62) window.scrollBy({ top: r.top - vh * 0.38, behavior: App.animations() ? 'smooth' : 'auto' });
    }
    if (justAnswered) {
      var nb = document.getElementById('q-next');
      if (nb && !c.auto) U.focus(nb);
    }
  }

  function after() {
    Router.setGuard({ active: function () { return !!S && !S.done && S.log.length > 0; }, prompt: exitPrompt });
    if (S && S.endReason === 'time') {
      if (S.done) finish(); else timeUp();
      return;
    }
    var it = cur();
    if (!it || S.cur.answered) return;
    var f = document.getElementById('q-field');
    if (f) {
      f.addEventListener('input', function () { if (S && S.cur) S.cur.input = f.value; });
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } });
      if (Router.depth() > 0) U.focus(f);
    }
    if ((it.listen || it.kind === 'speak') && st().settings.tts) play(false);
  }

  function play(slow) {
    var it = cur();
    if (!it) return;
    var text = it.kind === 'speak' ? it.target : it.say;
    if (!text) return;
    var btn = document.querySelector('.q-audio .big-say');
    if (btn && !slow) { btn.classList.remove('playing'); void btn.offsetWidth; btn.classList.add('playing'); setTimeout(function () { btn.classList.remove('playing'); }, 1400); }
    TTS.speak(text, slow ? 0.6 : null);
  }

  // ---------- розпізнавання мовлення ----------
  var Speech = (function () {
    var R = null, rec = null;
    try { R = window.SpeechRecognition || window.webkitSpeechRecognition || null; } catch (e) { R = null; }
    function supported() { return !!R; }
    function listen(onDone) {
      if (!R) { onDone(null, 'unsupported'); return; }
      stop();
      var done = false;
      function fin(alts, err) { if (done) return; done = true; onDone(alts, err); }
      try {
        rec = new R();
        rec.lang = 'es-ES';
        rec.interimResults = false;
        rec.maxAlternatives = 4;
        rec.continuous = false;
        rec.onresult = function (e) {
          var alts = [], r = e.results && e.results[0];
          if (r) for (var i = 0; i < r.length; i++) alts.push(r[i].transcript);
          fin(alts);
        };
        rec.onerror = function (e) { fin(null, (e && e.error) || 'error'); };
        rec.onend = function () { fin(null, 'no-speech'); };
        rec.start();
      } catch (e) { fin(null, 'error'); }
    }
    function stop() { try { if (rec) rec.abort(); } catch (e) { /* ignore */ } rec = null; }
    return { supported: supported, listen: listen, stop: stop };
  })();

  function mic() {
    var c = S && S.cur;
    if (!c || c.answered || c.it.kind !== 'speak') return;
    if (c.rec) { Speech.stop(); c.rec = false; paintBar(); return; }
    TTS.stop();
    c.rec = true;
    paintBar();
    Speech.listen(function (alts, err) {
      if (!S || S.cur !== c) return;
      c.rec = false;
      if (!alts || !alts.length) {
        paintBar();
        if (err === 'not-allowed' || err === 'service-not-allowed') UI.toast('Дозвольте доступ до мікрофона в налаштуваннях браузера', 3500);
        else if (err === 'no-speech' || err === 'aborted') UI.toast('Нічого не почули — спробуйте ще раз');
        else UI.toast('Розпізнавання недоступне. Спробуйте ще раз.');
        return;
      }
      var best = null;
      alts.forEach(function (a) { var m = U.wordMatch(c.it.target, a); if (!best || m.score > best.score) { best = m; best.said = a; } });
      answer({ v: best.score >= 85 ? 'ok' : best.score >= 55 ? 'mid' : 'no', pick: -1, words: best.words, score: best.score, said: best.said });
    });
  }
  function paintBar() { var b = document.getElementById('q-bar'); if (b) b.innerHTML = barHtml(); }

  // ---------- вихід ----------
  function exitPrompt() {
    if (!S) { Router.back(true); return; }
    if (S.done) { finish(); return; }
    var exam = S.mode === 'exam', place = S.mode === 'placement';
    if (!S.log.length) { quit(); return; }
    UI.modal({
      title: exam ? 'Вийти з іспиту?' : place ? 'Перервати тест рівня?' : 'Завершити заняття?',
      text: exam ? 'Результат цього іспиту не буде збережено. Відповіді на окремі питання вже враховано.'
        : place ? 'Рівень не буде змінено. Тест можна пройти будь-коли.'
          : 'Усі відповіді вже збережено' + (RESUMABLE[S.mode] ? ' — можна продовжити з цього місця.' : '.'),
      actions: [
        { label: exam ? 'Вийти з іспиту' : place ? 'Перервати' : 'Вийти', kind: exam || place ? 'danger' : 'primary', value: true },
        { label: exam ? 'Продовжити іспит' : 'Залишитися', kind: 'ghost', value: false }
      ]
    }).then(function (yes) { if (yes) quit(); });
  }
  function quit() {
    clearTimeout(advTimer);
    stopTick();
    TTS.stop();
    Speech.stop();
    if (S && S.mode === 'exam') { st().resume = null; Store.save(); }
    else if (S) persist();
    S = null;
    Router.back(true);
  }

  // ---------- дії ----------
  A.pick = function (el) { pick(+el.getAttribute('data-i')); };
  A.next = function () { next(); };
  A.qcheck = function () { check(); };
  A.qskip = function () { giveUp(); };
  A.qclose = function () { exitPrompt(); };
  A.qplay = function (el) { play(el && el.getAttribute('data-slow') === '1'); };
  A.qmic = function () { mic(); };
  A.qself = function (el) {
    var c = S && S.cur;
    if (!c || c.answered) return;
    answer({ v: el.getAttribute('data-v') === 'ok' ? 'ok' : 'no', pick: -1 });
  };
  A.qkey = function (el) { insertChar(el.getAttribute('data-k')); };
  A.qfav = function (el) {
    var it = cur();
    if (!it || !it.fav) return;
    var s = st(), i = s.favorites.indexOf(it.fav), on = i < 0;
    if (on) s.favorites.push(it.fav); else s.favorites.splice(i, 1);
    Store.save();
    el.innerHTML = on ? ICONS.starFill : ICONS.star;
    el.setAttribute('aria-pressed', on ? 'true' : 'false');
    el.classList.toggle('on', on);
    UI.hud(on ? 'Додано в обране' : 'Прибрано з обраного', on ? ICONS.starFill : ICONS.star, 900);
  };
  A.qmenu = function () {
    var it = cur();
    if (!it || !it.q) return;
    var q = it.q, sec = Engine.section(q.theory);
    var acts = [];
    if (sec) acts.push({ label: 'Відкрити урок: ' + sec.title, value: 'lesson' });
    acts.push({ label: 'Скопіювати ID питання', value: 'copy' });
    UI.sheet({ title: 'Питання ' + q.id, actions: acts, onOpen: function (box) {
      var b = box.querySelector('[data-mi="' + (sec ? 1 : 0) + '"]');
      if (b) b.addEventListener('click', function () {
        UI.copyText(q.id).then(function (ok) { if (ok) UI.toast('ID скопійовано: ' + q.id); else UI.showCopyFallback('ID питання', q.id); });
      }, true);
    } }).then(function (v) { if (v === 'lesson') A.qtheory(); });
  };
  A.qtheory = function () {
    var it = cur();
    if (!it || !it.q) return;
    var sec = Engine.section(it.q.theory);
    if (sec) Router.go('lesson', { topic: sec.topic, sec: sec.sec, fromQuiz: true });
  };

  function insertChar(ch) {
    var f = document.getElementById('q-field');
    if (!f || f.readOnly) return;
    var s0 = f.selectionStart == null ? f.value.length : f.selectionStart;
    var s1 = f.selectionEnd == null ? f.value.length : f.selectionEnd;
    f.value = f.value.slice(0, s0) + ch + f.value.slice(s1);
    try { f.setSelectionRange(s0 + ch.length, s0 + ch.length); } catch (e) { /* ignore */ }
    if (S && S.cur) S.cur.input = f.value;
    f.focus();
  }

  // Літери з наголосом: не забираємо фокус з поля (інакше на телефоні ховається клавіатура).
  document.addEventListener('touchstart', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.acc-keys button') : null;
    if (!b) return;
    e.preventDefault();
    insertChar(b.getAttribute('data-k'));
  }, { passive: false });
  document.addEventListener('mousedown', function (e) {
    if (e.target && e.target.closest && e.target.closest('.acc-keys button')) e.preventDefault();
  });

  // Будь-яке торкання під час автопереходу зупиняє його — можна спокійно дочитати пояснення.
  document.addEventListener('click', function (e) {
    if (!S || !S.cur || !S.cur.auto || S.cur.locked) return;
    if (e.target && e.target.closest && e.target.closest('#q-next')) return;
    cancelAuto();
  }, true);

  // Клавіатура (на комп'ютері): 1–4 — варіант, 0 — «Не знаю», Enter — перевірити / далі.
  document.addEventListener('keydown', function (e) {
    var c = Router.cur();
    if (!S || !c || c.name !== 'quiz' || UI.isModalOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var it = cur();
    if (it && it.kind === 'mcq' && S.cur && e.key >= '1' && e.key <= String(S.cur.perm.length)) { pick(S.cur.perm[+e.key - 1]); e.preventDefault(); }
    else if (it && it.kind === 'mcq' && e.key === '0' && canSkip(it)) { pick(4); e.preventDefault(); }
    else if (e.key === 'Enter' && tag !== 'BUTTON') {
      var b = document.getElementById('q-next') || document.getElementById('q-check');
      if (b) { b.click(); e.preventDefault(); }
    }
  });

  function register() {
    Router.reg('quiz', { render: render, after: after, modal: true, title: function () { return S ? S.title : 'Заняття'; } });
  }

  return {
    actions: A, register: register, titleFor: titleFor, resumeInfo: resumeInfo,
    startTopic: startTopic, startReview: startReview, startMistakes: startMistakes,
    startFavorites: startFavorites, startExam: startExam, resume: resume, clear: clear,
    startSmart: startSmart, startSrs: startSrs, startWeak: startWeak, startVocab: startVocab, startConj: startConj,
    startListen: startListen, startDict: startDict, startSpeak: startSpeak, startPlacement: startPlacement, startKeys: startKeys,
    speechSupported: function () { return Speech.supported(); },
    _session: function () { return S; }
  };
})();
