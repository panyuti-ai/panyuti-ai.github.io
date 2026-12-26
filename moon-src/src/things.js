// The small things in the house: headphones, books, plants, record player, backpack, jars, hanging chair, lantern, rug, bed things. They are made in Blender (things/),
// where also their surfaces are painted: one picture with the colours, one that says how high every dot is, and one for all leaves.
import { THREE } from './world.js';
import { read } from './fur.js';
import { texture } from './view.js';
let made = null,
  skin = null;
const LEAF = [0.12, 0.26, 0.08],
  KINDS = {
    matt: { name: 'thing', rough: 0.85, gloss: 0.35, metal: 0 },
    satin: { name: 'thing satin', rough: 0.45, gloss: 0.7, metal: 0 },
    gloss: { name: 'thing gloss', rough: 0.16, gloss: 1, metal: 0 },
    metal: { name: 'thing metal', rough: 0.3, gloss: 1, metal: 1 },
    alu: { name: 'thing alu', rough: 0.62, gloss: 0.8, metal: 0.45 },
    // light shines through these two
    wax: { name: 'thing wax', kind: 'glow', strength: 1.7, lamp: 1 },
    shade: { name: 'thing shade', kind: 'glow', strength: 1.35, lamp: 1 },
  };
// b: a file with shapes. more: they are added to the ones that are there already
export function fill(b, more) {
  const f = read(b),
    pos = f.part('pos', Uint16Array),
    nor = f.part('nor', Uint8Array),
    uv = f.part('uv', Uint16Array),
    tri = f.part('tri', Uint32Array);
  if (!more) made = {};
  let v = 0,
    t = 0;
  for (const [name, sort, n, m, ...lo] of f.rows) {
    const g = new THREE.BufferGeometry(),
      P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      U = new Float32Array(n * 2),
      whole = sort === 'wood' || sort === 'glass' ? 3072 : 16383;
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) P[i * 3 + c] = lo[c] + pos[(v + i) * 3 + c] * f.step;
      for (let c = 0; c < 2; c++) U[i * 2 + c] = (uv[(v + i) * 2 + c] + f.uv0[c]) / whole;
      // a direction in two numbers: the corners of a square are folded behind it
      let x = nor[(v + i) * 2] / 127 - 1,
        y = nor[(v + i) * 2 + 1] / 127 - 1;
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
      const l = Math.hypot(x, y, z);
      N.set([x / l, y / l, z / l], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setIndex(
      new THREE.BufferAttribute(
        tri.slice(t * 3, (t + m) * 3).map(i => i - v),
        1,
      ),
    );
    (made[name] ??= []).push([sort, g]);
    v += n;
    t += m;
  }
}
// the painted pictures. a small device gets them in half the size
export function paint(pictures) {
  const small = Math.min(screen.width, screen.height) < 600,
    size = p => {
      if (!small) return p;
      const c = document.createElement('canvas');
      c.width = p.width >> 1;
      c.height = p.height >> 1;
      c.getContext('2d').drawImage(p, 0, 0, c.width, c.height);
      return c;
    };
  skin = Object.fromEntries(Object.entries(pictures).map(([k, p]) => [k, texture(size(p), { clamp: true, data: k === 'high' })]));
}
export function thingDefs(w) {
  for (const { name, ...o } of Object.values(KINDS))
    w.def(name, { albedo: [0.3, 0.28, 0.25], ...o, bump: 0.0022, map: () => skin.colour, high: () => skin.high });
  w.def('leaf', { albedo: LEAF, rough: 0.42, gloss: 0.55, double: true, leaf: true, map: () => skin.leaf });
}
// puts a thing into the world. o.turned: the left one becomes the right one. o.wood: the colour of its wood
export const thing = (w, name, o = {}) => {
  if (!made?.[name]) throw Error('no thing ' + name);
  const m = o.turned ? new THREE.Matrix4().makeScale(-1, 1, 1) : null;
  for (const [sort, g] of made[name])
    w.put(KINDS[sort]?.name || sort, g, m, sort === 'wood' ? { tint: o.wood, us: 1.15, vs: 1.3 } : { tint: KINDS[sort]?.kind ? o.glow : o.tint });
};
