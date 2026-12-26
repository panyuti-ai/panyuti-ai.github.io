// Draws the small worlds (room, yard) with baked lamp light, live sun, live earthlight and reflections.
import * as THREE from 'three';
import { texture } from './view.js';
import { lin } from './world.js';
import { NOISE, MAPS, SELF_F } from './gl.js';
import { HEAD, REFL, LIGHT } from './shade.js';
import { CAST } from './light.js';
const V = (...a) => new THREE.Vector3(...a);
const VS = `attribute vec4 irr; attribute vec3 tint; varying vec4 vI; varying vec3 vT; centroid varying vec3 vN, vP; varying vec2 vU; varying float vS;
#ifdef OUT
${MAPS} uniform vec3 sunD;
#endif
void main(){ mat4 M=modelMatrix; vT=tint;
#ifdef USE_INSTANCING
 M=M*instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
 vT*=instanceColor;
#endif
 vec4 w=M*vec4(position,1.); vP=w.xyz; vN=mat3(M)*normal; vI=irr; vU=uv; vS=1.;
#ifdef OUT
#ifdef NEAR
 vS=inSun(w.xz,max(w.y-ground(w.xz),0.)*3.5,step(0.,-sunD.x)*2.-1.);
#else
 vS=inSunFar(w.xz,w.y+.25,step(0.,-sunD.x)*2.-1.);
#endif
#endif
 gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `${HEAD} ${LIGHT} ${REFL} uniform sampler2D map; uniform float cutY; uniform vec3 base, winC;
#ifdef HIGH
uniform sampler2D high;
#endif
 uniform float rough, f0, metal, bump, gloss, sunHere, lod, amber;
#ifdef SELF
${SELF_F}
#endif
void main(){
#ifdef GROW
 if(vP.y>cutY) discard;
#endif
 vec4 tx=texture2D(map,vU);
#ifdef CUT
 if(tx.a<.5) discard;
#endif
 vec3 alb=tx.rgb*vT*base,
#ifdef LEAF
 G=normalize(vN),
#else
 G=normalize(gl_FrontFacing?vN:-vN),
#endif
 N=G, W=cameraPosition-vP, E=normalize(W);
#ifdef LEAF
 if(!gl_FrontFacing) alb*=vec3(1.12,1.14,.8); // from below, light shines through
#endif
#ifdef HIGH
 { vec3 dx=dFdx(vP), dy=dFdy(vP), r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1), h=texture2D(high,vU).r; N=normalize(abs(det)*N-bump*sign(det)*((texture2D(high,vU+dFdx(vU)).r-h)*r1+(texture2D(high,vU+dFdy(vU)).r-h)*r2)); }
#else
 if(bump>0.){ float l=dot(tx.rgb,vec3(.33)); vec3 dx=dFdx(vP), dy=dFdy(vP), r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(l)*r1+dFdy(l)*r2); N=normalize(abs(det)*N-bump*g); }
#endif
 float nv=clamp(dot(N,E),0.,1.), fr=f0+(max(1.-rough,f0)-f0)*pow(1.-nv,5.), s=max(dot(N,sunD),0.)*step(0.,dot(G,sunD)), sh=vS*sunHere;
#ifdef OUT
 vec3 amb=(fillC*(.60+.40*N.y)*1.9+earC*max(dot(N,earD),0.)*.85)*vI.a;
#else
 vec3 amb=winC*vI.a;
#endif
 if(sh>.002&&s>0.) sh*=things(vP,G); vec3 L=vI.rgb*warm+amb+sunC*.62*s*sh;
#ifdef OUT
 L+=lampsAt(vP,N,.2)*warm*.6;
#else
 if(amber>.0&&vP.x>3.){ vec3 d=vec3(4.78,2.26,2.92)-vP; float r=dot(d,d); L+=vec3(1.,.42,.06)*amber*.34*(max(dot(N,d)*inversesqrt(r),0.)/(r+.12)+.10); }
#endif
#ifdef FLAG
 L=max(L,(sunC*.17+vec3(.10,.10,.13))*(.85+.15*N.y))+sunC*.10*step(0.,-dot(N,sunD));
