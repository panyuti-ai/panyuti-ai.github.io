// You: two feet, two eyes, and very little weight.
import * as THREE from 'three';
import { H, PLACE, PODS } from './plan.js';
import { ease } from './cine.js';
import { trail } from './ground.js';
const V = (...q) => new THREE.Vector3(...q),
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  PI = Math.PI,
  G = H.ground,
  D = H.door,
  L = H.lock,
  wrap = a => a - 2 * PI * Math.round(a / (2 * PI));
export const EYE = 1.55,
  R = 0.24,
  FOV = 56;
// what you cannot walk through in the room: x from, to, z from, to
export const ROOM = [
    [-1.86, 1.66, -1.15, -0.36],
    [-2.95, -1.88, 0.34, 2.62],
    [2.22, 2.95, 0.72, 2.0],
    [-2.32, -0.46, 3.84, 4.35],
    [0.08, 1.78, 3.74, 4.35],
    [-0.2, 0.22, 3.68, 4.1],
    [1.86, 2.95, 3.64, 4.35],
  ],
  ROOMC = [[2.1, -0.05, 0.52]],
  // the only furniture you may stand on. how high it is, and from which height on it carries you instead of being in the way
  BED = { at: ROOM[1], top: 0.59, from: 0.25 };
const onBed = (x, z) => x > BED.at[0] && x < BED.at[1] + 0.08 && z > BED.at[2] - 0.08 && z < BED.at[3] + 0.08,
  // how high your eyes may be: the ceiling comes down towards the sides
  ceiling = x => Math.min(3.2, 1.6 + 1.86 * (1 - Math.min(1, (Math.abs(x) + 0.12) / H.hx) ** (2 / 0.6)) ** 0.3);
