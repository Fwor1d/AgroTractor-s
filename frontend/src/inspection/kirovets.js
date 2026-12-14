import * as T from 'three';
import { group, box, cyl, pipe, batch, wheel, black, silver, steel } from './geometry.js';

import { cooler, diesel, drive, plate } from './components.js';

const red = 0xc51d16,
  dark = 0x30343a,
  amber = 0xff9f12,
  white = 0xfff9db;

function axle(frame, x) {
  box(frame, dark, x, 1.17, 0, 2.32, 0.53, 1.28, 0.08);
  cyl(frame, black, x, 1.13, 0, 0.26, 2.7, 'z');
  for (const sign of [-1, 1]) {
    const tire = wheel(frame, false, sign, red);
    tire.userData.part = undefined;
    tire.scale.set(1.13, 1.13, 1.55);
    tire.position.set(x, 1.13, sign * 1.22);
    const z = sign * 1.24;
    box(frame, red, x, 2.35, z, 1.9, 0.11, 1.05, 0.045);
    for (const end of [-1, 1]) {
      box(frame, red, x + end * 1.08, 2.15, z, 0.55, 0.11, 1.05, 0.035).rotation.z = -end * 0.91;
      box(frame, black, x + end * 1.25, 1.78, z, 0.07, 0.39, 1.02).rotation.z = -end * 0.16;
    }
  }
}

