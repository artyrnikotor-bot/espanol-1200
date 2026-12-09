// Procedural canvas textures, so the game ships as one file with no image assets.
import * as THREE from 'three';
import { mulberry32 } from './util.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c, { repeat = [1, 1], srgb = true, wrap = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  return t;
}

/** Warm oak planks; tiles seamlessly. One tile = 8 planks. */
export function woodFloor() {
  const S = 1024, W = 128;
  const [c, g] = makeCanvas(S, S);
  const rnd = mulberry32(11);
  const tones = [[203, 150, 98], [214, 162, 108], [192, 139, 88], [208, 156, 101], [219, 170, 117], [198, 146, 94]];
  const plank = (x, y, len, tone) => {
    for (const oy of [0, -S]) {
      const yy = y + oy;
      if (yy + len < 0 || yy > S) continue;
      g.fillStyle = `rgb(${tone[0]},${tone[1]},${tone[2]})`;
      g.fillRect(x, yy, W, len);
      const grad = g.createLinearGradient(x, 0, x + W, 0);
      grad.addColorStop(0, 'rgba(255,240,220,0.10)');
      grad.addColorStop(0.5, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(80,45,20,0.10)');
      g.fillStyle = grad;
      g.fillRect(x, yy, W, len);
      g.fillStyle = 'rgba(70,40,18,0.55)';
      g.fillRect(x, yy, W, 3);
    }
  };
  for (let col = 0; col < S / W; col++) {
    let y = Math.floor(rnd() * S);
    let covered = 0;
    while (covered < S) {
      const len = Math.min(300 + Math.floor(rnd() * 420), S - covered);
      const base = tones[Math.floor(rnd() * tones.length)];
      const v = (rnd() - 0.5) * 16;
      const tone = base.map((ch) => Math.round(ch + v));
      plank(col * W, y % S, len, tone);
      // grain
      for (let k = 0; k < 9; k++) {
        const x0 = col * W + 6 + rnd() * (W - 12);
        const alpha = 0.06 + rnd() * 0.09;
        g.strokeStyle = `rgba(105,62,30,${alpha})`;
        g.lineWidth = 0.8 + rnd() * 1.4;
        for (const oy of [0, -S]) {
          const y0 = (y % S) + oy;
          if (y0 + len < 0 || y0 > S) continue;
          g.beginPath();
          g.moveTo(x0, y0 + 4);
          for (let yy = 0; yy <= len; yy += 24) g.lineTo(x0 + Math.sin((yy + k * 37) * 0.018) * 2.6, y0 + yy);
          g.stroke();
        }
      }
      if (rnd() < 0.25) {
        const kx = col * W + 20 + rnd() * (W - 40), ky = (y + rnd() * len) % S;
        g.fillStyle = 'rgba(110,64,30,0.28)';
        g.beginPath();
        g.ellipse(kx, ky, 5 + rnd() * 4, 9 + rnd() * 6, 0, 0, Math.PI * 2);
        g.fill();
      }
      y += len;
      covered += len;
    }
    g.fillStyle = 'rgba(70,40,18,0.5)';
    g.fillRect(col * W, 0, 2, S);
  }
  return toTexture(c);
}

/** Two-tone kitchen tiles; one tile of the texture = 4 x 4 tiles. */
export function kitchenTiles() {
  const S = 512, n = 4, T = S / n;
  const [c, g] = makeCanvas(S, S);
  const rnd = mulberry32(5);
  g.fillStyle = '#d8ccb6';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const light = (i + j) % 2 === 0;
      const v = (rnd() - 0.5) * 10;
      const base = light ? [246, 239, 226] : [205, 219, 230];
      g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v | 0})`;
      g.fillRect(i * T + 3, j * T + 3, T - 6, T - 6);
      const grad = g.createLinearGradient(i * T, j * T, i * T + T, j * T + T);
      grad.addColorStop(0, 'rgba(255,255,255,0.18)');
      grad.addColorStop(1, 'rgba(0,0,0,0.05)');
      g.fillStyle = grad;
      g.fillRect(i * T + 3, j * T + 3, T - 6, T - 6);
    }
  }
  return toTexture(c);
}

/** Living-room rug: warm field, navy border, cream medallions. */
export function livingRug() {
  const [c, g] = makeCanvas(1024, 1024);
  const rnd = mulberry32(3);
  g.fillStyle = '#e9b670';
  g.fillRect(0, 0, 1024, 1024);
  const band = (inset, color, w) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.strokeRect(inset, inset, 1024 - inset * 2, 1024 - inset * 2);
  };
  band(34, '#2c3b70', 52);
  band(78, '#f7ead2', 14);
  band(104, '#d9774f', 10);
  // diamond lattice
  g.strokeStyle = 'rgba(247,234,210,0.75)';
  g.lineWidth = 6;
  for (let k = -1024; k < 2048; k += 128) {
    g.beginPath(); g.moveTo(k, 120); g.lineTo(k + 784, 904); g.stroke();
    g.beginPath(); g.moveTo(k + 784, 120); g.lineTo(k, 904); g.stroke();
  }
  // repaint the border over the lattice overflow
  g.fillStyle = '#e9b670';
  g.fillRect(0, 0, 1024, 112); g.fillRect(0, 912, 1024, 112); g.fillRect(0, 0, 112, 1024); g.fillRect(912, 0, 112, 1024);
  band(34, '#2c3b70', 52);
  band(78, '#f7ead2', 14);
  band(104, '#d9774f', 10);
  // medallion
  g.fillStyle = '#2c3b70';
  g.beginPath(); g.ellipse(512, 512, 150, 150, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f7ead2';
  g.beginPath(); g.ellipse(512, 512, 108, 108, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d9774f';
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    g.beginPath(); g.ellipse(512 + Math.cos(ang) * 64, 512 + Math.sin(ang) * 64, 22, 22, 0, 0, Math.PI * 2); g.fill();
  }
  // wool speckle
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(80,40,10,0.06)';
    g.fillRect(rnd() * 1024, rnd() * 1024, 2, 2);
  }
  return toTexture(c, { wrap: false });
}

/** Hallway runner: stripes along its length. */
export function runnerRug() {
  const [c, g] = makeCanvas(256, 1024);
  const rnd = mulberry32(9);
  const stripes = ['#2c3b70', '#f7ead2', '#d9774f', '#f7ead2', '#e9b670', '#f7ead2', '#d9774f', '#f7ead2', '#2c3b70'];
  const w = 256 / stripes.length;
  stripes.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * w, 0, w + 1, 1024); });
  for (let y = 0; y < 1024; y += 64) {
    g.fillStyle = 'rgba(44,59,112,0.35)';
    for (let i = 0; i < 4; i++) g.fillRect(w * 2 + 6 + i * 22, y + 20, 10, 10);
  }
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(60,30,10,0.07)';
    g.fillRect(rnd() * 256, rnd() * 1024, 2, 2);
  }
  return toTexture(c);
}

/** The pup's own duvet from the photo: navy organic "zebra" stripes on white. */
export function duvetPattern() {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  const rnd = mulberry32(21);
  g.fillStyle = '#eef1f8';
  g.fillRect(0, 0, S, S);
  g.fillStyle = '#1d2850';
  for (let i = 0; i < 26; i++) {
    let x = rnd() * S, y = rnd() * S, ang = rnd() * Math.PI * 2;
    const width = 14 + rnd() * 26, steps = 10 + Math.floor(rnd() * 12), step = 14;
    const left = [], right = [];
    for (let k = 0; k <= steps; k++) {
      ang += (rnd() - 0.5) * 0.55;
      const t = k / steps;
      const ww = width * Math.pow(Math.sin(Math.PI * t), 0.55) + 2;
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      left.push([x + nx * ww * 0.5, y + ny * ww * 0.5]);
      right.push([x - nx * ww * 0.5, y - ny * ww * 0.5]);
      x += Math.cos(ang) * step;
      y += Math.sin(ang) * step;
    }
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        g.beginPath();
        g.moveTo(left[0][0] + ox, left[0][1] + oy);
        for (const p of left) g.lineTo(p[0] + ox, p[1] + oy);
        for (let k = right.length - 1; k >= 0; k--) g.lineTo(right[k][0] + ox, right[k][1] + oy);
        g.closePath();
        g.fill();
      }
    }
  }
  return toTexture(c);
}

/** Garden seen through a window. */
export function windowView(seed = 1) {
  const [c, g] = makeCanvas(256, 256);
  const rnd = mulberry32(seed);
  const sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#9fd3ff');
  sky.addColorStop(0.7, '#dff1ff');
  sky.addColorStop(1, '#f4fbff');
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = rnd() * 256, cy = 30 + rnd() * 70;
    for (let k = 0; k < 4; k++) {
      g.beginPath(); g.ellipse(cx + k * 16 - 24, cy + (k % 2) * 5, 18, 12, 0, 0, Math.PI * 2); g.fill();
    }
  }
  const greens = ['#6fae5c', '#5a9a50', '#80bd68', '#4d8a46'];
  for (let i = 0; i < 16; i++) {
    g.fillStyle = greens[i % greens.length];
    const x = rnd() * 256, r = 24 + rnd() * 30;
    g.beginPath(); g.ellipse(x, 230 - rnd() * 40, r, r * 0.85, 0, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#7fbf62';
  g.fillRect(0, 236, 256, 20);
  return toTexture(c, { wrap: false });
}

/** Cartoon on the TV. */
export function tvScreen() {
  const [c, g] = makeCanvas(320, 180);
  const sky = g.createLinearGradient(0, 0, 0, 180);
  sky.addColorStop(0, '#5db8ff');
  sky.addColorStop(1, '#c8ecff');
  g.fillStyle = sky;
  g.fillRect(0, 0, 320, 180);
  g.fillStyle = '#ffd34d';
  g.beginPath(); g.arc(258, 42, 22, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#69b55a';
  g.beginPath(); g.ellipse(90, 190, 170, 70, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4f9b4a';
  g.beginPath(); g.ellipse(260, 196, 150, 60, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ff5a5f';
  g.beginPath(); g.arc(150, 120, 15, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 3;
  g.beginPath(); g.arc(150, 120, 15, 0.3, 2.6); g.stroke();
  return toTexture(c, { wrap: false });
}

/** Little framed artworks. */
export function artwork(kind) {
  const [c, g] = makeCanvas(256, 320);
  const W = 256, H = 320;
  if (kind === 'hills') {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#ffcf8a'); sky.addColorStop(1, '#ffeacb');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ff7a59'; g.beginPath(); g.arc(170, 120, 46, 0, Math.PI * 2); g.fill();
    [['#e9a46a', 200], ['#cf7f55', 236], ['#2c3b70', 276]].forEach(([col, y], i) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x * 0.025 + i * 1.7) * 18);
      g.lineTo(W, H); g.fill();
    });
  } else if (kind === 'shapes') {
    g.fillStyle = '#f7efe1'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#2c3b70'; g.beginPath(); g.arc(90, 110, 62, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff5a5f'; g.beginPath(); g.arc(170, 200, 58, Math.PI, 0); g.fill();
    g.fillStyle = '#ffc53d'; g.fillRect(40, 220, 96, 60);
    g.fillStyle = '#7fb3a1'; g.beginPath(); g.arc(196, 84, 30, 0, Math.PI * 2); g.fill();
  } else if (kind === 'dog') {
    g.fillStyle = '#dfe8f5'; g.fillRect(0, 0, W, H);
    // a fluffy pup portrait in a few shapes
    g.fillStyle = '#ead1a3';
    g.beginPath(); g.ellipse(128, 176, 74, 70, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e2c290';
    g.beginPath(); g.ellipse(62, 196, 30, 52, 0.25, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(194, 196, 30, 52, -0.25, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f6e7cc';
    g.beginPath(); g.ellipse(128, 206, 36, 28, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1a1310';
    g.beginPath(); g.arc(102, 168, 9, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(154, 168, 9, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(128, 196, 11, 8, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff5a5f';
    g.beginPath(); g.moveTo(128, 82); g.bezierCurveTo(108, 62, 84, 86, 128, 110); g.bezierCurveTo(172, 86, 148, 62, 128, 82); g.fill();
  } else if (kind === 'leaf') {
    g.fillStyle = '#f3efe4'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5d9b58';
    g.beginPath(); g.moveTo(128, 40); g.bezierCurveTo(230, 120, 200, 250, 128, 290); g.bezierCurveTo(56, 250, 26, 120, 128, 40); g.fill();
    g.strokeStyle = '#f3efe4'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(128, 60); g.lineTo(128, 290); g.stroke();
    for (let y = 90; y < 270; y += 30) {
      g.beginPath(); g.moveTo(128, y); g.lineTo(80, y - 24); g.moveTo(128, y); g.lineTo(176, y - 24); g.stroke();
    }
  } else {
    // bone
    g.fillStyle = '#bfe0d4'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff8ea';
    g.save(); g.translate(128, 160); g.rotate(-0.5);
    g.fillRect(-70, -16, 140, 32);
    for (const [x, y] of [[-70, -16], [-70, 16], [70, -16], [70, 16]]) { g.beginPath(); g.arc(x, y, 24, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  return toTexture(c, { wrap: false });
}

export function clockFace() {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = '#fffaf0';
  g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2c3b70';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r1 = i % 3 === 0 ? 92 : 102;
    g.save(); g.translate(128, 128); g.rotate(a);
    g.fillRect(-3, -112, 6, 112 - r1);
    g.restore();
  }
  return toTexture(c, { wrap: false });
}

export function doormat() {
  const [c, g] = makeCanvas(256, 160);
  g.fillStyle = '#c99a5b'; g.fillRect(0, 0, 256, 160);
  const rnd = mulberry32(4);
  for (let i = 0; i < 3000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(90,55,20,0.25)' : 'rgba(255,230,180,0.2)'; g.fillRect(rnd() * 256, rnd() * 160, 2, 3); }
  g.strokeStyle = '#7a4f24'; g.lineWidth = 8; g.strokeRect(10, 10, 236, 140);
  g.fillStyle = '#5e3a18';
  g.beginPath(); g.ellipse(128, 96, 26, 22, 0, 0, Math.PI * 2); g.fill();
  for (const [x, y] of [[92, 62], [114, 46], [142, 46], [164, 62]]) { g.beginPath(); g.ellipse(x, y, 10, 13, 0, 0, Math.PI * 2); g.fill(); }
  return toTexture(c, { wrap: false });
}

export function steakTop() {
  const [c, g] = makeCanvas(128, 128);
  g.fillStyle = '#8f3d2a'; g.fillRect(0, 0, 128, 128);
  const rnd = mulberry32(8);
  for (let i = 0; i < 400; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(60,20,10,0.25)' : 'rgba(190,90,60,0.2)'; g.fillRect(rnd() * 128, rnd() * 128, 3, 3); }
  g.strokeStyle = 'rgba(35,14,8,0.85)'; g.lineWidth = 7;
  for (let k = -64; k < 192; k += 30) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 128); g.stroke(); }
  return toTexture(c, { wrap: false });
}

/** Soft round shadow for blob shadows under items. */
export function blobShadow() {
  const [c, g] = makeCanvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.6)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return toTexture(c, { srgb: false, wrap: false });
}

/** Particle sprites. */
export function sprite(kind) {
  const [c, g] = makeCanvas(64, 64);
  if (kind === 'sparkle') {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, 'rgba(255,240,180,0.9)');
    grad.addColorStop(1, 'rgba(255,200,80,0)');
    g.fillStyle = grad;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, r = i % 2 === 0 ? 31 : 8;
      g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
    }
    g.closePath(); g.fill();
  } else if (kind === 'heart') {
    g.fillStyle = '#ff6f91';
    g.beginPath(); g.moveTo(32, 54);
    g.bezierCurveTo(4, 36, 6, 10, 22, 10); g.bezierCurveTo(28, 10, 32, 15, 32, 19);
    g.bezierCurveTo(32, 15, 36, 10, 42, 10); g.bezierCurveTo(58, 10, 60, 36, 32, 54);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.beginPath(); g.ellipse(22, 22, 5, 7, -0.5, 0, Math.PI * 2); g.fill();
  } else if (kind === 'star') {
    g.fillStyle = '#ffd34d';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 === 0 ? 30 : 13;
      g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
    }
    g.closePath(); g.fill();
    g.strokeStyle = '#c98a00'; g.lineWidth = 2; g.stroke();
  } else {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 31);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  return toTexture(c, { wrap: false });
}

/** Tileable field of little curls, used as a bump map for the dog's coat. */
export function curlBump() {
  const S = 256;
  const [c, g] = makeCanvas(S, S);
  const rnd = mulberry32(31);
  g.fillStyle = '#5a5a5a';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 380; i++) {
    const x = rnd() * S, y = rnd() * S, r = 6 + rnd() * 7, a0 = rnd() * Math.PI * 2;
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        const cx = x + ox, cy = y + oy;
        if (cx < -r || cx > S + r || cy < -r || cy > S + r) continue;
        const grad = g.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
        grad.addColorStop(0, 'rgba(255,255,255,0.95)');
        grad.addColorStop(0.55, 'rgba(190,190,190,0.6)');
        grad.addColorStop(1, 'rgba(60,60,60,0)');
        g.fillStyle = grad;
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(40,40,40,0.35)';
        g.lineWidth = 1.4;
        g.beginPath(); g.arc(cx, cy, r * 0.55, a0, a0 + 4.2); g.stroke();
      }
    }
  }
  return toTexture(c, { srgb: false });
}
