// How an animal moves. Nothing is recorded: the paws stay where they stand, and the rest of the body follows them.
//
// A pose is a short list of numbers. Every number moves softly to its next value, so all poses flow into each other. Walking,
// breathing, wagging and looking around are added on top of the pose.
import * as THREE from 'three';
const V = (...q) => new THREE.Vector3(...q),
  Q = () => new THREE.Quaternion(),
  PI = Math.PI,
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  mix = (a, b, k) => a + (b - a) * k,
  soft = k => k * k * (3 - 2 * k),
  wrap = a => a - 2 * PI * Math.round(a / (2 * PI)),
  ex = (dt, k) => 1 - Math.exp(-dt * k),
  E = new THREE.Euler(),
  // angles: up = nose up, left = to its left, lean = left side up
  turn = (q, up, left, lean) => q.setFromEuler(E.set(-up, left, lean, 'YXZ'));
// lengths are counted in heights of the hip, so that a small animal and a big one can share a pose
// h hips, c chest, n neck, d head, t tail, f front paws, b back paws, l one front paw alone, e ears
// y up, z forward, x outward, p nose up, w to the left, r lean. over: 1 = on its back
export const KEYS =
  'hy hz hp hw hr cp cw cr np nw nr dp dw dr tp tc tw tk fx fy fz fp bx by bz bp lx ly lz lp ep es jaw tongue shut happy look over'.split(' ');
