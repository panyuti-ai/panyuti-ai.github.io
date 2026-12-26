// Puts the Moon, the sky, the house and the yard together and draws one picture of them.
import { SCR } from './mac.js';
import * as THREE from 'three';
import { Terrain } from './terrain.js';
import { Sky, readStars, EARTH } from './sky.js';
import { Sun, CAST } from './light.js';
import { Post } from './view.js';
import { Small, Probe } from './stage.js';
import { rng } from './world.js';
import { house } from './house.js';
import { yard, lampPost } from './yard.js';
import { edge, unknown, trail, PLACE } from './ground.js';
import { H, PODS } from './plan.js';
import { NOISE, MAPS, LIGHT, DUST } from './gl.js';
const V = (...q) => new THREE.Vector3(...q),
  cl = (x, a, b) => Math.min(b, Math.max(a, x)),
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  val = v => ({ value: v });
export const LAMPS = 14,
  NIGHT = 0.2;
// the two slowest pieces do not need the ground, so they can be built while the ground is still being worked out
export const early = { yw: () => yard(2048), hw: () => house(2048) };
export class Scene {
  constructor(cv, a, o = {}) {
    const j = this.jobs(cv, a, o);
    if (o.later) this.todo = j;
    else for (const f of j) f();
  }
  // can the graphics card read all drawing programs of these things? Windows says yes even when it cannot, and drawing with such a
  // program takes the whole picture away. its notes tell: it tries three times, and the last try must not have failed
  reads(...things) {
    const { r } = this,
      g = r.getContext(),
      all = new Set(),
      add = m => r.properties.get(m).programs?.forEach(p => all.add(p.program));
    for (const t of things) t.traverse(o => o.material && [o.material].flat().forEach(add));
    [this.sun.mat, this.post.down, this.post.up, this.post.last].forEach(add);
    return [...all].every(
      p => g.getProgramParameter(p, g.LINK_STATUS) && !/compilation failed with [\w ]+ flags\. \(\w+\)(?!\s*Retrying)/.test(g.getProgramInfoLog(p)),
    );
  }
  async run(step, pause) {
    const n = this.todo.length;
    for (let i = 0; i < n; i++) {
      this.todo[i]();
      step((i + 1) / n);
      await pause();
    }
    this.todo = null;
  }
  jobs(cv, a, o) {
    let S, r;
    return [
      () => {
        this.o = o = { shadow: 2048, probe: 256, rocks: 1, ...o };
        this.lamps = o.lamps || 9;
        r = this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' });
        r.toneMapping = THREE.NoToneMapping;
        r.outputColorSpace = THREE.LinearSRGBColorSpace;
        r.setClearColor(0, 1);
        r.autoClear = false;
        r.info.autoReset = false;
        r.debug.onShaderError = (g, p, v, f) => {
          this.refused = true;
          console.error(
            'This graphics card refused a drawing program:',
            g.getProgramInfoLog(p),
            g.getShaderInfoLog(v),
            g.getShaderInfoLog(f),
          );
        };
        this.scene = new THREE.Scene();
        this.scene.matrixWorldAutoUpdate = true;
        this.cam = new THREE.PerspectiveCamera(56, 1, 0.045, 20000);
        this.warm = 1;
        this.t = -0.72;
        this.exposure = 1.05;
        const eye = {
          exposure: 1.05,
          bloom: 0.075,
          vig: 0.44,
          grain: 0.018,
          sat: 1.1,
          con: 0.3,
          ca: 0.0025,
          lift: [0.003, 0.006, 0.015],
          gain: [1, 1, 1],
        };
        this.post = new Post(r, eye);
        SCR.sat.value = eye.sat;
        SCR.con.value = eye.con;
        SCR.lift.value.set(...eye.lift);
        SCR.gain.value.set(...eye.gain);
        const un = (this.un = unknown(this.lamps));
        this.builtN = 128;
        this.built = new Uint8Array(this.builtN ** 2);
        const bt = (this.builtT = new THREE.DataTexture(this.built, this.builtN, this.builtN, THREE.RedFormat));
        bt.minFilter = bt.magFilter = THREE.LinearFilter;
        bt.needsUpdate = true;
        S = this.S = {
          time: val(0),
          sunD: val(V(-0.8, 0.2, 0.16)),
          sunC: val(V(3, 3, 3)),
          earD: val(EARTH),
          earC: val(V()),
          fillC: val(V()),
          winC: val(V()),
          sunHere: val(1),
          warm: val(1),
          lampP: val(Array.from({ length: LAMPS }, () => new THREE.Vector4())),
          lampC: val(Array.from({ length: LAMPS }, () => V())),
          built: val(bt),
          unk: val(new THREE.Vector4(un.x, edge(this.lamps), un.z, un.r * 2)),
          gridC: val(V(0.1, 0.42, 1.0)),
          envIn: val(null),
          envOut: val(null),
          bLo: val(V(-H.hx, 0, H.z0)),
          bHi: val(V(H.hx, 3.56, H.z1)),
          bAt: val(V(0, 1.55, 1.3)),
          amber: val(0),
          blink: val(1),
          burn: val(0),
          ping: val(0.35),
          trail: val(1),
          cheese: val(0),
          // your picture in the golden visor (visor.js)
          selfT: val(null),
          selfO: val(V()),
          selfX: val(V(1, 0, 0)),
          selfY: val(V(0, 1, 0)),
          selfN: val(V(0, 0, 1)),
          selfK: val(0),
        };
      },
      () => {
        this.ter = new Terrain(a.ground, o.net || {});
        Object.assign(S, this.ter.maps);
        this.sun = new Sun(r, this.scene, o.shadow);
        Object.assign(S, this.sun.u);
        this.prints = new Prints();
        Object.assign(S, this.prints.u);
        this.spots = S.spots = val(Array.from({ length: 10 }, () => new THREE.Vector4()));
        this.ter.build(S);
        this.scene.add(this.ter.group);
      },
      () => {
        this.sky = new Sky(
          { milky: a.milky, day: a.day, night: a.night, water: a.water, stars: readStars(a.starBytes), frame: a.frame },
          S,
        );
        this.scene.add(this.sky.group);
      },
      () => {
        this.hw = o.pre?.hw || house(o.atlas || 2048);
      },
      () => {
        this.house = new Small(this.hw, a.lights?.house, S, { name: 'house' });
        this.hw = null;
        this.scene.add(this.house.group);
      },
      () => {
        this.yw = o.pre?.yw || yard(o.atlas || 2048);
        o.pre = null;
      },
      () => {
        this.yard = new Small(this.yw, a.lights?.yard, S, { name: 'yard', out: 1 });
        this.scene.add(this.yard.group);
      },
      () => {
        this.posts = new Small(lampPost(), a.lights?.lamp, S, { name: 'lamp', out: 1, count: this.lamps });
        this.scene.add(this.posts.group);
        this.standLamps();
      },
      () => {
        if (o.rocks) this.scatter(o.rocks);
        this.settle();
        this.beam();
        this.probeIn = new Probe([0, 1.55, 1.3], o.probe, S.envIn);
        this.probeOut = new Probe([1.5, 1.7, -5.5], o.probe / 2, S.envOut);
        this.day(this.t);
      },
    ];
  }
  // t from -1 (morning, sun on the left) over 0 (night) to 1 (evening, sun on the right)
  day(t) {
    if (!Number.isFinite(t)) return;
    this.t = t;
    const S = this.S,
      q = Math.abs(t),
      el = q > NIGHT ? ((q - NIGHT) / (1 - NIGHT)) * 14 : ((q - NIGHT) / NIGHT) * 9,
      e = (el * Math.PI) / 180,
      s = t < 0 ? -1 : 1,
      k = ss(-0.5, 1.6, el),
      n = (this.night = 1 - ss(-3, 2.2, el));
    S.sunD.value.set(0.9806 * s * Math.cos(e), Math.sin(e), -0.1961 * s * Math.cos(e));
    S.sunT.value = Math.tan(e);
    this.el = el;
    const low = 1 - ss(0, 7, el);
    S.sunC.value.set(3.35, 2.95 - 0.25 * low, 2.48 - 0.5 * low).multiplyScalar(k);
    S.earC.value.set(0.06, 0.102, 0.195).multiplyScalar(1 + n * 0.9);
    S.fillC.value.set(0.021, 0.031, 0.06).multiplyScalar(1 + n * 0.15);
    this.fill0 = S.fillC.value.clone();
    S.winC.value
      .set(0.46, 0.47, 0.5)
      .multiplyScalar(k * (0.45 + 0.55 * ss(0, 8, el)))
      .add(V(0.075, 0.14, 0.3).multiplyScalar(1 + n * 0.25));
    S.sunHere.value = this.ter.lit(0, 1.4, 2.0, S.sunT.value, -s);
    this.sky.u.starK.value = 0.82 + n * 0.62;
    this.sky.sun.visible = el > -0.9;
    this.sky.u.sunG.value = ss(-0.9, 0.3, el);
    this.probeIn?.again();
    this.probeOut?.again();
    this.shadowDirty = true;
  }
  standLamps() {
    const p = trail(this.lamps),
      m = new THREE.Matrix4();
    this.lampAt = p.map(([x, z], i) => {
      const y = this.ter.height(x, z),
        ry = i % 2 ? 0.4 : Math.PI - 0.4;
      m.compose(V(x, y - 0.02, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(1, 1, 1));
      this.posts.group.children.forEach(c => c.setMatrixAt?.(i, m));
      return { x, y, z, ry, head: V(0.46, 1.53, 0).applyMatrix4(m), board: V(0.23, 1.07, 0.012).applyMatrix4(m), on: 1, k: 1 };
    });
    this.posts.group.children.forEach(c => {
      if (c.isInstancedMesh) {
        c.instanceMatrix.needsUpdate = true;
        if (c.name.startsWith('trail')) {
          this.lampGlow = c;
          for (let i = 0; i < this.lamps; i++) c.setColorAt(i, new THREE.Color(1, 0.76, 0.46));
        }
      }
    });
    const n = this.lamps,
      g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('ip', new THREE.InstancedBufferAttribute(new Float32Array(this.lampAt.flatMap(l => l.head.toArray())), 3));
    this.lampHalo = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    g.setAttribute('ic', this.lampHalo);
    g.instanceCount = n;
    const h = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: {},
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec3 ip,ic; varying vec2 vU; varying vec3 vC; void main(){ vU=position.xy; vC=ic; vec4 m=modelViewMatrix*vec4(ip,1.); float s=.75+min(-m.z,120.)*.010; m.xyz*=1.-min(.3,.3/max(-m.z,.1)); m.xy+=position.xy*s; gl_Position=projectionMatrix*m; }`,
        fragmentShader: `varying vec2 vU; varying vec3 vC; void main(){ float d=length(vU); if(d>1.) discard; float a=1.-d; gl_FragColor=vec4(vC*(a*a*a*.5+.5*pow(a,8.)),1.); }`,
      }),
    );
    h.frustumCulled = false;
    h.renderOrder = 5;
    this.scene.add(h);
    this.lampState();
  }
  // on: 1 lit, .5 blinking (still waiting), 0 dark
  lampState() {
    const t = this.S.time.value;
    this.lampAt.forEach((l, i) => {
      const k = l.on === 1 ? 1 : l.on * (0.35 + 0.65 * ss(-0.2, 0.5, Math.sin(t * 2.1))),
        g = k * l.k;
      const c = l.c || [1, 0.76, 0.46],
        h = l.c ? l.c.map(v => v * 0.55) : [0.62, 0.36, 0.15];
      this.lampGlow.instanceColor.setXYZ(i, c[0] * g + 0.03, c[1] * g + 0.025, c[2] * g + 0.02);
      this.lampHalo.setXYZ(i, h[0] * g, h[1] * g, h[2] * g);
      l.g = g;
    });
    this.lampGlow.instanceColor.needsUpdate = this.lampHalo.needsUpdate = true;
  }
  scatter(k) {
    const R = rng(77),
      ter = this.ter,
      tr = trail(this.lamps),
      P = Object.values(PLACE),
      list = [[], [], [], [], [], [], []],
      free = (x, z, r) => {
        if (Math.abs(x) < 6.6 + r && z > -3 - r && z < 7 + r) return false;
        for (const p of P) if (Math.hypot(x - p[0], z - p[1]) < 2.4 + r) return false;
        for (let i = 1; i < tr.length; i++) {
          const [ax, az] = tr[i - 1],
            [bx, bz] = tr[i],
            dx = bx - ax,
            dz = bz - az,
            t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
          if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 1.5 + r) return false;
        }
        const u = this.un;
        return Math.hypot(x - u.x, z - u.z) > u.r * 0.55 + r;
      };
    // the houses need a place to land, and the wheel a clear view
    const clean = (x, z, r) =>
      PODS.some(p => Math.hypot(x - p[0], z - p[1]) < 1.1 + r) || (r > 0.1 && x > -5.8 && x < 3.0 && z > -21.6 && z < -12);
    this.boulders = [];
    const add = (x, z, s) => {
      if (!free(x, z, s)) return;
      const i = s < 0.13 ? (R() * 4) | 0 : 4 + ((R() * 3) | 0),
        sy = s * (0.55 + R() * 0.35),
        y = ter.height(x, z) - sy * (0.12 + R() * 0.22),
        q = new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 0.7, R() * 6.28, (R() - 0.5) * 0.7));
      if (clean(x, z, s)) return;
      list[i].push(new THREE.Matrix4().compose(V(x, y + sy * 0.5, z), q, V(s * (0.8 + R() * 0.5), sy, s * (0.8 + R() * 0.5))));
      if (s > 0.34) this.boulders.push([x, z, s * 0.95]);
    };
    for (let i = 0; i < 1500 * k; i++) {
      const a = R() * 6.283,
        d = 5 + 120 * R() ** 1.4;
      add(Math.cos(a) * d, Math.sin(a) * d - 20, 0.035 / Math.sqrt(1 - 0.985 * R()));
    }
    for (let i = 0; i < 90 * k; i++) {
      const a = R() * 6.283,
        d = 14 + 150 * R();
      add(Math.cos(a) * d, Math.sin(a) * d - 15, 0.28 + 0.9 * R() ** 3);
    }
    for (const [x, z, r] of ter.d.craters)
      if (r > 3)
        for (let i = 0; i < 9 * k; i++) {
          const a = R() * 6.283,
            d = r * (1.0 + R() ** 2 * 0.9);
          add(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.08 + 0.055 * r * R() ** 2.2);
        }
    const mat = new THREE.ShaderMaterial({
      uniforms: this.S,
      vertexShader: `${MAPS} uniform vec3 sunD; varying vec3 vP,vN; varying float vS,vA; void main(){ vec4 w=instanceMatrix*vec4(position,1.); vP=w.xyz; mat3 m=mat3(instanceMatrix); vN=m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))); vS=inSun(w.xz,.2,step(0.,-sunD.x)*2.-1.); vA=smoothstep(-.9,.5,position.y); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${NOISE} ${LIGHT} ${DUST} varying vec3 vP,vN; varying float vS,vA; void main(){ vec3 N=normalize(vN), W=cameraPosition-vP, V=normalize(W); float n=vn(vP.xz*31.+vP.y*17.), m=vn(vP.xz*9.-vP.y*13.); N=normalize(N+.28*(vec3(n,vn(vP.yz*27.),vn(vP.xy*29.))-.5)); float s=vS; if(s>0.&&dot(W,W)<8000.) s*=things(vP,normalize(vN)); float alb=.20+.10*m+.05*n; vec3 c=alb*sunC*max(dot(N,sunD),0.)*s*.95; c+=alb*(fillC*(.55+.45*N.y)*3.1+earC*max(dot(N,earD),0.)*2.2)*mix(.35,1.,vA); c+=alb*lampsAt(vP,N,.15)*warm; gl_FragColor=vec4(c,1.); }`,
    });
    const shape = (i, det) => {
      const g = new THREE.IcosahedronGeometry(1, det),
        p = g.attributes.position,
        rr = rng(i * 31 + 5),
        pl = Array.from({ length: 13 }, () => {
          const a = rr() * 6.283,
            y = rr() * 2 - 1,
            q = Math.sqrt(1 - y * y);
          return [V(Math.cos(a) * q, y, Math.sin(a) * q), 0.62 + rr() * 0.3];
        }),
        v = V();
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j);
        let s = 1;
        for (const [n, h] of pl) {
          const d = v.dot(n);
          if (d > h) s = Math.min(s, h / d + 0.05 * (1 - h / d));
        }
        p.setXYZ(j, v.x * s, v.y * s, v.z * s);
      }
      g.computeVertexNormals();
      return g;
    };
    this.stones = new Stones(
      this.scene,
      mat,
      list.map((m, i) => ({ m, hi: shape(i, i < 4 ? 1 : 3), lo: shape(i, i < 4 ? 0 : 1) })),
    );
  }
  // every piece of the yard is set down on the real ground
  settle() {
    const y = this.yard,
      h = y.w.home,
      G = H.ground;
    this.dy = {};
    for (const [n, p] of Object.entries(y.w.pivot)) {
      const at = h[n]?.at || [p[0], p[2]];
      this.dy[n] = this.ter.height(at[0], at[1]) - G;
    }
    this.dy.doorOut = 0;
    const like = {
      ball: 'golf',
      club: 'golf',
      hammer: 'stand',
      feather: 'stand',
      rocket: 'pad',
      wFL: 'rover',
      wFR: 'rover',
      wBL: 'rover',
      wBR: 'rover',
    };
    for (const [a, b] of Object.entries(like)) this.dy[a] = this.dy[b];
    for (const n of Object.keys(y.parts)) y.turn(n, [0, 0, 0], [0, this.dy[n] || 0, 0]);
    for (const n of Object.keys(this.house.parts)) this.house.turn(n);
  }
  // dust in the light that falls through the side window
  beam() {
    const n = 40,
      p = [],
      q = [],
      I = [];
    for (let i = 0; i <= n; i++)
      for (const s of [0, 1]) {
        const a = (i / n) * 6.2832;
        p.push(-2.93, H.port.y + Math.sin(a) * H.port.r * 0.97, H.port.z + Math.cos(a) * H.port.r * 0.97);
        q.push(s);
      }
    for (let i = 0; i < n; i++) {
      const k = i * 2;
      I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('far', new THREE.Float32BufferAttribute(q, 1));
    g.setIndex(I);
    const m = (this.shaft = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.S,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute float far; uniform vec3 sunD; varying vec3 vP,vN; varying float vF; void main(){ vec3 c=vec3(-2.93,${H.port.y.toFixed(3)},${H.port.z.toFixed(3)}), n=normalize(position-c); vN=n; vec3 w=position-sunD*far*min(5.86/max(-sunD.x,.2),position.y/max(sunD.y,.001)); vP=w; vF=far; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
        fragmentShader: `uniform vec3 sunC,sunD; uniform float sunHere,time; varying vec3 vP,vN; varying float vF; ${NOISE} void main(){ if(sunD.x>-.2) discard; vec3 E=normalize(cameraPosition-vP); vec3 n=normalize(vN-sunD*dot(vN,sunD)); vec3 e=normalize(E-sunD*dot(E,sunD)); float k=pow(abs(dot(n,e)),1.6); float d=.55+.9*fbm(vP.xy*2.2+vP.z*1.7+time*.03); gl_FragColor=vec4(sunC*k*d*.014*sunHere*(1.-.55*vF),1.); }`,
      }),
    ));
    m.frustumCulled = false;
    m.renderOrder = 4;
    this.scene.add(m);
  }
  size(w, h, dpr) {
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
    const W = Math.round(w * dpr),
      Hh = Math.round(h * dpr);
    this.post.size(W, Hh);
    this.sky.px.value = Hh / 900;
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.W = W;
    this.HH = Hh;
  }
  // slow computers: 1 = shadows every second picture and fewer tiny stones, 2 = also softer edges
  quality(n) {
    if (n === this.level) return;
    this.level = n;
    if (n === 2 && this.post.main.samples > 2) {
      this.post.main.dispose();
      this.post.main.samples = 2;
    }
  }
  // the lamps that matter most for the ground here
  near(p) {
    const S = this.S,
      L = [
        [V(0, 1.7, -2.1), V(1, 0.74, 0.46), 1.5],
        [V(5.9, 2.3, 2.92), V(1, 0.74, 0.42), 1.1],
        [V(4.6, 2.1, -2.4), V(1, 0.7, 0.36), 0.9],
        [V(5.7, 1.95, -4.9), V(1, 0.7, 0.36), 0.9],
        [V(PLACE.chair[0] + 0.75, 0.55, PLACE.chair[1] - 0.2), V(1, 0.66, 0.32), 0.45],
        [V(PLACE.rocket[0], 0.5, PLACE.rocket[1] + 1.9), V(1, 0.7, 0.36), 0.6],
      ].map(l => ({ p: l[0], c: l[1], k: l[2] }));
    for (const l of this.lampAt) L.push({ p: l.head, c: l.c ? V(...l.c) : V(1, 0.72, 0.4), k: 1.25 * l.g });
    if (this.extra) for (const e of this.extra) if (e.k > 0.004) L.push(e);
    L.sort((a, b) => a.p.distanceToSquared(p) / (a.k + 0.01) - b.p.distanceToSquared(p) / (b.k + 0.01));
    for (let i = 0; i < LAMPS; i++) {
      const l = L[i],
        q = S.lampP.value[i];
      if (l) {
        q.set(l.p.x, l.p.y, l.p.z, l.k);
        S.lampC.value[i].copy(l.c);
      } else q.w = 0;
    }
  }
  // soft dark places under things. big ones keep theirs, moving ones are added by whoever moves them
  under(p) {
    const Q = this.S.spots.value,
      L = (this.shades ||= [
        ...Object.entries({
          chair: 0.75,
          scope: 0.4,
          golf: 1.15,
          helm: 0.62,
          drop: 0.9,
          rocket: 1.7,
          dish: 0.85,
          plaque: 0.5,
          duck: 0.85,
          solar: 0.5,
        }).map(([k, r]) => [PLACE[k][0], PLACE[k][1], r, 0.55]),
        ...this.lampAt.map(l => [l.x, l.z, 0.24, 0.6]),
        ...(this.boulders || []).map(b => [b[0], b[1], b[2] * 1.15, 0.55]),
      ]),
      d = q => (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2 - q[2] * 6;
    if (!this.near2 || this.tick2-- <= 0) {
      this.near2 = L.map(q => [d(q), q])
        .filter(q => q[0] < 1200)
        .sort((a, b) => a[0] - b[0])
        .slice(0, 10)
        .map(q => q[1]);
      this.tick2 = 12;
    }
    const M = this.moving || [];
    for (let i = 0; i < 10; i++) {
      const q = M[i] || this.near2[i - M.length];
      q ? Q[i].set(q[0], q[1], q[2], q[3]) : Q[i].set(0, 0, 1, 0);
    }
  }
  // everything that has to be right before a picture is drawn: lamps, stones, shadows
  ready(time) {
    const c = this.cam,
      S = this.S;
    this.r.info.reset();
    S.time.value = time;
    S.warm.value = this.warm;
    if (this.flash) S.fillC.value.copy(this.fill0).add(this.flash);
    this.lampState();
    this.near(c.position);
    this.under(c.position);
    this.ter.update(c.position);
    this.scene.updateMatrixWorld();
    c.updateMatrixWorld();
    this.stones?.update(c, this.HH, this.level);
    const at = this.shadowAt || c.position;
    if (S.sunD.value.y > -0.01) this.sun.draw(at, S.sunD.value, this.shadowDirty, this.level, this.indoors);
    this.shadowDirty = false;
    this.visor?.draw();
  }
  draw(time) {
    this.paint(time);
    this.post.finish(time);
  }
  // the picture before the last touch: without the glow, and nobody sees it yet
  paint(time) {
    const { r } = this;
    this.ready(time);
    if (this.probeIn.busy) this.probeIn.step(r, this.scene);
    else if (this.probeOut.busy) this.probeOut.step(r, this.scene);
    const u = this.post.last.uniforms;
    u.exposure.value = SCR.exposure.value = this.exposure;
    r.setRenderTarget(this.post.main);
    r.clear();
    r.render(this.scene, this.cam);
  }
}
// Stones. Only those in view are drawn, far ones with fewer corners. The ones behind you still throw their shadow.
class Stones {
  constructor(scene, mat, kinds) {
    this.kinds = kinds.map(({ m, hi, lo }) => {
      const n = m.length,
        a = new Float32Array(n * 16),
        c = new Float32Array(n * 4),
        s = V();
      m.forEach((q, i) => {
        q.toArray(a, i * 16);
        s.setFromMatrixScale(q);
        c.set([q.elements[12], q.elements[13], q.elements[14], Math.max(s.x, s.y, s.z)], i * 4);
      });
      const mk = (g, cast) => {
        const o = new THREE.InstancedMesh(g, mat, n);
        o.frustumCulled = o.visible = false;
        o.count = 0;
        o.name = 'rocks';
        o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        if (cast) o.layers.set(CAST);
        scene.add(o);
        return o;
      };
      return { n, a, c, see: [mk(hi), mk(lo)], cast: [mk(hi, 1), mk(lo, 1)] };
    });
    this.F = new THREE.Frustum();
    this.M = new THREE.Matrix4();
    this.p = V(1e9, 0, 0);
    this.d = V();
    this.dir = V();
    this.pc = V(1e9, 0, 0);
    this.fov = 0;
  }
  // pick: gives 0 (not at all), 1 (fine) or 2 (simple) for a stone
  fill(set, pick) {
    for (const k of this.kinds) {
      const [f, s] = k[set],
        A = f.instanceMatrix.array,
        B = s.instanceMatrix.array;
      let i = 0,
        j = 0;
      for (let q = 0; q < k.n; q++) {
        const w = pick(k.c[q * 4], k.c[q * 4 + 1], k.c[q * 4 + 2], k.c[q * 4 + 3]);
        if (!w) continue;
        const to = w === 1 ? A : B,
          o = (w === 1 ? i++ : j++) * 16;
        for (let z = 0; z < 16; z++) to[o + z] = k.a[q * 16 + z];
      }
      for (const [o, n] of [
        [f, i],
        [s, j],
      ]) {
        o.count = n;
        o.visible = n > 0;
        if (n) {
          o.instanceMatrix.clearUpdateRanges();
          o.instanceMatrix.addUpdateRange(0, n * 16);
          o.instanceMatrix.needsUpdate = true;
        }
      }
    }
  }
  update(cam, H, level = 0) {
    const e = cam.position,
      d = cam.getWorldDirection(this.d);
    if (this.p.distanceToSquared(e) > 0.36 || this.dir.dot(d) < 0.996 || Math.abs(this.fov - cam.fov) > 2 || this.H !== H) {
      this.p.copy(e);
      this.dir.copy(d);
      this.fov = cam.fov;
      this.H = H;
      const pl = this.F.setFromProjectionMatrix(this.M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes,
        px = H / 2 / Math.tan((cam.fov * Math.PI) / 360),
        least = level ? 0.9 : 0.5,
        fine = level ? 13 : 8;
      this.fill('see', (x, y, z, r) => {
        const D = Math.sqrt((x - e.x) ** 2 + (y - e.y) ** 2 + (z - e.z) ** 2),
          s = (r / Math.max(D, 0.1)) * px;
        if (s < least) return 0;
        const m = -(r + 0.6 + D * 0.12);
        for (let i = 0; i < 4; i++) {
          const p = pl[i];
          if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < m) return 0;
        }
        return s > fine ? 1 : 2;
      });
    }
    if (this.pc.distanceToSquared(e) > 9) {
      this.pc.copy(e);
      this.fill('cast', (x, y, z, r) => {
        const D = Math.hypot(x - e.x, z - e.z);
        return D < 17 ? 1 : D < 32 || (r > 0.11 && D < 105) ? 2 : 0;
      });
    }
  }
}
// marks of boots and wheels: a table with a few places for every square metre around you
export class Prints {
  constructor() {
    this.n = 64;
    this.k = 6;
    this.a = new Float32Array(this.n * this.k * this.n * 4);
    this.next = new Uint8Array(this.n * this.n);
    this.t = new THREE.DataTexture(this.a, this.n * this.k, this.n, THREE.RGBAFormat, THREE.FloatType);
    this.t.minFilter = this.t.magFilter = THREE.NearestFilter;
    this.t.needsUpdate = true;
    this.u = { prints: val(this.t), printC: val(new THREE.Vector2()) };
    this.log = [];
  }
  // kind: 1 left boot, 2 right boot, 3 wheel, 4 a robot, 5 a cat, 6 a dog
  add(x, z, a, kind, keep = true) {
    const R = kind === 3 ? 0.3 : kind > 4 ? 0.07 : 0.2;
    for (let j = Math.floor(z - R); j <= Math.floor(z + R); j++)
      for (let i = Math.floor(x - R); i <= Math.floor(x + R); i++) {
        const I = ((i % 64) + 64) % 64,
          J = ((j % 64) + 64) % 64,
          c = J * 64 + I,
          s = this.next[c];
        this.next[c] = (s + 1) % this.k;
        const o = (J * this.n * this.k + I * this.k + s) * 4;
        this.a[o] = x;
        this.a[o + 1] = z;
        this.a[o + 2] = a;
        this.a[o + 3] = kind;
      }
    this.t.needsUpdate = true;
    if (keep) {
      this.log.push([x, z, a, kind]);
      if (this.log.length > 900) this.log.shift();
    }
  }
}
