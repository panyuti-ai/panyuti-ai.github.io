// Shows a world in the browser: materials, mirror floor or water, glow, steam, final colours.
import { THREE, V, lin } from './world.js';
export const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`;
export const FOG = `uniform vec3 fogA, fogB; uniform float fogD;
vec3 fogged(vec3 c, vec3 p){ vec3 d=p-cameraPosition; float L=length(d); d/=L; return mix(c, mix(fogA,fogB,smoothstep(-.05,.45,d.y)), 1.-exp(-L*fogD)); }`;
const VERT = `attribute vec3 irr, tint; varying vec3 vI, vT; centroid varying vec3 vN, vP; varying vec2 vU;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; vI=irr; vT=tint; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
const BAKED = `uniform sampler2D map; uniform samplerCube env; uniform vec3 base; uniform float rough, f0, metal, bump, gloss; varying vec3 vI, vT; centroid varying vec3 vN, vP; varying vec2 vU; ${FOG}
void main(){ vec4 tx=texture2D(map,vU);
#ifdef CUT
 if(tx.a<.5) discard;
#endif
 vec3 alb=tx.rgb*vT*base, N=normalize(gl_FrontFacing?vN:-vN), W=cameraPosition-vP, E=normalize(W);
 if(bump>0.){ float l=dot(tx.rgb,vec3(.33)); vec3 dx=dFdx(vP), dy=dFdy(vP), r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(l)*r1+dFdy(l)*r2); N=normalize(abs(det)*N-bump*g); }
 float nv=clamp(dot(N,E),0.,1.), fr=f0+(max(1.-rough,f0)-f0)*pow(1.-nv,5.), li=dot(vI,vec3(.3,.6,.1)); vec3 sp=textureLod(env,reflect(-E,N),rough*7.).rgb*clamp(li*3.+.06,0.,1.)*gloss;
 vec3 c=alb*vI*(1.-metal)+sp*mix(vec3(fr),alb*(.75+.25*fr),metal); gl_FragColor=vec4(fogged(c,vP),1.); }`;
const GLOW = `uniform sampler2D map; uniform float strength, rim; varying vec3 vT; centroid varying vec3 vN, vP; varying vec2 vU; ${FOG}
void main(){ vec4 t=texture2D(map,vU); 
#ifdef CUT
 if(t.a<.5) discard;
#endif
 float nv=clamp(dot(normalize(vN),normalize(cameraPosition-vP)),0.,1.); vec3 c=t.rgb*vT*strength*mix(1.,pow(nv,1.4)*1.15+.12,rim); gl_FragColor=vec4(fogged(c,vP),1.); }`;
const GLASS = `uniform samplerCube env; uniform float rough, strength; varying vec3 vT; centroid varying vec3 vN, vP; void main(){ vec3 N=normalize(vN), E=normalize(cameraPosition-vP); if(dot(N,E)<0.) N=-N; float f=.04+.96*pow(1.-clamp(dot(N,E),0.,1.),5.); gl_FragColor=vec4(textureLod(env,reflect(-E,N),rough*7.).rgb*f*strength*vT,1.); }`;
const white = () => {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};
export const texture = (c, o = {}) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.anisotropy = o.aniso ?? 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};
export const canvas = (w, h, fn) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'), w, h);
  return c;
};

