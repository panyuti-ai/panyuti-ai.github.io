// Shared pieces for the twelve quick pictures: materials, night sky, knobs, dials, screens.
import { World, THREE, V, place, rng, lin } from './world.js';
import { canvas, NOISE, FOG } from './view.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { THREE, V, place, rng, lin, canvas, NOISE, FOG };
export const PI = Math.PI;
export const PR = [
  ['KUEUE', '20824', 15, 204],
  ['GOBGP', '4010', 5, 64],
  ['CONTAINERLAB', '3669', 18, 41],
  ['KNE', '829', 14, 93],
  ['ORB-AGENT', '919', 6, 43],
  ['JOBSET', '1429', 1, 53],
  ['KNE', '830', 4, 24],
  ['KNE', '837', 29, 75],
].map(([n, p, f, t], i) => ({ n, p, f, t, i }));
export const SKY = `${NOISE} uniform float time;
float star(vec3 d,float k){ vec2 p=vec2(atan(d.x,-d.z)*sqrt(max(.05,1.-d.y*d.y)),d.y*1.2)*k, i=floor(p), f=fract(p)-.5; float r=h21(i); vec2 o=(vec2(h21(i+7.3),h21(i+3.1))-.5)*.6; return step(.5,r)*(1.-smoothstep(0.,.17*r,length(f-o)))*pow(h21(i+11.),3.)*2.6; }
vec3 moonAt(vec3 d,vec3 m,float r){ m=normalize(m); float a=acos(clamp(dot(d,m),-1.,1.)); vec3 u=normalize(cross(vec3(0.,1.,0.),m)), v=cross(m,u); vec2 q=vec2(dot(d,u),dot(d,v))/r; float k=(1.-smoothstep(r*.96,r,a)), z=sqrt(max(0.,1.-dot(q,q))); return k*vec3(1.,.96,.88)*(1.25-.6*smoothstep(.40,.66,fbm(q*1.7+4.)))*(.5+.5*z)*1.5+vec3(.20,.34,.62)*(exp(-a*9.)*.5+exp(-a*2.6)*.10); }
vec3 sea(vec3 d,vec3 c,float H,vec3 m,float ph,vec3 deep,vec3 high){ vec2 p=c.xz+d.xz*(c.y+H)/max(-d.y,.0015); float L=length(p-c.xz), fl=1./(1.+L*.012); vec2 e=vec2(.35,0.); vec2 q=p*.16+vec2(time*.05,time*.03); float a=fbm(q)+.5*fbm(q*3.1), gx=fbm(q+e.xy)+.5*fbm((q+e.xy)*3.1)-a, gz=fbm(q+e.yx)+.5*fbm((q+e.yx)*3.1)-a; vec3 n=normalize(vec3(-gx*ph*fl,1.,-gz*ph*fl)), r=reflect(d,n); float fr=.03+.97*pow(1.-max(dot(-d,n),0.),5.), s=max(dot(r,normalize(m)),0.); return mix(deep,high,fr)+vec3(.75,.86,1.)*(pow(s,240.)*2.2+pow(s,28.)*.16); }`;
export function base(seed, atlas = 2048) {
  const w = new World(seed, atlas);
  w.bake = { gather: 160, bounces: 2 };
  const d = (n, o) => w.def(n, o),
    W1 = [1, 1, 1];
  d('paint', { albedo: W1, rough: 0.5 });
  d('matte', { albedo: W1, rough: 0.95, gloss: 0.3 });
  d('gloss', { albedo: W1, rough: 0.16, f0: 0.05 });
  d('metal', { albedo: W1, rough: 0.32, metal: 0.55, f0: 0.6 });
  d('chrome', { albedo: W1, rough: 0.07, metal: 1, f0: 0.8 });
  d('dark', { albedo: [0.035, 0.04, 0.05], rough: 0.5 });
  d('dim', { kind: 'glow', strength: 0.5 });
  d('lit', { kind: 'glow', strength: 1.15 });
  d('soft', { kind: 'glow', strength: 1.9 });
  d('neon', { kind: 'glow', strength: 4.5 });
  d('bulb', { kind: 'glow', strength: 9 });
  d('scr', { kind: 'glow', map: 'atlas', strength: 1.1 });
  d('dial', { kind: 'glow', map: 'atlas', strength: 0.8 });
  d('sg', { kind: 'glow', map: 'atlas', strength: 1.7 });
  d('neonp', { kind: 'glow', map: 'atlas', strength: 2.6 });
  d('print', { albedo: [0.5, 0.5, 0.5], map: 'atlas', rough: 0.7, gloss: 0.5 });
  d('glass', { kind: 'glass', rough: 0.02, strength: 1 });
  d('wood', {
    albedo: [0.32, 0.2, 0.11],
    rough: 0.45,
    map: () =>
      canvas(256, 256, (g, a, b) => {
        const r = rng(4);
        g.fillStyle = '#9a7048';
        g.fillRect(0, 0, a, b);
        for (let i = 0; i < 260; i++) {
          g.strokeStyle = r() < 0.5 ? `rgba(60,34,14,${r() * 0.22})` : `rgba(220,170,110,${r() * 0.16})`;
          g.lineWidth = 0.5 + r() * 2;
          const y = r() * b;
          g.beginPath();
          g.moveTo(0, y);
          g.bezierCurveTo(a * 0.3, y + r() * 10 - 5, a * 0.7, y + r() * 10 - 5, a, y);
          g.stroke();
        }
      }),
  });
  d('tube', {
    kind: 'glass',
    make: (u, vs) =>
      new THREE.ShaderMaterial({
        vertexShader: vs,
        uniforms: u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fragmentShader: `uniform samplerCube env; varying vec3 vT; centroid varying vec3 vN,vP; void main(){ vec3 N=normalize(vN),E=normalize(cameraPosition-vP); float q=abs(dot(N,E)); vec3 c=vT*(.05+.9*pow(1.-q,2.2))+textureLod(env,reflect(-E,N),1.5).rgb*(.04+.5*pow(1.-q,4.)); gl_FragColor=vec4(c,1.); }`,
      }),
  });
  d('bld', {
    albedo: [0.1, 0.12, 0.16],
    make: (u, vs) =>
      new THREE.ShaderMaterial({
        vertexShader: vs,
        uniforms: u,
        fragmentShader: `varying vec3 vI,vT; centroid varying vec3 vN,vP; ${NOISE} ${FOG} void main(){ vec3 n=normalize(vN), c=vT*(vI*.6+vec3(.03,.045,.08)); if(abs(n.y)<.5){ vec2 q=vec2(abs(n.x)>.5?vP.z:vP.x,vP.y)/vec2(1.9,3.1), i=floor(q), f=fract(q), a=fwidth(q); float sd=floor(dot(vT,vec3(37.,91.,53.))*9.), b=clamp(max(a.x,a.y)*1.4,0.,1.), m=mix(step(.16,f.x)*step(f.x,.84)*step(.24,f.y)*step(f.y,.80),.38,b), on=mix(step(.60,h21(i+sd)),.4,b); vec3 l=mix(vec3(1.,.70,.34),vec3(.5,.78,1.),step(.64,h21(i*1.7+sd+9.))); c+=m*(on*l*(.2+1.2*h21(i+5.))+.006); } gl_FragColor=vec4(fogged(c,vP),1.); }`,
      }),
  });
  return w;
}
export const outside = (w, body, more = '') => {
  w.def('out', {
    kind: 'glow',
    make: (u, vs) =>
      new THREE.ShaderMaterial({
        vertexShader: vs,
        uniforms: u,
        side: THREE.DoubleSide,
        fragmentShader: `centroid varying vec3 vP; ${SKY} ${more} vec3 look(vec3 d,vec3 o){ ${body} } void main(){ gl_FragColor=vec4(look(normalize(vP-cameraPosition),cameraPosition),1.); }`,
      }),
  });
  w.sph('out', 0, 0, 0, 800, { ws: 48, hs: 32 });
};
export const rb = (w, m, x, y, z, W, H, D, r = 0.01, o = {}) =>
  w.put(
    m,
    new RoundedBoxGeometry(W, H, D, o.rs || (Math.max(W, H, D) < 0.13 ? 1 : 2), Math.min(r, W / 2.02, H / 2.02, D / 2.02)),
    place(x, y + H / 2, z, o.rx || 0, o.ry || 0, o.rz || 0),
    o,
  );
