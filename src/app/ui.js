/* Діалоги в стилі iOS (UIAlertView, аркуш дій), HUD, банер-сповіщення, копіювання. Без alert/confirm/prompt. */
var UI = (function () {
  'use strict';
  var current = null, toastTimer = null, hudEl = null, hudTimer = null;

  function root() { return document.getElementById('modal-root'); }

  function open(html, opts, resolve) {
    closeModal();
    var r = root();
    var back = document.createElement('div');
    back.className = 'alert-back' + (opts.sheet ? ' sheet-back' : '');
    back.innerHTML = html;
    r.appendChild(back);
    current = { resolve: resolve, opts: opts, prev: document.activeElement, el: back };
    back.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-mi]') : null;
      if (b) { finish(opts.actions[+b.getAttribute('data-mi')].value); return; }
      if (e.target === back && (opts.sheet || opts.dismissible === true || (opts.dismissible !== false && !opts.strict))) finish(opts.sheet ? null : null);
    });
    document.documentElement.classList.add('modal-open');
    var box = back.querySelector('[role="dialog"]');
    U.focus(box);
    if (opts.onOpen) opts.onOpen(box);
  }

  // opts: { title, text | html, actions: [{label, kind: primary|danger|ghost, value, icon}], dismissible, onOpen, wide }
  function modal(opts) {
    return new Promise(function (resolve) {
      var list = (opts.actions || []).map(function (a, i) { return { a: a, i: i }; });
      var vertical = list.length > 2 || list.some(function (x) { return String(x.a.label).length > 16; });
      // Як в iOS: у двох кнопках «Скасувати» ліворуч, основна дія праворуч.
      if (!vertical && list.length === 2 && list[0].a.kind !== 'ghost' && list[1].a.kind === 'ghost') list.reverse();
      var acts = list.map(function (x) {
        var k = x.a.kind === 'primary' ? ' class="pref"' : x.a.kind === 'danger' ? ' class="danger"' : '';
        return '<button type="button" data-mi="' + x.i + '"' + k + '>' + (x.a.icon || '') + '<span>' + U.esc(x.a.label) + '</span></button>';
      }).join('');
      var body = opts.html || (opts.text ? '<p>' + U.esc(opts.text) + '</p>' : '');
      var wide = opts.wide || (opts.html && opts.html.length > 260);
      var html = '<div class="alert' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">' +
        '<div class="alert-b"><h3 id="modal-title">' + U.esc(opts.title || '') + '</h3>' + body + '</div>' +
        (acts ? '<div class="alert-acts' + (vertical ? ' v' : '') + '">' + acts + '</div>' : '') + '</div>';
      open(html, opts, resolve);
    });
  }

  // Аркуш дій знизу: { title, actions: [{label, value, kind}], cancel }
  function sheet(opts) {
    return new Promise(function (resolve) {
      var acts = (opts.actions || []).map(function (a, i) {
        return '<button type="button" data-mi="' + i + '"' + (opts.title && i === 0 ? ' class="after-t' + (a.kind === 'danger' ? ' danger' : '') + '"' : a.kind === 'danger' ? ' class="danger"' : '') + '>' + U.esc(a.label) + '</button>';
      }).join('');
      var all = (opts.actions || []).concat([{ label: opts.cancel || 'Скасувати', value: null }]);
      var html = '<div class="sheet" role="dialog" aria-modal="true" tabindex="-1" aria-label="' + U.esc(opts.title || 'Дії') + '">' +
        '<div class="sheet-g">' + (opts.title ? '<div class="sheet-t">' + U.esc(opts.title) + '</div>' : '') + acts + '</div>' +
        '<div class="sheet-g"><button type="button" class="pref" data-mi="' + (all.length - 1) + '">' + U.esc(opts.cancel || 'Скасувати') + '</button></div></div>';
      open(html, { actions: all, sheet: true, onOpen: opts.onOpen }, resolve);
    });
  }

  function finish(v) {
    if (!current) return;
    var c = current;
    current = null;
    var el = c.el;
    el.classList.add('out');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 230);
    if (!root().querySelector('.alert-back:not(.out)')) document.documentElement.classList.remove('modal-open');
    if (c.prev && document.body.contains(c.prev)) U.focus(c.prev);
    c.resolve(v);
  }

  function closeModal() { if (current) finish(null); }
  function isModalOpen() { return !!current; }

  function confirm(title, text, okLabel, cancelLabel, danger) {
    return modal({
      title: title, text: text, strict: true,
      actions: [
        { label: okLabel || 'Так', kind: danger ? 'danger' : 'primary', value: true },
        { label: cancelLabel || 'Скасувати', kind: 'ghost', value: false }
      ]
    }).then(function (v) { return v === true; });
  }

  // Банер згори (як сповіщення iOS).
  function toast(msg, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 2400);
  }

  // HUD посередині екрана для коротких підтверджень: «Додано в обране ★».
  function hud(text, icon, ms) {
    if (hudEl && hudEl.parentNode) hudEl.parentNode.removeChild(hudEl);
    clearTimeout(hudTimer);
    var el = document.createElement('div');
    el.className = 'hud';
    el.setAttribute('role', 'status');
    // icon: назва з ICONS ('check' — велика галочка), готовий SVG або '' (без іконки)
    var ic = icon === undefined || icon === 'check' ? ICONS.checkBig : (typeof icon === 'string' && icon.indexOf('<') < 0 ? (ICONS[icon] || '') : icon);
    el.innerHTML = (ic ? '<span class="hud-i">' + ic + '</span>' : '') + '<span>' + U.esc(text) + '</span>';
    document.body.appendChild(el);
    hudEl = el;
    hudTimer = setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, ms || 1100);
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
    modal: modal, sheet: sheet, confirm: confirm, closeModal: closeModal, isModalOpen: isModalOpen,
    toast: toast, hud: hud, copyText: copyText, showCopyFallback: showCopyFallback
  };
})();
