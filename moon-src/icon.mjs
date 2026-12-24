// Draws the icon. A small fix is called a patch, so this is a patch that is being sewn on: every merged fix is one stitch.
// The right side always stays open and the needle is still in it, because there will be a next one.
//
// icon.svg has three drawings inside, and the size it is shown at decides which one you see. tiny: 16 pixels, a tab in Firefox.
// small: a tab in Chrome, which always draws 32 pixels and shrinks them, and bookmarks. big: every stitch and the needle.
// Phones get the big one as icon-180.png, and favicon.ico is for browsers that cannot show an .svg in a tab.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Resvg, initWasm } from '@resvg/resvg-wasm';

const NAVY = '#16316f',
  CLOTH = '#ffc845',
  THREAD = '#fff8e4',
  NEEDLE = 'translate(38.6 41.7) rotate(-19)';
const f = v => +v.toFixed(2);

// n stitches on three sides of a square that goes from a to b: along the bottom, up the left side, along the top.
// end is where the last one stops
function sew(n, a, b, wide) {
  const side = Math.ceil(n / 3),
    p = (b - a) / side,
    w = Math.min(wide, p * 0.3),
    h = (p * 0.78 - w) / 2,
    mid = i => a + p * (i + 0.5);
  const one = i => {
    const k = i % side;
    if (i < side) return `M${f(mid(side - 1 - k) + h)} ${b}h${f(-2 * h)}`;
    if (i < 2 * side) return `M${a} ${f(mid(side - 1 - k) + h)}v${f(-2 * h)}`;
    return `M${f(mid(k) - h)} ${a}h${f(2 * h)}`;
  };
  const d = Array.from({ length: n }, (_, i) => one(i)).join('');
  return {
    svg: `<path d="${d}" fill="none" stroke="${THREAD}" stroke-width="${f(w)}" stroke-linecap="round"/>`,
    end: f(mid((n - 1) % side) + h),
  };
}

const letter = (d, w) => `<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const jeans = (rx, fill) => `<rect width="64" height="64"${rx ? ` rx="${rx}"` : ''} fill="${fill}"/>`;
const defs =
  '<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#2750a8"/><stop offset="1" stop-color="#16316f"/></linearGradient>' +
  '<pattern id="t" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">' +
  '<path d="M0 1.5h3" stroke="#4472d2" stroke-width=".8" opacity=".5"/></pattern></defs>';

const tiny = () =>
  `${jeans(14, 'url(#g)')}<g transform="rotate(-8 32 32)"><rect x="9.5" y="9.5" width="45" height="45" rx="7" fill="${CLOTH}"/>` +
  `${letter('M20.5 20L32 33L43.5 20M32 33V46', 7.5)}</g>`;

const small = () =>
  `${jeans(14, 'url(#g)')}<g transform="rotate(-8 32 32)"><rect x="8" y="8" width="48" height="48" rx="6.5" fill="${CLOTH}"/>` +
  `${sew(9, 11.8, 52.2, 2.2).svg}${letter('M20.8 20.6L32 33L43.2 20.6M32 33V45.4', 7.2)}</g>`;

function big(n, rx) {
  const { svg, end } = sew(n, 15.8, 47.6, 1.7);
  // from the last stitch the thread lies loosely along the edge, and hangs down to the needle
  const loose = end < 45 ? `Q${f((end + 45.6) / 2)} 17.4 45.6 15.8` : '';
  return [
    jeans(rx, 'url(#g)'),
    jeans(rx, 'url(#t)'),
    '<g transform="translate(31.2 32.2) rotate(-8) scale(1.06) translate(-32 -32)">',
    '<rect x="13.2" y="14" width="40" height="40" rx="5.5" fill="#0c1f4d" opacity=".45"/>',
    // the point of the needle, which comes out from under the patch
    `<g transform="${NEEDLE}"><path d="M11-.8L18.6-.62Q21-.42 22.8 0Q21 .42 18.6 .62L11 .8z" fill="#eef3fc"/>`,
    '<path d="M11 .1L22.8 0Q21 .42 18.6 .62L11 .8z" fill="#9db0d6"/></g>',
    '<rect x="12" y="12" width="40" height="40" rx="5.5" fill="#e9a92c"/>',
    `<rect x="12" y="12" width="40" height="38.8" rx="5.5" fill="${CLOTH}"/>`,
    svg,
    letter('M22.5 22L32 32.8L41.5 22M32 32.8V42.5', 5.4),
    '<path d="M22.3 21.8L29.7 30.2M41.7 21.8L34.3 30.2M32 36.6V43" fill="none" stroke="#4469c6" stroke-width="3.8" stroke-dasharray=".45 .95" opacity=".7"/>',
    `<path d="M${end} 15.8${loose}C50.5 15.6 50 20.5 48 24.5C45.6 29.5 48.5 33.5 44.5 37.2C42.8 38.8 41 39.5 39.8 41.2" fill="none" stroke="${THREAD}" stroke-width="1.15" stroke-linecap="round"/>`,
    // the other end of the needle, up to the place where it goes into the patch
    `<g transform="${NEEDLE}">`,
    '<path d="M0 0C0-1 1.1-1.2 2.4-1.15L9.2-.9V.9L2.4 1.15C1.1 1.2 0 1 0 0z" fill="#eef3fc"/>',
    '<path d="M.5 .55C.9 1 1.6 1.15 2.4 1.15L9.2 .9V.25z" fill="#9db0d6"/>',
    '<rect x="1.2" y="-.42" width="3.2" height=".84" rx=".42" fill="#8a6414"/>',
    '<path d="M9.2-1.4q.8 1.4 0 2.8" fill="none" stroke="#b07a12" stroke-width=".8" stroke-linecap="round"/>',
    '</g></g>',
  ].join('');
}

const wrap = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${body}</svg>\n`;
const STYLE =
  '<style>.m,.b{display:none}@media (min-width:24px){.s{display:none}.m{display:inline}}' +
  '@media (min-width:100px){.m{display:none}.b{display:inline}}</style>';

// an .ico file: how many pictures there are, where each one starts, and then the pictures
function ico(pictures) {
  const head = Buffer.alloc(6 + 16 * pictures.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pictures.length, 4);
  let start = head.length;
  pictures.forEach(([size, png], i) => {
    const e = 6 + 16 * i;
    head[e] = head[e + 1] = size;
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(png.length, e + 8);
    head.writeUInt32LE(start, e + 12);
    start += png.length;
  });
  return Buffer.concat([head, ...pictures.map(([, png]) => png)]);
}

let ready;
export async function drawIcon(merged) {
  await (ready ??= initWasm(fs.readFileSync(fileURLToPath(import.meta.resolve('@resvg/resvg-wasm/index_bg.wasm')))));
  const png = (size, body) => Buffer.from(new Resvg(wrap(defs + body), { fitTo: { mode: 'width', value: size } }).render().asPng());
  return {
    'icon.svg': wrap(`${STYLE}${defs}<g class="s">${tiny()}</g><g class="m">${small()}</g><g class="b">${big(merged, 14)}</g>`),
    // phones cut the corners themselves
    'icon-180.png': png(180, big(merged, 0)),
    'favicon.ico': ico([
      [16, png(16, tiny())],
      [32, png(32, small())],
      [48, png(48, small())],
    ]),
  };
}