export class Player {
  constructor(sc, cine, o = {}) {
    this.sc = sc;
    this.cam = sc.cam;
    this.cine = cine;
    this.ter = sc.ter;
    this.pos = V(0, 0, 2.25);
    this.vel = V();
    this.yaw = this.yawT = 0;
    this.pitch = this.pitchT = -0.02;
    this.fov = FOV;
    this.fovT = FOV;
    this.zoom = 1;
    this.g = 1.62;
    this.area = 'room';
    this.mode = 'walk';
    this.keys = {};
    this.joy = [0, 0];
    this.turn = [0, 0];
    this.dip = 0;
    this.dipV = 0;
    this.air = false;
    this.foot = 0;
    this.odo = 0;
    this.top = 0;
    this.calm = !!o.calm;
    this.on = o.on || (() => {});
    this.stuck = 0;
    this.eye = V(0, EYE, 2.25);
    this.solids();
    this.look();
  }
  // ---- what is in the way, outside. top: how high it is, you can land on it
  solids() {
    const t = (x, z) => this.ter.height(x, z),
      s = (this.solid = []),
      box = (x0, x1, z0, z1, top) => s.push({ x0, x1, z0, z1, top }),
      rnd = (x, z, r, top = 9) => {
        const o = { x, z, r, top };
        s.push(o);
        return o;
      },
      P = PLACE,
      HX = H.hx + 0.2,
      HY = 1.86 + 0.2;
    box(-HX, HX, -1.36, 5.05, x => 1.72 + HY * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x / HX)), 2 / 0.6)), 0.3));
    box(HX - 0.1, L.x1 + 0.03, D.z - L.hz - 0.13, D.z + L.hz + 0.13, L.h + 0.17);
    const b = L.x1 + 0.02;
    box(b + 0.1, b + 1.72, D.z + 0.77, D.z + 0.83, 0.95);
    rnd(5.5, -3.3, 0.03, 2.3);
    rnd(5.9, -6.4, 0.03, 2.2);
    rnd(4.15, 5.05, 0.47, 0.85);
    rnd(4.05, 6.02, 0.41, 0.7);
    rnd(5.79, 3.87, 0.1, 2.1);
    const c = this.sc.dy.crates || 0;
    box(6.97, 7.83, 8.88, 9.72, G + c + 0.55);
    box(7.95, 8.65, 9.17, 9.83, G + c + 0.46);
    box(7.28, 7.82, 9.08, 9.62, G + c + 0.97);
    rnd(...P.scope, 0.42, 1.3);
    const [sx, sz] = P.solar;
    box(sx - 0.16, sx + 0.16, sz - 2.75, sz + 2.75, 3.4);
    rnd(...P.dish, 0.8, 1.4);
    rnd(P.dish[0] + 1.25, P.dish[1] + 0.55, 0.16, 1.1);
    rnd(...P.plaque, 0.4, t(...P.plaque) + 0.46);
    rnd(...P.duck, 0.86, t(...P.duck) + 1.25);
    rnd(P.bot[0] + 0.72, P.bot[1] + 0.1, 0.05, 2);
    rnd(P.golf[0] + 0.8, P.golf[1] + 0.36, 0.16, 1);
    {
      const [x, z] = P.helm,
        y = t(x, z);
      rnd(x, z + 0.62, 1.0, y + 0.09);
      rnd(x, z - 0.02, 0.2, y + 1.3);
      rnd(x - 1.95, z + 0.9, 0.05, y + 1.4);
      this.pods = PODS.map(([a, b]) => rnd(a, b, 0.46, -99));
    }
    for (const k of [-1, 1]) rnd(P.drop[0] + Math.cos(-0.35) * 0.62 * k, P.drop[1] + Math.sin(0.35) * 0.62 * k, 0.06, 2.6);
    for (const [x, z] of trail(this.sc.lamps)) rnd(x, z, 0.1, 2.1);
    for (const [x, z, r] of this.sc.boulders) {
      const y = t(x, z);
      rnd(x, z, r * 0.86, y + r * 0.62).rock = 1;
    }
    this.rocket = rnd(...P.rocket, 0.52, 3);
    this.chairSolid = rnd(...P.chair, 0.5, t(...P.chair) + 0.45);
    this.rover = rnd(...P.rover, 1.0, 1.2);
    this.cell = new Map();
    for (const o of s)
      if (o.r && o !== this.rover) {
        const k = `${Math.floor(o.x / 8)},${Math.floor(o.z / 8)}`;
        (this.cell.get(k) || this.cell.set(k, []).get(k)).push(o);
      }
    this.wide = s.filter(o => !o.r);
    this.wide.push(this.rover);
  }
  around(x, z) {
    const o = [...this.wide],
      i = Math.floor(x / 8),
      j = Math.floor(z / 8);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const c = this.cell.get(`${i + a},${j + b}`);
        if (c) o.push(...c);
      }
    return o;
  }
  // the height your boots would rest on. y: where they are now, so that roofs only count from above
  floor(x, z, y = -9) {
    if (this.area !== 'out') return this.area === 'room' && y > BED.from && onBed(x, z) ? BED.top : 0;
    let h = this.ter.height(x, z);
    const b = L.x1 + 0.02;
    if (Math.abs(z - D.z) < 0.86 && x > b - 0.1 && x < b + 1.86) h = Math.max(h, x < b + 1.5 ? 0 : -0.12);
    const p = PLACE.rocket;
    if (Math.hypot(x - p[0], z - p[1]) < 1.55) h = Math.max(h, G + (this.sc.dy.pad || 0) + 0.08);
    for (const o of this.around(x, z))
      if (o.r ? Math.hypot(x - o.x, z - o.z) < o.r : x > o.x0 - 0.05 && x < o.x1 + 0.05 && z > o.z0 - 0.05 && z < o.z1 + 0.05) {
        const t = typeof o.top === 'function' ? o.top(x) : o.top;
        if (y > t - 0.34) h = Math.max(h, t);
      }
    return h;
  }
  push(p) {
    if (this.area === 'room') {
      p.x = cl(p.x, -2.3, 2.34);
      p.z = cl(p.z, -0.9, 4.12);
      for (const box of ROOM) {
        const [a, b, c, d] = box;
        if (box === BED.at && (p.y > BED.from || this.slip)) continue;
        if (p.x > a - R && p.x < b + R && p.z > c - R && p.z < d + R) {
          const q = [p.x - a + R, b + R - p.x, p.z - c + R, d + R - p.z],
            m = q.indexOf(Math.min(...q));
          m === 0 ? (p.x = a - R) : m === 1 ? (p.x = b + R) : m === 2 ? (p.z = c - R) : (p.z = d + R);
        }
      }
      for (const [x, z, r] of ROOMC) this.out(p, x, z, r);
      p.x = cl(p.x, -2.3, 2.34);
      p.z = cl(p.z, -0.12, 4.12);
      return;
    }
    if (this.area !== 'out') return;
    for (const o of this.around(p.x, p.z)) {
      const t = typeof o.top === 'function' ? o.top(p.x) : o.top;
      if (p.y > t - 0.34) continue;
      if (o.r) this.out(p, o.x, o.z, o.r);
      else if (p.x > o.x0 - R && p.x < o.x1 + R && p.z > o.z0 - R && p.z < o.z1 + R) {
        const q = [p.x - o.x0 + R, o.x1 + R - p.x, p.z - o.z0 + R, o.z1 + R - p.z],
          m = q.indexOf(Math.min(...q));
        m === 0 ? (p.x = o.x0 - R) : m === 1 ? (p.x = o.x1 + R) : m === 2 ? (p.z = o.z0 - R) : (p.z = o.z1 + R);
      }
    }
    const r = Math.hypot(p.x, p.z + 60);
    if (r > 330) {
      p.x *= 330 / r;
      p.z = ((p.z + 60) * 330) / r - 60;
      this.on('far');
    }
  }
  out(p, x, z, r) {
    const dx = p.x - x,
      dz = p.z - z,
      d = Math.hypot(dx, dz),
      m = r + R;
    if (d < m && d > 1e-4) {
      p.x = x + (dx / d) * m;
      p.z = z + (dz / d) * m;
    }
  }
  // ---- moving
  get wish() {
    const k = this.keys;
    let f = (k.f ? 1 : 0) - (k.b ? 1 : 0) - this.joy[1],
      s = (k.r ? 1 : 0) - (k.l ? 1 : 0) + this.joy[0];
    const n = Math.hypot(f, s);
    return n > 1 ? [f / n, s / n] : [f, s];
  }
  jump(start) {
    if (this.mode !== 'walk') return;
    if (!start) {
      this.hold = this.early = 0;
      return;
    }
    if (this.air && (this.big || this.airT > 0.7)) {
      this.early = 0.25;
      return;
    }
    this.from = this.air ? this.floor(this.pos.x, this.pos.z, this.pos.y) : this.pos.y;
    this.vel.y = this.area === 'room' ? 1.75 : 2.25;
    this.air = true;
    this.hold = 0.34;
    this.early = this.peak = 0;
    this.big = true;
    this.on('jump');
  }
  go(x, z, then) {
    this.goal = { x, z, then, t: 0, last: 1e9 };
  }
  step(dt) {
    this.look2(dt);
    if (this.mode !== 'walk') {
      this.place(dt);
      return;
    }
    const p = this.pos,
      v = this.vel,
      out = this.area === 'out',
      k = this.keys;
    this.airT = this.air ? (this.airT || 0) + dt : 0;
    if (this.early > 0) this.early -= dt;
    let [f, s] = this.wish;
    this.yawT -= ((k.tr ? 1 : 0) - (k.tl ? 1 : 0)) * 1.9 * dt + this.turn[0] * 2.4 * dt;
    this.pitchT = cl(this.pitchT + ((k.tu ? 1 : 0) - (k.td ? 1 : 0)) * 1.2 * dt - this.turn[1] * 1.8 * dt, -1.45, 1.5);
    const run = k.run ? 1.75 : 1,
      top = (out ? 2.5 : 1.75) * run,
      sy = Math.sin(this.yaw),
      cy = Math.cos(this.yaw);
    let wx = -sy * f + cy * s,
      wz = -cy * f - sy * s,
      amt = Math.min(1, Math.hypot(f, s));
    if (this.goal) {
      const g = this.goal;
      if (amt > 0.1) {
        this.goal = null;
      } else {
        const dx = g.x - p.x,
          dz = g.z - p.z,
          d = Math.hypot(dx, dz);
        g.t += dt;
        if (d < 0.16 || g.t > 14 || (g.stuck = d > g.last - 0.1 * dt ? (g.stuck || 0) + dt : 0) > 0.7) {
          this.goal = null;
          g.then?.();
        } else {
          g.last = d;
          amt = Math.min(1, d / 0.5 + 0.25);
          wx = (dx / d) * amt;
          wz = (dz / d) * amt;
          const a = Math.atan2(-dx, -dz);
          if (d > 0.8 && !this.held) this.yawT += wrap(a - this.yawT) * Math.min(1, dt * 1.6);
        }
      }
    }
    const acc = this.air ? (out ? 0.9 : 2.2) : out ? 5.2 : 11,
      tx = wx * top,
      tz = wz * top,
      ax = tx - v.x,
      az = tz - v.z,
      al = Math.hypot(ax, az),
      m = Math.min(al, acc * dt);
    if (al > 1e-5 && (!this.air || amt > 0.05)) {
      v.x += (ax / al) * m;
      v.z += (az / al) * m;
    }
    if (this.air) {
      if (this.hold > 0 && this.big) {
        const q = Math.min(dt, this.hold);
        this.hold -= q;
        v.y += (this.area === 'room' ? 1.6 : 3.4) * q;
      }
      v.y -= this.g * dt;
      p.y += v.y * dt;
      if (this.big) this.peak = Math.max(this.peak, p.y - this.from);
    }
    p.x += v.x * dt;
    p.z += v.z * dt;
    if (this.slip) this.down(p, v, dt);
    const bx = p.x,
      bz = p.z;
    this.push(p);
    if (Math.hypot(p.x - bx, p.z - bz) > 0.001) {
      const q = 1 - Math.min(1, Math.hypot(p.x - bx, p.z - bz) / (Math.hypot(v.x, v.z) * dt + 1e-5));
      v.x *= 0.5 + 0.5 * q;
      v.z *= 0.5 + 0.5 * q;
    }
    if (this.area === 'room' && p.y + EYE > ceiling(p.x)) {
      p.y = ceiling(p.x) - EYE;
      v.y = Math.min(0, v.y);
    }
    const h = this.floor(p.x, p.z, p.y),
      sp = Math.hypot(v.x, v.z);
    this.odo += sp * dt;
    if (this.air) {
      if (p.y <= h && v.y <= 0) {
        const hit = -v.y,
          soft = this.area === 'room' && h > 0;
        p.y = h;
        this.air = this.slip = false;
        this.dipV -= Math.min(1.5, hit * 0.55);
        if (this.big) this.on('land', { hit, h: this.peak, soft });
        this.stepped(hit);
        v.y = 0;
        if (this.early > 0) this.jump(true);
        else if (soft && this.big && hit > 1 && !this.calm) {
          // the mattress gives some of it back
          v.y = hit * 0.45;
          this.air = true;
          this.airT = 0;
        }
        if (!(this.hold > 0)) this.big = false;
      }
    } else {
      const fall = p.y - h;
      if (fall > 0.05 + sp * dt * 1.2) {
        this.air = true;
        this.slip = this.area === 'room';
        this.big = false;
        this.hold = 0;
        v.y = 0;
      } else {
        if (fall < -0.04) this.dip = Math.max(-0.28, this.dip + fall);
        p.y = h;
      }
      if (!this.air && sp > 0.5) {
        this.stride = (this.stride || 0) + sp * dt;
        const len = out ? 0.78 + sp * 0.16 : 0.68;
        if (this.stride > len) {
          this.stride = 0;
          if (out && !this.calm && sp > 1.1) {
            this.air = true;
            this.big = false;
            this.hold = 0;
            v.y = 0.2 + sp * 0.085;
          }
          this.stepped(0.3);
        }
      }
    }
    this.place(dt);
  }
  // over the edge of the bed: while you fall, you slide away from its side, and never back into it
  down(p, v, dt) {
    const [, b, c, d] = BED.at,
      way = [
        [b + R - p.x, 1, 0],
        [p.z - c + R, 0, -1],
        [d + R - p.z, 0, 1],
      ].sort((q, r) => q[0] - r[0])[0],
      [far, x, z] = way;
    if (far <= 0) return;
    const out = v.x * x + v.z * z,
      more = Math.min(far, Math.max(0, 0.7 - out) * dt);
    p.x += x * more;
    p.z += z * more;
  }
  stepped(hit) {
    this.foot ^= 1;
    const s = this.foot ? 1 : -1,
      a = this.yaw,
      sp = Math.hypot(this.vel.x, this.vel.z),
      d = sp > 0.3 ? Math.atan2(-this.vel.x, -this.vel.z) : a;
    this.on('step', {
      x: this.pos.x + Math.cos(a) * s * 0.11,
      z: this.pos.z - Math.sin(a) * s * 0.11,
      y: this.pos.y,
      a: d,
      foot: this.foot,
      hit,
    });
  }
  // ---- eyes
  // a finger pulls the picture, and the picture follows it. a mouse is your head: you look where it goes, and at once
  drag(dx, dy, mouse) {
    if (this.grip) return this.grip(dx, dy);
    const k = 0.0031 * (this.fov / FOV) * (900 / Math.max(500, innerHeight)) ** 0.4 * (mouse ? -1 : 1);
    this.quick = mouse ? 0.25 : 0;
    this.looked = 0;
    this.yawT += dx * k;
    this.pitchT = cl(this.pitchT + dy * k, -1.45, 1.52);
    if (this.range) {
      const [y, p, a, b] = this.range;
      this.yawT = y + cl(wrap(this.yawT - y), -a, a);
      this.pitchT = cl(this.pitchT, p - b, p + b);
    }
  }
  look2(dt) {
    const k = this.calm && !this.held ? 1 : 1 - Math.exp(-dt * (this.quick > 0 ? 34 : 17));
    this.quick -= dt;
    this.looked += dt;
    this.yaw += (this.yawT - this.yaw) * k;
    this.pitch += (this.pitchT - this.pitch) * k;
    this.fov += (this.fovT * this.zoom - this.fov) * (1 - Math.exp(-dt * 9));
  }
  place(dt) {
    this.dipV += (-this.dip * 95 - this.dipV * 13) * dt;
    this.dip += this.dipV * dt;
    if (this.mode === 'walk') this.eye.set(this.pos.x, this.pos.y + EYE + (this.calm ? 0 : cl(this.dip, -0.28, 0.1)), this.pos.z);
    this.look();
  }
  look() {
    const c = this.cam;
    c.position.copy(this.eye);
    c.rotation.set(this.pitch, this.yaw, this.roll || 0, 'YXZ');
    if (Math.abs(c.fov - this.fov) > 0.01) {
      c.fov = this.fov;
      c.updateProjectionMatrix();
    }
    c.updateMatrixWorld();
  }
  // turn to a place, now or softly
  face(at, now) {
    const [y, p] = this.angles(at);
    this.yawT = this.yaw + wrap(y - this.yaw);
    this.pitchT = p;
    if (now) {
      this.yaw = this.yawT;
      this.pitch = p;
    }
  }
  angles(at, from = this.eye) {
    const dx = at[0] - from.x,
      dy = at[1] - from.y,
      dz = at[2] - from.z;
    return [Math.atan2(-dx, -dz), cl(Math.atan2(dy, Math.hypot(dx, dz)), -1.5, 1.5)];
  }
  // move the eyes to a new place, looking at a point
  fly(p, at, s = 1.4, o = {}) {
    const a = this.eye.clone(),
      b = V(...p),
      y0 = this.yaw,
      p0 = this.pitch,
      f0 = this.fov,
      f1 = o.fov || FOV;
    const [y, q] = o.dir || this.angles(at, b),
      y1 = y0 + wrap(y - y0) + (o.turns || 0) * 2 * PI,
      up = o.up || 0;
    if (this.calm) s = Math.min(s, 0.01);
    this.cine.stop('zoom');
    this.zoom = 1;
    return this.cine.tween(
      s,
      k => {
        this.eye.lerpVectors(a, b, k);
        this.eye.y += Math.sin(k * PI) * up;
        this.yaw = this.yawT = y0 + (y1 - y0) * k;
        this.pitch = this.pitchT = p0 + (q - p0) * k;
        this.fov = f0 + (f1 - f0) * k;
        this.fovT = f1;
      },
      o.ease || ease.glide,
      'fly',
    );
  }
  // stand here now
  stand(x, z, area = this.area) {
    this.area = area;
    this.mode = 'walk';
    this.range = null;
    this.vel.set(0, 0, 0);
    this.air = this.slip = false;
    this.goal = null;
    this.pos.set(x, 0, z);
    this.push(this.pos);
    this.pos.y = this.floor(this.pos.x, this.pos.z, area === 'out' ? this.eye.y - EYE + 0.4 : 0);
    this.eye.set(this.pos.x, this.pos.y + EYE, this.pos.z);
    this.fovT = FOV;
    this.zoom = 1;
    this.dip = this.dipV = 0;
  }
}
// ---- fingers, mouse, keys, gamepad. a finger may also start on a label (o.over): the labels float on the picture, so pulling and two fingers go on as usual, only a short tap is left to the label
const LETTERS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
export function controls(el, P, o) {
  const pts = new Map(),
    K = {
      KeyW: 'f',
      ArrowUp: 'f',
      KeyS: 'b',
      ArrowDown: 'b',
      KeyA: 'l',
      KeyD: 'r',
      ArrowLeft: 'tl',
      ArrowRight: 'tr',
      KeyQ: 'tl',
      ShiftLeft: 'run',
      ShiftRight: 'run',
      PageUp: 'tu',
      PageDown: 'td',
    };
  // the letters for walking. who uses the arrow keys does not have a hand on the mouse
  const walk = () => {
      P.keys.walk = LETTERS.some(k => held.has(k));
    },
    held = new Set();
  const grab = id => {
    try {
      el.setPointerCapture(id);
    } catch {
      /* the finger is already gone */
    }
  };
  let pulled = false;
  const kept = e => o.mouse.on && e.pointerType === 'mouse';
  const down = label => e => {
    if (e.button) return;
    if (kept(e)) return o.mouse.down();
    pulled = false;
    if (!label) grab(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), far: 0, label });
    P.held = true;
    if (!label) o.down?.(e);
    if (pts.size === 2) {
      for (const [id, q] of pts)
        if (q.label) {
          q.far = 9;
          pulled = true;
          grab(id);
        }
      const [a, b] = [...pts.values()];
      P.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: P.zoom };
    }
  };
  const move = e => {
    if (o.mouse.move(e)) return;
    const q = pts.get(e.pointerId);
    o.move?.(e);
    if (!q) return;
    const dx = e.clientX - q.x,
      dy = e.clientY - q.y;
    q.x = e.clientX;
    q.y = e.clientY;
    q.far = Math.max(q.far, Math.hypot(q.x - q.x0, q.y - q.y0));
    if (q.label && q.far > 6) {
      if (!pulled) {
        if (pts.size === 1) o.start?.({ clientX: q.x0, clientY: q.y0 });
        const b = document.activeElement;
        if (o.over.contains(b)) b.blur();
      }
      pulled = true;
      grab(e.pointerId);
    }
    if (pts.size === 2 && P.pinch) {
      const [a, b] = [...pts.values()];
      P.zoom = cl((P.pinch.z * P.pinch.d) / Math.hypot(a.x - b.x, a.y - b.y), P.near || 0.4, 1.15);
    } else if (q.far > (q.label ? 6 : 4) && !P.cine.busy) P.drag(dx, dy, e.pointerType === 'mouse');
  };
  const up = e => {
    const q = pts.get(e.pointerId);
    pts.delete(e.pointerId);
    P.held = pts.size > 0;
    if (kept(e)) return void (!e.button && o.mouse.up() && o.use(true));
    if (!q) return;
    P.pinch = null;
    if (!q.label) o.up?.(e);
    if (!q.label && e.type === 'pointerup' && q.far < 7 && performance.now() - q.t < 600) o.tap(e);
  };
  for (const [on, d] of [
    [el, down(false)],
    [o.over, down(true)],
  ]) {
    on.addEventListener('pointerdown', d);
    on.addEventListener('pointermove', move);
    on.addEventListener('pointerup', up);
    on.addEventListener('pointercancel', up);
  }
  o.over.addEventListener(
    'click',
    e => {
      if (e.detail && pulled) e.stopImmediatePropagation();
    },
    true,
  );
  // after a click with a mouse or a finger the keys belong to the world again. without this, space would press the same button once more. who came with the tab key keeps the focus
  document.addEventListener('click', e => {
    const b = e.detail && e.target.closest?.('button,a');
    if (b && b === document.activeElement && !b.closest('dialog,#plain,#load')) b.blur();
  });
  for (const on of [el, o.over])
    on.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        P.zoom = cl(P.zoom * Math.exp(Math.sign(e.deltaY) * Math.min(60, Math.abs(e.deltaY)) * 0.0016), P.near || 0.4, 1.15);
      },
      { passive: false },
    );
  // a switch or a slider is no place to write something
  const typing = e => e.target.closest?.('input:not([type=checkbox],[type=range]),textarea,select,[contenteditable]'),
    inUi = e => e.target.closest?.('button,a,dialog,summary');
  addEventListener('keydown', e => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey || o.off?.()) return;
    const k = K[e.code];
    if (k && !(inUi(e) && /Arrow|Page/.test(e.code) && e.target.closest('dialog'))) {
      P.keys[k] = true;
      held.add(e.code);
      walk();
      if (LETTERS.includes(e.code)) o.mouse.key(e.repeat);
      if (/Arrow|Page/.test(e.code)) e.preventDefault();
      o.moved?.();
    }
    if (e.code === 'Space' && !inUi(e)) {
      e.preventDefault();
      if (!e.repeat) o.space(true);
    }
    if (!e.repeat) o.key?.(e);
  });
  addEventListener('keyup', e => {
    const k = K[e.code];
    if (k) {
      P.keys[k] = false;
      held.delete(e.code);
      walk();
    }
    if (e.code === 'Space') o.space(false);
  });
  const clear = () => {
    P.keys = {};
    held.clear();
    pts.clear();
    P.held = false;
  };
  addEventListener('blur', clear);
  document.addEventListener('visibilitychange', () => document.hidden && clear());
  let was = [];
  return () => {
    const g = navigator.getGamepads?.()[0];
    if (!g) return;
    const d = v => (Math.abs(v) < 0.16 ? 0 : v);
    P.joy = [d(g.axes[0] || 0), d(g.axes[1] || 0)];
    P.turn = [d(g.axes[2] || 0), d(g.axes[3] || 0)];
    const b = g.buttons.map(x => x.pressed);
    if (b[0] !== !!was[0]) o.space(b[0]);
    if (b[2] && !was[2]) o.use?.();
    if (b[1] && !was[1]) o.back?.();
    was = b;
  };
}
