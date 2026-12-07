/* Генератор відмінювання іспанських дієслів і розбір помилок у формах.
   Форми будуються за правилами (закінчення, чергування в основі, зміни правопису c→qu, g→gu, z→c, g→j, gu→g,
   основи на голосну: leyó, leímos) плюс винятки з data/verbs.js. */
var Conj = (function () {
  'use strict';

  var P_ES = ['yo', 'tú', 'él / ella / usted', 'nosotros', 'vosotros', 'ellos / ellas / ustedes'];
  var P_SHORT = ['yo', 'tú', 'él', 'nosotros', 'vosotros', 'ellos'];
  var P_UA = ['я', 'ти', 'він / вона / Ви', 'ми', 'ви (кілька друзів)', 'вони / Ви (кільком)'];
  var IMP_P = [null, 'tú', 'usted', 'nosotros', 'vosotros', 'ustedes'];
  var REFL = ['me', 'te', 'se', 'nos', 'os', 'se'];
  var HABER = ['he', 'has', 'ha', 'hemos', 'habéis', 'han'];

  var TENSES = [
    { id: 'pres', name: 'Presente', ua: 'теперішній час', lvl: 'A1', b: -0.9,
      rule: 'Presente: відкидаємо -ar / -er / -ir і додаємо закінчення.\n-ar: o, as, a, amos, áis, an · -er: o, es, e, emos, éis, en · -ir: o, es, e, imos, ís, en.',
      use: 'що відбувається зараз або зазвичай' },
    { id: 'perf', name: 'Pretérito perfecto', ua: 'минулий, пов’язаний із теперішнім', lvl: 'A2', b: 0.1,
      rule: 'Perfecto = haber у presente (he, has, ha, hemos, habéis, han) + дієприкметник: -ar → -ado, -er/-ir → -ido.',
      use: 'сьогодні, цього тижня, «вже», «ніколи», досвід у житті' },
    { id: 'pret', name: 'Pretérito indefinido', ua: 'минулий завершений', lvl: 'A2', b: 0.5,
      rule: 'Indefinido — завершена дія в минулому.\n-ar: é, aste, ó, amos, asteis, aron · -er/-ir: í, iste, ió, imos, isteis, ieron.',
      use: 'вчора, минулого року, у 2019-му — дія завершилася' },
    { id: 'impf', name: 'Pretérito imperfecto', ua: 'минулий тривалий', lvl: 'A2', b: 0.6,
      rule: 'Imperfecto — тло, звички й описи в минулому.\n-ar: aba, abas, aba, ábamos, abais, aban · -er/-ir: ía, ías, ía, íamos, íais, ían. Неправильних лише три: ser, ir, ver.',
      use: 'раніше, у дитинстві, коли… — що бувало регулярно або тривало' },
    { id: 'fut', name: 'Futuro simple', ua: 'майбутній час', lvl: 'B1', b: 0.9,
      rule: 'Futuro: до інфінітива додаємо é, ás, á, emos, éis, án. Деякі дієслова мають особливу основу: tendr-, har-, dir-, podr-, saldr-…',
      use: 'завтра, наступного року; також припущення: Serán las tres — «напевно, третя»' },
    { id: 'cond', name: 'Condicional', ua: 'умовний спосіб («б»)', lvl: 'B1', b: 1.3,
      rule: 'Condicional: та сама основа, що й у futuro, + ía, ías, ía, íamos, íais, ían.',
      use: 'що було б; ввічливе прохання: ¿Podría…?' },
    { id: 'subj', name: 'Presente de subjuntivo', ua: 'суб’юнктив', lvl: 'B1', b: 1.8,
      rule: 'Subjuntivo: беремо форму «yo» в presente без -o і додаємо «протилежні» закінчення: -ar → e, es, e, emos, éis, en; -er/-ir → a, as, a, amos, áis, an.',
      use: 'після бажань, емоцій, сумнівів: quiero que, ojalá, es importante que' },
    { id: 'imper', name: 'Imperativo', ua: 'наказовий спосіб', lvl: 'A2', b: 1.0,
      rule: 'Imperativo: tú — як «він» у presente (habla), vosotros — інфінітив із -d замість -r (hablad); usted, nosotros, ustedes — форми subjuntivo (hable, hablemos, hablen).',
      use: 'прохання, поради, інструкції' }
  ];
  var TBY = {};
  TENSES.forEach(function (t) { TBY[t.id] = t; });

  var verbs = [], byV = {};
  function init() {
    verbs = ((window.COURSE && COURSE.verbs) || []).filter(function (v) { return v && typeof v.v === 'string'; });
    byV = {};
    verbs.forEach(function (v) { byV[v.v] = v; });
  }

  function parts(vb) {
    var inf = vb.v, refl = /se$/.test(inf) && inf.length > 4;
    if (refl) inf = inf.slice(0, -2);
    var end = inf.slice(-2).replace('í', 'i');
    return { inf: inf, end: end, stem: inf.slice(0, -2), refl: refl };
  }

  // Правопис на стику основи й закінчення.
  var NAIVE = false;   // лише для irregularity(): форма без правописних змін
  function join(stem, ending, inf) {
    var f = ending.charAt(0);
    if (NAIVE) return stem + ending;
    if ((f === 'e' || f === 'é') && /ar$/.test(inf)) {
      if (/c$/.test(stem)) stem = stem.slice(0, -1) + 'qu';
      else if (/g$/.test(stem)) stem = stem.slice(0, -1) + 'gu';
      else if (/z$/.test(stem)) stem = stem.slice(0, -1) + 'c';
    }
    if ((f === 'o' || f === 'a' || f === 'á' || f === 'ó') && /(er|ir|ír)$/.test(inf)) {
      if (/gu$/.test(stem) && /guir$/.test(inf)) stem = stem.slice(0, -1);
      else if (/g$/.test(stem) && /g(er|ir)$/.test(inf)) stem = stem.slice(0, -1) + 'j';
    }
    return stem + ending;
  }

  function changeStem(stem, kind, weak) {
    if (!kind) return stem;
    var from = kind.charAt(0), to = weak ? (from === 'e' ? 'i' : 'u') : kind.split('>')[1];
    var i = stem.lastIndexOf(from);
    return i < 0 ? stem : stem.slice(0, i) + to + stem.slice(i + 1);
  }

  var END = {
    pres: { ar: ['o', 'as', 'a', 'amos', 'áis', 'an'], er: ['o', 'es', 'e', 'emos', 'éis', 'en'], ir: ['o', 'es', 'e', 'imos', 'ís', 'en'] },
    pret: { ar: ['é', 'aste', 'ó', 'amos', 'asteis', 'aron'], er: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'], ir: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'] },
    impf: { ar: ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'], er: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'], ir: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'] },
    subj: { ar: ['e', 'es', 'e', 'emos', 'éis', 'en'], er: ['a', 'as', 'a', 'amos', 'áis', 'an'], ir: ['a', 'as', 'a', 'amos', 'áis', 'an'] }
  };
  var FUT = ['é', 'ás', 'á', 'emos', 'éis', 'án'];
  var COND = ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'];
  var STRONG = ['e', 'iste', 'o', 'imos', 'isteis', 'ieron'];

  function vowelStem(p) { return p.end !== 'ar' && /[aeo]$/.test(p.stem); }

  // opts.plain — «як правильне дієслово» (без винятків і чергувань) — для розбору помилок.
  function raw(vb, tense, opts) {
    opts = opts || {};
    var p = parts(vb), plain = !!opts.plain, noStem = plain || !!opts.noStem;
    var st = noStem ? null : vb.stem;
    var E, out;
    switch (tense) {
      case 'pres':
        if (!plain && vb.pres) return vb.pres.slice();
        E = END.pres[p.end];
        out = E.map(function (e, i) {
          var s = (i === 3 || i === 4) ? p.stem : changeStem(p.stem, st);
          return join(s, e, p.inf);
        });
        if (!plain && vb.yo) out[0] = vb.yo;
        return out;
      case 'pret':
        if (!plain && Array.isArray(vb.pret)) return vb.pret.slice();
        if (!plain && typeof vb.pret === 'string') {
          var s0 = vb.pret;
          return STRONG.map(function (e, i) {
            if (i === 5 && /j$/.test(s0)) return s0 + 'eron';
            if (i === 2 && /c$/.test(s0)) return s0.slice(0, -1) + 'zo';
            return s0 + e;
          });
        }
        if (!plain && vowelStem(p)) {
          return ['í', 'íste', 'yó', 'ímos', 'ísteis', 'yeron'].map(function (e) { return p.stem + e; });
        }
        E = END.pret[p.end];
        return E.map(function (e, i) {
          var s = p.stem;
          if (p.end === 'ir' && st && (i === 2 || i === 5)) s = changeStem(p.stem, st, true);
          return join(s, e, p.inf);
        });
      case 'impf':
        if (!plain && vb.impf) return vb.impf.slice();
        return END.impf[p.end].map(function (e) { return p.stem + e; });
      case 'fut':
        return FUT.map(function (e) { return (!plain && vb.fut ? vb.fut : p.inf) + e; });
      case 'cond':
        return COND.map(function (e) { return (!plain && vb.fut ? vb.fut : p.inf) + e; });
      case 'subj':
        if (!plain && vb.subj) return vb.subj.slice();
        var yo = plain ? p.stem + 'o' : raw(vb, 'pres', { noStem: noStem })[0];
        var sy = yo.replace(/o$/, '');
        // правопис для -ger/-guir у формі yo вже врахований (elijo → elij-, sigo → sig-)
        E = END.subj[p.end];
        return E.map(function (e, i) {
          var s = sy;
          if (i === 3 || i === 4) {
            // неправильна форма yo (tengo, conozco, oigo, veo) дає основу всім особам: tengamos, veamos
            if (!plain && (vb.yo || vb.pres)) s = sy;
            else if (st) s = p.end === 'ir' ? changeStem(p.stem, st, true) : p.stem;
            else s = p.stem;
            return join(s, e, p.inf);
          }
          // основа з форми yo могла вже змінити правопис (busc-, empiez-) — join доробить c→qu тощо
          return join(s, e, p.inf);
        });
      case 'perf':
        var pp = participle(vb, plain);
        return HABER.map(function (h) { return h + ' ' + pp; });
      case 'imper':
        if (vb.noImp || p.refl) return null;
        var pres = raw(vb, 'pres', opts), subj = raw(vb, 'subj', opts);
        var inf = p.inf;
        return [null, (!plain && vb.tu) ? vb.tu : pres[2], subj[2], (!plain && vb.impNos) ? vb.impNos : subj[3], inf.slice(0, -1) + 'd', subj[5]];
    }
    return null;
  }

  function participle(vb, plain) {
    var p = parts(vb);
    if (!plain && vb.pp) return vb.pp;
    if (!plain && vowelStem(p)) return p.stem + 'ído';
    return p.stem + (p.end === 'ar' ? 'ado' : 'ido');
  }

  // Повні форми (зі зворотними займенниками).
  function forms(vb, tense) {
    if (typeof vb === 'string') vb = byV[vb];
    if (!vb) return null;
    var f = raw(vb, tense);
    if (!f) return null;
    if (parts(vb).refl) f = f.map(function (x, i) { return x === null ? null : REFL[i] + ' ' + x; });
    return f;
  }
  function form(vb, tense, person) { var f = forms(vb, tense); return f ? f[person] : null; }

  // Форми відрізняються лише правописом, який зберігає вимову: c→qu, g→gu, z→c, g→j, gu→g, c→z, i→y
  // (busqué, llegué, empecé, cojo, sigo, venzo, leyó) або зниклим наголосом (vio, dio).
  // Доданий наголос (dé, esté, envío) — це вже особлива форма.
  var SPELL = [['qu', 'c'], ['gu', 'g'], ['c', 'z'], ['j', 'g'], ['g', 'gu'], ['z', 'c'], ['y', 'i']];
  // Наголос, доданий лише щоб розбити дифтонг (leíste, leímos, oímos), — теж правопис.
  function hiatusOnly(real, plain) {
    for (var i = 0; i < real.length; i++) {
      if (real[i] === plain[i] || !/[áéíóú]/.test(real[i])) continue;
      if (!/[íú]/.test(real[i]) || !(/[aeoáéó]/.test(real[i - 1] || '') || /[aeoáéó]/.test(real[i + 1] || ''))) return false;
    }
    return true;
  }
  function spellingOnly(real, plain) {
    var a = U.noAccents(real), b = U.noAccents(plain);
    if (a === b) return real.length === plain.length && hiatusOnly(real, plain);
    var i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    var j = 0;
    while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    var x = a.slice(i, a.length - j), y = b.slice(i, b.length - j);
    return SPELL.some(function (p) { return p[0] === x && p[1] === y; });
  }

  // Чим ця форма відрізняється від «правильного» дієслова.
  function irregularity(vb, tense, person) {
    if (typeof vb === 'string') vb = byV[vb];
    var real = raw(vb, tense), plainF = raw(vb, tense, { plain: true }), noStemF = raw(vb, tense, { noStem: true });
    if (!real) return null;
    var naiveF;
    NAIVE = true;
    try { naiveF = raw(vb, tense, { plain: true }); } finally { NAIVE = false; }
    var idx = person == null ? [0, 1, 2, 3, 4, 5] : [person];
    var kind = 'regular';
    idx.forEach(function (i) {
      if (real[i] === null || real[i] === undefined) return;
      if (real[i] === plainF[i]) {
        if (naiveF && naiveF[i] && naiveF[i] !== real[i] && kind === 'regular') kind = 'spelling';   // busqué, llegué, empecé
        return;
      }
      // Без чергування форма стає правильною — отже, це лише чергування в основі.
      // Інакше (власна таблиця форм, особлива форма yo, сильна основа) — неправильна, якщо не лише правопис.
      var k = noStemF && noStemF[i] !== real[i] && plainF[i] === noStemF[i] ? 'stem' : 'irregular';
      if (k !== 'stem' && spellingOnly(real[i], plainF[i])) k = 'spelling';
      var rank = { regular: 0, spelling: 1, stem: 2, irregular: 3 };
      if (rank[k] > rank[kind]) kind = k;
    });
    return kind;
  }

  function difficulty(vb, tense, person, mode) {
    if (typeof vb === 'string') vb = byV[vb];
    var t = TBY[tense];
    var b = t ? t.b : 0;
    var ir = irregularity(vb, tense, person);
    b += { regular: 0, spelling: 0.15, stem: 0.25, irregular: 0.45 }[ir] || 0;
    if (vb.lvl === 'A2') b += 0.15;
    if (person === 4) b += 0.15;
    if (parts(vb).refl) b += 0.1;
    if (mode === 'i') b += 0.35;
    return Math.round(b * 100) / 100;
  }

  // Речення-рамка для завдання: «Ayer yo ___ (hablar)».
  var FRAMES = {
    pres: ['Normalmente', 'Ahora', 'Todos los días', 'Casi siempre'],
    perf: ['Hoy', 'Esta semana', 'Este año', 'Esta mañana'],
    pret: ['Ayer', 'El año pasado', 'En 2019', 'Anoche'],
    impf: ['Antes', 'En aquella época', 'Cuando vivíamos allí,', 'Hace años'],
    fut: ['Mañana', 'El año que viene', 'Pronto', 'El lunes'],
    cond: ['Con más tiempo,', 'En tu lugar,', 'Con más dinero,', 'Sin coche,'],
    subj: ['Es importante que', 'Ojalá', 'Es posible que', 'Es mejor que']
  };
  var FRAME_UA = {
    pres: 'зазвичай / зараз', perf: 'сьогодні, цього тижня', pret: 'вчора, минулого року',
    impf: 'раніше, бувало', fut: 'завтра, згодом', cond: 'за інших умов (б)', subj: 'після «важливо, щоб…», «хоч би…»'
  };
  function frame(vb, tense, person, seed) {
    if (typeof vb === 'string') vb = byV[vb];
    var inf = vb.v;
    if (tense === 'imper') return { before: '¡', after: '!', who: IMP_P[person], inf: inf };
    var list = FRAMES[tense] || [''];
    var f = list[Math.abs(seed || 0) % list.length];
    var pr = P_SHORT[person];
    if (pr === 'él' && seed % 3 === 1) pr = 'ella';
    if (pr === 'ellos' && seed % 3 === 1) pr = 'ellas';
    if (pr === 'nosotros' && seed % 4 === 1) pr = 'nosotras';
    return { before: f + ' ' + pr, after: '', who: pr, inf: inf };
  }

  // ---------- розбір відповіді ----------
  function cleanInput(s) {
    var t = U.normText(s);
    t = t.replace(/^(yo|tu|tú|el|él|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes)\s+/, '');
    return t;
  }
  // Повертає { verdict: 'ok'|'accent'|'no', kind, html }.
  function analyze(vbName, tense, person, input) {
    var vb = byV[vbName], all = forms(vb, tense), target = all[person];
    var inp = cleanInput(input), tgt = U.normText(target);
    var refl = parts(vb).refl;
    var res = { verdict: 'no', kind: 'wrong', target: target, notes: [] };
    if (!inp) { res.kind = 'empty'; return res; }
    if (inp === tgt) { res.verdict = 'ok'; res.kind = 'ok'; return res; }
    var plainInp = U.noAccents(inp);
    // Інша особа того самого часу?
    var persons = P_UA, otherP = -1;
    all.forEach(function (f, i) { if (f !== null && i !== person && U.normText(f) === inp) otherP = i; });
    if (U.noAccents(tgt) === plainInp) {
      res.verdict = 'accent'; res.kind = 'accent';
      // Наголос розрізняє форми: hablo («я говорю») / habló («він говорив»).
      var clash = findForm(vb, inp, tense, person, true);
      res.notes.push(clash
        ? 'Без наголосу це вже інша форма: **' + clash.form + '** — ' + clash.desc + '. Тут потрібно **' + target + '**.'
        : 'Слово правильне, але з наголосом: **' + target + '**. В іспанській наголос пишеться обов’язково.');
      return res;
    }
    if (refl) {
      var bare = U.normText(target.split(' ').slice(1).join(' '));
      if (inp === bare) { res.kind = 'refl'; res.notes.push('Форма правильна, але бракує зворотного займенника: **' + target + '**. Дієслово ' + vb.v + ' — зворотне (-se), займенник змінюється за особою: me, te, se, nos, os, se.'); return res; }
    }
    if (otherP >= 0) {
      res.kind = 'person';
      res.notes.push('«' + input.trim() + '» — це форма для **' + (tense === 'imper' ? IMP_P[otherP] : P_ES[otherP]) + '** (' + persons[otherP] + '). Для **' + (tense === 'imper' ? IMP_P[person] : P_ES[person]) + '** потрібно: **' + target + '**.');
      return res;
    }
    var other = findForm(vb, inp, null, person);
    if (other && other.tense !== tense) {
      res.kind = 'tense';
      res.notes.push('«' + input.trim() + '» — це ' + other.desc + '. А тут ' + TBY[tense].name + ' (' + TBY[tense].ua + '): **' + target + '**.');
      return res;
    }
    var plainF = raw(vb, tense, { plain: true }), noStemF = raw(vb, tense, { noStem: true });
    if (plainF && plainF[person] && inp === U.normText(refl ? REFL[person] + ' ' + plainF[person] : plainF[person])) {
      if (vb.stem && noStemF && noStemF[person] !== raw(vb, tense)[person] && noStemF[person] === plainF[person]) {
        res.kind = 'stem';
        res.notes.push('Тут потрібне чергування **' + vb.stem.replace('>', '→') + '**: **' + target + '**. Голосна змінюється лише під наголосом, тому nosotros і vosotros — без змін.');
      } else {
        res.kind = 'regularized';
        res.notes.push('Ви відмінили ' + vb.v + ' як правильне дієслово, але в цій формі воно неправильне: **' + target + '**.' + irrNote(vb, tense));
      }
      return res;
    }
    if (noStemF && noStemF[person] && vb.stem && inp === U.normText(refl ? REFL[person] + ' ' + noStemF[person] : noStemF[person])) {
      res.kind = 'stem';
      res.notes.push('Не забудьте чергування **' + vb.stem.replace('>', '→') + '**: **' + target + '**.');
      return res;
    }
    if (U.lev(plainInp, U.noAccents(tgt)) === 1 && tgt.length >= 5) {
      res.kind = 'typo';
      res.notes.push('Майже: різниця в одній літері. Правильно — **' + target + '**.');
      return res;
    }
    res.notes.push('Правильна форма: **' + target + '**.' + irrNote(vb, tense));
    return res;
  }

  // Знайти, якій формі дієслова відповідає введене (для пояснення «це форма такого-то часу»).
  // Пропускаємо саму цільову форму (exTense + exPerson). exact — порівнювати з наголосами як є.
  function findForm(vb, inp, exTense, exPerson, exact) {
    for (var t = 0; t < TENSES.length; t++) {
      var T = TENSES[t];
      var f = forms(vb, T.id);
      if (!f) continue;
      for (var i = 0; i < 6; i++) {
        if (f[i] === null) continue;
        if (T.id === exTense && i === exPerson) continue;
        var cand = U.normText(f[i]);
        if (exact ? cand === inp : cand === inp) {
          var who = T.id === 'imper' ? IMP_P[i] : P_ES[i];
          return { tense: T.id, person: i, form: f[i], desc: 'форма ' + T.name + ' для «' + who + '»' };
        }
      }
    }
    return null;
  }

  function irrNote(vb, tense) {
    var notes = [];
    if (tense === 'pres' && vb.yo) notes.push('У presente неправильна форма yo: **' + vb.yo + '**.');
    if (tense === 'subj' && vb.yo && !vb.subj) notes.push('Subjuntivo будується від форми yo: ' + vb.yo + ' → **' + vb.yo.replace(/o$/, 'a') + '**…');
    if (tense === 'pret' && typeof vb.pret === 'string') notes.push('Indefinido має особливу основу **' + vb.pret + '-** і закінчення без наголосу: -e, -iste, -o, -imos, -isteis, -' + (/j$/.test(vb.pret) ? 'eron' : 'ieron') + '.');
    if ((tense === 'fut' || tense === 'cond') && vb.fut) notes.push('Особлива основа: **' + vb.fut + '-**.');
    if (tense === 'perf' && vb.pp) notes.push('Неправильний дієприкметник: **' + vb.pp + '**.');
    if (tense === 'imper' && vb.tu) notes.push('Наказовий для tú — коротка форма: **' + vb.tu + '**.');
    if (vb.stem && (tense === 'pres' || tense === 'subj')) notes.push('Чергування ' + vb.stem.replace('>', '→') + ' під наголосом.');
    if (vb.stem && tense === 'pret' && parts(vb).end === 'ir') notes.push('Дієслова на -ir із чергуванням змінюють основу в 3-й особі: ' + raw(vb, 'pret')[2] + ', ' + raw(vb, 'pret')[5] + '.');
    return notes.length ? ' ' + notes.join(' ') : '';
  }

  // Неправильні варіанти для вибору з чотирьох — правдоподібні: інша особа, інший час, «правильна» форма.
  function distractors(vbName, tense, person) {
    var vb = byV[vbName], all = forms(vb, tense), target = all[person], out = [];
    function add(x) { if (x && x !== target && out.indexOf(x) < 0 && U.normText(x) !== U.normText(target)) out.push(x); }
    var plainF = raw(vb, tense, { plain: true });
    if (plainF && plainF[person] && plainF[person] !== raw(vb, tense)[person]) add(parts(vb).refl ? REFL[person] + ' ' + plainF[person] : plainF[person]);
    var near = person === 0 ? [2, 1] : person === 2 ? [0, 5] : person === 1 ? [2, 4] : person === 3 ? [4, 5] : person === 4 ? [3, 1] : [2, 3];
    near.forEach(function (i) { add(all[i]); });
    var alt = { pres: ['pret', 'subj'], perf: ['pret', 'pres'], pret: ['impf', 'pres'], impf: ['pret', 'cond'], fut: ['cond', 'pres'], cond: ['fut', 'impf'], subj: ['pres', 'imper'], imper: ['pres', 'subj'] }[tense];
    alt.forEach(function (t) { var f = forms(vb, t); if (f && f[person]) add(f[person]); });
    all.forEach(function (f) { add(f); });
    return U.shuffle(out).slice(0, 3);
  }

  function tense(id) { return TBY[id] || null; }
  function verb(v) { return byV[v] || null; }

  return {
    init: init, TENSES: TENSES, tense: tense, verb: verb, list: function () { return verbs; },
    P_ES: P_ES, P_UA: P_UA, IMP_P: IMP_P, FRAME_UA: FRAME_UA,
    forms: forms, form: form, participle: participle, irregularity: irregularity, difficulty: difficulty,
    frame: frame, analyze: analyze, distractors: distractors, findForm: findForm
  };
})();
