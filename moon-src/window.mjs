// The view from the window before there is a house around it: everything the loading screen shows (src/first.js).
//
//   node window.mjs        writes data/window.json, data/window-sky.webp, data/window-ground.webp and data/window-earth.webp
//
// All of it is photographed on the Moon itself, from the place where you stand when you come in, looking the same way. So when the room
// appears, the stars, the horizon and the Earth are already where they belong. Run "npm run build" first, and this again after changes
// to the sky or to the ground.
//
// How places are counted: 1 is as far to the side (or up) as straight ahead, so 45 degrees. 0, 0 is the middle of the picture.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url),
  { chromium } = require('playwright'),
  { ONE } = require('./test/where.js'),
  put = (n, d) => fs.writeFileSync(path.join(import.meta.dirname, 'data', n), d);

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  p = await b.newPage({ viewport: { width: 1000, height: 500 } });
await p.addInitScript(() => localStorage.setItem('moon.been', '1'));
await p.goto(ONE);
await p.waitForFunction(() => window.moon?.m === 'walk' && !document.querySelector('#load:not(.gone)'), null, { timeout: 90000 });
const got = await p.evaluate(async () => {
  const s = moon.sc,
    { r, cam, sky } = s,
    look = post => Object.assign(s.post.last.uniforms[post], { value: 0 }),
    SIDE = 1.9,
    UP = 0.95;
  moon.hold = true;
  await new Promise(f => setTimeout(f, 300));
  for (const k of ['vig', 'grain', 'ca', 'tilt']) if (s.post.last.uniforms[k]) look(k);
  s.stones = null;
  const canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    return [c, g];
  };
  // a picture from x0 to x1 and from y0 (below) to y1, in which 1 is f dots long. show: the names of what may be seen
  const shot = (x0, x1, y0, y1, f, show, bg = 0) => {
    const W = Math.round(2 * Math.max(-x0, x1) * f),
      H = Math.round(2 * Math.max(-y0, y1) * f);
    s.size(W, H, 1);
    cam.fov = (2 * Math.atan(H / 2 / f) * 180) / Math.PI;
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    const old = [...s.scene.children, ...sky.group.children].map(o => [o, o.visible]);
    for (const o of s.scene.children) o.visible = o.name === 'sky' || (show.includes(o.name) && o.visible);
    for (const o of sky.group.children) o.visible = show.some(k => sky[k] === o);
    r.setClearColor(bg, 1);
    // what cannot be seen throws no shadow, either
    for (let i = 0; i < 2; i++) {
      s.shadowDirty = true;
      s.draw(moon.time);
    }
    const w = Math.round((x1 - x0) * f),
      h = Math.round((y1 - y0) * f),
      [c, g] = canvas(w, h);
    g.drawImage(r.domElement, Math.round(W / 2 + x0 * f), Math.round(H / 2 - y1 * f), w, h, 0, 0, w, h);
    for (const [o, v] of old) o.visible = v;
    r.setClearColor(0, 1);
    return [c, g];
  };
  const small = (c, w, h, q) => {
    const [d, g] = canvas(w, h);
    g.drawImage(c, 0, 0, w, h);
    return d.toDataURL('image/webp', q);
  };

  // the horizon, from left to right. without the glow of bright things: it would look like more ground
  const glow = s.post.last.uniforms.bloom,
    soft = glow.value;
  glow.value = 0;
  const N = 152,
    [lc, lg] = shot(-SIDE, SIDE, -0.05, 0.55, 540, ['ground'], 0x00ff00),
    ld = lg.getImageData(0, 0, lc.width, lc.height).data,
    line = Array.from({ length: N + 1 }, (_, i) => {
      const x = Math.min(lc.width - 1, Math.round((i * lc.width) / N)),
        far = y => [0, 1, 2].reduce((n, k) => n + Math.abs(ld[(y * lc.width + x) * 4 + k] - ld[x * 4 + k]), 0);
      let y = 0;
      while (y < lc.height && far(y) < 30) y++;
      return 0.55 - y / 540;
    });
  glow.value = soft;

  // the Milky Way without stars
  const [sc] = shot(-SIDE, SIDE, 0, UP, 500, ['dome']),
    milky = small(sc, 1140, 285, 0.9);

  // the ground, a good deal darker and bluer than it is: the day has not quite begun, and there are words on it. nobody sees the corners below: a window is either
  // wide or high
  const GROUND = [-SIDE, SIDE, -UP, 0.45],
    [raw] = shot(...GROUND, 640, ['ground', 'rocks']),
    [gc, gg] = canvas(raw.width, raw.height);
  gg.filter = 'contrast(1.25) brightness(0.92)';
  gg.drawImage(raw, 0, 0);
  gg.filter = 'none';
  gg.globalCompositeOperation = 'multiply';
  gg.fillStyle = '#5a6a88';
  gg.fillRect(0, 0, gc.width, gc.height);
  gg.globalCompositeOperation = 'source-over';
  for (const [x, w] of [[0, 1.15], [2 * SIDE, -1.15]]) {
    gg.fillStyle = '#000';
    gg.filter = 'blur(40px)';
    gg.fillRect(x * 640, (0.45 + 0.62) * 640, w * 640, 640);
    gg.filter = 'none';
  }
  const ground = small(gc, gc.width, gc.height, 0.5);

  // the Earth with its glow, and nothing around it: the glow is light, so it is see-through where it is weak
  const E = sky.u.eD.value.clone().applyQuaternion(cam.quaternion.clone().invert()),
    at = [-E.x / E.z, -E.y / E.z],
    WIDE = 0.56,
    F = 1500,
    [ec] = shot(at[0] - WIDE / 2, at[0] + WIDE / 2, at[1] - WIDE / 2, at[1] + WIDE / 2, F, ['earth']),
    Q = 640,
    [e2, eg] = canvas(Q, Q);
  eg.drawImage(ec, 0, 0, Q, Q);
  const d = eg.getImageData(0, 0, Q, Q),
    v = sky.u.eD.value.clone(),
    to = E.clone().normalize();
  for (let i = 0; i < d.data.length; i += 4) {
    const px = d.data,
      x = ((i / 4) % Q) - Q / 2 + 0.5,
      y = Math.floor(i / 4 / Q) - Q / 2 + 0.5,
      far = v.set(at[0] + (x / Q) * WIDE, at[1] - (y / Q) * WIDE, -1).angleTo(to),
      inside = Math.min(1, Math.max(0, ((0.165 - far) * Q) / WIDE + 0.5)),
      // the glow ends softly, long before the picture does
      soft = Math.min(1, Math.max(0, (Q / 2 - Math.hypot(x, y)) / (Q * 0.17))) ** 1.5,
      m = Math.max(px[i], px[i + 1], px[i + 2]) * soft,
      a = Math.min(255, inside === 1 ? 255 : Math.round((inside * 255 + (1 - inside) * m) / 2) * 2);
    if (a && a < 255) for (let k = 0; k < 3; k++) px[i + k] = Math.min(255, (px[i + k] * 255) / a);
    px[i + 3] = a;
  }
  eg.putImageData(d, 0, 0);
  const earth = e2.toDataURL('image/webp', 0.72);

  // the stars that can be seen above the horizon, the bright ones first. four numbers for each: 12 bits to the side, 12 bits up, 5 bits
  // how bright, 3 bits which colour
  const st = sky.st,
    q = cam.quaternion.clone().invert(),
    way = sky.u.eD.value.clone(),
    list = [];
  for (let i = 0; i < st.n; i++) {
    way.fromArray(st.d, i * 3).applyQuaternion(q);
    if (way.z > -0.1) continue;
    const x = -way.x / way.z,
      y = -way.y / way.z,
      l = line[Math.round(((x + SIDE) / 2 / SIDE) * N)];
    if (Math.abs(x) > SIDE || y > UP || !(y > l - 0.02) || (y > 0.56 && Math.abs(x) > 0.7)) continue;
    const c = [0, 1, 2].map(k => st.c[i * 3 + k]);
    list.push([x, y, st.m[i], c[0] - c[2]]);
  }
  list.sort((a, b) => a[2] - b[2]);
  return { SIDE, UP, line, milky, ground, earth, at, WIDE, list };
});
await b.close();

const file = u => Buffer.from(u.split(',')[1], 'base64'),
  bytes = Buffer.alloc(got.list.length * 4),
  cl = (v, m) => Math.max(0, Math.min(m, Math.round(v)));
got.list.forEach(([x, y, m, c], i) => {
  const a = cl(((x + got.SIDE) / 2 / got.SIDE) * 4095, 4095),
    h = cl((y / got.UP) * 4095, 4095);
  bytes.set([a >> 4, ((a & 15) << 4) | (h >> 8), h & 255, (cl((m + 1.6) * 4, 31) << 3) | cl((c + 0.6) * 5, 7)], i * 4);
});
for (const k of ['ground', 'earth']) put(`window-${k}.webp`, file(got[k]));
put('window-sky.webp', file(got.milky));
const no = v => +v.toFixed(4);
put(
  'window.json',
  JSON.stringify({ side: got.SIDE, up: got.UP, low: 0.45, at: got.at.map(no), wide: got.WIDE, line: got.line.map(no), stars: bytes.toString('base64') }) + '\n',
);
console.log(`${got.list.length} stars, sky ${file(got.milky).length}, ground ${file(got.ground).length}, Earth ${file(got.earth).length} bytes, the Earth is at ${got.at.map(no).join(' ')}`);
