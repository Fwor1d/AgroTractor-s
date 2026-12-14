import * as T from 'three';
import { box, group, cyl, pipe, wheel, black, steel, silver } from './geometry.js';
import { drive } from './components.js';

const pi = Math.PI;
const yellow = 0xffba25;
export function chassis(root, color, rearX, frontX) {
  box(root, black, -0.78, 1.12, 0, 4.98, 0.53, 1.65, 0.09);
  for (const x of [rearX, frontX]) {
    const r = x === rearX ? 0.606 : 0.978;
    cyl(root, black, x, r, 0, 0.18, 2.53, 'z');
    for (const side of [-1, 1]) {
      const tire = wheel(root, false, side, color);
      tire.scale.set(r, r, r * 1.26);
      tire.position.set(x, r, side * 1.165);
    }
  }
  // The service bay remains hollow behind its removable cover.
  box(root, color, -0.85, 1.64, 0, 4.95, 0.54, 2.05, 0.09);
  box(root, 0x32414a, -1.22, 2.455, -0.2, 3.65, 1.07, 1.22);
  box(root, black, -1.22, 2.47, 0.46, 3.65, 1.08, 0.105);
  for (let i = 0; i < 9; i++) box(root, steel, -2.9 + i * 0.42, 2.45, 0.53, 0.038, 0.95, 0.038);
  box(root, color, -1.21, 1.969, 0.83, 3.65, 0.105, 0.56, 0.023);
  box(root, color, -1.21, 3.02, 0.83, 3.65, 0.075, 0.56);
  box(root, black, -1.21, 2.479, -0.927, 3.63, 1.06, 0.27);
  for (let j = 0; j < 5; j++) box(root, steel, -3.17, 2.2 + j * 0.129, 0, 0.09, 0.03, 1.81);
  // Rear access ladder and front operator platform.
  for (const x of [-3.48, -3.12]) box(root, steel, x, 1.977, 0.85, 0.045, 2, 0.045);
  for (let i = 0; i < 8; i++) box(root, silver, -3.3, 1.1 + i * 0.25, 0.85, 0.39, 0.035, 0.04);
  box(root, black, 1.5, 2.139, 0, 2.14, 0.13, 2.233, 0.035);
  for (let i = 0; i < 6; i++)
    box(root, steel, 2.22, 0.38 + i * 0.31, 1.38 - i * 0.052, 0.466, 0.06, 0.37, 0.02);
  for (const x of [2, 2.44]) {
    pipe(
      root,
      black,
      0.034,
      [x, 0.31, 1.55],
      [x, 1.89, 1.27],
      [x, 2.23, 1.19],
      [x, 2.76, 1.19],
      [x, 2.81, 0.94],
    );
  }
  for (const side of [-1, 1]) {
    pipe(
      root,
      silver,
      0.027,
      [0.63, 2.2, side * 1.065],
      [0.63, 2.79, side * 1.065],
      [1.88, 2.79, side * 1.065],
      [1.88, 2.2, side * 1.065],
    );
    box(root, steel, 1.26, 2.47, side * 1.065, 1.24, 0.04, 0.04);
    box(root, 0xc32e1c, -3.28, 1.47, side * 0.82, 0.13, 0.15, 0.29, 0.025);
  }
}

export function cabin(root, color, modern) {
  const cab = group(root, 1.49, 2.22, 0);
  const glass = new T.MeshStandardMaterial({
    color: modern ? 0x31728c : 0x78b4bd,
    transparent: true,
    opacity: 0.69,
    roughness: 0.18,
    side: T.DoubleSide,
  });
  const depth = modern ? 1.89 : 1.68;
  const rake = modern ? 0.188 : 0.045;
  box(cab, color, 0, 0.1, 0, 1.5, 0.21, depth, 0.05);
  box(cab, glass, 0, 0.83, 0, 1.31, 1.37, depth - 0.06, modern ? 0.12 : 0.022);
  box(cab, black, -0.27, 0.4, 0, 0.5, 0.22, 0.51, 0.055);
  box(cab, black, -0.5, 0.67, 0, 0.14, 0.58, 0.51, 0.05);
  pipe(cab, black, 0.046, [0.5, 0.17, 0], [0.195, 0.64, 0]);
  cyl(cab, black, 0.216, 0.635, 0, 0.194, 0.048);
  box(cab, black, 0, 1.54, 0, 1.65, 0.13, depth + 0.16, 0.03);
  box(cab, color, 0.06, 1.63, 0, 1.83, 0.14, depth + 0.23, modern ? 0.068 : 0.012);
  for (const s of [-1, 1]) {
    const z = (depth / 2) * s;
    for (const x of [-0.652, 0.662])
      box(cab, black, x, 0.83, z, 0.091, 1.46, 0.081).rotation.z = x > 0 ? -rake : 0;
    box(cab, black, -0.28, 0.83, z, 0.05, 1.42, 0.054);
    box(cab, black, 0.758, 0.8, s * 0.29, 0.037, 1.066, 0.029).rotation.x = s * 0.48;
    pipe(cab, black, 0.023, [0.475, 1.5, z], [0.815, 1.57, z * 1.47], [0.82, 1.31, z * 1.48]);
    box(cab, black, 0.82, 1.2, z * 1.47, 0.13, 0.39, 0.21, 0.032);
    for (let j = 0; j < 3; j++) cyl(cab, 0xfff1c4, 0.851, 1.52, s * (0.31 + 0.225 * j), 0.079, 0.072, 'x');
  }
  cyl(cab, black, -0.36, 1.755, 0.59, 0.116, 0.11);
  cyl(cab, yellow, -0.36, 1.865, 0.59, 0.091, 0.144);
}

