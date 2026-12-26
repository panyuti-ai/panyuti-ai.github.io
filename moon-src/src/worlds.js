// everything the light calculator can work on
import { house } from './house.js';
import { yard, shell, lampPost } from './yard.js';
import { field } from './field.js';
import { AIR, H, bank } from './plan.js';
import { V } from './kit.js';
import { helm, pod, pad } from './pods.js';
export { fill as unpack } from './things.js';
const E = V(0.115, 0.235, -1).normalize();
// points on a grid, each asks six times: from the left, right, below, above, front and back
function air() {
  const pos = [],
    nor = [],
    at = ([a, b, n], i) => a + ((b - a) * i) / (n - 1);
  for (let y = 0; y < AIR.y[2]; y++)
    for (let z = 0; z < AIR.z[2]; z++)
      for (let x = 0; x < AIR.x[2]; x++)
        for (let side = 0; side < 6; side++) {
          pos.push(at(AIR.x, x), at(AIR.y, y), at(AIR.z, z));
          nor.push(...[0, 1, 2].map(i => (i === side >> 1 ? (side & 1 ? -1 : 1) : 0)));
        }
  return { pos, nor };
}
export function bakeable(name) {
  if (name === 'yard') return yard();
  if (name === 'field') return field();
  if (name === 'lamp') return lampPost();
  if (name === 'helm') return helm();
  if (name === 'pod') return pod();
  if (name === 'pad') return pad();
  const w = house();
  w.points = [...w.batch.values()].reduce((s, b) => s + b.n, 0);
  // daylight through the windows: ground below, dark sky with a bright Earth above
  w.sky2 = d => {
    const k = d[0] * E.x + d[1] * E.y + d[2] * E.z,
      e = k > Math.cos(0.2) ? 2.6 : 0,
      v = d[1] < 0.04 ? 0.62 : d[1] < 0.14 ? 0.34 : 0.03 + e;
    return [v, v, v];
  };
  w.def('block', { albedo: [0.3, 0.3, 0.3], kind: 'glass', cast: true });
  shell(w, 'block');
  if (name === 'air') w.air = air();
  return w;
}
