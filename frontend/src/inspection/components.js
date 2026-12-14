import * as T from 'three';
import { box, cyl, pipe, mesh, group, black, steel, silver } from './geometry.js';

const brass = 0xe79a27;

// Printed side plates are textures, so labels turn with the panels.
export function plate(parent, text, colour, ink, x, y, z, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, 768, 128);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = 'italic 900 92px Arial';
  ctx.fillText(text, 384, 98, 720);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const label = mesh(parent, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), x, y, z);
  if (z < 0) label.rotation.y = Math.PI;
}

export function diesel(root, x, y, length, count) {
  const g = group(root, x, y, 0, 'engine');
  box(g, 0x375464, 0, 0, 0, length, 0.54, 0.59, 0.052);
  box(g, steel, 0, 0.28, 0, length + 0.03, 0.105, 0.63, 0.028);
  box(g, black, 0, -0.28, 0, length * 0.84, 0.085, 0.52, 0.02);
  const spacing = length / count;
  for (let i = 0; i < count; i++) {
    const dx = (i - (count - 1) / 2) * spacing;
    box(g, 0x25333c, dx, 0.38, 0, spacing * 0.87, 0.1, 0.49, 0.032);
    pipe(g, silver, 0.032, [dx, 0.32, 0.25], [dx, 0.28, 0.42], [dx, 0.06, 0.36], [dx, 0.06, 0.31]);
    cyl(g, brass, dx, -0.1, 0.31, 0.031, 0.09, 'z', 6);
  }
  pipe(g, black, 0.058, [-length * 0.47, -0.2, 0.32], [0, -0.2, 0.35], [length * 0.47, -0.2, 0.32]);
  return g;
}

export function cooler(root, x, y, width) {
  const g = group(root, x, y, 0, 'radiator');
  box(g, black, 0, 0, 0, 0.15, 0.84, width, 0.035);
  for (const s of [-1, 1]) {
    box(g, steel, 0, s * 0.405, 0, 0.18, 0.085, width + 0.03, 0.023);
    for (let i = -12; i <= 12; i++) box(g, steel, s * 0.081, 0, (i * width) / 27, 0.021, 0.72, 0.016);
  }
  cyl(g, brass, 0, 0.458, 0.19, 0.065, 0.045);
  return g;
}

// A continuous belt runs along both straight spans and around the sheaves.
export function drive(root, x, y, z, span, radius) {
  const g = group(root, x, y, z, 'belt');
  for (const s of [-1, 1]) {
    const dx = (span * s) / 2;
    cyl(g, black, dx, 0, 0, radius, 0.17, 'z', 48);
    cyl(g, brass, dx, 0, 0.085, radius * 0.79, 0.04, 'z');
    cyl(g, steel, dx, 0, 0.119, radius * 0.42, 0.055, 'z', 6);
    cyl(g, silver, dx, 0, 0.15, radius * 0.19, 0.025, 'z');
    box(g, black, 0, s * (radius - 0.018), 0, span, 0.036, 0.17);
  }
  return g;
}
