import * as T from 'three';
import { box, group, mesh, pipe, cyl, wheel, batch, black, steel, silver } from './geometry.js';
import { cooler, diesel, drive, plate } from './components.js';

const blue = 0x1763af,
  cream = 0xfff4cf,
  orange = 0xe77626;

function squareCab(root) {
  const g = group(root, -1, 0);
  const glass = new T.MeshStandardMaterial({
    color: 0x76b8cc,
    transparent: true,
    opacity: 0.48,
    side: T.DoubleSide,
  });
  box(g, blue, 0, 1.22, 0, 1.43, 0.53, 1.26, 0.045);
  box(g, glass, 0, 2.11, 0, 1.43, 1.4, 1.37, 0.02);
  box(g, black, 0, 2.85, 0, 1.6, 0.09, 1.56);
  box(g, cream, 0, 2.95, 0, 1.71, 0.16, 1.64, 0.065);
  box(g, cream, 0, 3.05, 0, 1.41, 0.07, 1.31, 0.032);
  box(g, black, -0.24, 1.76, 0, 0.57, 0.17, 0.51, 0.06);
  box(g, black, -0.5, 1.98, 0, 0.14, 0.57, 0.51, 0.036).rotation.z = 0.2;
  pipe(g, steel, 0.035, [0.52, 1.46, 0], [0.34, 1.97, 0]);
  mesh(g, new T.TorusGeometry(0.175, 0.02, 8, 32), black, 0.34, 1.97, 0).rotation.x = 1.12;
  for (const s of [-1, 1]) {
    for (const x of [-0.72, -0.39, 0.71]) box(g, black, x, 2.11, s * 0.69, 0.067, 1.49, 0.067);
    for (const y of [1.44, 1.98, 2.78]) box(g, black, 0, y, s * 0.69, 1.51, 0.058, 0.07);
    box(g, black, 0.73, 1.95, 0, 0.04, 0.07, 1.44);
    box(g, black, 0.73, 2.35, 0, 0.032, 0.74, 0.04).rotation.x = 0.41;
    box(g, silver, -0.28, 1.92, s * 0.74, 0.13, 0.034, 0.032);
    pipe(g, black, 0.02, [0.7, 2.7, s * 0.69], [0.91, 2.72, s * 0.95], [0.91, 2.53, s * 0.98]);
    box(g, black, 0.91, 2.52, s * 0.98, 0.082, 0.27, 0.145, 0.03);
    cyl(g, black, 0.76, 2.82, s * 0.56, 0.1, 0.11, 'x');
    cyl(g, cream, 0.821, 2.82, s * 0.56, 0.077, 0.022, 'x');
    box(g, blue, -0.17, 2.015, s * 0.93, 1.71, 0.092, 0.59, 0.032);
    box(g, blue, -1.075, 1.81, s * 0.93, 0.09, 0.46, 0.59).rotation.z = -0.32;
    box(g, orange, 0.57, 2.08, s * 1.1, 0.12, 0.082, 0.17);
    for (let j = 0; j < 3; j++) box(g, steel, 0.84, 0.49 + j * 0.28, s * (0.83 - j * 0.05), 0.32, 0.05, 0.24);
    for (const x of [0.7, 0.98]) box(g, black, x, 0.93, s * 0.76, 0.034, 0.89, 0.04);
    pipe(
      g,
      silver,
      0.022,
      [0.66, 1.26, s * 0.72],
      [0.82, 1.48, s * 0.76],
      [0.82, 1.94, s * 0.76],
      [0.7, 1.98, s * 0.71],
    );
  }
}

