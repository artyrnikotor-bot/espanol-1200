/* Google Identity Services + Drive app-private backup, with memory-only OAuth. */
var GoogleProgress = (function () {
  'use strict';
  var A = {}, profile = null, token = '', expires = 0, pending = false;
  var message = '', ready = false, loading = false;
  var scope = 'https://www.googleapis.com/auth/drive.appdata';
  var name = 'espanol-tests-backup-v1.json';
  var api = 'https://www.googleapis.com';
  var max = 1024 * 1024;

  function draw() {
    if (Router.cur() && Router.cur().name === 'google') Router.refresh();
  }
  function report(msg) { message = msg; draw(); }

  function script() {
    if (ready || loading || !GOOGLE_CLIENT_ID) return;
    if (window.google && window.google.accounts && window.google.accounts.oauth2) { ready = true; draw(); return; }
    loading = true;
    var el = document.createElement('script');
    function end(ok) {
      loading = false;
      ready = ok && !!(window.google && window.google.accounts && window.google.accounts.oauth2);
      if (!ready) { el.remove(); report('Не вдалося завантажити Google. Спробуйте ще раз у Safari.'); }
      else draw();
    }
    el.src = 'https://accounts.google.com/gsi/client';
    el.async = true;
    var timeout = setTimeout(function () { el.onload = el.onerror = null; end(false); }, 12000);
    el.onload = function () { clearTimeout(timeout); end(true); };
    el.onerror = function () { clearTimeout(timeout); end(false); };
    document.head.appendChild(el);
  }
  function render() {
    var btn = Screens.btn;
    var off = pending ? ' disabled' : '';
    var content = profile ?
      '<p><b>' + U.esc(profile.email) + '</b></p>' +
      '<p>Збережіть копію відповідей у приватному сховищі застосунку на Google Drive. На іншому пристрої увійдіть у той самий акаунт і відновіть копію.</p>' +
      '<div class="stack">' + btn('Зберегти на Google Drive', 'googleSave', 'primary', off) +
      btn('Відновити з Google Drive', 'googleRestore', 'ghost', off) +
      btn('Додати гостьовий прогрес', 'googleGuest', 'ghost', off) +
      btn('Вийти з акаунта', 'googleOut', 'ghost', off) + '</div>' :
      '<p>Навчатися можна без реєстрації. Увійдіть, щоб мати окремий профіль і резервну копію прогресу на Диску.</p>' +
      (GOOGLE_CLIENT_ID ? btn('Увійти через Google', 'googleIn', 'primary', ready ? off : ' disabled') :
        '<p>Вхід через Google ще не налаштовано. Гостьовий режим працює.</p>') +
      (GOOGLE_CLIENT_ID && !ready && !loading && message ? btn('Завантажити вхід ще раз', 'googleRetry', 'ghost') : '');
    return Screens.top({title: 'Хмарний прогрес'}) + '<main class="wrap"><div class="card">' + content +
      '<p class="muted" role="status">' + U.esc(message) + '</p></div></main>';
  }

  function auth() {
    return new Promise(function (resolve, reject) {
      var oauth = window.google.accounts.oauth2;
      var client = oauth.initTokenClient({
        client_id: GOOGLE_CLIENT_ID, scope: 'openid email ' + scope, include_granted_scopes: false,
        callback: function (r) {
          if (!r.access_token || r.error || String(r.scope || '').split(' ').indexOf(scope) < 0 ||
              !Number.isFinite(Number(r.expires_in)) || Number(r.expires_in) <= 0) {
            reject(Error('Google не надав доступ до прогресу. Спробуйте ще раз.'));
            return;
          }
          resolve(r);
        },
        error_callback: function () { reject(Error('Вікно Google закрилося або його заблокував браузер. Спробуйте у Safari.')); }
      });
      // Call from the original click, before any asynchronous work.
      client.requestAccessToken({prompt: 'select_account'});
    });
  }

  async function req(path, opts) {
    var headers = {Authorization: 'Bearer ' + token};
    if (opts && opts.type) headers['Content-Type'] = opts.type;
    var res = await fetch(api + path, {headers: headers, method: opts && opts.method || 'GET',
      body: opts && opts.body, credentials: 'omit', cache: 'no-store', redirect: 'error',
      signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined});
    if (res.status === 401) { clearSession(); throw Error('Доступ до Google закінчився. Увійдіть ще раз.'); }
    if (!res.ok) throw Error('Google не виконав запит (' + res.status + '). Локальний прогрес не змінено.');
    return res;
  }
  function change(sub) {
    QuizView.clear();
    Store.useGoogleProfile(sub);
    App.applyPrefs();
    App.newTopics = [];
  }
  function clearSession() {
    token = ''; expires = 0;
    if (profile) { profile = null; change(null); }
  }
  function validSession() {
    if (profile && token && Date.now() < expires) return true;
    clearSession();
    report('Доступ до Google закінчився. Увійдіть ще раз.');
    return false;
  }
  async function work(fn) {
    if (pending) return;
    pending = true;
    report('Зачекайте…');
    try { message = await fn(); }
    catch (e) { message = e instanceof TypeError ? 'Немає зв’язку з Google. Перевірте інтернет.' :
      (e && e.name === 'TimeoutError' ? 'Google не відповів вчасно. Спробуйте ще раз.' : e.message); }
    finally { pending = false; draw(); }
  }
  async function files() {
    var q = new URLSearchParams({spaces: 'appDataFolder', q: "name = '" + name + "' and trashed = false",
      fields: 'files(id,modifiedTime),nextPageToken', orderBy: 'modifiedTime desc', pageSize: '10'});
    var res = await req('/drive/v3/files?' + q);
    var list = (await res.json()).files;
    return Array.isArray(list) ? list.filter(function (f) { return /^[\w-]{1,250}$/.test(f.id || ''); }) : [];
  }
  function confirmRestore() {
    return UI.confirm('Додати прогрес із Диска?', 'Відповіді будуть об’єднані з поточними. Поточний прогрес не видалиться.',
      'Об’єднати', 'Скасувати', false);
  }
  A.googleRetry = function () { message = ''; script(); };
  A.googleIn = function () {
    if (!ready || pending) return;
    var login = auth();
    return work(async function () {
      try {
        var grant = await login;
        token = grant.access_token; expires = Date.now() + Number(grant.expires_in) * 1000;
        var u = await (await req('/oauth2/v3/userinfo')).json();
        if (!/^\d{1,100}$/.test(u.sub || '') || typeof u.email !== 'string' || u.email_verified !== true) {
          throw Error('Google не підтвердив акаунт.');
        }
        change(u.sub);
        profile = {sub: u.sub, email: u.email};
        return 'Ви увійшли. Прогрес цього профілю зберігається на пристрої.';
      } catch (e) { clearSession(); throw e; }
    });
  };
  A.googleOut = function () { clearSession(); report('Ви вийшли. Локальний прогрес акаунта збережено.'); };
  A.googleGuest = function () {
    if (!validSession() || pending) return;
    return work(async function () {
      var raw = window.localStorage.getItem(Store.KEY);
      if (!raw) return 'На цьому пристрої ще немає гостьового прогресу.';
      if (!await UI.confirm('Додати гостьовий прогрес?', 'Поточні відповіді акаунта не видаляться.',
        'Додати', 'Скасувати', false)) return 'Скасовано.';
      Store.applyImport({state: Store._sanitize(JSON.parse(raw))}, 'merge');
      return 'Гостьовий прогрес додано.';
    });
  };
  A.googleSave = function () {
    if (!validSession()) return;
    return work(async function () {
      var list = await files();
      var body = Store.exportFile();
      if (new Blob([body]).size > max) throw Error('Копія завелика. Спробуйте зберегти її файлом.');
      if (list.length) {
        if (!await UI.confirm('Оновити копію на Google Drive?', 'Поточна копія на Диску буде замінена прогресом цього профілю. Якщо ви навчалися на іншому пристрої, спочатку відновіть копію.',
          'Зберегти', 'Скасувати', false)) return 'Скасовано.';
        await req('/upload/drive/v3/files/' + encodeURIComponent(list[0].id) + '?uploadType=media',
          {method: 'PATCH', type: 'application/json', body: body});
      } else {
        var boundary = 'espanol_' + crypto.randomUUID();
        var meta = JSON.stringify({name: name, mimeType: 'application/json', parents: ['appDataFolder']});
        var part = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n';
        await req('/upload/drive/v3/files?uploadType=multipart', {method: 'POST',
          type: 'multipart/related; boundary=' + boundary, body: part + meta + '\r\n' + part + body + '\r\n--' + boundary + '--\r\n'});
      }
      Store.markBackup();
      return 'Прогрес збережено на Google Drive.';
    });
  };
  A.googleRestore = function () {
    if (!validSession()) return;
    return work(async function () {
      var list = await files();
      if (!list.length) return 'На Google Drive ще немає копії.';
      var res = await req('/drive/v3/files/' + encodeURIComponent(list[0].id) + '?alt=media');
      if (Number(res.headers.get('Content-Length')) > max) throw Error('Копія завелика.');
      var raw = await res.text();
      if (new Blob([raw]).size > max) throw Error('Копія завелика.');
      var format;
      try { format = JSON.parse(raw); } catch (e) { throw Error('Не вдалося прочитати копію.'); }
      if (!format || format.app !== 'espanol-tests' || format.kind !== 'progress' || format.v !== 1) {
        throw Error('Це не копія прогресу Español · Тести.');
      }
      var data = await Store.parseBackup(raw);
      if (!await confirmRestore()) return 'Скасовано.';
      Store.applyImport(data, 'merge');
      return 'Прогрес із Google Drive додано.';
    });
  };
  function register() {
    Router.reg('google', {render: render, after: function () { if (!message) script(); }});
  }
  return {actions: A, register: register};
})();
