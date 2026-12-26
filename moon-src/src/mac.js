// The laptop on the desk: metal that mirrors the room, keys with light in them, and a screen that throws its picture on everything in
// front of it. The shapes and the picture from above are made in Blender (mac/mac.py).
import { THREE } from './world.js';
import { texture } from './view.js';
import { HEAD, REFL, LIGHT } from './shade.js';
import { thing } from './things.js';
import M from '../data/mac.json';
export const MAC = M;
// where it stands on the desk
const AT = [-0.1, 0.862, -0.655, 0.05],
  m4 = () => new THREE.Matrix4(),
  STAND = m4().makeRotationY(AT[3]).setPosition(AT[0], AT[1], AT[2]);
// from the middle of the glass to the room: x to the right, y up, z towards you
export const GLASS = STAND.clone()
  .multiply(m4().makeTranslation(0, ...M.pivot))
  .multiply(m4().makeRotationX(-M.lean))
  .multiply(m4().makeTranslation(0, M.low + M.high / 2, 0.0001));
let top = null;
export const paintTop = p => (top = texture(p, { clamp: true, aniso: 16 }));
const V = (...a) => new THREE.Vector3(...a),
  axis = i => V().setFromMatrixColumn(GLASS, i),
  val = value => ({ value }),
  dark = () => {
    const t = new THREE.DataTexture(new Uint8Array([20, 24, 40, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  };
// the picture on the screen. the metal and the keys look at it, too
export const SCR = {
  scr: val(null),
  sO: val(axis(3)),
  sX: val(axis(0).divideScalar(M.wide / 2)),
  sY: val(axis(1).divideScalar(M.high / 2)),
  sN: val(axis(2)),
  shine: val(1),
  // how the camera sees colours (scene.js). the screen turns that around, so that its picture has the colours it was drawn with
  exposure: val(1),
  con: val(0),
  sat: val(1),
  lift: val(V()),
  gain: val(V(1, 1, 1)),
};
// what a mirror at P that looks along R sees of the screen. a rough one sees it blurred, more so the farther away it is
const SEEN = `uniform sampler2D scr; uniform vec3 sO, sX, sY, sN; uniform float shine;
vec4 seen(vec3 P, vec3 R, float r){ float f=dot(R,sN); if(f>-.001) return vec4(0.); float t=dot(sO-P,sN)/f; if(t<=0.) return vec4(0.); vec3 X=P+R*t-sO; vec2 q=vec2(dot(X,sX),dot(X,sY)); float w=t*r*r*4.; vec2 e=vec2(w/${(M.wide / 2).toFixed(4)},w/${(M.high / 2).toFixed(4)})+.004, k=smoothstep(-e,e,1.-abs(q)); return vec4(textureLod(scr,clamp(q*.5+.5,0.,1.),log2(1.+w*${(2048 / M.wide).toFixed(0)}.*.7)).rgb*shine,k.x*k.y); }`;
const BODY = `${HEAD} ${LIGHT} ${REFL} ${SEEN} uniform sampler2D map; uniform vec3 base, winC; uniform vec4 keys, pad; uniform float rough, metal, gloss, sunHere;
void main(){ vec3 N=normalize(vN), W=cameraPosition-vP, E=normalize(W), alb=vT*base, add=vec3(0.); float me=metal, ro=rough, f0=.04;
#ifdef TOP
 vec3 tx=texture2D(map,vU).rgb; alb=tx; vec2 a=step(keys.xy,vU)*step(vU,keys.zw); float k=a.x*a.y; me*=1.-k; ro=mix(ro,.46,k); a=step(pad.xy,vU)*step(vU,pad.zw); float g=a.x*a.y; me=mix(me,.55,g); ro=mix(ro,.27,g);
 // light under the keys: it comes out where the letters are, and a little around every key
 float ink=smoothstep(.16,.62,tx.g)*k; add=vec3(.92,.96,1.)*ink*mix(.95,.50,warm); alb*=1.-ink*.6;
#endif
 float nv=max(dot(N,E),0.), s=max(dot(N,sunD),0.), sh=vS*sunHere; if(sh>.002&&s>0.) sh*=things(vP,N);
 vec3 L=vI.rgb*warm+winC*vI.a+sunC*.62*s*sh, R=reflect(-E,N);
 float li=clamp(dot(L,vec3(.3,.6,.1))*3.+.06,0.,1.);
 // polished metal and glass have one sharp mirror, brushed metal has a soft one and a softer one
 vec3 sp=mirror(R,ro*7.); if(ro>.2) sp=mix(sp,mirror(R,5.),.7); sp*=li;
 vec4 q=seen(vP+N*.0004,R,ro); sp=mix(sp,q.rgb,q.a); if(ro>.2){ vec4 z=seen(vP+N*.0004,normalize(R+N*.25),.75); sp=mix(sp,max(sp,z.rgb*.55),z.a*.5); }
 float up=pow(1.-nv,5.); vec3 F=mix(vec3(f0),alb,me); F+=(max(vec3(1.-ro),F)-F)*up;
 vec3 H=normalize(sunD+E); float a2=max(ro*ro,.03), p=min(2./(a2*a2),900.);
 gl_FragColor=vec4(alb*L*(1.-me)+sp*F*gloss+F*sunC*s*sh*pow(max(dot(N,H),0.),p)*(p+8.)*.022+add,1.); }`;
// light that leaves the screen has to look, behind the camera of this world, like the picture that was drawn
const SCREEN = `${HEAD} ${REFL} uniform sampler2D map; uniform float exposure, con, sat; uniform vec3 lift, gain;
vec3 before(vec3 c){ float l=dot(c,vec3(.3,.59,.11)); c=clamp(mix(vec3(l),c,1./sat),0.,1.); vec3 x=c; for(int i=0;i<4;i++) x-=(mix(x,x*x*(3.-2.*x),con)-c)/(1.-con+con*6.*x*(1.-x)+.02);
 vec3 y=pow(clamp((x-lift)/(gain-lift),0.,1.),vec3(2.2)); y=clamp(mat3(.64304,.05927,.00596,.31119,.93144,.06393,.04578,.00929,.93012)*y,0.,.94);
 vec3 a=1.-.983729*y, b=.0245786-.4329510*y, v=(-b+sqrt(b*b+4.*a*(.000090537+.238081*y)))/(2.*a); return max(mat3(1.76474,-.14703,-.03634,-.67578,1.16025,-.16244,-.08896,-.01322,1.19877)*v,0.)/exposure; }
void main(){ vec3 N=normalize(vN), E=normalize(cameraPosition-vP); float nv=clamp(dot(N,E),0.,1.); vec3 t=texture2D(map,vU).rgb; t=mix(t*12.92,1.055*pow(max(t,1e-5),vec3(1./2.4))-.055,step(.0031308,t));
 // seen from the side it gets a little darker. and it is glass, so the room is in it
 gl_FragColor=vec4(before(t*.965)*mix(.62,1.,smoothstep(.05,.75,nv))+mirror(reflect(-E,N),0.)*(.012+.9*pow(1.-nv,5.)),1.); }`;
// the soft dark place between the metal and the wood
const SHADE = `${HEAD} void main(){ vec2 p=(vU-.5)*vec2(${(M.w + 0.2).toFixed(4)},${(M.d + 0.2).toFixed(4)}), b=vec2(${(M.w / 2).toFixed(4)},${(M.d / 2).toFixed(4)})-.014, d=abs(p)-b; float o=length(max(d,0.))+min(max(d.x,d.y),0.)-.010; float k=.62*exp(-max(o,0.)/.0055)+.30*exp(-max(o,0.)/.026); vec2 e=smoothstep(.5,.40,abs(vU-.5)); gl_FragColor=vec4(vec3(1.-k*e.x*e.y),1.); }`;
export function macDefs(w) {
  const def = (name, o, frag, more = {}) =>
    w.def(name, {
      gloss: 1,
      ...o,
      make: (u, vertexShader, small, defines) =>
        new THREE.ShaderMaterial({
          vertexShader,
          fragmentShader: frag,
          uniforms: Object.assign(u, SCR, { keys: val(new THREE.Vector4(...M.keys)), pad: val(new THREE.Vector4(...M.pad)) }, o.map ? {} : { base: val(V(...o.albedo)) }),
          defines: { ...defines, ...o.on },
          ...more,
        }),
    });
  SCR.scr.value ??= typeof document === 'undefined' ? null : dark();
  def('mac alu', { albedo: [0.62, 0.635, 0.655], rough: 0.36, metal: 0.86 }, BODY);
  def('mac top', { albedo: [0.4, 0.41, 0.42], rough: 0.36, metal: 0.86, map: () => top, on: { TOP: 1 } }, BODY);
  def('mac dark', { albedo: [0.012, 0.012, 0.013], rough: 0.5, metal: 0 }, BODY);
  def('mac glass', { albedo: [0.004, 0.004, 0.005], rough: 0.03, metal: 0 }, BODY);
  def('mac mirror', { albedo: [0.5, 0.52, 0.55], rough: 0.1, metal: 1 }, BODY);
  def('mac', { albedo: [0.02, 0.02, 0.02], kind: 'glow', map: () => dark() }, SCREEN);
  def('mac shade', { albedo: [0, 0, 0], kind: 'glass', order: 1 }, SHADE, {
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
  });
}
export function mac(w) {
  w.at(AT[0], AT[1], AT[2], AT[3], () => {
    thing(w, 'laptop');
    const a = (M.w + 0.2) / 2,
      b = (M.d + 0.2) / 2,
      y = 0.0005;
    w.quad('mac shade', [-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]);
    w.at(
      0,
      ...M.pivot,
      0,
      () => {
        const at = [0, M.low + M.high / 2, 0.0001, M.wide, M.high];
        w.card('mac', ...at);
        w.panel(...at, '#93a7d6', 1.5);
      },
      { rx: -M.lean },
    );
  });
}
