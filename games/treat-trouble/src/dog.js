// The player: a small fluffy cream/apricot dog with floppy ears, dark round eyes,
// a white chest patch, a dark collar and a curled plume of a tail.
import * as THREE from 'three';
import { clamp, damp, dampAngle, angleDelta, fbm3, lerp, TAU, rand } from './util.js';
import { supportHeight, ceilingHeight, resolveCylinder } from './physics.js';
import { curlBump } from './textures.js';
import { mergeChildren } from './merge.js';

const PIVOT_Y = 0.33; // body centre: tilts and squashes happen around it

export const DOG = {
  radius: 0.25,
  height: 0.62,
  run: 4.3,
  sprint: 6.7,
  accel: 30,
  decel: 24,
  airAccel: 10,
  jumpV: 7.3,
  gravity: 22,
  stepUp: 0.12,
};

// colours sampled from the photo
const COAT = new THREE.Color('#ebd1a1');
const COAT_DEEP = new THREE.Color('#dfbb86');
const COAT_LIGHT = new THREE.Color('#f4e4c8');
const CHEST = new THREE.Color('#fcf7ee');
const MUZZLE = new THREE.Color('#f6eada');
const BEARD = new THREE.Color('#8a7b6e');

const curlTex = curlBump();
const _c = new THREE.Color();

/** Puts duplicate seam vertices back on one shared normal. */
function weldNormals(geo) {
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const groups = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = []));
    g.push(i);
  }
  for (const idx of groups.values()) {
    if (idx.length < 2) continue;
    let x = 0, y = 0, z = 0;
    for (const i of idx) { x += nor.getX(i); y += nor.getY(i); z += nor.getZ(i); }
    const l = Math.hypot(x, y, z) || 1;
    for (const i of idx) nor.setXYZ(i, x / l, y / l, z / l);
  }
}

/**
 * A lumpy ellipsoid with vertex colours and UVs scaled so the curl bump map
 * has the same density on every part.
 */
function fluffy(rx, ry, rz, o = {}) {
  const { seg = 30, amp = 0.011, freq = 20, seed = 1, tint = null, color = COAT } = o;
  const geo = new THREE.SphereGeometry(1, seg, Math.max(12, Math.round(seg * 0.7)));
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  const colors = new Float32Array(pos.count * 3);
  const avg = (rx + ry + rz) / 3;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i), uy = pos.getY(i), uz = pos.getZ(i);
    const x = ux * rx, y = uy * ry, z = uz * rz;
    let nx = ux / rx, ny = uy / ry, nz = uz / rz;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    const n = fbm3(x * freq + seed * 7.3, y * freq - seed * 3.1, z * freq + seed * 1.7, seed);
    const d = (n - 0.5) * 2 * amp;
    pos.setXYZ(i, x + nx * d, y + ny * d, z + nz * d);
    const base = tint ? tint(ux, uy, uz) : color;
    const shade = 0.93 + (n - 0.5) * 0.2 + (d > 0 ? 0.05 * (d / amp) : 0);
    _c.copy(base).multiplyScalar(shade);
    colors[i * 3] = _c.r; colors[i * 3 + 1] = _c.g; colors[i * 3 + 2] = _c.b;
  }
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (TAU * avg) / 0.3, uv.getY(i) * (Math.PI * avg) / 0.3);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  weldNormals(geo);
  return geo;
}