const POSE = {
  stand: { look: 1 },
  sit: { hy: -0.48, hz: 0.06, hp: 0.36, cp: 0.05, bz: 0.4, bx: 0.1, fz: -0.06, tp: -0.95, tc: -0.35, tw: 0.5, tk: 0.5, look: 1, glide: 1 },
  lie: { hy: -0.5, hp: 0.02, fz: 0.62, fx: -0.05, bz: 0.34, bx: 0.16, tp: -0.96, tc: -0.25, tw: 0.45, tk: 0.42, look: 1, glide: 1 },
  // asleep, the chin on the paws. the body is bent, so the face is on its left side
  curl: { hy: -0.48, hr: 0.16, hw: -0.25, cw: 0.62, cp: -0.08, nw: 0.62, dw: 0.5, np: -1.05, dp: 0.95, dr: -0.25, fz: 0.1, fx: -0.2, bz: 0.55, tp: -1.05, tc: -0.25, tw: -1.2, tk: -0.9, shut: 1, look: 0, glide: 1 },
  flat: { hy: -0.48, np: -0.95, dp: 0.72, fz: 0.75, fx: 0.12, bz: 0.3, bx: 0.2, tp: -0.96, tc: -0.25, tw: 0.4, tk: 0.42, look: 0.25, glide: 1 },
  bow: { hy: 0.1, hp: -0.42, cp: -0.02, np: 0.35, fz: 0.75, fx: 0.08, tp: 0.25, look: 1, glide: 1 },
  up: { hy: 0.02, hz: 0.42, hp: 0.95, cp: 0.3, fy: 1.55, fz: 0.1, fx: -0.05, fp: -1.3, bz: 0.14, tp: -0.4, look: 1, glide: 1 },
  hang: { hy: 0.1, hp: 0.1, fz: 0.25, fy: 0.12, fp: -0.6, bz: -0.25, by: 0.1, bp: -0.7, look: 0.8, glide: 1 },
  // on its back, all paws in the air, the head bent forward so that it still sees you
  roll: { hy: -0.45, cp: -0.2, np: -1.25, dp: -0.75, fy: 0.05, fz: -0.1, fx: 0.3, fp: -1.2, by: 0.12, bz: -0.35, bx: 0.3, bp: 0.3, tp: -0.6, tc: -0.3, look: 0.4, glide: 1, over: 1 },
  // one front paw goes over the face
  wash: { hy: -0.48, hz: 0.06, hp: 0.36, cp: 0.05, np: -0.5, dp: -0.55, dr: -0.14, bz: 0.4, bx: 0.1, fz: -0.06, tp: -0.95, tc: -0.35, tw: 0.5, tk: 0.5, ly: 1.4, lz: 0.95, lx: -0.1, lp: -0.9, shut: 1, happy: 0.25, look: 0, glide: 1 },
  // long, after a nap
  stretch: { hy: 0.12, hp: -0.55, cp: -0.12, np: 0.5, dp: 0.25, fz: 1.05, fx: 0.02, tp: 0.45, tc: 0.12, shut: 0.8, look: 0.1, glide: 1 },
};
const LEGS = [
  ['f', 'L', 1],
  ['h', 'L', 1],
  ['f', 'R', -1],
  ['h', 'R', -1],
];
export class Body {
  // f: the file, bone: the matrices that the drawing code reads, o: what is special about this animal
  constructor(f, bone, o = {}) {
    this.o = o = { size: 1, cad: [1.6, 1.3], walk: 0.5, run: 1.1, lift: 0.3, bob: 0.05, roll: 0.05, wagHz: 3.2, breath: 0.35, ...o };
    this.bone = bone;
    this.list = f.bones;
    this.id = Object.fromEntries(f.bones.map((b, i) => [b[0], i]));
    this.h = f.bones.map(b => V(...b[2]));
    this.p = f.bones.map(b => V(...b[2]));
    this.q = f.bones.map(() => Q());
    this.fat = f.bones.map(() => V(1, 1, 1));
    const I = this.id,
      H = this.h;
    this.unit = H[I.haL].y;
    this.legs = LEGS.map(([k, s, side], i) => {
      const [a, b, c] = ['a', 'b', 'c'].map(j => I[k + j + s]),
        d1 = V().subVectors(H[b], H[a]),
        d2 = V().subVectors(H[c], H[b]),
        l = {
          a,
          b,
          c,
          side,
          front: k === 'f',
          i,
          rest: H[c].clone(),
          l1: d1.length(),
          l2: d2.length(),
          own: H[c].clone(), // where the paw is, seen from the animal
          at: V(), // where it is on the ground
          from: V(),
          down: true,
          k: 0,
          toe: 0,
        };
      l.r1 = frame(X, d1.normalize(), new THREE.Matrix4()).invert();
      l.r2 = frame(X, d2.normalize(), new THREE.Matrix4()).invert();
      return l;
    });
    this.at = V();
    this.v = V();
    this.want = V();
    this.yaw = 0;
    this.turning = 0;
    this.tilt = this.lean = this.tiltHead = this.tiltK = this.pant = this.brP = 0;
    this.s = o.size;
    this.g = () => 0;
    this.grav = 1.62;
    this.air = false;
    this.glide = 0;
    this.c = 0; // where in the step it is, 0 to 1
    this.t = Math.random() * 20;
    this.now = new Float32Array(KEYS.length);
    this.vel = new Float32Array(KEYS.length);
    this.goal = new Float32Array(KEYS.length);
    this.sum = {};
    this.plus = {}; // numbers that are added right now, without waiting for the springs
    this.pace = 9;
    this.squash = this.squashV = 0;
    this.wag = this.wagW = 0;
    this.earV = this.ear = 0;
    this.eyes = V(0, 0, 0);
    this.gaze = new THREE.Vector2();
    this.head = Q();
    this.lookK = 1;
    this.blink = 2;
    this.M = new THREE.Matrix4();
    this.Mi = new THREE.Matrix4();
    this.on = () => {};
    this.pose('stand', true);
    this.put();
  }
  // take a pose. extra: numbers that are added for this moment
  pose(name, now, extra) {
    const p = { ...POSE[name], ...this.o.poses?.[name], ...extra };
    this.name = name;
    this.gl = p.glide || 0;
    KEYS.forEach((k, i) => (this.goal[i] = p[k] || 0));
    if (now) {
      this.now.set(this.goal);
      this.vel.fill(0);
      this.glide = this.gl;
    }
  }
  // the matrix of the whole animal
  put() {
    turn(q0, this.tilt, this.yaw, this.lean);
    const r = this.sum.over || 0;
    v1.copy(this.at);
    if (r > 0.001 || r < -0.001) {
      const h = (this.h[0].y + (this.sum.hy || 0) * this.unit) * this.s,
        a = r * (this.o.over || 2.75);
      v1.add(v2.set(0, h + Math.sin(a) * h * 0.25, 0).applyQuaternion(q0));
      q0.multiply(q1.setFromAxisAngle(Z, a));
      v1.sub(v2.set(0, h, 0).applyQuaternion(q0));
    }
    this.M.compose(v1, q0, v0.setScalar(this.s));
    this.Mi.copy(this.M).invert();
    return this;
  }
  // set it down somewhere at once
  stand(x, y, z, yaw) {
    this.at.set(x, y, z);
    this.v.set(0, 0, 0);
    this.want.set(0, 0, 0);
    this.air = false;
    if (yaw !== undefined) this.yaw = yaw;
    this.put();
    for (const l of this.legs) {
      this.home(l, l.at);
      l.own.copy(l.at).applyMatrix4(this.Mi);
      l.down = true;
    }
  }
  // where this paw would like to stand, in the world
  home(l, to) {
    const n = this.sum,
      u = this.unit,
      k = l.front ? 'f' : 'b';
    to.set(l.rest.x + (n[k + 'x'] || 0) * u * l.side, l.rest.y + (n[k + 'y'] || 0) * u, l.rest.z + (n[k + 'z'] || 0) * u);
    if (l.i === 0 && (n.lx || n.ly || n.lz)) to.add(v0.set(n.lx * u, n.ly * u, n.lz * u));
    return to.applyMatrix4(this.M);
  }
  // jump. the way back down is only gravity
  leap(vx, vy, vz) {
    this.v.set(vx, vy, vz);
    this.air = true;
    this.airT = 0;
    this.airS = (2 * vy) / this.grav;
    this.on('leap', vy);
  }
  // jump so that it comes down on a certain point, over: how far above the higher end
  leapTo(x, y, z, over = 0.12) {
    const top = Math.max(this.at.y, y) + over,
      vy = Math.sqrt(2 * this.grav * (top - this.at.y)),
      T = vy / this.grav + Math.sqrt((2 * (top - y)) / this.grav);
    this.leap((x - this.at.x) / T, vy, (z - this.at.z) / T);
    this.airS = T;
    this.aim = { x, y, z, T };
    return T;
  }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.034));
    for (let i = 0; i < Math.min(n, 12); i++) this.one(dt / n);
    this.put();
    this.build(dt);
  }
  one(dt) {
    const o = this.o,
      s = this.s;
    this.t += dt;
    // ---- the whole animal moves
    if (this.air) {
      this.airT += dt;
      this.v.y -= this.grav * dt;
      this.at.addScaledVector(this.v, dt);
      const a = this.aim,
        h = a ? a.y : this.g(this.at.x, this.at.z, this.at.y);
      if (this.v.y <= 0 && this.at.y <= h) {
        const hit = -this.v.y;
        this.at.y = h;
        if (a) {
          this.at.x = a.x;
          this.at.z = a.z;
          this.v.x *= 0.2;
          this.v.z *= 0.2;
        }
        this.v.y = 0;
        this.air = false;
        this.aim = null;
        this.squashV -= Math.min(5, 1.5 + hit * 2.2);
        this.earV -= hit * 5;
        this.landed = 0;
        this.on('land', hit);
      }
    } else {
      const a = this.acc || 7,
        dx = this.want.x - this.v.x,
        dz = this.want.z - this.v.z,
        d = Math.hypot(dx, dz),
        m = d > 1e-6 ? Math.min(1, (a * dt) / d) : 0;
      this.v.x += dx * m;
      this.v.z += dz * m;
      this.at.x += this.v.x * dt;
      this.at.z += this.v.z * dt;
      if (!this.held) {
        const h = this.g(this.at.x, this.at.z, this.at.y);
        this.at.y += (h - this.at.y) * ex(dt, 16);
      }
      this.landed = (this.landed ?? 9) + dt;
    }
    const v = Math.hypot(this.v.x, this.v.z),
      vs = v / s,
      yr = wrap(this.yaw - (this.yaw0 ?? this.yaw)) / dt;
    this.yaw0 = this.yaw;
    this.turning += (cl(yr, -5, 5) - this.turning) * ex(dt, 8);
    // ---- the pose flows
    const w = this.pace * (this.air ? 1.5 : 1),
      N = this.now,
      G = this.goal,
      W = this.vel;
    for (let i = 0; i < N.length; i++) {
      W[i] += (w * w * (G[i] - N[i]) - 2 * w * W[i]) * dt;
      N[i] += W[i] * dt;
    }
    this.glide += ((this.air || this.held ? 1 : this.gl) - this.glide) * ex(dt, this.air ? 30 : 9);
    this.squashV += (-this.squash * 210 - this.squashV * 17) * dt;
    this.squash = cl(this.squash + this.squashV * dt, -0.34, 0.2);
    this.earV += (-this.ear * 160 - this.earV * 9 - (this.air ? this.v.y * 9 : 0)) * dt;
    this.ear = cl(this.ear + this.earV * dt, -0.7, 0.7);
    this.wagW += (this.wag - this.wagW) * ex(dt, 5);
    this.wagP = (this.wagP || 0) + dt * o.wagHz * (0.6 + 0.4 * this.wagW) * 2 * PI;
    this.put();
    // ---- paws
    const n = this.sum;
    KEYS.forEach((k, i) => (n[k] = N[i] + (this.plus[k] || 0)));
    const move = cl(vs / 0.25, 0, 1),
      fast = cl((vs - o.walk) / Math.max(0.01, o.run - o.walk), 0, 1),
      cad = Math.max(o.cad[0] + o.cad[1] * vs, 0.6),
      duty = mix(0.66, 0.5, fast),
      off = [mix(0.25, 0.5, fast), 0, mix(0.75, 1, fast), 0.5],
      stepping = this.glide < 0.5 && !this.air,
      u = this.unit * s;
    if (this.air && !this.wasAir) {
      // what the body does in the air depends on how long it stays there
      this.fly = 0;
    }
    this.wasAir = this.air;
    let need = 0;
    if (stepping) {
      for (const l of this.legs) {
        if (l.free) {
          // it was in the air or sitting: put the paw on the ground where it is now
          l.free = false;
          l.at.copy(l.own).applyMatrix4(this.M);
          l.from.copy(l.at);
          l.down = false;
          l.k = 0;
          l.hurry = 1;
        }
        this.home(l, v1);
        l.off = Math.hypot(v1.x - l.at.x, v1.z - l.at.z);
        need = Math.max(need, l.off);
      }
      const run = v > 0.02 || need > u * 0.24 || this.legs.some(l => !l.down);
      if (run) this.c = (this.c + dt * (v > 0.02 ? cad : Math.max(1.5, cad * 0.8))) % 1;
      this.busy = run;
      for (const l of this.legs) {
        const ph = (this.c + off[l.i]) % 1,
          up = run && ph >= duty;
        this.home(l, v1);
        const ahead = duty / cad / 2;
        v1.x += this.v.x * ahead;
        v1.z += this.v.z * ahead;
        const gy = this.g(v1.x, v1.z, this.at.y) + l.rest.y * s;
        if (l.hurry) {
          // quickly down, whatever the clock says
          l.k = Math.min(1, l.k + dt * 9);
          l.at.lerpVectors(l.from, v1.setY(gy), soft(l.k));
          l.toe = 0;
          if (l.k >= 1) {
            l.hurry = 0;
            l.down = true;
          }
          continue;
        }
        if (l.down && up && (v > 0.02 || l.off > u * 0.1)) {
          l.down = false;
          l.from.copy(l.at);
          l.k = 0;
        }
        if (!l.down) {
          const k = up ? (ph - duty) / (1 - duty) : 1;
          l.k = Math.max(l.k, k);
          const e = soft(l.k);
          l.at.x = mix(l.from.x, v1.x, e);
          l.at.z = mix(l.from.z, v1.z, e);
          l.at.y = mix(l.from.y, gy, e) + Math.sin(PI * l.k) * o.lift * u * mix(0.6, 1.25, fast);
          l.toe = -Math.sin(PI * Math.min(1, l.k * 1.15)) * 0.75;
          if (k >= 1) {
            l.down = true;
            l.toe = 0;
            l.at.set(v1.x, gy, v1.z);
            this.on('paw', l);
          }
        }
      }
    } else {
      this.busy = false;
      const r = ex(dt, this.air ? 15 : 10);
      for (const l of this.legs) {
        if (!l.free) {
          l.free = true;
          l.own.copy(l.at).applyMatrix4(this.Mi);
        }
        this.home(l, v1).applyMatrix4(this.Mi);
        l.own.lerp(v1, r);
        l.toe += (0 - l.toe) * r;
        l.down = true;
        l.hurry = 0;
      }
    }
    // ---- what is added to the pose
    const c = this.c * 2 * PI,
      b = o.bob * move,
      br = Math.sin((this.brP += dt * 2 * PI * o.breath * (1 + this.pant * 7))),
      wg = Math.sin(this.wagP) * this.wagW;
    n.hy += this.squash + b * (0.5 - 0.5 * Math.cos(2 * c)) * mix(0.8, 2, fast) - b * 0.4 + br * 0.012;
    n.hr += Math.sin(c) * o.roll * move * mix(1, 0.4, fast);
    n.hw += Math.sin(c + 0.6) * 0.09 * move + wg * 0.13 - this.turning * 0.05;
    n.cw += -Math.sin(c + 0.6) * 0.14 * move - wg * 0.17 + this.turning * 0.09;
    n.cr -= Math.sin(c) * o.roll * 0.6 * move;
    n.nw += this.turning * 0.08;
    n.hp += Math.sin(2 * c + 0.7) * 0.03 * move * mix(1, 2, fast);
    n.dp += Math.sin(2 * c + 2) * 0.03 * move;
    n.dr += Math.sin(c + 1) * 0.03 * move + (this.tiltK += (this.tiltHead - this.tiltK) * ex(dt, 7));
    n.dp += br * this.pant * 0.03;
    n.tw += wg * (o.wagTail ?? 0.55) + Math.sin(this.t * 1.1) * 0.1 - Math.sin(c + 0.4) * 0.1 * move - this.turning * 0.06;
    n.tk += Math.sin(this.t * 1.1 - 1.1) * (o.sway ?? 0.16) + Math.sin(this.wagP - 0.9) * this.wagW * (o.wagTip ?? 0.12);
    if (this.air) {
      // up: stretched. at the top: small. down: the front paws first
      const k = cl(this.airT / Math.max(0.1, this.airS), 0, 1),
        a = 1 - soft(cl(k / 0.42, 0, 1)),
        z = soft(cl((k - 0.55) / 0.4, 0, 1)),
        big = cl(this.airS / 0.5, 0.35, 1) * (this.flat ? 0.3 : 1);
      n.hp += (a * 0.34 - z * 0.24) * big;
      n.np += (-a * 0.16 + z * 0.12) * big;
      this.legs.forEach(l => {
        const q = l.front ? [a * 0.34 + z * 0.4, a * 0.28 + (1 - a - z) * 0.3 + z * 0.1] : [-a * 0.55 + (1 - a - z) * 0.1 + z * 0.12, a * 0.12 + (1 - a) * 0.3];
        l.reach = [q[0] * big * this.unit, q[1] * big * this.unit];
        l.toeA = (l.front ? -0.5 * (1 - z) : -a * 0.9 - 0.25) * big;
      });
    }
    this.flown = (this.flown || 0) + ((this.air ? 1 : 0) - (this.flown || 0)) * ex(dt, this.air ? 14 : 26);
    this.face(dt);
  }
  // blinking, looking, ears
  face(dt) {
    this.blink -= dt;
    if (this.blink < -0.17) this.blink = 1.6 + Math.random() * 4.2;
    this.lid = this.blink < 0 ? 1 - Math.abs(this.blink / 0.085 + 1) : 0;
    this.twT = (this.twT || 2) - dt;
    if (this.twT < 0) {
      this.twT = 1.5 + Math.random() * 6;
      this.twS = Math.random() < 0.5 ? 1 : -1;
      this.tw = 1;
    }
    this.tw = Math.max(0, (this.tw || 0) - dt * 4.5);
    this.saT = (this.saT || 1) - dt;
    if (this.saT < 0) {
      this.saT = 0.6 + Math.random() * 2.4;
      this.sa = [(Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.08];
    }
  }
  // look at a point in the world. k: how much it wants to
  see(p, k = 1) {
    (this.seeAt ||= V()).copy(p);
    this.seeK = k;
  }
  build(dt = 0.016) {
    const n = this.sum,
      I = this.id,
      H = this.h,
      P = this.p,
      R = this.q,
      u = this.unit,
      o = this.o;
    // from the hips to the head
    const link = (name, from, up, left, lean) => {
      const i = I[name],
        j = I[from];
      P[i].subVectors(H[i], H[j]).multiply(this.fat[j]).applyQuaternion(R[j]).add(P[j]);
      R[i].copy(R[j]).multiply(turn(q0, up, left, lean));
      return i;
    };
    P[0].copy(H[0]);
    P[0].y += n.hy * u;
    P[0].z += n.hz * u;
    turn(R[0], n.hp, n.hw, n.hr);
    // a squashed body gets wider
    const sq = 1 - this.squash * 0.35;
    this.fat[0].set(sq, 1 / sq, 1);
    this.fat[I.chest].copy(this.fat[0]);
    const chest = link('chest', 'hip', n.cp, n.cw, n.cr),
      neck = link('neck', 'chest', n.np, n.nw, n.nr);
    // where to look, seen from the animal
    const k = cl((n.look || 0) * (this.seeK ?? 0), 0, 1),
      head = I.head;
    if (this.seeAt) {
      v1.copy(this.seeAt).applyMatrix4(this.Mi);
      v2.copy(H[head]).y += (n.hy || 0) * u * 0.6 + 0.4 * u;
      v1.sub(v2);
      const cy = E.setFromQuaternion(R[chest], 'YXZ').y,
        y = Math.atan2(v1.x, v1.z),
        up = Math.atan2(v1.y, Math.hypot(v1.x, v1.z)),
        yy = cl(wrap(y - cy), -1.3, 1.3);
      this.offY = wrap(y);
      const kk = ex(dt, this.quick || 7.5);
      this.ly = mix(this.ly ?? yy, yy, kk);
      this.lp = mix(this.lp ?? up, cl(up, -0.7, 0.95), kk);
      turn(q1, this.lp * 0.86 + n.dp * 0.3, cy + this.ly * 0.92, n.dr);
      this.gaze.set(cl(wrap(y - cy) - this.ly * 0.92, -0.3, 0.3) + (this.sa?.[0] || 0), cl(up - this.lp * 0.86, -0.22, 0.25) + (this.sa?.[1] || 0));
    }
    link('head', 'neck', n.dp, n.dw, n.dr);
    if (k > 0.001 && this.seeAt) {
      R[neck].slerp(q1, 0.42 * k);
      P[head].subVectors(H[head], H[neck]).applyQuaternion(R[neck]).add(P[neck]);
      R[head].slerp(q1, k);
    }
    // ears, mouth
    const es = n.es + this.ear * (o.flap ?? 0.12),
      tw = this.tw > 0 ? Math.sin(this.tw * 9) * this.tw * 0.35 : 0;
    link('earL', 'head', -n.ep, 0, -es + (this.twS > 0 ? tw : 0));
    link('earR', 'head', -n.ep, 0, es - (this.twS < 0 ? tw : 0));
    if (I.jaw !== undefined) {
      // 0 the mouth is wide open, 1 it is shut and the tongue is inside
      const j = cl(n.jaw, 0, 1.6);
      link('jaw', 'head', j * (o.jaw || 0.4), 0, 0);
      this.fat[I.tongue].setScalar(1 - 0.75 * soft(cl((j - 0.45) / 0.45, 0, 1)));
      link('tongue', 'jaw', n.tongue, 0, 0);
    }
    // tail
    let t = 'hip';
    for (let i = 1; i < 5; i++) {
      link('tail' + i, t, -(i === 1 ? n.tp : n.tc), i === 1 ? n.tw : n.tk, 0);
      t = 'tail' + i;
    }
    // legs
    for (const l of this.legs) this.leg(l);
    // for the drawing code
    const B = this.bone;
    for (let i = 0; i < P.length; i++) {
      const f = this.fat[i];
      B[i].compose(P[i], R[i], f).premultiply(this.M);
      B[i].multiply(m1.makeTranslation(-H[i].x, -H[i].y, -H[i].z));
    }
  }
  // two bones that must reach the paw. the joint in between points backwards
  leg(l) {
    const P = this.p,
      R = this.q,
      H = this.h,
      up = l.front ? this.id.chest : 0,
      S = P[l.a].subVectors(H[l.a], H[up]).multiply(this.fat[up]).applyQuaternion(R[up]).add(P[up]),
      T = P[l.c];
    if (l.free) T.copy(l.own);
    else T.copy(l.at).applyMatrix4(this.Mi);
    if (this.flown > 0.01 && l.reach) {
      T.z += l.reach[0] * this.flown;
      T.y += l.reach[1] * this.flown;
    }
    const L = l.l1 + l.l2;
    v1.subVectors(T, S);
    let d = v1.length(),
      k = 1;
    if (d > L * 1.4) {
      v1.multiplyScalar((L * 1.4) / d);
      T.addVectors(S, v1);
      d = L * 1.4;
    }
    if (d > L * 0.995) k = d / (L * 0.995);
    const a = l.l1 * k,
      b = l.l2 * k;
    d = Math.max(d, Math.abs(a - b) + 1e-4);
    const A = v1.normalize();
    // which way the joint points
    v2.set(l.side * (l.front ? 0.05 : 0.12), -0.12, -1);
    v2.addScaledVector(A, -v2.dot(A));
    if (v2.lengthSq() < 1e-5) v2.set(0, 1, 0).addScaledVector(A, -A.y);
    v2.normalize();
    const x = cl((d * d + a * a - b * b) / (2 * d), -a, a),
      h = Math.sqrt(Math.max(0, a * a - x * x)),
      J = P[l.b].copy(S).addScaledVector(A, x).addScaledVector(v2, h);
    v3.crossVectors(A, v2);
    R[l.a].setFromRotationMatrix(frame(v3, v4.subVectors(J, S).normalize(), m1).multiply(l.r1));
    R[l.b].setFromRotationMatrix(frame(v3, v4.subVectors(T, J).normalize(), m1).multiply(l.r2));
    const n = this.sum,
      toe = l.toe + (l.front ? n.fp : n.bp) + (l.i === 0 ? n.lp : 0) + (l.toeA || 0) * (this.flown || 0);
    turn(R[l.c], toe, 0, 0);
    // on a slope the paw lies on the ground, not in the air
    if (!l.free) R[l.c].premultiply(turn(q0, -this.tilt, 0, -this.lean));
  }
}
const X = V(1, 0, 0),
  Z = V(0, 0, 1),
  v0 = V(),
  v1 = V(),
  v2 = V(),
  v3 = V(),
  v4 = V(),
  v5 = V(),
  q0 = Q(),
  q1 = Q(),
  m1 = new THREE.Matrix4();
// a set of three directions: along the bone, sideways, and the third one
function frame(side, along, m) {
  const x = v5.copy(side).addScaledVector(along, -side.dot(along)).normalize();
  return m.makeBasis(x, along, v0.crossVectors(x, along));
}
export { cl, mix, soft, wrap, ex };
