// The person in the yellow hoodie, made of soft shapes, with small friends and things.
import { base as kitBase, PI, V, place, THREE, rb, rod, ring, pipe, txt, pic } from './kit.js';
export const YEL = '#f6a71c',
  SKIN = '#f2b98f',
  DARK = '#2a201f',
  BLUE = '#2f4574';
const cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  L = (x, y, z) => Math.sqrt(x * x + y * y + z * z),
  smin = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
export const add3 = (...v) => v.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]),
  sc = (a, k) => a.map(v => v * k),
  nrm = a => sc(a, 1 / (L(...a) || 1)),
  crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// soft shapes: round stick, egg, ring, group, and a flat cut
export const cap = (a, b, ra, rb = ra, k = 0.03, sz = 1) => {
  const X = b[0] - a[0],
    Y = b[1] - a[1],
    Z = (b[2] - a[2]) / sz,
    q = X * X + Y * Y + Z * Z || 1e-9,
    R = Math.max(ra, rb);
  return {
    k,
    lo: a.map((v, i) => Math.min(v, b[i]) - R),
    hi: a.map((v, i) => Math.max(v, b[i]) + R),
    d: (x, y, z) => {
      x -= a[0];
      y -= a[1];
      z = (z - a[2]) / sz;
      const t = cl((x * X + y * Y + z * Z) / q, 0, 1);
      return (L(x - X * t, y - Y * t, z - Z * t) - ra - (rb - ra) * t) * sz;
    },
  };
};
export const ell = (c, r, k = 0.03) => ({
  k,
  lo: c.map((v, i) => v - r[i]),
  hi: c.map((v, i) => v + r[i]),
  d: (x, y, z) => {
    x = (x - c[0]) / r[0];
    y = (y - c[1]) / r[1];
    z = (z - c[2]) / r[2];
    const a = L(x, y, z),
      b = L(x / r[0], y / r[1], z / r[2]);
    return b < 1e-6 ? -Math.min(...r) : (a * (a - 1)) / b;
  },
});
export const tor = (c, R, r, t = 0, k = 0.03) => {
  const C = Math.cos(t),
    S = Math.sin(t);
  return {
    k,
    lo: c.map(v => v - R - r),
    hi: c.map(v => v + R + r),
    d: (x, y, z) => {
      x -= c[0];
      y -= c[1];
      z -= c[2];
      const Y = y * C + z * S,
        Z = z * C - y * S,
        q = Math.sqrt(x * x + Z * Z) - R;
      return Math.sqrt(q * q + Y * Y) - r;
    },
  };
};
export const half = (n, h, k = 0.01) => ({ k, d: (x, y, z) => x * n[0] + y * n[1] + z * n[2] - h });
const field = (add, sub) => (x, y, z) => {
  let d = 1e9;
  for (const p of add) {
    const e = p.d(x, y, z);
    d = d === 1e9 ? e : smin(d, e, p.k);
  }
  for (const p of sub) d = -smin(-d, p.d(x, y, z), p.k);
  return d;
};
const bound = add => {
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (const p of add)
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], p.lo[i]);
      hi[i] = Math.max(hi[i], p.hi[i]);
    }
  return { lo, hi };
};
export const grp = (add, sub, k = 0.02) => ({ k, ...bound(add), d: field(add, sub) });
export const move = (p, v) => ({ ...p, lo: add3(p.lo, v), hi: add3(p.hi, v), d: (x, y, z) => p.d(x - v[0], y - v[1], z - v[2]) });
const E = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];
// turns soft shapes into a skin of small triangles
export function blob(add, sub = [], c = 0.012) {
  const { lo, hi } = bound(add),
    f = field(add, sub),
    O = lo.map(v => v - 2.1 * c),
    [X, Y, Z] = lo.map((v, i) => Math.ceil((hi[i] - v) / c + 4.2) + 1),
    F = new Float32Array(X * Y * Z),
    XY = X * Y;
  let q = 0;
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) F[q++] = f(O[0] + i * c, O[1] + j * c, O[2] + k * c);
  const id = new Int32Array(q).fill(-1),
    P = [],
    N = [],
    I = [],
    v = new Float32Array(8),
    e = c * 0.35;
  for (let k = 0; k < Z - 1; k++)
    for (let j = 0; j < Y - 1; j++)
      for (let i = 0; i < X - 1; i++) {
        const o = i + X * j + XY * k;
        let m = 0;
        for (let s = 0; s < 8; s++) {
          v[s] = F[o + (s & 1) + X * ((s >> 1) & 1) + XY * (s >> 2)];
          if (v[s] < 0) m++;
        }
        if (!m || m === 8) continue;
        let x = 0,
          y = 0,
          z = 0,
          n = 0;
        for (const [a, b] of E)
          if (v[a] < 0 !== v[b] < 0) {
            const t = v[a] / (v[a] - v[b]);
            x += (a & 1) + ((b & 1) - (a & 1)) * t;
            y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
            z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
            n++;
          }
        x = O[0] + (i + x / n) * c;
        y = O[1] + (j + y / n) * c;
        z = O[2] + (k + z / n) * c;
        let a = 0,
          b = 1,
          g = 0;
        for (let s = 0; s < 2; s++) {
          a = f(x + e, y, z) - f(x - e, y, z);
          b = f(x, y + e, z) - f(x, y - e, z);
          g = f(x, y, z + e) - f(x, y, z - e);
          const l = L(a, b, g) || 1e-9,
            u = cl((f(x, y, z) * 2 * e) / l, -c * 0.6, c * 0.6);
          a /= l;
          b /= l;
          g /= l;
          x -= a * u;
          y -= b * u;
          z -= g * u;
        }
        id[o] = P.length / 3;
        P.push(x, y, z);
        N.push(a, b, g);
      }
  const quad = (a, b, d, h, s) => {
    a = id[a];
    b = id[b];
    d = id[d];
    h = id[h];
    if (a < 0 || b < 0 || d < 0 || h < 0) return;
    s ? I.push(a, b, d, a, d, h) : I.push(a, d, b, a, h, d);
  };
  for (let k = 1; k < Z - 1; k++)
    for (let j = 1; j < Y - 1; j++)
      for (let i = 1; i < X - 1; i++) {
        const o = i + X * j + XY * k,
          s = F[o] < 0;
        if (s !== F[o + 1] < 0) quad(o - X - XY, o - XY, o, o - X, s);
        if (s !== F[o + X] < 0) quad(o - 1 - XY, o - 1, o, o - XY, s);
        if (s !== F[o + XY] < 0) quad(o - 1 - X, o - X, o, o - 1, s);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setIndex(I);
  g.f = f;
  return g;
}
export const onto = (f, x, y, s) => {
  let z = 0.5 * s;
  for (let i = 0; i < 300 && f(x, y, z) > 0; i++) z -= s * 0.003;
  return z;
};
export function base(seed, atlas = 2048) {
  const w = kitBase(seed, atlas),
    W1 = [1, 1, 1];
  w.def('skin', { albedo: W1, rough: 0.55, gloss: 0.55 });
  w.def('cloth', { albedo: W1, rough: 0.85, gloss: 0.45 });
  w.def('hair', { albedo: W1, rough: 0.42, gloss: 1.1 });
  w.def('q', { kind: 'glow', strength: 1.7, rim: 0.75 });
  w.def('q2', { kind: 'glow', strength: 0.9, rim: 0.8 });
  return w;
}

