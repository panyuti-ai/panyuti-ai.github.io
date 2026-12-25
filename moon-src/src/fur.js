// Draws an animal: soft fur, shiny eyes, wet nose, whiskers. The shape comes from Blender (pets/), as one small file.
//
// Fur is drawn twice. First the skin, and over it the same skin again and again, each time a little further out and with more
// holes in it: together they look like short, dense hair. Then some thousand single hairs, so that the outline is soft too.
import * as THREE from 'three';
import { loadImage } from './sky.js';
const V = (...q) => new THREE.Vector3(...q),
  val = v => ({ value: v }),
  PI = Math.PI;
export const BONES = 26;
// ---- the file: how long the list is, the list, the numbers. numbers are written as steps from one point to the next (pets/pack.py)
export function read(b) {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))),
    part = (k, T) => {
      const [at, len, rows, cols, kind, mul] = head.parts[k],
        d = b.subarray(4 + n + at, 4 + n + at + len),
        all = rows * cols;
      if (!kind) return d;
      const out = new T(all),
        num = i => (kind > 1 ? d[i] | (d[i + all] << 8) : d[i]);
      if (kind === 3) {
        // triangles: 0 is a new point, 1 the newest one, 2 the one before it
        for (let i = 0, top = 0; i < all; i++) if ((out[i] = top - num(i)) === top) top++;
        return out;
      }
      for (let c = 0, i = 0; c < cols; c++)
        for (let r = 0, v = 0; r < rows; r++, i++) {
          const z = num(i);
          v += (z >> 1) ^ -(z & 1);
          out[r * cols + c] = v * mul;
        }
      return out;
    };
  return { ...head, part };
}
// ---- one picture for all hair: for every dot how high its hair is, a number that belongs to this hair, and the way to the
// middle of its tuft
const N = 256,
  CELLS = 64,
  TUFTS = 11;
let shared;
function hairs() {
  if (shared) return shared;
  let s = 7;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647,
    pts = n => Array.from({ length: n * n }, () => [0.5 + (R() - 0.5) * 0.85, 0.5 + (R() - 0.5) * 0.85, R(), R()]),
    a = pts(CELLS),
    t = pts(TUFTS),
    d = new Uint8Array(N * N * 4),
    close = (list, n, x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y);
      let b = 1e9,
        q;
      for (let v = j - 1; v <= j + 1; v++)
        for (let u = i - 1; u <= i + 1; u++) {
          const p = list[(((v % n) + n) % n) * n + (((u % n) + n) % n)],
            dx = u + p[0] - x,
            dy = v + p[1] - y,
            e = dx * dx + dy * dy;
          if (e < b) {
            b = e;
            q = [dx, dy, p[2], p[3]];
          }
        }
      return [Math.sqrt(b), ...q];
    };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const [e, , , h, c] = close(a, CELLS, ((x + 0.5) / N) * CELLS, ((y + 0.5) / N) * CELLS),
        [, tx, ty] = close(t, TUFTS, ((x + 0.5) / N) * TUFTS, ((y + 0.5) / N) * TUFTS),
        o = (y * N + x) * 4;
      d[o] = 255 * Math.max(0, (0.62 + 0.38 * h) * (1 - (e / 0.78) ** 2));
      d[o + 1] = 255 * c;
      d[o + 2] = 127.5 + 127.5 * Math.max(-1, Math.min(1, tx));
      d[o + 3] = 127.5 + 127.5 * Math.max(-1, Math.min(1, ty));
    }
  const m = (shared = new THREE.DataTexture(d, N, N));
  m.wrapS = m.wrapT = THREE.RepeatWrapping;
  m.minFilter = THREE.LinearMipmapLinearFilter;
  m.magFilter = THREE.LinearFilter;
  m.generateMipmaps = true;
  m.anisotropy = 4;
  m.needsUpdate = true;
  return m;
}
// ---- drawing code
// the skin follows the bones. hair grows out of it, lies down the way it was combed, hangs a little and lags behind
const GROW = `
attribute vec4 pos,nor,comb,bi,bw; uniform mat4 bone[${BONES}]; uniform float size,most,big; uniform vec3 sway,hang; uniform vec4 hand; uniform vec3 stroke;
mat4 pull(){ return bone[int(bi.x+.5)]*bw.x+bone[int(bi.y+.5)]*bw.y+bone[int(bi.z+.5)]*bw.z+bone[int(bi.w+.5)]*bw.w; }
struct Root { vec3 p,n,c; float l; };
Root root(){ mat4 B=pull(); Root r; r.p=(B*vec4(pos.xyz*size,1.)).xyz; r.n=normalize(mat3(B)*nor.xyz); r.c=mat3(B)*comb.xyz/big; r.l=comb.w*most*big; return r; }
vec3 hair(Root r,float h){ float l=r.l, b=length(r.c); vec3 c=r.c;
 if(hand.w>0.){ float k=1.-smoothstep(.35,1.,distance(r.p,hand.xyz)/hand.w); c=mix(c,stroke-r.n*dot(stroke,r.n),k*.85); l*=1.-.45*k; b=mix(b,1.,k); }
 return r.p+l*(r.n*(h-.42*b*h*h)+c*h*h*.95)+(sway+hang*l)*h*h*min(1.,l*30.); }`;
