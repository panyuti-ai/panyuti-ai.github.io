// The first seconds. This small program stands inside the page, so there is something to see before anything else has arrived: the view
// from the window, long before there is a window. The stars are where they really are (../window.mjs), and when the house appears, the
// sky stays as it is.
//
//   first.to(0.4)          the loading is this far. it never goes back
//   await first.there()    until the number says so, too
import { side, up, stars } from '../data/window.json';
const load = document.getElementById('load'),
  sky = load.querySelector('canvas'),
  number = load.querySelector('b'),
  bar = load.querySelector('progress'),
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  g = sky.getContext('2d'),
  bytes = Uint8Array.from(atob(stars), c => c.charCodeAt(0)),
  // the brightest three hundred are there from the beginning. the others are hung up on the way, most of them while the page says so
  star = Array.from({ length: bytes.length / 4 }, (_, i) => {
    const [a, b, c, d] = bytes.subarray(i * 4),
      x = (Math.sin(i * 12.9898) * 43758.5453) % 1,
      late = Math.abs(x);
    return {
      x: (((a << 4) | (b >> 4)) / 4095) * 2 * side - side,
      y: ((((b & 15) << 8) | c) / 4095) * up,
      bright: 10 ** (-0.4 * ((d >> 3) / 4 - 1.6)),
      red: (d & 7) / 5 - 0.6,
      when: i < 300 ? 0 : late < 0.3 ? late * 2 : 0.5 + late * 0.45,
    };
  });
let goal = 0,
  now = 0,
  hung = -1,
  open = false,
  last = 0,
  raf = 0;
// the stars from one moment to another. dot: how many dots of the screen one step in the style sheet has
function hang(from, to) {
  const { width: W, height: H } = sky,
    dot = W / sky.clientWidth,
    one = parseFloat(getComputedStyle(sky.parentNode).fontSize) * dot;
  for (const s of star) {
    if (s.when <= from || s.when > to) continue;
    const x = W / 2 + s.x * one,
      y = H / 2 - s.y * one,
      size = Math.min(9.5, Math.max(1.7, 1.5 + 3.4 * s.bright ** 0.34)),
      r = Math.max(0, s.red),
      b = Math.max(0, -s.red);
    if (x < -9 || x > W + 9 || y < -9) continue;
    g.fillStyle = `rgb(${255 - 260 * b} ${255 - 130 * r - 110 * b} ${255 - 290 * r})`;
    const spot = (radius, k) => {
      g.globalAlpha = Math.min(1, k);
      g.beginPath();
      g.arc(x, y, radius * dot, 0, 7);
      g.fill();
    };
    spot(0.6 + size * 0.15, s.bright ** 0.46 * 4.6 + 0.12);
    if (size > 3) for (const k of [1, 2, 3]) spot(size * 0.17 * (k + 1), 0.12 / k);
  }
}
// a little grain, as on a photograph. without it you would see steps in the dark parts of the sky
function grain() {
  const c = document.createElement('canvas'),
    n = (c.width = c.height = 160),
    q = c.getContext('2d'),
    d = q.createImageData(n, n);
  for (let i = 0; i < d.data.length; i += 4) d.data.set([190, 205, 255, Math.random() * 6], i);
  q.putImageData(d, 0, 0);
  g.globalAlpha = 1;
  g.fillStyle = g.createPattern(c, 'repeat');
  g.fillRect(0, 0, sky.width, sky.height);
}
function size() {
  const dot = Math.min(2, devicePixelRatio || 1),
    W = Math.round(load.clientWidth * dot),
    H = Math.round(load.clientHeight * dot);
  // when nobody can see it any more, it is 0 dots wide and takes no memory
  sky.width = W;
  sky.height = H;
  open = W > 0 && H > 0;
  if (!open) return;
  grain();
  hung = -1;
  show();
}
function show() {
  const n = Math.floor(now * 100 + 1e-6);
  if (number.textContent !== '' + n) {
    number.textContent = n;
    bar.value = n;
  }
  if (open && now > hung) {
    hang(hung, now);
    hung = now;
  }
}
// the number runs after the truth and never past it
function run(t) {
  const d = Math.min(100, Math.max(0, t - last));
  last = t;
  now = Math.min(goal, now + Math.max((goal - now) * (1 - Math.exp(-d / 160)), d / 9000));
  show();
  raf = now < goal && requestAnimationFrame(run);
}
function to(k) {
  if (!(k > goal)) return;
  goal = Math.min(1, k);
  load.style.setProperty('--k', goal);
  if (calm) {
    now = goal;
    show();
  } else if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(run);
  }
}
// the number has arrived, too, and with it the Earth. a page that nobody looks at gets no pictures, so there is a limit
const there = () =>
  new Promise(ok => {
    const until = performance.now() + 1500,
      look = () => (now >= goal || document.hidden || performance.now() > until ? ok() : setTimeout(look, 30));
    look();
  });
size();
new ResizeObserver(size).observe(load);
window.first = { to, there };