export const HEAD = [
  ell([0, 0, 0], [0.16, 0.168, 0.158]),
  ell([0, -0.078, 0.016], [0.122, 0.098, 0.124], 0.07),
  ell([0.158, -0.022, -0.008], [0.022, 0.04, 0.03], 0.012),
  ell([-0.158, -0.022, -0.008], [0.022, 0.04, 0.03], 0.012),
  ell([0, -0.034, 0.162], [0.016, 0.014, 0.016], 0.022),
];
export const HAIR = [
  grp(
    [ell([0, 0.034, -0.02], [0.184, 0.176, 0.184]), cap([0, -0.02, -0.15], [0, -0.125, -0.118], 0.07, 0.04, 0.05)],
    [ell([0, -0.092, 0.175], [0.14, 0.16, 0.175], 0.02), half([0, 1, 0], -0.15, 0.02)],
  ),
  cap([0.075, 0.165, 0.085], [-0.132, 0.036, 0.12], 0.042, 0.015, 0.018),
  cap([0.07, 0.175, 0.095], [-0.078, 0.046, 0.162], 0.042, 0.015, 0.018),
  cap([0.07, 0.176, 0.1], [-0.016, 0.058, 0.178], 0.04, 0.015, 0.018),
  cap([0.07, 0.172, 0.095], [0.05, 0.062, 0.174], 0.038, 0.015, 0.018),
  cap([0.07, 0.165, 0.08], [0.128, 0.034, 0.13], 0.04, 0.015, 0.018),
  cap([-0.02, 0.19, -0.03], [-0.085, 0.24, -0.05], 0.03, 0.005, 0.02),
  cap([0.02, 0.19, -0.02], [0.03, 0.255, -0.065], 0.03, 0.005, 0.02),
];
const FH = field(HEAD, []);
export function phones(w, o = {}) {
  const arc = (a, r, m, t, k = 1) => {
    const p = [];
    for (let i = 0; i <= 16; i++) {
      const u = (i / 8 - 1) * a;
      p.push([Math.sin(u) * 0.2 * k, 0.004 + Math.cos(u) * 0.214 * k, -0.012]);
    }
    w.tube(m, p, r, { tint: t, seg: 36, rs: 10 });
  };
  arc(1.5, 0.013, 'gloss', o.c || '#f3f0e8');
  arc(0.62, 0.021, 'cloth', '#3a4356', 0.985);
  for (const s of [-1, 1]) {
    const c = (m, x, r0, r1, h, t) =>
      w.put(m, new THREE.CylinderGeometry(r1, r0, h, 32), place(s * x, -0.016, -0.008, 0, 0, (-s * PI) / 2), { tint: t });
    c('cloth', 0.178, 0.062, 0.064, 0.03, '#3a4356');
    c('gloss', 0.204, 0.064, 0.052, 0.03, o.c || '#f3f0e8');
    ring(w, 'neon', s * 0.2195, -0.016, -0.008, 0.034, 0.0042, { ry: PI / 2, tint: o.g || '#39c6ff', seg: 32 });
  }
}
export function head(w, o = {}) {
  const q = o.q || 1;
  w.put('skin', blob(HEAD, [], 0.0105 * q), null, { tint: o.skin || SKIN });
  w.put('hair', blob(HAIR, [], 0.0088 * q), null, { tint: o.hair || DARK });
  const [lx, ly] = o.look || [0, 0],
    on = (x, y, d = 0) => [x, y, onto(FH, x, y, 1) + d];
  for (const s of [-1, 1]) {
    const x = s * 0.06 + lx * 0.013,
      y = -0.01 + ly * 0.012,
      z = onto(FH, x, y, 1),
      arc = (k, r) =>
        w.tube(
          'dark',
          [-1, -0.5, 0, 0.5, 1].map(t => on(x + t * 0.022, y + k * (1 - t * t), 0.001)),
          r,
          { rs: 6, seg: 14, tint: '#5a4038' },
        );
    if (o.eyes === 'shut') arc(-0.012, 0.0042);
    else if (o.eyes === 'happy') arc(0.017, 0.0048);
    else {
      w.sph('gloss', x, y, z - 0.003, 0.0185 * (o.eye || 1), { sy: 1.45, sz: 0.5, tint: '#120d0c', ws: 18, hs: 14 });
      w.sph('soft', x + 0.0062, y + 0.0105, z + 0.0055, 0.0048, { ws: 8, hs: 6, tint: '#f4fbff' });
    }
    const b = o.brow || 0;
    w.tube(
      'hair',
      [-1, 0, 1].map(t => on(x + t * 0.024, y + 0.049 + (1 - t * t) * 0.006 + s * t * -b, 0.002)),
      0.0045,
      { rs: 6, seg: 10, tint: '#3a2a26' },
    );
    w.sph('skin', s * 0.1, -0.058, onto(FH, s * 0.1, -0.058, 1) - 0.003, 0.026, {
      sy: 0.62,
      sz: 0.22,
      ry: s * 0.62,
      tint: '#f58f76',
      ws: 16,
      hs: 10,
    });
  }
  const m = o.mouth || 'smile',
    M = (a, b, n = 9) =>
      Array.from({ length: n }, (_, i) => {
        const t = (i / (n - 1)) * 2 - 1;
        return on(t * a, -0.084 - b * (1 - t * t), 0.0005);
      });
  if (m === 'smile') w.tube('dark', M(0.03, 0.015), 0.004, { rs: 6, seg: 20, tint: '#8a3f36' });
  else if (m === 'flat') w.tube('dark', M(0.018, -0.003), 0.0038, { rs: 6, seg: 12, tint: '#8a3f36' });
  else if (m === 'o') w.sph('dark', 0, -0.09, onto(FH, 0, -0.09, 1) - 0.004, 0.013, { sz: 0.5, tint: '#8a3f36' });
  else {
    const p = on(0, -0.09);
    w.sph('gloss', 0, -0.09, p[2] - 0.006, 0.026, { sy: 0.72, sz: 0.5, tint: '#7c2622', ws: 20, hs: 14 });
    w.sph('gloss', 0, -0.101, p[2] - 0.001, 0.015, { sy: 0.5, sz: 0.5, tint: '#f0776a' });
  }
  if (o.phones !== 0) phones(w, o.ph);
  if (o.hat === 'hard') {
    w.put('gloss', new THREE.SphereGeometry(1, 40, 20, 0, 7, 0, PI / 2), place(0, 0.075, -0.012, -0.1, 0, 0, 0.208, 0.18, 0.214), {
      tint: '#f7f3e8',
    });
    w.put('gloss', new THREE.CylinderGeometry(0.222, 0.23, 0.014, 44), place(0, 0.078, 0.006, -0.1, 0, 0, 1, 1, 1.1), { tint: '#f7f3e8' });
    w.put('gloss', new THREE.TorusGeometry(0.197, 0.016, 10, 30, PI), place(0, 0.082, -0.012, -0.1, PI / 2, 0, 1.02, 0.93, 1), {
      tint: '#ffffff',
    });
  }
}
const hand = (e, h, o = {}) => {
  const u = o.u ? nrm(o.u) : nrm(add3(h, sc(e, -1))),
    n = o.n || [0, 0, 1],
    s = nrm(crs(n, u)),
    t = o.t || 1,
    at = (a, b, c = 0) => add3(h, sc(u, a), sc(s, b), sc(n, c)),
    p = [cap(at(-0.065, 0), at(-0.02, 0), 0.029, 0.033, 0.02)];
  if (o.open) {
    p.push(cap(at(0, -0.017), at(0, 0.017), 0.031, 0.031, 0.02));
    for (let i = 0; i < 4; i++) {
      const b = (i - 1.5) * 0.0215;
      p.push(cap(at(0.018, b), at([0.072, 0.09, 0.088, 0.066][t > 0 ? i : 3 - i], b * 1.5), 0.0142, 0.0122, 0.006));
    }
    p.push(cap(at(-0.01, -0.02 * t), at(0.03, -0.066 * t), 0.0165, 0.0132, 0.012));
  } else
    p.push(
      cap(at(0.006, -0.012), at(0.006, 0.012), 0.037, 0.037, 0.03),
      cap(at(-0.01, -0.024 * t, 0.014), at(0.022, -0.014 * t, 0.036), 0.0155, 0.013, 0.01),
    );
  return p;
};
export const top = (h, n, eA, hA, eB, hB) => {
  const S = s => add3(n, [s * 0.152, -0.082, 0]),
    arm = (s, e, a) => {
      const u = nrm(add3(a, sc(e, -1)));
      return [cap(s, e, 0.066, 0.058, 0.045), cap(e, add3(a, sc(u, -0.052)), 0.058, 0.051, 0.02)];
    };
  return [
    cap(add3(h, [0, 0.035, 0]), add3(n, [0, -0.2, 0]), 0.152, 0.15, 0.05, 0.82),
    cap(S(1), S(-1), 0.066, 0.066, 0.07),
    ...arm(S(1), eA, hA),
    ...arm(S(-1), eB, hB),
    ell(add3(h, [0, 0.115, 0.112]), [0.098, 0.055, 0.026], 0.01),
    tor(add3(n, [0, -0.004, -0.014]), 0.098, 0.042, 0.3, 0.03),
    ell(add3(n, [0, -0.055, -0.128]), [0.128, 0.1, 0.06], 0.05),
  ];
};
// The whole person. Looks towards +z. A = the side at +x, B = the side at -x.
export function me(w, o = {}) {
  const q = o.q || 1,
    h = o.hip || [0, 0.66, 0],
    n = o.neck || add3(h, [0, 0.43, 0]),
    eA = o.elA || add3(n, [0.235, -0.27, -0.02]),
    eB = o.elB || add3(n, [-0.235, -0.27, -0.02]),
    hA = o.haA || add3(n, [0.232, -0.46, 0.05]),
    hB = o.haB || add3(n, [-0.232, -0.46, 0.05]),
    T = blob(top(h, n, eA, hA, eB, hB), [], 0.013 * q);
  w.put('cloth', T, null, { tint: o.top || YEL });
  w.put('skin', blob([cap(add3(n, [0, -0.04, 0]), add3(n, [0, 0.09, 0.006]), 0.054, 0.052)], [], 0.012 * q), null, {
    tint: o.skin || SKIN,
  });
  w.put('skin', blob(hand(eA, hA, { t: 1, ...o.A }), [], 0.0068 * q), null, { tint: o.skin || SKIN });
  w.put('skin', blob(hand(eB, hB, { t: -1, ...o.B }), [], 0.0068 * q), null, { tint: o.skin || SKIN });
  for (const s of [-1, 1])
    w.tube(
      'cloth',
      [0, 1, 2, 3].map(i => {
        const x = n[0] + s * (0.03 + i * 0.003),
          y = n[1] - 0.075 - i * 0.034;
        return [x, y, onto(T.f, x, y, 1) + 0.003];
      }),
      0.0052,
      { rs: 6, seg: 12, tint: '#fff3d8' },
    );
  if (o.back !== 0) {
    const c = h[1] + 0.235,
      k = 1.25,
      p = (x, y) => [n[0] - x * k, c + y * k, onto(T.f, n[0] - x * k, c + y * k, -1) - 0.001],
      path = a =>
        a.flatMap((v, i) =>
          i ? [0.25, 0.5, 0.75, 1].map(t => p(a[i - 1][0] + (v[0] - a[i - 1][0]) * t, a[i - 1][1] + (v[1] - a[i - 1][1]) * t)) : [p(...v)],
        );
    w.tube(
      'cloth',
      path([
        [-0.075, 0.048],
        [-0.02, 0.01],
      ]),
      0.0085,
      { rs: 8, seg: 12, tint: '#26304e' },
    );
    w.tube(
      'cloth',
      path([
        [-0.02, 0.01],
        [-0.075, -0.028],
      ]),
      0.0085,
      { rs: 8, seg: 12, tint: '#26304e' },
    );
    w.tube(
      'cloth',
      path([
        [0.005, -0.032],
        [0.07, -0.032],
      ]),
      0.0085,
      { rs: 8, seg: 12, tint: '#26304e' },
    );
  }
  if (o.legs !== 0) {
    const kA = o.knA || [h[0] + 0.083, 0.37, 0.014],
      kB = o.knB || [h[0] - 0.083, 0.37, 0.014],
      aA = o.anA || [h[0] + 0.09, 0.1, 0],
      aB = o.anB || [h[0] - 0.09, 0.1, 0];
    w.put(
      'cloth',
      blob(
        [
          ell(add3(h, [0, -0.012, 0]), [0.146, 0.092, 0.122]),
          cap(add3(h, [0.068, -0.02, 0]), kA, 0.088, 0.074, 0.045),
          cap(kA, aA, 0.073, 0.064, 0.03),
          cap(add3(h, [-0.068, -0.02, 0]), kB, 0.088, 0.074, 0.045),
          cap(kB, aB, 0.073, 0.064, 0.03),
        ],
        [],
        0.014 * q,
      ),
      null,
      { tint: o.pant || BLUE },
    );
    const F = o.feet || 'sneaker';
    [
      [aA, o.toeA],
      [aB, o.toeB],
    ].forEach(([a, t], i) =>
      w.at(a[0], a[1] - 0.1, a[2], t ?? (i ? -0.12 : 0.12), () => (F === 'slipper' ? slipFoot : sneaker)(w, { q, c: o.shoe }), {
        rx: o.footx || 0,
      }),
    );
  }
  const hp = o.head || {};
  w.at(n[0], n[1] + 0.245, n[2] + 0.014, hp.yaw || 0, () => head(w, { q, ...hp }), { rx: hp.pitch || 0, rz: hp.roll || 0 });
  return T;
}
const sole = (a, b, k = 1) => {
  const s = new THREE.Shape();
  s.moveTo(-0.036 * k, -0.085);
  s.bezierCurveTo(-0.036 * k, -0.118, 0.036 * k, -0.118, 0.036 * k, -0.085);
  s.bezierCurveTo(0.036 * k, -0.03, 0.052 * k, 0.04, 0.05 * k, 0.1);
  s.bezierCurveTo(0.048 * k, 0.168, -0.046 * k, 0.168, -0.05 * k, 0.1);
  s.bezierCurveTo(-0.052 * k, 0.04, -0.036 * k, -0.03, -0.036 * k, -0.085);
  return s;
};
const slab = (w, m, y, h, o) =>
  w.extrude(m, sole(), h - 0.008, place(0, y + 0.004, 0, -PI / 2, 0, 0, o.k || 1, -(o.k || 1), 1), { bevel: 0.004, bs: 2, cs: 10, ...o });
