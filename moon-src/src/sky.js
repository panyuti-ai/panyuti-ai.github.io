// The sky over 77 degrees north on the Moon: real stars, the real Milky Way, the real Earth.
import * as THREE from 'three';
import { NOISE } from './gl.js';
export const EARTH = new THREE.Vector3(0.115, 0.235, -1).normalize(),
  AR = 0.165;
const M = [
  [-0.0, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
];
export const starColor = bv => {
  const s = [
    [-0.4, 0.6, 0.7, 1],
    [0, 0.78, 0.85, 1],
    [0.4, 1, 0.97, 0.93],
    [0.8, 1, 0.84, 0.66],
    [1.4, 1, 0.68, 0.44],
    [2.2, 1, 0.54, 0.3],
  ];
  for (let i = 1; i < s.length; i++)
    if (bv <= s[i][0] || i === s.length - 1) {
      const a = s[i - 1],
        b = s[i],
        t = Math.min(1, Math.max(0, (bv - a[0]) / (b[0] - a[0])));
      return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t);
    }
};
export function readStars(buf) {
  const v = new DataView(buf.buffer || buf, buf.byteOffset || 0, buf.byteLength),
    n = v.byteLength / 6,
    d = new Float32Array(n * 3),
    m = new Float32Array(n),
    c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = (v.getUint16(i * 6, true) / 65535 - 0.5) * Math.PI * 2,
      e = (v.getUint16(i * 6 + 2, true) / 65535) * 1.7 - 0.1,
      k = Math.cos(e);
    d.set([Math.sin(a) * k, Math.sin(e), -Math.cos(a) * k], i * 3);
    m[i] = v.getUint8(i * 6 + 4) / 29 - 1.6;
    c.set(starColor(v.getUint8(i * 6 + 5) / 100 - 0.4), i * 3);
  }
  return { n, d, m, c };
}
const img = (i, o = {}) => {
  const t = new THREE.Texture(i);
  t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};
// The Earth as a ball, worked out for every dot of the picture, so it stays sharp at any size.
// dots just outside the ball are worked out, too: a picture is read with the help of the dots next to it, and without them the edge got black holes
export const GLOBE = `uniform sampler2D day, extra, water; uniform vec2 at; uniform float spin;
vec2 geo(vec3 n){ float cl=cos(at.y), sl=sin(at.y); vec3 e=vec3(n.x,cl*n.y+sl*n.z,-sl*n.y+cl*n.z); return vec2(at.x+atan(e.x,e.z),asin(clamp(e.y,-1.,1.))); }
vec4 pick(sampler2D t,vec2 g,vec2 ka,vec2 kb){ vec2 u=vec2(g.x/6.2831853+.5,g.y/3.14159265+.5); vec2 dx=dFdx(u), dy=dFdy(u); if(abs(dx.x)>.5) dx.x=0.; if(abs(dy.x)>.5) dy.x=0.; return textureGrad(t,u*ka+kb,dx*ka,dy*ka); }
vec3 globe(vec2 q,vec3 L,float lights,out float edge){ float r2=dot(q,q); vec3 n=r2<1.?vec3(q,sqrt(1.-r2)):vec3(q/sqrt(r2),0.); vec2 g=geo(n); float l=dot(n,L), dayl=smoothstep(-.10,.24,l), sunl=max(l,0.);
 vec3 a=pick(day,g,vec2(1.),vec2(0.)).rgb; float wa=pick(water,g,vec2(1.),vec2(0.)).r, ni=pick(extra,g,vec2(1.,.5),vec2(0.,.5)).r, cl=pick(extra,g+vec2(spin,0.),vec2(1.,.5),vec2(0.)).r, cs=pick(extra,g+vec2(spin,0.)+L.xy*vec2(-.012,-.012),vec2(1.,.5),vec2(0.)).r;
 a=a*a*(1.25-.25*a); a=mix(a,a*vec3(.62,.86,1.25)+vec3(0.,.006,.020),wa); cl=smoothstep(.02,.85,cl); vec3 H=normalize(L+vec3(0.,0.,1.)); float sp=pow(max(dot(n,H),0.),70.)*.55+pow(max(dot(n,H),0.),9.)*.07;
 vec3 c=a*(sunl*2.5+.03)*(1.-.55*cs)*dayl+vec3(1.,.90,.74)*sp*wa*(1.-cl)*dayl; vec3 cc=mix(vec3(1.,.70,.48),vec3(.96,.98,1.),smoothstep(.0,.26,l)); c=mix(c,cc*(sunl*2.05+.02)*dayl,cl*.90);
 float nt=1.-smoothstep(-.16,.10,l); ni=max(ni-.02,0.); c+=mix(vec3(1.,.55,.20),vec3(1.,.80,.52),ni)*ni*ni*(3.-2.*ni)*1.25*nt*(1.-cl*.72)*lights; vec3 ml=vec3(.20,.31,.58)*max(n.z,0.)*(.5-.5*L.z)*nt; c+=vec3(.010,.021,.050)*nt+ml*(mix(vec3(dot(a,vec3(.33))),a,.45)*1.5*(1.-cl)+cl*.42)*(1.-.4*cs);
 float f=1.-n.z; c+=vec3(.13,.40,1.)*(pow(f,1.7)*.72+pow(f,6.)*1.5)*(.05+1.15*smoothstep(-.22,.55,l))+vec3(1.,.46,.20)*pow(f,4.)*exp(-64.*l*l)*.4; edge=(1.-smoothstep(.985,1.,r2)); return c; }`;
