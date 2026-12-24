// the write-ups: their lamps, reading by night, the path beside the text, every size of window, the links, and all of it without scripts
//   node test/write-ups.js [part of a file name]
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path');
const { pages } = require('./pages.js');
const SITE = path.join(__dirname, '../..');
const ALL = fs.readdirSync(SITE).filter(f => /-\d+\.html$/.test(f) && f.includes(process.argv[2] || ''));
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
  await p.waitForTimeout(2000);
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
  await p.waitForTimeout(1000);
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

async function sizes(b, url, name) {
  const p = await b.newPage();
  await p.goto(url);
  for (const [width, height] of SIZES) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(80);
    const no = await p.evaluate(() => {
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
      for (const e of document.querySelectorAll('.body > *, .path li, .meta > *')) {
        const r = e.getBoundingClientRect();
        if (r.width && (r.left < 0 || r.right > innerWidth + 0.5)) no.push('sticks out: ' + e.textContent.slice(0, 30));
      }
      return no;
    });
    is(`${name} ${width} x ${height}`, !no.length, no);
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

(async () => {
  const s = await pages(),
    b = await chromium.launch();
  is('there are write-ups', ALL.length > 0);
  await Promise.all(
    ALL.flatMap(f => {
      const [url, name] = [s.base + f, f.split('-')[0]];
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
