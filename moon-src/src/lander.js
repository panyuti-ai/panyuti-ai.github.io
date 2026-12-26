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
      if (!this.box.isConnected || !this.box.offsetParent) return;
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
  draw() {
    const { g, s } = this,
      u = W / 16;
    g.fillStyle = '#070c1a';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff';
    for (const [x, y, r] of this.stars) {
      g.globalAlpha = 0.3 + r * 0.4;
      g.fillRect(x, y, r, r);
    }
    g.globalAlpha = 1;
    g.fillStyle = '#2f7fd0';
    g.beginPath();
    g.arc(W - 70, 62, 20, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(234,244,255,.8)';
    g.beginPath();
    g.ellipse(W - 74, 56, 13, 5, -0.4, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(0, H);
    this.land.forEach((y, i) => g.lineTo(i * u, y));
    g.lineTo(W, H);
    g.fillStyle = '#8b93a2';
    g.fill();
    g.strokeStyle = '#c9d1db';
    g.lineWidth = 1.5;
    g.stroke();
    const px = this.pad * u,
      py = this.land[this.pad],
      l = g.createLinearGradient(0, py - 60, 0, py);
    l.addColorStop(0, 'rgba(255,207,122,0)');
    l.addColorStop(1, 'rgba(255,207,122,.4)');
    g.fillStyle = l;
    g.fillRect(px, py - 60, u * this.wide, 60);
    g.fillStyle = '#ffcf7a';
    g.fillRect(px, py - 2, u * this.wide, 4);
    g.save();
    g.translate(s.x, s.y);
    const broken = this.over && !this.good;
    g.rotate(broken ? 1.9 : s.a);
    if (this.fire) {
      g.fillStyle = '#ffb02e';
      g.beginPath();
      g.moveTo(-4, 8);
      g.lineTo(0, 17 + Math.random() * 9);
      g.lineTo(4, 8);
      g.fill();
    }
    g.strokeStyle = '#dfe6ee';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-6, 5);
    g.lineTo(-11, 13);
    g.moveTo(6, 5);
    g.lineTo(11, 13);
    g.stroke();
    g.fillStyle = '#e9b44c';
    g.fillRect(-8, 0, 16, 7);
    g.fillStyle = '#f2f5f9';
    g.beginPath();
    g.arc(0, -2, 8, Math.PI, 0);
    g.fill();
    g.fillStyle = '#23344d';
    g.fillRect(-4, -7, 8, 4);
    g.restore();
    // speed and what is left in the tank
    g.font = '13px BM, monospace';
    g.fillStyle = s.vy < 26 ? '#9fe3b4' : '#ff9d7a';
    g.fillText(`down ${(Math.max(0, s.vy) / 10).toFixed(1)} m/s`, 14, 24);
    g.fillStyle = '#c9d1db';
    g.fillText('fuel', 14, 44);
    g.strokeStyle = '#64708a';
    g.lineWidth = 1;
    g.strokeRect(54, 34, 80, 11);
    g.fillStyle = s.fuel > 0.25 ? '#ffcf7a' : '#ff7a5c';
    g.fillRect(55, 35, 78 * s.fuel, 9);
  }
}
