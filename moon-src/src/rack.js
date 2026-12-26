// A very small data centre: a real one, only shorter. Every machine is made of the parts such a machine has.
import { PI, THREE, place, rng, rb, pic } from './kit.js';
const W = 0.4, // between the posts
  U = 0.0445, // one unit, as in every data centre in the world
  F = 0.2, // where the fronts are
  UP = (cols, i) => cols[i % cols.length];
export const RACK = { w: 0.46, h: 0.6, d: 0.42 };
// how a honeycomb of steel looks from the front: dark holes, bright edges
export const meshMap = canvas => () =>
  canvas(128, 222, (g, a, b) => {
    g.fillStyle = '#8d949e';
    g.fillRect(0, 0, a, b);
    const s = a / 4;
    for (let j = -1; j < 9; j++)
      for (let i = -1; i < 6; i++) {
        const x = (i + (j % 2 ? 0.5 : 0)) * s,
          y = (j * b) / 8;
        const hex = (r, c, dy = 0) => {
          g.fillStyle = c;
          g.beginPath();
          for (let k = 0; k < 6; k++) g.lineTo(x + Math.sin((k * PI) / 3) * r, y + dy + Math.cos((k * PI) / 3) * r);
          g.fill();
        };
        hex(s * 0.5, '#c9ced6', 1.6);
        hex(s * 0.47, '#05070a');
        hex(s * 0.36, '#0b0e13', 3);
      }
  });
const led = (w, x, y, z, c, how = 0, r = 0.0022) => {
  const k = w.r(),
    m = [0, 0.5, 1][how];
  w.put('led', new THREE.CircleGeometry(r, 8), place(x, y, z), { tint: c, uv: [k, m, k, m] });
};
// a plate with enough points on it for the light to run over it softly
const face = (w, m, x, y, z, a, b, o = {}) =>
  w.card(m, x, y, z, a, b, { nu: Math.max(1, Math.round(a / 0.04)), nv: Math.max(1, Math.round(b / 0.03)), ...o });
const vent = (w, x, y, z, a, b, o = {}) => {
  const s = 0.026;
  face(w, 'vent', x, y, z, a, b, { uv: [0, 0, a / s, b / (s * 1.73)], ...o });
};
const screw = (w, x, y, z) =>
  w.put('metal', new THREE.CylinderGeometry(0.0034, 0.0038, 0.0022, 8), place(x, y, z, PI / 2), { tint: '#c9d0d8' });
const GREEN = '#59ff9c',
  AMBER = '#ffb23e',
  BLUE = '#58b4ff';
