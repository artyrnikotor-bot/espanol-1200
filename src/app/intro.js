/* Інтро під час кожного відкриття чи перезавантаження сайту.
   launch — ви вже увійшли: іконка застосунку «розкривається» на весь екран, як запуск програми в iOS,
            і під нею проявляється головний екран (≈1,5 с).
   hello  — ви ще не увійшли: живий градієнт, бульбашки й привітання «¡Hola! → Bienvenido → Español»,
            після чого виїжджає картка входу через Google (≈4 с, торкання — пропустити).
   Якщо анімації вимкнено в налаштуваннях або в системі ввімкнено «Зменшення руху» — без інтро. */
var Intro = (function () {
  'use strict';
  var el = null, timers = [], finished = true, onDone = null, underEls = [];

  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function removeSplash(fade) {
    var sp = document.getElementById('splash');
    if (!sp) return;
    if (!fade) { sp.parentNode.removeChild(sp); return; }
    sp.classList.add('gone');
    setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 400);
  }

  function bubbles(n) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var size = Math.round(18 + Math.random() * 80);
      out += '<i style="left:' + Math.round(Math.random() * 100) + '%;bottom:-' + size + 'px;width:' + size + 'px;height:' + size + 'px;' +
        'animation-duration:' + (7 + Math.random() * 9).toFixed(1) + 's;animation-delay:-' + (Math.random() * 8).toFixed(1) + 's"></i>';
    }
    return out;
  }

  function launch() {
    el.className = 'launch';
    el.innerHTML = '<span class="app-icon launch-icon">' + ICONS.logo + '</span><div class="launch-hi" lang="es">' + U.esc(U.greeting().es) + '</div>';
    underEls = [document.getElementById('app'), document.getElementById('tabbar')].filter(Boolean);
    underEls.forEach(function (x) { x.classList.add('intro-under'); });
    at(1150, out);
    at(1600, finish);
  }

  function hello() {
    el.className = 'hello';
    el.innerHTML = '<div class="wall"></div><div class="bubbles">' + bubbles(14) + '</div>' +
      '<span class="app-icon hello-icon">' + ICONS.logo + '</span>' +
      '<div class="hola"><span lang="es">¡Hola!</span><span lang="es">Bienvenido</span><span lang="es">Español</span>' +
      '<small>Іспанська від нуля до вільного володіння</small></div>' +
      '<div class="skip">Торкніться, щоб пропустити</div>';
    document.documentElement.classList.add('intro-wait');
    var w = el.querySelectorAll('.hola span'), small = el.querySelector('.hola small');
    at(420, function () { w[0].classList.add('on'); });
    at(1450, function () { w[0].classList.replace('on', 'gone'); w[1].classList.add('on'); });
    at(2500, function () { w[1].classList.replace('on', 'gone'); w[2].classList.add('on'); small.classList.add('on'); });
    at(3650, out);
    at(4100, finish);
  }

  function out() { if (el) el.classList.add('out'); }

  function finish() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    timers = [];
    if (el && el.parentNode) el.parentNode.removeChild(el);
    el = null;
    document.documentElement.classList.remove('intro-wait');
    var under = underEls;
    underEls = [];
    // Дати головному екрану догратися до кінця й прибрати клас.
    setTimeout(function () { under.forEach(function (x) { x.classList.remove('intro-under'); }); }, 200);
    var fn = onDone;
    onDone = null;
    if (fn) fn();
  }

  function skip() {
    if (finished) return;
    timers.forEach(clearTimeout);
    timers = [];
    out();
    at(320, finish);
  }

  function play(kind, done) {
    onDone = done || null;
    finished = false;
    if (!App.animations() || document.hidden) { removeSplash(true); finish(); return; }
    el = document.createElement('div');
    el.id = 'intro';
    el.setAttribute('aria-hidden', 'true');
    if (kind === 'launch') launch(); else hello();
    document.body.appendChild(el);
    removeSplash(false);
    el.addEventListener('click', skip);
    el.addEventListener('touchstart', function () { if (kind !== 'launch') skip(); }, { passive: true });
  }

  return { play: play, skip: skip, active: function () { return !finished; } };
})();
