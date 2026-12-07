/* Розумні пояснення до відповідей.
   Замість «лінійного» «ваша відповідь / правильна відповідь» панель збирає з даних курсу:
   - повне речення з правильною відповіддю, переклад і озвучку;
   - чому саме ваш варіант не підходить і чому правильний — правильний;
   - правило з уроку (блок «Запам’ятай» потрібного розділу) і приклади з того самого розділу;
   - типову пастку, якщо ваша помилка є серед «Типових помилок» уроку;
   - історію: «тут ви вже помилялися», коли повторимо;
   - розбір усіх варіантів (за бажанням).
   Глибина підлаштовується під рівень: новачкам — переклад і правило простими словами,
   сильним учням на легкому питанні — коротке підтвердження з можливістю розгорнути. */
var Explain = (function () {
  'use strict';

  function sec(ref) {
    if (!ref) return null;
    var p = String(ref).split('#'), th = Engine.theory[p[0]];
    if (!th) return null;
    return (th.sections || []).filter(function (x) { return x.id === p[1]; })[0] || null;
  }
  function blocks(s, type) { return s ? (s.blocks || []).filter(function (b) { return b.type === type; }) : []; }

  function words(s) { return U.noAccents(U.normText(s)).split(' ').filter(function (w) { return w.length > 1; }); }

  // Приклади з розділу, де трапляється правильна відповідь (або хоча б її слова).
  function examplesFor(s, answer, max) {
    var ex = [];
    blocks(s, 'examples').forEach(function (b) { ex = ex.concat(b.items || []); });
    if (!ex.length) return [];
    var key = words(answer);
    var scored = ex.map(function (x, i) {
      var w = words(x.es), hit = 0;
      key.forEach(function (k) { if (w.indexOf(k) >= 0) hit++; });
      return { x: x, s: hit * 10 - i * 0.01 };
    }).sort(function (a, b) { return b.s - a.s; });
    var best = scored.filter(function (o) { return o.s > 0; }).slice(0, max || 2).map(function (o) { return o.x; });
    return best.length ? best : ex.slice(0, 1);
  }

  // Типова помилка з уроку, що збігається з обраним варіантом.
  function trapFor(s, picked) {
    var p = U.noAccents(U.normText(picked));
    var found = null;
    blocks(s, 'mistakes').forEach(function (b) {
      (b.items || []).forEach(function (m) {
        if (found) return;
        var w = U.noAccents(U.normText(m.wrong));
        if (w && (w === p || (p.length > 3 && w.indexOf(p) >= 0) || (w.length > 3 && p.indexOf(w) >= 0))) found = m;
      });
    });
    return found;
  }

  function ruleText(s) {
    var r = blocks(s, 'remember')[0];
    return r ? r.text : '';
  }

  // Яку глибину показати: full | normal | short.
  function depth(st, item, ok) {
    var mode = st.settings.explain;
    if (mode === 'full') return 'full';
    if (mode === 'short') return ok ? 'short' : 'normal';
    if (!ok) return 'full';
    var t = Learn.theta(st);
    if (t === null) return 'normal';
    var p = Learn.prob(t, item.b, item.c, item.d);
    return p > 0.9 ? 'short' : 'normal';
  }
  function beginner(st) { var t = Learn.theta(st); return t === null || t < -1.0; }

  function say(text, cls) {
    return '<button type="button" class="say' + (cls ? ' ' + cls : '') + '" data-act="say" data-say="' + U.esc(text) + '" aria-label="Озвучити: ' + U.esc(text) + '">' + ICONS.speaker + '</button>';
  }

  function head(kind, title, sub) {
    var ic = kind === 'ok' ? ICONS.checkDraw : kind === 'mid' ? ICONS.check : ICONS.cross;
    return '<div class="fb-head"><span class="fb-ic">' + ic + '</span><div><b>' + U.esc(title) + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div></div>';
  }

  var PRAISE = ['Правильно!', 'Чудово!', '¡Muy bien!', 'Так і є!', '¡Perfecto!', 'Точно!', '¡Exacto!'];
  var NOPE = ['Не зовсім', 'Майже, але ні', 'Тут пастка', 'Не цього разу'];
  function praise(seed) { return PRAISE[Math.abs(seed) % PRAISE.length]; }
  function nope(seed) { return NOPE[Math.abs(seed) % NOPE.length]; }

  // Підзаголовок: XP, коли повторимо, історія помилок.
  function meta(ctx) {
    var bits = [];
    if (ctx.xp) bits.push('+' + ctx.xp + ' XP');
    if (ctx.again) bits.push('ще раз наприкінці');
    else if (ctx.srs) bits.push(Learn.nextDueText(ctx.srs));
    return bits.join(' · ');
  }

  // ---------- пояснення до питань тем ----------
  function question(q, ans, ctx) {
    var st = Store.get();
    // Відповідь приходить як { v: 'ok' | 'no', pick } (старі виклики — { ok, pick }).
    var ok = ans.v ? ans.v === 'ok' : !!ans.ok, picked = ans.pick, skip = picked === 4;
    var item = ctx.item || {};
    var d = depth(st, item, ok);
    var s = sec(q.theory), secInfo = Engine.section(q.theory);
    var corr = q.answers[q.correct];
    var out = '<div class="fb ' + (ok ? 'fb-ok' : 'fb-bad') + '">';
    var seed = (q._n || 0) + (ctx.attempt || 0);
    out += head(ok ? 'ok' : 'bad', ok ? praise(seed) : (skip ? 'Нічого страшного' : nope(seed)), meta(ctx));
    out += '<div class="fb-body">';

    // Речення повністю + переклад + озвучка.
    var full = q.say || (/_{3,}/.test(q.question) ? U.filled(q.question, corr) : '');
    var tr = q.hint && !/^[«"]/.test(q.hint) ? q.hint : '';
    var errQ = Engine.isErrorQ(q);
    if (errQ) {
      // «Знайдіть помилку»: показуємо, як правильно, і що саме було не так.
      out += '<div class="fb-sec fb-say"><div><div class="es" lang="es">' + U.esc(q.say) + '</div><div class="ua">Так правильно. Помилка була в «<s lang="es">' + U.esc(corr) + '</s>»</div></div>' + say(q.say) + '</div>';
    } else if (q.type === 'es-ua' || q.type === 'ua-es') {
      var es = q.type === 'ua-es' ? corr : (q.say || '');
      var ua = q.type === 'ua-es' ? (quoted(q.question) || '') : corr;
      if (es) out += '<div class="fb-sec fb-say"><div><div class="es" lang="es">' + U.esc(es) + '</div><div class="ua">' + U.esc(ua) + '</div></div>' + say(es) + '</div>';
    } else if (full) {
      out += '<div class="fb-sec fb-say"><div><div class="es" lang="es">' + U.esc(full) + '</div>' + (tr ? '<div class="ua">' + U.esc(tr) + '</div>' : '') + '</div>' + say(q.say || full) + '</div>';
    }

    // Коучинг: історія цього питання.
    var a = st.answers[q.id];
    var coach = '';
    if (a) {
      if (ok && a.w > 0) coach = 'Раніше тут була помилка, а тепер — правильно. Саме так працює повторення!';
      else if (!ok && a.w > 1) coach = 'Це питання вже ' + a.w + ' ' + U.plural(a.w, 'раз', 'рази', 'разів') + ' давалося важко. Прочитайте правило нижче — ми повторимо його ' + (ctx.srs ? Learn.nextDueText(ctx.srs).replace('повторимо ', '') : 'згодом') + '.';
    }

    // Чому обраний варіант не підходить.
    if (!ok && !skip) {
      out += '<div class="fb-sec"><h4>' + ICONS.cross + (errQ ? 'У «' + U.esc(q.answers[picked]) + '» помилки немає' : 'Чому не «' + U.esc(q.answers[picked]) + '»') + '</h4><p>' + U.md(errQ ? errWhy(q.why[picked]) : q.why[picked]) + '</p></div>';
      var trap = trapFor(s, q.answers[picked]);
      if (trap) {
        out += '<div class="fb-sec"><h4>' + ICONS.warn + 'Типова пастка</h4><p><s lang="es">' + U.esc(trap.wrong) + '</s> → <b lang="es">' + U.esc(trap.right) + '</b>' + (trap.note ? '. ' + U.md(trap.note) : '') + '</p></div>';
      }
    }
    // Чому правильний — правильний.
    if (d !== 'short' || !ok) {
      var okTitle = errQ ? (ok ? 'Так, помилка саме тут' : 'Помилка тут: «' + U.esc(corr) + '»') : (ok ? 'Чому це правильно' : 'Правильно: «' + U.esc(corr) + '»');
      out += '<div class="fb-sec"><h4>' + ICONS.check + okTitle + '</h4><p>' + U.md(errQ ? errWhy(q.why[q.correct]) : q.why[q.correct]) + '</p></div>';
    }
    if (coach) out += '<div class="fb-sec"><p class="muted">' + U.esc(coach) + '</p></div>';

    // Правило з уроку і приклади.
    var rule = ruleText(s);
    var exs = examplesFor(s, corr, d === 'full' ? 2 : 1);
    var ruleHtml = rule ? '<div class="fb-rule"><h4>' + ICONS.bulb + (beginner(st) ? 'Правило простими словами' : 'Правило') + '</h4><p>' + U.md(rule) + '</p></div>' : '';
    var exHtml = exs.length ? '<div class="fb-sec"><h4>' + ICONS.book + 'Приклади</h4>' + exs.map(function (x) {
      return '<div class="fb-say" style="margin-top:4px"><div><div lang="es">' + U.esc(x.es) + '</div><div class="ua">' + U.esc(x.ua) + '</div></div>' + say(x.es) + '</div>';
    }).join('') + '</div>' : '';

    var more = '';
    if (d === 'short') {
      more += ruleHtml + exHtml;
    } else {
      out += ruleHtml;
      if (d === 'full') out += exHtml; else more += exHtml;
    }
    // Розбір усіх варіантів.
    var all = q.answers.map(function (txt, i) {
      var cls = i === q.correct ? 'ok' : (i === picked ? 'bad' : '');
      var ic = i === q.correct ? ICONS.check : (i === picked ? ICONS.cross : '');
      var label = errQ && i === q.correct
        ? '<s lang="es">' + U.esc(txt) + '</s> → <span lang="es">' + U.esc(q.say) + '</span>'
        : '<span' + (q.type === 'es-ua' ? '' : ' lang="es"') + '>' + U.esc(txt) + '</span>';
      return '<div class="fb-opt ' + cls + '"><b>' + ic + label + '</b><p>' + U.md(q.why[i]) + '</p></div>';
    }).join('');
    more += '<div class="fb-sec" style="border-top:0;margin-top:4px">' + all + '</div>';
    out += '<details class="fb-more"><summary>' + (d === 'short' ? 'Детальніше: правило і всі варіанти' : 'Розібрати всі варіанти') + '</summary>' + more + '</details>';
    out += '</div>';
    var links = '';
    if (secInfo) links += '<button type="button" class="chip" data-act="qtheory">' + ICONS.book + '<span>Урок: ' + U.esc(secInfo.title) + '</span></button>';
    if (links) out += '<div class="fb-links">' + links + '</div>';
    return out + '</div>';
  }

  // У «Знайдіть помилку» заголовок уже каже «помилки немає» / «помилка тут» — прибираємо повтор на початку пояснення.
  function errWhy(t) {
    var m = /^(Тут усе правильно|Помилка)\s*:\s*(.+)$/.exec(t || '');
    return m ? m[2].charAt(0).toUpperCase() + m[2].slice(1) : t;
  }

  function quoted(s) { var m = /«([^»]+)»/.exec(s || ''); return m ? m[1] : ''; }

  return { question: question, head: head, say: say, depth: depth, beginner: beginner, meta: meta, praise: praise, nope: nope, sec: sec, ruleText: ruleText };
})();
