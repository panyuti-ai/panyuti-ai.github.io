// The Moon's ground, worked out from rules, not from a picture: hills, thousands of craters, and where the sun can reach.
// Runs in the browser (in a worker) and in node. Three square maps on top of each other: near (fine), middle, far (coarse).
import { PLACE, PODS, bank } from './plan.js';
export const N = 1024,
  SIZE = [360, 2400, 15360],
  G = -0.25;
export const SUN = [-0.9806, 0.1961],
  ACROSS = [-0.1961, -0.9806]; // the maps are turned so that one side points at the sun
const rng = s => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  mix = (a, b, t) => a + (b - a) * t;
const perm = new Uint8Array(512);
{
  const r = rng(1969),
    p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}
const GX = new Float32Array(256),
  GY = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const a = (i / 256) * Math.PI * 2;
  GX[i] = Math.cos(a);
  GY[i] = Math.sin(a);
}
export function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    fx = x - i,
    fy = y - j,
    X = i & 255,
    Y = j & 255,
    u = fx * fx * fx * (fx * (fx * 6 - 15) + 10),
    v = fy * fy * fy * (fy * (fy * 6 - 15) + 10),
    A = perm[X] + Y,
    B = perm[X + 1] + Y,
    a = perm[A],
    b = perm[B],
    c = perm[A + 1],
    d = perm[B + 1],
    n0 = GX[a] * fx + GY[a] * fy,
    n1 = GX[b] * (fx - 1) + GY[b] * fy,
    n2 = GX[c] * fx + GY[c] * (fy - 1),
    n3 = GX[d] * (fx - 1) + GY[d] * (fy - 1),
    p = n0 + (n1 - n0) * u,
    q = n2 + (n3 - n2) * u;
  return (p + (q - p) * v) * 1.5;
}
export const fbm = (x, y, o) => {
  let s = 0,
    a = 0.5;
  for (let i = 0; i < o; i++) {
    s += a * noise(x, y);
    const t = x * 1.62 + y * 1.18;
    y = -x * 1.18 + y * 1.62;
    x = t;
    a *= 0.5;
  }
  return s;
};

// Where the lamps stand: one for every fix in the list. More fixes make the path longer.
export const trail = n =>
  Array.from({ length: n }, (_, i) => {
    const w = ss(-0.5, 2.5, i);
    return [0.9 + 7.4 * w * Math.sin(i * 0.92 + 0.35) + (i % 2 ? 0.5 : -0.5), -8.6 - i * 9.6];
  });
export const edge = n => trail(n)[n - 1][1] - 15; // here the finished ground ends
export const UNK = { r: 66 };
export const unknown = n => ({ x: 2, z: edge(n) - UNK.r - 2, r: UNK.r });
export { PLACE };

