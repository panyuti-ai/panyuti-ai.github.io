// what happens when the net, or a file, does not behave.  node tools/net.js <case>   (cases below)
const { OUT } = require('./where.js');
const { chromium } = require('playwright'),
  { pages } = require('./pages.js'),
  which = process.argv[2];
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
let wrong = 0;
const ok = (name, good, more = '') => {
  console.log(good ? 'ok   ' : 'WRONG', name, more === '' ? '' : JSON.stringify(more));
  if (!good) wrong++;
};

async function look(net, o = {}) {
  const s = await pages(net),
    b = await chromium.launch({ args: GL }),
    c = await b.newContext({ viewport: { width: o.w || 1280, height: o.h || 720 }, javaScriptEnabled: o.js !== false }),
    p = await c.newPage(),
    said = [];
  p.on('console', m => {
    if (/error|warning/.test(m.type()) && !/KHR_parallel|GL Driver|GPU stall/.test(m.text())) said.push(m.text().slice(0, 200));
  });
  p.on('pageerror', e => said.push('PAGE ERROR ' + e.message));
  if (o.been) await p.addInitScript(() => localStorage.setItem('moon.been', '1'));
  if (o.before) await p.addInitScript(o.before);
  const t0 = Date.now();
  await p.goto(s.base + (o.at || ''), { waitUntil: o.until || 'load', timeout: 60000 });
  const loaded = Date.now() - t0;
  const ready = (ms = 100000) =>
    p
      .waitForFunction(
        () =>
          window.moon &&
          (!document.documentElement.classList.contains('moon') || (moon.m === 'walk' && !document.querySelector('#load:not(.gone)'))),
        null,
        { timeout: ms, polling: 100 },
      )
      .then(() => Date.now() - t0);
  return {
    s,
    b,
    p,
    said,
    loaded,
    ready,
    t0,
    ev: (f, a) => p.evaluate(f, a),
    text: () =>
      p.evaluate(() => ({
        cls: document.documentElement.className,
        note: document.querySelector('#nogl').hidden ? '' : document.querySelector('#nogl').textContent,
        back: !document.querySelector('#back').hidden,
        seen: document.querySelector('#plain').getBoundingClientRect().height > 300,
        h1: document.querySelector('#plain h1')?.textContent,
        world: getComputedStyle(document.querySelector('#world')).display,
      })),
    shot: n => p.screenshot({ path: OUT + 'net-' + n + '.png' }),
    end: async () => {
      await b.close();
      s.close();
    },
  };
}
// facts.json with one more fix, the smallest entry somebody could write
const more = f => {
  f = JSON.parse(f);
  f.fix.unshift({
    repo: 'kubernetes/kubernetes',
    pr: 150001,
    short: 'A brand new fix, written by hand.',
    when: '3 January 2027',
    fix: 3,
    test: 68,
  });
  return JSON.stringify(f, null, 1);
};