export const rod = (w, m, x, y, z, r0, r1, h, o = {}) =>
  w.put(m, new THREE.CylinderGeometry(r1, r0, h, o.seg || 20, 1, !!o.open), place(x, y, z + h / 2, PI / 2, 0, 0), o);
export const ring = (w, m, x, y, z, R, r, o = {}) =>
  w.put(m, new THREE.TorusGeometry(R, r, o.rs || 8, o.seg || 28), place(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), o);
// a pipe through points, with round corners
export const pipe = (w, m, pts, r, o = {}) => {
  const p = pts.map(q => V(...q)),
    path = new THREE.CurvePath(),
    R = o.R || 0.2;
  let a = p[0];
  for (let i = 1; i < p.length; i++) {
    if (i === p.length - 1) {
      path.add(new THREE.LineCurve3(a, p[i]));
      break;
    }
    const u = p[i - 1].clone().sub(p[i]),
      v = p[i + 1].clone().sub(p[i]),
      k = Math.min(R, u.length() / 2.01, v.length() / 2.01),
      s = p[i].clone().addScaledVector(u.normalize(), k),
      e = p[i].clone().addScaledVector(v.normalize(), k);
    path.add(new THREE.LineCurve3(a, s));
    path.add(new THREE.QuadraticBezierCurve3(s, p[i], e));
    a = e;
  }
  return w.put(m, new THREE.TubeGeometry(path, o.seg || p.length * 14, r, o.rs || 14), null, o);
};
const FAM = { HAND: 'Hand, Kai, cursive', HEAD: 'B6, sans-serif', RHM: 'B6, sans-serif' },
  fam = o => FAM[o.f || 'RHM'];
