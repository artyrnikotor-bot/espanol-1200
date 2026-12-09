// Tiny collision kit: every wall and piece of furniture is an axis-aligned box.
// The dog is a vertical cylinder, items are spheres, the camera uses rays.
import { clamp } from './util.js';

/**
 * @typedef {{minX:number,maxX:number,minY:number,maxY:number,minZ:number,maxZ:number,cam:boolean,name:string}} Box
 */
export function makeBox(minX, maxX, minY, maxY, minZ, maxZ, opts = {}) {
  return { minX, maxX, minY, maxY, minZ, maxZ, cam: !!opts.cam, name: opts.name || '' };
}

function circleHitsRect(b, x, z, r) {
  const dx = x - clamp(x, b.minX, b.maxX);
  const dz = z - clamp(z, b.minZ, b.maxZ);
  return dx * dx + dz * dz <= r * r;
}

/** Highest box top under a circular footprint that is not above `maxTop` (floor = 0). */
export function supportHeight(boxes, x, z, r, maxTop) {
  let h = 0;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.maxY > maxTop || b.maxY <= h) continue;
    if (circleHitsRect(b, x, z, r)) h = b.maxY;
  }
  return h;
}

/** Lowest box bottom above `fromY` over a circular footprint (Infinity when open). */
export function ceilingHeight(boxes, x, z, r, fromY) {
  let h = Infinity;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.minY < fromY || b.minY >= h) continue;
    if (circleHitsRect(b, x, z, r)) h = b.minY;
  }
  return h;
}

/**
 * Pushes a vertical cylinder (feet at footY, top at headY) out of the boxes in XZ.
 * Boxes whose top is within `stepUp` of the feet are ignored so they can be stepped onto.
 * Velocity into a wall is removed. Returns true when something was hit.
 */
export function resolveCylinder(boxes, pos, vel, r, footY, headY, stepUp) {
  let hit = false;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b.maxY <= footY + stepUp || b.minY >= headY) continue;
      const cx = clamp(pos.x, b.minX, b.maxX);
      const cz = clamp(pos.z, b.minZ, b.maxZ);
      const dx = pos.x - cx, dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      let nx, nz, push;
      if (d2 > 1e-10) {
        const d = Math.sqrt(d2);
        nx = dx / d; nz = dz / d; push = r - d;
      } else {
        const l = pos.x - b.minX, rr = b.maxX - pos.x, n = pos.z - b.minZ, f = b.maxZ - pos.z;
        const m = Math.min(l, rr, n, f);
        if (m === l) { nx = -1; nz = 0; push = l + r; }
        else if (m === rr) { nx = 1; nz = 0; push = rr + r; }
        else if (m === n) { nx = 0; nz = -1; push = n + r; }
        else { nx = 0; nz = 1; push = f + r; }
      }
      pos.x += nx * push;
      pos.z += nz * push;
      const vn = vel.x * nx + vel.z * nz;
      if (vn < 0) { vel.x -= vn * nx; vel.z -= vn * nz; }
      hit = true;
    }
  }
  return hit;
}

/**
 * Sphere vs boxes with bounce. Returns the largest upward contact normal (0 when airborne),
 * so callers can tell landing from bumping into a wall.
 */
export function collideSphere(boxes, p, v, r, restitution, friction) {
  let ground = 0;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (p.x + r < b.minX || p.x - r > b.maxX || p.y + r < b.minY || p.y - r > b.maxY || p.z + r < b.minZ || p.z - r > b.maxZ) continue;
    const cx = clamp(p.x, b.minX, b.maxX), cy = clamp(p.y, b.minY, b.maxY), cz = clamp(p.z, b.minZ, b.maxZ);
    const dx = p.x - cx, dy = p.y - cy, dz = p.z - cz;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= r * r) continue;
    let nx = 0, ny = 0, nz = 0, pen;
    if (d2 > 1e-10) {
      const d = Math.sqrt(d2);
      nx = dx / d; ny = dy / d; nz = dz / d; pen = r - d;
    } else {
      // centre inside the box: leave through the nearest face, preferring the top
      const faces = [
        [b.maxY - p.y, 0, 1, 0], [p.x - b.minX, -1, 0, 0], [b.maxX - p.x, 1, 0, 0],
        [p.z - b.minZ, 0, 0, -1], [b.maxZ - p.z, 0, 0, 1], [p.y - b.minY + 0.5, 0, -1, 0],
      ];
      let best = faces[0];
      for (const f of faces) if (f[0] < best[0]) best = f;
      [pen, nx, ny, nz] = best;
      pen += r;
    }
    p.x += nx * pen; p.y += ny * pen; p.z += nz * pen;
    const vn = v.x * nx + v.y * ny + v.z * nz;
    if (vn < 0) {
      v.x -= (1 + restitution) * vn * nx;
      v.y -= (1 + restitution) * vn * ny;
      v.z -= (1 + restitution) * vn * nz;
      // friction on the tangential part
      const tx = v.x - (v.x * nx + v.y * ny + v.z * nz) * nx;
      const tz = v.z - (v.x * nx + v.y * ny + v.z * nz) * nz;
      v.x -= tx * friction; v.z -= tz * friction;
    }
    if (ny > ground) ground = ny;
  }
  return ground;
}

/** Ray against one box: entry distance in [0, maxT] or Infinity. Boxes containing the origin are ignored. */
export function rayBox(b, ox, oy, oz, dx, dy, dz, maxT) {
  let tmin = 0, tmax = maxT;
  const o = [ox, oy, oz], d = [dx, dy, dz];
  const lo = [b.minX, b.minY, b.minZ], hi = [b.maxX, b.maxY, b.maxZ];
  let inside = true;
  for (let a = 0; a < 3; a++) {
    if (o[a] < lo[a] || o[a] > hi[a]) inside = false;
    if (Math.abs(d[a]) < 1e-9) {
      if (o[a] < lo[a] || o[a] > hi[a]) return Infinity;
    } else {
      let t1 = (lo[a] - o[a]) / d[a], t2 = (hi[a] - o[a]) / d[a];
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return Infinity;
    }
  }
  return inside ? Infinity : tmin;
}

/** Nearest hit distance along a normalised ray, or maxT when nothing is in the way. */
export function raycastBoxes(boxes, ox, oy, oz, dx, dy, dz, maxT) {
  let best = maxT;
  for (let i = 0; i < boxes.length; i++) {
    const t = rayBox(boxes[i], ox, oy, oz, dx, dy, dz, best);
    if (t < best) best = t;
  }
  return best;
}

/** Squared distance from point p to segment ab (all plain {x,y,z}). */
export function distSqPointSegment(px, py, pz, ax, ay, az, bx, by, bz) {
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const len2 = abx * abx + aby * aby + abz * abz;
  let t = len2 > 0 ? ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / len2 : 0;
  t = clamp(t, 0, 1);
  const cx = ax + abx * t - px, cy = ay + aby * t - py, cz = az + abz * t - pz;
  return cx * cx + cy * cy + cz * cz;
}
