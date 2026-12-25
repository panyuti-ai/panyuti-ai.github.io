// You. Nobody sees you in the scene itself, because you are behind your own eyes. But the sun throws your shadow on the ground, and
// the golden visor of the helmet in the room shows who stands in front of it (visor.js).
//
// The suit comes from Blender (suit/), as one small file: what the commanders of Apollo 15 to 17 wore. Its steps are not recorded.
// The boots stay where they stand, and knees, hips, back and arms follow them.
import * as THREE from 'three';
import { read } from './fur.js';
import { CAST, SELF } from './light.js';
import { cl, mix, soft, wrap, ex } from './moves.js';
const V = (...q) => new THREE.Vector3(...q),
  Q = () => new THREE.Quaternion(),
  PI = Math.PI,
  ss = (a, b, x) => soft(cl((x - a) / (b - a), 0, 1)),
  E = new THREE.Euler(),
  // up: nose up, left: to its left, lean: right side up
  turn = (q, up, left, lean = 0) => q.setFromEuler(E.set(up, left, lean, 'YXZ'));
const BONES = 15;
// the file has the real size of the suit. the house was built for eyes that are 1.55 m above the ground
const BIG = 0.926,
  EYE = 1.55,
  EYES = V(0, 1.678, -0.03),
  HIGH = 0.139, // from the ground to the ankle
  BALL = 0.125, // from the ankle to the place where a boot rolls over
  HEEL = 0.07, // and back to the heel
  WIDE = 0.118, // half of the way between the boots
  EASE = 0.5, // who stands still is turned a little to the side, so that the shadow shows the backpack, too
  G = 1.62;
const PULL = `attribute vec4 bi,bw; uniform mat4 bone[${BONES}]; mat4 pull(){ return bone[int(bi.x+.5)]*bw.x+bone[int(bi.y+.5)]*bw.y+bone[int(bi.z+.5)]*bw.z; }`,
  DARK_V = `${PULL} void main(){ gl_Position=projectionMatrix*viewMatrix*(pull()*vec4(position,1.)); }`,
  SEEN_V = `${PULL} attribute vec4 col; attribute vec2 how; varying vec4 vC; varying vec2 vH; varying vec3 vN,vP; void main(){ mat4 B=pull(); vec4 w=B*vec4(position,1.); vP=w.xyz; vN=mat3(B)*normal; vC=vec4(col.rgb*col.rgb*(col.rgb*.305+.695),col.a); vH=how; gl_Position=projectionMatrix*viewMatrix*w; }`,
  // light from six sides, measured at your boots and at your head (air.js)
  SEEN_F = `varying vec4 vC; varying vec2 vH; varying vec3 vN,vP; uniform samplerCube env; uniform vec3 low[6],top[6]; uniform vec2 from;
vec3 six(vec3 n,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,vec3 f){ vec3 q=n*n; return q.x*(n.x>0.?a:b)+q.y*(n.y>0.?c:d)+q.z*(n.z>0.?e:f); }
void main(){ vec3 N=normalize(vN), E=normalize(cameraPosition-vP); if(dot(N,E)<0.) N=normalize(N-1.02*dot(N,E)*E); float k=clamp((vP.y-from.x)*from.y,0.,1.), rough=vH.x, metal=vH.y;
 vec3 L=mix(six(N,low[0],low[1],low[2],low[3],low[4],low[5]),six(N,top[0],top[1],top[2],top[3],top[4],top[5]),k)*vC.a;
 float nv=clamp(dot(N,E),0.,1.), fr=.04+(max(1.-rough,.04)-.04)*pow(1.-nv,5.), li=dot(L,vec3(.3,.6,.1));
 vec3 s=min(textureLod(env,reflect(-E,N),rough*7.).rgb,vec3(24.))*clamp(li*3.+.06,0.,1.);
 gl_FragColor=vec4(vC.rgb*L*(1.-metal)+s*mix(vec3(fr),vC.rgb*(.75+.25*fr),metal),1.); }`;
