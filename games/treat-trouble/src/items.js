// Things that fall out of the bag: snacks (+1), pencils and pushpins (-1 life), knives (game over).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { collideSphere, supportHeight, distSqPointSegment } from './physics.js';
import { clamp, damp, rand } from './util.js';
import { blobShadow, steakTop } from './textures.js';

export const ITEM_GRAVITY = 11;

/** r: physics radius, reach: extra contact distance, rest: centre height when lying down, life: seconds on the floor */
export const TYPES = {
  drumstick: { kind: 'food', label: 'drumstick', r: 0.1, reach: 0.17, rest: 0.078, bounce: 0.32, life: 8.5 },
  steak: { kind: 'food', label: 'steak', r: 0.1, reach: 0.17, rest: 0.026, bounce: 0.22, life: 8.5 },
  cake: { kind: 'food', label: 'cake', r: 0.1, reach: 0.17, rest: 0.058, bounce: 0.18, life: 8.5 },
  bone: { kind: 'food', label: 'biscuit', r: 0.09, reach: 0.17, rest: 0.042, bounce: 0.45, life: 8.5 },
  donut: { kind: 'food', label: 'donut', r: 0.09, reach: 0.17, rest: 0.045, bounce: 0.38, life: 8.5 },
  pencil: { kind: 'hazard', label: 'pencil', r: 0.07, reach: 0.09, rest: 0.026, bounce: 0.5, life: 7 },
  pushpin: { kind: 'hazard', label: 'pushpin', r: 0.07, reach: 0.07, rest: 0.058, bounce: 0.4, life: 7 },
  knife: { kind: 'deadly', label: 'knife', r: 0.07, reach: 0.1, rest: 0.015, bounce: 0.22, life: 6 },
};
export const FOODS = ['drumstick', 'steak', 'cake', 'bone', 'donut'];
export const HAZARDS = ['pencil', 'pencil', 'pushpin'];
const RING_COLOR = { food: 0xffc53d, hazard: 0xff8a2b, deadly: 0xff2d45 };
const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _v = new THREE.Vector3();

