// the page as one file, opened from a folder, first visit: film, room, telescope with the sharp Earth, plain page
const { OUT, ONE } = require('./where.js');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    p = await b.newPage({ viewport: { width: 1000, height: 600 } });
  const bad = [];
  p.on('pageerror', e => bad.push('ERR ' + e.message));
  p.on('console', m => m.type() === 'error' && bad.push(m.text().slice(0, 300)));
  p.on('request', r => {
    if (!/^(file|data|blob):/.test(r.url())) bad.push('ASKS THE NET ' + r.url());
  });
  await p.goto(ONE);
  await p.waitForFunction(() => window.moon && !document.querySelector('#load:not(.gone)'), null, { timeout: 90000, polling: 300 });
  console.log('film runs', await p.evaluate(() => !!moon.intro));
  await p.evaluate(() => {
    moon.fixed = true;
    moon.res = 0.25;
    moon.size();
    moon.cine.skip();
  });
  await p.waitForFunction(() => moon.m === 'walk' && !moon.intro, null, { timeout: 60000, polling: 300 });
  console.log('room');
  await p.evaluate(() => {
    moon.place('scope');
  });
  await p.waitForFunction(() => moon.m === 'scope' && !moon.cine.busy, null, { timeout: 120000, polling: 300 });
  await p.waitForTimeout(6000);
  await p.evaluate(() => {
    moon.res = 1;
    moon.size();
  });
  await p.waitForTimeout(3000);
  await p.screenshot({ path: OUT + 'one-scope.png' });
  console.log('telescope');
  await p.evaluate(() => {
    document.querySelector('[data-nav=plain]').click();
  });
  await p.waitForTimeout(500);
  console.log('plain', await p.evaluate(() => document.querySelector('#plain').offsetHeight));
  console.log('problems', bad.length, bad.slice(0, 4).join(' | '));
  await b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 500));
  process.exit(1);
});
