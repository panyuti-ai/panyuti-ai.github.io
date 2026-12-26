// The house from outside, and everything that stands around it. Each thing is its own piece, so it can sit on the ground and move.
import { PI, V, place, THREE, rng, rb, rod, ring, pipe, txt, pic, canvas } from './kit.js';
import { base, flat, cushion, lantern, stick, telescope } from './land.js';
import { blob, ell, cap, half } from './me.js';
import { skins } from './skins.js';
import { thingDefs } from './things.js';
import { robot } from './bots.js';
import { H, PLACE, DUCKY, ROVERY, cut, bank } from './plan.js';
import { grid, arc, inDoor, port, snapPort, leaf } from './house.js';
const G = H.ground,
  D = H.door,
  PO = H.port,
  L = H.lock;
// only the closed outside skin: also used to keep daylight out of the room when its light is worked out
export function shell(w, m = 'panel') {
  const g = 0.2,
    z0 = H.z0 - 0.17,
    z1 = H.z1 + 0.2,
    W = z1 - z0,
    S = arc(g),
    R = H.R + 0.1,
    o = { out: 1, tint: '#f4f1ea' };
  grid(
    w,
    m,
    150,
    60,
    (u, v) => {
      const c = cut(u, 1, g);
      return [c[0], c[1], z0 + v * W];
    },
    {
      ...o,
      uvs: (u, v) => [(z0 + v * W) / 2.2 + 0.2, S(u) / 2.2],
      skip: p => (p.x < 0 && port(p) < PO.r) || (p.x > 0 && Math.abs(p.z - D.z) < L.hz - 0.02 && p.y < L.h - 0.02),
      snap: snapPort,
    },
  );
  grid(
    w,
    m,
    130,
    14,
    (u, v) => {
      const a = PI * 1.5 - 2 * PI * u,
        c = cut(u, 1, g);
      return [Math.cos(a) * R * (1 - v) + c[0] * v, (H.cy + Math.sin(a) * R) * (1 - v) + c[1] * v, z0 - 0.05 * Math.sin(v * PI)];
    },
    { ...o, uvs: (u, v, p) => [p.x / 2.2 + 0.3, p.y / 2.2] },
  );
  grid(
    w,
    m,
    100,
    18,
    (u, v) => {
      const c = cut(u, 1, g),
        k = Math.sin((v * PI) / 2);
      return [c[0] * k, 1.7 + (c[1] - 1.7) * k, z1 + 0.62 * Math.cos((v * PI) / 2)];
    },
    { tint: o.tint, uvs: (u, v, p) => [p.x / 2.2, p.y / 2.2] },
  );
  const a = 3.0,
    b = L.x1 + 0.02,
    q = L.hz + 0.13,
    h = L.h + 0.16;
  grid(w, m, 24, 20, (u, v) => [a + (b - a) * u, G + (h - G) * v, D.z - q], { out: 1, uvs: (u, v) => [u, v * 1.2], tint: o.tint });
  grid(w, m, 24, 20, (u, v) => [a + (b - a) * u, G + (h - G) * v, D.z + q], { uvs: (u, v) => [u + 0.2, v * 1.2], tint: o.tint });
  grid(w, m, 24, 18, (u, v) => [a + (b - a) * u, h, D.z + q - 2 * q * v], { uvs: (u, v) => [u, v * 0.8], tint: o.tint });
  const E = D.w / 2 + 0.02;
  grid(w, m, 20, 26, (u, v) => [b, G + (h - G) * v, D.z + q - 2 * q * u], {
    uvs: (u, v) => [u * 0.8, v * 1.2],
    tint: o.tint,
    skip: p => Math.abs(p.z - D.z) < E - 0.04 && p.y < D.h - 0.03 && p.y > 0.02,
  });
}
function hull(w) {
  shell(w);
  const g = 0.2,
    z0 = H.z0 - 0.17,
    R = H.R + 0.1,
    cy = H.cy;
  ring(w, 'metal', 0, cy, z0 - 0.05, R + 0.1, 0.13, { seg: 110, rs: 16, tint: '#c9d0d8' });
  ring(w, 'dark', 0, cy, z0 - 0.13, R + 0.015, 0.03, { seg: 110, rs: 8, tint: '#4a525e' });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 2 * PI;
    w.at(Math.sin(a) * (R + 0.1), cy + Math.cos(a) * (R + 0.1), z0 - 0.18, PI, () =>
      rod(w, 'metal', 0, 0, 0, 0.024, 0.02, 0.024, { tint: '#8f9aa8', seg: 6 }),
    );
  }
  const loop = (z, r, t) =>
    w.tube(
      'paint',
      Array.from({ length: 100 }, (_, i) => {
        const c = cut(i / 100, 1, g + 0.01);
        return [c[0], c[1], z];
      }),
      r,
      { tint: t, seg: 190, rs: 9, closed: true },
    );
  loop(z0 + 0.02, 0.085, '#dfe3e6');
  for (const z of [0.55, 2.0, 4.0, 4.55]) loop(z, 0.045, '#c3cad2');
  w.at(-3.155, PO.y, PO.z, -PI / 2, () => {
    ring(w, 'metal', 0, 0, 0.02, PO.r + 0.06, 0.06, { seg: 60, rs: 12, tint: '#c9d0d8' });
  });
  // way in and out
  const b = L.x1 + 0.02,
    z = D.z,
    q = L.hz + 0.13,
    h = L.h + 0.16;
  for (const s of [-1, 1]) {
    rb(w, 'gloss', b + 0.02, 0, z + s * (D.w / 2 + 0.07), 0.1, D.h + 0.12, 0.13, 0.025, { tint: '#e2742c', rs: 3 });
    for (const y of [G + 0.02, h]) stick(w, 'paint', [3.1, y, z + s * q], [b, y, z + s * q], 0.045, { tint: '#c3cad2', seg: 12 });
    stick(w, 'paint', [b, G, z + s * q], [b, h, z + s * q], 0.045, { tint: '#c3cad2', seg: 12 });
  }
  rb(w, 'gloss', b + 0.02, D.h, z, 0.1, 0.13, D.w + 0.28, 0.025, { tint: '#e2742c', rs: 3 });
  stick(w, 'paint', [b, h, z - q], [b, h, z + q], 0.045, { tint: '#c3cad2', seg: 12 });
  stick(w, 'metal', [b + 0.09, D.h + 0.1, z - q - 0.95], [b + 0.09, D.h + 0.1, z + q - 0.1], 0.022, { tint: '#8b97a8', seg: 10 });
  w.at(b + 0.02, h - 0.1, z, PI / 2, () => {
    rb(w, 'dark', 0, 0, 0.06, 0.34, 0.05, 0.14, 0.012, { tint: '#5a6472' });
    w.box('lamp', 0, -0.012, 0.07, 0.28, 0.014, 0.08, { tint: '#ffd9a0' });
    w.halo(0, -0.03, 0.1, 0.55, '#ffb863', 0.4);
    w.lamp(0, -0.1, 0.12, '#ffcf95', 0.85, 0.1);
  });
  // the outer door as you see it from outside. it slides together with its inner side
  w.pivot.doorOut = [0, 0, 0];
  w.part('doorOut', () => {
    const X = 5.15;
    leaf(w, 'gloss', 5.126, X, 0.012, D.h + 0.012, z, D.w + 0.06, 1.52, 0.185, { tint: '#eef0f1', sides: [1] });
    w.at(X, 0, z, PI / 2, () => {
      ring(w, 'metal', 0, 1.52, 0.004, 0.195, 0.024, { tint: '#aeb8c4', seg: 48 });
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4 + 0.2;
        rod(w, 'metal', Math.sin(a) * 0.245, 1.52 + Math.cos(a) * 0.245, 0, 0.011, 0.009, 0.009, { tint: '#8b97a8', seg: 6 });
      }
      rb(w, 'gloss', 0, 0.5, 0.001, D.w + 0.02, 0.15, 0.004, 0.001, { tint: '#e2742c', rs: 1 });
      rb(w, 'gloss', 0, 0.43, 0.001, D.w + 0.02, 0.03, 0.004, 0.001, { tint: '#3f5a74', rs: 1 });
      ring(w, 'metal', 0, 1.0, 0.055, 0.105, 0.013, { tint: '#d9a441', seg: 40 });
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * PI) / 3;
        stick(w, 'metal', [0, 1.0, 0.055], [Math.sin(a) * 0.105, 1.0 + Math.cos(a) * 0.105, 0.055], 0.009, { tint: '#d9a441', seg: 10 });
      }
      rod(w, 'metal', 0, 1.0, 0, 0.03, 0.026, 0.062, { tint: '#aeb8c4', seg: 24 });
    });
  });
  rb(w, 'metal', b + 0.74, -0.06, z, 1.42, 0.06, 1.72, 0.012, { tint: '#9aa5b2' });
  flat(w, 'dark', b + 0.06, b + 1.42, 0.0015, z - 0.82, z + 0.82, { nu: 26, nv: 30, tint: '#a5aebb' });
  for (let i = 0; i < 12; i++) rb(w, 'metal', b + 0.12 + i * 0.112, 0, z, 0.022, 0.008, 1.6, 0.002, { rs: 1, tint: '#7b8694' });
  rb(w, 'metal', b + 1.66, -0.17, z, 0.34, 0.05, 1.3, 0.01, { tint: '#9aa5b2' });
  rb(w, 'metal', b + 0.8, -0.17, z - 1.0, 1.1, 0.05, 0.34, 0.01, { tint: '#9aa5b2' });
  for (const s of [-1, 1])
    for (const x of [b + 0.12, b + 1.36])
      stick(w, 'metal', [x, G - 0.3, z + s * 0.8], [x, -0.02, z + s * 0.8], 0.035, { tint: '#8b97a8', seg: 12 });
  for (const s of [1])
    pipe(
      w,
      'metal',
      [
        [b + 0.26, 0, z + s * 0.8],
        [b + 0.26, 0.94, z + s * 0.8],
        [b + 1.34, 0.94, z + s * 0.8],
        [b + 1.72, 0.7, z + s * 0.8],
        [b + 1.72, G - 0.2, z + s * 0.8],
      ],
      0.022,
      { tint: '#d9a441', R: 0.14, seg: 60 },
    );
  w.quad('patchm', [b + 0.95, 0.012, z + 0.4], [b + 0.95, 0.012, z - 0.4], [b + 0.38, 0.012, z - 0.4], [b + 0.38, 0.012, z + 0.4], {
    nu: 14,
    nv: 10,
    tint: '#ffffff',
    uv: pic(w, 420, 300, (g, a, b) => {
      g.fillStyle = '#7d5232';
      g.fillRect(0, 0, a, b);
      const r = rng(4);
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(40,22,10,.35)' : 'rgba(230,190,140,.25)';
        g.fillRect(r() * a, r() * b, 2, 6);
      }
      g.strokeStyle = '#2b1a0e';
      g.lineWidth = 10;
      g.strokeRect(16, 16, a - 32, b - 32);
      txt(g, 'COME BACK', a / 2, 112, 62, '#2b1a0e', { w: 700 });
      txt(g, 'with questions', a / 2, 190, 50, '#2b1a0e', { f: 'HAND' });
    }),
  });
  w.at(b + 0.075, 1.46, z - 0.82, PI / 2, () => {
    rb(w, 'wood', 0, -0.13, 0.012, 0.34, 0.26, 0.022, 0.006, { tint: '#8a5f3c' });
    w.card('patchm', 0, 0, 0.0245, 0.31, 0.23, {
      nu: 6,
      nv: 5,
      tint: '#ffffff',
      uv: pic(w, 420, 312, (g, a, b) => {
        g.fillStyle = '#f6e7cc';
        g.fillRect(0, 0, a, b);
        txt(g, 'Yu-Ting Pan', a / 2, 92, 62, '#2b1a0e', { f: 'HAND' });
        txt(g, 'software engineer', a / 2, 160, 34, '#7d5232', { w: 600 });
        txt(g, 'The door is open.', a / 2, 238, 40, '#c9482a', { f: 'HAND' });
      }),
    });
  });
  // a wind chime. there is no wind
  w.at(b + 0.62, 0, z + q + 0.02, 0, () => {
    stick(w, 'metal', [-0.5, 2.3, -0.1], [0.3, 2.36, 0.06], 0.012, { tint: '#8b97a8' });
    w.cyl('wood', 0.22, 2.04, 0.06, 0.062, 0.062, 0.014, { seg: 26, tint: '#8a5f3c' });
    stick(w, 'dark', [0.22, 2.05, 0.06], [0.22, 2.35, 0.06], 0.003);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3,
        x = 0.22 + Math.sin(a) * 0.046,
        y = 0.06 + Math.cos(a) * 0.046;
      stick(w, 'chrome', [x, 1.98 - 0.1 - i * 0.035, y], [x, 1.98, y], 0.0065, { tint: '#f0d8a8', seg: 10 });
      stick(w, 'dark', [x, 1.98, y], [x, 2.05, y], 0.0012);
    }
    stick(w, 'dark', [0.22, 1.62, 0.06], [0.22, 2.05, 0.06], 0.0014);
    w.cyl('wood', 0.22, 1.86, 0.06, 0.024, 0.024, 0.01, { seg: 18, tint: '#a8713f' });
    rb(w, 'gloss', 0.22, 1.54, 0.06, 0.06, 0.09, 0.005, 0.002, { tint: '#d8643c' });
  });
  // things a house needs up here
  for (const [x, z, r] of [
    [4.15, 5.05, 0.46],
    [4.05, 6.02, 0.4],
  ]) {
    w.sph('foil', x, G + r + 0.16, z, r, { ws: 40, hs: 28, tint: '#ffd27a' });
    ring(w, 'metal', x, G + r + 0.16, z, r + 0.012, 0.022, { rx: PI / 2, tint: '#aab4c0', seg: 50 });
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + 0.78;
      stick(
        w,
        'metal',
        [x + Math.sin(a) * r, G + r + 0.16, z + Math.cos(a) * r],
        [x + Math.sin(a) * r * 1.1, G - 0.1, z + Math.cos(a) * r * 1.1],
        0.018,
        { tint: '#8b97a8' },
      );
    }
  }
  pipe(
    w,
    'metal',
    [
      [4.15, G + 1.08, 5.05],
      [4.15, 1.3, 5.05],
      [3.4, 1.3, 4.9],
      [3.0, 1.3, 4.6],
    ],
    0.028,
    { tint: '#c3cad2', R: 0.14 },
  );
  pipe(
    w,
    'metal',
    [
      [4.05, G + 0.98, 6.02],
      [4.05, 0.98, 6.02],
      [4.15, 0.98, 5.4],
      [4.15, 0.7, 5.05],
    ],
    0.022,
    { tint: '#d9a441', R: 0.1 },
  );
  w.at(-1.3, 3.7, 3.5, 0, () => {
    stick(w, 'metal', [0, 0, 0], [0, 2.3, 0], 0.024, { r1: 0.012, tint: '#aab4c0' });
    for (let i = 0; i < 3; i++)
      stick(w, 'metal', [-0.34 + i * 0.06, 1.2 + i * 0.34, 0], [0.34 - i * 0.06, 1.2 + i * 0.34, 0], 0.008, { tint: '#aab4c0' });
    w.sph('blink', 0, 2.34, 0, 0.034, { tint: '#ff4a34', ws: 14, hs: 10 });
  });
  w.at(1.2, 3.72, 3.3, 0, () => {
    rb(w, 'dark', 0, 0, 0, 0.7, 0.22, 0.5, 0.03, { tint: '#8b97a8' });
    for (let i = 0; i < 6; i++) rb(w, 'dark', 0, 0.03 + i * 0.03, 0.255, 0.6, 0.012, 0.01, 0.002, { rs: 1, tint: '#4a525e' });
  });
  // little lamps on a string, from the roof to two poles
  const P = [
    [2.9, 3.05, -1.2],
    [5.5, 2.25, -3.3],
    [5.9, 2.15, -6.4],
  ];
  for (const p of P.slice(1)) {
    stick(w, 'metal', [p[0], G - 0.2, p[2]], [p[0], p[1] + 0.06, p[2]], 0.022, { tint: '#8b97a8', seg: 10 });
  }
  for (let k = 0; k < 2; k++) {
    const q = w.wire('dark', P[k], P[k + 1], 0.26, 0.005, { cast: true });
    for (let i = 0; i < 8; i++) {
      const [x, y, z] = q((i + 0.5) / 8);
      w.sph('bulb', x, y - 0.05, z, 0.026, { tint: '#ffcf8a', ws: 12, hs: 9, sy: 1.2 });
      w.halo(x, y - 0.05, z, 0.24, '#ffb050', 0.5);
      if (i % 2) w.lamp(x, y - 0.1, z, '#ffc67a', 0.16, 0.03);
    }
  }
}
export function yard(atlas = 2048) {
  const w = skins(base(9, atlas));
  thingDefs(w);
  w.bake = { gather: 200, bounces: 2 };
  w.pivot = {};
  w.home = {};
  w.sky2 = d => (d[1] > 0 ? [1, 1, 1] : [0.0, 0.0, 0.0]);
  w.def('soil', { albedo: [0.24, 0.24, 0.25], ghost: 1 });
  w.def('foil', {
    albedo: [0.9, 0.68, 0.3],
    rough: 0.26,
    metal: 0.9,
    f0: 0.8,
    bump: 0.01,
    map: () =>
      canvas(512, 512, (g, a, b) => {
        const r = rng(14);
        g.fillStyle = '#c9c9c9';
        g.fillRect(0, 0, a, b);
        for (let i = 0; i < 420; i++) {
          const x = r() * a,
            y = r() * b,
            q = 14 + r() * 50,
            t = r() * 6.28;
          g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '90,90,90'},${0.1 + r() * 0.28})`;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q);
          g.lineTo(x + Math.cos(t + 0.9) * q * 0.8, y + Math.sin(t + 0.9) * q * 0.8);
          g.fill();
        }
      }),
  });
  w.def('solar', {
    albedo: [0.05, 0.08, 0.2],
    rough: 0.14,
    f0: 0.07,
    gloss: 1.1,
    map: () =>
      canvas(512, 512, (g, a, b) => {
        g.fillStyle = '#c9d2da';
        g.fillRect(0, 0, a, b);
        const n = 6,
          s = a / n;
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const k = g.createLinearGradient(i * s, j * s, i * s + s, j * s + s);
            k.addColorStop(0, '#142a5c');
            k.addColorStop(1, '#0b1636');
            g.fillStyle = k;
            g.beginPath();
            g.roundRect(i * s + 2.5, j * s + 2.5, s - 5, s - 5, 9);
            g.fill();
            g.strokeStyle = 'rgba(190,206,224,.5)';
            g.lineWidth = 1;
            for (let q = 1; q < 4; q++) {
              g.beginPath();
              g.moveTo(i * s + (q * s) / 4, j * s + 3);
              g.lineTo(i * s + (q * s) / 4, j * s + s - 3);
              g.stroke();
            }
          }
      }),
  });
  w.def('turf', {
    albedo: [0.12, 0.34, 0.12],
    rough: 1,
    gloss: 0.05,
    map: () =>
      canvas(256, 256, (g, a, b) => {
        const r = rng(2);
        g.fillStyle = '#3c8a3a';
        g.fillRect(0, 0, a, b);
        for (let i = 0; i < 9000; i++) {
          g.fillStyle = `hsl(${100 + r() * 24},${42 + r() * 20}%,${20 + r() * 30}%)`;
          g.fillRect(r() * a, r() * b, 1.5, 4);
        }
      }),
  });
  w.def('mesh', {
    albedo: [0.6, 0.6, 0.62],
    rough: 0.35,
    metal: 0.6,
    f0: 0.6,
    cut: 1,
    double: 1,
    map: () =>
      canvas(256, 256, (g, a, b) => {
        g.clearRect(0, 0, a, b);
        g.strokeStyle = '#d5d9de';
        g.lineWidth = 7;
        for (let i = -4; i < 9; i++) {
          g.beginPath();
          g.moveTo(i * 32, 0);
          g.lineTo(i * 32 + 128, 256);
          g.moveTo(i * 32 + 128, 0);
          g.lineTo(i * 32, 256);
          g.stroke();
        }
      }),
  });
  w.def('dash', { kind: 'glow', strength: 1.1, map: () => document.createElement('canvas') });
  w.def('ping', { kind: 'glow', strength: 2.4, u: 'ping' });
  w.def('blink', { kind: 'glow', strength: 6, u: 'blink' });
  w.def('fire2', { kind: 'glow', strength: 9, u: 'burn' });
  for (let i = 0; i < 1; i++) flat(w, 'soil', -34, 38, G, -34, 20, { nu: 60, nv: 45 });
  hull(w);
  const at = (name, p, ry, fn, o = {}) => {
    w.pivot[name] = [p[0], G, p[1]];
    w.home[name] = { at: p, ry };
    const run = () => w.at(p[0], G, p[1], ry, fn, o);
    o.free ? run() : w.part(name, run);
  };
  // the yellow robot and its flag
  {
    const [x, z] = PLACE.bot,
      s = 1.02;
    w.home.why = { at: [x, z], ry: 0.32, s };
    w.at(x, G, z, 0.32, () => robot(w, 'why', '#f2b32c', { tip: '#ffd06a' }), { s });
    for (const q of ['Body', 'Head', 'Eyes', 'ArmL', 'ArmR', 'LegL', 'LegR']) w.pivot['why' + q] = [x, G, z];
    at('flag', [x + 0.72, z + 0.1], 0.3, () => {
      stick(w, 'metal', [0, -0.3, 0], [0, 2.02, 0], 0.017, { tint: '#e6ecf2', seg: 12 });
      w.sph('metal', 0, 2.04, 0, 0.026, { tint: '#e2b25a' });
      stick(w, 'metal', [0, 1.98, 0], [0.92, 1.98, 0], 0.009, { tint: '#e6ecf2' });
      w.quad('patchm', [0.02, 1.36, 0], [0.92, 1.36, 0], [0.92, 1.97, 0], [0.02, 1.97, 0], {
        nu: 30,
        nv: 14,
        two: true,
        back: 'patchm',
        uv: pic(w, 360, 244, (g, a, b) => {
          g.fillStyle = '#f2b431';
          g.fillRect(0, 0, a, b);
          txt(g, '?', a / 2, b * 0.55, 210, '#12233a', { w: 700, f: 'HEAD' });
        }),
        bend: (p, u, v) => {
          p.z += (Math.sin(u * 7) * 0.035 + Math.sin(u * 13 + 1) * 0.015) * (1.25 - v);
          p.y -= (1 - v) * 0.02 * Math.sin(u * 5);
        },
      });
    });
  }
  // a place to lie down and look up
  at('chair', PLACE.chair, 0.1, () => {
    const F = '#c08a58';
    for (const s of [-1, 1]) {
      stick(w, 'wood', [s * 0.33, 0.3, -0.95], [s * 0.33, 0.34, 0.22], 0.021, { tint: F, seg: 12 });
      stick(w, 'wood', [s * 0.33, 0.34, 0.2], [s * 0.33, 0.92, 0.86], 0.021, { tint: F, seg: 12 });
      stick(w, 'wood', [s * 0.3, -0.02, -0.7], [s * 0.3, 0.36, -0.4], 0.019, { tint: F, seg: 12 });
      stick(w, 'wood', [s * 0.3, -0.02, -0.02], [s * 0.3, 0.36, -0.3], 0.019, { tint: F, seg: 12 });
      stick(w, 'wood', [s * 0.3, -0.02, 0.55], [s * 0.3, 0.66, 0.56], 0.017, { tint: F, seg: 12 });
      rb(w, 'wood', s * 0.36, 0.53, -0.02, 0.07, 0.024, 0.52, 0.01, { tint: F });
      stick(w, 'wood', [s * 0.355, 0.34, -0.22], [s * 0.355, 0.54, -0.22], 0.014, { tint: F });
    }
    for (const [y, z] of [
      [0.3, -0.95],
      [0.34, 0.21],
      [0.92, 0.86],
    ])
      stick(w, 'wood', [-0.33, y, z], [0.33, y, z], 0.018, { tint: F, seg: 12 });
    const prof = t =>
      t < 0.62
        ? [0.3 + (t / 0.62) * 0.04, -0.95 + (t / 0.62) * 1.16]
        : [0.34 + ((t - 0.62) / 0.38) * 0.58, 0.21 + ((t - 0.62) / 0.38) * 0.65];
    w.quad('cloth', [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], {
      nu: 14,
      nv: 34,
      two: true,
      tint: '#e9e2d2',
      tintBack: '#d9cfba',
      bend: (p, u, v) => {
        const [y, z] = prof(1 - v);
        return V((u - 0.5) * 0.64, y - 0.035 * Math.sin(u * PI) + 0.004, z);
      },
    });
    for (const s of [-0.2, 0.0, 0.2])
      w.quad('cloth', [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], {
        nu: 3,
        nv: 34,
        tint: s ? '#2f6a94' : '#e2742c',
        bend: (p, u, v) => {
          const [y, z] = prof(1 - v),
            x = s + (u - 0.5) * 0.07;
          return V(x, y - 0.035 * Math.sin((x / 0.64 + 0.5) * PI) + 0.0065, z);
        },
      });
    cushion(w, 0, 0.9, 0.74, 0.46, 0.24, 0.13, '#e2a03a', { rx: -0.72 });
    w.at(0.78, 0, -0.1, 0, () => {
      w.cyl('wood', 0, 0.4, 0, 0.21, 0.21, 0.024, { seg: 36, tint: '#d9b083' });
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094;
        stick(w, 'wood', [Math.sin(a) * 0.16, -0.02, Math.cos(a) * 0.16], [Math.sin(a) * 0.06, 0.4, Math.cos(a) * 0.06], 0.013, {
          tint: F,
        });
      }
      w.at(-0.05, 0.424, -0.05, 0, () => lantern(w, 1.0, { k: 0.3 }));
      w.at(0.1, 0.424, 0.06, 0, () => {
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
          { tint: '#c79a6c', seg: 28 },
        );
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
          { seg: 32 },
        );
        w.cyl('paint', 0, 0.121, 0, 0.0425, 0.0425, 0.0014, { seg: 30, tint: '#f6e7cc' });
        stick(w, 'gloss', [0.008, 0.02, 0], [-0.022, 0.2, 0.012], 0.0062, { tint: '#ff7a3a', seg: 12 });
      });
    });
  });
  at('scope', PLACE.scope, -0.2, () => telescope(w, { up: 0.4 }));
  // rover, looks towards -z. one mudguard is a map and tape, as on Apollo 17
  at(
    'rover',
    PLACE.rover,
    ROVERY,
    () => {
      const M = '#c3cad2';
      for (const s of [-1, 1]) {
        pipe(
          w,
          'metal',
          [
            [s * 0.52, 0.46, -1.3],
            [s * 0.56, 0.46, 0.1],
            [s * 0.56, 0.46, 1.28],
          ],
          0.034,
          { tint: M },
        );
        pipe(
          w,
          'metal',
          [
            [s * 0.56, 0.46, 0.55],
            [s * 0.56, 1.1, 0.72],
            [s * 0.44, 1.62, 0.76],
            [0, 1.66, 0.76],
          ],
          0.024,
          { tint: '#d9a441', R: 0.22, seg: 50 },
        );
        w.at(s * 0.34, 0.52, 0.34, 0, () => {
          cushion(w, 0, 0.06, -0.05, 0.5, 0.52, 0.15, '#d8643c', { rx: PI / 2 });
          cushion(w, 0, 0.4, 0.24, 0.5, 0.6, 0.14, '#d8643c', { rx: -0.22 });
          stick(w, 'metal', [-0.24, 0.0, 0.2], [-0.24, 0.62, 0.34], 0.014, { tint: M });
          stick(w, 'metal', [0.24, 0.0, 0.2], [0.24, 0.62, 0.34], 0.014, { tint: M });
        });
        rb(w, 'dark', s * 0.3, 0.43, -1.36, 0.12, 0.1, 0.06, 0.02, { tint: '#5a6472' });
        w.at(s * 0.3, 0.48, -1.392, PI, () => rod(w, 'soft', 0, 0, 0, 0.042, 0.04, 0.012, { tint: '#eaf4ff', seg: 24 }));
        w.halo(s * 0.3, 0.48, -1.42, 0.34, '#cfe4ff', 0.32);
      }
      for (const z of [-1.28, -0.5, 0.55, 1.26]) stick(w, 'metal', [-0.56, 0.46, z], [0.56, 0.46, z], 0.03, { tint: M, seg: 12 });
      rb(w, 'dark', 0, 0.478, -0.5, 1.02, 0.022, 1.3, 0.008, { tint: '#8b97a8' });
      rb(w, 'gloss', 0, 0.47, 0.98, 1.02, 0.2, 0.54, 0.03, { tint: '#e6e9ec', rs: 3 });
      rb(w, 'gloss', 0, 0.5, -1.1, 0.86, 0.2, 0.34, 0.05, { tint: '#e6e9ec', rs: 4 });
      w.at(
        0,
        0.86,
        -0.78,
        0,
        () => {
          rb(w, 'gloss', 0, -0.09, 0, 0.56, 0.17, 0.08, 0.03, { tint: '#2b333f', rs: 4 });
          stick(w, 'metal', [0, -0.3, -0.06], [0, -0.08, 0], 0.022, { tint: M });
        },
        { rx: -0.42 },
      );
      w.at(-0.16, 0.955, -0.725, 0, () => w.card('dash', 0, 0, 0, 0.2, 0.11), { rx: -0.42 });
      for (let i = 0; i < 4; i++)
        w.at(
          0.04 + i * 0.055,
          0.955,
          -0.722,
          0,
          () => rod(w, 'gloss', 0, 0, 0, 0.014, 0.012, 0.014, { tint: ['#d8643c', '#d9a441', '#6fa3c2', '#e9edf2'][i], seg: 14 }),
          { rx: -0.42 },
        );
      w.at(-0.34, 0.8, -0.52, 0, () => {
        stick(w, 'metal', [0, -0.28, -0.2], [0, 0, 0], 0.016, { tint: M });
        ring(w, 'dark', 0, 0.012, 0.01, 0.135, 0.014, { rx: -0.95, seg: 40, tint: '#39414d' });
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094;
          stick(
            w,
            'metal',
            [0, 0, 0],
            [Math.sin(a) * 0.125, 0.012 + Math.cos(a) * 0.125 * Math.cos(0.95), 0.01 - Math.cos(a) * 0.125 * Math.sin(0.95)],
            0.007,
            { tint: M },
          );
        }
      });
      stick(w, 'metal', [-0.42, 0.6, 1.16], [-0.42, 1.72, 1.16], 0.012, { tint: M });
      w.at(-0.42, 1.75, 1.16, -0.35, () =>
        w
          .lathe(
            'paint',
            [
              [0.2, 0.09],
              [0.155, 0.046],
              [0.08, 0.012],
              [0, 0],
            ],
            0,
            0.001,
            0,
            { seg: 32, tint: '#d7dde4', rx: -1.35 },
          )
          .lathe(
            'paint',
            [
              [0, 0],
              [0.08, 0.012],
              [0.155, 0.046],
              [0.2, 0.09],
            ],
            0,
            0,
            0,
            { seg: 32, tint: '#e9edf2', rx: -1.35 },
          ),
      );
      for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const taped = x > 0 && z > 0;
        grid(
          w,
          taped ? 'patchm' : 'gloss',
          6,
          16,
          (u, v) => {
            const a = -0.95 + v * 1.9;
            return [x * (0.62 + 0.3 * u), 0.4 + Math.cos(a) * 0.47, z * 0.86 + Math.sin(a) * 0.47];
          },
          {
            out: x > 0 ? 1 : 0,
            tint: taped ? '#ffffff' : '#e2742c',
            uv: taped
              ? pic(w, 220, 300, (g, a, b) => {
                  g.fillStyle = '#e9dcc0';
                  g.fillRect(0, 0, a, b);
                  g.strokeStyle = '#8a7a5c';
                  g.lineWidth = 2;
                  const r = rng(6);
                  for (let i = 0; i < 14; i++) {
                    g.beginPath();
                    g.ellipse(r() * a, r() * b, 8 + r() * 26, 6 + r() * 22, r(), 0, 7);
                    g.stroke();
                  }
                  txt(g, 'MAP', 50, 34, 26, '#8a4a2c', { w: 700 });
                  g.fillStyle = 'rgba(150,158,168,.92)';
                  for (const y of [0, 96, 196, 276]) {
                    g.save();
                    g.translate(0, y);
                    g.rotate((r() - 0.5) * 0.12);
                    g.fillRect(-9, 0, a + 20, 24);
                    g.restore();
                  }
                })
              : undefined,
          },
        );
        stick(w, 'metal', [x * 0.54, 0.46, z * 0.86], [x * 0.72, 0.4, z * 0.86], 0.034, { tint: M, seg: 12 });
      }
    },
    {},
  );
  for (const [n, x, z] of [
    ['wFL', -1, -1],
    ['wFR', 1, -1],
    ['wBL', -1, 1],
    ['wBR', 1, 1],
  ]) {
    const p = PLACE.rover;
    w.at(p[0], G, p[1], ROVERY, () => {
      const c = V(x * 0.77, 0.4, z * 0.86).applyMatrix4(w.m);
      w.pivot[n] = c.toArray();
      w.part(n, () =>
        w.at(x * 0.77, 0.4, z * 0.86, PI / 2, () => {
          grid(
            w,
            'mesh',
            60,
            4,
            (u, v) => {
              const a = u * 2 * PI,
                r = 0.385 - 0.02 * (2 * v - 1) ** 2;
              return [Math.cos(a) * r, Math.sin(a) * r, (v - 0.5) * 0.25];
            },
            { uvs: (u, v) => [u * 14, v * 2] },
          );
          for (const s of [-1, 1]) ring(w, 'metal', 0, 0, s * 0.122, 0.366, 0.014, { seg: 50, tint: '#aab4c0' });
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * 2 * PI;
            w.put(
              'metal',
              new THREE.BoxGeometry(0.05, 0.012, 0.24),
              place(Math.cos(a) * 0.388, Math.sin(a) * 0.388, 0, 0, 0, a + PI / 2 + (i % 2 ? 0.0 : 0.0)),
              { tint: '#8b97a8' },
            );
          }
          rod(w, 'gloss', 0, 0, -0.07, 0.15, 0.15, 0.14, { tint: '#e2742c', seg: 30 });
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 2 * PI;
            stick(w, 'metal', [Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.05], [Math.cos(a) * 0.366, Math.sin(a) * 0.366, 0.1], 0.007, {
              tint: '#aab4c0',
            });
            stick(w, 'metal', [Math.cos(a) * 0.14, Math.sin(a) * 0.14, -0.05], [Math.cos(a) * 0.366, Math.sin(a) * 0.366, -0.1], 0.007, {
              tint: '#aab4c0',
            });
          }
        }),
      );
    });
  }
  // golf, as in 1971
  at('golf', PLACE.golf, 0.15, () => {
    rb(w, 'dark', 0, -0.08, 0, 2.0, 0.17, 1.3, 0.014, { tint: '#8b97a8' });
    flat(w, 'turf', -0.96, 0.96, 0.094, -0.61, 0.61, { nu: 30, nv: 20, us: 3, vs: 2 });
    w.cyl('gloss', 0, 0.094, -0.25, 0.006, 0.004, 0.055, { tint: '#ff7a3a', seg: 10 });
    w.at(
      0.8,
      0.06,
      0.36,
      0.3,
      () => {
        w.cyl('gloss', 0, 0.03, 0, 0.13, 0.12, 0.72, { seg: 30, tint: '#2f6a94' });
        ring(w, 'metal', 0, 0.75, 0, 0.13, 0.012, { rx: PI / 2, tint: '#d9a441' });
        for (let i = 0; i < 4; i++) {
          const a = i * 1.6,
            x = Math.sin(a) * 0.06,
            z = Math.cos(a) * 0.06;
          stick(w, 'metal', [x, 0.4, z], [x * 1.5, 1.06 + i * 0.04, z * 1.5], 0.006, { tint: '#d8dee6' });
          w.sph('metal', x * 1.5 + 0.02, 1.09 + i * 0.04, z * 1.5, 0.034, {
            sx: 1.4,
            sz: 0.7,
            tint: ['#aab4c0', '#8a5f3c', '#aab4c0', '#39414d'][i],
          });
        }
      },
      { rx: -0.12 },
    );
    for (let i = 0; i < 5; i++)
      w.sph('gloss', -0.72 + (i % 3) * 0.055, 0.116, 0.42 + ((i / 3) | 0) * 0.055, 0.0225, { tint: '#ffffff', ws: 14, hs: 10 });
    sign(w, -2.3, -2.7, 0.42, 'Long drive', '1971, by hand: 40 yards');
  });
  w.home.ball = [PLACE.golf[0], 0.178, PLACE.golf[1] - 0.25];
  {
    const [x, z] = PLACE.golf;
    w.at(x, G, z, 0.15, () => {
      const c = V(0, 0.178, -0.25).applyMatrix4(w.m);
      w.pivot.ball = c.toArray();
      w.part('ball', () => w.sph('gloss', 0, 0.178, -0.25, 0.03, { tint: '#ffffff', ws: 26, hs: 18 }));
      const d = V(0.62, 1.51, 0.25).applyMatrix4(w.m);
      w.pivot.club = d.toArray();
      w.part('club', () => {
        stick(w, 'metal', [0.62, 1.51, 0.25], [0.105, 0.175, -0.185], 0.008, { tint: '#d8dee6', seg: 12 });
        stick(w, 'dark', [0.62, 1.51, 0.25], [0.51, 1.225, 0.157], 0.014, { tint: '#39414d', seg: 14 });
        rb(w, 'metal', 0.055, 0.112, -0.2, 0.118, 0.066, 0.026, 0.011, { tint: '#c2cad4', ry: 0.06, rs: 4 });
        stick(w, 'gloss', [0.112, 0.195, -0.182], [0.128, 0.232, -0.175], 0.011, { tint: '#e2742c', seg: 12 });
      });
    });
  }
  // a hammer and a feather
  at('stand', PLACE.drop, -0.35, () => {
    rb(w, 'metal', 0, -0.03, 0, 1.5, 0.07, 0.9, 0.016, { tint: '#aab4c0' });
    for (const s of [-1, 1]) stick(w, 'metal', [s * 0.62, 0.02, 0], [s * 0.62, 2.62, 0], 0.03, { tint: '#d9a441', seg: 14 });
    stick(w, 'metal', [-0.66, 2.6, 0], [0.66, 2.6, 0], 0.026, { tint: '#d9a441', seg: 14 });
    for (const s of [-1, 1]) {
      rb(w, 'dark', s * 0.28, 2.44, 0, 0.07, 0.14, 0.07, 0.012, { tint: '#5a6472' });
      w.sph('eye', s * 0.28, 2.5, 0.04, 0.01, { tint: '#7dffb0', ws: 10, hs: 8 });
    }
    for (let i = 0; i < 5; i++) {
      rb(w, 'gloss', -0.62, 0.44 + i * 0.45, 0.034, 0.06, 0.012, 0.012, 0.003, { tint: '#e6e9ec' });
    }
    sign(w, 1.15, 0.25, -0.35, 'Hammer or feather?', 'Apollo 15 tried this in 1971');
  });
  {
    const [x, z] = PLACE.drop;
    w.at(x, G, z, -0.35, () => {
      w.pivot.hammer = V(-0.28, 2.3, 0).applyMatrix4(w.m).toArray();
      w.pivot.feather = V(0.28, 2.3, 0).applyMatrix4(w.m).toArray();
      w.part('hammer', () => {
        stick(w, 'wood', [-0.28, 2.1, 0], [-0.28, 2.44, 0], 0.013, { tint: '#c08a58', seg: 12 });
        rb(w, 'metal', -0.28, 2.06, 0, 0.13, 0.052, 0.046, 0.01, { tint: '#aab4c0', rs: 3 });
      });
      w.part('feather', () => {
        w.quad('paint', [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], {
          nu: 6,
          nv: 16,
          two: true,
          tint: '#f4f1ea',
          tintBack: '#e2dccf',
          bend: (p, u, v) => {
            const wd = 0.075 * Math.sin(Math.min(1, v * 0.92 + 0.06) * PI) ** 0.55;
            return V(0.28 + (u - 0.5) * wd + 0.03 * v * v, 2.1 + v * 0.34, 0.012 * Math.sin(u * PI) + 0.03 * v * v);
          },
        });
        stick(w, 'paint', [0.28, 2.04, 0], [0.31, 2.44, 0.034], 0.0028, { tint: '#d9cfba' });
      });
    });
  }
  // mail
  at('pad', PLACE.rocket, 0, () => {
    w.cyl('metal', 0, -0.06, 0, 1.55, 1.62, 0.14, { seg: 64, tint: '#aab4c0' });
    const uv = pic(w, 600, 600, (g, a) => {
      const o = a / 2;
      g.fillStyle = '#4a525e';
      g.fillRect(0, 0, a, a);
      g.lineWidth = 22;
      g.strokeStyle = '#e2742c';
      g.beginPath();
      g.arc(o, o, 268, 0, 7);
      g.stroke();
      g.lineWidth = 7;
      g.strokeStyle = '#e9edf2';
      g.beginPath();
      g.arc(o, o, 210, 0, 7);
      g.stroke();
      txt(g, 'MAIL', o, 505, 50, '#e9edf2', { w: 700 });
      const k = g.createRadialGradient(o, o, 0, o, o, 160);
      k.addColorStop(0, 'rgba(0,0,0,.75)');
      k.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = k;
      g.fillRect(0, 0, a, a);
    });
    grid(
      w,
      'patchm',
      56,
      12,
      (u, v) => {
        const a = -u * 2 * PI;
        return [Math.sin(a) * 1.5 * v, 0.0815, Math.cos(a) * 1.5 * v];
      },
      {
        uvs: (u, v) => [
          uv[0] + (uv[2] - uv[0]) * (0.5 - Math.sin(u * 2 * PI) * v * 0.5),
          uv[1] + (uv[3] - uv[1]) * (0.5 - Math.cos(u * 2 * PI) * v * 0.5),
        ],
      },
    );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI;
      w.sph('bulb', Math.sin(a) * 1.56, 0.09, Math.cos(a) * 1.56, 0.035, { tint: '#ffcf8a', ws: 12, hs: 8 });
      w.halo(Math.sin(a) * 1.56, 0.1, Math.cos(a) * 1.56, 0.26, '#ffb050', 0.4);
      if (i % 2) w.lamp(Math.sin(a) * 1.7, 0.22, Math.cos(a) * 1.7, '#ffc67a', 0.22, 0.04);
    }
    sign(w, -2.1, 0.7, 0.6, 'Say hi', 'Next rocket leaves when you press');
  });
  {
    const [x, z] = PLACE.rocket;
    w.pivot.rocket = [x, G, z];
    w.part('rocket', () =>
      w.at(x, G + 0.08, z, 0, () => {
        const c = '#eef0f2',
          r = '#d9482e';
        w.lathe(
          'gloss',
          [
            [0.2, 0.46],
            [0.36, 0.66],
            [0.44, 1.05],
            [0.45, 1.45],
            [0.41, 1.95],
            [0.335, 2.35],
          ],
          0,
          0,
          0,
          { tint: c, seg: 48 },
        );
        w.lathe(
          'gloss',
          [
            [0.335, 2.35],
            [0.24, 2.68],
            [0.12, 2.95],
            [0.03, 3.1],
            [0, 3.12],
          ],
          0,
          0,
          0,
          { tint: r, seg: 48 },
        );
        ring(w, 'metal', 0, 2.35, 0, 0.337, 0.014, { rx: PI / 2, tint: '#aab4c0', seg: 50 });
        w.lathe(
          'gloss',
          [
            [0.21, 0.46],
            [0.375, 0.68],
            [0.402, 0.8],
          ],
          0,
          0,
          0,
          { tint: r, seg: 48, s: 1.01 },
        );
        w.lathe(
          'metal',
          [
            [0.1, 0.5],
            [0.17, 0.4],
            [0.215, 0.26],
            [0.2, 0.26],
            [0.09, 0.48],
          ],
          0,
          0,
          0,
          { tint: '#5a6472', seg: 36 },
        );
        for (let i = 0; i < 3; i++)
          w.at(0, 0, 0, i * 2.094 + 0.5, () => {
            const sh = new THREE.Shape();
            sh.moveTo(0.3, 0.95);
            sh.quadraticCurveTo(0.7, 0.8, 0.78, 0.0);
            sh.lineTo(0.68, 0);
            sh.quadraticCurveTo(0.6, 0.42, 0.3, 0.56);
            w.extrude('gloss', sh, 0.045, place(0, 0, -0.022), { tint: r, bevel: 0.012 });
          });
        w.at(
          0,
          1.72,
          0.425,
          0,
          () => {
            ring(w, 'metal', 0, 0, 0.0, 0.125, 0.022, { tint: '#d9a441', seg: 40 });
            w.put('port', new THREE.CircleGeometry(0.12, 32), place(0, 0, 0.006));
          },
          { rx: -0.1 },
        );
        w.at(0, 1.16, 0.452, 0, () => {
          rb(w, 'metal', 0, -0.02, 0, 0.3, 0.055, 0.012, 0.004, { tint: '#39414d' });
        });
        txtOn(w, 'HELLO', 0.452, 1.34);
      }),
    );
  }
  // dish: ask the Earth if it is there
  at('dish', PLACE.dish, 0, () => {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5;
      stick(w, 'metal', [Math.sin(a) * 0.75, -0.05, Math.cos(a) * 0.75], [0, 1.25, 0], 0.03, { tint: '#aab4c0', seg: 12 });
      w.cyl('metal', Math.sin(a) * 0.75, -0.03, Math.cos(a) * 0.75, 0.12, 0.13, 0.04, { tint: '#8b97a8', seg: 20 });
    }
    w.cyl('gloss', 0, 1.15, 0.11, 0.08, 0.09, 0.3, { tint: '#e6e9ec', seg: 26 });
    w.at(
      0,
      1.5,
      0,
      -0.115,
      () => {
        const P = Array.from({ length: 15 }, (_, i) => {
          const r = (i / 14) * 1.15;
          return [r, r * r * 0.24];
        });
        w.lathe('paint', P, 0, -0.012, 0, { seg: 64, tint: '#d9dee4' });
        w.lathe('paint', [...P].reverse(), 0, 0, 0, { seg: 64, tint: '#ccd3dc' });
        for (let i = 0; i < 12; i++) {
          const a = ((i + 0.5) / 12) * 2 * PI;
          w.tube(
            'dark',
            Array.from({ length: 8 }, (_, j) => {
              const r = 0.13 + (j / 7) * 1.0;
              return [Math.sin(a) * r, r * r * 0.24 + 0.0015, Math.cos(a) * r];
            }),
            0.0042,
            { tint: '#6d7885', seg: 10, rs: 4, cast: false },
          );
        }
        for (const r of [0.13, 0.48, 0.82])
          ring(w, 'dark', 0, r * r * 0.24 + 0.0015, 0, r, 0.0042, { rx: PI / 2, seg: 60, rs: 4, tint: '#6d7885', cast: false });
        ring(w, 'metal', 0, 0.318, 0, 1.15, 0.018, { rx: PI / 2, seg: 70, tint: '#aab4c0' });
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094;
          stick(w, 'metal', [Math.sin(a) * 1.0, 0.24, Math.cos(a) * 1.0], [0, 1.02, 0], 0.011, { tint: '#aab4c0' });
        }
        w.cyl('gloss', 0, 0.96, 0, 0.045, 0.07, 0.14, { tint: '#e2742c', seg: 22 });
        w.sph('ping', 0, 0.94, 0, 0.035, { ws: 14, hs: 10 });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 2 * PI;
          w.tube(
            'metal',
            Array.from({ length: 8 }, (_, j) => {
              const r = 0.07 + (j / 7) * 0.98;
              return [Math.sin(a) * r, r * r * 0.24 - 0.024, Math.cos(a) * r];
            }),
            0.01,
            { tint: '#8b97a8', seg: 10, rs: 8 },
          );
        }
      },
      { rx: -(PI / 2 - 0.23) },
    );
    w.at(1.25, 0, 0.55, -0.35, () => {
      stick(w, 'metal', [0, -0.1, 0], [0, 0.92, 0], 0.03, { tint: '#aab4c0' });
      w.at(
        0,
        0.98,
        0,
        0,
        () => {
          rb(w, 'gloss', 0, -0.1, 0, 0.3, 0.22, 0.09, 0.02, { tint: '#2b333f', rs: 3 });
          rod(w, 'ping', 0, -0.02, 0.042, 0.042, 0.038, 0.022, { seg: 26 });
          w.card('patchm', 0, 0.068, 0.0462, 0.26, 0.05, {
            tint: '#ffffff',
            uv: pic(w, 260, 50, (g, a, b) => {
              g.fillStyle = '#2b333f';
              g.fillRect(0, 0, a, b);
              txt(g, 'PING EARTH', a / 2, b * 0.55, 34, '#ffd08a', { w: 700 });
            }),
          });
        },
        { rx: -0.35 },
      );
    });
  });
  // sun panels, upright, because the sun is always low here
  at('solar', PLACE.solar, -PI / 2, () => {
    for (const s of [-1, 1]) {
      rb(w, 'metal', s * 1.42, 0.75, -0.02, 2.56, 2.96, 0.05, 0.01, { tint: '#aab4c0' });
      w.quad(
        'solar',
        [s * 1.42 - 1.22, 0.81, 0.008],
        [s * 1.42 + 1.22, 0.81, 0.008],
        [s * 1.42 + 1.22, 3.65, 0.008],
        [s * 1.42 - 1.22, 3.65, 0.008],
        { nu: 10, nv: 12, us: 1, vs: 1.17 },
      );
      stick(w, 'metal', [s * 1.42, 0.4, -0.06], [s * 1.42, 3.5, -0.06], 0.03, { tint: '#8b97a8' });
    }
    stick(w, 'metal', [0, -0.2, -0.08], [0, 3.2, -0.08], 0.055, { tint: '#8b97a8', seg: 16 });
    stick(w, 'metal', [-1.6, 1.0, -0.08], [1.6, 1.0, -0.08], 0.035, { tint: '#8b97a8' });
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.3;
      stick(w, 'metal', [Math.sin(a) * 0.9, -0.1, Math.cos(a) * 0.9 - 0.08], [0, 0.9, -0.08], 0.024, { tint: '#8b97a8' });
    }
  });
  at('plaque', PLACE.plaque, 0.9, () => {
    rb(w, 'stone', 0, -0.12, 0, 0.74, 0.4, 0.42, 0.05, { tint: '#ffffff', rs: 3 });
    w.at(
      0,
      0.34,
      0.02,
      0,
      () => {
        rb(w, 'metal', 0, -0.17, 0, 0.62, 0.34, 0.016, 0.006, { tint: '#d9a441' });
        w.card('patchm', 0, 0, 0.0092, 0.59, 0.31, {
          nu: 8,
          nv: 6,
          tint: '#ffffff',
          uv: pic(w, 620, 326, (g, a, b) => {
            g.fillStyle = '#c79a4a';
            g.fillRect(0, 0, a, b);
            const c = '#2b1a0e';
            txt(g, 'HERE SOMEONE FROM EARTH', a / 2, 62, 34, c, { w: 700 });
            txt(g, 'FIRST OPENED THIS WEBSITE', a / 2, 108, 34, c, { w: 700 });
            txt(g, 'DECEMBER 2026', a / 2, 168, 30, c, { w: 600 });
            txt(g, 'We came with questions.', a / 2, 244, 50, c, { f: 'HAND' });
            for (const [x, y] of [
              [20, 20],
              [a - 20, 20],
              [20, b - 20],
              [a - 20, b - 20],
            ]) {
              g.beginPath();
              g.arc(x, y, 7, 0, 7);
              g.fill();
            }
          }),
        });
      },
      { rx: -1.05 },
    );
  });
  at('duck', PLACE.duck, DUCKY, () => {
    const Y = '#ffc81e';
    w.put(
      'gloss',
      blob(
        [
          ell([0, 0.46, 0], [0.62, 0.46, 0.78], 0.2),
          ell([0, 0.62, -0.62], [0.26, 0.22, 0.34], 0.25),
          ell([0, 1.12, 0.34], [0.4, 0.39, 0.4], 0.16),
        ],
        [],
        0.045,
      ),
      null,
      { tint: Y },
    );
    w.put('gloss', blob([ell([0, 1.06, 0.74], [0.19, 0.07, 0.2], 0.03), ell([0, 1.0, 0.7], [0.15, 0.05, 0.16], 0.03)], [], 0.022), null, {
      tint: '#f0742c',
    });
    for (const s of [-1, 1]) {
      w.sph('gloss', s * 0.235, 1.24, 0.625, 0.062, { tint: '#16181d', ws: 20, hs: 14, sz: 0.6 });
      w.sph('eye', s * 0.215, 1.265, 0.667, 0.014, { tint: '#ffffff', ws: 8, hs: 6 });
      w.put('gloss', blob([ell([s * 0.6, 0.52, -0.05], [0.12, 0.24, 0.42], 0.05)], [], 0.04), null, { tint: '#f7b90c' });
    }
  });
  crates(w);
  return w;
}
const txtOn = (w, t, r, y) => {
  const uv = pic(w, 300, 90, (g, a, b) => {
    g.fillStyle = '#eef0f2';
    g.fillRect(0, 0, a, b);
    txt(g, t, a / 2, b * 0.55, 72, '#2b333f', { w: 700 });
  });
  grid(
    w,
    'patchm',
    14,
    4,
    (u, v) => {
      const a = (u - 0.5) * 0.9;
      return [Math.sin(a) * r, y + v * 0.13, Math.cos(a) * r];
    },
    { uv, tint: '#ffffff' },
  );
};
export const sign = (w, x, z, ry, a, b) =>
  w.at(x, 0, z, ry, () => {
    stick(w, 'metal', [0, -0.2, 0], [0, 0.96, 0], 0.018, { tint: '#aab4c0' });
    w.at(
      0,
      1.04,
      0.02,
      0,
      () => {
        rb(w, 'wood', 0, -0.18, 0, 0.82, 0.37, 0.022, 0.008, { tint: '#8a5f3c' });
        w.card('patchm', 0, 0, 0.0122, 0.775, 0.325, {
          nu: 6,
          nv: 4,
          tint: '#ffffff',
          uv: pic(w, 460, 193, (g, W, H) => {
            g.fillStyle = '#f6e7cc';
            g.fillRect(0, 0, W, H);
            txt(g, a, W / 2, 70, 76, '#2b1a0e', { f: 'HAND', max: W - 36 });
            txt(g, b, W / 2, 147, 34, '#5e3a1f', { w: 700, max: W - 30 });
          }),
        });
        stick(w, 'metal', [0, 0.17, -0.01], [0, 0.272, 0.105], 0.007, { tint: '#d9a441', seg: 10 });
        rb(w, 'metal', 0, 0.27, 0.125, 0.34, 0.016, 0.058, 0.006, { tint: '#d9a441' });
        w.box('lamp', 0, 0.264, 0.125, 0.3, 0.01, 0.04, { tint: '#ffd9a0' });
        w.halo(0, 0.255, 0.13, 0.26, '#ffb863', 0.26);
        for (const s of [-1, 1]) w.lamp(s * 0.11, 0.235, 0.14, '#ffcf95', 0.045, 0.03);
      },
      { rx: -0.25 },
    );
  });
const crates = w => {
  w.pivot.crates = [8.2, G, 9.0];
  w.part('crates', () => {
    const box = (x, y, z, s, ry, c) =>
      w.at(x, G + y, z, ry, () => {
        rb(w, 'gloss', 0, 0, 0, s, s * 0.7, s * 0.8, 0.03, { tint: c, rs: 3 });
        for (const k of [-1, 1]) rb(w, 'dark', k * s * 0.32, -0.004, 0, 0.05, s * 0.7 + 0.008, s * 0.8 + 0.012, 0.01, { tint: '#6a7482' });
        rb(w, 'metal', 0, s * 0.42, s * 0.405, 0.16, 0.04, 0.02, 0.006, { tint: '#d9a441' });
      });
    box(7.4, 0, 9.3, 0.8, 0.3, '#e6e9ec');
    box(8.3, 0, 9.5, 0.66, -0.2, '#5f8fa6');
    box(7.55, 0.56, 9.35, 0.58, 0.7, '#e2a03a');
  });
};
// one lamp of the path. it is used again for every fix in the list
export function lampPost() {
  const w = skins(base(9, 256));
  w.bake = { gather: 200, bounces: 2 };
  w.pivot = {};
  w.sky2 = d => (d[1] > 0 ? [1, 1, 1] : [0, 0, 0]);
  w.def('trail', { kind: 'glow', strength: 2.2, u: 'trail' });
  w.def('soil', { albedo: [0.24, 0.24, 0.25], ghost: 1 });
  flat(w, 'soil', -4, 4, 0, -4, 4, { nu: 24, nv: 24 });
  w.cyl('dark', 0, -0.1, 0, 0.13, 0.17, 0.16, { seg: 26, tint: '#7a8492' });
  w.tube(
    'metal',
    [
      [0, 0, 0],
      [0, 1.0, 0],
      [0.02, 1.55, 0],
      [0.16, 1.86, 0],
      [0.36, 1.9, 0],
      [0.46, 1.8, 0],
    ],
    0.022,
    { tint: '#aab4c0', seg: 60, rs: 10 },
  );
  stick(w, 'dark', [0.46, 1.8, 0], [0.46, 1.71, 0], 0.004);
  w.cyl('dark', 0.46, 1.675, 0, 0.05, 0.06, 0.035, { seg: 24, tint: '#7a4a2c' });
  w.sph('trail', 0.46, 1.53, 0, 0.175, { sy: 0.88, ws: 34, hs: 22 });
  for (let i = -3; i <= 3; i++) {
    const y = i * 0.042,
      r = 0.175 * Math.sqrt(1 - (y / 0.154) ** 2) || 0;
    if (r > 0.03) ring(w, 'dark', 0.46, 1.53 + y, 0, r + 0.001, 0.002, { rx: PI / 2, tint: '#b98a58', seg: 40, rs: 5 });
  }
  w.cyl('dark', 0.46, 1.365, 0, 0.05, 0.044, 0.024, { seg: 24, tint: '#7a4a2c' });
  w.lamp(0.46, 1.53, 0, '#ffcf95', 0.62, 0.16);
  w.at(0.03, 1.06, 0.0, 0, () => {
    rb(w, 'wood', 0.2, -0.09, 0, 0.36, 0.2, 0.018, 0.006, { tint: '#8a5f3c' });
  });
  return w;
}
