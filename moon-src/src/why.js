// "Why", the yellow robot: waits outside, waves, comes along, asks questions, takes the second seat.
import * as THREE from 'three';
import { Bot } from './bot.js';
import { PLACE, H } from './plan.js';
import { WHY, KUBE } from './data.js';
import { store } from './ui.js';
const PI = Math.PI,
  V = (...q) => new THREE.Vector3(...q),
  wrap = a => a - 2 * PI * Math.round(a / (2 * PI));
export class Why extends Bot {
  constructor(o) {
    const [x, z] = PLACE.bot;
    super(o.sc.yard, 'why', x, H.ground, z, 0.32, 1.02);
    this.o = o;
    this.a = o.a;
    this.sc = o.sc;
    this.hx = x;
    this.hz = z;
    this.y = this.g(x, z);
    this.vy = 0;
    this.vx = this.vz = 0;
    this.air = false;
    this.rest = 1;
    this.text = '';
    this.follow = false;
    this.qi = Math.max(0, store.get('why', 0) | 0);
    this.near = V();
    this.side = 1;
    this.waveT = 2.5;
  }
  g(x, z) {
    const P = this.a.P;
    let h = this.sc.ter.height(x, z);
    const a = P.area;
    P.area = 'out';
    h = Math.max(h, P.floor(x, z, this.y + 0.2));
    P.area = a;
    return h;
  }
  // on a narrow screen his words would lie on the wheel. there they go up into the sky
  get sky() {
    return this.a.m === 'helm' && this.a.W < 760;
  }
  say(t, s = 6) {
    this.text = t;
    this.sayT = s;
    this.a.snd.fx('ask');
    if (this.sky) this.a.ui.say(`“${t}”`, s);
  }
  cheer() {
    this.do('dance', 2.6);
  }
  // at the wheel there are other questions
  get q() {
    return this.a.m === 'helm' ? KUBE[(this.ki || 0) % KUBE.length] : WHY[this.qi % WHY.length];
  }
  ask() {
    const [q, r] = this.q;
    if (this.open && this.text === q) {
      this.say(r, 11);
      this.open = false;
      if (this.a.m === 'helm') this.ki = (this.ki || 0) + 1;
      else {
        this.qi++;
        store.set('why', this.qi);
      }
      this.do('nod', 1);
    } else {
      this.say(q, 12);
      this.open = true;
      this.do('hop', 0.9);
    }
  }
  label() {
    if (this.sky) return this.open && this.text === this.q[0] ? 'Tell me' : 'Why';
    return this.text ? this.text + (this.open && this.text === this.q[0] ? '<b>Click for the answer</b>' : '') : 'Why';
  }
  goHome() {
    this.follow = false;
    this.x = this.hx;
    this.z = this.hz;
    this.y = this.g(this.x, this.z);
    this.air = false;
    this.yaw = 0.32;
    this.vx = this.vz = this.vy = 0;
    this.knockT = 0;
  }
  // hop towards a place. every hop is a real throw in the gravity of the moment
  hopTo(x, z, dt, far = 0.5) {
    const dx = x - this.x,
      dz = z - this.z,
      d = Math.hypot(dx, dz),
      g = this.a.P.g;
    if (this.air) return d;
    const want = Math.atan2(dx, dz),
      w = wrap(want - this.yaw);
    if (d > far) this.yaw += w * Math.min(1, dt * 7);
    this.rest -= dt;
    if (d > far && this.rest <= 0 && Math.abs(w) < 0.7) {
      const l = Math.min(d, d > 9 ? 3.4 : d > 4 ? 2.1 : 1.15),
        vy = Math.min(3, Math.sqrt(g * l * 0.5) * (0.72 + Math.random() * 0.12)),
        T = (2 * vy) / g;
      this.vy = vy;
      this.vx = ((dx / d) * l) / T;
      this.vz = ((dz / d) * l) / T;
      this.air = true;
      this.rest = d > 6 ? 0.05 : 0.16;
      this.kick(5, 0.5);
    }
    return d;
  }
  kick(n, v) {
    if (this.a.P.area === 'out' || this.a.P.mode === 'cine') this.o.dust.puff(this.x, this.z, { n, v, up: v * 0.9, size: 0.01, r: 0.07 });
  }
  knock() {
    this.knockT = 14;
    this.waveT = 0;
  }
  step(dt, t) {
    const a = this.a,
      P = a.P,
      out = P.area === 'out',
      c = P.eye;
    this.idle(dt, t);
    if (this.sayT > 0 && (this.sayT -= dt) <= 0) {
      this.text = '';
      this.open = false;
    }
    let look = c;
    if (this.ride) {
      const R = this.o.rover,
        q = R.at(0.34, 0.63, 0.36, this.near);
      this.x = q.x;
      this.y = q.y;
      this.z = q.z;
      this.yaw = R.yaw + PI;
      this.tilt = -R.pitch;
      this.roll = -R.roll;
      this.legL = this.legR = -1.45;
      const bump = Math.abs(R.bv || 0) + (R.fly ? 0.9 : 0);
      this.armL[2] += ((R.fly ? -2.5 : -0.2) - this.armL[2]) * Math.min(1, dt * 6);
      this.armR[2] += ((R.fly ? 2.5 : 0.2) - this.armR[2]) * Math.min(1, dt * 6);
      this.lookAt(R.fly || bump > 1.2 ? c : R.at(0, 0.8, -9), dt, 4);
      this.put();
      return;
    }
    this.tilt = 0;
    this.roll *= 0.9;
    let tx = this.x,
      tz = this.z,
      far = 0.5;
    if (this.knockT > 0) {
      this.knockT -= dt;
      if (this.knockT > 2.5) {
        tx = 0.55;
        tz = -3.4;
        far = 0.35;
      } else {
        tx = this.hx;
        tz = this.hz;
      }
      if (this.knockT < 0.1 && !out) {
        this.knockT = 0;
      }
    } else if (this.goal) {
      tx = this.goal[0];
      tz = this.goal[1];
      far = 0.3;
    } else if (this.follow && out && P.mode !== 'cine') {
      const s = Math.sin(P.yaw),
        k = Math.cos(P.yaw),
        fx = c.x - this.x,
        fz = c.z - this.z,
        d = Math.hypot(fx, fz);
      if (d > 40) {
        const b = 14;
        this.x = c.x + s * b;
        this.z = c.z + k * b;
        this.y = this.g(this.x, this.z);
        this.air = false;
      }
      const m = a.m;
      const mv = Math.hypot(P.vel.x, P.vel.z) > 0.6,
        f = m === 'walk' ? (mv ? 3.3 : 2.9) : 1.6,
        sd = m === 'star' ? 1.25 : 1.75;
      const right = (this.x - c.x) * k - (this.z - c.z) * s;
      if (Math.abs(right) > 0.6) this.side = Math.sign(right);
      const ax = c.x - s * f + k * sd * this.side,
        az = c.z - k * f - s * sd * this.side;
      if (m === 'walk') {
        if (d > 5 || (mv && d > 3.6) || d < 2.0) {
          tx = ax;
          tz = az;
        }
      } else if (m === 'star') {
        tx = c.x + 1.35;
        tz = c.z - 1.1;
        far = 0.5;
      } else if (m === 'golf' && this.o.golf.on !== 'fly') {
        tx = PLACE.golf[0] + 1.5;
        tz = PLACE.golf[1] + 0.9;
        far = 0.5;
      } else if (m === 'helm') {
        const [x, z] = PLACE.helm,
          v = this.o.helm.view(),
          r = a.W / a.H,
          T = Math.tan((v.fov * PI) / 360) * r,
          near = v.p[2] - z > 3.2;
        tz = near ? v.p[2] - 2.3 : z - (r > 1.15 ? 1.7 : 0.75);
        tx = x + Math.min(2.35, (near ? 0.68 : 0.8) * (v.p[2] - tz) * T);
        far = 0.22;
      }
    }
    const dist = this.hopTo(tx, tz, dt, far);
    if (this.air) {
      this.vy -= P.g * dt;
      this.x += this.vx * dt;
      this.z += this.vz * dt;
      const q = this.near.set(this.x, this.y + 0.2, this.z),
        ar = P.area;
      P.area = 'out';
      P.push(q);
      P.area = ar;
      this.x = q.x;
      this.z = q.z;
      this.y += this.vy * dt;
      this.legL = -0.5;
      this.legR = 0.35;
      this.armL[2] = -0.5 - this.vy * 0.5;
      this.armR[2] = 0.5 + this.vy * 0.5;
      const h = this.g(this.x, this.z);
      if (this.y <= h && this.vy <= 0) {
        this.y = h;
        this.air = false;
        this.vy = 0;
        this.legL = this.legR = 0;
        this.sq = -0.9;
        this.kick(7, 0.6);
        if (out)
          for (const s of [-1, 1])
            this.sc.prints.add(this.x + Math.cos(this.yaw) * 0.075 * s, this.z - Math.sin(this.yaw) * 0.075 * s, this.yaw + PI, 4);
      }
    } else {
      const h = this.g(this.x, this.z);
      this.y += (h - this.y) * Math.min(1, dt * 12);
    }
    this.sqv = (this.sqv || 0) + ((1 - (this.sqs ?? 1)) * 210 - (this.sqv || 0) * 15) * dt + (this.sq || 0) * 2.6;
    this.sq = 0;
    this.sqs = Math.min(1.12, Math.max(0.8, (this.sqs ?? 1) + this.sqv * dt));
    this.squash *= this.sqs;
    if (a.m === 'star') look = this.near.set(this.x, this.y + 30, this.z - 24);
    if (this.o.golf.on === 'fly') look = this.o.golf.ball;
    if (this.o.ship?.up) look = this.o.ship.pos;
    this.lookAt(look, dt);
    if (!this.air && dist < 0.7 && Math.abs(this.off) > 0.9 && look === c) this.yaw += this.off * Math.min(1, dt * 2.5);
    // saying hello: when you look out of the window, or come out of the door
    if (!this.follow && (this.waveT -= dt) < 0 && !this.act && !this.air) {
      this.waveT = 9 + Math.random() * 8;
      if (Math.hypot(c.x - this.x, c.z - this.z) < 20) this.do('wave', 2.2);
    }
    const y0 = this.y,
      up = this.acting(dt, P.g);
    this.y += this.air ? 0 : up;
    this.put();
    this.y = y0;
  }
}
