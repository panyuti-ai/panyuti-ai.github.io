// the start of the page: 1. without 3D it is plain at once  2. a graphics card that is still thinking  3. what the loading screen says  4. a slow computer gets coarser pictures and one hint, and no film
const { OUT, ONE } = require('./where.js');
const { open } = require('./t.js'),
  { chromium } = require('playwright');
(async () => {
  let bad = 0;
  const say = (ok, ...a) => {
    if (!ok) bad++;
    console.log(ok ? 'ok   ' : 'WRONG', ...a);
  };
  const only = process.argv[2],
    part = n => !only || only === n;
  if (part('words')) {
    const t = await open({ w: 480, h: 270, nowait: true });
    const seen = [];
    const t0 = Date.now();
    for (;;) {
      const r = await t.ev(() => [
        document.querySelector('#loadp')?.textContent,
        window.moon?.m,
        document.querySelector('#load')?.classList.contains('gone'),
      ]);
      if (seen.at(-1)?.[1] !== r[0]) seen.push([Date.now() - t0, r[0]]);
      if (r[2] || Date.now() - t0 > 60000) break;
      await t.p.waitForTimeout(40);
    }
    // the first sentence is part of the page itself. on a busy computer it is gone before anybody can look
    const first = await t.ev(async () => /id="loadp">([^<]*)/.exec(await (await fetch('./')).text())[1]);
    say(first === 'Packing light…' && seen.length >= 3, 'loading screen says', JSON.stringify([first, ...seen]));
    say(
      !t.bad.filter(b => !/KHR_parallel/.test(b)).length,
      'no complaints',
      t.bad
        .filter(b => !/KHR_parallel/.test(b))
        .join(' | ')
        .slice(0, 300),
    );
    await t.b.close();
  }
  if (part('thinks')) {
    const b = await chromium.launch({
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
      }),
      p = await b.newPage({ viewport: { width: 480, height: 270 } }),
      err = [];
    p.on('pageerror', e => err.push(e.message));
    await p.addInitScript(() => {
      localStorage.setItem('moon.been', '1');
      const g = WebGL2RenderingContext.prototype,
        e = g.getExtension,
        q = g.getProgramParameter,
        at = new WeakMap();
      g.getExtension = function (n) {
        return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91b1 } : e.call(this, n);
      };
      window.__asked = 0;
      g.getProgramParameter = function (o, k) {
        if (k !== 0x91b1) return q.call(this, o, k);
        window.__asked++;
        if (!at.has(o)) at.set(o, performance.now());
        return performance.now() - at.get(o) > 4000;
      };
    });
    await p.goto(ONE);
    const t0 = Date.now();
    await p.waitForFunction(() => window.moon?.m === 'walk' && !document.querySelector('#load:not(.gone)'), null, { timeout: 90000, polling: 100 });
    const r = await p.evaluate(() => [window.__asked, moon.sc.r.info.programs.length]);
    say(
      r[0] > 0 && !err.length,
      'waits for a graphics card that thinks for 4 seconds: ready after',
      Date.now() - t0,
      'ms, asked',
      r[0],
      'times',
      err.join(' | ').slice(0, 200),
    );
    await b.close();
  }
  if (part('coarse')) {
    const b = await chromium.launch({
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
      }),
      p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    await p.addInitScript(() => {
      localStorage.setItem('moon.been', '1');
    });
    await p.goto(ONE);
    await p.waitForFunction(() => window.moon?.m === 'walk' && !document.querySelector('#load:not(.gone)'), null, { timeout: 90000, polling: 100 });
    const t0 = Date.now(),
      l = [];
    let hint = '';
    while (Date.now() - t0 < 40000) {
      const r = await p.evaluate(() => [moon.res, moon.sc.level, document.querySelector('#say').textContent]);
      if (l.at(-1)?.[1] !== r[0]) l.push([((Date.now() - t0) / 1000).toFixed(0) + 's', r[0], r[1]]);
      if (/Slow/.test(r[2])) hint = r[2];
      if (hint) break;
      await p.waitForTimeout(400);
    }
    say(l.at(-1)[1] === 0.5, 'this computer has no graphics card, so the pictures get coarser', JSON.stringify(l));
    say(!!hint, 'and says once:', hint || '(nothing)');
    await p.screenshot({ path: OUT + 'slow.png' });
    await b.close();
  }
  if (part('film')) {
    const b = await chromium.launch({
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
      }),
      p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    await p.goto(ONE);
    await p.waitForFunction(() => window.moon?.intro, null, { timeout: 90000, polling: 100 });
    const t0 = Date.now();
    await p.waitForFunction(() => moon.m === 'walk' && !moon.intro, null, { timeout: 90000, polling: 200 }).catch(() => 0);
    await p.waitForTimeout(2500);
    const r = await p.evaluate(() => [moon.m, !!moon.intro, moon.res, document.querySelector('#say').textContent]);
    say(
      r[0] === 'walk' && Date.now() - t0 < 32000 && /Slow/.test(r[3]),
      'first visit on a very slow computer: the film ends after',
      ((Date.now() - t0) / 1000).toFixed(0),
      's',
      JSON.stringify(r),
    );
    await b.close();
  }
  if (part('left')) {
    // a slow computer, and the page was closed in the middle of the first film. the next time there is no film to wait for
    const b = await chromium.launch({
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
      }),
      p = await b.newPage({ viewport: { width: 640, height: 360 } });
    await p.addInitScript(() => localStorage.setItem('moon.tired', '1'));
    await p.goto(ONE);
    await p.waitForFunction(() => window.moon && document.querySelector('#load')?.classList.contains('gone'), null, { timeout: 60000, polling: 50 });
    const r = await p.evaluate(() => [moon.m, !!moon.intro]);
    say(r[0] === 'walk' && !r[1], 'known to be slow, but never got to the end of the film: straight into the room', JSON.stringify(r));
    await b.close();
  }
  console.log('wrong', bad);
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 500));
  process.exit(1);
});
