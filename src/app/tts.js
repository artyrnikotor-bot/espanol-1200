/* Озвучка іспанських речень через Web Speech API (speechSynthesis).
   Якщо браузер не підтримує — кнопки 🔊 приховані (клас no-tts на <html>). */
var TTS = (function () {
  'use strict';
  var synth = null, voice = null, supported = false;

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
    voice = es.filter(function (v) { return norm(v.lang) === 'es-es'; })[0] || es[0] || null;
  }

  if (supported) {
    pick();
    try {
      if (synth.addEventListener) synth.addEventListener('voiceschanged', pick);
      else synth.onvoiceschanged = pick;
    } catch (e) { /* ignore */ }
  }

  function speak(text) {
    if (!supported || !text) return;
    try {
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = voice ? voice.lang.replace('_', '-') : 'es-ES';
      if (voice) u.voice = voice;
      u.rate = 0.85;
      if (synth.speaking || synth.pending) {
        synth.cancel();
        setTimeout(function () { try { synth.speak(u); } catch (e) { /* ignore */ } }, 80);
      } else {
        synth.cancel();
        synth.speak(u);
      }
    } catch (e) { /* ignore */ }
  }

  function stop() { try { if (synth) synth.cancel(); } catch (e) { /* ignore */ } }

  return { supported: supported, speak: speak, stop: stop };
})();
