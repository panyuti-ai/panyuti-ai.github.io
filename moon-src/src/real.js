// The small things you look at from very near: tea, a cup of bubble tea, a glass ball full of water and snow.
// Glass and drinks bend the light, so they cannot be painted like wood or paper. Each of them follows your view ray for a short way.
import * as THREE from 'three';
import { HEAD, REFL, LIGHT } from './shade.js';
import { rng } from './world.js';
import { ease } from './cine.js';
const V = (...q) => new THREE.Vector3(...q),
  PI = Math.PI,
  cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  ss = (a, b, x) => ((x = cl((x - a) / (b - a))), x * x * (3 - 2 * x));

// ---- bubble tea. the cup stands on the desk, at this place
export const CUP = { at: [1.2, 0.862, -0.56], h: 0.128, lo: 0.0295, hi: 0.0435, full: 0.1195 };
const PEARL = 0.0048;
// pearls that lie on each other at the bottom of the cup: they start anywhere, sink, and push each other away
export const pearls = (n = 84) => {
  const r = rng(11),
    p = Array.from({ length: n }, () => {
      const a = r() * 7,
        q = Math.sqrt(r()) * 0.022;
      return [Math.cos(a) * q, 0.008 + r() * 0.03, Math.sin(a) * q];
    });
  for (let k = 0; k < 260; k++) {
    for (const q of p) q[1] -= 0.0003;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < i; j++) {
        const a = p[i],
          b = p[j],
          d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
          l = Math.hypot(...d) || 1e-6,
          m = PEARL * 2 - l;
        if (m > 0) for (let c = 0; c < 3; c++) ((a[c] += (d[c] / l) * m * 0.5), (b[c] -= (d[c] / l) * m * 0.5));
      }
    for (const q of p) {
      q[1] = Math.max(q[1], PEARL + 0.0022);
      const R = CUP.lo + ((CUP.hi - CUP.lo) * q[1]) / CUP.h - PEARL - 0.0012,
        l = Math.hypot(q[0], q[2]);
      if (l > R) ((q[0] *= R / l), (q[2] *= R / l));
    }
  }
  return p.map(q => new THREE.Vector4(...q, PEARL * (0.94 + r() * 0.1)));
};
const BOBA_F = `${HEAD} ${LIGHT} ${REFL} uniform vec3 winC, at; uniform vec4 pearl[84];
void main(){ vec3 N=normalize(vN), E=normalize(cameraPosition-vP), p=vP-at; float nv=clamp(dot(N,E),0.,1.), y=p.y/${CUP.h.toFixed(3)};
 float an=atan(p.x,p.z), R=length(p.xz);
 // drops of water on the cold outside
 vec2 q=vec2(an*R,p.y)*185., wet=vec2(0.); float drop=0.;
 for(int k=0;k<2;k++){ vec2 s=q*(k==0?1.:2.1)+float(k)*17.3, i=floor(s), f=fract(s)-.5; float h=h21(i), r=(k==0?.40:.44)*fract(h*7.13); vec2 o=(vec2(h21(i+3.1),h21(i+9.7))-.5)*(1.-2.*r), e=f-o; e.y*=.86; float d=length(e); if(r>.12&&h>(k==0?.62:.45)&&d<r&&drop<.5){ drop=1.; wet=e/r; } }
 vec3 T=normalize(vec3(N.z,0.,-N.x)), B=cross(N,T); vec3 M=normalize(N+(T*wet.x+B*wet.y)*.85*drop);
 vec3 L=vI.rgb*warm+winC*vI.a, soft=L*.85+dot(L,vec3(.3,.6,.1))*vec3(.52,.47,.42)+vec3(1.,.74,.45)*warm*(.20+.22*pow(1.-nv,2.));
 // milk tea: brown sugar runs down the inside of the cup and gets lost in the milk
 float run=fbm(vec2(an*2.6+fbm(vec2(an*3.,p.y*22.))*1.1,p.y*13.)), fine=fbm(vec2(an*9.,p.y*34.+4.));
 float sugar=smoothstep(.44,.66,run+.18*(fine-.5)+.20*smoothstep(.55,.0,y)-.10*smoothstep(.55,.95,y));
 vec3 milk=mix(vec3(.80,.575,.365),vec3(.66,.41,.22),smoothstep(.75,.05,y)); milk=mix(milk,vec3(.21,.075,.022),sugar*.80);
 vec3 c=milk*soft;
 // pearls: the ones at the glass are clear, the ones behind them disappear in the milk
 vec3 d=refract(-E,N,.75);
 if(p.y<.058){ float best=.034; vec3 bn=vec3(0.); for(int i=0;i<84;i++){ vec3 o=p-pearl[i].xyz; float b=dot(o,d), h=b*b-dot(o,o)+pearl[i].w*pearl[i].w; if(h>0.){ float t=-b-sqrt(h); if(t>-.002&&t<best){ best=t; bn=(o+d*t)/pearl[i].w; } } }
  if(best<.034){ float t=max(best,0.), e=clamp(dot(bn,-d),0.,1.); vec3 pc=mix(vec3(.085,.030,.012),vec3(.016,.006,.004),pow(e,.7))*soft*1.5; vec3 H=reflect(d,bn); pc+=vec3(1.,.80,.58)*warm*pow(max(dot(H,normalize(vec3(-.35,.75,.55))),0.),40.)*.55; pc+=min(textureLod(env,H,3.5).rgb,vec3(2.))*(.05+.35*pow(1.-e,4.)); c=mix(c,pc,exp(-t*62.)*(.98-.15*sugar)); } }
 // the bottom of the cup is thick, and dark at its edge
 c*=mix(.42,1.,smoothstep(.0,.035,y))*(1.-.35*drop*smoothstep(-.2,.9,wet.y)); c*=mix(.72,1.,pow(nv,.6));
 float fr=.04+.96*pow(1.-clamp(dot(M,E),0.,1.),5.), li=dot(L,vec3(.3,.6,.1)); vec3 s=mirror(reflect(-E,M),drop>.5?.6:1.4);
 c+=s*fr*clamp(li*3.+.1,0.,1.)*(drop>.5?1.3:.9);
 gl_FragColor=vec4(c,1.); }`;

