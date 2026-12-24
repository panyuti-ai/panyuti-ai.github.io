// What one animal does all day. When you call it, it comes. When you send it home, it goes. The rest is its own idea.
//
// Every habit is a small story (a generator) that goes on by one moment with each yield. When something changes, the old story
// ends right there, and a new one begins where the animal is. So it can be called, sent home or stroked at any time.
import * as THREE from 'three';
import { Coat, SEEN } from './fur.js';
import { Body, cl, mix, soft, wrap, ex } from './moves.js';
import { LOOK } from './looks.js';
import { H, PLACE } from './plan.js';
import { ROOM, ROOMC } from './player.js';
import { CAST } from './light.js';
import { EARTH } from './sky.js';
const PI = Math.PI,
  V = (...q) => new THREE.Vector3(...q),
  rnd = (a, b) => a + (b - a) * Math.random(),
  pick = list => list[(Math.random() * list.length) | 0],
  Z = H.door.z,
  SEE = 3; // a layer that only your eyes can see, so that no animal is caught in the reflections on the furniture
// size: how many times the file. r: how much room it needs. side: how far beside you it walks. trot: faster than this it leaps
// home: where it likes to be. at, the way it looks, where it jumps up from, and what it does there. nap: how it lies there when
// it sleeps, so that you see its face
// nest: the softest bed is the back of the puppy. seen from there: to the left, to the front, turned by, and how high
export const KIND = {
  mocha: {
    name: 'Mocha',
    pet: 'Pet Mocha',
    call: 'Mocha',
    size: 1.5,
    r: 0.15,
    high: 0.43,
    side: 0.36,
    walk: 0.8,
    trot: 1.35,
    hop: 0.17,
    voice: 'mew',
    print: 5,
    kneel: [0.66, 0.6, 0.24],
    hand: 0.085,
    balls: [
      ['head', [0, 0.2, 0.085], 0.088],
      ['chest', [0, 0.1, 0.01], 0.062],
      ['hip', [0, 0.1, -0.08], 0.07],
    ],
    bowl: [[0, 0.2, 0.084], 0.112],
    lamp: [0, 0.27, 0.19],
    ring: [0.95, 0.42, 0.1],
    home: {
      desk: { at: [-0.72, 0.862, -0.62], yaw: 0.25, from: [-0.74, 0.14], do: ['sit', 'sit', 'wash', 'lie'] },
      bed: { at: [-2.26, 0.585, 1.98], yaw: 1.35, nap: 0.1, from: [-1.5, 2.0], do: ['curl', 'curl', 'stretch', 'lie', 'wash'] },
      rug: { at: [-0.7, 0, 1.3], yaw: 0.6, do: ['roll', 'sit', 'wash', 'lie'] },
    },
    nest: [0.02, -0.12, 0.15, 0.22],
    out: 'desk',
    sleep: 'bed',
    ideas: ['wash', 'lie', 'earth', 'stretch', 'roll', 'wash'],
  },
  dog: {
    name: 'Puppy',
    pet: 'Pet the puppy',
    call: 'The puppy',
    size: 1.25,
    r: 0.24,
    high: 0.62,
    side: 1.1,
    walk: 1.15,
    trot: 1.95,
    hop: 0.24,
    voice: 'woof',
    print: 6,
    kneel: [1.0, 0.86, 0.36],
    hand: 0.13,
    balls: [
      ['head', [0, 0.385, 0.165], 0.135],
      ['chest', [0, 0.22, -0.01], 0.135],
      ['hip', [0, 0.22, -0.16], 0.13],
    ],
    bowl: [[0, 0.392, 0.176], 0.182],
    lamp: [0, 0.5, 0.36],
    ring: [0.16, 0.36, 0.85],
    home: {
      window: { at: [-0.22, 0, 0.02], yaw: 0.08, do: ['sit', 'up', 'lie', 'sit'] },
      rug: { at: [0.42, 0, 1.5], yaw: -0.25, do: ['lie', 'roll', 'sit', 'flat'] },
      bed: { at: [-1.42, 0, 1.55], yaw: 1.2, nap: -0.2, do: ['curl', 'curl', 'lie', 'flat', 'stretch'] },
    },
    perch: [{ at: [-2.24, 0.585, 1.12], yaw: 1.35, from: [-1.42, 1.15] }],
    out: 'window',
    sleep: 'bed',
    ideas: ['bow', 'lie', 'earth', 'roll', 'flat', 'bow'],
  },
};
// how long it stays in a pose, from and to, in seconds
const LONG = { sit: [7, 15], lie: [12, 26], flat: [8, 14], curl: [28, 60], roll: [5, 8], wash: [3.6, 6], stretch: [2, 2.4], bow: [1.3, 1.8], up: [3, 4.5] };
// ---- the house, seen from outside: walls and the corners on the way around them
const WALL = [
    [-3.42, 3.42, -1.62, 5.3],
    [2.85, 5.42, 1.72, 4.1],
    [5.2, 6.95, 3.58, 3.86],
  ],
  NODE = [
    [-3.8, -2],
    [3.8, -2],
    [-3.8, 5.7],
    [4.9, 6.9],
    [5.85, 1.35],
    [7.45, 4.4],
    [7.6, Z],
  ];
const crosses = (a, b) =>
  WALL.some(([x0, x1, z0, z1]) => {
    let s = 0,
      e = 1;
    for (const [o, d, l, h] of [
      [a[0], b[0] - a[0], x0, x1],
      [a[1], b[1] - a[1], z0, z1],
    ]) {
      if (Math.abs(d) < 1e-6) {
        if (o < l || o > h) return false;
        continue;
      }
      const p = (l - o) / d,
        q = (h - o) / d;
      s = Math.max(s, Math.min(p, q));
      e = Math.min(e, Math.max(p, q));
    }
    return s < e;
  });