export const txt = (g, s, x, y, px, c, o = {}) => {
  g.font = `${o.w || 600} ${px}px ${fam(o)}`;
  g.textAlign = o.a || 'center';
  g.textBaseline = 'middle';
  g.fillStyle = c;
  if (o.max) {
    const q = g.measureText(s).width;
    if (q > o.max) g.font = `${o.w || 600} ${(px * o.max) / q}px ${fam(o)}`;
  }
  g.fillText(s, x, y);
};
export const pic = (w, a, b, fn) => w.atlas.add(a, b, fn);
// things on a flat panel that faces +z in the current frame
export const knob = (w, x, y, r, o = {}) => {
  const h = o.h || r * 1.1,
    a = o.a ?? w.r() * 4 - 2;
  rod(w, o.m || 'gloss', x, y, 0, r, r * 0.86, h, { tint: o.c || '#1c2028' });
  w.put(
    'soft',
    new THREE.BoxGeometry(r * 0.16, r * 0.7, r * 0.06),
    place(x + Math.sin(a) * r * 0.42, y + Math.cos(a) * r * 0.42, h, 0, 0, -a),
    { tint: o.l || '#cfe6ff' },
  );
};
export const btn = (w, x, y, a, b, c, on = 1, o = {}) =>
  rb(w, on ? o.m || 'lit' : 'gloss', x, y - b / 2, (o.d || 0.008) / 2, a, b, o.d || 0.008, 0.003, { tint: on ? c : '#232833', rs: 1 });