const M = (color, r = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, ...extra });
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, rot = null, scale = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/** Each model rests with its local +Y up and sits roughly centred on the origin. */
function buildModel(type) {
  const g = new THREE.Group();
  switch (type) {
    case 'drumstick': {
      mesh(g, new THREE.SphereGeometry(1, 22, 16), M(0xb0552b, 0.55), 0.04, 0, 0, null, [0.125, 0.085, 0.1]);
      mesh(g, new THREE.SphereGeometry(1, 14, 10), M(0xd9844a, 0.5), 0.06, 0.045, 0.02, [0, 0, 0.3], [0.06, 0.035, 0.05]);
      mesh(g, new THREE.SphereGeometry(1, 12, 10), M(0x7e3a1c, 0.7), 0.0, 0.05, -0.04, null, [0.035, 0.02, 0.025]);
      const boneM = M(0xf6efe2, 0.45);
      mesh(g, new THREE.CylinderGeometry(0.022, 0.026, 0.12, 12), boneM, -0.13, 0, 0, [0, 0, Math.PI / 2]);
      mesh(g, new THREE.SphereGeometry(0.031, 12, 10), boneM, -0.2, 0, 0.024);
      mesh(g, new THREE.SphereGeometry(0.031, 12, 10), boneM, -0.2, 0, -0.024);
      break;
    }
    case 'steak': {
      const top = M(0xffffff, 0.55, { map: steakTop() });
      const slab = mesh(g, new THREE.CylinderGeometry(0.13, 0.13, 0.045, 28), [M(0x7a3322, 0.7), top, top]);
      slab.scale.z = 0.72;
      mesh(g, new THREE.CylinderGeometry(0.139, 0.139, 0.033, 28), M(0xf5e2c8, 0.6), -0.006, 0, 0, null, [1, 1, 0.76]);
      break;
    }
    case 'cake': {
      const shape = new THREE.Shape();
      shape.moveTo(0.12, 0);
      shape.lineTo(-0.075, 0.078);
      shape.lineTo(-0.075, -0.078);
      shape.closePath();
      const layers = [[0.042, 0xf3d29b], [0.014, 0xfff7ec], [0.042, 0xf3d29b], [0.016, 0xff8fb1]];
      let y = -0.057;
      for (const [h, color] of layers) {
        const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
        geo.rotateX(-Math.PI / 2);
        mesh(g, geo, M(color, 0.75), 0, y, 0);
        y += h;
      }
      mesh(g, new THREE.SphereGeometry(0.026, 16, 12), M(0xe63950, 0.3), -0.035, y + 0.022, 0);
      mesh(g, new THREE.SphereGeometry(0.022, 12, 10), M(0xffffff, 0.6), -0.035, y + 0.006, 0.035, null, [1, 0.7, 1]);
      break;
    }
    case 'bone': {
      const m = M(0xe0a45c, 0.8);
      mesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.16, 14), m, 0, 0, 0, [0, 0, Math.PI / 2]);
      for (const [x, z] of [[0.09, 0.03], [0.09, -0.03], [-0.09, 0.03], [-0.09, -0.03]]) mesh(g, new THREE.SphereGeometry(0.041, 14, 12), m, x, 0, z);
      break;
    }
    case 'donut': {
      mesh(g, new THREE.TorusGeometry(0.072, 0.042, 14, 28), M(0xe3a560, 0.7), 0, 0, 0, [Math.PI / 2, 0, 0]);
      const icing = new THREE.TorusGeometry(0.073, 0.043, 12, 28);
      icing.rotateX(Math.PI / 2);
      icing.scale(1, 0.55, 1);
      mesh(g, icing, M(0xff8fb1, 0.35), 0, 0.016, 0);
      const colors = [0xffffff, 0xffd34d, 0x6fd3ff, 0x7ed957, 0xff5a5f];
      const sg = new THREE.CapsuleGeometry(0.005, 0.016, 2, 6);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + i * 0.37, rr = 0.06 + (i % 3) * 0.012;
        mesh(g, sg, M(colors[i % colors.length], 0.5), Math.cos(a) * rr, 0.04, Math.sin(a) * rr, [Math.PI / 2, 0, a * 1.7]);
      }
      break;
    }
    case 'pencil': {
      mesh(g, new THREE.CylinderGeometry(0.024, 0.024, 0.3, 6), M(0xf6c431, 0.55), 0, 0, 0, [0, 0, Math.PI / 2]);
      mesh(g, new THREE.CylinderGeometry(0.0255, 0.0255, 0.036, 16), M(0xc9ced6, 0.3, { metalness: 0.85 }), -0.168, 0, 0, [0, 0, Math.PI / 2]);
      mesh(g, new THREE.CylinderGeometry(0.023, 0.023, 0.032, 16), M(0xf49ac1, 0.8), -0.2, 0, 0, [0, 0, Math.PI / 2]);
      mesh(g, new THREE.ConeGeometry(0.024, 0.062, 6), M(0xebc69c, 0.8), 0.181, 0, 0, [0, 0, -Math.PI / 2]);
      mesh(g, new THREE.ConeGeometry(0.0086, 0.022, 10), M(0x2e2e33, 0.5), 0.201, 0, 0, [0, 0, -Math.PI / 2]);
      break;
    }
    case 'pushpin': {
      const red = M(0xe5484d, 0.35);
      mesh(g, new THREE.CylinderGeometry(0.058, 0.058, 0.024, 26), red, -0.07, 0, 0, [0, 0, Math.PI / 2]);
      mesh(g, new THREE.SphereGeometry(0.05, 18, 12), M(0xff6b6f, 0.3), -0.083, 0, 0, null, [0.45, 1, 1]);
      mesh(g, new THREE.CylinderGeometry(0.028, 0.036, 0.07, 18), red, -0.025, 0, 0, [0, 0, Math.PI / 2]);
      mesh(g, new THREE.ConeGeometry(0.0075, 0.085, 10), M(0xc9ced6, 0.25, { metalness: 0.9 }), 0.052, 0, 0, [0, 0, -Math.PI / 2]);
      break;
    }
    case 'knife': {
      const blade = new THREE.Shape();
      blade.moveTo(0, 0.014);
      blade.lineTo(0.24, 0.012);
      blade.quadraticCurveTo(0.3, 0.01, 0.33, -0.004);
      blade.quadraticCurveTo(0.27, -0.042, 0.14, -0.05);
      blade.lineTo(0, -0.05);
      blade.closePath();
      const bg = new THREE.ExtrudeGeometry(blade, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 1 });
      bg.translate(-0.1, 0.018, -0.002);
      bg.rotateX(-Math.PI / 2);
      mesh(g, bg, M(0xe9ecf0, 0.2, { metalness: 1 }));
      mesh(g, new RoundedBoxGeometry(0.13, 0.024, 0.034, 3, 0.01), M(0x2b2522, 0.6), -0.165, 0, 0);
      mesh(g, new RoundedBoxGeometry(0.02, 0.028, 0.042, 2, 0.006), M(0xc9ced6, 0.25, { metalness: 0.9 }), -0.1, 0, 0);
      const rivet = M(0xd9dde3, 0.2, { metalness: 0.9 });
      for (const x of [-0.135, -0.17, -0.205]) mesh(g, new THREE.CylinderGeometry(0.0045, 0.0045, 0.026, 10), rivet, x, 0, 0);
      g.scale.setScalar(1.12);
      break;
    }
    default:
      break;
  }
  return g;
}

