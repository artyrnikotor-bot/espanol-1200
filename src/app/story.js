/* «Нове життя в Іспанії» — інтерактивна історія як переписка в iMessage.
   Співрозмовник пише репліку (з «друкує…» і озвучкою), ви обираєте відповідь із трьох. Кожен варіант пояснено:
   чому так кажуть (граматика, ввічливість, культура) або чому так не скажуть. Неправильну відповідь можна виправити.
   За сцену — від однієї до трьох зірок і документ у «Папку» (як Passbook). Сцени відкриваються по черзі
   або одразу за рівнем; рівень після кожного кроку уточнюється так само, як після завдань. */
var Story = (function () {
  'use strict';
  var A = {};
  var S = Screens;
  var SC = null;          // поточна сцена
  var showTr = null;      // показувати переклад реплік; null — за рівнем
  var timers = [];
  var STAMP = ['', 'VÁLIDO', 'APROBADO', '¡PERFECTO!'];

  function st() { return Store.get(); }
  function chapters() { return (window.COURSE && COURSE.storyChapters) || []; }
  function scenes() { return (window.COURSE && COURSE.story) || []; }
  function scene(id) { return scenes().filter(function (x) { return x.id === id; })[0] || null; }
  function chapter(id) { return chapters().filter(function (c) { return c.id === id; })[0] || { id: id, cefr: 'A1', title: '', sub: '' }; }
  function idx(id) { var l = scenes(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return i; return -1; }
  function stars(id) { var r = st().story[id]; return r ? r.s : 0; }
  function done(id) { return stars(id) > 0; }

  // Сцена відкрита: перша, пройдена, пройдено попередню або рівень уже дозволяє.
  function unlocked(sc) {
    var i = idx(sc.id);
    if (i <= 0 || done(sc.id)) return true;
    var prev = scenes()[i - 1];
    if (prev && done(prev.id)) return true;
    var th = Learn.theta(st());
    return th !== null && th >= Learn.cefrCenter(chapter(sc.chapter).cefr) - 0.6;
  }
  function info(sc) { var c = chapter(sc.chapter); return { id: sc.id, title: sc.title, emoji: sc.emoji, chapter: c.cefr + ' · ' + c.title }; }
  function nextScene() {
    var list = scenes();
    for (var i = 0; i < list.length; i++) if (!done(list[i].id) && unlocked(list[i])) return info(list[i]);
    return null;
  }
  function docsCount(s) {
    var list = scenes();
    return { got: list.filter(function (x) { return s.story[x.id] && s.story[x.id].s > 0; }).length, total: list.length };
  }
  function starsHtml(n) {
    var out = '';
    for (var i = 0; i < 3; i++) out += i < n ? '★' : '<span class="off">★</span>';
    return '<span class="stars" role="img" aria-label="' + n + ' з 3 зірок">' + out + '</span>';
  }
  function trOn() {
    if (showTr !== null) return showTr;
    var th = Learn.theta(st());
    return th === null || th < 0.8;
  }
  function later(fn, ms) {
    var t = setTimeout(function () { var k = timers.indexOf(t); if (k >= 0) timers.splice(k, 1); fn(); }, App.animations() ? ms : Math.min(ms, 80));
    timers.push(t);
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  // ---------- вкладка «Історії» ----------
  function renderStory() {
    var s = st(), list = scenes(), dc = docsCount(s);
    var total = list.reduce(function (a, x) { return a + stars(x.id); }, 0);
    var hero = '<div class="hero-wrap"><section class="story-hero"><h1>Нове життя в Іспанії</h1>' +
      '<p>Ви переїхали до Іспанії. Від паспортного контролю до власної справи в Севільї: кожна сцена — жива розмова, де ви обираєте, що сказати. Помилитися не страшно — кожен варіант пояснено.</p>' +
      '<div class="stats"><span>⭐ ' + total + ' з ' + list.length * 3 + '</span><span>📁 ' + dc.got + ' з ' + dc.total + ' документів</span></div></section></div>';
    var wallet = S.group('', S.cell({ act: 'go', attrs: ' data-to="wallet"', ic: 'wallet', color: 'ink', t: 'Моя папка документів', v: dc.got + ' з ' + dc.total }));
    var groups = chapters().map(function (c) {
      var cells = list.filter(function (x) { return x.chapter === c.id; }).map(function (x) {
        var open = unlocked(x), n = stars(x.id);
        return S.cell({ act: 'scene', attrs: ' data-id="' + U.esc(x.id) + '"', icHtml: '<span class="ic scene-ic" aria-hidden="true">' + x.emoji + '</span>',
          t: U.esc(x.title), s: U.esc(x.place), cls: open ? '' : 'dim',
          right: n ? starsHtml(n) : open ? '<span class="pill pill-blue">нова</span>' : '<span class="sr">закрито</span>' + ICONS.lock.replace('<svg ', '<svg class="lock" ') });
      }).join('');
      return S.group(c.cefr + ' · ' + U.esc(c.title), cells, U.esc(c.sub));
    }).join('');
    return S.nav({ title: 'Історії', focus: true }) + hero + '<div class="pg">' + wallet + groups +
      '<p class="note">Сцени відкриваються по черзі. Якщо ваш рівень вищий — відповідні розділи вже відкриті.</p></div>';
  }

  // ---------- сцена ----------
  function newState(sc) {
    return { id: sc.id, sc: sc, step: 0, msgs: [], tried: {}, used: {}, score: 0, xp: 0, busy: true, done: false, shown: -1, order: null, stars: 0, prev: stars(sc.id) };
  }
  function open(id) {
    var sc = scene(id);
    if (!sc) return;
    if (!unlocked(sc)) {
      var c = chapter(sc.chapter);
      UI.confirm('Сцена рівня ' + c.cefr, 'Розділ «' + c.title + '» ще попереду: тут буде складніша лексика й граматика. Відкрити зараз?', 'Відкрити', 'Скасувати')
        .then(function (yes) { if (yes) start(sc); });
      return;
    }
    start(sc);
  }
  function start(sc) {
    clearTimers();
    SC = newState(sc);
    var c = Router.cur();
    if (c && c.name === 'scene') Router.replace('scene', { id: sc.id });
    else Router.go('scene', { id: sc.id });
  }

  function splitR(r) {
    var i = String(r).indexOf(' — ');
    return i > 0 ? { es: r.slice(0, i), ua: r.slice(i + 3) } : { es: r, ua: '' };
  }
  function msgHtml(m) {
    if (m.k === 'who') return '<div class="who">' + U.esc(m.name) + '</div>';
    if (m.k === 'npc') {
      return '<div class="msg npc"><span class="av" aria-hidden="true">' + m.av + '</span><div class="bub"><span lang="es">' + U.esc(m.es) + '</span>' +
        '<button type="button" class="say-in tts" data-act="say" data-say="' + U.esc(m.es) + '" aria-label="Озвучити">' + ICONS.speaker + '</button>' +
        (m.ua ? '<span class="tr">' + U.esc(m.ua) + '</span>' : '') + '</div></div>';
    }
    if (m.k === 'me') {
      return '<div class="msg me ' + m.g + '"><div class="bub"><span lang="es">' + U.esc(m.es) + '</span>' +
        (m.ua && m.ua !== '—' ? '<span class="tr">' + U.esc(m.ua) + '</span>' : '') + '</div></div>';
    }
    if (m.k === 'note') {
      var head = { ok: [ICONS.check, U.pick(['Чудово!', 'Саме так!', 'Природно!', '¡Perfecto!'])], meh: [ICONS.info, 'Зрозуміло, але можна краще'], wrong: [ICONS.cross, 'Так не скажуть'], end: [ICONS.sparkle, 'Сцену завершено'] }[m.g];
      return '<div class="cnote ' + m.g + '"><b>' + head[0] + head[1] + '</b><p>' + U.md(m.why) + '</p>' +
        (m.better ? '<p class="better">Краще: <span lang="es">' + U.esc(m.better) + '</span></p>' : '') +
        (m.g === 'wrong' ? '<p class="better">Спробуйте інший варіант.</p>' : '') + '</div>';
    }
    return '';
  }
  function choicesHtml() {
    if (!SC || SC.busy || SC.done) return '';
    var stp = SC.sc.steps[SC.step];
    if (!stp) return '';
    if (!SC.order || SC.order.step !== SC.step) SC.order = { step: SC.step, list: U.shuffle(stp.options.map(function (o, i) { return i; })) };
    return SC.order.list.map(function (i) {
      var o = stp.options[i];
      return '<button type="button" class="choice' + (SC.used[i] ? ' used' : '') + '" data-act="sceneChoose" data-i="' + i + '"' + (SC.used[i] ? ' disabled' : '') + '>' +
        '<span lang="es">' + U.esc(o.es) + '</span>' + (o.ua && o.ua !== '—' ? '<small>' + U.esc(o.ua) + '</small>' : '') + '</button>';
    }).join('');
  }
  function pct() { return SC ? Math.round(SC.step * 100 / SC.sc.steps.length) : 0; }
  function trBtn(on) {
    return '<button type="button" class="nav-btn nav-pill' + (on ? ' on' : '') + '" id="sc-tr" data-act="sceneTr" aria-pressed="' + on + '" aria-label="Переклад українською"><span>UA</span></button>';
  }

  function renderScene(p) {
    if (!SC || SC.id !== p.id) {
      var sc0 = scene(p.id);
      if (!sc0) return S.nav({ title: 'Історія', left: '<button type="button" class="nav-btn" data-act="done">Закрити</button>' }) + '<div class="pg">' + S.empty('chat', 'purple', 'Сцену не знайдено', 'Можливо, її перейменували.', '') + '</div>';
      SC = newState(sc0);
    }
    var sc = SC.sc, c = chapter(sc.chapter), tr = trOn();
    return S.nav({ title: sc.title, sub: c.cefr + ' · ' + U.esc(sc.npc.name), left: '<button type="button" class="nav-btn" data-act="sceneClose">Закрити</button>', right: trBtn(tr), prog: pct(), id: 'sc-nav' }) +
      '<div class="pg chat' + (tr ? '' : ' hide-tr') + '" id="chat">' +
      '<div class="chat-head"><div class="place">' + sc.emoji + ' ' + U.esc(sc.place) + '</div><div class="goal">' + ICONS.target + '<span>' + U.esc(sc.goal) + '</span></div></div>' +
      '<p class="chat-intro">' + U.esc(sc.intro) + '</p>' +
      '<div class="msgs" id="msgs" aria-live="polite">' + SC.msgs.map(msgHtml).join('') + '</div>' +
      '<div id="sc-end">' + (SC.done ? endHtml() : '') + '</div></div>' +
      '<div class="dock' + (tr ? '' : ' hide-tr') + (SC.done ? ' hide' : '') + '" id="dock"><div class="dock-in"><div class="choices" id="choices">' + choicesHtml() + '</div></div></div>';
  }

  function scrollEnd() {
    var h = document.documentElement.scrollHeight;
    window.scrollTo({ top: h, behavior: App.animations() ? 'smooth' : 'auto' });
  }
  function fitDock() {
    var d = document.getElementById('dock'), chat = document.getElementById('chat');
    if (d && chat) chat.style.paddingBottom = (SC && SC.done ? 30 : d.offsetHeight + 24) + 'px';
  }
  function push(m) {
    SC.msgs.push(m);
    var box = document.getElementById('msgs');
    if (box) { box.insertAdjacentHTML('beforeend', msgHtml(m)); scrollEnd(); }
  }
  function typing(on) {
    var box = document.getElementById('msgs');
    if (!box) return;
    var t = document.getElementById('typing');
    if (on && !t) {
      box.insertAdjacentHTML('beforeend', '<div class="msg npc typing" id="typing" aria-label="друкує"><span class="av" aria-hidden="true">' + SC.sc.npc.emoji + '</span><div class="bub"><i></i><i></i><i></i></div></div>');
      scrollEnd();
    } else if (!on && t) t.parentNode.removeChild(t);
  }
  function paintChoices() {
    var el = document.getElementById('choices');
    if (el) el.innerHTML = choicesHtml();
    var d = document.getElementById('dock');
    if (d) d.classList.toggle('hide', !!SC.done);
    fitDock();
    if (!SC.busy && !SC.done) scrollEnd();
  }
  function setProg() {
    var i = document.querySelector('#sc-nav .nav-prog i');
    if (i) i.style.width = pct() + '%';
  }

  function npcSay(es, ua, then) {
    SC.busy = true;
    paintChoices();
    typing(true);
    later(function () {
      typing(false);
      if (!SC.msgs.some(function (m) { return m.k === 'npc'; })) push({ k: 'who', name: SC.sc.npc.name });
      push({ k: 'npc', es: es, ua: ua, av: SC.sc.npc.emoji });
      if (st().settings.tts) TTS.speak(es);
      later(then || function () { SC.busy = false; paintChoices(); }, 300);
    }, Math.min(1500, 450 + es.length * 16));
  }
  function beginStep() {
    var stp = SC.sc.steps[SC.step];
    SC.used = {};
    npcSay(stp.npc, stp.ua, function () { SC.shown = SC.step; SC.busy = false; paintChoices(); });
  }
  function bestOk(stp) {
    var o = stp.options.filter(function (x) { return x.g === 'ok'; })[0];
    return o ? o.es : '';
  }
  // Складність кроку на шкалі рівня: центр рівня розділу; варіант «зрозуміло, але не дуже» дає менше.
  function stepItem(g) {
    var b = Learn.cefrCenter(chapter(SC.sc.chapter).cefr) - 0.3;
    return { b: g === 'meh' ? b - 0.6 : b, c: 0.34, d: 0.95 };
  }

  A.sceneChoose = function (el) {
    if (!SC || SC.busy || SC.done) return;
    var i = +el.getAttribute('data-i'), stp = SC.sc.steps[SC.step], o = stp && stp.options[i];
    if (!o || SC.used[i]) return;
    var s = st(), first = !SC.tried[SC.step];
    SC.tried[SC.step] = true;
    SC.busy = true;
    TTS.stop();
    push({ k: 'me', es: o.es, ua: o.ua, g: o.g });
    paintChoices();
    if (first) {
      Learn.update(s, stepItem(o.g), o.g !== 'wrong');
      SC.score += o.g === 'ok' ? 2 : o.g === 'meh' ? 1 : 0;
    }
    var xp = o.g === 'ok' ? (first ? Learn.XP.storyOk : Learn.XP.storyMeh) : o.g === 'meh' ? Learn.XP.storyMeh : 0;
    if (xp) { Learn.addXp(s, xp); SC.xp += xp; }
    var d = U.dayStr();
    if (s.days.indexOf(d) < 0) { s.days.push(d); s.days.sort(); }
    Store.save();
    later(function () {
      push({ k: 'note', g: o.g, why: o.why, better: o.g === 'meh' ? bestOk(stp) : '' });
      if (o.g === 'wrong') {
        SC.used[i] = true;
        if (o.r) { var w = splitR(o.r); later(function () { npcSay(w.es, w.ua); }, 500); }
        else later(function () { SC.busy = false; paintChoices(); }, 400);
        return;
      }
      var next = function () {
        SC.step++;
        setProg();
        if (SC.step >= SC.sc.steps.length) finish(); else beginStep();
      };
      if (o.r) { var r = splitR(o.r); later(function () { npcSay(r.es, r.ua, function () { later(next, 500); }); }, 650); }
      else later(next, 850);
    }, 420);
  };

  function finish() {
    var max = SC.sc.steps.length * 2, p = SC.score / max;
    var n = p >= 0.9 ? 3 : p >= 0.6 ? 2 : 1;
    var s = st(), prev = (s.story[SC.id] || {}).s || 0;
    s.story[SC.id] = { s: Math.max(prev, n), t: Date.now() };
    var bonus = n > prev ? Learn.XP.scene : 0;
    if (bonus) { Learn.addXp(s, bonus); SC.xp += bonus; }
    SC.stars = n; SC.prev = prev; SC.done = true; SC.busy = false;
    Store.save();
    push({ k: 'note', g: 'end', why: SC.sc.outro });
    paintChoices();
    later(function () {
      var end = document.getElementById('sc-end');
      if (end) { end.innerHTML = endHtml(); fitDock(); }
      later(scrollEnd, 120);
      if (n > prev) UI.hud(prev ? 'Новий рекорд: ' + n + ' ★' : 'Документ отримано!', '<span class="hud-emoji">' + SC.sc.doc.icon + '</span>', 1300);
    }, 500);
  }
  function passHtml(sc, r, slam) {
    var c = chapter(sc.chapter);
    return '<div class="pass" style="' + S.badgeBg(sc.doc.color) + '"><div class="ptop"><div><div class="pt">' + c.cefr + ' · ' + U.esc(sc.title) + '</div>' +
      '<h3 lang="es">' + U.esc(sc.doc.es) + '</h3></div><span class="pe" aria-hidden="true">' + sc.doc.icon + '</span></div>' +
      '<div class="pf"><div><span>Що це</span>' + U.esc(sc.doc.ua) + '</div><div><span>Отримано</span>' + U.fmtDate(r.t) + '</div></div>' +
      '<span class="stamp' + (slam ? ' stamp-slam' : '') + '" role="img" aria-label="Оцінка: ' + r.s + ' з 3 зірок">' + STAMP[r.s] + '</span></div>';
  }
  function endHtml() {
    var sc = SC.sc, i = idx(sc.id), nx = scenes()[i + 1];
    var phrases = (sc.phrases || []).map(function (ph) {
      return S.cell({ t: '<span lang="es">' + U.esc(ph[0]) + '</span>', s: U.esc(ph[1]), right: S.say(ph[0]) });
    }).join('');
    var acts = (nx ? S.btn('Далі: ' + U.esc(nx.title), 'sceneNext', 'primary', ' data-id="' + U.esc(nx.id) + '"', ICONS.play) : '') +
      (SC.stars < 3 ? S.btn('Пройти ще раз — на 3 ★', 'sceneRetry', nx ? 'ghost' : 'primary', '', ICONS.repeat) : '') +
      S.btn('Готово', 'done', 'ghost');
    return '<div class="doc-reward">' + passHtml(sc, { s: SC.stars, t: Date.now() }, true) + '</div>' +
      '<div class="sc-score">' + starsHtml(SC.stars) + '<span>' + (SC.stars === 3 ? 'Бездоганно!' : SC.stars === 2 ? 'Дуже добре!' : 'Сцену пройдено') + ' · +' + SC.xp + ' XP</span></div>' +
      S.group('Фрази зі сцени', phrases, 'Повторіть уголос — вони знадобляться в реальному житті.') +
      '<div class="wrap stack">' + acts + '</div>';
  }

  function afterScene() {
    if (!SC) return;
    Router.setGuard({ active: function () { return !!SC && !SC.done && SC.msgs.length > 2; }, prompt: exitPrompt });
    fitDock();
    if (SC.done) return;
    if (!SC.msgs.length) { later(beginStep, 350); return; }
    // Повернулися до сцени після перемальовування: продовжуємо з того самого кроку.
    if (SC.busy && !timers.length) {
      if (SC.shown === SC.step) { SC.busy = false; paintChoices(); }
      else beginStep();
    }
  }
  function exitPrompt() {
    UI.confirm('Вийти зі сцени?', 'Зірки й документ за цю сцену ви отримаєте, лише дійшовши до кінця. Бали за відповіді збережено.', 'Вийти', 'Залишитися')
      .then(function (yes) { if (yes) { clearTimers(); SC = null; Router.back(true); } });
  }
  A.sceneClose = function () {
    if (SC && !SC.done && SC.msgs.length > 2) { exitPrompt(); return; }
    clearTimers();
    Router.back(true);
  };
  A.sceneTr = function () {
    showTr = !trOn();
    ['chat', 'dock'].forEach(function (id) { var el = document.getElementById(id); if (el) el.classList.toggle('hide-tr', !showTr); });
    var b = document.getElementById('sc-tr');
    if (b) b.outerHTML = trBtn(showTr);
    fitDock();
  };
  A.sceneNext = function (el) { var sc = scene(el.getAttribute('data-id')); if (sc) start(sc); };
  A.sceneRetry = function () { if (SC) start(SC.sc); };

  // ---------- «Папка» документів ----------
  function renderWallet() {
    var s = st(), list = scenes();
    var passes = list.map(function (x, i) {
      var r = s.story[x.id], c = chapter(x.chapter), delay = ' style="animation-delay:' + (i * 0.04).toFixed(2) + 's"';
      if (!r || !r.s) {
        return '<div class="pass locked"' + delay + '><div class="ptop"><div><div class="pt">' + c.cefr + ' · ' + U.esc(c.title) + '</div><h3>' + U.esc(x.doc.ua) + '</h3></div>' +
          '<span class="pe" aria-hidden="true">🔒</span></div><div class="pf"><div><span>Як отримати</span>Сцена «' + U.esc(x.title) + '»</div></div></div>';
      }
      return passHtml(x, r, false).replace('<div class="pass"', '<div class="pass" data-act="passOpen" role="button" tabindex="0" aria-label="' + U.esc(x.doc.es + ' — ' + x.doc.ua) + '"')
        .replace('style="', 'style="animation-delay:' + (i * 0.04).toFixed(2) + 's;')
        .replace('</div></div><span class="stamp', '</div></div><button type="button" class="link pass-replay" data-act="scene" data-id="' + U.esc(x.id) + '">Пройти сцену ще раз</button><span class="stamp');
    }).join('');
    var dc = docsCount(s);
    return S.nav({ title: 'Папка', back: true, focus: true }) + '<div class="pg"><div class="wallet">' + passes + '</div>' +
      '<p class="note">' + dc.got + ' з ' + dc.total + ' документів. Торкніться документа, щоб розгорнути.</p></div>';
  }
  A.passOpen = function (el) {
    var was = el.classList.contains('open');
    Array.prototype.forEach.call(document.querySelectorAll('.pass.open'), function (x) { x.classList.remove('open'); });
    if (!was) el.classList.add('open');
  };

  function register() {
    Router.reg('story', { render: renderStory, tab: 'story', title: 'Історії' });
    Router.reg('scene', { render: renderScene, after: afterScene, modal: true, title: 'Історія', leave: function () { clearTimers(); TTS.stop(); } });
    Router.reg('wallet', { render: renderWallet, tab: true, title: 'Папка' });
  }

  return { actions: A, register: register, open: open, nextScene: nextScene, docsCount: docsCount, scenes: scenes, chapters: chapters };
})();
