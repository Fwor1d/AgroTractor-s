import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const pi = Math.PI;
const black = 0x111821,
  rubber = 0x20242a,
  silver = 0xdde4e7,
  steel = 0x83919e;
function group(parent, x = 0, y = 0, z = 0, part) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.userData.part = part;
  parent.add(g);
  return g;
}
function mesh(parent, geometry, color, x, y, z) {
  const m = new T.Mesh(
    geometry,
    color.isMaterial
      ? color
      : new T.MeshStandardMaterial({
          color,
          metalness: [steel, silver].includes(color) ? 0.45 : 0.13,
          roughness: color === rubber ? 0.83 : 0.42,
        }),
  );
  parent.add(m);
  m.position.set(x, y, z);
  return m;
}
function box(p, c, x, y, z, w, h, d, r = 0) {
  return mesh(p, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), c, x, y, z);
}
function cyl(p, c, x, y, z, r, h, axis = 'y', n = 32) {
  const m = mesh(p, new T.CylinderGeometry(r, r, h, n), c, x, y, z);
  if (axis === 'z') m.rotation.x = pi / 2;
  if (axis === 'x') m.rotation.z = pi / 2;
  return m;
}
function pipe(p, c, r, ...points) {
  const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
  mesh(p, new T.TubeGeometry(curve, points.length * 5, r, 8), c, 0, 0, 0);
}

// Batch fixed pieces within each moving assembly, keeping hit targets separate.
function batch(g) {
  const sets = new Map();
  for (const m of [...g.children]) {
    if (m.isGroup) {
      batch(m);
      continue;
    }
    if (m.material.map) continue;
    const key = m.material.color.getHex();
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(m);
  }
  for (const set of sets.values()) {
    if (set.length < 2) continue;
    const geometries = set.map((m) => {
      m.updateMatrix();
      g.remove(m);
      return (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry).applyMatrix4(m.matrix);
    });
    g.add(new T.Mesh(mergeGeometries(geometries), set[0].material));
  }
}

function wheel(root, front, s, hub) {
  const r = front ? 0.69 : 1,
    w = front ? 0.46 : 0.58;
  const g = group(root, front ? 1.57 : -1.36, r, s * 0.96, front ? 'tire' : null);
  const tire = mesh(g, new T.TorusGeometry(0.7 * r, 0.25 * r, 16, 64), rubber, 0, 0, 0);
  tire.scale.z = (1.94 * w) / r;
  cyl(g, rubber, 0, 0, 0, 0.74 * r, w * 0.8, 'z', 64);
  for (let i = 0; i < 25; i++) {
    for (const side of [-1, 1]) {
      const a = (2 * pi * i) / 25 + side * 0.021;
      const tread = box(
        g,
        0x2b3036,
        -0.942 * r * Math.sin(a),
        0.942 * r * Math.cos(a),
        side * w * 0.233,
        0.103 * r,
        0.108 * r,
        w * 0.61,
      );
      tread.rotation.set(0, side * 0.61, a, 'ZXY');
    }
  }
  cyl(g, silver, 0, 0, 0, 0.535 * r, w * 0.91, 'z', 48);
  for (const [radius, depth, color] of [
    [0.46, 0.46, steel],
    [0.405, 0.48, silver],
    [0.22, 0.51, hub],
    [0.115, 0.57, steel],
  ]) {
    cyl(g, color, 0, 0, s * w * depth, radius * r, 0.09 * r, 'z');
  }
  mesh(g, new T.TorusGeometry(0.506 * r, 0.032 * r, 8, 48), silver, 0, 0, s * w * 0.46);
  for (let i = 0; i < 8; i++)
    cyl(
      g,
      black,
      0.165 * r * Math.sin((i * pi) / 4),
      0.165 * r * Math.cos((i * pi) / 4),
      s * w * 0.6,
      0.025 * r,
      0.05,
      'z',
      6,
    );
  return g;
}

export { group, box, mesh, cyl, pipe, batch, wheel, black, silver, steel };