// a camera under the floor that sees the world upside down
export class Mirror {
  constructor(y, scale = 0.5) {
    this.y = y;
    this.scale = scale;
    this.cam = new THREE.PerspectiveCamera();
    this.mat = new THREE.Matrix4();
    this.rt = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      samples: 0,
    });
    this.rt.texture.name = 'mirror';
  }
  size(w, h) {
    this.rt.setSize(Math.max(4, Math.round(w * this.scale)), Math.max(4, Math.round(h * this.scale)));
  }
  render(r, scene, cam, hide) {
    const p = V(0, this.y, 0),
      cp = V().setFromMatrixPosition(cam.matrixWorld),
      rot = new THREE.Matrix4().extractRotation(cam.matrixWorld),
      n = V(0, 1, 0),
      view = p.clone().sub(cp);
    view.reflect(n).negate().add(p);
    const look = V(0, 0, -1).applyMatrix4(rot).add(cp),
      tg = p.clone().sub(look).reflect(n).negate().add(p),
      c = this.cam;
    c.position.copy(view);
    c.up.set(0, 1, 0).applyMatrix4(rot).reflect(n);
    c.lookAt(tg);
    c.near = cam.near;
    c.far = cam.far;
    c.updateMatrixWorld();
    c.projectionMatrix.copy(cam.projectionMatrix);
    this.mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, p).applyMatrix4(c.matrixWorldInverse),
      cl = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant),
      P = c.projectionMatrix.elements,
      q = new THREE.Vector4((Math.sign(cl.x) + P[8]) / P[0], (Math.sign(cl.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    cl.multiplyScalar(2 / cl.dot(q));
    P[2] = cl.x;
    P[6] = cl.y;
    P[10] = cl.z + 1 - 0.003;
    P[14] = cl.w;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const vis = hide.map(o => o.visible);
    hide.forEach(o => {
      o.visible = false;
    });
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(scene, c);
    hide.forEach((o, i) => {
      o.visible = vis[i];
    });
  }
}
const FULL = `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`;
// what is not a number, or below zero, counts as black: otherwise one broken point would spread over the whole picture
const DOWN = `uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vU; vec3 s(float x,float y){ vec3 c=texture2D(t,vU+vec2(x,y)*px).rgb; return c.r+c.g+c.b>=0.?min(c,vec3(60.)):vec3(0.); } float k(vec3 c){ return 1./(1.+dot(c,vec3(.3,.6,.1))*first); }
void main(){ vec3 a=s(-2.,2.),b=s(0.,2.),c=s(2.,2.),d=s(-2.,0.),e=s(0.,0.),f=s(2.,0.),g=s(-2.,-2.),h=s(0.,-2.),i=s(2.,-2.),j=s(-1.,1.),l=s(1.,1.),m=s(-1.,-1.),n=s(1.,-1.);
 vec3 A=(j+l+m+n)*.25,B=(a+b+d+e)*.25,C=(b+c+e+f)*.25,D=(d+e+g+h)*.25,E=(e+f+h+i)*.25; float wa=k(A)*.5,wb=k(B)*.125,wc=k(C)*.125,wd=k(D)*.125,we=k(E)*.125; gl_FragColor=vec4((A*wa+B*wb+C*wc+D*wd+E*we)/(wa+wb+wc+wd+we),1.); }`;
const UP = `uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vU; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) c+=texture2D(t,vU+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y))); gl_FragColor=vec4(c/16.*k,1.); }`;
const LAST = `uniform sampler2D a, b; uniform float time, exposure, bloom, vig, grain, sat, con, ca, tilt, foc; uniform vec3 lift, gain; varying vec2 vU; ${NOISE}
vec3 aces(vec3 c){ c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
float ok(float v){ return v>=0.?min(v,900.):0.; }
void main(){ vec2 q=vU-.5; float r=dot(q,q); vec3 c=vec3(ok(texture2D(a,vU+q*r*ca).r),ok(texture2D(a,vU).g),ok(texture2D(a,vU-q*r*ca).b)); if(tilt>0.){ float k=tilt*smoothstep(.10,.55,abs(vU.y-foc)); vec3 s=vec3(0.); for(int i=0;i<40;i++){ float e=float(i)*2.39996, u=sqrt((float(i)+.5)/40.)*k; s+=min(texture2D(a,vU+vec2(cos(e)*.5625,sin(e))*u).rgb,vec3(6.)); } c=s/40.; } c=mix(c,texture2D(b,vU).rgb,bloom)*exposure*(1.-vig*smoothstep(.12,.62,r)); c=pow(aces(c),vec3(1./2.2));
 c=lift+c*(gain-lift); c=mix(c,c*c*(3.-2.*c),con); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat); c+=(h21(gl_FragCoord.xy+fract(time)*91.)-.5)*grain; gl_FragColor=vec4(c,1.); }`;
export class Post {
  constructor(r, look) {
    this.r = r;
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.d = Array.from({ length: 7 }, () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    const m = (f, u, o = {}) =>
      new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, ...o });
    this.down = m(DOWN, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = m(
      UP,
      { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } },
      { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
    );
    this.last = m(
      LAST,
      Object.fromEntries(
        Object.entries({
          a: null,
          b: null,
          time: 0,
          exposure: 1,
          bloom: 0.1,
          vig: 0.5,
          grain: 0.03,
          sat: 1,
          con: 0.2,
          ca: 0.01,
          tilt: 0,
          foc: 0.5,
          lift: V(0, 0, 0),
          gain: V(1, 1, 1),
          ...look,
        }).map(([k, v]) => [k, { value: Array.isArray(v) ? V(...v) : v }]),
      ),
    );
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.q.frustumCulled = false;
    this.s = new THREE.Scene();
    this.s.add(this.q);
    this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  size(w, h) {
    this.main.setSize(w, h);
    for (const d of this.d) {
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
      d.setSize(w, h);
    }
  }
  // the card can read these programs together with all the others (warm.js)
  compile() {
    for (const m of [this.down, this.up, this.last]) {
      this.q.material = m;
      this.r.compile(this.s, this.c);
    }
  }
  pass(m, to) {
    this.q.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.s, this.c);
  }
  finish(time) {
    const r = this.r,
      a = r.autoClear;
    r.autoClear = false;
    let src = this.main;
    for (const [i, d] of this.d.entries()) {
      this.down.uniforms.t.value = src.texture;
      this.down.uniforms.px.value.set(1 / src.width, 1 / src.height);
      this.down.uniforms.first.value = i ? 0 : 1;
      this.pass(this.down, d);
      src = d;
    }
    for (let i = this.d.length - 1; i > 0; i--) {
      this.up.uniforms.t.value = this.d[i].texture;
      this.up.uniforms.px.value.set(1 / this.d[i].width, 1 / this.d[i].height);
      this.up.uniforms.k.value = 1;
      this.pass(this.up, this.d[i - 1]);
    }
    const u = this.last.uniforms;
    u.a.value = this.main.texture;
    u.b.value = this.d[0].texture;
    u.time.value = time;
    this.pass(this.last, null);
    r.autoClear = a;
  }
}
export const unpack = (b, n) => {
  const o = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const e = b[i * 4 + 3];
    if (!e) continue;
    const k = 2 ** (e - 128) / 256;
    for (let j = 0; j < 3; j++) o[i * 3 + j] = (b[i * 4 + j] + 0.5) * k;
  }
  return o;
};

