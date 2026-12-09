// DOM side of the game: HUD chips, floating score pops, banners and the three cards.
import { formatTime } from './util.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const IDS = [
  'hud', 'score', 'score-chip', 'lives', 'level', 'time', 'hint', 'btn-pause', 'mute', 'pops', 'flash', 'banner', 'warn',
  'start', 'pause', 'over', 'dog-name', 'btn-play', 'best-start', 'webgl-error', 'btn-resume', 'btn-restart', 'btn-menu',
  'opt-music', 'opt-sound', 'over-title', 'over-reason', 'over-score', 'over-label', 'over-stats', 'over-best',
  'btn-again', 'btn-over-menu', 'touch', 'pin',
];

function icon(id) {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVGNS, 'use');
  use.setAttribute('href', `#${id}`);
  svg.appendChild(use);
  return svg;
}

/** Re-triggers a CSS animation that is driven by a class. */
function restartAnim(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

export class UI {
  constructor() {
    this.el = {};
    for (const id of IDS) this.el[id.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = document.getElementById(id);
    this.hearts = [];
    this.maxLives = 0;
    this.shownSecond = -1;
    this.shownLevel = -1;
    this.hintTimer = 0;
    this.warnOn = false;
    this.pinOn = false;
  }

  setLives(n, max) {
    if (max !== this.maxLives) {
      this.el.lives.textContent = '';
      this.hearts = [];
      for (let i = 0; i < max; i++) {
        const h = icon('heart');
        this.el.lives.appendChild(h);
        this.hearts.push(h);
      }
      this.maxLives = max;
    }
    this.hearts.forEach((h, i) => h.classList.toggle('lost', i >= n));
    this.el.lives.setAttribute('aria-label', `Lives: ${n} of ${max}`);
  }

  setScore(n, bump = false) {
    this.el.score.textContent = String(n);
    if (bump) restartAnim(this.el.scoreChip, 'bump');
  }

  setTime(t, level) {
    const s = Math.floor(t);
    if (s !== this.shownSecond) {
      this.shownSecond = s;
      this.el.time.textContent = formatTime(t);
    }
    if (level !== this.shownLevel) {
      this.shownLevel = level;
      this.el.level.textContent = `Lv ${level}`;
    }
  }

  /** A floating "+1" (or "-1") at a screen position. */
  pop(x, y, text, bad = false) {
    const d = document.createElement('div');
    d.className = bad ? 'pop bad' : 'pop';
    d.textContent = text;
    d.style.left = `${x}px`;
    d.style.top = `${y}px`;
    this.el.pops.appendChild(d);
    const kill = () => d.remove();
    d.addEventListener('animationend', kill, { once: true });
    setTimeout(kill, 1500);
  }

  flash(deadly) {
    const f = this.el.flash;
    f.classList.remove('on', 'deadly');
    void f.offsetWidth;
    f.classList.add(deadly ? 'deadly' : 'on');
  }

  banner(text, sub = '') {
    const b = this.el.banner;
    b.textContent = text;
    if (sub) {
      const s = document.createElement('small');
      s.textContent = sub;
      b.appendChild(s);
    }
    restartAnim(b, 'show');
  }

  showWarn(x, y) {
    const w = this.el.warn;
    w.style.left = `${x}px`;
    w.style.top = `${y}px`;
    if (!this.warnOn) {
      w.classList.add('on');
      this.warnOn = true;
    }
  }

  hideWarn() {
    if (!this.warnOn) return;
    this.el.warn.classList.remove('on');
    this.warnOn = false;
  }

  /** Marks where the owner is when they are off screen or behind a wall. */
  showPin(x, y) {
    const p = this.el.pin;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    if (!this.pinOn) {
      p.classList.add('on');
      this.pinOn = true;
    }
  }

  hidePin() {
    if (!this.pinOn) return;
    this.el.pin.classList.remove('on');
    this.pinOn = false;
  }

  /** 'start' | 'pause' | 'over' | null */
  show(screen) {
    for (const k of ['start', 'pause', 'over']) this.el[k].hidden = k !== screen;
  }

  hud(visible) {
    this.el.hud.hidden = !visible;
  }

  touch(visible) {
    this.el.touch.hidden = !visible;
  }

  setMuted(m) {
    const b = this.el.mute;
    b.querySelector('use').setAttribute('href', m ? '#i-mute' : '#i-sound');
    b.setAttribute('aria-pressed', String(m));
    b.title = m ? 'Sound off (M)' : 'Sound on (M)';
    this.el.optSound.checked = !m;
  }

  setMusic(on) {
    this.el.optMusic.checked = on;
  }

  showHint() {
    const h = this.el.hint;
    h.classList.remove('fade');
    clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => h.classList.add('fade'), 9000);
  }

  ready() {
    const p = this.el.btnPlay;
    p.disabled = false;
    p.textContent = 'Play';
  }

  webglFailed() {
    this.el.webglError.hidden = false;
    this.el.btnPlay.textContent = '3D not available';
  }

  setBest(best) {
    const p = this.el.bestStart;
    p.hidden = !(best > 0);
    if (p.hidden) return;
    const b = document.createElement('b');
    b.textContent = String(best);
    p.replaceChildren('Best so far: ', b, best === 1 ? ' treat' : ' treats');
  }

  gameOver({ title, reason, score, stats, newBest }) {
    const e = this.el;
    e.overTitle.textContent = title;
    e.overReason.textContent = reason;
    e.overScore.textContent = String(score);
    e.overLabel.textContent = score === 1 ? 'treat caught' : 'treats caught';
    e.overStats.textContent = stats;
    e.overBest.hidden = !newBest;
    this.show('over');
  }
}
