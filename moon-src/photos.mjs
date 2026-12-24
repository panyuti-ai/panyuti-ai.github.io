// Takes the pictures at the top of the write-ups, on the Moon itself, next to the lamp of that fix.
//
//   node photos.mjs             all of them
//   node photos.mjs kueue tall  one write-up, one shape: wide, tall (phones) or share (what a shared link shows)
//
// Every view is taken twice, with that lamp off and on. The page gets the dark picture and, as a second one, only the light
// of the lamp. Put together they are the lit picture, so the lamp on the page can really be switched.
// Run "npm run build" first: the pictures come from out/, the same Moon that goes online.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const { open } = createRequire(import.meta.url)('./test/t.js');
const ROOT = path.join(import.meta.dirname, '..'),
  OUT = path.join(ROOT, 'write-ups');
const facts = JSON.parse(fs.readFileSync(path.join(ROOT, 'moon/facts.json'), 'utf8'));
// the lamps stand in the order in which the fixes were merged, as in src/data.js
const day = s => (s && Date.parse(s + ' UTC')) || Infinity,
  LAMPS = facts.fix.sort((a, b) => day(a.when) - day(b.when)).map(f => +String(f.pr).replace(/\D/g, ''));

const SIZE = { wide: [2400, 1000], tall: [960, 1480], share: [1200, 630] };
// how to stand: far = steps from the lamp, up = height of the eyes, lamp = where its light is, from left to right (0 to 1), sky = how much of the
// picture is sky, and either earth or house = where that one is, from left to right. angle = how much you see at once
const VIEWS = {
  kueue: {
    pr: 20824,
    page: 'kueue-20824.html',
    wide: { far: 3.9, up: 1.05, lamp: 0.83, earth: 0.67, sky: 0.77 },
    tall: { far: 3.6, up: 1, lamp: 0.75, earth: 0.34, sky: 0.84 },
    share: { far: 3.6, up: 1.05, lamp: 0.86, earth: 0.68, sky: 0.8 },
  },
  containerlab: {
    pr: 3669,
    page: 'containerlab-3669.html',
    wide: { far: 5, up: 0.95, lamp: 0.84, house: 0.67, sky: 0.76 },
    tall: { far: 4.6, up: 0.95, lamp: 0.8, house: 0.42, sky: 0.84, angle: 60 },
    share: { far: 5.2, up: 0.95, lamp: 0.87, house: 0.64, sky: 0.8 },
  },
};

// this runs on the Moon: stand there, look there, switch the lamp, and tell where its light is in the picture, in percent
const stand = async ([v, n, wide, lit]) => {
  const a = moon,
    P = a.P,
    sc = a.sc,
    l = sc.lampAt[n],
    H = l.head,
    angle = v.angle ?? 56,
    T = Math.tan((angle * Math.PI) / 360),
    side = f => Math.atan((f - 0.5) * 2 * wide * T),
    turn = q => Math.atan2(Math.sin(q), Math.cos(q)),
    from = q => [H.x - v.far * Math.sin(q), H.z - v.far * Math.cos(q)];
  let way;
  if (v.earth) {
    const E = sc.S.earD.value;
    way = Math.atan2(E.x, E.z) + side(v.earth) - side(v.lamp);
  } else {
    let best = 9;
    for (let q = -1.2; q < 1.2; q += 0.004) {
      const [x, z] = from(q),
        off = Math.abs(turn(q + side(v.lamp) - Math.atan2(-x, -3 - z)) - side(v.house));
      if (off < best) [best, way] = [off, q];
    }
  }
  const [x, z] = from(way),
    y = sc.ter.height(x, z) + v.up,
    th = way + side(v.lamp),
    up = Math.atan((v.sky - 0.5) * 2 * T);
  const look = () => {
    P.eye.set(x, y, z);
    const [yaw, pitch] = P.angles([x + 100 * Math.sin(th), y + 100 * Math.tan(up), z + 100 * Math.cos(th)]);
    P.yaw = P.yawT = yaw;
    P.pitch = P.pitchT = pitch;
    P.fov = P.fovT = angle;
    P.look();
  };
  if (P.mode !== 'cine') {
    a.mode('cine');
    P.mode = 'cine';
    P.area = 'out';
    a.ui.cls('cap', true);
    a.ui.cls('out', true);
    a.snd.space?.('out', 0);
    sc.day(-0.17); // night, and the stars are out
    a.exp = 1.7;
    a.expWant = undefined;
  }
  l.on = lit ? 1 : 0;
  look();
  await go(lit ? 0.3 : 1 / 30);
  sc.lampState();
  look();
  shoot(3);
  const q = H.clone().project(sc.cam);
  return [50 + q.x * 50, 50 - q.y * 50];
};