// a frame for a piece of a limb: which way it points, and which way is its front
const X1 = V(),
  Y1 = V(),
  Z1 = V(),
  frame = (dir, front, m) => {
    Y1.copy(dir).negate();
    Z1.copy(front).addScaledVector(Y1, -front.dot(Y1)).negate();
    if (Z1.lengthSq() < 1e-8) Z1.set(0, 0, 1).addScaledVector(Y1, -Y1.z);
    Z1.normalize();
    X1.crossVectors(Y1, Z1);
    return m.makeBasis(X1, Y1, Z1);
  };
const M1 = new THREE.Matrix4(),
  M2 = new THREE.Matrix4(),
  T1 = V(),
  T2 = V(),
  T3 = V(),
  T4 = V(),
  ONE = V(1, 1, 1),
  FRONT = V(0, 0, -1);
export class Suit {
  constructor(file, S) {
    const f = read(file),
      I = (this.id = Object.fromEntries(f.bones.map((b, i) => [b[0], i]))),
      n = f.n,
      four = (k, T, k2) => {
        const a = f.part(k, T),
          b = k2 && f.part(k2, T),
          o = new Uint8Array(n * 4);
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < 3; j++) o[i * 4 + j] = a[i * 3 + j];
          if (b) o[i * 4 + 3] = b[i * 3];
        }
        return o;
      },
      g = new THREE.BufferGeometry(),
      nor = f.part('nor', Float32Array),
      n8 = new Int8Array(n * 4),
      how = f.part('how', Uint8Array),
      h2 = new Uint8Array(n * 2);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) n8[i * 4 + j] = Math.round(nor[i * 3 + j] * 1.27);
      h2[i * 2] = how[i * 3 + 1];
      h2[i * 2 + 1] = how[i * 3 + 2];
    }
    g.setAttribute('position', new THREE.BufferAttribute(f.part('pos', Float32Array), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n8, 4, true));
    g.setAttribute('col', new THREE.BufferAttribute(four('col', Uint8Array, 'how'), 4, true));
    g.setAttribute('how', new THREE.BufferAttribute(h2, 2, true));
    g.setAttribute('bi', new THREE.BufferAttribute(four('bi', Uint8Array), 4));
    g.setAttribute('bw', new THREE.BufferAttribute(four('bw', Uint8Array), 4, true));
    g.setIndex(new THREE.BufferAttribute(f.part('tri', Uint16Array), 1));
    this.bone = Array.from({ length: BONES }, () => new THREE.Matrix4());
    const six = () => ({ value: Array.from({ length: 6 }, () => V(0.4, 0.4, 0.4)) }),
      u = (this.u = { bone: { value: this.bone }, env: S.envIn, low: six(), top: six(), from: { value: new THREE.Vector2(0.3, 1) } }),
      add = (vs, fs, layer, o) => {
        const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, ...o }));
        m.frustumCulled = m.visible = false;
        m.matrixAutoUpdate = false;
        m.layers.set(layer);
        this.group.add(m);
        return m;
      };
    this.group = new THREE.Group();
    this.group.name = 'you';
    // what the sun sees, and what the visor sees
    this.dark = add(DARK_V, 'void main(){}', CAST, { colorWrite: false, side: THREE.DoubleSide });
    this.dark.material.allowOverride = false;
    this.seen = add(SEEN_V, SEEN_F, SELF, {});
    // the bones as they were built, and as they are now
    const H = (this.h = f.bones.map(b => V(...b[2]).multiplyScalar(BIG)));
    this.p = H.map(h => h.clone());
    this.q = H.map(Q);
    this.up = f.bones.map(b => b[1]);
    const limb = (a, b, c) => {
      const d1 = V().subVectors(H[b], H[a]),
        d2 = V().subVectors(H[c], H[b]),
        l = { a, b, c, l1: d1.length(), l2: d2.length() };
      l.r1 = frame(d1.normalize(), FRONT, new THREE.Matrix4()).invert();
      l.r2 = frame(d2.normalize(), FRONT, new THREE.Matrix4()).invert();
      return l;
    };
    this.legs = ['L', 'R'].map(k => limb(I['leg' + k], I['shin' + k], I['foot' + k]));
    this.arms = ['L', 'R'].map(k => limb(I['arm' + k], I['fore' + k], I['hand' + k]));
    // the boots. at: where one stands, a: where its ankle is now
    this.boots = [-1, 1].map(side => ({ side, at: V(), a: V(), from: V(), to: V(), yaw: 0, pitch: 0, down: true, k: 0, d: 0, toe: 0 }));
    this.palm = [V(), V()];
    this.eye = V();
    this.at = V();
    this.was = V(1e9, 0, 0);
    this.v = V();
    this.yaw = 0;
    this.t = this.run = this.foot = this.foot2 = this.own = this.still = 0;
    this.fw = 1;
    // numbers that move softly to their next value
    this.s = { lean: 0.1, sink: 0.03, out: 0, fold: 0, sl: 0, sr: 0, twist: 0, roll: 0, head: 0, ease: 0 };
  }
  // ---- once for every picture. how: a place that is not on your own two feet, see outdoors.js
  step(P, dt, how) {
    const out = P.area === 'out',
      e = P.eye,
      s = this.s;
    this.t += dt;
    const far = Math.hypot(e.x - this.was.x, e.z - this.was.z);
    this.was.copy(e);
    if (how) {
      this.on = true;
      if (how.golf) this.golf(how, dt);
      else this.sit(how, dt);
      this.fresh = true;
      return this.show(out);
    }
    this.sat = false;
    const walk = P.mode === 'walk',
      g = walk ? P.pos.y : P.floor(e.x, e.z, e.y - 1.2),
      high = e.y - g;
    // while the eyes fly somewhere, somebody with legs of this length could still be under them, or not
    this.on = walk || (high > 0.62 && high < 1.95);
    if (!this.on) {
      this.fresh = true;
      return this.show(out);
    }
    if (far > 1.2 || this.fresh) this.land(P, e, g);
    // where you are, and how fast
    if (walk) this.v.copy(P.vel);
    else {
      const k = ex(dt, 14);
      if (dt > 0) this.v.lerp(T1.set((e.x - this.at.x) / dt, 0, (e.z - this.at.z) / dt), k);
    }
    this.at.set(e.x, g, e.z);
    const sp = Math.hypot(this.v.x, this.v.z),
      dir = sp > 0.12 ? Math.atan2(-this.v.x, -this.v.z) : P.yaw;
    this.hips(P, dt, sp, dir);
    this.change(walk && P.air && (P.big || !(sp > 0.5)) ? 'fly' : sp > 0.5 ? 'gait' : 'stay', P);
    if (this.way === 'fly') this.fly(P, dt, sp);
    else if (this.way === 'gait') this.gait(P, dt, sp, walk);
    else this.stay(P, dt);
    // the rest of the body
    const deep = cl(1.5 - high, 0, 0.8),
      f0 = T1.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)),
      off = this.boots.map(b => (b.a.x - this.at.x) * f0.x + (b.a.z - this.at.z) * f0.z),
      up = walk && P.air ? Math.min(1, (P.airT || 0) * 3) * (P.big ? 1 : 0.35) : 0,
      k = ex(dt, 7),
      k2 = ex(dt, 11),
      to = (n, v, q = k) => (s[n] += (v - s[n]) * q),
      br = Math.sin(this.t * 1.5),
      still = 1 - cl(sp / 0.6, 0, 1);
    to('lean', 0.085 + Math.min(0.17, sp * 0.034) * (1 - up * 0.5) * this.fw + Math.max(0, -P.pitch) * 0.2 + deep * 0.62 - up * 0.05);
    to('sink', 0.03 + Math.min(0.045, sp * 0.024) - up * 0.015);
    // the suit is blown up like a balloon. it holds the arms away from the body, and bends them
    to('ease', this.eased ? 1 : 0, ex(dt, 4));
    to('out', 0.16 + s.ease * 0.14 + up * 0.5 + Math.min(0.06, sp * 0.02) + deep * 0.1, ex(dt, 5));
    to('fold', 0.4 + s.ease * 0.4 + Math.min(0.2, sp * 0.05) + up * 0.05);
    to('sl', cl(off[1] * 0.85, -0.42, 0.42) + up * 0.3 + deep * 0.3, k2);
    to('sr', cl(off[0] * 0.85, -0.42, 0.42) + up * 0.24 + deep * 0.3, k2);
    to('twist', cl((off[1] - off[0]) * 0.16, -0.16, 0.16), k2);
    to('roll', cl(((this.boots[1].down ? 1 : 0) - (this.boots[0].down ? 1 : 0)) * 0.03 * Math.min(1, sp), -0.03, 0.03));
    to('head', cl(P.pitch * 0.8, -0.75, 0.6), ex(dt, 14));
    const look = wrap(P.yaw - this.yaw),
      body = {
        eye: this.eye.set(e.x, e.y - s.sink, e.z),
        yaw: this.yaw + s.twist,
        chest: this.yaw + look * mix(0.5, 0.2, s.ease) - s.twist * 0.8,
        head: this.yaw + cl(look, -1.25, 1.25),
        up: s.head,
        lean: s.lean + br * 0.006 * still,
        hip: s.lean * (0.35 + deep * 0.7),
        roll: s.roll + Math.sin(this.t * 0.43) * 0.012 * still,
        out: s.out + br * 0.008,
        fold: [s.fold, s.fold - s.ease * 0.25],
        swing: [s.sl + s.ease * 0.12, s.sr],
      };
    this.pose(body);
    // a boot in the air is where the leg can take it, but not below the edge of a step
    let low = false;
    this.legs.forEach((l, i) => {
      const { a, down } = this.boots[i];
      if (down) return;
      a.copy(this.p[l.c]);
      const y = this.ground(P, a) + HIGH - 0.03;
      if (a.y > y) return;
      a.y = y;
      low = true;
    });
    if (low) this.pose(body);
    this.show(out);
  }
  show(out) {
    this.dark.visible = this.on && out && !this.hide;
  }
  // from walking to standing, or into the air and back: what a boot was doing ends here, and it goes on from where it is
  change(way, P) {
    const was = this.way;
    if (way === was) return;
    this.way = way;
    for (const b of this.boots) {
      if (was === 'fly') {
        b.at.copy(b.a);
        b.at.y = this.ground(P, b.at);
        b.down = true;
        b.toe = 0;
        this.stand(b);
      } else if (!b.down) this.lift(b);
      if (way !== 'fly') continue;
      this.lift(b);
      b.from.sub(this.at);
    }
  }
  // put both boots down here, at once
  land(P, e, g) {
    this.fresh = false;
    this.way = 'stay';
    this.eased = true;
    this.s.ease = 1;
    this.yaw = P.yaw + EASE;
    this.at.set(e.x, g, e.z);
    this.v.set(0, 0, 0);
    this.run = this.own = 0;
    this.foot = P.foot;
    for (const b of this.boots) {
      this.home(b, b.at);
      b.at.y = this.ground(P, b.at);
      b.yaw = this.yaw - b.side * 0.1;
      b.down = true;
      b.pitch = b.toe = 0;
      this.stand(b);
    }
  }
  ground(P, p) {
    const h = P.floor(p.x, p.z, this.at.y);
    // a boot does not reach for the top of a rock, or for the bottom of a hole
    return cl(h, this.at.y - 0.22, this.at.y + 0.22);
  }
  // where a boot belongs when you stand
  home(b, to) {
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      z = 0.045 + b.side * 0.018,
      x = b.side * (this.eased ? 0.17 : WIDE);
    return to.set(this.at.x + c * x + s * z, 0, this.at.z - s * x + c * z);
  }
  // hips look where you go. when you go backwards, they still look forward. half a second after the last step you stand at ease
  hips(P, dt, sp, dir) {
    this.still = sp > 0.3 || P.air ? 0 : this.still + dt;
    if (sp > 0.3) {
      this.eased = false;
      let d = wrap(dir - P.yaw);
      if (Math.abs(d) > PI * 0.56) d = wrap(d + PI);
      this.yaw += wrap(P.yaw + d * 0.6 - this.yaw) * ex(dt, 7);
      this.turning = false;
      return;
    }
    if (!this.eased && this.still > 0.5) this.eased = this.turning = true;
    const d = wrap(P.yaw + (this.eased ? EASE : 0) - this.yaw);
    if (Math.abs(d) > 0.75) this.turning = true;
    if (this.turning) {
      this.yaw += cl(d * 6, -3.4, 3.4) * dt;
      if (Math.abs(d) < 0.08) this.turning = false;
    }
    // the neck does not go further
    const n = wrap(P.yaw - this.yaw);
    if (Math.abs(n) > 1.5) this.yaw += n - Math.sign(n) * 1.5;
  }
  // a boot that stands: the heel comes up when the body is already far ahead. when you go backwards, the toes do. so it rolls over its
  // front or over its heel, and never into the ground
  stand(b, ahead = 0, reach = 1) {
    const { fw } = this;
    b.pitch = (fw > 0 ? -0.72 : -0.42) * fw * soft(cl((ahead - 0.14) / (reach - 0.14), 0, 1)) + b.toe;
    const s = Math.sin(b.yaw),
      c = Math.cos(b.yaw),
      l = b.pitch < 0 ? BALL : -HEEL,
      up = Math.sin(b.pitch),
      f = l * (1 - Math.cos(b.pitch)) - HIGH * up;
    b.a.set(b.at.x - s * f, b.at.y + HIGH * Math.cos(b.pitch) - l * up, b.at.z - c * f);
  }
  lift(b) {
    b.from.copy(b.a);
    b.p0 = b.pitch;
    b.y0 = b.yaw;
    b.down = false;
    b.k = b.d = 0;
    b.toY = b.at.y;
  }
  // a boot on its way to b.to: up a step early and down a step late, so that it goes over the edge and not through it.
  // q: how far along the ground, k: how much of the time
  swing(P, b, dt, q, k, arc) {
    b.toY += (b.to.y - b.toY) * ex(dt, 22);
    const y = b.toY + HIGH,
      d = y - b.from.y;
    b.a.lerpVectors(b.from, b.to, q);
    b.a.y = b.from.y + d * soft(d > 0 ? Math.min(1, k * 2.6) : Math.max(0, k * 2 - 1)) + Math.sin(PI * Math.pow(k, 0.8)) * arc;
    b.a.y = Math.max(b.a.y, this.ground(P, b.a) + HIGH - 0.03);
  }
  // ---- walking, and the long hops you make outside. player.js says when a boot is right under you (P.foot), here is what happens in between
  gait(P, dt, sp, walk) {
    const out = P.area === 'out',
      len = out ? 0.78 + sp * 0.16 : 0.68;
    let foot = P.foot,
      rest,
      then = len;
    const hop = out && sp > 1.1 && !P.calm && walk;
    if (!walk) {
      if ((this.own += sp * dt) > len) {
        this.own = 0;
        this.foot2 ^= 1;
      }
      foot = this.foot2;
      rest = len - this.own;
    } else if (P.air) rest = sp * this.fall(P);
    else {
      rest = Math.max(0, len - (P.stride || 0));
      if (hop) then = (sp * 2 * (0.2 + sp * 0.085)) / G;
    }
    this.run += sp * dt;
    if (foot !== this.foot) {
      this.foot = foot;
      this.run = 0;
    }
    const dx = this.v.x / sp,
      dz = this.v.z / sp,
      s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      // 1: you go forward, -1: backwards. then the steps are shorter behind you, and the toes touch the ground first
      fw = (this.fw += (cl(-dx * s - dz * c, -1, 1) - this.fw) * ex(dt, 10)),
      ahead = cl(fw, 0, 1),
      front = Math.min(0.34, 0.2 + sp * 0.08) * mix(1.1, 1, ahead),
      back = Math.min(0.46, 0.3 + sp * 0.09) * mix(0.62, 1, ahead),
      roll = mix(0.3, 0.9, ahead),
      touch = fw > 0 ? 0.2 * fw : 0.24 * fw;
    this.boots.forEach((b, i) => {
      const mine = i === foot,
        left = (mine ? rest + then : rest) - front;
      if (b.down) {
        const past = (this.at.x - b.at.x) * dx + (this.at.z - b.at.z) * dz;
        b.toe *= Math.exp((-sp * dt) / 0.07);
        this.stand(b, past, back);
        if ((mine ? past > back : past > -0.05 && left > 0.1) || Math.hypot(this.at.x - b.at.x, this.at.z - b.at.z) > 0.75) this.lift(b);
        else return;
      }
      b.d += sp * dt;
      const k = cl(b.d / (b.d + Math.max(left, 0.001)), 0, 1),
        far = b.d + left,
        q = mix(soft(k), k, cl((far - 1) / 3, 0, 0.8));
      // where it is going to stand
      b.to.set(this.at.x + dx * (left + front) + c * b.side * WIDE * 0.9, 0, this.at.z + dz * (left + front) - s * b.side * WIDE * 0.9);
      b.to.y = this.ground(P, b.to);
      b.yaw += wrap(this.yaw - b.side * 0.06 - b.yaw) * ex(dt, 9);
      if (left <= 0.012) {
        b.at.copy(b.to);
        b.down = true;
        b.toe = touch;
        this.stand(b);
        return;
      }
      this.swing(P, b, dt, q, k, Math.min(0.2, 0.05 + sp * 0.045));
      b.pitch =
        k < 0.2
          ? mix(b.p0, -roll, soft(k / 0.2))
          : k < 0.66
            ? mix(-roll, -0.05, soft((k - 0.2) / 0.46))
            : mix(-0.05, touch, soft((k - 0.66) / 0.34));
    });
  }
  // how long until you are down again
  fall(P) {
    const h = Math.max(0, P.pos.y - P.floor(P.pos.x, P.pos.z, P.pos.y)),
      v = P.vel.y;
    return (v + Math.sqrt(Math.max(0, v * v + 2 * G * h))) / G;
  }
  // ---- standing. a boot that is not where it belongs makes a small step, one after the other
  stay(P, dt) {
    this.run = 0;
    this.fw += (1 - this.fw) * ex(dt, 4);
    this.foot = P.foot;
    this.boots.forEach((b, i) => {
      const o = this.boots[1 - i],
        h = this.home(b, b.to),
        y = this.yaw - b.side * 0.1;
      if (b.down) {
        b.toe *= Math.exp(-dt * 12);
        const d = Math.hypot(h.x - b.at.x, h.z - b.at.z);
        this.stand(b);
        if (!o.down || (d < 0.1 && Math.abs(wrap(y - b.yaw)) < 0.42)) return;
        this.lift(b);
      }
      b.k = Math.min(1, b.k + dt / 0.36);
      h.y = this.ground(P, h);
      const q = soft(b.k);
      b.yaw = b.y0 + wrap(y - b.y0) * q;
      this.swing(P, b, dt, q, b.k, 0.05);
      b.pitch = b.p0 * (1 - q) - Math.sin(PI * b.k) * 0.22;
      if (b.k === 1) {
        b.at.copy(h);
        b.down = true;
        b.toe = 0;
        this.stand(b);
      }
    });
  }
  // ---- a real jump: the legs come up a little, one more than the other, and reach for the ground in time
  fly(P, dt, sp) {
    const t = P.airT || 0,
      r = this.fall(P),
      q = t / (t + r + 1e-3),
      up = Math.sin(PI * q) * ss(0, 0.5, t + r),
      k = ss(0, 0.3, t),
      s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      wide = Math.min(0.2, sp * 0.09) * up;
    this.run = 0;
    this.foot = P.foot;
    for (const b of this.boots) {
      const lead = b.side > 0 ? 1 : -1,
        x = b.side * (WIDE + 0.035 * up),
        z = 0.045 - lead * (0.07 * up + wide) + 0.09 * up,
        hx = c * x + s * z,
        hz = -s * x + c * z;
      // from: how it stood under you when you left
      b.a.set(mix(b.from.x, hx, k), mix(b.from.y, HIGH, k) + (lead > 0 ? 0.17 : 0.09) * up, mix(b.from.z, hz, k)).add(this.at);
      b.yaw += wrap(this.yaw - b.side * 0.1 - b.yaw) * ex(dt, 6);
      b.pitch = mix(mix(b.p0, -0.55, k), 0.06, ss(0.55, 0.97, q));
    }
  }
  // ---- not on your own feet. M: what you sit on, eye: your eyes seen from there, feet, hands: where they are
  sit(o, dt) {
    const s = this.s,
      k = ex(dt, 9);
    if (!this.sat) {
      // boots and hands go on from where they are
      this.sat = true;
      M2.copy(o.M).invert();
      this.boots.forEach((b, i) => {
        b.a.applyMatrix4(M2);
        b.yaw = wrap(b.yaw - Math.atan2(o.M.elements[8], o.M.elements[10]));
        this.palm[i].copy(this.p[this.arms[i].c]).applyMatrix4(M2);
      });
    }
    s.lean += ((o.lean ?? -0.12) - s.lean) * k;
    this.boots.forEach((b, i) => {
      b.a.lerp(T1.fromArray(o.feet[i]), k);
      b.yaw += wrap(b.side * -0.06 - b.yaw) * k;
      b.pitch += ((o.toe ?? 0.12) - b.pitch) * k;
      if (o.hands) this.palm[i].lerp(o.hands[i], k);
    });
    this.pose({
      eye: this.eye.fromArray(o.eye),
      yaw: 0,
      chest: cl(o.yaw * 0.25, -0.4, 0.4),
      head: cl(o.yaw, -1.3, 1.3),
      up: cl(o.up * 0.8, -0.7, 0.6),
      lean: s.lean + Math.sin(this.t * 1.5) * 0.006,
      hip: -0.05,
      roll: 0,
      out: 0.1,
      fold: [0.3, 0.3],
      swing: [0.4, 0.4],
      hands: o.hands && this.palm,
      M: o.M,
    });
  }
  // beside the ball, both hands at the club. at: where you stand, grip: the upper end of the club, turn: how far it swings
  golf(o, dt) {
    const s = Math.sin(o.yaw),
      c = Math.cos(o.yaw);
    this.s.twist += (o.turn * 0.3 - this.s.twist) * ex(dt, 14);
    for (const b of this.boots) {
      const x = b.side * 0.2,
        z = 0.06;
      b.yaw = o.yaw - b.side * 0.18;
      b.at.set(o.at[0] + c * x + s * z, o.at[1], o.at[2] - s * x + c * z);
      b.toe = 0;
      this.stand(b);
    }
    this.pose({
      eye: this.eye.set(o.at[0], o.at[1] + EYE - 0.09, o.at[2]),
      yaw: o.yaw + this.s.twist * 0.5,
      chest: o.yaw + this.s.twist,
      head: o.yaw,
      up: -0.45,
      lean: 0.3,
      hip: 0.2,
      roll: 0,
      out: 0.05,
      fold: [0.2, 0.2],
      swing: [0.5, 0.5],
      hands: [o.grip, o.grip],
    });
  }
  // ---- from these numbers to bones
  pose(o) {
    const { h, p, q, id: I } = this,
      hang = (b, up, left, lean) => {
        const a = this.up[b];
        turn(q[b], up, left, lean).premultiply(q[a]);
        return p[b].subVectors(h[b], h[a]).applyQuaternion(q[a]).add(p[a]);
      };
    turn(q[I.head], o.up - o.lean * 0.25, o.head, 0);
    turn(q[I.chest], -o.lean, o.chest, o.roll);
    turn(q[I.hips], -o.hip, o.yaw, -o.roll);
    p[I.head].copy(EYES).multiplyScalar(BIG).sub(h[I.head]).applyQuaternion(q[I.head]).negate().add(o.eye);
    p[I.chest].subVectors(h[I.chest], h[I.head]).applyQuaternion(q[I.chest]).add(p[I.head]);
    p[I.hips].subVectors(h[I.hips], h[I.chest]).applyQuaternion(q[I.hips]).add(p[I.chest]);
    this.legs.forEach((l, i) => {
      const b = this.boots[i];
      p[l.a].subVectors(h[l.a], h[I.hips]).applyQuaternion(q[I.hips]).add(p[I.hips]);
      const w = o.yaw + wrap(b.yaw - o.yaw) * 0.6 - b.side * 0.08;
      this.reach(l, b.a, T3.set(-Math.sin(w), 0.25, -Math.cos(w)));
      turn(q[l.c], b.pitch, b.yaw, 0);
    });
    this.arms.forEach((l, i) => {
      const side = i ? 1 : -1;
      hang(l.a, o.swing[i], 0, side * (o.out - 0.1));
      const to = o.hands?.[i];
      if (to) {
        p[l.a].subVectors(h[l.a], h[I.chest]).applyQuaternion(q[I.chest]).add(p[I.chest]);
        // elbows point down and out
        const w = o.chest;
        this.reach(l, to, T3.set(Math.sin(w) * 0.2 - Math.cos(w) * side * 0.75, 0.55, Math.cos(w) * 0.2 + Math.sin(w) * side * 0.75), true);
        q[l.c].copy(q[l.b]);
        return;
      }
      hang(l.b, o.fold[i], 0, 0);
      hang(l.c, 0, 0, 0);
    });
    for (let i = 0; i < BONES; i++) {
      const m = this.bone[i];
      m.compose(p[i], q[i], ONE)
        .multiply(M1.makeTranslation(-h[i].x, -h[i].y, -h[i].z))
        .multiply(M1.makeScale(BIG, BIG, BIG));
      if (o.M) m.premultiply(o.M);
    }
  }
  // two pieces of a limb that end where they should. front: the side the knee points to. an arm folds the other way round
  reach(l, to, front, arm) {
    const { p, q } = this,
      a = p[l.a],
      u = T1.subVectors(to, a),
      d = cl(u.length(), Math.abs(l.l1 - l.l2) + 0.02, (l.l1 + l.l2) * 0.9985);
    u.normalize();
    const x = cl((l.l1 * l.l1 + d * d - l.l2 * l.l2) / (2 * l.l1 * d), -1, 1),
      f = T2.copy(front).addScaledVector(u, -front.dot(u)).normalize();
    p[l.b]
      .copy(a)
      .addScaledVector(u, x * l.l1)
      .addScaledVector(f, Math.sqrt(1 - x * x) * l.l1 * (arm ? -1 : 1));
    p[l.c].copy(a).addScaledVector(u, d);
    const s = T4.subVectors(p[l.b], a).normalize();
    q[l.a].setFromRotationMatrix(M2.multiplyMatrices(frame(s, f, M1), l.r1));
    s.subVectors(p[l.c], p[l.b]).normalize();
    q[l.b].setFromRotationMatrix(M2.multiplyMatrices(frame(s, f, M1), l.r2));
  }
}
