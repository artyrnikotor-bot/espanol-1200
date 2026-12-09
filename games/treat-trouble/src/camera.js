// Third-person camera: follows behind and above the dog, orbits with mouse / Q,E / touch,
// pulls in when a wall is in the way and swings behind the dog when it runs.
import * as THREE from 'three';
import { clamp, damp, dampAngle, lerp } from './util.js';
import { raycastBoxes } from './physics.js';

const _dir = new THREE.Vector3();
const PROBES = [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.16], [0, -0.12]];

export class FollowCam {
  constructor(camera, boxes, bounds) {
    this.cam = camera;
    this.boxes = boxes;
    this.bounds = bounds;
    this.mode = 'menu';
    this.menuDist = 2.1;
    this.yaw = 0;
    this.pitch = 0.36;
    this.dist = 3.5;
    this.curYaw = 0;
    this.curPitch = 0.22;
    this.curDist = 2.2;
    this.boom = 2.2;
    this.target = new THREE.Vector3();
    this.lastManual = -10;
    this.time = 0;
    this.blend = 1;
    this.shakeAmt = 0;
    this.reduceMotion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  setMode(mode, dog) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.blend = 0;
    if (mode === 'play' && dog) {
      this.yaw = dog.heading + Math.PI;
      this.pitch = 0.36;
    }
    if (mode === 'over') this.yaw = this.curYaw;
  }

  /** Jump straight to the play framing (used on restart). */
  snap(dog) {
    this.yaw = this.curYaw = dog.heading + Math.PI;
    this.pitch = this.curPitch = 0.36;
    this.curDist = this.boom = this.dist;
    this.target.set(dog.pos.x, dog.pos.y + 0.5, dog.pos.z);
    this.blend = 1;
  }

  shake(amount) {
    if (!this.reduceMotion) this.shakeAmt = Math.max(this.shakeAmt, amount);
  }

  update(dt, dog, look, turn, forwardish) {
    this.time += dt;
    this.blend = Math.min(1, this.blend + dt * 0.9);
    let yaw, pitch, dist, lift;
    if (this.mode === 'menu') {
      yaw = dog.heading + Math.sin(this.time * 0.22) * 0.55;
      pitch = 0.18;
      dist = this.menuDist;
      lift = 0.4;
    } else if (this.mode === 'over') {
      this.yaw += dt * 0.25;
      yaw = this.yaw;
      pitch = 0.6;
      dist = Math.max(2.3, this.menuDist);
      lift = 0.2;
    } else {
      if (look.dx || look.dy || turn) this.lastManual = this.time;
      this.yaw -= look.dx * 0.0042;
      this.pitch = clamp(this.pitch + look.dy * 0.0032, 0.06, 1.15);
      this.yaw += turn * 2.4 * dt;
      if (look.wheel) this.dist = clamp(this.dist * (1 + look.wheel * 0.0011), 2.0, 6.0);
      const speed = Math.hypot(dog.vel.x, dog.vel.z);
      if (this.time - this.lastManual > 1.2 && speed > 1 && forwardish) {
        this.yaw = dampAngle(this.yaw, dog.heading + Math.PI, 1.5 * Math.min(1, speed / 4), dt);
      }
      yaw = this.yaw;
      pitch = this.pitch;
      dist = this.dist;
      lift = 0.5;
    }
    const rate = lerp(2.2, this.mode === 'play' ? 20 : 3, this.blend * this.blend);
    this.curYaw = dampAngle(this.curYaw, yaw, rate, dt);
    this.curPitch = damp(this.curPitch, pitch, rate, dt);
    this.curDist = damp(this.curDist, dist, 4, dt);

    const t = this.target;
    t.x = damp(t.x, dog.pos.x, 14, dt);
    t.z = damp(t.z, dog.pos.z, 14, dt);
    t.y = damp(t.y, dog.pos.y + lift, 6, dt);

    const cp = Math.cos(this.curPitch), sp = Math.sin(this.curPitch);
    _dir.set(Math.sin(this.curYaw) * cp, sp, Math.cos(this.curYaw) * cp);
    const rx = Math.cos(this.curYaw), rz = -Math.sin(this.curYaw);
    // keep walls out of the way: probe a small cross of rays, take the shortest
    let allowed = this.curDist;
    for (const [ox, oy] of PROBES) {
      const hit = raycastBoxes(this.boxes, t.x + rx * ox, t.y + oy, t.z + rz * ox, _dir.x, _dir.y, _dir.z, this.curDist + 0.25);
      allowed = Math.min(allowed, hit - 0.25);
    }
    allowed = Math.max(0.5, allowed);
    this.boom = allowed < this.boom ? allowed : damp(this.boom, allowed, 3, dt);

    const p = this.cam.position;
    p.set(t.x + _dir.x * this.boom, t.y + _dir.y * this.boom, t.z + _dir.z * this.boom);
    // squeezed by a wall: rise up and look down at the pup instead of pressing against its back
    const squeeze = clamp(1 - this.boom / Math.max(0.01, this.curDist), 0, 1);
    if (squeeze > 0) {
      const up = Math.min(squeeze * 0.9, raycastBoxes(this.boxes, p.x, p.y, p.z, 0, 1, 0, 1) - 0.12);
      if (up > 0) p.y += up;
    }
    p.y = clamp(p.y, 0.22, this.bounds.maxY - 0.18);
    if (this.shakeAmt > 0.001) {
      p.x += (Math.random() - 0.5) * this.shakeAmt;
      p.y += (Math.random() - 0.5) * this.shakeAmt;
      p.z += (Math.random() - 0.5) * this.shakeAmt;
      this.shakeAmt = damp(this.shakeAmt, 0, 8, dt);
    }
    this.cam.lookAt(t);
  }
}
