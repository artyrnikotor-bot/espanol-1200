/* Власні модальні вікна (без alert/confirm/prompt), сповіщення, копіювання. */
var UI = (function () {
  'use strict';
  var current = null, toastTimer = null;

  function root() { return document.getElementById('modal-root'); }

  // opts: { title, text | html, actions: [{label, kind, value}], dismissible, onOpen }
  function modal(opts) {
    closeModal();
    return new Promise(function (resolve) {
      var acts = (opts.actions || []).map(function (a, i) {
        return '<button type="button" class="btn ' + (a.kind ? 'btn-' + a.kind : 'btn-ghost') + '" data-mi="' + i + '">' +
          (a.icon || '') + '<span>' + U.esc(a.label) + '</span></button>';
      }).join('');
      var body = opts.html || (opts.text ? '<p>' + U.esc(opts.text) + '</p>' : '');
      var r = root();
      r.innerHTML = '<div class="modal-back" data-mback="1"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">' +
        '<h3 id="modal-title">' + U.esc(opts.title || '') + '</h3>' + body +
        (acts ? '<div class="acts">' + acts + '</div>' : '') + '</div></div>';
      current = { resolve: resolve, opts: opts, prev: document.activeElement };
      var back = r.firstChild;
      back.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-mi]') : null;
        if (b) { finish(opts.actions[+b.getAttribute('data-mi')].value); return; }
        if (e.target === back && opts.dismissible !== false) finish(null);
      });
      document.documentElement.classList.add('modal-open');
      var box = r.querySelector('.modal');
      U.focus(box);
      if (opts.onOpen) opts.onOpen(box);
    });
  }

  function finish(v) {
    if (!current) return;
    var c = current;
    current = null;
    root().innerHTML = '';
    document.documentElement.classList.remove('modal-open');
    if (c.prev && document.body.contains(c.prev)) U.focus(c.prev);
    c.resolve(v);
  }

  function closeModal() { if (current) finish(null); }
  function isModalOpen() { return !!current; }

  function confirm(title, text, okLabel, cancelLabel, danger) {
    return modal({
      title: title, text: text,
      actions: [
        { label: okLabel || 'Так', kind: danger ? 'danger' : 'primary', value: true },
        { label: cancelLabel || 'Скасувати', kind: 'ghost', value: false }
      ]
    }).then(function (v) { return v === true; });
  }

  function toast(msg, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 2200);
  }

  // Копіювання: Clipboard API → запасний варіант через execCommand. Повертає Promise<boolean>.
  function copyText(text) {
    function legacy() {
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '0'; ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus(); ta.select();
        try { ta.setSelectionRange(0, text.length); } catch (e) { /* ignore */ }
        ok = document.execCommand && document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
      return !!ok;
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacy(); });
      }
    } catch (e) { /* ignore */ }
    return Promise.resolve(legacy());
  }

  // Показати текст для ручного копіювання (якщо буфер обміну недоступний).
  function showCopyFallback(title, text) {
    return modal({
      title: title,
      html: '<p>Автоматично скопіювати не вдалося. Виділіть текст нижче і скопіюйте вручну.</p>' +
        '<textarea class="code-box" readonly rows="3">' + U.esc(text) + '</textarea>',
      actions: [{ label: 'Готово', kind: 'primary', value: true }],
      onOpen: function (box) {
        var ta = box.querySelector('textarea');
        setTimeout(function () { try { ta.focus(); ta.select(); } catch (e) { /* ignore */ } }, 50);
      }
    });
  }

  return {
    modal: modal, confirm: confirm, closeModal: closeModal, isModalOpen: isModalOpen,
    toast: toast, copyText: copyText, showCopyFallback: showCopyFallback
  };
})();