// the ears and the body of one machine. y: its lower edge, n: units
const body = (w, y, n, c, o = {}) => {
  const h = n * U - 0.0025;
  rb(w, 'metal', 0, y, F - 0.17, W - 0.012, h, 0.33, 0.003, { tint: o.in || '#3c434d', rs: 1 });
  rb(w, 'metal', 0, y, F - 0.004, W + 0.022, h, 0.006, 0.0015, { tint: c, rs: 1 });
  for (const s of [-1, 1]) {
    screw(w, s * 0.2025, y + 0.009, F + 0.0005);
    if (n > 1) screw(w, s * 0.2025, y + h - 0.009, F + 0.0005);
  }
  return h;
};
const ports = (w, y, h, kind) => {
  const uv = pic(w, 1100, 100, (g, a, b) => {
    g.fillStyle = kind ? '#20252d' : '#2c323b';
    g.fillRect(0, 0, a, b);
    const n = 24,
      q = (kind ? a * 0.86 : a) / (n + 1.5);
    for (let i = 0; i < n; i++) {
      const x = q * (1.25 + i) - q / 2 + (i % 6 === 0 ? 0 : 0),
        s = q * 0.74;
      g.fillStyle = '#9aa3ae';
      g.fillRect(x - 2, b * 0.3 - 2, s + 4, b * 0.46 + 4);
      const k = g.createLinearGradient(0, b * 0.3, 0, b * 0.76);
      k.addColorStop(0, '#020304');
      k.addColorStop(1, '#15191f');
      g.fillStyle = k;
      g.fillRect(x, b * 0.3, s, b * 0.46);
      g.fillStyle = '#2c323b';
      g.fillRect(x, b * 0.3, s * 0.22, b * 0.1);
      g.fillRect(x + s * 0.78, b * 0.3, s * 0.22, b * 0.1);
      // eight small golden springs
      g.fillStyle = '#b98f3e';
      for (let e = 0; e < 8; e++) g.fillRect(x + s * (0.14 + e * 0.092), b * 0.58, 1.6, b * 0.15);
    }
    if (kind)
      for (let i = 0; i < 4; i++) {
        const x = a * (0.873 + (i % 2) * 0.062),
          y = b * (0.2 + (i >> 1) * 0.36);
        g.fillStyle = '#aab3be';
        g.fillRect(x, y, a * 0.054, b * 0.28);
        g.fillStyle = '#05070a';
        g.fillRect(x + 3, y + 3, a * 0.054 - 6, b * 0.28 - 6);
      }
  });
  face(w, 'print', 0, y + h / 2, F + 0.0002, W - 0.022, h - 0.006, { uv, nu: 14, nv: 2 });
};
const portX = (i, kind) => {
  const L = W - 0.022,
    q = ((kind ? 0.86 : 1) * L) / 25.5;
  return -L / 2 + q * (1.25 + i) - q / 2 + q * 0.37;
};
// a drive you can pull out: frame, honeycomb, a lever, two lights
const drive = (w, x, y, a, b, on) => {
  const z = F + 0.003;
  rb(w, 'metal', x, y, z, a - 0.002, b - 0.002, 0.007, 0.0014, { tint: '#878f9a', rs: 1 });
  vent(w, x + a * 0.06, y + b / 2 - 0.001, z + 0.0037, a * 0.68, b * 0.66);
  rb(w, 'metal', x - a * 0.385, y + b * 0.12, z + 0.0035, a * 0.1, b * 0.72, 0.0045, 0.001, { tint: '#b9c1cb', rs: 1 });
  rb(w, 'gloss', x - a * 0.385, y + b * 0.18, z + 0.0065, a * 0.075, b * 0.2, 0.002, 0.0006, { tint: '#2f87c9', rs: 1 });
  led(w, x + a * 0.44, y + b * 0.72, z + 0.0039, GREEN, 0, 0.0014);
  if (on) led(w, x + a * 0.44, y + b * 0.42, z + 0.0039, BLUE, 1, 0.0016);
};
const cable = (w, a, b, out, c) => {
  const [x0, y0] = a,
    [x1, y1] = b,
    z = F + 0.004;
  for (const [x, y] of [a, b]) rb(w, 'gloss', x, y - 0.0045, z + 0.005, 0.0095, 0.009, 0.015, 0.0012, { tint: c, rs: 1 });
  w.tube(
    'gloss',
    [
      [x0, y0, z + 0.01],
      [x0, y0 - 0.002, z + 0.022],
      [x0 + (x1 - x0) * 0.25, y0 + (y1 - y0) * 0.25 - 0.004, z + out],
      [x0 + (x1 - x0) * 0.75, y0 + (y1 - y0) * 0.75 - 0.004, z + out],
      [x1, y1 - 0.002, z + 0.022],
      [x1, y1, z + 0.01],
    ],
    0.0023,
    { tint: c, seg: 14, rs: 6, cast: false },
  );
};
export function rack(w) {
  const { w: X, h: H, d: D } = RACK,
    x = X / 2,
    r = rng(31);
  // four wheels, a floor, a roof, two sides you can look at
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      w.put('dark', new THREE.CylinderGeometry(0.016, 0.016, 0.013, 16), place(a * (x - 0.035), 0.016, b * (D / 2 - 0.04), 0, 0, PI / 2), {
        tint: '#4a525e',
      });
      rb(w, 'metal', a * (x - 0.035), 0.024, b * (D / 2 - 0.04), 0.03, 0.014, 0.034, 0.003, { tint: '#8b97a8', rs: 1 });
    }
  rb(w, 'metal', 0, 0.036, 0, X, 0.018, D, 0.004, { tint: '#454c57', rs: 1 });
  slabTop(w, H, X, D);
  for (const s of [-1, 1]) {
    rb(w, 'metal', s * (x - 0.004), 0.054, 0, 0.007, H - 0.074, D - 0.004, 0.002, { tint: '#59616c', rs: 1 });
    // the holes in the side, so that the machines can breathe
    for (let i = 0; i < 2; i++) w.at(s * x, 0.19 + i * 0.235, 0, (s * PI) / 2, () => vent(w, 0, 0, 0.0004, D - 0.1, 0.17));
    // the rails with their square holes
    rb(w, 'metal', s * 0.2185, 0.054, F - 0.012, 0.018, H - 0.074, 0.012, 0.0015, { tint: '#aeb7c2', rs: 1 });
  }
  w.box('dark', 0, 0.056, -D / 2 + 0.012, X - 0.02, H - 0.08, 0.006, { seg: 0.2, tint: '#454c57' });
  let y = 0.0585;
  const at = n => {
    const v = y;
    y += n * U;
    return v;
  };
  // from below: the battery
  {
    const b = at(2),
      h = body(w, b, 2, '#4a525d');
    vent(w, 0.075, b + h / 2, F + 0.0003, 0.2, h * 0.74);
    rb(w, 'gloss', -0.105, b + 0.02, F + 0.001, 0.095, 0.05, 0.005, 0.003, { tint: '#0b0f15', rs: 1 });
    w.card('scr', -0.105, b + 0.045, F + 0.0039, 0.083, 0.038, {
      uv: pic(w, 220, 100, (g, a, c) => {
        g.fillStyle = '#06131f';
        g.fillRect(0, 0, a, c);
        g.strokeStyle = '#69c8ff';
        g.lineWidth = 4;
        g.strokeRect(14, 22, 66, 34);
        g.fillStyle = '#69c8ff';
        g.fillRect(81, 32, 6, 14);
        for (let i = 0; i < 4; i++) g.fillRect(20 + i * 14.5, 28, 11, 22);
        g.lineWidth = 3;
        g.beginPath();
        for (let i = 0; i <= 50; i++) g.lineTo(104 + i * 2, 40 - Math.sin(i / 4) * 16);
        g.stroke();
        for (let i = 0; i < 16; i++) {
          g.globalAlpha = i < 9 ? 1 : 0.25;
          g.fillRect(14 + i * 12.2, 74, 9, 12);
        }
      }),
    });
    w.put('chrome', new THREE.TorusGeometry(0.0085, 0.0014, 8, 24), place(-0.172, b + 0.045, F + 0.002), { tint: '#cfd6de' });
    w.put('gloss', new THREE.CylinderGeometry(0.0078, 0.0078, 0.003, 20), place(-0.172, b + 0.045, F + 0.002, PI / 2), { tint: '#171b21' });
    led(w, -0.172, b + 0.045, F + 0.0039, GREEN, 2, 0.003);
  }
  // the big one for keeping things: twelve drives
  {
    const b = at(2),
      h = body(w, b, 2, '#79818c');
    for (let i = 0; i < 12; i++)
      drive(w, -0.1385 + (i % 4) * 0.0923, b + 0.0035 + (((i / 4) | 0) * (h - 0.005)) / 3, 0.091, 0.0268, r() < 0.75);
  }
  // two that do the work
  for (let k = 0; k < 2; k++) {
    const b = at(1),
      h = body(w, b, 1, UP(['#8b939e', '#8b939e'], k));
    for (let i = 0; i < 4; i++) drive(w, -0.158 + i * 0.047, b + 0.006, 0.046, 0.031, r() < 0.8);
    vent(w, 0.077, b + h / 2, F + 0.0003, 0.122, h * 0.76);
    rb(w, 'gloss', 0.1665, b + 0.006, F + 0.001, 0.034, 0.03, 0.004, 0.0015, { tint: '#14181f', rs: 1 });
    led(w, 0.156, b + 0.028, F + 0.0032, GREEN, 0);
    led(w, 0.1665, b + 0.028, F + 0.0032, k ? AMBER : GREEN, 1);
    led(w, 0.177, b + 0.028, F + 0.0032, BLUE, 1);
    w.put('chrome', new THREE.TorusGeometry(0.0042, 0.0009, 6, 18), place(0.1665, b + 0.0145, F + 0.0034), { tint: '#cfd6de' });
  }
  // the strong one: two units of honeycomb between two handles
  {
    const b = at(2),
      h = body(w, b, 2, '#a2aab5');
    rb(w, 'metal', 0, b + 0.006, F + 0.002, W - 0.05, h - 0.012, 0.008, 0.003, { tint: '#6d7580', rs: 1 });
    vent(w, 0, b + h / 2, F + 0.0063, W - 0.066, h - 0.024);
    for (const s of [-1, 1])
      w.tube(
        'chrome',
        [
          [s * 0.189, b + 0.013, F],
          [s * 0.189, b + 0.015, F + 0.022],
          [s * 0.189, b + 0.03, F + 0.026],
          [s * 0.189, b + h - 0.03, F + 0.026],
          [s * 0.189, b + h - 0.015, F + 0.022],
          [s * 0.189, b + h - 0.013, F],
        ],
        0.0042,
        { tint: '#c9d0d8', seg: 22, rs: 8 },
      );
    // a line of light across it: it is thinking
    rb(w, 'dark', 0, b + h / 2 - 0.004, F + 0.0062, W - 0.12, 0.008, 0.004, 0.002, { tint: '#20252d', rs: 1 });
    for (let i = 0; i < 15; i++) led(w, -0.119 + i * 0.017, b + h / 2, F + 0.0084, BLUE, i % 5 === 2 ? 0 : 1, 0.0019);
  }
  // the switch, and above it the field where all cables of the house arrive
  const sw = at(1),
    a = body(w, sw, 1, '#4a525d');
  ports(w, sw, a, 1);
  for (let i = 0; i < 24; i++)
    if (r() < 0.8) led(w, portX(i, 1) + 0.002, sw + a - 0.0075, F + 0.0006, r() < 0.8 ? GREEN : AMBER, 1, 0.0014);
  const gap = at(0.55);
  rb(w, 'dark', 0, gap + 0.002, F - 0.008, W + 0.02, U * 0.55 - 0.005, 0.008, 0.001, { tint: '#262c35', rs: 1 });
  const pp = at(1),
    c = body(w, pp, 1, '#565e6a');
  ports(w, pp, c, 0);
  const cols = ['#2f7fd0', '#2f7fd0', '#e8b23a', '#e6eaf0', '#2f7fd0', '#e2622c'];
  for (const i of [0, 1, 3, 4, 6, 7, 9, 10, 13, 15, 16, 19, 21])
    cable(w, [portX(i, 0), pp + c * 0.44], [portX(i, 1), sw + a * 0.44], 0.03 + r() * 0.014, UP(cols, (r() * 6) | 0));
  // a thin lamp under the roof, as somebody puts it there who works here at night
  w.box('lit', 0, H - 0.0235, F + 0.042, W - 0.03, 0.0035, 0.008, { seg: 0.05, tint: '#e8f2ff' });
  w.panel(0, H - 0.033, F + 0.05, W - 0.04, 0.03, '#e6f0ff', 22, { rx: 1.85 });
}
const slabTop = (w, H, X, D) => {
  rb(w, 'metal', 0, H - 0.02, 0.018, X, 0.02, D + 0.062, 0.005, { tint: '#59616c', rs: 2 });
  for (const s of [-1, 1])
    w.at(s * 0.1, H + 0.0004, -0.03, 0, () =>
      w.quad('vent', [-0.075, 0, 0.09], [0.075, 0, 0.09], [0.075, 0, -0.09], [-0.075, 0, -0.09], { nu: 4, nv: 4, uv: [0, 0, 6, 4] }),
    );
};
