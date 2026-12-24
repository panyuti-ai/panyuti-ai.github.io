// Moon dust: every grain flies a perfect curve, because there is no air. Also small lights that float in space.
import * as THREE from 'three';
const val = v => ({ value: v });
export class Dust {
  constructor(sc, n = 1300) {
    this.sc = sc;
    this.n = n;
    this.i = 0;
    this.alive = 0;
    this.p = new Float32Array(n * 3).fill(-999);
    this.c = new Float32Array(n * 3);
    this.s = new Float32Array(n);
    this.v = new Float32Array(n * 3);
    this.e = new Float32Array(n);
    this.l = new Float32Array(n);
    this.k = new Float32Array(n);
    const g = (this.g = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('col', new THREE.BufferAttribute(this.c, 3));
    g.setAttribute('size', new THREE.BufferAttribute(this.s, 1));
    const m = (this.mesh = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { px: sc.sky.px },
        transparent: true,
        depthWrite: false,
        vertexShader:
          'attribute vec3 col; attribute float size; uniform float px; varying vec3 vC; varying float vA; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; float s=size*450.*px*projectionMatrix[1][1]/max(-m.z,.12); vA=min(1.,s/1.6); gl_PointSize=clamp(s,1.6,20.*px); vC=col; }',
        fragmentShader:
          'varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(vC,vA*(1.-smoothstep(.35,1.,d))); }',
      }),
    ));
    m.frustumCulled = false;
    m.renderOrder = 4;
    sc.scene.add(m);
    m.visible = false;
  }
  add(x, y, z, vx, vy, vz, size, life, col, end = -1e9, k = 1) {
    const i = this.i,
      j = i * 3;
    this.i = (i + 1) % this.n;
    this.p[j] = x;
    this.p[j + 1] = y;
    this.p[j + 2] = z;
    this.v[j] = vx;
    this.v[j + 1] = vy;
    this.v[j + 2] = vz;
    this.c[j] = col[0];
    this.c[j + 1] = col[1];
    this.c[j + 2] = col[2];
    this.s[i] = size;
    this.l[i] = life;
    this.e[i] = end;
    this.k[i] = k;
    this.mesh.visible = true;
  }
  // the light on the dust at one place
  light(x, z, up = 0.1) {
    const S = this.sc.S,
      s = S.sunC.value,
      f = S.fillC.value,
      e = S.earC.value,
      k = 0.22 * this.sc.ter.lit(x, z, up, S.sunT.value, -Math.sign(S.sunD.value.x || -1)),
      w = this.sc.night * 0.05;
    return [s.x * k + (f.x + e.x) * 0.8 + w, s.y * k + (f.y + e.y) * 0.8 + w * 0.74, s.z * k + (f.z + e.z) * 0.8 + w * 0.45];
  }
  // a kick: n grains, dir in radians (undefined = all around)
  puff(x, z, o = {}) {
    const { n = 12, v = 1, up = 0.8, dir, wide = 0.7, size = 0.014, r = 0.08, y } = o,
      g = this.g0 || 1.62,
      c = this.light(x, z),
      R = Math.random,
      y0 = y ?? this.sc.ter.height(x, z);
    for (let i = 0; i < n; i++) {
      const a = dir === undefined ? R() * 6.283 : dir + (R() + R() - 1) * wide,
        q = v * (0.25 + 0.75 * R()),
        vy = up * (0.25 + 0.75 * R()),
        t = (2 * vy) / g,
        vx = -Math.sin(a) * q,
        vz = -Math.cos(a) * q,
        px = x + (R() - 0.5) * r * 2,
        pz = z + (R() - 0.5) * r * 2,
        b = 0.75 + R() * 0.5;
      this.add(
        px,
        y0 + 0.01,
        pz,
        vx,
        vy,
        vz,
        size * (0.4 + R() * R() * 1.6),
        30,
        [c[0] * b, c[1] * b, c[2] * b],
        n > 40 && i % 3 ? y0 : this.sc.ter.height(px + vx * t, pz + vz * t),
      );
    }
  }
  step(dt, g) {
    this.g0 = g;
    if (!this.mesh.visible) return;
    let live = 0;
    for (let i = 0; i < this.n; i++)
      if (this.l[i] > 0) {
        const j = i * 3;
        this.l[i] -= dt;
        this.v[j + 1] -= g * this.k[i] * dt;
        this.p[j] += this.v[j] * dt;
        this.p[j + 1] += this.v[j + 1] * dt;
        this.p[j + 2] += this.v[j + 2] * dt;
        if (this.l[i] <= 0 || this.p[j + 1] < this.e[i]) {
          this.l[i] = 0;
          this.p[j + 1] = -999;
        } else live++;
      }
    this.mesh.visible = live > 0;
    for (const k of ['position', 'col', 'size']) this.g.attributes[k].needsUpdate = true;
    this.alive = live;
  }
}
// lights without a lamp: the golf ball far away, a ping on its way, the place you clicked
export class Glows {
  constructor(sc, n = 40) {
    this.n = n;
    this.list = [];
    this.p = new Float32Array(n * 3);
    this.c = new Float32Array(n * 3);
    this.s = new Float32Array(n * 2);
    const g = (this.g = new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('ip', new THREE.InstancedBufferAttribute(this.p, 3));
    g.setAttribute('ic', new THREE.InstancedBufferAttribute(this.c, 3));
    g.setAttribute('is', new THREE.InstancedBufferAttribute(this.s, 2));
    g.instanceCount = 0;
    const m = (this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'attribute vec3 ip,ic; attribute vec2 is; varying vec2 vU; varying vec3 vC; void main(){ vU=position.xy; vC=ic; vec4 m=modelViewMatrix*vec4(ip,1.); float s=max(is.x,-m.z*is.y/projectionMatrix[1][1]); m.xy+=position.xy*s; gl_Position=projectionMatrix*m; }',
        fragmentShader:
          'varying vec2 vU; varying vec3 vC; void main(){ float d=length(vU); if(d>1.) discard; float a=1.-d; gl_FragColor=vec4(vC*(a*a*a*.45+(1.-smoothstep(.10,.16,d))*1.6),1.); }',
      }),
    ));
    m.frustumCulled = false;
    m.renderOrder = 6;
    sc.scene.add(m);
    m.visible = false;
  }
  // s: size in metres, min: never smaller than this part of the picture height
  add(p, c, s = 0.3, min = 0.008) {
    const o = { p, c, s, min, on: 1 };
    this.list.push(o);
    return o;
  }
  remove(o) {
    const i = this.list.indexOf(o);
    if (i >= 0) this.list.splice(i, 1);
  }
  step() {
    let i = 0;
    for (const o of this.list) {
      if (i >= this.n || o.on <= 0) continue;
      this.p.set([o.p.x, o.p.y, o.p.z], i * 3);
      this.c.set(
        o.c.map(v => v * o.on),
        i * 3,
      );
      this.s.set([o.s, o.min], i * 2);
      i++;
    }
    this.g.instanceCount = i;
    this.mesh.visible = i > 0;
    for (const k of ['ip', 'ic', 'is']) this.g.attributes[k].needsUpdate = true;
  }
}
// a line of light behind something that flies. when it is full, every second point goes away
export class Trail {
  constructor(sc, col = [0.75, 1.2, 2.1], w = 0.006, n = 220) {
    this.n = n;
    this.k = 0;
    this.a = new Float32Array(n * 6);
    this.b = new Float32Array(n * 6);
    const s = new Float32Array(n * 4),
      ix = [],
      g = (this.g = new THREE.BufferGeometry());
    for (let i = 0; i < n; i++) {
      s.set([-1, i, 1, i], i * 4);
      if (i < n - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    g.setAttribute('position', new THREE.BufferAttribute(this.a, 3));
    g.setAttribute('nxt', new THREE.BufferAttribute(this.b, 3));
    g.setAttribute('s', new THREE.BufferAttribute(s, 2));
    g.setIndex(ix);
    g.setDrawRange(0, 0);
    this.u = { w: val(w), end: val(1), k: val(1), col: val(new THREE.Vector3(...col)) };
    const m = (this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'attribute vec3 nxt; attribute vec2 s; uniform float w,end; varying float vS,vK; void main(){ mat4 M=projectionMatrix*viewMatrix; vec4 a=M*vec4(position,1.), b=M*vec4(nxt,1.); float q=projectionMatrix[1][1]/projectionMatrix[0][0]; vec2 d=(b.xy/max(b.w,.05)-a.xy/max(a.w,.05))*vec2(q,1.); d/=max(length(d),1e-5); vK=clamp(s.y/max(end,1.),0.,1.); a.xy+=vec2(-d.y/q,d.x)*s.x*w*(.4+.6*vK)*a.w; vS=s.x; gl_Position=a; }',
        fragmentShader:
          'uniform float k; uniform vec3 col; varying float vS,vK; void main(){ float e=1.-abs(vS); gl_FragColor=vec4(col*(k*e*e*(.10+.90*vK*vK)),1.); }',
      }),
    ));
    m.frustumCulled = false;
    m.renderOrder = 6;
    m.visible = false;
    sc.scene.add(m);
  }
  put(i, p) {
    const v = [p.x, p.y, p.z];
    for (const j of [i * 6, i * 6 + 3]) {
      this.a.set(v, j);
      this.b.set(v, j);
      if (i) this.b.set(v, j - 6);
    }
  }
  add(p) {
    if (this.k >= this.n) {
      const h = this.n / 2;
      for (let i = 0; i < h; i++) this.put(i, { x: this.a[i * 12], y: this.a[i * 12 + 1], z: this.a[i * 12 + 2] });
      this.k = h;
    }
    this.put(this.k++, p);
    this.mesh.visible = this.k > 1;
    this.sync();
  }
  // the end of the line stays at the thing itself
  head(p) {
    if (this.k) {
      this.put(this.k - 1, p);
      this.sync();
    }
  }
  sync() {
    this.u.end.value = this.k - 1;
    this.g.setDrawRange(0, Math.max(0, this.k - 1) * 6);
    this.g.attributes.position.needsUpdate = this.g.attributes.nxt.needsUpdate = true;
  }
  clear() {
    this.k = 0;
    this.mesh.visible = false;
    this.g.setDrawRange(0, 0);
    this.u.k.value = 1;
  }
}
// fireworks. without air every one is a perfect shape until it is gone
export class Fire {
  constructor(sc, n = 3000) {
    this.sc = sc;
    this.n = n;
    this.i = 0;
    this.until = 0;
    const g = (this.g = new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [k, s] of [
      ['o', 3],
      ['v', 3],
      ['c', 3],
      ['t', 2],
    ])
      g.setAttribute(k, new THREE.InstancedBufferAttribute((this[k] = new Float32Array(n * s).fill(k === 't' ? -99 : 0)), s));
    g.instanceCount = n;
    this.u = { time: sc.S.time, G: val(1.62) };
    const m = (this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec3 o,v,c; attribute vec2 t; uniform float time,G; varying vec2 vQ; varying vec3 vC; void main(){ float q=time-t.x; gl_Position=vec4(2.,2.,2.,1.); vQ=position.xy; vC=vec3(0.); if(q<0.||q>t.y) return; float b=max(q-.05-.15*q,0.); vec3 h=o+v*q, e=o+v*b; h.y-=.5*G*q*q; e.y-=.5*G*b*b; mat4 M=projectionMatrix*viewMatrix; vec4 A=M*vec4(e,1.), B=M*vec4(h,1.); if(A.w<.1||B.w<.1) return; float as=projectionMatrix[1][1]/projectionMatrix[0][0]; vec2 d=(B.xy/B.w-A.xy/A.w)*vec2(as,1.); float L=length(d); d=L>1e-5?d/L:vec2(1.,0.); float w=max(.0026,.085*projectionMatrix[1][1]/B.w); vec4 P=mix(A,B,position.y); P.xy+=(vec2(-d.y,d.x)*position.x+d*(position.y*2.-1.))*w/vec2(as,1.)*P.w; gl_Position=P; float k=1.-q/t.y; vC=c*(k*k*(3.-2.*k)*(.8+.2*sin(q*13.+v.x*17.+o.x*5.))); }`,
        fragmentShader:
          'varying vec2 vQ; varying vec3 vC; void main(){ float e=1.-abs(vQ.x); gl_FragColor=vec4(vC*(e*e*(.12+.88*vQ.y*vQ.y)),1.); }',
      }),
    ));
    m.frustumCulled = false;
    m.renderOrder = 6;
    m.visible = false;
    sc.scene.add(m);
  }
  spark(o, v, c, t0, life) {
    const i = this.i;
    this.i = (i + 1) % this.n;
    this.o.set(o, i * 3);
    this.v.set(v, i * 3);
    this.c.set(c, i * 3);
    this.t.set([t0, life], i * 2);
    this.until = Math.max(this.until, t0 + life);
  }
  // one rocket from the ground at (x,y,z), up to h metres, then a shape: ball, ring, planet, ask. yaw: where you look from
  shell(x, y, z, h, kind, col, yaw, g = 1.62) {
    const R = Math.random,
      T = 1.1,
      t0 = this.sc.S.time.value,
      t1 = t0 + T,
      top = [x, y + h, z],
      w = (h + 0.5 * g * T * T) / T,
      s = [Math.cos(yaw), -Math.sin(yaw)],
      put = (a, b, d, sp, c, life) => {
        const j = () => (R() - 0.5) * 0.02;
        this.spark(
          top,
          [(a * s[0] - d * s[1] * -1 + j()) * sp, (b + j()) * sp + (w - g * T) * 0.2, (a * s[1] + d * s[0] + j()) * sp],
          c,
          t1 + R() * 0.03,
          life + R() * 0.5,
        );
      },
      hot = k => col.map(q => q * k);
    this.u.G.value = g;
    for (let i = 0; i < 5; i++) this.spark([x, y, z], [0, w, 0], [3.4, 2.3, 1.2], t0 + i * 0.012, T);
    const ball = (n, sp, c, life) => {
        for (let i = 0; i < n; i++) {
          const u = 1 - (2 * (i + 0.5)) / n,
            q = Math.sqrt(1 - u * u),
            a = i * 2.39996;
          put(Math.cos(a) * q, u, Math.sin(a) * q, sp, c, life);
        }
      },
      ring = (n, sp, c, tilt) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.2832,
            X = Math.cos(a),
            Y = Math.sin(a) * tilt,
            Z = Math.sin(a) * Math.sqrt(1 - tilt * tilt);
          put(X, Y + X * 0.22, Z, sp, c, 2.5);
        }
      };
    if (kind === 'ball') {
      ball(190, 5.4, hot(4.2), 2.4);
      ball(70, 2.6, [4.4, 3.9, 3.0], 2.0);
    }
    if (kind === 'planet') {
      ball(130, 3.6, hot(4.4), 2.6);
      ring(120, 7.2, [4.6, 3.2, 1.5], 0.3);
    }
    if (kind === 'ring') {
      ring(110, 6.6, hot(4.6), 0.96);
      ring(80, 4.2, [4.2, 3.7, 2.9], 0.96);
    }
    if (kind === 'ask') {
      const P = [];
      for (let i = 0; i <= 60; i++) {
        const a = ((200 - (i / 60) * 248) * Math.PI) / 180;
        P.push([Math.cos(a) * 0.52, 0.42 + Math.sin(a) * 0.52]);
      }
      const [ex, ey] = P[P.length - 1];
      for (let i = 1; i <= 26; i++) {
        const k = i / 26;
        P.push([ex * (1 - k) ** 1.7, ey + (-0.34 - ey) * k]);
      }
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283;
        P.push([Math.cos(a) * 0.075, -0.7 + Math.sin(a) * 0.075]);
      }
      for (const [a, b] of P) for (let i = 0; i < 2; i++) put(a, b, 0, 7.4 + i * 0.28, hot(4.8), 2.9);
    }
    for (const k of ['o', 'v', 'c', 't']) this.g.attributes[k].needsUpdate = true;
    this.mesh.visible = true;
    return t1;
  }
  step() {
    if (this.mesh.visible && this.sc.S.time.value > this.until) this.mesh.visible = false;
  }
}
