/* Логіка курсу: індекси тем і питань, статистика, порядок питань, іспит. */
var Engine = (function () {
  'use strict';

  var TYPE_LABEL = {
    'gap': 'Вставте пропущене',
    'ua-es': 'Переклад з української',
    'es-ua': 'Переклад з іспанської',
    'form': 'Правильна форма',
    'sentence': 'Правильне речення',
    'situation': 'Що сказати?',
    'error': 'Знайдіть помилку',
    'sound': 'Вимова і наголос'
  };
  var LEVELS = [
    { id: 'A1', name: 'Початковий рівень' },
    { id: 'A2', name: 'Елементарний рівень' },
    { id: 'B1', name: 'Середній рівень' }
  ];
  var EXAM_SIZE = 20;
  var EXAM_MAX_MISTAKES = 2;

  var E = {
    TYPE_LABEL: TYPE_LABEL, LEVELS: LEVELS, EXAM_SIZE: EXAM_SIZE, EXAM_MAX_MISTAKES: EXAM_MAX_MISTAKES,
    allTopics: [], topics: [], topicById: {}, qById: {}, qByTopic: {}, theory: {}, total: 0
  };

  // «Знайдіть помилку»: правильний вибір — речення З помилкою, а say — його виправлений варіант.
  E.isErrorQ = function (q) { return !!q && q.type === 'error' && typeof q.say === 'string' && q.say.trim() !== ''; };
  // Правильна відповідь для списків повторення (підсумок, іспит, обране).
  E.answerHtml = function (q) {
    var a = q.answers[q.correct];
    if (E.isErrorQ(q)) return 'помилка: <s lang="es">' + U.esc(a) + '</s> → <span lang="es">' + U.esc(q.say) + '</span>';
    return U.esc(a);
  };

  function validQ(q) {
    return q && typeof q.id === 'string' && typeof q.question === 'string' &&
      Array.isArray(q.answers) && q.answers.length === 4 &&
      Array.isArray(q.why) && q.why.length === 4 &&
      typeof q.correct === 'number' && q.correct >= 0 && q.correct <= 3;
  }

  E.init = function () {
    var C = window.COURSE || {};
    var qs = C.questions || {};
    E.theory = C.theory || {};
    E.allTopics = (C.topics || []).filter(function (t) { return t && t.id; })
      .slice().sort(function (a, b) { return a.order - b.order; });
    E.allTopics.forEach(function (t) {
      E.topicById[t.id] = t;
      var list = (qs[t.id] || []).filter(validQ);
      list.forEach(function (q, i) { q.topic = t.id; q._n = i; E.qById[q.id] = q; });
      E.qByTopic[t.id] = list;
    });
    E.topics = E.allTopics.filter(function (t) { return E.qByTopic[t.id].length > 0; });
    E.total = E.topics.reduce(function (n, t) { return n + E.qByTopic[t.id].length; }, 0);
  };

  E.q = function (id) { return E.qById[id] || null; };
  E.known = function (ids) { return (ids || []).filter(function (id) { return !!E.qById[id]; }); };

  E.topicStats = function (tid, st) {
    var list = E.qByTopic[tid] || [];
    var answered = 0, learned = 0, wrong = 0, c = 0, w = 0;
    list.forEach(function (q) {
      var a = st.answers[q.id];
      if (!a) return;
      answered++;
      if (a.last) learned++; else wrong++;
      c += a.c; w += a.w;
    });
    var total = list.length;
    var status = answered === 0 ? 'new' : (answered === total && learned * 10 >= total * 9 ? 'done' : 'progress');
    return { total: total, answered: answered, learned: learned, wrong: wrong, attempts: c + w, accuracy: c + w ? Math.round(c * 100 / (c + w)) : 0, status: status };
  };

  E.overall = function (st) {
    var learned = 0, answered = 0, c = 0, w = 0;
    E.topics.forEach(function (t) {
      E.qByTopic[t.id].forEach(function (q) {
        var a = st.answers[q.id];
        if (!a) return;
        answered++;
        if (a.last) learned++;
        c += a.c; w += a.w;
      });
    });
    return { total: E.total, learned: learned, answered: answered, attempts: c + w, correct: c, pct: U.pct(learned, E.total), accuracy: c + w ? Math.round(c * 100 / (c + w)) : 0 };
  };

  // Наступна рекомендована тема — перша за порядком, яку ще не пройдено.
  E.recommended = function (st) {
    for (var i = 0; i < E.topics.length; i++) {
      if (E.topicStats(E.topics[i].id, st).status !== 'done') return E.topics[i];
    }
    return null;
  };

  E.nextTopic = function (tid) {
    var i = E.topics.map(function (t) { return t.id; }).indexOf(tid);
    return i >= 0 && i + 1 < E.topics.length ? E.topics[i + 1] : null;
  };

  E.mistakesIds = function (st, tid) {
    var out = [];
    E.topics.forEach(function (t) {
      if (tid && t.id !== tid) return;
      E.qByTopic[t.id].forEach(function (q) {
        var a = st.answers[q.id];
        if (a && !a.last) out.push(q.id);
      });
    });
    return out;
  };

  E.favoritesIds = function (st) {
    var fav = {};
    st.favorites.forEach(function (id) { fav[id] = 1; });
    var out = [];
    E.topics.forEach(function (t) {
      E.qByTopic[t.id].forEach(function (q) { if (fav[q.id]) out.push(q.id); });
    });
    return out;
  };

  // Порядок у режимі «Теми»: спершу без відповіді або з помилкою, потім решта.
  E.topicOrder = function (tid, st, shuffle) {
    var first = [], rest = [];
    (E.qByTopic[tid] || []).forEach(function (q) {
      var a = st.answers[q.id];
      (a && a.last ? rest : first).push(q.id);
    });
    if (shuffle) { first = U.shuffle(first); rest = U.shuffle(rest); }
    return first.concat(rest);
  };

  // 20 випадкових питань без повторів, рівномірно між темами (по колу).
  E.examIds = function (st) {
    var pool = E.topics, fallback = false;
    if (st.settings.examSource === 'started') {
      var started = E.topics.filter(function (t) { return E.topicStats(t.id, st).answered > 0; });
      var n = started.reduce(function (s, t) { return s + E.qByTopic[t.id].length; }, 0);
      if (n >= EXAM_SIZE) pool = started; else fallback = true;
    }
    var queues = U.shuffle(pool).map(function (t) {
      return U.shuffle(E.qByTopic[t.id].map(function (q) { return q.id; }));
    });
    var out = [], size = Math.min(EXAM_SIZE, queues.reduce(function (s, q) { return s + q.length; }, 0));
    while (out.length < size) {
      var moved = false;
      for (var k = 0; k < queues.length && out.length < size; k++) {
        if (queues[k].length) { out.push(queues[k].pop()); moved = true; }
      }
      if (!moved) break;
    }
    return { ids: U.shuffle(out), fallback: fallback };
  };

  E.record = function (st, qid, ok) {
    var a = st.answers[qid] || { c: 0, w: 0, last: 0, t: 0 };
    if (ok) a.c++; else a.w++;
    a.last = ok ? 1 : 0;
    a.t = Date.now();
    st.answers[qid] = a;
    var d = U.dayStr();
    if (st.days.indexOf(d) < 0) { st.days.push(d); st.days.sort(); }
  };

  E.streak = function (st) {
    var set = {};
    st.days.forEach(function (d) { set[U.dayNum(d)] = 1; });
    var today = U.dayNum(U.dayStr());
    var start = set[today] ? today : (set[today - 1] ? today - 1 : null);
    if (start === null) return 0;
    var n = 0;
    while (set[start - n]) n++;
    return n;
  };

  // "greetings#s3" → { topic, sec, title }
  E.section = function (ref) {
    if (!ref) return null;
    var p = String(ref).split('#');
    var th = E.theory[p[0]];
    if (!th) return null;
    var s = (th.sections || []).filter(function (x) { return x.id === p[1]; })[0];
    return s ? { topic: p[0], sec: s.id, title: s.title } : { topic: p[0], sec: null, title: th.title };
  };

  E.levelName = function (id) {
    var l = LEVELS.filter(function (x) { return x.id === id; })[0];
    return l ? l.name : '';
  };

  return E;
})();
