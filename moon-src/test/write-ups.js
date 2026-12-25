// the write-ups: their lamps, reading by night, the path beside the text, every size of window, the links, and all of it without scripts
//   node test/write-ups.js 0       every third page, beginning with this one: 0, 1 or 2
//   node test/write-ups.js walk    from lamp to lamp, and what you see at an address that does not exist
//   node test/write-ups.js kueue   only the pages with this in their name
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path');
const { pages } = require('./pages.js');
const SITE = path.join(__dirname, '../..');
const [which = ''] = process.argv.slice(2);
const ALL = fs
  .readdirSync(SITE)
  .filter(f => /-\d+\.html$/.test(f))
  .filter((f, i) => (/^[012]$/.test(which) ? i % 3 === +which : f.includes(which)));
const SIZES = [
  ...[[320, 568], [360, 640], [393, 740], [640, 900], [641, 900], [768, 1024], [820, 1180], [844, 390]], // prettier-ignore
  ...[[1024, 768], [1099, 700], [1100, 700], [1280, 720], [1920, 911], [2560, 1300]], // prettier-ignore
];
let bad = 0;
const is = (what, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'ok   ' : 'WRONG', what, more === '' ? '' : JSON.stringify(more));
};

async function lamps(b, url, name) {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } }),
    p = await c.newPage(),
    wrong = [];
  p.on('console', m => m.type() === 'error' && wrong.push(m.text()));
  p.on('pageerror', e => wrong.push(e.message));
  p.on('response', r => r.status() >= 400 && wrong.push(r.status() + ' ' + r.url()));
  await p.goto(url);
  const now = () =>
    p.evaluate(() => ({
      night: document.documentElement.classList.contains('night'),
      pressed: document.querySelector('.switch').ariaPressed,
      light: +getComputedStyle(document.querySelector('.glow img')).opacity,
      page: getComputedStyle(document.body).backgroundColor,
    }));
  // it comes on by itself, a moment after the page
  await p
    .waitForFunction(() => +getComputedStyle(document.querySelector('.glow img')).opacity === 1, null, { timeout: 9000 })
    .catch(() => {});
  const day = await now();
  is(name + ' starts with the lamp on', !day.night && day.pressed === 'true' && day.light === 1, day);
  // the lamp in the picture, clicked where its light is. only the sky is compared: the hill below it is the page, which changes too
  const sky = await p.locator('.sky').boundingBox(),
    clip = { ...sky, height: sky.height - 90 },
    lit = await p.screenshot({ clip });
  const box = await p.locator('.switch').boundingBox(),
    at = [box.x + box.width / 2, box.y + box.height / 2];
  await p.mouse.click(...at);
  await p.mouse.move(5, 5);
  await p
    .waitForFunction(() => +getComputedStyle(document.querySelector('.glow img')).opacity === 0, null, { timeout: 9000 })
    .catch(() => {});
  await p.waitForTimeout(300);
  const night = await now();
  is(name + ' lamp off, page dark', night.night && night.pressed === 'false' && night.light === 0 && night.page !== day.page, night);
  const dark = await p.screenshot({ clip }),
    middle = await p.evaluate(
      async ([a, b]) => {
        const [A, B] = await Promise.all(
          [a, b].map(async s => {
            const i = new Image();
            i.src = 'data:image/png;base64,' + s;
            await i.decode();
            const c = new OffscreenCanvas(i.width, i.height),
              g = c.getContext('2d');
            g.drawImage(i, 0, 0);
            return g.getImageData(0, 0, i.width, i.height);
          }),
        );
        let [x, y, n] = [0, 0, 0];
        for (let i = 0; i < A.data.length; i += 4)
          if (A.data[i] - B.data[i] > 90) [x, y, n] = [x + ((i / 4) % A.width), y + Math.floor(i / 4 / A.width), n + 1];
        return [x / n, y / n, n];
      },
      [lit, dark].map(s => s.toString('base64')),
    );
  is(name + ' you click where the light is', Math.hypot(middle[0] - at[0], middle[1] - at[1]) < 14, {
    light: middle.map(Math.round),
    click: at.map(Math.round),
  });
  await p.reload({ waitUntil: 'commit' });
  await p.waitForFunction(() => document.body);
  is(name + ' still off after coming back', (await p.evaluate(() => document.documentElement.className)).includes('night'));
  await p.waitForLoadState();
  await p.keyboard.press('Control+l');
  is(name + ' Ctrl and L is not for us', (await now()).night);
  await p.keyboard.press('l');
  is(name + ' L switches it on again', !(await now()).night);
  await p.reload();
  is(name + ' and it stays on', !(await now()).night);
  // the lamps of the headings
  const small = () =>
    p.evaluate(() => ({
      heads: [...document.querySelectorAll('h2 .n')].map(n => +n.classList.contains('lit')).join(''),
      path: [...document.querySelectorAll('.path a')].map(n => +n.classList.contains('lit')).join(''),
      here: [...document.querySelectorAll('.path a')].findIndex(a => a.hasAttribute('aria-current')),
    }));
  const first = await small(),
    all = first.heads.length;
  is(name + ' at first no small lamp is lit', /^0+$/.test(first.heads) && first.heads === first.path && first.here === -1, first);
  await p.locator('.path a').nth(2).click();
  await p.waitForTimeout(1600);
  const third = await small(),
    top = await p.evaluate(() => document.querySelectorAll('h2')[2].getBoundingClientRect().top);
  is(
    name + ' the path leads to the third heading',
    third.here === 2 && /^1110*$/.test(third.heads) && third.heads === third.path && top > 0 && top < 90,
    { ...third, top },
  );
  await p.keyboard.press('End');
  await p.waitForTimeout(1800);
  const last = await small();
  is(name + ' at the end all are lit', last.heads === '1'.repeat(all) && last.path === last.heads && last.here === all - 1, last);
  is(name + ' nothing went wrong on the way', !wrong.length, wrong);
  // the lamp works from the keyboard too
  await p.keyboard.press('Home');
  await p.locator('.switch').focus();
  await p.keyboard.press('Enter');
  is(name + ' Enter on the lamp', (await now()).night);
  await c.close();
}

