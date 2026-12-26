// The heavy things: light that was worked out before, and pictures of the sky and the Earth.
// On the web they are files in moon/, and each import here is { url, size }. In the single file they are inside it.
import milky from '../data/milky.webp';
import day from '../data/earth-day.webp';
import night from '../data/earth-night-clouds.webp';
import water from '../data/earth-water.webp';
import stars from '../data/stars.bin';
import frame from '../data/frame.json';
import house from '../data/house.light';
import yard from '../data/yard.light';
import lamp from '../data/lamp.light';
import field from '../data/field.light';
import helm from '../data/helm.light';
import pod from '../data/pod.light';
import pad from '../data/pad.light';
import air from '../data/air.light';
import mocha from '../data/mocha.pet';
import dog from '../data/dog.pet';
import suit from '../data/suit.pet';
import shapes from '../data/things.pet';
import colour from '../data/things.webp';
import high from '../data/things-high.webp';
import leaf from '../data/leaves.webp';
import mac from '../data/mac.pet';
import macTop from '../data/mac-top.webp';
import wall from '../data/wall.webp';
import signs from '../data/signs.webp';
import bigDay from '../data/earth-day-big.webp';
import bigNight from '../data/earth-night-clouds-big.webp';
import { loadImage } from './sky.js';
import { fill, paint } from './things.js';
import { paintTop } from './mac.js';
const wait = ms => new Promise(r => setTimeout(r, ms));
// one file, counted while it arrives. a bad connection gets two more tries
async function grab(f, got) {
  if (!f.url) return new Blob([f]);
  for (let go = 1; ; go++) {
    let n = 0;
    try {
      const r = await fetch(f.url);
      if (!r.ok) throw new Error(`${f.url}: ${r.status}`);
      const read = r.body?.getReader(),
        parts = [];
      if (!read) return await r.blob();
      for (let p; !(p = await read.read()).done; got(p.value.length)) {
        parts.push(p.value);
        n += p.value.length;
      }
      return new Blob(parts);
    } catch (e) {
      got(-n);
      if (go > 2) throw e;
      await wait(800 * go);
    }
  }
}
const open = async (f, got) =>
  new Uint8Array(await new Response((await grab(f, got)).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const plain = async (f, got) => (f.url ? new Uint8Array(await (await grab(f, got)).arrayBuffer()) : f);
const image = async (f, got) => {
  if (!f.url) return loadImage(f);
  const u = URL.createObjectURL(new Blob([await grab(f, got)], { type: 'image/webp' }));
  try {
    return await loadImage(u);
  } finally {
    setTimeout(() => URL.revokeObjectURL(u), 9000);
  }
};
// the animals and your suit. when one of their files does not arrive, the Moon is there without them. some graphics cards do without
// them, too (again.js)
const maybe = (f, got) =>
  open(f, got).catch(e => {
    console.warn('This did not arrive, so the Moon does without it:', e?.message || e);
    return null;
  });
const gather = async (step, alone, ready) => {
  const list = [
      [milky, image],
      [day, image],
      [night, image],
      [water, image],
      [stars, plain],
      // the house can be built as soon as these shapes are here
      [shapes, (f, got) => Promise.all([open(f, got), (macs = open(mac, got))]).then(([a, b]) => (fill(a), fill(b, true))).then(ready)],
      [colour, image],
      [high, image],
      [leaf, image],
      [mac, () => macs],
      [macTop, image],
      [wall, image],
      [signs, image],
      ...[house, yard, lamp, field, helm, pod, pad].map(f => [f, open]),
      ...(alone ? [] : [suit, air, mocha, dog]).map(f => [f, maybe]),
    ],
    all = list.reduce((s, [f]) => s + (f.size || 0), 0) || 1;
  let n = 0,
    macs;
  const [a, b, c, d, s, , tc, th, tl, , top, wallpaper, icons, h, y, l, f, w, p, q, you, light, ...pets] = await Promise.all(
    list.map(([f, how]) => how(f, k => step(Math.min(1, (n += k) / all)))),
  );
  step(1);
  paint({ colour: tc, high: th, leaf: tl });
  paintTop(top);
  return {
    milky: a,
    day: b,
    night: c,
    water: d,
    starBytes: s,
    frame,
    lights: { house: h, yard: y, lamp: l, field: f, helm: w, pod: p, pad: q },
    suit: you,
    air: light,
    desk: { wall: wallpaper, signs: icons },
    pets: !alone && !!light && pets.every(Boolean) && { mocha: pets[0], dog: pets[1] },
  };
};
export const assets = (step = () => {}, alone) => {
  let ready;
  const shapes = new Promise(r => (ready = r)),
    all = gather(step, alone, ready).catch(e => {
      throw Object.assign(new Error('a file did not arrive', { cause: e }), { net: true });
    });
  // what has to be there before the house is built. when a file is missing, this says so too
  all.shapes = Promise.race([shapes, all]);
  return all;
};
// sharper pictures of the Earth for the telescope: inside the page, or as files next to it. only fetched when somebody looks
export const bigEarth = () =>
  location.protocol === 'file:' && !document.getElementById('earth-day-big')
    ? Promise.reject(new Error('a page from a folder may not use other files'))
    : Promise.all(
        [
          ['earth-day-big', bigDay],
          ['earth-night-clouds-big', bigNight],
        ].map(([n, f]) => {
          const e = document.getElementById(n);
          return loadImage(e ? 'data:image/webp;base64,' + e.textContent.trim() : f.url);
        }),
      );
