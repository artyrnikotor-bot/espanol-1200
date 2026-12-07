/* Екран «Бекап прогресу»: експорт (код, файл, поділитися) та імпорт (замінити / об'єднати). */
var Backup = (function () {
  'use strict';
  var A = {};
  var code = '';          // згенерований код прогресу
  var parsed = null;      // розібраний код / файл для імпорту

  function st() { return Store.get(); }

  function canShare() {
    try {
      if (!navigator.share) return false;
      var fp = document.featurePolicy || document.permissionsPolicy;
      if (fp && fp.allowsFeature && !fp.allowsFeature('web-share')) return false;
      return true;
    } catch (e) { return false; }
  }

  function render() {
    var s = st();
    var n = Object.keys(s.answers).length;
    var B = Screens.btn;
    var intro = GoogleProgress.signedIn()
      ? '<p><b>Навіщо це?</b> Ваш прогрес і так автоматично копіюється на Google Drive. Код прогресу — додатковий спосіб: перенести прогрес вручну або зберегти копію, наприклад, у Нотатках.</p>'
      : '<p><b>Навіщо це?</b> Прогрес зберігається в цьому браузері на цьому пристрої. Якщо очистити дані браузера, змінити телефон чи браузер — прогрес зникне.</p>' +
        '<p>Раз на тиждень копіюйте код прогресу і зберігайте його, наприклад, в «Обраному» Telegram або в Нотатках. Відновити прогрес можна тут же, через «Імпорт».</p>';
    return Screens.nav({ title: 'Бекап', back: true, focus: true }) + '<div class="pg"><div class="wrap backup">' +
      '<div class="card note-card">' + intro +
      '<p class="muted">Останній бекап: ' + U.esc(U.ago(s.lastBackupAt)) + ' · відповідей зараз: ' + n + '</p></div>' +

      '<h2 class="h2">Експорт</h2><div class="card">' +
      '<label class="lbl" for="bk-code">Код прогресу</label>' +
      '<textarea id="bk-code" class="code-box" rows="4" readonly placeholder="Створюємо код…"></textarea>' +
      '<p class="muted small" id="bk-len"></p>' +
      '<div class="stack">' +
      B('Скопіювати код', 'bkCopy', 'primary', ' id="bk-copy" disabled', ICONS.copy) +
      (canShare() ? B('Поділитися', 'bkShare', 'ghost', ' id="bk-share" disabled', ICONS.share) : '') +
      B('Завантажити файлом', 'bkFile', 'ghost', ' id="bk-file"', ICONS.file) +
      '</div></div>' +

      '<h2 class="h2">Імпорт</h2><div class="card">' +
      '<label class="lbl" for="bk-in">Вставте код прогресу</label>' +
      '<textarea id="bk-in" class="code-box" rows="4" placeholder="ESP1…" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>' +
      '<div class="stack">' + B('Перевірити код', 'bkCheck', 'primary', '', ICONS.check) +
      '<label class="btn btn-ghost file-btn">' + ICONS.upload + '<span>Вибрати файл бекапу</span><input type="file" id="bk-filein" accept=".json,.txt,application/json,text/plain"></label></div>' +
      '<div id="bk-result" aria-live="polite"></div></div>' +
      '</div></div>';
  }

  function after() {
    code = '';
    parsed = null;
    Store.exportCode(st()).then(function (c) {
      code = c;
      var ta = document.getElementById('bk-code');
      if (!ta) return;
      ta.value = c;
      var len = document.getElementById('bk-len');
      if (len) len.textContent = c.length + ' ' + U.plural(c.length, 'символ', 'символи', 'символів') + (c.indexOf('ESP1Z:') === 0 ? ' · стиснений' : '');
      ['bk-copy', 'bk-share'].forEach(function (id) { var b = document.getElementById(id); if (b) b.disabled = false; });
    }, function () {
      var ta = document.getElementById('bk-code');
      if (ta) ta.value = 'Не вдалося створити код. Спробуйте «Завантажити файлом».';
    });
    var fi = document.getElementById('bk-filein');
    if (fi) fi.addEventListener('change', onFile);
  }

  function onFile(e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { showError('Файл завеликий для бекапу прогресу.'); return; }
    var r = new FileReader();
    r.onload = function () { check(String(r.result || '')); };
    r.onerror = function () { showError('Не вдалося прочитати файл.'); };
    try { r.readAsText(f); } catch (err) { showError('Не вдалося прочитати файл.'); }
    e.target.value = '';
  }

  A.bkCopy = function () {
    if (!code) return;
    UI.copyText(code).then(function (ok) {
      if (ok) { Store.markBackup(); UI.toast('Код скопійовано. Збережіть його в надійному місці.', 3000); }
      else {
        var ta = document.getElementById('bk-code');
        if (ta) { try { ta.focus(); ta.select(); ta.setSelectionRange(0, code.length); } catch (e) { /* ignore */ } }
        UI.toast('Виділіть код і скопіюйте вручну', 3000);
      }
    });
  };

  A.bkShare = function () {
    if (!code) return;
    var json = Store.exportFile(st());
    var data = { title: 'Español · Тести — бекап прогресу', text: code };
    try {
      var file = new File([json], 'backup.json', { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) data = { title: data.title, files: [file] };
    } catch (e) { /* без файлу */ }
    try {
      navigator.share(data).then(function () {
        Store.markBackup();
        UI.toast('Готово');
      }, function (err) {
        if (err && err.name === 'AbortError') return;
        UI.toast('Поділитися тут не вийшло — скопіюйте код', 3000);
      });
    } catch (e) {
      UI.toast('Поділитися тут не вийшло — скопіюйте код', 3000);
    }
  };

  function fileName() { return 'espanol-backup-' + U.dayStr() + '.json'; }

  A.bkFile = function () {
    var json = Store.exportFile(st());
    if (App.downloads && App.downloads.save) {
      App.downloads.save({ filename: fileName(), data: json }).then(function () {
        Store.markBackup();
        UI.toast('Файл збережено');
      }, function (err) {
        var c = err && err.code;
        if (c === 'declined') return;
        if (c === 'rate_limited') { UI.toast('Зачекайте хвилинку і спробуйте ще раз'); return; }
        legacyDownload(json);
      });
      return;
    }
    legacyDownload(json);
  };

  function legacyDownload(json) {
    try {
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = fileName();
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      // Тут не знаємо, чи браузер справді зберіг файл, тому бекап не позначаємо.
      UI.toast('Якщо файл не з’явився, скористайтеся «Скопіювати код»', 3500);
    } catch (e) {
      UI.toast('Завантаження тут недоступне — скопіюйте код', 3000);
    }
  }

  A.bkCheck = function () {
    var ta = document.getElementById('bk-in');
    check(ta ? ta.value : '');
  };

  var ERR = {
    checksum: 'Код пошкоджений або скопійований не повністю (не збігається контрольна сума). Скопіюйте його ще раз цілком.',
    format: 'Це не схоже на код прогресу «Español · Тести». Код починається з ESP1.',
    unzip: 'Не вдалося розпакувати код у цьому браузері. Спробуйте файл бекапу.',
    version: 'Код створено новішою версією додатка. Оновіть сторінку і спробуйте ще раз.'
  };

  function showError(msg) {
    parsed = null;
    var box = document.getElementById('bk-result');
    if (box) box.innerHTML = '<div class="imp err" role="alert">' + ICONS.warn + '<p>' + U.esc(msg) + '</p></div>';
  }

  function check(text) {
    if (!String(text).trim()) { showError('Спершу вставте код або виберіть файл.'); return; }
    Store.parseBackup(text).then(function (p) {
      parsed = p;
      var sm = p.summary;
      var box = document.getElementById('bk-result');
      if (!box) return;
      var parts = [
        sm.answers + ' ' + U.plural(sm.answers, 'відповідь', 'відповіді', 'відповідей'),
        sm.exams + ' ' + U.plural(sm.exams, 'іспит', 'іспити', 'іспитів'),
        sm.favorites + ' в обраному',
        sm.theory + ' ' + U.plural(sm.theory, 'прочитаний урок', 'прочитані уроки', 'прочитаних уроків')
      ];
      box.innerHTML = '<div class="imp ok">' + ICONS.check + '<div><p><b>Знайдено: ' + U.esc(parts.join(', ')) + '.</b></p>' +
        (p.exportedAt ? '<p class="muted small">Бекап створено ' + U.esc(U.fmtDate(p.exportedAt)) + '</p>' : '') + '</div></div>' +
        '<div class="stack">' + Screens.btn('Об’єднати з поточним прогресом', 'bkMerge', 'primary') +
        Screens.btn('Замінити поточний прогрес', 'bkReplace', 'ghost') + '</div>' +
        '<p class="muted small">Об’єднання бере для кожного питання новішу відповідь і нічого не видаляє.</p>';
    }, function (e) {
      showError(ERR[e && e.code] || ERR.format);
    });
  }

  function done(msg) {
    QuizView.clear();
    App.applyPrefs();
    App.newTopics = [];
    UI.toast(msg, 3000);
    Router.start('home');
  }

  A.bkMerge = function () {
    if (!parsed) return;
    Store.applyImport(parsed, 'merge');
    done('Прогрес об’єднано');
  };

  A.bkReplace = function () {
    if (!parsed) return;
    UI.confirm('Замінити поточний прогрес?', 'Поточні відповіді на цьому пристрої буде замінено даними з бекапу.', 'Замінити', 'Скасувати', true)
      .then(function (yes) {
        if (!yes || !parsed) return;
        Store.applyImport(parsed, 'replace');
        done('Прогрес відновлено');
      });
  };

  function register() { Router.reg('backup', { render: render, after: after, tab: true, title: 'Бекап' }); }

  return { actions: A, register: register };
})();