export function make(lamps, step = () => {}) {
  const path = [[7.4, 3.4], [6.6, -1.0], [3.4, -5.0], ...trail(lamps)],
    far2 = (x, z) => {
      let m = 1e9;
      for (let i = 1; i < path.length; i++) {
        const [ax, az] = path[i - 1],
          [bx, bz] = path[i],
          dx = bx - ax,
          dz = bz - az,
          t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1),
          ex = x - ax - dx * t,
          ez = z - az - dz * t,
          d = ex * ex + ez * ez;
        if (d < m) m = d;
      }
      return Math.sqrt(m);
    };
  // 0 = leave it flat, 1 = anything goes
  const flat = [
    [...PLACE.house, 6.4, 13],
    [...PLACE.porch, 2.2, 6],
    [...PLACE.chair, 1.9, 4.6],
    [...PLACE.scope, 1.1, 3.4],
    [...PLACE.rover, 2.4, 6],
    [...PLACE.golf, 2.0, 6],
    [...PLACE.drop, 1.7, 5],
    [...PLACE.rocket, 3.4, 8],
    [...PLACE.dish, 1.6, 5],
    [...PLACE.solar, 2.4, 6],
    [...PLACE.bot, 0.9, 3],
    [...PLACE.plaque, 0.6, 2],
    [PLACE.helm[0] - 0.2, PLACE.helm[1] + 0.5, 1.9, 5],
    ...PODS.map(p => [p[0], p[1], 0.8, 2.4]),
  ];
  const calm = (x, z) => {
    let k = 1;
    for (const [a, b, r0, r1] of flat) {
      const d = Math.hypot(x - a, z - b);
      if (d < r1) k = Math.min(k, ss(r0, r1, d));
    }
    if (x > -30 && x < 30 && z < 12) k = Math.min(k, 0.1 + 0.9 * ss(1.2, 6.5, far2(x, z)));
    return k;
  };
  const H = SIZE.map(() => new Float32Array(N * N)),
    T = SIZE.map(s => s / N);
  const each = (l, fn) => {
    const h = H[l],
      t = T[l],
      c = N / 2 - 0.5;
    for (let j = 0; j < N; j++) {
      const V = (j - c) * t;
      for (let i = 0; i < N; i++) {
        const U = (i - c) * t;
        h[j * N + i] += fn(SUN[0] * U + ACROSS[0] * V, SUN[1] * U + ACROSS[1] * V, j * N + i);
      }
    }
  };
  // far: mountains far away, lower towards the Earth so that nothing hides it
  const crest = az => 0.3 + 0.7 * ss(0.2, 0.75, Math.abs(az - 0.13)) - 0.16 * ss(2.2, 3.0, Math.abs(az));
  each(2, (x, z) => {
    const r = Math.hypot(x, z);
    if (r < 90) return G;
    const az = Math.atan2(x, -z),
      k = crest(az),
      a = ss(110, 700, r),
      b = ss(900, 3200, r),
      n = fbm(x * 0.0011 + 3.1, z * 0.0011 - 7.7, 3),
      m = fbm(x * 0.00036 + 11, z * 0.00036 + 5, 3) + 0.1 * noise(x * 0.0021, z * 0.0021 + 8);
    return G + a * (14 + 34 * k) * (n * 1.5 + 0.3) + b * k * 620 * Math.pow(cl(m * 1.45 + 0.46, 0, 1), 1.7) + a * 9 * k;
  });
  step(0.2);
  each(1, (x, z) => {
    const r = Math.hypot(x, z);
    if (r > 1190) return 0;
    const f = ss(1190, 900, r);
    return f * (ss(26, 170, r) * 4.6 * fbm(x * 0.0105 + 2, z * 0.0105 + 9, 5) + ss(12, 60, r) * 0.9 * fbm(x * 0.034, z * 0.034 + 4, 4));
  });
  step(0.35);
  each(0, (x, z) => {
    const r = Math.hypot(x, z);
    if (r > 178) return 0;
    const c = calm(x, z);
    return (
      ss(178, 150, r) *
        ((0.1 + 0.9 * c) * 0.34 * fbm(x * 0.13 + 7, z * 0.13, 4) + (0.25 + 0.75 * c) * 0.055 * fbm(x * 0.75, z * 0.75 + 3, 3)) +
      (r < 14 ? bank(x, z) : 0)
    );
  });
  step(0.5);
  // craters: many small ones, few big ones, as on the real Moon
  const R = rng(2026),
    craters = [],
    put = (l, n, r0, r1, reach, clear, dep) => {
      for (let k = 0, tries = 0; k < n && tries < n * 6; tries++) {
        const q = Math.pow(R(), 1 / 1.0),
          rr = 1 / Math.sqrt(mix(1 / (r0 * r0), 1 / (r1 * r1), q)),
          a = R() * Math.PI * 2,
          d = Math.sqrt(R()) * reach,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d,
          old = R(),
          fresh = R(),
          c = clear(x, z, rr);
        if (c <= 0.04) continue;
        k++;
        craters.push({
          l,
          x,
          z,
          r: rr,
          d: rr * mix(0.3, 0.07, old * old) * dep * c,
          w: mix(0.16, 0.34, old),
          e: mix(1, 0.15, old),
          fresh: fresh > 0.94 && old < 0.4 ? 1 : 0,
        });
      }
    };
  put(2, 330, 85, 1300, 7400, (x, z, r) => (Math.hypot(x, z) > r * 1.7 + 190 ? 1 : 0), 0.55);
  put(
    1,
    420,
    9,
    85,
    1050,
    (x, z, r) => {
      const d = Math.hypot(x, z);
      return d > r * 2 + 34 ? 1 : 0;
    },
    0.9,
  );
  craters.push(
    { l: 1, x: 47, z: 6, r: 19, d: 3.6, w: 0.22, e: 0.8, fresh: 0 },
    { l: 1, x: -52, z: -44, r: 24, d: 4.4, w: 0.25, e: 0.8, fresh: 1 },
    { l: 1, x: 40, z: -66, r: 13, d: 2.6, w: 0.24, e: 0.8, fresh: 0 },
  );
  put(
    0,
    2300,
    0.62,
    8.5,
    166,
    (x, z, r) => {
      const c = calm(x, z);
      return r > 1.4 && c < 0.9 ? 0 : c;
    },
    1,
  );
  for (const c of craters) {
    const h = H[c.l],
      t = T[c.l],
      U = c.x * SUN[0] + c.z * SUN[1],
      V = c.x * ACROSS[0] + c.z * ACROSS[1],
      m = N / 2 - 0.5,
      ci = U / t + m,
      cj = V / t + m,
      q = (c.r * 2.6) / t,
      i0 = Math.max(0, Math.ceil(ci - q)),
      i1 = Math.min(N - 1, Math.floor(ci + q)),
      j0 = Math.max(0, Math.ceil(cj - q)),
      j1 = Math.min(N - 1, Math.floor(cj + q)),
      wob = c.x * 3.7;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const dx = (i - ci) * t,
          dz = (j - cj) * t;
        let d = Math.hypot(dx, dz) / c.r;
        if (d > 2.6) continue;
        d *= 1 + 0.1 * noise((dx / c.r) * 1.1 + wob, (dz / c.r) * 1.1);
        const rim = 0.3 * Math.exp(-Math.pow((d - 1) / c.w, 2)),
          out = d > 1 ? 0.16 * c.e * Math.pow(d, -3) * ss(2.6, 1.6, d) : 0,
          bowl = d < 1 ? -(1 - d * d) * (1 - 0.22 * ss(0.55, 0, d)) : 0;
        h[j * N + i] += c.d * (bowl + rim + out);
      }
  }
  step(0.65);
  const get = (l, U, V) => {
    const t = T[l],
      x = cl(U / t + N / 2 - 0.5, 0, N - 1.001),
      y = cl(V / t + N / 2 - 0.5, 0, N - 1.001),
      i = x | 0,
      j = y | 0,
      a = x - i,
      b = y - j,
      h = H[l],
      k = j * N + i;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + N] * (1 - a) + h[k + N + 1] * a) * b;
  };
  // for every point: how steep must a ray of sun be to clear everything in front of it (both ways: morning and evening)
  const data = SIZE.map((s, l) => {
    const t = T[l],
      h = H[l],
      o = new Float32Array(N * N * 4),
      full = new Float32Array(N),
      hull = new Int32Array(N),
      c = N / 2 - 0.5;
    for (let j = 0; j < N; j++) {
      const V = (j - c) * t;
      for (let i = 0; i < N; i++) {
        let q = h[j * N + i];
        for (let m = l + 1; m < 3; m++) q += get(m, (i - c) * t, V);
        full[i] = q;
      }
      for (const way of [1, -1]) {
        let n = 0;
        for (let a = 0; a < N; a++) {
          const i = way > 0 ? N - 1 - a : a,
            y = full[i];
          while (n > 1) {
            const p = hull[n - 1],
              q = hull[n - 2];
            if ((full[p] - y) * Math.abs(q - i) <= (full[q] - y) * Math.abs(p - i)) n--;
            else break;
          }
          o[(j * N + i) * 4 + (way > 0 ? 2 : 3)] = n ? (full[hull[n - 1]] - y) / (Math.abs(hull[n - 1] - i) * t) : -9;
          hull[n++] = i;
        }
      }
      // slopes, turned back into world x and z
      const up = Math.min(N - 1, j + 1),
        dn = Math.max(0, j - 1);
      for (let i = 0; i < N; i++) {
        const a = Math.min(N - 1, i + 1),
          b = Math.max(0, i - 1),
          su = (h[j * N + a] - h[j * N + b]) / ((a - b) * t),
          sv = (h[up * N + i] - h[dn * N + i]) / ((up - dn) * t),
          k = (j * N + i) * 4;
        o[k] = SUN[0] * su + ACROSS[0] * sv;
        o[k + 1] = SUN[1] * su + ACROSS[1] * sv;
      }
    }
    step(0.75 + l * 0.07);
    return o;
  });
  return { H, data, craters: craters.filter(c => c.fresh || (c.l === 0 && c.r > 2.5)).map(c => [c.x, c.z, c.r]) };
}
// 32-bit numbers squeezed to 16 bits, the form graphics cards like
const f1 = new Float32Array(1),
  i1 = new Int32Array(f1.buffer);