export default function mtz82() {
  const root = new T.Group();
  squareCab(root);
  box(root, black, 0, 0.79, 0, 4.06, 0.27, 0.65, 0.04);
  for (const s of [-1, 1]) {
    const rear = wheel(root, false, s, orange);
    rear.scale.set(0.95, 0.95, 0.86);
    rear.position.set(-1.18, 0.95, s * 0.91);
    const front = wheel(root, true, s, orange);
    front.scale.set(0.78, 0.78, 0.64);
    front.position.set(1.44, 0.538, s * 0.82);
    box(root, blue, 1.44, 1.165, s * 0.82, 0.87, 0.06, 0.38, 0.024);
    box(root, blue, 0.94, 1.07, s * 0.82, 0.28, 0.06, 0.38).rotation.z = 0.84;
    box(root, black, -1.99, 0.62, s * 0.29, 0.67, 0.085, 0.09).rotation.z = 0.37;
    box(root, steel, 0.94, 0.949, s * 0.33, 2.1, 0.06, 0.055);
  }
  cyl(root, black, 1.44, 0.536, 0, 0.115, 1.7, 'z');
  cyl(root, black, -1.18, 0.95, 0, 0.18, 1.88, 'z');
  for (let i = -3; i <= 3; i++) box(root, 0x35414b, 2.13, 0.69, i * 0.12, 0.38, 0.31, 0.099, 0.026);
  cyl(root, black, 0.18, 2, -0.62, 0.056, 1.92);
  cyl(root, 0x37434d, 0.18, 2.18, -0.62, 0.103, 0.94);
  pipe(root, black, 0.056, [0.18, 2.9, -0.62], [0.18, 3.03, -0.62], [0.07, 3.07, -0.62]);
  const hood = group(root, -0.18, 2.08, 0, 'hood');
  box(hood, blue, 1.09, -0.045, 0, 2.18, 0.115, 1.03, 0.05);
  for (const s of [-1, 1]) {
    box(hood, blue, 1.092, -0.365, s * 0.492, 2.18, 0.61, 0.054, 0.02);
    plate(hood, 'БЕЛАРУС  82.1', '#f3eacb', '#162c44', 0.84, -0.215, s * 0.522, 1.4, 0.17);
    for (let j = 0; j < 8; j++)
      box(hood, 0x112e44, 1.62 + j * 0.055, -0.345, s * 0.527, 0.023, 0.37, 0.015).rotation.z = -0.18;
    box(hood, black, 0.27, -0.5, s * 0.53, 0.055, 0.19, 0.026);
  }
  const grille = group(root, 2.08, 1.5, 0, 'grille');
  box(grille, cream, 0, 0, 0, 0.13, 1.08, 0.99, 0.05);
  box(grille, black, 0.072, 0, 0, 0.035, 0.84, 0.846, 0.018);
  for (let i = -7; i <= 7; i++) box(grille, steel, 0.098, 0, i * 0.053, 0.028, 0.798, 0.022);
  box(grille, blue, 0.125, 0.195, 0, 0.04, 0.14, 0.2);
  for (const s of [-1, 1]) {
    cyl(grille, black, 0.064, -0.23, s * 0.536, 0.137, 0.14, 'x');
    cyl(grille, cream, 0.14, -0.23, s * 0.536, 0.11, 0.022, 'x');
  }
  const engine = diesel(root, 0.51, 1.445, 1.04, 4);
  const radiator = cooler(root, 1.81, 1.45, 0.87);
  const belt = drive(root, 1.41, 1.44, 0, 0.444, 0.18);
  belt.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ');
  const filter = group(root, 0.3, 1.156, 0.496, 'filter');
  cyl(filter, orange, 0, 0, 0, 0.107, 0.33);
  for (const y of [-0.145, 0.145]) cyl(filter, black, 0, y, 0, 0.119, 0.043);
  batch(root);
  return {
    root,
    axles: [-1.18, 1.44],
    direction: [7, 4, 12],
    closed: [0, 1.27, 2.38, 3],
    expanded: [0.95, 1.63, 2.72, 4.16],
    moves: [
      [hood, 140, [], [0, 0, 0.93], 640],
      [grille, 0, [2.19, 0, -0.46]],
      [radiator, 535, [1.13, 0.36, -0.23]],
      [belt, 760, [1.18, 1.13, 1.18], [0, -0.94, 0]],
      [filter, 930, [0.32, 0.86, 1.24]],
    ],
    views: {
      tire: [2.1, 4, 2, 12, [1.44, 0.538, 0.82]],
      engine: [2, 3, 3, 12],
      belt: [2.7, 8, 2, 12],
      radiator: [2.4, 9, 3, -10],
    },
  };
}