// ---- a glass ball full of water. what is behind it stands on its head in it, like in a big drop
export const BALL = { at: [0.93, 0.862, -0.8], y: 0.0835, r: 0.0585, ground: -0.0335 };
const WATER_F = `${HEAD} ${REFL} uniform float warm; uniform vec3 ball; uniform mat4 modelMatrix; 
void main(){ vec3 C=(modelMatrix*vec4(ball,1.)).xyz, O=cameraPosition, D=normalize(vP-O), o=O-C; float R=${BALL.r.toFixed(4)}, b=dot(o,D), h=b*b-dot(o,o)+R*R; if(h<0.) h=0.;
 vec3 p=O+D*(-b-sqrt(h)), N=(p-C)/R, d=refract(D,N,.75); float t=-2.*dot(d,N); vec3 e=p+d*t, M=(C-e)/R; vec3 q=refract(d,M,1.333); if(dot(q,q)<.1) q=reflect(d,M);
 vec3 c=mirror(q,1.6); float nv=clamp(-dot(D,N),0.,1.); c*=mix(vec3(.45,.55,.62),vec3(.80,.90,.95),pow(nv,.5)); c=min(c,vec3(2.2)); c+=vec3(.012,.022,.034)*(.4+.6*warm);
 gl_FragColor=vec4(c,1.); }`;
const SHELL_F = `${HEAD} ${LIGHT} ${REFL}
void main(){ vec3 N=normalize(vN), E=normalize(cameraPosition-vP); float nv=clamp(dot(N,E),0.,1.), f=.04+.96*pow(1.-nv,5.); vec3 R=reflect(-E,N), c=mirror(R,0.)*f*1.25;
 // the lantern beside it, small and sharp on the glass, and once more inside at the other side
 vec3 l=normalize(vec3(1.42,1.05,-.8)-vP); float k=max(dot(R,l),0.); c+=vec3(1.,.74,.42)*warm*(smoothstep(.986,.997,k)*1.5+pow(k,60.)*.10);
 c+=sunC*pow(max(dot(R,sunD),0.),700.)*1.6; c+=vec3(.55,.75,.95)*pow(1.-nv,3.)*.05*(.3+.7*warm);
 gl_FragColor=vec4(c,1.); }`;

