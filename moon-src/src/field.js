// The ground that nobody has drawn yet. A few things wait there as light lines and become real when you come near.
import { PI, V, THREE, rng, rb, rod, ring, txt, pic } from './kit.js';
import { base, flat, stick, cushion } from './land.js';
import { skins } from './skins.js';
import { blob, ell } from './me.js';
// where they stand, seen from the middle of the field. r: how near you must come
export const WAIT = {
  door: { at: [-13, 41], ry: 0.55, h: 2.7, r: 9 },
  dome: { at: [15, 24], ry: 0, h: 3.0, r: 9 },
  swing: { at: [-1, 4], ry: 0, h: 5.6, r: 11 },
};
export function field() {
  const w = skins(base(9, 512));
  w.bake = { gather: 200, bounces: 2 };
  w.pivot = {};
  w.sky2 = d => (d[1] > 0 ? [1, 1, 1] : [0, 0, 0]);
  w.def('soil', { albedo: [0.24, 0.24, 0.25], ghost: 1 });
  w.def('flagm', { flag: 1, albedo: [0.8, 0.8, 0.8], rough: 0.9, gloss: 0.2, map: () => flagPic('?') });
  // for the light each thing gets its own patch of ground, far from the others
  const at = (n, i, fn) => {
      const x = i * 30;
      w.pivot[n] = [x, 0, 0];
      flat(w, 'soil', x - 6, x + 6, 0, -6, 6, { nu: 30, nv: 30 });
      w.at(x, 0, 0, 0, () => fn());
    },
    W = '#b9824e';
  at('swing', 0, () => {
    w.part('swing', () => {
      for (const s of [-1, 1]) {
        for (const z of [-1, 1]) {
          stick(w, 'wood', [s * 1.72, 5.0, z * 0.05], [s * 2.02, -0.25, z * 1.5], 0.062, { r1: 0.05, tint: W, seg: 16, hs: 14 });
        }
        stick(w, 'wood', [s * 1.87, 2.1, -0.86], [s * 1.87, 2.1, 0.86], 0.034, { tint: W, seg: 12 });
        ring(w, 'metal', s * 1.72, 4.98, 0, 0.085, 0.016, { ry: PI / 2, tint: '#d9a441' });
      }
      stick(w, 'wood', [-2.0, 5.03, 0], [2.0, 5.03, 0], 0.066, { tint: W, seg: 18, hs: 20 });
      for (const s of [-1, 1]) ring(w, 'metal', s * 0.3, 4.93, 0, 0.045, 0.012, { tint: '#d9a441' });
      const q = w.wire('dark', [-1.74, 4.9, 0.08], [1.74, 4.9, 0.08], 0.3, 0.005, { cast: true });
      for (let i = 0; i < 9; i++) {
        const [x, y, z] = q((i + 0.5) / 9);
        w.sph('bulb', x, y - 0.05, z, 0.03, { tint: '#ffcf8a', ws: 12, hs: 9, sy: 1.2 });
        w.halo(x, y - 0.05, z, 0.3, '#ffb050', 0.55);
        w.lamp(x, y - 0.12, z, '#ffc67a', 0.34, 0.05);
      }
    });
    w.pivot.seat = [0, 4.9, 0];
    w.part('seat', () => {
      for (const s of [-1, 1]) stick(w, 'cloth', [s * 0.3, 4.9, 0], [s * 0.3, 0.7, 0], 0.013, { tint: '#e9dcc0', seg: 10, hs: 24 });
      rb(w, 'wood', 0, 0.66, 0, 0.74, 0.045, 0.27, 0.014, { tint: '#d8643c', rs: 3 });
      for (const s of [-1, 1]) w.sph('cloth', s * 0.3, 0.635, 0, 0.028, { tint: '#e9dcc0', ws: 12, hs: 8 });
    });
  });
  // a door without a house. it leads home
  at('door', 1, () => {
    w.part('door', () => {
      const c = '#e9e2d2',
        B = 2.16;
      for (const s of [-1, 1]) rb(w, 'gloss', s * 0.6, -0.2, 0, 0.13, B + 0.33, 0.2, 0.018, { tint: c, rs: 3 });
      rb(w, 'gloss', 0, B + 0.02, 0, 1.42, 0.16, 0.24, 0.02, { tint: c, rs: 3 });
      rb(w, 'stone', 0, -0.16, 0.1, 1.7, 0.2, 0.9, 0.03, { tint: '#ffffff', rs: 3 });
      w.card('lampw', 0, 1.09, -0.05, 1.08, 2.1, { nu: 6, nv: 12, tint: '#ffcf95' });
      w.halo(0, 1.15, 0.05, 1.9, '#ffb863', 0.32);
      w.panel(0, 1.1, -0.03, 1.0, 2.0, '#ffc67a', 2.1);
      w.at(0, 2.46, 0.02, 0, () => {
        rb(w, 'wood', 0, -0.12, 0, 0.62, 0.24, 0.03, 0.01, { tint: '#8a5f3c' });
        w.card('patchm', 0, 0, 0.0165, 0.58, 0.2, {
          nu: 5,
          nv: 3,
          tint: '#ffffff',
          uv: pic(w, 380, 131, (g, a, b) => {
            g.fillStyle = '#f6e7cc';
            g.fillRect(0, 0, a, b);
            txt(g, 'home', a / 2, b * 0.55, 92, '#2b1a0e', { f: 'HAND' });
          }),
        });
      });
    });
    w.pivot.leaf = [30 - 0.53, 0, 0.06];
    w.part('leaf', () =>
      w.at(0, 0, 0.06, 0, () => {
        rb(w, 'gloss', 0, 0.03, 0, 1.05, 2.11, 0.05, 0.012, { tint: '#2f7a94', rs: 3 });
        for (const [y, h] of [
          [0.24, 0.72],
          [1.12, 0.84],
        ])
          for (const s of [-1, 1])
            for (const f of [-1, 1]) rb(w, 'gloss', s * 0.235, y, f * 0.026, 0.35, h, 0.012, 0.006, { tint: '#256a83', rs: 2 });
        for (const f of [-1, 1]) {
          w.sph('metal', 0.43, 1.04, f * 0.075, 0.034, { tint: '#d9a441', ws: 18, hs: 14 });
          stick(w, 'metal', [0.43, 1.04, 0], [0.43, 1.04, f * 0.07], 0.012, { tint: '#d9a441' });
        }
      }),
    );
  });
  // one tree
  at('dome', 2, () => {
    w.part('dome', () => {
      w.cyl('gloss', 0, -0.2, 0, 1.52, 1.6, 0.5, { seg: 72, tint: '#e9edf0' });
      ring(w, 'metal', 0, 0.3, 0, 1.5, 0.035, { rx: PI / 2, seg: 90, tint: '#d9a441' });
      w.cyl('cloth', 0, 0.3, 0, 1.36, 1.4, 0.05, { seg: 60, tint: '#4a3424' });
      w.lathe(
        'glass',
        Array.from({ length: 22 }, (_, i) => {
          const a = ((i / 21) * PI) / 2;
          return [Math.cos(a) * 1.44, 0.34 + Math.sin(a) * 2.35];
        }),
        0,
        0,
        0,
        { seg: 72 },
      );
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        w.tube(
          'metal',
          Array.from({ length: 12 }, (_, k) => {
            const t = ((k / 11) * PI) / 2;
            return [Math.sin(a) * Math.cos(t) * 1.46, 0.34 + Math.sin(t) * 2.37, Math.cos(a) * Math.cos(t) * 1.46];
          }),
          0.013,
          { tint: '#d9a441', seg: 40, rs: 8 },
        );
      }
      w.sph('metal', 0, 2.73, 0, 0.055, { tint: '#d9a441' });
      const r = rng(41),
        k = w.r;
      w.tube(
        'wood',
        [
          [0, 0.3, 0],
          [0.05, 0.7, 0.02],
          [-0.03, 1.1, 0.0],
          [0.05, 1.45, 0.03],
        ],
        0.058,
        { tint: '#8a5f3c', seg: 24, rs: 12 },
      );
      for (const [a, b] of [
        [
          [0.02, 0.95, 0],
          [0.38, 1.42, 0.1],
        ],
        [
          [-0.02, 1.1, 0],
          [-0.36, 1.5, -0.08],
        ],
        [
          [0, 1.2, 0],
          [0.05, 1.6, -0.34],
        ],
        [
          [0, 1.05, 0],
          [-0.05, 1.5, 0.34],
        ],
      ])
        stick(w, 'wood', a, b, 0.028, { r1: 0.014, tint: '#8a5f3c' });
      const L = [
        [0, 1.86, 0, 0.42],
        [0.4, 1.56, 0.1, 0.33],
        [-0.38, 1.62, -0.08, 0.34],
        [0.06, 1.62, -0.38, 0.32],
        [-0.06, 1.6, 0.38, 0.33],
        [0.22, 1.98, 0.16, 0.28],
        [-0.2, 2.02, -0.12, 0.28],
      ];
      for (const [x, y, z, s] of L)
        for (let i = 0; i < 26; i++) {
          const t = r() * 6.283,
            u = r() * 2 - 1,
            q = Math.sqrt(1 - u * u),
            R = s * (0.72 + r() * 0.3);
          w.sph('leafm', x + Math.cos(t) * q * R, y + u * R * 0.86, z + Math.sin(t) * q * R, 0.075 + r() * 0.045, {
            ws: 7,
            hs: 5,
            sy: 0.8,
            tint: ['#4f8a45', '#6aa354', '#3f7a45', '#8bb75e'][(r() * 4) | 0],
          });
        }
      for (let i = 0; i < 9; i++) {
        const t = r() * 6.283,
          q = 0.62 + r() * 0.55;
        w.sph('leafm', Math.cos(t) * q, 0.37, Math.sin(t) * q, 0.07 + r() * 0.05, { ws: 8, hs: 6, sy: 0.7, tint: '#5b8f4a' });
        w.sph('gloss', Math.cos(t + 0.3) * q, 0.42, Math.sin(t + 0.3) * q, 0.022, {
          ws: 8,
          hs: 6,
          tint: ['#ff8a5a', '#ffd27a', '#f3a6bd'][i % 3],
        });
      }
      ring(w, 'grow', 0, 2.4, 0, 0.5, 0.018, { rx: PI / 2, seg: 50, tint: '#fff0d8' });
      w.halo(0, 2.38, 0, 0.95, '#ffe2b0', 0.34);
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        w.lamp(Math.sin(a) * 0.5, 2.36, Math.cos(a) * 0.5, '#ffe9c8', 0.62, 0.06);
      }
    });
  });
  // your flag
  at('flag', 3, () =>
    w.part('flag', () => {
      stick(w, 'metal', [0, -0.35, 0], [0, 2.22, 0], 0.018, { tint: '#e6ecf2', seg: 12 });
      w.sph('metal', 0, 2.24, 0, 0.028, { tint: '#e2b25a' });
      stick(w, 'metal', [0, 2.18, 0], [1.32, 2.18, 0], 0.009, { tint: '#e6ecf2' });
      w.quad('flagm', [0.02, 1.36, 0], [1.32, 1.36, 0], [1.32, 2.17, 0], [0.02, 2.17, 0], {
        nu: 34,
        nv: 16,
        two: true,
        uvBack: [1, 0, 0, 1],
        bend: (p, u, v) => {
          p.z += (Math.sin(u * 7) * 0.035 + Math.sin(u * 13 + 1) * 0.013) * (1.25 - v);
          p.y -= (1 - v) * 0.02 * Math.sin(u * 5);
        },
      });
    }),
  );
  return w;
}
// the words on your flag
export function flagPic(t) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 400;
  const g = c.getContext('2d');
  g.fillStyle = '#e2742c';
  g.fillRect(0, 0, 640, 400);
  g.fillStyle = 'rgba(255,255,255,.10)';
  g.fillRect(0, 0, 640, 26);
  g.fillRect(0, 374, 640, 26);
  g.fillStyle = '#fff6e6';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (t.length < 3) {
    g.font = '300px HAND, cursive';
    g.fillText(t, 320, 212);
    return c;
  }
  const f = t.length < 22 ? 88 : t.length < 40 ? 70 : 56;
  g.font = f + 'px HAND, KAI, cursive';
  const L = [];
  let l = '';
  const parts = /\s/.test(t) ? t.split(/\s+/).map(x => x + ' ') : [...t];
  for (const p of parts) {
    if (g.measureText(l + p).width > 570 && l) {
      L.push(l);
      l = p;
    } else l += p;
  }
  L.push(l);
  const n = Math.min(5, L.length);
  L.slice(0, n).forEach((s, i) => g.fillText(s.trim(), 320, 204 + (i - (n - 1) / 2) * f * 1.12, 590));
  return c;
}