// what is wrong in another size of window. the picture sometimes follows a few frames later than the rest, so only what stays wrong counts
async function fit(p, [width, height], look) {
  await p.setViewportSize({ width, height });
  let no;
  for (let i = 0; i < 6; i++) {
    await p.waitForTimeout(i ? 250 : 80);
    no = await p.evaluate(look);
    if (!no.length) break;
  }
  return no;
}

async function sizes(b, url, name) {
  const p = await b.newPage();
  await p.goto(url);
  for (const size of SIZES) {
    const no = await fit(p, size, () => {
      const box = s => document.querySelector(s).getBoundingClientRect(),
        [top, kicker, h1, sky, lamp, meta] = ['.top nav', '.kicker', 'h1', '.sky', '.switch', '.meta'].map(box),
        no = [];
      if (document.documentElement.scrollWidth > innerWidth) no.push('scrolls sideways');
      if (kicker.top < top.bottom - 6) no.push('the title runs into the top line');
      if (h1.bottom > sky.bottom - Math.min(84, Math.max(34, innerWidth * 0.05))) no.push('the title reaches the hill');
      if (h1.right > innerWidth - 10) no.push('the title is too wide');
      if (lamp.left < 0 || lamp.right > innerWidth + lamp.width / 4 || lamp.bottom > sky.bottom) no.push('the lamp is not in the picture');
      if (Math.min(lamp.width, lamp.height) < 24) no.push('the lamp is too small to hit');
      if (
        lamp.left < h1.left + h1.width * 0.98 &&
        lamp.top < h1.bottom &&
        lamp.left < document.querySelector('h1 em').getBoundingClientRect().right
      )
        no.push('the lamp is behind the title');
      if (meta.top < sky.bottom) no.push('the text starts in the picture');
      for (const e of document.querySelectorAll('.near:not(.house)')) {
        const [r, i, css] = [
            e.getBoundingClientRect(),
            e.querySelector('img').getBoundingClientRect(),
            getComputedStyle(e.querySelector('img')),
          ],
          [x, y] = [
            i.left + (i.width * parseFloat(css.getPropertyValue('--x'))) / 100,
            i.top + (i.height * parseFloat(css.getPropertyValue('--y'))) / 100,
          ];
        if (x < r.left + 30 || x > r.right - 30 || y < r.top + 20 || y > r.bottom - 20) no.push('the next lamp is not in its picture');
        if (i.left > r.left + 0.5 || i.right < r.right - 0.5 || i.top > r.top + 0.5 || i.bottom < r.bottom - 0.5)
          no.push('the next picture has a gap');
      }
      for (const e of document.querySelectorAll('.body > *, .path li, .meta > *, .walk a > *')) {
        const r = e.getBoundingClientRect();
        if (r.width && (r.left < 0 || r.right > innerWidth + 0.5)) no.push('sticks out: ' + e.textContent.slice(0, 30));
      }
      return no;
    });
    is(`${name} ${size.join(' x ')}`, !no.length, no);
  }
  await p.close();
}

