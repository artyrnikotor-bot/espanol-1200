// The owner: walks the house's route graph with a leaky tote bag on one shoulder.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, damp, dampAngle, angleDelta, rand, TAU } from './util.js';
import { mergeChildren } from './merge.js';

const M = (color, r = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, ...extra });

export class Owner {
  constructor(graph) {
    this.graph = graph;
    this.radius = 0.3;
    this.root = new THREE.Group();
    this.root.name = 'owner';
    this.pos = this.root.position;
    this.heading = 0;
    this.speed = 0;
    this.walkSpeed = 1.25;
    this.phase = 0;
    this.cur = 'L5';
    this.prev = null;
    this.target = 'L6';
    this.recent = [];
    this.pauseT = 0;
    this.pauseHeading = null;
    this.wiggle = 0;
    this.shock = 0;
    this.shocked = false;
    this.swing = { x: 0, vx: 0, z: 0, vz: 0 };
    this.time = 0;
    this.build();
  }

  build() {
    const skin = M(0xf1c39d, 0.7), hair = M(0x5a3826, 0.85), sweater = M(0x2f8f86, 0.95), jeans = M(0x3d5a80, 0.9);
    const shoe = M(0xfafafa, 0.6), canvas = M(0xefe3c6, 1), navy = M(0x1d2850, 0.9);
    const add = (parent, geo, mat, x, y, z, rot) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const R = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
    const body = (this.body = new THREE.Group());
    this.root.add(body);

    // legs (pivot at the hip)
    this.legs = [];
    for (const s of [1, -1]) {
      const leg = new THREE.Group();
      leg.position.set(0.1 * s, 0.92, 0);
      add(leg, new THREE.CapsuleGeometry(0.075, 0.62, 6, 14), jeans, 0, -0.42, 0);
      add(leg, R(0.12, 0.09, 0.27, 0.04), shoe, 0, -0.855, 0.045);
      body.add(leg);
      this.legs.push(leg);
    }
    add(body, R(0.34, 0.22, 0.22, 0.08), jeans, 0, 0.97, 0);

    // torso (pivot at the waist)
    const torso = (this.torso = new THREE.Group());
    torso.position.y = 1.0;
    body.add(torso);
    add(torso, R(0.42, 0.52, 0.26, 0.11), sweater, 0, 0.27, 0);
    add(torso, R(0.44, 0.08, 0.27, 0.035), M(0x267a72, 0.95), 0, 0.03, 0);
    add(torso, new THREE.CylinderGeometry(0.055, 0.06, 0.1, 14), skin, 0, 0.56, 0);
    // head
    const head = (this.head = new THREE.Group());
    head.position.y = 0.7;
    torso.add(head);
    add(head, new THREE.SphereGeometry(0.135, 28, 20), skin, 0, 0, 0).scale.set(1, 1.08, 1);
    const hairCap = add(head, new THREE.SphereGeometry(0.147, 28, 18, 0, TAU, 0, Math.PI * 0.58), hair, 0, 0.018, -0.012, [-0.42, 0, 0]);
    hairCap.scale.set(1.02, 1.05, 1.04);
    add(head, new THREE.SphereGeometry(0.066, 18, 14), hair, 0, 0.13, -0.09);
    const eyeM = M(0x2a1c16, 0.3);
    for (const s of [1, -1]) {
      add(head, new THREE.SphereGeometry(0.016, 12, 10), eyeM, 0.048 * s, 0.012, 0.124).scale.set(1, 1.25, 0.6);
      add(head, new THREE.BoxGeometry(0.04, 0.008, 0.008), hair, 0.048 * s, 0.05, 0.13, [0, 0, -0.12 * s]);
      add(head, new THREE.SphereGeometry(0.022, 12, 10), M(0xff9a8f, 0.9, { transparent: true, opacity: 0.55 }), 0.082 * s, -0.026, 0.108).scale.set(1, 0.7, 0.35);
    }
    add(head, new THREE.SphereGeometry(0.017, 12, 10), M(0xe8ae86, 0.7), 0, -0.008, 0.136);
    add(head, new THREE.TorusGeometry(0.03, 0.007, 6, 14, Math.PI), M(0x9c3b3b, 0.6), 0, -0.042, 0.124, [0, 0, Math.PI]);

    // arms (pivot at the shoulder)
    const arm = (side) => {
      const sh = new THREE.Group();
      sh.position.set(0.255 * side, 0.47, 0);
      add(sh, new THREE.CapsuleGeometry(0.06, 0.2, 6, 12), sweater, 0, -0.14, 0);
      const elbow = new THREE.Group();
      elbow.position.y = -0.29;
      add(elbow, new THREE.CapsuleGeometry(0.054, 0.18, 6, 12), sweater, 0, -0.11, 0);
      add(elbow, new THREE.SphereGeometry(0.055, 14, 12), skin, 0, -0.27, 0);
      sh.add(elbow);
      torso.add(sh);
      return { sh, elbow };
    };
    this.armL = arm(1);
    this.armR = arm(-1);

    // tote bag hanging from the right shoulder
    const bag = (this.bag = new THREE.Group());
    bag.position.set(-0.29, 0.47, 0.0);
    torso.add(bag);
    add(bag, new THREE.BoxGeometry(0.02, 0.4, 0.035), canvas, -0.03, -0.19, 0.06, [0, 0, 0.08]);
    add(bag, new THREE.BoxGeometry(0.02, 0.4, 0.035), canvas, -0.03, -0.19, -0.06, [0, 0, 0.08]);
    add(bag, R(0.15, 0.36, 0.4, 0.045), canvas, -0.07, -0.56, 0);
    add(bag, R(0.155, 0.07, 0.405, 0.02), navy, -0.07, -0.47, 0);
    add(bag, new THREE.CapsuleGeometry(0.032, 0.28, 6, 12), M(0xd99a52, 0.8), -0.06, -0.33, 0.09, [0.45, 0, 0.12]);
    add(bag, new THREE.CylinderGeometry(0.02, 0.022, 0.26, 10), M(0xe8f0d6, 0.8), -0.08, -0.33, -0.08, [-0.3, 0, -0.1]);
    for (let i = 0; i < 3; i++) add(bag, new THREE.SphereGeometry(0.045, 10, 8), M(0x5d9b58, 0.85), -0.09 + i * 0.02, -0.18 + i * 0.02, -0.12 + i * 0.03).scale.set(0.6, 1.4, 0.6);
    add(bag, new THREE.SphereGeometry(0.05, 14, 12), M(0xd93b3b, 0.5), -0.07, -0.39, -0.01);
    this.bagMouth = new THREE.Vector3(-0.07, -0.33, 0);

    // pose the right arm holding the strap
    this.armR.sh.rotation.set(-0.35, 0, -0.18);
    this.armR.elbow.rotation.x = -1.45;

    mergeChildren(this.root);

    // every material can fade, so the owner never blocks the view of the pup
    this.materials = [];
    this.root.traverse((o) => {
      if (o.material && !this.materials.includes(o.material)) this.materials.push(o.material);
    });
    for (const m of this.materials) m.transparent = true;
    this.opacity = 1;
  }

