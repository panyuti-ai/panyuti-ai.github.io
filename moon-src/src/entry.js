// Starts everything: decides between the Moon and the plain page, loads, and keeps the pictures coming.
import { App } from './main.js';
import { $, $$, el, store } from './ui.js';
import { opening, home } from './opening.js';
import { bigEarth } from './assets.js';
import { Pace } from './pace.js';
import { LOADING } from './data.js';
import { alone, rest, retry } from './again.js';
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
// whoever asks for the text while the Moon is still on its way gets it, and nothing works in the background. the way back goes on here
let back = null;
const wanted = async () => {
  if (!root.classList.contains('moon')) await new Promise(ok => (back = ok));
  back = null;
};
const app = (window.moon = new App({ dpr: 1.5, gl: {}, plain, wanted, big: bigEarth, dust: 2400, alone: alone() }));
let state = 'none',
  stop = false,
  raf = 0,
  last = 0,
  since = 0,
  fell = false,
  why = '';
// the last mistake stands behind the sentence on the plain page (point at it). so a picture of somebody's screen can tell what it was
addEventListener('error', e => (why = `${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno}:${e.colno})`));
// ---- the plain page is always there, below. it also helps when 3D does not work
function plain(on, note, first) {
  root.classList.toggle('moon', !on);
  if (on) {
    stop = true;
    cancelAnimationFrame(raf);
    app.snd.pause?.(true);
    app.mouse?.give();
    if (app.ui?.isOpen) app.ui.close();
    const h = at();
    if (!wantsPlain() && state !== 'lost') hash('#plain');
    const n = $('#nogl');
    n.hidden = !note;
    if (note) {
      n.textContent = note;
      n.title = why;
    }
    const t = h && h !== 'plain' && document.getElementById(h);
    if (t?.tagName === 'DETAILS') t.open = true;
    if (first && scrollY > 0) return;
    if (t) t.scrollIntoView();
    else scrollTo(0, 0);
  } else {
    hash(location.pathname + location.search);
    app.snd.pause?.(false);
    back?.();
    if (state === 'none') load();
    // a Moon that could not be drawn any more is not well again just because somebody waits. inside another page it is worth a try
    else if (state === 'lost' || (fell && self === top)) location.reload();
    else if (state === 'ready') run();
  }
}
let said;
const step = k => {
    window.first?.to(k);
    line(LOADING.filter(l => k >= l[0]).pop()?.[1]);
  },
  line = t => {
    const p = $('#loadp');
    // not compared with what is there: the browser may have translated it
    if (p && t && said !== t) p.textContent = said = t;
  };
