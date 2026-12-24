// Quiet places: water, rock, fire, mist, and the few things that belong to the person who lives there.
import { PI, V, place, THREE, rng, rb, rod, ring, pipe, txt, pic, SKY, NOISE, FOG, canvas } from './kit.js';
import { base as meBase, blob, ell, cap, half, grp, bot, slipper, laptop } from './me.js';
const hs = (x, y, z) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  },
  ss = t => t * t * (3 - 2 * t),
  mx = (a, b, t) => a + (b - a) * t;
export const n3 = (x, y, z) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z),
    a = ss(x - i),
    b = ss(y - j),
    c = ss(z - k);
  return mx(
    mx(mx(hs(i, j, k), hs(i + 1, j, k), a), mx(hs(i, j + 1, k), hs(i + 1, j + 1, k), a), b),
    mx(mx(hs(i, j, k + 1), hs(i + 1, j, k + 1), a), mx(hs(i, j + 1, k + 1), hs(i + 1, j + 1, k + 1), a), b),
    c,
  );
};
export const f3 = (x, y, z, o = 4) => {
  let a = 0.5,
    s = 0;
  for (let i = 0; i < o; i++) {
    s += a * n3(x, y, z);
    x = x * 2.03 + 3.1;
    y = y * 2.03 + 1.7;
    z = z * 2.03 + 5.3;
    a *= 0.5;
  }
  return s;
};
export const rough = (p, amp, f, s = 0) => ({
  ...p,
  lo: p.lo.map(v => v - amp),
  hi: p.hi.map(v => v + amp),
  d: (x, y, z) => p.d(x, y, z) + (f3(x * f + s, y * f, z * f, 4) - 0.47) * amp * 2,
});
export const GL = `
vec3 milky(vec3 d,vec3 n,vec3 c,float w){ n=normalize(n); c=normalize(c-n*dot(c,n)); float t=dot(d,n), a=atan(dot(d,cross(n,c)),dot(d,c)), b=exp(-t*t/(w*w)), k=pow(max(cos(a),0.),2.5), f=fbm(vec2(a*3.4,t*10.)+3.), u=smoothstep(.42,.72,fbm(vec2(a*6.,t*24.)+9.))*exp(-t*t/(w*w*.16)); return mix(vec3(.13,.22,.50),vec3(.95,.70,.62),k*.75)*b*(.18+1.1*f*f*2.)*(.30+1.2*k)*(1.-.8*u)*.62+(star(d,130.)*1.1+star(d,210.)*.7)*b*(.4+.8*k); }
`;
const leaves = (h, k) =>
  canvas(512, 512, (g, a) => {
    const r = rng(6);
    g.translate(a / 2, a / 2);
    for (let i = 0; i < 260; i++) {
      const t = r() * 6.28,
        d = Math.sqrt(r()) * a * 0.44;
      g.save();
      g.translate(Math.cos(t) * d, Math.sin(t) * d);
      g.rotate(t + r() * 1.6 - 0.8);
      g.fillStyle = `hsl(${h + r() * k},${32 + r() * 22}%,${34 + r() * 30}%)`;
      g.beginPath();
      g.moveTo(-22, 0);
      g.quadraticCurveTo(0, -15, 26, 0);
      g.quadraticCurveTo(0, 15, -22, 0);
      g.fill();
      g.restore();
    }
  });
