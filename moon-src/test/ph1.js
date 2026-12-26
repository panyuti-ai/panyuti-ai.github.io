// phone, upright: room, panel, menu, outside
const { open } = require('./t.js');
(async () => {
  const t = await open({ w: 390, h: 844, dpr: 1.5, ctx: { hasTouch: true, isMobile: true }, store: { went: 1, met: 1 } });
  const { ev, go, pic, idle, act, p } = t;
  await go(0.6);
  await pic('p1', 7);
  await act('laptop', 0.8);
  await pic('p2', 1);
  await ev(() => moon.laptop.close());
  await idle();
  await go(0.8);
  await ev(() => {
    moon.place('porch');
  });
  await idle();
  await go(1.0);
  await pic('p3', 6);
  await ev(() => {
    moon.act('places');
  });
  await idle();
  await go(0.8);
  await pic('p4', 1);
  await ev(() => moon.ui.close());
  await idle();
  await go(0.8);
  await ev(() => {
    moon.outside.stars.enter();
  });
  await idle();
  await go(1.2);
  await pic('p5', 2);
  const w = await ev(() => ({
    sw: document.documentElement.scrollWidth,
    iw: innerWidth,
    small: [...document.querySelectorAll('#world button')]
      .filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden' && !b.closest('#tags'))
      .map(b => {
        const r = b.getBoundingClientRect();
        return [b.textContent.slice(0, 18), Math.round(r.width), Math.round(r.height), Math.round(r.left), Math.round(r.right)];
      })
      .filter(b => b[1] < 40 || b[2] < 40 || b[3] < 0 || b[4] > innerWidth),
  }));
  console.log('phone', JSON.stringify(w), 'problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 500));
  process.exit(1);
});
