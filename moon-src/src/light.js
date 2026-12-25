// The sun's shadows of things (house, robots, rocks, you): two pictures seen from the sun, one close and sharp, one wide.
import * as THREE from 'three';
// layers: what throws a shadow, and what only the golden visor can see
export const CAST = 2,
  SELF = 4;
export class Sun {
  constructor(r, scene, px = 2048) {
    this.r = r;
    this.scene = scene;
    this.px = px;
    this.mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    this.reach = [11, 62];
    this.last = [null, null];
    this.c = this.reach.map(q => {
      const c = new THREE.OrthographicCamera(-q, q, q, -q, 1, 260);
      c.layers.set(CAST);
      return c;
    });
    this.rt = this.c.map(() => {
      const d = new THREE.DepthTexture(px, px, THREE.UnsignedIntType);
      d.compareFunction = THREE.LessEqualCompare;
      d.minFilter = d.magFilter = THREE.LinearFilter;
      return new THREE.WebGLRenderTarget(px, px, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    });
    this.u = {
      sh0: { value: this.rt[0].depthTexture },
      sh1: { value: this.rt[1].depthTexture },
      shM0: { value: new THREE.Matrix4() },
      shM1: { value: new THREE.Matrix4() },
      shPx: { value: new THREE.Vector2(2.2 / px, 1.6 / px) },
    };
    this.B = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  }
  // the shadows have drawing programs of their own. the card can read them together with all the others (warm.js)
  compile(cam) {
    const l = [];
    this.scene.traverse(o => o.material?.allowOverride && o.layers.isEnabled(CAST) && l.push([o, o.material]));
    for (const [o] of l) o.material = this.mat;
    this.r.compile(this.scene, cam);
    for (const [o, m] of l) o.material = m;
  }
  // redraw only what changed: the close one every frame (from inside, through the window, every third is enough), the wide one when you or the sun have moved a little
  draw(at, dir, force, level = 0, indoors) {
    if (dir.y < -0.01) return;
    const D = dir.clone();
    D.y = Math.max(D.y, 0.03);
    D.normalize();
    this.c.forEach((c, k) => {
      const q = this.reach[k],
        step = (q * 2) / this.px;
      if (
        k &&
        !force &&
        this.last[1] &&
        this.last[1].p.distanceTo(at) < 6 &&
        this.last[1].d.dot(D) > 0.99999 &&
        this.tick++ % (level ? 24 : 8)
      )
        return;
      this.tick ??= 0;
      if (!k && !force && this.last[0] && (this.n0 = (this.n0 || 0) + 1) % (indoors ? 3 : level ? 2 : 1)) return;
      c.position.copy(at).addScaledVector(D, 120);
      c.up.set(0, 1, 0);
      c.lookAt(at);
      c.updateMatrixWorld();
      const inv = c.matrixWorldInverse.copy(c.matrixWorld).invert(),
        p = at.clone().applyMatrix4(inv),
        dx = p.x - Math.round(p.x / step) * step,
        o = new THREE.Vector3(0, 0, 0).applyMatrix4(inv),
        sx = o.x - Math.round(o.x / step) * step,
        sy = o.y - Math.round(o.y / step) * step;
      c.left = -q + sx;
      c.right = q + sx;
      c.top = q + sy;
      c.bottom = -q + sy;
      c.updateProjectionMatrix();
      const s = this.scene,
        m = s.overrideMaterial,
        bg = s.background;
      s.overrideMaterial = this.mat;
      s.background = null;
      this.r.setRenderTarget(this.rt[k]);
      this.r.clear(true, true, false);
      this.r.render(s, c);
      s.overrideMaterial = m;
      s.background = bg;
      (k ? this.u.shM1 : this.u.shM0).value.copy(this.B).multiply(c.projectionMatrix).multiply(inv);
      this.last[k] = { p: at.clone(), d: D.clone() };
    });
    this.r.setRenderTarget(null);
  }
}