// this runs on an empty page: what is left when the dark picture is taken away from the lit one is the light of the lamp
const develop = async ([off, on, at]) => {
  const load = async src => {
    const i = new Image();
    i.src = src;
    await i.decode();
    return i;
  };
  const paint = i => {
    const c = document.createElement('canvas');
    c.width = i.width;
    c.height = i.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(i, 0, 0);
    return [c, g, g.getImageData(0, 0, c.width, c.height)];
  };
  const save = (c, type, q) =>
    new Promise(ok => c.toBlob(b => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(b); }, type, q)); // prettier-ignore
  const [, , B] = paint(await load(on)),
    [cOff, g, A] = paint(await load(off)),
    { width: w, height: h } = cOff;
  const dark = await save(cOff, 'image/webp', 0.76);
  // far from the lamp only the stars have changed, they twinkle. that is not its light
  for (let i = 0, y = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const d = Math.hypot(x - (at[0] * w) / 100, y - (at[1] * h) / 100) / Math.min(w, h),
        k = Math.min(1, Math.max(0, (0.95 - d) / 0.4));
      for (let j = 0; j < 3; j++) A.data[i + j] = Math.max(0, B.data[i + j] - A.data[i + j] - 1) * k * k * (3 - 2 * k);
    }
  g.putImageData(A, 0, 0);
  return [dark, await save(cOff, 'image/webp', 0.8)];
};

const url = b => 'data:;base64,' + b.toString('base64');

// what a shared link shows: the lit picture, with the title of the write-up in the sky
const poster = (picture, page) => {
  const words = fs.readFileSync(path.join(ROOT, page), 'utf8'),
    font = (name, file) => `@font-face { font-family: ${name}; src: url(${url(fs.readFileSync(path.join(ROOT, 'moon/fonts', file)))}) }`;
  return `<style>${font('Hand', 'shantell-sans.woff2')} ${font('B6', 'b612.woff2')}
    body { margin: 0; padding: 50px 60px; color: #fff; text-shadow: 0 2px 24px rgba(6, 8, 16, .7), 0 1px 3px rgba(6, 8, 16, .5); font: 25px B6;
      background: radial-gradient(ellipse 500px 330px at 260px 180px, rgba(5, 7, 13, .7), rgba(5, 7, 13, .45) 55%, rgba(5, 7, 13, 0)), url(${url(picture)}) }
    h1 { margin: 0 0 18px; max-width: 9.6em; font: 66px/1.07 Hand; text-wrap: balance }
    em { font-style: normal; color: #ffd27a; white-space: nowrap }</style>
    ${words.match(/<h1>.*?<\/h1>/s)[0]}Yu-Ting Pan`;
};

const [who, what] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
for (const [name, set] of Object.entries(VIEWS)) {
  if (who && who !== name) continue;
  const n = LAMPS.indexOf(set.pr);
  for (const [shape, [w, h]] of Object.entries(SIZE)) {
    if (what && what !== shape) continue;
    const t = await open({ w, h, dpr: 1, store: { went: 1, met: 1 } });
    await t.p.addStyleTag({ content: '#world > *:not(#c){display:none!important}' });
    const take = async lit => {
      const at = await t.ev(stand, [set[shape], n, w / h, lit]);
      return [await t.p.screenshot(), at];
    };
    const keep = (end, b) => {
      const file = name + (shape === 'wide' ? '' : '-' + shape) + end;
      fs.writeFileSync(path.join(OUT, file), b);
      console.log(file.padEnd(32), `${Math.round(b.length / 1000)} kB`);
    };
    const [on, at] = await take(true),
      desk = await t.b.newPage({ viewport: { width: w, height: h } });
    if (shape === 'share') {
      await desk.setContent(poster(on, set.page));
      await desk.evaluate(() => document.fonts.ready);
      keep('.jpg', await desk.screenshot({ type: 'jpeg', quality: 84 }));
    } else {
      const [off] = await take(false),
        [dark, light] = await desk.evaluate(develop, [url(off), url(on), at]);
      keep('.webp', Buffer.from(dark, 'base64'));
      keep('-lamp.webp', Buffer.from(light, 'base64'));
      console.log(`  the light is at ${at.map(q => q.toFixed(1) + '%').join(' ')}`);
    }
    await t.b.close();
  }
}
