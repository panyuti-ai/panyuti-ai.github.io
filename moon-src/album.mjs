// Takes the photos on the laptop, on the Moon itself. Run "npm run build" first. They land in out/photo-*.png;
// saved as webp (quality 80) they go to data/.
//
//   node album.mjs             all of them
//   node album.mjs mocha both  only these
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { open } = createRequire(import.meta.url)('./test/t.js'),
  OUT = path.join(import.meta.dirname, 'out');
// where you stand, what you look at, how much you see at once (degrees). earth: look at the Earth. pets: where the two sit
const VIEWS = {
  home: { p: [0.4, 1.75, -9], earth: 1, fov: 13 },
  both: { p: [0.05, 0.62, 0.15], at: [0.05, 0.3, 1.75], fov: 40, pets: [[-0.24, 1.75], [0.36, 1.72]] },
  mocha: { p: [0.0, 0.45, 0.6], at: [0, 0.23, 1.75], fov: 28, pets: [[0, 1.75], null] },
  puppy: { p: [0.0, 0.55, 0.35], at: [0.0, 0.37, 1.75], fov: 34, pets: [null, [0, 1.75]] },
  chair: { p: [0.45, 1.45, 1.35], at: [2.0, 1.28, 0.1], fov: 52 },
  dark: { p: [0.36, 1.24, 0.12], at: [-0.2, 0.99, -0.8], fov: 46, dark: 1 },
  house: { p: [7.5, 1.9, -8.5], at: [0, 1.7, 0], fov: 40, sun: -1.39 },
};
const want = process.argv.slice(2),
  t = await open({ w: 960, h: 600, dpr: 1, store: { went: 1, met: 1, stroked: 1, helm: 1 } }),
  { p, go, ev } = t;
await ev(() => document.querySelectorAll('body *').forEach(e => !e.querySelector('canvas') && e.tagName !== 'CANVAS' && (e.style.visibility = 'hidden')));
await go(1);
for (const [k, v] of Object.entries(VIEWS)) {
  if (want.length && !want.includes(k)) continue;
  const out = v.p[2] < -5;
  if (out !== (await ev(() => moon.P.area === 'out'))) {
    await ev(where => void moon.place(where), out ? 'porch' : 'desk');
    await t.idle();
  }
  await ev(v => {
    const P = moon.P;
    if (v.sun !== undefined) moon.sunAt(v.sun * 0.72);
    P.mode = 'seat';
    P.range = null;
    P.eye.set(...v.p);
    P.fov = P.fovT = v.fov;
    if (v.earth) {
      const d = moon.sc.sky.earth.material.uniforms.eD.value.clone().multiplyScalar(900).add(P.eye);
      P.face([d.x, d.y, d.z], true);
    } else P.face(v.at, true);
    P.look();
  }, v);
  await go(0.1);
  await ev(at => {
    // null: this one is not in the picture
    if (at)
      moon.pets.list.forEach((q, i) => {
        const [x, z] = at[i] || [40, 40],
          e = moon.P.eye;
        q.stage = 'in';
        q.here = null;
        q.put(x, z, Math.atan2(e.x - x, e.z - z));
        q.b.pose('sit', true);
      });
  }, v.pets);
  if (v.dark) {
    await ev(() => moon.inside.light(false));
    await go(4);
  }
  await go(v.pets ? 0.5 : 0.04);
  await ev(() => shoot(3));
  await p.waitForTimeout(150);
  const png = path.join(OUT, `photo-${k}.png`);
  await p.screenshot({ path: png, timeout: 90000 });
  console.log(k);
  if (v.dark) await ev(() => moon.inside.light(true));
}
// the game on the laptop, in the middle of a good landing
if (!want.length || want.includes('game')) {
  const png = await ev(() => {
    const m = moon.laptop;
    moon.place('laptop');
    m.open();
    m.go('lander');
    const l = m.game;
    l.run = false;
    l.stars.length = 60;
    l.land = [290, 262, 286, 300, 270, 254, 290, 302, 306, 306, 306, 286, 262, 296, 274, 238, 260];
    l.pad = 8;
    l.wide = 2;
    l.paint();
    Object.assign(l.s, { x: 356, y: 178, a: 0.1, vy: 12, fuel: 0.62 });
    l.fire = true;
    l.draw();
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 600;
    c.getContext('2d').drawImage(l.g.canvas, 300, 36, 980, 612, 0, 0, 960, 600);
    return c.toDataURL().split(',')[1];
  });
  fs.writeFileSync(path.join(OUT, 'photo-game.png'), Buffer.from(png, 'base64'));
  console.log('game');
}
console.log('problems', t.bad.length, t.bad.join('|').slice(0, 300));
await t.b.close();
process.exit(0);