export function sneaker(w, o = {}) {
  const c = o.c || '#f4f1ea';
  slab(w, 'gloss', 0, 0.034, { tint: '#ffffff', k: 1.06 });
  w.put(
    'cloth',
    blob(
      [cap([0, 0.055, -0.055], [0, 0.046, 0.085], 0.045, 0.04, 0.03), cap([0, 0.062, -0.055], [0, 0.115, -0.045], 0.046, 0.05, 0.03)],
      [half([0, 1, 0], 0.016, 0.004), cap([0, 0.125, -0.04], [0, 0.2, -0.035], 0.036, 0.04, 0.008)],
      0.0075 * (o.q || 1),
    ),
    null,
    { tint: c },
  );
  for (let i = 0; i < 3; i++)
    w.tube(
      'cloth',
      [
        [-0.024, 0.086 + i * 0.008, 0.04 - i * 0.026],
        [0, 0.094 + i * 0.009, 0.044 - i * 0.026],
        [0.024, 0.086 + i * 0.008, 0.04 - i * 0.026],
      ],
      0.0042,
      { rs: 5, tint: o.l || '#ff7a3a' },
    );
}
// the blue and white house slipper every home in Taiwan has
export function slipper(w, o = {}) {
  slab(w, 'paint', 0, 0.016, { tint: '#1f62c8', k: 1.05 });
  slab(w, 'paint', 0.016, 0.014, { tint: '#f7f7f2', k: 1.02 });
  w.quad('paint', [-0.056, 0.018, 0.118], [0.056, 0.018, 0.118], [0.05, 0.018, 0.03], [-0.05, 0.018, 0.03], {
    nu: 18,
    nv: 8,
    two: true,
    tint: '#2468d2',
    tintBack: '#f7f7f2',
    bend: (p, u, v) => {
      p.y += Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) * (0.046 + 0.016 * v);
    },
  });
  for (const v of [0.02, 0.5, 0.98])
    w.tube(
      'paint',
      Array.from({ length: 13 }, (_, i) => {
        const u = i / 12,
          a = 0.056 - 0.006 * v;
        return [(u * 2 - 1) * a, 0.018 + Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) * (0.047 + 0.016 * v), 0.118 - 0.088 * v];
      }),
      0.0035,
      { rs: 6, seg: 24, tint: '#2468d2' },
    );
}
function slipFoot(w, o) {
  slipper(w);
  w.put(
    'skin',
    blob(
      [cap([0, 0.056, -0.055], [0, 0.046, 0.085], 0.036, 0.034, 0.03), cap([0, 0.058, -0.045], [0, 0.13, -0.012], 0.036, 0.042, 0.03)],
      [half([0, 1, 0], 0.03, 0.004)],
      0.0095 * (o.q || 1),
    ),
    null,
    { tint: SKIN },
  );
}
export function boot(w, o = {}) {
  const c = o.c || '#2b2624';
  slab(w, 'dark', 0, 0.034, { tint: '#8a8a8a', k: 1.1 });
  w.put(
    'hair',
    blob(
      [cap([0, 0.06, -0.055], [0, 0.052, 0.088], 0.05, 0.046, 0.03), cap([0, 0.07, -0.045], [0, 0.25, -0.05], 0.052, 0.058, 0.03)],
      [half([0, 1, 0], 0.02, 0.004), half([0, -1, 0], -0.272, 0.006), cap([0, 0.262, -0.05], [0, 0.36, -0.05], 0.047, 0.05, 0.006)],
      0.0085 * (o.q || 1),
    ),
    null,
    { tint: c },
  );
  for (let i = 0; i < 7; i++) {
    const y = 0.098 + i * 0.024,
      z = [0.045, 0.024, 0.012, 0.007, 0.007, 0.007, 0.007][i];
    w.tube(
      'cloth',
      [
        [-0.026, y - 0.006, z - 0.006],
        [0, y + 0.004, z + 0.004],
        [0.026, y - 0.006, z - 0.006],
      ],
      0.004,
      { rs: 5, tint: '#d9c9a8' },
    );
  }
}
export function laptop(w, o = {}) {
  rb(w, 'metal', 0, 0, 0, 0.34, 0.014, 0.235, 0.006, { tint: '#c3ccd8' });
  w.box('dark', 0, 0.0142, -0.018, 0.29, 0.0012, 0.105);
  w.at(
    0,
    0.012,
    -0.115,
    0,
    () => {
      rb(w, 'metal', 0, 0, -0.004, 0.34, 0.225, 0.008, 0.004, { tint: '#c3ccd8' });
      if (o.uv) w.card('scr', 0, 0.114, 0.0012, 0.318, 0.198, { uv: o.uv });
      else w.card('lit', 0, 0.114, 0.0012, 0.318, 0.198, { tint: o.t || '#6fc4ff' });
      w.panel(0, 0.114, 0.004, 0.3, 0.19, o.t || '#7fcaff', o.k || 3.0);
    },
    { rx: -0.24 },
  );
}
export const code = (g, a, b, n = 11, bg = '#081626') => {
  g.fillStyle = bg;
  g.fillRect(0, 0, a, b);
  let q = 7;
  const r = () => (q = (q * 73 + 41) % 997) / 997,
    h = b / (n + 1);
  for (let i = 0; i < n; i++) {
    let x = a * 0.06 + ((r() * 3) | 0) * a * 0.05;
    for (let k = 0; k < 1 + r() * 4; k++) {
      const l = a * (0.05 + r() * 0.16);
      if (x + l > a * 0.94) break;
      g.fillStyle = ['#7fd6ff', '#ffc45a', '#8ef0b0', '#e6eef8', '#ff8f7a'][(r() * 5) | 0];
      g.beginPath();
      g.roundRect(x, h * (i + 0.62), l, h * 0.42, h * 0.2);
      g.fill();
      x += l + a * 0.02;
    }
  }
};
export function qmark(w, o = {}) {
  const m = o.m || 'q',
    t = o.tint || '#ffd27a',
    p = [
      [-0.235, 0.64],
      [-0.215, 0.8],
      [-0.095, 0.905],
      [0.07, 0.905],
      [0.21, 0.81],
      [0.235, 0.65],
      [0.14, 0.505],
      [0.03, 0.41],
      [0.004, 0.3],
      [0.004, 0.245],
    ].map(v => [v[0], v[1], 0]),
    R = 0.078;
  w.tube(m, p, R, { tint: t, rs: 16, seg: 60 });
  for (const e of [p[0], p[9]]) w.sph(m, ...e, R, { tint: t, ws: 20, hs: 14 });
  w.sph(m, 0.004, 0.088, 0, 0.088, { tint: t, ws: 24, hs: 16 });
  if (o.face !== 0)
    for (const s of [-1, 1]) {
      const x = (o.fx || 0) + s * 0.042;
      w.sph('gloss', x, 0.905, 0.07, 0.0175, { sy: 1.4, sz: 0.6, tint: '#1a1210', ws: 14, hs: 10 });
      w.sph('soft', x + 0.005, 0.915, 0.0795, 0.0045, { ws: 6, hs: 5, tint: '#ffffff' });
    }
}
export function emark(w, o = {}) {
  const m = o.m || 'q',
    t = o.tint || '#ffd27a';
  w.put(m, blob([cap([0, 0.3, 0], [0, 0.88, 0], 0.058, 0.102)], [], 0.02), null, { tint: t });
  w.sph(m, 0, 0.088, 0, 0.088, { tint: t, ws: 24, hs: 16 });
}
const COL = ['#e6ecf2', '#3f9ad0', '#e2603c', '#6fbf9a', '#949cc8', '#e6d3a8', '#5a78ac'],
  DK = '#2a323d',
  ST = '#b3bdca';