// ---- lights of the machines under the desk. where they are in the picture (uv) says how they blink
const LED_F = `${HEAD} uniform float time, still; void main(){ float s=vU.x, m=vU.y, k=1.;
 if(m>.4&&m<.6){ float t=floor(time*11.+s*91.), b=vn(vec2(time*.7+s*40.,s*7.)); k=mix(1.,step(b,h21(vec2(t,s*37.)))*.85+.15,1.-still); }
 if(m>.9) k=mix(1.,.35+.65*smoothstep(-.4,.7,sin(time*1.7+s*30.)),1.-still);
 gl_FragColor=vec4(vT*k*2.6,1.); }`;

const own = (vs, u, o) => new THREE.ShaderMaterial({ vertexShader: vs, uniforms: u, ...o });
// the materials for the shapes in house.js
export const defs = w => {
  w.def('boba', {
    albedo: [0.55, 0.34, 0.19],
    make: (u, vs) => own(vs, { ...u, at: { value: V(...CUP.at) }, pearl: { value: pearls() } }, { fragmentShader: BOBA_F }),
  });
  const ball = { value: V(BALL.at[0], BALL.at[1] + BALL.y, BALL.at[2]) };
  w.def('water', {
    kind: 'glass',
    cast: false,
    order: 0,
    make: (u, vs) => own(vs, { ...u, ball }, { fragmentShader: WATER_F, side: THREE.BackSide }),
  });
  w.def('shell', {
    kind: 'glass',
    cast: false,
    order: 4,
    make: (u, vs) => own(vs, { ...u }, { fragmentShader: SHELL_F, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  });
  w.def('led', { kind: 'glow', make: (u, vs) => own(vs, { ...u, still: { value: 0 } }, { fragmentShader: LED_F }) });
};

// ---- the soft shadow under something that can be lifted
class Shade {
  constructor(sc, x, y, z, r) {
    this.k = { value: 1 };
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2),
      m = (this.mesh = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          uniforms: { k: this.k },
          vertexShader: `varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
          fragmentShader: `uniform float k; varying vec2 q; void main(){ float d=length(q), a=(1.-smoothstep(.28,1.,d)); gl_FragColor=vec4(0.,0.,0.,a*a*.62*k); }`,
          transparent: true,
          depthWrite: false,
        }),
      ));
    m.position.set(x, y, z);
    m.scale.setScalar((this.r = r));
    m.renderOrder = 1;
    sc.scene.add(m);
  }
  // h: how high it is lifted
  up(h, x, z) {
    this.k.value = Math.exp(-h * 16);
    this.mesh.scale.setScalar(this.r * (1 + h * 2.2));
    if (x !== undefined) this.mesh.position.set(x, this.mesh.position.y, z);
  }
}
// puts one piece of the house somewhere else: turned by q around the point c, then moved by d
const M1 = new THREE.Matrix4(),
  ONE = V(1, 1, 1),
  A = V(),
  B = V(),
  Q = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  UP = V(0, 1, 0);
const pose = (part, c, q, d) => {
  part.matrix.compose(A.copy(c).add(d), q, ONE).multiply(M1.makeTranslation(-c.x, -c.y, -c.z));
  part.matrixWorldNeedsUpdate = true;
};

// ---- snow. every flake floats in the water, turns, sinks slowly, and lies down on the ground
const FLAKES = 560;
export class Globe {
  constructor(a) {
    this.a = a;
    this.part = a.sc.house.parts.globe;
    this.c = V(BALL.at[0], BALL.at[1] + BALL.y, BALL.at[2]);
    this.t = 99;
    const n = FLAKES,
      r = rng(21),
      g = new THREE.BufferGeometry(),
      own = new Float32Array(n * 4);
    this.p = new Float32Array(n * 3);
    this.v = new Float32Array(n * 3);
    this.lies = new Uint8Array(n).fill(1);
    for (let i = 0; i < n; i++) {
      const q = Math.sqrt(r()) * 0.046,
        w = r() * 7;
      this.p.set([Math.cos(w) * q, this.low(q), Math.sin(w) * q], i * 3);
      own.set([0.55 + r() ** 2 * 1.0, r(), r(), r()], i * 4);
    }
    this.own = own;
    g.setAttribute('position', (this.at = new THREE.BufferAttribute(this.p, 3)));
    g.setAttribute('own', new THREE.BufferAttribute(own, 4));
    const S = a.sc.S,
      m = (this.mesh = new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          uniforms: { warm: S.warm, winC: S.winC, time: S.time, px: a.sc.sky.px },
          transparent: true,
          depthWrite: false,
          vertexShader: `attribute vec4 own; uniform float px,time,warm; uniform vec3 winC; varying vec4 vC; varying vec2 vT; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; float s=.00125*own.x*900.*px*projectionMatrix[1][1]/max(-m.z,.05); gl_PointSize=max(s,1.5); float f=sin(time*(.6+own.y*1.3)+own.z*40.)*.5+.5; vT=vec2(cos(own.w*6.3+time*(own.y-.5)),sin(own.w*6.3+time*(own.y-.5))); vec3 l=vec3(.98,.86,.70)*warm*.62+winC*.7+vec3(.03,.04,.06); vC=vec4(l*(.62+.55*pow(f,6.)),min(1.,s/1.5)); }`,
          fragmentShader: `varying vec4 vC; varying vec2 vT; void main(){ vec2 q=gl_PointCoord-.5; q=vec2(q.x*vT.x-q.y*vT.y,q.x*vT.y+q.y*vT.x); float d=length(q), a=atan(q.y,q.x), e=.36+.07*cos(a*6.); float k=(1.-smoothstep(e-.26,e+.05,d)); if(k<.02) discard; gl_FragColor=vec4(vC.rgb*(1.12-d*.7),vC.a*k*.95); }`,
        }),
      ));
    m.position.copy(this.c);
    m.frustumCulled = false;
    m.renderOrder = 2;
    this.part.add(m);
    this.shade = new Shade(a.sc, BALL.at[0], BALL.at[1] + 0.0012, BALL.at[2], 0.088);
    this.rest();
  }
  // how high the ground is under a flake, seen from the middle of the ball
  low(q) {
    return BALL.ground + 0.0075 * (1 - (q / 0.047) ** 2) + 0.0006;
  }
  rest() {
    this.part.matrix.identity();
    this.part.matrixWorldNeedsUpdate = true;
    this.shade.up(0);
  }
  shake() {
    if (this.t < 2) return false;
    this.t = 0;
    this.lies.fill(0);
    return true;
  }
  step(dt) {
    if (this.t > 60) return;
    const calm = this.a.P.calm,
      T = (this.t += dt),
      // a hand lifts it, turns it over, gives it a swing to both sides, and puts it back
      up = calm ? 0 : ss(0, 0.45, T) * (1 - ss(2.35, 3.0, T)),
      over = calm ? 0 : ss(0.3, 0.95, T) * (1 - ss(1.35, 2.2, T)),
      wave = calm ? 0 : Math.sin(T * 13) * ss(0.5, 0.9, T) * (1 - ss(1.5, 2.3, T));
    Q.setFromAxisAngle(A.set(0.92, 0, 0.39).normalize(), over * 2.35 + wave * 0.16);
    Q2.setFromAxisAngle(UP, wave * 0.35 + over * 0.5);
    Q.multiply(Q2);
    if (T < 3.2) pose(this.part, this.c, Q, B.set(wave * 0.014, up * 0.115, up * 0.05));
    else if (!this.set) this.rest();
    this.set = T >= 3.2;
    this.shade.up(up * 0.115, BALL.at[0], BALL.at[2] + up * 0.05);
    // which way is down inside the ball
    const down = A.set(0, -1, 0).applyQuaternion(Q2.copy(Q).invert()),
      // nobody moves the ball in the calm version. there the water itself lifts the snow, slowly
      rise = calm ? 0.05 * ss(0, 0.4, T) * Math.exp(-T * 0.75) : 0,
      wild = calm ? 0.09 * Math.exp(-T * 0.6) : 0.17 * (ss(0.2, 0.7, T) * (1 - ss(1.4, 5.5, T))),
      spin = calm ? 0.7 * Math.exp(-T * 0.35) : 2.6 * ss(0.4, 1.2, T) * Math.exp(-Math.max(0, T - 1.6) * 0.42),
      { p, v, own, lies } = this,
      R = BALL.r - 0.003,
      n = lies.length;
    let left = 0;
    for (let i = 0, o = 0; i < n; i++, o += 3) {
      if (lies[i]) continue;
      left++;
      let x = p[o],
        y = p[o + 1],
        z = p[o + 2];
      const s = own[i * 4],
        h = own[i * 4 + 1] * 40,
        // small eddies: neighbours float together, but not all the same way
        ex = Math.sin(y * 95 + T * 2.1 + h * 0.09) + Math.cos(z * 120 - T * 1.7),
        ey = Math.sin(z * 105 + T * 1.9 + h * 0.07) + Math.cos(x * 110 + T * 2.3),
        ez = Math.sin(x * 100 - T * 2.2 + h * 0.08) + Math.cos(y * 115 + T * 1.6),
        sink = 0.0052 + 0.0075 * s,
        side = 0.0016 * Math.sin(T * 1.6 + h),
        wx = z * spin + ex * wild * 0.5 + down.x * sink + side,
        wy = ey * wild * 0.5 + down.y * sink + rise,
        wz = -x * spin + ez * wild * 0.5 + down.z * sink + 0.0016 * Math.cos(T * 1.3 + h),
        k = 1 - Math.exp(-dt * 7);
      v[o] += (wx - v[o]) * k;
      v[o + 1] += (wy - v[o + 1]) * k;
      v[o + 2] += (wz - v[o + 2]) * k;
      x += v[o] * dt;
      y += v[o + 1] * dt;
      z += v[o + 2] * dt;
      const l = Math.hypot(x, y, z);
      if (l > R) ((x *= R / l), (y *= R / l), (z *= R / l));
      const q = Math.hypot(x, z),
        g = this.low(q);
      if (y < g) {
        y = g;
        if (T > 3 && down.y < -0.9 && wild < 0.03) lies[i] = 1;
      }
      p[o] = x;
      p[o + 1] = y;
      p[o + 2] = z;
    }
    this.at.needsUpdate = true;
    if (!left) this.t = 99;
  }
}

// ---- tea. the kettle comes to the cup, bends down over it, and one thin smooth line of tea runs into the cup until it is full
const POT = V(2.62, 0.901, 1.02),
  // the way the spout looks, and its end
  WAY = V(Math.cos(-2.14), 0, -Math.sin(-2.14)),
  TIP = V(0.1835, 0.1475, 0);
export const CUPS = [
  [2.44, 1.3, '#e9edf2', 2.75],
  [2.52, 1.42, '#e8a23a', 2.2],
];
const IN = 0.0115, // the bottom of the cup, inside
  FULL = 0.064,
  RIM = 0.079,
  LEAN = 0.92,
  FALL = 1.62,
  POUR = [1.75, 5.35], // from when until when tea leaves the spout
  END = 7;
const TEA_V = `attribute vec2 q; uniform vec3 p0,v0; uniform vec2 part,ends; uniform float G,r0,time; varying vec3 vN,vP; varying float vS;
void main(){ float s=mix(part.x,part.y,q.x); vS=q.x; vec3 v=v0+vec3(0.,-G*s,0.), c=p0+v0*s+vec3(0.,-.5*G*s*s,0.), t=normalize(v), n=normalize(cross(t,vec3(v0.z,0.,-v0.x)+vec3(1e-5,0.,0.))), b=cross(t,n);
 float r=r0*inversesqrt(length(v)/length(v0)); float loose=part.x*3.; r*=1.+(.03+.30*min(loose,1.))*sin(s*70.-time*16.)*smoothstep(.0,.25,q.x); r*=mix(1.,smoothstep(0.,.16,q.x),ends.x)*mix(1.,smoothstep(1.,.86,q.x),ends.y);
 vec3 o=n*cos(q.y)*1.12+b*sin(q.y)*.9; vN=normalize(o); vP=c+o*r; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const LIT = `uniform float warm; uniform vec3 winC,sunC,sunD;`,
  TEA_F = `${LIT} ${REFL.replace('uniform samplerCube env;', 'varying vec3 vN,vP; uniform samplerCube env;')} varying float vS; void main(){ vec3 N=normalize(vN), E=normalize(cameraPosition-vP); float nv=clamp(dot(N,E),0.,1.);
 vec3 thru=mirror(refract(-E,N,.75),2.5), amber=vec3(.74,.27,.045); float thick=nv; vec3 c=min(thru,vec3(1.4))*pow(amber,vec3(.5+1.6*thick))*.75+vec3(.27,.088,.014)*(warm*.42+dot(winC,vec3(.3)));
 float f=.03+.97*pow(1.-nv,5.); c+=mirror(reflect(-E,N),.8)*f*1.3+vec3(1.,.82,.6)*warm*pow(max(dot(N,normalize(E+vec3(.3,.9,-.2))),0.),50.)*.5; gl_FragColor=vec4(c,.93); }`,
  TOP_V = `varying vec3 vP; varying vec2 vQ; void main(){ vQ=position.xz; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  TOP_F = `${LIT} ${REFL.replace('uniform samplerCube env;', 'varying vec3 vP; uniform samplerCube env;')} uniform float time,stir,deep; uniform vec2 hit; varying vec2 vQ; void main(){ vec2 e=vQ-hit; float d=length(e), r=length(vQ), a=stir*exp(-d*2.2);
 float w=cos(d*24.-time*19.)*a*.34+cos(r*31.+time*13.)*stir*.07; vec3 N=normalize(vec3((e/max(d,.02))*w,1.).xzy), E=normalize(cameraPosition-vP); float nv=clamp(dot(N,E),0.,1.);
 vec3 L=vec3(1.,.80,.56)*warm*.55+winC; vec3 c=mix(vec3(.62,.27,.055),vec3(.235,.070,.012),clamp(deep*1.5,0.,1.))*L*(1.+w*.9);
 c=mix(c,vec3(.78,.42,.13)*L,smoothstep(.90,.985,r)*.75);
 float bub=smoothstep(.36,.0,abs(d-.24))*stir*step(.60,fract(sin(dot(floor(e*17.),vec2(12.9,78.2)))*437.)); c+=vec3(.5,.34,.18)*L*bub*.25;
 c+=mirror(reflect(-E,N),1.2)*(.03+.97*pow(1.-nv,5.)); gl_FragColor=vec4(c,1.); }`;
export class Tea {
  constructor(a) {
    this.a = a;
    const sc = a.sc,
      h = sc.house,
      S = sc.S;
    this.part = h.parts.kettle;
    this.t = 99;
    this.next = 0;
    this.level = [0, 0];
    // thicker at the top, thinner further down, like every line of water that falls
    const K = 40,
      J = 12,
      q = [],
      ix = [];
    for (let i = 0; i <= K; i++) for (let j = 0; j <= J; j++) q.push(i / K, (j / J) * 2 * PI);
    for (let i = 0; i < K; i++)
      for (let j = 0; j < J; j++) {
        const o = i * (J + 1) + j,
          l = o + J + 1;
        ix.push(o, l, o + 1, o + 1, l, l + 1);
      }
    const g = new THREE.BufferGeometry(),
      base = { ...S, env: S.envIn };
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((q.length / 2) * 3), 3));
    g.setAttribute('q', new THREE.Float32BufferAttribute(q, 2));
    g.setIndex(ix);
    this.u = {
      ...base,
      p0: { value: V() },
      v0: { value: V(0, -0.1, 0) },
      part: { value: new THREE.Vector2() },
      ends: { value: new THREE.Vector2() },
      G: { value: FALL },
      r0: { value: 0.0033 },
    };
    const line = (this.line = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({ vertexShader: TEA_V, fragmentShader: TEA_F, uniforms: this.u, transparent: true, side: THREE.DoubleSide }),
    ));
    line.frustumCulled = false;
    line.renderOrder = 2;
    sc.scene.add(line);
    this.tops = CUPS.map(([x, z]) => {
      const u = { ...base, stir: { value: 0 }, deep: { value: 0 }, hit: { value: new THREE.Vector2() } },
        m = new THREE.Mesh(
          new THREE.CircleGeometry(1, 40).rotateX(-PI / 2),
          new THREE.ShaderMaterial({ vertexShader: TOP_V, fragmentShader: TOP_F, uniforms: u }),
        );
      m.position.set(x, 0, z);
      sc.scene.add(m);
      return m;
    });
    this.steam = ['steamA', 'steamB'].map(n => h.parts[n]);
    this.shade = new Shade(sc, POT.x, POT.y + 0.0195, POT.z, 0.1);
    this.fill(0);
    this.fill(1);
    this.step(0);
  }
  // how much tea is in a cup, as a thing you can see
  fill(i) {
    const m = this.tops[i],
      k = this.level[i],
      y = IN + (FULL - IN) * k;
    m.visible = k > 0.004;
    m.position.y = POT.y + y;
    m.scale.setScalar(0.0322 + (y / 0.078) * 0.0026);
    m.material.uniforms.deep.value = k;
    if (this.steam[i]) this.steam[i].visible = k > 0.35;
  }
  make() {
    if (this.t < END) return false;
    this.t = 0;
    this.i = this.next;
    this.next ^= 1;
    this.had = this.level[this.i];
    return true;
  }
  step(dt) {
    if (this.t > END + 1) return void (this.line.visible = !this.warmed && !!(this.warmed = 1));
    this.t += dt;
    const T = this.t,
      i = this.i ?? 0,
      [x, z] = CUPS[i],
      calm = this.a.P.calm,
      go = calm ? 0 : ss(0.05, 1.15, T) * (1 - ss(5.75, 6.95, T)),
      lean = calm ? 0 : LEAN * ss(0.95, 1.95, T) * (1 - ss(5.15, 5.95, T)),
      // turn to the cup, then bend down around the end of the spout
      dx = x - POT.x,
      dz = z - POT.z,
      yaw = Math.atan2(dx, dz) - Math.atan2(WAY.x, WAY.z),
      way = B.copy(WAY).applyAxisAngle(UP, yaw * go),
      wx = way.x,
      wz = way.z;
    Q.setFromAxisAngle(A.set(-wz, 0, wx), -lean).multiply(Q2.setFromAxisAngle(UP, yaw * go));
    // where the spout ends now, if the kettle were still at its place
    const tip = V(WAY.x * TIP.x, TIP.y, WAY.z * TIP.x).applyQuaternion(Q),
      // and where it should be: a hand high over the cup, a little before its middle
      want = V(x - wx * 0.017, POT.y + RIM + 0.05, z - wz * 0.017),
      move = V(want.x - POT.x - tip.x, want.y - POT.y - tip.y, want.z - POT.z - tip.z).multiplyScalar(go);
    move.y += Math.sin(go * PI) * 0.045;
    pose(this.part, POT, Q, move);
    this.shade.up(Math.max(0, move.y) * 1.1, POT.x + move.x, POT.z + move.z);
    // the line of tea
    const from = POUR[0],
      to = POUR[1],
      level = POT.y + IN + (FULL - IN) * this.level[i],
      u = this.u,
      p0 = u.p0.value.set(POT.x + move.x + tip.x, POT.y + move.y + tip.y, POT.z + move.z + tip.z),
      flow = ss(from, from + 0.35, T) * (1 - ss(to - 0.5, to, T)),
      v = 0.05 + 0.035 * flow;
    u.v0.value.set(wx * v, -0.09, wz * v);
    const drop = Math.max(0.001, p0.y - level),
      hit = (-0.09 + Math.sqrt(0.0081 + 2 * FALL * drop)) / FALL,
      a = cl(T - to, 0, hit),
      b = cl(T - from, 0, hit);
    u.part.value.set(a, b);
    u.ends.value.set(a > 0 ? 1 : 0, b < hit ? 1 : 0);
    u.r0.value = 0.0012 + 0.0023 * flow;
    this.line.visible = !calm && T > from && b - a > 0.004;
    const lands = calm ? T > 0.4 && T < 4 : b >= hit && a < hit - 0.01,
      top = this.tops[i],
      tu = top.material.uniforms;
    if (T < 0.95 && this.had) this.level[i] = this.had * (1 - ss(0.1, 0.95, T));
    else if (T < 0.95) this.level[i] = 0;
    if (lands)
      this.level[i] = Math.min(
        1,
        this.level[i] + (dt / (calm ? 3.4 : to - from - 0.1)) * (0.4 + 0.75 * (calm ? 0.8 : ss(0, 0.6, T - from))),
      );
    tu.stir.value += ((lands ? 1 : 0) - tu.stir.value) * (1 - Math.exp(-dt * (lands ? 9 : 1.7)));
    this.fill(i);
    const s = top.scale.x;
    tu.hit.value.set((p0.x + wx * v * hit - x) / s, (p0.z + wz * v * hit - z) / s);
    if (T > END) {
      pose(this.part, POT, Q.identity(), V());
      this.shade.up(0, POT.x, POT.z);
      this.line.visible = false;
    }
  }
}