async function links(b, url, name, base) {
  const c = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 720 } }),
    p = await c.newPage();
  await p.goto(url);
  const plain = await p.evaluate(() => ({
    lamp: document.querySelector('.switch').hidden,
    small: getComputedStyle(document.querySelector('h2 .n')).backgroundImage.includes('radial'),
  }));
  is(name + ' without scripts: no switch, and all lamps are lit', plain.lamp && plain.small, plain);
  const found = await p.evaluate(() => ({
    links: [...document.querySelectorAll('[href], [src], [srcset]')].map(e => e.href || e.src || e.srcset),
    shared: [...document.querySelectorAll('[property="og:image"], [property="og:url"], [rel=canonical]')].map(e => e.content || e.href),
    outside: [...document.querySelectorAll('a[href^="http"]')].map(a => a.href).filter(h => !h.startsWith('https://github.com/')),
    ids: [...document.querySelectorAll('a[href^="#"]')].filter(a => !document.getElementById(a.hash.slice(1))).map(a => a.hash),
  }));
  const own = [
      ...found.links.map(l => new URL(l, url).href).filter(l => l.startsWith(base)),
      ...found.shared.map(l => l.replace('https://panyuti-ai.github.io/', base)),
    ],
    dead = [];
  for (const l of new Set(own)) if ((await p.request.get(l)).status() !== 200) dead.push(l);
  is(`${name} ${new Set(own).size} links on this site`, !dead.length && !found.ids.length && !found.outside.length, [
    ...dead,
    ...found.ids,
    ...found.outside,
  ]);
  await c.close();
}

// every fix that was merged is a lamp, and the arrow keys walk from one to the next, in the order in which they stand on the Moon
async function walk(b, base) {
  const { fix } = JSON.parse(fs.readFileSync(path.join(SITE, 'moon/facts.json'), 'utf8')),
    way = fix.filter(f => f.when && !f.wait).sort((a, b) => Date.parse(a.when + ' UTC') - Date.parse(b.when + ' UTC')),
    stops = way.map(f => f.more);
  is(
    'every merged fix has its page',
    stops.every(f => f && fs.existsSync(path.join(SITE, f))),
    stops,
  );
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } }),
    p = await c.newPage(),
    wrong = [],
    here = () => p.url().slice(base.length);
  // these keys come faster than a person. then Chromium now and then opens the page without the walk, and says so
  p.on('pageerror', e => /^Transition was aborted/.test(e.message) || wrong.push(e.message));
  p.on('response', r => r.status() >= 400 && wrong.push(r.status() + ' ' + r.url()));
  const press = async (key, to) => {
    await p.keyboard.press(key);
    await p.waitForURL(base + to, { timeout: 5000 }).catch(() => {});
    await p.waitForLoadState();
    return here();
  };
  await p.goto(base + stops[0]);
  const seen = [here()];
  for (const to of [...stops.slice(1), '#open-source']) seen.push(await press('ArrowRight', to));
  is('to the right, lamp after lamp, then the list', seen.join() === [...stops, '#open-source'].join(), seen);
  await p.goto(base + stops.at(-1));
  const back = [here()];
  for (const to of [...stops.slice(0, -1).reverse(), '']) back.push(await press('ArrowLeft', to));
  is('to the left, all the way home', back.join() === [...stops].reverse().join() + ',', back);
  // what you see at the end of a page, and what the keys must not do
  await p.goto(base + stops[4]);
  await p.locator('.walk').scrollIntoViewIfNeeded();
  const cards = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('.walk a')].map(a => [+getComputedStyle(a.querySelector('.glow img')).opacity, a.innerText.trim()]),
    );
  const dark = await cards();
  await p.locator('.walk a').nth(1).hover();
  await p.waitForTimeout(600);
  const lit = await cards();
  is('a lamp beside this one comes on when you point at it', `${dark.map(x => x[0])} ${lit.map(x => x[0])}` === '0,0 0,1', lit);
  is(
    'and says where it leads',
    dark[0][1].includes(`Previous lamp, ${way[3].name}`) && dark[1][1].includes(`Next lamp, ${way[5].name}`),
    dark,
  );
  for (const key of ['Control+ArrowRight', 'Alt+Shift+ArrowRight', 'Shift+ArrowLeft']) await p.keyboard.press(key);
  await p.locator('pre').first().click();
  await p.locator('pre').first().focus();
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(400);
  is('the keys do nothing else', here() === stops[4], here());
  is('nothing went wrong on the way', !wrong.length, wrong);
  await c.close();
}