export function harvesting(root, color, width, spokes) {
  const header = group(root, 3.64, 0.67, 0, 'header');
  box(header, color, -0.721, 0.09, 0, 0.143, 1.01, width, 0.045);
  box(header, color, -0.09, -0.463, 0, 1.48, 0.134, width, 0.034);
  cyl(header, black, -0.36, -0.15, 0, 0.183, width, 'z');
  for (let i = -16; i <= 16; i++) cyl(header, steel, -0.36, -0.15, (i * width) / 34, 0.252, 0.045, 'z', 16);
  box(header, black, 0.71, -0.445, 0, 0.25, 0.085, width);
  for (let i = 0; i < 46; i++)
    box(header, silver, 0.835, -0.453, ((i - 22.5) * width) / 46, 0.264, 0.039, 0.067).rotation.y = 0.255;
  const reel = group(header, 0.34, 0.418, 0);
  cyl(reel, black, 0, 0, 0, 0.088, width + 0.26, 'z');
  for (let i = 0; i < spokes; i++) {
    const a = (2 * pi * i) / spokes;
    const x = Math.cos(a) * 0.57,
      y = Math.sin(a) * 0.57;
    box(reel, black, x, y, 0, 0.063, 0.058, width + 0.15);
    for (let j = -2; j <= 2; j++)
      box(reel, black, x / 2, y / 2, j * width * 0.25, 0.592, 0.051, 0.051).rotation.z = a;
    for (let j = -13; j <= 13; j++) box(reel, steel, x, y - 0.089, (j * width) / 28, 0.017, 0.18, 0.015);
  }
  for (const s of [-1, 1]) {
    const z = s * (width / 2 + 0.088);
    box(header, color, -0.15, -0.215, z, 1.433, 0.474, 0.162, 0.05);
    box(header, color, 0.649, -0.3, z, 0.68, 0.21, 0.116, 0.039).rotation.z = -0.3;
    box(header, black, -0.23, 0.36, z, 1.19, 0.125, 0.081).rotation.z = 0.12;
    cyl(header, color, 0.345, 0.418, z, 0.161, 0.144, 'z');
    cyl(header, yellow, 0.345, 0.418, z * 1.023, 0.086, 0.107, 'z');
  }
  const feeder = group(root, 2.21, 1.096, 0, 'feeder');
  box(feeder, color, 0, 0, 0, 1.035, 0.518, 1.28, 0.033).rotation.z = -0.32;
  for (let i = -3; i <= 3; i++)
    box(feeder, steel, i * 0.142, 0.287 - i * 0.046, 0, 0.053, 0.06, 1.22).rotation.z = -0.32;
  for (const s of [-1, 1]) {
    box(feeder, black, 0, 0, 0.647 * s, 1.035, 0.255, 0.031).rotation.z = -0.32;
    for (const k of [-1, 1]) cyl(feeder, yellow, 0.425 * k, -0.14 * k, 0.674 * s, 0.108, 0.055, 'z');
  }
  return { header, feeder };
}

function rotor(root, id, x, r, blades, color) {
  const g = group(root, x, 2.5, 0.809, id);
  cyl(g, steel, 0, 0, 0, r * 0.61, 0.44, 'z');
  for (let i = 0; i < blades; i++) {
    const a = (2 * pi * i) / blades;
    box(g, color, Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, 0, 0.36 * r, 0.055, 0.42).rotation.z =
      a + 0.26;
  }
  for (const s of [-1, 1]) {
    cyl(g, black, 0, 0, s * 0.226, r, 0.041, 'z', 40);
    cyl(g, color, 0, 0, s * 0.253, r * 0.87, 0.022, 'z');
    for (let j = 0; j < 6; j++) {
      const a = (j * pi) / 3;
      cyl(g, black, Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, s * 0.27, r * 0.159, 0.024, 'z');
    }
    cyl(g, silver, 0, 0, s * 0.281, r * 0.25, 0.045, 'z', 6);
  }
  return g;
}
export function threshing(root, modern) {
  const drum = rotor(root, 'drum', -0.161, 0.43, 10, yellow);
  const secondary = rotor(
    root,
    modern ? 'rotor' : 'fan',
    -2.51,
    0.401,
    modern ? 5 : 14,
    modern ? 0xd44122 : 0x2d9983,
  );
  const belt = drive(root, -1.365, 2.5, 0.861, 0.735, 0.263);
  return { drum, secondary, belt };
}