  /** Eases the owner's opacity toward `target` (1 = solid). */
  fade(target, dt) {
    if (this.opacity === target) return;
    let o = damp(this.opacity, target, 10, dt);
    if (Math.abs(o - target) < 0.01) o = target;
    this.opacity = o;
    for (const m of this.materials) {
      m.opacity = o;
      m.depthWrite = o > 0.95;
    }
  }

  reset(nodeId = 'L5') {
    const n = this.graph.nodes[nodeId];
    this.pos.set(n.x, 0, n.z);
    this.cur = nodeId;
    this.prev = null;
    this.recent = [nodeId];
    this.target = this.chooseNext();
    const t = this.graph.nodes[this.target];
    this.heading = Math.atan2(t.x - n.x, t.z - n.z);
    this.speed = 0;
    this.pauseT = 0;
    this.wiggle = 0;
    this.shocked = false;
    this.shock = 0;
  }

  chooseNext() {
    const options = this.graph.links[this.cur].filter((id) => id !== this.prev);
    const list = options.length ? options : this.graph.links[this.cur];
    const weights = list.map((id) => (this.recent.includes(id) ? 0.25 : 1));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) {
      r -= weights[i];
      if (r <= 0) return list[i];
    }
    return list[list.length - 1];
  }

  /** Starts the bag shake that warns a drop is coming. */
  telegraph(duration) {
    this.wiggle = Math.max(this.wiggle, duration);
  }

  setShocked(on) {
    this.shocked = on;
  }

  update(dt, dog, allowPauses = true) {
    this.time += dt;
    const nodes = this.graph.nodes;
    let stopped = false;
    if (this.shocked) {
      stopped = true;
    } else if (this.pauseT > 0) {
      stopped = true;
      this.pauseT -= dt;
      if (this.pauseHeading !== null) this.heading = dampAngle(this.heading, this.pauseHeading, 4, dt);
    } else {
      const tgt = nodes[this.target];
      const dx = tgt.x - this.pos.x, dz = tgt.z - this.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.08) {
        this.prev = this.cur;
        this.cur = this.target;
        this.recent.push(this.cur);
        if (this.recent.length > 5) this.recent.shift();
        this.target = this.chooseNext();
        const stopHeading = this.graph.stops[this.cur];
        if (allowPauses && stopHeading !== undefined && Math.random() < 0.4) {
          this.pauseT = rand(1.0, 2.4);
          this.pauseHeading = stopHeading;
        } else {
          this.pauseHeading = null;
        }
      } else {
        let want = this.walkSpeed;
        this.heading = dampAngle(this.heading, Math.atan2(dx, dz), 7, dt);
        // politely wait if the dog is right in front
        if (dog) {
          const ddx = dog.pos.x - this.pos.x, ddz = dog.pos.z - this.pos.z;
          const dd = Math.hypot(ddx, ddz);
          if (dd < 0.95 && dog.pos.y < 1.2 && (ddx * dx + ddz * dz) / (dd * dist + 1e-6) > 0.35) want *= clamp((dd - 0.55) / 0.4, 0, 1);
        }
        const facing = Math.cos(angleDelta(this.heading, Math.atan2(dx, dz)));
        this.speed = damp(this.speed, want * clamp(facing, 0.2, 1), 5, dt);
        const step = Math.min(this.speed * dt, dist);
        this.pos.x += (dx / dist) * step;
        this.pos.z += (dz / dist) * step;
      }
    }
    if (stopped) this.speed = damp(this.speed, 0, 8, dt);
    this.animate(dt);
  }

  animate(dt) {
    const k = clamp(this.speed / 1.3, 0, 1.4);
    if (this.speed > 0.05) this.phase += TAU * (0.9 + this.speed * 0.55) * dt;
    const s = Math.sin(this.phase);
    this.root.rotation.y = this.heading;
    this.legs[0].rotation.x = s * 0.55 * k;
    this.legs[1].rotation.x = -s * 0.55 * k;
    this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.035 * k;
    this.torso.rotation.y = s * 0.07 * k;
    this.shock = damp(this.shock, this.shocked ? 1 : 0, 8, dt);
    const sh = this.shock;
    this.armL.sh.rotation.x = -s * 0.5 * k * (1 - sh) - 2.5 * sh;
    this.armL.sh.rotation.z = 0.08 + 0.3 * sh;
    this.armL.elbow.rotation.x = -0.25 * (1 - sh) - 0.9 * sh;
    this.armR.sh.rotation.x = -0.35 + s * 0.08 * k - 2.15 * sh;
    this.head.rotation.y = this.pauseT > 0 ? Math.sin(this.time * 1.4) * 0.45 : 0;
    this.head.rotation.x = -0.25 * sh;
    // bag: a spring pendulum, plus a shake before something falls out
    const sw = this.swing;
    const tx = -this.speed * 0.1 + Math.sin(this.phase * 2) * 0.05 * k;
    sw.vx += ((tx - sw.x) * 60 - sw.vx * 5) * dt;
    sw.x += sw.vx * dt;
    sw.vz += ((Math.sin(this.phase) * 0.04 * k - sw.z) * 60 - sw.vz * 5) * dt;
    sw.z += sw.vz * dt;
    let wx = 0, wz = 0;
    if (this.wiggle > 0) {
      this.wiggle -= dt;
      wx = Math.sin(this.time * 46) * 0.22;
      wz = Math.cos(this.time * 39) * 0.16;
    }
    this.bag.rotation.x = sw.x + wx;
    this.bag.rotation.z = 0.05 + sw.z + wz;
  }

  /** World position of the bag opening (where items pop out). */
  bagMouthWorld(out) {
    this.root.updateMatrixWorld(true);
    return this.bag.localToWorld(out.copy(this.bagMouth));
  }

  headWorld(out) {
    this.root.updateMatrixWorld(true);
    return this.head.localToWorld(out.set(0, 0.32, 0));
  }

  forward(out) {
    return out.set(Math.sin(this.heading), 0, Math.cos(this.heading));
  }
}
