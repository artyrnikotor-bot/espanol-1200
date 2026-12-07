/* Вкладка «Тренування» і тренажери: слова за темами (картки з перегортанням і свайпом, тест, письмо),
   відмінювання дієслів (вибір часів, довідник із таблицями), слабкі місця.
   Самі завдання показує quiz-view.js; тут — меню, вибір і картки слів. */
var Train = (function () {
  'use strict';
  var A = {};
  var S = Screens;

  function st() { return Store.get(); }
  function touchDay(s) {
    var d = U.dayStr();
    if (s.days.indexOf(d) < 0) { s.days.push(d); s.days.sort(); }
  }

  // ---------- вкладка ----------
  function renderTrain() {
    var s = st(), b = Learn.band(Learn.theta(s)), due = Learn.due(s).length, areas = Items.weakAreas(s);
    var ws = Items.wordStats(s), mist = Engine.mistakesIds(s).length;
    var smart = S.cell({ act: 'smart', icHtml: S.icon('sparkle', 'orange', 'ic-lg'), cls: 'cell-big', t: '<b>Розумне тренування</b>',
      s: '12 завдань: повторення, ваші помилки й нове' + (b ? ' під рівень ' + b.id : '') });
    var rep = S.cell({ act: 'srs', ic: 'repeat', color: 'orange', t: 'Повторення', s: due ? 'Саме час освіжити — інакше забудеться' : 'На сьогодні все повторено', badge: due ? String(due) : null }) +
      S.cell({ act: 'go', attrs: ' data-to="weak"', ic: 'weak', color: 'red', t: 'Слабкі місця',
        s: areas.length ? U.esc(areas[0].title) + (areas.length > 1 ? ' та ще ' + (areas.length - 1) : '') : 'Поки що не знайдено', v: areas.length ? String(areas.length) : '' }) +
      S.cell({ act: 'go', attrs: ' data-to="mistakes"', ic: 'mistakes', color: 'pink', t: 'Мої помилки', badge: mist ? String(mist) : null, v: mist ? '' : 'немає' });
    var words = S.cell({ act: 'go', attrs: ' data-to="vocab"', ic: 'cards', color: 'orange', t: 'Слова за темами', s: 'Картки, тест і письмо · вивчено ' + ws.learned + ' з ' + ws.total }) +
      S.cell({ act: 'vocabMix', ic: 'bolt', color: 'yellow', t: 'Швидкий тест слів', s: '10 слів: спершу ті, що пора повторити' });
    var gram = S.cell({ act: 'go', attrs: ' data-to="conj"', ic: 'verb', color: 'purple', t: 'Форми дієслів', s: 'Дієвідмінювання в реченнях · часи відкриваються з рівнем' }) +
      S.cell({ act: 'go', attrs: ' data-to="verbs"', ic: 'book', color: 'purple', t: 'Довідник дієслів', s: Conj.list().length + ' дієслів з усіма таблицями й озвучкою' }) +
      S.cell({ act: 'go', attrs: ' data-to="topics"', ic: 'topics', color: 'blue', t: 'Теми курсу', s: Engine.topics.length + ' ' + U.plural(Engine.topics.length, 'тема', 'теми', 'тем') + ' · ' + U.nq(Engine.total) }) +
      S.cell({ act: 'go', attrs: ' data-to="theory"', ic: 'book', color: 'teal', t: 'Теорія' });
    var ear = S.cell({ act: 'listen', ic: 'ear', color: 'teal', t: 'Аудіювання', s: 'Послухайте й оберіть або напишіть, що почули' }) +
      S.cell({ act: 'dict', ic: 'keyboard', color: 'blue', t: 'Диктант', s: 'Послухайте й напишіть слово з наголосами' }) +
      S.cell({ act: 'speak', ic: 'mic', color: 'red', t: 'Вимова', s: QuizView.speechSupported() ? 'Скажіть фразу — перевіримо вимову' : 'Скажіть фразу вголос і порівняйте зі зразком' });
    var check = S.cell({ act: 'exam', ic: 'exam', color: 'purple', t: 'Іспит', s: '20 питань, не більше двох помилок' }) +
      S.cell({ act: 'placement', ic: 'target', color: 'blue', t: 'Тест рівня', s: b ? 'Зараз: ' + b.id + ' · ' + U.esc(b.name) : 'Визначте свій рівень за 5 хвилин' });
    return S.nav({ title: 'Тренування', focus: true }) + '<div class="pg">' +
      S.group('', smart, 'Найкращий спосіб займатися щодня: програма сама обирає, що повторити, що виправити і що вивчити далі.') +
      S.group('Повторення', rep) + S.group('Слова', words) + S.group('Граматика', gram) + S.group('Слух і вимова', ear) + S.group('Перевірка', check) + '</div>';
  }
  A.listen = function () { QuizView.startListen(); };
  A.dict = function () { QuizView.startDict(); };
  A.speak = function () { QuizView.startSpeak(); };
  A.vocabMix = function () { QuizView.startVocab({ mode: 'mix' }); };

  // ---------- слова за темами ----------
  var vMode = 'cards';
  var V_NOTE = {
    cards: 'Перегорніть картку, згадайте переклад і чесно оцініть себе. Найкраще для знайомства з новими словами.',
    test: 'Вибір перекладу, аудіювання й написання — формат залежить від того, наскільки добре ви вже знаєте слово.',
    write: 'Напишіть слово іспанською з артиклем — так запам’ятовуються і правопис, і рід.'
  };
  function renderVocab() {
    var s = st(), ws = Items.wordStats(s), all = Items.words();
    var seg = '<div class="seg" role="group" aria-label="Режим">' + [['cards', 'Картки'], ['test', 'Тест'], ['write', 'Письмо']].map(function (m) {
      return '<button type="button" data-act="vocabMode" data-v="' + m[0] + '" aria-pressed="' + (vMode === m[0]) + '">' + m[1] + '</button>';
    }).join('') + '</div>';
    var due = 0, today = U.today();
    all.forEach(function (w) { var r = s.srs['w:' + w.id]; if (r && r.d <= today) due++; });
    var allCell = S.cell({ act: 'vocabCat', attrs: ' data-id=""', ic: 'globe', color: 'gray', t: 'Усі слова',
      s: 'Вивчено ' + ws.learned + ' з ' + ws.total + (due ? ' · ' + due + ' на повторення' : ''), badge: due ? String(due) : null, bcls: 'blue' });
    var cats = Items.cats().map(function (c) {
      var cs = Items.catStats(s, c.id);
      return S.cell({ act: 'vocabCat', attrs: ' data-id="' + U.esc(c.id) + '"', ic: c.icon, color: c.color, t: U.esc(c.title),
        s: (cs.seen ? 'вивчено ' + cs.learned + ' з ' + cs.total : cs.total + ' ' + U.plural(cs.total, 'слово', 'слова', 'слів')) + (cs.due ? ' · ' + cs.due + ' на повторення' : ''),
        pbar: U.pct(cs.learned, cs.total), pcls: 'green', badge: cs.due ? String(cs.due) : null, bcls: 'blue' });
    }).join('');
    return S.nav({ title: 'Слова', back: true, focus: true }) + '<div class="pg">' +
      '<div class="wrap"><div class="v-head"><div><b data-count="' + ws.learned + '">' + ws.learned + '</b><span>вивчено</span></div>' +
      '<div><b data-count="' + ws.seen + '">' + ws.seen + '</b><span>знайомі</span></div><div><b>' + ws.total + '</b><span>усього</span></div></div>' +
      seg + '<p class="v-note" id="v-note">' + V_NOTE[vMode] + '</p></div>' +
      S.group('Теми', allCell + cats) + '</div>';
  }
  A.vocabMode = function (el) {
    vMode = el.getAttribute('data-v');
    Array.prototype.forEach.call(el.parentNode.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b === el ? 'true' : 'false'); });
    var n = document.getElementById('v-note');
    if (n) n.textContent = V_NOTE[vMode];
  };
  A.vocabCat = function (el) {
    var cat = el.getAttribute('data-id') || null;
    if (vMode === 'cards') Router.go('cards', { cat: cat });
    else QuizView.startVocab({ cat: cat, mode: vMode === 'write' ? 't' : 'mix' });
  };

  // ---------- картки слів ----------
  var C = null;
  function deck(cat) {
    var s = st(), list = cat ? Items.catWords(cat) : Items.words(), today = U.today();
    function r(w) { return s.srs['w:' + w.id]; }
    var due = list.filter(function (w) { return r(w) && r(w).d <= today; });
    var fresh = list.filter(function (w) { return !r(w); });
    var rest = list.filter(function (w) { return r(w) && r(w).d > today; })
      .sort(function (a, b) { return Learn.strength(r(a)) - Learn.strength(r(b)); });
    return U.shuffle(due).concat(fresh, rest).slice(0, 10).map(function (w) { return w.id; });
  }
  function gname(w) { return w.g === 'f' ? 'g-f' : w.g === 'm' ? 'g-m' : ''; }
  function cardHtml() {
    var w = Items.word(C.ids[C.i]);
    if (!w) return '';
    var c = Items.cat(w.cat), r = st().srs['w:' + w.id];
    var tag = U.esc(c ? c.title : '') + ' · ' + w.lvl + (r ? ' · ' + Learn.STRENGTH[Learn.strength(r)] : ' · нове');
    var front = (w.art ? '<span class="art ' + gname(w) + '">' + U.esc(w.art) + '</span> ' : '') + U.esc(w.bare);
    var gnote = w.art ? (w.g === 'f' ? 'жіночий рід' : 'чоловічий рід') + (w.pl ? ', множина' : '') : '';
    return '<div class="fc in" id="fc" data-act="cardFlip" role="button" tabindex="0" aria-label="Картка: ' + U.esc(w.es) + '. Торкніться, щоб перевернути">' +
      '<div class="fc-face fc-front"><span class="tag">' + tag + '</span><div class="w" lang="es">' + front + '</div>' +
      S.say(w.es, 'big') + '<span class="hint">Торкніться, щоб перевернути</span></div>' +
      '<div class="fc-face fc-back"><span class="tag">' + tag + '</span><div class="t">' + U.esc(w.ua) + '</div>' +
      '<div class="w sm" lang="es">' + front + '</div>' + (gnote ? '<div class="gnote">' + gnote + '</div>' : '') +
      '<div class="ex"><i lang="es">' + U.esc(w.ex) + '</i>' + U.esc(w.exUa) + '</div>' + S.say(w.ex) + '</div></div>';
  }
  function renderCards(p) {
    if (!C || C.cat !== (p.cat || null) || C.done) C = { cat: p.cat || null, ids: deck(p.cat || null), i: 0, ok: 0, no: 0, xp: 0, again: {}, wrong: [], done: false, busy: false };
    var c = p.cat ? Items.cat(p.cat) : null;
    if (!C.ids.length) {
      return S.nav({ title: 'Картки', left: '<button type="button" class="nav-btn" data-act="done">Закрити</button>' }) +
        '<div class="pg">' + S.empty('cards', 'orange', 'Немає слів', 'У цій темі ще немає слів.', '') + '</div>';
    }
    return S.nav({ title: c ? c.title : 'Усі слова', sub: '<span id="fc-n">' + (C.i + 1) + ' з ' + C.ids.length + '</span>',
      left: '<button type="button" class="nav-btn" data-act="done">Закрити</button>', prog: Math.round(C.i * 100 / C.ids.length), id: 'fc-nav' }) +
      '<div class="pg cards-pg"><div class="fc-wrap" id="fc-wrap">' + cardHtml() + '</div>' +
      '<div class="fc-acts"><button type="button" class="btn btn-danger" data-act="cardNo">' + ICONS.repeat + '<span>Ще вчу</span></button>' +
      '<button type="button" class="btn btn-green" data-act="cardYes">' + ICONS.check + '<span>Знаю</span></button></div>' +
      '<p class="fc-count">Свайп праворуч — «знаю», ліворуч — «ще вчу»</p></div>';
  }
  function afterCards() {
    var w = C && Items.word(C.ids[C.i]);
    if (w && st().settings.tts) setTimeout(function () { TTS.speak(w.es); }, 250);
    bindSwipe();
  }
  function bindSwipe() {
    var el = document.getElementById('fc');
    if (!el) return;
    var x0 = 0, y0 = 0, dx = 0, on = false, moved = false;
    el.addEventListener('touchstart', function (e) {
      if (C.busy) return;
      var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; on = true; moved = false;
      el.style.transition = 'none';
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!on) return;
      var t = e.touches[0]; dx = t.clientX - x0;
      if (!moved && Math.abs(t.clientY - y0) > Math.abs(dx)) { on = false; el.style.transition = ''; el.style.transform = ''; return; }
      if (Math.abs(dx) > 8) moved = true;
      if (moved) el.style.transform = 'translate3d(' + dx + 'px,0,0) rotate(' + (dx / 22) + 'deg)' + (el.classList.contains('flip') ? ' rotateY(180deg)' : '');
    }, { passive: true });
    el.addEventListener('touchend', function () {
      if (!on) return;
      on = false;
      el.style.transition = '';
      if (moved) {
        el.style.transform = '';
        C.swiped = Date.now();
        if (dx > 90) grade(true); else if (dx < -90) grade(false);
      }
    });
  }
  A.cardFlip = function () {
    if (!C || C.busy || (C.swiped && Date.now() - C.swiped < 350)) return;
    var el = document.getElementById('fc');
    if (!el) return;
    el.classList.remove('in');
    el.classList.toggle('flip');
    if (el.classList.contains('flip')) {
      var w = Items.word(C.ids[C.i]);
      if (w && st().settings.tts) TTS.speak(w.ex);
    }
  };
  A.cardYes = function () { grade(true); };
  A.cardNo = function () { grade(false); };
  function grade(yes) {
    if (!C || C.busy || C.i >= C.ids.length) return;
    var s = st(), id = C.ids[C.i], key = 'w:' + id, wasNew = !s.srs[key], xp;
    if (yes) {
      Learn.srsReview(s, key, wasNew ? 3 : 2);
      if (!C.again[id]) C.ok++;
      xp = Learn.XP.card;
    } else {
      var r = Learn.srsReview(s, key, 0);
      if (wasNew) r.l = 0;          // нове слово ще не забуте — це не помилка
      if (!C.again[id]) { C.no++; C.wrong.push(key + '@m'); C.again[id] = 1; C.ids.push(id); }
      xp = Learn.XP.cardNo;
    }
    Learn.addXp(s, xp);
    C.xp += xp;
    touchDay(s);
    Store.save();
    TTS.stop();
    var el = document.getElementById('fc');
    C.busy = true;
    function next() {
      C.busy = false;
      C.i++;
      if (C.i >= C.ids.length) { finishCards(); return; }
      var wrap = document.getElementById('fc-wrap');
      if (wrap) wrap.innerHTML = cardHtml();
      var n = document.getElementById('fc-n');
      if (n) n.textContent = (C.i + 1) + ' з ' + C.ids.length;
      var pr = document.querySelector('#fc-nav .nav-prog i');
      if (pr) pr.style.width = Math.round(C.i * 100 / C.ids.length) + '%';
      afterCards();
    }
    if (el && App.animations()) {
      el.classList.remove('in');
      el.classList.add(yes ? 'out-r' : 'out-l');
      setTimeout(next, 300);
    } else next();
  }
  function finishCards() {
    var total = C.ok + C.no;
    C.done = true;
    Router.replace('summary', { mode: 'cards', title: 'Картки', ok: C.ok, bad: C.no, total: total, xp: C.xp, wrong: C.wrong.slice(), theta0: null, theta1: null });
  }

  // ---------- відмінювання ----------
  var CJ = null;
  function cjState() {
    if (!CJ) CJ = { tenses: Items.tensesFor(Learn.thetaOr(st())), verbs: 'level', mode: 'auto' };
    return CJ;
  }
  function verbsFor(filter, tenses) {
    var th = Learn.thetaOr(st());
    var list = Conj.list();
    if (filter === 'level') list = list.filter(function (vb) { return vb.lvl === 'A1' || th >= 0; });
    if (filter === 'irregular') {
      list = list.filter(function (vb) {
        return tenses.some(function (t) { var k = Conj.irregularity(vb, t); return k === 'irregular' || k === 'stem'; });
      });
    }
    return list;
  }
  var CHECK = '<span class="cell-check" aria-hidden="true">' + ICONS.check + '</span>';
  function renderConj() {
    var c = cjState(), th = Learn.thetaOr(st()), open = Items.tensesFor(th);
    var tcells = Conj.TENSES.map(function (T) {
      var on = c.tenses.indexOf(T.id) >= 0, locked = open.indexOf(T.id) < 0;
      return S.cell({ act: 'conjTense', attrs: ' data-id="' + T.id + '" role="checkbox" aria-checked="' + on + '"', cls: on ? 'sel' : '',
        t: '<span lang="es">' + T.name + '</span>', s: U.esc(T.ua) + (locked ? ' · зазвичай з рівня ' + T.lvl : ''), right: CHECK, chev: false });
    }).join('');
    var n = verbsFor(c.verbs, c.tenses).length;
    function sg(act, cur, opts, label) {
      return '<div class="seg" role="group" aria-label="' + label + '">' + opts.map(function (o) {
        return '<button type="button" data-act="' + act + '" data-v="' + o[0] + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>';
      }).join('') + '</div>';
    }
    return S.nav({ title: 'Дієслова', back: true, focus: true }) + '<div class="pg">' +
      S.group('Часи', tcells, 'Позначено часи, доречні для вашого рівня. Можна обрати будь-які — після помилки покажемо правило і всю таблицю.') +
      S.group('Дієслова', S.segCell('Які дієслова', sg('conjVerbs', c.verbs, [['level', 'Мого рівня'], ['irregular', 'Неправильні'], ['all', 'Усі']], 'Які дієслова'), n + ' ' + U.plural(n, 'дієслово', 'дієслова', 'дієслів'))) +
      S.group('Формат', S.segCell('Як відповідати', sg('conjMode', c.mode, [['auto', 'Під рівень'], ['m', 'Вибір'], ['i', 'Написання']], 'Як відповідати'),
        c.mode === 'auto' ? 'Знайомі форми — написанням, нові — вибором із варіантів.' : c.mode === 'm' ? 'Оберіть правильну форму з чотирьох.' : 'Напишіть форму самі — найкраще для запам’ятовування.')) +
      '<div class="wrap">' + S.btn('Почати · 10 завдань', 'conjGo', 'primary', c.tenses.length && n ? '' : ' disabled', ICONS.play) + '</div>' +
      S.group('', S.cell({ act: 'go', attrs: ' data-to="verbs"', ic: 'book', color: 'purple', t: 'Довідник дієслів', s: 'Усі форми з озвучкою' })) + '</div>';
  }
  A.conjTense = function (el) {
    var c = cjState(), id = el.getAttribute('data-id'), i = c.tenses.indexOf(id);
    if (i >= 0) c.tenses.splice(i, 1); else c.tenses.push(id);
    Router.refresh();
  };
  A.conjVerbs = function (el) { cjState().verbs = el.getAttribute('data-v'); Router.refresh(); };
  A.conjMode = function (el) { cjState().mode = el.getAttribute('data-v'); Router.refresh(); };
  A.conjGo = function () {
    var c = cjState();
    var order = Conj.TENSES.map(function (T) { return T.id; });
    var tenses = c.tenses.slice().sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    QuizView.startConj({ tenses: tenses, verbs: verbsFor(c.verbs, tenses).map(function (vb) { return vb.v; }), mode: c.mode === 'auto' ? null : c.mode });
  };

  // ---------- довідник дієслів ----------
  function renderVerbs() {
    var groups = { A1: [], A2: [] };
    Conj.list().forEach(function (vb) { (groups[vb.lvl] || (groups[vb.lvl] = [])).push(vb); });
    var out = '';
    Object.keys(groups).forEach(function (L) {
      if (!groups[L].length) return;
      out += S.group(L === 'A1' ? 'A1 · найчастіші' : L + ' · далі', groups[L].map(function (vb) {
        var ir = Conj.irregularity(vb, 'pres') === 'irregular' || Conj.irregularity(vb, 'pret') === 'irregular';
        return S.cell({ act: 'verb', attrs: ' data-v="' + U.esc(vb.v) + '"', t: '<span lang="es">' + U.esc(vb.v) + '</span>' + (ir ? ' <span class="pill pill-orange">неправ.</span>' : ''), s: U.esc(vb.ua) });
      }).join(''));
    });
    return S.nav({ title: 'Довідник', back: true, focus: true }) + '<div class="pg">' + out + '</div>';
  }
  A.verb = function (el) { Router.go('verb', { v: el.getAttribute('data-v') }); };
  function renderVerb(p) {
    var vb = Conj.verb(p.v);
    if (!vb) return S.nav({ title: 'Дієслово', back: true }) + '<div class="pg">' + S.empty('verb', 'purple', 'Не знайдено', 'Такого дієслова немає в довіднику.', '') + '</div>';
    var tables = Conj.TENSES.map(function (T) {
      var f = Conj.forms(vb, T.id);
      if (!f) return '';
      var kind = Conj.irregularity(vb, T.id);
      var rows = f.map(function (x, i) {
        if (!x) return '';
        var who = T.id === 'imper' ? Conj.IMP_P[i] : Conj.P_ES[i];
        return '<tr><th scope="row">' + U.esc(who || '') + '</th><td lang="es">' + U.esc(x) + '</td><td>' + S.say(x) + '</td></tr>';
      }).join('');
      var note = { regular: '', spelling: ' · зміна правопису', stem: ' · чергування в основі', irregular: ' · неправильне' }[kind] || '';
      return S.group('<span lang="es">' + T.name + '</span> · ' + U.esc(T.ua) + note, '<div class="cell col"><table class="fb-tbl vtbl">' + rows + '</table></div>', 'Коли: ' + U.esc(T.use) + '.');
    }).join('');
    var pp = Conj.participle ? Conj.participle(vb) : '';
    return S.nav({ title: vb.v, back: true }) + '<div class="pg">' +
      '<div class="wrap"><div class="card v-card"><div><h2 lang="es" data-focus tabindex="-1">' + U.esc(vb.v) + '</h2><p class="muted">' + U.esc(vb.ua) + (pp ? ' · дієприкметник <span lang="es">' + U.esc(pp) + '</span>' : '') + '</p></div>' + S.say(vb.v, 'big') + '</div></div>' +
      tables + '</div>';
  }

  // ---------- слабкі місця ----------
  function renderWeak() {
    var areas = Items.weakAreas(st());
    if (!areas.length) {
      return S.nav({ title: 'Слабкі місця', back: true, focus: true }) + '<div class="pg">' +
        S.empty('check', 'green', 'Слабких місць не знайдено', 'Коли з’являться помилки, тут буде видно, які правила, слова й часи варто підтягнути.', '') + '</div>';
    }
    var KIND = { q: ['book', 'teal'], w: ['cards', 'orange'], c: ['verb', 'purple'] };
    var cells = areas.map(function (a) {
      var k = KIND[a.kind] || KIND.q;
      return S.cell({ act: 'weakGo', attrs: ' data-id="' + U.esc(a.id) + '"', ic: k[0], color: k[1], t: U.esc(a.title),
        s: U.esc(a.sub) + ' · ' + a.keys.length + ' ' + U.plural(a.keys.length, 'завдання', 'завдання', 'завдань') });
    }).join('');
    return S.nav({ title: 'Слабкі місця', back: true, focus: true }) + '<div class="pg">' +
      '<div class="wrap"><p class="lead">Програма стежить за помилками й збирає правила, слова та часи, де ви помиляєтеся найчастіше. Найслабше — вгорі.</p>' +
      S.btn('Тренувати все · до 12 завдань', 'weakAll', 'primary', '', ICONS.play) + '</div>' +
      S.group('Що підтягнути', cells, 'Щойно відповідатимете правильно кілька разів поспіль, пункт зникне зі списку.') + '</div>';
  }
  A.weakGo = function (el) { QuizView.startWeak(el.getAttribute('data-id')); };
  A.weakAll = function () { QuizView.startWeak(null); };

  function register() {
    Router.reg('train', { render: renderTrain, tab: 'train', title: 'Тренування' });
    Router.reg('vocab', { render: renderVocab, after: function () { S.animateIn(); }, tab: true, title: 'Слова' });
    Router.reg('cards', { render: renderCards, after: afterCards, modal: true, title: 'Картки', leave: function () { TTS.stop(); } });
    Router.reg('conj', { render: renderConj, tab: true, title: 'Дієслова' });
    Router.reg('verbs', { render: renderVerbs, tab: true, title: 'Довідник' });
    Router.reg('verb', { render: renderVerb, tab: true, title: function (p) { return p.v || 'Дієслово'; } });
    Router.reg('weak', { render: renderWeak, tab: true, title: 'Слабкі місця' });
  }

  return { actions: A, register: register };
})();
