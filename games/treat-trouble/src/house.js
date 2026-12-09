// The house: living room (west), kitchen (east) and a hallway along the south side.
// Every solid thing is registered as an axis-aligned box collider. Units are metres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeBox, rayBox } from './physics.js';
import { mulberry32 } from './util.js';
import * as TX from './textures.js';

export const WALL_H = 2.8;
// interior faces of the outer walls
export const IX0 = -7.85, IX1 = 7.85, IZ0 = -5.85, IZ1 = 4.35;
const OT = 0.3; // outer wall thickness

/** Owner route graph. Nodes keep >= 0.6 m clearance from furniture. */
const NODES = {
  L1: [-5.6, -2.5], L2: [-6.6, -3.7], L3: [-3.3, -4.3], L7: [-1.0, -4.3], L4: [-1.0, -2.5],
  L5: [-4.2, 0.4], L6: [-1.2, 0.4],
  H1: [-4.2, 3.0], H2: [-6.6, 3.0], H3: [0.0, 3.0], H4: [4.2, 3.0], H5: [6.8, 3.0],
  K1: [4.2, 0.5], K2: [4.2, -1.8], K3: [2.2, -4.35], K4: [6.2, -4.3], K5: [1.2, -1.9], K6: [6.4, -2.0],
};
const EDGES = [
  ['L1', 'L2'], ['L1', 'L5'], ['L2', 'L3'], ['L3', 'L7'], ['L7', 'L4'], ['L4', 'L6'], ['L5', 'L6'],
  ['L4', 'K5'], ['L5', 'H1'], ['H1', 'H2'], ['H1', 'H3'], ['H3', 'H4'], ['H4', 'H5'], ['H4', 'K1'],
  ['K1', 'K2'], ['K2', 'K5'], ['K2', 'K6'], ['K5', 'K3'], ['K3', 'K4'], ['K4', 'K6'],
];
// nodes where the owner may stop for a moment, and the heading they face while stopped
const STOPS = { L1: -Math.PI / 2, L2: Math.PI, H2: -Math.PI / 2, K3: Math.PI, K4: Math.PI, K6: Math.PI / 2, H5: Math.PI / 2 };

/**
 * Bakes static meshes that share a material into one mesh each (world space), which cuts
 * hundreds of draw calls. Fading still works because it only touches materials.
 */
const COLOR_KEYS = ['color', 'emissive', 'sheenColor', 'specularColor'];
const NUMBER_KEYS = ['roughness', 'metalness', 'emissiveIntensity', 'envMapIntensity', 'sheen', 'sheenRoughness', 'clearcoat',
  'clearcoatRoughness', 'transmission', 'ior', 'reflectivity', 'bumpScale', 'aoMapIntensity', 'specularIntensity'];
const MAP_KEYS = ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'envMap', 'lightMap'];

/** Materials that would render identically get the same key (fadeable ones stay unique to their piece). */
function materialKey(m) {
  const parts = [m.type, m.side, m.transparent, m.opacity, m.depthWrite, m.depthTest, m.alphaTest, m.polygonOffset,
    m.polygonOffsetFactor, m.polygonOffsetUnits, m.vertexColors, m.flatShading, m.toneMapped];
  for (const k of COLOR_KEYS) if (m[k] && m[k].isColor) parts.push(k, m[k].getHexString());
  for (const k of NUMBER_KEYS) if (typeof m[k] === 'number') parts.push(k, m[k]);
  for (const k of MAP_KEYS) if (m[k]) parts.push(k, m[k].uuid);
  if (m.normalScale) parts.push(m.normalScale.x, m.normalScale.y);
  if (m.userData.piece !== undefined) parts.push('piece', m.userData.piece);
  return parts.join('|');
}