export class Items {
  constructor(scene, boxes, bounds) {
    this.scene = scene;
    this.boxes = boxes;
    this.bounds = bounds;
    this.list = [];
    this.templates = {};
    for (const t of Object.keys(TYPES)) this.templates[t] = buildModel(t);
    this.shadowTex = blobShadow();
    this.shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.ringGeo = new THREE.RingGeometry(0.76, 1, 40).rotateX(-Math.PI / 2);
    this.events = { land: null, expire: null, glint: null };
  }

  spawn(type, pos, vel) {
    const def = TYPES[type];
    const model = this.templates[type].clone();
    const root = new THREE.Group();
    root.add(model);
    root.position.copy(pos);
    root.quaternion.setFromEuler(new THREE.Euler(rand(0, 6.28), rand(0, 6.28), rand(0, 6.28)));
    const shadow = new THREE.Mesh(this.shadowGeo, new THREE.MeshBasicMaterial({ map: this.shadowTex, color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }));
    const ring = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: RING_COLOR[def.kind], transparent: true, opacity: 0.85, depthWrite: false }));
    shadow.renderOrder = 1;
    ring.renderOrder = 2;
    this.scene.add(root, shadow, ring);
    const spin = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(6, 11));
    const item = {
      type, def, kind: def.kind, mesh: root, shadow, ring,
      pos: root.position, q: root.quaternion, vel: vel.clone(), spin,
      state: 'fly', landed: false, age: 0, flightT: 0, restT: 0, support: 0,
      restQ: new THREE.Quaternion(), t: 0, from: new THREE.Vector3(), to: new THREE.Vector3(),
      glintT: rand(0.2, 0.8), pred: this.predict(pos, vel, def.r),
    };
    this.list.push(item);
    return item;
  }

  /** Where the item will first come to rest on a surface (for the landing ring). */
  predict(p0, v0, r) {
    const p = p0.clone(), v = v0.clone();
    const dt = 1 / 90;
    for (let t = 0; t < 3; t += dt) {
      v.y -= ITEM_GRAVITY * dt;
      p.addScaledVector(v, dt);
      if (p.y <= r) return { x: p.x, y: 0, z: p.z, t };
      if (collideSphere(this.boxes, p, v, r, 0.3, 0) > 0.6) return { x: p.x, y: p.y - r, z: p.z, t };
    }
    return { x: p.x, y: 0, z: p.z, t: 3 };
  }

  physics(dt) {
    const b = this.bounds;
    for (const it of this.list) {
      if (it.state !== 'fly') continue;
      const v = it.vel, p = it.pos, d = it.def;
      v.y -= ITEM_GRAVITY * dt;
      p.addScaledVector(v, dt);
      let ground = 0;
      if (p.y < d.r) {
        p.y = d.r;
        if (v.y < 0) {
          v.y = -v.y * d.bounce;
          v.x *= 0.8;
          v.z *= 0.8;
        }
        ground = 1;
      }
      const g = collideSphere(this.boxes, p, v, d.r, d.bounce, 0.02);
      if (g > ground) ground = g;
      if (ground > 0.6) {
        if (!it.landed) {
          it.landed = true;
          it.spin.multiplyScalar(0.5);
          if (this.events.land) this.events.land(it);
        }
        const f = Math.exp(-3.5 * dt);
        v.x *= f;
        v.z *= f;
        if (Math.abs(v.y) < 0.65 && Math.hypot(v.x, v.z) < 0.4) this.settle(it);
      }
      // safety net: never leave the house
      p.x = clamp(p.x, b.minX + d.r, b.maxX - d.r);
      p.z = clamp(p.z, b.minZ + d.r, b.maxZ - d.r);
      if (p.y > b.maxY - d.r) { p.y = b.maxY - d.r; if (v.y > 0) v.y = 0; }
    }
  }

  settle(it) {
    it.state = 'rest';
    it.vel.set(0, 0, 0);
    it.support = supportHeight(this.boxes, it.pos.x, it.pos.z, 0.02, it.pos.y + 0.02);
    const ax = _v.set(1, 0, 0).applyQuaternion(it.q);
    it.restQ.setFromAxisAngle(UP, Math.atan2(-ax.z, ax.x));
    // too high for a pup to reach (say, on top of the TV): start blinking out right away
    it.restT = it.support > 1.1 ? Math.max(0, it.def.life - 2.2) : 0;
  }

  eat(it, mouth) {
    it.state = 'eaten';
    it.t = 0;
    it.from.copy(it.pos);
    it.to.copy(mouth);
    it.ring.visible = false;
    it.shadow.visible = false;
    it.mesh.visible = true;
  }

  poof(it) {
    it.state = 'poof';
    it.t = 0;
    it.ring.visible = false;
    it.mesh.visible = true;
    if (this.events.expire) this.events.expire(it);
  }

  touches(it, shapes) {
    const p = it.pos, reach = it.def.reach;
    for (const s of shapes) {
      const rr = s.r + reach;
      if (distSqPointSegment(p.x, p.y, p.z, s.a[0], s.a[1], s.a[2], s.b[0], s.b[1], s.b[2]) < rr * rr) return true;
    }
    return false;
  }

  /** Per-frame: spin, settle, expire, contacts and ground indicators. */
  update(dt, shapes, onContact) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const it = this.list[i];
      it.age += dt;
      if (it.state === 'fly') {
        it.flightT += dt;
        const w = it.spin.length();
        if (w > 0) it.q.premultiply(_q.setFromAxisAngle(_v.copy(it.spin).divideScalar(w), w * dt));
      } else if (it.state === 'rest') {
        it.restT += dt;
        it.pos.y = damp(it.pos.y, it.support + it.def.rest, 14, dt);
        it.q.slerp(it.restQ, 1 - Math.exp(-12 * dt));
        if (it.restT > it.def.life) this.poof(it);
      } else if (it.state === 'eaten') {
        it.t += dt;
        const k = Math.min(1, it.t / 0.16);
        it.pos.lerpVectors(it.from, it.to, k);
        it.mesh.scale.setScalar(Math.max(0.01, 1 - k));
        if (k >= 1) { this.remove(i); continue; }
      } else if (it.state === 'poof') {
        it.t += dt;
        const k = Math.min(1, it.t / 0.22);
        it.mesh.scale.setScalar(Math.max(0.01, 1 + k * 0.3 - k * k * 1.3));
        it.shadow.material.opacity *= 0.85;
        if (k >= 1) { this.remove(i); continue; }
      }
      if (shapes && (it.state === 'fly' || it.state === 'rest') && (it.kind === 'food' || it.age > 0.08) && this.touches(it, shapes)) {
        onContact(it);
      }
      if (it.state === 'fly' || it.state === 'rest') this.indicators(it, dt);
      if (it.kind === 'deadly' && it.state === 'rest' && this.events.glint) {
        it.glintT -= dt;
        if (it.glintT <= 0) {
          it.glintT = rand(0.7, 1.4);
          this.events.glint(it);
        }
      }
    }
  }

  indicators(it) {
    const p = it.pos, { shadow, ring } = it;
    const sup = it.state === 'rest' ? it.support : supportHeight(this.boxes, p.x, p.z, 0.02, p.y - 0.02);
    const h = Math.max(0, p.y - sup);
    shadow.position.set(p.x, sup + 0.012, p.z);
    const ss = it.def.r * 2.6 + h * 0.16;
    shadow.scale.set(ss, 1, ss);
    shadow.material.opacity = 0.5 * clamp(1 - h / 3, 0.25, 1);
    if (!it.landed) {
      const remain = clamp(1 - it.flightT / Math.max(0.05, it.pred.t), 0, 1);
      ring.position.set(it.pred.x, it.pred.y + 0.016, it.pred.z);
      const rs = 0.2 + remain * 0.34;
      ring.scale.set(rs, 1, rs);
      ring.material.opacity = 0.92;
    } else {
      ring.position.set(p.x, sup + 0.016, p.z);
      const pulse = 1 + Math.sin(it.age * (it.kind === 'deadly' ? 9 : 4)) * 0.09;
      const base = it.kind === 'food' ? 0.25 : it.kind === 'deadly' ? 0.31 : 0.23;
      ring.scale.set(base * pulse, 1, base * pulse);
      ring.material.opacity = 0.78;
    }
    let vis = true;
    if (it.state === 'rest' && it.restT > it.def.life - 2) {
      const late = it.restT - (it.def.life - 2);
      vis = Math.sin(late * (12 + late * 14)) > -0.3;
    }
    it.mesh.visible = vis;
    ring.visible = vis;
  }

  count(kind) {
    let n = 0;
    for (const it of this.list) if (it.kind === kind && (it.state === 'fly' || it.state === 'rest')) n++;
    return n;
  }

  remove(index) {
    const it = this.list[index];
    this.scene.remove(it.mesh, it.shadow, it.ring);
    it.shadow.material.dispose();
    it.ring.material.dispose();
    this.list.splice(index, 1);
  }

  clear() {
    for (let i = this.list.length - 1; i >= 0; i--) this.remove(i);
  }
}
