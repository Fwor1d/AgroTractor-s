import * as T from 'three';
import { group, box, cyl, pipe, batch, black, steel, silver } from './geometry.js';
import { plate } from './components.js';
import { chassis, cabin, harvesting, threshing } from './combine.js';

export default function don() {
  const root = new T.Group();
  const green = 0x19855e,
    cream = 0xf4e9c1;
  chassis(root, green, -2.479, 1.04);
  cabin(root, cream, false);
  const { header, feeder } = harvesting(root, green, 5.75, 5);
  const { drum, secondary, belt } = threshing(root, false);
  box(root, green, -1.413, 3.172, 0, 3.723, 0.277, 2.03, 0.032);
  box(root, green, -0.618, 3.636, 0, 1.984, 0.752, 2.216, 0.059);
  box(root, cream, -0.618, 4.028, 0, 2.09, 0.092, 2.272);
  box(root, black, -0.618, 4.08, 0, 1.91, 0.027, 1.98);
  box(root, green, -2.488, 3.462, 0, 1.27, 0.31, 1.978, 0.036);
  for (let i = 0; i < 5; i++) box(root, black, -2.95 + i * 0.221, 3.453, 1, 0.131, 0.143, 0.026);
  cyl(root, black, -2.71, 3.866, -0.55, 0.1, 0.69);
  pipe(root, black, 0.101, [-2.71, 4.12, -0.55], [-2.71, 4.25, -0.55], [-2.92, 4.27, -0.55]);
  pipe(root, green, 0.145, [-1.212, 2.44, -1.116], [-1.212, 3.533, -1.416], [-3.82, 3.75, -1.416]);
  cyl(root, black, -3.844, 3.606, -1.416, 0.163, 0.38);
  for (const x of [-3.06, -1.76]) {
    pipe(root, steel, 0.026, [x, 3.58, 0.74], [x, 3.961, 0.74], [x, 3.961, -0.76], [x, 3.58, -0.76]);
  }
  box(root, silver, -2.41, 3.949, 0.74, 1.34, 0.051, 0.044);
  const hood = group(root, -1.216, 2.527, 1.214, 'hood');
  box(hood, green, 0, 0, 0, 3.69, 1.041, 0.13, 0.05);
  box(hood, cream, 0.536, 0.123, 0.071, 2.529, 0.47, 0.028);
  plate(hood, 'ДОН-1500Б', '#f4e9c1', '#15583b', 0.553, 0.126, 0.089, 2.293, 0.39);
  for (let i = 0; i < 7; i++) box(hood, black, -1.645 + i * 0.124, 0.058, 0.077, 0.061, 0.671, 0.02);
  for (const x of [-1.64, 1.64]) box(hood, silver, x, -0.395, 0.083, 0.166, 0.054, 0.043);
  batch(root);
  return {
    root,
    sideBay: [secondary, drum, belt],
    axles: [-2.479, 1.04],
    direction: [6.4, 3.48, 12],
    closed: [0.2, 1.66, 3.55, 5.98],
    expanded: [0.99, 1.86, 4.1, 6.84],
    moves: [
      [hood, 0, [0, 2.12, 0.185], [], 670],
      [header, 208, [1.947, 0.156, -0.32], [], 635],
      [secondary, 492, [-0.285, 0.373, 1.54]],
      [drum, 627, [0.42, 0.52, 1.638]],
      [belt, 793, [0.29, 0.27, 2.25]],
      [feeder, 915, [1.006, 0.401, 0.127]],
    ],
    views: {
      header: [1.36, 11, 5, 9],
      feeder: [2.75, 1, 5, 12],
      drum: [3, 7, 3, 12],
      fan: [3, -6, 3, 12],
      belt: [3.25, 3, 2, 12],
    },
  };
}
