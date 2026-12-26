// The wheel outside, the small house it looks after (one shape, used again for every place), and the places where the houses land.
import { PI, place, THREE, rb, rod, ring, pic } from './kit.js';
import { base, flat, stick, lantern, books } from './land.js';
import { skins } from './skins.js';
import { thingDefs } from './things.js';
import { grid } from './house.js';
import { sign } from './yard.js';
export const SPOKES = 7,
  TILT = 0.5,
  HUB = [0, 0.985, 0.1];
const small = atlas => {
  const w = skins(base(9, atlas));
  thingDefs(w);
  w.bake = { gather: 200, bounces: 2 };
  w.pivot = {};
  w.sky2 = d => (d[1] > 0 ? [1, 1, 1] : [0, 0, 0]);
  w.def('soil', { albedo: [0.24, 0.24, 0.25], ghost: 1 });
  flat(w, 'soil', -4, 4, 0, -4, 4, { nu: 24, nv: 24 });
  return w;
};
// ---- the small house: the same soft square, the same round window as the big one. its window looks to +z
const A = 0.43,
  B = 0.335,
  Y = 0.515,
  F = -0.44,
  E = 0.36,
  sg = (v, k) => Math.sign(v) * Math.abs(v) ** k,
  cut = (u, g = 0) => {
    const a = PI * (1.5 - 2 * u);
    return [(A + g) * sg(Math.cos(a), 0.6), Y + (B + g) * sg(Math.sin(a), 0.6)];
  };
export const PODH = Y + B,
  INSIDE = ['inn', 'paint', 'mini', 'case', 'poster'];