#endif
 float li=dot(L,vec3(.3,.6,.1)); vec3 R=reflect(-E,N), sp=mirror(R,rough*7.);
#ifdef SELF
 vec4 you=self(vP,R); sp=sp*(1.-you.a)+you.rgb;
#endif
 sp*=clamp(li*3.+.06,0.,1.)*gloss; vec3 H=normalize(sunD+E); float a=max(rough*rough,.03), p=min(2./(a*a),900.); sp+=sunC*s*sh*pow(max(dot(N,H),0.),p)*(p+8.)*.022*min(gloss,1.);
 gl_FragColor=vec4(alb*L*(1.-metal)+sp*mix(vec3(fr),alb*(.75+.25*fr),metal),1.);
#ifdef GROW
 gl_FragColor.rgb+=vec3(.10,.42,1.)*3.*(1.-smoothstep(.0,.10,cutY-vP.y));
#endif
 }`;
const GLOWF = `${HEAD} uniform sampler2D map; uniform float strength, rim, lampK, cutY; void main(){
#ifdef GROW
 if(vP.y>cutY) discard;
#endif
 vec4 t=texture2D(map,vU);
#ifdef CUT
 if(t.a<.5) discard;
#endif
 float nv=clamp(dot(normalize(vN),normalize(cameraPosition-vP)),0.,1.); gl_FragColor=vec4(t.rgb*vT*strength*lampK*mix(1.,pow(nv,1.4)*1.15+.12,rim),1.); }`;
const GLASSF = `${HEAD} ${REFL} uniform float rough, strength, cutY; void main(){
#ifdef GROW
 if(vP.y>cutY) discard;
#endif
 vec3 N=normalize(vN), E=normalize(cameraPosition-vP); if(dot(N,E)<0.) N=-N; float f=.04+.96*pow(1.-clamp(dot(N,E),0.,1.),5.); gl_FragColor=vec4(mirror(reflect(-E,N),rough*7.)*f*strength*vT,1.); }`;
export const white = () => {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};
// 4 bytes of lamp light and 1 byte of sky light for each point
export const readLight = (b, n) => {
  const o = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const e = b[i * 4 + 3],
      q = b[n * 4 + i] / 255;
    if (e) {
      const k = 2 ** (e - 128) / 256;
      for (let j = 0; j < 3; j++) o[i * 4 + j] = (b[i * 4 + j] + 0.5) * k;
    }
    o[i * 4 + 3] = q * q * 2;
  }
  return o;
};
export class Small {
  // w: a world, bytes: its light, o.out: stands outside
  constructor(w, bytes, S, o = {}) {
    this.w = w;
    this.S = S;
    this.group = new THREE.Group();
    this.parts = {};
    this.mats = {};
    this.o = o;
    const wt = white();
    let v = 0,
      n = 0;
    for (const b of w.batch.values()) n += b.n;
    const light = bytes ? readLight(bytes, n) : null;
    if (bytes && bytes.length !== n * 5) console.error('light does not fit', o.name, bytes.length / 5, n);
    this.atlas = w.atlas.list.length ? texture(w.atlas.canvas(), { clamp: true }) : wt;
    const maps = {};
    for (const [name, b] of w.batch) {
      const d = w.mats[b.mat],
        g = new THREE.BufferGeometry(),
        F = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s));
      if (!d.ghost)
        (F('position', b.pos, 3),
          F('normal', b.nor, 3),
          F('uv', b.uv, 2),
          F('tint', b.tint, 3),
          g.setAttribute(
            'irr',
            new THREE.BufferAttribute(light ? light.slice(v * 4, (v + b.n) * 4) : new Float32Array(b.n * 4).fill(0.35), 4),
          ),
          g.setIndex(b.idx),
          g.computeBoundingSphere());
      v += b.n;
      if (d.ghost) continue;
      const picture = () => {
          const p = d.map();
          return p.isTexture ? p : texture(p, d);
        },
        map = d.map === 'atlas' ? this.atlas : d.map ? (maps[b.mat] ??= picture()) : wt,
        u = {
          ...S,
          map: { value: map },
          base: { value: V(...(d.map ? [1, 1, 1] : lin(d.albedo))) },
          rough: { value: d.rough },
          f0: { value: d.f0 },
          metal: { value: d.metal },
          bump: { value: d.bump || 0 },
          gloss: { value: d.gloss ?? 1 },
          strength: { value: d.strength ?? 1 },
          rim: { value: d.rim || 0 },
          lampK: d.lamp ? S.warm : d.u ? S[d.u] : { value: 1 },
          env: o.out ? S.envOut : S.envIn,
          sunHere: o.out ? { value: 1 } : S.sunHere,
          cutY: o.grow ? ((this.cuts ??= {})[b.part] ??= { value: 1e6 }) : { value: 0 },
        };
      const def = {};
      if (d.cut) def.CUT = 1;
      if (d.leaf) def.LEAF = 1;
      if (d.high) {
        def.HIGH = 1;
        u.high = { value: d.high() };
      }
      if (o.out) def.OUT = 1;
      if (b.part || o.count) def.NEAR = 1;
      if (o.grow) def.GROW = 1;
      if (d.flag) def.FLAG = 1;
      if (d.self && !o.out) def.SELF = 1;
      if (o.onPart) o.onPart(b, g);
      const m = (this.mats[name] = d.make
        ? d.make(u, VS, this, def)
        : new THREE.ShaderMaterial({
            vertexShader: VS,
            fragmentShader: d.kind === 'glow' ? GLOWF : d.kind === 'glass' ? GLASSF : FS,
            uniforms: u,
            defines: def,
            side: d.double ? THREE.DoubleSide : THREE.FrontSide,
            ...(d.kind === 'glass' ? { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } : {}),
          }));
      const x = o.count ? new THREE.InstancedMesh(g, m, o.count) : new THREE.Mesh(g, m);
      x.name = name;
      if (o.count) x.frustumCulled = false;
      x.renderOrder = d.order ?? (d.kind === 'glass' ? 3 : 0);
      if (d.kind !== 'glass' && d.cast !== false && !d.ghost) x.layers.enable(CAST);
      this.into(b.part).add(x);
      b.pos = b.nor = b.uv = b.tint = b.flag = b.idx = null;
    }
    const all = new Set([...w.halos, ...w.steams].map(h => h.part));
    for (const p of all) this.sprite(p);
  }
  into(p) {
    if (!p) return this.group;
    if (!this.parts[p]) {
      const g = (this.parts[p] = new THREE.Group());
      g.matrixAutoUpdate = false;
      g.name = p;
      this.group.add(g);
    }
    return this.parts[p];
  }
  // turn a piece around its own point. r: angles, d: shift, s: size
  turn(p, r = [0, 0, 0], d = [0, 0, 0], s = 1, at) {
    const g = this.parts[p],
      c = at || this.w.pivot?.[p] || [0, 0, 0];
    if (!g) return;
    T1.makeTranslation(-c[0], -c[1], -c[2]);
    g.matrix
      .compose(V1.set(c[0] + d[0], c[1] + d[1], c[2] + d[2]), Q1.setFromEuler(E1.set(r[0], r[1], r[2], 'YXZ')), V2.setScalar(s))
      .multiply(T1);
    g.matrixWorldNeedsUpdate = true;
  }
  sprite(part) {
    const quad = (n, attrs, vs, fs, o) => {
        const g = new THREE.InstancedBufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        for (const [k, s, a] of attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), s));
        g.instanceCount = n;
        const m = new THREE.Mesh(
          g,
          new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: this.S, transparent: true, depthWrite: false, ...o }),
        );
        m.frustumCulled = false;
        this.into(part).add(m);
        return m;
      },
      H = this.w.halos.filter(h => h.part === part),
      S = this.w.steams.filter(h => h.part === part);
    if (H.length)
      quad(
        H.length,
        [
          ['ip', 3, H.flatMap(h => h.p)],
          ['is', 1, H.map(h => h.size)],
          ['iq', 1, H.map(h => h.pull)],
          ['ic', 3, H.flatMap(h => h.c)],
        ],
        `attribute vec3 ip, ic; attribute float is,iq; varying vec2 vU; varying vec3 vC; uniform float warm; void main(){ vU=position.xy; vec4 m=modelViewMatrix*vec4(ip,1.); vC=ic*warm; m.xyz*=1.-min(.3,iq*is/max(-m.z,.1)); m.xy+=position.xy*is; gl_Position=projectionMatrix*m; }`,
        `varying vec2 vU; varying vec3 vC; void main(){ float d=length(vU); if(d>1.) discard; float a=1.-d; gl_FragColor=vec4(vC*(a*a*a*.55+.45*pow(a,9.)),1.); }`,
        { blending: THREE.AdditiveBlending },
      ).renderOrder = 5;
    if (S.length)
      quad(
        S.length,
        [
          ['ip', 3, S.flatMap(h => h.p)],
          ['ia', 4, S.flatMap(h => [h.w, h.h, h.k, h.s])],
          ['ic', 3, S.flatMap(h => h.c)],
        ],
        `attribute vec3 ip, ic; attribute vec4 ia; varying vec2 vU; varying vec3 vC; varying vec2 vK; void main(){ vU=position.xy; vC=ic; vK=ia.zw; vec3 q=(modelMatrix*vec4(ip,1.)).xyz, f=normalize(vec3(cameraPosition.x-q.x,0.,cameraPosition.z-q.z)), r=vec3(f.z,0.,-f.x); vec3 p=q+r*position.x*ia.x*.5+vec3(0.,(position.y*.5+.5)*ia.y,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
        `uniform float time; varying vec2 vU; varying vec3 vC; varying vec2 vK; ${NOISE} void main(){ float v=clamp(vU.y*.5+.5,0.,1.), s=vK.y; float x=vU.x+(fbm(vec2(v*1.7-time*.16+s,s*3.))-.47)*1.5*v; float w=mix(.22,.8,pow(v,.7)); float a=(1.-smoothstep(0.,w,abs(x))); float n=fbm(vec2(x*1.6+s*7.,v*2.4-time*.30+s)); a*=smoothstep(.28,.78,n)*smoothstep(0.,.1,v)*pow(1.-v,1.25)*vK.x*2.; gl_FragColor=vec4(vC,clamp(a,0.,1.)); }`,
        {},
      ).renderOrder = 6;
  }
}
const T1 = new THREE.Matrix4(),
  V1 = V(),
  V2 = V(),
  Q1 = new THREE.Quaternion(),
  E1 = new THREE.Euler();