export class Stage {
  constructor(cv, w, light, o) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.NoToneMapping;
    r.setClearColor(0, 1);
    this.w = w;
    this.o = o;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(o.fov || 50, 1, 0.08, Math.max(1200, o.far || 0));
    this.post = new Post(r, o.look || {});
    this.hide = [];
    this.tick = [];
    this.parts = {};
    this.mirror = o.mirrorY === undefined ? null : new Mirror(o.mirrorY, o.mirrorScale || 0.5);
    this.env = new THREE.WebGLCubeRenderTarget(o.envSize || 256, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    const S = (this.shared = {
      env: { value: null },
      fogA: { value: V(...(o.fogA || [0, 0, 0])) },
      fogB: { value: V(...(o.fogB || o.fogA || [0, 0, 0])) },
      fogD: { value: o.fogD || 0 },
      time: { value: 0 },
      ...(o.more?.() || {}),
    });
    const wt = white(),
      atlas = w.atlas.list.length ? texture(w.atlas.canvas(), { clamp: true }) : wt;
    let v = 0;
    for (const [name, b] of w.batch) {
      const d = w.mats[b.mat],
        g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setAttribute('tint', new THREE.Float32BufferAttribute(b.tint, 3));
      g.setAttribute(
        'irr',
        light
          ? new THREE.BufferAttribute(light.slice(v * 3, (v + b.n) * 3), 3)
          : new THREE.Float32BufferAttribute(new Float32Array(b.n * 3).fill(o.flat || 0.4), 3),
      );
      g.setIndex(b.idx);
      v += b.n;
      const map = d.map === 'atlas' ? atlas : d.map ? texture(d.map(), d) : wt,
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
        };
      const mt = d.make
        ? d.make(u, VERT, this)
        : new THREE.ShaderMaterial({
            vertexShader: VERT,
            fragmentShader: d.kind === 'glow' ? GLOW : d.kind === 'glass' ? GLASS : BAKED,
            uniforms: u,
            side: d.double ? THREE.DoubleSide : THREE.FrontSide,
            defines: d.cut ? { CUT: 1 } : {},
            ...(d.kind === 'glass' ? { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } : {}),
          });
      const m = new THREE.Mesh(g, mt);
      m.name = name;
      m.frustumCulled = false;
      if (d.order) m.renderOrder = d.order;
      this.into(b.part).add(m);
      if (d.noMirror) this.hide.push(m);
      d.ready?.(m, this);
    }
    this.sprites();
    o.extra?.(this);
    this.pos = V(...o.eye);
    this.aim = V(...o.aim);
    this.move = { x: 0, y: 0, tx: 0, ty: 0 };
    this.probe(o.probe || o.eye);
  }
  into(p) {
    if (!p) return this.scene;
    if (!this.parts[p]) {
      const g = (this.parts[p] = new THREE.Group());
      g.matrixAutoUpdate = false;
      this.scene.add(g);
    }
    return this.parts[p];
  }
  sprites() {
    const all = new Set([...this.w.halos, ...this.w.steams].map(h => h.part));
    for (const p of all) this.sprite(p);
  }
  sprite(part) {
    const quad = (n, attrs, vs, fs, u, o) => {
        const g = new THREE.InstancedBufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        for (const [k, s, a] of attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), s));
        g.instanceCount = n;
        const m = new THREE.Mesh(
          g,
          new THREE.ShaderMaterial({
            vertexShader: vs,
            fragmentShader: fs,
            uniforms: { ...this.shared, ...u },
            transparent: true,
            depthWrite: false,
            ...o,
          }),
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
          ['ic', 3, H.flatMap(h => h.c)],
        ],
        `attribute vec3 ip, ic; attribute float is; varying vec2 vU; varying vec3 vC; uniform float fogD; void main(){ vU=position.xy; vec4 m=modelViewMatrix*vec4(ip,1.); vC=ic*exp(m.z*fogD); m.xyz*=1.-min(.3,.12*is/max(-m.z,.1)); m.xy+=position.xy*is; gl_Position=projectionMatrix*m; }`,
        `varying vec2 vU; varying vec3 vC; void main(){ float d=length(vU); if(d>1.) discard; float a=1.-d; gl_FragColor=vec4(vC*(a*a*a*.55+.45*pow(a,9.)),1.); }`,
        {},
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
        `uniform float time; varying vec2 vU; varying vec3 vC; varying vec2 vK; ${NOISE} void main(){ float v=clamp(vU.y*.5+.5,0.,1.), s=vK.y; float x=vU.x+(fbm(vec2(v*1.7-time*.22+s,s*3.))-.47)*1.5*v; float w=mix(.22,.8,pow(v,.7)); float a=(1.-smoothstep(0.,w,abs(x))); float n=fbm(vec2(x*1.6+s*7.,v*2.4-time*.42+s)); a*=smoothstep(.28,.78,n)*smoothstep(0.,.1,v)*pow(1.-v,1.25)*vK.x*2.; gl_FragColor=vec4(vC,clamp(a,0.,1.)); }`,
        {},
        {},
      ).renderOrder = 6;
  }
  probe(p) {
    const c = new THREE.CubeCamera(0.1, 5000, this.env);
    c.position.set(...p);
    this.scene.add(c);
    const keep = this.shared.env.value;
    const blank = new THREE.WebGLCubeRenderTarget(4, { type: THREE.HalfFloatType });
    this.shared.env.value = blank.texture;
    this.r.setRenderTarget(null);
    this.hide.forEach(o => {
      o.visible = false;
    });
    c.update(this.r, this.scene);
    this.hide.forEach(o => {
      o.visible = true;
    });
    this.shared.env.value = this.env.texture;
    this.scene.remove(c);
  }
  get home() {
    const o = this.o,
      t = (this.cam.aspect < 0.95 && o.tall) || {};
    return { eye: t.eye || o.eye, aim: t.aim || o.aim };
  } // upright screens stand and look a little differently
  size(w, h, dpr) {
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
    const W = Math.round(w * dpr),
      H = Math.round(h * dpr);
    this.post.size(W, H);
    this.mirror?.size(W, H);
    const o = this.o,
      a = w / h;
    this.cam.aspect = a;
    const min = o.minAspect || 1.45;
    this.cam.fov = this.fov
      ? this.fov
      : a < min
        ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(o.fov) / 2) * Math.pow(min / a, o.narrow ?? 0.62)))
        : o.fov;
    if (o.shift) this.cam.setViewOffset(w, h, 0, -h * (this.shift ?? o.shift), w, h);
    this.cam.updateProjectionMatrix();
    this.W = W;
    this.H = H;
  }
  frame(t) {
    const m = this.move,
      o = this.o;
    m.x += (m.tx - m.x) * 0.06;
    m.y += (m.ty - m.y) * 0.06;
    this.shared.time.value = t;
    const c = this.cam,
      s = o.sway || [0.3, 0.1];
    c.position.copy(this.pos);
    c.up.set(0, 1, 0);
    const f = this.aim.clone().sub(this.pos).normalize(),
      rt = V().crossVectors(f, c.up).normalize();
    c.position.addScaledVector(rt, m.x * s[0]).addScaledVector(c.up, m.y * s[1]);
    c.lookAt(this.aim);
    c.updateMatrixWorld();
    for (const k of this.tick) k(t, this);
    if (this.mirror) this.mirror.render(this.r, this.scene, c, this.hide);
    this.r.setRenderTarget(this.post.main);
    this.r.clear();
    this.r.render(this.scene, c);
    this.post.finish(t);
  }
}
