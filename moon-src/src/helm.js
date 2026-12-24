// The wheel outside. You say how many small houses you want, and a loop keeps it true. That is all Kubernetes does, only with programs.
// The same houses are behind the wheel, the terminal in the laptop and the very small data centre in the room.
import * as THREE from 'three';
import { PLACE, PODS } from './plan.js';
import { pod, pad, helm, SPOKES, TILT, HUB, PODH, INSIDE } from './pods.js';
import { Small } from './stage.js';
import { store } from './ui.js';
import { ease } from './cine.js';
import { EYE } from './player.js';
const V = (...q) => new THREE.Vector3(...q),
  PI = Math.PI,
  R = Math.random,
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  wrap = a => a - 2 * PI * Math.round(a / (2 * PI)),
  NOTCH = (2 * PI) / SPOKES,
  N = PODS.length,
  STEP = 0.024;
const ORDER = [3, 2, 4, 1, 5, 0, 6],
  DOWN = 2.3,
  UP = 2.8,
  LIFT = 3.6,
  ABC = 'bcdfghjklmnpqrstvwxz2456789',
  some = n => Array.from({ length: n }, () => ABC[(R() * ABC.length) | 0]).join('');
// a version is a colour. as linear light: the belt, and the sparks when one pops
export const COLOURS = [
  ['orange', [0.78, 0.17, 0.035]],
  ['blue', [0.035, 0.2, 0.62]],
  ['yellow', [0.86, 0.48, 0.035]],
  ['green', [0.05, 0.32, 0.12]],
  ['red', [0.62, 0.035, 0.05]],
];
const parse = r => {
  const w = [],
    o = {};
  for (let i = 0; i < r.length; i++) {
    const s = r[i].toLowerCase();
    if (s[0] !== '-') {
      w.push(s);
      continue;
    }
    const [k, v] = s.replace(/^-+/, '').split('=');
    o[k] = v ?? (/^(n|namespace|o|output|replicas|l|c)$/.test(k) ? (r[++i] || '').toLowerCase() : true);
  }
  return { w, o };
};
export class Helm {
  constructor(o) {
    this.o = o;
    this.a = o.a;
    const sc = (this.sc = o.sc),
      S = sc.S,
      L = o.a.assets.lights,
      k = store.get('helm', {}),
      [x, z] = PLACE.helm,
      y = o.h(x, z);
    this.at = V(x, y, z);
    this.want = Number.isInteger(k.want) ? cl(k.want, 0, N) : 3;
    this.rev = cl(k.rev | 0, 0, COLOURS.length - 1);
    this.hash = some(8);
    this.wheel = new Small(helm(), L.helm, S, { name: 'helm', out: 1 });
    this.wheel.group.position.copy(this.at);
    sc.scene.add(this.wheel.group);
    this.th = this.want * NOTCH;
    this.v = 0;
    this.wait = 0;
    this.axis = V(0, Math.sin(TILT), Math.cos(TILT));
    this.hub = V(...HUB).add(this.at);
    const w = (this.pods = new Small(pod(), L.pod, S, { name: 'pod', out: 1, count: N }));
    sc.scene.add(w.group);
    this.mesh = Object.fromEntries(w.group.children.map(c => [c.name, c]));
    const tone = [...INSIDE, 'tip', 'band', 'glass'];
    for (const n of tone) for (let i = 0; i < N; i++) this.mesh[n].setColorAt(i, new THREE.Color(0, 0, 0));
    this.tone = tone.map(n => this.mesh[n]);
    const f = (this.pads = new Small(pad(), L.pad, S, { name: 'pad', out: 1, count: N })),
      at0 = new THREE.Matrix4();
    sc.scene.add(f.group);
    for (const c of f.group.children) {
      PODS.forEach(([x, z, ry], i) => c.setMatrixAt(i, at0.makeRotationY(ry).setPosition(x, o.h(x, z), z)));
      c.instanceMatrix.needsUpdate = true;
    }
    this.line = f.group.children.find(c => c.name === 'line');
    for (let i = 0; i < N; i++) this.line.setColorAt(i, new THREE.Color(0, 0, 0));
    // every place knows what stands there. st: '' nobody, down, start, ok, up
    this.slot = PODS.map(([x, z, ry], i) => {
      const p = { x, z },
        q = o.a.P.pods[i],
        s = {
          i,
          x,
          z,
          ry,
          y: o.h(x, z) + STEP,
          dx: 0,
          dz: 0,
          dy: 0,
          st: '',
          t: 0,
          h: 0,
          s: 0,
          fire: 0,
          lit: 0,
          b: 0,
          bv: 0,
          flash: 0,
          ask: 2 + R() * 6,
          q: -1,
          name: '',
          rev: 0,
          solid: q,
          lamp: { p: V(x, 0, z), c: V(1, 0.72, 0.4), k: 0 },
          eye: o.glows.add(V(0, -90, 0), [0.5, 0.95, 1.9], 0.1, 0.0045),
          p,
        };
      s.eye.on = 0;
      o.extra.push(s.lamp);
      q.hit = () => this.pop(s, 'rover');
      return s;
    });
    for (let i = 0; i < this.want; i++) {
      const s = this.slot[ORDER[i]];
      this.born(s);
      s.st = 'ok';
      s.s = s.lit = 1;
      this.stand(s, true);
    }
    this.lost = 0;
    this.rock = 24 + R() * 12;
    this.turn();
    this.paint(0);
    // in this mode the houses can be clicked. from a few steps away, too
    this.spots = this.slot
      .map(s => ({
        id: 'pod' + s.i,
        in: 'helm',
        area: 'out',
        r: 0.46,
        near: 9,
        far: 9,
        dot: true,
        mute: true,
        label: () => `Pop it<b>${s.name.slice(-5)} is ${s.st === 'ok' ? 'well' : 'waking up'}</b>`,
        act: () => this.pop(s, 'hand'),
        pos: () => (s.st === 'ok' || s.st === 'start' ? [s.x + s.dx, s.y + s.dy + 1.12, s.z + s.dz] : null),
      }))
      .concat(this.doors());
  }
  // only in the small film: the two real addresses
  doors() {
    const s = this.slot[3];
    return (this.door ||= [
      {
        id: 'olddoor',
        in: 'cine',
        off: true,
        area: 'out',
        r: 0,
        near: 30,
        far: 0,
        star: 0.5,
        label: '127.0.0.1:10248<b>the old address</b>',
        act() {},
        pos: () => [s.x, s.y + 0.5, s.z],
      },
      {
        id: 'newdoor',
        in: 'cine',
        off: true,
        area: 'out',
        r: 0,
        near: 30,
        far: 0,
        star: 0.4,
        label: '127.0.0.2:10300<b>the new one, from the patch</b>',
        act() {},
        pos: () => [s.x + s.dx, s.y + 1.34, s.z + s.dz],
      },
    ]);
  }
  get ok() {
    return this.slot.filter(s => s.st === 'ok').length;
  }
  get here() {
    return this.slot.filter(s => s.st && s.st !== 'up');
  }
  get busy() {
    return this.slot.some(s => s.st && s.st !== 'ok') || Math.abs(this.v) > 0.01;
  }
  loud() {
    const P = this.a.P;
    return P.area === 'out' && Math.hypot(P.eye.x - this.at.x, P.eye.z - this.at.z) < 34;
  }
  fx(n, p) {
    if (this.loud()) this.a.snd.fx(n, p);
  }
  save() {
    store.set('helm', { want: this.want, rev: this.rev });
  }
  born(s) {
    s.name = `home-${this.hash}-${some(5)}`;
    s.rev = this.rev;
    s.t = s.h = s.b = s.bv = s.dx = s.dz = s.dy = s.flash = 0;
    s.q = -1;
    s.ask = 1.5 + R() * 5;
  }
  stand(s, on) {
    s.solid.top = on ? s.y + PODH : -99;
    this.sc.shadowDirty = true;
  }
  // ---- what you can ask for
  set(n, quiet) {
    n = cl(n | 0, 0, N);
    if (n === this.want) return false;
    this.want = n;
    this.save();
    if (!quiet) this.fx('notch');
    this.lost = 0;
    this.said = 0;
    return true;
  }
  more(d) {
    if (!this.set(this.want + d)) {
      this.v += d * 2.2;
      this.fx('switch');
      if (this.a.m === 'helm')
        this.a.ui.say(d > 0 ? 'Seven is all there is room for.' : 'Less than nothing is not possible. I looked it up.', 4);
    }
  }
  colour(i = (this.rev + 1) % COLOURS.length) {
    if (i === this.rev && this.slot.every(s => !s.st || s.rev === i)) return false;
    this.rev = i;
    this.hash = some(8);
    this.save();
    this.roll = 1;
    return true;
  }
  restart() {
    this.hash = some(8);
    this.roll = 1;
  }
  pop(s, how) {
    if (!s || !s.st || s.st === 'up') return false;
    const calm = this.a.P.calm,
      F = this.o.sparks,
      x = s.x + s.dx,
      y = s.y + s.dy + s.h + 0.52,
      z = s.z + s.dz,
      c = COLOURS[s.rev][1],
      t = this.sc.S.time.value;
    s.st = '';
    s.s = s.fire = 0;
    s.flash = 1;
    this.stand(s, false);
    this.wait = Math.max(this.wait, how === 'all' ? 1.5 : 1.0);
    this.lost++;
    if (how !== 'rock') this.mine = 1;
    this.fx('pop');
    if (!calm) {
      F.u.G.value = this.a.P.g;
      for (let i = 0; i < 64; i++) {
        const u = 1 - (2 * (i + 0.5)) / 64,
          q = Math.sqrt(1 - u * u),
          a = i * 2.39996,
          v = 1.5 + R() * 1.6,
          m = i % 3 ? 5.5 : 0,
          w = i % 3 ? 0 : 2.6;
        F.spark(
          [x + Math.cos(a) * q * 0.25, y + u * 0.2, z + Math.sin(a) * q * 0.25],
          [Math.cos(a) * q * v, u * v + 0.9, Math.sin(a) * q * v],
          [c[0] * m + w, c[1] * m + w * 0.82, c[2] * m + w * 0.55],
          t + R() * 0.03,
          0.9 + R() * 0.8,
        );
      }
      for (const k of ['o', 'v', 'c', 't']) F.g.attributes[k].needsUpdate = true;
      F.mesh.visible = true;
    }
    this.o.dust.puff(x, z, { n: calm ? 8 : 46, v: 1.5, up: 1.1, r: 0.35, size: 0.018 });
    this.o.why.do('hop', 1);
    if (this.a.m === 'helm' && how !== 'rock') this.a.ui.say(how === 'all' ? 'All of them. That was not nice.' : 'Pop. Now watch.', 5);
    else if (how === 'rover') this.a.ui.say('Oops. Do not worry, somebody is counting.', 5);
    return true;
  }
  any() {
    const l = this.slot.filter(s => s.st === 'ok');
    return (
      this.pop(l[(R() * l.length) | 0], 'hand') ||
      (this.a.ui.say(this.want ? 'Give them a second to land.' : 'There is nothing to pop. Turn the wheel first.', 4), false)
    );
  }
  chaos() {
    const l = this.here;
    if (!l.length) return this.a.ui.say('No houses, no chaos.', 4);
    this.a.secret('chaos');
    l.forEach((s, i) => this.a.cine.wait(i * 0.13).then(() => this.pop(s, 'all')));
    this.a.ui.say('Chaos. For about ten seconds.', 5);
  }
  // where Kubernetes comes from: inside Google there was a system called Borg
  borg() {
    const a = this.a;
    a.secret('borg');
    this.set(N, true);
    this.colour(3);
    a.ui.say('Resistance is futile. Kubernetes learned a lot from a system called Borg.', 7);
  }
  // ---- the loop: look at what is there, compare it with what was asked for, do one small thing, start again
  loop() {
    this.pending = 0;
    const W = this.want,
      l = this.here,
      h = this.hash,
      old = l.filter(s => !s.name.includes(h)),
      neu = l.length - old.length,
      ok = l.filter(s => s.st === 'ok').length,
      last = q => q.sort((a, b) => ORDER.indexOf(b.i) - ORDER.indexOf(a.i))[0],
      bad = q => q.filter(s => s.st !== 'ok');
    if (!old.length) {
      if (this.roll) {
        this.roll = 0;
        this.rolled = l.length > 0;
      }
      if (l.length < W) return this.create();
      if (l.length > W) return this.remove(last(bad(l)) || last([...l]));
      return;
    }
    // a new colour: first one more, then one less. so most of them are always at home
    if (l.length > Math.max(W, 1) + 1 || !W) return this.remove(last(bad(old)) || last(old));
    if (neu < W && l.length < Math.min(N, W + 1)) return this.create();
    if (bad(old).length) return this.remove(last(bad(old)));
    if (ok > W - (W > 3 ? 1 : 0)) return this.remove(last(old));
  }
  create() {
    const e = this.a.P,
      r = this.o.rover,
      near = (s, p, d) => p && Math.hypot(p.x - s.x, p.z - s.z) < d,
      free = ORDER.map(i => this.slot[i]).filter(s => !s.st),
      s = free.find(s => !(e.area === 'out' && near(s, e.eye, 1.25)) && !near(s, r, 2.1));
    this.wait = 0.42;
    if (!s) {
      if (!this.said && this.loud() && free.length) {
        this.said = 1;
        this.a.ui.say('One house is still waiting up there. Somebody is standing on its place.', 7);
      }
      this.pending = 1;
      return;
    }
    this.pending = 0;
    this.said = 0;
    this.born(s);
    s.st = 'down';
    s.s = this.a.P.calm ? 0 : 1;
    s.lit = 0;
    s.h = this.a.P.calm ? 0 : LIFT * DOWN * DOWN;
    if (!this.a.P.calm) this.fx('jet');
  }
  remove(s) {
    if (!s) return;
    s.st = 'up';
    s.t = 0;
    s.h0 = s.h;
    this.stand(s, false);
    this.wait = 0.3;
    if (!this.a.P.calm) this.fx('jet');
  }
  live(s, dt, t) {
    s.flash = Math.max(0, s.flash - dt * 2.6);
    if (!s.st) return;
    const calm = this.a.P.calm,
      D = this.o.dust;
    s.t += dt;
    s.fire = 0;
    if (s.st === 'down') {
      const T = calm ? 0.8 : DOWN,
        k = Math.min(1, s.t / T);
      s.h = calm ? 0 : LIFT * ((1 - k) * T) ** 2;
      s.s = calm ? ease.soft(k) : 1;
      s.fire = calm ? 0 : cl(s.h * 6 + 0.3, 0, 1);
      if (k === 1) {
        s.st = 'start';
        s.t = 0;
        s.wake = 1.1 + R() * 0.5;
        s.h = s.fire = 0;
        s.bv = -0.95;
        this.stand(s, true);
        this.fx('thud');
        if (!calm) D.puff(s.x, s.z, { n: 26, v: 1.3, up: 0.6, r: 0.4, size: 0.016 });
      }
    } else if (s.st === 'start') {
      s.lit = Math.sin(s.t * 23 + s.i) + Math.sin(s.t * 37) > 0.25 ? 0.75 : 0.1;
      if (s.t > s.wake) {
        s.st = 'ok';
        s.t = 0;
        s.ask = 0.05;
        this.fx('star', { n: 72 + [0, 2, 4, 7, 9, 12, 14][s.i] });
        if (this.lost > 0 && this.here.length >= this.want) this.cameBack();
      }
    } else if (s.st === 'ok') s.lit += (1 - s.lit) * Math.min(1, dt * 6);
    else if (s.st === 'up') {
      const T = calm ? 0.6 : UP;
      s.h = calm ? 0 : s.h0 + LIFT * s.t * s.t;
      s.s = calm ? 1 - ease.soft(Math.min(1, s.t / T)) : 1;
      s.fire = calm ? 0 : Math.min(1, s.t * 6);
      s.lit *= Math.exp(-dt * 1.2);
      if (s.t >= T) {
        s.st = '';
        s.s = s.fire = 0;
      }
    }
    s.bv += (-s.b * 170 - s.bv * 12) * dt;
    s.b += s.bv * dt;
    if (s.fire > 0.3 && s.h < 2.6) {
      this.dn = (this.dn || 0) + dt * 110 * (1 - s.h / 2.6);
      const l = D.light(s.x, s.z);
      while (this.dn > 1) {
        this.dn--;
        const a = R() * 6.283,
          v = 1.2 + R() * 2.4,
          c = Math.cos(a),
          n = Math.sin(a),
          g = R() * R();
        D.add(
          s.x + c * 0.3,
          s.y + 0.03,
          s.z + n * 0.3,
          c * v,
          0.15 + R() * 0.8,
          n * v,
          0.01 + R() * R() * 0.03,
          6,
          [l[0] + g * 0.9, l[1] + g * 0.42, l[2] + g * 0.15],
          s.y - 0.3,
        );
      }
    }
    // "are you well?" goes over, "ok" comes back
    if (s.q >= 0) {
      const was = s.q;
      s.q += dt / 0.62;
      if (was < 1 && s.q >= 1) s.hey = 1;
      if (s.q >= 2) {
        s.q = -1;
        s.ask = 5 + R() * 7;
      }
    } else if ((s.ask -= dt) < 0 && !this.show) s.q = 0;
    s.hey = Math.max(0, (s.hey || 0) - dt * 1.7);
  }
  cameBack() {
    const n = this.lost;
    this.lost = 0;
    if (!this.mine) return;
    this.mine = 0;
    this.a.done('helm', n > 1 ? `${n} popped, ${n} came back` : 'It came back by itself');
    if (!this.loud()) return;
    this.wasBack = (this.wasBack || 0) + 1;
    this.o.why.say(this.wasBack === 1 ? 'It came back! Who told it to?' : 'And here it is again.', 7);
    if (this.a.m === 'helm')
      this.a.cine.wait(2.6).then(() => {
        if (this.a.m === 'helm') this.a.ui.say(`Nobody told it. You said ${this.want}, so somebody keeps counting.`, 7);
      });
  }
  // ---- pictures
  turn() {
    const g = this.wheel.parts.wheel,
      T = new THREE.Matrix4(),
      [x, y, z] = HUB;
    g.matrix
      .makeTranslation(x, y, z)
      .multiply(T.makeRotationAxis(this.axis, -this.th))
      .multiply(T.makeTranslation(-x, -y, -z));
    g.matrixWorldNeedsUpdate = true;
  }
  flame(s) {
    if (!s.f) {
      const F = this.o.fire,
        mk = hot => {
          const m = new THREE.Mesh(F.geometry, F.material.clone());
          m.material.uniforms = { k: { value: 0 }, time: this.sc.S.time, hot: { value: hot } };
          m.renderOrder = 6 + hot;
          m.frustumCulled = false;
          return m;
        };
      s.f = mk(0);
      s.f2 = mk(1);
      s.f2.scale.set(0.42, 0.5, 0.42);
      s.f.add(s.f2);
      this.sc.scene.add(s.f);
    }
    const m = s.f,
      on = s.fire > 0.02;
    m.visible = on;
    if (!on) return;
    m.position.set(s.x + s.dx, s.y + s.dy + s.h + 0.1, s.z + s.dz);
    m.scale.set(0.13 + 0.05 * s.fire, 0.28 + 0.75 * s.fire, 0.13 + 0.05 * s.fire);
    m.material.uniforms.k.value = s.f2.material.uniforms.k.value = s.fire * 1.1;
  }
  paint(t) {
    const M = (this.M ||= new THREE.Matrix4()),
      q = (this.Q ||= new THREE.Quaternion()),
      E = (this.E ||= new THREE.Euler()),
      p = (this.p1 ||= V()),
      z = (this.p2 ||= V()),
      A = this.mesh;
    let any = false;
    for (const s of this.slot) {
      const sig = s.st ? s.h + s.s * 3 + s.b + s.dx * 7 + s.dz * 11 + s.dy * 13 : -1;
      if (sig !== s.sig) {
        s.sig = sig;
        any = true;
        const f = Math.min(1, s.h);
        M.compose(
          p.set(s.x + s.dx, s.y + s.dy + s.h + s.b, s.z + s.dz),
          q.setFromEuler(
            E.set(Math.sin(t * 2.7 + s.i) * 0.05 * f, s.ry + f * Math.sin(t * 0.9 + s.i) * 0.12, Math.cos(t * 2.2 + s.i) * 0.05 * f),
          ),
          z.setScalar(s.st ? Math.max(s.s, 1e-4) : 0),
        );
        for (const k in A) A[k].setMatrixAt(s.i, M);
      }
      const c = COLOURS[s.rev][1],
        l = s.lit,
        b = s.st === 'start' ? (Math.sin(t * 14) > 0 ? 1 : 0.1) : s.st === 'ok' ? 0.35 + 0.65 * (s.hey || 0) : 0.5;
      for (const k of INSIDE) A[k].instanceColor.setXYZ(s.i, l, l, l);
      A.case.instanceColor.setXYZ(s.i, c[0] * l, c[1] * l, c[2] * l);
      A.glass.instanceColor.setXYZ(s.i, 1, 1, 1);
      A.band.instanceColor.setXYZ(s.i, ...c);
      s.st === 'ok'
        ? A.tip.instanceColor.setXYZ(s.i, 0.16 * b, 1.0 * b, 0.34 * b)
        : A.tip.instanceColor.setXYZ(s.i, 1.0 * b, 0.5 * b, 0.06 * b);
      const L = s.lamp,
        x = s.x + s.dx,
        Z = s.z + s.dz,
        y = s.y + s.dy;
      if (s.flash > 0) {
        L.p.set(x, y + 0.7, Z);
        L.c.set(1, 0.62, 0.3);
        L.k = 5 * s.flash;
      } else if (s.fire > 0) {
        L.p.set(x, Math.max(y + 0.22, y + s.h - 0.15), Z);
        L.c.set(1, 0.58, 0.26);
        L.k = 2.4 * s.fire * (0.85 + 0.15 * R());
      } else {
        L.p.set(x + Math.sin(s.ry) * 0.72, y + 0.44, Z + Math.cos(s.ry) * 0.72);
        L.c.set(1, 0.72, 0.4);
        L.k = s.st ? 0.15 * l : 0;
      }
      this.flame(s);
      const e = s.eye;
      if (s.q >= 0) {
        const back = s.q > 1,
          k = back ? 2 - s.q : s.q,
          g = k * k * (3 - 2 * k);
        e.on = 1;
        e.c = back ? [0.35, 1.7, 0.75] : [0.5, 0.95, 1.9];
        e.p.set(
          this.at.x + (x - this.at.x) * g,
          this.at.y + 1.1 + (y + 0.62 - this.at.y - 1.1) * g + Math.sin(k * PI) * 0.6,
          this.at.z - 0.045 + (Z + 0.42 - this.at.z + 0.045) * g,
        );
      } else if (!this.show) e.on = 0;
    }
    // the line of light around a place: dark, somebody is expected, somebody is at home. so you see at once what you asked for, and what is already true
    const need = Math.max(0, this.want - this.here.length),
      next = ORDER.filter(i => !this.slot[i].st).slice(0, need),
      lc = this.line.instanceColor;
    for (const s of this.slot) {
      const w = next.includes(s.i) || s.st === 'down' || s.st === 'start',
        k = s.dx > 0.1 ? 0.05 : s.st === 'ok' ? 1 : w ? 0.25 + 0.75 * Math.max(0, Math.sin(t * 5.2)) : 0.03;
      s.no > 0
        ? lc.setXYZ(s.i, 1.1 * s.no, 0.07 * s.no, 0.02 * s.no)
        : s.st === 'ok'
          ? lc.setXYZ(s.i, 0.62 * k, 0.42 * k, 0.2 * k)
          : w
            ? lc.setXYZ(s.i, 0.95 * k, 0.34 * k, 0.03 * k)
            : lc.setXYZ(s.i, 0.3 * k, 0.36 * k, 0.5 * k);
    }
    lc.needsUpdate = true;
    if (any) for (const k in A) A[k].instanceMatrix.needsUpdate = true;
    for (const c of this.tone) c.instanceColor.needsUpdate = true;
  }
  step(dt, t) {
    const a = this.a,
      P = a.P,
      on = a.m === 'helm';
    if (!this.show && (this.wait -= dt) <= 0) {
      this.wait = 0.16;
      this.loop();
    }
    for (const s of this.slot) this.live(s, dt, t);
    if (this.rolled && this.ok >= this.want) {
      this.rolled = 0;
      if (on) a.ui.say('Everybody has the new colour, and somebody was at home all the time.', 6);
    }
    // now and then a stone falls from the sky. on the Moon that is quite normal
    if (!on && !this.show && !P.calm && !a.cine.busy && (this.rock -= dt) < 0) {
      this.rock = 80 + R() * 80;
      const l = this.slot.filter(s => s.st === 'ok'),
        s = l[(R() * l.length) | 0];
      if (s && Math.hypot(P.eye.x - s.x, P.eye.z - s.z) > 4) this.pop(s, 'rock');
    }
    // the wheel clicks into its place. it can be held with a hand, too
    if (on && !this.g) {
      const k = P.keys,
        d = (k.r || k.tr || P.joy[0] > 0.5 ? 1 : 0) - (k.l || k.tl || P.joy[0] < -0.5 ? 1 : 0);
      if (!d) this.kd = 0;
      else if (d !== this.kd) {
        this.kd = d;
        this.kt = 0.48;
        this.more(d);
      } else if ((this.kt -= dt) < 0) {
        this.kt = 0.26;
        this.more(d);
      }
    }
    if (this.g && !P.held) this.up();
    const was = this.th;
    if (this.g) this.v = 0;
    else {
      this.v += ((this.want * NOTCH - this.th) * 150 - this.v * 15) * dt;
      this.th += this.v * dt;
    }
    if (Math.abs(this.th - was) > 1e-5 || this.g) this.turn();
    this.paint(t);
    if (on) this.count();
  }
  count() {
    const n = this.ok,
      w = this.want;
    this.a.ui.meter(
      w || this.here.length ? `${n}/${w}` : '0',
      w ? (n === w && !this.here.some(s => s.st !== 'ok') ? 'all houses are well' : 'houses are well') : 'no houses. very quiet',
    );
  }
  // ---- your hands on it
  view() {
    const a = this.a,
      f = a.fit(58),
      half = Math.atan((Math.tan((f * PI) / 360) * a.W) / a.H),
      D = 3.95 / Math.tan(half * 0.95),
      z = Math.max(this.at.z + 1.4, PODS[0][1] + D);
    return { p: [this.at.x, this.o.h(this.at.x, z) + 0.1 + EYE + (z > this.at.z + 1.5 ? 0.25 : 0), z], pitch: -0.185, fov: f };
  }
  async enter() {
    const a = this.a,
      P = a.P;
    if (a.cine.busy) return;
    await a.cine.play(async () => {
      a.mode('cine');
      P.mode = 'cine';
      const v = this.view();
      await P.fly(v.p, null, 1.3, { dir: [0, v.pitch], fov: v.fov });
    });
    this.sit();
    if (!this.met) {
      this.met = 1;
      this.o.why.ki = 0;
      a.ui.say('Say how many small houses you want. Every spoke is one more.', 7);
    }
  }
  sit() {
    const P = this.a.P;
    P.mode = 'seat';
    P.range = [0, -0.185, 1.0, 0.75];
    this.kd = 0;
    this.a.mode('helm');
  }
  // where the wheel is on the screen, and how big
  disc() {
    const c = this.sc.cam,
      v = (this.p3 ||= V()),
      k = this.a.H / 2 / Math.tan((c.fov * PI) / 360),
      d = v.copy(this.hub).distanceTo(c.position);
    v.project(c);
    return { x: (v.x * 0.5 + 0.5) * this.a.W, y: (-v.y * 0.5 + 0.5) * this.a.H, r: (0.43 * k) / d };
  }
  on(x, y, m = 1.12) {
    const d = this.disc();
    return Math.hypot(x - d.x, y - d.y) < d.r * m ? d : null;
  }
  down(x, y) {
    const d = this.on(x, y);
    if (!d) return;
    this.g = { x, y, a: Math.atan2(y - d.y, x - d.x), n: 0 };
    this.a.P.grip = (dx, dy) => this.pull(dx, dy);
  }
  pull(dx, dy) {
    const g = this.g;
    if (!g) return;
    const d = this.disc();
    g.x += dx;
    g.y += dy;
    g.n += Math.hypot(dx, dy);
    const X = g.x - d.x,
      Y = g.y - d.y,
      b = Math.atan2(Y, X),
      l = Math.min(1, Math.hypot(X, Y) / (d.r * 0.35)),
      q = wrap(b - g.a) * l;
    g.a = b;
    const top = N * NOTCH,
      th = this.th,
      out = (th < 0 && q < 0) || (th > top && q > 0);
    this.th = cl(th + q * (out ? 0.25 : 1), -0.5, top + 0.5);
    this.set(Math.round(cl(this.th, 0, top) / NOTCH));
  }
  up() {
    this.g = null;
    this.a.P.grip = null;
  }
  tap(x, y) {
    const s = this.a.hit(x, y);
    if (s?.in === 'helm') return s.act();
    const d = this.on(x, y);
    if (d && Math.abs(x - d.x) > d.r * 0.12) this.more(x > d.x ? 1 : -1);
  }
  leave() {
    const a = this.a,
      P = a.P;
    this.up();
    a.cine
      .play(async () => {
        P.mode = 'cine';
        const x = this.at.x,
          z = Math.max(P.eye.z, this.at.z + 1.4) + 0.3,
          y = P.floor(x, z, 9) + EYE;
        await P.fly([x, y, z], null, 0.7, { dir: [P.yaw, -0.05], fov: a.fit(56) });
        P.stand(x, z, 'out');
        P.pitch = P.pitchT = -0.05;
        P.fov = P.fovT = a.fit(56);
      })
      .then(() => {
        a.ui.meter();
        a.mode('walk');
      });
  }
  quit() {
    this.up();
  }
  bar(snd) {
    return [
      ['quit', 'Let go', 'main'],
      ['fewer', 'Fewer'],
      ['more', 'More'],
      ['pop', 'Pop one'],
      ['colour', 'New colour'],
      ['myfix', 'My fix in Kubernetes'],
      snd,
    ];
  }
  act(k, v) {
    const a = this.a,
      on = a.m === 'helm';
    return {
      run: () => a.term.run(v),
      fewer: () => on && this.more(-1),
      more: () => on && this.more(1),
      pop: () => on && this.any(),
      colour: () =>
        on &&
        (this.colour(),
        a.ui.say(this.want ? 'One after the other, so that somebody is always at home.' : 'A new colour for nobody. Turn the wheel.', 6)),
      myfix: () => a.act('fix', 'kubeadm'),
      wrongdoor: () => this.wrong(),
    }[k];
  }
  key(e) {
    if (this.a.m !== 'helm') return false;
    const n = /^(?:Digit|Numpad)([0-7])$/.exec(e.code);
    if (n) this.set(+n[1]);
    return !!n;
  }
  // ---- the bug behind the ninth lamp, played with a house. it moved, and the question still goes to the old door
  async wrong() {
    const a = this.a,
      P = a.P,
      c = a.cine;
    if (this.show) return;
    a.shut();
    if (a.m !== 'helm') await a.place('helm');
    await a.free();
    if (a.m !== 'helm') return;
    this.show = 1;
    const s = this.slot[3],
      e = s.eye,
      [d0, d1] = this.doors(),
      say = (t, d = 4) => a.ui.say(t, d),
      U = V(),
      line = (to, sec, col) => {
        const f = V(P.eye.x + 0.25, P.eye.y - 0.35, P.eye.z - 0.4),
          b = V(...to);
        e.c = col;
        e.on = 1;
        return c.tween(
          sec,
          k => {
            e.p.copy(U.lerpVectors(f, b, k));
            e.p.y += Math.sin(k * PI) * 0.35;
          },
          ease.soft,
        );
      },
      home = async (sec, col) => {
        const f = e.p.clone(),
          b = V(P.eye.x + 0.25, P.eye.y - 0.35, P.eye.z - 0.4);
        e.c = col;
        await c.tween(
          sec,
          k => {
            e.p.copy(U.lerpVectors(f, b, k));
            e.p.y += Math.sin(k * PI) * 0.35;
          },
          ease.soft,
        );
        e.on = 0;
        s.no = 0;
      },
      BLUE = [0.6, 1.1, 2.3],
      RED = [2.2, 0.35, 0.16],
      GREEN = [0.4, 2.0, 0.85];
    await c.play(async () => {
      a.mode('cine');
      a.ui.cls('film', true);
      P.mode = 'cine';
      if (s.st !== 'ok') {
        this.born(s);
        s.st = 'ok';
        s.s = 1;
        this.stand(s, true);
      }
      s.lit = 1;
      s.q = -1;
      const x = this.at.x,
        z = this.at.z - 1.5,
        y = this.o.h(x, z) + EYE + 0.1,
        wide = a.W / a.H > 1,
        mx = wide ? 1.55 : 1.42,
        mz = wide ? 1.55 : 1.2,
        old = [s.x, s.y + 0.55, s.z + 0.5],
        neu = [s.x + mx, s.y + 0.6, s.z + mz + 0.45];
      a.ui.meter();
      await P.fly([x + 0.1, y, z], [s.x + (wide ? 0.55 : 0.72), s.y + (wide ? 0.85 : 0.55), s.z], 1.4, { fov: a.fit(wide ? 46 : 51) });
      say('A patch gives this house a new address.', 5);
      await c.wait(0.9);
      this.stand(s, false);
      await c.tween(1.5, k => {
        s.dx = mx * k;
        s.dz = mz * k;
        s.dy = Math.sin(k * PI) * 0.8;
        s.fire = 0;
      });
      s.dy = 0;
      s.bv = -0.8;
      this.fx('thud');
      this.o.dust.puff(s.x + mx, s.z + mz, { n: 24, v: 1.1, up: 0.6, r: 0.3 });
      d1.off = false;
      await c.wait(1.6);
      d0.off = false;
      say('But the question still goes to the old one: are you well?', 7);
      let m = 0;
      const run = c.tween(
        6.2,
        k => {
          m = 240 * k * k;
          a.ui.meter(`${(m / 60) | 0}m ${String((m % 60) | 0).padStart(2, '0')}s`, 'nobody answers');
        },
        ease.line,
      );
      for (const q of [1.0, 0.62, 0.42, 0.3, 0.24]) {
        this.fx('pip');
        await line(old, q, BLUE);
        s.no = 1;
        await c.wait(q * 0.35);
        await home(q, RED);
      }
      await run;
      this.fx('close');
      say('After four minutes it gives up. And the house was fine all the time.', 7);
      await c.wait(3.6);
      d0.off = true;
      a.ui.meter('ok', 'with my fix');
      say('Now it reads the patch first.', 4);
      this.fx('pip');
      await line(neu, 0.9, BLUE);
      s.hey = 1;
      this.fx('win');
      await c.wait(0.35);
      await home(0.8, GREEN);
      say('“Are you well?” “Yes.” And the setup goes on.', 6);
      await c.wait(3.4);
      a.ui.meter();
      d1.off = true;
      await c.tween(1.2, k => {
        s.dx = mx * (1 - k);
        s.dz = mz * (1 - k);
        s.dy = Math.sin(k * PI) * 0.8;
      });
      s.dx = s.dz = s.dy = 0;
      s.bv = -0.8;
      this.stand(s, true);
      const v = this.view();
      await P.fly(v.p, null, 1.1, { dir: [0, v.pitch], fov: v.fov });
    });
    s.dx = s.dz = s.dy = s.no = 0;
    d0.off = d1.off = true;
    a.ui.cls('film', false);
    e.on = 0;
    this.show = 0;
    if (s.st) this.stand(s, true);
    if (a.m === 'cine') {
      this.sit();
      a.act('fix', 'kubeadm');
    }
  }
  // ---- the same houses, for people who like to type
  // at the very small data centre: first look up and out of the window, and then it happens
  async peek() {
    const a = this.a,
      P = a.P,
      v = { p: [0.49, 1.46, 0.55], at: [-1.9, 0.35, -20], fov: 29 };
    if (this.up1 || a.m !== 'panel' || a.ui.id !== 'rack' || !a.ui.isOpen || a.cine.busy) return;
    this.up1 = 1;
    await a.cine.play(() => P.fly(v.p, v.at, 1.15, a.frame(v)));
    if (a.ui.isOpen && a.m === 'panel') {
      P.mode = 'seat';
      P.range = [P.yaw, P.pitch, 0.5, 0.35];
    }
  }
  list() {
    return this.here
      .sort((a, b) => (a.name < b.name ? -1 : 1))
      .map(s => [s.name, s.st === 'ok' ? 1 : 0, s.st === 'ok' ? 'Running' : s.st === 'start' ? 'Running' : 'ContainerCreating'])
      .concat(this.pending ? [[`home-${this.hash}-${(this.pn ||= some(5))}`, 0, 'Pending']] : []);
  }
  kubectl(r) {
    const { w, o } = parse(r),
      out = [],
      put = (t, k = '', room) => out.push([t, k, room]),
      T = {
        po: 'pods',
        pod: 'pods',
        pods: 'pods',
        deploy: 'deploy',
        deployment: 'deploy',
        deployments: 'deploy',
        no: 'nodes',
        node: 'nodes',
        nodes: 'nodes',
        all: 'all',
      };
    let [v, kind = '', ...names] = w;
    const sl = kind.split('/');
    if (sl.length === 2) {
      kind = sl[0];
      names = [sl[1], ...names];
    }
    const k = T[kind],
      missing = (t, n) => put(`Error from server (NotFound): ${t} "${n}" not found`);
    const pods = () => {
        const l = this.list();
        if (!l.length) return put('No resources found in moon namespace.');
        put(
          ['NAME'.padEnd(21) + 'READY  STATUS', ...l.map(p => `${p[0]}  ${p[1]}/1    ${p[2]}`)].join('\n'),
          'k',
          ['NAME'.padEnd(20) + 'READY STAT', ...l.map(p => `${p[0]} ${p[1]}/1 ${p[2]}`)].join('\n'),
        );
      },
      deploy = () =>
        put(
          `NAME  READY  UP-TO-DATE  AVAILABLE\nhome  ${this.ok}/${this.want}    ${String(this.here.filter(s => s.name.includes(this.hash)).length).padEnd(10)}  ${this.ok}`,
          'k',
        );
    const f = {
      get: () => {
        if (!kind) return put('You must specify the type of resource to get. Try: kubectl get pods');
        if (k === 'pods')
          return names.length
            ? names.forEach(n => {
                const p = this.list().find(q => q[0] === n);
                p ? put(`${p[0]}  ${p[1]}/1    ${p[2]}`, 'k', `${p[0]} ${p[1]}/1 ${p[2]}`) : missing('pods', n);
              })
            : pods();
        if (k === 'deploy') return deploy();
        if (k === 'nodes') return put('NAME  STATUS  ROLES          AGE\nmoon  Ready   control-plane  29d', 'k');
        if (k === 'all') {
          pods();
          return deploy();
        }
        put(`error: the server doesn't have a resource type "${kind}"`);
      },
      delete: () => {
        if (k === 'deploy') return put('Then nobody would count any more. Try: kubectl delete pod --all');
        if (k !== 'pods') return put(kind ? `No. Somebody needs that ${kind}.` : 'Delete what? Try: kubectl delete pod --all');
        const l = o.all ? this.here : names.map(n => this.here.find(s => s.name === n) || n);
        if (!l.length) return put(o.all ? 'No resources found' : 'Which one? Try: kubectl get pods');
        for (const s of l)
          if (typeof s === 'string') missing('pods', s);
          else {
            put(`pod "${s.name}" deleted`);
            this.pop(s, 'type');
          }
        if (l.some(s => s.name)) put('Now look out of the window. Then: kubectl get pods', 'w');
      },
      scale: () => {
        const n = /^\d+$/.test(o.replicas) ? +o.replicas : NaN;
        if (k !== 'deploy') return put('Try: kubectl scale deploy home --replicas=5');
        if (names[0] !== 'home') return missing('deployments.apps', names[0] || '');
        if (Number.isNaN(n)) return put('error: required flag(s) "replicas" not set');
        this.set(n, true);
        put('deployment.apps/home scaled');
        if (n > N) put('There is room for seven up here, so seven it is.', 'w');
      },
      rollout: () => {
        const d = names[0]?.split('/').pop() || '';
        if (kind === 'restart') {
          if (d !== 'home' && names[1] !== 'home') return missing('deployments.apps', d);
          this.restart();
          return put('deployment.apps/home restarted');
        }
        if (kind === 'status') {
          const l = this.here,
            n = l.filter(s => s.name.includes(this.hash) && s.st === 'ok').length;
          return put(
            n >= this.want && l.length === this.want
              ? 'deployment "home" successfully rolled out'
              : `Waiting for deployment "home" rollout to finish: ${n} of ${this.want} updated replicas are available...`,
          );
        }
        put('Try: kubectl rollout restart deploy home');
      },
      set: () => {
        const c = /home=(\w+)/.exec(w.join(' '))?.[1],
          i = COLOURS.findIndex(q => q[0] === c);
        if (kind !== 'image' || i < 0) return put(`Try: kubectl set image deploy/home home=${COLOURS[(this.rev + 1) % COLOURS.length][0]}`);
        this.colour(i);
        put('deployment.apps/home image updated');
      },
      describe: () => {
        const s = this.here.find(q => q.name === names[0]) || (k === 'pods' && !names.length && this.here[0]);
        if (!s)
          return k === 'deploy'
            ? put(
                `Name:      home\nColour:    ${COLOURS[this.rev][0]}\nReplicas:  ${this.want} desired | ${this.here.length} total | ${this.ok} available`,
                'k',
              )
            : missing('pods', names[0] || kind);
        put(
          `Name:      ${s.name}\nNode:      moon\nColour:    ${COLOURS[s.rev][0]}\nLiveness:  http-get /healthz\nAnswer:    ${s.st === 'ok' ? 'ok' : 'give me a second'}`,
          'k',
        );
      },
      logs: () => put('light on, kettle warm, nobody complains'),
      apply: () => put('deployment.apps/home unchanged'),
      edit: () => put('You are in vim now. Good luck.'),
      drain: () => put('No. Somebody lives here.'),
      explain: () => put('You say how many you want. A loop keeps it true.'),
      version: () => put('Newer than the footprints, older than the lamps.'),
      exec: () => put('Please knock first.'),
      top: () => put('Everybody is asleep. 0 of 7 kettles in use.'),
    }[v];
    if (f) f();
    else put(v ? `error: unknown command "${v}" for "kubectl"` : 'It steers the small houses outside.');
    if (!f)
      put(
        'Try: kubectl get pods\n     kubectl scale deploy home --replicas=5\n     kubectl delete pod --all\n     kubectl rollout restart deploy home',
      );
    return out;
  }
}
