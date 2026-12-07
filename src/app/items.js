/* Завдання всіх типів і добір сесій під рівень.

   Ключ завдання (зберігається в сесії, за ним завдання відновлюється):
     greetings-001            — питання теми
     w:<слово>@m|e|l|d|t|s    — слово: m — іспанське → переклад (вибір), e — переклад → іспанське (вибір),
                                l — аудіювання (вибір), d — диктант (введення), t — написати іспанською, s — вимова
     c:<дієслово>.<час>.<особа>@m|i — відмінювання: вибір або введення
     p:<id>                   — питання тесту рівня
   Одиниця повторення (SRS): питання — його id, слово — w:<id>, дієслово в часі — c:<дієслово>.<час>.
   Кожне завдання має складність b (на шкалі рівня), щоб і добирати завдання, і уточнювати рівень після відповіді. */
var Items = (function () {
  'use strict';
  var V = {}, VL = [], CATS = [], P = {};
  var MCQ_C = 0.25, INPUT_C = 0.02;
  var MODE_LABEL = { m: 'Що означає слово?', e: 'Як це іспанською?', l: 'Аудіювання', d: 'Диктант', t: 'Напишіть іспанською', s: 'Вимова' };

  function init() {
    CATS = (window.COURSE && COURSE.vocabCats) || [];
    VL = ((window.COURSE && COURSE.vocab) || []).filter(function (r) { return Array.isArray(r) && r.length >= 7; }).map(function (r, i) {
      var es = r[1], m = /^(el|la|los|las)\s+(.+)$/.exec(es);
      var art = m ? m[1] : '', bare = m ? m[2] : es;
      var g = r[7] || (art === 'la' || art === 'las' ? 'f' : art ? 'm' : '');
      return { id: r[0], es: es, bare: bare, art: art, g: g, pl: art === 'los' || art === 'las', ua: r[2], lvl: r[3], cat: r[4], ex: r[5], exUa: r[6], n: i };
    });
    V = {};
    VL.forEach(function (w) { V[w.id] = w; });
    P = {};
    ((window.COURSE && COURSE.placement) || []).forEach(function (p) { P[p.id] = p; });
    Conj.init();
  }

  function word(id) { return V[id] || null; }
  function words() { return VL; }
  function cats() { return CATS; }
  function cat(id) { return CATS.filter(function (c) { return c.id === id; })[0] || null; }
  function catWords(id) { return VL.filter(function (w) { return w.cat === id; }); }
  function placementItems() { return (window.COURSE && COURSE.placement) || []; }

  // Стабільне «випадкове» число з рядка (щоб рамка речення не змінювалася після відповіді).
  function hash(s) { var h = 7; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  function parse(key) {
    var m;
    key = String(key).replace(/~\d+$/, '');   // повтор наприкінці сесії: «ключ~2»
    if ((m = /^w:([^@]+)@([meldts])$/.exec(key))) return { t: 'w', id: m[1], mode: m[2], unit: 'w:' + m[1] };
    if ((m = /^c:([^.@]+)\.([a-z]+)\.([0-5])@([mi])$/.exec(key))) return { t: 'c', v: m[1], tense: m[2], person: +m[3], mode: m[4], unit: 'c:' + m[1] + '.' + m[2] };
    if ((m = /^p:(.+)$/.exec(key))) return { t: 'p', id: m[1], unit: null };
    return { t: 'q', id: key, unit: key };
  }
  function unitOf(key) { return parse(key).unit; }

  // ---------- складність ----------
  var LV_B = { A1: -1.2, A2: 0.0, B1: 1.2, B2: 2.4, C1: 3.4, C2: 4.2 };
  var TYPE_B = { 'es-ua': -0.3, 'ua-es': 0.1, gap: 0, form: 0.05, sentence: 0.25, situation: 0.1, error: 0.3, sound: 0 };
  function qB(q) {
    var t = Engine.topicById[q.topic], n = (Engine.qByTopic[q.topic] || []).length;
    var b = (LV_B[t && t.level] || 0) + (TYPE_B[q.type] || 0) + (n > 1 ? q._n / (n - 1) : 0) * 0.4 - 0.2;
    return Math.round(b * 100) / 100;
  }
  var W_MODE_B = { m: 0, e: 0.2, l: 0.35, t: 0.7, d: 0.9, s: 0.5 };
  function wB(w, mode) { return Math.round(((w.lvl === 'A2' ? -0.5 : -1.4) + (W_MODE_B[mode] || 0)) * 100) / 100; }

  // ---------- розмітка-помічники ----------
  function say(text) { return Explain.say(text); }
  function blankFill(s) { return '<span class="blank filled">' + U.esc(s) + '</span>'; }

  // Порівняння введеного з правильним (для підсвічування літер).
  function diffHtml(input, target) {
    var a = String(input || '').trim().split(''), b = String(target || '').split('');
    var n = a.length, m = b.length, i, j;
    if (n > 80 || m > 80) return '<span class="d-ok">' + U.esc(target) + '</span>';
    var L = [];
    for (i = 0; i <= n; i++) { L.push([]); for (j = 0; j <= m; j++) L[i].push(0); }
    function same(x, y) { return x.toLowerCase() === y.toLowerCase(); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = same(a[i], b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var out = '';
    i = 0; j = 0;
    while (i < n && j < m) {
      if (same(a[i], b[j])) { out += '<span class="d-ok">' + U.esc(b[j]) + '</span>'; i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) { out += '<span class="d-bad">' + U.esc(a[i]) + '</span>'; i++; }
      else { out += '<span class="d-add">' + U.esc(b[j]) + '</span>'; j++; }
    }
    while (i < n) { out += '<span class="d-bad">' + U.esc(a[i++]) + '</span>'; }
    while (j < m) { out += '<span class="d-add">' + U.esc(b[j++]) + '</span>'; }
    return out;
  }

  // ---------- питання тем ----------
  function qItem(q) {
    var t = Engine.topicById[q.topic];
    return {
      key: q.id, unit: q.id, t: 'q', kind: 'mcq', q: q,
      label: Engine.TYPE_LABEL[q.type] || 'Питання', lvl: t ? t.level : '',
      b: qB(q), c: MCQ_C, d: 0.93,
      prompt: function (fill) { return U.qtext(q.question, fill ? q.answers[q.correct] : null); },
      hint: q.hint || '', say: q.say || '',
      opts: q.answers.slice(), correct: q.correct, why: q.why,
      fav: q.id, theory: q.theory,
      explain: function (ans, ctx) { return Explain.question(q, ans, ctx); }
    };
  }

  // ---------- слова ----------
  function distractWords(w, n, sameField) {
    var pool = VL.filter(function (x) { return x.id !== w.id && x[sameField] !== w[sameField] && U.normText(x.ua) !== U.normText(w.ua) && U.normText(x.es) !== U.normText(w.es); });
    var near = U.shuffle(pool.filter(function (x) { return x.cat === w.cat; }));
    var far = U.shuffle(pool.filter(function (x) { return x.cat !== w.cat && x.lvl === w.lvl; }));
    var out = [], seen = {};
    near.concat(far).forEach(function (x) {
      var k = U.normText(x[sameField]);
      if (out.length < n && !seen[k]) { seen[k] = 1; out.push(x); }
    });
    return out;
  }

  function wItem(w, mode) {
    var key = 'w:' + w.id + '@' + mode;
    var it = {
      key: key, unit: 'w:' + w.id, t: 'w', w: w, mode: mode, lvl: w.lvl,
      label: MODE_LABEL[mode], kind: 'mcq', b: wB(w, mode), c: MCQ_C, d: 0.93, say: w.es, skip: true
    };
    var cat0 = cat(w.cat);
    it.tag = cat0 ? cat0.title : '';
    if (mode === 'm' || mode === 'l') {
      var ds = distractWords(w, 3, 'ua');
      var opts = U.shuffle([w].concat(ds));
      it.opts = opts.map(function (x) { return x.ua; });
      it.optWords = opts;
      it.correct = opts.indexOf(w);
      if (mode === 'm') it.prompt = function () { return '<span class="es-word" lang="es">' + U.esc(w.es) + '</span>'; };
      else { it.listen = true; it.prompt = function (fill) { return fill ? '<span class="es-word" lang="es">' + U.esc(w.es) + '</span>' : 'Що означає почуте слово?'; }; }
    } else if (mode === 'e') {
      var de = distractWords(w, 3, 'es');
      var o2 = U.shuffle([w].concat(de));
      it.opts = o2.map(function (x) { return x.es; });
      it.optWords = o2;
      it.correct = o2.indexOf(w);
      it.optLang = 'es';
      it.prompt = function () { return '<span class="ua-word">' + U.esc(w.ua) + '</span>'; };
    } else if (mode === 't' || mode === 'd') {
      it.kind = 'input'; it.c = INPUT_C;
      it.accept = [w.es];
      if (mode === 'd') { it.listen = true; it.prompt = function (fill) { return fill ? '<span class="es-word" lang="es">' + U.esc(w.es) + '</span>' : 'Напишіть почуте слово'; }; }
      else it.prompt = function () { return '<span class="ua-word">' + U.esc(w.ua) + '</span>'; };
      it.hint = w.art ? 'Пишіть разом з артиклем (el, la…)' : '';
      it.placeholder = mode === 'd' ? 'Що ви почули?' : 'іспанською…';
    } else if (mode === 's') {
      it.kind = 'speak'; it.c = INPUT_C;
      it.say = w.ex; it.target = w.ex;
      it.prompt = function () { return '<span lang="es">' + U.esc(w.ex) + '</span>'; };
      it.hint = w.exUa;
    }
    it.check = function (input) { return gradeWord(w, input); };
    it.explain = function (ans, ctx) { return wordExplain(it, ans, ctx); };
    return it;
  }

  function otherArticle(art) { return { el: 'la', la: 'el', los: 'las', las: 'los' }[art] || ''; }

  // Оцінка написаного слова: ok | mid (артикль, рід, наголос, описка) | no.
  function gradeWord(w, input) {
    var g = U.grade(input, [w.es]);
    if (g.verdict === 'ok') return { v: 'ok' };
    if (w.art) {
      var gb = U.grade(input, [w.bare]);
      if (gb.verdict === 'ok' || gb.verdict === 'accent') return { v: 'mid', why: 'article', accent: gb.verdict === 'accent' };
      var go = U.grade(input, [otherArticle(w.art) + ' ' + w.bare]);
      if (go.verdict === 'ok' || go.verdict === 'accent') return { v: 'mid', why: 'gender' };
    }
    if (g.verdict === 'accent') return { v: 'mid', why: 'accent' };
    if (g.verdict === 'typo') return { v: 'mid', why: 'typo' };
    return { v: 'no' };
  }

  function genderNote(w) {
    if (!w.art) return '';
    if (w.g === 'f' && w.art === 'el') return '**' + w.es + '** — жіночого роду, але в однині з **el**: слово починається з наголошеного «а-», і «la agua» було б важко вимовити. У множині — las aguas, і прикметник жіночий: el agua fría.';
    var fem = w.g === 'f';
    var hint = '';
    if (fem && !/a$/.test(w.bare)) hint = ' Закінчення не на -a — рід треба запам’ятати разом зі словом.';
    if (!fem && /a$/.test(w.bare)) hint = ' Хоч слово закінчується на -a, воно чоловічого роду (як el día, el mapa, el sofá).';
    return '**' + w.es + '** — ' + (fem ? 'жіночий' : 'чоловічий') + ' рід' + (w.pl ? ', множина' : '') + '.' + hint;
  }

  function wordExplain(it, ans, ctx) {
    var w = it.w, st = Store.get();
    var kind = ans.v === 'ok' ? 'ok' : ans.v === 'mid' ? 'mid' : 'bad';
    var seed = hash(w.id) + (ctx.attempt || 0);
    var title = kind === 'ok' ? Explain.praise(seed) : kind === 'mid' ? 'Майже!' : (ans.pick === 4 ? 'Нічого страшного' : Explain.nope(seed));
    var d = Explain.depth(st, it, kind !== 'bad');
    var out = '<div class="fb fb-' + kind + '">' + Explain.head(kind, title, Explain.meta(ctx)) + '<div class="fb-body">';
    if (it.kind === 'speak') return out + speakBody(it, ans) + '</div></div>';
    out += '<div class="fb-sec fb-say"><div><div class="es" lang="es">' + U.esc(w.es) + '</div><div class="ua">' + U.esc(w.ua) + '</div></div>' + say(w.es) + '</div>';
    if (it.kind === 'input' && ans.input && kind !== 'ok') {
      out += '<div class="fb-sec"><h4>' + ICONS.pencil + 'Ваша відповідь</h4><div class="diff" lang="es">' + diffHtml(ans.input, w.es) + '</div></div>';
    }
    var notes = [];
    if (ans.why === 'article') notes.push('Слово правильне' + (ans.accent ? ' (лише перевірте наголос)' : '') + ', але іменники в іспанській вчать разом з артиклем: **' + w.es + '**. Артикль підказує рід — від нього залежать прикметники: ' + (w.g === 'f' ? 'la casa bonita' : 'el coche bonito') + '.');
    if (ans.why === 'gender') notes.push('Артикль не той. ' + genderNote(w));
    if (ans.why === 'accent') notes.push('Правильно, але з наголосом: **' + w.es + '**. В іспанській наголос — частина правопису: él (він) ≠ el (артикль), sí (так) ≠ si (якщо).');
    if (ans.why === 'typo') notes.push('Одна літера не та — уважніше: **' + w.es + '**.');
    if (kind === 'bad' && it.optWords && ans.pick >= 0 && ans.pick < 4) {
      var other = it.optWords[ans.pick];
      if (other && other !== w) notes.push('«' + U.esc(it.opts[ans.pick]) + '» — це **' + other.es + '**, інше слово. А **' + w.es + '** — «' + w.ua + '».');
    }
    if (kind === 'bad' && it.kind === 'input' && ans.input) {
      var guess = findWord(ans.input);
      if (guess && guess !== w) notes.push('Ви написали **' + guess.es + '** — це «' + guess.ua + '».');
    }
    if (notes.length) out += '<div class="fb-sec"><h4>' + (kind === 'mid' ? ICONS.info : ICONS.cross) + (kind === 'mid' ? 'Що виправити' : 'Чому так') + '</h4>' + notes.map(function (n) { return '<p>' + U.md(n) + '</p>'; }).join('') + '</div>';
    var exHtml = '<div class="fb-sec"><h4>' + ICONS.book + 'У реченні</h4><div class="fb-say"><div><div lang="es">' + U.esc(w.ex) + '</div><div class="ua">' + U.esc(w.exUa) + '</div></div>' + say(w.ex) + '</div></div>';
    var gHtml = w.art && !ans.why ? '<div class="fb-sec"><h4>' + ICONS.bulb + 'Рід</h4><p>' + U.md(genderNote(w)) + '</p></div>' : '';
    if (d === 'short') out += '<details class="fb-more"><summary>Приклад і граматика</summary>' + exHtml + gHtml + '</details>';
    else out += exHtml + (d === 'full' ? gHtml : '');
    return out + '</div></div>';
  }

  function findWord(input) {
    var n = U.noAccents(U.normText(input));
    for (var i = 0; i < VL.length; i++) {
      if (U.noAccents(U.normText(VL[i].es)) === n || U.noAccents(U.normText(VL[i].bare)) === n) return VL[i];
    }
    return null;
  }

  function speakBody(it, ans) {
    var out = '';
    if (ans.words) {
      out += '<div class="fb-sec"><h4>' + ICONS.mic + 'Розпізнано' + (typeof ans.score === 'number' ? ' · ' + ans.score + '%' : '') + '</h4><div class="diff" lang="es">' +
        ans.words.map(function (x) { return '<span class="' + (x.ok ? 'd-ok' : 'd-bad') + '">' + U.esc(x.w) + '</span>'; }).join(' ') + '</div>' +
        (ans.said ? '<p class="muted small">Почуто: «' + U.esc(ans.said) + '»</p>' : '') + '</div>';
    }
    out += '<div class="fb-sec fb-say"><div><div class="es" lang="es">' + U.esc(it.target) + '</div><div class="ua">' + U.esc(it.hint || '') + '</div></div>' + say(it.target) + '</div>';
    if (ans.v !== 'ok') out += '<div class="fb-sec"><p>Послухайте ще раз і повторіть уголос, підлаштовуючи ритм. В іспанській кожна голосна чітка: a, e, i, o, u не «ковтаються».</p></div>';
    return out;
  }

  // ---------- дієслова ----------
  function cItem(v, tense, person, mode) {
    var vb = Conj.verb(v), T = Conj.tense(tense);
    if (!vb || !T) return null;
    var forms = Conj.forms(vb, tense);
    if (!forms || !forms[person]) return null;
    var target = forms[person];
    var key = 'c:' + v + '.' + tense + '.' + person + '@' + mode;
    var fr = Conj.frame(vb, tense, person, hash(key));
    var whoUa = tense === 'imper' ? Conj.IMP_P[person] : Conj.P_UA[person];
    var full = tense === 'imper' ? '¡' + target.charAt(0).toUpperCase() + target.slice(1) + '!' : fr.before + ' ' + target + fr.after;
    var it = {
      key: key, unit: 'c:' + v + '.' + tense, t: 'c', v: v, vb: vb, tense: tense, person: person, mode: mode, target: target, lvl: T.lvl,
      label: 'Дієслово · ' + T.name, kind: mode === 'i' ? 'input' : 'mcq',
      b: Conj.difficulty(vb, tense, person, mode), c: mode === 'i' ? INPUT_C : MCQ_C, d: 0.93,
      prompt: function (fill) {
        var gap = fill ? blankFill(target) : '<span class="blank"></span>';
        return '<span lang="es">' + U.esc(fr.before) + ' ' + gap + U.esc(fr.after) + '</span> <span class="muted">(' + U.esc(vb.v) + ')</span>';
      },
      hint: T.ua + ' · ' + whoUa + ' · «' + vb.ua + '»',
      say: full, full: full, skip: true
    };
    if (mode === 'm') {
      var opts = U.shuffle([target].concat(Conj.distractors(v, tense, person)));
      it.opts = opts; it.correct = opts.indexOf(target); it.optLang = 'es';
    } else {
      it.accept = [target];
      it.placeholder = 'форма дієслова…';
    }
    it.check = function (input) {
      var a = Conj.analyze(v, tense, person, input);
      return { v: a.verdict === 'ok' ? 'ok' : a.verdict === 'accent' || a.kind === 'typo' || a.kind === 'refl' ? 'mid' : 'no', a: a };
    };
    it.explain = function (ans, ctx) { return conjExplain(it, ans, ctx); };
    return it;
  }

  function conjExplain(it, ans, ctx) {
    var st = Store.get(), vb = it.vb, T = Conj.tense(it.tense);
    var kind = ans.v === 'ok' ? 'ok' : ans.v === 'mid' ? 'mid' : 'bad';
    var seed = hash(it.key) + (ctx.attempt || 0);
    var title = kind === 'ok' ? Explain.praise(seed) : kind === 'mid' ? 'Майже!' : (ans.pick === 4 ? 'Нічого страшного' : Explain.nope(seed));
    var d = Explain.depth(st, it, kind !== 'bad');
    var out = '<div class="fb fb-' + kind + '">' + Explain.head(kind, title, Explain.meta(ctx)) + '<div class="fb-body">';
    out += '<div class="fb-sec fb-say"><div><div class="es" lang="es">' + U.esc(it.full) + '</div><div class="ua">' + U.esc(vb.v + ' — ' + vb.ua) + '</div></div>' + say(it.full) + '</div>';
    var given = ans.input != null ? ans.input : (ans.pick >= 0 && ans.pick < 4 && it.opts ? it.opts[ans.pick] : '');
    var an = ans.a || (given && kind !== 'ok' ? Conj.analyze(it.v, it.tense, it.person, given) : null);
    if (an && an.notes.length && kind !== 'ok') {
      out += '<div class="fb-sec"><h4>' + (kind === 'mid' ? ICONS.info : ICONS.cross) + (kind === 'mid' ? 'Що виправити' : 'Чому не «' + U.esc(given) + '»') + '</h4>' +
        an.notes.map(function (n) { return '<p>' + U.md(n) + '</p>'; }).join('') + '</div>';
    }
    if (it.kind === 'input' && given && kind !== 'ok') out += '<div class="fb-sec"><div class="diff" lang="es">' + diffHtml(given, it.target) + '</div></div>';
    var forms = Conj.forms(vb, it.tense);
    var tbl = '<div class="fb-sec"><h4>' + ICONS.verb + U.esc(vb.v) + ' · ' + U.esc(T.name) + '</h4><div class="fb-tbl">' + forms.map(function (f, i) {
      if (!f) return '';
      var who = it.tense === 'imper' ? Conj.IMP_P[i] : Conj.P_ES[i];
      return '<span class="p">' + U.esc(who) + '</span><span class="f' + (i === it.person ? ' cur' : '') + '" lang="es">' + U.esc(f) + '</span>';
    }).join('') + '</div></div>';
    var irr = Conj.irregularity(vb, it.tense, it.person);
    var irrTxt = irr === 'irregular' ? 'Неправильна форма — її варто просто запам’ятати.' : irr === 'stem' ? 'Чергування в основі (' + (vb.stem || '').replace('>', '→') + ') — лише під наголосом.' : irr === 'spelling' ? 'Зміна правопису, щоб зберегти вимову (c→qu, g→gu, z→c, g→j).' : '';
    var rule = '<div class="fb-rule"><h4>' + ICONS.bulb + 'Правило</h4><p>' + U.md(T.rule).replace(/\n/g, '<br>') + '</p><p class="muted small">Коли: ' + U.esc(T.use) + '.</p>' + (irrTxt ? '<p class="small">' + U.esc(irrTxt) + '</p>' : '') + '</div>';
    if (d === 'short') out += '<details class="fb-more"><summary>Уся таблиця і правило</summary>' + tbl + rule + '</details>';
    else if (d === 'normal') out += tbl + '<details class="fb-more"><summary>Правило</summary>' + rule + '</details>';
    else out += tbl + rule;
    return out + '</div></div>';
  }

  // ---------- тест рівня ----------
  function pItem(p) {
    return {
      key: 'p:' + p.id, unit: null, t: 'p', kind: 'mcq', label: 'Тест рівня', lvl: '',
      b: p.b, c: MCQ_C, d: 0.95, p: p,
      prompt: function (fill) { return U.qtext(p.q, fill ? p.a[0] : null); },
      hint: p.hint || '', say: '', opts: p.a.slice(), correct: 0, skip: true, noFb: true
    };
  }

  // ---------- за ключем ----------
  function resolve(key) {
    var k = parse(key);
    if (k.t === 'w') { var w = V[k.id]; return w ? wItem(w, k.mode) : null; }
    if (k.t === 'c') return cItem(k.v, k.tense, k.person, k.mode);
    if (k.t === 'p') { var p = P[k.id]; return p ? pItem(p) : null; }
    var q = Engine.q(k.id);
    return q ? qItem(q) : null;
  }
  function known(keys) { return (keys || []).filter(function (k) { return !!resolve(k); }); }

  // ---------- облік відповіді ----------
  // ans: { v: 'ok'|'mid'|'no', pick } → повертає { srs, xp }
  function record(st, it, ans) {
    var ok = ans.v === 'ok', mid = ans.v === 'mid';
    if (it.t === 'q') Engine.record(st, it.q.id, ok);
    else touchDay(st);
    var res = { srs: null, xp: 0 };
    if (it.t === 'p') return res;
    if (it.unit) {
      var r0 = st.srs[it.unit];
      var grade = ok ? (it.kind === 'input' || it.kind === 'speak' ? (Learn.strength(r0) >= 2 ? 3 : 2) : 2) : mid ? 1 : 0;
      if (it.kind !== 'speak') res.srs = Learn.srsReview(st, it.unit, grade);
    }
    Learn.update(st, it, ok || mid);
    res.xp = ok ? (it.kind === 'mcq' ? Learn.XP.mcq : Learn.XP.input) : mid ? Learn.XP.accent : Learn.XP.wrong;
    Learn.addXp(st, res.xp);
    return res;
  }
  function touchDay(st) {
    var d = U.dayStr();
    if (st.days.indexOf(d) < 0) { st.days.push(d); st.days.sort(); }
  }

  // ---------- добір сесій ----------
  function wordMode(st, r) {
    var th = Learn.thetaOr(st), s = Learn.strength(r);
    if (s <= 1) return th >= 1.2 && r && r.r > 0 ? 'e' : 'm';
    if (s === 2) return U.pick(th >= -0.8 ? ['e', 'l', 't'] : ['e', 'l']);
    return th >= -1.0 ? U.pick(['t', 'd', 'l']) : U.pick(['e', 'l']);
  }
  function conjMode(st, r) {
    var th = Learn.thetaOr(st);
    if (Learn.strength(r) >= 2 && th >= -0.6) return 'i';
    return th >= 0.6 ? 'i' : 'm';
  }
  function persons(tense) { return tense === 'imper' ? [1, 2, 3, 5] : [0, 1, 2, 3, 4, 5]; }

  function itemForUnit(st, unit) {
    if (/^w:/.test(unit)) { var w = V[unit.slice(2)]; return w ? 'w:' + w.id + '@' + wordMode(st, st.srs[unit]) : null; }
    if (/^c:/.test(unit)) {
      var p = unit.slice(2).split('.');
      var vb = Conj.verb(p[0]);
      if (!vb || !Conj.tense(p[1])) return null;
      var ps = persons(p[1]).filter(function (i) { var f = Conj.forms(vb, p[1]); return f && f[i]; });
      if (!ps.length) return null;
      return 'c:' + p[0] + '.' + p[1] + '.' + U.pick(ps) + '@' + conjMode(st, st.srs[unit]);
    }
    return Engine.q(unit) ? unit : null;
  }

  // Які часи вже доречні на цьому рівні.
  function tensesFor(th) {
    return Conj.TENSES.filter(function (T) { return T.lvl === 'A1' || (T.lvl === 'A2' && th >= -0.7) || (T.lvl === 'B1' && th >= 0.6); }).map(function (T) { return T.id; });
  }

  function newWords(st, n, mode, filter) {
    var th = Learn.thetaOr(st);
    var list = VL.filter(function (w) { return !st.srs['w:' + w.id] && (!filter || filter(w)); });
    list.sort(function (a, b) {
      var la = a.lvl === 'A1' ? 0 : 1, lb = b.lvl === 'A1' ? 0 : 1;
      if (th >= 0.2) { la = 0; lb = 0; }
      return (la - lb) || (catIndex(a.cat) - catIndex(b.cat)) || (a.n - b.n);
    });
    var m = mode || (th >= 1.0 ? 't' : th >= -0.3 ? 'e' : 'm');
    return list.slice(0, n).map(function (w) { return 'w:' + w.id + '@' + m; });
  }
  function catIndex(id) { for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return i; return 99; }

  function newConj(st, n) {
    var th = Learn.thetaOr(st);
    if (th < -1.4) return [];
    var tenses = tensesFor(th), out = [], tries = 0;
    var verbs = Conj.list().filter(function (vb) { return vb.lvl === 'A1' || th >= 0; });
    while (out.length < n && tries < 80) {
      tries++;
      var vb = verbs[Math.min(verbs.length - 1, Math.floor(Math.pow(Math.random(), 1.6) * verbs.length))];
      var t = U.pick(tenses);
      if (!vb || st.srs['c:' + vb.v + '.' + t]) continue;
      var f = Conj.forms(vb, t);
      if (!f) continue;
      var ps = persons(t).filter(function (i) { return f[i]; });
      if (!ps.length) continue;
      var key = 'c:' + vb.v + '.' + t + '.' + U.pick(ps) + '@' + (th >= 0.4 ? 'i' : 'm');
      if (out.every(function (k) { return unitOf(k) !== unitOf(key); })) out.push(key);
    }
    return out;
  }

  function newQuestions(st, n) {
    var out = [], rec = Engine.recommended(st);
    var order = rec ? [rec].concat(Engine.topics.filter(function (t) { return t.id !== rec.id; })) : Engine.topics;
    order.forEach(function (t) {
      Engine.topicOrder(t.id, st, false).forEach(function (id) {
        if (out.length < n && !st.answers[id]) out.push(id);
      });
    });
    return out;
  }

  // Розумне тренування: ~40% повторення, трохи старих помилок, решта — нове, підібране під рівень.
  function smart(st, n) {
    n = n || 12;
    var out = [], used = {};
    function add(k) {
      if (!k || out.length >= n) return;
      var u = unitOf(k) || k;
      if (used[u]) return;
      used[u] = 1; out.push(k);
    }
    Learn.due(st).slice(0, Math.ceil(n * 0.4)).forEach(function (u) { add(itemForUnit(st, u)); });
    Engine.mistakesIds(st).filter(function (id) { return !st.srs[id]; }).slice(0, 2).forEach(add);
    var left = n - out.length;
    var th = Learn.thetaOr(st);
    var qs = newQuestions(st, Math.ceil(left * 0.4));
    var cs = newConj(st, th >= -1.4 ? Math.max(1, Math.round(left * 0.2)) : 0);
    var ws = newWords(st, left);
    var fresh = [];
    // Чергуємо: питання теми, слово, дієслово…
    var a = qs.slice(), b = ws.slice(), c = cs.slice();
    while (fresh.length < left && (a.length || b.length || c.length)) {
      if (a.length) fresh.push(a.shift());
      if (b.length && fresh.length < left) fresh.push(b.shift());
      if (b.length && fresh.length < left && !a.length) fresh.push(b.shift());
      if (c.length && fresh.length < left && fresh.length % 3 === 2) fresh.push(c.shift());
    }
    fresh.forEach(add);
    if (out.length < n) Engine.topics.forEach(function (t) { Engine.qByTopic[t.id].forEach(function (q) { add(q.id); }); });
    return mix(out);
  }
  // Перемішати, але не ставити поруч два завдання на одне слово / один час.
  function mix(keys) {
    var a = U.shuffle(keys);
    for (var i = 1; i < a.length; i++) {
      if (parse(a[i]).t === parse(a[i - 1]).t && i + 1 < a.length && parse(a[i + 1]).t !== parse(a[i]).t) {
        var t = a[i]; a[i] = a[i + 1]; a[i + 1] = t;
      }
    }
    return a;
  }

  function srsSession(st, n) {
    var out = [];
    Learn.due(st).forEach(function (u) { if (out.length < (n || 20)) { var k = itemForUnit(st, u); if (k) out.push(k); } });
    return out;
  }

  // Слова: обраної теми або всі; mode — конкретний тип або 'mix' (за силою слова).
  function vocabSession(st, o) {
    o = o || {};
    var n = o.n || 10, list = o.cat ? catWords(o.cat) : VL, today = U.today(), out = [];
    function keyFor(w) {
      var r = st.srs['w:' + w.id];
      var m = o.mode && o.mode !== 'mix' ? o.mode : (r ? wordMode(st, r) : (Learn.thetaOr(st) >= 1.0 ? 'e' : 'm'));
      return 'w:' + w.id + '@' + m;
    }
    var due = list.filter(function (w) { var r = st.srs['w:' + w.id]; return r && r.d <= today; });
    var fresh = list.filter(function (w) { return !st.srs['w:' + w.id]; });
    var rest = list.filter(function (w) { var r = st.srs['w:' + w.id]; return r && r.d > today; })
      .sort(function (a, b) { return Learn.strength(st.srs['w:' + a.id]) - Learn.strength(st.srs['w:' + b.id]); });
    U.shuffle(due).concat(fresh, rest).forEach(function (w) { if (out.length < n) out.push(keyFor(w)); });
    return U.shuffle(out);
  }

  function conjSession(st, o) {
    o = o || {};
    var n = o.n || 10, tenses = o.tenses && o.tenses.length ? o.tenses : tensesFor(Learn.thetaOr(st));
    var verbs = o.verbs && o.verbs.length ? o.verbs.map(Conj.verb).filter(Boolean) : Conj.list().filter(function (vb) { return vb.lvl === 'A1' || Learn.thetaOr(st) >= 0; });
    var out = [], tries = 0, today = U.today();
    // Спершу те, що пора повторити.
    Learn.due(st, function (u) { if (!/^c:/.test(u)) return false; var p = u.slice(2).split('.'); return tenses.indexOf(p[1]) >= 0 && verbs.some(function (vb) { return vb.v === p[0]; }); })
      .slice(0, Math.ceil(n / 2)).forEach(function (u) { var k = itemForUnit(st, u); if (k) out.push(fixMode(k, o.mode)); });
    while (out.length < n && tries < 200) {
      tries++;
      var vb = U.pick(verbs), t = U.pick(tenses), f = vb && Conj.forms(vb, t);
      if (!f) continue;
      var ps = persons(t).filter(function (i) { return f[i]; });
      if (!ps.length) continue;
      var r = st.srs['c:' + vb.v + '.' + t];
      if (r && r.d > today + 3 && tries < 120) continue;   // добре відомі — рідше
      var k = 'c:' + vb.v + '.' + t + '.' + U.pick(ps) + '@' + (o.mode === 'i' || o.mode === 'm' ? o.mode : conjMode(st, r));
      if (out.indexOf(k) < 0) out.push(k);
    }
    return U.shuffle(out);
  }
  function fixMode(k, mode) { return mode === 'i' || mode === 'm' ? k.replace(/@[mi]$/, '@' + mode) : k; }

  function listenSession(st, n) {
    var th = Learn.thetaOr(st);
    var known0 = VL.filter(function (w) { return st.srs['w:' + w.id]; });
    var pool = known0.length >= 6 ? known0 : VL.filter(function (w) { return w.lvl === 'A1'; });
    return U.sample(pool, n || 10).map(function (w) { return 'w:' + w.id + '@' + (th >= -0.9 && Math.random() < 0.5 ? 'd' : 'l'); });
  }
  function dictSession(st, n) {
    var known0 = VL.filter(function (w) { return st.srs['w:' + w.id]; });
    var pool = known0.length >= 6 ? known0 : VL.filter(function (w) { return w.lvl === 'A1'; });
    return U.sample(pool, n || 10).map(function (w) { return 'w:' + w.id + '@d'; });
  }
  function speakSession(st, n) {
    var known0 = VL.filter(function (w) { return st.srs['w:' + w.id] && w.ex.length < 46; });
    var pool = known0.length >= 6 ? known0 : VL.filter(function (w) { return w.lvl === 'A1' && w.ex.length < 40; });
    return U.sample(pool, n || 6).map(function (w) { return 'w:' + w.id + '@s'; });
  }

  // ---------- слабкі місця ----------
  function weakAreas(st) {
    var areas = {}, list = [];
    function area(id, title, sub, kind) {
      return areas[id] || (areas[id] = { id: id, title: title, sub: sub, kind: kind, err: 0, keys: [] });
    }
    Engine.topics.forEach(function (t) {
      Engine.qByTopic[t.id].forEach(function (q) {
        var a = st.answers[q.id];
        if (!a || !a.w) return;
        var sec = Engine.section(q.theory);
        var A = area('q:' + (q.theory || t.id), sec ? sec.title : t.title, 'Тема: ' + t.title, 'q');
        var bad = !a.last || a.w > a.c;
        A.err += a.w + (a.last ? 0 : 2);
        if (bad) A.keys.push(q.id);
      });
    });
    for (var u in st.srs) {
      if (!Object.prototype.hasOwnProperty.call(st.srs, u)) continue;
      var r = st.srs[u];
      if (!r.l) continue;
      if (/^w:/.test(u)) {
        var w = V[u.slice(2)];
        if (!w) continue;
        var c = cat(w.cat);
        var A2 = area('w:' + w.cat, 'Слова: ' + (c ? c.title.toLowerCase() : w.cat), 'помилки в словах', 'w');
        A2.err += r.l + (r.r === 0 ? 1 : 0);
        if (r.r < 3) A2.keys.push(u);
      } else if (/^c:/.test(u)) {
        var p = u.slice(2).split('.'), T = Conj.tense(p[1]);
        if (!T) continue;
        var A3 = area('c:' + p[1], T.name, 'форми дієслів · ' + T.ua, 'c');
        A3.err += r.l + (r.r === 0 ? 1 : 0);
        if (r.r < 3) A3.keys.push(u);
      }
    }
    for (var k in areas) if (areas[k].keys.length) list.push(areas[k]);
    list.sort(function (a, b) { return b.err - a.err; });
    return list.slice(0, 6);
  }
  function weakSession(st, n, areaId) {
    var areas = weakAreas(st).filter(function (a) { return !areaId || a.id === areaId; });
    var out = [], i = 0, guard = 0;
    while (out.length < (n || 12) && guard < 200) {
      guard++;
      var A = areas[i % Math.max(1, areas.length)];
      i++;
      if (!A) break;
      var u = A.keys.shift();
      if (!u) { if (areas.every(function (x) { return !x.keys.length; })) break; continue; }
      var key = A.kind === 'q' ? u : itemForUnit(st, u);
      if (key && out.indexOf(key) < 0) out.push(key);
    }
    return out;
  }

  // ---------- статистика для екранів ----------
  function wordStats(st) {
    var by = [0, 0, 0, 0, 0];
    VL.forEach(function (w) { by[Learn.strength(st.srs['w:' + w.id])]++; });
    return { total: VL.length, by: by, learned: by[3] + by[4], seen: VL.length - by[0] };
  }
  function catStats(st, id) {
    var list = catWords(id), learned = 0, seen = 0, due = 0, today = U.today();
    list.forEach(function (w) {
      var r = st.srs['w:' + w.id];
      if (!r) return;
      seen++;
      if (Learn.strength(r) >= 3) learned++;
      if (r.d <= today) due++;
    });
    return { total: list.length, learned: learned, seen: seen, due: due };
  }
  function conjStats(st) {
    var n = 0, good = 0;
    for (var u in st.srs) if (/^c:/.test(u)) { n++; if (Learn.strength(st.srs[u]) >= 3) good++; }
    return { practiced: n, good: good };
  }

  return {
    init: init, word: word, words: words, cats: cats, cat: cat, catWords: catWords, placementItems: placementItems,
    parse: parse, unitOf: unitOf, resolve: resolve, known: known, record: record, diffHtml: diffHtml,
    smart: smart, srsSession: srsSession, vocabSession: vocabSession, conjSession: conjSession,
    listenSession: listenSession, dictSession: dictSession, speakSession: speakSession,
    weakAreas: weakAreas, weakSession: weakSession, itemForUnit: itemForUnit, tensesFor: tensesFor,
    wordStats: wordStats, catStats: catStats, conjStats: conjStats, gradeWord: gradeWord, qB: qB
  };
})();