export function bot(w, i, o = {}) {
  const c = o.c || COL[i % 7],
    k = i % 4,
    hw = [0.15, 0.13, 0.18, 0.13][k],
    bw = [0.13, 0.14, 0.12, 0.15][k],
    up = o.up || 0;
  for (const s of [-1, 1]) {
    w.cyl('metal', s * 0.036, 0.01, 0, 0.012, 0.012, 0.07, { tint: ST, seg: 10 });
    rb(w, 'gloss', s * 0.038, 0, 0.012, 0.05, 0.026, 0.078, 0.012, { tint: DK });
    const a = up === 2 || up === s;
    w.tube(
      'metal',
      a
        ? [
            [s * bw * 0.48, 0.15, 0],
            [s * (bw / 2 + 0.04), 0.165, 0.01],
            [s * (bw / 2 + 0.046), 0.235, 0.022],
          ]
        : [
            [s * bw * 0.48, 0.155, 0],
            [s * (bw / 2 + 0.034), 0.135, 0.008],
            [s * (bw / 2 + 0.038), 0.085, 0.03],
          ],
      0.0095,
      { tint: ST, seg: 10 },
    );
    w.sph('gloss', s * (bw / 2 + (a ? 0.047 : 0.038)), a ? 0.246 : 0.076, a ? 0.024 : 0.034, 0.019, { tint: DK });
  }
  if (k === 1) w.cyl('gloss', 0, 0.062, 0, 0.06, 0.07, 0.115, { tint: c, seg: 24 });
  else rb(w, 'gloss', 0, 0.062, 0, bw, 0.115, 0.1, 0.024, { tint: c, rs: 3 });
  rb(w, 'dark', 0, 0.092, 0.046 + (k === 1) * 0.018, 0.062, 0.042, 0.01, 0.006);
  for (let q = 0; q < 3; q++)
    w.box('soft', -0.018 + q * 0.018, 0.108, 0.052 + (k === 1) * 0.018, 0.01, 0.01, 0.002, {
      tint: ['#42d0ff', '#ffc04a', '#ff6a4a'][(q + i) % 3],
    });
  w.cyl('metal', 0, 0.172, 0, 0.022, 0.022, 0.022, { tint: ST });
  w.at(
    0,
    0.19,
    0,
    o.yaw || 0,
    () => {
      if (k === 1) w.sph('gloss', 0, 0.055, 0, 0.07, { tint: c, ws: 22, hs: 14 });
      else if (k === 3) {
        w.cyl('gloss', 0, 0.002, 0, 0.07, 0.07, 0.05, { tint: c, seg: 24 });
        w.sph('gloss', 0, 0.051, 0, 0.07, { tint: c, ws: 22, hs: 12, sy: 0.8 });
      } else rb(w, 'gloss', 0, 0.002, 0, hw, [0.11, 0, 0.095][k], 0.112, 0.03, { tint: c, rs: 3 });
      const fz = k % 2 ? 0.046 : 0.052;
      rb(w, 'gloss', 0, 0.022, fz, Math.min(0.12, hw * 0.82), 0.056, 0.02, 0.016, { tint: '#0b1016', rs: 3 });
      for (const s of [-1, 1]) {
        rod(w, 'soft', s * 0.026, 0.05, fz + 0.009, 0.0135, 0.0135, 0.003, { tint: o.e || '#54d8ff', seg: 14 });
        rod(w, 'metal', s * hw * 0.5, 0.055, -0.02, 0.016, 0.016, 0.001, { tint: ST });
      }
      const t = [0.112, 0.122, 0.097, 0.106][k];
      w.cyl('metal', 0.028 * (k - 1), t - 0.006, 0, 0.003, 0.003, 0.045, { tint: ST, seg: 6 });
      w.sph('neon', 0.028 * (k - 1), t + 0.043, 0, 0.009, { tint: '#ffb23a', ws: 10, hs: 8 });
    },
    { rx: o.pitch || 0 },
  );
}
