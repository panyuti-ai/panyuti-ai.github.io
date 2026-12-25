// Golf (as on the Moon in 1971) and the hammer with the feather (also 1971).
import * as THREE from 'three';
import { PLACE, H } from './plan.js';
import { ease } from './cine.js';
import { store } from './ui.js';
import { sum } from './data.js';
const V = (...q) => new THREE.Vector3(...q),
  PI = Math.PI,
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  RECORD = 36.6;
export class Golf {
  constructor(o) {
    this.o = o;
    this.a = o.a;
    const sc = (this.sc = o.sc),
      [x, z] = PLACE.golf,
      r = 0.15;
    this.pv = sc.yard.w.pivot;
    this.dir = r;
    this.tee = V(this.pv.ball[0], this.pv.ball[1] + (sc.dy.golf || 0), this.pv.ball[2]);
    this.stand = [x + Math.cos(r) * 0.62 + Math.sin(r) * 0.1, z - Math.sin(r) * 0.62 + Math.cos(r) * 0.1];
    this.best = store.get('golf', 0);
    this.flag = store.spot('golfAt', 2);
    this.glow = o.glows.add(this.tee.clone(), [0, 0, 0], 0.16, 0.015);
    this.mark = o.glows.add(V(0, -50, 0), [1.6, 0.5, 0.2], 0.22, 0.006);
    this.setFlag();
    this.p = 0;
    this.ball = this.tee.clone();
    this.vel = V();
    this.trail = o.trail;
    this.low = [x - Math.cos(r) * 0.36 + Math.sin(r) * 1.2, z + Math.sin(r) * 0.36 + Math.cos(r) * 1.2];
    sc.yard.parts.club.visible = false;
  }
  // somebody has to swing the club while your eyes are down at the ball: you, beside it, with both hands at its upper end (suit.js)
  body() {
    const [x, z] = PLACE.golf,
      s = Math.sin(this.dir),
      c = Math.cos(this.dir),
      at = (a, y, b) => V(x + c * a + s * b, y, z - s * a + c * b),
      p = at(0.98, 0, 0.2);
    return {
      golf: 1,
      at: [p.x, this.a.P.floor(p.x, p.z, 1), p.z],
      yaw: this.dir + Math.PI / 2,
      turn: -this.swing,
      grip: at(0.565, this.pv.club[1] - 0.1425, 0.2035).applyMatrix4(this.sc.yard.parts.club.matrix),
    };
  }
  setFlag() {
    if (this.flag) {
      const [x, z] = this.flag;
      this.mark.p.set(x, this.sc.ter.height(x, z) + 1.3, z);
    }
  }
  get view() {
    const [x, z] = this.low;
    return [x, this.tee.y + 0.52, z];
  }
  async enter() {
    const a = this.a,
      P = a.P;
    await a.cine.play(async () => {
      a.mode('cine');
      P.mode = 'cine';
      this.sc.yard.parts.club.visible = true;
      await P.fly(this.view, null, 1.3, { dir: [this.dir, -0.075], fov: a.fit(56) });
    });
    P.mode = 'seat';
    P.range = [this.dir, -0.075, 0.75, 0.4];
    this.reset();
    a.mode('golf', this.best ? '' : a.ui.touch ? 'Press and hold, then let go.' : 'Hold space, then let go.');
  }
  reset() {
    this.on = 'aim';
    this.ball.copy(this.tee);
    this.put();
    this.glow.c = [0, 0, 0];
    this.trail.clear();
    this.a.ui.meter();
    this.charge = 0;
    this.hold = false;
    this.trackT = 0;
    this.swing = 0;
  }
  put() {
    const d = this.pv.ball,
      y = this.sc.yard;
    y.turn('ball', [this.ball.x * 9, 0, 0], [this.ball.x - d[0], this.ball.y - d[1], this.ball.z - d[2]]);
  }
  press(d) {
    if (this.on !== 'aim') {
      if (d && this.on === 'fly') this.quick = 1;
      return;
    }
    if (d) {
      this.hold = true;
      this.charge = 0;
      this.a.ui.say('');
    } else if (this.hold) {
      this.hold = false;
      const k = this.k || 0;
      if (this.charge < 0.06) return;
      this.hit(k);
    }
  }
  hit(k) {
    this.on = 'swing';
    this.pw = k;
    this.st = 0;
    this.a.ui.power();
    this.a.snd.fx('swing');
  }
  launch() {
    const k = this.pw,
      v = 5.2 + 19.5 * k ** 1.25,
      e = 0.62 + 0.1 * Math.random(),
      d = (this.dir2 = this.a.P.yaw + (Math.random() - 0.5) * 0.05);
    this.vel.set(-Math.sin(d) * Math.cos(e) * v, Math.sin(e) * v, -Math.cos(d) * Math.cos(e) * v);
    this.on = 'fly';
    this.t = 0;
    this.quick = 0;
    this.bounce = 0;
    this.a.snd.fx('hit');
    this.o.dust.puff(this.tee.x, this.tee.z, { n: 90, v: 2.6, up: 2.1, dir: d, wide: 0.6, size: 0.016, y: this.tee.y - 0.06 });
    this.glow.c = [1.5, 1.8, 2.5];
    this.trail.clear();
    this.trail.add(this.ball);
    this.trail.add(this.ball);
    this.trackT = 0.1;
    this.jolt = 1;
    this.cam = V(...this.view);
    this.look = this.ball.clone();
    this.v0 = v;
  }
  step(dt) {
    const a = this.a,
      y = this.sc.yard,
      P = a.P;
    if (!this.on) return;
    if (this.on === 'aim') {
      if (this.hold) {
        this.charge += dt;
        this.k = 0.5 - 0.5 * Math.cos(this.charge * 2.5);
        a.ui.power(this.k);
        this.swing += (-1.0 - this.k * 0.9 - this.swing) * Math.min(1, dt * 7);
      } else {
        a.ui.power();
        this.swing += (0 - this.swing) * Math.min(1, dt * 6);
      }
    }
    if (this.on === 'swing') {
      this.st += dt;
      const q = Math.min(1, this.st / 0.2);
      this.swing = -1.6 + 1.6 * q * q;
      if (q === 1) {
        this.launch();
        this.st = 0;
      }
    }
    if (this.on === 'fly') this.swing += (1.35 - this.swing) * Math.min(1, dt * 5);
    y.turn('club', [0, 0, 0], [0, 0, 0]);
    {
      const d = this.dir,
        s = this.swing,
        g = y.parts.club,
        p = this.pv.club,
        T = new THREE.Matrix4();
      g.matrix
        .makeTranslation(p[0], p[1] + (this.sc.dy.golf || 0), p[2])
        .multiply(T.clone().makeRotationAxis(V(Math.cos(d), 0.0, -Math.sin(d)).applyAxisAngle(V(0, 1, 0), 0), s))
        .multiply(T.makeTranslation(-p[0], -p[1], -p[2]));
      g.matrixWorldNeedsUpdate = true;
    }
    if (this.on !== 'fly' && this.on !== 'done') return;
    if (this.on === 'fly') {
      const T = this.t,
        far = Math.hypot(this.ball.x - this.tee.x, this.ball.z - this.tee.z),
        sp = this.quick ? 9 : far > 12 ? cl(1 + (T - 1) * 0.5, 1, 3.2) : 1,
        n = Math.ceil((sp * dt) / 0.02),
        h = (sp * dt) / n;
      for (let i = 0; i < n && this.on === 'fly'; i++) {
        this.t += h;
        this.vel.y -= P.g * h;
        this.ball.addScaledVector(this.vel, h);
        if ((this.trackT -= h) < 0) {
          this.trackT = 0.1;
          this.trail.add(this.ball);
        }
        const gy = this.sc.ter.height(this.ball.x, this.ball.z) + 0.02;
        if (this.ball.y < gy) {
          this.ball.y = gy;
          this.bounce++;
          const f = this.vel.length();
          this.o.dust.puff(this.ball.x, this.ball.z, { n: Math.min(60, 10 + f * 3), v: 0.5 + f * 0.1, up: 0.4 + f * 0.12, size: 0.02 });
          if (this.bounce === 1) this.first = Math.hypot(this.ball.x - this.tee.x, this.ball.z - this.tee.z);
          const [sx, sz] = this.sc.ter.slope(this.ball.x, this.ball.z),
            nn = V(-sx, 1, -sz).normalize(),
            vn = this.vel.dot(nn);
          this.vel.addScaledVector(nn, -vn * 1.34).multiplyScalar(0.52);
          if (this.vel.length() < 0.9 || this.bounce > 6) {
            this.stop();
          }
        }
      }
      a.ui.meter(
        `${Math.hypot(this.ball.x - this.tee.x, this.ball.z - this.tee.z).toFixed(0)} m`,
        `${Math.max(0, this.ball.y - this.tee.y).toFixed(0)} m high`,
      );
    }
    this.put();
    this.trail.head(this.ball);
    this.glow.p.copy(this.ball);
    if (P.mode === 'seat' && !P.calm) {
      const d = this.dir2,
        far = Math.hypot(this.ball.x - this.tee.x, this.ball.z - this.tee.z),
        fol = cl((far - 14) / 30, 0, 1),
        back = 5 + Math.min(9, far * 0.05),
        sd = back * 0.62,
        want = V(this.ball.x + Math.sin(d) * back + Math.cos(d) * sd, 0, this.ball.z + Math.cos(d) * back - Math.sin(d) * sd);
      want.y = Math.max(this.ball.y + 1.0 + back * 0.1, this.sc.ter.height(want.x, want.z) + 1.4);
      const e = V(...this.view).lerp(want, fol * fol * (3 - 2 * fol));
      this.cam.lerp(e, 1 - Math.exp(-dt * (this.quick ? 20 : 3.4)));
      this.look.lerp(this.ball, 1 - Math.exp(-dt * 9));
      P.eye.copy(this.cam);
      const [yy, pp] = P.angles(this.look.toArray(), this.cam);
      P.range = null;
      P.yaw = P.yawT = yy;
      P.pitch = P.pitchT = pp + 0.05;
    } else if (P.mode === 'seat') {
      const [yy, pp] = P.angles(this.ball.toArray());
      P.range = null;
      P.yawT = yy;
      P.pitchT = pp;
    }
  }
  stop() {
    this.on = 'done';
    const m = Math.hypot(this.ball.x - this.tee.x, this.ball.z - this.tee.z),
      a = this.a,
      top = m > this.best;
    a.ui.meter(`${m.toFixed(0)} m`, m > RECORD ? `${(m / RECORD).toFixed(1)} times as far as in 1971` : 'In 1971 it was about 37 m');
    if (top) {
      this.best = m;
      this.flag = [this.ball.x, this.ball.z];
      store.set('golf', m);
      store.set('golfAt', this.flag);
      this.setFlag();
    }
    if (m > RECORD) a.done('golf', `${m.toFixed(0)} m`);
    if (top && m > RECORD) this.o.why.cheer();
    a.ui.say(top ? 'Your longest one so far. The orange light marks the place.' : `Your best is ${this.best.toFixed(0)} m.`, 4);
    a.cine.wait(3.2).then(() => {
      if (this.on === 'done' && a.m === 'golf') this.back();
    });
  }
  async back() {
    const a = this.a,
      P = a.P,
      d = this.dir2 ?? this.dir;
    await a.cine.play(async () => {
      P.mode = 'cine';
      await a.blink(async () => {
        this.reset();
        P.eye.set(...this.view);
        P.yaw = P.yawT = d;
        P.pitch = P.pitchT = -0.075;
      });
    });
    if (a.m !== 'golf') return;
    P.mode = 'seat';
    P.range = [this.dir, -0.075, 0.75, 0.4];
  }
  quit() {
    this.sc.yard.parts.club.visible = false;
    if (!this.on) return;
    this.on = null;
    this.trail.clear();
    this.ball.copy(this.tee);
    this.put();
    this.glow.c = [0, 0, 0];
    this.a.ui.power();
    this.a.ui.meter();
    this.swing = 0;
    this.sc.yard.turn('club', [0, 0, 0], [0, this.sc.dy.golf || 0, 0]);
  }
}
export class Drop {
  constructor(o) {
    this.o = o;
    this.a = o.a;
    this.sc = o.sc;
    this.pv = this.sc.yard.w.pivot;
    this.y0 = this.sc.dy.stand || 0;
    this.f = null;
    const [x, z] = PLACE.drop,
      r = -0.35,
      s = Math.sin(r),
      c = Math.cos(r),
      y = this.sc.ter.height(x, z);
    this.view = { p: [x + s * 3.1 + c * 0.35, y + 1.35, z + c * 3.1 - s * 0.35], at: [x + c * 0.3, y + 1.24, z - s * 0.3], fov: 52 };
  }
  put(n, y, r = [0, 0, 0], dx = 0) {
    this.sc.yard.turn(n, r, [dx * Math.cos(0.35), this.y0 + y, dx * Math.sin(0.35)]);
  }
  go(air) {
    if (this.f) return;
    const g = this.a.P.g;
    this.f = { t: 0, air, g, h: [0, 0], v: [0, 0], done: [0, 0] };
    this.a.snd.fx('click');
  }
  step(dt) {
    const f = this.f;
    if (!f || f.end) return;
    f.t += dt;
    const L = [1.96, 2.0];
    for (const i of [0, 1]) {
      if (f.done[i]) continue;
      if (i && f.air) {
        const vt = 0.62;
        f.v[1] += (vt - f.v[1]) * dt * 5;
        f.h[1] += f.v[1] * dt;
      } else {
        f.v[i] += f.g * dt;
        f.h[i] += f.v[i] * dt;
      }
      if (f.h[i] >= L[i]) {
        f.h[i] = L[i];
        f.done[i] = f.t;
        const p = this.pv[i ? 'feather' : 'hammer'];
        this.o.dust.puff(p[0], p[2], {
          n: i ? 5 : 26,
          v: i ? 0.3 : 0.8,
          up: i ? 0.3 : 0.7,
          y: this.sc.ter.height(PLACE.drop[0], PLACE.drop[1]) + 0.04,
        });
        this.a.snd.fx(i ? 'step' : 'thud');
      }
    }
    const s = Math.sin(f.t * 3.4),
      w = f.air && !f.done[1] ? 1 : 0;
    this.put('hammer', -f.h[0]);
    this.put('feather', -f.h[1], [0, 0, w ? s * 0.9 : f.done[1] ? 1.25 : 0], w ? s * 0.16 : 0);
    if (f.done[0] && f.done[1]) {
      f.end = 1;
      if (!f.air) {
        this.a.done('drop', 'They landed together');
      }
      this.a.outside.dropped(f);
    }
  }
  up() {
    this.f = null;
    this.put('hammer', 0);
    this.put('feather', 0);
  }
}
