// Pieces of drawing code shared by the ground, the sky and everything that stands outside.
// what the golden visor adds to its picture of the room: you (visor.js). it asks for the picture before anything is decided, so that the
// size of the steps is right everywhere
export const SELF_F = `uniform sampler2D selfT; uniform vec3 selfO,selfX,selfY,selfN; uniform float selfK;
vec4 self(vec3 p,vec3 R){ float f=dot(R,selfN), t=dot(selfO-p,selfN)/(abs(f)<1e-3?1e-3:f); vec3 X=p+R*t-selfO; vec2 q=vec2(dot(X,selfX),dot(X,selfY)); vec4 c=texture(selfT,clamp(q*.5+.5,0.,1.)); vec2 e=step(abs(q),vec2(.995)); return c*selfK*step(0.,t)*e.x*e.y; }`;
export const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`;
// the three ground maps: height, slope, and how high the sun must stand to be seen
export const MAPS = `
uniform sampler2D hN,hM,hF,dN,dM,dF,pits; uniform vec3 mapS; uniform float sunT;
const mat2 TURN=mat2(-.9806,-.1961,.1961,-.9806);
vec2 muv(vec2 p,float s){ return TURN*p/s+.5; }
float inside(vec2 u){ vec2 a=abs(u-.5); return step(max(a.x,a.y),.497); }
float soft(sampler2D t,vec2 u){ vec2 n=vec2(textureSize(t,0)), p=u*n-.5, i=floor(p), f=p-i, a=1.-f, w0=a*a*a/6., w3=f*f*f/6., w1=(4.-6.*f*f+3.*f*f*f)/6., w2=(4.-6.*a*a+3.*a*a*a)/6., g0=w0+w1, g1=w2+w3, h0=(i-.5+w1/g0)/n, h1=(i+1.5+w3/g1)/n;
 return g0.y*(g0.x*textureLod(t,vec2(h0.x,h0.y),0.).r+g1.x*textureLod(t,vec2(h1.x,h0.y),0.).r)+g1.y*(g0.x*textureLod(t,vec2(h0.x,h1.y),0.).r+g1.x*textureLod(t,vec2(h1.x,h1.y),0.).r); }
float ground(vec2 p){ vec2 a=muv(p,mapS.x), b=muv(p,mapS.y), c=muv(p,mapS.z); float h=soft(hF,c); if(inside(b)>0.) h+=soft(hM,b); if(inside(a)>0.) h+=soft(hN,a); return h; }
float inSunFar(vec2 p,float up,float side){ vec2 b=muv(p,mapS.y); vec4 z=vec4(-9.); if(inside(b)>0.) z=textureLod(dM,b,0.); z=max(z,textureLod(dF,muv(p,mapS.z),0.)); float t=(side>0.?z.z:z.w)-up*.03; return smoothstep(t-.03,t+.03,sunT); }
float inSun(vec2 p,float up,float side){ vec2 a=muv(p,mapS.x), b=muv(p,mapS.y); vec4 z=vec4(-9.); if(inside(a)>0.) z=textureLod(dN,a,0.); if(inside(b)>0.) z=max(z,textureLod(dM,b,0.)); z=max(z,textureLod(dF,muv(p,mapS.z),0.)); float t=(side>0.?z.z:z.w)-up*.085, w=.030; return smoothstep(t-w,t+w,sunT); }`;
// sun, earthlight and lamps, for ground and things. the break never happens, but a loop that could end early makes Windows look up
// the shadow the simple way. otherwise it writes twelve warnings about slopes (X3595)
export const LIGHT = `
precision highp sampler2DShadow;
uniform vec3 sunD,sunC,earD,earC,fillC; uniform vec4 lampP[14]; uniform vec3 lampC[14]; uniform float warm; uniform sampler2DShadow sh0,sh1; uniform mat4 shM0,shM1; uniform vec2 shPx;
float pcf(sampler2DShadow s,vec3 q,float r){ float k=0., a=h21(gl_FragCoord.xy)*6.283; for(int i=0;i<6;i++){ float t=a+float(i)*2.39996, l=sqrt((float(i)+.5)/6.)*r; k+=texture(s,vec3(q.xy+vec2(cos(t),sin(t))*l,q.z)); if(k>99.) break; } return k/6.; }
float things(vec3 p,vec3 n){ vec3 q=(shM0*vec4(p+n*.015,1.)).xyz, a=abs(q-.5); if(max(a.x,max(a.y,a.z))<.485) return pcf(sh0,q-vec3(0.,0.,.0008),shPx.x); q=(shM1*vec4(p+n*.06,1.)).xyz; a=abs(q-.5); if(max(a.x,max(a.y,a.z))<.485) return pcf(sh1,q-vec3(0.,0.,.0012),shPx.y); return 1.; }
vec3 lampsAt(vec3 p,vec3 n,float wrap){ vec3 s=vec3(0.); for(int i=0;i<14;i++){ vec4 l=lampP[i]; if(l.w<=0.) continue; vec3 d=l.xyz-p; float r=dot(d,d); if(r>900.) continue; float k=l.w/(r+.12)*max(0.,1.-r/900.); s+=lampC[i]*k*clamp((dot(n,d)*inversesqrt(r)+wrap)/(1.+wrap),0.,1.); } return s; }`;
export const DUST = `
vec3 dust(vec3 N,vec3 V,float sh,float alb){ float m0=max(dot(N,sunD),0.), m=max(dot(N,V),.03), c=dot(V,sunD), ph=.80+.30*c+1.15*exp(-(1.-c)*70.)+.35*exp(-(1.-c)*9.); return alb*sunC*mix(m0*1.75,m0/(m0+m),.42)*ph*sh; }`;
