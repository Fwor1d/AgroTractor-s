import * as T from 'three';
import { group, box, cyl, pipe, batch, black, steel } from './geometry.js';
import { plate } from './components.js';
import { chassis, cabin, harvesting, threshing } from './combine.js';

export default function acros() {
  const root = new T.Group();
  const red = 0xca2825,
    white = 0xf4f2e8;
  chassis(root, red, -2.24, 0.921);
  cabin(root, red, true);
  const { header, feeder } = harvesting(root, red, 6.684, 6);
  const { drum, secondary, belt } = threshing(root, true);
  box(root, white, -1.396, 3.31, 0, 3.976, 0.612, 2.128, 0.121);
  box(root, red, -3.169, 2.44, 0, 0.574, 1.656, 2.048, 0.124).rotation.z = -0.132;
  for (const s of [-1, 1]) {
    box(root, black, -2.637, 3.312, s * 1.07, 1.048, 0.312, 0.027, 0.013);
    for (let i = 0; i < 9; i++)
      box(root, steel, -3.083 + i * 0.11, 3.312, s * 1.092, 0.031, 0.3, 0.019).rotation.z = -0.23;
    box(root, red, -0.738, 3.863, s * 0.62, 2.155, 0.76, 1.16, 0.044).rotation.x = s * 0.306;
    box(root, black, -0.738, 4.184, s * 1.309, 2.264, 0.103, 0.127);
  }
  box(root, black, -0.738, 4.129, 0, 2.16, 0.134, 2.5);
  cyl(root, steel, -2.42, 3.856, -0.685, 0.13, 0.71);
  pipe(root, black, 0.102, [-2.42, 4.12, -0.685], [-2.42, 4.32, -0.685], [-2.583, 4.38, -0.685]);
  pipe(root, red, 0.159, [-1.25, 2.51, -1.096], [-1.256, 3.392, -1.59], [-3.707, 3.49, -1.59]);
  box(root, black, -3.83, 3.379, -1.59, 0.399, 0.41, 0.411, 0.088).rotation.z = 0.27;
  const hood = group(root, -1.211, 2.536, 1.226, 'hood');
  box(hood, white, 0, 0, 0, 3.682, 1.064, 0.145, 0.07);
  box(hood, red, 0, -0.298, 0.079, 3.61, 0.356, 0.043);
  plate(hood, 'ACROS  585', '#f4f2e8', '#af1d16', -0.294, 0.158, 0.085, 2.386, 0.42);
  for (let i = 0; i < 5; i++)
    box(hood, black, 1.102 + i * 0.123, 0.137, 0.086, 0.067, 0.438, 0.021).rotation.z = -0.275;
  for (const x of [-1.6, 1.6]) box(hood, black, x, -0.28, 0.11, 0.23, 0.086, 0.043, 0.02);
  batch(root);
  return {
    root,
    sideBay: [secondary, drum, belt],
    axles: [-2.24, 0.921],
    direction: [5.4, 3.23, 12],
    closed: [0.18, 1.748, 3.64, 6.14],
    expanded: [0.82, 1.89, 4.28, 6.93],
    moves: [
      [hood, 0, [-0.16, 2.251, 1.23], [0.14, 0, 0], 690],
      [header, 135, [1.826, 0.17, -0.42], [], 700],
      [drum, 512, [0.38, 0.352, 1.75]],
      [secondary, 631, [-0.53, 0.156, 1.723]],
      [feeder, 774, [0.93, 0.313, 0.245]],
      [belt, 895, [0, 0.56, 2.216], [0, 0, 0.36]],
    ],
    views: {
      header: [1.31, 12, 4, 9],
      feeder: [2.9, 1, 4, 12],
      drum: [3.25, 8, 3, 12],
      rotor: [3, -5, 3, 12],
      belt: [3.25, 3, 3, 12],
    },
  };
}
