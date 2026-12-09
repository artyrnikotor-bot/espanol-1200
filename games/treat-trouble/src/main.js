// Treat Trouble: a cozy 3D arcade game. Catch the snacks, dodge the sharp stuff.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildHouse } from './house.js';
import { Dog } from './dog.js';
import { Owner } from './owner.js';
import { Items, TYPES, FOODS, HAZARDS } from './items.js';
import { Effects } from './effects.js';
import { FollowCam } from './camera.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { UI } from './ui.js';
import { clamp, damp, rand, pick, store, formatTime } from './util.js';
import { raycastBoxes } from './physics.js';

const KEY_BEST = 'treat-trouble:best';
const KEY_NAME = 'treat-trouble:name';
const MAX_LIVES = 3;
const INVULN = 1.6;
const STEP = 1 / 120;
const LEVEL_SECONDS = 25;
const LEVEL_LINES = ['', 'The bag is leaking faster', 'Snacks fly further', 'Busy, busy owner', 'Chaos in the house'];
const MILESTONES = [10, 25, 50, 75, 100, 150, 200, 300];
const NO_LOOK = { dx: 0, dy: 0, wheel: 0 };

/** How hard the game is after t seconds of play. */
function difficulty(t) {
  return {
    interval: Math.max(0.78, 2.25 - 0.0115 * t),
    pKnife: t < 14 ? 0 : Math.min(0.15, 0.04 + (t - 14) * 0.001),
    pHazard: Math.min(0.34, 0.15 + 0.0016 * t),
    pBurst: t < 30 ? 0 : Math.min(0.22, 0.06 + (t - 30) * 0.0016),
    ownerSpeed: Math.min(1.85, 1.2 + 0.0045 * t),
    spread: Math.min(2.8, 1.6 + 0.008 * t),
  };
}

const cleanName = (s) => Array.from(s.replace(/\s+/g, ' ').trim()).slice(0, 14).join('');

const ui = new UI();
{
  const saved = store.get(KEY_NAME, '');
  if (typeof saved === 'string' && saved) ui.el.dogName.value = cleanName(saved);
}
// let the start card paint before the heavier 3D setup runs
requestAnimationFrame(() => setTimeout(boot, 0));