// light for one direction: six colours for the six sides, the sun, and how much of the sun arrives. own: the little lamp in the helmet
// the shadow is asked for with texture(). Windows cannot translate textureLod() here (error X4532), and then the whole picture is lost
const GLOW = `
uniform vec4 lamp; uniform vec3 lampC; vec3 own(vec3 p,vec3 n){ if(lamp.w<=0.) return vec3(0.); vec3 d=lamp.xyz-p; float l=dot(d,d), r=l/(lamp.w*lamp.w); return lampC*max(0.,dot(n,d)/max(1e-4,sqrt(l))*.65+.35)/(1.+r*r*3.); }
uniform vec3 cube[6]; uniform vec3 sunD,sunC; uniform float sunK; uniform mat4 shM0; uniform vec2 shPx;
#ifdef SHADOW
precision highp sampler2DShadow; uniform sampler2DShadow sh0;
float shade(vec3 p){ vec3 q=(shM0*vec4(p,1.)).xyz, a=abs(q-.5); if(max(a.x,max(a.y,a.z))>.485) return 1.; float k=0.; for(int i=0;i<4;i++) k+=texture(sh0,q+vec3(float(i%2)*2.-1.,float(i/2)*2.-1.,-1.)*vec3(shPx.x*1.3,shPx.x*1.3,.0009)); return k*.25; }
#else
float shade(vec3 p){ return 1.; }
#endif
vec3 around(vec3 n){ vec3 q=n*n; return q.x*(n.x>0.?cube[0]:cube[1])+q.y*(n.y>0.?cube[2]:cube[3])+q.z*(n.z>0.?cube[4]:cube[5]); }`;
// a round thing seen from where you are: x to the right, y up, z towards you. so its shine stays at the upper left, also at the edge of the screen
export const SEEN = `vec3 seen(vec3 n,vec3 e){ vec3 x=normalize(cross(vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y),e)); return vec3(dot(n,x),dot(n,cross(e,x)),dot(n,e)); }`;
// a closed eye is only fur in the colour of the face and one soft dark line. x,y: seen from the middle of the eye, 1 = its edge
const LIDS = `uniform vec3 lidC,lid2; uniform float shut,happy; varying vec3 vE;
float curve(float x){ return mix(-.30+.30*x*x,.20-.62*x*x,happy); }
vec3 lids(vec3 c){ if(shut<.02||vE.z<-.6) return c; float d=length(vE.xy*vec2(1.,1.06)), k=smoothstep(1.62,1.02,d)*shut; vec3 l=mix(lid2,lidC,smoothstep(-.55,.35,vE.y));
 float x=vE.x, w=.085*(1.-.55*x*x), n=1.-smoothstep(w*.55,w*1.5,abs(vE.y-curve(x))); n*=smoothstep(1.12,.86,abs(x))*smoothstep(.55,1.,shut); return mix(mix(c,l,k),vec3(.05,.028,.018),n*.92); }`;
