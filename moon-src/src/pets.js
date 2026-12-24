// Mocha and the puppy: who comes along, and who stays at home.
//
// Here are the two buttons (and the keys Z, X and V), the doors that open for them, the light they stand in, and your hand when
// you kneel down to one of them. What they do all day is in pet.js, how they move in moves.js, how they look in fur.js.
import * as THREE from 'three';
import { Pet } from './pet.js';
import { read } from './fur.js';
import { wrap } from './moves.js';
import { readLight } from './stage.js';
import { store, $, el } from './ui.js';
import { AIR, H } from './plan.js';
import mochaFace from '../data/mocha-face.webp';
import dogFace from '../data/dog-face.webp';
const V = (...q) => new THREE.Vector3(...q),
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  Z = H.door.z,
  FACE = { mocha: mochaFace.url || mochaFace, dog: dogFace.url || dogFace };
// ---- the light in the room and in the airlock, measured at some hundred points, each one towards six sides (light/bake.mjs air)
class Air {
  constructor(bytes) {
    this.n = [AIR.x, AIR.y, AIR.z];
    this.d = readLight(bytes, AIR.x[2] * AIR.y[2] * AIR.z[2] * 6);
  }
  // six colours for the place in between. warm: how bright the lamps are, win: the light from the window
  at(x, y, z, to, warm, win) {
    const [nx, , nz] = this.n.map(q => q[2]),
      c = [x, y, z].map((v, i) => {
        const [a, b, n] = this.n[i];
        return cl(((v - a) / (b - a)) * (n - 1), 0, n - 1.001);
      }),
      f = c.map(v => v % 1),
      d = this.d;
    for (let s = 0; s < 6; s++) {
      let r = 0,
        g = 0,
        b = 0,
        sky = 0;
      for (let q = 0; q < 8; q++) {
        const i = q & 1,
          j = (q >> 1) & 1,
          l = q >> 2,
          w = (i ? f[0] : 1 - f[0]) * (j ? f[1] : 1 - f[1]) * (l ? f[2] : 1 - f[2]),
          o = ((((Math.floor(c[1]) + j) * nz + Math.floor(c[2]) + l) * nx + Math.floor(c[0]) + i) * 6 + s) * 4;
        r += d[o] * w;
        g += d[o + 1] * w;
        b += d[o + 2] * w;
        sky += d[o + 3] * w;
      }
      r = r * warm + win.x * sky;
      g = g * warm + win.y * sky;
      b = b * warm + win.z * sky;
      // the lamps are orange, and cream fur would be brown. so half of the colour goes, and there is more light, as in a portrait
      const l = (r * 0.3 + g * 0.59 + b * 0.11) * 0.55;
      to[s].set(r * 0.45 + l * 1.12, g * 0.45 + l, b * 0.45 + l * 0.84).multiplyScalar(2.1);
    }
  }
}
// ---- a door that opens as long as an animal needs it
class Door {
  constructor(a, turn) {
    Object.assign(this, { a, turn, k: 0, who: new Set() });
  }
  add(p) {
    this.who.add(p);
  }
  delete(p) {
    this.who.delete(p);
  }
  step(dt) {
    const want = this.who.size ? 1 : 0;
    if (this.k === want) return;
    if (this.k === 1 - want) this.a.snd.fx('door');
    this.k = cl(this.k + (want ? dt : -dt) / 0.9, 0, 1);
    this.turn(this.k);
  }
}
export class Pets {
  constructor(a, files) {
    this.a = a;
    this.air = new Air(files.air);
    this.speed = a.ui.touch ? 0.6 : 1;
    this.film = this.held = null;
    this.hand = { on: 0, v: 0, side: 0, at: V(), to: V(), ball: 0 };
    this.doorOut = new Door(a, k => a.outerDoor(k, 'pets'));
    this.doorIn = new Door(a, k => a.innerDoor(k, 'pets'));
    a.sc.cam.layers.enable(3);
    const along = store.get('pets', []);
    this.list = ['mocha', 'dog'].map((who, i) => {
      const p = new Pet(this, who, read(files[who]), i);
      p.with = along.includes(who);
      return p;
    });
    this.spots = this.list.map(p => p.spot);
    for (const p of this.list) p.settle();
    this.buttons();
  }
  async ready() {
    await Promise.all(this.list.map(p => p.coat.paint()));
    return this;
  }
  // ask the ground and the walls outside, also while you are inside
  out(f) {
    const P = this.a.P,
      { area, on } = P;
    P.area = 'out';
    P.on = () => {};
    try {
      return f(P);
    } finally {
      P.area = area;
      P.on = on;
    }
  }
  // ---- calling them and sending them home. i: 0 Mocha, 1 the puppy, nothing: both
  call(i) {
    const a = this.a,
      list = i === undefined ? this.list : [this.list[i]],
      come = list.some(p => !p.with),
      out = a.P.area === 'out';
    for (const p of list) p.with = come;
    store.set(
      'pets',
      this.list.filter(p => p.with).map(p => p.who),
    );
    this.show();
    if (come && !store.get('stroked', 0)) this.lead ??= list[0];
    a.snd.fx('call', { up: come });
    if (a.cine.busy) return;
    this.eyes = come && a.m === 'walk' && !a.P.calm ? { who: list, t: out ? 12 : 5, first: a.P.yawT, yaw: a.P.yawT, pitch: a.P.pitchT } : null;
    const [who, one] = list.length > 1 ? ['Both of them', 0] : [list[0].K.call, 1];
    a.ui.say(
      come
        ? out
          ? `${who} ${one ? 'is' : 'are'} on the way.`
          : `${who} come${one ? 's' : ''} with you.`
        : out
          ? `${who} run${one ? 's' : ''} home.`
          : `${who} stay${one ? 's' : ''} at home.`,
      2.6,
    );
  }
  // your eyes follow whoever you called, until it is here or until you look elsewhere yourself
  watch(dt) {
    const e = this.eyes,
      { P, m } = this.a;
    if (!e) return;
    if ((e.t -= dt) <= 0 || m !== 'walk' || P.held || Math.hypot(P.vel.x, P.vel.z) > 0.3 || P.yawT !== e.yaw || P.pitchT !== e.pitch) {
      this.eyes = null;
      return;
    }
    const at = V(),
      out = P.area === 'out';
    let far = 0;
    for (const p of e.who) {
      // still in the house: you look at the door
      if (out && p.area !== 'out') at.add(V(5.3, 0.6, Z));
      else at.add(p.b.at).add(V(0, p.K.high * 0.5, 0));
      far = Math.max(far, out && p.area !== 'out' ? 99 : p.toYou);
    }
    at.divideScalar(e.who.length);
    if (out && far > 34 && far < 99) return;
    if (e.who.every(p => p.now === 'follow' && p.still)) e.t = Math.min(e.t, 0.9);
    const [y, p] = P.angles(at.toArray()),
      half = (P.fov * Math.PI) / 360,
      wide = Math.atan(Math.tan(half) * Math.min(1.6, this.a.W / this.a.H)),
      dy = wrap(y - P.yawT),
      k = 1 - Math.exp(-dt * 2.6);
    // it is allowed to be beside the middle and in the lower part of the picture. there, the text does not cover it
    P.yawT += Math.sign(dy) * Math.max(0, Math.abs(dy) - wide * 0.3) * k;
    P.pitchT += (cl(Math.min(p + half * 0.6, 0.03), -0.42, 0.03) - P.pitchT) * k;
    e.yaw = P.yawT;
    e.pitch = P.pitchT;
  }
  buttons() {
    const box = (this.box = $('#pets'));
    box.replaceChildren(
      ...this.list.map((p, i) => {
        p.chip = el(
          `<button type="button" class="pet" data-who="${p.who}"><img src="${FACE[p.who]}" alt="" width="44" height="44"><span><b>${p.K.name}</b><small></small></span><kbd aria-hidden="true">${'ZX'[i]}</kbd></button>`,
        );
        p.chip.addEventListener('click', () => this.call(i));
        return p.chip;
      }),
    );
    box.hidden = false;
    this.show();
  }
  show() {
    for (const p of this.list) {
      p.chip.setAttribute('aria-pressed', p.with);
      p.chip.querySelector('small').textContent = p.with ? 'with you' : 'at home';
    }
    this.a.ui.kt = 0;
  }
  // ---- you moved without walking: whoever is with you is there at once
  put() {
    this.film = null;
    this.quit();
    for (const p of this.list) if (p.with) p.settle();
  }
  // the arrival is shown: everybody is at home and waits for you
  wait() {
    this.film = null;
    this.quit();
    for (const p of this.list) {
      const was = p.with;
      p.with = false;
      p.settle();
      p.with = was;
      p.soon = p.who === 'dog' ? 'up' : 'sit';
    }
  }
  // somebody who is going to stand here and look there
  stand([x, z], at) {
    return { x, z, yaw: this.a.P.angles(at, V(x, 1.55, z))[0] };
  }
  // you come home: whoever stayed there runs to you
  hello(...end) {
    for (const p of this.list) if (!p.with && p.stage === 'in') p.hello = this.stand(...end);
  }
  // you go through the airlock, and those who are with you come along. at: how far the film is (see goOut and goIn in main.js)
  start(kind, ...end) {
    this.quit();
    const who = this.list.filter(p => p.with);
    for (const p of who) p.mark = 0;
    return (this.film = who.length
      ? { kind, who, n: who.length, at: 0, end: this.stand(...end), all: k => who.every(p => p.mark >= k) }
      : null);
  }
  // the film is over, or somebody skipped it
  end() {
    const F = this.film,
      stage = this.a.P.area === 'out' ? 'out' : 'in';
    this.film = null;
    for (const p of F?.who || []) if (p.stage !== stage || (stage === 'in' && p.area !== 'room')) p.settle();
  }
  // ---- kneel down to one of them
  async kneel(p) {
    const a = this.a,
      P = a.P,
      h = this.hand;
    if (a.cine.busy || this.held || !['walk', 'panel', 'egg'].includes(a.m)) return;
    a.shut();
    a.ui.cls('quiet', true);
    if (P.seat) a.unseat(true);
    this.held = p;
    this.lead = null;
    h.on = h.v = h.auto = 0;
    h.xy = null;
    await a.cine.play(async () => {
      a.mode('cine');
      P.mode = 'cine';
      await a.cine.until(() => !p.b.air, 2);
      const [to, at] = this.beside(p);
      await P.fly(to, at, 0.9, { fov: a.fit(50) });
    });
    if (this.held !== p) return;
    P.mode = 'seat';
    P.range = null;
    P.grip = () => {};
    P.near = 0.75;
    const first = !store.get('stroked', 0);
    store.set('stroked', 1);
    a.mode('pet', first && a.ui.touch ? 'Stroke the fur with your finger.' : '');
  }
  // nothing stands between these two places
  free(a, [x, z]) {
    const P = this.a.P,
      on = P.on,
      p = V(),
      n = Math.ceil(Math.hypot(a.x - x, a.z - z) / 0.2);
    P.on = () => {};
    let ok = true;
    for (let i = 1; ok && i <= n; i++) {
      const qx = a.x + ((x - a.x) * i) / n,
        qz = a.z + ((z - a.z) * i) / n;
      P.push(p.set(qx, P.eye.y - 1.3, qz));
      ok = Math.hypot(p.x - qx, p.z - qz) < 0.12;
    }
    P.on = on;
    return ok;
  }
  // in front of it, as low as it is, but not inside a chair and not behind a post
  beside(p) {
    const P = this.a.P,
      b = p.b.at,
      e = P.eye,
      under = p.onTop && this.list.find(q => q !== p),
      [far, up, look] = under ? [1.05, 0.68, 0.16] : p.K.kneel,
      way = Math.atan2(e.x - b.x, e.z - b.z),
      at = k => V(b.x + Math.sin(way + k) * far, b.y, b.z + Math.cos(way + k) * far),
      q = at(p.top === null ? ([0, 0.5, -0.5, 1, -1, 1.5, -1.5].find(k => this.free(at(k), [b.x, b.z])) ?? 0) : 0);
    P.push(q);
    const to = V(b.x, b.y + look, b.z);
    // the kitten lies on the back of the puppy: you see both faces
    if (under) to.lerp(V(...under.K.balls[0][1]).applyMatrix4(under.coat.bone[under.b.id.head]), 0.45);
    return [[q.x, Math.max(b.y + up, P.floor(q.x, q.z, b.y + 0.2) + 0.45), q.z], to.toArray()];
  }
  // stand up again, one step back
  rise() {
    const a = this.a,
      P = a.P,
      p = this.held;
    if (!p || a.cine.busy) return;
    this.quit();
    a.ui.say('');
    a.cine
      .play(async () => {
        a.mode('cine');
        P.mode = 'cine';
        const b = p.b.at,
          d = Math.hypot(P.eye.x - b.x, P.eye.z - b.z) || 1,
          to = V(P.eye.x + ((P.eye.x - b.x) / d) * 0.45, 0, P.eye.z + ((P.eye.z - b.z) / d) * 0.45);
        to.y = P.floor(to.x, to.z, P.eye.y - 0.6);
        P.push(to);
        await P.fly([to.x, to.y + 1.55, to.z], null, 0.7, { dir: [P.yaw, -0.2], fov: a.fit(56) });
        P.stand(to.x, to.z);
        P.fovT = a.fit(56);
      })
      .then(() => a.mode('walk'));
  }
  quit() {
    const p = this.held;
    if (!p) return;
    this.held = null;
    this.hand.auto = false;
    this.a.P.grip = null;
    this.a.P.near = 0;
    this.a.P.zoom = 1;
    p.coat.u.hand.value.w = 0;
  }
  // ---- your hand: the mouse or a finger over the fur, or the space key
  point(e) {
    this.hand.xy = this.a.xy(e);
    this.hand.finger = e.pointerType === 'touch';
  }
  lift() {
    if (this.hand.finger) this.hand.xy = null;
  }
  tap(x, y) {
    if (this.touch(this.held, x, y)) return;
    this.rise();
  }
  // where the line from your eye through this place on the screen meets the animal
  touch(p, x, y) {
    const a = this.a,
      c = a.sc.cam,
      d = V((x / a.W) * 2 - 1, 1 - (y / a.H) * 2, 0.5)
        .unproject(c)
        .sub(c.position)
        .normalize(),
      m = V();
    let near = 9,
      hit = null;
    p.K.balls.forEach(([bone, at, r], i) => {
      m.set(...at)
        .applyMatrix4(p.coat.bone[p.b.id[bone]])
        .sub(c.position);
      r *= p.K.size;
      const t = m.dot(d),
        q = m.lengthSq() - t * t;
      if (t < 0 || q > r * r) return;
      const l = t - Math.sqrt(r * r - q);
      if (l < near) {
        near = l;
        hit = i;
      }
    });
    return hit === null ? null : { at: d.multiplyScalar(near).add(c.position), ball: hit };
  }
  // where they are in the picture: head, chest and hip as circles (x, y, radius, how far), and a box around them. the signs of
  // other things keep away from there
  shapes() {
    const a = this.a,
      c = a.sc.cam,
      k = a.H / 2 / Math.tan((c.fov * Math.PI) / 360),
      m = V();
    return this.list
      .filter(p => p.shown && p.spot.seen)
      .map(p => {
        const round = p.K.balls.map(([bone, at, r]) => {
            m.set(...at).applyMatrix4(p.coat.bone[p.b.id[bone]]);
            const d = m.distanceTo(c.position);
            m.project(c);
            r *= p.K.size;
            return m.z < 1 ? [(m.x * 0.5 + 0.5) * a.W, (0.5 - m.y * 0.5) * a.H, (r * 1.15 * k) / d, d - r] : [-1e4, -1e4, 0, 99];
          }),
          edge = (f, i, s) => f(...round.map(q => q[i] + s * q[2]));
        return { s: p.spot, round, box: [edge(Math.min, 0, -1), edge(Math.min, 1, -1), edge(Math.max, 0, 1), edge(Math.max, 1, 1)] };
      });
  }
  // the animal at this place of the picture, and how far it is
  at(x, y) {
    let q = null;
    for (const p of this.list) {
      const t = p.spot.seen && this.touch(p, x, y),
        d = t && t.at.distanceTo(this.a.sc.cam.position);
      if (t && !(q?.d < d)) q = { s: p.spot, d };
    }
    return q;
  }
  feel(dt) {
    const p = this.held,
      h = this.hand;
    if (!p) return;
    let q = null;
    if (h.auto) {
      // over the head, from the front to the back, again and again
      const u = p.coat.bone[p.b.id.head],
        [, at, r] = p.K.balls[0],
        k = ((h.t = (h.t || 0) + dt * 0.75) % 1) * 1.9 - 0.35;
      q = { at: V(at[0], at[1] + r * Math.cos(k) * 1.02, at[2] - r * Math.sin(k) * 0.95).applyMatrix4(u), ball: 0, new: k < -0.3 };
    } else if (h.xy) q = this.touch(p, ...h.xy);
    const u = p.coat.u;
    let on = 0;
    if (q) {
      if (h.on > 0.02 && !q.new) {
        h.to.lerp(q.at.clone().sub(h.at).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 1.6), 1 - Math.exp(-dt * 12));
      } else h.to.set(0, 0, 0);
      h.at.copy(q.at);
      h.ball = q.ball;
      h.v = h.to.length();
      on = h.v > 0.05 ? 1 : 0.25;
    } else h.v *= Math.exp(-dt * 5);
    h.on += (on - h.on) * (1 - Math.exp(-dt * (on > h.on ? 9 : 2.5)));
    // left or right of its nose: the head leans into the hand
    if (h.ball === 0 && q) {
      const r = this.a.sc.cam.matrixWorld.elements,
        c = V(...p.K.balls[0][1]).applyMatrix4(p.coat.bone[p.b.id.head]);
      h.side = cl(((h.at.x - c.x) * r[0] + (h.at.y - c.y) * r[1] + (h.at.z - c.z) * r[2]) / (p.K.balls[0][2] * p.K.size), -1, 1);
    } else h.side *= Math.exp(-dt * 3);
    // under the glass you cannot part the fur. it likes that you knock, anyway
    u.hand.value.set(h.at.x, h.at.y, h.at.z, p.worn && h.ball === 0 ? 0 : p.K.hand * cl(h.on * 1.4, 0, 1));
    u.stroke.value.copy(h.to).multiplyScalar(0.9).clampLength(0, 1);
    this.a.cv.classList.toggle('on', !!q && !h.auto);
  }
  // ---- the clock
  step(dt) {
    this.doorOut.step(dt);
    this.doorIn.step(dt);
    this.watch(dt);
    this.feel(dt);
    for (const p of this.list) p.step(dt);
    const sc = this.a.sc;
    for (const { b, K, area } of this.list)
      if (area === 'out' && !b.held) sc.moving.push([b.at.x, b.at.z, K.r * 1.25, 0.6 * cl(1 - (b.at.y - sc.ter.height(b.at.x, b.at.z)) * 1.8, 0, 1)]);
  }
  draw() {
    const sc = this.a.sc,
      far = p => Math.hypot(p.b.at.x - sc.cam.position.x, p.b.at.y + p.K.high / 2 - sc.cam.position.y, p.b.at.z - sc.cam.position.z);
    // the one behind comes first. so its fur shows through the soft edge of the one in front
    [...this.list].sort((p, q) => far(q) - far(p)).forEach((p, k) => p.order(k));
    for (const p of this.list) p.draw(sc.cam, sc.HH, sc.level || 0, this.air);
  }
}
