// A very small game on the laptop: put the ship down softly on the lit place. The gravity is the one of the Moon.
import { el, $, store } from './ui.js';
const W = 640,
  H = 380,
  KEY = { ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
export class Lander {
  constructor(box, app) {
    this.a = app;
    this.on = {};
    this.best = store.get('lander', 0);
    box.append(
      el(
        `<div><canvas width="${W * 2}" height="${H * 2}" role="img" aria-label="A small ship above the Moon"></canvas><p role="status"></p><div class="pads"><button type="button" data-k="left" aria-label="Turn left">◀</button><button type="button" data-k="up" aria-label="Engine">▲</button><button type="button" data-k="right" aria-label="Turn right">▶</button></div></div>`,
      ),
    );
    this.g = $('canvas', box).getContext('2d');
    this.g.scale(2, 2);
    this.text = $('p', box);
    for (const b of box.querySelectorAll('[data-k]')) {
      const set = v => e => {
        e.preventDefault();
        this.press(b.dataset.k, v);
      };
      b.addEventListener('pointerdown', set(true));
      for (const k of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(k, set(false));
    }
    this.level = 0;
    this.start();
    this.run = true;
    this.last = 0;
    const step = t => {
      if (!this.run) return;
      requestAnimationFrame(step);
      const dt = Math.min(0.05, (t - (this.last || t)) / 1000);
      this.last = t;
      // it waits while another window is on top
      if (!this.box.isConnected || !this.box.offsetParent || app.laptop.top !== 'lander') return;
      this.step(dt);
      this.draw();
    };
    this.box = box;
    requestAnimationFrame(step);
  }
  // end: its window is gone
  stop(end) {
    this.on = {};
    if (end) this.run = false;
  }
  start() {
    const r = Math.random,
      n = 17;
    this.land = Array.from({ length: n }, (_, i) => H - 34 - r() * 74 - (i % 2) * 14);
    this.pad = 2 + Math.floor(r() * (n - 5));
    this.land[this.pad + 1] = this.land[this.pad];
    if (this.level < 3) this.land[this.pad + 2] = this.land[this.pad];
    this.wide = this.level < 3 ? 2 : 1;
    this.paint();
    this.stars = Array.from({ length: 70 }, () => [r() * W, r() * H * 0.8, 0.4 + r()]);
    this.s = { x: 60 + r() * (W - 120), y: 34, vx: (r() - 0.5) * 34, vy: 4, a: 0, fuel: 1 };
    this.over = 0;
    this.say('Arrow keys or W A D. Land on the light, slowly and straight.');
  }
  say(t) {
    this.text.textContent = `${t}${this.best ? ` Best: ${this.best} in a row.` : ''}`;
  }
  press(k, v) {
    if (v && this.over > 0.6) return this.start();
    this.on[k] = v;
  }
  key(e, down) {
    const k = KEY[e.code];
    if (!k || e.target.closest?.('input,.grip') || (e.code === 'Space' && e.target.closest?.('button'))) return;
    const top = e.currentTarget?.querySelector('.win.top');
    if (down && !top?.contains(this.box)) return;
    if (down) e.preventDefault();
    if (!e.repeat) this.press(k, down);
  }
  ground(x) {
    const k = Math.max(0, Math.min(15.999, (x / W) * 16)),
      i = Math.floor(k);
    return this.land[i] + (this.land[i + 1] - this.land[i]) * (k - i);
  }
  step(dt) {
    const s = this.s;
    if (this.over) {
      this.over += dt;
      return;
    }
    s.a += ((this.on.right ? 1 : 0) - (this.on.left ? 1 : 0)) * 2.3 * dt;
    this.fire = this.on.up && s.fuel > 0;
    if (this.fire) {
      s.vx += Math.sin(s.a) * 46 * dt;
      s.vy -= Math.cos(s.a) * 46 * dt;
      s.fuel = Math.max(0, s.fuel - dt * 0.085);
    }
    s.vy += 16.2 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x < 8 || s.x > W - 8) {
      s.x = Math.min(W - 8, Math.max(8, s.x));
      s.vx *= -0.4;
    }
    if (s.y < 8) {
      s.y = 8;
      s.vy = Math.max(0, s.vy);
    }
    if (s.y + 13 < this.ground(s.x)) return;
    s.y = this.ground(s.x) - 13;
    this.over = 0.001;
    this.fire = false;
    const u = W / 16,
      home = s.x > this.pad * u - 4 && s.x < (this.pad + this.wide) * u + 4,
      soft = s.vy < 26 && Math.abs(s.vx) < 16,
      up = Math.abs(s.a) < 0.3;
    this.good = home && soft && up;
    this.a.snd.fx(this.good ? 'win' : 'knock');
    if (this.good) {
      s.a = 0;
      this.level++;
      if (this.level > this.best) store.set('lander', (this.best = this.level));
      this.say(`${this.level} in a row. Press a key for the next one.`);
    } else {
      this.level = 0;
      this.say(`${!home ? 'Not on the light.' : !up ? 'Not straight.' : 'Too fast.'} Press a key and try again.`);
    }
  }
  // the ground, painted once for every try: dust, stones and craters with the light from the left
  paint() {
    const k = 2,
      c = (this.soil ??= document.createElement('canvas')),
      top = Math.floor(Math.min(...this.land)) - 6,
      w = W * k,
      h = (H - top) * k;
    c.width = w;
    c.height = h;
    const g = c.getContext('2d'),
      im = g.createImageData(w, h),
      N = 256,
      rnd = Float32Array.from({ length: N * N }, Math.random),
      at = (x, y) => {
        const i = Math.floor(x),
          j = Math.floor(y),
          a = x - i,
          b = y - j,
          u = a * a * (3 - 2 * a),
          v = b * b * (3 - 2 * b),
          q = (p, o) => rnd[(((o % N) + N) % N) * N + (((p % N) + N) % N)];
        return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v;
      },
      // craters: where, how wide. they are flat, because you look at them from the side
      holes = Array.from({ length: 34 }, () => [Math.random() * w, 14 + Math.random() ** 0.7 * h, 5 + Math.random() ** 3 * 46]),
      high = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let v = 0;
        for (let o = 0, f = 0.018, a = 15; o < 5; o++, f *= 2.3, a *= 0.44) v += at(x * f, y * f * 2.1 + o * 17) * a;
        high[y * w + x] = v;
      }
    for (const [cx, cy, r] of holes)
      for (let y = Math.max(0, Math.floor(cy - r * 0.6)); y < Math.min(h, cy + r * 0.6); y++)
        for (let x = Math.max(0, Math.floor(cx - r * 1.4)); x < Math.min(w, cx + r * 1.4); x++) {
          const d = Math.hypot(x - cx, (y - cy) * 2.6) / r;
          if (d < 1.4) high[y * w + x] += r * 0.2 * (d < 1 ? d * d * 1.35 - 1 : (0.35 * (1.4 - d)) / 0.4);
        }
    const edge = x => this.ground(x / k) - (x / k > (this.pad * W) / 16 - 1 && x / k < ((this.pad + this.wide) * W) / 16 + 1 ? 0 : (at(x * 0.05, 3) - 0.5) * 5);
    for (let x = 0; x < w; x++) {
      const e = (edge(x) - top) * k,
        rise = (edge(x + 6) - edge(x - 6)) / 6;
      for (let y = Math.max(0, Math.floor(e)); y < h; y++) {
        const i = y * w + x,
          dx = high[i + (x < w - 1 ? 1 : 0)] - high[i - (x ? 1 : 0)],
          dy = high[i + (y < h - 1 ? w : 0)] - high[i - (y ? w : 0)],
          deep = (y - e) / 90,
          // the side that looks to the sun is bright, and near the edge the shape of the hill counts
          l = 0.58 + dx * 0.34 + dy * 0.12 - rise * 0.34 * Math.exp(-deep * 1.6) + 0.2 * Math.exp(-(y - e) / 3),
          v = Math.max(0.05, Math.min(1.12, l)) * (0.94 - 0.36 * Math.min(1, deep));
        im.data.set([v * 196, v * 194, v * 196, Math.min(1, y - e + 0.5) * 255], i * 4);
      }
    }
    g.putImageData(im, 0, 0);
    this.top = top;
  }
  draw() {
    const { g, s } = this,
      u = W / 16,
      pic = this.a.laptop.pics.signs;
    g.fillStyle = '#04060d';
    g.fillRect(0, 0, W, H);
    for (const [x, y, r] of this.stars) {
      g.fillStyle = `rgba(255,255,255,${0.16 + r * 0.42})`;
      g.beginPath();
      g.arc(x, y, r * 0.55, 0, 7);
      g.fill();
    }
    if (pic) g.drawImage(pic, 512, 768, 256, 256, W - 122, 18, 84, 84);
    g.drawImage(this.soil, 0, this.top, W, H - this.top);
    const px = this.pad * u,
      py = this.land[this.pad],
      l = g.createLinearGradient(0, py - 74, 0, py);
    l.addColorStop(0, 'rgba(255,207,122,0)');
    l.addColorStop(1, 'rgba(255,207,122,.34)');
    g.fillStyle = l;
    g.fillRect(px, py - 74, u * this.wide, 74);
    g.save();
    g.shadowColor = '#ffb84a';
    g.shadowBlur = 14;
    g.fillStyle = '#ffe2a6';
    g.fillRect(px, py - 1, u * this.wide, 2.4);
    for (const x of [px, px + u * this.wide]) {
      g.beginPath();
      g.arc(x, py - 1, 2.6, 0, 7);
      g.fill();
    }
    g.restore();
    g.save();
    g.translate(s.x, s.y);
    g.rotate(this.over && !this.good ? 1.9 : s.a);
    if (this.fire) {
      const long = 25 + Math.random() * 9,
        f = g.createLinearGradient(0, 4, 0, long);
      f.addColorStop(0, 'rgba(255,250,232,.95)');
      f.addColorStop(0.3, 'rgba(255,196,96,.8)');
      f.addColorStop(1, 'rgba(255,120,40,0)');
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = f;
      g.beginPath();
      g.moveTo(-2.4, 5);
      g.quadraticCurveTo(-5.5, 13, 0, long);
      g.quadraticCurveTo(5.5, 13, 2.4, 5);
      g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    // the feet of the picture stand 13 below the middle
    if (pic) g.drawImage(pic, 256, 768, 256, 256, -28, -28.5, 56, 56);
    g.restore();
    // speed and what is left in the tank
    g.fillStyle = 'rgba(20,26,40,.72)';
    g.beginPath();
    g.roundRect(12, 12, 138, 46, 9);
    g.fill();
    g.font = '600 12px Mac, sans-serif';
    g.fillStyle = s.vy < 26 ? '#9fe3b4' : '#ffab8c';
    g.fillText(`down ${(Math.max(0, s.vy) / 10).toFixed(1)} m/s`, 23, 31);
    g.fillStyle = '#dfe5ee';
    g.fillText('fuel', 23, 48);
    for (const [k, c] of [
      [1, 'rgba(255,255,255,.2)'],
      [s.fuel, s.fuel > 0.25 ? '#ffcf7a' : '#ff7a5c'],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(52, 41, 86 * k, 6, 3);
      g.fill();
    }
  }
}