export function base(seed, atlas = 2048) {
  const w = meBase(seed, atlas),
    W1 = [1, 1, 1];
  w.def('rock', { albedo: W1, rough: 0.62, gloss: 0.8 });
  w.def('snow', { albedo: [0.86, 0.9, 0.96], rough: 0.8, gloss: 0.4 });
  w.def('wood', {
    albedo: [0.42, 0.32, 0.22],
    rough: 0.5,
    gloss: 0.8,
    map: () =>
      canvas(256, 256, (g, a, b) => {
        const r = rng(4);
        g.fillStyle = '#baa387';
        g.fillRect(0, 0, a, b);
        for (let i = 0; i < 260; i++) {
          g.strokeStyle = r() < 0.5 ? `rgba(86,60,36,${r() * 0.22})` : `rgba(244,226,200,${r() * 0.18})`;
          g.lineWidth = 0.5 + r() * 2;
          const y = r() * b;
          g.beginPath();
          g.moveTo(0, y);
          g.bezierCurveTo(a * 0.3, y + r() * 10 - 5, a * 0.7, y + r() * 10 - 5, a, y);
          g.stroke();
        }
      }),
  });
  w.def('leaf', { albedo: [0.3, 0.5, 0.4], rough: 0.7, gloss: 0.5, cut: 1, double: 1, cast: false, map: () => leaves(146, 26) });
  w.def('fresh', { albedo: [0.4, 0.6, 0.3], rough: 0.7, gloss: 0.5, cut: 1, double: 1, cast: false, map: () => leaves(88, 30) });
  w.def('fire', {
    kind: 'glass',
    make: (u, vs) =>
      new THREE.ShaderMaterial({
        vertexShader: vs,
        uniforms: u,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fragmentShader: `varying vec2 vU; varying vec3 vT; ${NOISE} uniform float time; void main(){ float K=vT.x*20., x=vU.x*K, e=smoothstep(0.,.8/K,vU.x)*(1.-smoothstep(1.-.8/K,1.,vU.x)); float n=fbm(vec2(x*2.,vU.y*2.4-time*1.7)), h=(.30+.85*fbm(vec2(x*1.3+7.,time*.7)))*e+.002, f=step(.02,e)*(1.-smoothstep(h*.12,h,vU.y))*smoothstep(.12,.62,n+(1.-vU.y)*.42); gl_FragColor=vec4(mix(vec3(1.,.20,.03),vec3(1.,.72,.28),f*f)*f*2.6,1.); }`,
      }),
  });
  w.def('mist', {
    kind: 'glass',
    order: 4,
    make: (u, vs) =>
      new THREE.ShaderMaterial({
        vertexShader: vs,
        uniforms: u,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        fragmentShader: `varying vec2 vU; varying vec3 vT; centroid varying vec3 vP; ${NOISE} uniform float time; void main(){ vec2 q=(vU-.5)*2.; float a=(1.-smoothstep(.35,1.,abs(q.x)))*(1.-smoothstep(.05,1.,abs(q.y))), n=fbm(vP.xy*vec2(.16,.5)+vP.z*.37+time*.02); gl_FragColor=vec4(vT,a*smoothstep(.22,.80,n)*.85); }`,
      }),
  });
  return w;
}
// water that mirrors everything above it. wave: GLSL that sets the slope g from q. body: GLSL that sets c from r (mirror) and f (how much it mirrors)
export const water = (w, name, wave, body, more = '') =>
  w.def(name, {
    kind: 'glow',
    noMirror: true,
    make: (u, vs, st) =>
      new THREE.ShaderMaterial({
        vertexShader: vs,
        uniforms: { ...u, refl: { value: st.mirror.rt.texture }, tm: { value: st.mirror.mat } },
        fragmentShader: `uniform sampler2D refl; uniform mat4 tm; centroid varying vec3 vP; varying vec2 vU; ${SKY} ${more} void main(){ vec3 W=cameraPosition-vP, E=normalize(W); float L=length(W); vec2 q=vP.xz, g=vec2(0.); ${wave} vec3 N=normalize(vec3(-g.x,1.,-g.y)); vec4 k=tm*vec4(vP,1.); vec2 uv=k.xy/k.w+vec2(g.x,g.y*1.6)*.42; vec3 r=textureLod(refl,uv,.4+min(length(g)*26.,3.)).rgb; float f=.03+.97*pow(1.-clamp(dot(N,E),0.,1.),5.); vec3 c=vec3(0.); ${body} gl_FragColor=vec4(c,1.); }`,
      }),
  });