const EYED = `uniform vec3 eyeAt; uniform float eyeR; varying vec3 vE; void eyed(vec3 p){ vE=(vec3(abs(p.x),p.yz)-eyeAt)/eyeR; }`;
const SHELL_V = `${GROW} ${GLOW} ${EYED} uniform float layers; varying vec2 vU; varying float vH,vA,vW; varying vec3 vL,vB;
void main(){ eyed(pos.xyz*size); Root r=root(); float h=layers>1.?float(gl_InstanceID)/(layers-1.):0.; vec3 p=hair(r,h), e=normalize(cameraPosition-p), n=r.n;
 vH=h; vA=nor.w; vW=r.l; vU=uv;
 float s=sunK>0.?sunK*shade(p+n*.006):0., d=dot(n,sunD);
 vec3 m=normalize(n+vec3(0.,.18,0.)); vL=around(m)*mix(1.,1.12,h)+own(p,n)+sunC*s*.62*max(0.,(d+.32)/1.32);
 float back=pow(max(0.,dot(-e,sunD)),3.), edge=1.-abs(dot(n,e)); vB=(sunC*s*(back*.9+.10)+around(-e)*.22)*edge*edge*h;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const SHELL_F = `${LIDS} uniform sampler2D skin,tuft; uniform float dens,wide,clump; varying vec2 vU; varying float vH,vA,vW; varying vec3 vL,vB;
