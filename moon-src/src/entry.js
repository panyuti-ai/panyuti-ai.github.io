// Starts everything: decides between the Moon and the plain page, loads, and keeps the pictures coming.
import { App } from './main.js';
import { $, $$, el, store } from './ui.js';
import { opening, home } from './opening.js';
import { bigEarth } from './assets.js';
import { Pace } from './pace.js';
import { LOADING } from './data.js';
import { plain as text } from './panels.js';
const root = document.documentElement,
  PLAIN = ['plain', 'open-source', 'work', 'contact', 'fixes'],
  at = () => decodeURIComponent(location.hash.slice(1)),
  wantsPlain = () => {
    const h = at();
    return h && (PLAIN.includes(h) || !!document.getElementById(h)?.closest('#plain'));
  };
const hash = h => {
  try {
    history.replaceState(null, '', h);
  } catch {
    /* not allowed inside some frames */
  }
};
// the text version on this page is as old as the last build. when facts.json is newer, the text is written again
if (globalThis.FACTS) {
  const old = $('#plain'),
    now = el(text()),
    s = e => e.innerHTML.replace(/ open=""/g, '');
  if (s(old) !== s(now)) {
    const open = $$('details[open]', old).map(d => d.id);
    old.replaceWith(now);
    for (const i of open) document.getElementById(i)?.setAttribute('open', '');
  }
}
const app = (window.moon = new App({ dpr: 1.5, gl: {}, plain, big: bigEarth, dust: 2400 }));
let state = 'none',
  stop = false,
  raf = 0,
  last = 0;
// ---- the plain page is always there, below. it also helps when 3D does not work
function plain(on, why, first) {
  root.classList.toggle('moon', !on);
  if (on) {
    stop = true;
    cancelAnimationFrame(raf);
    app.snd.pause?.(true);
    if (app.ui?.isOpen) app.ui.close();
    const h = at();
    if (!wantsPlain()) hash('#plain');
    const n = $('#nogl');
    n.hidden = !why;
    if (why) n.textContent = why;
    const t = h && h !== 'plain' && document.getElementById(h);
    if (t?.tagName === 'DETAILS') t.open = true;
    if (first && scrollY > 0) return;
    if (t) t.scrollIntoView();
    else scrollTo(0, 0);
  } else {
    hash(location.pathname + location.search);
    app.snd.pause?.(false);
    if (state === 'none') load();
    else if (state === 'ready') run();
  }
}
const step = k => {
    $('#load').style.setProperty('--k', k);
    line(LOADING.findLast(l => k >= l[0])?.[1]);
  },
  line = t => {
    const p = $('#loadp');
    if (p && t && p.textContent !== t) p.textContent = t;
  };