export class Sky {
  constructor(a, shared) {
    const g = (this.group = new THREE.Group());
    g.name = 'sky';
    this.st = a.stars;
    const E = EARTH,
      U = new THREE.Vector3(0, 1, 0).cross(E).normalize().negate(),
      W = E.clone().cross(U).negate();
    this.basis = [U, W];
    const q = a.frame.Meq,
      eq = new THREE.Matrix3().set(q[0][0], q[1][0], q[2][0], q[0][1], q[1][1], q[2][1], q[0][2], q[1][2], q[2][2]);
    this.u = {
      milky: { value: img(a.milky) },
      day: { value: img(a.day, { srgb: false }) },
      extra: { value: img(a.night) },
      water: { value: img(a.water) },
      eq: { value: eq },
      at: { value: new THREE.Vector2((97 * Math.PI) / 180, (17 * Math.PI) / 180) },
      spin: { value: 0.2 },
      starK: { value: 0.75 },
      earL: { value: new THREE.Vector3(-0.8, 0.22, 0.4).normalize() },
      eU: { value: U },
      eV: { value: W },
      eD: { value: E },
      sunG: { value: 1 },
      lampK: { value: 7.5 },
      fig: { value: 0 },
      time: shared.time,
      sunD: shared.sunD,
      sunT: shared.sunT || { value: 0.2 },
    };
    const far = `gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*900.,1.); gl_Position.z=gl_Position.w*.99999;`;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: this.u,
        vertexShader: `varying vec3 vD; void main(){ vD=position; ${far} }`,
        fragmentShader: `${NOISE} uniform sampler2D milky; uniform mat3 eq; uniform vec3 eD,sunD; uniform float starK,sunG; varying vec3 vD; void main(){ vec3 d=normalize(vD), e=eq*d; vec2 u=vec2(.5-atan(e.y,e.x)/6.2831853,asin(clamp(e.z,-1.,1.))/3.14159265+.5); vec2 dx=dFdx(u), dy=dFdy(u); if(abs(dx.x)>.5) dx.x=0.; if(abs(dy.x)>.5) dy.x=0.; vec3 m=textureGrad(milky,u,dx,dy).rgb; m*=m; float l=dot(m,vec3(.33)); m=mix(vec3(l),m,1.35); m=max(m-vec3(.008,.0075,.007),0.); vec3 c=vec3(.0022,.0040,.0105)+m*vec3(.80,.90,1.30)*.46*starK*(1.+.9*smoothstep(.05,.35,l)); float a=acos(clamp(dot(d,eD),-1.,1.)); c+=vec3(.05,.15,.42)*(exp(-max(a-${AR},0.)*9.)*.13+exp(-a*2.2)*.028); c+=vec3(.05,.09,.18)*exp(-max(d.y,0.)*9.)*.10*(.5+.5*dot(normalize(d.xz+1e-5),normalize(eD.xz))); gl_FragColor=vec4(c,1.); }`,
      }),
    );
    dome.renderOrder = -10;
    dome.frustumCulled = false;
    g.add(dome);
    this.dome = dome;
    const s = a.stars,
      sg = new THREE.BufferGeometry(),
      b = new Float32Array(s.n);
    sg.setAttribute('position', new THREE.BufferAttribute(s.d, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(s.c, 3));
    for (let i = 0; i < s.n; i++) b[i] = s.m[i];
    sg.setAttribute('mag', new THREE.BufferAttribute(b, 1));
    this.px = { value: 1 };
    const stars = new THREE.Points(
      sg,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { ...this.u, px: this.px },
        vertexShader: `attribute float mag; attribute vec3 color; uniform float px,starK; varying vec3 vC; varying float vS; void main(){ float f=pow(10.,-.4*mag); float s=clamp(1.5+3.4*pow(f,.34),1.7,9.5); vS=s; vC=color*clamp(pow(f,.46)*6.,.16,9.)*starK*min(1.,2.6/s+.35); ${far} gl_PointSize=s*2.1*px; }`,
        fragmentShader: `varying vec3 vC; varying float vS; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p); if(d>1.) discard; float c=exp(-d*d*(5.5+vS*1.4)), h=pow(1.-d,3.)*.10*smoothstep(3.,7.,vS); float x=smoothstep(4.2,7.,vS)*.20*(exp(-abs(p.x)*26.)*pow(1.-abs(p.y),3.)+exp(-abs(p.y)*26.)*pow(1.-abs(p.x),3.))*step(abs(p.x),1.); gl_FragColor=vec4(vC*(c+h+x),1.); }`,
      }),
    );
    stars.renderOrder = -9;
    stars.frustumCulled = false;
    g.add(stars);
    this.stars = stars;
    const card = (size, vs, fs, order, add) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          premultipliedAlpha: true,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
          blendEquation: THREE.AddEquation,
          uniforms: this.u,
          vertexShader: vs,
          fragmentShader: fs,
        }),
      );
      m.renderOrder = order;
      m.frustumCulled = false;
      g.add(m);
      return m;
    };
    this.earth = card(
      0,
      `uniform vec3 eD,eU,eV; varying vec2 vQ; void main(){ vQ=position.xy*2.0; vec3 p=eD+(eU*vQ.x+eV*vQ.y)*${Math.tan(AR).toFixed(5)}; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(p*900.,1.); gl_Position.z=gl_Position.w*.99998; }`,
      `${GLOBE} uniform vec3 earL; uniform float lampK; varying vec2 vQ; void main(){ float e; vec3 c=globe(vQ,earL,lampK,e); float r=length(vQ), w=fwidth(r), g=max(r-1.,0.), k=smoothstep(-.75,.85,dot(normalize(vQ+1e-5),normalize(earL.xy))), ins=1.-smoothstep(1.-w,1.+w,r); vec3 b=vec3(.12,.38,1.)*(.06+k); vec3 h=b*(exp(-g*26.)*.95+exp(-g*6.)*.20)*(1.-ins)*(1.-smoothstep(1.6,2.,r))+b*1.15*exp(-max(1.-r,0.)*46.)*ins; gl_FragColor=vec4(c*e*ins+h,ins); }`,
      -8,
    );
    this.sun = card(
      0,
      `uniform vec3 sunD; varying vec2 vQ; void main(){ vQ=position.xy; vec3 u=normalize(cross(vec3(0.,1.,0.),sunD)), v=cross(sunD,u); vec3 p=sunD+(u*vQ.x+v*vQ.y)*.55; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(p*900.,1.); gl_Position.z=gl_Position.w*.99997; }`,
      `uniform float sunG; varying vec2 vQ; void main(){ float r=length(vQ)*.55; if(r>.55) discard; float a=atan(vQ.y,vQ.x), f=pow(1.-r/.55,2.); float st=.55+.45*pow(abs(cos(a*3.+.4)),18.)+.25*pow(abs(cos(a*7.+1.)),30.); vec3 c=vec3(1.,.97,.92)*(1.-smoothstep(.0145,.0165,r))*160.+vec3(1.,.93,.82)*(exp(-r*46.)*3.4*st+exp(-r*11.)*.34)*f; gl_FragColor=vec4(c*sunG,0.); }`,
      -7,
      true,
    );
  }
}
export const loadImage = src =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(Error('picture did not load'));
    i.src = src;
  });
