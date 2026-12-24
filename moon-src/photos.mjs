// Takes the pictures at the top of the write-ups, on the Moon itself, next to the lamp of that fix.
//
//   node photos.mjs             all of them
//   node photos.mjs kueue tall  one write-up, one shape: wide, tall (phones) or share (what a shared link shows)
//
// Every view is taken twice, with that lamp off and on. The page gets the dark picture and, as a second one, only the light
// of the lamp. Put together they are the lit picture, so the lamp on the page can really be switched.
// "door" is the one at the end of the path, for ../404.html: first only drawn with lines, then real and open.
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
// picture is sky. what is behind it: earth, house or anything outside that you can click (rocket, dish, duck, pod3 ...), with where that one is,
// from left to right. or look = the way to look, in degrees. angle = how much you see at once: from far away and with a small angle, the things
// behind the lamp look big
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
  // the duck is the wrong object
  'kne-829': {
    pr: 829,
    page: 'kne-829.html',
    wide: { far: 8, up: 1.1, lamp: 0.84, duck: 0.62, sky: 0.71, angle: 30 },
    tall: { far: 7, up: 1.05, lamp: 0.8, duck: 0.42, sky: 0.84, angle: 34 },
    share: { far: 8, up: 1.1, lamp: 0.87, duck: 0.62, sky: 0.8, angle: 30 },
  },
  // the dish is the connection
  'kne-830': {
    pr: 830,
    page: 'kne-830.html',
    wide: { far: 9, up: 1.1, lamp: 0.83, dish: 0.6, sky: 0.77, angle: 27 },
    tall: { far: 8, up: 1.05, lamp: 0.8, dish: 0.42, sky: 0.84, angle: 32 },
    share: { far: 9, up: 1.1, lamp: 0.87, dish: 0.6, sky: 0.8, angle: 27 },
  },
  jobset: {
    pr: 1429,
    page: 'jobset-1429.html',
    wide: { far: 9, up: 1.1, lamp: 0.83, rocket: 0.6, sky: 0.77, angle: 27 },
    tall: { far: 10, up: 1.05, lamp: 0.78, rocket: 0.38, sky: 0.84, angle: 24 },
    share: { far: 9, up: 1.1, lamp: 0.87, rocket: 0.62, sky: 0.8, angle: 27 },
  },
  gobgp: {
    pr: 4010,
    page: 'gobgp-4010.html',
    wide: { far: 3.9, up: 1.05, lamp: 0.83, look: 242, sky: 0.81 },
    tall: { far: 3.9, up: 1, lamp: 0.75, look: 216, sky: 0.84 },
    share: { far: 3.6, up: 1.05, lamp: 0.86, look: 234, sky: 0.82 },
  },
  // close enough to read the sign: that is its tag
  'orb-agent': {
    pr: 919,
    page: 'orb-agent-919.html',
    wide: { far: 2.6, up: 1.05, lamp: 0.81, look: 345, sky: 0.77 },
    tall: { far: 2.7, up: 1, lamp: 0.72, look: 345, sky: 0.82 },
    share: { far: 2.5, up: 1.05, lamp: 0.84, look: 345, sky: 0.78 },
  },
  // three lamps in a row
  'kne-837': {
    pr: 837,
    page: 'kne-837.html',
    wide: { far: 9, up: 1.1, lamp: 0.78, look: 2, sky: 0.7, angle: 27 },
    tall: { far: 9, up: 1.05, lamp: 0.36, look: 341, sky: 0.84, angle: 30 },
    share: { far: 9, up: 1.1, lamp: 0.73, look: 356, sky: 0.8, angle: 27 },
  },
  kubernetes: {
    pr: 145202,
    page: 'kubernetes-145202.html',
    wide: { far: 8, up: 1.1, lamp: 0.85, look: 188, sky: 0.79, angle: 32 },
    tall: { far: 5.1, up: 1.05, lamp: 0.78, earth: 0.38, sky: 0.84, angle: 47 },
    share: { far: 8, up: 1.1, lamp: 0.88, earth: 0.68, sky: 0.8, angle: 32 },
  },
  door: {
    wide: { far: 8.8, up: 1.4, door: 0.22, look: 184, sky: 0.78, angle: 50 },
    tall: { far: 7.5, up: 1.4, door: 0.4, look: 208, sky: 0.8, angle: 52 },
  },
};

// this runs on the Moon: stand there, look there, switch the lamp, and tell where its light is in the picture, in percent
const stand = async ([v, n, wide, lit]) => {
  const a = moon,
    P = a.P,
    sc = a.sc,
    l = sc.lampAt[n],
    D = a.outside.items.door,
    H = l ? l.head : sc.cam.position.clone().set(D.x, D.y + 1.1, D.z),
    here = v.lamp ?? v.door,
    angle = v.angle ?? 56,
    T = Math.tan((angle * Math.PI) / 360),
    side = f => Math.atan((f - 0.5) * 2 * wide * T),
    turn = q => Math.atan2(Math.sin(q), Math.cos(q)),
    from = q => [H.x - v.far * Math.sin(q), H.z - v.far * Math.cos(q)];
  let way;
  if (v.look !== undefined) way = (v.look * Math.PI) / 180 - side(here);
  else if (v.earth) {
    const E = sc.S.earD.value;
    way = Math.atan2(E.x, E.z) + side(v.earth) - side(v.lamp);
  } else {
    // walk once around the lamp, and stop where the thing is in its place
    const thing = a.spots.find(q => v[q.id]),
      [tx, , tz] = thing ? (thing.pos?.() ?? thing.at) : [0, 0, -3],
      want = side(v[thing ? thing.id : 'house']);
    let best = 9;
    for (let q = -1.2; q < 5.1; q += 0.004) {
      const [x, z] = from(q),
        off = Math.abs(turn(q + side(v.lamp) - Math.atan2(tx - x, tz - z)) - want);
      if (off < best) [best, way] = [off, q];
    }
  }
  const [x, z] = from(way),
    y = sc.ter.height(x, z) + v.up,
    th = way + side(here),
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
    if (!l) D.k = -1; // it does not begin to grow as soon as you are near
  }
  if (l) l.on = lit ? 1 : 0;
  else if (lit) {
    D.k = 0;
    while (!(a.outside.lk > 0.99)) {
      look();
      await go(0.1);
    }
  }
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
    if ((what && what !== shape) || !set[shape]) continue;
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
    const desk = await t.b.newPage({ viewport: { width: w, height: h } });
    if (!set.pr) {
      // what is real does not turn into lines again, so the lines come first. and here both pictures are whole ones
      const [lines, at] = await take(false),
        [real] = await take(true),
        whole = async b => Buffer.from((await desk.evaluate(develop, [url(b), url(b), at]))[0], 'base64');
      keep('.webp', await whole(lines));
      keep('-open.webp', await whole(real));
      console.log(`  the door is at ${at.map(q => q.toFixed(1) + '%').join(' ')}`);
      await t.b.close();
      continue;
    }
    const [on, at] = await take(true);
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
