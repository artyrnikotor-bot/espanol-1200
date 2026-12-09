// Pooled sprite particles: sparkles and hearts for treats, stars for bumps, puffs for poofs.
import * as THREE from 'three';
import { sprite } from './textures.js';
import { rand } from './util.js';

const KINDS = {
  sparkle: { tex: 'sparkle', color: 0xffe08a, life: [0.45, 0.75], size: [0.1, 0.2], speed: [1.2, 2.6], up: [1.0, 2.4], gravity: 4, grow: -0.5, spin: 4, drag: 2 },
  heart: { tex: 'heart', color: 0xffffff, life: [0.8, 1.1], size: [0.1, 0.15], speed: [0.2, 0.6], up: [0.8, 1.3], gravity: -0.3, grow: 0.25, spin: 0, drag: 1.5 },
  star: { tex: 'star', color: 0xffffff, life: [0.6, 0.85], size: [0.08, 0.12], speed: [0.8, 1.5], up: [0.6, 1.3], gravity: 2.2, grow: 0, spin: 6, drag: 1 },
  puff: { tex: 'puff', color: 0xf4eee6, life: [0.35, 0.55], size: [0.12, 0.2], speed: [0.3, 0.9], up: [0.2, 0.6], gravity: -0.3, grow: 1.6, spin: 0, drag: 3 },
  dust: { tex: 'puff', color: 0xe8dac4, life: [0.3, 0.45], size: [0.08, 0.14], speed: [0.7, 1.3], up: [0.05, 0.3], gravity: 0, grow: 1.3, spin: 0, drag: 4 },
  glint: { tex: 'sparkle', color: 0xffffff, life: [0.4, 0.4], size: [0.2, 0.2], speed: [0, 0], up: [0, 0], gravity: 0, grow: -0.9, spin: 3, drag: 0 },
};

export class Effects {
  constructor(scene) {
    this.textures = { sparkle: sprite('sparkle'), heart: sprite('heart'), star: sprite('star'), puff: sprite('puff') };
    this.pool = [];
    for (let i = 0; i < 160; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.textures.sparkle, transparent: true, depthWrite: false });
      const s = new THREE.Sprite(mat);
      s.visible = false;
      s.renderOrder = 5;
      scene.add(s);
      this.pool.push({ s, mat, active: false, vel: new THREE.Vector3(), life: 0, max: 1, size: 0.1, kind: KINDS.sparkle, rot: 0, spin: 0 });
    }
    this.cursor = 0;
  }

  burst(kind, pos, count = 8) {
    const k = KINDS[kind];
    for (let i = 0; i < count; i++) {
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.pool.length;
      p.kind = k;
      p.active = true;
      p.s.visible = true;
      p.mat.map = this.textures[k.tex];
      p.mat.color.setHex(k.color);
      p.mat.opacity = 1;
      p.s.position.copy(pos);
      const a = Math.random() * Math.PI * 2, sp = rand(k.speed[0], k.speed[1]);
      p.vel.set(Math.cos(a) * sp, rand(k.up[0], k.up[1]), Math.sin(a) * sp);
      p.life = p.max = rand(k.life[0], k.life[1]);
      p.size = rand(k.size[0], k.size[1]);
      p.rot = Math.random() * Math.PI * 2;
      p.spin = (Math.random() - 0.5) * 2 * k.spin;
      p.s.scale.setScalar(p.size);
    }
  }

  update(dt) {
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.s.visible = false;
        continue;
      }
      const k = p.kind;
      p.vel.y -= k.gravity * dt;
      if (k.drag) p.vel.multiplyScalar(Math.exp(-k.drag * dt));
      p.s.position.addScaledVector(p.vel, dt);
      const t = 1 - p.life / p.max;
      p.s.scale.setScalar(Math.max(0.01, p.size * (1 + k.grow * t)));
      p.mat.opacity = Math.min(1, (p.life / p.max) * 2.2);
      p.rot += p.spin * dt;
      p.mat.rotation = p.rot;
    }
  }

  clear() {
    for (const p of this.pool) {
      p.active = false;
      p.s.visible = false;
    }
  }
}