void main(){ vec2 q=vU*wide*dens, dx=dFdx(q)/${CELLS}., dy=dFdy(q)/${CELLS}.; float a=1., lod=.5*log2(max(max(dot(dx,dx),dot(dy,dy))*${N * N}.,1e-6));
 // tips of one tuft come together: the hair seen here has its root further out
 vec2 m=(textureGrad(tuft,q/${CELLS}.,dx,dy).zw-.5)*2.; float k=clump*vH*vH, s=1./(1.-k); vec4 t=textureGrad(tuft,(q-m*${(CELLS / TUFTS).toFixed(2)}*k*s)/${CELLS}.,dx,dy);
 float rim=smoothstep(.50,.95,length(m)*s)*min(1.,k*2.5), lock=smoothstep(.42,.90,length(m)*s)*clump*1.4*smoothstep(4.4,3.2,lod); t.x*=1.-rim*.8;
 if(vH>0.){ float w=clamp(fwidth(t.x)*.7,.05,.3), far=smoothstep(.6,2.6,lod), one=smoothstep(vH-w,vH+w,t.x), many=pow(max(0.,1.-vH),1.35)*.92*(1.-.85*lock*vH); a=mix(one,many,far); if(a<.03) discard; }
 float far1=smoothstep(.6,2.6,lod); vec3 col=lids(texture2D(skin,vU).rgb); float r=mix(t.y,.5,smoothstep(1.,3.,lod));
 float deep=mix(.52,1.,smoothstep(0.,.8,vH))*(1.-.22*rim*(1.-far1)-.26*lock*far1); deep=mix(1.,deep,smoothstep(.001,.006,vW));
 col*=.93+.14*r; col=mix(col*(.35+.65*col),col*1.03,vH);
 vec3 B=max(vB,0.); gl_FragColor=vec4(col*max(vL,0.)*deep*mix(.55,1.,clamp(vA,0.,1.))+col*B+B*.10,a); }`;
const HAIR_V = `${GROW} ${GLOW} ${EYED} attribute vec4 col,rnd; uniform float px,thick,fold; varying vec4 vC; varying vec3 vL,vB; varying float vH; varying vec2 vU; varying float vA;
void main(){ eyed(pos.xyz*size); Root r=root(); float t=position.y; r.l*=(col.a>.5?10.*fold*(.86+.3*rnd.x):.90+.42*rnd.x*rnd.x); r.c+=(rnd.yzw-.5)*.34*step(col.a,.5); vec3 p=hair(r,t), q=hair(r,t+.04), e=cameraPosition-p; float D=length(e); e/=D;
 vec3 along=q-p, side; along/=max(1e-6,length(along)); side=cross(along,e); side/=max(1e-6,length(side)); float need=px*D, w=thick*(col.a>.5?1.:.75+.5*rnd.y)*(1.-t*t*.85), see=max(w,need*.62);
 p+=side*position.x*see*.5; vA=min(1.,w/see)*(col.a>.5?1.:smoothstep(0.,.25,t))*(1.-smoothstep(.45,1.,t)*.75); vH=t; vC=col; vU=uv;
 float s=sunK>0.?sunK*shade(p+r.n*.006):0., d=dot(r.n,sunD); vec3 m=normalize(r.n+vec3(0.,.18,0.)); vL=(around(m)*1.1+own(p,r.n)+sunC*s*.62*max(0.,(d+.32)/1.32))*mix(.55,1.,nor.w);
 float back=pow(max(0.,dot(-e,sunD)),3.); vB=(sunC*s*(back*.55+.06)+around(-e)*.14)*(1.-abs(dot(r.n,e)));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
// a hair that points at you is shorter than one dot of the screen. there the values between its ends are guessed, and may be far outside
const HAIR_F = `${LIDS} uniform sampler2D skin; varying vec4 vC; varying vec3 vL,vB; varying float vH,vA; varying vec2 vU;
void main(){ vec3 c=mix(lids(texture2D(skin,vU).rgb),vC.rgb,vC.a); c*=mix(.80,1.08,clamp(vH,0.,1.)); vec3 B=max(vB,0.); gl_FragColor=vec4(c*max(vL,0.)+c*B+B*.06,clamp(vA,0.,1.)); }`;
const EYE_V = `uniform mat4 bone[${BONES}]; uniform float headBone; uniform vec3 eyeAt; uniform float eyeR,side,shut; varying vec3 vD,vN,vP;
void main(){ vec3 d=position; d.x*=side; vD=d; mat4 B=bone[int(headBone+.5)]; vec4 w=B*vec4(eyeAt*vec3(side,1.,1.)+d*eyeR-vec3(0.,0.,eyeR*.75*smoothstep(.86,1.,shut)),1.); vP=w.xyz; vN=normalize(mat3(B)*d); gl_Position=projectionMatrix*viewMatrix*w; }`;
const EYE_F = `${GLOW} ${SEEN} uniform samplerCube env; uniform vec3 iris,lidC,lid2; uniform vec2 gaze; uniform float pupil,ball,shut,happy,spark,envK,side,apart; varying vec3 vD,vN,vP;
void main(){ vec3 d=normalize(vD), N=normalize(vN), E=normalize(cameraPosition-vP), L=around(N)+own(vP,N)+sunC*sunK*.62*max(dot(N,sunD),0.);
 vec3 g=normalize(vec3(gaze.x+side*apart,gaze.y,1.)); float a=acos(clamp(dot(d,g),-1.,1.)), i=smoothstep(ball+.05,ball-.05,a), p=smoothstep(pupil+.05,pupil-.05,a), ring=smoothstep(ball-.24,ball,a);
 vec2 o=d.xy-g.xy; float ray=.86+.14*sin(atan(o.y,o.x)*23.+sin(a*19.)*1.5);
 vec3 white=vec3(.30,.27,.26), I=iris*ray*(1.15-1.25*(o.y/max(ball,.1)))*(1.-.70*ring);
 vec3 c=mix(white,I,i); c=mix(c,vec3(.004,.004,.007),p*i); c*=L*1.15+.02;
 float nv=max(dot(N,E),0.), f=.035+.6*pow(max(0.,1.-nv),5.); vec3 R=reflect(-E,N); c+=min(textureLod(env,R,1.2).rgb,vec3(5.))*f*envK;
 vec3 v=seen(N,E); float lum=dot(L,vec3(.3,.6,.1)), hi=.9*smoothstep(.980,.994,dot(v,normalize(vec3(-.20,.34,.92))))+.55*smoothstep(.9945,.9985,dot(v,normalize(vec3(.20,-.24,.95))))+.25*smoothstep(.90,.99,dot(v,normalize(vec3(-.20,.34,.92))))*.4;
 c+=vec3(1.,.985,.96)*hi*(spark+lum*1.6);
 // lids: two curves that come together. a happy eye closes from below
 float x=d.x, top=mix(.93-.30*x*x,mix(-.30+.30*x*x,.20-.62*x*x,happy),shut), low=mix(-.96+.30*x*x,mix(-.30+.30*x*x,.20-.62*x*x,happy),shut);
 float u=d.y-top, w=low-d.y, k=max(u,w), out1=smoothstep(-.02,.02,k); if(d.z<.0) out1=1.;
 float line=smoothstep(.09,.02,abs(k-.015))*mix(.35,1.,shut); vec3 lid=mix(lid2,lidC,smoothstep(-.55,.35,d.y))*mix(1.,.10,line)*L*(.80+.20*smoothstep(.0,.5,k));
 c=mix(c*mix(1.,.55,smoothstep(-.22,0.,k)*.8),lid,out1);
 gl_FragColor=vec4(c,1.); }`;
const SOLID_V = `attribute vec4 pos,nor,col,bi,bw; uniform mat4 bone[${BONES}]; uniform float size; varying vec3 vN,vP,vC; varying vec2 vU;
void main(){ mat4 B=bone[int(bi.x+.5)]*bw.x+bone[int(bi.y+.5)]*bw.y+bone[int(bi.z+.5)]*bw.z+bone[int(bi.w+.5)]*bw.w; vec4 w=B*vec4(pos.xyz*size,1.); vP=w.xyz; vN=mat3(B)*nor.xyz; vC=col.rgb; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
const SOLID_F = `${GLOW} ${SEEN} uniform samplerCube env; uniform float gloss,envK; varying vec3 vN,vP,vC; varying vec2 vU;
#ifdef CLOTH
// small blue squares, and a yellow seam along the lower edge
float bar(float x){ float w=fwidth(x)*1.2; float t=abs(fract(x)-.5)*2.; return mix(smoothstep(.5-w,.5+w,t),.5,smoothstep(.25,.6,w)); }
vec3 cloth(){ vec2 p=vec2(vU.x*.6*95.,vU.y*7.5); float k=bar(p.x)*.5+bar(p.y)*.5; vec3 c=mix(vec3(.74,.80,.84),vec3(.16,.27,.40),k); c*=.93+.07*sin(p.x*40.)*sin(p.y*40.)*(1.-smoothstep(.02,.08,fwidth(p.x))); float e=smoothstep(.925,.94,vU.y); return mix(c,vec3(.80,.66,.10),e); }
#endif
void main(){ vec3 N=normalize(gl_FrontFacing?vN:-vN), E=normalize(cameraPosition-vP), L=around(N)+own(vP,N)+sunC*sunK*.62*max(dot(N,sunD),0.); float f=.04+.4*pow(max(0.,1.-max(dot(N,E),0.)),5.);
#ifdef CLOTH
 vec3 c=cloth();
#else
 vec3 c=vC*vC;
#endif
 vec3 v=seen(N,E); float lum=dot(L,vec3(.3,.6,.1)), hi=smoothstep(.90,.995,dot(v,normalize(vec3(-.22,.62,.75)))); c=c*L*1.05+min(textureLod(env,reflect(-E,N),4.).rgb,vec3(2.))*f*gloss*envK+hi*hi*gloss*.16*lum;
 vec3 H=normalize(sunD+E); c+=sunC*sunK*pow(max(dot(N,H),0.),60.)*.35*gloss; gl_FragColor=vec4(c,1.); }`;
const DARK_V = `${GROW} void main(){ Root r=root(); vec3 p=r.p+r.n*r.l*.45; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;

const attr = (g, k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm)),
  inst = (g, k, a, n, norm) => g.setAttribute(k, new THREE.InstancedBufferAttribute(a, n, norm));
// ---- one animal, ready to be drawn. look: small wishes that belong to the animal (see looks.js). big: how many times its file
export class Coat {
  constructor(f, S, look = {}) {
    this.f = f;
    this.look = look = { dens: 720, clump: 0.6, hairs: 9000, thick: 0.0011, layers: 28, big: 1, ...look };
    this.group = new THREE.Group();
    const M = (this.bone = Array.from({ length: BONES }, () => new THREE.Matrix4())),
      env = val(null),
      U = (this.u = {
        bone: val(M),
        size: val(f.size),
        most: val(f.long * (look.long || 1)),
        big: val(look.big),
        sway: val(V()),
        hang: val(V(0, -0.1, 0)),
        hand: val(new THREE.Vector4(0, 0, 0, 0)),
        stroke: val(V()),
        cube: val(Array.from({ length: 6 }, () => V(0.5, 0.5, 0.5))),
        sunK: val(1),
        sunD: S.sunD,
        sunC: S.sunC,
        sh0: S.sh0,
        shM0: S.shM0,
        shPx: S.shPx,
        env,
        envK: val(1),
        tuft: val(hairs()),
        skin: val(null),
        dens: val(look.dens),
        wide: val(f.wide),
        clump: val(look.clump),
        layers: val(look.layers),
        px: val(0.001),
        thick: val(look.thick * look.big),
        fold: val(1), // whiskers: 1 all of them, less when there is a helmet around
        lamp: val(new THREE.Vector4(0, 0, 0, 0)),
        lampC: val(V(1.5, 1.2, 0.9)),
        gloss: val(1),
        eyeAt: val(V(...f.eye[0])),
        eyeR: val(f.eye[1]),
        shut: val(0),
        happy: val(0),
        lidC: val(V(...(look.lid || [0.62, 0.4, 0.2]))),
        lid2: val(V(...(look.lid2 || look.lid || [0.62, 0.4, 0.2]))),
      }),
      g = (this.geo = new THREE.InstancedBufferGeometry());
    attr(g, 'position', f.part('pos', Int16Array), 4, true);
    g.setAttribute('pos', g.attributes.position);
    attr(g, 'nor', f.part('nor', Int8Array), 4, true);
    attr(g, 'uv', f.part('uv', Uint16Array), 2, true);
    attr(g, 'comb', f.part('comb', Int8Array), 4, true);
    attr(g, 'bi', f.part('bone', Uint8Array), 4);
    attr(g, 'bw', f.part('pull', Uint8Array), 4, true);
    g.setIndex(new THREE.BufferAttribute(f.part('tri', Uint16Array), 1));
    g.instanceCount = look.layers;
    const def = look.shadow === false ? {} : { SHADOW: 1 },
      mat = (v, fr, o = {}, u = {}) =>
        new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: fr, uniforms: { ...U, ...u }, defines: def, ...o }),
      add = (geo, m, order) => {
        const x = new THREE.Mesh(geo, m);
        x.frustumCulled = false;
        x.renderOrder = order;
        this.group.add(x);
        return x;
      };
    this.shells = add(g, mat(SHELL_V, SHELL_F, { transparent: true, depthWrite: true }), 1);
    this.hairs = add(this.strands(look.hairs), mat(HAIR_V, HAIR_F, { transparent: true, depthWrite: false, side: THREE.DoubleSide }), 2);
    // eyes
    const ball = new THREE.SphereGeometry(1, 40, 28);
    this.face = {
      gaze: val(new THREE.Vector2()),
      pupil: val(look.pupil || 0.52),
      ball: val(look.iris || 0.86),
      shut: U.shut,
      happy: U.happy,
      spark: val(0.55),
      iris: val(V(...(look.eye || [0.05, 0.085, 0.17]))),
      headBone: val(f.bones.findIndex(b => b[0] === 'head')),
      apart: val(look.apart ?? 0.26),
    };
    this.eyes = [1, -1].map(s => add(ball, mat(EYE_V, EYE_F, { side: THREE.DoubleSide }, { ...this.face, side: val(s) }), 0));
    // nose, tongue, teeth, cloth
    this.solid = {};
    for (const k of Object.keys(f.parts).filter(k => k.endsWith('.pos'))) {
      const n = k.slice(0, -4),
        q = new THREE.BufferGeometry();
      attr(q, 'position', f.part(k, Int16Array), 4, true);
      q.setAttribute('pos', q.attributes.position);
      attr(q, 'nor', f.part(n + '.nor', Int8Array), 4, true);
      attr(q, 'col', f.part(n + '.col', Uint8Array), 4, true);
      attr(q, 'bi', f.part(n + '.bone', Uint8Array), 4);
      attr(q, 'bw', f.part(n + '.pull', Uint8Array), 4, true);
      const cloth = f.parts[n + '.uv'];
      if (cloth) attr(q, 'uv', f.part(n + '.uv', Uint16Array), 2, true);
      q.setIndex(new THREE.BufferAttribute(f.part(n + '.tri', Uint16Array), 1));
      this.solid[n] = add(q, mat(SOLID_V, SOLID_F, { side: THREE.DoubleSide, defines: cloth ? { ...def, CLOTH: 1 } : def }, { gloss: val(cloth ? 0.15 : (look.gloss?.[n] ?? 1)) }), 0);
    }
    // the shape alone, for the shadow that the sun throws
    const one = g.clone();
    one.instanceCount = 1;
    this.dark = add(one, mat(DARK_V, 'void main(){}', { colorWrite: false, side: THREE.DoubleSide, defines: {} }), 0);
    this.dark.material.allowOverride = false;
    this.dark.visible = false;
  }
  // the picture with the colours
  async paint() {
    const b = URL.createObjectURL(new Blob([this.f.part('skin', Uint8Array)], { type: 'image/webp' })),
      t = new THREE.Texture(await loadImage(b));
    URL.revokeObjectURL(b);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    this.u.skin.value = t;
    return this;
  }
  // single hairs, more of them where the coat is long. whiskers are hairs too, only white, long and few. they come first
  strands(n) {
    const f = this.f,
      P = f.part('pos', Int16Array),
      Q = f.part('nor', Int8Array),
      U = f.part('uv', Uint16Array),
      C = f.part('comb', Int8Array),
      I = f.part('bone', Uint8Array),
      W = f.part('pull', Uint8Array),
      T = f.part('tri', Uint16Array),
      m = T.length / 3,
      sum = new Float32Array(m);
    let s = 11,
      all = 0;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647,
      a = V(),
      b = V(),
      c = V();
    for (let i = 0; i < m; i++) {
      const [x, y, z] = [T[i * 3] * 4, T[i * 3 + 1] * 4, T[i * 3 + 2] * 4];
      a.set(P[x], P[x + 1], P[x + 2]);
      b.set(P[y], P[y + 1], P[y + 2]).sub(a);
      c.set(P[z], P[z + 1], P[z + 2]).sub(a);
      const l = (C[x + 3] + C[y + 3] + C[z + 3]) / 381;
      sum[i] = all += b.cross(c).length() * 1e-6 * (0.12 + l);
    }
    const w = f.whisker || [],
      W0 = w.length * 2,
      k = n + W0,
      p = new Int16Array(k * 4),
      q = new Int8Array(k * 4),
      u = new Uint16Array(k * 2),
      co = new Int8Array(k * 4),
      bi = new Uint8Array(k * 4),
      bw = new Uint8Array(k * 4),
      col = new Uint8Array(k * 4),
      rnd = new Uint8Array(k * 4);
    for (let i = 0; i < n; i++) {
      const at = R() * all;
      let lo = 0,
        hi = m - 1;
      while (lo < hi) {
        const h = (lo + hi) >> 1;
        sum[h] < at ? (lo = h + 1) : (hi = h);
      }
      let x = R(),
        y = R();
      if (x + y > 1) [x, y] = [1 - x, 1 - y];
      const e = [1 - x - y, x, y],
        t = [T[lo * 3], T[lo * 3 + 1], T[lo * 3 + 2]],
        big = t[e.indexOf(Math.max(...e))],
        mix = (A, n, j) => e[0] * A[t[0] * n + j] + e[1] * A[t[1] * n + j] + e[2] * A[t[2] * n + j],
        o = W0 + i;
      for (let j = 0; j < 4; j++) {
        p[o * 4 + j] = mix(P, 4, j);
        q[o * 4 + j] = mix(Q, 4, j);
        co[o * 4 + j] = mix(C, 4, j);
        bi[o * 4 + j] = I[big * 4 + j];
        bw[o * 4 + j] = W[big * 4 + j];
        rnd[o * 4 + j] = R() * 255;
      }
      for (let j = 0; j < 2; j++) u[o * 2 + j] = mix(U, 2, j);
    }
    const hb = f.bones.findIndex(b => b[0] === 'head');
    w.forEach(([o, d, l, bend], i) => {
      for (const sd of [0, 1]) {
        const j = i * 2 + sd,
          x = sd ? -1 : 1;
        p.set([(o[0] / f.size) * 32767 * x, (o[1] / f.size) * 32767, (o[2] / f.size) * 32767, 0], j * 4);
        q.set([d[0] * 127 * x, d[1] * 127, d[2] * 127, 127], j * 4);
        co.set([bend[0] * 127 * x, bend[1] * 127, bend[2] * 127, Math.min(127, (l / f.long) * 12.7)], j * 4);
        bi[j * 4] = hb;
        bw[j * 4] = 255;
        col.set([255, 250, 240, 255], j * 4);
        rnd.set([60 + ((i * 53) % 120), 128, 128, 128], j * 4);
      }
    });
    const g = new THREE.InstancedBufferGeometry(),
      seg = 5,
      v = [],
      ix = [];
    for (let i = 0; i <= seg; i++) v.push(-1, i / seg, 0, 1, i / seg, 0);
    for (let i = 0; i < seg; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    inst(g, 'pos', p, 4, true);
    inst(g, 'nor', q, 4, true);
    inst(g, 'uv', u, 2, true);
    inst(g, 'comb', co, 4, true);
    inst(g, 'bi', bi, 4);
    inst(g, 'bw', bw, 4, true);
    inst(g, 'col', col, 4, true);
    inst(g, 'rnd', rnd, 4, true);
    g.instanceCount = k;
    this.nWhisk = W0;
    return g;
  }
  // an animal that is far away needs fewer layers and fewer, but thicker hairs
  detail(layers, hairs) {
    const L = this.look;
    layers = Math.round(Math.max(4, Math.min(L.layers, layers)));
    hairs = Math.round(Math.max(0, Math.min(L.hairs, hairs)));
    if (layers !== this.geo.instanceCount) this.geo.instanceCount = this.u.layers.value = layers;
    if (this.nWhisk + hairs !== this.hairs.geometry.instanceCount) {
      this.hairs.geometry.instanceCount = this.nWhisk + hairs;
      this.u.thick.value = L.thick * L.big * Math.min(2.2, Math.sqrt(L.hairs / Math.max(1, hairs)));
    }
  }
}
