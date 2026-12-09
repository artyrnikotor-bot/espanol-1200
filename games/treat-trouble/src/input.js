// Keyboard, mouse (drag or pointer lock), wheel and on-screen touch controls.

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyE',
]);

const isTyping = (el) => !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);

export class Input {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.capture = opts.capture || (() => false); // true while playing: swallow game keys
    this.keys = new Set();
    this.pressed = new Set();
    this.look = { dx: 0, dy: 0, wheel: 0 };
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.locked = false;
    this.lockFailures = 0;
    this.onKey = null; // (code, event) for one-shot shortcuts
    this.onUnlock = null;
    this.onTouchSeen = null;
    this.onCanvasClick = null;
    this.touch = { id: null, x: 0, y: 0, active: false, jump: false, jumpPressed: false, lookId: null, lx: 0, ly: 0 };

    window.addEventListener('keydown', (e) => {
      if (isTyping(e.target)) return;
      if (this.capture() && GAME_KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.pressed.add(e.code);
        if (this.onKey) this.onKey(e.code, e);
      }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') {
        this.dragging = true;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
      } else if (this.touch.lookId === null) {
        this.touch.lookId = e.pointerId;
        this.touch.lx = e.clientX;
        this.touch.ly = e.clientY;
        this.seeTouch();
      }
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        if (this.locked) {
          this.look.dx += e.movementX || 0;
          this.look.dy += e.movementY || 0;
        } else if (this.dragging) {
          this.look.dx += e.clientX - this.lastX;
          this.look.dy += e.clientY - this.lastY;
          this.lastX = e.clientX;
          this.lastY = e.clientY;
        }
      } else if (e.pointerId === this.touch.lookId) {
        this.look.dx += (e.clientX - this.touch.lx) * 1.5;
        this.look.dy += (e.clientY - this.touch.ly) * 1.5;
        this.touch.lx = e.clientX;
        this.touch.ly = e.clientY;
      }
    });
    const endPointer = (e) => {
      if (e.pointerType === 'mouse') this.dragging = false;
      if (e.pointerId === this.touch.lookId) this.touch.lookId = null;
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.look.wheel += e.deltaY * (e.deltaMode === 1 ? 30 : 1);
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    // pointer lock is only ever requested from a click
    canvas.addEventListener('click', (e) => {
      if (this.onCanvasClick) this.onCanvasClick(e);
    });

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === canvas;
      if (this.locked && !locked && this.onUnlock) this.onUnlock();
      this.locked = locked;
    });
    document.addEventListener('pointerlockerror', () => { this.lockFailures++; });

    this.bindTouch();
  }

  seeTouch() {
    if (this.onTouchSeen) this.onTouchSeen();
  }

  bindTouch() {
    const stick = document.getElementById('stick');
    const knob = document.getElementById('knob');
    const jump = document.getElementById('btn-jump');
    if (!stick || !knob || !jump) return;
    const t = this.touch;
    let cx = 0, cy = 0;
    const move = (e) => {
      const max = 52;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const l = Math.hypot(dx, dy);
      if (l > max) { dx *= max / l; dy *= max / l; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      t.x = dx / max;
      t.y = -dy / max;
    };
    stick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { stick.setPointerCapture(e.pointerId); } catch { /* older browsers */ }
      const r = stick.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
      t.id = e.pointerId;
      t.active = true;
      move(e);
      this.seeTouch();
    });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === t.id) move(e); });
    const release = (e) => {
      if (e.pointerId !== t.id) return;
      t.id = null;
      t.active = false;
      t.x = t.y = 0;
      knob.style.transform = '';
    };
    stick.addEventListener('pointerup', release);
    stick.addEventListener('pointercancel', release);
    jump.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      t.jump = true;
      t.jumpPressed = true;
      this.seeTouch();
    });
    const up = () => { t.jump = false; };
    jump.addEventListener('pointerup', up);
    jump.addEventListener('pointercancel', up);
    jump.addEventListener('pointerleave', up);
  }

  has(...codes) {
    for (const c of codes) if (this.keys.has(c)) return true;
    return false;
  }

  /** Movement in camera space: x = right, y = forward. */
  move() {
    let x = 0, y = 0;
    if (this.has('KeyW', 'ArrowUp')) y += 1;
    if (this.has('KeyS', 'ArrowDown')) y -= 1;
    if (this.has('KeyD', 'ArrowRight')) x += 1;
    if (this.has('KeyA', 'ArrowLeft')) x -= 1;
    if (this.touch.active) { x = this.touch.x; y = this.touch.y; }
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x, y, mag: Math.min(1, l) };
  }

  get sprint() {
    return this.has('ShiftLeft', 'ShiftRight') || (this.touch.active && Math.hypot(this.touch.x, this.touch.y) > 0.94);
  }

  get jumpHeld() {
    return this.has('Space') || this.touch.jump;
  }

  jumpPressed() {
    return this.pressed.has('Space') || this.touch.jumpPressed;
  }

  /** Camera turn from Q/E: +1 turns the view left, -1 right. */
  get turn() {
    return (this.has('KeyQ') ? 1 : 0) - (this.has('KeyE') ? 1 : 0);
  }

  takeLook() {
    const l = { ...this.look };
    this.look.dx = this.look.dy = this.look.wheel = 0;
    return l;
  }

  requestLock() {
    if (this.locked || this.lockFailures >= 2 || !this.canvas.requestPointerLock) return;
    try {
      const r = this.canvas.requestPointerLock();
      if (r && typeof r.catch === 'function') r.catch(() => { this.lockFailures++; });
    } catch {
      this.lockFailures++;
    }
  }

  releaseLock() {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
  }

  endFrame() {
    this.pressed.clear();
    this.touch.jumpPressed = false;
  }
}
