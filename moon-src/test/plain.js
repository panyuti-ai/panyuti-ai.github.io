// the plain page: wide, narrow, without scripts, without 3D
const { OUT } = require('./where.js');
const { open } = require('./t.js');
const { chromium } = require('playwright');
const D = OUT;
(async () => {
  let t = await open({ hash: '#plain', nowait: true });
  const p = t.p;
  await p.waitForTimeout(900);
  await p.screenshot({ path: D + 'n1.png' });
  await p.screenshot({ path: D + 'n1full.png', fullPage: true });
  console.log(
    'plain wide',
    JSON.stringify(
      await p.evaluate(() => ({
        cls: document.documentElement.className,
        h: document.documentElement.scrollHeight,
        over: document.documentElement.scrollWidth - innerWidth,
        back: !document.querySelector('#back').hidden,
      })),
    ),
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => {
    document.querySelector('#kueue').open = true;
    document.querySelector('#kueue').scrollIntoView();
  });
  await p.waitForTimeout(200);
  await p.screenshot({ path: D + 'n2.png' });
  console.log('narrow over', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  const base = t.base;
  await p.goto(base + 'index.html#kueue');
  await p.waitForTimeout(500);
  console.log(
    'deep link',
    await p.evaluate(() => [
      document.documentElement.className,
      document.querySelector('#kueue').open,
      Math.round(document.querySelector('#kueue').getBoundingClientRect().top),
    ]),
  );
  const c = await t.b.newContext({ javaScriptEnabled: false, viewport: { width: 1000, height: 700 } }),
    q = await c.newPage();
  await q.goto(base + 'index.html');
  await q.waitForTimeout(400);
  await q.screenshot({ path: D + 'n3.png' });
  await c.close();
  await t.b.close();
  const b = await chromium.launch(),
    http = require('http'),
    fs = require('fs'),
    s = http
      .createServer((a, r) => {
        r.writeHead(200, { 'content-type': 'text/html' });
        r.end(fs.readFileSync(D + 'index.html'));
      })
      .listen(0, '127.0.0.1');
  await new Promise(r => s.on('listening', r));
  const g = await b.newPage({ viewport: { width: 1000, height: 700 } });
  await g.addInitScript(() => {
    const o = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...a) {
      return /webgl/.test(k) ? null : o.call(this, k, ...a);
    };
  });
  await g.goto(`http://127.0.0.1:${s.address().port}/`);
  await g.waitForFunction(() => !document.documentElement.classList.contains('moon'), null, { timeout: 40000 });
  await g.waitForTimeout(300);
  await g.screenshot({ path: D + 'n4.png' });
  console.log('no 3D', await g.evaluate(() => document.querySelector('#nogl').textContent));
  await b.close();
  s.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 500));
  process.exit(1);
});
