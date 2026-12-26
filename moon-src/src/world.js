// A small box of building blocks. The same code runs twice: once to work out the light, once in the browser.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { THREE };
export const rng = s => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const C = new THREE.Color();
export const lin = h => {
  if (Array.isArray(h)) return h;
  C.set(h);
  return [C.r, C.g, C.b];
};
export const mul = (a, k) => a.map(v => v * k);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const M = THREE.Matrix4,
  tmpV = V(),
  tmpN = V(),
  nm = new THREE.Matrix3();
export const place = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new M().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz));

// one big picture that holds every sign, label and window
export class Atlas {
  constructor(size = 4096) {
    this.size = size;
    this.y = 0;
    this.rows = [];
    this.list = [];
  }
  add(w, h, draw) {
    const p = 6,
      W = w + p * 2,
      H = h + p * 2,
      s = this.size;
    let q = null;
    for (const f of this.rows) if (f.x + W <= s && f.h >= H && (!q || f.h < q.h)) q = f;
    if (!q || (q.h > H * 1.6 && this.y + H <= s)) {
      if (this.y + H > s && !q) throw Error('atlas is full');
      if (this.y + H <= s) {
        q = { x: 0, y: this.y, h: H };
        this.y += H;
        this.rows.push(q);
      }
    }
    const x = q.x + p,
      y = q.y + p;
    q.x += W;
    this.list.push({ x, y, w, h, draw });
    return [x / s, 1 - (y + h) / s, (x + w) / s, 1 - y / s];
  }
  canvas() {
    const c = document.createElement('canvas');
    c.width = c.height = this.size;
    const g = c.getContext('2d');
    for (const i of this.list) {
      g.save();
      g.translate(i.x, i.y);
      g.beginPath();
      g.rect(-3, -3, i.w + 6, i.h + 6);
      g.clip();
      i.draw(g, i.w, i.h);
      g.restore();
    }
    return c;
  }
}
export class World {
  constructor(seed = 1, atlas = 4096) {
    this.batch = new Map();
    this.lights = [];
    this.halos = [];
    this.steams = [];
    this.mats = {};
    this.stack = [new M()];
    this.r = rng(seed);
    this.atlas = new Atlas(atlas);
    this.sky = () => [0, 0, 0];
    this.bake = { gather: 256, bounces: 2 };
    this.move = [];
    this.thru = [];
  }
  get m() {
    return this.stack[this.stack.length - 1];
  }
  // everything made inside fn can be moved later, as one piece
  part(name, fn) {
    const was = this.cur;
    this.cur = name;
    fn();
    this.cur = was;
    return this;
  }
  key(name) {
    return this.cur ? name + '@' + this.cur : name;
  }
  // everything made inside fn is moved and turned together
  at(x, y, z, ry, fn, o = {}) {
    this.stack.push(this.m.clone().multiply(place(x, y, z, o.rx || 0, ry || 0, o.rz || 0, o.s || 1)));
    fn();
    this.stack.pop();
    return this;
  }
  def(name, o) {
    this.mats[name] = { albedo: [0.5, 0.5, 0.5], rough: 0.8, f0: 0.04, metal: 0, ...o, name };
    return name;
  }
  put(name, geo, local, o = {}) {
    const d = this.mats[name];
    if (!d) throw Error('no material ' + name);
    const key = this.key(name);
    let b = this.batch.get(key);
    if (!b) this.batch.set(key, (b = { mat: name, part: this.cur, pos: [], nor: [], uv: [], tint: [], flag: [], idx: [], n: 0 }));
    const m = local ? this.m.clone().multiply(local) : this.m,
      P = geo.attributes.position,
      Q = geo.attributes.normal,
      U = geo.attributes.uv,
      t = o.tint ? lin(o.tint) : [1, 1, 1],
      glow = d.kind === 'glow',
      flip = m.determinant() < 0;
    nm.getNormalMatrix(m);
    const cast = o.cast ?? d.cast ?? !(glow || d.kind === 'glass'),
      recv = !(glow || d.kind === 'glass'),
      F = (recv ? 1 : 0) | (cast ? 2 : 0) | (glow ? 4 : 0),
      uv = o.uv,
      us = o.us || 1,
      vs = o.vs || us,
      base = b.n;
    for (let i = 0; i < P.count; i++) {
      tmpV.fromBufferAttribute(P, i).applyMatrix4(m);
      tmpN.fromBufferAttribute(Q, i).applyMatrix3(nm).normalize();
      b.pos.push(tmpV.x, tmpV.y, tmpV.z);
      b.nor.push(tmpN.x, tmpN.y, tmpN.z);
      let u = U ? U.getX(i) : 0,
        v = U ? U.getY(i) : 0;
      if (uv) {
        u = uv[0] + (uv[2] - uv[0]) * u;
        v = uv[1] + (uv[3] - uv[1]) * v;
      } else {
        u *= us;
        v *= vs;
      }
      b.uv.push(u, v);
      const k = o.shade ? o.shade(tmpV, i) : 1;
      b.tint.push(t[0] * k, t[1] * k, t[2] * k);
      b.flag.push(F);
    }
    const I = geo.index;
    const n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) {
      const a = I ? I.getX(i) : i,
        c = I ? I.getX(i + 1) : i + 1,
        e = I ? I.getX(i + 2) : i + 2;
      flip ? b.idx.push(base + a, base + e, base + c) : b.idx.push(base + a, base + c, base + e);
    }
    // a point without a direction (the tip of a pillow) takes the one of its neighbours, or it would be black
    for (let i = 0; i < P.count; i++) {
      const p = (base + i) * 3,
        N = b.nor;
      if (Math.hypot(N[p], N[p + 1], N[p + 2]) > 0.5) continue;
      const s = [0, 0, 0];
      for (let k = b.idx.length - n; k < b.idx.length; k += 3)
        if (b.idx[k] === base + i || b.idx[k + 1] === base + i || b.idx[k + 2] === base + i)
          for (let e = 0; e < 3; e++) for (let c = 0; c < 3; c++) s[c] += N[b.idx[k + e] * 3 + c];
      const l = Math.hypot(...s) || 1;
      for (let c = 0; c < 3; c++) N[p + c] = s[c] / l;
    }
    b.n += P.count;
    return this;
  }
  // box standing on y, centred on x,z
  box(name, x, y, z, w, h, d, o = {}) {
    const s = o.seg || 0.5,
      n = v => Math.max(1, Math.min(o.max || 60, Math.round(v / s))),
      g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d));
    if (o.tile) {
      const U = g.attributes.uv,
        N = g.attributes.normal;
      for (let i = 0; i < U.count; i++) {
        const ax = Math.abs(N.getX(i)) > 0.5,
          ay = Math.abs(N.getY(i)) > 0.5;
        U.setXY(i, (U.getX(i) * (ax ? d : w)) / o.tile, (U.getY(i) * (ay ? d : h)) / o.tile);
      }
    }
    return this.put(name, g, place(x, y + h / 2, z, o.rx || 0, o.ry || 0, o.rz || 0), o);
  }
  cyl(name, x, y, z, rt, rb, h, o = {}) {
    return this.put(
      name,
      new THREE.CylinderGeometry(rt, rb, h, o.seg || 16, o.hs || 1, !!o.open),
      place(x, y + h / 2, z, o.rx || 0, o.ry || 0, o.rz || 0),
      o,
    );
  }
  sph(name, x, y, z, r, o = {}) {
    return this.put(
      name,
      new THREE.SphereGeometry(1, o.ws || 14, o.hs || 10),
      place(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1)),
      o,
    );
  }
  lathe(name, pts, x, y, z, o = {}) {
    return this.put(
      name,
      new THREE.LatheGeometry(
        pts.map(p => new THREE.Vector2(p[0], p[1])),
        o.seg || 24,
      ),
      place(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, o.s || 1),
      o,
    );
  }
  tube(name, pts, r, o = {}) {
    const c = new THREE.CatmullRomCurve3(
      pts.map(p => V(...p)),
      !!o.closed,
      'centripetal',
    );
    return this.put(name, new THREE.TubeGeometry(c, o.seg || pts.length * 5, r, o.rs || 6, !!o.closed), null, o);
  }
  // a wire that hangs between two points
  wire(name, a, b, sag, r = 0.008, o = {}) {
    const p = [],
      n = o.n || 10;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]);
    }
    this.tube(name, p, r, { rs: 4, seg: n * 2, cast: false, ...o });
    return t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  }
  // four corners: a bottom left, b bottom right, c top right, d top left (seen from the front)
  quad(name, a, b, c, d, o = {}) {
    const nu = o.nu || 1,
      nv = o.nv || 1,
      A = V(...a),
      B = V(...b),
      Cc = V(...c),
      D = V(...d),
      pos = [],
      nor = [],
      uv = [],
      idx = [],
      bend = o.bend;
    const at = (u, v) => {
      const p = A.clone()
        .multiplyScalar((1 - u) * (1 - v))
        .addScaledVector(B, u * (1 - v))
        .addScaledVector(Cc, u * v)
        .addScaledVector(D, (1 - u) * v);
      return bend ? bend(p, u, v) || p : p;
    };
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          p = at(u, v),
          e = 1e-3,
          du = at(Math.min(1, u + e), v).sub(at(Math.max(0, u - e), v)),
          dv = at(u, Math.min(1, v + e)).sub(at(u, Math.max(0, v - e))),
          n = du.cross(dv).normalize();
        pos.push(p.x, p.y, p.z);
        nor.push(n.x, n.y, n.z);
        uv.push(u, v);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const k = j * (nu + 1) + i,
          l = k + nu + 1;
        idx.push(k, k + 1, l + 1, k, l + 1, l);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const b0 = this.batch.get(this.key(name))?.n || 0;
    this.put(name, g, null, o);
    if (o.two) {
      const nb = o.back || name,
        b1 = this.batch.get(this.key(nb))?.n || 0;
      if (o.thru) this.thru.push({ a: this.key(name), b: this.key(nb), i: b0, j: b1, n: pos.length / 3, k: o.thru });
      const g2 = g.clone(),
        N = g2.attributes.normal;
      for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
      const r = [];
      for (let i = 0; i < idx.length; i += 3) r.push(idx[i], idx[i + 2], idx[i + 1]);
      g2.setIndex(r);
      this.put(o.back || name, g2, null, { ...o, tint: o.tintBack || o.tint, uv: o.uvBack || o.uv });
    }
    return this;
  }
  // flat picture facing +z in the current frame
  card(name, x, y, z, w, h, o = {}) {
    const c = Math.cos(o.ry || 0),
      s = Math.sin(o.ry || 0),
      hx = (w / 2) * c,
      hz = (-w / 2) * s;
    return this.quad(
      name,
      [x - hx, y - h / 2, z - hz],
      [x + hx, y - h / 2, z + hz],
      [x + hx, y + h / 2, z + hz],
      [x - hx, y + h / 2, z - hz],
      o,
    );
  }
  extrude(name, shape, depth, local, o = {}) {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: !!o.bevel,
      bevelSize: o.bevel || 0,
      bevelThickness: o.bevel || 0,
      bevelSegments: o.bs || 2,
      curveSegments: o.cs || 8,
    });
    return this.put(name, g, local, o);
  }
  // lamps
  lamp(x, y, z, color, power, r = 0.05, o = {}) {
    const p = V(x, y, z).applyMatrix4(this.m);
    this.lights.push({ type: 0, p: p.toArray(), u: [0, 0, 0], v: [0, 0, 0], c: mul(lin(color), power), r, two: 0, reach: o.reach || 0 });
    return this;
  }
  panel(x, y, z, w, h, color, glow, o = {}) {
    const m = this.m.clone().multiply(place(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0)),
      p = V(0, 0, 0).applyMatrix4(m),
      u = V(w / 2, 0, 0)
        .transformDirection(m)
        .multiplyScalar((w / 2) * this.m.getMaxScaleOnAxis()),
      v = V(0, h / 2, 0)
        .transformDirection(m)
        .multiplyScalar((h / 2) * this.m.getMaxScaleOnAxis()),
      n = V(0, 0, 1).transformDirection(m);
    p.addScaledVector(n, 0.012);
    this.lights.push({
      type: 1,
      p: p.toArray(),
      u: u.toArray(),
      v: v.toArray(),
      c: mul(lin(color), glow),
      r: 0,
      two: o.two ? 1 : 0,
      reach: o.reach || 0,
    });
    return this;
  }
  moon(dir, color, power, size = 0.02) {
    this.lights.push({
      type: 2,
      p: V(...dir)
        .normalize()
        .toArray(),
      u: [0, 0, 0],
      v: [0, 0, 0],
      c: mul(lin(color), power),
      r: size,
      two: 0,
      reach: 0,
    });
    return this;
  }
  // pull: how far the glow comes towards you, in sizes. as much as is needed to stand before the lamp it belongs to
  halo(x, y, z, size, color, k = 1, pull = 0.12) {
    const p = V(x, y, z).applyMatrix4(this.m);
    this.halos.push({ part: this.cur, p: p.toArray(), size, c: mul(lin(color), k), pull });
    return this;
  }
  steam(x, y, z, w, h, color, k = 0.5) {
    const p = V(x, y, z).applyMatrix4(this.m);
    this.steams.push({ part: this.cur, p: p.toArray(), w, h, c: lin(color), k, s: this.r() * 50 });
    return this;
  }
  letters(name, glyphs, text, size, depth, local, o = {}) {
    let x = 0;
    const out = [];
    for (const ch of text) {
      const g = glyphs[ch];
      if (!g) throw Error('no letter ' + ch);
      if (g.p.length) {
        const sp = new THREE.ShapePath();
        for (const q of g.p) {
          if (q[0] === 'M') sp.moveTo(q[1], q[2]);
          else if (q[0] === 'L') sp.lineTo(q[1], q[2]);
          else if (q[0] === 'Q') sp.quadraticCurveTo(q[1], q[2], q[3], q[4]);
          else if (q[0] === 'C') sp.bezierCurveTo(q[1], q[2], q[3], q[4], q[5], q[6]);
        }
        out.push([sp.toShapes(g.ccw), x]);
      }
      x += g.a + (o.track || 0);
    }
    x -= o.track || 0;
    for (const [sh, dx] of out) {
      let g = new THREE.ExtrudeGeometry(sh, { depth: depth / size, bevelEnabled: false, curveSegments: o.cs || 6 });
      g.deleteAttribute('uv');
      g = mergeVertices(g, 1e-4);
      this.put(
        name,
        g,
        local
          .clone()
          .multiply(place(0, 0, 0, 0, 0, 0, size))
          .multiply(place(dx - (o.left ? 0 : x / 2), 0, 0)),
        o,
      );
    }
    return x * size;
  }
  // everything the light calculator needs
  dump() {
    let nv = 0,
      ni = 0;
    for (const b of this.batch.values()) {
      nv += b.n;
      ni += b.idx.length;
    }
    // points in the air belong to no shape. they only ask how much light arrives there
    const air = this.air || { pos: [], nor: [] },
      shapes = nv;
    nv += air.pos.length / 3;
    const P = new Float32Array(nv * 3),
      N = new Float32Array(nv * 3),
      A = new Float32Array(nv * 3),
      F = new Uint8Array(nv),
      I = new Uint32Array(ni);
    let v = 0,
      k = 0;
    for (const b of this.batch.values()) {
      const al = lin(this.mats[b.mat].albedo);
      P.set(b.pos, v * 3);
      N.set(b.nor, v * 3);
      F.set(b.flag, v);
      for (let i = 0; i < b.n * 3; i++) A[v * 3 + i] = Math.min(0.92, al[i % 3] * b.tint[i]);
      for (const i of b.idx) I[k++] = i + v;
      v += b.n;
    }
    P.set(air.pos, shapes * 3);
    N.set(air.nor, shapes * 3);
    F.fill(1, shapes);
    const L = new Float32Array(this.lights.length * 16);
    this.lights.forEach((l, i) => L.set([l.type, ...l.p, ...l.u, ...l.v, ...l.c, l.r, l.two, l.reach], i * 16));
    const sw = 64,
      sh = 32,
      S = new Float32Array(sw * sh * 3);
    for (let y = 0; y < sh; y++)
      for (let x = 0; x < sw; x++) {
        const th = ((y + 0.5) / sh) * Math.PI,
          ph = ((x + 0.5) / sw - 0.5) * Math.PI * 2;
        S.set(this.sky([Math.sin(th) * Math.sin(ph), Math.cos(th), -Math.sin(th) * Math.cos(ph)]), (y * sw + x) * 3);
      }
    const pad = new Uint8Array((4 - (nv % 4)) % 4),
      head = new Int32Array([nv, ni / 3, this.lights.length, sw, sh, this.bake.gather, this.bake.bounces, 0]);
    return [head, P, N, A, F, pad, I, L, S];
  }
}