export function pod() {
  const w = small(512),
    W1 = [1, 1, 1];
  w.def('tip', { kind: 'glow', strength: 6 });
  w.def('band', { albedo: W1, rough: 0.28, f0: 0.05 });
  w.def('inn', { albedo: W1, rough: 0.7, gloss: 0.3 });
  w.def('case', { albedo: W1, rough: 0.45, gloss: 0.6 });
  w.def('mini', { kind: 'glow', strength: 1.7 });
  w.def('poster', { albedo: [0.5, 0.5, 0.5], map: 'atlas', rough: 0.8, gloss: 0.3 });
  w.def('cell', { albedo: [0.5, 0.5, 0.5], map: 'atlas', rough: 0.16, f0: 0.1, gloss: 1.1 });
  const c = '#f2efe8',
    R = 0.24,
    N = 48;
  w.at(0, 0, 0, PI, () => {
    grid(w, 'gloss', N, 5, (u, v) => [...cut(u), F + (E - F) * v], { out: 1, tint: c });
    grid(
      w,
      'gloss',
      N,
      6,
      (u, v) => {
        const a = PI * (1.5 - 2 * u),
          q = cut(u),
          k = v ** 0.8;
        return [Math.cos(a) * R * (1 - k) + q[0] * k, (Y + Math.sin(a) * R) * (1 - k) + q[1] * k, F - 0.055 * Math.cos((v * PI) / 2)];
      },
      { out: 1, tint: c },
    );
    grid(
      w,
      'gloss',
      N,
      6,
      (u, v) => {
        const q = cut(u),
          k = Math.sin((v * PI) / 2);
        return [q[0] * k, Y + (q[1] - Y) * k, E + 0.16 * Math.cos((v * PI) / 2)];
      },
      { tint: c },
    );
    // the room behind the window: a real one, with a lamp, a plant and a shelf
    const g = -0.045,
      D = 0.285,
      fl = 0.262;
    grid(
      w,
      'inn',
      40,
      5,
      (u, v) => {
        const q = cut(u, g),
          k = Math.min(1, v * 5),
          a = PI * (1.5 - 2 * u);
        return [
          Math.cos(a) * (R + 0.012) * (1 - k) + q[0] * k,
          (Y + Math.sin(a) * (R + 0.012)) * (1 - k) + q[1] * k,
          F - 0.02 + ((D - F + 0.02) * Math.max(0, v - 0.16)) / 0.84,
        ];
      },
      { tint: '#efe9de' },
    );
    grid(
      w,
      'inn',
      40,
      5,
      (u, v) => {
        const q = cut(u, g);
        return [q[0] * v, Y + (q[1] - Y) * v, D];
      },
      { out: 1, tint: '#d9c7ab' },
    );
    flat(w, 'inn', -0.33, 0.33, fl, F + 0.02, D, { nu: 9, nv: 9, tint: '#8d7358' });
    w.put('inn', new THREE.CircleGeometry(0.17, 26), place(0.03, fl + 0.003, -0.2, -PI / 2, 0, 0, 1.25, 0.72, 1), { tint: '#2f6a94' });
    // and in every pod there is a container. its colour is the version, too
    const X = 0.035,
      Z = 0.155,
      L = 0.44,
      H = 0.165,
      T = 0.17,
      y = fl + 0.012;
    w.box('case', X, y + 0.004, Z, L - 0.014, H - 0.008, T - 0.014, { seg: 0.05 });
    for (let i = 0; i < 15; i++)
      w.box('case', X - L / 2 + 0.026 + (i * (L - 0.052)) / 14, y + 0.016, Z - T / 2 + 0.004, 0.0135, H - 0.032, 0.009, {
        shade: () => 0.92,
      });
    for (const s of [-1, 1]) {
      for (const h of [0, H - 0.014]) {
        w.box('case', X, y + h, Z + s * (T / 2 - 0.006), L, 0.014, 0.012, { seg: 0.06, shade: () => 0.72 });
        w.box('case', X + s * (L / 2 - 0.006), y + h, Z, 0.012, 0.014, T, { shade: () => 0.72 });
      }
      for (const q of [-1, 1]) w.box('case', X + s * (L / 2 - 0.006), y, Z + q * (T / 2 - 0.006), 0.014, H, 0.014, { shade: () => 0.72 });
    }
    const top = y + H;
    w.at(X + 0.125, top, Z - 0.005, 0.4, () => {
      w.lathe(
        'inn',
        [
          [0, 0],
          [0.026, 0],
          [0.036, 0.052],
          [0.031, 0.052],
          [0.029, 0.046],
          [0, 0.046],
        ],
        0,
        0,
        0,
        { tint: '#f2ede2', seg: 18 },
      );
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          t = 0.35 + (i % 3) * 0.3,
          l = 0.105 + (i % 4) * 0.016;
        w.quad('paint', [-0.01, 0, 0], [0.01, 0, 0], [0.01, 1, 0], [-0.01, 1, 0], {
          nu: 2,
          nv: 5,
          two: true,
          tint: ['#3f8f6a', '#57a880', '#2f7a5c'][i % 3],
          bend: (p, u, v) => {
            const wd = (u - 0.5) * 0.026 * Math.sin(Math.min(1, v * 1.04 + 0.06) * PI) ** 0.7,
              r = Math.sin(t * v * 1.7) * l * 0.85;
            return p.set(Math.sin(a) * r + Math.cos(a) * wd, 0.044 + Math.cos(t * v * 1.5) * v * l, Math.cos(a) * r - Math.sin(a) * wd);
          },
        });
      }
    });
    w.at(X - 0.085, top, Z - 0.015, 0.22, () => {
      rb(w, 'inn', 0, 0, 0, 0.11, 0.006, 0.074, 0.002, { tint: '#b9c2cc', rs: 1 });
      w.at(
        0,
        0.006,
        0.036,
        0,
        () => {
          rb(w, 'inn', 0, 0, 0.002, 0.11, 0.072, 0.005, 0.002, { tint: '#b9c2cc', rs: 1 });
          w.card('mini', 0, 0.037, -0.0015, 0.1, 0.06, { ry: PI, tint: [0.1, 0.34, 0.62] });
        },
        { rx: 0.28 },
      );
    });
    w.cyl('inn', X + 0.015, top, Z - 0.035, 0.0135, 0.0125, 0.028, { tint: '#e2742c', seg: 14 });
    stick(w, 'inn', [0, Y + B - 0.06, -0.07], [0, Y + 0.195, -0.07], 0.003, { tint: '#3a2a1c', seg: 6 });
    w.lathe(
      'inn',
      [
        [0.01, 0.052],
        [0.016, 0.048],
        [0.05, 0.006],
        [0.052, 0],
        [0.047, 0.001],
        [0.012, 0.04],
      ],
      0,
      Y + 0.145,
      -0.07,
      { tint: '#e2742c', seg: 24 },
    );
    w.sph('mini', 0, Y + 0.15, -0.07, 0.02, { tint: [2.6, 1.9, 1.05], ws: 12, hs: 8 });
    w.lamp(0, Y + 0.125, -0.07, '#ffd9ae', 0.2, 0.03);
    w.box('inn', -0.11, 0.6, D - 0.04, 0.3, 0.011, 0.075, { tint: '#8a5f3c' });
    w.at(-0.235, 0.611, D - 0.04, 0, () => books(w, 0, 0, 0, 6, 4), { s: 0.34 });
    w.sph('inn', -0.005, 0.634, D - 0.045, 0.023, { tint: '#aab4c0', ws: 14, hs: 10 });
    w.card('poster', 0.15, 0.635, D - 0.003, 0.125, 0.155, {
      ry: PI,
      nu: 2,
      nv: 2,
      uv: pic(w, 150, 186, (g, a, b) => {
        g.fillStyle = '#12233f';
        g.fillRect(0, 0, a, b);
        g.fillStyle = '#f6e7cc';
        g.beginPath();
        g.arc(a * 0.5, b * 0.46, a * 0.25, 0, 7);
        g.fill();
        g.fillStyle = '#12233f';
        g.beginPath();
        g.arc(a * 0.61, b * 0.4, a * 0.22, 0, 7);
        g.fill();
        g.fillStyle = '#ffd27a';
        for (const [x, y, r] of [
          [0.7, 0.28, 3],
          [0.3, 0.16, 2],
          [0.78, 0.62, 2],
          [0.22, 0.74, 2.4],
          [0.55, 0.82, 1.8],
        ]) {
          g.beginPath();
          g.arc(a * x, b * y, r, 0, 7);
          g.fill();
        }
      }),
    });
    // the round window: a thick ring in the colour of the version, and glass
    ring(w, 'band', 0, Y, F - 0.05, R + 0.012, 0.029, { seg: 48, rs: 10 });
    ring(w, 'metal', 0, Y, F - 0.064, R - 0.014, 0.008, { seg: 44, rs: 6, tint: '#c9d0d8' });
    w.put('glass', new THREE.CircleGeometry(R, 36), place(0, Y, F - 0.052, 0, PI, 0), { tint: '#38465a' });
    grid(w, 'band', N, 1, (u, v) => [...cut(u, 0.006), -0.1 + 0.15 * v], { out: 1 });
    for (const z of [-0.1, 0.05])
      w.tube(
        'metal',
        Array.from({ length: 44 }, (_, i) => [...cut(i / 44, 0.004), z]),
        0.0085,
        { tint: '#aab4c0', seg: 60, rs: 5, closed: true },
      );
    // a door like the one at home
    rb(w, 'band', A + 0.006, 0.255, 0.18, 0.026, 0.4, 0.24, 0.012, { rs: 3 });
    rb(w, 'gloss', A + 0.014, 0.275, 0.18, 0.026, 0.36, 0.19, 0.012, { tint: '#eef0f1', rs: 3 });
    w.at(A + 0.028, 0.52, 0.18, PI / 2, () => {
      ring(w, 'metal', 0, 0, 0, 0.042, 0.008, { tint: '#aeb8c4', seg: 20, rs: 5 });
      w.put('port', new THREE.CircleGeometry(0.04, 20), place(0, 0, 0.001));
    });
    for (const x of [-1, 1])
      for (const z of [-0.27, 0.22]) {
        stick(w, 'metal', [x * 0.26, 0.27, z], [x * 0.345, 0.03, z * 1.3], 0.017, { tint: '#aab4c0', seg: 8 });
        w.cyl('metal', x * 0.345, 0.0, z * 1.3, 0.05, 0.06, 0.03, { tint: '#8b97a8', seg: 14 });
      }
    w.lathe(
      'dark',
      [
        [0.055, 0.19],
        [0.075, 0.15],
        [0.105, 0.075],
        [0.09, 0.075],
        [0.05, 0.15],
      ],
      0,
      0,
      -0.02,
      { tint: '#6d7885', seg: 20 },
    );
    // on the roof: a green light that says "I am well", and a small sun sail
    stick(w, 'metal', [0.17, Y + B - 0.02, 0.2], [0.17, 1.075, 0.2], 0.0075, { tint: '#aab4c0', seg: 8 });
    w.sph('tip', 0.17, 1.09, 0.2, 0.026, { ws: 12, hs: 8 });
    w.at(-0.1, Y + B + 0.058, 0.17, 0, () => {
      stick(w, 'metal', [0, -0.075, 0], [0, 0, 0], 0.01, { tint: '#aab4c0', seg: 8 });
      w.at(
        0,
        0.006,
        0,
        0,
        () => {
          rb(w, 'metal', 0, -0.004, 0, 0.36, 0.012, 0.2, 0.004, { tint: '#c9d0d8', rs: 1 });
          const uv = pic(w, 180, 100, (g, a, b) => {
            g.fillStyle = '#c7d2de';
            g.fillRect(0, 0, a, b);
            for (let i = 0; i < 6; i++)
              for (let j = 0; j < 3; j++) {
                const k = g.createLinearGradient(0, (j * b) / 3, 0, ((j + 1) * b) / 3);
                k.addColorStop(0, '#2c5f9c');
                k.addColorStop(1, '#173a68');
                g.fillStyle = k;
                g.fillRect((i * a) / 6 + 1.5, (j * b) / 3 + 1.5, a / 6 - 3, b / 3 - 3);
              }
          });
          flat(w, 'cell', -0.17, 0.17, 0.0088, -0.09, 0.09, { uv });
        },
        { rx: -0.42 },
      );
    });
    w.lamp(0, Y - 0.06, F - 0.26, '#ffcf95', 0.1, 0.07);
  });
  return w;
}
// ---- a place to land: seven sides, and a line of light that says whether somebody is expected
export function pad() {
  const w = small(256);
  w.def('line', { kind: 'glow', strength: 3 });
  const R = 0.63,
    pt = (r, i) => {
      const a = PI + (i / 7) * 2 * PI;
      return [Math.sin(a) * r, Math.cos(a) * r];
    },
    poly = r => {
      const s = new THREE.Shape();
      for (let i = 0; i < 7; i++) {
        const [x, z] = pt(r, i);
        i ? s.lineTo(x, -z) : s.moveTo(x, -z);
      }
      s.closePath();
      return s;
    };
  w.extrude('metal', poly(R), 0.1, place(0, -0.085, 0, -PI / 2), { bevel: 0.008, tint: '#7f8b99' });
  w.extrude('dark', poly(R * 0.862), 0.004, place(0, 0.0235, 0, -PI / 2), { tint: '#a3afbf' });
  for (let i = 0; i < 7; i++) {
    const [a, b] = pt(R * 0.925, i),
      [c, d] = pt(R * 0.925, i + 1),
      l = Math.hypot(c - a, d - b);
    w.box('line', (a + c) / 2, 0.02, (b + d) / 2, l * 0.9, 0.01, 0.018, { ry: Math.atan2(-(d - b), c - a) });
  }
  for (let i = 0; i < 7; i++) {
    const [a, b] = pt(R * 0.44, i),
      [c, d] = pt(R * 0.44, i + 1),
      l = Math.hypot(c - a, d - b);
    w.box('gloss', (a + c) / 2, 0.0268, (b + d) / 2, l + 0.008, 0.0024, 0.018, {
      ry: Math.atan2(-(d - b), c - a),
      tint: '#d5dbe2',
      cast: false,
    });
  }
  w.cyl('gloss', 0, 0.0268, 0, 0.03, 0.03, 0.0024, { tint: '#d5dbe2', seg: 20 });
  return w;
}
// ---- the wheel. seven spokes: before it had a name, Kubernetes was "Project Seven of Nine"
export function helm() {
  const w = small(512),
    T = '#c48a55',
    G = '#d9a441',
    D = 0.62,
    R = 1.0;
  // a round deck of planks
  w.cyl('dark', 0, -0.1, D, R - 0.1, R - 0.04, 0.16, { seg: 48, tint: '#7a8492' });
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 0.2,
      l = 2 * Math.sqrt(R * R - Math.min(R * 0.985, Math.abs(x) + 0.055) ** 2);
    rb(w, 'wood', x, 0.062, D, 0.19, 0.058, l, 0.006, { tint: ['#b98a58', '#a97a4a', '#c09364', '#b08250'][(i * 7) % 4], ry: 0 });
  }
  ring(w, 'metal', 0, 0.088, D, R + 0.008, 0.022, { rx: PI / 2, seg: 80, rs: 8, tint: G });
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.5) / 14) * 2 * PI,
      x = Math.sin(a) * (R + 0.008),
      z = D + Math.cos(a) * (R + 0.008);
    w.sph('bulb', x, 0.122, z, 0.02, { tint: '#ffcf8a', ws: 10, hs: 7 });
    w.halo(x, 0.126, z, 0.17, '#ffb050', 0.34);
    if (i % 2) w.lamp(x * 0.97, 0.2, D + (z - D) * 0.97, '#ffc67a', 0.055, 0.04);
  }
  // the post it stands on
  w.lathe(
    'wood',
    [
      [0.215, 0.115],
      [0.215, 0.165],
      [0.165, 0.2],
      [0.118, 0.235],
      [0.104, 0.32],
      [0.122, 0.44],
      [0.108, 0.56],
      [0.128, 0.655],
      [0.17, 0.69],
      [0.17, 0.725],
      [0, 0.725],
    ],
    0,
    0,
    0,
    { tint: T, seg: 36 },
  );
  for (const [y, r] of [
    [0.17, 0.217],
    [0.236, 0.121],
    [0.655, 0.131],
  ])
    ring(w, 'metal', 0, y, 0, r, 0.009, { rx: PI / 2, seg: 44, rs: 6, tint: G });
  rb(w, 'wood', 0, 0.71, -0.045, 0.25, 0.36, 0.2, 0.035, { tint: T, rs: 4 });
  // on top a glass drop: from here the question "are you well?" flies over to the houses
  ring(w, 'metal', 0, 1.076, -0.045, 0.058, 0.011, { rx: PI / 2, seg: 30, rs: 6, tint: G });
  w.sph('eye', 0, 1.088, -0.045, 0.046, { sy: 0.8, tint: [0.09, 0.27, 0.66], ws: 20, hs: 12 });
  w.halo(0, 1.1, -0.045, 0.22, '#5aa8ff', 0.3);
  w.pivot.wheel = HUB;
  w.part('wheel', () =>
    w.at(
      ...HUB,
      0,
      () => {
        ring(w, 'wood', 0, 0, 0, 0.268, 0.031, { seg: 84, rs: 12, tint: T });
        for (const z of [-0.027, 0.027]) ring(w, 'metal', 0, 0, z, 0.268, 0.0085, { seg: 84, rs: 6, tint: G });
        rod(w, 'wood', 0, 0, -0.038, 0.084, 0.084, 0.076, { tint: '#8a5f3c', seg: 36 });
        rod(w, 'metal', 0, 0, 0.036, 0.062, 0.056, 0.01, { tint: G, seg: 36 });
        w.sph('metal', 0, 0, 0.044, 0.028, { sz: 0.6, tint: G, ws: 20, hs: 12 });
        for (let i = 0; i < SPOKES; i++)
          w.at(
            0,
            0,
            0,
            0,
            () => {
              const o = i ? T : '#e2742c';
              w.lathe(
                'wood',
                [
                  [0.014, 0.07],
                  [0.019, 0.095],
                  [0.0125, 0.125],
                  [0.0185, 0.165],
                  [0.0125, 0.205],
                  [0.015, 0.245],
                ],
                0,
                0,
                0,
                { tint: T, seg: 14 },
              );
              w.lathe(
                'wood',
                [
                  [0.0165, 0.292],
                  [0.0125, 0.306],
                  [0.0135, 0.318],
                  [0.0215, 0.352],
                  [0.0225, 0.378],
                  [0.0165, 0.404],
                  [0.0105, 0.42],
                  [0, 0.424],
                ],
                0,
                0,
                0,
                { tint: o, seg: 16 },
              );
              ring(w, 'metal', 0, 0.31, 0, 0.0145, 0.0035, { rx: PI / 2, seg: 16, rs: 5, tint: G });
              if (!i)
                for (const y of [0.336, 0.346, 0.356])
                  ring(w, 'paint', 0, y, 0, 0.0205, 0.0052, { rx: PI / 2, seg: 18, rs: 6, tint: '#f6e7cc' });
              w.sph('metal', 0, 0.055, 0.04, 0.0055, { tint: '#8a5f3c', ws: 8, hs: 6 });
            },
            { rz: (-i / SPOKES) * 2 * PI },
          );
      },
      { rx: -TILT },
    ),
  );
  w.at(HUB[0], HUB[1], HUB[2], 0, () => rod(w, 'metal', 0, 0, -0.13, 0.03, 0.03, 0.1, { tint: '#8b97a8', seg: 18 }), { rx: -TILT });
  // the lamp on your helmet falls on it, too
  w.lamp(0.22, 1.72, 1.05, '#ffe0b8', 0.55, 0.1);
  w.at(-0.7, 0.12, 0.3, 0.4, () => lantern(w, 1.05, { k: 0.3 }));
  sign(w, -1.95, 0.9, 0.42, 'Kubernetes', 'Greek for helmsman');
  return w;
}
