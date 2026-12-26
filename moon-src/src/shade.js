// Pieces of drawing programs that everything in the small worlds shares.
import { NOISE, LIGHT } from './gl.js';
export { LIGHT };
export const HEAD = `varying vec4 vI; varying vec3 vT; centroid varying vec3 vN, vP; varying vec2 vU; varying float vS; ${NOISE}`;
export const REFL = `uniform samplerCube env; uniform vec3 bLo,bHi,bAt; vec3 mirror(vec3 R,float lod){
#ifndef OUT
 vec3 t=max((bHi-vP)/R,(bLo-vP)/R); R=vP+R*max(min(min(t.x,t.y),t.z),0.)-bAt;
#endif
 return min(textureLod(env,R,lod).rgb,vec3(24.)); }`;
