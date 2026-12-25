// graphics cards that make trouble: one refuses a program, one draws nothing. and a normal one for comparison
const { ONE } = require('./where.js');
const { chromium } = require('playwright');
(async () => {
  let bad = 0;
  for (const [n, how, want] of [
    ['normal card, first visit', null, 'moon'],
    ['normal card, second visit', 'been', 'moon'],
    ['refuses one program', 'link', 'plain'],
    ['draws nothing', 'black', 'plain'],
    ['draws nothing, second visit', 'black been', 'plain'],
  ]) {
    const b = await chromium.launch({
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
      }),
      p = await b.newPage({ viewport: { width: 640, height: 360 } }),
      err = [];
    p.on('pageerror', e => err.push(e.message));
    await p.addInitScript(how => {
      how ||= '';
      if (/been/.test(how)) localStorage.setItem('moon.been', '1');
      const G = WebGL2RenderingContext.prototype;
      if (/link/.test(how)) {
        const q = G.getProgramParameter;
        let first = null;
        G.getProgramParameter = function (o, k) {
          if (k === 0x8b82) {
            first ||= o;
            if (o === first) return false;
          }
          return q.call(this, o, k);
        };
      }
      if (/black/.test(how))
        for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) G[f] = () => {};
    }, how);
    await p.goto(ONE);
    await p.waitForFunction(
      () => window.moon && (!document.documentElement.classList.contains('moon') || !document.querySelector('#load:not(.gone)')),
      null,
      { timeout: 90000, polling: 100 },
    );
    await p.waitForTimeout(600);
    const r = await p.evaluate(() => ({
      now: document.documentElement.classList.contains('moon') ? 'moon' : 'plain',
      note: document.querySelector('#nogl').hidden ? '' : document.querySelector('#nogl').textContent,
      back: !document.querySelector('#back').hidden,
      m: moon.m,
      intro: !!moon.intro,
    }));
    let after = '';
    if (want === 'plain') {
      await p.evaluate(() => document.querySelector('#back').click());
      await p.waitForTimeout(2500);
      after = await p.evaluate(() => [document.documentElement.classList.contains('moon') ? 'moon' : 'plain', moon.m].join(' '));
    }
    const ok = r.now === want && !err.length && (want === 'moon' || (/trouble/.test(r.note) && r.back && after === 'moon walk'));
    if (!ok) bad++;
    console.log(
      ok ? 'ok   ' : 'WRONG',
      n.padEnd(28),
      JSON.stringify(r),
      after && 'after the button: ' + after,
      err.join(' | ').slice(0, 300),
    );
    await b.close();
  }
  console.log('wrong', bad);
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 500));
  process.exit(1);
});