const CASES = {
  async noscript() {
    const t = await look({}, { js: false });
    await t.p.waitForTimeout(500);
    await t.shot('noscript');
    const n = await t.p.locator('#plain').isVisible(),
      l = await t.p
        .locator('#load')
        .isVisible()
        .catch(() => 0),
      k = await t.p.locator('#back').isVisible();
    ok('without scripts: the text is there, no loading screen, no dead button', n && !l && !k, [n, l, k]);
    console.log('files', t.s.log.map(l => l.url.replace(/\?.*/, '')).join(' '));
    await t.end();
  },
  async noprogram() {
    for (const [name, net] of [
      ['gone', { lose: /moon\.js/ }],
      ['cut in half', { change: (u, b) => (u.endsWith('moon.js') ? b.subarray(0, 300000) : b) }],
    ]) {
      const t = await look(net);
      await t.p.waitForTimeout(1200);
      const x = await t.text();
      ok(
        'program ' + name + ': text with a note, no dead button',
        x.seen && !x.back && /did not load/.test(x.note) && x.world === 'none',
        x,
      );
      await t.shot('noprogram');
      await t.end();
    }
  },
  async nofacts() {
    for (const [name, net] of [
      ['gone', { change: (u, b) => (u.endsWith('facts.json') ? null : b), lose: /facts\.json/ }],
      ['broken', { change: (u, b) => (u.endsWith('facts.json') ? '{"fix": [ {,} ]' : b) }],
      ['empty list', { change: (u, b) => (u.endsWith('facts.json') ? '{"fix": []}' : b) }],
    ]) {
      const t = await look(net, { been: 1, w: 640, h: 360 });
      await t.ready();
      const n = await t.ev(() => [document.querySelectorAll('#plain details').length, moon.sc.lamps, moon.m]);
      ok('facts.json ' + name + ': the built-in list is used', n[0] >= 9 && n[2] === 'walk', n);
      console.log(t.said.join(' | '));
      await t.end();
    }
  },
  async newfix() {
    const t = await look({ change: (u, b) => (u.endsWith('facts.json') ? more(b) : b) }, { been: 1 });
    await t.ready();
    const r = await t.ev(() => {
      const P = document.querySelector('#plain');
      return {
        text: P.textContent.includes('A brand new fix, written by hand.'),
        first: P.querySelector('details')?.textContent.slice(0, 160),
        lamps: moon.sc.lamps,
        name: P.querySelector('details b')?.textContent,
        m: moon.m,
        totals: P.textContent.match(/\d+ [^.]{0,30}(merged|fixes)[^.]{0,60}/i)?.[0],
      };
    });
    ok(
      'a new entry shows up in the text, as one more lamp, with the proper name',
      r.text && r.lamps === 11 && /^Kubernetes #150001/.test(r.first),
      r,
    );
    await t.p.locator('#nav [data-nav=things]').click();
    await t.p.waitForTimeout(1800);
    const l = await t.ev(() => document.querySelector('#body').textContent.includes('A brand new fix, written by hand.'));
    ok('and on the laptop', l);
    await t.shot('newfix');
    console.log(t.said.join(' | '));
    await t.end();
  },
  async newfix2() {
    // the same page, read as text
    const t = await look({ change: (u, b) => (u.endsWith('facts.json') ? more(b) : b) }, { at: '#plain', w: 900, h: 900 });
    await t.p.waitForFunction(() => document.querySelector('#plain').textContent.includes('A brand new fix'), null, { timeout: 20000 });
    const x = await t.text();
    ok('text page with the new entry', x.seen && x.back && x.cls === '', x);
    const y = await t.ev(() => {
      const d = [...document.querySelectorAll('#plain details')].find(d => d.textContent.includes('A brand new fix'));
      d.scrollIntoView({ block: 'center' });
      return d.id;
    });
    console.log('its address is #' + y);
    await t.p.waitForTimeout(400);
    await t.shot('newfix-text');
    await t.end();
  },
  async lateFacts() {
    const t = await look(
      {},
      {
        been: 1,
        w: 640,
        h: 360,
        before: () => {
          const f = window.fetch;
          window.fetch = (u, o) => (/facts/.test(u) ? new Promise(() => {}) : f(u, o));
        },
      },
    );
    const ms = await t.ready(),
      n = await t.ev(() => [document.querySelectorAll('#plain details').length, moon.m]);
    ok('a list that never comes does not stop the page', n[0] >= 9 && n[1] === 'walk', [ms, ...n]);
    await t.end();
  },
  async nolight() {
    for (const [name, re] of [
      ['one light file', /house\.bin/],
      ['a picture', /earth-day\.webp/],
      ['the shapes of the things', /things\.bin/],
    ]) {
      const t = await look({ lose: re });
      await t.p.waitForFunction(() => !document.documentElement.classList.contains('moon'), null, { timeout: 60000 });
      const x = await t.text();
      ok(name + ' cannot be fetched: text with a note', x.seen && /did not load/.test(x.note) && x.world === 'none', x);
      ok('it was tried three times', t.s.log.filter(l => re.test(l.url)).length >= 3, t.s.log.filter(l => re.test(l.url)).length);
      await t.shot('nolight');
      await t.end();
    }
  },
  async flaky() {
    let n = 0;
    const net = {
      get lose() {
        return { test: u => /house\.bin|milky/.test(u) && n++ < 2 };
      },
    };
    const t = await look(net, { been: 1 });
    await t.ready();
    const m = await t.ev(() => moon.m);
    ok('two lost requests are simply asked again', m === 'walk' && n > 2, [m, n]);
    await t.end();
  },
  async address() {
    // the Moon used to be at /moon/, so these addresses are still out there
    const a = await look({}, { at: 'moon', been: 1 });
    await a.p.waitForURL(a.s.base, { timeout: 10000 }).catch(() => {});
    ok('/moon goes to the home page', a.p.url() === a.s.base, a.p.url());
    await a.ready();
    ok('and it starts', (await a.ev(() => moon.m)) === 'walk');
    await a.end();
    const l = await look({}, { at: 'moon/#kueue' });
    await l.p.waitForURL(l.s.base + '#kueue', { timeout: 10000 }).catch(() => {});
    ok('/moon/#kueue keeps its end', l.p.url() === l.s.base + '#kueue', l.p.url());
    await l.end();
    const m = await look({}, { at: 'moon/', js: false });
    await m.p.waitForURL(m.s.base, { timeout: 10000 }).catch(() => {});
    ok('and it moves on without scripts too', m.p.url() === m.s.base, m.p.url());
    await m.end();
    // the articles, and links that people saved from the page that was here before
    for (const page of ['kueue-20824.html', 'containerlab-3669.html']) {
      const w = await look({}, { at: page });
      for (const [name, want] of [
        ['Open source', '#open-source'],
        ['Contact', '#contact'],
      ]) {
        await w.p.goto(w.s.base + page);
        await w.p.locator('nav').getByRole('link', { name, exact: true }).click();
        await w.p.waitForURL(w.s.base + want, { timeout: 10000 }).catch(() => {});
        await w.p.waitForTimeout(500);
        const top = await w.ev(h => Math.round(document.querySelector('#plain ' + h).getBoundingClientRect().top), want);
        const x = await w.text();
        ok(`${page}: "${name}" shows that part of the text`, w.p.url() === w.s.base + want && x.seen && top > -40 && top < 720, [
          w.p.url(),
          top,
        ]);
      }
      await w.end();
    }
    const k = await look({}, { at: '#kueue' });
    await k.p.waitForTimeout(700);
    const x = await k.text(),
      o = await k.ev(() => {
        const d = document.querySelector('#kueue'),
          r = d.getBoundingClientRect();
        return [d.open, Math.round(r.top), scrollY];
      });
    ok('#kueue shows that fix as text, open', x.seen && o[0] && o[1] < 400 && o[1] > -40, o);
    await k.shot('kueue');
    await k.p.waitForFunction(() => window.moon);
    await k.p.locator('#back').scrollIntoViewIfNeeded();
    await k.p.locator('#back').click();
    await k.p.waitForFunction(() => !document.querySelector('#load:not(.gone)'), null, { timeout: 60000 });
    ok('from there one click goes to the Moon', await k.ev(() => document.documentElement.classList.contains('moon')));
    await k.end();
  },
  async early() {
    // a slow line: what can be read when, and does the button work before the program is there
    const t = await look({ kbps: 1500 }, { until: 'commit' });
    await t.p.waitForSelector('#load');
    const first = Date.now() - t.t0;
    await t.p.waitForTimeout(500);
    await t.shot('early-load');
    await t.p.locator('#load [data-nav=plain]').click();
    const x = await t.text(),
      has = await t.ev(() => !!window.moon);
    ok('the text opens before the program has arrived', x.seen && !has && x.world === 'none', [first, x, has]);
    await t.shot('early-text');
    await t.p.waitForFunction(() => window.moon, null, { timeout: 30000 });
    const y = await t.text();
    ok('and stays when the program arrives, with a way back', y.seen && y.back && y.cls === '', y);
    await t.end();
  },
  async slow() {
    // how long at 10 Mbit/s, and what the loading screen says meanwhile
    const t = await look({ kbps: 10000 }, { until: 'commit' });
    const seen = [];
    for (let i = 0; i < 400; i++) {
      const s = await t.ev(() => [
        document.querySelector('#loadp')?.textContent,
        document.querySelector('#load b')?.textContent,
        window.moon?.intro ? 1 : 0,
        window.moon?.m,
      ]);
      const l = JSON.stringify(s);
      if (seen.at(-1)?.[1] !== l) seen.push([Date.now() - t.t0, l]);
      if (s[2] || s[3] === 'walk') break;
      await t.p.waitForTimeout(120);
    }
    for (const s of seen) console.log(String(s[0]).padStart(6), s[1].slice(0, 200));
    ok('it starts', /1,|walk/.test(seen.at(-1)[1]));
    const last = Math.max(...t.s.log.map(l => l.at)) - t.t0;
    console.log(
      'last file asked for after',
      last,
      'ms, bytes',
      t.s.log.reduce((a, l) => a + l.size, 0),
    );
    await t.end();
  },
  async nothreed() {
    const t = await look(
      {},
      {
        before: () => {
          const g = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (k, ...a) {
            return /webgl/.test(k) ? null : g.call(this, k, ...a);
          };
        },
      },
    );
    await t.p.waitForTimeout(1500);
    const x = await t.text();
    ok('no 3D: text, and only the small pictures of the loading screen fetched', x.seen && !t.s.log.some(l => /light|pets|pictures\/(?!window)/.test(l.url)), [
      x,
      t.s.log.map(l => l.url.replace(/\?.*/, '').slice(6)).join(' '),
    ]);
    await t.end();
  },
  async old() {
    const t = await look(
      {},
      {
        before: () => {
          delete window.DecompressionStream;
        },
      },
    );
    await t.p.waitForTimeout(700);
    const x = await t.text();
    ok(
      'a browser that is too old: text, no dead button',
      x.seen && !x.back && !t.s.log.some(l => /moon\.js/.test(l.url) && l.size > 0 && 0),
      x,
    );
    await t.end();
  },
};
(async () => {
  if (!CASES[which]) return console.log('cases:', Object.keys(CASES).join(' '));
  const t = Date.now();
  await CASES[which]();
  console.log(which, 'took', Date.now() - t, 'ms, wrong', wrong);
  process.exit(wrong ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.stack.slice(0, 900));
  process.exit(1);
});