export const gauge = (w, x, y, R, v, o = {}) => {
  const c = o.c || '#a9e0ff',
    uv = pic(w, o.px || 170, o.px || 170, (g, W) => {
      g.fillStyle = o.bg || '#0b1a28';
      g.fillRect(0, 0, W, W);
      g.translate(W / 2, W / 2);
      g.strokeStyle = c;
      for (let i = 0; i <= 20; i++) {
        const a = ((135 + i * 13.5) * PI) / 180,
          q = i % 5 ? 0.37 : 0.32;
        g.lineWidth = W * (i % 5 ? 0.01 : 0.02);
        g.beginPath();
        g.moveTo(Math.cos(a) * W * 0.43, Math.sin(a) * W * 0.43);
        g.lineTo(Math.cos(a) * W * q, Math.sin(a) * W * q);
        g.stroke();
      }
      if (o.t) txt(g, o.t, 0, W * 0.2, W * 0.12, c, { max: W * 0.56 });
      if (o.s) txt(g, o.s, 0, W * 0.33, W * 0.1, c);
    });
  w.put('dial', new THREE.CircleGeometry(R, 36), place(x, y, 0.01), { uv });
  ring(w, o.m || 'metal', x, y, 0.01, R * 1.05, R * 0.09, { tint: o.rim || '#8d97a5' });
  const a = ((135 - 270 * v) * PI) / 180;
  w.put(
    'soft',
    new THREE.BoxGeometry(R * 0.05, R * 0.86, 0.003),
    place(x - Math.sin(a) * R * 0.33, y + Math.cos(a) * R * 0.33, 0.016, 0, 0, a),
    { tint: o.n || '#ff6a3a' },
  );
  rod(w, 'gloss', x, y, 0.012, R * 0.11, R * 0.09, 0.01, { tint: '#15181e' });
};
export const screen = (w, x, y, W, H, px, draw, o = {}) => {
  const uv = pic(w, px, Math.round((px * H) / W), draw);
  rb(w, 'gloss', x, y - H / 2 - 0.014, -0.004, W + 0.028, H + 0.028, 0.024, 0.008, { tint: o.c || '#14181f' });
  w.card('scr', x, y, 0.0095, W, H, { uv });
};
export const plate = (w, x, y, z, W, H, p, o = {}) =>
  w.card(o.m || 'scr', x, y, z, W, H, {
    uv: pic(w, o.px || 200, Math.round(((o.px || 200) * H) / W), (g, a, b) => {
      g.fillStyle = o.bg || '#0a1b2b';
      g.fillRect(0, 0, a, b);
      if (o.one) return txt(g, o.one, a / 2, b * 0.54, b * 0.62, o.c || '#bfe6ff', { max: a * 0.9 });
      txt(g, p.n, a / 2, b * 0.33, b * 0.4, o.c || '#d9f0ff', { max: a * 0.9, w: 700 });
      txt(g, '#' + p.p, a / 2, b * 0.74, b * 0.3, o.c2 || '#7cc4ff', { w: 500 });
    }),
    ...(o.o || {}),
  });
export function room(w, X, H, Z, t = {}) {
  const f = (n, a, b, c, d, u, v, m) =>
    n && w.quad(m || t.m || 'paint', a, b, c, d, { nu: Math.round(u), nv: Math.round(v), tint: n, us: t.us });
  const q = 9;
  Z = Math.round(Z * 9) / 9;
  if (t.hole) {
    const [a, b, c, d] = t.hole,
      k = t.back;
    f(k, [-X, 0, 0], [X, 0, 0], [X, c, 0], [-X, c, 0], 44, 10);
    f(k, [-X, d, 0], [X, d, 0], [X, H, 0], [-X, H, 0], 44, 8);
    f(k, [-X, c, 0], [a, c, 0], [a, d, 0], [-X, d, 0], 12, 12);
    f(k, [b, c, 0], [X, c, 0], [X, d, 0], [b, d, 0], 12, 12);
  } else f(t.back, [-X, 0, 0], [X, 0, 0], [X, H, 0], [-X, H, 0], 50, 32);
  f(t.left ?? t.side, [-X, 0, Z], [-X, 0, 0], [-X, H, 0], [-X, H, Z], Z * q, 26);
  f(t.right ?? t.side, [X, 0, 0], [X, 0, Z], [X, H, Z], [X, H, 0], Z * q, 26);
  f(t.top, [-X, H, 0], [X, H, 0], [X, H, Z], [-X, H, Z], 40, Z * q, t.mt);
  f(t.floor, [-X, 0, Z], [X, 0, Z], [X, 0, 0], [-X, 0, 0], 40, Z * q, t.mf);
  f(t.behind, [X, 0, Z], [-X, 0, Z], [-X, H, Z], [X, H, Z], 12, 8);
}
export function t101(w, x, y, z, s, ry = 0.5) {
  w.at(
    x,
    y,
    z,
    ry,
    () => {
      const c = (q, h, a, b, t, m = 'bld') =>
        w.put(m, new THREE.CylinderGeometry(b * 0.7071, a * 0.7071, h, 4), place(0, q + h / 2, 0, 0, PI / 4, 0), { tint: t, cast: false });
      c(0, 110, 64, 46, '#35606c');
      for (let i = 0; i < 8; i++) {
        c(110 + i * 32, 32, 40, 50, '#3f7480');
        c(139.5 + i * 32, 3, 52, 52, '#8fe6ff', 'soft');
      }
      c(366, 22, 32, 24, '#3f7480');
      c(388, 14, 20, 14, '#8fe6ff', 'lit');
      w.cyl('lit', 0, 400, 0, 1.4, 4, 66, { tint: '#bfeaff', seg: 6 });
      w.halo(0, 466, 0, 22 * s, '#ff4a3a', 1.4);
      w.halo(0, 250, 30, 260 * s, '#4ab8e8', 0.16);
    },
    { s },
  );
}
export const LOOK = {
  exposure: 1.1,
  bloom: 0.07,
  vig: 0.6,
  grain: 0.02,
  sat: 1.1,
  con: 0.32,
  ca: 0.003,
  lift: [0.004, 0.007, 0.016],
  gain: [1, 1, 1],
};

