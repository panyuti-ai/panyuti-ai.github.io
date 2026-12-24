// every size a screen can have: nothing may stick out, nothing may be cut off
const { open } = require('./t.js');
(async () => {
  const jobs = [
      [360, 740, 1],
      [400, 800, 1],
      [700, 900, 0],
      [844, 390, 1],
      [900, 700, 0],
      [1100, 768, 0],
      [1366, 640, 0],
      [1920, 1080, 0],
    ],
    mine = jobs.filter((_, i) => i % 4 === +process.argv[2]);
  for (const [w, h, touch] of mine) {
    const t = await open({ w, h, store: { went: 1, met: 1 }, ctx: touch ? { hasTouch: true, isMobile: true } : {} });
    const { ev, go, idle, pic } = t;
    const look = n =>
      ev(n => {
        const W = innerWidth,
          H = innerHeight,
          bad = [];
        for (const e of document.querySelectorAll('#world button, #world a, #world input, #hero, #hint, #say, #panel h2')) {
          const s = getComputedStyle(e),
            r = e.getBoundingClientRect();
          if (s.visibility === 'hidden' || !r.width || +s.opacity < 0.05 || e.closest('.tag') || e.classList.contains('skip')) continue;
          if (e.closest('#body')) {
            if (r.left < -1 || r.right > W + 1) bad.push('wide ' + (e.textContent || e.id).trim().slice(0, 20));
            continue;
          }
          if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)
            bad.push('out ' + (e.textContent || e.id).trim().slice(0, 20) + ` ${r.left | 0},${r.top | 0},${r.right | 0},${r.bottom | 0}`);
          if (/BUTTON|^A$/.test(e.tagName) && (r.height < 24 || r.width < 24))
            bad.push('small ' + (e.textContent || e.id).trim().slice(0, 20) + ` ${r.width | 0}x${r.height | 0}`);
        }
        const top = [...document.querySelectorAll('#top > *, #bar > *, #hint, #hero')]
          .filter(e => {
            const s = getComputedStyle(e);
            return s.visibility !== 'hidden' && +s.opacity > 0.05 && e.getBoundingClientRect().width;
          })
          .map(e => [e, e.getBoundingClientRect()]);
        for (let i = 0; i < top.length; i++)
          for (let j = i + 1; j < top.length; j++) {
            const a = top[i][1],
              b = top[j][1];
            if (top[i][0].contains(top[j][0]) || top[j][0].contains(top[i][0])) continue;
            if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1)
              bad.push(
                'over ' +
                  (top[i][0].id || top[i][0].textContent.trim().slice(0, 12)) +
                  ' / ' +
                  (top[j][0].id || top[j][0].textContent.trim().slice(0, 12)),
              );
          }
        if (document.documentElement.scrollWidth > W) bad.push('page wider: ' + document.documentElement.scrollWidth);
        return n + ': ' + (bad.length ? 'WRONG ' + bad.join(' | ') : 'ok');
      }, n);
    const out = [w + 'x' + h];
    await go(1.2);
    await pic(`w${w}x${h}a`, 3);
    out.push(await look('room'));
    const to = async (k, n = k) => {
      await ev(k => {
        moon.place(k);
      }, k);
      await go(0.2);
      await idle();
      await go(0.7);
      out.push(await look(n));
    };
    await to('egg');
    await ev(() => {
      moon.act('quit');
      moon.back?.();
    });
    await go(0.2);
    await idle();
    await to('porch');
    await to('scope');
    await ev(() => {
      moon.back();
    });
    await go(0.2);
    await idle();
    await to('chair');
    await pic(`w${w}x${h}b`, 3);
    await ev(() => {
      moon.act('drawstar');
    });
    await go(0.6);
    out.push(await look('draw'));
    await pic(`w${w}x${h}c`, 2);
    await ev(() => {
      moon.act('quit');
    });
    await go(0.2);
    await idle();
    await to('rover');
    await pic(`w${w}x${h}d`, 3);
    console.log(out.join('\n    '));
    await t.b.close();
  }
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
