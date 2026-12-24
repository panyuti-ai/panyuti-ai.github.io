// Shows the ground: rings of net around you, fine where you stand and coarse far away.
import * as THREE from 'three';
import { N, SIZE, SUN, ACROSS } from './ground.js';
import { NOISE, MAPS, LIGHT, DUST } from './gl.js';
const tex = (d, n, f, t, o = {}) => {
  const x = new THREE.DataTexture(d, n, n, f, t);
  x.internalFormat = f === THREE.RedFormat ? 'R16F' : 'RGBA16F';
  x.minFilter = o.mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  x.magFilter = THREE.LinearFilter;
  x.generateMipmaps = !!o.mip;
  x.wrapS = x.wrapT = o.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  x.anisotropy = o.aniso || 1;
  x.needsUpdate = true;
  return x;
};
// marks in the dust. each square metre keeps a few of them. returns: slope to add, how deep, how much of the sun is lost
const MARKS = `uniform sampler2D prints; uniform vec4 spots[10]; uniform float cheese;
float boot(vec2 q){ q.y-=.004; float w=.047+.010*smoothstep(-.06,.09,q.y)-.006*(1.-smoothstep(-.10,-.02,q.y)); vec2 d=abs(q)-vec2(w-.040,.150-.040); return length(max(d,0.))+min(max(d.x,d.y),0.)-.040; }
float tyre(vec2 q){ vec2 d=abs(q)-vec2(.115,.17); return max(d.x,d.y); }
float paw(vec2 q){ vec2 s=vec2(abs(q.x),q.y); return min(length((q+vec2(0.,.022))*vec2(.84,1.))-.036,min(length((s-vec2(.021,.046))*vec2(1.,.82))-.0165,length((s-vec2(.054,.014))*vec2(1.,.85))-.0155)); }
float sole(vec2 q,float w){ return w>4.5?paw(q):w>2.5&&w<3.5?tyre(q):boot(q); }
vec4 marks(vec2 p,vec2 sd){ ivec2 c=ivec2(floor(p)); c=((c%64)+64)%64; vec4 o=vec4(0.); for(int i=0;i<6;i++){ vec4 t=texelFetch(prints,ivec2(c.x*6+i,c.y),0); if(t.w<.5) continue; vec2 d=p-t.xy; if(dot(d,d)>.07) continue; float sa=sin(t.z), ca=cos(t.z); vec2 r=vec2(ca,-sa), f=vec2(-sa,-ca), q=vec2(dot(d,r),dot(d,f)), s2=vec2(dot(sd,r),dot(sd,f)); float k=t.w>5.5?1.35:t.w>4.5?2.1:t.w>3.5?1.9:1.; q*=k; bool wh=t.w>2.5&&t.w<3.5, pa=t.w>4.5; float e=sole(q,t.w), in1=(1.-smoothstep(-.006,.006,e)); if(e>.05) continue;
  float rd=pa?0.:wh?sin((q.y+abs(q.x)*.55)*150.):sin(q.y*196.)*(1.-smoothstep(-.010,.0,e))*step(.012,abs(q.y+.028)), deep=(wh?.010:.021)-.0055*rd; float reach=min(deep/max(sunT,.05),.30); float b=sole(q+s2*reach,t.w); float lost=in1*smoothstep(-.010,.004,b); vec2 g=vec2(e-sole(q+vec2(.004,0.),t.w),e-sole(q+vec2(0.,.004),t.w))/-.004; float wall=exp(-e*e*9000.), rim=exp(-pow(max(e-.012,0.),2.)*5200.)*step(0.,e);
  vec2 sl=g*(wall*.75-rim*.10)+vec2(0.,(pa?0.:wh?.10:.22)*cos(q.y*(wh?150.:196.))*in1*(1.-smoothstep(-.012,0.,e))); o.xy=mix(o.xy,vec2(0.),in1)+(r*sl.x+f*sl.y); o.z=max(o.z,in1); o.w=max(o.w*(1.-in1),lost); } return o; }
float shade(vec3 P){ float k=1.; for(int i=0;i<10;i++){ vec4 s=spots[i]; if(s.w<=0.) continue; vec2 d=P.xz-s.xy; float r=dot(d,d)/(s.z*s.z); if(r<4.) k*=1.-s.w*exp(-r*2.2); } return k; }`;
export class Terrain {
  constructor(data, o = {}) {
    this.d = data;
    this.n = o.n || 48;
    this.s0 = o.s0 || 0.14;
    this.levels = o.levels || 11;
    const H = THREE.HalfFloatType;
    this.maps = {
      hN: { value: tex(data.hh[0], N, THREE.RedFormat, H) },
      hM: { value: tex(data.hh[1], N, THREE.RedFormat, H) },
      hF: { value: tex(data.hh[2], N, THREE.RedFormat, H) },
      dN: { value: tex(data.dd[0], N, THREE.RGBAFormat, H) },
      dM: { value: tex(data.dd[1], N, THREE.RGBAFormat, H) },
      dF: { value: tex(data.dd[2], N, THREE.RGBAFormat, H) },
      pits: { value: tex(data.pits, 512, THREE.RGBAFormat, H, { mip: true, wrap: true, aniso: 4 }) },
      mapS: { value: new THREE.Vector3(...SIZE) },
      sunT: { value: 0.25 },
    };
    this.grit = { value: tex(data.grit, 512, THREE.RGBAFormat, H, { mip: true, wrap: true, aniso: o.aniso || 8 }) };
  }
  build(shared) {
    const n = this.n,
      g = new THREE.BufferGeometry(),
      p = [],
      idx = [],
      ring = [],
      q = n / 2 - 2;
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) p.push(i, j, 0);
    const W = n * 2 + 1;
    for (let j = -n; j < n; j++)
      for (let i = -n; i < n; i++) {
        const a = (j + n) * W + i + n,
          f = [a, a + W, a + 1, a + 1, a + W, a + W + 1],
          h = [a, a + W, a + W + 1, a, a + W + 1, a + 1],
          t = (i + j) & 1 ? f : h;
        idx.push(...t);
        if (!(i >= -q && i < q && j >= -q && j < q)) ring.push(...t);
      }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    const g2 = g.clone();
    g2.setIndex(ring);
    this.group = new THREE.Group();
    this.group.name = 'ground';
    this.lev = [];
    const vs = `${MAPS} uniform vec3 lev; uniform vec2 eye; uniform sampler2D grit; varying vec3 vP; varying vec2 vH; uniform sampler2D built; uniform vec4 unk; uniform float time; ${NOISE} float shore(vec2 p){ vec2 d=p-unk.xz; float r=length(d); if(r>unk.w*.62) return 0.; float a=atan(d.y,d.x), R=unk.w*.5*(1.+.10*sin(a*3.+1.)+.05*sin(a*7.)+.03*sin(a*17.+2.)); return (1.-smoothstep(R-2.2,R,r)); }
      void main(){ vec2 g=position.xy, w=g*lev.x+lev.yz, a=abs(w-eye)/(lev.x*${n.toFixed(1)}); float k=smoothstep(.70,.94,max(a.x,a.y)); w-=fract(g*.5)*2.*lev.x*k; float y=ground(w), r=distance(w,eye); y+=textureLod(grit,w/6.,1.).z*(1.-smoothstep(7.,16.,r));
       float e=shore(w), b=e<=0.?0.:e*(1.-textureLod(built,(w-unk.xz)/unk.w+.5,0.).r); vH=vec2(b,y); y-=b*.55; vP=vec3(w.x,y,w.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
    const fs = `${NOISE} ${MAPS} ${LIGHT} ${DUST} ${MARKS} uniform sampler2D grit; uniform vec3 lev, lev0; uniform float time; varying vec3 vP; varying vec2 vH; uniform vec4 unk; uniform vec3 gridC;
      void main(){ vec2 p=vP.xz; if(lev0.x>0.){ vec2 q=abs(p-lev0.yz)/(lev0.x*${n.toFixed(1)}); if(max(q.x,q.y)<.984) discard; }
       vec3 W=cameraPosition-vP; float D=length(W); vec3 V=W/D; vec2 a=muv(p,mapS.x), b=muv(p,mapS.y); float iN=inside(a), iM=inside(b); vec4 z=texture2D(dF,muv(p,mapS.z)); vec2 s=z.xy; vec4 z1=vec4(0.,0.,-9.,-9.), z2=z1; if(iM>0.) z1=texture2D(dM,b); if(iN>0.) z2=texture2D(dN,a); s+=z1.xy+z2.xy; vec2 hz=max(z.zw,max(z1.zw,z2.zw));
       float r=length(p), side=step(0.,-sunD.x), up=dot(s,vec2(-.9806,.1961)); vec2 tu=TURN*p; float f1=smoothstep(150.,176.,r)*(1.-smoothstep(500.,1500.,D)), f2=smoothstep(1000.,1300.,r); vec4 c1=vec4(0.), c2=vec4(0.); float ph=0.;
       if(f1>0.){ c1=texture2D(pits,tu/120.); ph=max(ph,0.); s+=c1.xy*f1; hz=max(hz,mix(vec2(-9.),c1.zw+vec2(up,-up),f1)); } if(f2>0.){ c2=texture2D(pits,tu/1130.+.37); s+=c2.xy*f2; hz=max(hz,mix(vec2(-9.),c2.zw+vec2(up,-up),f2)); }
       float t=mix(hz.y,hz.x,side), w=.022+.02*smoothstep(200.,2000.,D), sh=smoothstep(t-w,t+w,sunT);
       float n1=1.-smoothstep(14.,60.,D), n2=1.-smoothstep(3.,14.,D); vec4 q1=texture2D(grit,p/6.), q2=texture2D(grit,(mat2(.8,.6,-.6,.8)*p)/1.71+.3), q3=texture2D(grit,(mat2(.28,.96,-.96,.28)*p)/23.+.7); s+=q1.xy*(.14+.46*n1)+transpose(mat2(.8,.6,-.6,.8))*q2.xy*.34*n2+transpose(mat2(.28,.96,-.96,.28))*q3.xy*.34*(1.-smoothstep(90.,300.,D));
       vec4 mk=vec4(0.); if(D<26.){ mk=marks(p,normalize(sunD.xz)); float far=1.-smoothstep(12.,26.,D); mk*=far; s=s*(1.-.65*mk.z)+mk.xy; } vec3 N=normalize(vec3(-s.x,1.,-s.y)); float big=vn(p*.021)+.5*vn(p*.083+7.), alb=(.250+.085*(big-.75))*(.86+.28*q1.w)*(.93+.14*h21(floor(p*260.))*n2+.07*(1.-n2)); if(sh>0.&&D<90.) sh*=things(vP,vec3(0.,1.,0.)); sh*=1.-mk.w*.93; alb*=1.-.16*mk.z; float un1=shade(vP);
       vec3 c=dust(N,V,sh,alb)*mix(1.,un1,.35); float open=.62+.38*q1.w; vec3 hem=fillC*(.55+.45*N.y)+earC*max(dot(N,earD),0.)*mix(1.,.5,sh); c+=alb*hem*open*3.1*un1*(1.-.35*mk.z); c+=alb*lampsAt(vP+vec3(0.,.02,0.),N,.12)*open*warm*un1*(1.-.45*mk.w); if(cheese>0.) c=mix(c,c*vec3(2.1,1.42,.34),cheese);
       vec2 gw=fwidth(p)+1e-6; float gc=fwidth(vH.y)*3.2+1e-6; if(vH.x>.002){ float bu=vH.x; vec2 l1=abs(fract(p-.5)-.5)/gw, l5=abs(fract(p/5.-.5)-.5)/(gw/5.); float ln=(1.-min(min(l1.x,l1.y),1.))*.38*(1.-smoothstep(20.,70.,D))+(1.-min(min(l5.x,l5.y)*.7,1.))*.95, ct=vH.y*3.2, cl=1.-min(abs(fract(ct-.5)-.5)/gc*.8,1.); vec3 un=vec3(.006,.013,.032)+gridC*(ln*.85+cl*.55)*(.7+.3*sin(length(p-unk.xz)*.35-time*1.1)); float ed=smoothstep(.02,.35,bu)*(1.-smoothstep(.55,.98,bu)); c=mix(c,un,smoothstep(.30,.62,bu))+gridC*ed*1.9; }
       gl_FragColor=vec4(c,1.); }`;
    this.u = { ...shared, ...this.maps, grit: this.grit, eye: { value: new THREE.Vector2() } };
    for (let l = 0; l < this.levels; l++) {
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          vertexShader: vs,
          fragmentShader: fs,
          uniforms: { ...this.u, lev: { value: new THREE.Vector3() }, lev0: { value: new THREE.Vector3() } },
        }),
      );
      m.frustumCulled = false;
      m.name = 'ground' + l;
      this.full = g;
      this.ring = g2;
      this.lev.push(m);
      this.group.add(m);
    }
    return this.group;
  }
  update(cam) {
    this.u.eye.value.set(cam.x, cam.z);
    let prev = null;
    const up = Math.max(0, Math.log2(Math.max(1, (cam.y - this.height(cam.x, cam.z)) / 9)) | 0);
    this.lev.forEach((m, l) => {
      const s = this.s0 * 2 ** l,
        u = m.material.uniforms;
      m.visible = l >= up;
      if (!m.visible) return;
      u.lev.value.set(s, Math.round(cam.x / s / 2) * s * 2, Math.round(cam.z / s / 2) * s * 2);
      if (prev) u.lev0.value.copy(prev);
      else u.lev0.value.set(0, 0, 0);
      m.geometry = prev ? this.ring : this.full;
      prev = u.lev.value;
    });
  }
  // the same height the picture shows, for feet and wheels
  height(x, z) {
    let s = 0;
    const U = x * SUN[0] + z * SUN[1],
      V = x * ACROSS[0] + z * ACROSS[1];
    for (let l = 0; l < 3; l++) {
      const t = SIZE[l] / N,
        px = U / t + N / 2 - 0.5,
        py = V / t + N / 2 - 0.5,
        i = Math.floor(px),
        j = Math.floor(py);
      if (i < 2 || j < 2 || i > N - 4 || j > N - 4) continue;
      const f = px - i,
        g = py - j,
        a = 1 - f,
        b = 1 - g,
        wx = [(a * a * a) / 6, (4 - 6 * f * f + 3 * f * f * f) / 6, (4 - 6 * a * a + 3 * a * a * a) / 6, (f * f * f) / 6],
        wy = [(b * b * b) / 6, (4 - 6 * g * g + 3 * g * g * g) / 6, (4 - 6 * b * b + 3 * b * b * b) / 6, (g * g * g) / 6],
        h = this.d.heights[l];
      for (let m = 0; m < 4; m++) {
        const k = (j - 1 + m) * N + i - 1;
        s += wy[m] * (wx[0] * h[k] + wx[1] * h[k + 1] + wx[2] * h[k + 2] + wx[3] * h[k + 3]);
      }
    }
    return s;
  }
  slope(x, z, e = 0.3) {
    return [(this.height(x + e, z) - this.height(x - e, z)) / (2 * e), (this.height(x, z + e) - this.height(x, z - e)) / (2 * e)];
  }
  // is the sun visible from here? 0 to 1
  lit(x, z, up, t, side) {
    let q = -9;
    const U = x * SUN[0] + z * SUN[1],
      V = x * ACROSS[0] + z * ACROSS[1];
    for (let l = 0; l < 3; l++) {
      const s = SIZE[l] / N,
        i = Math.round(U / s + N / 2 - 0.5),
        j = Math.round(V / s + N / 2 - 0.5);
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      q = Math.max(q, this.d.sun[l][(j * N + i) * 2 + (side > 0 ? 0 : 1)]);
    }
    q -= up * 0.085;
    const k = Math.min(1, Math.max(0, (t - q + 0.03) / 0.06));
    return k * k * (3 - 2 * k);
  }
}