export const flat = (w, m, x0, x1, y, z0, z1, o = {}) => w.quad(m, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], o); // z0 far, z1 near
export const cushion = (w, x, y, z, W, H, D, tint, o = {}) => {
  const g = new THREE.SphereGeometry(1, 30, 20),
    P = g.attributes.position,
    s = v => Math.sign(v) * Math.abs(v) ** 0.42;
  for (let i = 0; i < P.count; i++) {
    const a = s(P.getX(i)),
      b = s(P.getY(i)),
      c = P.getZ(i);
    P.setXYZ(
      i,
      ((a * W) / 2) * (1 - 0.05 * Math.abs(c)),
      ((b * H) / 2) * (1 - 0.05 * Math.abs(c)),
      ((Math.sign(c) * Math.abs(c) ** 0.75 * D) / 2) * (1 - 0.55 * Math.max(Math.abs(a), Math.abs(b)) ** 6),
    );
  }
  g.computeVertexNormals();
  return w.put('cloth', g, place(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), { tint });
};
export const books = (w, x, y, z, n, seed = 1, o = {}) => {
  const r = rng(seed),
    C = ['#d9623c', '#2f6ea8', '#e9e0cc', '#e8a23a', '#3c8f86', '#5a5f9c', '#c9d3dc'];
  let p = x;
  for (let i = 0; i < n; i++) {
    const t = 0.022 + r() * 0.03,
      h = 0.17 + r() * 0.09;
    rb(w, 'paint', p + t / 2, y, z, t, h, 0.14 + r() * 0.03, 0.003, {
      tint: C[(r() * 7) | 0],
      rs: 1,
      rz: i === n - 1 && !o.flat ? -0.18 : 0,
    });
    p += t + 0.002;
  }
  return p;
};
export const lantern = (w, s = 1, o = {}) =>
  w.at(
    0,
    0,
    0,
    0,
    () => {
      const c = o.c || '#ffb65c';
      w.cyl('dark', 0, 0, 0, 0.07, 0.08, 0.022, { seg: 24, tint: '#7a8290' });
      w.cyl('q', 0, 0.04, 0, 0.03, 0.036, 0.1, { seg: 20, tint: c });
      w.cyl('glass', 0, 0.024, 0, 0.06, 0.06, 0.15, { seg: 24, open: true });
      for (let i = 0; i < 4; i++)
        w.cyl('dark', Math.sin((i * PI) / 2 + 0.78) * 0.064, 0.022, Math.cos((i * PI) / 2 + 0.78) * 0.064, 0.004, 0.004, 0.152, {
          seg: 6,
          tint: '#7a8290',
        });
      w.cyl('dark', 0, 0.174, 0, 0.04, 0.076, 0.04, { seg: 24, tint: '#7a8290' });
      ring(w, 'dark', 0, 0.235, 0, 0.045, 0.0045, { tint: '#7a8290' });
      w.halo(0, 0.09, 0, 0.42 * s, c, 0.75);
      w.lamp(0, 0.1, 0, c, (o.k ?? 0.16) * s * s, 0.045);
    },
    { s },
  );
export const cup = (w, x, y, z, c = '#e9eef2', o = {}) => {
  w.lathe(
    'gloss',
    [
      [0, 0],
      [0.026, 0],
      [0.033, 0.006],
      [0.0385, 0.026],
      [0.0405, 0.06],
      [0.0405, 0.088],
      [0.0385, 0.0905],
      [0.0365, 0.088],
      [0.036, 0.066],
      [0, 0.064],
    ],
    x,
    y,
    z,
    { tint: c, seg: 40 },
  );
  w.cyl('gloss', x, y + 0.071, z, 0.0358, 0.0358, 0.002, { tint: o.t || '#8a5a1e', seg: 20 });
  if (o.steam !== 0) w.steam(x, y + 0.075, z, 0.13, 0.3, '#dfeaf4', 0.3);
};
export const plant = (w, x, y, z, s = 1, o = {}) =>
  w.at(
    x,
    y,
    z,
    o.ry || 0,
    () => {
      w.lathe(
        'paint',
        [
          [0, 0],
          [0.085, 0],
          [0.115, 0.17],
          [0.105, 0.17],
          [0.095, 0.15],
          [0, 0.15],
        ],
        0,
        0,
        0,
        { tint: o.c || '#d8dde2', seg: 24 },
      );
      for (let i = 0; i < (o.n || 15); i++) {
        const a = i * 2.4,
          t = 0.25 + (i % 5) * 0.17,
          l = 0.34 + (i % 4) * 0.08;
        w.quad('paint', [-0.035, 0, 0], [0.035, 0, 0], [0.035, 1, 0], [-0.035, 1, 0], {
          nu: 2,
          nv: 8,
          two: true,
          tint: ['#3f8f6a', '#57a880', '#2f7a5c'][i % 3],
          bend: (p, u, v) => {
            const wd = (u - 0.5) * 0.085 * Math.sin(Math.min(1, v * 1.04 + 0.06) * PI) ** 0.7,
              r = Math.sin(t * v * 1.6) * l * 0.9,
              h = 0.13 + Math.cos(t * v * 1.5) * v * l;
            return V(Math.sin(a) * r + Math.cos(a) * wd, h - Math.abs(u - 0.5) * 0.02, Math.cos(a) * r - Math.sin(a) * wd);
          },
        });
      }
    },
    { s },
  );