export default function kirovets() {
  const root = new T.Group();
  const rear = group(root, -0.54);
  rear.rotation.y = -0.23;
  axle(rear, -1.55);
  axle(root, 1.34);
  box(rear, dark, -1.5, 1.84, 0, 2.1, 0.88, 1.54, 0.09);
  box(rear, red, -1.54, 2.29, 0, 2.12, 0.24, 1.75, 0.045);
  for (const s of [-1, 1]) {
    pipe(rear, steel, 0.065, [-2.4, 1.3, s * 0.56], [-2.86, 0.7, s * 0.52], [-3.22, 0.56, s * 0.69]);
    box(rear, black, -2.52, 2.18, s * 1.35, 0.18, 0.16, 0.45);
    box(rear, red, -2.62, 2.18, s * 1.35, 0.04, 0.13, 0.37);
    box(rear, dark, -1.55, 2.43, s * 0.62, 1.94, 0.06, 0.055);
  }
  const pivot = group(root, -0.54, 1.12, 0, 'pivot');
  cyl(pivot, steel, 0, 0, 0, 0.31, 1.18);
  for (const s of [-1, 1]) {
    box(pivot, red, 0, s * 0.39, 0, 1.56, 0.19, 0.85, 0.06);
    cyl(pivot, black, -0.28, 0, s * 0.57, 0.13, 0.9, 'x');
    cyl(pivot, silver, 0.38, 0, s * 0.57, 0.085, 0.64, 'x');
    pipe(
      pivot,
      black,
      0.048,
      [-0.76, 0.43, s * 0.35],
      [-0.34, 0.77, s * 0.49],
      [0.02, 0.68, s * 0.53],
      [0.62, 0.41, s * 0.44],
    );
  }
  box(root, red, 0.66, 1.83, 0, 0.89, 0.81, 1.5, 0.06);
  const hood = group(root, 2.03, 2.732, 0, 'hood');
  box(hood, red, 0, 0, 0, 1.83, 0.118, 1.49, 0.05);
  for (const s of [-1, 1]) {
    box(hood, red, 0, -0.638, s * 0.707, 1.83, 1.27, 0.07, 0.034);
    plate(hood, 'КИРОВЕЦ', '#a91914', '#ffe9ce', 0, -0.169, s * 0.744, 1.44, 0.238);
    for (let i = 0; i < 7; i++) box(hood, black, 0.32 + i * 0.077, -0.586, s * 0.746, 0.04, 0.3, 0.01);
  }
  const engine = diesel(root, 1.635, 1.875, 0.97, 6);
  const radiator = cooler(root, 2.795, 1.873, 1.24);
  const belt = drive(root, 2.403, 1.88, 0, 0.436, 0.189);
  belt.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ');
  box(root, dark, 2.81, 1.04, 0, 0.94, 0.46, 1.85, 0.07);
  const grille = group(root, 3.03, 1.89, 0, 'nose');
  box(grille, red, 0, 0.62, 0, 0.16, 0.48, 1.52, 0.048);
  box(grille, black, 0, 0, 0, 0.16, 1.03, 1.53, 0.08);
  for (let i = -6; i <= 6; i++) box(grille, dark, 0.09, 0.07 * i, 0, 0.04, 0.027, 1.38);
  box(grille, silver, 0.13, 0.06, 0, 0.05, 0.23, 0.23, 0.02).rotation.x = Math.PI / 4;
  box(grille, red, 0.16, 0.06, 0, 0.015, 0.16, 0.16).rotation.x = Math.PI / 4;
  const cab = group(root, 0.25, 3.07, 0, 'cab');
  const glass = new T.MeshStandardMaterial({ color: 0x507f94, roughness: 0.19, metalness: 0.32 });
  box(cab, black, 0, -0.72, 0, 1.58, 0.36, 1.98, 0.09);
  box(cab, glass, 0, 0, 0, 1.45, 1.38, 1.91, 0.08);
  box(cab, black, 0, 0.68, 0, 1.73, 0.17, 2.2, 0.065);
  box(cab, silver, 0, 0.81, 0, 1.85, 0.18, 2.26, 0.08);
  box(cab, red, 0, 0.91, 0, 1.57, 0.07, 1.95, 0.03);
  for (const s of [-1, 1]) {
    const z = s * 0.96;
    for (const x of [-0.7, -0.29, 0.7]) box(cab, black, x, 0, z, 0.083, 1.38, 0.09);
    box(cab, black, 0, -0.36, z, 1.47, 0.065, 0.05);
    box(cab, silver, -0.18, -0.29, s, 0.18, 0.04, 0.04);
    pipe(cab, black, 0.022, [0.73, 0.58, z], [0.96, 0.6, s * 1.46], [0.94, 0.3, s * 1.52]);
    box(cab, black, 0.94, 0.24, s * 1.52, 0.14, 0.45, 0.25, 0.05);
    for (const k of [0.55, 0.81]) cyl(cab, white, 0.87, 0.66, s * k, 0.087, 0.07, 'x');
    box(cab, black, 0.74, -0.04, s * 0.25, 0.04, 0.98, 0.033).rotation.x = s * 0.5;
    box(root, black, 2.48, 2.44, s * 1.37, 0.22, 0.24, 0.67, 0.055);
    for (const k of [1.18, 1.4]) cyl(root, white, 2.61, 2.44, s * k, 0.085, 0.05, 'x');
    box(root, amber, 2.61, 2.44, s * 1.59, 0.04, 0.14, 0.1);
    for (let i = 0; i < 5; i++)
      box(root, steel, -0.33, 0.46 + i * 0.39, s * (1.08 - i * 0.035), 0.52, 0.065, 0.47);
    for (const x of [-0.57, -0.09]) {
      pipe(root, dark, 0.035, [x, 0.45, s * 1.18], [x, 1.65, s * 1.1], [x, 2.7, s * 1.23], [x, 2.84, s]);
    }
  }
  cyl(cab, amber, -0.44, 1.04, 0.78, 0.12, 0.21);
  cyl(root, black, 1.26, 3.06, -0.945, 0.106, 1.69);
  cyl(root, steel, 1.26, 2.97, -0.945, 0.155, 1.08);
  pipe(root, black, 0.106, [1.26, 3.76, -0.945], [1.26, 4.01, -0.945], [1.06, 4.11, -0.945]);
  batch(root);
  return {
    root,
    axles: [-2.08, 1.34],
    direction: [9, 4.8, 12],
    closed: [0, 1.79, 3.21, 4.2],
    expanded: [1.02, 2, 3.6, 5.41],
    moves: [
      [hood, 155, [0.74, 2.137, 0], [], 700],
      [grille, 0, [2.6, -0.14, -0.83]],
      [radiator, 530, [1.65, 0.19, -0.39]],
      [engine, 660, [0.16, 0.91, 0]],
      [belt, 855, [1.94, 1.47, 1.24], [0, -0.78, 0], 640],
    ],
    views: {
      engine: [2.32, 6, 4, 12],
      belt: [3.1, 12, 3, 9],
      radiator: [2.55, 10, 5, -10],
      pivot: [1.78, -2, 1, 12],
      nose: [1.78, 12, 3, 6],
      cab: [1.78, 5, 4, 12],
    },
  };
}
