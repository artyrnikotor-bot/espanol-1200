/* Навігація між екранами з анімаціями як у iOS 7 (UINavigationController) і панеллю вкладок.
   Власний стек екранів + history.pushState (без зміни адреси), щоб працювала і кнопка «Назад» у додатку,
   і системна кнопка / жест «Назад» на телефоні.
   Переходи: push — нова сторінка виїжджає справа, стара зсувається на третину й тьмяніє;
   pop — навпаки; модальні екрани (тест, історія, тест рівня) виїжджають знизу.
   Під час анімації обидві сторінки «заморожені» (position: fixed) зі збереженою прокруткою,
   після — сторінка повертається в потік і прокрутка відновлюється. */
var Router = (function () {
  'use strict';
  var stack = [];
  var screens = {};
  var view = null;
  var useHist = false;
  var guard = null;        // { active: fn → bool, prompt: fn } — підтвердження виходу з тесту
  var skipGuard = false;
  var current = null;      // визначення екрана, що зараз показаний
  var replaceNext = false; // наступний go() замінює поточний екран (екран входу → вправа)
  var pageEl = null;
  var pending = null;      // незавершений перехід
  var lastEdge = 0;        // час дотику біля краю екрана (жест «назад» Safari)
  var afterPop = null;     // що зробити після history.go (перемикання вкладок)
  var tabbar = null, tabRender = null, curTab = 'home', tabHtml = '';
  var tabY = {};

  function anims() { return !(window.App && App.animations && !App.animations()); }

  function init(el) {
    view = el;
    tabbar = document.getElementById('tabbar');
    try {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      history.replaceState({ esp: 1, d: 1 }, '');
      useHist = true;
    } catch (e) { useHist = false; }
    window.addEventListener('popstate', onPop);
    document.addEventListener('touchstart', function (e) {
      var t = e.touches && e.touches[0];
      if (t && (t.clientX < 28 || t.clientX > (window.innerWidth || 0) - 28)) lastEdge = Date.now();
    }, { passive: true });
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; navState(); });
    }, { passive: true });
  }

  function reg(name, def) { screens[name] = def; }
  function cur() { return stack[stack.length - 1] || null; }
  function depth() { return stack.length; }
  function def(name) { return screens[name] || {}; }
  function setTabbar(fn) { tabRender = fn; }

  // Навбар головного екрана прозорий над «небом», поки не прокрутили.
  function navState() {
    if (!pageEl) return;
    var nav = pageEl.querySelector('.nav');
    if (nav) nav.classList.toggle('scrolled', (window.scrollY || 0) > 90);
  }

  function makePage(c) {
    var d = def(c.name);
    var el = document.createElement('div');
    el.className = 'page' + (d.tab && !d.modal ? ' with-tabs' : '');
    el.setAttribute('data-screen', c.name);
    el.innerHTML = d.render(c.params || {}, c) || '';
    return el;
  }

  // tab: 'назва' — корінь вкладки; true — вкладений екран, панель лишається з поточною вкладкою.
  // Чи відкрито екран «поверх» модального (урок із завдання): тоді панель розділів не показуємо,
  // щоб випадковий перехід на вкладку не обірвав заняття.
  function overModal() {
    for (var i = 0; i < stack.length - 1; i++) if (def(stack[i].name).modal) return true;
    return false;
  }
  function drawTabbar(d) {
    if (!tabbar) return;
    var show = !!d.tab && !d.modal && !overModal();
    if (typeof d.tab === 'string') curTab = d.tab;
    if (show && tabRender) {
      var html = tabRender(curTab);
      if (html !== tabHtml) { tabbar.innerHTML = html; tabHtml = html; }
    }
    tabbar.hidden = !show;
    document.documentElement.classList.toggle('has-tabs', show);
  }
  function refreshTabbar() { var c = cur(); if (c) drawTabbar(def(c.name)); }

  function freeze(el, y) {
    el.style.setProperty('--sy', (-y) + 'px');
    el.classList.add('frozen');
  }
  function unfreeze(el) {
    el.classList.remove('frozen', 'top', 'edge', 'dimmer', 'anim-push-in', 'anim-push-out', 'anim-pop-in', 'anim-pop-out',
      'anim-modal-in', 'anim-modal-out', 'anim-fade-in', 'anim-fade-out');
    el.style.removeProperty('--sy');
  }

  function finishPending() { if (pending) pending(); }

  function afterShow(d, c, fromRefresh) {
    if (d.after) { try { d.after(c.params || {}, c); } catch (e) { if (window.console) console.error(e); } }
    navState();
    var h = pageEl && pageEl.querySelector('[data-focus]');
    if (h && !fromRefresh) U.focus(h);
    else if (h && fromRefresh === 'top') U.focus(h);
  }

  // how: none | push | pop | modal | unmodal | fade
  function show(how, restoreY) {
    finishPending();
    var c = cur();
    if (!c) return;
    var d = def(c.name);
    if (current && current.leave) { try { current.leave(); } catch (e) { /* ignore */ } }
    current = d;
    guard = null;
    var oldEl = pageEl;
    var newEl = makePage(c);
    var y0 = window.scrollY || 0;
    var y1 = typeof restoreY === 'number' ? restoreY : 0;
    drawTabbar(d);
    if (!oldEl || how === 'none' || !anims() || document.hidden) {
      if (oldEl && oldEl.parentNode) oldEl.parentNode.replaceChild(newEl, oldEl);
      else view.appendChild(newEl);
      pageEl = newEl;
      window.scrollTo(0, y1);
      if (how === 'fade' && anims()) newEl.classList.add('anim-fade-in');
      afterShow(d, c);
      return;
    }
    freeze(oldEl, y0);
    freeze(newEl, y1);
    var mover;
    if (how === 'push') {
      newEl.classList.add('top', 'edge', 'anim-push-in');
      oldEl.classList.add('dimmer', 'anim-push-out');
      view.appendChild(newEl);
      mover = newEl;
    } else if (how === 'pop') {
      oldEl.classList.add('top', 'edge', 'anim-pop-out');
      newEl.classList.add('dimmer', 'anim-pop-in');
      view.insertBefore(newEl, oldEl);
      mover = oldEl;
    } else if (how === 'modal') {
      newEl.classList.add('top', 'anim-modal-in');
      view.appendChild(newEl);
      mover = newEl;
    } else if (how === 'unmodal') {
      oldEl.classList.add('top', 'anim-modal-out');
      view.insertBefore(newEl, oldEl);
      mover = oldEl;
    } else {
      newEl.classList.add('top', 'anim-fade-in');
      view.appendChild(newEl);
      mover = newEl;
    }
    pageEl = newEl;
    var done = false, timer = null;
    function finish() {
      if (done) return;
      done = true;
      pending = null;
      clearTimeout(timer);
      mover.removeEventListener('animationend', onEnd);
      if (oldEl.parentNode) oldEl.parentNode.removeChild(oldEl);
      unfreeze(newEl);
      window.scrollTo(0, y1);
      afterShow(d, c);
    }
    function onEnd(e) { if (e.target === mover) finish(); }
    mover.addEventListener('animationend', onEnd);
    timer = setTimeout(finish, 700);
    pending = finish;
  }

  // Перемалювати поточний екран: зі збереженням прокрутки або (toTop) з початку.
  function refresh(toTop) {
    var c = cur();
    if (!c || !pageEl) return;
    finishPending();
    var y = toTop ? 0 : (window.scrollY || 0);
    var d = def(c.name);
    if (current && current.leave) { try { current.leave(); } catch (e) { /* ignore */ } }
    current = d;
    guard = null;
    pageEl.innerHTML = d.render(c.params || {}, c) || '';
    drawTabbar(d);
    window.scrollTo(0, y);
    afterShow(d, c, toTop ? 'top' : true);
  }

  function saveScroll() { var c = cur(); if (c) c.y = window.scrollY || 0; }

  function start(name, params, how) {
    stack = [{ name: name, params: params || {} }];
    try { history.replaceState({ esp: 1, d: 1 }, ''); } catch (e) { /* ignore */ }
    show(how || 'none', 0);
  }

  function go(name, params) {
    if (replaceNext) { replaceNext = false; replace(name, params); return; }
    saveScroll();
    UI.closeModal();
    stack.push({ name: name, params: params || {} });
    if (useHist) {
      try { history.pushState({ esp: 1, d: stack.length }, ''); } catch (e) { useHist = false; }
    }
    show(def(name).modal && !def(stack[stack.length - 2].name).modal ? 'modal' : 'push', 0);
  }

  function replace(name, params, how) {
    UI.closeModal();
    var was = cur();
    stack[stack.length - 1] = { name: name, params: params || {} };
    show(how || (was && def(was.name).modal && !def(name).modal ? 'unmodal' : 'fade'), 0);
  }

  function popTo(d, native) {
    if (d < 1) d = 1;
    var leaving = cur();
    stack.length = d;
    var target = cur();
    var how = native ? 'none' : (leaving && def(leaving.name).modal && !def(target.name).modal ? 'unmodal' : 'pop');
    show(how, target.y || 0);
  }

  function back(force) {
    if (force) skipGuard = true;
    if (stack.length <= 1) {
      skipGuard = false;
      var c = cur(), root = c ? def(c.name).root : null;
      if (c && !def(c.name).tab && c.name !== 'signin') start('home', {}, 'fade');
      else if (root && root !== c.name) start(root, {}, 'fade');
      return;
    }
    if (useHist) history.back();
    else popTo(stack.length - 1);
  }

  // Повернутися на кореневий екран вкладки, прибравши проміжні екрани.
  function home(tab) {
    var target = tab || 'home';
    var n = stack.length - 1;
    if (n <= 0) {
      if (cur().name !== target) start(target, {}, 'fade');
      else refresh(true);
      return;
    }
    if (stack[0].name !== target) stack[0] = { name: target, params: {} };
    skipGuard = true;
    if (useHist) history.go(-n);
    else popTo(1);
  }

  // Перемикання вкладок: корінь вкладки без анімації зсуву (як у iOS), прокрутка вкладки зберігається.
  function tab(name) {
    var c = cur();
    if (!c) return;
    if (c.name === name && stack.length === 1) {
      window.scrollTo({ top: 0, behavior: anims() ? 'smooth' : 'auto' });
      return;
    }
    if (stack.length === 1) tabY[c.name] = window.scrollY || 0;
    if (stack.length > 1) {
      afterPop = function () { switchTab(name); };
      skipGuard = true;
      if (useHist) history.go(-(stack.length - 1));
      else { stack.length = 1; afterPop(); afterPop = null; }
      return;
    }
    switchTab(name);
  }
  function switchTab(name) {
    stack = [{ name: name, params: {} }];
    try { history.replaceState({ esp: 1, d: 1 }, ''); } catch (e) { /* ignore */ }
    show('fade', tabY[name] || 0);
  }

  function hold() {
    try { history.pushState({ esp: 1, d: stack.length }, ''); } catch (e) { /* ignore */ }
  }

  function onPop(e) {
    var d = (e.state && e.state.esp && e.state.d) || 1;
    // Safari сам анімує жест «назад» від краю екрана — тоді власну анімацію не показуємо.
    var native = !!(e.hasUAVisualTransition || Date.now() - lastEdge < 900);
    if (UI.isModalOpen() && d < stack.length) {
      UI.closeModal();
      hold();
      return;
    }
    if (!skipGuard && d < stack.length && guard && guard.active()) {
      hold();
      guard.prompt();
      return;
    }
    skipGuard = false;
    if (afterPop && d <= 1) {
      var fn = afterPop;
      afterPop = null;
      stack.length = 1;
      fn();
      return;
    }
    if (d < stack.length) popTo(d, native);
    else if (d > stack.length) { try { history.go(stack.length - d); } catch (err) { /* ignore */ } }
  }

  function setGuard(g) { guard = g; }

  // Виконати fn так, щоб перший перехід у ній замінив поточний екран, а не додав новий.
  function asReplace(fn) {
    replaceNext = true;
    try { fn(); } finally { replaceNext = false; }
  }

  function currentTab() { return curTab; }
  function page() { return pageEl; }
  function root() { return stack[0] ? stack[0].name : null; }

  // Підпис кнопки «Назад» — назва попереднього екрана (як в iOS), довга — просто «Назад».
  function prevTitle() {
    var p = stack[stack.length - 2];
    if (!p) return 'Назад';
    var d = def(p.name), t = typeof d.title === 'function' ? d.title(p.params || {}) : d.title;
    return t && String(t).length <= 13 ? String(t) : 'Назад';
  }

  return {
    init: init, reg: reg, start: start, go: go, replace: replace, back: back, home: home, tab: tab,
    refresh: refresh, cur: cur, depth: depth, setGuard: setGuard, asReplace: asReplace,
    setTabbar: setTabbar, refreshTabbar: refreshTabbar, currentTab: currentTab, page: page, def: def,
    root: root, prevTitle: prevTitle
  };
})();
