// The room. The same code makes the shapes twice: once to work out the light, once in the browser.
import { PI, V, place, THREE, rng, rb, rod, ring, pipe, txt, pic } from './kit.js';
import { base, flat, cushion, books, lantern, plant, stick, shelf, notes } from './land.js';
import { blob, ell, cap, half, grp, laptop } from './me.js';
import { skins } from './skins.js';
import { robot } from './bots.js';
import { H, cut } from './plan.js';
// a net of points: f(u,v) gives the place. skip leaves holes, snap pulls points onto the edge of a hole
export const grid = (w, m, nu, nv, f, o = {}) => {
  const pos = [],
    nor = [],
    uv = [],
    idx = [],
    e = 1e-3,
    P = (u, v) => V(...f(u, v)),
    sg = o.out ? -1 : 1;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = j / nv;
      let p = P(u, v);
      const at = (u, v) =>
        P(Math.min(1, u + e), v)
          .sub(P(Math.max(0, u - e), v))
          .cross(P(u, Math.min(1, v + e)).sub(P(u, Math.max(0, v - e))));
      let n = at(u, v);
      if (n.length() < 1e-9) n = at(u, v + (v < 0.5 ? 0.02 : -0.02));
      if (n.length() < 1e-9) n = at(u + (u < 0.5 ? 0.02 : -0.02), v);
      n.normalize().multiplyScalar(sg);
      const p0 = p.clone();
      if (o.snap) p = o.snap(p) || p;
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      uv.push(...(o.uvs ? o.uvs(u, v, p, p0) : [u, v]));
    }
  const c = V();
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const k = j * (nu + 1) + i,
        l = k + nu + 1;
      if (o.skip) {
        c.set(0, 0, 0);
        for (const q of [k, k + 1, l, l + 1]) ((c.x += pos[q * 3] / 4), (c.y += pos[q * 3 + 1] / 4), (c.z += pos[q * 3 + 2] / 4));
        if (o.skip(c)) continue;
      }
      sg > 0 ? idx.push(k, k + 1, l + 1, k, l + 1, l) : idx.push(k, l + 1, k + 1, k, l, l + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return w.put(m, g, null, o);
};
export const arc = (g = 0, n = 400) => {
  const t = [0];
  let p = cut(0, 1, g);
  for (let i = 1; i <= n; i++) {
    const q = cut(i / n, 1, g);
    t.push(t[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
    p = q;
  }
  return u => {
    const x = u * n,
      i = Math.min(n - 1, x | 0);
    return t[i] + (t[i + 1] - t[i]) * (x - i);
  };
};
const D = H.door,
  PO = H.port,
  inDoor = (p, m = 0) => p.x > 0 && p.y < D.h + m && Math.abs(p.z - D.z) < D.w / 2 + m,
  port = p => Math.hypot(p.y - PO.y, p.z - PO.z),
  snapPort = p => {
    if (p.x > 0) return;
    const d = port(p);
    if (d < PO.r + 0.05) {
      const k = PO.r / Math.max(d, 1e-4);
      p.y = PO.y + (p.y - PO.y) * k;
      p.z = PO.z + (p.z - PO.z) * k;
    }
  };
export { inDoor, port, snapPort };
const leafy = (w, x, y, z, n, l, s, tint, o = {}) =>
  w.at(x, y, z, o.ry || 0, () => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + (o.a || 0),
        t = (o.t || 0.5) + (i % 4) * 0.22,
        L = l * (0.75 + (i % 3) * 0.2);
      w.quad('paint', [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], {
        nu: 2,
        nv: 5,
        two: true,
        cast: false,
        tint: tint[i % tint.length],
        bend: (p, u, v) => {
          const wd = (u - 0.5) * s * Math.sin(Math.min(1, v + 0.08) * PI) ** 0.7,
            r = Math.sin(t * v * 1.5) * L;
          return V(
            Math.sin(a) * r + Math.cos(a) * wd,
            Math.cos(t * v * 1.4) * v * L * (o.h || 1) - Math.abs(u - 0.5) * s * 0.3,
            Math.cos(a) * r - Math.sin(a) * wd,
          );
        },
      });
    }
  });
const G1 = ['#4c9a6e', '#6ab888', '#357f5d'],
  G2 = ['#8fbf6a', '#6fa552', '#a9cf7a'],
  G3 = ['#3f8f88', '#58a99c', '#2c6f6c'];
const dome = (w, x, y, z, r, h, fn, o = {}) =>
  w.at(x, y, z, 0, () => {
    w.cyl('wood', 0, 0, 0, r * 1.12, r * 1.18, 0.028, { seg: 36, tint: '#8a5f3c' });
    ring(w, 'metal', 0, 0.03, 0, r * 1.03, 0.005, { rx: PI / 2, tint: '#e2b25a', seg: 40 });
    w.cyl('stone', 0, 0.028, 0, r * 0.9, r * 0.95, 0.02, { seg: 26, tint: '#4a3a30' });
    fn();
    w.lathe(
      'glass',
      [
        [r, 0.03],
        [r, h - r],
        ...Array.from({ length: 9 }, (_, i) => [Math.cos((((i + 1) / 9) * PI) / 2) * r, h - r + Math.sin((((i + 1) / 9) * PI) / 2) * r]),
      ],
      0,
      0,
      0,
      { seg: 40 },
    );
    w.sph('metal', 0, h + 0.012, 0, 0.012, { tint: '#e2b25a', ws: 12, hs: 8 });
  });