// can this browser draw 3D at all? asked first, so that nobody waits for nothing
const can = () => {
  try {
    const g = document.createElement('canvas').getContext('webgl2');
    g?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!g;
  } catch {
    return false;
  }
};
// did a picture really arrive? some graphics cards say yes to everything and then draw nothing
const drawn = () => {
  const g = app.sc.r.getContext(),
    b = new Uint8Array(4),
    W = g.drawingBufferWidth,
    H = g.drawingBufferHeight;
  let n = 0;
  for (let i = 0; i < 24; i++) {
    g.readPixels(((W * (((i * 7) % 24) + 0.5)) / 24) | 0, ((H * (i + 0.5)) / 24) | 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b);
    if (b[0] + b[1] + b[2] > 12) n++;
  }
  return n > 3 && !app.sc.refused;
};
async function load() {
  state = 'loading';
  const L = $('#load');
  L.classList.remove('gone');
  step(0);
  try {
    if (!can()) throw new Error('no 3D here');
    const fonts = Promise.all(
      ['24px Hand', '16px B6', 'bold 16px B6', '16px BM', '24px Kai'].map((f, i) =>
        document.fonts.load(f, i === 4 ? '天' : 'A').catch(() => 0),
      ),
    );
    const long = setTimeout(() => line('Almost there. Your graphics card is still thinking…'), 14000);
    try {
      await app.build(step, fonts);
    } finally {
      clearTimeout(long);
    }
  } catch (e) {
    console.warn('The Moon could not be drawn:', e?.stack || e);
    state = 'broken';
    $('#back').hidden = true;
    if (root.classList.contains('moon'))
      plain(true, (e?.net ? 'The Moon did not load' : 'Your browser could not draw the Moon') + ', so here is everything as plain text.');
    return;
  }
  state = 'ready';
  new ResizeObserver(size).observe($('#world'));
  app.cv.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    state = 'broken';
    $('#back').hidden = true;
    plain(true, 'The graphics card took a break. Reload the page to go back to the Moon.');
  });
  if (!root.classList.contains('moon')) {
    stop = true;
    home(app);
    return;
  }
  const quick = app.P.calm || store.get('been', 0) || at() === 'home';
  if (quick) home(app);
  app.step(1 / 60);
  app.draw();
  app.draw();
  const fine = drawn();
  L.classList.add('gone');
  setTimeout(() => L.remove(), 1400);
  if (!fine) {
    store.set('been', 1);
    plain(true, 'Your graphics card had trouble with the Moon, so here is everything as plain text. You can still try to walk there.');
    if (!quick) home(app);
    return;
  }
  run();
  if (!quick) {
    await opening(app);
  }
  store.set('been', 1);
}
let sizeT;
function size() {
  clearTimeout(sizeT);
  sizeT = setTimeout(() => {
    if (state !== 'ready') return;
    app.size();
    if (!stop) app.draw();
  }, 60);
}
// ---- pictures. when they take too long, they get a little coarser (pace.js). a slow computer sees fewer pictures, not slow motion
const pace = new Pace(store.get('pace', {}));
app.res = pace.res;
function paced(ms) {
  if (app.fixed || document.hidden || !pace.add(ms)) return;
  store.set('pace', { res: pace.res, limit: pace.limit });
  if (app.res !== pace.res) {
    app.res = pace.res;
    app.size();
  }
  app.sc.quality(pace.level);
  if (pace.tired && !store.get('tired', 0)) {
    store.set('tired', 1);
    if (app.intro) app.cine.skip();
    const tell = () => (app.intro ? setTimeout(tell, 400) : app.ui.say('Slow here? "Plain version" at the top has everything too.', 9));
    tell();
  }
}
function run() {
  stop = false;
  last = 0;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(tick);
}
let hand = 0,
  odd = false;
for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove'])
  addEventListener(
    e,
    () => {
      hand = performance.now();
    },
    { passive: true },
  );
// nobody touches anything for a while: every second picture is enough, the computer stays cool
const still = t =>
  t - hand > 45000 &&
  !app.cine.busy &&
  app.m !== 'drive' &&
  app.m !== 'golf' &&
  app.m !== 'helm' &&
  !Object.values(app.P.keys).some(Boolean);
function tick(t) {
  if (stop) return;
  raf = requestAnimationFrame(tick);
  if (app.hold) {
    last = 0;
    return;
  }
  const rest = still(t);
  if (rest && (odd = !odd)) return;
  const ms = last ? t - last : 16;
  last = t;
  let d = Math.min(0.25, ms / 1000);
  do app.step(Math.min(0.05, d));
  while ((d -= 0.05) > 0.002);
  app.draw();
  if (!rest) paced(ms);
}
document.addEventListener('visibilitychange', () => {
  last = 0;
  app.snd.pause?.(document.hidden);
});
$('#back').onclick = () => plain(false);
$$('.skip').forEach(e => {
  e.onclick = v => {
    v.preventDefault();
    plain(true);
    $('#plain').focus();
  };
});
addEventListener('hashchange', () => {
  if (wantsPlain()) {
    if (root.classList.contains('moon')) plain(true);
    else {
      const t = document.getElementById(at());
      if (t?.tagName === 'DETAILS') t.open = true;
    }
  }
});
app.arrive = async () => {
  if (app.cine.busy) return;
  app.shut();
  app.outside.quit();
  await opening(app);
};
if (wantsPlain() || !root.classList.contains('moon')) {
  root.classList.remove('moon');
  plain(true, '', true);
} else load();