export const telescope = (w, o = {}) => {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.4;
    w.tube(
      'metal',
      [
        [0, 1.08, 0],
        [Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4],
      ],
      0.016,
      { tint: '#c9a06a' },
    );
  }
  w.at(
    0,
    1.16,
    0,
    o.ry || 0,
    () => {
      const T = '#e8edf2';
      rod(w, 'gloss', 0, 0, -0.62, 0.072, 0.072, 0.86, { tint: T, seg: 30 });
      rod(w, 'metal', 0, 0, -0.68, 0.082, 0.082, 0.09, { tint: '#d6a860', seg: 30 });
      rod(w, 'metal', 0, 0, 0.22, 0.05, 0.05, 0.16, { tint: '#d6a860', seg: 24 });
      rod(w, 'dark', 0, 0, 0.36, 0.03, 0.034, 0.1, { seg: 20 });
      rod(w, 'gloss', 0.1, 0.05, -0.18, 0.018, 0.018, 0.36, { tint: '#2f3a4a' });
      w.cyl('metal', 0, -0.1, 0, 0.04, 0.05, 0.08, { tint: '#d6a860' });
    },
    { rx: o.up ?? 0.42 },
  );
};
// a small wooden boat, 3 m long, looks along z
export const boat = (w, o = {}) => {
  const S = 3.1,
    h = (u, v) => {
      const a = u * 2 - 1,
        t = v * 2 - 1,
        b = 0.6 * Math.max(0.0004, 1 - Math.abs(t) ** 2.6) ** 0.75;
      return V(a * b, -0.02 + 0.2 * t * t - 0.4 * (1 - Math.abs(a) ** 2.4) * (1 - t ** 6), (t * S) / 2);
    };
  w.at(0, 0.34, 0, 0, () => {
    w.quad('wood', [0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], {
      nu: 22,
      nv: 40,
      two: true,
      bend: (p, u, v) => h(u, v),
      tint: o.c || '#7ea6b8',
      tintBack: '#e2c09a',
      us: 2,
    });
    for (const s of [0, 1])
      w.tube(
        'wood',
        Array.from({ length: 21 }, (_, i) => {
          const p = h(s, i / 20);
          return [p.x, p.y + 0.008, p.z];
        }),
        0.022,
        { tint: '#f0d2a8', rs: 8, seg: 50 },
      );
    for (const z of [-0.55, 0.4]) w.box('wood', 0, -0.16, z, 1.02, 0.03, 0.24, { seg: 0.15, tint: '#ecc79a' });
    if (o.oars !== 0)
      for (const s of [-1, 1])
        w.tube(
          'wood',
          [
            [s * 0.2, 0.02, 1.2],
            [s * 0.32, 0.06, -0.9],
          ],
          0.016,
          { tint: '#ecc79a' },
        );
  });
};
export const stick = (w, m, a, b, r, o = {}) => {
  const A = V(...a),
    B = V(...b),
    d = B.clone().sub(A),
    l = d.length();
  return w.put(
    m,
    new THREE.CylinderGeometry(o.r1 || r, r, l, o.seg || 8, o.hs || 1),
    new THREE.Matrix4().compose(
      A.add(B).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
      V(1, 1, 1),
    ),
    o,
  );
};
export const stone = (w, x, y, z, r, seed, o = {}) => {
  const R = Array.isArray(r) ? r : [r, r * 0.72, r * 0.9],
    c = Math.max(...R) / (o.n || 9),
    p = rough(ell([x, y, z], R), Math.min(...R) * 0.3, 1.5 / Math.max(...R), seed);
  w.put('rock', blob([p], [], c), null, { tint: o.c || '#8c98a6' });
  if (o.snow)
    w.put(
      'snow',
      blob(
        [rough(ell([x, y + R[1] * 0.16, z], [R[0] * 0.98, R[1] * 0.98, R[2] * 0.98]), Math.min(...R) * 0.26, 1.5 / Math.max(...R), seed)],
        [{ k: R[1] * 0.3, d: (a, b) => b - y - R[1] * 0.42 }],
        c,
      ),
      null,
      {},
    );
};
export const blaze = (w, x, y, z, s = 1, o = {}) => {
  for (const a of [0, 0.9, -0.9]) w.card('fire', x, y + 0.52 * s, z, 1.0 * s, 1.15 * s, { ry: a, tint: [0.075, 0, 0] });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    stick(
      w,
      'wood',
      [x + Math.sin(a) * 0.34 * s, y, z + Math.cos(a) * 0.34 * s],
      [x - Math.sin(a) * 0.06 * s, y + 0.22 * s, z - Math.cos(a) * 0.06 * s],
      0.045 * s,
      { tint: '#6a4c38' },
    );
  }
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 2 * PI;
    stone(w, x + Math.sin(a) * 0.56 * s, y + 0.02, z + Math.cos(a) * 0.56 * s, 0.12 * s, i, { n: 5 });
  }
  w.halo(x, y + 0.35 * s, z, 1.6 * s, '#ff8a30', 0.55);
  w.lamp(x, y + 0.55 * s, z, '#ff8a3a', (o.k ?? 1.0) * s * s, 0.16 * s);
};
export const chair = (w, c = '#e2a03a') => {
  for (const s of [-1, 1]) {
    stick(w, 'metal', [s * 0.27, 0, 0.25], [s * 0.27, 0.6, -0.12], 0.012, { tint: '#aeb8c4' });
    stick(w, 'metal', [s * 0.27, 0, -0.25], [s * 0.27, 0.44, 0.26], 0.012, { tint: '#aeb8c4' });
    stick(w, 'metal', [s * 0.27, 0.44, -0.16], [s * 0.27, 0.98, -0.36], 0.012, { tint: '#aeb8c4' });
    rb(w, 'wood', s * 0.29, 0.6, 0.04, 0.05, 0.02, 0.42, 0.008, {});
  }
  w.quad('cloth', [-0.26, 0.44, 0.26], [0.26, 0.44, 0.26], [0.26, 0.42, -0.17], [-0.26, 0.42, -0.17], {
    nu: 8,
    nv: 8,
    two: true,
    tint: c,
    bend: (p, u, v) => {
      p.y -= 0.05 * Math.sin(u * PI) * Math.sin(v * PI);
    },
  });
  w.quad('cloth', [-0.26, 0.42, -0.17], [0.26, 0.42, -0.17], [0.26, 0.98, -0.36], [-0.26, 0.98, -0.36], {
    nu: 8,
    nv: 8,
    two: true,
    tint: c,
    bend: (p, u, v) => {
      p.z -= 0.05 * Math.sin(u * PI) * Math.sin(v * PI);
    },
  });
};
export const shelf = (w, n, W, seed = 1) => {
  for (let i = 0; i < n; i++) {
    const y = i * 0.46;
    rb(w, 'wood', 0, y, 0, W, 0.035, 0.24, 0.008, { tint: '#d6b088' });
    w.box('soft', 0, y - 0.006, 0.1, W - 0.1, 0.005, 0.01, { tint: '#ffd8a0' });
    w.panel(0, y - 0.012, 0.08, W - 0.15, 0.05, '#ffc880', 5, { rx: PI / 2 });
  }
};
// what is on the screen: the person says hello
export const hello = w =>
  pic(w, 640, 400, (g, a, b) => {
    const k = g.createLinearGradient(0, 0, 0, b);
    k.addColorStop(0, '#0c2440');
    k.addColorStop(1, '#071526');
    g.fillStyle = k;
    g.fillRect(0, 0, a, b);
    const l = (s, y, c, q = 40) => txt(g, s, 40, y, q, c, { a: 'left', w: 600 });
    l('$ whoami', 62, '#7fd0ff');
    l('yu-ting pan', 122, '#ffffff', 54);
    l('$ ls curious/', 206, '#7fd0ff');
    l('networks  kubernetes', 260, '#ffd48a', 36);
    l('ai-agents  ???', 308, '#ffd48a', 36);
    l('$', 362, '#7fd0ff');
    g.fillStyle = '#ffffff';
    g.fillRect(76, 342, 20, 38);
  });
