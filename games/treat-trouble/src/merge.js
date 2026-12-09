// Merges sibling meshes that share a material into one mesh, in their parent's space.
// Used on the dog and the owner: each moving part (head, legs, tail...) stays its own group,
// only the pieces glued to the same part are combined, so animation is unaffected.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function mergeChildren(root, keep = new Set()) {
  const parents = [];
  root.traverse((o) => parents.push(o));
  for (const parent of parents) {
    const groups = new Map();
    for (const c of parent.children) {
      if (!c.isMesh || c.children.length || keep.has(c) || Array.isArray(c.material) || !c.visible) continue;
      c.updateMatrix();
      if (c.matrix.determinant() <= 0) continue;
      const g = c.geometry;
      const key = `${c.material.uuid}|${+c.castShadow}${+c.receiveShadow}|${Object.keys(g.attributes).sort().join(',')}|${g.index ? 'i' : 'n'}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(c);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const geos = list.map((m) => m.geometry.clone().applyMatrix4(m.matrix));
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, list[0].material);
      mesh.castShadow = list[0].castShadow;
      mesh.receiveShadow = list[0].receiveShadow;
      parent.add(mesh);
      for (const m of list) parent.remove(m);
    }
  }
}
