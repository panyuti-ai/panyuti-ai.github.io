// the icon: one stitch for every merged fix, the right drawing at every size, and the same files for the home page and the Moon
import { createRequire } from 'node:module';
import { drawIcon } from '../icon.mjs';
const require = createRequire(import.meta.url),
  { chromium } = require('playwright'),
  { pages } = require('./pages.js');
let bad = 0;
const say = (ok, ...what) => {
  if (!ok) bad++;
  console.log(ok ? 'ok   ' : 'WRONG', ...what);
};

// the stitches are the only path that is nothing but short straight lines. each one: across or down, where, from, to
const stitches = svg =>
  [
    ...(/ d="((?:M[\d.]+ [\d.]+[hv]-?[\d.]+)+)"/.exec(svg.split('class="b"')[1])?.[1] ?? '').matchAll(
      /M([\d.]+) ([\d.]+)([hv])(-?[\d.]+)/g,
    ),
  ].map(([, x, y, way, long]) => {
    const [start, line] = way === 'h' ? [+x, +y] : [+y, +x];
    return { side: way + line, from: Math.min(start, start + +long), to: Math.max(start, start + +long) };
  });
const wrong = [];
for (let n = 9; n <= 60; n++) {
  const all = stitches((await drawIcon(n))['icon.svg']);
  if (all.length !== n) wrong.push(`${n} fixes, ${all.length} stitches`);
  if (all.some(s => s.from < 12 || s.to > 52)) wrong.push(`${n}: a stitch beside the patch`);
  if (all.some(s => all.some(o => o !== s && o.side === s.side && o.from < s.to && s.from < o.to)))
    wrong.push(`${n}: one on top of the other`);
}
say(!wrong.length, 'one stitch for every fix, from 9 to 60', wrong.slice(0, 4).join(', '));

const s = await pages(),
  home = new URL('/', s.base).href,
  get = async url => {
    const r = await fetch(url);
    return { ok: r.ok, type: r.headers.get('content-type'), data: Buffer.from(await r.arrayBuffer()) };
  };
const facts = JSON.parse((await get(home + 'moon/facts.json')).data),
  merged = facts.fix.filter(f => f.when && !f.wait).length;
const TYPES = { 'favicon.ico': 'image/vnd.microsoft.icon', 'icon.svg': 'image/svg+xml', 'icon-180.png': 'image/png' },
  now = await drawIcon(merged);
for (const page of ['', 'moon/']) {
  const html = String((await get(home + page)).data),
    links = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)" href="([^"?]+)[^"]*"/g)].map(m => m[1]);
  say(links.join() === Object.keys(TYPES).join(), `/${page} names`, links.join(', '));
  for (const n of links) {
    const f = await get(home + page + n);
    say(f.ok && f.type === TYPES[n] && f.data.equals(Buffer.from(now[n])), `/${page}${n} has ${merged} stitches`, f.type);
  }
}

const ico = now['favicon.ico'],
  inside = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => {
    const png = ico.subarray(ico.readUInt32LE(6 + 16 * i + 12)).subarray(0, ico.readUInt32LE(6 + 16 * i + 8));
    return png.toString('latin1', 1, 4) === 'PNG' && png.readUInt32BE(16) === ico[6 + 16 * i] ? ico[6 + 16 * i] : 'broken';
  });
say(inside.join() === '16,32,48', 'favicon.ico holds', inside.join(', '));

const b = await chromium.launch(),
  p = await b.newPage();
await p.goto(home + 'icon.svg');
for (const [size, want] of Object.entries({ 16: 's', 23: 's', 24: 'm', 48: 'm', 99: 'm', 100: 'b', 180: 'b' })) {
  await p.setViewportSize({ width: +size, height: +size });
  const seen = await p.evaluate(() =>
    ['s', 'm', 'b'].filter(c => getComputedStyle(document.querySelector('.' + c)).display !== 'none').join(),
  );
  say(seen === want, `at ${size} pixels you see`, seen);
}
await b.close();
s.close();
process.exit(bad ? 1 : 0);