export const half = v => {
  f1[0] = v;
  const x = i1[0] + 0x1000,
    s = (x >>> 16) & 0x8000,
    e = ((x >>> 23) & 255) - 112;
  if (e <= 0) return e < -10 ? s : s | (((x & 0x7fffff) | 0x800000) >> (14 - e));
  return e >= 31 ? s | 0x7bff : s | (e << 10) | ((x >>> 13) & 0x3ff);
};
export const halves = a => {
  const o = new Uint16Array(a.length);
  for (let i = 0; i < a.length; i++) o[i] = half(a[i]);
  return o;
};
// A field of craters that repeats, for the ground too far away to walk to. Craters look alike at every size, so it serves for metres and for kilometres.
export function pits(n = 512, tile = 120) {
  const h = new Float32Array(n * n),
    r = rng(404),
    t = tile / n;
  for (let k = 0; k < 900; k++) {
    const R = 0.95 / Math.sqrt(1 - 0.99 * r()),
      old = r(),
      d = R * mix(0.26, 0.06, old),
      w = mix(0.18, 0.34, old),
      ci = r() * n,
      cj = r() * n,
      q = (R * 2.2) / t;
    for (let j = Math.floor(cj - q); j <= cj + q; j++)
      for (let i = Math.floor(ci - q); i <= ci + q; i++) {
        const e = (Math.hypot(i - ci, j - cj) * t) / R;
        if (e < 2.2)
          h[(((j % n) + n) % n) * n + (((i % n) + n) % n)] +=
            d * ((e < 1 ? -(1 - e * e) : 0.14 * Math.pow(e, -3) * ss(2.2, 1.4, e)) + 0.3 * Math.exp(-Math.pow((e - 1) / w, 2)));
      }
  }
  const o = new Float32Array(n * n * 4),
    y = new Float32Array(n * 2),
    hull = new Int32Array(n * 2);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n * 2; i++) y[i] = h[j * n + (i % n)];
    for (const way of [1, -1]) {
      let c = 0;
      for (let a = 0; a < n * 2; a++) {
        const i = way > 0 ? n * 2 - 1 - a : a;
        while (c > 1) {
          const p = hull[c - 1],
            q = hull[c - 2];
          if ((y[p] - y[i]) * Math.abs(q - i) <= (y[q] - y[i]) * Math.abs(p - i)) c--;
          else break;
        }
        if (a >= n) o[(j * n + (i % n)) * 4 + (way > 0 ? 2 : 3)] = c ? (y[hull[c - 1]] - y[i]) / (Math.abs(hull[c - 1] - i) * t) : -9;
        hull[c++] = i;
      }
    }
    const u = ((j + 1) % n) * n,
      d = ((j + n - 1) % n) * n;
    for (let i = 0; i < n; i++) {
      const su = (h[j * n + ((i + 1) % n)] - h[j * n + ((i + n - 1) % n)]) / (2 * t),
        sv = (h[u + i] - h[d + i]) / (2 * t),
        k = (j * n + i) * 4;
      o[k] = SUN[0] * su + ACROSS[0] * sv;
      o[k + 1] = SUN[1] * su + ACROSS[1] * sv;
    }
  }
  return o;
}
// A small square of ground that repeats: pits, pebbles and grit. Returns slopes, height and hollows.
export function grit(n = 512, tile = 6) {
  const h = new Float32Array(n * n),
    r = rng(11),
    t = tile / n,
    add = (x, y, R, fn) => {
      const q = Math.ceil(R / t);
      const ci = x / t,
        cj = y / t;
      for (let j = Math.floor(cj - q); j <= cj + q; j++)
        for (let i = Math.floor(ci - q); i <= ci + q; i++) {
          const d = (Math.hypot(i - ci, j - cj) * t) / R;
          if (d < 1) h[(((j % n) + n) % n) * n + (((i % n) + n) % n)] += fn(d);
        }
    };
  const per = (x, y, p, s) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      fx = x - i,
      fy = y - j,
      u = fx * fx * (3 - 2 * fx),
      v = fy * fy * (3 - 2 * fy),
      g = (a, b) => perm[(perm[((((a % p) + p) % p) + s) & 255] + (((b % p) + p) % p)) & 255] / 255 - 0.5;
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i / n,
        y = j / n;
      h[j * n + i] =
        0.046 * per(x * 7, y * 7, 7, 1) +
        0.022 * per(x * 16, y * 16, 16, 5) +
        0.01 * per(x * 37, y * 37, 37, 9) +
        0.009 * per(x * 83, y * 83, 83, 17) +
        0.005 * per(x * 171, y * 171, 171, 31);
    }
  for (let k = 0; k < 210; k++) {
    const R = 0.045 / Math.sqrt(1 - 0.985 * r()),
      d = R * (0.05 + 0.17 * r() * r()),
      q = Math.min(R, 0.42);
    add(r() * tile, r() * tile, q * 1.9, e => {
      e *= 1.9;
      return d * (q / R) * ((e < 1 ? -(1 - e * e) : 0) + 0.32 * Math.exp(-Math.pow((e - 1) / 0.3, 2))) * ss(1.9, 1.5, e);
    });
  }
  for (let k = 0; k < 1100; k++) {
    const R = 0.011 / Math.sqrt(1 - 0.96 * r());
    add(r() * tile, r() * tile, R, e => R * 0.75 * Math.sqrt(1 - e * e));
  }
  const o = new Float32Array(n * n * 4);
  let m = 0;
  for (const v of h) m += v;
  m /= n * n;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i,
        a = j * n + ((i + 1) % n),
        b = j * n + ((i + n - 1) % n),
        c = ((j + 1) % n) * n + i,
        d = ((j + n - 1) % n) * n + i,
        e = 5;
      let lo = 0;
      for (const [p, q] of [
        [e, 0],
        [-e, 0],
        [0, e],
        [0, -e],
      ])
        lo += h[((j + q + n) % n) * n + ((i + p + n) % n)];
      o.set([(h[a] - h[b]) / (2 * t), (h[c] - h[d]) / (2 * t), h[k] - m, cl(0.5 + (h[k] - lo / 4) * 14, 0, 1)], k * 4);
    }
  return o;
}
