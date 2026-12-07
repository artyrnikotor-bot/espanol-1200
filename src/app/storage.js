/* Шар збереження прогресу. Уся робота з прогресом іде лише через цей модуль:
   load / save / exportCode / exportFile / parseBackup / applyImport.
   Щоб згодом перейти на хмару, достатньо замінити цей модуль. */
var Store = (function () {
  'use strict';

  var KEY = 'espanol-tests-progress-v1';
  var activeKey = KEY;
  var VERSION = 1;
  var EPOCH = Date.UTC(2025, 0, 1);       // точка відліку для компактного коду (у хвилинах)
  var persistent = false;                 // чи працює localStorage
  var state = null;
  var onSaveError = null;

  var ALLOWED = {
    delay: [600, 1000, 1500, 0],          // 0 — автоперехід вимкнено
    timer: [false, true],
    timerMin: [10, 15, 20, 30],
    examSource: ['all', 'started'],
    theme: ['system', 'light', 'dark'],
    font: ['normal', 'large'],
    tts: [true, false],
    shuffle: [false, true],
    anim: [true, false],                  // анімації інтерфейсу
    goal: [20, 50, 100, 150],             // щоденна ціль, XP
    explain: ['auto', 'full', 'short'],   // глибина пояснень: під рівень / завжди детально / коротко
    ttsRate: ['normal', 'slow']
  };
  var DEFAULT_SETTINGS = { delay: 0, timer: false, timerMin: 20, examSource: 'all', theme: 'system', font: 'normal', tts: true, shuffle: false,
    anim: true, goal: 50, explain: 'auto', ttsRate: 'normal' };
  var MODES = ['exam', 'topic', 'mistakes', 'favorites', 'review', 'smart', 'srs', 'weak', 'vocab', 'conj', 'listen', 'dict'];
  var SRS_RE = /^[a-z]:[A-Za-z0-9\u00C0-\u017F.@_-]{1,80}$|^[a-z0-9-]+-\d{3}$/;
  var DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  var hasOwn = Object.prototype.hasOwnProperty;

  function defaults() {
    var now = Date.now();
    return {
      version: VERSION, createdAt: now, updatedAt: now, lastBackupAt: 0,
      answers: {}, favorites: [], theoryRead: [], days: [],
      position: {}, resume: null, exams: [],
      srs: {},                                    // інтервальне повторення: ключ → {r, i, e, d, l, t}
      lvl: { theta: null, n: 0, placed: 0, t: 0, hist: [] },   // оцінка рівня (θ) та її історія
      story: {},                                  // сцени «Нове життя в Іспанії»: id → {s: зірки, t}
      xp: {},                                     // бали за день: 'РРРР-ММ-ДД' → XP
      settings: copySettings(DEFAULT_SETTINGS),
      meta: { welcomed: false, knownTopics: null, backupHiddenAt: 0, resetAt: 0 }
    };
  }

  function copySettings(s) { var o = {}; for (var k in DEFAULT_SETTINGS) o[k] = s[k]; return o; }

  // ---------- перевірка даних: пошкоджене чи невідоме ігноруємо, не падаємо ----------
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function int(v, d, min, max) {
    if (typeof v !== 'number' || !isFinite(v)) return d;
    v = Math.round(v);
    return v < min ? min : v > max ? max : v;
  }
  function isId(v) { return typeof v === 'string' && v.length > 0 && v.length <= 120 && !hasOwn.call(Object.prototype, v); }
  function uniqStr(a, max) {
    var out = [], seen = {};
    if (!Array.isArray(a)) return out;
    for (var i = 0; i < a.length; i++) {
      var v = a[i];
      if (isId(v) && !seen[v]) { seen[v] = 1; out.push(v); }
    }
    return max && out.length > max ? out.slice(out.length - max) : out;
  }

  function cleanAnswer(a) {
    if (!a || typeof a !== 'object') return null;
    var c = int(a.c, 0, 0, 1e6), w = int(a.w, 0, 0, 1e6);
    var last = a.last === 1 || a.last === true ? 1 : 0;
    if (c + w === 0) return null;
    if (last === 1 && c === 0) c = 1;
    if (last === 0 && w === 0) w = 1;
    return { c: c, w: w, last: last, t: num(a.t, 0) };
  }

  function cleanExam(e) {
    if (!e || typeof e !== 'object' || !num(e.t, 0)) return null;
    var o = {
      t: e.t, mistakes: int(e.mistakes, 0, 0, 100), passed: !!e.passed,
      seconds: int(e.seconds, 0, 0, 1e6), n: int(e.n, 0, 0, 1000)
    };
    if (e.timeout) o.timeout = true;
    return o;
  }

  function cleanSession(r) {
    if (!r || typeof r !== 'object' || MODES.indexOf(r.mode) < 0) return null;
    var ids = uniqStr(r.ids, 2000);
    if (!ids.length) return null;
    var log = [];
    if (Array.isArray(r.log)) {
      r.log.forEach(function (l) {
        if (Array.isArray(l) && isId(l[0])) log.push([l[0], int(l[1], 0, -1, 4), l[2] ? 1 : 0]);
      });
    }
    return {
      mode: r.mode, topic: isId(r.topic) ? r.topic : null, ids: ids,
      i: int(r.i, 0, 0, ids.length), log: log, wrong: int(r.wrong, 0, 0, 2000),
      elapsed: num(r.elapsed, 0), timeLimit: num(r.timeLimit, 0), started: num(r.started, Date.now())
    };
  }

  function cleanSrs(o) {
    var out = {}, n = 0;
    if (!o || typeof o !== 'object') return out;
    var keys = Object.keys(o).filter(function (k) { return hasOwn.call(o, k) && SRS_RE.test(k); });
    // Якщо записів забагато — лишаємо новіші.
    if (keys.length > 6000) keys = keys.sort(function (a, b) { return num(o[b] && o[b].t, 0) - num(o[a] && o[a].t, 0); }).slice(0, 6000);
    keys.forEach(function (k) {
      var r = o[k];
      if (!r || typeof r !== 'object') return;
      out[k] = { r: int(r.r, 0, 0, 1000), i: int(r.i, 0, 0, 3650), e: int(r.e, 250, 130, 350), d: int(r.d, 0, 0, 1e6), l: int(r.l, 0, 0, 1000), t: num(r.t, 0) };
      n++;
    });
    return out;
  }

  function cleanLvl(o) {
    var out = { theta: null, n: 0, placed: 0, t: 0, hist: [] };
    if (!o || typeof o !== 'object') return out;
    if (typeof o.theta === 'number' && isFinite(o.theta)) out.theta = Math.max(-3, Math.min(6, o.theta));
    out.n = int(o.n, 0, 0, 1e6);
    out.placed = num(o.placed, 0);
    out.t = num(o.t, 0);
    if (Array.isArray(o.hist)) {
      var seen = {};
      o.hist.forEach(function (h) {
        if (!Array.isArray(h) || typeof h[0] !== 'number' || typeof h[1] !== 'number' || !isFinite(h[1])) return;
        var d = Math.round(h[0]);
        seen[d] = [d, Math.max(-300, Math.min(600, Math.round(h[1])))];
      });
      out.hist = Object.keys(seen).map(function (k) { return seen[k]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(-120);
    }
    if (out.theta === null) { out.n = 0; }
    return out;
  }

  function cleanStory(o) {
    var out = {};
    if (!o || typeof o !== 'object') return out;
    for (var k in o) {
      if (!hasOwn.call(o, k) || !/^[a-z0-9-]{1,40}$/.test(k)) continue;
      var r = o[k];
      if (!r || typeof r !== 'object') continue;
      out[k] = { s: int(r.s, 1, 1, 3), t: num(r.t, 0) };
    }
    return out;
  }

  function cleanXp(o) {
    var out = {};
    if (!o || typeof o !== 'object') return out;
    var days = Object.keys(o).filter(function (d) { return hasOwn.call(o, d) && DAY_RE.test(d); }).sort().slice(-400);
    days.forEach(function (d) { var v = int(o[d], 0, 0, 100000); if (v) out[d] = v; });
    return out;
  }

  function sanitize(o) {
    var s = defaults();
    if (!o || typeof o !== 'object') return s;
    // Тут з'являться міграції, коли зміниться формат (o.version < VERSION).
    s.createdAt = num(o.createdAt, s.createdAt);
    s.updatedAt = num(o.updatedAt, s.updatedAt);
    s.lastBackupAt = num(o.lastBackupAt, 0);
    if (o.answers && typeof o.answers === 'object') {
      for (var id in o.answers) {
        if (!hasOwn.call(o.answers, id) || !isId(id)) continue;
        var a = cleanAnswer(o.answers[id]);
        if (a) s.answers[id] = a;
      }
    }
    s.favorites = uniqStr(o.favorites, 5000);
    s.theoryRead = uniqStr(o.theoryRead, 500);
    s.days = uniqStr(o.days, 5000).filter(function (d) { return DAY_RE.test(d); }).sort();
    if (o.position && typeof o.position === 'object') {
      for (var tid in o.position) {
        if (!hasOwn.call(o.position, tid) || !isId(tid)) continue;
        var p = o.position[tid];
        if (!p || typeof p !== 'object') continue;
        var ids = uniqStr(p.ids, 2000);
        if (!ids.length) continue;
        s.position[tid] = { ids: ids, i: int(p.i, 0, 0, ids.length), ok: int(p.ok, 0, 0, 5000), bad: int(p.bad, 0, 0, 5000) };
      }
    }
    s.resume = cleanSession(o.resume);
    if (Array.isArray(o.exams)) {
      s.exams = o.exams.map(cleanExam).filter(Boolean).sort(function (x, y) { return x.t - y.t; }).slice(-100);
    }
    s.srs = cleanSrs(o.srs);
    s.lvl = cleanLvl(o.lvl);
    s.story = cleanStory(o.story);
    s.xp = cleanXp(o.xp);
    if (o.settings && typeof o.settings === 'object') {
      for (var k in ALLOWED) {
        if (ALLOWED[k].indexOf(o.settings[k]) >= 0) s.settings[k] = o.settings[k];
      }
    }
    if (o.meta && typeof o.meta === 'object') {
      s.meta.welcomed = !!o.meta.welcomed;
      s.meta.knownTopics = Array.isArray(o.meta.knownTopics) ? uniqStr(o.meta.knownTopics, 500) : null;
      s.meta.backupHiddenAt = num(o.meta.backupHiddenAt, 0);
      s.meta.resetAt = num(o.meta.resetAt, 0);
    }
    return s;
  }

  // ---------- localStorage ----------
  function load() {
    var raw = null;
    try {
      var ls = window.localStorage;
      raw = ls.getItem(activeKey);
      ls.setItem(activeKey + '-probe', '1');
      ls.removeItem(activeKey + '-probe');
      persistent = true;
    } catch (e) {
      persistent = false;
    }
    var obj = null;
    if (raw) {
      try { obj = JSON.parse(raw); } catch (e) {
        obj = null;
        // Не перезаписуємо пошкоджені дані мовчки: відкладаємо копію.
        try { window.localStorage.setItem(activeKey + '-damaged-' + Date.now(), raw); } catch (e2) { /* ignore */ }
      }
    }
    state = obj ? sanitize(obj) : defaults();
    try {
      if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().catch(function () {});
      }
    } catch (e) { /* ignore */ }
    return state;
  }

  // Кожна зміна (зокрема кожна відповідь) одразу записується в localStorage.
  function save() {
    if (!state) return false;
    state.updatedAt = Date.now();
    var ok = false;
    if (persistent) {
      try {
        window.localStorage.setItem(activeKey, JSON.stringify(state));
        ok = true;
      } catch (e) {
        if (onSaveError) onSaveError(e);
      }
    }
    for (var i = 0; i < listeners.length; i++) { try { listeners[i](ok); } catch (e) { /* ignore */ } }
    return ok;
  }
  var listeners = [];
  function onSaved(fn) { listeners.push(fn); }

  function get() { return state; }
  function isPersistent() { return persistent; }
  function setErrorHandler(fn) { onSaveError = fn; }

  function resetAll() {
    var keep = state ? state.meta : null;
    state = defaults();
    if (keep) { state.meta.welcomed = true; state.meta.knownTopics = keep.knownTopics; }
    // Старіші копії (наприклад, на Google Drive) не повернуть скинуті відповіді.
    state.meta.resetAt = Date.now();
    save();
    return state;
  }

  // ---------- компактний формат для коду прогресу ----------
  var ID_RE = /^(.+)-(\d{3})$/;
  function toMin(t) { return Math.max(0, Math.round((t - EPOCH) / 60000)); }
  function fromMin(m) { return EPOCH + m * 60000; }
  function pad3(n) { n = String(n); while (n.length < 3) n = '0' + n; return n; }

  function packIds(list, row) {
    var out = {};
    list.forEach(function (id) {
      var m = ID_RE.exec(id);
      var key = m ? m[1] : '_';
      (out[key] = out[key] || []).push(row(m ? +m[2] : id, id));
    });
    return out;
  }

  function buildPayload(s) {
    var ids = Object.keys(s.answers).sort();
    var days = s.days.map(U.dayNum).sort(function (a, b) { return a - b; });
    var d = days.map(function (v, i) { return i ? v - days[i - 1] : v; });
    return {
      v: 1,
      x: toMin(Date.now()),
      c: toMin(s.createdAt),
      a: packIds(ids, function (n, id) { var a = s.answers[id]; return [n, a.c, a.w, a.last, toMin(a.t)]; }),
      f: packIds(s.favorites, function (n) { return n; }),
      r: s.theoryRead.slice(),
      d: d,
      e: s.exams.map(function (e) { return [toMin(e.t), e.mistakes, e.passed ? 1 : 0, e.seconds, e.n, e.timeout ? 1 : 0]; }),
      s: copySettings(s.settings),
      // Нові поля (старіші версії додатка їх просто ігнорують):
      k: Object.keys(s.srs || {}).sort().map(function (key) { var r = s.srs[key]; return [key, r.r, r.i, r.e, r.d, r.l, toMin(r.t)]; }),
      l: s.lvl && s.lvl.theta !== null ? [Math.round(s.lvl.theta * 100), s.lvl.n, s.lvl.placed ? toMin(s.lvl.placed) : 0, toMin(s.lvl.t), s.lvl.hist.slice()] : null,
      y: Object.keys(s.story || {}).sort().map(function (id) { return [id, s.story[id].s, toMin(s.story[id].t)]; }),
      g: Object.keys(s.xp || {}).sort().map(function (d) { return [U.dayNum(d), s.xp[d]]; })
    };
  }

  function unpackIds(obj, fn) {
    if (!obj || typeof obj !== 'object') return;
    for (var key in obj) {
      if (!hasOwn.call(obj, key) || !Array.isArray(obj[key])) continue;
      obj[key].forEach(function (row) {
        var first = Array.isArray(row) ? row[0] : row;
        var id = key === '_' ? String(first) : key + '-' + pad3(first);
        fn(id, row);
      });
    }
  }

  function unpack(p) {
    if (!p || typeof p !== 'object' || p.v !== 1) throw new Error('version');
    var o = { answers: {}, favorites: [], theoryRead: [], days: [], exams: [] };
    unpackIds(p.a, function (id, r) {
      if (Array.isArray(r) && r.length >= 5) o.answers[id] = { c: r[1], w: r[2], last: r[3], t: fromMin(r[4]) };
    });
    unpackIds(p.f, function (id) { o.favorites.push(id); });
    o.theoryRead = Array.isArray(p.r) ? p.r : [];
    if (Array.isArray(p.d)) {
      var acc = 0;
      p.d.forEach(function (v, i) {
        if (typeof v !== 'number') return;
        acc = i ? acc + v : v;
        var dt = new Date(acc * 864e5);
        o.days.push(dt.getUTCFullYear() + '-' + U.pad(dt.getUTCMonth() + 1) + '-' + U.pad(dt.getUTCDate()));
      });
    }
    if (Array.isArray(p.e)) {
      p.e.forEach(function (r) {
        if (Array.isArray(r) && r.length >= 5) o.exams.push({ t: fromMin(r[0]), mistakes: r[1], passed: !!r[2], seconds: r[3], n: r[4], timeout: !!r[5] });
      });
    }
    if (p.s && typeof p.s === 'object') o.settings = p.s;
    if (Array.isArray(p.k)) {
      o.srs = {};
      p.k.forEach(function (r) {
        if (Array.isArray(r) && typeof r[0] === 'string' && r.length >= 7) o.srs[r[0]] = { r: r[1], i: r[2], e: r[3], d: r[4], l: r[5], t: fromMin(r[6]) };
      });
    }
    if (Array.isArray(p.l) && p.l.length >= 4 && typeof p.l[0] === 'number') {
      o.lvl = { theta: p.l[0] / 100, n: p.l[1], placed: p.l[2] ? fromMin(p.l[2]) : 0, t: fromMin(p.l[3]), hist: Array.isArray(p.l[4]) ? p.l[4] : [] };
    }
    if (Array.isArray(p.y)) {
      o.story = {};
      p.y.forEach(function (r) { if (Array.isArray(r) && typeof r[0] === 'string') o.story[r[0]] = { s: r[1], t: fromMin(r[2] || 0) }; });
    }
    if (Array.isArray(p.g)) {
      o.xp = {};
      p.g.forEach(function (r) { if (Array.isArray(r) && typeof r[0] === 'number') o.xp[U.dayFromNum(r[0])] = r[1]; });
    }
    o.createdAt = typeof p.c === 'number' ? fromMin(p.c) : Date.now();
    var clean = sanitize(o);
    return {
      state: clean,
      hasSettings: !!o.settings,
      exportedAt: typeof p.x === 'number' ? fromMin(p.x) : 0,
      summary: {
        answers: Object.keys(clean.answers).length,
        exams: clean.exams.length,
        favorites: clean.favorites.length,
        theory: clean.theoryRead.length,
        days: clean.days.length,
        srs: Object.keys(clean.srs).length,
        story: Object.keys(clean.story).length
      }
    };
  }

  // ---------- base64url, контрольна сума ----------
  function b64enc(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64dec(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function checksum(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  function utf8(str) { return new TextEncoder().encode(str); }
  function fromUtf8(bytes) { return new TextDecoder().decode(bytes); }

  // ---------- стиснення ----------
  function canGzip() {
    try { return typeof CompressionStream === 'function' && typeof Blob !== 'undefined' && !!Blob.prototype.stream; } catch (e) { return false; }
  }
  function pipe(bytes, stream) {
    var s = new Blob([bytes]).stream().pipeThrough(stream);
    return new Response(s).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function gzip(bytes) { return pipe(bytes, new CompressionStream('gzip')); }
  function gunzip(bytes) {
    var native = false;
    try { native = typeof DecompressionStream === 'function' && !!Blob.prototype.stream; } catch (e) { native = false; }
    if (native) {
      return pipe(bytes, new DecompressionStream('gzip')).catch(function () { return gunzipJS(bytes); });
    }
    return Promise.resolve().then(function () { return gunzipJS(bytes); });
  }

  // Запасне розпакування gzip (для старих браузерів без DecompressionStream).
  var gunzipJS = (function () {
    var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
    var LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    var DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    var ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
    var src, pos, buf, cnt, out;
    function fail() { throw new Error('inflate'); }
    function bits(n) {
      while (cnt < n) {
        if (pos >= src.length) fail();
        buf |= src[pos++] << cnt;
        cnt += 8;
      }
      var v = buf & ((1 << n) - 1);
      buf >>>= n; cnt -= n;
      return v;
    }
    function huff(n) { return { count: new Int16Array(16), symbol: new Int16Array(n) }; }
    function construct(h, len, n) {
      var i, left = 1, offs = new Int16Array(16);
      for (i = 0; i < 16; i++) h.count[i] = 0;
      for (i = 0; i < n; i++) h.count[len[i]]++;
      if (h.count[0] === n) return 0;
      for (i = 1; i < 16; i++) { left <<= 1; left -= h.count[i]; if (left < 0) return left; }
      for (i = 1; i < 15; i++) offs[i + 1] = offs[i] + h.count[i];
      for (i = 0; i < n; i++) if (len[i]) h.symbol[offs[len[i]]++] = i;
      return left;
    }
    function decode(h) {
      var code = 0, first = 0, index = 0;
      for (var l = 1; l < 16; l++) {
        code |= bits(1);
        var c = h.count[l];
        if (code - c < first) return h.symbol[index + (code - first)];
        index += c; first += c; first <<= 1; code <<= 1;
      }
      return fail();
    }
    function codes(lc, dc) {
      for (;;) {
        var sym = decode(lc);
        if (sym < 256) out.push(sym);
        else if (sym === 256) return;
        else {
          sym -= 257;
          if (sym >= 29) fail();
          var len = LB[sym] + bits(LE[sym]);
          var ds = decode(dc);
          if (ds >= 30) fail();
          var dist = DB[ds] + bits(DE[ds]);
          if (dist > out.length) fail();
          for (var k = 0; k < len; k++) out.push(out[out.length - dist]);
        }
      }
    }
    var fl = huff(288), fd = huff(30);
    (function () {
      var l = new Uint8Array(288), i;
      for (i = 0; i < 144; i++) l[i] = 8;
      for (; i < 256; i++) l[i] = 9;
      for (; i < 280; i++) l[i] = 7;
      for (; i < 288; i++) l[i] = 8;
      construct(fl, l, 288);
      var d = new Uint8Array(30);
      for (i = 0; i < 30; i++) d[i] = 5;
      construct(fd, d, 30);
    })();
    function stored() {
      buf = 0; cnt = 0;
      if (pos + 4 > src.length) fail();
      var len = src[pos] | (src[pos + 1] << 8), nlen = src[pos + 2] | (src[pos + 3] << 8);
      pos += 4;
      if (len !== (~nlen & 0xffff) || pos + len > src.length) fail();
      while (len--) out.push(src[pos++]);
    }
    function dynamic() {
      var nlen = bits(5) + 257, ndist = bits(5) + 1, ncode = bits(4) + 4, i;
      if (nlen > 286 || ndist > 30) fail();
      var lengths = new Uint8Array(320);
      for (i = 0; i < ncode; i++) lengths[ORDER[i]] = bits(3);
      var lc = huff(286), dc = huff(30);
      if (construct(lc, lengths, 19) !== 0) fail();
      var idx = 0;
      while (idx < nlen + ndist) {
        var sym = decode(lc);
        if (sym < 16) { lengths[idx++] = sym; continue; }
        var val = 0, rep;
        if (sym === 16) { if (!idx) fail(); val = lengths[idx - 1]; rep = 3 + bits(2); }
        else if (sym === 17) rep = 3 + bits(3);
        else rep = 11 + bits(7);
        if (idx + rep > nlen + ndist) fail();
        while (rep--) lengths[idx++] = val;
      }
      if (!lengths[256]) fail();
      var e1 = construct(lc, lengths, nlen);
      if (e1 < 0 || (e1 > 0 && nlen - lc.count[0] !== 1)) fail();
      var e2 = construct(dc, lengths.subarray(nlen), ndist);
      if (e2 < 0 || (e2 > 0 && ndist - dc.count[0] !== 1)) fail();
      codes(lc, dc);
    }
    return function (data) {
      if (data[0] !== 0x1f || data[1] !== 0x8b || data[2] !== 8) fail();
      var flg = data[3], p = 10;
      if (flg & 4) p += 2 + (data[p] | (data[p + 1] << 8));
      if (flg & 8) while (data[p++] !== 0) { /* ім'я файлу */ }
      if (flg & 16) while (data[p++] !== 0) { /* коментар */ }
      if (flg & 2) p += 2;
      src = data.subarray(p); pos = 0; buf = 0; cnt = 0; out = [];
      var last;
      do {
        last = bits(1);
        var type = bits(2);
        if (type === 0) stored();
        else if (type === 1) codes(fl, fd);
        else if (type === 2) dynamic();
        else fail();
      } while (!last);
      var res = new Uint8Array(out);
      out = [];
      return res;
    };
  })();

  // ---------- експорт ----------
  // Код: ESP1Z:<base64url(gzip(json))>.<контрольна сума> або ESP1:<base64url(json)>.<сума>
  function exportCode(s) {
    var json = JSON.stringify(buildPayload(s || state));
    var bytes = utf8(json);
    function finish(prefix, b) { var body = b64enc(b); return prefix + body + '.' + checksum(body); }
    if (!canGzip()) return Promise.resolve(finish('ESP1:', bytes));
    return gzip(bytes).then(function (z) { return finish('ESP1Z:', z); }, function () { return finish('ESP1:', bytes); });
  }

  function exportFile(s) {
    return JSON.stringify({
      app: 'espanol-tests', kind: 'progress', v: 1,
      exported: new Date().toISOString(),
      note: 'Резервна копія прогресу «Español · Тести». Відновлення: Налаштування → Бекап прогресу → Імпорт.',
      data: buildPayload(s || state)
    }, null, 1);
  }

  // ---------- імпорт ----------
  function err(code) { var e = new Error(code); e.code = code; return e; }

  function parseBackup(text) {
    return Promise.resolve().then(function () {
      text = String(text || '');
      var compact = text.replace(/\s+/g, '');
      var m = /ESP1(Z?):([A-Za-z0-9_-]+)\.([0-9a-f]{8})/.exec(compact);
      if (m) {
        if (checksum(m[2]) !== m[3]) throw err('checksum');
        var bytes;
        try { bytes = b64dec(m[2]); } catch (e) { throw err('format'); }
        var p = m[1] === 'Z' ? gunzip(bytes) : Promise.resolve(bytes);
        return p.then(function (b) {
          var obj;
          try { obj = JSON.parse(fromUtf8(b)); } catch (e) { throw err('format'); }
          return unpack(obj);
        }, function () { throw err('unzip'); });
      }
      var j = null;
      try { j = JSON.parse(text); } catch (e) { j = null; }
      if (j && j.kind === 'progress' && j.data) return unpack(j.data);
      if (/ESP1/.test(compact)) throw err('checksum');
      throw err('format');
    }).catch(function (e) {
      if (e && e.code) throw e;
      if (e && e.message === 'version') throw err('version');
      throw err('format');
    });
  }

  // Об'єднання нічого не видаляє: для кожної відповіді перемагає новіша, лічильники — максимальні.
  // incAt — коли зроблено копію; дані, старші за скидання прогресу на цьому пристрої, не повертаються.
  function mergeStates(cur, inc, incAt) {
    var out = JSON.parse(JSON.stringify(cur));
    var resetAt = (cur.meta && cur.meta.resetAt) || 0;
    if (resetAt) {
      var fresh = {};
      Object.keys(inc.answers).forEach(function (id) { if (inc.answers[id].t > resetAt) fresh[id] = inc.answers[id]; });
      var lists = !incAt || incAt > resetAt;
      var srs = {}, story = {};
      Object.keys(inc.srs || {}).forEach(function (k) { if (inc.srs[k].t > resetAt) srs[k] = inc.srs[k]; });
      Object.keys(inc.story || {}).forEach(function (k) { if (inc.story[k].t > resetAt) story[k] = inc.story[k]; });
      inc = {
        answers: fresh, createdAt: inc.createdAt,
        favorites: lists ? inc.favorites : [], theoryRead: lists ? inc.theoryRead : [], days: lists ? inc.days : [],
        exams: inc.exams.filter(function (e) { return e.t > resetAt; }),
        srs: srs, story: story, xp: lists ? inc.xp : {},
        lvl: inc.lvl && inc.lvl.t > resetAt ? inc.lvl : null
      };
    }
    // Повторення: для кожного ключа перемагає новіший запис.
    out.srs = out.srs || {};
    Object.keys(inc.srs || {}).forEach(function (k) {
      var a = out.srs[k], b = inc.srs[k];
      if (!a || b.t > a.t) out.srs[k] = b;
    });
    // Рівень: новіша оцінка; історія — об'єднання по днях.
    var la = out.lvl || { theta: null, n: 0, placed: 0, t: 0, hist: [] }, lb = inc.lvl;
    if (lb && lb.theta !== null && lb.theta !== undefined) {
      var hist = {};
      (la.hist || []).forEach(function (h) { hist[h[0]] = h; });
      (lb.hist || []).forEach(function (h) { if (!hist[h[0]] || lb.t > la.t) hist[h[0]] = h; });
      var newer = la.theta === null || lb.t > la.t ? lb : la;
      out.lvl = { theta: newer.theta, n: Math.max(la.n || 0, lb.n || 0), placed: Math.max(la.placed || 0, lb.placed || 0), t: newer.t,
        hist: Object.keys(hist).map(function (k) { return hist[k]; }).sort(function (x, y) { return x[0] - y[0]; }).slice(-120) };
    }
    // Історії: найкращий результат.
    out.story = out.story || {};
    Object.keys(inc.story || {}).forEach(function (k) {
      var a = out.story[k], b = inc.story[k];
      if (!a) out.story[k] = b;
      else out.story[k] = { s: Math.max(a.s, b.s), t: Math.max(a.t, b.t) };
    });
    // XP: за кожен день — більше значення.
    out.xp = out.xp || {};
    Object.keys(inc.xp || {}).forEach(function (d) { out.xp[d] = Math.max(out.xp[d] || 0, inc.xp[d] || 0); });
    Object.keys(inc.answers).forEach(function (id) {
      var a = out.answers[id], b = inc.answers[id];
      if (!a) { out.answers[id] = b; return; }
      var later = b.t > a.t ? b : a;
      out.answers[id] = { c: Math.max(a.c, b.c), w: Math.max(a.w, b.w), last: later.last, t: later.t };
    });
    out.favorites = uniqStr(out.favorites.concat(inc.favorites));
    out.theoryRead = uniqStr(out.theoryRead.concat(inc.theoryRead));
    out.days = uniqStr(out.days.concat(inc.days)).sort();
    var seen = {};
    function key(e) { return Math.round(e.t / 60000) + ':' + e.mistakes + ':' + e.seconds; }
    out.exams.forEach(function (e) { seen[key(e)] = 1; });
    inc.exams.forEach(function (e) { if (!seen[key(e)]) { seen[key(e)] = 1; out.exams.push(e); } });
    out.exams.sort(function (x, y) { return x.t - y.t; });
    out.exams = out.exams.slice(-100);
    out.createdAt = Math.min(cur.createdAt, inc.createdAt || cur.createdAt);
    return out;
  }

  // mode: 'merge' — об'єднати; 'replace' — замінити поточний прогрес.
  function applyImport(parsed, mode) {
    var inc = parsed.state, next;
    if (mode === 'replace') {
      next = sanitize(inc);
      next.meta = state.meta;
      next.meta.welcomed = true;
      if (!parsed.hasSettings) next.settings = state.settings;
      next.position = {};
      next.resume = null;
      next.lastBackupAt = parsed.exportedAt || Date.now();
    } else {
      next = sanitize(mergeStates(state, inc, parsed.exportedAt));
    }
    state = next;
    save();
    return state;
  }

  function markBackup() { if (state) { state.lastBackupAt = Date.now(); save(); } }

  // Відбиток навчального прогресу (без часу експорту й порядку записів): однакові дані — однаковий рядок.
  function fingerprint(s) {
    var p = buildPayload(s || state);
    delete p.x;
    function sortRows(obj) {
      var o = {};
      Object.keys(obj).sort().forEach(function (k) {
        o[k] = obj[k].slice().sort(function (a, b) {
          var x = Array.isArray(a) ? a[0] : a, y = Array.isArray(b) ? b[0] : b;
          return x < y ? -1 : x > y ? 1 : 0;
        });
      });
      return o;
    }
    p.a = sortRows(p.a);
    p.f = sortRows(p.f);
    p.r = p.r.slice().sort();
    var keys = Object.keys(p.s).sort(), set = {};
    keys.forEach(function (k) { set[k] = p.s[k]; });
    p.s = set;
    return JSON.stringify([p.v, p.c, p.a, p.f, p.r, p.d, p.e, p.s, p.k, p.l, p.y, p.g]);
  }

  // Гостьовий прогрес (без перемикання профілю) — лише для читання.
  function peekGuest() {
    try {
      var raw = window.localStorage.getItem(KEY);
      return raw ? sanitize(JSON.parse(raw)) : null;
    } catch (e) { return null; }
  }

  return {
    KEY: KEY,
    useGoogleProfile: function (sub) {
      if (sub !== null && !/^\d{1,100}$/.test(sub)) throw new Error('Invalid Google profile');
      activeKey = sub === null ? KEY : KEY + '-google-' + sub;
      return load();
    },
    profileKey: function () { return activeKey; },
    onSaved: onSaved, fingerprint: fingerprint, peekGuest: peekGuest,
    load: load, save: save, get: get, isPersistent: isPersistent, setErrorHandler: setErrorHandler,
    resetAll: resetAll, exportCode: exportCode, exportFile: exportFile,
    parseBackup: parseBackup, applyImport: applyImport, markBackup: markBackup,
    canGzip: canGzip,
    // для тестів
    _sanitize: sanitize, _gunzipJS: gunzipJS, _buildPayload: buildPayload, _unpack: unpack, _merge: mergeStates
  };
})();