function boot() {
  const canvas = document.getElementById('scene');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    ui.webglFailed();
    return;
  }
  let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf3e6d2);
  {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, 0.04).texture;
    scene.environmentIntensity = 0.45;
    if (typeof room.dispose === 'function') room.dispose();
    pmrem.dispose();
  }
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.05, 60);

  const house = buildHouse(scene);
  const dog = new Dog();
  scene.add(dog.root);
  dog.reset(house.dogSpawn);
  const owner = new Owner(house.graph);
  scene.add(owner.root);
  owner.reset('K5');
  owner.walkSpeed = 1.1;
  const items = new Items(scene, house.colliders, house.bounds);
  const fx = new Effects(scene);
  const cam = new FollowCam(camera, house.camBoxes, house.bounds);
  const sound = new Sound();

  const game = {
    state: 'loading', // loading | menu | playing | paused | dying | over
    score: 0, lives: MAX_LIVES, time: 0, level: 1, invuln: 0,
    dropTimer: 2.2, pending: null, drops: 0, warnT: 0, acc: 0, noDrops: false,
    timeScale: 1, overT: 0, overShownAt: 0, cause: '', newBest: false,
    best: Number(store.get(KEY_BEST, 0)) || 0, name: 'Pup', menuBlend: 1,
  };
  const input = new Input(canvas, { capture: () => game.state === 'playing' });
  let touchMode = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

  const ctrl = { x: 0, z: 0, mag: 0, sprint: false, jumpPressed: false, jumpHeld: false };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
  const scr = { x: 0, y: 0, behind: false };
  const perf = { t: 0, n: 0 };

  ui.setMuted(sound.muted);
  ui.setMusic(sound.musicOn);
  ui.setBest(game.best);
  ui.setLives(MAX_LIVES, MAX_LIVES);

  // ---------- helpers ----------
  function toScreen(world, out) {
    _c.copy(world).project(camera);
    out.behind = _c.z > 1;
    const x = out.behind ? -_c.x : _c.x, y = out.behind ? -_c.y : _c.y;
    out.x = ((x + 1) / 2) * window.innerWidth;
    out.y = ((1 - y) / 2) * window.innerHeight;
    return out;
  }

  function popAt(world, text, bad) {
    toScreen(world, scr);
    if (!scr.behind) ui.pop(scr.x, scr.y - 24, text, bad);
  }

  function focusCanvas() {
    try {
      canvas.focus({ preventScroll: true });
    } catch {
      canvas.focus();
    }
  }

  // ---------- the bag ----------
  function planDrop() {
    if (items.list.length >= 16) return;
    const d = difficulty(game.time);
    let n = 1;
    if (Math.random() < d.pBurst) n = Math.random() < 0.3 ? 3 : 2;
    let knives = items.count('deadly');
    const knifeCap = game.time > 90 ? 3 : 2;
    const types = [];
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      let type;
      if (game.drops < 2) type = pick(FOODS); // the first drops teach the good stuff
      else if (r < d.pKnife && knives < knifeCap) {
        type = 'knife';
        knives++;
      } else if (r < d.pKnife + d.pHazard) type = pick(HAZARDS);
      else type = pick(FOODS);
      types.push(type);
    }
    if (n > 1 && !types.some((t) => TYPES[t].kind === 'food')) types[0] = pick(FOODS);
    game.drops++;
    const knife = types.includes('knife');
    const tele = knife ? 0.75 : 0.45;
    owner.telegraph(tele);
    if (knife) sound.warn();
    game.pending = { t: tele, types, knife };
  }

  function releaseItems(types) {
    const d = difficulty(game.time);
    const mouth = owner.bagMouthWorld(_a);
    const fwdX = Math.sin(owner.heading), fwdZ = Math.cos(owner.heading);
    const carry = owner.speed * 0.5;
    for (const type of types) {
      let vel = null;
      for (let tries = 0; tries < 5; tries++) {
        // mostly behind and to the sides of the owner
        const a = owner.heading + Math.PI + rand(-1.7, 1.7);
        const sp = rand(0.7, d.spread);
        vel = new THREE.Vector3(Math.sin(a) * sp + fwdX * carry, rand(1.8, 3.2), Math.cos(a) * sp + fwdZ * carry);
        if (type !== 'knife') break;
        // be fair: do not drop a knife straight onto the pup
        const pr = items.predict(mouth, vel, TYPES.knife.r);
        if (Math.hypot(pr.x - dog.pos.x, pr.z - dog.pos.z) > 0.7) break;
      }
      const pos = mouth.clone();
      pos.x += rand(-0.03, 0.03);
      pos.z += rand(-0.03, 0.03);
      items.spawn(type, pos, vel);
    }
    sound.drop();
  }

  // ---------- contact rules ----------
  function onContact(it) {
    if (game.state !== 'playing') return;
    if (it.kind === 'food') {
      const mouth = dog.mouthWorld(_b);
      items.eat(it, mouth);
      game.score++;
      ui.setScore(game.score, true);
      dog.react('happy');
      sound.pickup();
      sound.chomp();
      fx.burst('sparkle', it.pos, 10);
      fx.burst('heart', _a.copy(mouth).setY(mouth.y + 0.15), 3);
      popAt(it.pos, '+1', false);
      if (MILESTONES.includes(game.score)) ui.banner(`${game.score} treats!`, `Good dog, ${game.name}!`);
    } else if (game.god) {
      // test hook: hazards are ignored
    } else if (it.kind === 'hazard') {
      if (game.invuln > 0) return;
      hurt(it);
    } else {
      gameOver('knife', it);
    }
  }

  function hurt(it) {
    game.lives--;
    ui.setLives(game.lives, MAX_LIVES);
    game.invuln = INVULN;
    let dx = dog.pos.x - it.pos.x, dz = dog.pos.z - it.pos.z;
    if (Math.hypot(dx, dz) < 0.05) {
      dx = -Math.sin(dog.heading);
      dz = -Math.cos(dog.heading);
    }
    items.poof(it);
    dog.react('hurt');
    dog.knockback(dx, dz, 3.2);
    sound.hurt();
    ui.flash(false);
    cam.shake(0.12);
    fx.burst('star', _a.set(dog.pos.x, dog.pos.y + 0.62, dog.pos.z), 7);
    popAt(it.pos, '−1', true);
    if (game.lives <= 0) gameOver('hearts', null);
  }

  function gameOver(cause, it) {
    if (game.state !== 'playing') return;
    game.state = 'dying';
    game.cause = cause;
    game.overT = 0;
    game.timeScale = 0.35;
    game.pending = null;
    game.warnT = 0;
    dog.mode = 'dead';
    dog.model.visible = true;
    if (it) {
      dog.react('hurt');
      dog.knockback(dog.pos.x - it.pos.x || 0.01, dog.pos.z - it.pos.z, 1.8);
      fx.burst('star', _a.set(dog.pos.x, dog.pos.y + 0.62, dog.pos.z), 9);
      popAt(it.pos, 'Ouch!', true);
    }
    owner.setShocked(true);
    cam.setMode('over', dog);
    cam.shake(cause === 'knife' ? 0.2 : 0.12);
    sound.stopMusic();
    sound.gameOver(cause === 'knife');
    ui.flash(cause === 'knife');
    ui.hideWarn();
    ui.touch(false);
    input.releaseLock();
    game.newBest = game.score > game.best;
    if (game.newBest) {
      game.best = game.score;
      store.set(KEY_BEST, game.best);
    }
  }

  function showOver() {
    game.state = 'over';
    game.overShownAt = performance.now();
    game.timeScale = 1;
    const knife = game.cause === 'knife';
    ui.hud(false);
    ui.gameOver({
      title: knife ? 'Yikes, a knife!' : 'Game over',
      reason: knife ? `${game.name} touched a knife! Sharp things are not for pups.` : `Out of hearts. ${game.name} needs a little rest.`,
      score: game.score,
      stats: `Survived ${formatTime(game.time)} · reached level ${game.level}`,
      newBest: game.newBest && game.score > 0,
    });
    measureMenu();
  }

  // ---------- flow ----------
  function beginRound() {
    items.clear();
    fx.clear();
    dog.reset(house.dogSpawn);
    dog.mode = 'play';
    owner.reset('L1'); // in front of the camera, so the first drops are easy to see
    owner.walkSpeed = difficulty(0).ownerSpeed;
    Object.assign(game, {
      score: 0, lives: MAX_LIVES, time: 0, level: 1, invuln: 0, dropTimer: 2.2, pending: null, drops: 0,
      warnT: 0, acc: 0, timeScale: 1, overT: 0, newBest: false,
    });
    ui.setScore(0);
    ui.setLives(MAX_LIVES, MAX_LIVES);
    ui.setTime(0, 1);
    ui.hideWarn();
    ui.show(null);
    ui.hud(true);
    ui.showHint();
    ui.touch(touchMode);
    input.takeLook();
    input.endFrame();
    ctrl.jumpPressed = false;
    game.state = 'playing';
    sound.startMusic();
    ui.banner(`Go, ${game.name}!`, 'Catch the snacks, dodge the sharp stuff');
    focusCanvas();
  }

  function startGame() {
    if (game.state !== 'menu') return;
    sound.unlock();
    sound.click();
    const name = cleanName(ui.el.dogName.value);
    game.name = name || 'Pup';
    store.set(KEY_NAME, name);
    ui.el.dogName.blur();
    beginRound();
    cam.setMode('play', dog);
  }

  function restart() {
    if (game.state !== 'paused' && game.state !== 'over') return;
    sound.unlock();
    sound.click();
    beginRound();
    cam.setMode('play', dog);
    cam.snap(dog);
  }

  function toMenu() {
    if (game.state !== 'paused' && game.state !== 'over') return;
    sound.click();
    sound.stopMusic();
    input.releaseLock();
    items.clear();
    fx.clear();
    dog.reset(house.dogSpawn);
    dog.mode = 'menu';
    owner.reset('K5');
    owner.walkSpeed = 1.1;
    cam.setMode('menu', dog);
    game.state = 'menu';
    ui.hud(false);
    ui.touch(false);
    ui.hideWarn();
    ui.setBest(game.best);
    ui.show('start');
    measureMenu();
  }

  function pause() {
    if (game.state !== 'playing') return;
    game.state = 'paused';
    sound.haltMusic();
    input.releaseLock();
    ui.hideWarn();
    ui.touch(false);
    ui.setMuted(sound.muted);
    ui.setMusic(sound.musicOn);
    ui.show('pause');
  }

  function resume() {
    if (game.state !== 'paused') return;
    sound.unlock();
    game.state = 'playing';
    ui.show(null);
    ui.touch(touchMode);
    input.takeLook();
    input.endFrame();
    sound.startMusic();
    focusCanvas();
  }

  function toggleMute() {
    sound.unlock();
    sound.setMuted(!sound.muted);
    ui.setMuted(sound.muted);
  }

  // ---------- wiring ----------
  input.onKey = (code, e) => {
    if (code === 'KeyM') {
      toggleMute();
      return;
    }
    switch (game.state) {
      case 'menu':
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          startGame();
        }
        break;
      case 'playing':
        if (code === 'KeyP' || code === 'Escape') pause();
        break;
      case 'paused':
        if (code === 'KeyP' || code === 'Escape') resume();
        break;
      case 'over':
        if ((code === 'Enter' || code === 'Space') && performance.now() - game.overShownAt > 700) {
          e.preventDefault();
          restart();
        }
        break;
      default:
        break;
    }
  };
  input.onUnlock = () => pause();
  input.onCanvasClick = (e) => {
    const mouse = !e.pointerType || e.pointerType === 'mouse';
    if (game.state === 'playing' && mouse && !touchMode) input.requestLock();
  };
  input.onTouchSeen = () => {
    touchMode = true;
    if (game.state === 'playing') ui.touch(true);
  };

  const el = ui.el;
  el.btnPlay.addEventListener('click', startGame);
  el.dogName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      startGame();
    }
  });
  el.btnPause.addEventListener('click', pause);
  el.btnResume.addEventListener('click', resume);
  el.btnRestart.addEventListener('click', restart);
  el.btnMenu.addEventListener('click', toMenu);
  el.btnAgain.addEventListener('click', restart);
  el.btnOverMenu.addEventListener('click', toMenu);
  el.mute.addEventListener('click', () => {
    toggleMute();
    if (game.state === 'playing') focusCanvas(); // keep Space for jumping
  });
  el.optMusic.addEventListener('change', () => {
    sound.unlock();
    sound.setMusic(el.optMusic.checked);
  });
  el.optSound.addEventListener('change', () => {
    sound.unlock();
    sound.setMuted(!el.optSound.checked);
    ui.setMuted(sound.muted);
  });

  items.events.land = (it) => {
    if (it.kind === 'deadly') sound.clink();
    else if (it.kind === 'hazard') sound.tick();
    else sound.thud();
  };
  items.events.expire = (it) => {
    fx.burst('puff', it.pos, 6);
    if (game.state === 'playing') sound.poof();
  };
  items.events.glint = (it) => {
    fx.burst('glint', _a.set(it.pos.x + rand(-0.08, 0.08), it.pos.y + 0.05, it.pos.z + rand(-0.08, 0.08)), 1);
  };
  dog.events.jump = () => sound.jump();
  dog.events.land = (impact) => {
    fx.burst('dust', _a.set(dog.pos.x, dog.pos.y + 0.03, dog.pos.z), impact > 6 ? 6 : 3);
    sound.land(impact);
  };

  window.addEventListener('resize', resize);
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });

  // ---------- per-frame ----------
  function updatePlay(dt) {
    game.time += dt;
    const lvl = 1 + Math.floor(game.time / LEVEL_SECONDS);
    if (lvl !== game.level) {
      game.level = lvl;
      ui.banner(`Level ${lvl}`, LEVEL_LINES[lvl - 1] || 'Keep it up!');
      sound.levelUp();
    }
    const d = difficulty(game.time);
    owner.walkSpeed = d.ownerSpeed;
    if (game.invuln > 0) game.invuln = Math.max(0, game.invuln - dt);
    if (game.pending) {
      game.pending.t -= dt;
      if (game.pending.t <= 0) {
        const p = game.pending;
        game.pending = null;
        releaseItems(p.types);
        if (p.knife) game.warnT = 0.35;
      }
    } else if (!game.noDrops) {
      game.dropTimer -= dt;
      if (game.dropTimer <= 0) {
        planDrop();
        game.dropTimer = d.interval * rand(0.8, 1.2);
      }
    }
    if (game.warnT > 0) game.warnT -= dt;
    ui.setTime(game.time, game.level);
  }

  function readControls(playing) {
    if (!playing) {
      ctrl.x = ctrl.z = ctrl.mag = 0;
      ctrl.sprint = ctrl.jumpPressed = ctrl.jumpHeld = false;
      return false;
    }
    const m = input.move();
    // camera-relative: forward is away from the camera
    const c = Math.cos(cam.curYaw), s = Math.sin(cam.curYaw);
    const wx = c * m.x - s * m.y, wz = -s * m.x - c * m.y;
    const l = Math.hypot(wx, wz);
    ctrl.x = l > 1e-4 ? wx / l : 0;
    ctrl.z = l > 1e-4 ? wz / l : 0;
    ctrl.mag = m.mag;
    ctrl.sprint = input.sprint;
    ctrl.jumpPressed = ctrl.jumpPressed || input.jumpPressed(); // latched until a physics step uses it
    ctrl.jumpHeld = input.jumpHeld;
    return m.y > 0.35;
  }

  function updateWarn() {
    const show = game.state === 'playing' && ((game.pending && game.pending.knife) || game.warnT > 0);
    if (!show) {
      ui.hideWarn();
      return;
    }
    toScreen(owner.headWorld(_a), scr);
    const w = window.innerWidth, h = window.innerHeight, m = 34;
    const y = scr.behind ? h - m : scr.y;
    ui.showWarn(clamp(scr.x, m, w - m), clamp(y, 132, h - m));
  }

  // the start and game-over cards dock to one side; the pup is framed in the space that is left
  let dockRect = null;
  function measureMenu() {
    for (const sec of [ui.el.start, ui.el.over]) {
      const card = sec.querySelector('.card');
      if (card && !sec.hidden) dockRect = card.getBoundingClientRect();
    }
  }

  /** Taller field of view on portrait screens so the house does not feel cramped. */
  function fitFov() {
    const a = window.innerWidth / window.innerHeight;
    camera.fov = a >= 1.2 ? 58 : a <= 0.6 ? 72 : 72 - ((a - 0.6) / 0.6) * 14;
    camera.updateProjectionMatrix();
  }

  function updatePin() {
    if (game.state !== 'playing' || ui.warnOn) {
      ui.hidePin();
      return;
    }
    owner.headWorld(_a);
    _a.y -= 0.55; // chest height
    toScreen(_a, scr);
    const w = window.innerWidth, h = window.innerHeight, m = 30;
    if (!scr.behind && scr.x > m && scr.x < w - m && scr.y > m + 60 && scr.y < h - m) {
      // on screen: only mark the owner when a wall or tall furniture hides them
      const cp = camera.position;
      const dx = _a.x - cp.x, dy = _a.y - cp.y, dz = _a.z - cp.z;
      const len = Math.hypot(dx, dy, dz) || 1;
      if (raycastBoxes(house.camBoxes, cp.x, cp.y, cp.z, dx / len, dy / len, dz / len, len) >= len - 0.35) {
        ui.hidePin();
        return;
      }
    }
    const y = scr.behind ? h - m : scr.y;
    ui.showPin(clamp(scr.x, m, w - m), clamp(y, 132, h - m)); // stay clear of the HUD chips
  }

  /** Slides the 3D view so the pup sits in the free space beside (or above) the docked card. */
  function updateFraming(dt) {
    const docked = game.state === 'menu' || game.state === 'over';
    game.menuBlend = damp(game.menuBlend, docked ? 1 : 0, 3, dt);
    const w = window.innerWidth, h = window.innerHeight, b = game.menuBlend;
    if (b < 0.002) {
      if (camera.view && camera.view.enabled) camera.clearViewOffset();
      return;
    }
    let ox = 0, oy = 0;
    if (w > 760) {
      ox = -(dockRect ? dockRect.right : 0.36 * w) / 2;
      cam.menuDist = 2.1;
    } else {
      const top = dockRect ? dockRect.top : 0.4 * h;
      oy = h / 2 - top / 2;
      // keep the pup about three quarters as tall as the free strip above the card
      const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
      cam.menuDist = clamp(0.53 / (tanHalf * Math.max(0.2, top / h)), 2.1, 3.2);
    }
    camera.setViewOffset(w, h, ox * b, oy * b, w, h);
  }

  /** Fades the owner when they stand on the camera or between the camera and the pup. */
  function updateOwnerFade(dt) {
    const cp = camera.position, t = cam.target, o = owner.pos;
    const dx = o.x - cp.x, dz = o.z - cp.z;
    let target = 1;
    if (Math.hypot(dx, dz) < 0.85) target = 0.12;
    else {
      const sx = t.x - cp.x, sz = t.z - cp.z;
      const len2 = sx * sx + sz * sz;
      const u = len2 > 1e-6 ? (dx * sx + dz * sz) / len2 : 0;
      if (u > 0 && u < 0.92 && Math.hypot(cp.x + sx * u - o.x, cp.z + sz * u - o.z) < 0.45) target = 0.35;
    }
    owner.fade(target, dt);
  }

  function update(rawDt) {
    if (game.state === 'dying') {
      game.overT += rawDt;
      game.timeScale = game.overT < 0.7 ? 0.35 : Math.min(1, game.timeScale + rawDt * 1.4);
      if (game.overT > 1.6) showOver();
    }
    const dt = rawDt * game.timeScale;
    const playing = game.state === 'playing';
    if (playing) updatePlay(dt);
    const forwardish = readControls(playing);

    game.acc += dt;
    let n = 0;
    while (game.acc >= STEP && n < 8) {
      dog.step(STEP, ctrl, house.colliders, owner);
      items.physics(STEP);
      ctrl.jumpPressed = false;
      game.acc -= STEP;
      n++;
    }
    if (n >= 8) game.acc = 0;

    owner.update(dt, dog, true);
    dog.animate(dt, playing);
    items.update(dt, playing ? dog.contactShapes() : null, onContact);
    fx.update(dt);
    house.update();
    dog.model.visible = !(game.state === 'playing' && game.invuln > 0) || Math.floor(game.invuln * 12) % 2 === 0;

    const look = input.takeLook();
    cam.update(rawDt, dog, game.state === 'playing' ? look : NO_LOOK, game.state === 'playing' ? input.turn : 0, forwardish);
    updateFraming(rawDt);
    camera.updateMatrixWorld();
    house.updateFades(rawDt, camera.position, cam.target);
    updateOwnerFade(rawDt);
    updateWarn();
    updatePin();
    input.endFrame();
  }

  function adapt(dt) {
    if (game.state !== 'playing' && game.state !== 'menu') return;
    perf.t += dt;
    perf.n++;
    if (perf.t < 2.5) return;
    const avg = perf.t / perf.n;
    perf.t = perf.n = 0;
    const floor = avg > 0.04 ? 0.75 : 1;
    if (avg > 0.024 && pixelRatio > floor) {
      pixelRatio = Math.max(floor, pixelRatio - 0.25);
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    }
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    fitFov();
    measureMenu();
    if (game.state === 'paused') {
      updateFraming(0);
      renderer.render(scene, camera);
    }
  }

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const rawDt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (game.state === 'paused') return;
    update(rawDt);
    renderer.render(scene, camera);
    adapt(rawDt);
  }

  // ---------- warm-up: compile every shader before the first drop ----------
  fitFov();
  measureMenu();
  ui.el.start.addEventListener('animationend', measureMenu);
  ui.el.over.addEventListener('animationend', measureMenu);
  cam.target.set(dog.pos.x, dog.pos.y + 0.4, dog.pos.z);
  cam.curYaw = cam.yaw = dog.heading;
  cam.curPitch = 0.18;
  cam.curDist = cam.boom = 2.1;
  const warm = new THREE.Vector3(house.dogSpawn.x, -0.5, house.dogSpawn.z);
  for (const t of Object.keys(TYPES)) items.spawn(t, warm, new THREE.Vector3());
  fx.burst('sparkle', warm, 1);
  cam.update(1 / 60, dog, NO_LOOK, 0, false);
  updateFraming(1);
  camera.updateMatrixWorld();
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  items.clear();
  fx.clear();

  // hooks for automated checks (harmless in normal play)
  window.__tt = {
    get state() { return game.state; },
    get score() { return game.score; },
    get lives() { return game.lives; },
    get time() { return game.time; },
    get invuln() { return game.invuln; },
    dog: () => ({ x: dog.pos.x, y: dog.pos.y, z: dog.pos.z, heading: dog.heading, grounded: dog.grounded }),
    owner: () => ({ x: owner.pos.x, z: owner.pos.z }),
    info: () => {
      const meshes = {};
      for (const c of scene.children) {
        let n = 0;
        c.traverseVisible((o) => { if (o.isMesh) n++; });
        if (n) meshes[c.name || c.type] = (meshes[c.name || c.type] || 0) + n;
      }
      return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, pr: pixelRatio, meshes };
    },
    itemCount: () => items.list.length,
    items: () => items.list.map((it) => ({ type: it.type, state: it.state, x: it.pos.x, y: it.pos.y, z: it.pos.z })),
    spawnAtDog(type, height = 0.9) {
      items.spawn(type, new THREE.Vector3(dog.pos.x, dog.pos.y + height, dog.pos.z), new THREE.Vector3());
    },
    dropNow(types) {
      if (game.state !== 'playing' || game.pending) return;
      if (!types) return planDrop();
      const knife = types.includes('knife');
      owner.telegraph(knife ? 0.75 : 0.45);
      if (knife) sound.warn();
      game.pending = { t: knife ? 0.75 : 0.45, types, knife };
    },
    setDrops(on) { game.noDrops = !on; },
    setGod(on) { game.god = !!on; },
    get level() { return game.level; },
    start: startGame, pause, resume, restart, menu: toMenu,
  };

  game.state = 'menu';
  ui.ready();
  requestAnimationFrame(frame);
}