function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const canon = new Map();
  const groups = new Map();
  const multi = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.visible) return;
    for (let p = o; p; p = p.parent) if (p.userData.dynamic) return;
    if (o.matrixWorld.determinant() <= 0) return;
    const g = o.geometry;
    if (Object.keys(g.morphAttributes).length) return;
    const entries = [];
    if (Array.isArray(o.material)) {
      // multi-material boxes (walls): split per face group so each face joins its material's batch
      if (!g.index || !g.groups.length) return;
      multi.push(o);
      for (const grp of g.groups) {
        const mat = o.material[grp.materialIndex];
        if (!mat) continue;
        const sub = new THREE.BufferGeometry();
        for (const [name, attr] of Object.entries(g.attributes)) sub.setAttribute(name, attr);
        sub.setIndex(Array.from(g.index.array.subarray(grp.start, grp.start + grp.count)));
        entries.push({ geo: sub, mat, mesh: o, owned: true });
      }
    } else {
      entries.push({ geo: g, mat: o.material, mesh: o, owned: false });
    }
    for (const e of entries) {
      const mk = materialKey(e.mat);
      if (!canon.has(mk)) canon.set(mk, e.mat);
      e.mat = canon.get(mk);
      const key = `${e.mat.uuid}|${+o.castShadow}${+o.receiveShadow}|${o.renderOrder}|${Object.keys(e.geo.attributes).sort().join(',')}|${e.geo.index ? 'i' : 'n'}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(e);
    }
  });
  const emit = (geo, e) => {
    const mesh = new THREE.Mesh(geo, e.mat);
    mesh.castShadow = e.mesh.castShadow;
    mesh.receiveShadow = e.mesh.receiveShadow;
    mesh.renderOrder = e.mesh.renderOrder;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    root.add(mesh);
  };
  for (const list of groups.values()) {
    if (list.length === 1 && !list[0].owned) {
      list[0].mesh.material = list[0].mat;
      continue;
    }
    const geos = list.map((e) => e.geo.clone().applyMatrix4(e.mesh.matrixWorld));
    const merged = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
    if (merged) {
      if (geos.length > 1) for (const g of geos) g.dispose();
      emit(merged, list[0]);
      for (const e of list) if (!e.owned) e.mesh.removeFromParent();
    } else {
      // could not batch: keep every piece as its own baked mesh
      geos.forEach((g, i) => emit(g, list[i]));
      for (const e of list) if (!e.owned) e.mesh.removeFromParent();
    }
  }
  for (const o of multi) o.removeFromParent();
}

export function buildHouse(scene) {
  const colliders = [];
  const fadeables = [];
  const animated = [];
  const geoCache = new Map();

  // ---------- helpers ----------
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({
    color, roughness: o.r ?? 0.8, metalness: o.m ?? 0, ...(o.extra || {}),
  });
  const basic = (opts) => new THREE.MeshBasicMaterial(opts);
  const cached = (key, make) => {
    if (!geoCache.has(key)) geoCache.set(key, make());
    return geoCache.get(key);
  };
  const boxGeo = (w, h, d) => cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
  const rbox = (w, h, d, r) => cached(`r${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)));
  const cyl = (rt, rb, h, seg = 20) => cached(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
  const sph = (r, ws = 20, hs = 14) => cached(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs));

  function add(parent, geo, mat, x, y, z, o = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (o.rx) m.rotation.x = o.rx;
    if (o.ry) m.rotation.y = o.ry;
    if (o.rz) m.rotation.z = o.rz;
    if (o.s) m.scale.set(o.s[0], o.s[1], o.s[2]);
    m.castShadow = o.cast ?? true;
    m.receiveShadow = o.receive ?? true;
    parent.add(m);
    return m;
  }
  /** A box given by its world extents (optionally with rounded edges). */
  function block(parent, x0, x1, y0, y1, z0, z1, mat, o = {}) {
    const w = +(x1 - x0).toFixed(4), h = +(y1 - y0).toFixed(4), d = +(z1 - z0).toFixed(4);
    const geo = o.round ? rbox(w, h, d, o.round) : boxGeo(w, h, d);
    return add(parent, geo, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, o);
  }
  function collide(x0, x1, y0, y1, z0, z1, o = {}) {
    const b = makeBox(x0, x1, y0, y1, z0, z1, o);
    colliders.push(b);
    return b;
  }
  function piece(name) {
    const g = new THREE.Group();
    g.name = name;
    scene.add(g);
    return g;
  }
  /** Lets the camera fade this furniture when it hides the dog. Materials must be unique to the piece. */
  function fadeable(group) {
    const materials = new Set();
    group.traverse((o) => {
      if (o.isMesh) materials.add(o.material);
    });
    for (const m of materials) {
      m.userData.baseOpacity = m.opacity;
      m.userData.piece = fadeables.length;
      m.transparent = true;
    }
    const box = new THREE.Box3().setFromObject(group);
    fadeables.push({
      group, materials: [...materials], opacity: 1, target: 1,
      box: makeBox(box.min.x + 0.05, box.max.x - 0.05, box.min.y, box.max.y - 0.04, box.min.z + 0.05, box.max.z - 0.05),
    });
  }
  function picture(parent, kind, x, y, z, w, h, facing) {
    // facing: direction the picture faces, as rotation.y
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = facing;
    add(g, rbox(w + 0.08, h + 0.08, 0.04, 0.012), M(0x3a2a20, { r: 0.6 }), 0, 0, 0, { cast: false });
    add(g, new THREE.PlaneGeometry(w, h), M(0xffffff, { r: 0.9, extra: { map: TX.artwork(kind) } }), 0, 0, 0.021, { cast: false });
    parent.add(g);
    return g;
  }

  // ---------- materials shared by the shell ----------
  const wallLiving = M(0xf4e2d0, { r: 0.95 });
  const wallKitchen = M(0xf6edd6, { r: 0.95 });
  const wallHall = M(0xdde6ef, { r: 0.95 });
  const wallPlain = M(0xf2ede6, { r: 0.95 });
  const trim = M(0xffffff, { r: 0.6 });
  const shell = piece('shell');

  // ---------- floors and ceiling ----------
  const woodTex = TX.woodFloor();
  const fw = IX1 - IX0, fd = IZ1 - IZ0;
  woodTex.repeat.set(fw / 1.45, fd / 1.45);
  const floor = add(shell, new THREE.PlaneGeometry(fw, fd), M(0xffffff, { r: 0.62, extra: { map: woodTex } }), (IX0 + IX1) / 2, 0, (IZ0 + IZ1) / 2, { rx: -Math.PI / 2, cast: false });
  floor.name = 'floor';
  const tileTex = TX.kitchenTiles();
  const kw = IX1 - 0.1, kd = 1.5 - IZ0;
  tileTex.repeat.set(kw / 1.8, kd / 1.8);
  add(shell, new THREE.PlaneGeometry(kw, kd), M(0xffffff, { r: 0.35, extra: { map: tileTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 } }),
    (0.1 + IX1) / 2, 0.002, (IZ0 + 1.5) / 2, { rx: -Math.PI / 2, cast: false });
  add(shell, new THREE.PlaneGeometry(fw, fd), M(0xfbf9f5, { r: 1 }), (IX0 + IX1) / 2, WALL_H, (IZ0 + IZ1) / 2, { rx: Math.PI / 2, cast: false, receive: false });

  // ---------- walls ----------
  // faces: +x, -x, +y, -y, +z, -z
  function wall(x0, x1, z0, z1, faces = {}, y0 = 0, y1 = WALL_H, o = {}) {
    const mats = [faces.px || wallPlain, faces.nx || wallPlain, wallPlain, wallPlain, faces.pz || wallPlain, faces.nz || wallPlain];
    const m = new THREE.Mesh(boxGeo(+(x1 - x0).toFixed(4), +(y1 - y0).toFixed(4), +(z1 - z0).toFixed(4)), mats);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.receiveShadow = true;
    shell.add(m);
    collide(x0, x1, y0, y1, z0, z1, { cam: true, name: 'wall' });
    if (y0 === 0 && !o.noTrim) {
      // baseboards on room-facing faces
      const bh = 0.1, bt = 0.022;
      if (faces.px) block(shell, x1, x1 + bt, 0, bh, z0, z1, trim, { cast: false });
      if (faces.nx) block(shell, x0 - bt, x0, 0, bh, z0, z1, trim, { cast: false });
      if (faces.pz) block(shell, x0, x1, 0, bh, z1, z1 + bt, trim, { cast: false });
      if (faces.nz) block(shell, x0, x1, 0, bh, z0 - bt, z0, trim, { cast: false });
      // white wainscoting + rail in the hallway
      const wt = 0.018;
      if (faces.pz === wallHall) { block(shell, x0, x1, 0, 0.92, z1, z1 + wt, trim, { cast: false }); block(shell, x0, x1, 0.9, 0.95, z1, z1 + 0.04, trim, { cast: false }); }
      if (faces.nz === wallHall) { block(shell, x0, x1, 0, 0.92, z0 - wt, z0, trim, { cast: false }); block(shell, x0, x1, 0.9, 0.95, z0 - 0.04, z0, trim, { cast: false }); }
      if (faces.px === wallHall) { block(shell, x1, x1 + wt, 0, 0.92, z0, z1, trim, { cast: false }); block(shell, x1, x1 + 0.04, 0.9, 0.95, z0, z1, trim, { cast: false }); }
      if (faces.nx === wallHall) { block(shell, x0 - wt, x0, 0, 0.92, z0, z1, trim, { cast: false }); block(shell, x0 - 0.04, x0, 0.9, 0.95, z0, z1, trim, { cast: false }); }
    }
    return m;
  }
  // outer walls
  wall(IX0 - OT, IX0, IZ0 - OT, 1.6, { px: wallLiving });
  wall(IX0 - OT, IX0, 1.6, IZ1 + OT, { px: wallHall });
  wall(IX1, IX1 + OT, IZ0 - OT, 1.6, { nx: wallKitchen });
  wall(IX1, IX1 + OT, 1.6, IZ1 + OT, { nx: wallHall });
  wall(IX0, 0, IZ0 - OT, IZ0, { pz: wallLiving });
  wall(0, IX1, IZ0 - OT, IZ0, { pz: wallKitchen });
  wall(IX0, IX1, IZ1, IZ1 + OT, { nz: wallHall });
  // living / kitchen partition with a wide opening
  wall(-0.1, 0.1, IZ0, -3.4, { nx: wallLiving, px: wallKitchen });
  wall(-0.1, 0.1, -0.4, 1.5, { nx: wallLiving, px: wallKitchen });
  wall(-0.1, 0.1, -3.4, -0.4, {}, 2.3, WALL_H);
  // hall wall with two doorways
  wall(IX0, -5.4, 1.5, 1.7, { nz: wallLiving, pz: wallHall });
  wall(-3.0, 0, 1.5, 1.7, { nz: wallLiving, pz: wallHall });
  wall(0, 3.0, 1.5, 1.7, { nz: wallKitchen, pz: wallHall });
  wall(5.4, IX1, 1.5, 1.7, { nz: wallKitchen, pz: wallHall });
  wall(-5.4, -3.0, 1.5, 1.7, {}, 2.15, WALL_H);
  wall(3.0, 5.4, 1.5, 1.7, {}, 2.15, WALL_H);
  // door frames
  for (const [a, b] of [[-5.4, -3.0], [3.0, 5.4]]) {
    block(shell, a - 0.06, a, 0, 2.15, 1.46, 1.74, trim, { cast: false });
    block(shell, b, b + 0.06, 0, 2.15, 1.46, 1.74, trim, { cast: false });
    block(shell, a - 0.06, b + 0.06, 2.15, 2.22, 1.46, 1.74, trim, { cast: false });
  }
  for (const [a, b] of [[-3.4, -3.34], [-0.46, -0.4]]) block(shell, -0.14, 0.14, 0, 2.3, a, b, trim, { cast: false });
  block(shell, -0.14, 0.14, 2.24, 2.3, -3.4, -0.4, trim, { cast: false });

  // ---------- windows ----------
  const windowMat = basic({ map: TX.windowView(3), toneMapped: false });
  const windowMat2 = basic({ map: TX.windowView(8), toneMapped: false });
  function windowAt(x, y, z, w, h, facing, mat, curtain) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = facing;
    add(g, new THREE.PlaneGeometry(w, h), mat, 0, 0, 0.01, { cast: false, receive: false });
    const f = 0.07;
    add(g, boxGeo(w + f * 2, f, 0.06), trim, 0, h / 2 + f / 2, 0.03, { cast: false });
    add(g, boxGeo(w + f * 2 + 0.1, 0.05, 0.16), trim, 0, -h / 2 - 0.025, 0.07, { cast: false });
    add(g, boxGeo(f, h, 0.06), trim, -w / 2 - f / 2, 0, 0.03, { cast: false });
    add(g, boxGeo(f, h, 0.06), trim, w / 2 + f / 2, 0, 0.03, { cast: false });
    add(g, boxGeo(0.04, h, 0.04), trim, 0, 0, 0.03, { cast: false });
    add(g, boxGeo(w, 0.04, 0.04), trim, 0, h * 0.12, 0.03, { cast: false });
    if (curtain) {
      const cm = M(curtain, { r: 1 });
      add(g, rbox(0.42, h + 0.55, 0.06, 0.03), cm, -w / 2 - 0.26, -0.12, 0.08, { cast: false });
      add(g, rbox(0.42, h + 0.55, 0.06, 0.03), cm, w / 2 + 0.26, -0.12, 0.08, { cast: false });
      add(g, cyl(0.015, 0.015, w + 1.2, 8), M(0x6b4a33, { r: 0.5 }), 0, h / 2 + 0.2, 0.1, { rz: Math.PI / 2, cast: false });
    }
    shell.add(g);
  }
  windowAt(-4.7, 1.6, IZ0, 1.8, 1.3, 0, windowMat, 0xe8a596);
  windowAt(4.25, 1.65, IZ0, 1.3, 0.9, 0, windowMat2, null);
  windowAt(-3.5, 1.55, IZ1, 1.2, 1.2, Math.PI, windowMat2, 0x9fb7d6);
  windowAt(3.0, 1.55, IZ1, 1.2, 1.2, Math.PI, windowMat, 0x9fb7d6);

  // ---------- living room ----------
  {
    // rug
    const rug = add(shell, new THREE.PlaneGeometry(3.9, 3.2), M(0xffffff, { r: 1, extra: { map: TX.livingRug(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 } }),
      -4.35, 0.004, -2.5, { rx: -Math.PI / 2, cast: false });
    rug.name = 'rug';

    // couch (faces west)
    const g = piece('couch');
    const fab = M(0x2f6f73, { r: 0.95 }), fab2 = M(0x3a8086, { r: 0.95 }), legM = M(0x5e3d26, { r: 0.6 });
    for (const [x, z] of [[-2.52, -3.62], [-1.78, -3.62], [-2.52, -1.38], [-1.78, -1.38]]) add(g, cyl(0.03, 0.025, 0.1, 10), legM, x, 0.05, z);
    block(g, -2.58, -1.72, 0.1, 0.3, -3.68, -1.32, fab, { round: 0.05 });
    block(g, -1.96, -1.7, 0.28, 0.9, -3.68, -1.32, fab, { round: 0.07 });
    block(g, -2.6, -1.7, 0.1, 0.62, -3.7, -3.44, fab, { round: 0.09 });
    block(g, -2.6, -1.7, 0.1, 0.62, -1.56, -1.3, fab, { round: 0.09 });
    block(g, -2.57, -1.92, 0.3, 0.46, -3.44, -2.51, fab2, { round: 0.06 });
    block(g, -2.57, -1.92, 0.3, 0.46, -2.49, -1.56, fab2, { round: 0.06 });
    add(g, rbox(0.18, 0.44, 0.9, 0.08), fab2, -2.0, 0.67, -2.97, { rz: -0.14 });
    add(g, rbox(0.18, 0.44, 0.9, 0.08), fab2, -2.0, 0.67, -2.03, { rz: -0.14 });
    add(g, rbox(0.13, 0.34, 0.34, 0.09), M(0xf2b35a, { r: 1 }), -2.14, 0.64, -3.15, { rz: -0.25, ry: 0.25 });
    add(g, rbox(0.13, 0.32, 0.32, 0.09), M(0xf6efe2, { r: 1 }), -2.15, 0.62, -1.88, { rz: -0.25, ry: -0.3 });
    add(g, rbox(0.9, 0.03, 0.3, 0.014), M(0xe88c7d, { r: 1 }), -2.15, 0.636, -1.43);
    collide(-2.6, -1.7, 0, 0.46, -3.7, -1.3, { name: 'couch' });
    collide(-1.96, -1.7, 0, 0.9, -3.7, -1.3, { name: 'couch' });
    collide(-2.6, -1.7, 0, 0.62, -3.7, -3.44, { name: 'couch' });
    collide(-2.6, -1.7, 0, 0.62, -1.56, -1.3, { name: 'couch' });
    fadeable(g);
  }
  {
    // coffee table with a mug and books
    const g = piece('coffee');
    const wood = M(0xb07d4f, { r: 0.5 });
    block(g, -4.0, -3.3, 0.38, 0.44, -3.2, -1.8, wood, { round: 0.02 });
    block(g, -3.95, -3.35, 0.1, 0.13, -3.12, -1.88, wood);
    for (const [x, z] of [[-3.95, -3.15], [-3.35, -3.15], [-3.95, -1.85], [-3.35, -1.85]]) block(g, x - 0.025, x + 0.025, 0, 0.38, z - 0.025, z + 0.025, wood);
    block(g, -3.86, -3.5, 0.44, 0.48, -2.95, -2.6, M(0x2c3b70, { r: 0.7 }), { round: 0.01 });
    block(g, -3.84, -3.52, 0.48, 0.51, -2.92, -2.64, M(0xd9774f, { r: 0.7 }), { round: 0.01 });
    add(g, cyl(0.045, 0.04, 0.1, 16), M(0xfff6e8, { r: 0.4 }), -3.6, 0.49, -2.1);
    add(g, new THREE.TorusGeometry(0.03, 0.009, 6, 12), M(0xfff6e8, { r: 0.4 }), -3.6, 0.49, -2.04, { ry: Math.PI / 2 });
    collide(-4.0, -3.3, 0, 0.44, -3.2, -1.8, { name: 'coffee table' });
    fadeable(g);
  }
  {
    // TV stand + TV on the west wall
    const g = piece('tv');
    const wood = M(0x8a5a38, { r: 0.55 });
    block(g, -7.85, -7.4, 0.06, 0.5, -3.5, -1.5, wood, { round: 0.02 });
    block(g, -7.4, -7.38, 0.12, 0.44, -3.4, -2.52, M(0x6f4529, { r: 0.6 }), { cast: false });
    block(g, -7.4, -7.38, 0.12, 0.44, -2.48, -1.6, M(0x6f4529, { r: 0.6 }), { cast: false });
    block(g, -7.8, -7.45, 0, 0.06, -3.45, -1.55, M(0x3d2a1e, { r: 0.7 }));
    const black = M(0x1d1f24, { r: 0.35, m: 0.2 });
    block(g, -7.66, -7.56, 0.5, 0.56, -2.65, -2.35, black);
    block(g, -7.64, -7.6, 0.55, 0.7, -2.52, -2.48, black);
    block(g, -7.66, -7.58, 0.62, 1.32, -3.16, -1.84, black, { round: 0.015 });
    add(g, new THREE.PlaneGeometry(1.24, 0.66), basic({ map: TX.tvScreen(), toneMapped: false }), -7.578, 0.97, -2.5, { ry: Math.PI / 2, cast: false, receive: false });
    // little plant on the stand
    add(g, cyl(0.07, 0.055, 0.12, 14), M(0xf4efe6, { r: 0.6 }), -7.62, 0.56, -3.3);
    for (let i = 0; i < 6; i++) add(g, sph(0.055, 10, 8), M(0x5d9b58, { r: 0.8 }), -7.62 + Math.cos(i) * 0.04, 0.68 + (i % 3) * 0.04, -3.3 + Math.sin(i) * 0.04, { s: [1, 1.4, 1] });
    collide(-7.85, -7.4, 0, 0.5, -3.5, -1.5, { name: 'tv stand' });
    collide(-7.68, -7.56, 0.5, 1.33, -3.17, -1.83, { name: 'tv' });
    fadeable(g);
    picture(shell, 'hills', IX0 + 0.025, 1.92, -2.5, 1.0, 0.62, Math.PI / 2);
  }
  {
    // mustard armchair (faces south)
    const g = piece('armchair');
    const fab = M(0xe0a43a, { r: 0.95 }), fab2 = M(0xe8b24d, { r: 0.95 }), legM = M(0x5e3d26, { r: 0.6 });
    for (const [x, z] of [[-5.38, -5.48], [-4.62, -5.48], [-5.38, -4.72], [-4.62, -4.72]]) add(g, cyl(0.028, 0.022, 0.1, 10), legM, x, 0.05, z);
    block(g, -5.43, -4.57, 0.1, 0.3, -5.53, -4.67, fab, { round: 0.05 });
    block(g, -5.27, -4.73, 0.3, 0.45, -5.33, -4.68, fab2, { round: 0.06 });
    block(g, -5.45, -4.55, 0.1, 0.95, -5.55, -5.33, fab, { round: 0.08 });
    block(g, -5.45, -5.27, 0.1, 0.62, -5.55, -4.65, fab, { round: 0.08 });
    block(g, -4.73, -4.55, 0.1, 0.62, -5.55, -4.65, fab, { round: 0.08 });
    add(g, rbox(0.34, 0.3, 0.12, 0.08), M(0x2c3b70, { r: 1 }), -5.0, 0.6, -5.24, { rx: -0.2 });
    collide(-5.45, -4.55, 0, 0.45, -5.55, -4.65, { name: 'armchair' });
    collide(-5.45, -4.55, 0, 0.95, -5.55, -5.33, { name: 'armchair' });
    collide(-5.45, -5.27, 0, 0.62, -5.55, -4.65, { name: 'armchair' });
    collide(-4.73, -4.55, 0, 0.62, -5.55, -4.65, { name: 'armchair' });
    fadeable(g);
  }
  {
    // bookshelf with merged, vertex-coloured books
    const g = piece('bookshelf');
    const wood = M(0xc79a6b, { r: 0.6 });
    block(g, -7.6, -7.56, 0, 1.8, -5.85, -5.45, wood);
    block(g, -6.24, -6.2, 0, 1.8, -5.85, -5.45, wood);
    block(g, -7.6, -6.2, 0, 1.8, -5.85, -5.82, wood, { cast: false });
    for (const y of [0.02, 0.44, 0.86, 1.28, 1.76]) block(g, -7.58, -6.22, y, y + 0.04, -5.83, -5.46, wood);
    const rnd = mulberry32(17);
    const palette = [0x2c3b70, 0xd9774f, 0xe9b670, 0x7fb3a1, 0xf6efe2, 0xb24a5a, 0x5a7fa8, 0x3f6e5b];
    const geos = [];
    const col = new THREE.Color();
    for (const y of [0.06, 0.48, 0.9, 1.32]) {
      let x = -7.54;
      while (x < -6.3) {
        const w = 0.03 + rnd() * 0.045, h = 0.2 + rnd() * 0.15;
        if (rnd() < 0.12) { x += 0.06; continue; }
        const bg = new THREE.BoxGeometry(w, h, 0.22 + rnd() * 0.06);
        const lean = x > -6.5 && rnd() < 0.5 ? 0.18 : 0;
        bg.rotateZ(lean);
        bg.translate(x + w / 2, y + h / 2, -5.68);
        col.setHex(palette[Math.floor(rnd() * palette.length)]);
        const n = bg.attributes.position.count, arr = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
        bg.setAttribute('color', new THREE.BufferAttribute(arr, 3));
        geos.push(bg);
        x += w + 0.004;
      }
    }
    add(g, mergeGeometries(geos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), 0, 0, 0);
    add(g, cyl(0.09, 0.07, 0.16, 14), M(0xd9774f, { r: 0.7 }), -6.6, 1.88, -5.65);
    for (let i = 0; i < 7; i++) add(g, sph(0.07, 10, 8), M(0x5d9b58, { r: 0.85 }), -6.6 + Math.cos(i * 0.9) * 0.08, 2.0 + (i % 3) * 0.05, -5.65 + Math.sin(i * 0.9) * 0.06, { s: [1, 0.7, 1] });
    collide(-7.6, -6.2, 0, 1.8, -5.85, -5.45, { cam: true, name: 'bookshelf' });
    fadeable(g);
  }
  {
    // floor lamp with a warm light
    const g = piece('floor lamp');
    const brass = M(0xc9a15b, { r: 0.35, m: 0.7 });
    add(g, cyl(0.17, 0.18, 0.03, 24), brass, -1.0, 0.015, -5.3);
    add(g, cyl(0.016, 0.016, 1.5, 8), brass, -1.0, 0.78, -5.3);
    const shade = new THREE.CylinderGeometry(0.15, 0.24, 0.3, 24, 1, true);
    add(g, shade, M(0xfff1d6, { r: 0.9, extra: { side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.55 } }), -1.0, 1.55, -5.3, { cast: false });
    const lamp = new THREE.PointLight(0xffc98a, 3.2, 6, 2);
    lamp.position.set(-1.0, 1.45, -5.3);
    scene.add(lamp);
    collide(-1.12, -0.88, 0, 1.72, -5.42, -5.18, { name: 'floor lamp' });
    fadeable(g);
  }
  {
    // side table with a little lamp (south end of the couch)
    const g = piece('side table');
    const wood = M(0xb07d4f, { r: 0.5 });
    add(g, cyl(0.25, 0.25, 0.035, 28), wood, -2.15, 0.56, -0.85);
    add(g, cyl(0.035, 0.05, 0.54, 12), wood, -2.15, 0.27, -0.85);
    add(g, cyl(0.16, 0.18, 0.025, 24), wood, -2.15, 0.012, -0.85);
    add(g, sph(0.07, 16, 12), M(0x7fb3a1, { r: 0.4 }), -2.15, 0.65, -0.85, { s: [1, 1.1, 1] });
    add(g, new THREE.CylinderGeometry(0.08, 0.12, 0.14, 20, 1, true), M(0xfff6e8, { r: 0.9, extra: { side: THREE.DoubleSide, emissive: 0xffe0b0, emissiveIntensity: 0.5 } }), -2.15, 0.8, -0.85, { cast: false });
    collide(-2.4, -1.9, 0, 0.58, -1.1, -0.6, { name: 'side table' });
    fadeable(g);
  }
  {
    // big plant in the south-west corner
    const g = piece('plant');
    add(g, cyl(0.26, 0.2, 0.45, 20), M(0xc8704a, { r: 0.8 }), -7.35, 0.225, 0.95);
    add(g, cyl(0.23, 0.23, 0.02, 20), M(0x4b3626, { r: 1 }), -7.35, 0.44, 0.95, { cast: false });
    const leaf = M(0x4f9150, { r: 0.75, extra: { side: THREE.DoubleSide } });
    const rnd = mulberry32(2);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + rnd() * 0.4, tilt = 0.4 + rnd() * 0.6, h = 0.7 + rnd() * 0.7;
      add(g, cyl(0.008, 0.01, h, 5), M(0x3d7a40, { r: 0.8 }), -7.35 + Math.cos(a) * 0.06, 0.45 + h / 2, 0.95 + Math.sin(a) * 0.06, { rx: Math.sin(a) * tilt * 0.4, rz: -Math.cos(a) * tilt * 0.4, cast: false });
      add(g, sph(0.16, 12, 8), leaf, -7.35 + Math.cos(a) * (0.12 + tilt * 0.22), 0.45 + h, 0.95 + Math.sin(a) * (0.12 + tilt * 0.22), { s: [1, 0.25, 0.6], ry: -a, rz: 0.3 });
    }
    collide(-7.6, -7.1, 0, 0.45, 0.7, 1.2, { name: 'plant pot' });
    fadeable(g);
  }
  {
    // the pup's bed with the navy and white duvet from the photo
    const g = piece('dog bed');
    add(g, new THREE.TorusGeometry(0.4, 0.12, 12, 32), M(0xcdbfa8, { r: 1 }), -7.05, 0.1, -0.35, { rx: -Math.PI / 2 });
    add(g, cyl(0.42, 0.42, 0.08, 32), M(0xf3e9d6, { r: 1 }), -7.05, 0.05, -0.35);
    const duvet = TX.duvetPattern();
    duvet.repeat.set(1.4, 1.4);
    add(g, rbox(0.62, 0.035, 0.5, 0.017), M(0xffffff, { r: 1, extra: { map: duvet } }), -7.0, 0.105, -0.3, { ry: 0.5, rz: 0.04 });
    add(g, sph(0.065, 16, 12), M(0xd4e157, { r: 0.6 }), -6.35, 0.065, 0.2);
    collide(-7.5, -6.6, 0, 0.1, -0.8, 0.1, { name: 'dog bed' });
  }
  picture(shell, 'shapes', -0.125, 1.6, 0.55, 0.55, 0.72, -Math.PI / 2);
  picture(shell, 'dog', -6.6, 1.6, 1.475, 0.5, 0.62, Math.PI);
  add(shell, cyl(0.3, 0.3, 0.03, 28), M(0xfffdf6, { r: 0.5, extra: { emissive: 0xfff2d8, emissiveIntensity: 0.8 } }), -4.2, WALL_H - 0.015, -2.5, { cast: false });

  // ---------- kitchen ----------
  // fresh materials per piece so fading one cabinet run never fades another
  const counterTopM = () => M(0xf5f2ec, { r: 0.28 });
  const cabinetMat = () => M(0x7f9bb8, { r: 0.7 });
  const handleMat = () => M(0xd9dde3, { r: 0.25, m: 0.9 });
  {
    // fridge
    const g = piece('fridge');
    const body = M(0xe9edf1, { r: 0.35, m: 0.25 });
    const handleM = handleMat();
    block(g, 0.25, 1.15, 0.02, 2.05, -5.85, -5.1, body, { round: 0.05 });
    block(g, 0.27, 1.13, 1.34, 1.36, -5.1, -5.09, M(0x9aa3ad, { r: 0.5 }), { cast: false });
    block(g, 1.02, 1.05, 0.65, 1.2, -5.1, -5.03, handleM);
    block(g, 1.02, 1.05, 1.45, 1.85, -5.1, -5.03, handleM);
    block(g, 0.4, 0.62, 1.0, 1.24, -5.094, -5.088, M(0xffffff, { r: 0.9, extra: { map: TX.artwork('dog') } }), { cast: false });
    add(g, sph(0.025, 10, 8), M(0xff5a5f, { r: 0.4 }), 0.51, 1.25, -5.085, { s: [1, 1, 0.5] });
    add(g, sph(0.025, 10, 8), M(0xffc53d, { r: 0.4 }), 0.75, 1.58, -5.085, { s: [1, 1, 0.5] });
    collide(0.25, 1.15, 0, 2.05, -5.85, -5.1, { cam: true, name: 'fridge' });
    fadeable(g);
  }
  {
    // counters along the north wall: sink, stove, uppers, hood
    const g = piece('counter north');
    const cabinetM = cabinetMat(), handleM = handleMat(), counterTop = counterTopM();
    block(g, 1.2, IX1, 0.1, 0.86, -5.85, -5.22, cabinetM);
    block(g, 1.2, IX1, 0, 0.1, -5.85, -5.28, M(0x3a4352, { r: 0.8 }), { cast: false });
    block(g, 1.18, IX1, 0.86, 0.92, -5.85, -5.17, counterTop);
    for (let x = 1.2; x < IX1 - 0.1; x += 0.6) {
      block(g, x + 0.005, x + 0.012, 0.12, 0.84, -5.222, -5.215, M(0x5f7894, { r: 0.8 }), { cast: false });
      if (x < 5.5 || x > 6.5) block(g, x + 0.24, x + 0.36, 0.76, 0.78, -5.222, -5.2, handleM, { cast: false });
    }
    // sink + faucet
    block(g, 3.75, 4.55, 0.915, 0.925, -5.75, -5.3, M(0xbfc6cf, { r: 0.25, m: 0.85 }), { cast: false });
    add(g, cyl(0.018, 0.022, 0.32, 10), handleM, 4.15, 1.08, -5.72);
    add(g, cyl(0.016, 0.016, 0.2, 10), handleM, 4.15, 1.23, -5.63, { rx: Math.PI / 2 });
    // stove
    block(g, 5.6, 6.4, 0.92, 0.93, -5.8, -5.25, M(0x1c1d22, { r: 0.15, m: 0.4 }), { cast: false });
    for (const [x, z] of [[5.8, -5.4], [6.2, -5.4], [5.8, -5.65], [6.2, -5.65]]) add(g, new THREE.TorusGeometry(0.08, 0.008, 6, 24), M(0x8a2f2f, { r: 0.5, extra: { emissive: 0x501010, emissiveIntensity: 0.4 } }), x, 0.935, z, { rx: Math.PI / 2, cast: false });
    block(g, 5.66, 6.34, 0.2, 0.74, -5.225, -5.215, M(0x22252b, { r: 0.15, m: 0.3 }), { cast: false });
    block(g, 5.75, 6.25, 0.68, 0.7, -5.215, -5.18, handleM, { cast: false });
    // uppers and hood
    block(g, 1.2, 3.42, 1.5, 2.25, -5.85, -5.5, cabinetM);
    block(g, 5.08, 5.55, 1.5, 2.25, -5.85, -5.5, cabinetM);
    block(g, 6.45, IX1, 1.5, 2.25, -5.85, -5.5, cabinetM);
    for (const [a, b] of [[1.2, 3.42], [5.08, 5.55], [6.45, IX1]]) {
      for (let x = a + 0.55; x < b - 0.1; x += 0.55) block(g, x, x + 0.008, 1.52, 2.23, -5.502, -5.495, M(0x5f7894, { r: 0.8 }), { cast: false });
    }
    const steel = M(0xc8ced6, { r: 0.3, m: 0.85 });
    block(g, 5.6, 6.4, 1.55, 1.62, -5.85, -5.35, steel);
    block(g, 5.82, 6.18, 1.62, 2.8, -5.85, -5.62, steel);
    // counter clutter (no knives on display, they are trouble)
    add(g, cyl(0.09, 0.1, 0.2, 18), M(0xff5a5f, { r: 0.35 }), 2.0, 1.02, -5.55);
    add(g, sph(0.05, 12, 8), M(0x1d2850, { r: 0.4 }), 2.0, 1.14, -5.55);
    block(g, 2.5, 2.9, 0.92, 1.12, -5.72, -5.42, M(0xe9edf1, { r: 0.3, m: 0.4 }), { round: 0.04 });
    block(g, 4.8, 5.3, 0.92, 0.94, -5.7, -5.35, M(0xc8955e, { r: 0.6 }), { round: 0.01 });
    add(g, new THREE.CapsuleGeometry(0.06, 0.24, 6, 12), M(0xd99a52, { r: 0.7 }), 5.05, 0.99, -5.52, { rz: Math.PI / 2 });
    for (let i = 0; i < 3; i++) {
      add(g, cyl(0.055, 0.045, 0.1, 12), M(0xc8704a, { r: 0.8 }), 3.8 + i * 0.32, 1.25, -5.78);
      add(g, sph(0.07, 10, 8), M(0x5d9b58, { r: 0.85 }), 3.8 + i * 0.32, 1.35, -5.78, { s: [1, 0.8, 1] });
    }
    collide(1.18, IX1, 0, 0.92, -5.85, -5.17, { name: 'counter' });
    collide(1.2, IX1, 1.5, 2.25, -5.85, -5.5, { cam: true, name: 'upper cabinets' });
    fadeable(g);
  }
  {
    // counter on the east wall
    const g = piece('counter east');
    const cabinetM = cabinetMat(), handleM = handleMat(), counterTop = counterTopM();
    block(g, 7.22, IX1, 0.1, 0.86, -5.17, -3.0, cabinetM);
    block(g, 7.28, IX1, 0, 0.1, -5.17, -3.0, M(0x3a4352, { r: 0.8 }), { cast: false });
    block(g, 7.17, IX1, 0.86, 0.92, -5.17, -2.97, counterTop);
    for (let z = -5.1; z < -3.1; z += 0.6) block(g, 7.2, 7.222, 0.76, 0.78, z + 0.24, z + 0.36, handleM, { cast: false });
    add(g, cyl(0.13, 0.13, 0.08, 20), M(0xf6efe2, { r: 0.5 }), 7.5, 0.96, -3.7);
    for (const [dx, dz, c] of [[-0.04, 0, 0xff8c2e], [0.05, 0.03, 0xff8c2e], [0, -0.06, 0xd93b3b]]) add(g, sph(0.05, 12, 10), M(c, { r: 0.5 }), 7.5 + dx, 1.03, -3.7 + dz);
    block(g, 7.35, 7.7, 0.92, 1.3, -4.75, -4.45, M(0x2b2d33, { r: 0.4, m: 0.3 }), { round: 0.03 });
    collide(7.17, IX1, 0, 0.92, -5.17, -2.97, { name: 'counter' });
    fadeable(g);
  }
  {
    // island: navy base, butcher-block top
    const g = piece('island');
    block(g, 3.25, 5.15, 0.08, 0.88, -3.48, -2.62, M(0x2c3b70, { r: 0.7 }), { round: 0.02 });
    block(g, 3.3, 5.1, 0, 0.08, -3.42, -2.68, M(0x1f2a52, { r: 0.8 }), { cast: false });
    block(g, 3.2, 5.2, 0.88, 0.94, -3.55, -2.55, M(0xc8955e, { r: 0.55 }), { round: 0.015 });
    add(g, cyl(0.17, 0.11, 0.09, 24), M(0xf6efe2, { r: 0.45 }), 4.6, 0.985, -3.1);
    for (const [dx, dz, c] of [[0, 0, 0xffa62b], [0.07, 0.05, 0xff8c2e], [-0.06, 0.06, 0xb8d34a], [0.02, -0.08, 0xd93b3b]]) add(g, sph(0.055, 12, 10), M(c, { r: 0.5 }), 4.6 + dx, 1.06, -3.1 + dz);
    add(g, cyl(0.05, 0.06, 0.22, 14), M(0xf4f6fa, { r: 0.2, extra: { transparent: true, opacity: 0.8 } }), 3.7, 1.05, -3.05);
    for (let i = 0; i < 5; i++) add(g, sph(0.04, 10, 8), M([0xff5a5f, 0xffc53d, 0xff8fb1][i % 3], { r: 0.6 }), 3.7 + Math.cos(i * 1.3) * 0.05, 1.22 + (i % 2) * 0.05, -3.05 + Math.sin(i * 1.3) * 0.05);
    collide(3.2, 5.2, 0, 0.94, -3.55, -2.55, { name: 'island' });
    fadeable(g);
    // pendants
    for (const x of [3.75, 4.65]) {
      add(shell, cyl(0.006, 0.006, 0.9, 6), M(0x222222), x, WALL_H - 0.45, -3.05, { cast: false });
      add(shell, new THREE.SphereGeometry(0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x2c3b70, { r: 0.4, extra: { side: THREE.DoubleSide } }), x, 1.8, -3.05, { cast: false });
      add(shell, sph(0.05, 12, 8), basic({ color: 0xfff1cf }), x, 1.78, -3.05, { cast: false, receive: false });
    }
  }
  {
    // dining table + chairs
    const g = piece('dining table');
    const wood = M(0xb88a5a, { r: 0.5 });
    block(g, 5.6, 7.2, 0.7, 0.76, -0.6, 0.4, wood, { round: 0.02 });
    for (const [x, z] of [[5.68, -0.52], [7.12, -0.52], [5.68, 0.32], [7.12, 0.32]]) {
      block(g, x - 0.035, x + 0.035, 0, 0.7, z - 0.035, z + 0.035, wood);
      collide(x - 0.035, x + 0.035, 0, 0.7, z - 0.035, z + 0.035, { name: 'table leg' });
    }
    add(g, cyl(0.05, 0.035, 0.18, 14), M(0xf6efe2, { r: 0.4 }), 6.4, 0.85, -0.1);
    for (let i = 0; i < 4; i++) add(g, sph(0.035, 10, 8), M(i % 2 ? 0xff5a5f : 0xffc53d, { r: 0.6 }), 6.4 + Math.cos(i * 1.6) * 0.035, 0.98 + (i % 2) * 0.03, -0.1 + Math.sin(i * 1.6) * 0.035);
    block(g, 5.85, 6.25, 0.76, 0.765, -0.5, -0.2, M(0xe9b670, { r: 1 }), { cast: false });
    block(g, 6.55, 6.95, 0.76, 0.765, 0.0, 0.3, M(0xe9b670, { r: 1 }), { cast: false });
    collide(5.6, 7.2, 0.7, 0.76, -0.6, 0.4, { name: 'table top' });
    fadeable(g);
    for (const [cx, cz, back] of [[6.0, -0.95, -1], [6.8, -0.95, -1], [6.0, 0.75, 1], [6.8, 0.75, 1]]) chair(cx, cz, back);
    // pendant + warm light over the table
    add(shell, cyl(0.006, 0.006, 1.0, 6), M(0x222222), 6.4, WALL_H - 0.5, -0.1, { cast: false });
    add(shell, new THREE.ConeGeometry(0.24, 0.22, 24, 1, true), M(0xffc53d, { r: 0.5, extra: { side: THREE.DoubleSide } }), 6.4, 1.82, -0.1, { cast: false });
    add(shell, sph(0.05, 12, 8), basic({ color: 0xfff1cf }), 6.4, 1.74, -0.1, { cast: false, receive: false });
    const lamp = new THREE.PointLight(0xffd29a, 3.0, 6, 2);
    lamp.position.set(6.4, 1.65, -0.1);
    scene.add(lamp);
  }
  function chair(cx, cz, back) {
    const g = piece('chair');
    const paint = M(0xf7f3ec, { r: 0.6 }), seat = M(0xc8955e, { r: 0.6 });
    block(g, cx - 0.21, cx + 0.21, 0.43, 0.47, cz - 0.21, cz + 0.21, seat, { round: 0.015 });
    for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) block(g, cx + dx - 0.02, cx + dx + 0.02, 0, 0.43, cz + dz - 0.02, cz + dz + 0.02, paint);
    const bz = cz + back * 0.19;
    block(g, cx - 0.2, cx - 0.16, 0.47, 0.95, bz - 0.02, bz + 0.02, paint);
    block(g, cx + 0.16, cx + 0.2, 0.47, 0.95, bz - 0.02, bz + 0.02, paint);
    block(g, cx - 0.2, cx + 0.2, 0.78, 0.94, bz - 0.02, bz + 0.02, paint, { round: 0.01 });
    collide(cx - 0.21, cx + 0.21, 0, 0.47, cz - 0.21, cz + 0.21, { name: 'chair' });
    collide(cx - 0.21, cx + 0.21, 0, 0.95, bz - 0.025, bz + 0.025, { name: 'chair back' });
    fadeable(g);
  }
  {
    // trash bin and the pup's bowls
    const g = piece('bin');
    add(g, cyl(0.18, 0.17, 0.56, 22), M(0xc8ced6, { r: 0.3, m: 0.85 }), 0.55, 0.28, -4.6);
    add(g, cyl(0.185, 0.185, 0.04, 22), M(0x9aa3ad, { r: 0.3, m: 0.85 }), 0.55, 0.58, -4.6);
    collide(0.36, 0.74, 0, 0.6, -4.79, -4.41, { name: 'bin' });
    fadeable(g);
    const bowlM = M(0xff5a5f, { r: 0.4 });
    for (const [z, fill] of [[-0.95, 0x9a5b2e], [-0.6, 0x7cc4ff]]) {
      add(shell, new THREE.CylinderGeometry(0.12, 0.09, 0.06, 20, 1, true), M(0xff5a5f, { r: 0.4, extra: { side: THREE.DoubleSide } }), 0.55, 0.03, z, { cast: false });
      add(shell, new THREE.TorusGeometry(0.12, 0.012, 6, 20), bowlM, 0.55, 0.06, z, { rx: Math.PI / 2, cast: false });
      add(shell, cyl(0.105, 0.105, 0.01, 18), M(fill, { r: fill === 0x7cc4ff ? 0.1 : 0.9 }), 0.55, 0.045, z, { cast: false });
    }
  }
  // wall clock with live hands
  {
    const g = new THREE.Group();
    g.position.set(IX1 - 0.03, 2.0, -0.1);
    g.rotation.y = -Math.PI / 2;
    add(g, cyl(0.24, 0.24, 0.04, 32), M(0x2c3b70, { r: 0.5 }), 0, 0, 0, { rx: Math.PI / 2, cast: false });
    add(g, new THREE.CircleGeometry(0.21, 32), M(0xffffff, { r: 0.8, extra: { map: TX.clockFace() } }), 0, 0, 0.022, { cast: false });
    const handM = M(0x1d2850, { r: 0.5 });
    const hour = new THREE.Group(), minute = new THREE.Group();
    add(hour, boxGeo(0.018, 0.11, 0.006), handM, 0, 0.045, 0, { cast: false });
    add(minute, boxGeo(0.012, 0.17, 0.006), handM, 0, 0.075, 0, { cast: false });
    hour.position.z = 0.03;
    minute.position.z = 0.036;
    hour.userData.dynamic = minute.userData.dynamic = true;
    g.add(hour, minute);
    shell.add(g);
    animated.push(() => {
      const d = new Date();
      const m = d.getMinutes() + d.getSeconds() / 60;
      minute.rotation.z = -(m / 60) * Math.PI * 2;
      hour.rotation.z = -(((d.getHours() % 12) + m / 60) / 12) * Math.PI * 2;
    });
  }
  picture(shell, 'bone', 0.125, 1.6, 0.55, 0.5, 0.62, Math.PI / 2);
  picture(shell, 'leaf', 6.4, 1.62, 1.475, 0.5, 0.62, Math.PI);
  add(shell, cyl(0.28, 0.28, 0.03, 28), M(0xfffdf6, { r: 0.5, extra: { emissive: 0xfff2d8, emissiveIntensity: 0.8 } }), 2.2, WALL_H - 0.015, -1.6, { cast: false });

  // ---------- hallway ----------
  const runnerTex = TX.runnerRug();
  runnerTex.repeat.set(1, 3.4);
  add(shell, new THREE.PlaneGeometry(0.95, 13.2), M(0xffffff, { r: 1, extra: { map: runnerTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 } }),
    0, 0.004, 3.0, { rx: -Math.PI / 2, rz: Math.PI / 2, cast: false });
  {
    const g = piece('console');
    const wood = M(0x8a5a38, { r: 0.5 });
    block(g, -1.0, 0.6, 0.76, 0.8, 3.97, 4.35, wood, { round: 0.01 });
    block(g, -0.96, 0.56, 0.18, 0.21, 4.0, 4.33, wood);
    for (const x of [-0.97, 0.57]) for (const z of [4.0, 4.32]) block(g, x - 0.02, x + 0.02, 0, 0.76, z - 0.02, z + 0.02, wood);
    add(g, cyl(0.07, 0.09, 0.22, 16), M(0x7fb3a1, { r: 0.4 }), -0.7, 0.91, 4.18);
    add(g, new THREE.CylinderGeometry(0.11, 0.15, 0.17, 20, 1, true), M(0xfff6e8, { r: 0.9, extra: { side: THREE.DoubleSide, emissive: 0xffe0b0, emissiveIntensity: 0.5 } }), -0.7, 1.1, 4.18, { cast: false });
    add(g, cyl(0.12, 0.08, 0.06, 18), M(0xd9774f, { r: 0.5 }), 0.25, 0.83, 4.17);
    collide(-1.0, 0.6, 0, 0.8, 3.97, IZ1, { name: 'console' });
    fadeable(g);
    // round mirror above
    add(shell, cyl(0.42, 0.42, 0.03, 40), M(0xc9a15b, { r: 0.35, m: 0.8 }), -0.2, 1.62, IZ1 - 0.015, { rx: Math.PI / 2, cast: false });
    add(shell, new THREE.CircleGeometry(0.38, 40), M(0xdfe8ee, { r: 0.05, m: 1 }), -0.2, 1.62, IZ1 - 0.032, { ry: Math.PI, cast: false });
  }
  {
    // front door on the west wall with a doormat
    const door = M(0x2c3b70, { r: 0.55 });
    block(shell, IX0, IX0 + 0.06, 0, 2.1, 2.5, 3.5, door, { cast: false });
    for (const [y0, y1] of [[0.25, 0.95], [1.15, 1.9]]) block(shell, IX0 + 0.06, IX0 + 0.08, y0, y1, 2.65, 3.35, M(0x25336a, { r: 0.55 }), { cast: false });
    block(shell, IX0, IX0 + 0.08, 0, 2.18, 2.42, 2.5, trim, { cast: false });
    block(shell, IX0, IX0 + 0.08, 0, 2.18, 3.5, 3.58, trim, { cast: false });
    block(shell, IX0, IX0 + 0.08, 2.1, 2.18, 2.42, 3.58, trim, { cast: false });
    add(shell, sph(0.04, 14, 10), M(0xd4a73a, { r: 0.25, m: 0.9 }), IX0 + 0.11, 1.0, 3.32, { cast: false });
    add(shell, new THREE.PlaneGeometry(0.95, 0.6), M(0xffffff, { r: 1, extra: { map: TX.doormat(), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 } }), -7.45, 0.006, 3.0, { rx: -Math.PI / 2, rz: Math.PI / 2, cast: false });
  }
  {
    const g = piece('shoe bench');
    const wood = M(0xc79a6b, { r: 0.55 });
    block(g, -7.0, -5.8, 0.38, 0.45, 3.95, IZ1, wood, { round: 0.01 });
    block(g, -6.98, -5.82, 0.45, 0.5, 3.97, 4.33, M(0xd9774f, { r: 1 }), { round: 0.02 });
    for (const x of [-6.96, -5.84]) block(g, x - 0.03, x + 0.03, 0, 0.38, 3.97, 4.33, wood);
    block(g, -6.95, -5.85, 0.12, 0.15, 3.98, 4.32, wood);
    for (const [x, c] of [[-6.7, 0xffffff], [-6.45, 0xffffff], [-6.1, 0xff5a5f], [-5.95, 0xff5a5f]]) block(g, x - 0.05, x + 0.05, 0.0, 0.08, 4.02, 4.28, M(c, { r: 0.6 }), { round: 0.03 });
    collide(-7.0, -5.8, 0, 0.5, 3.95, IZ1, { name: 'shoe bench' });
    fadeable(g);
    // coat hooks with a raincoat and a scarf
    block(shell, -7.0, -5.8, 1.68, 1.76, IZ1 - 0.03, IZ1, M(0xc79a6b, { r: 0.55 }), { cast: false });
    add(shell, rbox(0.34, 0.6, 0.1, 0.05), M(0xffc53d, { r: 0.7 }), -6.7, 1.38, IZ1 - 0.08);
    add(shell, rbox(0.12, 0.62, 0.05, 0.025), M(0xff5a5f, { r: 1 }), -6.15, 1.38, IZ1 - 0.06);
  }
  {
    const g = piece('umbrella stand');
    add(g, cyl(0.14, 0.13, 0.55, 18), M(0x2c3b70, { r: 0.35 }), 7.4, 0.275, 4.0);
    add(g, cyl(0.012, 0.012, 0.5, 6), M(0xff5a5f, { r: 0.6 }), 7.36, 0.75, 4.02, { rz: 0.1 });
    add(g, new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), M(0x5e3d26, { r: 0.6 }), 7.31, 1.0, 4.02);
    collide(7.26, 7.54, 0, 0.6, 3.86, 4.14, { name: 'umbrella stand' });
    fadeable(g);
  }
  {
    const g = piece('snake plant');
    add(g, cyl(0.2, 0.17, 0.4, 18), M(0xf4efe6, { r: 0.6 }), 7.45, 0.2, 2.1);
    const leaf = M(0x4d8a46, { r: 0.7 });
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      add(g, sph(0.08, 10, 10), leaf, 7.45 + Math.cos(a) * 0.07, 0.75 + (i % 3) * 0.08, 2.1 + Math.sin(a) * 0.07, { s: [0.45, 4.2, 0.18], ry: a, rx: Math.sin(a) * 0.12, rz: Math.cos(a) * 0.12 });
    }
    collide(7.23, 7.67, 0, 0.42, 1.88, 2.32, { name: 'plant pot' });
    fadeable(g);
  }
  picture(shell, 'shapes', -5.3, 1.62, IZ1 - 0.025, 0.5, 0.62, Math.PI);
  picture(shell, 'hills', 5.3, 1.62, IZ1 - 0.025, 0.62, 0.5, Math.PI);
  picture(shell, 'leaf', -1.6, 1.65, 1.725, 0.5, 0.62, 0);
  picture(shell, 'dog', 1.6, 1.65, 1.725, 0.5, 0.62, 0);
  picture(shell, 'bone', IX1 - 0.025, 1.62, 3.0, 0.62, 0.5, -Math.PI / 2);
  for (const x of [-4.2, 0, 4.2]) add(shell, cyl(0.22, 0.22, 0.03, 24), M(0xfffdf6, { r: 0.5, extra: { emissive: 0xfff2d8, emissiveIntensity: 0.8 } }), x, WALL_H - 0.015, 3.0, { cast: false });

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xfff6ea, 0xd3bf9f, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1de, 2.3);
  sun.position.set(3.5, 12, 5);
  sun.target.position.set(0, 0, -0.75);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -11; sc.right = 11; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 30;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  // ---------- route graph ----------
  const nodes = {};
  for (const [id, [x, z]] of Object.entries(NODES)) nodes[id] = new THREE.Vector3(x, 0, z);
  const links = {};
  for (const id of Object.keys(NODES)) links[id] = [];
  for (const [a, b] of EDGES) { links[a].push(b); links[b].push(a); }

  const camBoxes = colliders.filter((b) => b.cam);

  mergeStatic(scene);

  return {
    colliders,
    camBoxes,
    fadeables,
    sun,
    graph: { nodes, links, stops: STOPS },
    bounds: { minX: IX0, maxX: IX1, minZ: IZ0, maxZ: IZ1, maxY: WALL_H },
    dogSpawn: { x: -3.6, z: -0.3, heading: -Math.PI / 2 },
    update() {
      for (const fn of animated) fn();
    },
    /** Fade furniture standing between the camera and the dog. */
    updateFades(dt, cam, target) {
      const dx = target.x - cam.x, dy = target.y - cam.y, dz = target.z - cam.z;
      const len = Math.hypot(dx, dy, dz) || 1;
      for (const f of fadeables) {
        const b = f.box;
        // never fade the piece the dog is standing on or next to
        const near = target.x > b.minX - 0.35 && target.x < b.maxX + 0.35 && target.z > b.minZ - 0.35 && target.z < b.maxZ + 0.35 && target.y < b.maxY + 0.6;
        const t = near ? Infinity : rayBox(b, cam.x, cam.y, cam.z, dx / len, dy / len, dz / len, len - 0.15);
        f.target = t < len - 0.15 ? 0.28 : 1;
        if (Math.abs(f.opacity - f.target) > 0.001) {
          f.opacity += (f.target - f.opacity) * (1 - Math.exp(-10 * dt));
          if (Math.abs(f.opacity - f.target) < 0.01) f.opacity = f.target;
          for (const m of f.materials) {
            m.opacity = f.opacity * (m.userData.baseOpacity ?? 1);
            m.depthWrite = f.opacity > 0.95;
          }
        }
      }
    },
  };
}
