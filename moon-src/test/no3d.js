// a browser without 3D: how long until the plain page is there, and what does it say?
const { OUT } = require('./where.js');
const { chromium } = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  path = require('path');
(async () => {
  const s = http.createServer((q, r) => {
    const f = path.join(OUT, path.basename(q.url.split(/[?#]/)[0]) || 'index.html');
    fs.readFile(f, (e, d) => {
      r.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'image/webp' });
      r.end(e ? '' : d);
    });
  });
  await new Promise(k => s.listen(0, '127.0.0.1', k));
  let bad = 0;
  for (const [n, args] of [
    ['3D switched off', ['--disable-3d-apis']],
    ['no graphics card, no replacement', ['--disable-gpu', '--disable-software-rasterizer']],
  ]) {
    const b = await chromium.launch({ args }),
      p = await b.newPage({ viewport: { width: 1200, height: 700 } }),
      err = [];
    p.on('pageerror', e => err.push(e.message));
    const t0 = Date.now();
    await p.goto(`http://127.0.0.1:${s.address().port}/`);
    const shown = Date.now() - t0;
    let t = null;
    try {
      await p.waitForFunction(() => !document.documentElement.classList.contains('moon'), null, { timeout: 60000, polling: 50 });
      t = Date.now() - t0;
    } catch {
      bad++;
    }
    const r = await p.evaluate(() => ({
      note: document.querySelector('#nogl').hidden ? null : document.querySelector('#nogl').textContent,
      back: !document.querySelector('#back').hidden,
      high: document.querySelector('#plain').offsetHeight,
      load: (e => (e ? getComputedStyle(e).display + ' ' + getComputedStyle(e).visibility : 'gone'))(document.querySelector('#load')),
    }));
    const slow = t === null || t - shown > 700;
    if (slow) bad++;
    console.log(slow ? 'SLOW ' : 'ok   ', n, '| page there', shown, 'ms | plain after', t, 'ms', JSON.stringify(r), 'errors', err.length);
    await p.screenshot({ path: OUT + 'no3d.png' });
    await b.close();
  }
  s.close();
  console.log('wrong', bad);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 400));
  process.exit(1);
});
