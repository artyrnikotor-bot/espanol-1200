/* Екрани додатка (крім екрана питання — він у quiz-view.js, і бекапу — backup.js). */
var Screens = (function () {
  'use strict';
  var A = {};

  function st() { return Store.get(); }

  // ---------- спільні шматки розмітки ----------
  function ib(act, icon, label, attrs) {
    return '<button type="button" class="ib" data-act="' + act + '" aria-label="' + U.esc(label) + '" title="' + U.esc(label) + '"' + (attrs || '') + '>' + icon + '</button>';
  }

  function top(o) {
    var left = o.close ? ib(o.closeAct || 'back', ICONS.close, 'Закрити') : ib(o.backAct || 'back', ICONS.back, 'Назад');
    return '<header class="top"><div class="top-in">' + left +
      '<div class="top-t"><div class="top-title">' + U.esc(o.title || '') + '</div>' +
      (o.sub ? '<div class="top-sub">' + o.sub + '</div>' : '') + '</div>' +
      (o.right || '<span class="ib-sp"></span>') + '</div></header>';
  }

  function pbar(p, cls) {
    return '<div class="pbar' + (cls ? ' ' + cls : '') + '" role="presentation"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>';
  }

  function btn(label, act, kind, attrs, icon) {
    return '<button type="button" class="btn btn-' + (kind || 'ghost') + '" data-act="' + act + '"' + (attrs || '') + '>' + (icon || '') + '<span>' + label + '</span></button>';
  }

  function sw(key, on, label) {
    return '<button type="button" class="switch" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + U.esc(label) + '" data-act="toggle" data-k="' + key + '"></button>';
  }

  var LOGO = '<svg class="logo" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><rect width="40" height="40" rx="11" fill="currentColor"/>' +
    '<path d="M13 29V15.5L27 29V15.5" fill="none" stroke="var(--logo-ink)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M13.5 10.5c2-2 4.2-2 6.3 0s4.3 2 6.4 0" fill="none" stroke="var(--logo-ink)" stroke-width="2.6" stroke-linecap="round"/></svg>';

  function statusChip(ts) {
    if (ts.status === 'done') return '<span class="status done">✓ пройдено</span>';
    if (ts.status === 'progress') return '<span class="status prog">в процесі</span>';
    return '<span class="status">не почато</span>';
  }

  function empty(icon, title, text, action) {
    return '<div class="empty"><span class="empty-i">' + icon + '</span><h2>' + U.esc(title) + '</h2><p>' + U.esc(text) + '</p>' + (action || '') + '</div>';
  }

  // ---------- перший запуск ----------
  function renderWelcome() {
    function li(icon, t, d) {
      return '<li><span class="wl-i">' + icon + '</span><span><b>' + t + '</b><span>' + d + '</span></span></li>';
    }
    return '<main class="welcome wrap">' +
      '<div class="wel-hero"><span class="wel-logo">' + LOGO + '</span>' +
      '<h1 data-focus tabindex="-1">¡Hola! Це «Español&nbsp;·&nbsp;Тести»</h1>' +
      '<p class="lead">Іспанська з нуля у форматі тестів, як для іспиту з ПДР: одна відповідь із чотирьох, пояснення до кожного варіанта, робота над помилками і коротка теорія.</p></div>' +
      '<ul class="wel-list">' +
      li(ICONS.topics, 'Теми від простого до складного', 'До кожної — короткий урок із прикладами та озвучкою.') +
      li(ICONS.exam, 'Режим «Іспит»', '20 питань з усіх тем. Третя помилка — іспит не складено.') +
      (GoogleProgress.enabled()
        ? li(ICONS.backup, 'Кожна відповідь зберігається одразу', 'На цьому пристрої — завжди. Увійдіть через Google, і копія прогресу автоматично оновлюватиметься на вашому Google Drive.')
        : li(ICONS.backup, 'Прогрес зберігається на цьому пристрої', 'Без реєстрації. Час від часу робіть бекап: Налаштування → Бекап прогресу.')) +
      li(ICONS.phone, 'Додайте сайт на головний екран', 'iPhone: «Поділитися» → «На початковий екран». Android: ⋮ → «Додати на головний екран».') +
      '</ul>' +
      '<div class="bar">' + btn('Почати', 'welcomeDone', 'primary') + '</div></main>';
  }

  A.welcomeDone = function () {
    var s = st();
    s.meta.welcomed = true;
    Store.save();
    if (GoogleProgress.needsChoice()) Router.start('signin', { first: true });
    else Router.start('home');
  };

  // ---------- головний екран «Мій шлях» ----------
  function continueInfo() {
    var s = st(), r = s.resume;
    if (r && r.i < r.ids.length && Engine.known(r.ids).length) {
      return { label: 'Продовжити', sub: QuizView.titleFor(r.mode, r.topic) + ' · питання ' + (r.i + 1) + ' з ' + r.ids.length };
    }
    var rec = Engine.recommended(s);
    if (rec) {
      var pos = s.position[rec.id];
      var sub = 'Тема ' + rec.order + ' · ' + rec.title;
      if (pos && pos.i > 0 && pos.i < pos.ids.length) sub += ' · питання ' + (pos.i + 1) + ' з ' + pos.ids.length;
      return { label: Object.keys(s.answers).length ? 'Продовжити' : 'Почати навчання', sub: sub };
    }
    if (!Engine.topics.length) return { label: 'Скоро', sub: 'Питання ще готуються' };
    return { label: 'Скласти іспит', sub: 'Усі теми пройдено — перевірте себе' };
  }

  A.continue = function () {
    var s = st(), r = s.resume;
    if (r && r.i < r.ids.length && Engine.known(r.ids).length) { QuizView.resume(r); return; }
    var rec = Engine.recommended(s);
    if (rec) QuizView.startTopic(rec.id, {});
    else if (Engine.topics.length) QuizView.startExam();
  };

  function needBackup(s) {
    var ids = Object.keys(s.answers);
    if (!ids.length || GoogleProgress.backedUpRecently()) return false;
    var ref = s.lastBackupAt;
    if (!ref) {
      ref = Date.now();
      ids.forEach(function (id) { var t = s.answers[id].t; if (t && t < ref) ref = t; });
    }
    var week = 7 * 864e5, now = Date.now();
    return now - ref > week && now - (s.meta.backupHiddenAt || 0) > week;
  }

  function banner(kind, icon, title, text, action, closeAct) {
    return '<div class="banner' + (kind ? ' ' + kind : '') + '" role="note"><span class="bn-i">' + icon + '</span>' +
      '<div class="bn-b"><b>' + U.esc(title) + '</b><p>' + U.esc(text) + '</p>' + (action || '') + '</div>' +
      (closeAct ? ib(closeAct, ICONS.close, 'Закрити') : '') + '</div>';
  }

  function banners() {
    var s = st(), out = '';
    var g = GoogleProgress.banner();
    if (g) {
      out += banner('warn', ICONS.backup, g.title, g.text,
        '<button type="button" class="link" data-act="' + g.act + '"' + (g.to ? ' data-to="' + g.to + '"' : '') + '>' + U.esc(g.label) + '</button>', g.close || null);
    }
    if (!Store.isPersistent()) {
      out += banner('warn', ICONS.warn, 'Прогрес у цьому браузері не зберігається — скористайся Експортом',
        'Після закриття сторінки відповіді зникнуть. Перед виходом зробіть експорт коду прогресу.',
        '<button type="button" class="link" data-act="go" data-to="backup">Відкрити бекап</button>', null);
    }
    if (App.newTopics.length) {
      var names = App.newTopics.map(function (id) { var t = Engine.topicById[id]; return t ? '«' + t.title + '»' : ''; }).filter(Boolean).join(', ');
      out += banner('', ICONS.info, 'Додано нові теми', names, null, 'dismissNew');
    }
    if (needBackup(s)) {
      out += banner('', ICONS.backup, 'Зробіть бекап прогресу', 'Останній бекап: ' + U.ago(s.lastBackupAt) + '. Це займе пів хвилини.',
        '<button type="button" class="link" data-act="go" data-to="backup">Зробити бекап</button>', 'dismissBackup');
    }
    return out;
  }

  A.dismissNew = function () {
    var s = st();
    s.meta.knownTopics = Engine.topics.map(function (t) { return t.id; });
    App.newTopics = [];
    Store.save();
    Router.refresh();
  };
  A.dismissBackup = function () {
    st().meta.backupHiddenAt = Date.now();
    Store.save();
    Router.refresh();
  };

  function tiles() {
    var s = st();
    var mist = Engine.mistakesIds(s).length, fav = Engine.favoritesIds(s).length;
    var thCount = Engine.topics.filter(function (t) { return Engine.theory[t.id]; }).length;
    var readCount = Engine.topics.filter(function (t) { return Engine.theory[t.id] && s.theoryRead.indexOf(t.id) >= 0; }).length;
    function tile(to, icon, label, sub, badge, badgeCls) {
      return '<button type="button" class="tile" data-act="go" data-to="' + to + '"><span class="ti">' + icon + '</span>' +
        '<span class="tl"><b>' + label + '</b><small>' + sub + '</small></span>' +
        (badge ? '<span class="badge' + (badgeCls ? ' ' + badgeCls : '') + '">' + badge + '</span>' : '') + '</button>';
    }
    return '<div class="tiles">' +
      '<button type="button" class="tile wide" data-act="exam"><span class="ti">' + ICONS.exam + '</span>' +
      '<span class="tl"><b>Іспит</b><small>20 питань, не більше 2 помилок</small></span><span class="chev">' + ICONS.chevron + '</span></button>' +
      tile('topics', ICONS.topics, 'Теми', Engine.topics.length + ' ' + U.plural(Engine.topics.length, 'тема', 'теми', 'тем')) +
      tile('theory', ICONS.book, 'Теорія', thCount ? 'прочитано ' + readCount + ' з ' + thCount : 'скоро') +
      tile('mistakes', ICONS.mistakes, 'Мої помилки', mist ? U.nq(mist) : 'немає', mist || null, 'bad') +
      tile('favorites', ICONS.star, 'Обране', fav ? U.nq(fav) : 'порожньо', fav || null) +
      tile('stats', ICONS.stats, 'Статистика', 'днів поспіль: ' + Engine.streak(s)) +
      tile('settings', ICONS.settings, 'Налаштування', 'бекап, вигляд') +
      '</div>';
  }

  function topicRow(t, s, rec) {
    var ts = Engine.topicStats(t.id, s);
    var isRec = rec && rec.id === t.id;
    var read = s.theoryRead.indexOf(t.id) >= 0;
    return '<button type="button" class="trow' + (isRec ? ' rec' : '') + (ts.status === 'done' ? ' done' : '') + '" data-act="topic" data-id="' + U.esc(t.id) + '">' +
      '<span class="tnum">' + t.order + '</span><span class="tbody">' +
      (isRec ? '<span class="rec-label">Рекомендовано далі</span>' : '') +
      '<span class="ttitle">' + U.esc(t.title) + '</span>' +
      '<span class="tdesc">' + U.esc(t.description) + '</span>' +
      '<span class="tmeta">' + pbar(U.pct(ts.learned, ts.total)) + '<span class="tcount">' + ts.learned + '/' + ts.total + '</span></span>' +
      '<span class="tfoot">' + statusChip(ts) + (read ? '<span class="read">' + ICONS.book + 'теорію прочитано</span>' : '') + '</span>' +
      '</span></button>';
  }

  function topicList(withHeader) {
    var s = st(), rec = Engine.recommended(s), out = withHeader ? '<h2 class="h2">Теми курсу</h2>' : '';
    Engine.LEVELS.forEach(function (L) {
      var list = Engine.topics.filter(function (t) { return t.level === L.id; });
      if (!list.length) return;
      out += '<div class="lvl"><b>' + L.id + '</b><span>' + L.name + '</span></div><div class="tlist">' +
        list.map(function (t) { return topicRow(t, s, rec); }).join('') + '</div>';
    });
    var left = Engine.allTopics.length - Engine.topics.length;
    if (left > 0) out += '<p class="note">Курс наповнюється: ще ' + left + ' ' + U.plural(left, 'тема', 'теми', 'тем') + ' в плані.</p>';
    return out;
  }

  function renderHome() {
    var s = st(), ov = Engine.overall(s), c = continueInfo();
    var segs = Engine.topics.map(function (t) {
      var ts = Engine.topicStats(t.id, s);
      return '<i><b style="width:' + U.pct(ts.learned, ts.total) + '%"></b></i>';
    }).join('');
    return '<section class="hero"><div class="hero-in">' +
      '<div class="brand">' + LOGO + '<span>Español · Тести</span></div>' +
      '<h1 data-focus tabindex="-1">Мій шлях</h1>' +
      '<div class="hero-stat"><span class="hero-pct">' + ov.pct + '%</span>' +
      '<span class="hero-sub">вивчено ' + ov.learned + ' з ' + U.nq(ov.total) + '</span></div>' +
      '<div class="path" aria-hidden="true">' + segs + '</div>' +
      '<button type="button" class="btn btn-continue" data-act="continue"><span class="bc-t"><b>' + c.label + '</b><small>' + U.esc(c.sub) + '</small></span>' + ICONS.play + '</button>' +
      '</div></section>' +
      '<main class="wrap home">' + banners() + tiles() + topicList(true) +
      '<p class="foot">' + U.esc(GoogleProgress.storageNote()) + ' Версія ' + U.esc(App.version()) + '</p></main>';
  }

  A.go = function (el) { Router.go(el.getAttribute('data-to')); };
  A.back = function () { Router.back(); };
  A.home = function () { Router.home(); };
  A.exam = function () { QuizView.startExam(); };
  A.topic = function (el) { Router.go('topic', { id: el.getAttribute('data-id') }); };

  // ---------- список тем ----------
  function renderTopics() {
    return top({ title: 'Теми' }) + '<main class="wrap">' + topicList(false) + '</main>';
  }

  // ---------- картка теми ----------
  function renderTopic(p) {
    var s = st(), t = Engine.topicById[p.id];
    if (!t || !Engine.qByTopic[t.id].length) return top({ title: 'Тема' }) + '<main class="wrap">' + empty(ICONS.info, 'Тему не знайдено', 'Можливо, вона ще готується.', '') + '</main>';
    var ts = Engine.topicStats(t.id, s);
    var pos = s.position[t.id];
    var hasPos = pos && pos.i > 0 && pos.i < pos.ids.length;
    var read = s.theoryRead.indexOf(t.id) >= 0;
    var hasTheory = !!Engine.theory[t.id];
    var id = ' data-id="' + U.esc(t.id) + '"';
    var acts = hasPos
      ? btn('Продовжити · питання ' + (pos.i + 1) + ' з ' + pos.ids.length, 'startTopic', 'primary', id, ICONS.play) +
        btn('Почати спочатку', 'restartTopic', 'ghost', id)
      : btn('Почати тест · ' + U.nq(ts.total), 'startTopic', 'primary', id, ICONS.play);
    if (ts.wrong) acts += btn('Повторити помилки теми (' + ts.wrong + ')', 'reviewTopic', 'ghost', id, ICONS.mistakes);
    if (hasTheory) acts += btn((read ? 'Теорія теми · прочитано ✓' : 'Теорія теми'), 'lesson', 'ghost', id, ICONS.book);
    return top({ title: 'Тема ' + t.order }) + '<main class="wrap">' +
      '<div class="card topic-head"><span class="lvl-chip">' + t.level + ' · ' + U.esc(Engine.levelName(t.level)) + '</span>' +
      '<h1 data-focus tabindex="-1">' + U.esc(t.title) + '</h1><p class="muted">' + U.esc(t.description) + '</p>' +
      pbar(U.pct(ts.learned, ts.total), 'lg') +
      '<div class="figs"><div><b>' + ts.learned + '/' + ts.total + '</b><span>вивчено</span></div>' +
      '<div><b>' + ts.answered + '</b><span>з відповіддю</span></div>' +
      '<div><b>' + ts.wrong + '</b><span>з помилкою</span></div></div>' +
      '<div class="th-foot">' + statusChip(ts) + '</div></div>' +
      '<div class="stack">' + acts + '</div>' +
      '<div class="list"><div class="row"><span class="row-l">' + ICONS.shuffle + '<span>Перемішати питання<small>Нові й помилкові однаково йдуть першими</small></span></span>' +
      sw('shuffle', s.settings.shuffle, 'Перемішати питання') + '</div></div>' +
      '</main>';
  }

  A.startTopic = function (el) { QuizView.startTopic(el.getAttribute('data-id'), {}); };
  A.restartTopic = function (el) {
    var id = el.getAttribute('data-id');
    UI.confirm('Почати тему спочатку?', 'Позицію в темі буде скинуто. Ваші відповіді й статистика збережуться.', 'Почати спочатку', 'Скасувати')
      .then(function (yes) { if (yes) QuizView.startTopic(id, { restart: true }); });
  };
  A.reviewTopic = function (el) { QuizView.startReview(el.getAttribute('data-id')); };
  A.lesson = function (el) { Router.go('lesson', { topic: el.getAttribute('data-id') }); };

  // ---------- теорія: список уроків ----------
  function renderTheoryList() {
    var s = st();
    var list = Engine.topics.filter(function (t) { return Engine.theory[t.id]; });
    var body = list.length ? '<div class="tlist">' + list.map(function (t) {
      var th = Engine.theory[t.id], n = (th.sections || []).length, read = s.theoryRead.indexOf(t.id) >= 0;
      return '<button type="button" class="trow" data-act="lesson" data-id="' + U.esc(t.id) + '"><span class="tnum">' + t.order + '</span><span class="tbody">' +
        '<span class="ttitle">' + U.esc(th.title) + '</span><span class="tdesc">' + n + ' ' + U.plural(n, 'розділ', 'розділи', 'розділів') + '</span>' +
        '<span class="tfoot">' + (read ? '<span class="status done">✓ прочитано</span>' : '<span class="status">не прочитано</span>') + '</span></span></button>';
    }).join('') + '</div>' : empty(ICONS.book, 'Уроки готуються', 'Теорія з’явиться разом із темами.', '');
    return top({ title: 'Теорія' }) + '<main class="wrap"><p class="lead">Короткі уроки до кожної теми: правила, таблиці, приклади з озвучкою і типові помилки.</p>' + body + '</main>';
  }

  // ---------- урок ----------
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
          return '<div class="exi"><div class="es" lang="es">' + U.esc(x.es) + '</div><div class="ua">' + U.esc(x.ua) + '</div>' +
            '<button type="button" class="ib tts" data-act="say" data-say="' + U.esc(x.es) + '" aria-label="Озвучити: ' + U.esc(x.es) + '">' + ICONS.speaker + '</button></div>';
        }).join('') + '</div>';
      case 'remember':
        return '<div class="remember"><div class="rem-t">' + ICONS.bulb + 'Запам’ятай</div><p>' + U.md(b.text) + '</p></div>';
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
    if (!th || !t) return top({ title: 'Теорія' }) + '<main class="wrap">' + empty(ICONS.book, 'Урок готується', 'Теорія для цієї теми з’явиться пізніше.', '') + '</main>';
    var read = s.theoryRead.indexOf(t.id) >= 0;
    var id = ' data-id="' + U.esc(t.id) + '"';
    var toc = '<nav class="toc" aria-label="Розділи уроку">' + th.sections.map(function (x, i) {
      return '<button type="button" class="chip" data-act="toSec" data-sec="' + U.esc(x.id) + '">' + (i + 1) + '. ' + U.esc(x.title) + '</button>';
    }).join('') + '</nav>';
    var secs = th.sections.map(function (x, i) {
      return '<section class="sec" id="sec-' + U.esc(x.id) + '"><h2>' + (i + 1) + '. ' + U.esc(x.title) + '</h2>' + (x.blocks || []).map(block).join('') + '</section>';
    }).join('');
    var bottom = p.fromQuiz
      ? '<div class="bar">' + btn('Повернутися до питання', 'back', 'dark', '', ICONS.back) + '</div>'
      : '<div class="stack lesson-end">' +
        btn(read ? 'Прочитано ✓ (зняти позначку)' : 'Позначити як прочитане', 'markRead', read ? 'ghost' : 'primary', id, read ? '' : ICONS.check) +
        btn('Перевірити себе', 'checkSelf', 'ghost', id, ICONS.play) + '</div>';
    if (p.fromQuiz) {
      bottom = '<div class="stack lesson-end">' + btn(read ? 'Прочитано ✓' : 'Позначити як прочитане', 'markRead', 'ghost', id, read ? '' : ICONS.check) + '</div>' + bottom;
    }
    return top({ title: 'Теорія · Тема ' + t.order, backAct: 'back' }) +
      '<main class="wrap lesson"><h1 data-focus tabindex="-1">' + U.esc(th.title) + '</h1>' + toc + secs + bottom + '</main>';
  }

  function afterLesson(p) {
    if (!p.sec) return;
    var el = document.getElementById('sec-' + p.sec);
    if (!el) return;
    setTimeout(function () {
      var y = el.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo(0, Math.max(0, y));
      el.classList.add('hl');
    }, 30);
  }

  A.toSec = function (el) {
    var sec = document.getElementById('sec-' + el.getAttribute('data-sec'));
    if (!sec) return;
    var y = sec.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top: Math.max(0, y), behavior: App.reducedMotion() ? 'auto' : 'smooth' });
  };
  A.markRead = function (el) {
    var s = st(), id = el.getAttribute('data-id'), i = s.theoryRead.indexOf(id);
    if (i >= 0) s.theoryRead.splice(i, 1);
    else { s.theoryRead.push(id); UI.toast('Урок позначено як прочитаний'); }
    Store.save();
    Router.refresh();
  };
  A.checkSelf = function (el) { QuizView.startTopic(el.getAttribute('data-id'), {}); };
  A.say = function (el) { TTS.speak(el.getAttribute('data-say')); };

  // ---------- мої помилки ----------
  function renderMistakes() {
    var s = st(), ids = Engine.mistakesIds(s);
    if (!ids.length) {
      return top({ title: 'Мої помилки' }) + '<main class="wrap">' +
        empty(ICONS.check, 'Помилок немає', 'Тут з’являться питання, на які ви відповіли неправильно. Щойно відповісте правильно — питання зникне зі списку.',
          btn('До тем', 'go', 'primary', ' data-to="topics"')) + '</main>';
    }
    var rows = Engine.topics.map(function (t) {
      var n = Engine.mistakesIds(s, t.id).length;
      if (!n) return '';
      return '<button type="button" class="trow" data-act="mistakesTopic" data-id="' + U.esc(t.id) + '"><span class="tnum">' + t.order + '</span>' +
        '<span class="tbody"><span class="ttitle">' + U.esc(t.title) + '</span><span class="tdesc">' + U.nq(n) + ' з помилкою</span></span></button>';
    }).join('');
    return top({ title: 'Мої помилки' }) + '<main class="wrap">' +
      '<p class="lead">' + U.nq(ids.length) + ', на які остання відповідь була неправильна. Відповіли правильно — питання зникає зі списку.</p>' +
      '<div class="stack">' + btn('Пройти всі · ' + ids.length, 'mistakesAll', 'primary', '', ICONS.play) + '</div>' +
      '<h2 class="h2">За темами</h2><div class="tlist">' + rows + '</div></main>';
  }
  A.mistakesAll = function () { QuizView.startMistakes(null); };
  A.mistakesTopic = function (el) { QuizView.startMistakes(el.getAttribute('data-id')); };

  // ---------- обране ----------
  function renderFavorites() {
    var s = st(), ids = Engine.favoritesIds(s);
    if (!ids.length) {
      return top({ title: 'Обране' }) + '<main class="wrap">' +
        empty(ICONS.star, 'Обране порожнє', 'Під час тесту торкніться зірочки ☆ угорі, щоб зберегти питання сюди.', '') + '</main>';
    }
    var cards = ids.map(function (id) {
      var q = Engine.q(id), t = Engine.topicById[q.topic];
      return '<div class="card fav"><div class="fav-top"><span class="muted small">Тема ' + t.order + ' · ' + U.esc(Engine.TYPE_LABEL[q.type] || '') + '</span>' +
        '<button type="button" class="link" data-act="unfav" data-id="' + U.esc(id) + '">Прибрати</button></div>' +
        '<p class="fav-q">' + U.qtext(q.question) + '</p>' +
        '<p class="fav-a">' + ICONS.check + '<span>' + U.esc(q.answers[q.correct]) + '</span></p></div>';
    }).join('');
    return top({ title: 'Обране' }) + '<main class="wrap">' +
      '<div class="stack">' + btn('Пройти всі · ' + ids.length, 'favAll', 'primary', '', ICONS.play) + '</div>' +
      '<div class="cards">' + cards + '</div></main>';
  }
  A.favAll = function () { QuizView.startFavorites(); };
  A.unfav = function (el) {
    var s = st(), id = el.getAttribute('data-id'), i = s.favorites.indexOf(id);
    if (i >= 0) s.favorites.splice(i, 1);
    Store.save();
    UI.toast('Прибрано з обраного');
    Router.refresh();
  };

  // ---------- статистика ----------
  function renderStats() {
    var s = st(), ov = Engine.overall(s), streak = Engine.streak(s);
    var passed = s.exams.filter(function (e) { return e.passed; }).length, failed = s.exams.length - passed;
    function fig(v, l) { return '<div class="fig"><b>' + v + '</b><span>' + l + '</span></div>'; }
    var figs = '<div class="figs4">' +
      fig(ov.answered + '<small>/' + ov.total + '</small>', 'питань пройдено') +
      fig(ov.attempts ? ov.accuracy + '%' : '—', 'правильних відповідей') +
      fig(streak, U.plural(streak, 'день', 'дні', 'днів') + ' поспіль') +
      fig(s.days.length, U.plural(s.days.length, 'день', 'дні', 'днів') + ' занять') + '</div>';
    var rows = Engine.topics.map(function (t) {
      var ts = Engine.topicStats(t.id, s);
      return '<div class="srow"><div class="srow-t"><span>' + t.order + '. ' + U.esc(t.title) + '</span><span class="muted">' + (ts.attempts ? ts.accuracy + '% правильних' : 'ще не почато') + '</span></div>' +
        pbar(U.pct(ts.learned, ts.total)) + '<div class="srow-s muted">вивчено ' + ts.learned + ' з ' + ts.total + '</div></div>';
    }).join('');
    var ex = s.exams.slice(-10).reverse().map(function (e) {
      return '<div class="erow"><span class="res ' + (e.passed ? 'ok' : 'bad') + '">' + (e.passed ? 'Склав ✓' : 'Не склав') + '</span>' +
        '<span class="muted">' + U.fmtDate(e.t) + '</span><span>' + e.mistakes + ' ' + U.plural(e.mistakes, 'помилка', 'помилки', 'помилок') +
        ' · ' + U.fmtDur(e.seconds) + (e.timeout ? ' · час вийшов' : '') + '</span></div>';
    }).join('');
    return top({ title: 'Статистика' }) + '<main class="wrap">' + figs +
      '<h2 class="h2">По темах</h2><div class="card">' + (rows || '<p class="muted">Ще немає тем.</p>') + '</div>' +
      '<h2 class="h2">Іспити</h2><div class="card"><div class="exam-sum"><span>Складено: <b>' + passed + '</b></span><span>Не складено: <b>' + failed + '</b></span></div>' +
      (ex ? '<div class="erows">' + ex + '</div>' : '<p class="muted">Ви ще не складали іспит.</p>') + '</div></main>';
  }

  // ---------- налаштування ----------
  var DEF = { delay: 1000, timer: false, timerMin: 20, examSource: 'all', theme: 'system', font: 'normal', tts: true, shuffle: false };

  function seg(key, opts, label) {
    var cur = st().settings[key];
    return '<div class="seg" role="group" aria-label="' + U.esc(label) + '">' + opts.map(function (o) {
      return '<button type="button" data-act="set" data-k="' + key + '" data-v="' + String(o[0]) + '" aria-pressed="' + (cur === o[0] ? 'true' : 'false') + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  function renderSettings() {
    var s = st().settings;
    function group(title, inner) { return '<section class="group"><h2 class="group-t">' + title + '</h2><div class="list">' + inner + '</div></section>'; }
    function row(label, ctrl, note) { return '<div class="row col"><div class="row-h">' + label + '</div>' + ctrl + (note ? '<p class="row-n">' + note + '</p>' : '') + '</div>'; }
    function linkRow(act, icon, label, attrs) { return '<button type="button" class="row link-row" data-act="' + act + '"' + (attrs || '') + '><span class="row-l">' + icon + '<span>' + label + '</span></span>' + ICONS.chevron + '</button>'; }
    var ttsCtrl = TTS.supported
      ? '<div class="row"><span class="row-l">' + ICONS.speaker + '<span>Озвучка іспанських речень</span></span>' + sw('tts', s.tts, 'Озвучка') + '</div>'
      : '<div class="row"><span class="row-l">' + ICONS.speaker + '<span>Озвучка<small>Цей браузер не підтримує озвучку</small></span></span></div>';
    return top({ title: 'Налаштування' }) + '<main class="wrap settings">' +
      group('Тест', row('Пауза після правильної відповіді', seg('delay', [[600, '0,6 с'], [1000, '1 с'], [1500, '1,5 с'], [0, 'Вимк.']], 'Пауза'),
        'Якщо вимкнути, після кожної відповіді з’являтиметься кнопка «Далі» і пояснення.')) +
      group('Іспит',
        '<div class="row"><span class="row-l">' + ICONS.timer + '<span>Таймер<small>' + (s.timer ? s.timerMin + ' хв на іспит' : 'вимкнено') + '</small></span></span>' + sw('timer', s.timer, 'Таймер іспиту') + '</div>' +
        (s.timer ? row('Тривалість іспиту', seg('timerMin', [[10, '10 хв'], [15, '15 хв'], [20, '20 хв'], [30, '30 хв']], 'Тривалість')) : '') +
        row('Питання для іспиту', seg('examSource', [['all', 'Усі теми'], ['started', 'Лише розпочаті']], 'Джерело питань'))) +
      group('Вигляд',
        row('Тема оформлення', seg('theme', [['system', 'Як у системі'], ['light', 'Світла'], ['dark', 'Темна']], 'Тема')) +
        row('Розмір шрифту', seg('font', [['normal', 'Звичайний'], ['large', 'Великий']], 'Шрифт'))) +
      group('Озвучка', ttsCtrl) +
      group('Дані',
        linkRow('go', ICONS.backup, U.esc(GoogleProgress.settingsLabel()), ' data-to="google"') +
        linkRow('go', ICONS.backup, 'Бекап прогресу', ' data-to="backup"') +
        linkRow('howto', ICONS.phone, 'Як додати на головний екран') +
        linkRow('resetAll', ICONS.trash, 'Скинути весь прогрес')) +
      '<p class="foot">«Español · Тести», версія ' + U.esc(App.version()) + '<br>' + Engine.topics.length + ' ' + U.plural(Engine.topics.length, 'тема', 'теми', 'тем') + ', ' + U.nq(Engine.total) +
      '<br>' + U.esc(GoogleProgress.storageNote()) + '</p></main>';
  }

  A.set = function (el) {
    var k = el.getAttribute('data-k'), raw = el.getAttribute('data-v');
    var v = typeof DEF[k] === 'number' ? Number(raw) : typeof DEF[k] === 'boolean' ? raw === 'true' : raw;
    st().settings[k] = v;
    Store.save();
    App.applyPrefs();
    Router.refresh();
  };
  A.toggle = function (el) {
    var k = el.getAttribute('data-k'), s = st().settings;
    s[k] = !s[k];
    Store.save();
    App.applyPrefs();
    Router.refresh();
  };

  A.howto = function () {
    UI.modal({
      title: 'Як додати на головний екран',
      html: '<ol class="steps">' +
        '<li><b>iPhone (Safari):</b> кнопка «Поділитися» (квадрат зі стрілкою) → «На початковий екран» → «Додати».</li>' +
        '<li><b>Android (Chrome):</b> меню ⋮ → «Додати на головний екран» або «Установити застосунок».</li></ol>' +
        '<p>Якщо сторінку відкрито всередині іншого застосунку (Telegram, Claude), спершу відкрийте її в браузері.</p>' +
        '<p><b>Важливо:</b> на iPhone іконка з головного екрана може мати окреме сховище. Якщо прогрес там не з’явився, перенесіть його через «Бекап прогресу»: експорт у браузері → імпорт в іконці.</p>',
      actions: [{ label: 'Зрозуміло', kind: 'primary', value: true }]
    });
  };

  A.resetAll = function () {
    var cloud = GoogleProgress.signedIn() ? ' Копія на Google Drive теж стане порожньою, а старіші копії не повернуть скинуті відповіді.' : '';
    UI.confirm('Скинути весь прогрес?', 'Усі відповіді, обране, історія іспитів і позначки теорії будуть видалені з цього пристрою.' + cloud, 'Скинути', 'Скасувати', true)
      .then(function (yes) {
        if (!yes) return null;
        return UI.confirm('Точно скинути?', 'Цю дію не можна скасувати. Якщо прогрес може знадобитися, спершу зробіть бекап.', 'Так, скинути все', 'Ні, залишити', true);
      })
      .then(function (yes) {
        if (!yes) return;
        QuizView.clear();
        Store.resetAll();
        App.applyPrefs();
        UI.toast('Прогрес скинуто');
        Router.start('home');
      });
  };

  // ---------- підсумок проходження (теми, помилки, обране) ----------
  function renderSummary(p) {
    var s = st(), total = p.ok + p.bad, pc = U.pct(p.ok, total);
    var t = p.topic ? Engine.topicById[p.topic] : null;
    var title = 'Готово!', sub = 'Правильно ' + p.ok + ' з ' + total + ' (' + pc + '%)';
    var acts = '';
    if (p.mode === 'topic' && t) {
      var ts = Engine.topicStats(t.id, s), nx = Engine.nextTopic(t.id), id = ' data-id="' + U.esc(t.id) + '"';
      if (ts.status === 'done') title = 'Тему пройдено ✓';
      if (ts.wrong) acts += btn('Повторити помилки теми (' + ts.wrong + ')', 'reviewTopic', 'primary', id, ICONS.mistakes);
      if (Engine.theory[t.id]) acts += btn('Теорія теми', 'lesson', 'ghost', id, ICONS.book);
      if (nx) acts += btn('Наступна тема: ' + U.esc(nx.title), 'topic', ts.wrong ? 'ghost' : 'primary', ' data-id="' + U.esc(nx.id) + '"', ICONS.chevron);
    } else if (p.mode === 'mistakes' || p.mode === 'review') {
      var left = Engine.mistakesIds(s, p.topic || null).length;
      sub += '. Залишилося помилок: ' + left;
      if (left) acts += btn('Пройти помилки ще раз', p.mode === 'review' ? 'reviewTopic' : (p.topic ? 'mistakesTopic' : 'mistakesAll'), 'primary', p.topic ? ' data-id="' + U.esc(p.topic) + '"' : '', ICONS.mistakes);
    } else if (p.mode === 'favorites') {
      acts += btn('Пройти обране ще раз', 'favAll', 'primary', '', ICONS.play);
    }
    acts += btn('На головну', 'home', 'ghost', '', '');
    return top({ title: p.mode === 'topic' && t ? 'Тема ' + t.order : 'Підсумок', close: true, closeAct: 'home' }) +
      '<main class="wrap"><div class="card result"><div class="ring" style="--p:' + pc + '"><span>' + pc + '%</span></div>' +
      '<h1 data-focus tabindex="-1">' + title + '</h1><p class="muted">' + sub + '</p></div>' +
      '<div class="stack">' + acts + '</div></main>';
  }

  // ---------- результат іспиту ----------
  function renderResult(p) {
    var items = (p.wrong || []).map(function (w) {
      var q = Engine.q(w.id);
      if (!q) return '';
      var sec = Engine.section(q.theory);
      return '<div class="card rq"><p class="rq-q">' + U.qtext(q.question, q.answers[q.correct]) + '</p>' +
        (q.hint ? '<p class="q-hint">' + U.esc(q.hint) + '</p>' : '') +
        '<div class="ex-item bad"><div class="ex-lab">' + ICONS.cross + 'Ваша відповідь</div><div class="ex-ans">' + U.esc(q.answers[w.pick]) + '</div><p class="ex-why">' + U.md(q.why[w.pick]) + '</p></div>' +
        '<div class="ex-item ok"><div class="ex-lab">' + ICONS.check + 'Правильна відповідь</div><div class="ex-ans">' + U.esc(q.answers[q.correct]) + '</div><p class="ex-why">' + U.md(q.why[q.correct]) + '</p></div>' +
        (sec ? '<button type="button" class="chip-btn" data-act="lessonSec" data-ref="' + U.esc(q.theory) + '">' + ICONS.book + '<span>Теорія: ' + U.esc(sec.title) + '</span></button>' : '') +
        '</div>';
    }).join('');
    var reason = p.timeout ? 'Час вийшов. ' : '';
    return top({ title: 'Результат іспиту', close: true, closeAct: 'home' }) +
      '<main class="wrap"><div class="card result ' + (p.passed ? 'pass' : 'fail') + '">' +
      '<div class="verdict">' + (p.passed ? ICONS.check : ICONS.cross) + '</div>' +
      '<h1 data-focus tabindex="-1">' + (p.passed ? 'Склав ✓' : 'Не склав') + '</h1>' +
      '<p class="muted">' + reason + 'Помилок:&nbsp;' + p.mistakes + ' · відповідей:&nbsp;' + p.n + '&nbsp;з&nbsp;' + p.total + ' · час:&nbsp;' + U.fmtDur(p.seconds) + '</p></div>' +
      '<div class="stack">' + btn('Ще раз', 'exam', 'primary', '', ICONS.play) + btn('На головну', 'home', 'ghost', '', '') + '</div>' +
      (items ? '<h2 class="h2">Мої помилки в цьому іспиті</h2><div class="cards">' + items + '</div>' : '') + '</main>';
  }

  A.lessonSec = function (el) {
    var ref = String(el.getAttribute('data-ref')).split('#');
    Router.go('lesson', { topic: ref[0], sec: ref[1] });
  };

  function register() {
    Router.reg('welcome', { render: renderWelcome });
    Router.reg('home', { render: renderHome });
    Router.reg('topics', { render: renderTopics });
    Router.reg('topic', { render: renderTopic });
    Router.reg('theory', { render: renderTheoryList });
    Router.reg('lesson', { render: renderLesson, after: afterLesson });
    Router.reg('mistakes', { render: renderMistakes });
    Router.reg('favorites', { render: renderFavorites });
    Router.reg('stats', { render: renderStats });
    Router.reg('settings', { render: renderSettings });
    Router.reg('summary', { render: renderSummary });
    Router.reg('result', { render: renderResult });
  }

  return { actions: A, register: register, top: top, ib: ib, btn: btn, pbar: pbar };
})();
