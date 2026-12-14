import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const blue = 0x0873cf,
  sky = 0x229aff,
  black = 0x111821,
  rubber = 0x20242a;
const steel = 0x83919e,
  silver = 0xdde4e7,
  gold = 0xffaa22,
  red = 0xd53122;
const pi = Math.PI;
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

function wheel(root, front, s) {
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
    [0.22, 0.51, blue],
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
}

function cabin(root) {
  const g = group(root, -1.23, 0);
  const glass = new T.MeshStandardMaterial({
    color: 0x72cbe6,
    transparent: true,
    opacity: 0.36,
    side: T.DoubleSide,
    roughness: 0.16,
  });
  box(g, blue, 0, 1.27, 0, 1.68, 0.44, 1.48, 0.075);
  box(g, glass, 0, 2.24, 0, 1.48, 1.43, 1.4, 0.06);
  box(g, black, 0, 2.99, 0, 1.78, 0.13, 1.66, 0.055);
  box(g, blue, 0, 3.09, 0, 1.91, 0.17, 1.79, 0.08);
  box(g, sky, 0, 3.16, 0, 1.65, 0.05, 1.56, 0.025);
  box(g, black, -0.22, 1.8, 0, 0.58, 0.18, 0.56, 0.08);
  box(g, black, -0.49, 2.06, 0, 0.16, 0.68, 0.58, 0.075).rotation.z = 0.15;
  pipe(g, black, 0.047, [0.64, 1.39, 0], [0.38, 2, 0]);
  mesh(g, new T.TorusGeometry(0.205, 0.023, 8, 32), black, 0.38, 2, 0).rotation.x = 1.17;
  for (const s of [-1, 1]) {
    for (const x of [-0.74, -0.22, 0.74]) box(g, black, x, 2.22, s * 0.71, 0.078, 1.54, 0.08);
    for (const y of [1.5, 2.19, 2.94]) box(g, black, 0, y, s * 0.72, 1.52, 0.062, 0.058);
    box(g, silver, -0.11, 2.12, s * 0.765, 0.15, 0.034, 0.04);
    box(g, black, 0.77, 2.52, 0, 0.03, 0.72, 0.027).rotation.x = 0.71 * s;
    pipe(g, black, 0.022, [0.73, 2.84, s * 0.72], [0.93, 2.87, s * 1.1], [0.93, 2.65, s * 1.13]);
    box(g, black, 0.93, 2.66, s * 1.13, 0.12, 0.34, 0.18, 0.055);
    box(g, steel, 0.863, 2.66, s * 1.13, 0.016, 0.28, 0.14);
    box(g, black, 0.91, 3, s * 0.59, 0.12, 0.15, 0.28, 0.04);
    box(g, 0xfff6ce, 0.977, 3, s * 0.59, 0.02, 0.105, 0.21);
    box(g, blue, -0.28, 2.095, s * 0.99, 1.72, 0.122, 0.64, 0.05);
    box(g, blue, -1.14, 1.81, s * 0.99, 0.13, 0.69, 0.64, 0.035).rotation.z = -0.25;
    box(g, red, -1.23, 2.03, s * 1.13, 0.09, 0.11, 0.26);
    box(g, gold, 0.59, 2.06, s * 1.18, 0.07, 0.1, 0.19);
    for (let i = 0; i < 3; i++) {
      box(g, steel, 0.925, 0.41 + i * 0.28, s * (0.97 - i * 0.069), 0.48, 0.055, 0.3);
      for (let j = 0; j < 5; j++)
        box(g, black, 0.77 + j * 0.08, 0.44 + i * 0.28, s * (0.97 - i * 0.069), 0.035, 0.01, 0.21);
    }
    for (const x of [0.7, 1.14]) box(g, black, x, 0.8, s * 0.81, 0.045, 0.88, 0.05);
    pipe(
      g,
      silver,
      0.023,
      [0.79, 1.28, s * 0.79],
      [0.85, 1.4, s * 0.85],
      [0.85, 2.05, s * 0.85],
      [0.77, 2.12, s * 0.76],
    );
  }
  cyl(g, black, -0.54, 3.23, 0.58, 0.112, 0.1);
  cyl(g, gold, -0.54, 3.35, 0.58, 0.092, 0.15);
}

function badge(parent, s) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#112c47';
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = '#fff';
  ctx.font = 'italic bold 94px Arial';
  ctx.fillText('БЕЛАРУС', 40, 100);
  ctx.fillStyle = '#ffbe33';
  ctx.fillText('1221', 738, 100);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  mesh(
    parent,
    new T.PlaneGeometry(1.9, 0.225),
    new T.MeshBasicMaterial({ map }),
    1.42,
    -0.236,
    s * 0.616,
  ).rotation.y = s > 0 ? 0 : pi;
}