// an address that does not exist, also a deep one
async function lost(b, s) {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion }),
      p = await c.newPage(),
      real = () => p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.real')).getPropertyValue('--grown')));
    s.log.length = 0;
    const answer = await p.goto(s.base + 'no/such/page.html'),
      first = await real();
    await p.waitForTimeout(3800);
    is(
      `lost, motion ${reducedMotion}`,
      answer.status() === 404 && first === (reducedMotion === 'reduce' ? 90 : 0) && (await real()) === 90,
      first,
    );
    const missing = s.log.filter(x => x.code >= 400).map(x => x.url);
    is('only that page is missing', missing.join() === '/no/such/page.html', missing);
    for (const size of SIZES) {
      const no = await fit(p, size, () => {
        const [door, text, nav, first] = ['.door', '.sky > p:last-child', '.top nav', '.kicker'].map(x =>
            document.querySelector(x).getBoundingClientRect(),
          ),
          no = [];
        if (document.documentElement.scrollWidth > innerWidth) no.push('scrolls sideways');
        if (document.documentElement.scrollHeight > innerHeight + 1 && innerHeight > 480) no.push('scrolls');
        if (door.left < 0 || door.right > innerWidth || door.width < 60) no.push('the door is not in the picture');
        if (text.bottom > door.top + 6 && innerHeight > 480) no.push('the text runs into the door');
        if (first.top < nav.bottom - 2) no.push('the title runs into the top line');
        return no;
      });
      is(`lost ${size.join(' x ')}`, !no.length, no);
    }
    await p.locator('.door').click();
    await p.waitForURL(s.base);
    is('the door leads home', p.url() === s.base);
    await c.close();
  }
}

// the list of all pages, for search engines
async function list(b, base) {
  const p = await b.newPage(),
    read = async f => (await p.request.get(base + f)).text(),
    all = [...(await read('sitemap.xml')).matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]),
    site = 'https://panyuti-ai.github.io/',
    pages = ['', ...fs.readdirSync(SITE).filter(f => /-\d+\.html$/.test(f))].map(f => site + f);
  is('sitemap.xml has every page', all.toSorted().join() === pages.toSorted().join(), all.length);
  is('robots.txt knows about it', (await read('robots.txt')).includes(`Sitemap: ${site}sitemap.xml`));
  await p.close();
}

(async () => {
  const s = await pages(),
    b = await chromium.launch();
  if (which === 'walk') await Promise.all([walk(b, s.base), list(b, s.base)]).then(() => lost(b, s));
  else is('there are write-ups', ALL.length > 0);
  await Promise.all(
    ALL.flatMap(f => {
      const [url, name] = [s.base + f, f.replace('.html', '')];
      return [lamps(b, url, name), sizes(b, url, name), links(b, url, name, s.base)];
    }),
  );
  await b.close();
  s.close();
  console.log(bad ? bad + ' WRONG' : 'all fine');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
