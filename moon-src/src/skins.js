// The surfaces of the house. Every picture here is drawn by code, once, when the page opens.
import { meshMap } from './rack.js';
import { canvas, rng, PI } from './kit.js';
const grain = (g, a, b, n, r, k = 1) => {
  for (let i = 0; i < n; i++) {
    g.strokeStyle = r() < 0.5 ? `rgba(70,44,22,${r() * 0.2 * k})` : `rgba(255,236,206,${r() * 0.16 * k})`;
    g.lineWidth = 0.5 + r() * 1.7;
    const y = r() * b,
      x = r() * a,
      l = a * (0.2 + r() * 0.8);
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + l * 0.3, y + r() * 6 - 3, x + l * 0.7, y + r() * 6 - 3, x + l, y);
    g.stroke();
  }
};
const speck = (g, a, b, n, r, c, k) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${c},${r() * k})`;
    const q = 0.5 + r() * 1.6;
    g.fillRect(r() * a, r() * b, q, q);
  }
};
export function skins(w) {
  const W1 = [0.82, 0.83, 0.84];
  w.def('panel', {
    albedo: W1,
    rough: 0.55,
    gloss: 0.55,
    bump: 0.0042,
    map: () =>
      canvas(1024, 1024, (g, a, b) => {
        const r = rng(12);
        g.fillStyle = '#e4e6e8';
        g.fillRect(0, 0, a, b);
        const cell = [
          [0, 0, 512, 384],
          [512, 0, 512, 384],
          [0, 384, 1024, 256],
          [0, 640, 340, 384],
          [340, 640, 684, 384],
        ];
        for (const [x, y, w, h] of cell) {
          const t = 222 + r() * 14;
          g.fillStyle = `rgb(${t},${t + 1},${t + 2})`;
          g.fillRect(x, y, w, h);
          const p = 7;
          g.strokeStyle = 'rgba(38,44,54,.80)';
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(x + 1, y + 1, w - 2, h - 2, 3);
          g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.55)';
          g.lineWidth = 2;
          g.beginPath();
          g.roundRect(x + p, y + p, w - p * 2, h - p * 2, 12);
          g.stroke();
          for (const [i, j] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
          ]) {
            const X = x + 24 + i * (w - 48),
              Y = y + 24 + j * (h - 48);
            g.fillStyle = 'rgba(70,78,90,.85)';
            g.beginPath();
            g.arc(X, Y, 5, 0, 7);
            g.fill();
            g.strokeStyle = 'rgba(230,236,242,.9)';
            g.lineWidth = 1.4;
            g.beginPath();
            g.moveTo(X - 3, Y - 3);
            g.lineTo(X + 3, Y + 3);
            g.stroke();
          }
        }
        speck(g, a, b, 5000, r, '60,66,76', 0.1);
      }),
  });
  w.def('slat', {
    albedo: [0.44, 0.35, 0.26],
    rough: 0.5,
    gloss: 0.7,
    bump: 0.004,
    map: () =>
      canvas(1024, 512, (g, a, b) => {
        const r = rng(5),
          n = 8;
        for (let i = 0; i < n; i++) {
          const x = (i * a) / n,
            L = 38 + r() * 9;
          g.save();
          g.beginPath();
          g.rect(x, 0, a / n, b);
          g.clip();
          g.fillStyle = `hsl(${31 + r() * 4},${27 + r() * 6}%,${L + 17}%)`;
          g.fillRect(x, 0, a / n, b);
          g.translate(x, 0);
          g.rotate(PI / 2);
          g.translate(0, -a / n);
          grain(g, b, a / n, 90, r);
          g.restore();
          g.fillStyle = 'rgba(24,14,6,.86)';
          g.fillRect(x - 3, 0, 6, b);
          g.fillStyle = 'rgba(255,232,200,.20)';
          g.fillRect(x + 3, 0, 3, b);
        }
      }),
  });
  w.def('floor', {
    albedo: [0.38, 0.3, 0.22],
    rough: 0.34,
    gloss: 1.05,
    f0: 0.05,
    bump: 0.0022,
    map: () =>
      canvas(1024, 1024, (g, a, b) => {
        const r = rng(8),
          n = 7;
        for (let i = 0; i < n; i++) {
          const x = (i * a) / n,
            W = a / n;
          let y = -r() * 500;
          while (y < b) {
            const h = 520 + r() * 420,
              L = 41 + r() * 11;
            g.save();
            g.beginPath();
            g.rect(x, y, W, h);
            g.clip();
            g.fillStyle = `hsl(${31 + r() * 5},${25 + r() * 7}%,${L + 5}%)`;
            g.fillRect(x, y, W, h);
            g.translate(x, y);
            g.rotate(PI / 2);
            g.translate(0, -W);
            grain(g, h, W, 120, r);
            g.restore();
            g.fillStyle = 'rgba(16,9,4,.8)';
            g.fillRect(x, y - 1.5, W, 3);
            y += h;
          }
          g.fillStyle = 'rgba(16,9,4,.8)';
          g.fillRect(x - 1.5, 0, 3, b);
        }
      }),
  });
  w.def('wicker', {
    albedo: [0.5, 0.34, 0.2],
    rough: 0.6,
    gloss: 0.6,
    cut: 1,
    double: 1,
    map: () =>
      canvas(512, 512, (g, a, b) => {
        const r = rng(3),
          n = 16,
          s = a / n;
        g.clearRect(0, 0, a, b);
        for (let i = 0; i < n; i++) {
          g.fillStyle = `hsl(28,${40 + r() * 10}%,${34 + r() * 8}%)`;
          g.fillRect(i * s + s * 0.32, 0, s * 0.36, b);
        }
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const over = (i + j) % 2,
              L = over ? 60 + r() * 10 : 38 + r() * 6;
            g.fillStyle = `hsl(${29 + r() * 5},${46 + r() * 10}%,${L}%)`;
            g.fillRect(i * s, j * s + s * 0.2, s, s * 0.6);
            if (!over) {
              g.fillStyle = `hsl(28,42%,${52 + r() * 8}%)`;
              g.fillRect(i * s + s * 0.32, j * s, s * 0.36, s);
            }
          }
      }),
  });
  w.def('quilt', {
    albedo: [0.6, 0.6, 0.6],
    rough: 0.95,
    gloss: 0.25,
    bump: 0.01,
    map: () =>
      canvas(512, 512, (g, a, b) => {
        const r = rng(9);
        g.fillStyle = '#d6d6d6';
        g.fillRect(0, 0, a, b);
        const n = 4,
          s = a / n;
        for (let j = -1; j <= n; j++)
          for (let i = -1; i <= n; i++)
            for (const o of [0, 0.5]) {
              const x = (i + o + 0.5) * s,
                y = (j + o + 0.5) * s,
                k = g.createRadialGradient(x, y, 0, x, y, s * 0.52);
              k.addColorStop(0, 'rgba(255,255,255,.62)');
              k.addColorStop(1, 'rgba(255,255,255,0)');
              g.fillStyle = k;
              g.fillRect(x - s, y - s, s * 2, s * 2);
            }
        g.strokeStyle = 'rgba(40,40,46,.55)';
        g.lineWidth = 3;
        g.setLineDash([9, 5]);
        for (let i = -n; i <= n * 2; i++) {
          g.beginPath();
          g.moveTo(i * s, 0);
          g.lineTo(i * s + a, b);
          g.stroke();
          g.beginPath();
          g.moveTo(i * s, 0);
          g.lineTo(i * s - a, b);
          g.stroke();
        }
        speck(g, a, b, 7000, r, '30,30,36', 0.1);
      }),
  });
  w.def('knit', {
    albedo: [0.6, 0.6, 0.6],
    rough: 0.98,
    gloss: 0.15,
    bump: 0.004,
    map: () =>
      canvas(256, 256, (g, a, b) => {
        g.fillStyle = '#b9b9b9';
        g.fillRect(0, 0, a, b);
        const s = 16;
        for (let j = 0; j < b / s; j++)
          for (let i = 0; i < a / s; i++)
            for (const q of [-1, 1]) {
              g.save();
              g.translate((i + 0.5 + q * 0.24) * s, (j + 0.5) * s);
              g.rotate(q * -0.42);
              g.fillStyle = `rgba(255,255,255,${0.45 + ((i * 7 + j * 13) % 5) * 0.05})`;
              g.beginPath();
              g.ellipse(0, 0, s * 0.2, s * 0.52, 0, 0, 7);
              g.fill();
              g.restore();
            }
      }),
  });
  w.def('lampw', { kind: 'glow', strength: 1.5, lamp: 1 });
  // for the small things you look at from very near
  w.def('vent', { albedo: [0.2, 0.22, 0.25], rough: 0.45, metal: 0.15, f0: 0.4, gloss: 0.8, map: meshMap(canvas) });
  w.def('film', { albedo: [0.5, 0.5, 0.5], map: 'atlas', rough: 0.2, f0: 0.06, gloss: 0.9 });
  w.def('straw', { albedo: [1, 1, 1], rough: 0.22, f0: 0.05, double: true });
  w.def('snowy', { albedo: [1.05, 1.3, 1.62], rough: 0.95, gloss: 0.2 });
  w.def('twr', {
    albedo: [0.3, 0.5, 0.5],
    rough: 0.16,
    f0: 0.1,
    map: () =>
      canvas(128, 128, (g, a, b) => {
        g.fillStyle = '#7fa8a6';
        g.fillRect(0, 0, a, b);
        const r = rng(3);
        for (let j = 0; j < 8; j++)
          for (let i = 0; i < 8; i++) {
            g.fillStyle = r() < 0.12 ? '#e8d3a8' : `hsl(${182 + r() * 10},34%,${30 + r() * 7}%)`;
            g.fillRect(i * 16 + 2, j * 16 + 4, 12, 10);
          }
        g.fillStyle = '#e2f2ee';
        for (const x of [0, a - 5]) g.fillRect(x, 0, 5, b);
      }),
  });
  w.def('walnut', {
    albedo: [0.2, 0.11, 0.06],
    rough: 0.36,
    f0: 0.05,
    map: () =>
      canvas(512, 128, (g, a, b) => {
        const r = rng(17);
        g.fillStyle = '#6b4128';
        g.fillRect(0, 0, a, b);
        for (let i = 0; i < 90; i++) {
          g.strokeStyle = `rgba(${r() < 0.6 ? '34,16,8' : '176,112,70'},${0.05 + r() * 0.2})`;
          g.lineWidth = 0.6 + r() * 2.4;
          const y = r() * b;
          g.beginPath();
          g.moveTo(0, y);
          g.bezierCurveTo(a * 0.3, y + r() * 5 - 2.5, a * 0.7, y + r() * 5 - 2.5, a, y);
          g.stroke();
        }
      }),
  });
  w.def('eye', { kind: 'glow', strength: 2.2, rim: 0.5 });
  w.def('stone', { albedo: [0.42, 0.42, 0.43], rough: 0.95, gloss: 0.2 });
  w.def('lamp', { kind: 'glow', strength: 2.1, lamp: 1 });
  w.def('grow', { kind: 'glow', strength: 2.4, lamp: 1 });
  w.def('leafm', { albedo: [1, 1, 1], rough: 0.85, gloss: 0.4 });
  w.def('patchm', { albedo: [0.5, 0.5, 0.5], map: 'atlas', rough: 0.9, gloss: 0.25 });
  w.def('visor', { albedo: [0.95, 0.62, 0.22], rough: 0.05, metal: 1, f0: 0.9, self: 1 });
  w.def('port', { albedo: [0.03, 0.045, 0.07], rough: 0.04, f0: 0.1, gloss: 1.2 });
  w.def('amber', { kind: 'glow', strength: 3, u: 'amber' });
  for (const m of ['soft', 'bulb', 'q', 'lit']) w.mats[m].lamp = 1;
  w.mats.eye.lamp = 0;
  return w;
}
