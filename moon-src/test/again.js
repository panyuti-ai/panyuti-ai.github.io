// The graphics card gives up. What does a visitor see?   node test/again.js <part>
//
// Chrome lets a website start again after the first time. After the second time within two minutes it gets no 3D at all for a while.
// So the page tries it once, without the animals when they could be the reason. The whole rule stands in ../src/again.js.
const { chromium } = require('playwright'),
  { pages } = require('./pages.js');
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

// runs inside the page, before everything else. how: what goes wrong this time. notes: what Windows writes then, word for word
const NOTES = (() => {
  const no = '(172,12-121): error X4532: cannot map expression to vs_5_0 instruction set\n\nWarning: D3D shader compilation failed with ',
    again = '(98,7-55): error X4014: cannot have gradient operations inside loops with divergent flow control\n\nWarning: D3D shader compilation failed with ';
  return {
    no: `${no}default flags. (vs_5_0)\n Retrying with skip validation\n${no}skip validation flags. (vs_5_0)\n Retrying with skip optimization\n${no}skip optimization flags. (vs_5_0)\n\n`,
    again: `${again}default flags. (ps_5_0)\n Retrying with skip validation\n`,
  };
})();
function trouble([how, notes]) {
  const G = WebGL2RenderingContext.prototype,
    text = p => (p.said || []).join('\n'),
    old = {};
  for (const k of ['shaderSource', 'attachShader', 'linkProgram', 'getProgramParameter', 'getProgramInfoLog', 'useProgram']) old[k] = G[k];
  G.shaderSource = function (s, t) {
    s.said = t;
    return old.shaderSource.call(this, s, t);
  };
  G.attachShader = function (p, s) {
    (p.said ??= []).push(s.said);
    return old.attachShader.call(this, p, s);
  };
  const fur = p => /float\(gl_InstanceID\)/.test(text(p)),
    hair = p => /px,thick,fold/.test(text(p)),
    land = p => /float shore\(vec2/.test(text(p));
  window.lose = () => window.card.isContextLost() || window.card.off.loseContext();
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (k, o) {
    const g = get.call(this, k, o);
    if (this.id === 'c' && g) (window.card = g).off ??= g.getExtension('WEBGL_lose_context');
    return g;
  };
  // Windows says yes and writes the reason into the notes. sometimes it tries again and can do it
  if (['windows', 'ground', 'retry'].includes(how))
    G.getProgramInfoLog = function (p) {
      return (how === 'ground' ? land : fur)(p) ? notes[how === 'retry' ? 'again' : 'no'] : old.getProgramInfoLog.call(this, p);
    };
  // others say no
  if (how === 'refuse')
    G.getProgramParameter = function (p, k) {
      return k === 0x8b82 && hair(p) ? false : old.getProgramParameter.call(this, p, k);
    };
  // the card gives up as soon as it has to draw fur, or anything at all, or while the programs are translated
  if (how === 'fur' || how === 'all')
    G.useProgram = function (p) {
      if (p && (how === 'all' || fur(p)) && window.moon?.ui) window.lose();
      return old.useProgram.call(this, p);
    };
  if (how === 'loading') {
    let n = 0;
    G.linkProgram = function (p) {
      old.linkProgram.call(this, p);
      if (fur(p) && !n++) window.lose();
    };
  }
}

(async () => {
  const part = process.argv[2] || 'fur',
    fail = [],
    ok = (n, v, more = '') => {
      console.log(v ? 'ok   ' : 'WRONG', n, more);
      if (!v) fail.push(n);
    },
    s = await pages(),
    b = await chromium.launch({ args: GL });
  const open = async (how, before = () => {}) => {
    const c = await b.newContext({ viewport: { width: 640, height: 360 } }),
      p = await c.newPage(),
      t = { p, loads: 0, how };
    p.on('domcontentloaded', () => t.loads++);
    p.on('pageerror', e => ok('no error in the program', false, e.message.slice(0, 300)));
    await c.addInitScript(before);
    await c.addInitScript(trouble, [how, NOTES]);
    await p.goto(s.base);
    return t;
  };
  // until there is something to see: the Moon, or a sentence on the plain page
  const see = async (t, loads = 1) => {
    const f = () =>
      t.p
        .evaluate(() => {
          const n = document.querySelector('#nogl');
          return {
            moon: document.documentElement.classList.contains('moon'),
            m: window.moon?.m,
            here: !document.querySelector('#load:not(.gone)'),
            pets: !!window.moon?.pets,
            buttons: !document.querySelector('#pets').hidden,
            back: !document.querySelector('#back').hidden,
            note: n.hidden ? '' : n.textContent,
            hash: location.hash,
            lost: !!window.card?.isContextLost(),
          };
        })
        .catch(() => null);
    let r;
    for (const end = Date.now() + 70000; Date.now() < end; await t.p.waitForTimeout(200)) {
      r = await f();
      if (r && t.loads >= loads && (r.note || (r.moon && r.here && r.m === 'walk' && !r.lost))) break;
    }
    await t.p.waitForTimeout(1500);
    return { ...(await f()), loads: t.loads };
  };
  const been = () => localStorage.setItem('moon.been', '1');
  const P = {
    // ---- the fur cannot be read: the Moon is there, the animals are not. nothing is lost and nothing starts again
    async windows(how = 'windows') {
      const t = await open(how, been),
        r = await see(t);
      ok('the Moon is there', r.moon && r.m === 'walk' && !r.note, JSON.stringify(r));
      ok('without the animals and their buttons', !r.pets && !r.buttons);
      ok('at the first try', r.loads === 1 && !r.lost);
      await t.p.keyboard.press('KeyZ');
      await t.p.waitForTimeout(500);
      ok('their keys do nothing', (await t.p.evaluate(() => moon.m)) === 'walk');
    },
    refuse: () => P.windows('refuse'),
    // ---- Windows could not do it at first, but then it could: the animals stay
    async retry() {
      const r = await see(await open('retry', been));
      ok('the Moon is there, with the animals', r.moon && r.m === 'walk' && !r.note && r.pets && r.buttons && r.loads === 1, JSON.stringify(r));
    },
    // ---- something else cannot be read: say so before anything is drawn, because drawing it would take the picture away
    async ground() {
      const t = await open('ground', been),
        r = await see(t);
      ok('there is the text, and a way to try', !r.moon && /had trouble with the Moon/.test(r.note) && r.back, JSON.stringify(r));
      ok('nothing was drawn, nothing was lost', r.loads === 1 && !r.lost && !(await t.p.evaluate(() => moon.sc.r.info.render.frame)));
    },
    // ---- the card gives up when it draws the fur: once more, without the animals
    async fur(how = 'fur') {
      const t = await open(how, been),
        r = await see(t, 2);
      ok('the Moon is there', r.moon && r.m === 'walk' && !r.note, JSON.stringify(r));
      ok('it took one more start', r.loads === 2);
      ok('without the animals and their buttons', !r.pets && !r.buttons);
      ok('the address is clean', !r.hash);
      const kept = await t.p.evaluate(() => JSON.parse(localStorage.getItem('moon.alone')));
      ok('this is remembered for a day', kept?.n === 1 && Math.abs(kept.until - Date.now() - 864e5) < 6e5, JSON.stringify(kept));
      return t;
    },
    loading: () => P.fur('loading'),
    // ---- a day later they may try again
    async back() {
      const t = await open('', () => {
          localStorage.setItem('moon.been', '1');
          localStorage.setItem('moon.alone', JSON.stringify({ n: 1, until: Date.now() - 1000 }));
        }),
        r = await see(t);
      ok('the animals are back', r.moon && r.m === 'walk' && r.pets && r.buttons, JSON.stringify(r));
    },
    // ---- it gives up again and again: then there is text, and no endless loop
    async all() {
      const t = await open('all', been),
        r = await see(t, 2);
      ok('there is the text', !r.moon && /took a break/.test(r.note), JSON.stringify(r));
      ok('after two starts', r.loads === 2);
      ok('reloading goes to the Moon, as the sentence says', r.hash !== '#plain', r.hash);
      await t.p.waitForTimeout(4000);
      ok('and it stays like this', t.loads === 2, t.loads);
    },
    // ---- later, for another reason: the computer slept, or its driver was updated. everything comes back, the animals too
    async later() {
      const t = await open('', been);
      await see(t);
      await t.p.waitForTimeout(21000);
      await t.p.evaluate(() => lose());
      const r = await see(t, 2);
      ok('the Moon is back, with the animals', r.moon && r.m === 'walk' && r.pets && r.buttons, JSON.stringify(r));
      ok('after one more start', r.loads === 2);
    },
    // ---- in a tab that nobody looks at, it waits
    async hidden() {
      const t = await open('', been);
      await see(t);
      await t.p.evaluate(() => {
        window.away = true;
        Object.defineProperty(document, 'hidden', { get: () => window.away, configurable: true });
        lose();
      });
      await t.p.waitForTimeout(4000);
      ok('nothing happens while nobody looks', t.loads === 1);
      ok('it was just after the start, so it could be the animals', await t.p.evaluate(() => JSON.parse(localStorage.getItem('moon.alone'))?.n === 1));
      await t.p.evaluate(() => {
        window.away = false;
      });
      const r = await see(t, 2);
      ok('then the Moon is back', r.moon && r.m === 'walk' && r.loads === 2, JSON.stringify(r));
    },
    // ---- whoever is reading may read on
    async reading() {
      const t = await open('', been);
      await see(t);
      await t.p.evaluate(() => moon.act('about'));
      await t.p.waitForFunction(() => moon.ui.isOpen, null, { timeout: 15000 });
      await t.p.evaluate(() => lose());
      await t.p.waitForTimeout(4000);
      ok('the plate stays open', t.loads === 1 && (await t.p.evaluate(() => moon.ui.isOpen)));
      await t.p.keyboard.press('Escape');
      const r = await see(t, 2);
      ok('then the Moon is back', r.moon && r.m === 'walk' && r.loads === 2, JSON.stringify(r));
    },
    // ---- nothing simulated: the graphics program of the browser really ends. somebody is reading, so the page waits, and meanwhile the
    // browser must not bring the picture back to the old page. everything still on its way there would be the second accident
    async real() {
      const t = await open('', been),
        c = await b.newBrowserCDPSession();
      await see(t);
      await t.p.evaluate(() => {
        window.restored = 0;
        moon.cv.addEventListener('webglcontextrestored', () => restored++);
        moon.act('about');
      });
      await t.p.waitForFunction(() => moon.ui.isOpen, null, { timeout: 15000 });
      await c.send('Browser.crashGpuProcess').catch(() => 0);
      await t.p.waitForFunction(() => window.card.isContextLost(), null, { timeout: 15000 });
      await t.p.waitForTimeout(5000);
      const n = await t.p.evaluate(() => ({ restored, lost: window.card.isContextLost(), three: moon.sc.r.getContext().isContextLost() }));
      ok('the old page does not get it back', t.loads === 1 && !n.restored && n.lost, JSON.stringify(n));
      await t.p.keyboard.press('Escape');
      const r = await see(t, 2);
      ok('the new page does', r.moon && r.m === 'walk' && r.loads === 2, JSON.stringify(r));
    },
    // ---- Chrome counts every 3D canvas that is lost, so there is only one
    async one() {
      const t = await open('', () => {
        localStorage.setItem('moon.been', '1');
        window.asked = [];
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (k, o) {
          if (/webgl/.test(k) && !asked.includes(this)) asked.push(this);
          return get.call(this, k, o);
        };
      });
      await see(t);
      const n = await t.p.evaluate(() => asked.map(c => c.id || 'another one').join());
      ok('one canvas asks for 3D, no other', n === 'c', n);
    },
    // ---- it was lost twice, and Chrome gives no 3D until somebody reloads the page
    async blocked() {
      const t = await open('', () => {
          localStorage.setItem('moon.been', '1');
          if (sessionStorage.getItem('reloaded')) return;
          sessionStorage.setItem('reloaded', 1);
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (k, o) {
            if (!/webgl/.test(k)) return get.call(this, k, o);
            this.dispatchEvent(new WebGLContextEvent('webglcontextcreationerror', { statusMessage: 'Web page caused context loss and was blocked' }));
            return null;
          };
        }),
        r = await see(t);
      ok('it says what to do', !r.moon && /took a break. Reload/.test(r.note) && !r.back, JSON.stringify(r));
      ok('and that is what helps', r.hash !== '#plain', r.hash);
      await t.p.reload();
      const q = await see(t, 2);
      ok('the Moon is back, with the animals', q.moon && q.m === 'walk' && q.pets, JSON.stringify(q));
    },
    // ---- on the plain page nobody needs to know
    async plain() {
      const t = await open('', been);
      await see(t);
      await t.p.evaluate(() => {
        document.querySelector('#top [data-nav=plain]').click();
        lose();
      });
      await t.p.waitForTimeout(3000);
      let r = await t.p.evaluate(() => [document.documentElement.classList.contains('moon'), document.querySelector('#nogl').hidden, document.querySelector('#back').hidden]);
      ok('the text stays, without a complaint', t.loads === 1 && !r[0] && r[1] && !r[2], JSON.stringify(r));
      ok('and it is not the fault of the animals', !(await t.p.evaluate(() => localStorage.getItem('moon.alone'))));
      await t.p.evaluate(() => document.querySelector('#back').click());
      r = await see(t, 2);
      ok('the way back to the Moon works', r.moon && r.m === 'walk' && !r.note && r.loads === 2, JSON.stringify(r));
    },
    // ---- where nothing can be remembered, it does not start again by itself. that could go on for ever
    async nostore() {
      const t = await open('fur', () => {
          for (const k of ['localStorage', 'sessionStorage'])
            Object.defineProperty(window, k, {
              get() {
                throw new DOMException('no', 'SecurityError');
              },
            });
        }),
        r = await see(t);
      ok('there is the text', !r.moon && /took a break/.test(r.note) && r.loads === 1, JSON.stringify(r));
      await t.p.waitForTimeout(3000);
      ok('and it stays like this', t.loads === 1);
    },
  };
  if (!P[part]) throw Error('no such part: ' + part);
  console.log('again', part);
  await P[part]();
  await b.close();
  s.close();
  console.log(fail.length ? 'FAILED: ' + fail.join(', ') : 'all good');
  process.exit(fail.length ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.stack.slice(0, 900));
  process.exit(1);
});
