/* Озвучка іспанських речень через Web Speech API (speechSynthesis).
   Швидкість — з налаштувань (звичайна / повільна) або явно (кнопка «черепаха»).
   iPhone дозволяє озвучку лише після дотику користувача, тому при першому дотику «розблоковуємо» її
   беззвучною реплікою — далі репліки персонажів в історіях і слова в картках звучать самі.
   Якщо браузер не підтримує озвучку — кнопки 🔊 приховані (клас no-tts на <html>). */
var TTS = (function () {
  'use strict';
  var synth = null, voice = null, supported = false, unlocked = false, playingBtn = null;

  try {
    synth = window.speechSynthesis || null;
    supported = !!synth && typeof window.SpeechSynthesisUtterance === 'function';
  } catch (e) { supported = false; }

  function norm(l) { return String(l || '').replace('_', '-').toLowerCase(); }

  function pick() {
    if (!supported) return;
    var list = [];
    try { list = synth.getVoices() || []; } catch (e) { list = []; }
    var es = list.filter(function (v) { return norm(v.lang).indexOf('es') === 0; });
    // Спершу іспанський варіант з Іспанії, потім будь-який іспанський; «покращені» голоси iOS — у пріоритеті.
    var esES = es.filter(function (v) { return norm(v.lang) === 'es-es'; });
    voice = esES.filter(function (v) { return /enhanced|premium|mónica|monica|paulina/i.test(v.name); })[0] || esES[0] || es[0] || null;
  }

  if (supported) {
    pick();
    try {
      if (synth.addEventListener) synth.addEventListener('voiceschanged', pick);
      else synth.onvoiceschanged = pick;
    } catch (e) { /* ignore */ }
  }

  function baseRate() {
    var s = window.Store && Store.get ? Store.get().settings : null;
    return s && s.ttsRate === 'slow' ? 0.68 : 0.9;
  }

  function mark(btn, on) {
    if (playingBtn && playingBtn !== btn) playingBtn.classList.remove('playing');
    playingBtn = on ? btn : null;
    if (btn && btn.classList) btn.classList.toggle('playing', !!on);
  }

  // speak(text, rate?, btn?) — btn пульсує, поки звучить.
  function speak(text, rate, btn) {
    if (!supported || !text) return;
    try {
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = voice ? voice.lang.replace('_', '-') : 'es-ES';
      if (voice) u.voice = voice;
      u.rate = typeof rate === 'number' ? rate : baseRate();
      if (btn) {
        u.onend = u.onerror = function () { mark(btn, false); };
        mark(btn, true);
      } else mark(null, false);
      if (synth.speaking || synth.pending) {
        synth.cancel();
        setTimeout(function () { try { synth.speak(u); } catch (e) { /* ignore */ } }, 80);
      } else {
        synth.cancel();
        synth.speak(u);
      }
    } catch (e) { /* ignore */ }
  }

  function stop() {
    mark(null, false);
    try { if (synth && (synth.speaking || synth.pending)) synth.cancel(); } catch (e) { /* ignore */ }
  }

  function unlock() {
    if (unlocked || !supported) return;
    unlocked = true;
    try {
      var u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      u.lang = 'es-ES';
      synth.speak(u);
    } catch (e) { /* ignore */ }
  }
  if (supported) {
    var once = function () {
      unlock();
      document.removeEventListener('touchend', once, true);
      document.removeEventListener('click', once, true);
    };
    document.addEventListener('touchend', once, true);
    document.addEventListener('click', once, true);
  }

  return { supported: supported, speak: speak, stop: stop, unlock: unlock };
})();