export const mac = (w, x, y, z, ry = 0, o = {}) =>
  w.at(x, y, z, ry, () => laptop(w, { uv: (w.hello ??= hello(w)), t: '#6fb8ff', k: o.k ?? 1.6 }), { s: o.s || 1.12 });
// an open notebook with the questions that would not go away
export const notes = (w, x, y, z, ry = 0, s = 1) =>
  w.at(
    x,
    y,
    z,
    ry,
    () => {
      rb(w, 'cloth', 0, 0, 0, 0.43, 0.012, 0.3, 0.006, { tint: '#e9a12c' });
      const pg = (k, lines) =>
        w.quad(
          'print',
          [k < 0 ? -0.205 : 0.003, 0.016, 0.142],
          [k < 0 ? -0.003 : 0.205, 0.016, 0.142],
          [k < 0 ? -0.003 : 0.205, 0.016, -0.142],
          [k < 0 ? -0.205 : 0.003, 0.016, -0.142],
          {
            nu: 10,
            nv: 4,
            tint: '#ffffff',
            bend: (p, u) => {
              const t = k < 0 ? 1 - u : u;
              p.y += 0.016 * Math.sin(Math.min(1, t * 1.25) * PI) * (1 - t * 0.4);
            },
            uv: pic(w, 300, 420, (g, a, b) => {
              g.fillStyle = '#fbf5e6';
              g.fillRect(0, 0, a, b);
              g.strokeStyle = 'rgba(70,120,170,.28)';
              for (let i = 2; i < 13; i++) {
                g.beginPath();
                g.moveTo(18, i * 32);
                g.lineTo(a - 18, i * 32);
                g.stroke();
              }
              lines.forEach(([t, yy, q, c]) => txt(g, t, 26, yy, q, c || '#22314a', { a: 'left', f: 'HAND', max: a - 48 }));
            }),
          },
        );
      pg(-1, [
        ['Why does it', 72, 40],
        ['hang forever?', 114, 40],
        ['solved!', 158, 34, '#d2451e'],
        ['Added it back.', 236, 40],
        ['Still deleted?', 278, 40],
        ['solved!', 322, 34, '#d2451e'],
      ]);
      pg(1, [
        ['Next:', 74, 46],
        ['what I don\u2019t', 146, 40],
        ['know yet', 188, 40],
        ['?', 312, 150, '#2f7fc8'],
      ]);
      w.at(0.1, 0.034, 0.02, 0.5, () => {
        w.cyl('gloss', 0, 0, 0, 0.0055, 0.0055, 0.16, { rz: PI / 2, tint: '#2f7fc8', seg: 10 });
      });
    },
    { s },
  );