// can this browser draw 3D at all? asked first, so that nobody waits for nothing. and asked with the canvas that is used later: Chrome
// counts everything that is lost with the graphics card, and a second canvas would make two accidents out of one (again.js)
let no = '';
app.cv.addEventListener('webglcontextcreationerror', e => (no = e.statusMessage || ''));
const can = () => {
  try {
    return !!app.cv.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
  } catch {
    return false;
  }
};
const BREAK = 'The graphics card took a break. Reload the page to go back to the Moon.';
// is the graphics card still there? when it is not, the browser says so in a moment, and the lines above take care of it
const gone = () => state === 'lost' || app.sc.r.getContext().isContextLost();
// ---- the graphics card gave up (again.js). whoever reads something may read on, and a tab that nobody looks at can wait
app.cv.addEventListener('webglcontextlost', e => {
  // three.js is about to ask the browser for the picture back, on this page. then everything that is still on its way would go to the
  // card once more, and that would be the second accident before the new page is there. so the question is not passed on
  e.preventDefault = () => {};
  state = 'lost';
  stop = true;
  cancelAnimationFrame(raf);
  if (!root.classList.contains('moon')) return;
  const young = !since || performance.now() - since < 20000;
  if (!app.o.alone && (young || app.m === 'pet')) rest();
  if (retry()) {
    const go = () => (document.hidden || app.ui?.isOpen ? setTimeout(go, 400) : root.classList.contains('moon') && location.reload());
    return go();
  }
  $('#back').hidden = true;
  plain(true, BREAK);
});
async function load() {
  state = 'loading';
  const L = $('#load');
  L.classList.remove('gone');
  step(0);
  let quick, fine;
  try {
    if (!can()) throw new Error('no 3D here');
    const fonts = Promise.all(
      ['24px Hand', '16px B6', 'bold 16px B6', '16px BM', '24px Kai', '16px Mac', '16px Jet'].map((f, i) =>
        document.fonts.load(f, i === 4 ? '天' : 'A').catch(() => 0),
      ),
    );
    const long = setTimeout(() => line('Almost there. Your graphics card is still thinking…'), 14000);
    try {
      await app.build(step, fonts);
    } finally {
      clearTimeout(long);
    }
    await wanted();
    if (gone()) return;
    // no film for a computer that is known to be slow: it would go on for minutes
    quick = app.P.calm || store.get('been', 0) || store.get('tired', 0) || at() === 'home';
    if (quick) home(app);
    app.step(1 / 60);
    fine = await app.first();
  } catch (e) {
    console.warn('The Moon could not be drawn:', e?.stack || e);
    why = String(e?.message || e);
    if (state === 'lost') return;
    // blocked: not for ever. it ends when somebody reloads the page
    const later = /block/i.test(no);
    state = later ? 'lost' : 'broken';
    $('#back').hidden = true;
    if (root.classList.contains('moon'))
      plain(
        true,
        later ? BREAK : (e?.net ? 'The Moon did not load' : 'Your browser could not draw the Moon') + ', so here is everything as plain text.',
      );
    return;
  }
  await wanted();
  if (gone()) return;
  step(1);
  await window.first?.there();
  await wanted();
  if (gone()) return;
  paced(() => pace.begin(app.sc.took));
  // the phone may have been turned in the meantime
  if (!app.fits) app.size();
  // from now on the picture follows the window, and the labels make room for the words in it
  state = 'ready';
  app.ui.kt = 0;
  new ResizeObserver(size).observe($('#world'));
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
    if (app.fits) return;
    app.size();
    if (!stop) app.draw();
  }, 60);
}
// ---- pictures. when they take too long, they get a little coarser (pace.js). a slow computer sees fewer pictures, not slow motion
const pace = new Pace(store.get('pace', {}));
app.res = pace.res;
function paced(change) {
  if (app.fixed || document.hidden || !change()) return;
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
  hand = performance.now();
  since ||= hand;
  well(hand);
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
// nobody touches anything for a while: every second picture is enough, the computer stays cool. a film or a ride counts as touching
const still = t => {
  if (app.cine.busy || ['drive', 'golf', 'helm'].includes(app.m) || Object.values(app.P.keys).some(Boolean)) hand = t;
  return t - hand > 45000;
};
// ---- a mistake in one picture is no harm. in every picture it is: then the Moon starts afresh, and is well again. but not twice in a row,
// and not while somebody reads. otherwise it goes on without the part that is missing, and when there is no picture at all, there is the text
const none = { n: 0, t: 0 },
  part = { n: 0, t: 0 };
let looked = 0;
// has it been like that for two seconds? on a slow computer: for 90 pictures
function long(k, bad, t) {
  if (bad) return ++k.n > 90 && t - k.t > 2000;
  k.n = 0;
  k.t = t;
}
function well(t) {
  long(none, false, t);
  long(part, false, t);
}
function afresh() {
  if (fell || !retry()) return !(fell = true);
  stop = true;
  location.reload();
  return true;
}
function tick(t) {
  if (stop) return;
  raf = requestAnimationFrame(tick);
  if (app.hold) {
    last = 0;
    well(t);
    return;
  }
  const reads = app.ui.isOpen;
  // until this picture is there, there is none
  if (long(none, true, t) && !reads)
    return afresh() || plain(true, 'Your browser could not draw the Moon, so here is everything as plain text.');
  if (!fell && !reads && long(part, app.ill, t) && afresh()) return;
  const rest = still(t);
  if (rest && (odd = !odd)) return;
  // on another screen the dots can be finer while the window stays as large as it was. nobody says so. and it is done here and now: on a
  // very slow computer the next picture always comes before anything that is only planned
  if (t - looked > 1000) {
    looked = t;
    if (!app.fits) app.size();
  }
  const ms = last ? t - last : 16;
  last = t;
  // before the drawing: a new size empties the picture, and afterwards everybody would see that
  if (!rest) paced(() => pace.add(ms));
  let d = Math.min(0.25, ms / 1000);
  do app.step(Math.min(0.05, d));
  while ((d -= 0.05) > 0.002);
  app.draw();
  long(none, false, t);
}
document.addEventListener('visibilitychange', () => {
  last = 0;
  app.snd.pause?.(document.hidden || stop);
});
$('#back').onclick = () => plain(false);
// the way to the text works from the first moment, also while the Moon is still on its way
document.addEventListener('click', e => {
  if (e.target.closest('[data-nav=plain]')) plain(true);
});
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
