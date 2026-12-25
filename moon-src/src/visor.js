// The golden visor of the helmet in the room is a mirror. What never moves is in it anyway, from the round picture of the room (stage.js).
// Here you come in: a small picture of you, taken from the visor, stands upright in the room right where you stand. For each of its
// points the visor asks where the mirrored line of sight meets that picture. So you are as small and as bent as in a real one.
import * as THREE from 'three';
import { SELF } from './light.js';
const V = (...q) => new THREE.Vector3(...q),
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  HALF = 1.06, // half of the width and height of the picture, in metres
  LOW = 0.38, // your light is measured at your shins and at your chest (air.js)
  TOP = 1.06,
  UP = V(0, 1, 0),
  A = V(),
  M = new THREE.Matrix4();
export class Visor {
  constructor(sc, P, you, air) {
    Object.assign(this, { sc, P, you, air });
    this.part = sc.house.parts.helmet;
    // the middle of the glass, a part of a ball of 15 cm (house.js)
    this.home = V(2.688, 1.555, 2.103);
    this.at = V();
    this.rt = new THREE.WebGLRenderTarget(512, 512, {
      type: THREE.HalfFloatType,
      samples: sc.post.main.samples,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    const c = (this.cam = new THREE.PerspectiveCamera());
    c.layers.set(SELF);
    this.n = 0;
  }
  // everything the graphics card needs for you, once, while the page is still loading (warm.js)
  first(ready) {
    const { dark } = this.you;
    dark.visible = true;
    ready();
    dark.visible = false;
    this.sc.shadowDirty = true;
    this.draw(true);
  }
  // before each picture. now: also when nobody looks
  draw(now) {
    const { sc, P, you, part, at } = this,
      S = sc.S;
    S.selfK.value = 0;
    if (!now && !(you.on && !you.hide && P.area === 'room' && part.visible)) return;
    at.copy(this.home).applyMatrix4(part.matrix);
    const e = P.eye,
      dx = at.x - e.x,
      dz = at.z - e.z,
      d = Math.hypot(dx, dz),
      // on its way to your head it is no mirror any more
      k = ss(0.22, 0.4, d) * (1 - ss(0.02, 0.2, at.distanceTo(this.home)));
    if (!now) {
      if (k < 0.01) return;
      A.copy(at).project(sc.cam);
      if (A.z > 1 || Math.abs(A.x) > 1.3 || Math.abs(A.y) > 1.3) return;
    }
    // the picture stands where you stand, and it looks at the visor
    const O = S.selfO.value.set(e.x, P.pos.y + HALF - 0.05, e.z),
      N = S.selfN.value.set(dx / d, 0, dz / d),
      X = S.selfX.value.crossVectors(UP, N),
      c = this.cam,
      // from very near, whatever you carry in front of you would be huge
      D = Math.max(d, 1.05),
      f = 0.05 / D;
    c.position.copy(O).addScaledVector(N, D).setY(at.y);
    c.quaternion.setFromRotationMatrix(M.makeBasis(X, UP, N));
    const y = O.y - at.y;
    c.projectionMatrix.makePerspective(-HALF * f, HALF * f, (y + HALF) * f, (y - HALF) * f, 0.05, D + 3, sc.r.coordinateSystem);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.updateMatrixWorld();
    S.selfY.value.set(0, 1 / HALF, 0);
    X.divideScalar(HALF);
    this.light(e, P.pos.y);
    const { r, scene } = sc,
      was = r.getRenderTarget(),
      a = r.getClearAlpha();
    r.getClearColor(COLOR);
    r.setClearColor(0, 0);
    you.seen.visible = true;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(scene, c);
    r.setRenderTarget(was);
    r.setClearColor(COLOR, a);
    you.seen.visible = false;
    S.selfT.value = this.rt.texture;
    S.selfK.value = now ? 0 : k;
    this.n++;
  }
  light(e, y) {
    const { air, sc, you } = this,
      u = you.u;
    u.from.value.set(y + LOW, 1 / (TOP - LOW));
    if (!air) return;
    air.at(e.x, y + LOW, e.z, u.low.value, sc.warm, sc.S.winC.value);
    air.at(e.x, y + TOP, e.z, u.top.value, sc.warm, sc.S.winC.value);
  }
}
const COLOR = new THREE.Color();