export function tractor() {
  const root = new T.Group();
  box(root, black, 0, 0.84, 0, 4.6, 0.37, 0.84, 0.08);
  for (const s of [-1, 1]) {
    wheel(root, true, s);
    wheel(root, false, s);
    box(root, steel, 0.83, 1.022, s * 0.447, 2.88, 0.095, 0.08);
    box(root, blue, 1.54, 1.453, s * 0.96, 0.94, 0.072, 0.51, 0.035);
    box(root, blue, 1.014, 1.34, s * 0.96, 0.32, 0.072, 0.51, 0.03).rotation.z = 0.81;
    box(root, black, -2.29, 0.68, s * 0.39, 0.7, 0.09, 0.085).rotation.z = 0.38;
  }
  cabin(root);
  cyl(root, black, 1.57, 0.69, 0, 0.135, 2, 'z');
  cyl(root, black, -1.36, 1, 0, 0.205, 2, 'z');
  for (let i = -4; i <= 4; i++) box(root, 0x36404c, 2.476, 0.73, i * 0.123, 0.54, 0.34, 0.11, 0.04);
  cyl(root, black, -0.244, 2.13, -0.686, 0.083, 1.97);
  cyl(root, steel, -0.244, 2.19, -0.686, 0.122, 1.16);
  pipe(root, black, 0.083, [-0.244, 3, -0.686], [-0.244, 3.18, -0.686], [-0.39, 3.28, -0.686]);

  const hood = group(root, -0.38, 2.245, 0, 'hood');
  box(hood, blue, 1.39, -0.086, 0, 2.78, 0.196, 1.23, 0.093);
  for (const s of [-1, 1]) {
    box(hood, blue, 1.385, -0.45, s * 0.56, 2.77, 0.784, 0.11, 0.05);
    badge(hood, s);
    for (let j = 0; j < 19; j++)
      box(hood, 0x11334e, 1.54 + j * 0.057, -0.566, s * 0.617, 0.029, 0.305, 0.009).rotation.z = -0.19;
    box(hood, sky, 1.4, -0.806, s * 0.614, 2.61, 0.025, 0.012);
    box(hood, black, 0.54, -0.55, s * 0.62, 0.078, 0.3, 0.035, 0.01);
  }
  const grille = group(root, 2.32, 1.62, 0, 'grille');
  box(grille, blue, 0, 0, 0, 0.18, 1.118, 1.21, 0.08);
  box(grille, black, 0.09, 0.106, 0, 0.043, 0.77, 1.06, 0.02);
  for (let i = 0; i < 13; i++) box(grille, 0x536271, 0.115, -0.211 + i * 0.054, 0, 0.025, 0.025, 1.017);
  box(grille, silver, 0.137, 0.218, 0, 0.029, 0.166, 0.166).rotation.x = pi / 4;
  box(grille, blue, 0.155, 0.218, 0, 0.016, 0.107, 0.107).rotation.x = pi / 4;
  box(grille, black, 0.09, -0.385, 0, 0.05, 0.209, 1.1, 0.023);
  for (const s of [-1, 1]) {
    box(grille, 0xfff7db, 0.12, -0.38, s * 0.339, 0.03, 0.157, 0.25, 0.015);
    box(grille, gold, 0.12, -0.38, s * 0.502, 0.03, 0.154, 0.058);
  }

  const engine = group(root, 0.78, 1.46, 0, 'engine');
  box(engine, 0x426479, 0, 0, 0, 1.44, 0.77, 0.74, 0.08);
  box(engine, steel, 0, 0.424, 0, 1.52, 0.18, 0.79, 0.065);
  for (let i = 0; i < 6; i++) {
    const x = -0.59 + i * 0.232;
    box(engine, black, x, 0.541, 0, 0.21, 0.104, 0.55, 0.042);
    pipe(engine, silver, 0.05, [x, 0.41, 0.29], [x, 0.28, 0.46], [x, 0.02, 0.426]);
    cyl(engine, gold, x, -0.13, 0.38, 0.041, 0.08, 'z', 6);
  }
  pipe(engine, black, 0.077, [0.67, 0.25, -0.07], [0.83, 0.56, -0.07], [1.26, 0.52, -0.07], [1.32, 0.33, -0.07]);
  const radiator = group(root, 2.036, 1.606, 0, 'radiator');
  box(radiator, black, 0, 0, 0, 0.23, 1.037, 1.03, 0.045);
  for (let i = 0; i < 27; i++) box(radiator, steel, 0.121, 0, -0.445 + i * 0.034, 0.022, 0.82, 0.017);
  for (const y of [-0.46, 0.46]) box(radiator, steel, 0, y, 0, 0.278, 0.097, 1.04, 0.023);
  cyl(radiator, gold, 0, 0.55, 0.28, 0.082, 0.061);
  const belt = group(root, 1.724, 1.566, 0, 'belt');
  for (const s of [-1, 1]) {
    cyl(belt, black, 0, s * 0.258, 0, 0.196, 0.151, 'x');
    cyl(belt, gold, 0.083, s * 0.258, 0, 0.151, 0.035, 'x');
    cyl(belt, steel, 0.112, s * 0.258, 0, 0.073, 0.042, 'x', 6);
    box(belt, black, 0, 0, s * 0.18, 0.151, 0.522, 0.034);
  }
  const filter = group(root, 1.121, 1.58, 0.449, 'filter');
  cyl(filter, gold, 0, 0, 0, 0.139, 0.458);
  for (const y of [-0.216, 0.135, 0.219]) cyl(filter, black, 0, y, 0, 0.15, 0.048);
  const battery = group(root, -0.163, 1.338, 0, 'battery');
  box(battery, black, 0, 0, 0, 0.397, 0.491, 0.94, 0.045);
  box(battery, steel, 0, 0.227, 0, 0.412, 0.081, 0.961, 0.024);
  for (const s of [-1, 1]) cyl(battery, s > 0 ? red : black, 0, 0.317, s * 0.33, 0.061, 0.108);
  box(battery, gold, 0, 0, 0.474, 0.27, 0.154, 0.019);
  batch(root);
  // Make the space between the pulleys part of the same touch target.
  const hitArea = box(belt, black, 0, 0, 0, 0.24, 0.93, 0.42);
  hitArea.material.visible = false;
  return { root, hood, grille, radiator, belt, filter, battery };
}
