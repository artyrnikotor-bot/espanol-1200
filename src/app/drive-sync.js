/* Автоматична резервна копія Google-профілю в прихованій папці застосунку на Google Drive.
   Кожна відповідь спершу записується на пристрій (Store.save), а копія на Диску оновлюється
   з невеликою затримкою. Перед кожним записом копію з Диска завантажуємо й об'єднуємо з локальною,
   тож старіша копія ніколи не затирає новіший прогрес. */
var DriveSync = (function () {
  'use strict';
  var NAME = 'espanol-tests-backup-v1.json';
  var API = 'https://www.googleapis.com';
  var MAX = 1024 * 1024;
  var DEBOUNCE = 4000;

  var cfg = { getToken: function () { return ''; }, onAuthLost: function () {}, onChange: function () {} };
  var enabled = false;          // активний Google-профіль із дозволом на Drive
  var status = 'off';           // off | idle | syncing | ok | offline | auth | nodrive | error
  var detail = '';
  var timer = null, retryTimer = null, running = null, again = false, failures = 0;

  function metaKey() { return Store.profileKey() + '-drive'; }
  function readMeta() {
    try {
      var m = JSON.parse(window.localStorage.getItem(metaKey()) || 'null');
      if (m && typeof m === 'object') {
        return {
          fileId: /^[\w-]{1,250}$/.test(m.fileId || '') ? m.fileId : '',
          version: typeof m.version === 'string' ? m.version : '',
          fp: typeof m.fp === 'string' ? m.fp : '',
          at: typeof m.at === 'number' && isFinite(m.at) ? m.at : 0
        };
      }
    } catch (e) { /* ignore */ }
    return { fileId: '', version: '', fp: '', at: 0 };
  }
  function writeMeta(m) {
    try { window.localStorage.setItem(metaKey(), JSON.stringify(m)); } catch (e) { /* ignore */ }
  }

  function set(st, msg) {
    status = st; detail = msg || '';
    try { cfg.onChange(); } catch (e) { /* ignore */ }
  }

  // Чи є на пристрої зміни, яких ще немає в копії на Диску.
  function pending() {
    var m = readMeta();
    return !m.fp || m.fp !== Store.fingerprint();
  }

  function online() { return !('onLine' in navigator) || navigator.onLine !== false; }

  function fail(kind, msg) { var e = new Error(msg || kind); e.kind = kind; return e; }

  function timeoutSignal(ms) {
    if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) return AbortSignal.timeout(ms);
    if (typeof AbortController === 'undefined') return undefined;
    var c = new AbortController();
    setTimeout(function () { try { c.abort(); } catch (e) { /* ignore */ } }, ms);
    return c.signal;
  }

  async function req(path, opts) {
    opts = opts || {};
    var token = cfg.getToken();
    if (!token) throw fail('auth');
    var headers = { Authorization: 'Bearer ' + token };
    if (opts.type) headers['Content-Type'] = opts.type;
    var res;
    try {
      res = await fetch(API + path, {
        headers: headers, method: opts.method || 'GET', body: opts.body,
        credentials: 'omit', cache: 'no-store', redirect: 'error', signal: timeoutSignal(20000)
      });
    } catch (e) {
      if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) throw fail('timeout');
      throw fail('offline');
    }
    if (res.status === 401) throw fail('auth');
    if (opts.allow404 && res.status === 404) return null;
    if (res.status === 403) {
      var reason = '';
      try { var j = await res.json(); reason = JSON.stringify(j && j.error || ''); } catch (e) { /* ignore */ }
      if (/insufficient(Permissions|Scopes)|ACCESS_TOKEN_SCOPE_INSUFFICIENT|PERMISSION_DENIED/i.test(reason)) throw fail('nodrive');
      throw fail('http', 'Google відхилив запит (403).');
    }
    if (!res.ok) throw fail('http', 'Google не виконав запит (' + res.status + ').');
    return res;
  }

  function validId(f) { return f && /^[\w-]{1,250}$/.test(f.id || ''); }

  async function list() {
    var q = new URLSearchParams({
      spaces: 'appDataFolder', q: "name = '" + NAME + "' and trashed = false",
      fields: 'files(id,version,modifiedTime)', orderBy: 'modifiedTime desc', pageSize: '10'
    });
    var files = (await (await req('/drive/v3/files?' + q)).json()).files;
    return Array.isArray(files) ? files.filter(validId) : [];
  }

  async function info(id) {
    var res = await req('/drive/v3/files/' + encodeURIComponent(id) + '?fields=id,version,trashed', { allow404: true });
    if (!res) return null;
    var f = await res.json();
    return validId(f) && !f.trashed ? f : null;
  }

  async function download(id) {
    var res = await req('/drive/v3/files/' + encodeURIComponent(id) + '?alt=media');
    if (Number(res.headers.get('Content-Length')) > MAX) throw fail('format', 'Копія на Google Drive завелика.');
    var raw = await res.text();
    if (new Blob([raw]).size > MAX) throw fail('format', 'Копія на Google Drive завелика.');
    var j;
    try { j = JSON.parse(raw); } catch (e) { throw fail('format', 'Не вдалося прочитати копію на Google Drive.'); }
    if (!j || j.app !== 'espanol-tests' || j.kind !== 'progress' || j.v !== 1) {
      throw fail('format', 'На Google Drive лежить файл, який не є копією Español · Тести.');
    }
    try { return await Store.parseBackup(raw); }
    catch (e) { throw fail('format', 'Не вдалося прочитати копію на Google Drive.'); }
  }

  async function upload(fileId) {
    var fp = Store.fingerprint();
    var body = Store.exportFile();
    if (new Blob([body]).size > MAX) throw fail('format', 'Прогрес завеликий для копії на Диску. Збережіть його файлом.');
    var res;
    if (fileId) {
      res = await req('/upload/drive/v3/files/' + encodeURIComponent(fileId) + '?uploadType=media&fields=id,version',
        { method: 'PATCH', type: 'application/json', body: body });
    } else {
      var boundary = 'espanol_' + Date.now().toString(36) + Math.random().toString(36).slice(2);
      var meta = JSON.stringify({ name: NAME, mimeType: 'application/json', parents: ['appDataFolder'] });
      var part = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n';
      res = await req('/upload/drive/v3/files?uploadType=multipart&fields=id,version', {
        method: 'POST', type: 'multipart/related; boundary=' + boundary,
        body: part + meta + '\r\n' + part + body + '\r\n--' + boundary + '--\r\n'
      });
    }
    var f = await res.json();
    if (!validId(f)) throw fail('http', 'Google не підтвердив збереження копії.');
    return { fileId: f.id, version: String(f.version || ''), fp: fp };
  }

  // Один прохід: завантажити новішу копію → об'єднати → записати, якщо на пристрої є щось нове.
  async function pass(key) {
    function alive() { if (Store.profileKey() !== key) throw fail('switched'); }
    for (var attempt = 0; attempt < 3; attempt++) {
      var m = readMeta();
      var file = m.fileId ? await info(m.fileId) : null;
      alive();
      var extra = [];
      if (!file) {
        var found = await list();
        alive();
        file = found[0] || null;
        extra = found.slice(1);   // дублікати (два пристрої створили копію одночасно) — теж об'єднуємо
      }
      var version = file ? String(file.version || '') : '';
      var remoteFp = file ? m.fp : '';
      if (file && (version !== m.version || m.fileId !== file.id)) {
        var docs = [file].concat(extra);
        var parsed = [];
        for (var i = 0; i < docs.length; i++) { parsed.push(await download(docs[i].id)); alive(); }
        parsed.forEach(function (p) { Store.applyImport(p, 'merge'); });
        remoteFp = extra.length ? '' : Store.fingerprint(parsed[0].state);
      }
      var localFp = Store.fingerprint();
      if (file && localFp === remoteFp) {
        writeMeta({ fileId: file.id, version: version, fp: localFp, at: Date.now() });
        return;
      }
      if (file) {
        // Хтось оновив копію, поки ми об'єднували? Тоді починаємо спочатку, щоб нічого не затерти.
        var now = await info(file.id);
        alive();
        if (now && String(now.version || '') !== version) continue;
      }
      var up = await upload(file ? file.id : '');
      alive();
      writeMeta({ fileId: up.fileId, version: up.version, fp: up.fp, at: Date.now() });
      return;
    }
    throw fail('http', 'Копію одночасно змінює інший пристрій. Спробуємо ще раз трохи пізніше.');
  }

  function explain(e) {
    switch (e && e.kind) {
      case 'offline': return ['offline', ''];
      case 'timeout': return ['offline', 'Google не відповів вчасно.'];
      case 'auth': return ['auth', ''];
      case 'nodrive': return ['nodrive', ''];
      case 'format': case 'http': return ['error', e.message];
      default: return ['error', 'Не вдалося оновити копію на Google Drive.'];
    }
  }

  function retryLater() {
    clearTimeout(retryTimer);
    var wait = Math.min(15 * 60e3, 30e3 * Math.pow(2, Math.min(failures, 5)));
    retryTimer = setTimeout(function () { sync('retry'); }, wait);
  }

  // Запустити синхронізацію зараз. Повертає Promise, що не відхиляється.
  function sync() {
    clearTimeout(timer); timer = null;
    if (!enabled) return Promise.resolve(status);
    if (running) { again = true; return running; }
    if (!online()) { set('offline'); return Promise.resolve(status); }
    if (!cfg.getToken()) { set('auth'); return Promise.resolve(status); }
    var key = Store.profileKey();
    set('syncing');
    running = pass(key).then(function () {
      failures = 0;
      clearTimeout(retryTimer);
      set('ok');
    }, function (e) {
      if (e && e.kind === 'switched') return;
      var x = explain(e);
      if (x[0] === 'auth') { try { cfg.onAuthLost(); } catch (err) { /* ignore */ } }
      failures++;
      set(x[0], x[1]);
      if (x[0] === 'error' || (x[0] === 'offline' && online())) retryLater();
    }).then(function () {
      running = null;
      if (again && enabled) { again = false; if (pending()) schedule(DEBOUNCE); }
      return status;
    });
    return running;
  }

  function schedule(ms) {
    if (!enabled) return;
    clearTimeout(timer);
    timer = setTimeout(sync, ms == null ? DEBOUNCE : ms);
  }

  function init(c) {
    for (var k in c) cfg[k] = c[k];
    Store.onSaved(function () {
      if (!enabled) return;
      if (running) { again = true; return; }
      if (status === 'auth' || status === 'nodrive') { try { cfg.onChange(); } catch (e) { /* ignore */ } return; }
      if (pending()) schedule(DEBOUNCE);
    });
    window.addEventListener('online', function () { if (enabled) schedule(500); });
    window.addEventListener('offline', function () { if (enabled && !running) set('offline'); });
    document.addEventListener('visibilitychange', function () {
      if (!enabled) return;
      if (document.visibilityState === 'hidden') { if (pending() && cfg.getToken()) sync(); }
      else schedule(800);
    });
    window.addEventListener('pagehide', function () { if (enabled && pending() && cfg.getToken()) sync(); });
  }

  // drive: false — Google-профіль без дозволу на Drive.
  function enable(on, drive) {
    enabled = !!on && drive !== false;
    clearTimeout(timer); clearTimeout(retryTimer);
    failures = 0;
    if (!on) set('off');
    else if (drive === false) set('nodrive');
    else set(cfg.getToken() ? 'idle' : 'auth');
  }

  function lastAt() { return readMeta().at; }

  return {
    init: init, enable: enable, sync: sync, schedule: schedule, pending: pending,
    status: function () { return status; }, detail: function () { return detail; },
    lastAt: lastAt, isEnabled: function () { return enabled; },
    NAME: NAME
  };
})();