const mix = (a, b, t) => _c.copy(a).lerp(b, clamp(t, 0, 1)).clone();
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class Dog {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'dog';
    this.model = new THREE.Group();
    this.model.position.y = PIVOT_Y;
    this.root.add(this.model);

    this.pos = this.root.position;
    this.vel = new THREE.Vector3();
    this.heading = 0;
    this.grounded = true;
    this.mode = 'menu'; // menu | play | dead
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCut = false;
    this.controlLock = 0;
    this.events = { jump: null, land: null };

    // animation state
    this.phase = 0;
    this.stride = 0;
    this.air = 0;
    this.sit = 1;
    this.dead = 0;
    this.pitch = 0;
    this.lean = 0;
    this.squash = 0;
    this.happyT = 0;
    this.hurtT = 0;
    this.prevHeading = 0;
    this.yawRate = 0;
    this.prevFwd = 0;
    this.accelF = 0;
    this.blinkT = rand(1, 3);
    this.tiltT = rand(2, 5);
    this.tilt = 0;
    this.tiltTarget = 0;
    this.time = 0;
    this.ears = [
      { rx: 0, vx: 0, rz: 0, vz: 0 },
      { rx: 0, vx: 0, rz: 0, vz: 0 },
    ];

    this.build();
  }

  build() {
    const fur = (this.furMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true, roughness: 0.92, metalness: 0,
      bumpMap: curlTex, bumpScale: 1.6,
      sheen: 0.75, sheenRoughness: 0.45, sheenColor: new THREE.Color('#fff2da'),
      emissive: new THREE.Color(0x000000),
    }));
    const glossy = (hex, r = 0.12) => new THREE.MeshPhysicalMaterial({ color: hex, roughness: r, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.15 });
    const P = this.model;
    const part = (parent, geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const Y = (y) => y - PIVOT_Y; // ground-relative heights inside the pivot group

    // --- body ---
    const bodyTint = (ux, uy) => (uy > 0.35 ? mix(COAT, COAT_DEEP, (uy - 0.35) * 0.6) : uy < -0.4 ? mix(COAT, COAT_LIGHT, (-uy - 0.4) * 1.5) : COAT);
    part(P, fluffy(0.168, 0.162, 0.27, { seed: 1, tint: bodyTint }), fur, 0, Y(0.345), -0.04);
    part(P, fluffy(0.16, 0.152, 0.14, { seed: 4, tint: bodyTint }), fur, 0, Y(0.335), -0.24);
    const chestTint = (ux, uy, uz) => {
      const white = smooth(0.05, 0.45, uz) * smooth(0.65, 0.1, uy) * smooth(0.85, 0.35, Math.abs(ux));
      return mix(COAT, CHEST, white * 1.25);
    };
    part(P, fluffy(0.146, 0.172, 0.135, { seed: 2, tint: chestTint }), fur, 0, Y(0.335), 0.14);
    part(P, fluffy(0.118, 0.132, 0.12, { seed: 3, tint: (ux, uy, uz) => mix(COAT, CHEST, smooth(0.2, 0.7, uz) * smooth(0.2, -0.6, uy)) }), fur, 0, Y(0.445), 0.19);

    // collar + tag
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x35424f, roughness: 0.55 });
    const collar = part(P, new THREE.TorusGeometry(0.112, 0.017, 10, 36), collarMat, 0, Y(0.44), 0.2);
    collar.rotation.x = -1.05;
    collar.scale.set(1.04, 1, 1);
    const tag = part(P, new THREE.CylinderGeometry(0.022, 0.022, 0.006, 18), new THREE.MeshStandardMaterial({ color: 0xd8b04a, roughness: 0.3, metalness: 0.9 }), 0, Y(0.345), 0.285);
    tag.rotation.x = Math.PI / 2 - 0.35;

    // --- head ---
    const head = (this.head = new THREE.Group());
    head.position.set(0, Y(0.555), 0.255);
    P.add(head);
    const headTint = (ux, uy, uz) => {
      const muzzle = smooth(0.35, 0.8, uz) * smooth(0.35, -0.2, uy);
      const top = smooth(0.4, 1, uy) * 0.35;
      return mix(mix(COAT, COAT_DEEP, top), MUZZLE, muzzle);
    };
    part(head, fluffy(0.162, 0.15, 0.152, { seed: 5, tint: headTint, amp: 0.012 }), fur, 0, 0.04, 0);
    part(head, fluffy(0.112, 0.07, 0.102, { seed: 6, tint: (ux, uy) => mix(COAT, COAT_DEEP, uy * 0.4) }), fur, 0, 0.152, -0.012);
    for (const s of [1, -1]) {
      part(head, fluffy(0.084, 0.078, 0.078, { seed: 7 + s, color: MUZZLE, amp: 0.009 }), fur, 0.074 * s, -0.032, 0.078);
      part(head, fluffy(0.046, 0.034, 0.04, { seed: 9 + s, color: COAT, amp: 0.006, seg: 18 }), fur, 0.066 * s, 0.088, 0.098);
    }
    part(head, fluffy(0.085, 0.066, 0.066, { seed: 12, color: MUZZLE, amp: 0.008 }), fur, 0, -0.036, 0.118);
    // nose, beard, mouth, tongue
    const nose = part(head, new THREE.SphereGeometry(1, 20, 14), glossy(0x3a2e2c, 0.3), 0, -0.006, 0.178);
    nose.scale.set(0.031, 0.024, 0.021);
    const beardMat = new THREE.MeshStandardMaterial({ color: BEARD, roughness: 1, bumpMap: curlTex, bumpScale: 1.2 });
    for (const [x, y, z, r] of [[0, -0.086, 0.14, 0.021], [0.03, -0.077, 0.152, 0.016], [-0.03, -0.077, 0.152, 0.016]]) {
      const b = part(head, new THREE.SphereGeometry(r, 12, 10), beardMat, x, y, z);
      b.scale.set(1.2, 0.8, 1);
    }
    const mouth = part(head, new THREE.SphereGeometry(1, 14, 8), new THREE.MeshStandardMaterial({ color: 0x3b2622, roughness: 0.8 }), 0, -0.066, 0.166);
    mouth.scale.set(0.034, 0.006, 0.01);
    this.tongue = part(head, new THREE.SphereGeometry(1, 16, 10), new THREE.MeshStandardMaterial({ color: 0xff8a9a, roughness: 0.45 }), 0, -0.092, 0.152);
    this.tongue.scale.set(0.027, 0.009, 0.042);
    this.tongue.visible = false;
    // eyes
    this.eyes = [];
    const eyeMat = glossy(0x1a110d, 0.08);
    const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xb98a63, roughness: 0.9 });
    for (const s of [1, -1]) {
      const eg = new THREE.Group();
      eg.position.set(0.066 * s, 0.036, 0.11);
      eg.rotation.y = 0.32 * s;
      head.add(eg);
      const rim = part(eg, new THREE.SphereGeometry(0.038, 18, 14), rimMat, 0, 0, -0.004);
      rim.scale.set(1, 1, 0.7);
      part(eg, new THREE.SphereGeometry(0.035, 22, 16), eyeMat, 0, 0, 0.006);
      part(eg, new THREE.SphereGeometry(0.0095, 10, 8), shine, -0.01 * s, 0.013, 0.036).castShadow = false;
      part(eg, new THREE.SphereGeometry(0.005, 8, 6), shine, 0.009 * s, -0.009, 0.038).castShadow = false;
      this.eyes.push(eg);
    }
    // ears (pivot at the top-sides of the head)
    this.earPivots = [];
    for (const s of [1, -1]) {
      const ep = new THREE.Group();
      ep.position.set(0.132 * s, 0.085, -0.012);
      head.add(ep);
      const earTint = (ux, uy) => mix(COAT, COAT_LIGHT, smooth(0.2, -1, uy) * 0.6);
      const ear = part(ep, fluffy(0.056, 0.138, 0.098, { seed: 20 + s, tint: earTint, amp: 0.014, freq: 24 }), fur, 0.03 * s, -0.112, 0);
      ear.rotation.z = 0.16 * s;
      part(ep, fluffy(0.062, 0.062, 0.074, { seed: 23 + s, color: COAT_LIGHT, amp: 0.012, seg: 22 }), fur, 0.046 * s, -0.212, 0.006);
      this.earPivots.push(ep);
    }

    // --- legs ---
    this.legs = {};
    const legDefs = { FL: [0.086, 0.265, 0.165, false], FR: [-0.086, 0.265, 0.165, false], BL: [0.09, 0.28, -0.22, true], BR: [-0.09, 0.28, -0.22, true] };
    for (const [name, [x, y, z, back]] of Object.entries(legDefs)) {
      const lg = new THREE.Group();
      lg.position.set(x, Y(y), z);
      P.add(lg);
      const legTint = (ux, uy) => mix(COAT, COAT_LIGHT, smooth(0, -1, uy) * 0.5);
      if (back) part(lg, fluffy(0.076, 0.12, 0.09, { seed: 30 + x * 10, tint: legTint }), fur, 0, -0.045, -0.01);
      else part(lg, fluffy(0.058, 0.11, 0.063, { seed: 31 + x * 10, tint: legTint }), fur, 0, -0.075, 0);
      part(lg, fluffy(0.05, 0.078, 0.054, { seed: 32 + x * 10, tint: legTint, seg: 22 }), fur, 0, -0.17, 0.006);
      part(lg, fluffy(0.054, 0.036, 0.068, { seed: 33 + x * 10, color: COAT_LIGHT, seg: 22, amp: 0.008 }), fur, 0, 0.032 - y, 0.022);
      this.legs[name] = lg;
    }

    // --- tail: curled plume over the back ---
    const tail = (this.tail = new THREE.Group());
    tail.position.set(0, Y(0.42), -0.31);
    P.add(tail);
    const tailBits = [[0, 0.035, -0.025, 0.05, 0.058, 0.055], [0, 0.095, -0.04, 0.058, 0.064, 0.06], [0, 0.148, -0.012, 0.062, 0.06, 0.064], [0, 0.164, 0.045, 0.058, 0.05, 0.062]];
    tailBits.forEach(([x, y, z, a, b, c], i) => part(tail, fluffy(a, b, c, { seed: 40 + i, color: i > 1 ? COAT_LIGHT : COAT, seg: 22, amp: 0.013 }), fur, x, y, z));

    mergeChildren(this.root, new Set([this.tongue]));
  }

  reset(spawn) {
    this.pos.set(spawn.x, 0, spawn.z);
    this.vel.set(0, 0, 0);
    this.heading = spawn.heading;
    this.prevHeading = spawn.heading;
    this.root.rotation.set(0, spawn.heading, 0);
    this.grounded = true;
    this.happyT = this.hurtT = 0;
    this.dead = 0;
    this.squash = 0;
    this.controlLock = 0;
    this.model.visible = true;
    this.furMat.emissive.setRGB(0, 0, 0);
  }

  react(kind) {
    if (kind === 'happy') this.happyT = 0.65;
    else if (kind === 'hurt') this.hurtT = 0.5;
  }

  knockback(dx, dz, strength) {
    const l = Math.hypot(dx, dz) || 1;
    this.vel.x = (dx / l) * strength;
    this.vel.z = (dz / l) * strength;
    this.vel.y = 3.4;
    this.grounded = false;
    this.controlLock = 0.28;
  }

  /**
   * One physics step. `ctrl` = { x, z, mag, sprint, jumpPressed, jumpHeld } with (x, z) a world direction.
   */
  step(dt, ctrl, boxes, owner) {
    const v = this.vel, p = this.pos;
    const canControl = this.mode === 'play' && this.controlLock <= 0;
    if (this.controlLock > 0) this.controlLock -= dt;
    const mag = canControl ? ctrl.mag : 0;
    const top = (ctrl.sprint ? DOG.sprint : DOG.run) * mag;
    const tx = canControl ? ctrl.x * top : 0, tz = canControl ? ctrl.z * top : 0;
    const accel = this.grounded ? (mag > 0.05 ? DOG.accel : DOG.decel) : DOG.airAccel;
    let dvx = tx - v.x, dvz = tz - v.z;
    const dv = Math.hypot(dvx, dvz), maxDv = accel * dt;
    if (this.controlLock <= 0 && dv > 0) {
      if (dv > maxDv) { dvx *= maxDv / dv; dvz *= maxDv / dv; }
      v.x += dvx; v.z += dvz;
    }
    if (canControl && mag > 0.1) this.heading = dampAngle(this.heading, Math.atan2(ctrl.x, ctrl.z), 13, dt);

    // jump with buffer, coyote time and variable height
    if (canControl && ctrl.jumpPressed) this.jumpBuffer = 0.14;
    this.coyote = this.grounded ? 0.1 : this.coyote - dt;
    if (this.jumpBuffer > 0 && this.coyote > 0) {
      v.y = DOG.jumpV;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.jumpCut = false;
      this.squash = -0.12;
      if (this.events.jump) this.events.jump();
    }
    this.jumpBuffer -= dt;
    if (!ctrl.jumpHeld && v.y > 2 && !this.jumpCut && this.mode === 'play') {
      v.y *= 0.6;
      this.jumpCut = true;
    }

    // horizontal move + collisions
    p.x += v.x * dt;
    p.z += v.z * dt;
    resolveCylinder(boxes, p, v, DOG.radius, p.y, p.y + DOG.height, DOG.stepUp);
    if (owner) {
      const dx = p.x - owner.pos.x, dz = p.z - owner.pos.z;
      const d = Math.hypot(dx, dz), min = DOG.radius + owner.radius;
      if (d < min && p.y < 1.6) {
        const nx = d > 1e-6 ? dx / d : 1, nz = d > 1e-6 ? dz / d : 0;
        p.x += nx * (min - d);
        p.z += nz * (min - d);
        const vn = v.x * nx + v.z * nz;
        if (vn < 0) { v.x -= vn * nx; v.z -= vn * nz; }
      }
    }

    // vertical
    const wasGrounded = this.grounded;
    const prevY = p.y;
    v.y -= DOG.gravity * dt;
    p.y += v.y * dt;
    if (v.y > 0) {
      const ceil = ceilingHeight(boxes, p.x, p.z, DOG.radius * 0.8, prevY + DOG.height - 0.02);
      if (p.y + DOG.height > ceil) { p.y = ceil - DOG.height; v.y = 0; }
    }
    const ground = supportHeight(boxes, p.x, p.z, DOG.radius * 0.7, Math.max(prevY, p.y) + DOG.stepUp);
    if (p.y <= ground) {
      if (!wasGrounded && v.y < -2.5) {
        this.squash = clamp(-v.y * 0.022, 0, 0.2);
        if (this.events.land) this.events.land(-v.y);
      }
      p.y = ground;
      v.y = 0;
      this.grounded = true;
    } else if (wasGrounded && v.y <= 0 && p.y - ground < 0.14) {
      p.y = ground;
      v.y = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }
    if (this.grounded && mag < 0.05 && this.controlLock <= 0) {
      // friction already handled by decel; kill tiny drift
      if (Math.hypot(v.x, v.z) < 0.05) { v.x = 0; v.z = 0; }
    }
  }

  /** Visual animation for this frame. */
  animate(dt, playing) {
    this.time += dt;
    const t = this.time;
    const v = this.vel;
    const speed = Math.hypot(v.x, v.z);
    this.root.rotation.y = this.heading;

    const yawRate = angleDelta(this.prevHeading, this.heading) / Math.max(dt, 1e-4);
    this.prevHeading = this.heading;
    this.yawRate = damp(this.yawRate, clamp(yawRate, -12, 12), 10, dt);
    const fwd = v.x * Math.sin(this.heading) + v.z * Math.cos(this.heading);
    this.accelF = damp(this.accelF, (fwd - this.prevFwd) / Math.max(dt, 1e-4), 8, dt);
    this.prevFwd = fwd;

    this.sit = damp(this.sit, this.mode === 'menu' ? 1 : 0, 5, dt);
    this.dead = damp(this.dead, this.mode === 'dead' ? 1 : 0, 7, dt);
    this.air = damp(this.air, this.grounded ? 0 : 1, 14, dt);
    const moving = this.grounded && speed > 0.15;
    if (moving) this.phase += TAU * (1.6 + speed * 0.95) * dt;
    this.stride = damp(this.stride, moving ? clamp(speed * 0.2, 0, 0.9) : 0, 12, dt);

    // legs: trot (diagonal pairs), tuck in the air, fold when sitting, stiff when dead
    const s1 = Math.sin(this.phase), s2 = Math.sin(this.phase + Math.PI);
    const air = this.air, sit = this.sit, dead = this.dead;
    const L = this.legs;
    L.FL.rotation.x = (s1 * this.stride - air * 0.8 + sit * 0.34) * (1 - dead) + dead * -0.5;
    L.BR.rotation.x = (s1 * this.stride + air * 0.85 - sit * 1.25) * (1 - dead) + dead * 0.45;
    L.FR.rotation.x = (s2 * this.stride - air * 0.8 + sit * 0.34) * (1 - dead) + dead * -0.35;
    L.BL.rotation.x = (s2 * this.stride + air * 0.85 - sit * 1.25) * (1 - dead) + dead * 0.6;

    // body
    const bob = (1 - Math.cos(2 * this.phase)) * 0.5 * 0.024 * Math.min(1, speed / 2) * (1 - air);
    let hop = 0, chomp = 0;
    if (this.happyT > 0) {
      this.happyT = Math.max(0, this.happyT - dt);
      const k = 1 - this.happyT / 0.65;
      hop = Math.sin(Math.PI * k) * 0.07;
      chomp = Math.sin(k * Math.PI * 6) * 0.2 * (1 - k);
    }
    let duck = 0;
    if (this.hurtT > 0) {
      this.hurtT = Math.max(0, this.hurtT - dt);
      const k = this.hurtT / 0.5;
      duck = k * 0.3;
      this.furMat.emissive.setRGB(0.55 * k, 0.05 * k, 0.05 * k);
    } else if (this.furMat.emissive.r > 0) {
      this.furMat.emissive.setRGB(0, 0, 0);
    }
    this.squash = damp(this.squash, 0, 9, dt);
    this.pitch = damp(this.pitch, air * clamp(-v.y * 0.045, -0.32, 0.28), 10, dt);
    this.lean = damp(this.lean, -this.yawRate * 0.035 * Math.min(1, speed / 3), 8, dt);
    const m = this.model;
    m.position.y = PIVOT_Y + bob + hop - sit * 0.045 - dead * 0.15;
    m.position.z = -sit * 0.03;
    m.rotation.x = lerp(this.pitch, -0.36, sit) + duck * 0.4;
    m.rotation.z = lerp(this.lean, 1.42, dead);
    const sq = this.squash + (this.hurtT > 0 ? (this.hurtT / 0.5) * 0.12 : 0);
    m.scale.set(1 + sq * 0.45, 1 - sq, 1 + sq * 0.25);

    // head: look into turns, curious idle tilt, chomp when eating
    this.tiltT -= dt;
    if (this.tiltT <= 0) {
      this.tiltTarget = this.tiltTarget !== 0 ? 0 : (Math.random() < 0.5 ? -1 : 1) * rand(0.2, 0.34);
      this.tiltT = this.tiltTarget !== 0 ? rand(0.9, 1.6) : rand(2.5, 5.5);
    }
    const idle = speed < 0.3 && this.grounded ? 1 : 0;
    this.tilt = damp(this.tilt, this.tiltTarget * idle * (1 - dead), 6, dt);
    const h = this.head;
    h.rotation.y = clamp(this.yawRate * 0.05, -0.45, 0.45) + (this.mode === 'menu' ? Math.sin(t * 0.6) * 0.2 : 0);
    h.rotation.x = sit * 0.3 + chomp - duck + air * 0.12 + Math.sin(this.phase * 2) * 0.03 * this.stride - dead * 0.2;
    h.rotation.z = this.tilt;

    // tail wag
    const happy = this.happyT > 0 ? 1 : 0;
    const wagF = happy ? 28 : speed > 0.5 ? 15 : 9;
    const wagA = (happy ? 0.75 : speed > 0.5 ? 0.38 : 0.55) * (1 - dead);
    this.tail.rotation.y = Math.sin(t * wagF) * wagA;
    this.tail.rotation.x = -0.1 + air * 0.35 - happy * 0.15 + dead * 0.9 - (this.hurtT > 0 ? -0.6 : 0);

    // ears: damped springs pushed by acceleration, vertical speed and turning
    const lift = air * clamp(-v.y * 0.13, -0.2, 0.95) + bob * 9 * Math.cos(this.phase * 2) * 0.4;
    this.ears.forEach((e, i) => {
      const side = i === 0 ? 1 : -1;
      let txr = clamp(this.accelF * 0.018, -0.5, 0.6) + speed * 0.06 + (this.hurtT > 0 ? 0.8 : 0) - happy * 0.15 + sit * 0.05;
      let tzr = 0.05 + lift + clamp(this.yawRate * side * 0.05, -0.3, 0.3) + happy * 0.25 - (this.hurtT > 0 ? 0.1 : 0) + dead * 0.5;
      e.vx += ((txr - e.rx) * 140 - e.vx * 9) * dt;
      e.rx += e.vx * dt;
      e.vz += ((tzr - e.rz) * 120 - e.vz * 8) * dt;
      e.rz += e.vz * dt;
      e.rx = clamp(e.rx, -0.9, 1.2);
      e.rz = clamp(e.rz, -0.4, 1.3);
      this.earPivots[i].rotation.x = e.rx;
      this.earPivots[i].rotation.z = e.rz * side;
    });

    // eyes: blink, happy squint, closed when knocked out
    this.blinkT -= dt;
    let open = 1;
    if (this.blinkT < 0.12) open = 0.15;
    if (this.blinkT < 0) this.blinkT = rand(2.2, 5);
    if (happy) open = 0.35;
    if (this.hurtT > 0.25) open = 0.2;
    open = lerp(open, 0.12, dead);
    for (const e of this.eyes) e.scale.y = damp(e.scale.y, open, 30, dt);

    // tongue out when running hard or celebrating
    this.tongue.visible = (playing && speed > 4.6) || happy === 1 || dead > 0.5;
  }

  /** World-space capsules and spheres used for item contact checks. */
  contactShapes() {
    const s = Math.sin(this.heading), c = Math.cos(this.heading);
    const p = this.pos;
    const w = (lx, ly, lz) => [p.x + lx * c + lz * s, p.y + ly, p.z - lx * s + lz * c];
    return [
      { a: w(0, 0.3, -0.25), b: w(0, 0.38, 0.2), r: 0.18 },
      { a: w(0, 0.55, 0.32), b: w(0, 0.55, 0.32), r: 0.15 },
      { a: w(0, 0.07, -0.24), b: w(0, 0.07, 0.22), r: 0.13 },
    ];
  }

  mouthWorld(out) {
    const s = Math.sin(this.heading), c = Math.cos(this.heading);
    return out.set(this.pos.x + 0.4 * s, this.pos.y + 0.5, this.pos.z + 0.4 * c);
  }
}