// a round picture of everything around a point, for reflections. one side per frame, so nothing stutters
export class Probe {
  static blank = new THREE.WebGLCubeRenderTarget(4, { type: THREE.HalfFloatType }).texture;
  constructor(at, size, slot) {
    this.slot = slot;
    slot.value = Probe.blank;
    this.full = false;
    this.rt = new THREE.WebGLCubeRenderTarget(size, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.cam = new THREE.CubeCamera(0.08, 9000, this.rt);
    this.cam.position.set(...at);
    this.cam.updateMatrixWorld();
    this.k = 6;
    this.at = at;
  }
  again() {
    this.k = this.k >= 6 ? 0 : this.k === 0 ? 0 : -1;
  }
  get busy() {
    return this.k < 6;
  }
  step(r, scene) {
    if (this.k >= 6) return;
    if (this.k < 0) this.k = 0;
    const c = this.cam,
      i = this.k,
      k = r.getRenderTarget();
    if (c.coordinateSystem !== r.coordinateSystem) {
      c.coordinateSystem = r.coordinateSystem;
      c.updateCoordinateSystem();
      c.updateMatrixWorld();
    }
    this.rt.texture.generateMipmaps = i === 5;
    this.slot.value = Probe.blank;
    r.setRenderTarget(this.rt, i);
    r.clear();
    r.render(scene, c.children[i]);
    r.setRenderTarget(k);
    this.full ||= i === 5;
    if (this.full) this.slot.value = this.rt.texture;
    this.k++;
  }
  now(r, scene) {
    this.k = 0;
    while (this.k < 6) this.step(r, scene);
  }
}
