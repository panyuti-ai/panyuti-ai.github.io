// The light in the air of the room and the airlock, measured at some hundred points, each one towards six sides (light/bake.mjs air).
// Whoever moves around in there stands in it: the animals, and you.
import { readLight } from './stage.js';
import { AIR } from './plan.js';
const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
export class Air {
  constructor(bytes) {
    this.n = [AIR.x, AIR.y, AIR.z];
    this.d = readLight(bytes, AIR.x[2] * AIR.y[2] * AIR.z[2] * 6);
  }
  // six colours for the place in between. warm: how bright the lamps are, win: the light from the window
  at(x, y, z, to, warm, win) {
    const [nx, , nz] = this.n.map(q => q[2]),
      c = [x, y, z].map((v, i) => {
        const [a, b, n] = this.n[i];
        return cl(((v - a) / (b - a)) * (n - 1), 0, n - 1.001);
      }),
      f = c.map(v => v % 1),
      d = this.d;
    for (let s = 0; s < 6; s++) {
      let r = 0,
        g = 0,
        b = 0,
        sky = 0;
      for (let q = 0; q < 8; q++) {
        const i = q & 1,
          j = (q >> 1) & 1,
          l = q >> 2,
          w = (i ? f[0] : 1 - f[0]) * (j ? f[1] : 1 - f[1]) * (l ? f[2] : 1 - f[2]),
          o = ((((Math.floor(c[1]) + j) * nz + Math.floor(c[2]) + l) * nx + Math.floor(c[0]) + i) * 6 + s) * 4;
        r += d[o] * w;
        g += d[o + 1] * w;
        b += d[o + 2] * w;
        sky += d[o + 3] * w;
      }
      r = r * warm + win.x * sky;
      g = g * warm + win.y * sky;
      b = b * warm + win.z * sky;
      // the lamps are orange, and cream fur would be brown. so half of the colour goes, and there is more light, as in a portrait
      const l = (r * 0.3 + g * 0.59 + b * 0.11) * 0.55;
      to[s].set(r * 0.45 + l * 1.12, g * 0.45 + l, b * 0.45 + l * 0.84).multiplyScalar(2.1);
    }
  }
}
