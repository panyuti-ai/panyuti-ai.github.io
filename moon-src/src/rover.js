// The rover: four wheels on real ground, very little weight, and a map taped on as a mudguard.
import * as THREE from 'three';
import { PLACE, H, ROVERY } from './plan.js';
const V = (...q) => new THREE.Vector3(...q),
  PI = Math.PI,
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  wrap = a => a - 2 * PI * Math.round(a / (2 * PI)),
  G = H.ground,
  W = [
    ['wFL', -0.77, -0.86],
    ['wFR', 0.77, -0.86],
    ['wBL', -0.77, 0.86],
    ['wBR', 0.77, 0.86],
  ];
export class Rover {
  constructor(app, dust) {
    this.a = app;
    this.sc = app.sc;
    this.dust = dust;
    const p = PLACE.rover;
    this.home = new THREE.Matrix4()
      .compose(V(p[0], G, p[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ROVERY, 0)), V(1, 1, 1))
      .invert();
    Object.assign(this, {
      x: p[0],
      z: p[1],
      y: 0,
      yaw: ROVERY,
      pitch: 0,
      roll: 0,
      v: 0,
      vy: 0,
      steer: 0,
      air: 0,
      spin: 0,
      odo: 0,
      on: false,
    });
    this.M = new THREE.Matrix4();
    this.y = this.floor().h;
    this.track = 0;
    this.best = 0;
    const c = (this.cv = document.createElement('canvas'));
    c.width = 320;
    c.height = 176;
    this.tx = new THREE.CanvasTexture(c);
    this.tx.colorSpace = THREE.SRGBColorSpace;
    const m = this.sc.yard.mats['dash@rover'];
    if (m) m.uniforms.map.value = this.tx;
    this.dash();
    this.put();
  }
  floor(x = this.x, z = this.z, yaw = this.yaw) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw),
      q = W.map(([, a, b]) => this.sc.ter.height(x + c * a + s * b, z - s * a + c * b)),
      f = (q[0] + q[1]) / 2,
      b = (q[2] + q[3]) / 2,
      l = (q[0] + q[2]) / 2,
      r = (q[1] + q[3]) / 2;
    return { q, h: (f + b) / 2, pitch: Math.atan2(f - b, 1.72), roll: Math.atan2(r - l, 1.54) };
  }
  at(x, y, z, v = V()) {
    return v.set(x, y, z).applyMatrix4(this.M);
  }
  // you on the left seat: the boots on the floor, both hands towards the wheel. all of it seen from the rover (suit.js)
  body() {
    const P = this.a.P,
      s = Math.sin(this.steer) * 0.15,
      c = Math.cos(this.steer) * 0.15;
    return {
      M: this.M,
      eye: [-0.34, 1.46 + (this.b || 0) * 0.8, 0.26],
      feet: [
        [-0.47, 0.63, -0.4],
        [-0.21, 0.63, -0.4],
      ],
      hands: [V(-0.34 - c, 0.84 - s, -0.5), V(-0.34 + c, 0.84 + s, -0.5)],
      yaw: wrap(P.yaw - this.yaw),
      up: P.pitch - this.pitch,
    };
  }
  put() {
    const Y = this.sc.yard,
      q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch, this.yaw, this.roll, 'YXZ'));
    this.M.compose(V(this.x, this.y, this.z), q, V(1, 1, 1));
    const g = Y.parts.rover;
    g.matrix.copy(this.M).multiply(this.home);
    g.matrixWorldNeedsUpdate = true;
    for (const [n, x, z] of W) {
      const w = Y.parts[n],
        front = z < 0,
        T = new THREE.Matrix4().makeTranslation(x, 0.4 + (this.sus?.[n] || 0), z),
        R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(this.spin, (front ? 1 : -0.6) * this.steer, 0, 'YXZ')),
        B = new THREE.Matrix4().makeTranslation(-x, -0.4, -z);
      w.matrix.copy(this.M).multiply(T).multiply(R).multiply(B).multiply(this.home);
      w.matrixWorldNeedsUpdate = true;
    }
  }
  step(dt) {
    const P = this.a.P,
      k = P.keys,
      on = this.on,
      g = P.g;
    let gas = on ? (k.f ? 1 : 0) - (k.b ? 1 : 0) - P.joy[1] : 0,
      st = on ? (k.l || k.tl ? 1 : 0) - (k.r || k.tr ? 1 : 0) - P.joy[0] : 0;
    gas = cl(gas, -1, 1);
    st = cl(st, -1, 1);
    if (!on && Math.abs(this.v) < 0.01 && !this.fly) {
      this.rest = (this.rest || 0) + dt;
      if (this.rest > 1) return;
    } else this.rest = 0;
    const max = k.run ? 13 : 8.5,
      was = this.floor();
    this.steer += (st * (0.52 - 0.03 * Math.min(10, Math.abs(this.v))) - this.steer) * (1 - Math.exp(-dt * 6));
    if (!this.fly) {
      const want = gas > 0 ? max * gas : gas * 3.2,
        a = gas === 0 ? 1.5 : Math.sign(want - this.v) === Math.sign(this.v || want) ? 3.4 : 6.5;
      this.v += cl(want - this.v, -a * dt, a * dt);
      this.v -= Math.sin(was.pitch) * g * dt * 0.8;
      this.yaw += (Math.tan(this.steer) / 1.72) * this.v * dt;
    }
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw);
    let dx = -s * this.v * dt,
      dz = -c * this.v * dt;
    this.x += dx;
    this.z += dz;
    this.spin -= (this.v * dt) / 0.385;
    this.odo += Math.abs(this.v) * dt;
    // rocks are ramps. everything bigger turns the nose aside, so nobody gets stuck
    this.hitT = Math.max(0, (this.hitT || 0) - dt);
    for (const o of P.around(this.x, this.z)) {
      if (o === P.rover || (o.rock && this.fly)) continue;
      const top = typeof o.top === 'function' ? o.top(this.x) : o.top;
      if (o.r ? top < this.y + 0.3 : top < this.y + 0.2) continue;
      if (o.hit) {
        if (Math.hypot(this.x - o.x, this.z - o.z) < o.r + 0.95) o.hit();
        continue;
      }
      let nx, nz, d;
      if (o.r) {
        nx = this.x - o.x;
        nz = this.z - o.z;
        d = Math.hypot(nx, nz) || 1;
        nx /= d;
        nz /= d;
        const m = o.r + 1.05 - d;
        if (m <= 0) continue;
        if (o.rock && Math.abs(this.v) > 2) {
          this.fly = true;
          this.air = 0;
          this.len = 0;
          this.vy = Math.max(this.vy, 0) + 1.25 + Math.abs(this.v) * 0.07;
          this.v *= 0.94;
          this.bump = 0.7;
          this.a.snd.fx('thud');
          continue;
        }
        this.x += nx * m;
        this.z += nz * m;
      } else {
        const R = 1.15;
        if (this.x < o.x0 - R || this.x > o.x1 + R || this.z < o.z0 - R || this.z > o.z1 + R) continue;
        const q = [this.x - o.x0 + R, o.x1 + R - this.x, this.z - o.z0 + R, o.z1 + R - this.z],
          m = q.indexOf(Math.min(...q));
        nx = m === 0 ? -1 : m === 1 ? 1 : 0;
        nz = m === 2 ? -1 : m === 3 ? 1 : 0;
        m === 0 ? (this.x = o.x0 - R) : m === 1 ? (this.x = o.x1 + R) : m === 2 ? (this.z = o.z0 - R) : (this.z = o.z1 + R);
      }
      const F = this.v < 0 ? -1 : 1,
        into = -F * (-s * nx - c * nz);
      if (into <= 0) continue;
      if (into * Math.abs(this.v) > 0.8 && !this.hitT) {
        this.a.snd.fx('thud');
        this.v *= 1 - 0.7 * into * into;
        this.hitT = 0.5;
      }
      this.v *= 1 - Math.min(1, dt * 4) * into * into;
      this.yaw += (F * (-c * nx + s * nz) < 0 ? -1 : 1) * Math.min(1, into + 0.15) * (gas ? 1.9 : 0) * dt;
    }
    const r = Math.hypot(this.x, this.z + 60);
    if (r > 700) {
      this.x *= 700 / r;
      this.z = ((this.z + 60) * 700) / r - 60;
      this.v *= 0.9;
      if (on) this.a.ui.say('Further out there is only more Moon. Better turn around.', 4);
    }
    const f = this.floor();
    if (this.fly) {
      this.vy -= g * dt;
      this.y += this.vy * dt;
      this.air += dt;
      this.len += Math.abs(this.v) * dt;
      this.pitch += (f.pitch - this.pitch) * dt * 0.8;
      this.roll += (f.roll - this.roll) * dt * 0.8;
      if (this.y <= f.h) {
        const hit = -this.vy + 0;
        this.y = f.h;
        this.fly = false;
        this.bump = -Math.min(1.6, Math.abs(hit) * 0.35);
        this.land(hit);
        this.vy = (f.h - was.h) / Math.max(dt, 0.004);
      }
    } else {
      const up = this.y + this.vy * dt - g * dt * dt * 0.5;
      if (up > f.h + 0.012 && Math.abs(this.v) > 1.5) {
        this.fly = true;
        this.y = up;
        this.air = 0;
        this.len = 0;
      } else {
        this.vy = cl((f.h - this.y) / Math.max(dt, 0.004), -4, 4) * 0.6 + this.vy * 0.4;
        this.y = f.h;
        this.pitch += (f.pitch - this.pitch) * (1 - Math.exp(-dt * 14));
        this.roll += (f.roll - this.roll) * (1 - Math.exp(-dt * 14));
      }
    }
    this.bv = (this.bv || 0) + (-(this.b || 0) * 120 - (this.bv || 0) * 9) * dt + (this.bump || 0);
    this.bump = 0;
    this.b = cl((this.b || 0) + this.bv * dt, -0.12, 0.08);
    this.sus = {};
    W.forEach(([n], i) => {
      this.sus[n] = this.fly ? -0.07 : cl(f.q[i] - this.wheelY(i) - 0.0, -0.1, 0.1);
    });
    // marks and dust
    if (!this.fly && Math.abs(this.v) > 0.2) {
      this.track += Math.abs(this.v) * dt;
      while (this.track > 0.29) {
        this.track -= 0.29;
        for (const x of [-0.77, 0.77]) {
          const q = this.at(x, 0, 0.86 + this.track * Math.sign(this.v));
          this.sc.prints.add(q.x, q.z, this.yaw, 3);
        }
      }
      const n = Math.min(5, Math.abs(this.v) * 0.55 + (gas && Math.abs(this.v) < 3 ? 1.2 : 0)) * dt * 60;
      this.dn = (this.dn || 0) + n;
      while (this.dn > 1) {
        this.dn--;
        const q = this.at(Math.random() < 0.5 ? -0.77 : 0.77, 0, 0.86 + 0.1);
        this.dust.puff(q.x, q.z, {
          n: 1,
          v: 1.1 + Math.abs(this.v) * 0.34,
          up: 1.0 + Math.abs(this.v) * 0.26,
          dir: this.yaw + (this.v > 0 ? PI : 0),
          wide: 0.32,
          size: 0.017,
          r: 0.1,
        });
      }
    }
    this.put();
    const o = P.rover;
    o.x = this.x;
    o.z = this.z;
    if ((this.dt = (this.dt || 0) + dt) > 0.14) {
      this.dt = 0;
      if (on) this.dash();
    }
    this.a.snd.where === 'out' && on && this.a.snd.motor(this.v);
    if (on) {
      const e = this.at(-0.34, 1.46 + (this.b || 0) * 0.8, 0.26);
      P.eye.copy(e);
      const dy = wrap(this.yaw - this.seen);
      this.seen = this.yaw;
      P.yaw += dy;
      P.yawT += dy;
      // your eyes come back to the way by themselves, but not while you look at something
      if (!P.held && !(P.looked < 1.6) && Math.abs(this.v) > 1.2) {
        const q = 1 - Math.exp(-dt * 1.3);
        P.yawT += wrap(this.yaw - this.steer * 0.5 - P.yawT) * q;
        P.pitchT += (-0.1 + this.pitch * 0.6 - P.pitchT) * q;
      }
      P.roll = P.calm ? 0 : (P.roll || 0) + (this.roll * 0.55 - (P.roll || 0)) * (1 - Math.exp(-dt * 6));
    }
  }
  wheelY(i) {
    return this.at(W[i][1], 0, W[i][2], (this.tmp ||= V())).y;
  }
  land(hit) {
    const q = this.at(0, 0, 0);
    this.dust.puff(q.x, q.z, { n: Math.min(90, 14 + hit * 26), v: 1.6 + hit * 0.5, up: 0.8 + hit * 0.6, r: 1.0, size: 0.018 });
    if (this.air > 0.35) this.a.snd.fx('land');
    if (this.on && this.air > 0.55) {
      const m = this.len,
        t = this.air;
      this.best = Math.max(this.best, m);
      this.a.ui.say(`${t.toFixed(1)} seconds in the air, ${m.toFixed(1)} metres`, 3.4);
      if (t > 1) this.a.done('drive', `${m.toFixed(1)} m through the air`);
    }
  }
  dash() {
    const g = this.cv.getContext('2d'),
      d = Math.hypot(this.x, this.z - 1.6),
      a = wrap(Math.atan2(-(0 - this.x), -(1.6 - this.z)) - this.yaw);
    g.fillStyle = '#0a1420';
    g.fillRect(0, 0, 320, 176);
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#ffd27a';
    g.font = '76px BM, monospace';
    g.fillText(String(Math.round(Math.abs(this.v) * 3.6)), 18, 82);
    g.font = '20px BM, monospace';
    g.fillStyle = '#9fb4cc';
    g.fillText('km/h', 20, 108);
    g.fillText('home', 176, 34);
    g.font = '30px BM, monospace';
    g.fillStyle = '#e8f0fa';
    g.fillText(Math.round(d) + ' m', 176, 66);
    g.save();
    g.translate(208, 122);
    g.rotate(-a);
    g.fillStyle = '#6fc3ff';
    g.beginPath();
    g.moveTo(0, -30);
    g.lineTo(18, 20);
    g.lineTo(0, 9);
    g.lineTo(-18, 20);
    g.fill();
    g.restore();
    g.fillStyle = '#1b2a3c';
    g.fillRect(18, 132, 110, 14);
    g.fillStyle = '#7dd3a0';
    g.fillRect(18, 132, 110 * cl(0.35 + this.sc.S.sunT.value * 3, 0.1, 1), 14);
    g.font = '16px BM, monospace';
    g.fillStyle = '#9fb4cc';
    g.fillText('sun', 18, 166);
    this.tx.needsUpdate = true;
  }
}
