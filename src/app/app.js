/* Запуск додатка: тема, делегування подій, перший екран. */
var App = (function () {
  'use strict';
  var A = {};
  var mql = null, rmql = null;

  var App = {
    newTopics: [],
    downloads: null,
    version: function () { return (typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'dev') + (typeof APP_BUILD !== 'undefined' ? ' · ' + APP_BUILD : ''); },
    reducedMotion: function () { try { return !!(rmql && rmql.matches); } catch (e) { return false; } }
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
    var meta = document.getElementById('theme-color');
    if (meta) meta.setAttribute('content', dark ? '#141311' : '#FFC21A');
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
    var s = Store.load();
    Store.setErrorHandler(function () {
      if (App._warned) return;
      App._warned = true;
      UI.toast('Не вдалося зберегти прогрес. Зробіть експорт у налаштуваннях.', 4500);
    });
    try { mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null; } catch (e) { mql = null; }
    try { rmql = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null; } catch (e) { rmql = null; }
    listen(mql, App.applyPrefs);
    try {
      new MutationObserver(App.applyPrefs).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    } catch (e) { /* ignore */ }
    App.applyPrefs();

    // Нові теми з минулого візиту.
    var avail = Engine.topics.map(function (t) { return t.id; });
    if (!s.meta.knownTopics) { s.meta.knownTopics = avail; Store.save(); }
    else App.newTopics = avail.filter(function (id) { return s.meta.knownTopics.indexOf(id) < 0; });

    [Screens.actions, QuizView.actions, Backup.actions, GoogleProgress.actions].forEach(function (src) {
      for (var k in src) A[k] = src[k];
    });
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);

    Router.init(document.getElementById('app'));
    Screens.register();
    QuizView.register();
    Backup.register();
    GoogleProgress.register();
    Router.start(s.meta.welcomed ? 'home' : 'welcome');

    if (window.isSecureContext && /^https?:$/.test(location.protocol) && window.self === window.top && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }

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
