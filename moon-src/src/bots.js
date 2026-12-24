// Two small robots. "Why" is yellow and asks. "How" is blue and works.
import { PI, V, place, THREE, rb, rod, ring } from './kit.js';
import { stick, cushion } from './land.js';
export function robot(w, name, c, o = {}) {
  const lo = o.lo ? 2 : 0,
    P = s => name + s,
    dk = '#20262f',
    part = (s, f) => w.part(P(s), f);
  part('Body', () => {
    rb(w, 'gloss', 0, 0.2, 0, 0.3, 0.26, 0.22, 0.075, { tint: c, rs: 5 - lo });
    rb(w, 'dark', 0, 0.285, 0.1115, 0.15, 0.1, 0.012, 0.02, { tint: '#8b97a8', rs: 3 });
    for (let i = 0; i < 3; i++)
      w.sph('soft', -0.045 + i * 0.045, 0.335, 0.121, 0.01, { tint: ['#ff7a4a', '#ffd06a', '#7fe0ff'][i], ws: 10, hs: 8 });
    rb(w, 'gloss', 0, 0.245, -0.135, 0.19, 0.17, 0.06, 0.02, { tint: '#e9edf2', rs: 3 });
    w.cyl('metal', 0, 0.455, 0, 0.045, 0.055, 0.045, { tint: '#aab4c0', seg: 20 });
    ring(w, 'metal', 0, 0.215, 0, 0.115, 0.012, { rx: PI / 2, tint: '#9aa5b2' });
  });
  part('Head', () => {
    rb(w, 'gloss', 0, 0.49, 0.005, 0.37, 0.27, 0.25, 0.085, { tint: c, rs: 6 - lo });
    rb(w, 'gloss', 0, 0.525, 0.118, 0.29, 0.195, 0.03, 0.055, { tint: '#0b0e14', rs: 5 - lo });
    for (const s of [-1, 1]) {
      rod(w, 'metal', 0, 0, 0, 0.048, 0.048, 0.025, { tint: '#aab4c0', seg: 22, open: false });
      w.at(s * 0.188, 0.62, 0.0, (s * PI) / 2, () => {
        rod(w, 'metal', 0, 0, 0, 0.052, 0.046, 0.026, { tint: '#aab4c0', seg: 22 });
        rod(w, 'gloss', 0, 0, 0.02, 0.03, 0.026, 0.018, { tint: dk, seg: 18 });
      });
    }
    w.cyl('metal', 0.07, 0.755, -0.03, 0.005, 0.007, 0.13, { tint: '#aab4c0', seg: 8 });
    w.sph('q', 0.07, 0.895, -0.03, 0.024, { tint: o.tip || '#ffd06a', ws: 16, hs: 12 });
    w.halo(0.07, 0.895, -0.03, 0.13, o.tip || '#ffc060', 0.5);
  });
  part('Eyes', () => {
    for (const s of [-1, 1]) w.sph('eye', s * 0.068, 0.632, 0.133, 0.03, { sy: 1.35, sz: 0.22, tint: o.eye || '#aef0ff', ws: 18, hs: 14 });
  });
  for (const s of [-1, 1]) {
    part(s < 0 ? 'ArmL' : 'ArmR', () => {
      w.sph('metal', s * 0.172, 0.405, 0, 0.036, { tint: '#aab4c0', ws: 16, hs: 12 });
      stick(w, 'dark', [s * 0.185, 0.4, 0], [s * 0.215, 0.27, 0.015], 0.017, { tint: '#8b97a8', seg: 12 });
      w.sph('gloss', s * 0.222, 0.245, 0.018, 0.036, { tint: c, ws: 16, hs: 12, sy: 1.15 });
    });
    part(s < 0 ? 'LegL' : 'LegR', () => {
      w.cyl('dark', s * 0.075, 0.07, 0, 0.03, 0.03, 0.15, { tint: '#8b97a8', seg: 14 });
      rb(w, 'gloss', s * 0.078, 0, 0.018, 0.105, 0.075, 0.155, 0.032, { tint: c, rs: 4 - lo });
    });
  }
}
