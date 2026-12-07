/* Запуск додатка: тема, анімації, делегування подій, інтро і перший екран.
   Перший екран: без входу — «Увійти через Google» (обов'язково, якщо в збірці є Client ID);
   новий профіль — «Звідки почнемо?»; інакше — «Шлях». */
var App = (function () {
  'use strict';
  var A = {};
  var mql = null, rmql = null;

  /* Оновлення сайту: service worker без кешу для сторінки + перевірка version.json.
     Якщо вийшла нова збірка, показуємо смужку «Оновити» (відповіді вже збережені). */
  var Updater = (function () {
    var reg = null, shown = false, last = 0;
    function http() { return /^https?:$/.test(location.protocol) && window.self === window.top; }
    function check() {
      if (!http() || shown || typeof APP_BUILD_ID === 'undefined' || Date.now() - last < 15000) return;
      last = Date.now();
      try { if (reg) reg.update().catch(function () {}); } catch (e) { /* ignore */ }
      fetch('./version.json?t=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j && typeof j.build === 'string' && j.build !== APP_BUILD_ID) show(); })
        .catch(function () {});
    }
    function show() {
      var el = document.getElementById('update-bar');
      if (!el || shown) return;
      shown = true;
      el.innerHTML = '<span>Вийшла нова версія сайту. Ваші відповіді збережено.</span>' +
        '<button type="button" class="btn btn-dark" data-act="appReload"><span>Оновити</span></button>';
      el.hidden = false;
    }
    function start() {
      if (!http()) return;
      if (window.isSecureContext && 'serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
          .then(function (r) { reg = r; }, function () {});
      }
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
      window.addEventListener('pageshow', function (e) { if (e.persisted) { last = 0; check(); } });
      window.addEventListener('online', check);
      setInterval(check, 30 * 60e3);
      setTimeout(check, 4000);
    }
    return { start: start, check: check, show: show };
  })();
  A.appReload = function () { location.reload(); };   // відповіді вже збережені після кожного натискання

  var App = {
    newTopics: [],
    downloads: null,
    version: function () { return (typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'dev') + (typeof APP_BUILD !== 'undefined' ? ' · ' + APP_BUILD : ''); },
    reducedMotion: function () { try { return !!(rmql && rmql.matches); } catch (e) { return false; } }
  };
  // Анімації: налаштування «Анімації» і системне «Зменшення руху».
  App.animations = function () {
    var s = null;
    try { s = Store.get(); } catch (e) { s = null; }
    return !(s && s.settings && s.settings.anim === false) && !App.reducedMotion();
  };

  // Тема: налаштування додатка → тема переглядача (data-theme) → системна.
  App.applyPrefs = function () {
    var s = Store.get().settings, d = document.documentElement;
    var viewer = d.getAttribute('data-theme');
    var sysDark = false;
    try { sysDark = !!(mql && mql.matches); } catch (e) { sysDark = false; }
    var dark = s.theme === 'dark' || (s.theme === 'system' && (viewer === 'dark' || (viewer !== 'light' && sysDark)));
    d.classList.toggle('dark', dark);
    d.classList.toggle('font-large', s.font === 'large');
    d.classList.toggle('no-tts', !TTS.supported || !s.tts);
    d.classList.toggle('no-anim', !App.animations());
    var meta = document.getElementById('theme-color');
    if (meta) meta.setAttribute('content', dark ? '#1C1C1E' : '#F7F7F7');
  };

  function listen(m, fn) {
    if (!m) return;
    if (m.addEventListener) m.addEventListener('change', fn);
    else if (m.addListener) m.addListener(fn);
  }

  function onClick(e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el || el.disabled) return;
    var fn = A[el.getAttribute('data-act')];
    if (fn) { e.preventDefault(); fn(el, e); }
  }

  function onKey(e) {
    if (e.key === 'Escape' && UI.isModalOpen()) { UI.closeModal(); e.preventDefault(); }
  }

  App.boot = function () {
    Engine.init();
    Items.init();
    var s = GoogleProgress.boot();   // збережений Google-профіль (або гостьове сховище до входу)
    Store.setErrorHandler(function () {
      if (App._warned) return;
      App._warned = true;
      UI.toast('Не вдалося зберегти прогрес. Зробіть експорт у налаштуваннях.', 4500);
    });
    try { mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null; } catch (e) { mql = null; }
    try { rmql = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null; } catch (e) { rmql = null; }
    listen(mql, App.applyPrefs);
    listen(rmql, App.applyPrefs);
    try {
      new MutationObserver(App.applyPrefs).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    } catch (e) { /* ignore */ }
    App.applyPrefs();

    // Нові теми з минулого візиту.
    var avail = Engine.topics.map(function (t) { return t.id; });
    if (!s.meta.knownTopics) { s.meta.knownTopics = avail; Store.save(); }
    else App.newTopics = avail.filter(function (id) { return s.meta.knownTopics.indexOf(id) < 0; });

    [Screens.actions, Train.actions, QuizView.actions, Story.actions, Backup.actions, GoogleProgress.actions].forEach(function (src) {
      for (var k in src) {
        if (A[k] && window.console) console.warn('Дія «' + k + '» визначена двічі');
        A[k] = src[k];
      }
    });
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);

    Router.init(document.getElementById('app'));
    Screens.register();
    Train.register();
    QuizView.register();
    Story.register();
    Backup.register();
    GoogleProgress.register();
    var first = GoogleProgress.required() ? 'signin' : GoogleProgress.firstScreen();
    Router.start(first);
    GoogleProgress.start();
    Intro.play(first === 'signin' ? 'hello' : 'launch');

    App._updater = Updater;
    Updater.start();

    // Збереження файлів у переглядачі артефактів (якщо доступне).
    try {
      if (window.claude && typeof window.claude.use === 'function') {
        window.claude.use('downloads').then(function (d) { App.downloads = d || null; }, function () { App.downloads = null; });
      }
    } catch (e) { App.downloads = null; }
  };

  return App;
})();

App.boot();