export const inv = g => {
  const n = g.attributes.normal,
    i = g.index;
  for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k));
  for (let k = 0; k < i.count; k += 3) {
    const t = i.getX(k + 1);
    i.setX(k + 1, i.getX(k + 2));
    i.setX(k + 2, t);
  }
  return g;
};
// a floor that mirrors the lights
export const shine = (w, name, rgb, wet = 0.9) =>
  w.def(name, {
    albedo: rgb,
    noMirror: true,
    make: (u, vs, st) =>
      new THREE.ShaderMaterial({
        vertexShader: vs,
        uniforms: { ...u, refl: { value: st.mirror.rt.texture }, tm: { value: st.mirror.mat } },
        fragmentShader: `uniform sampler2D refl; uniform mat4 tm; uniform vec3 base; varying vec3 vI,vT; centroid varying vec3 vP; ${NOISE} ${FOG} void main(){ vec3 E=normalize(cameraPosition-vP); float n=fbm(vP.xz*.7); vec4 q=tm*vec4(vP,1.); vec2 uv=q.xy/q.w+(vec2(vn(vP.xz*9.),vn(vP.xz*9.+7.))-.5)*.007; vec3 r=textureLod(refl,uv,1.5+2.*n).rgb*.5+textureLod(refl,uv+vec2(0.,.02),4.).rgb*.5; float f=.05+.95*pow(1.-clamp(E.y,0.,1.),5.); gl_FragColor=vec4(fogged(vT*base*(.7+.6*n)*vI+r*f*mix(1.,.35,n)*${wet.toFixed(2)},vP),1.); }`,
      }),
  });
export function city(w, o) {
  const r = rng(o.seed || 5),
    T = ['#5d6f86', '#6a6474', '#4f6c78', '#7a6f66', '#56607e'];
  for (let i = 0; i < o.n; i++) {
    const z = o.z0 + (o.z1 - o.z0) * (i / o.n) ** 1.3,
      s = Math.abs(z) * (o.wide || 1.1),
      x = (r() * 2 - 1) * s,
      a = 9 + r() * 14,
      h = o.h0 + (o.h1 - o.h0) * r() ** 2.2;
    if (o.keep && Math.abs(x - (o.keep[0] * z) / o.keep[1]) < (o.keep[2] * z) / o.keep[1]) continue;
    w.box('bld', x, o.y, z, a, h, 9 + r() * 10, { ry: (r() - 0.5) * 0.5, tint: T[i % 5], seg: 99, cast: false });
    if (r() < 0.16) w.halo(x, o.y + h + 1, z, 3.4, '#ff3a2a', 0.8);
  }
}