export const robot = (w, x, y, z, ry = 0, s = 1, o = {}) => w.at(x, y, z, ry, () => bot(w, 0, { c: '#f0b32c', ...o }), { s });
export const slippers = (w, x, y, z, ry = 0, s = 1) =>
  w.at(
    x,
    y,
    z,
    ry,
    () => {
      w.at(-0.075, 0, 0, 0.06, () => slipper(w));
      w.at(0.082, 0, -0.035, -0.1, () => slipper(w));
    },
    { s },
  );
export const bulbs = (w, a, b, sag, n, o = {}) => {
  const q = w.wire('dark', a, b, sag, 0.005),
    c = o.c || '#ffc67a';
  for (let i = 0; i < n; i++) {
    const [x, y, z] = q((i + 0.5) / n);
    w.cyl('dark', x, y - 0.045, z, 0.01, 0.013, 0.04, { seg: 8 });
    w.sph('bulb', x, y - 0.066, z, o.r || 0.021, { tint: c, ws: 10, hs: 8, sy: 1.2 });
    w.halo(x, y - 0.064, z, o.h || 0.2, '#ffb050', 0.55);
    if (i % (o.e || 2) === 0) w.lamp(x, y - 0.1, z, c, o.k || 0.1, 0.04);
  }
  return q;
};