const far2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// the next point on the shortest way outside
export function way(a, b) {
  if (!crosses(a, b)) return b;
  const list = [b, ...NODE],
    cost = list.map((_, i) => (i ? 1e9 : 0)),
    done = new Set();
  // from the goal back to every corner
  for (;;) {
    let k = -1;
    cost.forEach((c, i) => !done.has(i) && c < 1e8 && (k < 0 || c < cost[k]) && (k = i));
    if (k < 0) break;
    done.add(k);
    list.forEach((p, i) => {
      if (done.has(i)) return;
      const c = cost[k] + far2(p, list[k]);
      if (c < cost[i] && !crosses(p, list[k])) cost[i] = c;
    });
  }
  let best = null,
    c = 1e8;
  list.forEach((p, i) => {
    const q = cost[i] + far2(a, p);
    if (q < c && far2(a, p) > 0.35 && !crosses(a, p)) {
      c = q;
      best = p;
    }
  });
  return best || b;
}
// the furniture, for somebody who fits under the desk: only the drawers and the small computer are in the way there
const THINGS = [[-1.8, -1.12, -1.1, -0.4], [0.95, 1.62, -1.1, -0.4], ...ROOM.slice(1)],
  fits = (x, z, r) =>
    x > r - 2.6 &&
    x < 2.5 - r &&
    z > -0.7 &&
    z < 4.15 - r &&
    !THINGS.some(([x0, x1, z0, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) &&
    ROOMC.every(([a, b, q]) => Math.hypot(x - a, z - b) > q + r - 0.12);
const inRoom = (x, z) => x > -3 && x < 3.02 && z > -1.2 && z < 4.4,
  inLock = (x, z) => x >= 2.9 && x < 5.25 && Math.abs(z - Z) < 0.95;
// ---- the soft dark place under it, and the glass around its head
const FLAT_V = `varying vec2 vQ; void main(){ vec4 w=modelMatrix*vec4(position,1.); vQ=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  FLAT_F = `uniform vec4 at,paws[4]; uniform vec2 len; uniform float k; varying vec2 vQ; void main(){ vec2 d=vQ-at.xy, q=vec2(d.x*at.w-d.y*at.z,d.x*at.z+d.y*at.w)/len; float s=.62*exp(-dot(q,q)*1.7)*k; for(int i=0;i<4;i++){ vec2 e=(vQ-paws[i].xy)/paws[i].w; s=max(s,s+.42*exp(-dot(e,e)*2.)*paws[i].z*(1.-s)); } gl_FragColor=vec4(vec3(1.-s)*vec3(1.),1.); }`,
  BOWL_V = `varying vec3 vN,vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
  BOWL_F = `${SEEN} uniform samplerCube env; uniform vec3 sunD,sunC,lampC; uniform float sunK; varying vec3 vN,vP;
void main(){ vec3 N=normalize(vN), E=normalize(cameraPosition-vP); float nv=min(1.,abs(dot(N,E))); if(dot(N,E)<0.) N=-N; vec3 R=reflect(-E,N), v=seen(N,E);
 vec3 c=min(textureLod(env,R,.6).rgb,vec3(3.))*(.05+.95*pow(1.-nv,4.))+vec3(.35,.55,.85)*.13*pow(1.-nv,2.5);
 float w=smoothstep(.955,.985,dot(v,normalize(vec3(-.42,.52,.74))))*.30+smoothstep(.985,.995,dot(v,normalize(vec3(.46,-.30,.84))))*.12; c+=vec3(.85,.93,1.)*w*(.35+.65*min(1.,dot(sunC,vec3(.3))*sunK));
 c+=sunC*sunK*pow(max(dot(N,normalize(sunD+E)),0.),900.)*.6; gl_FragColor=vec4(c,1.); }`,
  RING_F = `uniform vec3 cube[6],sunD,sunC,tint; uniform float sunK; varying vec3 vN,vP;
void main(){ vec3 N=normalize(vN), E=normalize(cameraPosition-vP), q=N*N, L=q.x*(N.x>0.?cube[0]:cube[1])+q.y*(N.y>0.?cube[2]:cube[3])+q.z*(N.z>0.?cube[4]:cube[5]); L+=sunC*sunK*.62*max(dot(N,sunD),0.);
 float s=pow(max(dot(N,normalize(sunD+E)),0.),60.); gl_FragColor=vec4(tint*(L*1.05+.03)+sunC*sunK*s*.3+L*.10*pow(max(0.,1.-max(dot(N,E),0.)),3.),1.); }`,
  TIP_F = `uniform vec3 tint; varying vec3 vN,vP; void main(){ float k=max(dot(normalize(vN),normalize(cameraPosition-vP)),0.); gl_FragColor=vec4(mix(tint,vec3(1.),k*k*.6)*2.2,1.); }`;
export class Pet {
  constructor(m, who, file, i) {
    const a = (this.a = m.a),
      K = (this.K = KIND[who]),
      S = a.sc.S;
    Object.assign(this, { m, who, i, with: false, stage: 'in', area: 'room', top: null, t: Math.random() * 9 });
    this.coat = new Coat(file, S, { ...LOOK[who], big: K.size });
    this.b = new Body(file, this.coat.bone, { ...LOOK[who].body, size: K.size });
    this.b.g = (x, z, y) => this.ground(x, z, y);
    this.b.on = (k, v) => this.event(k, v);
    this.eye = V();
    this.rest = 0;
    this.joy = this.dream = this.fast = 0;
    this.helm = this.helmV = 0;
    this.lag = V();
    this.lit = null;
    this.day = SIDES.map(() => V());
    this.dt = 0.016;
    this.last = 0;
    const U = this.coat.u,
      g = this.coat.group;
    // the shadow on a floor
    this.flat = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2),
      new THREE.ShaderMaterial({
        vertexShader: FLAT_V,
        fragmentShader: FLAT_F,
        uniforms: {
          at: { value: new THREE.Vector4() },
          paws: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0.05)) },
          len: { value: new THREE.Vector2() },
          k: { value: 1 },
        },
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
        blending: THREE.CustomBlending,
        blendSrc: THREE.ZeroFactor,
        blendDst: THREE.SrcColorFactor,
      }),
    );
    this.flat.renderOrder = 0.5;
    this.flat.frustumCulled = false;
    g.add(this.flat);
    // the helmet: a glass bowl, a ring around the neck, a small light on a stick
    const [c, r] = K.bowl,
      bowl = (this.bowl = new THREE.Group()),
      add = (geo, frag, o = {}, u = {}) => {
        const x = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: BOWL_V, fragmentShader: frag, uniforms: { ...U, ...u }, ...o }));
        x.frustumCulled = false;
        bowl.add(x);
        return x;
      },
      tint = { tint: { value: V(...K.ring) } },
      low = 2.42;
    const edges = [
      this.coat.shells,
      this.coat.hairs,
      add(new THREE.SphereGeometry(r, 48, 32, 0, 2 * PI, 0, low), BOWL_F, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    ];
    // k: 0 is drawn first, 1 is drawn over it
    this.order = k => edges.forEach((x, i) => (x.renderOrder = 1 + k * 0.6 + i * 0.2));
    add(new THREE.TorusGeometry(r * Math.sin(low) * 1.03, r * 0.1, 12, 44).rotateX(PI / 2).translate(0, r * Math.cos(low), 0), RING_F, {}, tint);
    const lean = 0.5;
    add(new THREE.CylinderGeometry(r * 0.022, r * 0.03, r * 0.34, 8).translate(0, r * 1.15, 0).rotateZ(-lean), RING_F, {}, { tint: { value: V(0.75, 0.77, 0.8) } });
    add(new THREE.SphereGeometry(r * 0.075, 14, 10).translate(Math.sin(lean) * r * 1.34, Math.cos(lean) * r * 1.34, 0), TIP_F, {}, tint);
    bowl.matrixAutoUpdate = false;
    bowl.visible = false;
    this.mid = V(...c);
    this.headBone = this.coat.bone[this.b.id.head];
    g.add(bowl);
    g.traverse(o => o.layers.set(SEE));
    this.coat.dark.layers.set(CAST);
    this.coat.dark.visible = true;
    g.visible = false;
    a.sc.scene.add(g);
    // you can click on it
    this.spot = {
      id: who,
      label: K.pet,
      r: K.high * 0.55,
      near: 6.5,
      far: 6,
      mute: true,
      tall: K.high * 0.45,
      act: () => m.kneel(this),
      pos: () => (this.shown && !this.b.held ? [this.b.at.x, this.b.at.y + K.high * 0.62, this.b.at.z] : null),
    };
    Object.defineProperty(this.spot, 'area', { get: () => (this.area === 'room' ? 'room' : 'out') });
    // the sign shows when the mouse is over it. it also shows by itself when the first animal comes to you for the first time
    Object.defineProperty(this.spot, 'dot', { get: () => !(m.lead === this && this.with && this.now === 'follow') });
  }
  // ---- where it is
  ground(x, z, y) {
    if (this.top !== null) return this.top;
    if (inRoom(x, z)) return Math.hypot(x, z - 1.62) < 1.2 ? 0.012 : 0;
    if (inLock(x, z)) return 0;
    return this.m.out(P => P.floor(x, z, (y ?? this.a.sc.ter.height(x, z)) + 0.2));
  }
  // it lies on the back of the puppy
  get onTop() {
    return this.top !== null && !!this.here && this.here === this.back;
  }
  // set it down somewhere, at once
  put(x, z, yaw, top = null) {
    this.top = top;
    this.b.held = false;
    this.b.stand(x, this.ground(x, z), z, yaw);
    this.b.tilt = this.b.lean = 0;
    this.area = inRoom(x, z) ? 'room' : inLock(x, z) ? 'lock' : 'out';
    this.coat.u.sway.value.set(0, 0, 0);
    this.lit = null;
  }
  // at once where it belongs: beside you, or at home
  settle() {
    const e = this.a.P.eye,
      out = this.a.P.area === 'out',
      H = this.K.home;
    this.top = this.here = this.now = null;
    this.mark = 0;
    if (this.with) {
      const [x, z] = this.want();
      this.stage = out ? 'out' : 'in';
      this.put(x, z, Math.atan2(e.x - x, e.z - z));
      this.b.pose('sit', true);
    } else {
      const p = (this.here = this.a.inside.lights ? H[this.K.out] : H[this.K.sleep]);
      this.stage = 'in';
      this.put(p.at[0], p.at[2], p.yaw, p.at[1] > 0.1 ? p.at[1] : null);
      this.b.pose('sit', true);
    }
    this.wear(this.stage === 'out');
    this.helm = this.worn ? 1 : 0;
    this.helmV = 0;
  }
  begin(name) {
    this.now = name;
    this.m.doorOut.delete(this);
    this.m.doorIn.delete(this);
    this.b.want.set(0, 0, 0);
    this.b.acc = 7;
    this.b.tiltHead = 0;
    this.dream = this.deep = 0;
    this.story = this[name]();
  }
  // which story fits: where you are, where it is, and whether you called it
  fitting() {
    const { a, m } = this,
      out = a.P.area === 'out';
    if (a.intro) return 'home';
    if (m.film?.who.includes(this)) return m.film.kind;
    if (m.held === this) return 'fuss';
    if (!this.with) return this.stage === 'in' ? 'home' : 'goHome';
    if (!out) return this.stage === 'in' ? 'follow' : 'comeIn';
    if (this.stage !== 'out') return 'comeOut';
    return a.m === 'drive' ? 'ride' : 'follow';
  }
  step(dt) {
    const { b, a } = this;
    this.dt = dt;
    this.t += dt;
    b.grav = a.P.g;
    const to = this.fitting();
    if (to !== this.now) this.begin(to);
    this.story.next();
    this.apart();
    b.step(dt);
    this.walls();
    const { x, z } = b.at;
    this.area = inRoom(x, z) ? 'room' : inLock(x, z) ? 'lock' : 'out';
    this.look(dt);
  }
  // ---- small things that the stories are made of
  *wait(s) {
    for (let t = 0; t < s; t += this.dt) yield;
  }
  *until(f, most = 30) {
    for (let t = 0; t < most && !f(); t += this.dt) yield;
  }
  // all paws on the ground, and nobody sleeps on its back any more
  *land() {
    while (this.b.air) yield;
    const rider = () => this.m.list.find(q => q !== this && q.onTop);
    for (let t = 0; rider() && (t < 2 || this.m.held === rider()); t += this.dt) yield;
  }
  pose(name, extra) {
    if (this.b.name === name && !extra && !this.extra) return;
    this.extra = !!extra;
    this.b.pose(name, false, extra);
  }
  stop() {
    this.b.want.set(0, 0, 0);
  }
  see(p, k = 1) {
    this.b.see(p || this.a.P.eye, k);
  }
  far(x, z) {
    return Math.hypot(x - this.b.at.x, z - this.b.at.z);
  }
  get toYou() {
    const e = this.a.P.eye;
    return this.far(e.x, e.z);
  }
  say(name = this.K.voice, p) {
    if (this.t - this.last < 0.5) return;
    this.last = this.t;
    this.a.snd.fx(name, { near: this.near, ...p });
  }
  // how loud it is where you are
  get near() {
    return cl(1.25 - this.toYou * 0.07, 0.12, 1);
  }
  // others that need room, too: you, the other animal, the robot
  *crowd() {
    const { a, m } = this,
      e = a.P.eye;
    if (a.P.mode === 'walk' || m.held) yield [e.x, e.z, 0.32];
    for (const q of m.list) if (q !== this && q.top === this.top && !q.b.held) yield [q.b.at.x, q.b.at.z, q.K.r];
    if (this.area === 'out') yield [a.outside.why.x, a.outside.why.z, 0.24];
  }
  // a small bow around them
  dodge(dx, dz, d) {
    const p = this.b.at;
    let ox = dx,
      oz = dz;
    for (const [x, z, r] of this.crowd()) {
      const ax = x - p.x,
        az = z - p.z,
        on = ax * dx + az * dz,
        off = ax * dz - az * dx,
        need = r + this.K.r + 0.14;
      if (on < -0.05 || on > Math.min(d, 2.6) || Math.abs(off) > need) continue;
      const k = (off > 0 ? -1 : 1) * (1 - Math.abs(off) / need) * cl(2 - on * 0.6, 0.5, 1.6);
      ox += dz * k;
      oz -= dx * k;
    }
    const n = Math.hypot(ox, oz) || 1;
    return [ox / n, oz / n];
  }
  apart() {
    const { b, K, dt } = this;
    if (b.aim || b.held || this.top !== null || this.now === 'filmOut' || this.now === 'filmIn') return;
    for (const [x, z, r] of this.crowd()) {
      const dx = b.at.x - x,
        dz = b.at.z - z,
        d = Math.hypot(dx, dz),
        need = r + K.r;
      if (d < need && d > 1e-3) {
        const k = Math.min(need - d, dt) / d;
        b.at.x += dx * k;
        b.at.z += dz * k;
      }
    }
  }
  walls() {
    const { b, K } = this,
      p = b.at;
    if (this.top !== null || b.held || b.aim) return;
    if (this.area === 'room') {
      if (p.x > 1.6 && Math.abs(p.z - Z) < 0.6) return;
      const r = K.r * 0.85;
      p.x = cl(p.x, -2.7, 2.6);
      p.z = cl(p.z, -0.72, 4.2);
      for (const [x0, x1, z0, z1] of THINGS)
        if (p.x > x0 - r && p.x < x1 + r && p.z > z0 - r && p.z < z1 + r) {
          const q = [p.x - x0 + r, x1 + r - p.x, p.z - z0 + r, z1 + r - p.z],
            k = q.indexOf(Math.min(...q));
          k === 0 ? (p.x = x0 - r) : k === 1 ? (p.x = x1 + r) : k === 2 ? (p.z = z0 - r) : (p.z = z1 + r);
        }
      for (const [x, z, q] of ROOMC) {
        const d = Math.hypot(p.x - x, p.z - z),
          n = q + r - 0.12;
        if (d < n && d > 1e-3) {
          p.x = x + ((p.x - x) / d) * n;
          p.z = z + ((p.z - z) / d) * n;
        }
      }
    } else if (this.area === 'lock') p.z = cl(p.z, Z - 0.62, Z + 0.62);
    else if (!(p.x < 7.05 && Math.abs(p.z - Z) < 0.8 && p.x > 5)) this.m.out(P => P.push(p));
  }
  turnTo(yaw, k = 6) {
    const w = wrap(yaw - this.b.yaw);
    this.b.yaw += cl(w * k, -5, 5) * this.dt;
    return Math.abs(w);
  }
  facing(p, k) {
    return this.turnTo(Math.atan2(p.x - this.b.at.x, p.z - this.b.at.z), k);
  }
  // one moment on the way to a point. gives back how far it still is
  toward(x, z, v = this.K.walk, near = 0.12) {
    const { b, K, dt } = this,
      d = this.far(x, z);
    if (b.air) return d;
    this.rest -= dt;
    if (d <= near) {
      this.stop();
      return d;
    }
    this.pose('stand');
    const ux = (x - b.at.x) / d,
      uz = (z - b.at.z) / d,
      [dx, dz] = this.dodge(ux, uz, d),
      w = wrap(Math.atan2(dx, dz) - b.yaw),
      s = cl(w * 9, -6.5, 6.5) * dt;
    b.yaw += Math.abs(s) > Math.abs(w) ? w : s;
    const on = Math.max(0, Math.cos(w));
    v = Math.min(v, 0.15 + d * 2.4);
    // somebody is in the way: it walks around them. only then it leaps
    if (v > K.trot * 1.12 && d > 1.1 && on > 0.9 && dx * ux + dz * uz > 0.93) {
      if (this.rest <= 0 && this.bound(dx, dz, v, d)) return d;
    }
    v = Math.min(v, K.trot) * on * on;
    // standing up first, then walking
    if ((b.sum.hy || 0) < -0.25) v *= 0.15;
    b.want.set(Math.sin(b.yaw) * v, 0, Math.cos(b.yaw) * v);
    return d;
  }
  // a long jump, as far as the gravity of the moment carries it
  bound(dx, dz, v, d) {
    const { b, K } = this,
      g = this.a.P.g,
      T = cl(Math.sqrt((8 * K.hop) / g), 0.3, 2.4),
      free = l => {
        const p = this.free.set(b.at.x + dx * l, b.at.y + 0.1, b.at.z + dz * l),
          x = p.x,
          z = p.z;
        if (this.area !== 'out') return inRoom(x, z) ? x > -1.8 && x < 1.7 && z > -0.1 && z < 3.6 : inLock(x, z);
        this.m.out(P => P.push(p));
        return Math.hypot(p.x - x, p.z - z) < 0.02;
      },
      // nobody is there, and nobody is about to land there
      alone = l =>
        this.m.list.every(q => {
          const [x, z] = (q !== this && q.b.air && q.lands) || [q.b.at.x, q.b.at.z];
          return q === this || q.top !== null || Math.hypot(b.at.x + dx * l - x, b.at.z + dz * l - z) > K.r + q.K.r + 0.08;
        });
    this.free = this.probe ??= V();
    let l = Math.min(d, v * T);
    if (!(free(l) && alone(l)) && !(free((l *= 0.6)) && alone(l))) return false;
    this.lands = [b.at.x + dx * l, b.at.z + dz * l];
    b.leap((dx * l) / T, (g * T) / 2, (dz * l) / T);
    this.rest = rnd(0.03, 0.09);
    return true;
  }
  *goTo(x, z, v, near = 0.12, most = 12) {
    yield* this.land();
    for (let t = 0; t < most && this.toward(x, z, v, near) > near; t += this.dt) yield;
    yield* this.land();
    this.stop();
  }
  // the same, outside: around the house, not through it
  travel(x, z, v, near = 0.15) {
    const p = this.b.at;
    if ((this.wayT = (this.wayT || 0) - this.dt) < 0 || !this.via || this.goal?.[0] !== x) {
      this.wayT = 0.4;
      this.goal = [x, z];
      const porch = p.x > 5 && p.x < 7.1 && Math.abs(p.z - Z) < 0.95 && !(x < 7.1 && x > 5 && Math.abs(z - Z) < 0.95);
      this.via = porch ? [7.6, Z + cl(z - Z, -0.4, 0.4)] : way([p.x, p.z], [x, z]);
    }
    const last = this.via[0] === x && this.via[1] === z;
    if (!last && this.far(...this.via) < 0.5) this.wayT = 0;
    this.toward(...this.via, v, last ? near : 0.2);
    return this.far(x, z);
  }
  // up on something, or down again
  *up(p) {
    yield* this.goTo(...p.from, this.K.walk);
    const to = V(...p.at);
    for (let t = 0; t < 0.9 && this.facing(to) > 0.12; t += this.dt) yield;
    this.see(to);
    this.pose('stand', { hy: -0.26, hp: 0.12 });
    yield* this.wait(0.42);
    this.pose('stand');
    this.top = p.at[1];
    this.b.leapTo(...p.at, 0.1);
    yield* this.land();
    this.here = p;
  }
  *down() {
    if (this.top === null) return;
    const p = this.here || Object.values(this.K.home).find(q => q.from),
      [x, z] = p.from,
      to = V(x, 0, z);
    this.pose('stand');
    yield* this.wait(0.25);
    for (let t = 0; t < 0.8 && this.facing(to) > 0.2; t += this.dt) yield;
    this.top = null;
    this.b.leapTo(x, this.ground(x, z), z, 0.07);
    yield* this.land();
  }
  // you look over it. so it jumps as high as your eyes. the Moon is kind to small animals
  *hey() {
    const { a, b, K } = this,
      g = a.P.g,
      h = cl(a.P.eye.y - 0.2 - K.high * 0.75, 0.3, 1);
    this.fast = 0.6;
    b.wag = 1;
    for (let t = 0; t < 0.8 && this.facing(a.P.eye, 8) > 0.15; t += this.dt) yield;
    this.pose('stand', { hy: -0.27, hp: 0.14 });
    for (let t = 0; t < 0.34; t += this.dt) {
      this.see();
      yield;
    }
    this.pose(this.who === 'dog' ? 'stand' : 'hang');
    this.say();
    this.joy = 1;
    b.leap(0, Math.sqrt(2 * g * h), 0);
    yield;
    while (b.air) {
      this.see();
      this.facing(a.P.eye, 4);
      yield;
    }
    this.pose('sit');
    this.fast = 0;
    yield* this.wait(0.6);
  }
  // in the air on the spot, once around itself
  *spin(n = 1) {
    const { b } = this,
      g = this.a.P.g;
    for (let i = 0; i < n; i++) {
      const T = cl(Math.sqrt((8 * this.K.hop * 1.3) / g), 0.3, 1.5),
        s = Math.random() < 0.5 ? 1 : -1;
      this.pose('stand');
      b.leap(0, (g * T) / 2, 0);
      for (let t = 0; b.air && t < T * 1.4; t += this.dt) {
        b.yaw += ((s * 2 * PI) / T) * this.dt;
        yield;
      }
    }
  }
  // ---- at home
  *home() {
    const { a, K, b } = this,
      I = a.inside;
    yield* this.land();
    this.wear(false);
    if (this.stage === 'in' && this.hello) {
      const at = this.hello;
      this.hello = null;
      yield* this.greet(at);
    }
    let p = this.here && this.far(this.here.at[0], this.here.at[2]) < 0.4 ? this.here : null,
      waited = false;
    for (;;) {
      const out = a.P.area === 'out',
        dark = !I.lights,
        H = K.home;
      // the light is off. the kitten waits until the puppy sleeps
      if (dark && !waited && K.nest && this.friend && !this.nest()) {
        waited = true;
        yield* this.down();
        this.here = null;
        this.pose('sit');
        for (let t = 0; t < 20 && !I.lights && this.friend && !this.nest(); t += this.dt) {
          this.see(this.friend?.b.at);
          if (Math.abs(b.offY || 0) > 0.5 && this.friend) this.facing(this.friend.b.at, 3);
          yield;
        }
        continue;
      }
      if (!dark) waited = false;
      const nest = (dark || (p === this.back && !out)) && this.nest();
      p = nest || (dark ? H[K.sleep] : out ? H[K.out] : p !== this.back && p) || this.other(p);
      if (this.here !== p || this.far(p.at[0], p.at[2]) > 0.3) {
        yield* this.down();
        if (p.at[1] > 0.1) yield* this.up(p);
        else yield* this.goTo(p.at[0], p.at[2], K.walk);
        this.here = p;
      }
      // you are outside: it stands at the window and looks for you
      const look = out && !dark,
        yaw = look ? (K.out === 'window' ? PI : PI - 0.2) : p.yaw;
      for (let t = 0; t < 1.6 && this.turnTo(yaw) > 0.06; t += this.dt) yield;
      let tired = false;
      const end = this.t + rnd(38, 75),
        change = () =>
          (a.P.area === 'out') !== out ||
          !I.lights !== dark ||
          this.hello ||
          // the puppy gets up
          ((dark || nest) && K.nest && this.nest() !== nest) ||
          // the puppy sleeps, and a few moments later the kitten wants to sleep there, too
          (tired ||= !out && !nest && !!this.nest() && Math.random() < this.dt * 0.15);
      while (this.t < end && !change()) {
        const now = dark ? 'curl' : look ? (K.out === 'window' ? 'peek' : 'sit') : this.soon || pick(p.do);
        if (!look) this.soon = null;
        yield* now === 'peek' ? this.peek(change) : this.act(now, change);
      }
      if (this.hello && a.P.area !== 'out') {
        const at = this.hello;
        this.hello = null;
        yield* this.down();
        yield* this.greet(at);
        p = null;
      } else if (tired || !change()) p = this.other(p);
      // the puppy turns over in its sleep: the kitten waits a moment and lies down again
      if (nest) waited = false;
      yield;
    }
  }
  // the other one, when it is at home, too
  get friend() {
    return this.m.list.find(q => q !== this && !q.with && q.stage === 'in' && q.now === 'home');
  }
  // the puppy sleeps, and nothing is softer than its back. gives the place up there, or nothing
  nest() {
    const q = this.K.nest && this.friend;
    if (!q || q.b.name !== 'curl' || !(q.deep > 2)) return null;
    const [l, f, y, up] = this.K.nest,
      s = Math.sin(q.b.yaw),
      c = Math.cos(q.b.yaw),
      on = l => [q.b.at.x + l * c + f * s, q.b.at.z - l * s + f * c],
      [x, z] = on(l);
    if (!this.back || far2([x, z], [this.back.at[0], this.back.at[2]]) > 0.08) this.back = { at: [x, up, z], yaw: q.b.yaw + y, from: on(0.5), do: ['curl'] };
    return this.back;
  }
  other(p) {
    const n = this.nest();
    if (n && p !== n) return n;
    const { a, m, K } = this,
      list = Object.values(K.home).filter(q => q !== p && !(q === K.home.window && a.P.area === 'room' && a.P.pos.z < 0.9) && !m.list.some(o => o !== this && o.here && o.stage === 'in' && far2([o.here.at[0], o.here.at[2]], [q.at[0], q.at[2]]) < 0.7));
    return pick(list.length ? list : Object.values(K.home));
  }
  // one pose for a while
  *act(name, change = () => false) {
    const { b } = this;
    if (name === 'earth') {
      const e = this.a.P.eye;
      this.pose('sit');
      this.see(this.eye.set(e.x + EARTH.x * 900, e.y + EARTH.y * 900, e.z + EARTH.z * 900));
      for (let t = 0; t < 5 && !change(); t += this.dt) {
        this.see(this.eye);
        yield;
      }
      return;
    }
    // before it sleeps, it turns around on the spot, as they all do
    const nap = this.now === 'home' ? this.here?.nap : undefined;
    if (nap !== undefined) yield* this.round(name === 'curl' ? nap : this.here.yaw, name === 'curl', change);
    this.pose(name);
    this.dream = name === 'curl' ? 1 : name === 'flat' ? 0.55 : 0;
    const s = rnd(...(LONG[name] || [6, 12]));
    if (name === 'bow' || (name === 'up' && Math.random() < 0.6)) this.say();
    b.wag = name === 'bow' || name === 'up' || name === 'roll' ? 0.9 : name === 'curl' ? 0 : 0.25;
    b.tiltHead = name === 'sit' && Math.random() < 0.5 ? rnd(-0.32, 0.32) : 0;
    const look = name === 'curl' || name === 'wash' ? 0 : 1;
    for (let t = 0; t < s && !change(); t += this.dt) {
      const d = this.toYou;
      this.see(null, look * cl(1.6 - d * 0.1, 0, 1));
      // sitting, it turns to you when you are somewhere behind it
      if ((name === 'sit' || name === 'bow') && Math.abs(b.offY || 0) > 1.1 && this.top === null) this.facing(this.a.P.eye, 3);
      if (name === 'curl') this.deep = t;
      yield;
    }
    this.dream = this.deep = 0;
    if (name !== 'curl') return;
    yield* this.land();
    if (!change()) yield* this.act('stretch', change);
  }
  // turn on the spot. full: the long way, once around
  *round(yaw, full, change) {
    const { b } = this;
    let w = wrap(yaw - b.yaw);
    if (Math.abs(w) < 0.08) return;
    if (full) w += w > 0 ? 2 * PI : -2 * PI;
    this.pose('stand');
    for (let t = 0; Math.abs(w) > 0.02 && !change(); t += this.dt) {
      const s = Math.sign(w) * Math.min(Math.abs(w), 3.1 * soft(cl(t * 2, 0, 1)) * this.dt);
      b.yaw += s;
      w -= s;
      yield;
    }
  }
  // the desk is higher than the puppy. so it jumps, again and again, to see where you are
  *peek(change) {
    const { b } = this,
      g = this.a.P.g;
    b.wag = 1;
    for (let n = 3 + ((Math.random() * 4) | 0); n > 0 && !change(); n--) {
      this.pose('stand', { hy: -0.24 });
      for (let t = 0; t < 0.3; t += this.dt) {
        this.turnTo(PI);
        this.see();
        yield;
      }
      this.pose('stand');
      b.leap(0, Math.sqrt(2 * g * 0.46), 0);
      yield* this.land();
      yield* this.wait(rnd(0.12, 0.5));
    }
    this.pose('sit');
    for (let t = rnd(3, 6); t > 0 && !change(); t -= this.dt) {
      this.see();
      yield;
    }
  }
  // you come home. at: where you are going to stand
  *greet(at) {
    const { a, b } = this;
    this.fast = 1;
    this.say();
    yield* this.goTo(...this.want(at), this.K.trot, 0.2, 5);
    for (let t = 0; t < 0.6 && this.facing(a.P.eye) > 0.2; t += this.dt) yield;
    b.wag = 1;
    this.joy = 1;
    if (this.who === 'dog') yield* this.act('up');
    else {
      yield* this.spin();
      yield* this.act('sit');
    }
    this.fast = 0;
  }
  // ---- with you
  // where it would like to be right now: x and z. c: where you are, or where you are going to be. when your eyes follow it
  // because you called, it goes to the place where you looked before
  want(c = this.a.P.eye) {
    const { a, K, i } = this,
      P = a.P,
      o = a.outside,
      yaw = c.yaw ?? this.m.eyes?.first ?? P.yaw,
      s = Math.sin(yaw),
      k = Math.cos(yaw),
      slim = cl(a.W / a.H / 1.3, 0.6, 1),
      from = (f, r) => [c.x - s * f + k * r, c.z - k * f - s * r];
    // you stroke the other one: it sits down beside it
    const h = this.m.held;
    if (h && h !== this && h.top === null) {
      const x = h.b.at.x - c.x,
        z = h.b.at.z - c.z,
        l = Math.hypot(x, z) || 1,
        near = (this.b.at.x - c.x) * z - (this.b.at.z - c.z) * x > 0 ? 1 : -1,
        on = i ? 0.55 : 0.28,
        [p, q] = [near, -near].map(s => {
          const r = s * (K.r + h.K.r + 0.2),
            o = [h.b.at.x + (x * on + z * r) / l, h.b.at.z + (z * on - x * r) / l];
          return P.area === 'out' ? o : [cl(o[0], -1.5, 1.35), cl(o[1], -0.05, 3.4)];
        }),
        room = o => Math.min(this.m.held.far(...o), far2(o, [c.x, c.z]) * 0.8);
      return room(p) > 0.45 || room(p) > room(q) ? p : q;
    }
    if (P.area !== 'out') {
      if (a.m === 'egg') return i ? [0.16, 0.99] : [-0.24, 0.43];
      const [x, z] = from(1.95 + i * 0.1, (i ? 0.62 : -0.5) * slim),
        near = [cl(x, -1.5, 1.35), cl(z, 0.02, 3.4)],
        // the lowest place that you see from here
        low = (c.yaw === undefined ? -P.pitch : 0) + ((P.fov * PI) / 420) * (a.ui.touch ? 0.75 : 1),
        shows = q => Math.atan2(1.55 - K.high * 0.7, far2(q, [c.x, c.z])) < low;
      if (this.m.eyes || shows(near)) return near;
      // before your feet you do not see it. so it looks for a place farther away, also under the desk
      for (const f of [2.75, 3.05, 3.4])
        for (const r of [1, 0.4, -0.5, 1.7]) {
          const q = from(f, (i ? 0.62 : -0.5) * r * slim);
          if (fits(...q, K.r) && shows(q)) return q;
        }
      return near;
    }
    const w = o.why,
      sd = w.follow && !w.ride ? -w.side : -1,
      mv = Math.hypot(P.vel.x, P.vel.z) > 0.6,
      // so far ahead that you see its feet. on a phone your thumbs are there
      far = cl(1.75 / Math.tan(((P.fov * PI) / 360) * (a.ui.touch ? 0.7 : 0.82)), 2.4, 4.15);
    let at;
    switch (a.m) {
      case 'star':
      case 'scope':
        at = [c.x - 1.0 - i * 0.55, c.z - 0.6 + i * 0.5];
        break;
      case 'golf':
        // on a narrow screen one behind the other
        at = a.W > a.H ? [-1.25 - i * 0.62, -0.55 - i * 0.35] : [-0.72 - i * 0.42, -1.25 - i];
        at = [PLACE.golf[0] + at[0], PLACE.golf[1] + at[1]];
        break;
      case 'helm': {
        const v = o.helm.view(),
          x = PLACE.helm[0],
          tz = v.p[2] - 3.3 - i * 0.45,
          half = (v.p[2] - tz) * Math.tan((v.fov * PI) / 360) * (a.W / a.H);
        at = [x - Math.min(1.75 + i * 0.75, half * (0.6 + i * 0.16)), tz];
        break;
      }
      case 'swing':
        at = [o.items.swing.x - 0.35 + i * 0.95, o.items.swing.z - 3.3 - i * 0.25];
        break;
      default:
        // where you can see it: not behind a lamp post
        for (const q of [1, 1.7, -0.6, 2.5, -1.4]) {
          const o = from(far + (mv ? 0.45 : 0), sd * (K.side + (q - 1) * 0.6) * slim);
          at ??= o;
          if (this.m.free(c, o)) {
            at = o;
            break;
          }
        }
    }
    const p = (this.wantAt ??= V()).set(at[0], a.sc.ter.height(at[0], at[1]), at[1]);
    this.m.out(P => P.push(p));
    return [p.x, p.z];
  }
  // can you see its head? at: when it is over there
  shows(at) {
    const p = (this.ndc ??= V()).copy(this.b.at);
    if (at) p.set(...at);
    p.y += this.K.high * 0.7;
    p.project(this.a.sc.cam);
    return p.z < 1 && Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.86;
  }
  // it sits up there as long as you look
  *perch(p) {
    const { a, b } = this;
    yield* this.up(p);
    this.pose('sit');
    for (let t = 0; t < 1 && a.m === 'walk' && a.P.area === 'room' && this.toYou < 4; t = this.shows() ? 0 : t + this.dt) {
      this.see();
      if (Math.abs(b.offY || 0) > 0.5) this.facing(a.P.eye, 3);
      yield;
    }
    yield* this.down();
    this.here = null;
  }
  inView(edge = 0.92) {
    const p = (this.ndc ??= V()).copy(this.b.at);
    p.y += this.K.high * 0.6;
    p.project(this.a.sc.cam);
    return p.z < 1 && Math.abs(p.x) < edge && Math.abs(p.y) < 1.25;
  }
  *follow() {
    const { a, b, K, m } = this,
      P = a.P;
    if (b.held) yield* this.off();
    yield* this.land();
    yield* this.down();
    this.here = null;
    this.still = false;
    this.wear(P.area === 'out');
    let going = true,
      idle = 0,
      lost = 0,
      next = rnd(7, 13),
      sub = null,
      to = this.want(),
      age = 0,
      // where it was some time ago, and a place that it could not reach
      was = [b.at.x, b.at.z],
      still = 0,
      shut = null,
      // how long you have not seen it in the room, and where you looked when it jumped for you
      hid = 0,
      greeted = null;
    for (;;) {
      const dt = this.dt,
        room = P.area !== 'out',
        walk = a.m === 'walk',
        calm = (a.m === 'panel' || a.m === 'cine') && !this.m.held,
        mv = P.mode === 'walk' ? Math.hypot(P.vel.x, P.vel.z) : 0,
        me = this.toYou,
        seen = this.inView();
      lost = seen || !walk ? 0 : lost + dt;
      if (me > 24 && !seen && !calm) {
        // too far behind: it takes a way that you do not see
        const s = Math.sin(P.yaw),
          k = Math.cos(P.yaw),
          p = V(P.eye.x + s * 7 + k * K.side, 0, P.eye.z + k * 7 - s * K.side);
        this.m.out(q => q.push(p));
        this.put(p.x, p.z, P.yaw + PI);
        going = true;
      }
      if (!going && !calm) {
        const w = this.want(),
          off = shut && far2(shut, w) < 0.5 ? 0 : this.far(...w);
        if (walk ? me > (room ? 4 : 5.8) || (lost > (mv > 0.4 ? 0.35 : 1.3) && off > 0.4) || (mv > 0.8 && me < (room ? 1 : 3) && off > 1) : off > (this.m.held ? 0.3 : 0.7)) {
          going = true;
          sub = null;
          age = 0;
        }
      }
      if (going) {
        if (!calm && ((age -= dt) <= 0 || mv > 0.4)) {
          to = this.want();
          age = 0.5;
        }
        const near = mv > 0.6 ? 0.45 : 0.16,
          d0 = this.far(...to),
          v = cl(mv * 1.15 + (d0 - 0.3) * 1.15, 0.45, room ? 2.4 : 5.8),
          d = room ? this.toward(...to, v, near) : this.travel(...to, v, near);
        this.dream = 0;
        this.fast = cl(v / 3, 0, 1);
        b.wag = 0.35;
        // on the way it looks ahead, and back to you now and then
        this.see(null, Math.sin(this.t * 0.9 + this.i * 2) > 0.35 ? 0.9 : 0);
        idle = 0;
        shut = null;
        if (d <= near && !b.air) going = mv > 0.6;
        // something is in the way, and it does not get on: it stays here
        if (b.air || calm || this.far(...was) > 0.15) {
          was = [b.at.x, b.at.z];
          still = 0;
        } else if ((still += dt) > 1.2) {
          going = false;
          still = 0;
          shut = to;
        }
        if (!going) this.stop();
      } else if (sub) {
        if (sub.next().done) {
          sub = null;
          idle = 1.2;
          next = rnd(8, 18);
        }
      } else {
        this.stop();
        idle += dt;
        this.fast = 0;
        this.see();
        if (idle > 0.15 && Math.abs(b.offY || 0) > 0.35) this.facing(P.eye, 4);
        if (idle > 0.9 + this.i * 0.5) this.pose('sit');
        b.wag = me < 3 ? 0.75 : 0.35;
        // in the room you look over it. so it goes where you can see it: up on something, or on two legs
        if (room && walk && !this.shows()) hid += dt;
        // you look somewhere else now
        if (greeted && Math.hypot(wrap(P.yaw - greeted[0]) * 2, P.eye.x - greeted[1], P.eye.z - greeted[2]) > 1.1) {
          greeted = null;
          hid = Math.max(hid, -1.5);
        }
        const w = hid > 0.6 && this.want();
        if (w && this.far(...w) > 0.6 && !(shut && far2(shut, w) < 0.5) && this.shows([w[0], 0, w[1]])) {
          going = true;
          hid = 0;
        } else if (hid > 1.1 + this.i * 0.9 && !m.eyes) {
          hid = greeted ? -rnd(4, 7) : -rnd(0.5, 1.5);
          const p = (K.perch || Object.values(K.home)).find(q => q.from && far2([P.eye.x, P.eye.z], [q.at[0], q.at[2]]) < 3.6 && this.shows(q.at));
          sub = p && greeted ? this.perch(p) : greeted && this.i && Math.random() < 0.5 ? this.act('up') : this.hey();
          greeted = [P.yaw, P.eye.x, P.eye.z];
        }
        // you come close: it is glad
        if (me < 1.35 && idle > 1.6 && mv < 0.3 && !this.glad) {
          this.glad = 14;
          sub = this.act(this.who !== 'dog' ? 'roll' : this.m.held ? 'lie' : 'up');
        } else if (idle > next) sub = this.act(this.m.held ? 'lie' : pick(K.ideas));
      }
      if (this.glad > 0) this.glad -= dt;
      else this.glad = 0;
      this.still = !going;
      yield;
    }
  }
  // ---- through the doors
  // nobody sees its way through the room. a moment later the outer door opens, and it runs to you
  *comeOut() {
    const { m, b, a } = this,
      P = a.P,
      z = Z + (this.i ? 0.32 : -0.3),
      D = m.doorOut;
    if (b.held) yield* this.off();
    yield* this.until(() => a.m !== 'cine');
    yield* this.land();
    if (this.area !== 'out') {
      const far = Math.hypot(P.eye.x - 6, P.eye.z - Z);
      if (this.area === 'room') {
        yield* this.wait(0.35 + this.i * 0.2);
        if (far > 45) {
          // you are far out: it has run behind you all the time
          this.comes(26);
          return;
        }
        this.put(4.25, z, PI / 2);
      }
      this.wear(true);
      this.pose('stand');
      D.add(this);
      yield* this.until(() => D.k > 0.62, 4);
      this.say();
      this.fast = 1;
      yield* this.goTo(6.2, z, this.K.trot, 0.25, 5);
      // one big jump down from the porch
      if (Math.hypot(P.eye.x - 7.6, P.eye.z - z) > 0.8) {
        b.leapTo(7.95 + this.i * 0.25, this.ground(7.95 + this.i * 0.25, z), z + (this.i ? 0.25 : -0.25), 0.22);
        yield* this.land();
        // one after the other
        const q = m.list[0];
        if (q !== this && this.far(q.b.at.x, q.b.at.z) < 1.6) yield* this.wait(0.4);
      } else yield* this.goTo(7.3, z, this.K.trot, 0.3, 2);
      D.delete(this);
    }
    this.joy = 1;
    this.stage = 'out';
    yield;
  }
  comes(d) {
    const { a } = this,
      e = a.P.eye,
      l = Math.hypot(e.x - 6, e.z - Z),
      p = V(e.x + ((6 - e.x) / l) * d, 0, e.z + ((Z - e.z) / l) * d);
    this.m.out(P => P.push(p));
    this.put(p.x, p.z, Math.atan2(e.x - p.x, e.z - p.z));
    this.wear(true);
    this.stage = 'out';
  }
  *goHome() {
    const { m, b, a } = this,
      z = Z + (this.i ? 0.32 : -0.3);
    if (b.held) yield* this.off();
    yield* this.land();
    if (a.P.area !== 'out') {
      yield* this.throughIn();
      return;
    }
    if (this.area === 'out') {
      // one last look at you
      this.pose('sit');
      for (let t = 0; t < 0.9; t += this.dt) {
        this.see();
        this.facing(a.P.eye, 4);
        yield;
      }
      this.say(undefined, { sad: 1 });
      let gone = 0;
      const D = m.doorOut;
      for (let t = 0; t < 30 && gone < 2.5; t += this.dt) {
        if (a.P.area !== 'out') break;
        const d = this.travel(6.1, z, this.K.trot * 2.2, 0.3);
        this.see(null, Math.sin(this.t * 1.1) > 0.7 ? 0.8 : 0);
        this.fast = 0.7;
        gone = this.inView(1.1) || this.toYou < 16 ? 0 : gone + this.dt;
        if (d < 5) D.add(this);
        if (d <= 0.32) break;
        yield;
      }
      if (gone < 2.5 && a.P.area === 'out') {
        yield* this.land();
        this.stop();
        yield* this.until(() => D.k > 0.62, 4);
        yield* this.goTo(4.2, z, this.K.trot, 0.15, 4);
        // turns around once more
        this.pose('sit');
        D.delete(this);
        for (let t = 0; t < 5 && (D.k > 0.02 || t < 0.5); t += this.dt) {
          this.facing(a.P.eye, 5);
          this.see();
          yield;
        }
      } else D.delete(this);
    }
    if (a.P.area !== 'out') yield* this.throughIn();
    else this.put(1.5, 2.75 - this.i * 0.4, -PI / 2);
    this.stage = 'in';
    this.here = null;
    this.wear(false);
    yield;
  }
  *comeIn() {
    yield* this.land();
    yield* this.throughIn();
  }
  // you are inside, and it is not: through the inner door
  *throughIn() {
    const D = this.m.doorIn,
      z = Z + (this.i ? 0.26 : -0.24);
    if (this.area === 'out') yield* this.wait(0.5);
    if (this.area !== 'room') this.put(4.1, z, -PI / 2);
    this.wear(false);
    D.add(this);
    yield* this.until(() => D.k > 0.6, 4);
    this.say();
    this.fast = 1;
    yield* this.goTo(1.55, 2.75 - this.i * 0.35, this.K.trot, 0.25, 6);
    D.delete(this);
    this.joy = 1;
    this.stage = 'in';
    this.here = null;
    yield;
  }
  // ---- together with you through the airlock. the film in main.js says how far it is: m.film.at
  *filmOut() {
    const { m, b, i } = this,
      F = m.film,
      z = Z + (i ? 0.34 : -0.32),
      one = F.n < 2 ? 0.1 : 1;
    yield* this.land();
    yield* this.down();
    this.say();
    this.fast = 1;
    yield* this.goTo(2.3, Z + (i ? 0.3 : -0.28) * one, this.K.trot, 0.2, 4);
    b.wag = 0.8;
    const door = V(6, 0.4, Z);
    this.mark = 1;
    for (; F.at < 1; ) {
      this.facing(door);
      this.see(door);
      yield;
    }
    yield* this.goTo(4.62 + i * 0.12, Z + (z - Z) * one, this.K.trot, 0.12, 4);
    for (let t = 0; t < 1 && this.turnTo(-PI / 2 + (i ? 0.25 : -0.25) * one, 8) > 0.1; t += this.dt) yield;
    this.pose('sit');
    b.wag = 0.9;
    this.mark = 2;
    for (; F.at < 2; ) {
      this.see();
      yield;
    }
    yield* this.wait(0.35 + i * 0.55);
    this.wear(true);
    this.joy = 1;
    b.tiltHead = i ? -0.3 : 0.3;
    for (let t = 0; F.at < 3; t += this.dt) {
      this.see();
      if (t > 1.6 && i) this.pose('stand');
      if (t > 1.5) b.tiltHead = 0;
      yield;
    }
    this.pose('stand');
    while (F.at < 4) {
      this.turnTo(PI / 2, 7);
      this.see(door);
      yield;
    }
    yield* this.wait(i * 0.12);
    yield* this.goTo(5.9, Z + (z - Z) * one, this.K.trot * 1.1, 0.25, 3);
    const x = 8.5 + i * 0.4,
      to = Z + (i ? -1.5 : -0.75);
    b.leapTo(x, this.ground(x, to), to, 0.3);
    this.say();
    this.mark = 3;
    yield* this.land();
    this.stage = 'out';
    this.joy = 1;
    // there it waits for you, and then it runs to where you are going to look
    while (F.at < 5) {
      this.facing(this.a.P.eye, 5);
      this.see();
      if (!i) this.pose('sit');
      else this.pose('bow');
      yield;
    }
    this.pose('stand');
    const end = this.want(F.end);
    for (;;) {
      if (this.travel(...end, this.K.trot * 1.7, 0.2) < 0.25 && !b.air) this.facing(this.a.P.eye, 5);
      this.see();
      yield;
    }
  }
  *filmIn() {
    const { m, b, i } = this,
      F = m.film,
      one = F.n < 2 ? 0.1 : 1,
      z = Z + (i ? 0.34 : -0.32) * one;
    if (b.held) yield* this.off();
    yield* this.land();
    if (this.far(6, Z) > 6.5) this.put(9.2 + i * 0.6, Z + (i ? -1.6 : 1.3), -PI / 2);
    this.fast = 1;
    while (F.at < 1) {
      const d = this.travel(7.7 + i * 0.3, Z + (i ? -1.0 : 0.62), this.K.trot * 1.6, 0.25);
      if (d < 0.3 && !b.air) this.facing(this.eye.set(4, 0, Z));
      yield;
    }
    yield* this.land();
    this.mark = 1;
    yield* this.goTo(5.6, z, this.K.trot * 1.1, 0.2, 4);
    yield* this.goTo(3.5 + i * 0.12, z, this.K.trot, 0.14, 4);
    for (let t = 0; t < 1 && this.turnTo(PI / 2 + (i ? -0.25 : 0.25) * one, 8) > 0.1; t += this.dt) yield;
    this.pose('sit');
    this.mark = 2;
    for (; F.at < 2; ) {
      this.see();
      yield;
    }
    yield* this.wait(i * 0.3);
    this.wear(false);
    this.joy = 1;
    for (; F.at < 3; ) {
      this.see();
      yield;
    }
    this.stage = 'in';
    this.here = null;
    this.fast = 1;
    yield* this.goTo(1.7, Z - 0.2 + i * 0.3, this.K.trot, 0.2, 4);
    yield* this.goTo(...this.want(F.end), this.K.trot, 0.2, 5);
    this.fast = 0;
    this.pose('sit');
    for (;;) {
      this.facing(this.a.P.eye, 5);
      this.see();
      yield;
    }
  }
  // ---- on the rover: in front, on the white box, with the wind in the fur that is not there
  seat(to, up = 0) {
    const n = this.m.list.filter(q => q.with).length;
    return this.a.outside.rover.at(n < 2 ? (this.i ? 0.02 : -0.05) : this.i ? 0.2 : -0.25, 0.605 + up, -1.07, to);
  }
  *ride() {
    const { a, b, K } = this,
      R = a.outside.rover,
      p = V(),
      q = V();
    yield* this.land();
    for (let t = 0; t < 5 && this.far(R.x, R.z) > 2.6; t += this.dt) {
      const e = R.at(this.i ? 1.5 : -1.5, 0, -1.6, p);
      this.travel(e.x, e.z, K.trot * 2.6, 0.3);
      this.see(null, 0);
      yield;
    }
    yield* this.land();
    // the jump up is counted from the rover, because it may be driving already
    const M = R.M.clone().invert(),
      s = b.at.clone().applyMatrix4(M),
      T = 0.8;
    if (Math.hypot(s.x, s.z) > 4) s.set(this.i ? 1.9 : -1.9, 0, -1.3);
    this.stop();
    this.pose('hang');
    b.held = true;
    this.say();
    const y0 = b.yaw;
    for (let t = 0; t < T; t += this.dt) {
      const k = Math.min(1, t / T);
      this.seat(q).applyMatrix4(M.copy(R.M).invert());
      p.lerpVectors(s, q, k);
      p.y += Math.sin(PI * k) * 0.35;
      b.at.copy(p.applyMatrix4(R.M));
      b.yaw = y0 + wrap(R.yaw + PI - y0) * soft(k);
      yield;
    }
    b.squashV -= 3;
    this.top = null;
    let wind = 0;
    for (;;) {
      this.seat(b.at);
      b.yaw = R.yaw + PI;
      b.tilt = R.pitch;
      b.lean = -R.roll;
      const v = Math.abs(R.v),
        up = R.fly;
      wind = mix(wind, v, ex(this.dt, 3));
      this.pose(up ? 'hang' : 'sit');
      b.wag = 0.5;
      this.fast = cl(v / 6, 0, 1);
      // mostly it looks ahead, sometimes back at you
      const back = up || Math.sin(this.t * 0.55 + this.i * 1.7) > 0.45 || v < 0.4;
      this.see(back ? null : R.at(this.i ? 1 : -1, 0.8, -12, p));
      this.lag.set(Math.sin(R.yaw), 0, Math.cos(R.yaw)).multiplyScalar(Math.sign(R.v) * cl(wind * 0.006, 0, 0.05));
      yield;
    }
  }
  *off() {
    const { b, a } = this,
      R = a.outside.rover,
      e = R.at(this.i ? 1.5 : -1.35, 0, -2.3, V());
    this.m.out(P => P.push(e));
    this.top = null;
    b.held = false;
    b.tilt = b.lean = 0;
    this.pose('stand');
    b.leapTo(e.x, this.ground(e.x, e.z, 9), e.z, 0.2);
    yield* this.land();
  }
  // ---- being stroked
  *fuss() {
    const { a, b, m } = this,
      P = a.P,
      h = m.hand;
    yield* this.land();
    this.stop();
    this.dream = 0;
    if (b.name !== 'sit' && b.name !== 'lie') this.pose('sit');
    let good = 0,
      quiet = 0,
      over = false,
      purr = 0;
    for (;;) {
      const dt = this.dt,
        on = h.on > 0.3;
      good = cl(good + (on ? dt * (0.35 + h.v * 0.9) : -dt * 0.25), 0, 6);
      quiet = on ? 0 : quiet + dt;
      this.joy = mix(this.joy, cl(good * 0.7, 0, 1), ex(dt, 4));
      b.wag = 0.35 + 0.65 * cl(good / 2, 0, 1);
      b.tiltHead = on ? cl(h.side * 0.5, -0.34, 0.34) : b.tiltHead * (1 - dt);
      this.see();
      if (!over) this.facing(P.eye, 5);
      if (on && (purr -= dt) < 0) {
        purr = this.who === 'dog' ? rnd(2.4, 4.5) : 1.5;
        this.say(this.who === 'dog' ? 'huff' : 'purr');
      }
      // after a while it wants its belly rubbed
      if (!over && good > 3.6 && this.area !== 'lock' && !(this.top > 0.7) && !this.onTop) {
        over = true;
        const y = b.yaw + (Math.random() < 0.5 ? 1 : -1) * (PI / 2);
        this.pose('stand');
        for (let t = 0; t < 0.9 && this.turnTo(y, 8) > 0.12; t += this.dt) yield;
        this.pose('roll');
        b.wag = 1;
      }
      if (over && quiet > 5) {
        over = false;
        good = 1;
        this.pose('stand');
        yield* this.wait(0.5);
        this.pose('sit');
      }
      yield;
    }
  }
  // ---- what it looks like
  wear(on) {
    if (on === !!this.worn) return;
    this.worn = on;
    if (this.shown) this.say('plop', { up: on });
  }
  event(k, v) {
    const { b, a, K } = this,
      s = this.area === 'out' && b.at.y - a.sc.ter.height(b.at.x, b.at.z) < 0.06,
      o = a.outside;
    if (!this.shown) return;
    if (k === 'paw' && s) this.print(v.at);
    if (k === 'leap' && s) o.dust.puff(b.at.x, b.at.z, { n: 5 + this.i * 4, v: 0.5, up: 0.5, size: 0.009, r: 0.08 });
    if (k === 'land') {
      if (s) {
        o.dust.puff(b.at.x, b.at.z, { n: 6 + this.i * 6, v: 0.55 + v * 0.3, up: 0.35 + v * 0.2, size: 0.01, r: 0.1 });
        for (const l of b.legs) this.print(b.home(l, this.eye));
      }
      a.snd.fx('paws', { near: this.near, big: K.r * 4 });
    }
  }
  print(p) {
    this.a.sc.prints.add(p.x + Math.sin(this.b.yaw) * 0.02, p.z + Math.cos(this.b.yaw) * 0.02, this.b.yaw + PI, this.K.print, false);
  }
  // face, helmet, fur in the wind
  look(dt) {
    const { b, coat, who } = this,
      u = coat.u,
      n = b.plus,
      k = ex(dt, 5),
      dog = who === 'dog',
      z = this.dream;
    this.joy = Math.max(0, this.joy - dt * 0.28);
    const j = cl(this.joy, 0, 1),
      pant = dog ? cl(this.fast * 1.1 + j * 0.45 + (b.air ? 0.2 : 0), 0, 1) * (1 - z) : 0;
    b.pant += (pant - b.pant) * ex(dt, 2.5);
    // slow blinks: that is how cats say that they like you
    if (!dog && (this.slow = (this.slow ?? 6) - dt) < -1.1) this.slow = rnd(5, 12);
    const wink = !dog && this.slow < 0 ? Math.sin((PI * -this.slow) / 1.1) : 0,
      face = dog ? [mix(mix(0.26, 0.44, j), 1, z), mix(mix(0.5, 0.92, j), 0.85, z), mix(mix(0.4, 0.14, Math.max(j, pant)), 1.5, z)] : [Math.max(z, j * 0.96, wink * 0.94), mix(0.45 + 0.5 * j, 0.55, z), 0];
    n.shut = mix(n.shut || 0, face[0], who === 'dog' ? k : ex(dt, 9));
    n.happy = mix(n.happy || 0, face[1], k);
    if (dog) n.jaw = mix(n.jaw ?? 0.3, face[2] + Math.sin(b.brP) * 0.05 * b.pant, ex(dt, 8));
    const s = b.sum;
    coat.face.shut.value = cl(Math.max(s.shut || 0, b.lid * (1 - (s.shut || 0) * 0.3)), 0, 1);
    coat.face.happy.value = cl(s.happy || 0, 0, 1);
    coat.face.gaze.value.copy(b.gaze);
    // the fur stays behind a little when it moves
    const w = u.sway.value;
    if (!b.held) this.lag.copy(b.v).multiplyScalar(-0.006).clampLength(0, 0.03);
    w.lerp(this.lag, ex(dt, 9));
    // the helmet goes on with a small bounce
    const on = this.worn ? 1 : 0;
    this.helmV += ((on - this.helm) * 260 - this.helmV * 17) * dt;
    this.helm += this.helmV * dt;
    const c = cl(this.helm, 0, 1.2);
    this.bowl.visible = c > 0.05;
    if (this.bowl.visible) {
      const M = this.bowl.matrix.copy(this.headBone);
      M.multiply(m1.makeTranslation(this.mid.x, this.mid.y, this.mid.z)).multiply(m1.makeScale(c, c, c));
      this.bowl.matrixWorldNeedsUpdate = true;
    }
    u.fold.value = mix(1, 0.62, cl(c, 0, 1));
    const l = u.lamp.value;
    if (c > 0.05) {
      v1.set(...this.K.lamp).applyMatrix4(this.headBone);
      l.set(v1.x, v1.y, v1.z, this.K.bowl[1] * this.K.size * 1.7);
      const s = 0.42 * cl(c, 0, 1) * (1 - 0.5 * cl(u.sunK.value, 0, 1));
      u.lampC.value.set(1.5, 1.2, 0.92).multiplyScalar(s);
    } else l.w = 0;
  }
  // the light where it stands. it changes softly, not in one picture
  light(air) {
    const { a, b, coat } = this,
      sc = a.sc,
      S = sc.S,
      q = this.day,
      k = this.lit === null ? 1 : 1 - Math.exp(-Math.max(0, a.time - this.lit) * 7),
      done = sun => {
        coat.u.cube.value.forEach((c, i) => c.lerp(q[i], k));
        coat.u.sunK.value = mix(coat.u.sunK.value, sun, k);
        this.lit = a.time;
      },
      x = b.at.x,
      y = b.at.y + this.K.high * 0.5,
      z = b.at.z,
      out = this.area === 'out';
    coat.u.env.value = (out ? S.envOut : S.envIn).value;
    if (!out) {
      air.at(x, y, z, q, sc.warm, S.winC.value);
      const am = S.amber.value;
      if (am > 0 && x > 2.6) {
        const dx = 4.78 - x,
          dy = 2.26 - y,
          dz = Z - z,
          r = dx * dx + dy * dy + dz * dz,
          n = Math.sqrt(r);
        [dx, -dx, dy, -dy, dz, -dz].forEach((d, i) => {
          const k = am * 0.34 * (Math.max(0, d / n) / (r + 0.12) + 0.1);
          q[i].x += k;
          q[i].y += k * 0.42;
          q[i].z += k * 0.06;
        });
      }
      return done(S.sunHere.value);
    }
    const f = S.fillC.value,
      e = S.earC.value,
      E = S.earD.value,
      s = S.sunC.value,
      D = S.sunD.value,
      sun = D.y > -0.01 ? sc.ter.lit(x, z, Math.max(0, b.at.y - sc.ter.height(x, z)) + 0.2, S.sunT.value, D.x < 0 ? 1 : -1) : 0,
      back = Math.max(0, D.y) * sun;
    SIDES.forEach(([nx, ny, nz], i) => {
      const sky = 0.56 + 0.44 * ny,
        ea = Math.max(0, nx * E.x + ny * E.y + nz * E.z) * 0.85 * sky,
        fi = (0.6 + 0.4 * ny) * 1.9 * sky,
        // light that comes back from the bright ground
        gr = back * (0.075 - 0.06 * ny) * 1.6;
      q[i].set(f.x * fi + e.x * ea + s.x * gr, f.y * fi + e.y * ea + s.y * gr, f.z * fi + e.z * ea + s.z * gr);
    });
    S.lampP.value.forEach((l, j) => {
      if (l.w <= 0) return;
      const dx = l.x - x,
        dy = l.y - y,
        dz = l.z - z,
        r = dx * dx + dy * dy + dz * dz;
      if (r > 400) return;
      const n = Math.sqrt(r),
        k = (l.w / (r + 0.12)) * Math.max(0, 1 - r / 900) * sc.warm * 0.6,
        c = S.lampC.value[j];
      [dx, -dx, dy, -dy, dz, -dz].forEach((d, i) => {
        const w = k * cl((d / n + 0.35) / 1.35, 0, 1);
        q[i].x += c.x * w;
        q[i].y += c.y * w;
        q[i].z += c.z * w;
      });
    });
    done(sun);
  }
  // before every picture: how big it is on the screen decides how much work it is worth
  draw(cam, HH, level, air) {
    const { a, b, coat, K, m } = this,
      p = v1.copy(b.at),
      out = a.P.area === 'out';
    p.y += K.high * 0.5;
    const d = p.distanceTo(cam.position),
      px = (2 * Math.tan((cam.fov * PI) / 360)) / HH,
      h = K.high / (d * px);
    // hidden behind a wall
    let see = h > 5;
    if (see && out && this.area === 'room' && !m.film) see = cam.position.z < -1.3 || cam.position.x < -2.95;
    if (see && this.area === 'lock' && !m.film) see = out ? m.doorOut.k > 0 : m.doorIn.k > 0;
    if (see && !out && this.area === 'out') see = b.at.z < -1.2 || b.at.x < -3;
    this.shown = see;
    // in front of you?
    const q = v2.copy(p).applyMatrix4(cam.matrixWorldInverse),
      t = Math.tan((cam.fov * PI) / 360),
      r = K.high * 1.1,
      view = q.z < r && Math.abs(q.y) < -q.z * t * 1.05 + r * 1.3 && Math.abs(q.x) < -q.z * t * cam.aspect * 1.05 + r * 1.4,
      cast = out && see && d < 12;
    coat.group.visible = see && (view || cast);
    const all = coat.group.children;
    for (const c of all) if (c !== coat.dark && c !== this.bowl) c.visible = view;
    this.bowl.visible = view && this.helm > 0.05;
    coat.dark.visible = see;
    if (!coat.group.visible) return;
    this.light(air);
    coat.u.px.value = px;
    const less = [1, 0.62, 0.4][level] * m.speed;
    coat.detail((6 + h / 13) * (0.35 + 0.65 * less), h * h * 0.14 * less + 900);
    // the dark place under it
    const fl = this.flat,
      floor = this.area !== 'out' || (b.at.x < 7 && Math.abs(b.at.z - Z) < 0.9),
      y = b.air ? (b.aim && b.v.y < 0 ? b.aim.y : 0) : b.at.y,
      up = cl(1 - (b.at.y - y) * 2.4, 0, 1);
    fl.visible = view && floor && !b.held && d < 9 && !this.onTop;
    if (!fl.visible) return;
    const U = fl.material.uniforms,
      low = cl(-(b.sum.hy || 0) * 2, 0, 1),
      L = b.unit * K.size * (this.i ? 1.9 : 2.1);
    fl.position.set(b.at.x, y + 0.004, b.at.z);
    fl.scale.setScalar(L * 5);
    U.at.value.set(b.at.x, b.at.z, Math.sin(b.yaw), Math.cos(b.yaw));
    U.len.value.set(L * mix(0.62, 0.9, low), L * mix(1.05, 1.15, low));
    U.k.value = up * mix(0.7, 1, low);
    b.legs.forEach((l, i) => {
      const w = coat.bone[l.c];
      v2.copy(l.rest).applyMatrix4(w);
      U.paws.value[i].set(v2.x, v2.z, cl(1 - (v2.y - y - l.rest.y * K.size) * 14, 0, 1) * up, L * 0.32);
    });
  }
}
const SIDES = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ],
  v1 = V(),
  v2 = V(),
  m1 = new THREE.Matrix4();