export function house(atlas = 2048) {
  const w = skins(base(9, atlas)),
    S = arc(),
    W = H.z1 - H.z0,
    z0 = H.z0,
    z1 = H.z1,
    R = H.R,
    cy = H.cy,
    uw = 0.2281,
    uf = 0.1027,
    nz = 80;
  w.bake = { gather: 220, bounces: 3 };
  w.pivot = {};
  w.def('rug', { albedo: [0.16, 0.2, 0.3], rough: 0.98, gloss: 0.08, bump: 0.003, map: rugMap });
  w.def('mac', { kind: 'glow', strength: 1.15, map: () => document.createElement('canvas') });
  // walls: wood below, white panels above
  const tube = (m, a, b, n, k, o = {}) =>
    grid(
      w,
      m,
      n,
      nz,
      (u, v) => {
        const c = cut(a + (b - a) * u);
        return [c[0], c[1], z0 + v * W];
      },
      {
        uvs: (u, v, p, p0) => [p.z / k, ((S(a + (b - a) * u) + p.y - p0.y) / k) * (m === 'slat' ? 2 : 1)],
        skip: p => inDoor(p, 0.03) || (p.x < 0 && port(p) < PO.r),
        snap: snapPort,
        ...o,
      },
    );
  tube('slat', uf, uw, 14, 1.12, { tint: '#ffe9d0' });
  tube('slat', 1 - uw, 1 - uf, 14, 1.12, { tint: '#ffe9d0' });
  tube('panel', uw, 1 - uw, 138, 1.5, { tint: '#fff8ee' });
  for (const s of [-1, 1])
    for (const [a, b] of s < 0
      ? [[z0, z1]]
      : [
          [z0, D.z - 0.66],
          [D.z + 0.66, z1],
        ]) {
      rb(w, 'wood', s * 2.915, 0.845, (a + b) / 2, 0.07, 0.045, b - a, 0.012, { tint: '#c89a6a' });
      rb(w, 'dark', s * 2.44, 0, (a + b) / 2, 0.05, 0.035, b - a, 0.01, { tint: '#6a5a4c' });
    }
  grid(
    w,
    'panel',
    130,
    18,
    (u, v) => {
      const a = PI * 1.5 - 2 * PI * u,
        c = cut(u);
      return [Math.cos(a) * R * (1 - v) + c[0] * v, (cy + Math.sin(a) * R) * (1 - v) + c[1] * v, z0];
    },
    { tint: '#fff8ee', uvs: (u, v, p) => [p.x / 1.5 + 0.13, p.y / 1.5] },
  );
  const inside = (x, y) => {
    const f = k => {
      const X = (Math.abs(x) * k) / H.hx,
        Y = (1.7 + (y - 1.7) * k - 1.7) / 1.86,
        e = Y < 0 ? 0.4 : 0.6;
      return X ** (2 / e) + Math.abs(Y) ** (2 / e);
    };
    if (f(1) <= 1) return [x, y];
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2;
      f(m) > 1 ? (hi = m) : (lo = m);
    }
    return [x * lo, 1.7 + (y - 1.7) * lo];
  };
  grid(
    w,
    'panel',
    160,
    98,
    (u, v) => {
      const [x, y] = inside((0.5 - u) * 5.92, -0.02 + v * 3.6);
      return [x, y, z1];
    },
    { tint: '#fff8ee', uvs: (u, v, p) => [-p.x / 1.5, p.y / 1.5 + 0.1] },
  );
  flat(w, 'floor', -2.42, 2.42, 0, z0, z1, { nu: 98, nv: 112, us: 4.84 / 1.5, vs: W / 1.5, tint: '#ffeeda' });
  grid(
    w,
    'rug',
    72,
    16,
    (u, v) => {
      const a = -u * 2 * PI,
        r = 1.22 * v;
      return [Math.sin(a) * r, 0.016 - 0.012 * v ** 14, 1.62 + Math.cos(a) * r];
    },
    { uvs: (u, v) => [0.5 - Math.sin(u * 2 * PI) * v * 0.5, 0.5 - Math.cos(u * 2 * PI) * v * 0.5] },
  );
  // the big round window
  grid(
    w,
    'paint',
    96,
    5,
    (u, v) => {
      const a = PI * 1.5 - 2 * PI * u;
      return [Math.cos(a) * R, cy + Math.sin(a) * R, z0 - 0.3 + v * 0.3];
    },
    { tint: '#c2cad4' },
  );
  ring(w, 'metal', 0, cy, z0 + 0.02, R + 0.03, 0.055, { seg: 120, rs: 14, tint: '#c8d0da' });
  ring(w, 'soft', 0, cy, z0 + 0.035, R + 0.15, 0.01, { seg: 120, tint: '#ffd8a4' });
  ring(w, 'dark', 0, cy, z0 - 0.1, R - 0.004, 0.016, { seg: 110, tint: '#4a525e' });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 2 * PI + 0.2,
      X = Math.sin(a),
      Y = Math.cos(a);
    rod(w, 'metal', X * (R + 0.03), cy + Y * (R + 0.03), z0 + 0.06, 0.02, 0.017, 0.022, { tint: '#8f9aa8', seg: 6 });
    if (cy + Y * (R + 0.15) > 0.9) {
      w.sph('soft', X * (R + 0.15), cy + Y * (R + 0.15), z0 + 0.05, 0.02, { tint: '#ffe2b8', ws: 12, hs: 8 });
    }
    w.lamp(X * (R + 0.15), cy + Y * (R + 0.15), z0 + 0.16, '#ffdcb8', 0.03, 0.03);
  }
  w.put('glass', new THREE.CircleGeometry(R, 60), place(0, cy, z0 - 0.1), { tint: '#38465a' });
  // side window over the bed, a round frame
  w.at(-2.945, PO.y, PO.z, PI / 2, () => {
    grid(
      w,
      'paint',
      60,
      3,
      (u, v) => {
        const a = -2 * PI * u;
        return [Math.cos(a) * PO.r, Math.sin(a) * PO.r, -0.26 + v * 0.27];
      },
      { tint: '#c2cad4' },
    );
    ring(w, 'wood', 0, 0, 0.015, PO.r + 0.045, 0.045, { seg: 60, rs: 12, tint: '#c08a58' });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI + 0.39;
      rod(w, 'metal', Math.cos(a) * (PO.r + 0.045), Math.sin(a) * (PO.r + 0.045), 0.05, 0.013, 0.011, 0.014, { tint: '#e2b25a', seg: 6 });
    }
    w.put('glass', new THREE.CircleGeometry(PO.r, 40), place(0, 0, -0.12), { tint: '#38465a' });
  });
  // ribs, light strips, pipes, bulbs
  for (const z of [0.18, 2.16, 3.78])
    w.tube(
      'paint',
      Array.from({ length: 70 }, (_, i) => {
        const c = cut(uw + 0.004 + (i / 69) * (1 - 2 * uw - 0.008), 0.985);
        return [c[0], c[1], z];
      }),
      0.034,
      { tint: '#b9c2cc', seg: 140, rs: 8 },
    );
  for (const s of [-1, 1]) {
    rb(w, 'dark', s * 2.32, 3.165, 1.5, 0.11, 0.05, 5.0, 0.012, { rz: -s * 0.62, tint: '#7a8492' });
    w.box('soft', s * 2.3, 3.155, 1.5, 0.045, 0.016, 4.8, { tint: '#ffd8a4', rz: -s * 0.62 });
    w.panel(s * 2.29, 3.14, 1.5, 0.12, 4.6, '#ffdfc0', 1.45, { rx: PI / 2 });
  }
  pipe(
    w,
    'metal',
    [
      [-1.2, 3.47, z0 + 0.1],
      [-1.2, 3.47, 4.2],
      [-1.2, 3.2, 4.3],
    ],
    0.022,
    { tint: '#d9a441', R: 0.1 },
  );
  pipe(
    w,
    'metal',
    [
      [-1.28, 3.465, z0 + 0.1],
      [-1.28, 3.465, 2.9],
      [-2.0, 3.3, 3.0],
      [-2.0, 3.3, 4.3],
    ],
    0.014,
    { tint: '#aab4c0', R: 0.1 },
  );
  for (const z of [0.6, 2.6, 3.9]) for (const x of [-1.24]) rb(w, 'dark', x, 3.44, z, 0.17, 0.035, 0.04, 0.008, { tint: '#6a7482' });
  for (const [x, z] of [
    [0.75, 0.1],
    [-0.55, 3.3],
  ])
    w.at(x, 3.535, z, 0, () => {
      for (let i = 0; i < 4; i++) ring(w, 'dark', 0, -0.012, 0, 0.035 + i * 0.032, 0.006, { rx: PI / 2, tint: '#6a7482', seg: 30 });
    });
  fairy(w, [-2.8, 2.42, 0.3], [-2.66, 2.75, 2.12], 0.2, 9);
  fairy(w, [-2.66, 2.75, 2.12], [-1.6, 3.32, 4.2], 0.22, 7);
  fairy(w, [2.66, 2.72, 0.2], [1.5, 3.36, 2.6], 0.24, 7);
  // paper lamp
  w.at(-0.55, 2.6, 2.55, 0, () => {
    w.sph('lamp', 0, 0, 0, 0.25, { sy: 0.84, tint: '#ffd9a0', ws: 36, hs: 22 });
    for (let i = -4; i <= 4; i++) {
      const y = i * 0.045,
        r = 0.25 * Math.sqrt(Math.max(0, 1 - (y / 0.21) ** 2));
      if (r > 0.05) ring(w, 'dark', 0, y, 0, r + 0.001, 0.0022, { rx: PI / 2, tint: '#b98a58', seg: 44, rs: 5 });
    }
    w.cyl('dark', 0, 0.205, 0, 0.055, 0.055, 0.018, { seg: 24, tint: '#7a4a2c' });
    w.cyl('dark', 0, 0.22, 0, 0.006, 0.006, 0.72, { seg: 8 });
    w.halo(0, 0, 0, 0.85, '#ffb863', 0.38);
    w.lamp(0, -0.02, 0, '#ffd3a0', 0.72, 0.22);
  });
  desk(w);
  bed(w);
  kitchen(w);
  garden(w);
  music(w);
  door(w);
  egg(w);
  // shelves by the window
  w.at(-2.24, 1.22, -0.96, 0.24, () => {
    shelf(w, 2, 0.96);
    books(w, -0.45, 0.036, 0, 9, 3);
    books(w, -0.45, 0.496, 0, 6, 8);
    plant(w, 0.3, 0.496, 0, 0.5, { c: '#e8a23a' });
    w.at(0.25, 0.036, 0.02, 0, () => {
      w.sph('gloss', 0, 0.13, 0, 0.085, { tint: '#8f959e', ws: 30, hs: 20 });
      ring(w, 'metal', 0, 0.13, 0, 0.125, 0.004, { rx: 1.2, tint: '#e2b25a', seg: 40 });
      w.cyl('metal', 0, 0, 0, 0.01, 0.04, 0.05, { tint: '#e2b25a' });
    });
  });
  w.at(1.98, 3.02, -0.78, 0, () => {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09;
      stick(w, 'dark', [Math.sin(a) * 0.11, -0.4, Math.cos(a) * 0.11], [0, 0.1, 0], 0.003, { tint: '#c9a87a' });
    }
    w.lathe(
      'gloss',
      [
        [0, -0.54],
        [0.07, -0.54],
        [0.125, -0.44],
        [0.13, -0.39],
        [0.115, -0.39],
        [0, -0.42],
      ],
      0,
      0,
      0,
      { tint: '#d8643c', seg: 28 },
    );
    leafy(w, 0, -0.42, 0, 22, 0.36, 0.07, G1, { t: 1.5, h: 0.9 });
  });
  return w;
}
const fairy = (w, a, b, sag, n) => {
  const q = w.wire('dark', a, b, sag, 0.0035);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = q((i + 0.5) / n);
    w.sph('bulb', x, y - 0.022, z, 0.0135, { tint: '#ffcf8a', ws: 10, hs: 8, sy: 1.2 });
    w.halo(x, y - 0.022, z, 0.13, '#ffb050', 0.5);
    if (i % 2 === 0) w.lamp(x + (x < 0 ? 0.05 : -0.05), y - 0.06, z, '#ffc67a', 0.045, 0.03);
  }
};
const slab = (w, m, x, y, z, W, h, d, r, o = {}) => {
  rb(w, m, x, y, z, W, h, d, r, { rs: 3, ...o });
  const s = o.step || 0.026;
  flat(w, m, x - W / 2 + r, x + W / 2 - r, y + h + 0.0006, z - d / 2 + r, z + d / 2 - r, {
    nu: Math.round(W / s),
    nv: Math.round(d / s),
    us: W / 0.9,
    vs: d / 0.9,
    ...o,
  });
};
function desk(w) {
  const Y = 0.862,
    z = -0.72;
  slab(w, 'wood', -0.1, 0.82, z, 3.5, 0.042, 0.66, 0.018, { tint: '#f0cfa6' });
  for (const x of [-1.76, 1.56]) rb(w, 'paint', x, 0, z - 0.02, 0.05, 0.82, 0.56, 0.01, { tint: '#e6e2da' });
  rb(w, 'paint', -1.4, 0.1, z, 0.52, 0.68, 0.54, 0.012, { tint: '#e6e2da' });
  for (let i = 0; i < 3; i++) {
    rb(w, 'paint', -1.4, 0.125 + i * 0.22, z + 0.275, 0.48, 0.2, 0.018, 0.006, { tint: ['#3a6f98', '#e9e4da', '#e9e4da'][i] });
    rb(w, 'metal', -1.4, 0.235 + i * 0.22, z + 0.292, 0.12, 0.014, 0.016, 0.005, { tint: '#d9a441' });
  }
  // a very small data centre
  w.at(1.18, 0, -0.7, -0.12, () => {
    rb(w, 'dark', 0, 0.03, 0, 0.4, 0.46, 0.36, 0.015, { tint: '#5a6472' });
    for (let i = 0; i < 4; i++) {
      rb(w, 'gloss', 0, 0.06 + i * 0.1, 0.178, 0.355, 0.085, 0.012, 0.004, { tint: '#1b2028' });
      for (let k = 0; k < 6; k++)
        w.sph('eye', -0.15 + k * 0.022, 0.075 + i * 0.1, 0.186, 0.0045, {
          tint: (i * 3 + k * 5) % 7 < 5 ? '#7dffb0' : '#ffc45a',
          ws: 8,
          hs: 6,
        });
      for (let k = 0; k < 7; k++) w.box('dark', 0.03 + k * 0.021, 0.078 + i * 0.1, 0.186, 0.012, 0.045, 0.004, { seg: 9, tint: '#7a8492' });
    }
  });
  pipe(
    w,
    'dark',
    [
      [1.18, 0.5, -0.88],
      [1.18, 0.7, -1.02],
      [0.2, 0.74, -1.05],
      [0.05, 0.85, -0.96],
    ],
    0.006,
    { R: 0.08, tint: '#7a8492' },
  );
  w.at(
    -0.1,
    Y,
    -0.66,
    0.05,
    () => {
      laptop(w, { t: '#6fb8ff', k: 1.6 });
      w.at(0, 0.012, -0.115, 0, () => w.card('mac', 0, 0.114, 0.002, 0.318, 0.198), { rx: -0.24 });
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 12; i++)
          w.box('dark', -0.1265 + i * 0.023, 0.0145, -0.056 + j * 0.024, 0.019, 0.0022, 0.019, { seg: 9, tint: '#39414d' });
      rb(w, 'dark', 0, 0.0142, 0.07, 0.1, 0.0006, 0.06, 0.0002, { rs: 1, tint: '#a5aebb' });
    },
    { s: 1.14 },
  );
  notes(w, 0.5, Y, -0.6, -0.22, 1.0);
  plant(w, -1.52, Y, -0.82, 0.8);
  w.at(1.42, Y, -0.8, 0, () => lantern(w, 1.15));
  // bubble tea: the drink of home
  w.at(1.2, Y, -0.56, 0, () => {
    w.lathe(
      'gloss',
      [
        [0, 0.004],
        [0.029, 0.004],
        [0.0355, 0.098],
        [0, 0.098],
      ],
      0,
      0,
      0,
      { tint: '#c79a6c', seg: 32 },
    );
    const r = rng(5);
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        y = 0.012 + (i / 46) * 0.03,
        q = 0.0288 + y * 0.068;
      w.sph('gloss', Math.sin(a) * q, y, Math.cos(a) * q, 0.0052, { tint: '#24120c', ws: 9, hs: 7 });
    }
    w.lathe(
      'glass',
      [
        [0, 0],
        [0.032, 0],
        [0.0415, 0.12],
        [0.0425, 0.122],
      ],
      0,
      0,
      0,
      { seg: 40 },
    );
    w.cyl('paint', 0, 0.121, 0, 0.0425, 0.0425, 0.0014, { seg: 36, tint: '#f6e7cc' });
    ring(w, 'paint', 0, 0.122, 0, 0.0422, 0.0018, { rx: PI / 2, tint: '#ffffff', seg: 40 });
    stick(w, 'gloss', [0.008, 0.02, 0], [-0.022, 0.2, 0.012], 0.0062, { tint: '#ff7a3a', seg: 14 });
  });
  // a note, pencils, headphones
  w.at(0.27, Y, -0.46, 0.2, () => {
    const uv = pic(w, 300, 300, (g, a, b) => {
      g.fillStyle = '#ffe27a';
      g.fillRect(0, 0, a, b);
      g.fillStyle = 'rgba(180,120,0,.12)';
      g.fillRect(0, 0, a, 46);
      txt(g, 'Out chasing', a / 2, 96, 47, '#3a2c14', { f: 'HAND' });
      txt(g, 'a question.', a / 2, 146, 47, '#3a2c14', { f: 'HAND' });
      txt(g, 'Make yourself', a / 2, 206, 42, '#3a2c14', { f: 'HAND' });
      txt(g, 'at home.', a / 2, 252, 42, '#3a2c14', { f: 'HAND' });
    });
    w.quad('print', [-0.045, 0.002, 0.045], [0.045, 0.002, 0.045], [0.045, 0.002, -0.045], [-0.045, 0.002, -0.045], {
      uv,
      nu: 6,
      nv: 6,
      tint: '#ffffff',
      bend: (p, u, v) => {
        p.y += 0.01 * (1 - v) ** 2;
      },
    });
  });
  w.at(-0.52, Y, -0.86, 0, () => {
    w.lathe(
      'gloss',
      [
        [0, 0],
        [0.034, 0],
        [0.037, 0.09],
        [0.034, 0.09],
        [0.031, 0.01],
        [0, 0.01],
      ],
      0,
      0,
      0,
      { tint: '#2f6a94', seg: 28 },
    );
    ['#e8a23a', '#d8643c', '#e9edf2', '#3f8f88', '#e8a23a'].forEach((c, i) => {
      const a = i * 1.35,
        q = 0.024;
      stick(
        w,
        'gloss',
        [Math.sin(a) * 0.01, 0.012, Math.cos(a) * 0.01],
        [Math.sin(a) * q * 1.3, 0.165 + i * 0.006, Math.cos(a) * q * 1.3],
        0.0036,
        { tint: c, seg: 6 },
      );
    });
  });
  w.at(
    -1.22,
    Y,
    -0.52,
    0.5,
    () => {
      for (const s of [-1, 1]) {
        cushion(w, s * 0.068, 0.044, 0, 0.075, 0.085, 0.034, '#2b333f', { ry: (s * PI) / 2 });
        rb(w, 'gloss', s * 0.09, 0.01, 0, 0.014, 0.068, 0.058, 0.006, { tint: '#d9a441', rs: 3 });
      }
      w.tube(
        'dark',
        Array.from({ length: 15 }, (_, i) => {
          const a = (i / 14) * PI;
          return [Math.cos(a) * 0.088, 0.045 + Math.sin(a) * 0.1, Math.sin(a) * -0.02];
        }),
        0.008,
        { tint: '#39414d', seg: 40, rs: 8 },
      );
    },
    { rx: -1.15 },
  );
  w.at(-0.98, Y, -0.64, 0.38, () => robot(w, 'how', '#2f87c9', { eye: '#bff6ff', tip: '#7fe6ff', lo: 1 }), { s: 0.235 });
  // home in a glass ball
  w.part('globe', () =>
    w.at(0.93, Y, -0.8, -0.2, () => {
      w.lathe(
        'wood',
        [
          [0, 0],
          [0.056, 0],
          [0.058, 0.012],
          [0.05, 0.03],
          [0.044, 0.036],
          [0, 0.036],
        ],
        0,
        0,
        0,
        { tint: '#7d5232', seg: 36 },
      );
      w.cyl('gloss', 0, 0.036, 0, 0.034, 0.04, 0.012, { tint: '#eef3f8', seg: 28 });
      let y = 0.046;
      for (let i = 0; i < 8; i++) {
        const a = 0.0095 - i * 0.0002;
        w.put('gloss', new THREE.CylinderGeometry(a * 1.42, a * 1.08, 0.0074, 4), place(0, y + 0.0037, 0, 0, PI / 4, 0), {
          tint: '#58b3b0',
        });
        y += 0.0074;
      }
      w.put('gloss', new THREE.CylinderGeometry(0.004, 0.008, 0.007, 4), place(0, y + 0.0035, 0, 0, PI / 4, 0), { tint: '#58b3b0' });
      w.cyl('eye', 0, y + 0.006, 0, 0.0004, 0.0014, 0.015, { tint: '#bff6ff', seg: 6 });
      for (const [x, z, h] of [
        [-0.018, 0.008, 0.014],
        [0.017, 0.01, 0.018],
        [0.014, -0.016, 0.024],
        [-0.015, -0.014, 0.02],
      ])
        w.box('gloss', x, 0.046, z, 0.009, h, 0.009, { tint: '#d9c7a6' });
      w.sph('glass', 0, 0.085, 0, 0.055, { ws: 36, hs: 26 });
    }),
  );
  w.pivot.globe = [0.93, Y, -0.8];
}
function egg(w) {
  const X = 2.1,
    Y = 1.08,
    Z = -0.02;
  w.pivot.egg = [X, 3.32, Z];
  w.part('egg', () =>
    w.at(X, Y, Z, -0.66, () => {
      const f = (u, v) => {
        const o = 0.34 + 0.86 * Math.sin(v * PI) ** 0.8,
          t = o + (2 * PI - 2 * o) * u,
          h = v * PI;
        return [Math.sin(t) * Math.sin(h) * 0.58, 0.1 + Math.cos(h) * 0.8, Math.cos(t) * Math.sin(h) * 0.52];
      };
      grid(w, 'wicker', 60, 40, f, { uvs: (u, v) => [u * 5, v * 4], tint: '#ffe6c4' });
      const rim = [];
      for (let i = 1; i < 40; i++) rim.push(f(0, i / 40));
      for (let i = 39; i > 0; i--) rim.push(f(1, i / 40));
      w.tube('wood', rim, 0.021, { closed: true, seg: 150, rs: 10, tint: '#a8713f' });
      cushion(w, 0, -0.44, 0.04, 0.78, 0.66, 0.26, '#2f6a94', { rx: PI / 2 });
      cushion(w, 0.02, -0.08, -0.25, 0.66, 0.56, 0.2, '#e2a03a', { rx: -0.28 });
      cushion(w, -0.22, -0.2, -0.06, 0.34, 0.32, 0.15, '#efe4d0', { rx: -0.4, ry: 0.7, rz: 0.3 });
      w.quad('knit', [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], {
        nu: 16,
        nv: 26,
        two: true,
        us: 4,
        vs: 8,
        tint: '#d8643c',
        tintBack: '#d8643c',
        bend: (p, u, v) => {
          const x = 0.16 + u * 0.26 + Math.sin(v * 5) * 0.015,
            t = v * 1.02;
          return t < 0.55
            ? V(x, -0.285 - 0.02 * Math.sin(u * 9), -0.16 + t * 0.82)
            : V(
                x + 0.02 * Math.sin(u * 9 + 1),
                -0.285 - (t - 0.55) * 1.05,
                0.29 + 0.045 * Math.sin((t - 0.55) * 5) + 0.018 * Math.sin(u * 14),
              );
        },
      });
      ring(w, 'metal', 0, 0.93, 0, 0.035, 0.009, { tint: '#c9a06a' });
      w.wire('metal', [0, 0.95, 0], [0, 2.24, 0], 0, 0.011, { tint: '#d8c8a8', cast: true });
    }),
  );
  rb(w, 'metal', X, 3.28, Z, 0.12, 0.05, 0.12, 0.01, { tint: '#8b97a8' });
}
function bed(w) {
  const X = -2.42,
    z0 = 0.4,
    L = 2.16,
    zc = z0 + L / 2;
  rb(w, 'wood', X, 0.02, zc, 0.98, 0.38, L, 0.015, { tint: '#d9b083', rs: 3 });
  for (const s of [-1, 1]) {
    rb(w, 'wood', X + 0.492, 0.07, zc + s * L * 0.245, 0.02, 0.27, L * 0.46, 0.008, { tint: '#ecc79a' });
    if (s < 0) rb(w, 'metal', X + 0.51, 0.23, zc + s * L * 0.245, 0.018, 0.016, 0.16, 0.006, { tint: '#d9a441' });
  }
  slab(w, 'knit', X, 0.4, zc, 0.95, 0.17, L - 0.05, 0.05, { tint: '#f4efe6', step: 0.05 });
  grid(
    w,
    'quilt',
    40,
    44,
    (u, v) => {
      const z = z0 + 0.74 + v * 1.4,
        s = u * 1.3,
        fold = Math.sin(v * 19 + 1) * 0.012 + Math.sin(v * 7) * 0.016,
        b = 0.955;
      if (s < b - 0.05)
        return [
          X - 0.45 + s,
          0.592 + 0.014 * Math.sin(s * 9 + v * 11) * Math.sin(v * 8) + (v < 0.1 ? 0.035 * Math.sin((1 - v / 0.1) * PI * 0.5) : 0),
          z,
        ];
      const t = Math.min(1, (s - b + 0.05) / 0.08),
        q = (t * PI) / 2;
      return s < b + 0.03
        ? [X - 0.45 + b - 0.05 + Math.sin(q) * 0.09 + fold * t, 0.592 - (1 - Math.cos(q)) * 0.05, z]
        : [X - 0.45 + b + 0.04 + fold + (s - b) * 0.05, 0.542 - (s - b - 0.03), z];
    },
    { out: 1, uvs: (u, v) => [u * 2.4, v * 2.6], tint: '#3f6f9e' },
  );
  cushion(w, X + 0.06, 0.66, z0 + 0.27, 0.74, 0.44, 0.19, '#f3ede2', { rx: -PI / 2 + 0.3 });
  cushion(w, X + 0.24, 0.7, z0 + 0.5, 0.42, 0.36, 0.15, '#e2a03a', { rx: -PI / 2 + 0.75, rz: 0.2 });
  w.at(X + 0.1, 0.612, z0 + 1.05, 0.5, () => {
    rb(w, 'paint', 0, 0, 0, 0.15, 0.022, 0.21, 0.003, { tint: '#d9623c' });
    rb(w, 'paint', 0.003, 0.004, 0, 0.148, 0.014, 0.204, 0.001, { tint: '#f6efe0', rs: 1 });
  });
  rb(w, 'wood', -2.8, 1.1, z0 + 0.2, 0.22, 0.03, 0.46, 0.008, { tint: '#d6b088' });
  w.at(-2.8, 1.13, z0 + 0.08, 0, () => {
    w.lathe(
      'paint',
      [
        [0, 0],
        [0.036, 0],
        [0.036, 0.008],
        [0.008, 0.016],
        [0.007, 0.13],
        [0, 0.13],
      ],
      0,
      0,
      0,
      { tint: '#e9edf2', seg: 24 },
    );
    w.lathe(
      'lamp',
      [
        [0.03, 0.2],
        [0.066, 0.12],
      ],
      0,
      0,
      0,
      { tint: '#ffcf92', seg: 28 },
    );
    w.lathe(
      'lamp',
      [
        [0.067, 0.1195],
        [0.0305, 0.2005],
      ],
      0,
      0,
      0,
      { tint: '#f7c890', seg: 28 },
    );
    w.halo(0, 0.15, 0, 0.3, '#ffb863', 0.45);
    w.lamp(0.02, 0.15, 0, '#ffc98a', 0.1, 0.05);
  });
  leafy(w, -2.8, 1.13, z0 + 0.33, 9, 0.13, 0.035, G2, { t: 0.9 });
  w.lathe(
    'gloss',
    [
      [0, 0],
      [0.035, 0],
      [0.045, 0.06],
      [0, 0.06],
    ],
    -2.8,
    1.128,
    z0 + 0.33,
    { tint: '#d8643c', seg: 22 },
  );
}
function kitchen(w) {
  const X = 2.6,
    zc = 1.36,
    L = 1.16;
  rb(w, 'paint', X + 0.02, 0.06, zc, 0.58, 0.8, L, 0.01, { tint: '#dfe8ea' });
  slab(w, 'wood', X - 0.005, 0.86, zc, 0.66, 0.04, L + 0.05, 0.014, { tint: '#e2b98a', step: 0.03 });
  for (const s of [-1, 1]) {
    rb(w, 'paint', X - 0.275, 0.1, zc + s * L * 0.245, 0.016, 0.7, L * 0.47, 0.006, { tint: '#5f8fa6' });
    w.sph('metal', X - 0.292, 0.66, zc + s * 0.06, 0.014, { tint: '#d9a441', ws: 12, hs: 8 });
  }
  const Y = 0.901;
  w.pivot.kettle = [2.62, Y, 1.02];
  w.part('kettle', () =>
    w.at(2.62, Y, 1.02, -2.14, () => {
      w.cyl('dark', 0, 0, 0, 0.085, 0.09, 0.016, { seg: 32, tint: '#5a6472' });
      w.lathe(
        'chrome',
        [
          [0, 0.018],
          [0.075, 0.018],
          [0.08, 0.035],
          [0.07, 0.12],
          [0.046, 0.165],
          [0.02, 0.172],
          [0, 0.172],
        ],
        0,
        0,
        0,
        { tint: '#e9c9a4', seg: 40 },
      );
      w.sph('dark', 0, 0.182, 0, 0.012, {});
      w.tube(
        'chrome',
        [
          [0.07, 0.075, 0],
          [0.112, 0.1, 0],
          [0.135, 0.15, 0],
        ],
        0.01,
        { tint: '#e9c9a4', rs: 10 },
      );
      w.tube(
        'dark',
        [
          [-0.055, 0.15, 0],
          [-0.105, 0.165, 0],
          [-0.115, 0.09, 0],
          [-0.078, 0.055, 0],
        ],
        0.008,
        { rs: 8, tint: '#5a6472' },
      );
      w.steam(0.14, 0.15, 0, 0.12, 0.36, '#dfeaf4', 0.34);
    }),
  );
  for (const [x, z, c, r] of [
    [2.44, 1.3, '#e9edf2', 0.4],
    [2.52, 1.42, '#e8a23a', 2.2],
  ])
    w.at(x, Y, z, r, () => {
      w.lathe(
        'gloss',
        [
          [0, 0],
          [0.028, 0],
          [0.036, 0.008],
          [0.038, 0.078],
          [0.035, 0.078],
          [0.033, 0.012],
          [0, 0.01],
        ],
        0,
        0,
        0,
        { tint: c, seg: 34 },
      );
      ring(w, 'gloss', 0.046, 0.042, 0, 0.02, 0.0045, { tint: c, seg: 24 });
    });
  w.at(2.6, Y, 1.68, 0, () => {
    w.lathe(
      'gloss',
      [
        [0, 0],
        [0.05, 0],
        [0.055, 0.01],
        [0.125, 0.06],
        [0.12, 0.062],
        [0.045, 0.016],
        [0, 0.014],
      ],
      0,
      0,
      0,
      { tint: '#3a6f98', seg: 40 },
    );
    for (const [x, y, z] of [
      [0, 0.042, 0],
      [0.058, 0.055, 0.012],
      [-0.05, 0.056, 0.026],
      [0.004, 0.058, -0.056],
      [0.018, 0.06, 0.06],
      [0.006, 0.1, 0.006],
    ]) {
      w.sph('paint', x, y, z, 0.034, { sy: 0.84, tint: '#f08a24', ws: 20, hs: 14 });
      w.sph('paint', x, y + 0.028, z, 0.005, { tint: '#4c7a3c', ws: 6, hs: 5 });
    }
  });
  w.at(2.8, 1.42, zc, -PI / 2, () => {
    rb(w, 'wood', 0, 0, 0, 1.0, 0.032, 0.2, 0.008, { tint: '#d6b088' });
    w.box('soft', 0, -0.006, 0.06, 0.9, 0.005, 0.01, { tint: '#ffd8a0' });
    w.panel(0, -0.012, 0.05, 0.85, 0.05, '#ffc880', 4.2, { rx: PI / 2 });
    const jar = (x, c, h, r = 0.042) => {
      w.lathe(
        'gloss',
        [
          [0, 0.004],
          [r * 0.9, 0.004],
          [r * 0.92, h * 0.72],
          [0, h * 0.72],
        ],
        x,
        0.032,
        0,
        { tint: c, seg: 24 },
      );
      w.lathe(
        'glass',
        [
          [0, 0],
          [r, 0],
          [r, h],
          [r * 0.8, h + 0.008],
        ],
        x,
        0.032,
        0,
        { seg: 28 },
      );
      w.cyl('wood', x, 0.032 + h, 0, r * 0.85, r * 0.85, 0.02, { tint: '#a8713f', seg: 24 });
    };
    jar(-0.38, '#5b3a24', 0.13);
    jar(-0.27, '#9fb86a', 0.11);
    jar(-0.16, '#e6cf9a', 0.15);
    jar(-0.05, '#b5542f', 0.1);
    w.lathe(
      'gloss',
      [
        [0, 0],
        [0.04, 0],
        [0.052, 0.05],
        [0.03, 0.1],
        [0.034, 0.13],
        [0.026, 0.13],
        [0, 0.1],
      ],
      0.12,
      0.032,
      0,
      { tint: '#e9edf2', seg: 28 },
    );
    leafy(w, 0.12, 0.15, 0, 9, 0.16, 0.04, G1, { t: 0.8 });
    for (let i = 0; i < 3; i++)
      w.lathe(
        'gloss',
        [
          [0, 0],
          [0.03, 0],
          [0.05, 0.035],
          [0.047, 0.036],
          [0.027, 0.006],
          [0, 0.005],
        ],
        0.33,
        0.032 + i * 0.016,
        0,
        { tint: ['#e9edf2', '#6fa3c2', '#e9edf2'][i], seg: 30 },
      );
  });
  // helmet: the way out
  w.at(2.9, 1.52, 2.1, -PI / 2, () => {
    rod(w, 'wood', 0, 0, -0.02, 0.17, 0.17, 0.03, { tint: '#a8713f', seg: 40 });
    stick(w, 'metal', [0, -0.03, 0], [0, 0.03, 0.16], 0.014, { tint: '#aab4c0' });
  });
  w.pivot.helmet = [2.7, 1.5, 2.1];
  w.part('helmet', () => w.at(2.7, 1.5, 2.1, -PI / 2 + 0.25, () => helmet(w)));
}
export const helmet = w => {
  w.sph('gloss', 0, 0.06, -0.015, 0.158, { tint: '#f1f3f5', ws: 40, hs: 28, sy: 1.02 });
  w.put('visor', new THREE.SphereGeometry(0.152, 40, 24, 0, PI, 0.56, 1.34), place(0, 0.055, 0.012, 0, 0, 0, 1, 1.02, 1.04));
  ring(w, 'metal', 0, -0.075, -0.01, 0.118, 0.017, { rx: PI / 2, tint: '#c9d0d8', seg: 44, rs: 10 });
  for (const s of [-1, 1]) {
    w.at(s * 0.155, 0.055, 0.0, (s * PI) / 2, () => {
      rod(w, 'gloss', 0, 0, 0, 0.04, 0.036, 0.022, { tint: '#e2742c', seg: 26 });
    });
    rb(w, 'gloss', s * 0.118, 0.165, 0.03, 0.034, 0.026, 0.06, 0.01, { tint: '#d9dee4', rs: 3 });
    w.at(s * 0.118, 0.178, 0.062, 0, () => rod(w, 'soft', 0, 0, 0, 0.009, 0.009, 0.004, { tint: '#cfeaff', seg: 14 }));
  }
  rb(w, 'gloss', 0, 0.195, -0.1, 0.05, 0.018, 0.12, 0.008, { tint: '#e2742c', rs: 3 });
};
function garden(w) {
  const X0 = -2.26,
    X1 = -0.52,
    Z = 4.1,
    xc = (X0 + X1) / 2,
    L = X1 - X0;
  for (const x of [X0, X1]) for (const z of [Z - 0.17, Z + 0.17]) rb(w, 'dark', x, 0, z, 0.028, 2.24, 0.028, 0.005, { tint: '#6a5a4c' });
  [0.3, 0.96, 1.62].forEach((y, k) => {
    rb(w, 'wood', xc, y, Z, L + 0.03, 0.034, 0.4, 0.008, { tint: '#d6b088' });
    flat(w, 'wood', X0, X1, y + 0.0346, Z - 0.19, Z + 0.19, { nu: 60, nv: 14, us: 2, vs: 0.5, tint: '#d6b088' });
    rb(w, 'dark', xc, y + 0.6, Z + 0.02, L - 0.06, 0.026, 0.1, 0.008, { tint: '#8b97a8' });
    w.box('grow', xc, y + 0.594, Z + 0.02, L - 0.14, 0.006, 0.05, { tint: k === 1 ? '#ffe9c8' : '#ffd7e6' });
    w.panel(xc, y + 0.588, Z + 0.02, L - 0.14, 0.06, k === 1 ? '#fff0d8' : '#ffd0e4', k === 1 ? 4.6 : 3.2, { rx: PI / 2 });
    w.halo(xc, y + 0.56, Z - 0.1, 0.9, k === 1 ? '#ffe0b0' : '#ff9fce', 0.05);
  });
  // three things that are kept alive: the skills
  dome(w, xc - 0.56, 0.995, Z - 0.02, 0.155, 0.46, () => {
    stick(w, 'paint', [0, 0.04, 0], [0.01, 0.17, 0], 0.006, { tint: '#6fa552' });
    leafy(w, 0.01, 0.15, 0, 4, 0.13, 0.075, G2, { t: 1.0, h: 1.2 });
    w.sph('soft', 0.012, 0.235, 0, 0.016, { tint: '#fff2b8', ws: 14, hs: 10 });
    w.halo(0.012, 0.235, 0, 0.16, '#ffe48a', 0.5);
  });
  dome(w, xc, 0.995, Z - 0.02, 0.175, 0.46, () => {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566;
      leafy(
        w,
        Math.sin(a) * 0.085,
        0.048,
        Math.cos(a) * 0.085,
        6,
        0.1,
        0.034,
        [G1, G2, G3, ['#c98ab8', '#e0a8cc', '#a86a98'], ['#d9a441', '#e8c06a', '#b9822c']][i],
        { t: 0.7, a },
      );
    }
    leafy(w, 0, 0.048, 0, 9, 0.24, 0.04, ['#e9edf2', '#cfd8de', '#b9c6cc'], { t: 0.42 });
  });
  dome(w, xc + 0.56, 0.995, Z - 0.02, 0.165, 0.46, () => {
    w.tube(
      'wood',
      [
        [0, 0.04, 0],
        [0.02, 0.09, 0.01],
        [-0.025, 0.14, 0],
        [0.015, 0.19, -0.01],
        [0.02, 0.235, 0],
      ],
      0.011,
      { tint: '#7d5232', rs: 8 },
    );
    w.tube(
      'wood',
      [
        [-0.02, 0.13, 0],
        [-0.07, 0.165, 0.01],
      ],
      0.006,
      { tint: '#7d5232' },
    );
    for (const [x, y, z, r] of [
      [0.02, 0.262, 0, 0.062],
      [-0.075, 0.185, 0.01, 0.04],
      [0.055, 0.215, 0.02, 0.036],
    ])
      w.put('leafm', blob([ell([x, y, z], [r, r * 0.55, r])], [], 0.01), null, { tint: '#5f9a52' });
  });
  const r = rng(31);
  for (let i = 0; i < 6; i++) {
    const x = X0 + 0.18 + (i * (L - 0.36)) / 5;
    w.lathe(
      'gloss',
      [
        [0, 0],
        [0.045, 0],
        [0.06, 0.085],
        [0.052, 0.085],
        [0, 0.07],
      ],
      x,
      1.655,
      Z,
      { tint: ['#d8643c', '#e9edf2', '#e8a23a', '#6fa3c2', '#e9edf2', '#d8643c'][i], seg: 24 },
    );
    leafy(w, x, 1.72, Z, 11, 0.16 + r() * 0.1, 0.045, [G1, G3, G2][i % 3], { t: 0.55 + r() * 0.8, a: i });
  }
  rb(w, 'paint', xc, 0.335, Z, L - 0.1, 0.1, 0.3, 0.015, { tint: '#e9edf2' });
  flat(w, 'stone', X0 + 0.08, X1 - 0.08, 0.43, Z - 0.13, Z + 0.13, { nu: 20, nv: 4, tint: '#5a463a' });
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 2; j++)
      leafy(
        w,
        X0 + 0.16 + (i * (L - 0.32)) / 8,
        0.43,
        Z - 0.06 + j * 0.12,
        7,
        0.12 + r() * 0.05,
        0.055,
        i % 3 === 2 ? ['#b5542f', '#8f3f3f', '#c97a5a'] : G2,
        { t: 0.9, a: i + j * 2 },
      );
}
function music(w) {
  const X = 0.92,
    Z = 4.05,
    L = 1.62;
  for (const s of [-1, 1])
    for (const z of [-0.18, 0.18])
      stick(w, 'wood', [X + s * (L / 2 - 0.1), 0, Z + z], [X + s * (L / 2 - 0.14), 0.16, Z + z * 0.9], 0.017, { tint: '#a8713f' });
  rb(w, 'wood', X, 0.15, Z, L, 0.46, 0.5, 0.012, { tint: '#c08a58', rs: 3 });
  for (let i = 0; i < 3; i++) {
    const x = X - L / 3 + (i * L) / 3;
    grid(w, 'slat', 6, 6, (u, v) => [x + (u - 0.5) * (L / 3 - 0.05), 0.19 + v * 0.38, Z - 0.252], {
      out: 1,
      uvs: (u, v) => [u * 0.9, v * 0.6],
      tint: '#e9c79c',
    });
    w.sph('metal', x + 0.19, 0.4, Z - 0.262, 0.011, { tint: '#d9a441', ws: 10, hs: 8 });
  }
  slab(w, 'wood', X, 0.605, Z, L + 0.02, 0.022, 0.52, 0.008, { tint: '#d9a878', step: 0.03 });
  const Y = 0.628;
  w.at(X - 0.4, Y, Z, 0, () => {
    rb(w, 'wood', 0, 0.012, 0, 0.46, 0.06, 0.36, 0.012, { tint: '#8a5f3c', rs: 3 });
    rb(w, 'gloss', 0, 0.07, 0, 0.45, 0.008, 0.35, 0.004, { tint: '#e9e4da' });
    for (const [x, z] of [
      [-0.19, -0.14],
      [0.19, -0.14],
      [-0.19, 0.14],
      [0.19, 0.14],
    ])
      w.cyl('dark', x, 0, z, 0.02, 0.022, 0.014, { seg: 16 });
    w.at(0.165, 0.078, 0.1, 0, () => {
      w.cyl('metal', 0, 0, 0, 0.024, 0.026, 0.03, { tint: '#aab4c0', seg: 24 });
    });
    w.at(0.16, 0.078, -0.12, 0, () => w.cyl('eye', 0, 0, 0, 0.006, 0.006, 0.004, { tint: '#ff8a5a', seg: 12 }));
  });
  const dx = X - 0.455,
    dy = Y + 0.08;
  w.pivot.disc = [dx, dy, Z];
  w.pivot.arm = [X - 0.235, Y + 0.112, Z + 0.1];
  w.part('disc', () => {
    w.cyl('metal', dx, dy, Z, 0.15, 0.152, 0.01, { tint: '#aab4c0', seg: 56 });
    w.lathe(
      'gloss',
      [
        [0, 0.0135],
        [0.045, 0.0135],
        [0.0455, 0.013],
        [0.146, 0.013],
        [0.147, 0.011],
      ],
      dx,
      dy,
      Z,
      { tint: '#15161b', seg: 64 },
    );
    w.put('print', new THREE.CircleGeometry(0.047, 36), place(dx, dy + 0.0142, Z, -PI / 2), {
      tint: '#ffffff',
      uv: pic(w, 220, 220, (g, a) => {
        g.fillStyle = '#e2742c';
        g.fillRect(0, 0, a, a);
        g.fillStyle = '#f6e7cc';
        g.beginPath();
        g.arc(a / 2, a / 2, 44, 0, 7);
        g.fill();
        txt(g, 'FAR SIDE', a / 2, 48, 25, '#fff3df', { w: 700 });
        txt(g, '33 1/3', a / 2, 176, 21, '#fff3df', { w: 600 });
        g.fillStyle = '#20262f';
        g.beginPath();
        g.arc(a / 2, a / 2, 6, 0, 7);
        g.fill();
      }),
    });
  });
  w.part('arm', () => {
    stick(w, 'metal', [X - 0.235, Y + 0.112, Z + 0.1], [X - 0.275, Y + 0.104, Z - 0.115], 0.0045, { tint: '#d8dee6', seg: 10 });
    rb(w, 'dark', X - 0.278, Y + 0.096, Z - 0.128, 0.018, 0.012, 0.032, 0.003, {});
    w.cyl('metal', X - 0.228, Y + 0.1, Z + 0.135, 0.014, 0.014, 0.024, { tint: '#8b97a8', seg: 18 });
  });
  for (const s of [0, 1])
    w.at(X + 0.22 + s * 0.36, Y, Z + 0.04, s ? 0.16 : -0.1, () => {
      rb(w, 'wood', 0, 0, 0, 0.2, 0.31, 0.2, 0.01, { tint: '#8a5f3c', rs: 3 });
      rb(w, 'dark', 0, 0.012, -0.1, 0.18, 0.286, 0.006, 0.004, { tint: '#39414d' });
      w.at(0, 0.105, -0.104, PI, () => {
        ring(w, 'dark', 0, 0, 0, 0.064, 0.008, { seg: 36, tint: '#6a7482' });
        w.put('gloss', new THREE.SphereGeometry(0.06, 28, 8, 0, 2 * PI, 0, 0.9), place(0, 0, -0.034, PI / 2), { tint: '#d9a441' });
      });
      w.at(0, 0.232, -0.104, PI, () => {
        ring(w, 'dark', 0, 0, 0, 0.026, 0.005, { seg: 28, tint: '#6a7482' });
        w.sph('gloss', 0, 0, -0.004, 0.018, { tint: '#d9a441', ws: 16, hs: 12 });
      });
    });
  // records standing in a box on the floor
  w.at(0.02, 0, 3.86, 0.18, () => {
    rb(w, 'wood', 0, 0, 0, 0.36, 0.2, 0.3, 0.008, { tint: '#d9b083' });
    ['#d8643c', '#2f6a94', '#e9dcc4', '#e8a23a', '#3f8f88', '#5a5f9c', '#e9edf2'].forEach((c, i) =>
      rb(w, 'paint', 0, 0.06, -0.11 + i * 0.035, 0.3, 0.3, 0.006, 0.001, { tint: c, rx: -0.06 - i * 0.02, rs: 1 }),
    );
  });
  // three patches for three finished courses, a clock, a drawn chart of the sky
  const patch = (x, y, c, c2, t1, t2, art) => {
    w.at(x, y, 4.335, PI, () => {
      rod(w, 'wood', 0, 0, 0, 0.178, 0.172, 0.014, { tint: '#8a5f3c', seg: 44 });
      w.put('patchm', new THREE.CircleGeometry(0.158, 44), place(0, 0, 0.0152), {
        tint: '#ffffff',
        uv: pic(w, 420, 420, (g, a) => {
          const o = a / 2;
          g.fillStyle = c2;
          g.fillRect(0, 0, a, a);
          g.fillStyle = c;
          g.beginPath();
          g.arc(o, o, a * 0.455, 0, 7);
          g.fill();
          g.strokeStyle = '#f6e7cc';
          g.lineWidth = 7;
          g.beginPath();
          g.arc(o, o, a * 0.45, 0, 7);
          g.stroke();
          g.lineWidth = 3;
          g.setLineDash([9, 6]);
          g.beginPath();
          g.arc(o, o, a * 0.47, 0, 7);
          g.stroke();
          g.setLineDash([]);
          const round = (s, r, y, k) => {
            g.font = '700 33px RHM, monospace';
            g.fillStyle = '#f6e7cc';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            const st = 0.148 * k,
              a0 = (-(s.length - 1) / 2) * st;
            [...s].forEach((q, i) => {
              g.save();
              g.translate(o, o);
              g.rotate(a0 + i * st + (k > 0 ? 0 : 0));
              g.translate(0, y);
              if (k < 0) g.rotate(0);
              g.fillText(q, 0, 0);
              g.restore();
            });
          };
          round(t1, 0, -a * 0.375, 1);
          round(t2, 0, a * 0.378, -1);
          g.save();
          g.beginPath();
          g.arc(o, o, a * 0.3, 0, 7);
          g.clip();
          art(g, o, a);
          g.restore();
        }),
      });
    });
  };
  const st = (g, o, n, s) => {
    const r = rng(s);
    g.fillStyle = '#fff6e0';
    for (let i = 0; i < n; i++) {
      g.beginPath();
      g.arc(o + (r() - 0.5) * 240, o + (r() - 0.5) * 240, 0.8 + r() * 1.8, 0, 7);
      g.fill();
    }
  };
  patch(1.32, 1.8, '#2a4f78', '#1c3450', 'AI INFRA', 'DEC 2026', (g, o) => {
    g.fillStyle = '#14263c';
    g.fillRect(0, 0, 999, 999);
    st(g, o, 30, 1);
    g.fillStyle = '#e8a23a';
    for (let i = 0; i < 3; i++) {
      g.fillRect(o - 70 + i * 50, o - 34 + i * 10, 40, 120);
      g.fillStyle = '#ffd98a';
      for (let k = 0; k < 4; k++) g.fillRect(o - 62 + i * 50, o - 24 + i * 10 + k * 18, 24, 6);
      g.fillStyle = '#e8a23a';
    }
  });
  patch(0.92, 1.8, '#8f3f2c', '#5f2a1e', 'NETWORK', 'STORAGE', (g, o) => {
    g.fillStyle = '#2a1512';
    g.fillRect(0, 0, 999, 999);
    st(g, o, 26, 2);
    g.strokeStyle = '#f0b45a';
    g.lineWidth = 6;
    const p = [
      [-70, 30],
      [-20, -46],
      [44, -10],
      [70, 52],
      [-8, 50],
    ];
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [4, 1],
      [4, 2],
    ]) {
      g.beginPath();
      g.moveTo(o + p[a][0], o + p[a][1]);
      g.lineTo(o + p[b][0], o + p[b][1]);
      g.stroke();
    }
    g.fillStyle = '#fff0cf';
    for (const q of p) {
      g.beginPath();
      g.arc(o + q[0], o + q[1], 13, 0, 7);
      g.fill();
    }
  });
  patch(0.52, 1.8, '#2c6f68', '#1c4a46', 'KUBERNETES', 'ENGINE', (g, o) => {
    g.fillStyle = '#10302e';
    g.fillRect(0, 0, 999, 999);
    st(g, o, 26, 3);
    g.translate(o, o);
    g.strokeStyle = '#f6e7cc';
    g.lineWidth = 9;
    g.beginPath();
    g.arc(0, 0, 62, 0, 7);
    g.stroke();
    for (let i = 0; i < 7; i++) {
      g.rotate((2 * PI) / 7);
      g.beginPath();
      g.moveTo(0, -14);
      g.lineTo(0, -84);
      g.stroke();
    }
    g.fillStyle = '#f0b45a';
    g.beginPath();
    g.arc(0, 0, 17, 0, 7);
    g.fill();
  });
  w.at(1.92, 2.05, 4.335, PI, () => {
    ring(w, 'wood', 0, 0, 0.02, 0.165, 0.018, { tint: '#8a5f3c', seg: 48 });
    w.put('patchm', new THREE.CircleGeometry(0.147, 44), place(0, 0, 0.024), {
      uv: pic(w, 380, 380, (g, a) => {
        const o = a / 2;
        g.fillStyle = '#f6efe0';
        g.fillRect(0, 0, a, a);
        for (let i = 0; i < 60; i++) {
          g.save();
          g.translate(o, o);
          g.rotate((i * PI) / 30);
          g.fillStyle = i % 5 ? '#8a94a0' : '#2b333f';
          g.fillRect(-1.5, -o + 14, i % 5 ? 2 : 5, i % 5 ? 9 : 20);
          g.restore();
        }
        txt(g, 'TAIPEI', o, o + 66, 27, '#2b333f', { w: 700 });
      }),
    });
  });
  w.pivot.hour = w.pivot.min = [1.92, 2.05, 4.31];
  w.part('hour', () => rb(w, 'dark', 1.92, 2.04, 4.3055, 0.012, 0.08, 0.003, 0.001, { rs: 1 }));
  w.part('min', () => rb(w, 'gloss', 1.92, 2.04, 4.301, 0.007, 0.122, 0.003, 0.001, { rs: 1, tint: '#e2742c' }));
  w.at(0.92, 2.5, 4.338, PI, () => {
    rb(w, 'wood', 0, -0.32, 0.004, 1.22, 0.64, 0.016, 0.004, { tint: '#8a5f3c' });
    w.card('patchm', 0, 0, 0.0135, 1.16, 0.58, {
      nu: 16,
      nv: 8,
      uv: pic(w, 900, 450, (g, a, b) => {
        const k = g.createLinearGradient(0, 0, 0, b);
        k.addColorStop(0, '#0f2238');
        k.addColorStop(1, '#1d3b57');
        g.fillStyle = k;
        g.fillRect(0, 0, a, b);
        const r = rng(77);
        g.strokeStyle = 'rgba(190,214,236,.28)';
        g.lineWidth = 1.5;
        for (let i = 1; i < 5; i++) {
          g.beginPath();
          g.arc(a * 0.5, b * 1.25, i * 120, 0, 7);
          g.stroke();
        }
        for (let i = -5; i <= 5; i++) {
          g.beginPath();
          g.moveTo(a * 0.5, b * 1.25);
          g.lineTo(a * 0.5 + i * 170, -40);
          g.stroke();
        }
        g.fillStyle = '#ffeccb';
        for (let i = 0; i < 240; i++) {
          g.globalAlpha = 0.3 + r() * 0.7;
          g.beginPath();
          g.arc(r() * a, r() * b, 0.6 + r() ** 5 * 4, 0, 7);
          g.fill();
        }
        g.globalAlpha = 1;
        const L = [
          [180, 210],
          [250, 160],
          [322, 176],
          [378, 236],
          [470, 250],
          [486, 330],
          [392, 318],
          [378, 236],
        ];
        g.strokeStyle = '#ffb45a';
        g.lineWidth = 3;
        g.beginPath();
        L.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
        g.stroke();
        g.fillStyle = '#fff6e0';
        for (const p of L) {
          g.beginPath();
          g.arc(p[0], p[1], 6, 0, 7);
          g.fill();
        }
        txt(g, 'Not mapped yet', 660, 130, 42, '#ffb45a', { f: 'HAND' });
        g.setLineDash([10, 9]);
        g.strokeStyle = '#ffb45a';
        g.beginPath();
        g.ellipse(660, 232, 120, 66, 0, 0, 7);
        g.stroke();
        txt(g, '?', 660, 238, 86, '#ffb45a', { f: 'HAND' });
      }),
    });
  });
}
// a door leaf standing across x, with a round window you can look through. sides: -1 faces the room, 1 faces outside
export function leaf(w, m, x0, x1, y0, y1, z, W, cy, r, o = {}) {
  const a = r + 0.075,
    h = W / 2,
    T = { tint: o.tint },
    face = (x, s, nu, nv, f) =>
      grid(
        w,
        m,
        nu,
        nv,
        (u, v) => {
          const [p, y] = f(u, v);
          return [x, y, z - s * p];
        },
        T,
      ),
    n = o.n || 1;
  for (const s of o.sides || [-1, 1]) {
    const x = s < 0 ? x0 : x1,
      q = (p0, p1, a0, a1, nu, nv) => face(x, s, nu * n, nv * n, (u, v) => [p0 + (p1 - p0) * u, a0 + (a1 - a0) * v]);
    q(-h, h, y0, cy - a, 14, 16);
    q(-h, h, cy + a, y1, 14, 5);
    q(-h, -a, cy - a, cy + a, 5, 8);
    q(a, h, cy - a, cy + a, 5, 8);
    face(x, s, 48, 4, (u, v) => {
      const t = -2 * PI * u + PI / 4,
        c = Math.cos(t),
        d = Math.sin(t),
        k = a / Math.max(Math.abs(c), Math.abs(d)),
        R = r + (k - r) * v;
      return [c * R, cy + d * R];
    });
  }
  if (o.rim !== false)
    grid(
      w,
      m,
      40,
      1,
      (u, v) => {
        const t = u * 2 * PI;
        return [x0 + (x1 - x0) * v, cy + r * Math.sin(t), z + r * Math.cos(t)];
      },
      T,
    );
  for (const s of [-1, 1]) grid(w, m, 2, 12, (u, v) => [s > 0 ? x1 + (x0 - x1) * u : x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z + s * h], T);
  grid(w, m, 8, 1, (u, v) => [x0 + (x1 - x0) * v, y1, z - h + W * u], T);
  grid(w, m, 8, 1, (u, v) => [x1 + (x0 - x1) * v, y0, z - h + W * u], T);
}
function door(w) {
  const uw = 0.2281,
    uf = 0.1027;
  w.panel(2.64, 2.365, D.z, 0.9, 0.08, '#ffe2bc', 11, { ry: PI / 2, rx: 1.15 });
  rb(w, 'dark', 2.7, 2.41, D.z, 0.16, 0.05, 0.96, 0.012, { tint: '#8b97a8', rz: -0.4 });
  w.box('soft', 2.655, 2.395, D.z, 0.06, 0.012, 0.9, { tint: '#ffe2bc', rz: -0.4 });
  const X = 2.9,
    h = D.h,
    z = D.z,
    W = D.w;
  for (const s of [-1, 1]) {
    rb(w, 'paint', X, 0, z + s * (W / 2 + 0.065), 0.3, h + 0.13, 0.13, 0.02, { tint: '#d2d8de', rs: 3 });
    rb(w, 'dark', X - 0.155, 0.02, z + s * (W / 2 + 0.012), 0.012, h, 0.02, 0.004, { tint: '#39414d' });
    w.box('soft', X - 0.152, 0.25, z + s * (W / 2 + 0.072), 0.006, 1.6, 0.012, { tint: '#ffb45a' });
  }
  rb(w, 'paint', X, h, z, 0.3, 0.15, W + 0.26, 0.02, { tint: '#d2d8de', rs: 3 });
  rb(w, 'dark', X, -0.004, z, 0.32, 0.02, W, 0.004, { tint: '#6a7482' });
  for (const s of [-1, 1])
    for (const f of [0, 1])
      grid(
        w,
        'wood',
        12,
        2,
        (u, v) => {
          const c = cut(uf + (uw - uf) * u * 0.9),
            q = f === (s > 0 ? 1 : 0) ? v : 1 - v,
            x0 = Math.abs(c[0]) - 0.004;
          return [x0 + (2.86 - x0) * q, c[1] - 0.004, H.z0 + ((s < 0 ? 51 : 68) * (H.z1 - H.z0)) / 80];
        },
        { tint: '#b07c4c' },
      );
  // the piece of floor in front of the door, with a tread on it
  flat(w, 'floor', 2.4, 2.78, -0.001, z - 0.7, z + 0.7, { nu: 10, nv: 28, us: 0.38 / 1.5, vs: 1.4 / 1.5, tint: '#ffeeda' });
  rb(w, 'dark', 2.575, 0, z, 0.3, 0.012, 1.06, 0.004, { tint: '#6a7482' });
  for (let i = 0; i < 5; i++) rb(w, 'dark', 2.475 + i * 0.05, 0.01, z, 0.014, 0.008, 0.98, 0.002, { tint: '#aab4c0' });
  w.card('scr', X - 0.152, h + 0.078, z, 0.52, 0.085, {
    ry: -PI / 2,
    uv: pic(w, 420, 69, (g, a, b) => {
      g.fillStyle = '#12161c';
      g.fillRect(0, 0, a, b);
      txt(g, 'OUTSIDE', a / 2, b * 0.56, 46, '#ffb45a', { w: 700 });
    }),
  });
  w.pivot.doorIn = [0, 0, 0];
  w.part('doorIn', () => {
    leaf(w, 'gloss', 3.0025, 3.0575, 0.012, h + 0.002, z, W + 0.02, 1.52, 0.185, { tint: '#e6e9ec' });
    w.at(3.0575, 0, z, PI / 2, () => ring(w, 'metal', 0, 1.52, 0.004, 0.19, 0.02, { tint: '#8b97a8', seg: 44 }));
    w.at(3.0, 0, z, -PI / 2, () => {
      ring(w, 'metal', 0, 1.52, 0.004, 0.19, 0.02, { tint: '#8b97a8', seg: 44 });
      w.put('glass', new THREE.CircleGeometry(0.187, 36), place(0, 1.52, -0.02));
      for (let i = 0; i < 2; i++) rb(w, 'dark', 0, 0.3 + i * 0.36, 0.004, 0.84, 0.012, 0.006, 0.002, { tint: '#8b97a8' });
      rb(w, 'metal', -0.36, 0.92, 0.035, 0.03, 0.34, 0.03, 0.01, { tint: '#d9a441', rs: 3 });
      for (const y of [0.96, 1.22]) rb(w, 'metal', -0.36, y, 0.012, 0.02, 0.02, 0.05, 0.004, { tint: '#d9a441' });
      w.card('print', 0.12, 0.98, 0.0046, 0.56, 0.2, {
        nu: 6,
        nv: 3,
        tint: '#ffffff',
        uv: pic(w, 420, 150, (g, a, b) => {
          g.fillStyle = '#e8eaec';
          g.fillRect(0, 0, a, b);
          for (let i = -2; i < 14; i++) {
            g.fillStyle = '#e2742c';
            g.beginPath();
            g.moveTo(i * 38, b);
            g.lineTo(i * 38 + 19, b);
            g.lineTo(i * 38 + 41, b - 22);
            g.lineTo(i * 38 + 22, b - 22);
            g.fill();
          }
          txt(g, 'Helmet first.', a / 2, 62, 52, '#2b333f', { f: 'HAND' });
        }),
      });
    });
  });
  // the small room between inside and outside
  const L = H.lock,
    a = L.x0 + 0.06,
    b = L.x1 - 0.04,
    z0 = z - L.hz,
    z1 = z + L.hz,
    hh = L.h,
    n = 26;
  grid(w, 'panel', n, 22, (u, v) => [a + (b - a) * u, hh * v, z0], { uvs: (u, v) => [u * 1.4, v * 1.5], tint: '#e8eef4' });
  grid(w, 'panel', n, 22, (u, v) => [b + (a - b) * u, hh * v, z1], { uvs: (u, v) => [u * 1.4 + 0.3, v * 1.5], tint: '#e8eef4' });
  flat(w, 'dark', a, b, 0.002, z0, z1, { nu: 24, nv: 18, tint: '#7a8492' });
  grid(w, 'panel', n, 14, (u, v) => [a + (b - a) * u, hh, z0 + (z1 - z0) * v], { uvs: (u, v) => [u * 1.4, v], tint: '#e8eef4' });
  for (const x of [a + 0.012, b - 0.012])
    for (const s of [-1, 1]) rb(w, 'paint', x, 0, z + s * (W / 2 + 0.14), 0.02, hh, 0.28, 0.004, { tint: '#cfd6dd' });
  for (const x of [a + 0.012, b - 0.012]) rb(w, 'paint', x, h, z, 0.02, hh - h, W + 0.1, 0.004, { tint: '#cfd6dd' });
  for (let i = 0; i < 9; i++) rb(w, 'dark', a + 0.18 + i * 0.225, 0.004, z, 0.03, 0.012, 1.4, 0.003, { tint: '#aab4c0' });
  for (const s of [-1, 1]) {
    pipe(
      w,
      'metal',
      [
        [a + 0.3, 1.12, z + s * (L.hz - 0.01)],
        [a + 0.3, 1.12, z + s * (L.hz - 0.08)],
        [b - 0.5, 1.12, z + s * (L.hz - 0.08)],
        [b - 0.5, 1.12, z + s * (L.hz - 0.01)],
      ],
      0.015,
      { tint: '#d9a441', R: 0.04 },
    );
    w.box('soft', (a + b) / 2, hh - 0.02, z + s * 0.62, 1.5, 0.012, 0.05, { tint: '#e6f2ff' });
    w.panel((a + b) / 2, hh - 0.03, z + s * 0.62, 1.5, 0.08, '#eaf2ff', 4.6, { rx: PI / 2 });
  }
  w.at(b - 0.35, hh - 0.02, z, 0, () => {
    w.cyl('dark', 0, -0.03, 0, 0.07, 0.07, 0.03, { seg: 28, tint: '#6a7482' });
    w.sph('amber', 0, -0.045, 0, 0.052, { tint: '#ffa02a', ws: 20, hs: 14 });
  });
  w.card('print', a + 0.95, 1.62, z0 + 0.006, 0.52, 0.4, {
    nu: 8,
    nv: 6,
    tint: '#ffffff',
    uv: pic(w, 520, 400, (g, a, b) => {
      g.fillStyle = '#f6efe0';
      g.fillRect(0, 0, a, b);
      g.fillStyle = '#e2742c';
      g.fillRect(0, 0, a, 66);
      txt(g, 'BEFORE YOU GO', a / 2, 36, 36, '#fff6e6', { w: 700 });
      ['Helmet', 'Curiosity', 'A towel'].forEach((s, i) => {
        g.strokeStyle = '#2b333f';
        g.lineWidth = 5;
        g.strokeRect(64, 104 + i * 94, 46, 46);
        txt(g, s, 146, 129 + i * 94, 50, '#2b333f', { f: 'HAND', a: 'left' });
        if (i < 2) {
          g.strokeStyle = '#d8643c';
          g.lineWidth = 9;
          g.beginPath();
          g.moveTo(70, 126 + i * 94);
          g.lineTo(86, 144 + i * 94);
          g.lineTo(122, 92 + i * 94);
          g.stroke();
        }
      });
    }),
  });
  w.pivot.doorOut = [0, 0, 0];
  w.part('doorOut', () => {
    leaf(w, 'gloss', 5.08, 5.125, 0.012, h + 0.012, z, W + 0.06, 1.52, 0.185, { tint: '#e6e9ec', sides: [-1] });
    w.at(5.078, 0, z, -PI / 2, () => {
      ring(w, 'metal', 0, 1.52, 0.004, 0.19, 0.02, { tint: '#8b97a8', seg: 44 });
      w.put('glass', new THREE.CircleGeometry(0.187, 36), place(0, 1.52, -0.02));
      w.box('soft', 0, 0.6, 0.003, 0.7, 0.02, 0.004, { tint: '#ffb45a' });
    });
  });
  // light switch, fire bottle, a suit with nobody in it
  w.at(2.925, 1.16, 2.13, -PI / 2, () => {
    rb(w, 'gloss', 0, -0.06, 0, 0.085, 0.12, 0.016, 0.008, { tint: '#f1f3f5', rs: 3 });
    rb(w, 'gloss', 0, -0.018, 0.01, 0.03, 0.042, 0.016, 0.005, { tint: '#d9a441', rx: -0.2 });
    w.sph('eye', 0, 0.04, 0.01, 0.004, { tint: '#ffb45a', ws: 8, hs: 6 });
  });
  w.at(2.62, 0, 3.7, 0, () => {
    w.lathe(
      'gloss',
      [
        [0, 0],
        [0.062, 0],
        [0.066, 0.02],
        [0.066, 0.34],
        [0.03, 0.41],
        [0.022, 0.43],
        [0, 0.43],
      ],
      0,
      0,
      0,
      { tint: '#cf3a26', seg: 30 },
    );
    w.cyl('dark', 0, 0.43, 0, 0.02, 0.02, 0.05, { seg: 14 });
    w.tube(
      'dark',
      [
        [0, 0.46, 0],
        [-0.07, 0.44, 0.02],
        [-0.085, 0.3, 0.02],
        [-0.075, 0.18, 0.01],
      ],
      0.008,
      { rs: 8 },
    );
  });
  gear(w);
}
// what you wear outside, hung up and put away: a pack, gloves, boots
function gear(w) {
  w.at(2.24, 1.12, 4.24, PI, () => {
    rb(w, 'wood', 0, 0.6, 0.06, 0.84, 0.1, 0.024, 0.008, { tint: '#a8713f' });
    for (const x of [-0.32, 0, 0.32]) stick(w, 'metal', [x, 0.64, 0.06], [x, 0.665, -0.02 + 0.15], 0.01, { tint: '#d9a441' });
    rb(w, 'gloss', -0.02, -0.02, 0.13, 0.4, 0.58, 0.17, 0.05, { tint: '#eceef0', rs: 4 });
    rb(w, 'gloss', -0.02, 0.06, 0.225, 0.28, 0.2, 0.035, 0.015, { tint: '#d9dee4', rs: 3 });
    for (let i = 0; i < 4; i++)
      w.sph(i < 2 ? 'eye' : 'gloss', -0.09 + i * 0.045, 0.3, 0.243, 0.009, {
        tint: ['#7dffb0', '#ffc45a', '#d8643c', '#2f6a94'][i],
        ws: 10,
        hs: 8,
      });
    rb(w, 'gloss', -0.02, 0.36, 0.222, 0.3, 0.035, 0.012, 0.005, { tint: '#e2742c' });
    w.tube(
      'dark',
      [
        [-0.2, 0.46, 0.16],
        [-0.27, 0.6, 0.14],
        [-0.12, 0.67, 0.12],
        [-0.02, 0.6, 0.12],
      ],
      0.012,
      { tint: '#8b97a8', rs: 8 },
    );
    for (const [x, r] of [
      [0.31, 0.12],
      [-0.36, -0.1],
    ])
      w.at(
        x,
        0.4,
        0.11,
        0,
        () => {
          w.put(
            'knit',
            blob(
              [
                ell([0, 0.04, 0], [0.052, 0.072, 0.032], 0.03),
                cap([-0.03, -0.02, 0], [-0.036, -0.085, 0.008], 0.016, 0.014, 0.02),
                cap([-0.01, -0.03, 0], [-0.012, -0.105, 0.01], 0.016, 0.014, 0.02),
                cap([0.012, -0.03, 0], [0.014, -0.1, 0.01], 0.016, 0.014, 0.02),
                cap([0.032, -0.02, 0], [0.038, -0.08, 0.008], 0.015, 0.013, 0.02),
                cap([0.045, 0.04, 0.01], [0.078, -0.01, 0.022], 0.017, 0.015, 0.02),
              ],
              [],
              0.0085,
            ),
            null,
            { tint: '#eceef0' },
          );
          ring(w, 'gloss', 0, 0.115, 0, 0.046, 0.012, { rx: PI / 2, tint: '#e2742c', seg: 26 });
          w.cyl('gloss', 0, 0.12, 0, 0.05, 0.046, 0.055, { seg: 26, tint: '#eceef0', open: true });
        },
        { rz: r },
      );
  });
  rb(w, 'cloth', 2.2, 0.001, 3.86, 0.62, 0.014, 0.4, 0.006, { tint: '#3f5a74' });
  for (const s of [-1, 1])
    w.at(2.2 + s * 0.13, 0.015, 3.86, PI + s * 0.1, () => {
      w.put(
        'gloss',
        blob(
          [ell([0, 0.055, 0.05], [0.066, 0.058, 0.118], 0.05), cap([0, 0.08, -0.045], [0, 0.27, -0.055], 0.062, 0.068, 0.05)],
          [half([0, 1, 0], 0.012, 0.01), half([0, -1, 0], -0.275, 0.01)],
          0.012,
        ),
        null,
        { tint: '#eceef0' },
      );
      w.put('dark', new THREE.CircleGeometry(0.062, 24), place(0, 0.272, -0.054, -PI / 2), { tint: '#39414d' });
      ring(w, 'gloss', 0, 0.262, -0.054, 0.07, 0.011, { rx: PI / 2, tint: '#e2742c', seg: 28 });
      rb(w, 'dark', 0, -0.004, 0.022, 0.125, 0.026, 0.262, 0.012, { tint: '#5a6472', rs: 3 });
    });
}
function rugMap() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d'),
    o = 512,
    r = rng(21);
  g.fillStyle = '#1f3a5c';
  g.fillRect(0, 0, 1024, 1024);
  const R = (q, l, s) => {
    g.lineWidth = l;
    g.strokeStyle = s;
    g.beginPath();
    g.arc(o, o, q, 0, 7);
    g.stroke();
  };
  R(498, 28, '#efe2c8');
  R(470, 8, '#d8643c');
  for (const [q, s] of [
    [410, '#efe2c8'],
    [330, '#efe2c8'],
    [250, '#efe2c8'],
    [165, '#efe2c8'],
  ]) {
    g.setLineDash([22, 13]);
    R(q, 6, s);
  }
  g.setLineDash([]);
  const P = (q, a, s, k) => {
    g.fillStyle = k;
    g.beginPath();
    g.arc(o + Math.sin(a) * q, o + Math.cos(a) * q, s, 0, 7);
    g.fill();
  };
  P(0, 0, 74, '#e8a23a');
  P(0, 0, 50, '#f3c469');
  P(165, 0.8, 20, '#d8643c');
  P(250, 3.6, 30, '#7fb2cf');
  P(250, 3.76, 9, '#efe2c8');
  P(330, 5.2, 24, '#c9623c');
  P(410, 2.2, 48, '#efe2c8');
  P(410, 2.2, 30, '#dcb98a');
  g.fillStyle = '#efe2c8';
  for (let i = 0; i < 90; i++) {
    const a = r() * 7,
      q = 90 + r() * 360;
    g.beginPath();
    g.arc(o + Math.sin(a) * q, o + Math.cos(a) * q, 1.5 + r() * 2.5, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 52000; i++) {
    const v = r();
    g.fillStyle = v < 0.5 ? `rgba(0,0,0,${r() * 0.2})` : `rgba(255,255,255,${r() * 0.13})`;
    g.fillRect(r() * 1024, r() * 1024, 2, 3 + r() * 5);
  }
  return c;
}
