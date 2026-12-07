/* Вхід через Google (Google Identity Services, лише публічний Client ID — без секрету) і Google-профіль.
   - Вхід обов'язковий: без нього вправи не відкриваються (екран входу — корінь застосунку).
     Збірка без Client ID (локальна розробка) працює без входу.
   - Профіль запам'ятовується на пристрої, тож після перезавантаження чи оновлення сайту він не зникає.
   - Гостьовий прогрес (зі старих версій без входу) ніколи не видаляється; після входу пропонуємо перенести
     його до профілю — лише за згодою.
   - Токен доступу (лише drive.appdata, ~1 година) живе в пам'яті й у sessionStorage цієї вкладки.
     Коли він закінчується, вправи працюють далі, а копія на Google Drive чекає на «Продовжити копіювання». */
var GoogleProgress = (function () {
  'use strict';
  var A = {};
  var ACCOUNT_KEY = 'espanol-tests-account-v1';
  var TOKEN_KEY = 'espanol-tests-google-token';
  var DRIVE = 'https://www.googleapis.com/auth/drive.appdata';
  var SCOPES = 'openid email ' + DRIVE;
  var GIS_URL = 'https://accounts.google.com/gsi/client';

  var account = { choice: '', sub: '', email: '', drive: true, offered: {}, hideNoDrive: false };
  var token = '', expires = 0;
  var gis = { ready: false, loading: false, slow: false, failed: false, client: null };
  var auth = null;            // { resolve, reject } поточного запиту доступу
  var busy = false;
  var message = '';

  function enabled() { return typeof GOOGLE_CLIENT_ID === 'string' && !!GOOGLE_CLIENT_ID; }
  function signedIn() { return account.choice === 'google' && !!account.sub; }
  function hasToken() { return !!token && Date.now() < expires - 60e3; }
  function standalone() {
    try { return navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; }
  }

  // ---------- збережений вибір: гість чи Google-профіль ----------
  function readAccount() {
    try {
      var a = JSON.parse(window.localStorage.getItem(ACCOUNT_KEY) || 'null');
      if (!a || typeof a !== 'object') return;
      var sub = /^\d{1,100}$/.test(a.sub || '') ? a.sub : '';
      account.choice = a.choice === 'google' && sub ? 'google' : a.choice === 'guest' ? 'guest' : '';
      account.sub = sub;
      account.email = typeof a.email === 'string' ? a.email.slice(0, 320) : '';
      account.drive = a.drive !== false;
      account.hideNoDrive = !!a.hideNoDrive;
      account.offered = {};
      if (a.offered && typeof a.offered === 'object') {
        for (var k in a.offered) if (/^\d{1,100}$/.test(k)) account.offered[k] = true;
      }
    } catch (e) { /* ignore */ }
  }
  function writeAccount() {
    try { window.localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account)); } catch (e) { /* ignore */ }
  }

  function saveToken() {
    try {
      if (token && signedIn()) window.sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ sub: account.sub, token: token, exp: expires }));
      else window.sessionStorage.removeItem(TOKEN_KEY);
    } catch (e) { /* ignore */ }
  }
  function restoreToken() {
    try {
      var t = JSON.parse(window.sessionStorage.getItem(TOKEN_KEY) || 'null');
      if (t && t.sub === account.sub && typeof t.token === 'string' && t.token.length < 4096 && typeof t.exp === 'number' && t.exp > Date.now() + 60e3) {
        token = t.token; expires = t.exp;
      }
    } catch (e) { /* ignore */ }
  }
  function dropToken() { token = ''; expires = 0; saveToken(); }

  // Викликається з App.boot до першого малювання: відкриває збережений профіль.
  function boot() {
    readAccount();
    if (!enabled() && account.choice === 'google') {
      // Збірка без Client ID: профіль лишається на пристрої, але працюємо як гість.
      return Store.load();
    }
    if (signedIn()) {
      restoreToken();
      return Store.useGoogleProfile(account.sub);
    }
    return Store.load();
  }

  var homeSig = '';
  function draw() {
    var c = Router.cur();
    if (!c) return;
    if (c.name === 'google' || c.name === 'signin') { Router.refresh(); return; }
    if (c.name === 'home') {
      // Головний екран перемальовуємо лише тоді, коли змінюється банер про копію.
      var sig = JSON.stringify(bannerInfo() || '');
      if (sig !== homeSig) { homeSig = sig; Router.refresh(); }
    }
  }
  function report(msg) { message = msg || ''; draw(); }

  // ---------- завантаження Google Identity Services ----------
  function hasGis() { return !!(window.google && window.google.accounts && window.google.accounts.oauth2); }

  function onGisReady() {
    if (gis.client) return;
    try {
      gis.client = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID, scope: SCOPES, include_granted_scopes: true,
        callback: function (r) { var a = auth; auth = null; if (a) a.resolve(r); },
        error_callback: function (err) { var a = auth; auth = null; if (a) a.reject(err || {}); }
      });
      gis.ready = true; gis.failed = false; gis.slow = false; gis.loading = false;
    } catch (e) {
      gis.failed = true; gis.loading = false;
    }
    draw();
  }

  // Завантажуємо одразу під час запуску, щоб кнопка була готова, коли людина до неї дійде.
  // Пізнє завантаження (повільний мобільний інтернет) не відкидаємо — кнопка просто оживає.
  function loadGis(force) {
    if (!enabled() || gis.ready) return;
    if (hasGis()) { onGisReady(); return; }
    if ((gis.loading || gis.failed) && !force) return;   // після збою — лише за кнопкою «Спробувати ще раз» або коли з'явиться інтернет
    var old = document.getElementById('gis-script');
    if (old) old.remove();
    gis.loading = true; gis.failed = false; gis.slow = false;
    var el = document.createElement('script');
    el.id = 'gis-script';
    el.src = GIS_URL;
    el.async = true;
    el.onload = function () {
      if (hasGis()) onGisReady();
      else { gis.loading = false; gis.failed = true; draw(); }
    };
    el.onerror = function () {
      if (document.getElementById('gis-script') !== el) return;
      gis.loading = false; gis.failed = true; draw();
    };
    setTimeout(function () { if (gis.loading && !gis.ready) { gis.slow = true; draw(); } }, 8000);
    setTimeout(function () { if (gis.loading && !gis.ready) { gis.loading = false; gis.failed = true; draw(); } }, 30000);
    document.head.appendChild(el);
    draw();
  }

  // ---------- запит доступу: лише синхронно з натискання (інакше Safari блокує вікно) ----------
  function askAccess(first) {
    return new Promise(function (resolve, reject) {
      if (!gis.client) { reject({ type: 'not_ready' }); return; }
      if (auth) auth.reject({ type: 'replaced' });
      auth = { resolve: resolve, reject: reject };
      var o = { prompt: first ? 'select_account' : '' };
      if (!first && account.email) o.login_hint = account.email;
      try { gis.client.requestAccessToken(o); }
      catch (e) { auth = null; reject({ type: 'popup_failed_to_open' }); }
    });
  }

  function authError(err) {
    var t = err && err.type;
    if (t === 'popup_failed_to_open') return 'Safari не відкрив вікно Google. Дозвольте спливні вікна (Параметри → Safari → вимкніть «Блокувати спливні вікна») і натисніть кнопку ще раз.';
    if (t === 'popup_closed') return 'Вікно Google закрито до завершення входу. Натисніть кнопку ще раз.';
    if (t === 'not_ready') return 'Вхід Google ще завантажується. Зачекайте кілька секунд.';
    if (t === 'replaced') return '';
    if (err && err.message) return err.message;
    return 'Google не дав доступ. Спробуйте ще раз.';
  }

  function checkGrant(r) {
    if (!r || r.error || !r.access_token) throw Error(r && r.error === 'access_denied' ? 'Вхід скасовано.' : 'Google не дав доступ. Спробуйте ще раз.');
    var sec = Number(r.expires_in);
    if (!isFinite(sec) || sec <= 0) throw Error('Google повернув недійсний доступ. Спробуйте ще раз.');
    var drive = false;
    try { drive = window.google.accounts.oauth2.hasGrantedAllScopes(r, DRIVE); }
    catch (e) { drive = String(r.scope || '').split(' ').indexOf(DRIVE) >= 0; }
    return { token: r.access_token, expires: Date.now() + sec * 1000, drive: drive };
  }

  async function whoAmI(t) {
    var res;
    try {
      res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: 'Bearer ' + t }, credentials: 'omit', cache: 'no-store', redirect: 'error'
      });
    } catch (e) { throw Error('Немає зв’язку з Google. Перевірте інтернет і спробуйте ще раз.'); }
    if (!res.ok) throw Error('Google не підтвердив акаунт (' + res.status + '). Спробуйте ще раз.');
    var u = await res.json();
    if (!u || !/^\d{1,100}$/.test(u.sub || '')) throw Error('Google не підтвердив акаунт.');
    if (u.email && u.email_verified === false) throw Error('Адресу цього Google-акаунта не підтверджено.');
    return { sub: u.sub, email: typeof u.email === 'string' ? u.email : '' };
  }

  function switchProfile(sub) {
    QuizView.clear();
    // Після виходу закриваємо профіль: на пристрої відкривається гостьове сховище, а не дані акаунта.
    Store.useGoogleProfile(sub || null);
    App.applyPrefs();
    App.newTopics = [];
    var s = Store.get();
    if (!s.meta.welcomed || !s.meta.knownTopics) {
      s.meta.welcomed = true;
      s.meta.knownTopics = Engine.topics.map(function (t) { return t.id; });
      Store.save();
    }
  }

  function guestAnswers() {
    var g = Store.peekGuest();
    return g ? Object.keys(g.answers).length : 0;
  }

  // Перенести гостьовий прогрес до профілю (копіюванням; гостьовий лишається на місці).
  function mergeGuest() {
    var g = Store.peekGuest();
    if (!g) return false;
    Store.applyImport({ state: g, exportedAt: g.updatedAt }, 'merge');
    return true;
  }

  async function offerGuest() {
    var n = guestAnswers();
    if (!n || account.offered[account.sub]) return '';
    account.offered[account.sub] = true;
    writeAccount();
    var yes = await UI.confirm('Перенести гостьовий прогрес?',
      'На цьому пристрої є ' + n + ' ' + U.plural(n, 'відповідь', 'відповіді', 'відповідей') + ' без входу. ' +
      'Додати цей прогрес до Google-профілю' + (account.email ? ' ' + account.email : '') + '? Гостьовий прогрес не видалиться, а відповіді профілю не зміняться — лише доповняться.',
      'Перенести', 'Не переносити', false);
    if (!yes) return 'Гостьовий прогрес залишився окремо. Перенести його можна пізніше в Налаштуваннях.';
    mergeGuest();
    return 'Гостьовий прогрес додано до профілю.';
  }

  function syncState() {
    DriveSync.enable(signedIn() && enabled(), account.drive);
  }

  // ---------- дії ----------
  // Перший вхід (з екрана входу або з налаштувань).
  A.googleIn = function () {
    if (busy) return;
    if (!gis.ready) { loadGis(gis.failed); report(authError({ type: 'not_ready' })); return; }
    var req = askAccess(true);   // синхронно в обробнику натискання
    // Кнопку не блокуємо: якщо вікно Google не з'явилося, можна натиснути ще раз.
    report('Відкривається вікно Google… Якщо воно не з’явилося, натисніть кнопку ще раз.');
    return (async function () {
      var g;
      try { g = checkGrant(await req); }
      catch (e) { var m = authError(e); if (m) report(m); return; }
      busy = true;
      report('Перевіряємо акаунт…');
      try {
        var u = await whoAmI(g.token);
        var prevSub = signedIn() ? account.sub : '';
        account.choice = 'google'; account.sub = u.sub; account.email = u.email; account.drive = g.drive;
        token = g.token; expires = g.expires;
        writeAccount(); saveToken();
        if (prevSub !== u.sub) switchProfile(u.sub);
        syncState();
        report('Ви увійшли як ' + (u.email || 'Google-користувач') + '.');
        var note = await offerGuest();
        if (g.drive) {
          report((note ? note + ' ' : '') + 'Перевіряємо копію на Google Drive…');
          // Відновлення з іншого пристрою: копія з Диска об'єднується з локальною (чекаємо не довше 8 с).
          await Promise.race([DriveSync.sync(), new Promise(function (r) { setTimeout(r, 8000); })]);
          message = (note ? note + ' ' : '') + syncSentence();
        } else {
          message = (note ? note + ' ' : '') + 'Доступ до Google Drive не надано: відповіді зберігаються лише на цьому пристрої.';
        }
        busy = false;
        afterSignIn();
      } catch (e) {
        message = authError(e);
      } finally {
        busy = false;
        draw();
      }
    })();
  };

  // Поновити доступ, коли він закінчився (той самий акаунт, без вибору акаунта).
  A.googleReauth = function () {
    if (busy || !signedIn()) return;
    if (!gis.ready) { loadGis(gis.failed); report(authError({ type: 'not_ready' })); return; }
    var req = askAccess(false);
    report('Відкривається вікно Google… Якщо воно не з’явилося, натисніть кнопку ще раз.');
    return (async function () {
      var g;
      try { g = checkGrant(await req); }
      catch (e) { var m = authError(e); if (m) report(m); return; }
      busy = true;
      report('Перевіряємо акаунт…');
      try {
        var u = await whoAmI(g.token);
        if (u.sub !== account.sub) {
          throw Error('Вибрано інший Google-акаунт. Увійдіть як ' + (account.email || 'попередній користувач') + ' або вийдіть і увійдіть заново.');
        }
        token = g.token; expires = g.expires; account.drive = g.drive;
        writeAccount(); saveToken();
        syncState();
        if (g.drive) { report('Оновлюємо копію на Google Drive…'); await DriveSync.sync(); message = syncSentence(); }
        else message = 'Доступ до Google Drive не надано. У вікні Google позначте доступ до Drive, щоб увімкнути копію.';
      } catch (e) {
        message = authError(e);
      } finally {
        busy = false;
        draw();
      }
    })();
  };

  // Синхронізувати зараз (за потреби спершу поновити доступ — теж синхронно з натискання).
  A.googleSync = function () {
    if (!signedIn() || busy) return;
    if (!hasToken() || !account.drive) return A.googleReauth();
    busy = true;
    report('Оновлюємо копію на Google Drive…');
    return DriveSync.sync().then(function () { busy = false; report(syncSentence()); });
  };

  A.googleOut = function () {
    if (busy) return;
    return UI.confirm('Вийти з Google-профілю?',
      'Відповіді профілю залишаться на цьому пристрої' + (DriveSync.pending() && account.drive ? ', але останні зміни ще не скопійовані на Google Drive' : ' і на Google Drive') +
      '. Щоб продовжити заняття, знову увійдіть через Google.', 'Вийти', 'Скасувати', true).then(function (yes) {
      if (!yes) return;
      dropToken();
      account.choice = '';
      writeAccount();
      switchProfile(null);
      syncState();
      message = 'Ви вийшли. Відповіді профілю збережено на пристрої — увійдіть знову, щоб продовжити з ними.';
      Router.start('signin', {}, 'fade');
    });
  };

  A.googleGuest = function () {
    if (!signedIn() || busy) return;
    var n = guestAnswers();
    if (!n) { report('На цьому пристрої немає гостьового прогресу.'); return; }
    return UI.confirm('Перенести гостьовий прогрес?',
      n + ' ' + U.plural(n, 'відповідь', 'відповіді', 'відповідей') + ' без входу буде додано до профілю. Гостьовий прогрес не видалиться.',
      'Перенести', 'Скасувати', false).then(function (yes) {
      if (!yes) return;
      mergeGuest();
      report('Гостьовий прогрес додано до профілю.');
    });
  };

  A.googleRetry = function () { message = ''; loadGis(true); };
  A.googleHideNoDrive = function () { account.hideNoDrive = true; writeAccount(); draw(); };

  // ---------- обов'язковий вхід ----------
  function required() { return enabled() && !signedIn(); }

  // Новий профіль (немає ні рівня, ні відповідей) — спершу «звідки починаємо», інакше — головний екран.
  function firstScreen() {
    var s = Store.get();
    var fresh = !Learn.known(s) && !Object.keys(s.answers).length && !Object.keys(s.srs).length;
    return fresh ? 'onboard' : 'home';
  }

  function afterSignIn() {
    var c = Router.cur();
    if (c && c.name !== 'signin') { draw(); return; }
    var note = message;
    message = '';
    Router.start(firstScreen(), {}, 'fade');
    setTimeout(function () { UI.hud('Ви увійшли', 'check', 1100); }, 350);
    if (note) setTimeout(function () { UI.toast(note, 4500); }, 1600);
  }

  function gate(fn) {
    if (!required()) { fn(); return; }
    loadGis();
    Router.start('signin', {}, 'fade');
  }

  var GLOGO = '<svg class="g-logo" width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>' +
    '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>' +
    '<path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.87.92 7.54 2.56 10.78l7.97-6.19z"/>' +
    '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

  // Кнопка входу видима завжди: поки бібліотека Google вантажиться — з поясненням, а не порожнє місце.
  function signInButton() {
    var label = 'Увійти через Google', off = '';
    if (busy) { off = ' disabled'; }
    else if (!gis.ready) { off = ' disabled'; label = gis.failed ? 'Вхід Google недоступний' : 'Завантажуємо вхід Google…'; }
    var out = '<button type="button" class="btn btn-google" data-act="googleIn" id="google-signin"' + off + '>' + GLOGO + '<span>' + label + '</span></button>';
    if (!gis.ready && gis.slow && !gis.failed) out += '<p class="muted small center">Google відповідає повільно. Зачекайте або перевірте інтернет.</p>';
    if (!gis.ready && gis.failed) {
      out += '<p class="note-bad" role="alert">' + (offline() ? 'Немає інтернету. Для входу потрібне з’єднання — щойно воно з’явиться, кнопка запрацює.' :
        'Не вдалося завантажити вхід Google. Перевірте інтернет. Якщо в Safari увімкнено блокувальник вмісту або «Приватне перенаправлення», вимкніть їх для цього сайту.') + '</p>' +
        '<div class="top-gap">' + Screens.btn('Спробувати ще раз', 'googleRetry', 'ghost') + '</div>';
    }
    return out;
  }
  function offline() { return navigator.onLine === false; }

  function standaloneNote() {
    return standalone() ? '<p class="muted small center">Ви відкрили сайт з іконки на головному екрані. Якщо вікно Google не відкривається або не повертає вас назад, відкрийте сайт у Safari й увійдіть там.</p>' : '';
  }

  function li(ic, color, text) { return '<li>' + Screens.icon(ic, color) + '<span>' + text + '</span></li>'; }

  function renderSignin() {
    var guest = guestAnswers();
    return '<div class="signin-bg" aria-hidden="true"></div><div class="signin">' +
      '<div class="signin-top"><span class="app-icon">' + ICONS.logo + '</span><h1 lang="es">Español</h1><p>Іспанська від нуля до вільного володіння</p></div>' +
      '<div class="signin-card"><h2 data-focus tabindex="-1">Увійдіть, щоб почати</h2>' +
      '<p class="sub">Ваш прогрес — у вашому Google-акаунті</p>' +
      // Кнопка — одразу під заголовком, щоб на малих екранах її було видно без прокрутки.
      signInButton() +
      '<p class="muted small" role="status">' + U.esc(message || (offline() && gis.ready ? 'Немає інтернету. Для входу потрібне з’єднання.' : '')) + '</p>' +
      '<ul class="signin-list">' +
      li('target', 'orange', 'Рівень від A1 до C2 і завдання під нього: програма підлаштовується після кожної відповіді.') +
      li('chat', 'purple', 'Історія «Нове життя в Іспанії»: живі діалоги від аеропорту до роботи мрії.') +
      li('backup', 'blue', 'Кожна відповідь зберігається одразу, копія — на вашому Google Drive. На іншому пристрої прогрес підтягнеться сам.') +
      '</ul>' +
      (guest ? '<p class="muted small center">На цьому пристрої є ваш прогрес без входу (' + guest + ' ' + U.plural(guest, 'відповідь', 'відповіді', 'відповідей') + '). Він не зникне: після входу ми запитаємо, чи перенести його до профілю.</p>' : '') +
      standaloneNote() +
      '<p class="fine">Ми бачимо лише вашу адресу Google, щоб відкрити профіль. Копія зберігається в прихованій папці застосунку на вашому Google Drive — інші файли недоступні.</p>' +
      '</div></div>';
  }

  // ---------- стан синхронізації: тексти ----------
  function syncSentence() {
    var st = DriveSync.status(), pend = DriveSync.pending(), at = DriveSync.lastAt();
    if (!account.drive) return 'Доступ до Google Drive не надано — відповіді зберігаються лише на цьому пристрої.';
    switch (st) {
      case 'syncing': return 'Оновлюємо копію на Google Drive…';
      case 'offline': return 'Немає інтернету. ' + (pend ? 'Нові відповіді збережено на цьому пристрої; копія на Google Drive оновиться сама, коли з’явиться зв’язок і сайт буде відкритий.' : 'Копія на Google Drive актуальна.') + (DriveSync.detail() ? ' ' + DriveSync.detail() : '');
      case 'auth': return pend ? 'Доступ до Google закінчився. Нові відповіді збережено на цьому пристрої. Натисніть «Продовжити копіювання», щоб оновити копію на Google Drive.' : 'Доступ до Google закінчився — копію оновимо, щойно ви натиснете «Синхронізувати зараз».';
      case 'error': return (DriveSync.detail() || 'Не вдалося оновити копію на Google Drive.') + ' Відповіді збережено на цьому пристрої; спробуємо ще раз автоматично.';
      case 'ok': case 'idle':
        if (pend) return 'Нові відповіді збережено на цьому пристрої; копія на Google Drive оновиться за кілька секунд.';
        return at ? 'Копію на Google Drive оновлено: ' + U.fmtDate(at) + '.' : 'Копія на Google Drive актуальна.';
      default: return '';
    }
  }

  function renderGoogle() {
    var S = Screens, body;
    if (!enabled()) {
      body = S.group('', S.cell({ cls: 'col', t: 'Вхід через Google не налаштовано', s: 'У цій збірці немає Client ID. Відповіді зберігаються на цьому пристрої.' }));
    } else if (signedIn()) {
      var renew = !hasToken() || !account.drive;
      var dis = busy ? ' disabled' : '';
      body = S.group('Профіль', S.cell({ icHtml: '<span class="ic ic-white" aria-hidden="true">' + ICONS.google + '</span>', cls: 'cell-big', t: U.esc(account.email || 'Google-акаунт'), s: 'Ви увійшли через Google' })) +
        S.group('Копія на Google Drive',
          '<div class="cell col"><span class="sync-line" role="status">' + U.esc(syncSentence()) + '</span></div>' +
          (renew ? S.cell({ act: 'googleReauth', attrs: dis, cls: 'act', t: account.drive ? 'Продовжити копіювання' : 'Дозволити Google Drive', chev: false })
            : S.cell({ act: 'googleSync', attrs: dis, cls: 'act', t: 'Синхронізувати зараз', chev: false })) +
          (renew && !gis.ready ? '<div class="cell col">' + signInButtonStatus() + '</div>' : ''),
          'Кожна відповідь одразу зберігається на цьому пристрої. Копія на Google Drive оновлюється сама, коли є інтернет і доступ до Google. На іншому пристрої увійдіть у той самий акаунт — прогрес об’єднається, новіші відповіді не затираються старішими.') +
        (guestAnswers() ? S.group('Прогрес без входу', S.cell({ act: 'googleGuest', attrs: dis, cls: 'act', t: 'Перенести гостьовий прогрес', chev: false }),
          'На цьому пристрої є відповіді, зроблені без входу. Їх можна додати до профілю — гостьовий прогрес при цьому не видалиться.') : '') +
        S.group('', S.cell({ act: 'googleOut', attrs: dis, cls: 'danger', t: 'Вийти з профілю', chev: false }));
    } else {
      body = '<div class="wrap"><div class="card">' + signInButton() + standaloneNote() + '</div></div>';
    }
    return S.nav({ title: 'Google', back: true, focus: true }) + '<div class="pg">' + body +
      (message ? '<p class="note" role="status">' + U.esc(message) + '</p>' : '') + '</div>';
  }

  function signInButtonStatus() {
    if (gis.failed) return '<p class="note-bad" role="alert">Не вдалося завантажити Google. Перевірте інтернет.</p>' + Screens.btn('Спробувати ще раз', 'googleRetry', 'ghost');
    return '<p class="muted small">Завантажуємо Google…</p>';
  }

  // Банер на головному екрані — лише коли копія відстає і потрібна увага.
  function banner() {
    var b = bannerInfo();
    homeSig = JSON.stringify(b || '');
    return b;
  }
  function bannerInfo() {
    if (!enabled() || !signedIn()) return '';
    var st = DriveSync.status();
    if (!account.drive) {
      if (account.hideNoDrive) return '';
      return { title: 'Копія на Google Drive вимкнена', text: 'Доступ до Drive не надано. Відповіді зберігаються лише на цьому пристрої.',
        act: 'googleReauth', label: 'Дозволити Google Drive', close: 'googleHideNoDrive' };
    }
    if (!DriveSync.pending()) return '';
    if (st === 'auth') return { title: 'Доступ до Google закінчився', text: 'Нові відповіді збережено на цьому пристрої. Натисніть, щоб оновити копію на Google Drive.', act: 'googleReauth', label: 'Продовжити копіювання' };
    if (st === 'offline') return { title: 'Немає інтернету', text: 'Відповіді збережено на цьому пристрої. Копія на Google Drive оновиться сама, коли з’явиться зв’язок.', act: 'go', to: 'google', label: 'Докладніше' };
    if (st === 'error') return { title: 'Копія на Google Drive не оновилася', text: (DriveSync.detail() || '') + ' Відповіді збережено на цьому пристрої.', act: 'googleSync', label: 'Спробувати ще раз' };
    return '';
  }

  function backedUpRecently() {
    return signedIn() && account.drive && !!DriveSync.lastAt() && Date.now() - DriveSync.lastAt() < 7 * 864e5;
  }

  function settingsLabel() {
    if (!enabled()) return 'Google-профіль';
    return signedIn() ? (account.email || 'Google-профіль') : 'Увійти через Google';
  }

  function storageNote() {
    if (signedIn() && enabled()) return 'Відповіді зберігаються на цьому пристрої' + (account.drive ? ' і копіюються на ваш Google Drive.' : '.');
    return 'Прогрес зберігається лише в цьому браузері на цьому пристрої.';
  }

  function start() {
    DriveSync.init({
      getToken: function () { return hasToken() ? token : ''; },
      onAuthLost: function () { dropToken(); },
      onChange: function () { draw(); }
    });
    syncState();
    loadGis();
    window.addEventListener('online', function () { if (gis.failed) loadGis(true); else draw(); });
    window.addEventListener('offline', function () { draw(); });
    if (signedIn() && enabled() && hasToken()) setTimeout(function () { DriveSync.sync(); }, 300);
    window.addEventListener('pageshow', function (e) { if (e.persisted) { draw(); if (hasToken()) DriveSync.schedule(500); } });
  }

  function register() {
    Router.reg('signin', { render: renderSignin, after: function () { loadGis(); }, root: 'signin', title: 'Вхід' });
    Router.reg('google', { render: renderGoogle, after: function () { loadGis(); }, tab: true, title: 'Google' });
  }

  return {
    actions: A, register: register, boot: boot, start: start, gate: gate, required: required, firstScreen: firstScreen,
    banner: banner, backedUpRecently: backedUpRecently, settingsLabel: settingsLabel, storageNote: storageNote,
    signedIn: function () { return signedIn() && enabled(); }, enabled: enabled
  };
})();
