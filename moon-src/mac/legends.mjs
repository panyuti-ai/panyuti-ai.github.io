// Draws what is written on the keys of the laptop: white on black, 16 dots for every millimetre. mac.py puts it on the keys.
//
//   node mac/legends.mjs       writes out/mac/legends.png        needs Playwright and fonts/inter.woff2
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(import.meta.dirname, '..'),
  { unit: U, gap: G, rows } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'keys.json'))),
  font = fs.readFileSync(path.join(ROOT, 'fonts/inter.woff2')).toString('base64');
// small drawings, 24 steps wide
const rays = (r, a, b) => Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]).map(([x, y]) => `M${12 + x * a} ${12 + y * a}L${12 + x * b} ${12 + y * b}`).join(''),
  horn = 'M4 9.500h3.500L12 5.500v13l-4.500-4H4z',
  ART = {
    dim: `<circle cx="12" cy="12" r="3"/><path d="${rays(3, 6, 6.300)}" stroke-width="2"/>`,
    bright: `<circle cx="12" cy="12" r="3.700"/><path d="${rays(3, 6.600, 9.300)}"/>`,
    all: '<rect x="3" y="6" width="8" height="5.500" rx="1"/><rect x="3" y="13.500" width="5" height="4.500" rx="1"/><rect x="13" y="6" width="8" height="8" rx="1"/><rect x="10" y="16" width="11" height="2.500" rx="1"/>',
    find: '<circle cx="10.500" cy="10.500" r="5.500"/><path d="m14.700 14.700 5 5"/>',
    mic: '<rect x="9.300" y="3.500" width="5.400" height="10.500" rx="2.700"/><path d="M6 11.500c0 7.600 12 7.600 12 0M12 17.500V21M9 21h6"/>',
    moon: '<path d="M19.500 14.500A8.200 8.200 0 1 1 10 4.500a6.600 6.600 0 0 0 9.500 10z"/>',
    back: '<path d="M12 7v10l-8-5zM20.500 7v10l-8-5z" class="full"/>',
    play: '<path d="M4 7v10l8-5zM15 7v10M19 7v10" class="full"/>',
    next: '<path d="M3.500 7v10l8-5zM12 7v10l8-5z" class="full"/>',
    mute: `<path d="${horn}" class="full"/>`,
    low: `<path d="${horn}" class="full"/><path d="M15 9.300c1.500 1.500 1.500 3.900 0 5.400"/>`,
    loud: `<path d="${horn}" class="full"/><path d="M15 9.300c1.500 1.500 1.500 3.900 0 5.400M17.300 7c2.800 2.800 2.800 7.200 0 10M19.700 4.800c4 4 4 10.400 0 14.400"/>`,
    globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c-5 4.500-5 12.500 0 17M12 3.500c5 4.500 5 12.500 0 17"/>',
    ctrl: '<path d="m6 13 6-6 6 6"/>',
    opt: '<path d="M3 6h5.500l7 12H21M14 6h7"/>',
    cmd: '<path d="M9 9h6v6H9zM9 9H6.500A2.500 2.500 0 1 1 9 6.500zM15 9V6.500A2.500 2.500 0 1 1 17.500 9zM15 15h2.500a2.500 2.500 0 1 1-2.500 2.500zM9 15v2.500A2.500 2.500 0 1 1 6.500 15z"/>',
  },
  art = (k, mm, css) => `<svg viewBox="0 0 24 24" style="width:${mm}px;height:${mm}px;${css}">${ART[k]}</svg>`,
  word = (t, css) => `<b style="font-size:2.550px;${css}">${t}</b>`;
let out = '';
const key = (x, y, w, h, html) => (out += `<i style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${html}</i>`),
  edge = { l: 'left:2px;bottom:1.700px', r: 'right:2px;bottom:1.700px' };
rows.forEach((row, r) => {
  let x = 0;
  for (const [id, wide, t = '', at, sign] of row) {
    const X = x * U + G / 2,
      Y = r * U + G / 2,
      W = wide * U - G,
      H = U - G;
    x += wide;
    if (id === 'arrows') {
      const h = H / 2 - 0.3;
      for (const [c, low, d] of [[0, 1, 'M15 7v10l-7-5z'], [1, 0, 'M7 15h10l-5-7z'], [1, 1, 'M7 9h10l-5 7z'], [2, 1, 'M9 7v10l7-5z']])
        key(X + c * U, Y + low * (h + 0.6), U - G, h, `<svg viewBox="0 0 24 24" style="width:5px;height:5px;left:${(U - G) / 2 - 2.5}px;top:${h / 2 - 2.5}px"><path d="${d}" class="full"/></svg>`);
      continue;
    }
    let s = '';
    if (r === 0 && /^f\d/.test(id)) s = art(t, 5.2, `left:${W / 2 - 2.6}px;top:3.600px`) + `<b style="font-size:2.200px;left:0;right:0;bottom:2.500px;text-align:center">${id.toUpperCase()}</b>`;
    else if (id === 'id') s = '';
    else if (at === 'fn') s = word('fn', 'right:2px;top:1.800px') + art('globe', 4, 'left:1.800px;bottom:1.700px');
    else if (at === 'L') s = art(sign, 4, 'right:1.800px;top:1.800px') + word(t, 'left:0;right:0;bottom:1.700px;text-align:center');
    else if (at === 'R') s = art(sign, 4, 'left:1.800px;top:1.800px') + word(t, 'left:0;right:0;bottom:1.700px;text-align:center');
    else if (at) s = word(t, edge[at]) + (id === 'caps' ? '<u style="left:1.700px;top:1.700px;width:.9px;height:.9px;background:#555;border-radius:9px"></u>' : '');
    else if (t) s = `<b style="font-size:4.600px;left:0;right:0;top:2.700px;text-align:center">${t.replace('<', '&lt;').replace('&', id === '7' ? '&amp;' : '&')}</b><b style="font-size:4.600px;left:0;right:0;bottom:2.700px;text-align:center">${id}</b>`;
    else if (id.length === 1) s = `<b style="font-size:5.700px;left:0;right:0;top:${H / 2 - 2.85}px;text-align:center">${id}</b>`;
    key(X, Y, W, H, s);
  }
});
const W = 14.5 * U,
  H = 6 * U,
  b = await chromium.launch(),
  p = await b.newPage({ viewport: { width: Math.ceil(W), height: Math.ceil(H) }, deviceScaleFactor: 16 });
await p.setContent(`<style>@font-face{font-family:I;src:url(data:font/woff2;base64,${font});font-weight:100 900}
body{margin:0;background:#000;color:#fff;font:460 5px/1 I;overflow:hidden}i,b,svg,u{position:absolute;font-style:normal;white-space:nowrap}b{font-weight:460}
svg{fill:none;stroke:#fff;stroke-width:1.500;stroke-linecap:round;stroke-linejoin:round}.full{fill:#fff}</style>${out}`);
await p.evaluate(() => document.fonts.load('460 5px I'));
fs.mkdirSync(path.join(ROOT, 'out/mac'), { recursive: true });
await p.screenshot({ path: path.join(ROOT, 'out/mac/legends.png'), clip: { x: 0, y: 0, width: W, height: H } });
await b.close();
