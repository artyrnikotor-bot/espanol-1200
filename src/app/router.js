/* Навігація між екранами з історією.
   Власний стек екранів + history.pushState (без зміни адреси), щоб працювала
   і кнопка «Назад» у додатку, і системна кнопка / жест «Назад» на телефоні. */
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

  function init(el) {
    view = el;
    try {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      history.replaceState({ esp: 1, d: 1 }, '');
      useHist = true;
    } catch (e) { useHist = false; }
    window.addEventListener('popstate', onPop);
  }

  function reg(name, def) { screens[name] = def; }
  function cur() { return stack[stack.length - 1] || null; }
  function depth() { return stack.length; }

  function render(restoreScroll) {
    var c = cur();
    if (!c) return;
    var def = screens[c.name];
    if (current && current.leave) { try { current.leave(); } catch (e) { /* ignore */ } }
    current = def;
    guard = null;
    view.innerHTML = def.render(c.params, c) || '';
    view.setAttribute('data-screen', c.name);
    if (restoreScroll && typeof c.y === 'number') window.scrollTo(0, c.y);
    else window.scrollTo(0, 0);
    if (def.after) def.after(c.params, c);
    var h = view.querySelector('[data-focus]');
    if (h) U.focus(h);
  }

  // Перемалювати поточний екран: зі збереженням прокрутки або (toTop) з початку.
  function refresh(toTop) {
    var c = cur();
    if (c && !toTop) c.y = window.scrollY || 0;
    render(!toTop);
  }

  function saveScroll() { var c = cur(); if (c) c.y = window.scrollY || 0; }

  function start(name, params) {
    stack = [{ name: name, params: params || {} }];
    try { history.replaceState({ esp: 1, d: 1 }, ''); } catch (e) { /* ignore */ }
    render(false);
  }

  function go(name, params) {
    if (replaceNext) { replaceNext = false; replace(name, params); return; }
    saveScroll();
    UI.closeModal();
    stack.push({ name: name, params: params || {} });
    if (useHist) {
      try { history.pushState({ esp: 1, d: stack.length }, ''); } catch (e) { useHist = false; }
    }
    render(false);
  }

  function replace(name, params) {
    UI.closeModal();
    stack[stack.length - 1] = { name: name, params: params || {} };
    render(false);
  }

  function popTo(d) {
    if (d < 1) d = 1;
    stack.length = d;
    render(true);
  }

  function back(force) {
    if (force) skipGuard = true;
    if (stack.length <= 1) {
      skipGuard = false;
      if (cur().name !== 'home') start('home');
      return;
    }
    if (useHist) history.back();
    else popTo(stack.length - 1);
  }

  // Повернутися на головний екран, прибравши проміжні екрани.
  function home() {
    var n = stack.length - 1;
    if (stack[0].name !== 'home') stack[0] = { name: 'home', params: {} };
    if (n <= 0) { render(false); return; }
    skipGuard = true;
    if (useHist) history.go(-n);
    else popTo(1);
  }

  function hold() {
    try { history.pushState({ esp: 1, d: stack.length }, ''); } catch (e) { /* ignore */ }
  }

  function onPop(e) {
    var d = (e.state && e.state.esp && e.state.d) || 1;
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
    if (d < stack.length) popTo(d);
    else if (d > stack.length) { try { history.go(stack.length - d); } catch (err) { /* ignore */ } }
  }

  function setGuard(g) { guard = g; }

  // Виконати fn так, щоб перший перехід у ній замінив поточний екран, а не додав новий.
  function asReplace(fn) {
    replaceNext = true;
    try { fn(); } finally { replaceNext = false; }
  }

  return {
    init: init, reg: reg, start: start, go: go, replace: replace, back: back, home: home,
    refresh: refresh, cur: cur, depth: depth, setGuard: setGuard, asReplace: asReplace
  };
})();
