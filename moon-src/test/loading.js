// The loading screen: is its number honest, and does everything go well when somebody does not simply wait?   node test/loading.js <part>
const { chromium } = require('playwright'),
  { pages } = require('./pages.js');
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

(async () => {
  const part = process.argv[2] || 'number',
    fail = [],
    ok = (n, v, more = '') => {
      console.log(v ? 'ok   ' : 'WRONG', n, typeof more === 'string' ? more : JSON.stringify(more));
      if (!v) fail.push(n);
    },
    b = await chromium.launch({ args: GL });
  let s;
  const open = async (before, { w = 640, h = 360, net, ...o } = {}) => {
    s?.close();
    s = await pages(net);
    const c = await b.newContext({ viewport: { width: w, height: h }, ...o }),
      p = await c.newPage();
    p.on('pageerror', e => ok('no error in the program', false, e.message.slice(0, 300)));
    await p.addInitScript(() => localStorage.setItem('moon.been', '1'));
    if (before) await p.addInitScript(before);
    await p.goto(s.base, { waitUntil: 'commit' });
    return p;
  };
  const gone = p => p.waitForFunction(() => document.querySelector('#load')?.classList.contains('gone') || (window.moon && !document.querySelector('#load')), null, { timeout: 90000, polling: 30 });
  // a picture of the Moon really is there, as large as the window
  const there = p =>
    p.evaluate(() => {
      moon.draw();
      const c = moon.cv,
        t = document.createElement('canvas'),
        g = t.getContext('2d');
      t.width = t.height = 32;
      g.drawImage(c, 0, 0, 32, 32);
      const d = g.getImageData(0, 0, 32, 32).data;
      let light = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 40) light++;
      return { light, fits: Math.abs(c.width - innerWidth * moon.dpr) < 2 && Math.abs(c.height - innerHeight * moon.dpr) < 2, m: moon.m, moon: document.documentElement.classList.contains('moon') };
    });
  const fine = r => r.light > 300 && r.fits && r.m === 'walk' && r.moon;

  const P = {
    // ---- every step of the number, and what was really done by then
    async number() {
      const p = await open(() => {
        window.N = [];
        const see = () => {
          const L = document.querySelector('#load');
          if (!L) return;
          const n = +L.querySelector('b').textContent;
          if (N.at(-1)?.n !== n)
            N.push({ n, t: Math.round(performance.now()), bar: L.querySelector('progress').value, k: +L.style.getPropertyValue('--k') * 100, read: moonRead(), gone: L.classList.contains('gone') });
        };
        window.moonRead = () => window.moon?.sc?.r?.info?.programs?.length || 0;
        new MutationObserver(see).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
      });
      await gone(p);
      const l = await p.evaluate(() => N),
        end = l.at(-1);
      ok('it only goes up', l.every((x, i) => !i || x.n > l[i - 1].n), l.map(x => x.n).join(' '));
      ok('from 0 to 100, and only then the screen goes', l[0].n === 0 && end.n === 100 && !end.gone, [l[0], end]);
      ok('it is never ahead of the truth', l.every(x => x.n <= x.k + 0.01), l.find(x => x.n > x.k + 0.01) || '');
      ok('the bar for screen readers says the same', l.every(x => x.bar === x.n));
      ok('there are many steps', l.length > 25, l.length + ' numbers in ' + end.t + ' ms');
      const wait = l.map((x, i) => [x.t - (l[i - 1]?.t || 0), l[i - 1]?.n || 0]).sort((a, b) => b[0] - a[0])[0];
      ok('it never stands still for half of the time', wait[0] < end.t / 2, `longest ${wait[0]} ms at ${wait[1]} %`);
      ok('the graphics card had read everything by 90 %', l.filter(x => x.n >= 90).every(x => x.read === end.read) && end.read > 40, end.read);
    },
    // ---- the sky stays where it is when the room appears
    async same() {
      const p = await open(() => {
        new MutationObserver(() => (window.L ??= document.querySelector('#load') || undefined)).observe(document, { subtree: true, childList: true });
      });
      await gone(p);
      await p.waitForFunction(() => !document.querySelector('#load'));
      const stars = f => p.waitForFunction(f, null, { timeout: 20000, polling: 50 }).then(() => true, () => false);
      ok('the picture of the stars gives its memory back', await stars(() => !L.querySelector('canvas').width));
      await p.evaluate(() => {
        moon.hold = true;
        document.querySelector('#world').append(L);
        L.classList.remove('gone');
        L.style.transition = 'none';
      });
      for (const [w, h] of [[640, 360], [393, 740], [844, 390], [1920, 911], [320, 568], [768, 1024], [320, 256], [2560, 900]]) {
        await p.setViewportSize({ width: w, height: h });
        const d = await p.evaluate(async () => {
          moon.size();
          moon.P.fov = moon.P.fovT = moon.fit(56);
          moon.P.look();
          await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
          for (const a of document.getAnimations()) a.finish();
          const e = L.querySelector('.earth').getBoundingClientRect(),
            c = moon.sc.cam,
            q = moon.sc.S.earD.value.clone().multiplyScalar(9000).add(c.position).project(c),
            one = innerHeight / 2 / Math.tan((c.fov * Math.PI) / 360);
          return {
            x: +(e.x + e.width / 2 - ((q.x + 1) / 2) * innerWidth).toFixed(1),
            y: +(e.y + e.height / 2 - ((1 - q.y) / 2) * innerHeight).toFixed(1),
            size: +(e.width / one).toFixed(4),
            em: +(parseFloat(getComputedStyle(L.querySelector('.view')).fontSize) / one).toFixed(4),
          };
        });
        ok(`${w} x ${h}: the Earth is where it will be`, Math.abs(d.x) < 1.6 && Math.abs(d.y) < 1.6 && Math.abs(d.em - 1) < 0.004, d);
      }
      ok(
        'and the stars are there again as soon as somebody can see them',
        await stars(() => {
          const c = L.querySelector('canvas'),
            d = c.width === innerWidth && c.getContext('2d').getImageData(0, 0, c.width, c.height / 2).data;
          let n = 0;
          for (let i = 3; i < d.length; i += 4) if (d[i] > 90) n++;
          return n > 200;
        }),
      );
    },
    // ---- somebody asks for the text while the Moon is on its way, and comes back
    async text() {
      const WHEN = {
        'while the files arrive': () => window.moon && !moon.sc,
        'while the house is being built': () => window.moon?.sc?.todo?.length,
        'while the card reads': () => window.moon?.pad && moon.sc.r.info.programs?.length,
        'while the first picture is drawn': () => window.moon?.sc?.r?.info?.render?.frame > 6,
      };
      for (const [name, when] of Object.entries(WHEN)) {
        const p = await open();
        await p.waitForFunction(when, null, { timeout: 60000, polling: 5 });
        const at = await p.evaluate(() => {
          document.querySelector('#load [data-nav=plain]').click();
          return document.querySelector('#load b').textContent;
        });
        await p.waitForTimeout(6000);
        const x = await p.evaluate(async () => {
          const f = () => window.moon?.sc?.r?.info?.render?.frame || 0,
            a = f();
          await new Promise(k => setTimeout(k, 1200));
          return { text: document.querySelector('#plain').offsetHeight > 500, world: getComputedStyle(document.querySelector('#world')).display, drawn: f() - a, back: !document.querySelector('#back').hidden, note: !document.querySelector('#nogl').hidden };
        });
        ok(`${name} (${at} %): there is the text, and nothing works behind it`, x.text && x.world === 'none' && !x.drawn && x.back && !x.note, x);
        await p.evaluate(() => document.querySelector('#back').click());
        await gone(p);
        await p.waitForTimeout(900);
        const r = await there(p);
        ok('   and the way back leads into the room', fine(r), r);
        await p.context().close();
      }
    },
    // ---- the window changes while the first picture is drawn
    async size() {
      const p = await open(
        () => {
          new MutationObserver(() => {
            if (window.FIT === undefined && document.querySelector('#load')?.classList.contains('gone')) window.FIT = moon.fits;
          }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
        },
        { w: 900, h: 500 },
      );
      await p.waitForFunction(() => window.moon?.sc?.r?.info?.render?.frame > 6, null, { timeout: 60000, polling: 5 });
      // a slow computer changes the size of its pictures by itself. not here
      await p.evaluate(() => (moon.fixed = true));
      await p.setViewportSize({ width: 500, height: 700 });
      await gone(p);
      ok('turned around while loading: it fits from the first moment', await p.evaluate(() => FIT));
      await p.waitForTimeout(1200);
      const r = await there(p);
      ok('and a picture is there', fine(r), r);
      const left = await p.waitForFunction(() => !document.querySelector('#load'), null, { timeout: 5000 }).then(() => 0, () => 1);
      ok('the loading screen is taken away', !left);
    },
    // ---- somebody who does not like movement
    async calm() {
      const p = await open(
        () => {
          window.J = [];
          new MutationObserver(() => {
            const L = document.querySelector('#load');
            if (L?.querySelector('b')) J.push([+L.querySelector('b').textContent, Math.floor(+L.style.getPropertyValue('--k') * 100 + 1e-6)]);
          }).observe(document, { subtree: true, childList: true, characterData: true });
        },
        { reducedMotion: 'reduce' },
      );
      await p.waitForSelector('#load .earth');
      const move = () => p.evaluate(() => ['.earth', '.land i'].map(q => getComputedStyle(document.querySelector('#load ' + q)).transform)),
        a = await move();
      await p.waitForFunction(() => +document.querySelector('#load b').textContent > 40, null, { timeout: 60000 });
      a.push(...(await move()));
      await gone(p);
      ok('nothing slides', a.every(t => t === 'none'), a);
      ok('the number is there at once', await p.evaluate(() => J.every(([a, b]) => a === b)));
      await p.waitForTimeout(900);
      const r = await there(p);
      ok('and the room is there', fine(r), r);
    },
    // ---- the small program of the loading screen does not work in this browser: the Moon does not need it
    async without() {
      const p = await open(() => {
        const f = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (k, ...a) {
          return this.closest?.('#load') ? null : f.call(this, k, ...a);
        };
        addEventListener('error', e => e.preventDefault());
      });
      p.removeAllListeners('pageerror');
      await gone(p);
      await p.waitForTimeout(900);
      const r = await p.evaluate(() => !!window.first),
        q = await there(p);
      ok('it did not work', !r);
      ok('the room is there all the same', fine(q), q);
    },
    // ---- opened in a tab that nobody looks at: it gets no pictures, and its clocks go slowly
    async hidden() {
      const p = await open(() => {
        window.HID = true;
        const wait = window.setTimeout,
          R = window.requestAnimationFrame.bind(window),
          Q = [];
        Object.defineProperty(document, 'hidden', { get: () => window.HID });
        Object.defineProperty(document, 'visibilityState', { get: () => (window.HID ? 'hidden' : 'visible') });
        window.setTimeout = (f, t = 0, ...a) => wait(f, window.HID ? Math.max(1000, t) : t, ...a);
        window.requestAnimationFrame = f => (window.HID ? Q.push(f) : R(f));
        window.look = () => {
          window.HID = false;
          document.dispatchEvent(new Event('visibilitychange'));
          for (const f of Q.splice(0)) R(f);
        };
      });
      const t0 = Date.now();
      await gone(p);
      ok('it is ready when you come', Date.now() - t0 < 60000, Date.now() - t0 + ' ms');
      await p.evaluate(() => look());
      await p.waitForTimeout(1500);
      const r = await there(p);
      ok('and the room is there', fine(r), r);
    },
    // ---- whoever only wants to read does not load any pictures of the Moon
    async plain() {
      const p = await open();
      await p.goto(s.base + '#plain');
      await p.reload();
      s.log.length = 0;
      await p.goto(s.base + 'write-ups/');
      await p.goto(s.base + '#work', { waitUntil: 'load' });
      await p.waitForTimeout(1500);
      const l = s.log.map(q => q.url).filter(u => /window-|\.light|\.pet|milky|earth/.test(u));
      ok('the text page asks for no pictures', !l.length, l);
    },
  };
  if (!P[part]) throw new Error('there is no part ' + part);
  await P[part]();
  await b.close();
  s.close();
  console.log(fail.length ? 'WRONG: ' + fail.length : 'all good');
  process.exit(fail.length ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 500));
  process.exit(1);
});
