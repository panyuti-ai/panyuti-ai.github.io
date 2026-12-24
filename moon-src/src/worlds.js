// everything the light calculator can work on
import { house } from './house.js';
import { yard, shell, lampPost } from './yard.js';
import { field } from './field.js';
import { H, bank } from './plan.js';
import { V } from './kit.js';
import { helm, pod, pad } from './pods.js';
const E = V(0.115, 0.235, -1).normalize();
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
  return w;
}
