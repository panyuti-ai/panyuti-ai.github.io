// panels opened while sitting: nothing moves, and closing brings you back to the same seat
const { open } = require('./t.js');
(async () => {
  const phone = process.argv[2] === 'phone',
    t = await open({
      w: phone ? 390 : 1280,
      h: phone ? 844 : 760,
      store: { went: 1, met: 1 },
      ctx: phone ? { hasTouch: true, isMobile: true } : {},
    });
  const { ev, go, idle, pic } = t,
    say = (n, ok, x = '') => console.log(ok ? 'ok   ' : 'WRONG', n, x),
    k = phone ? 'sp' : 'sd';
  let i = 0;
  for (const [place, mode, what] of [
    ['rover', 'drive', 'things'],
    ['scope', 'scope', 'about'],
    ['chair', 'star', 'mail'],
    ['golf', 'golf', 'help'],
  ]) {
    await ev(p => {
      moon.place(p);
    }, place);
    await go(0.2);
    await idle();
    await go(phone ? 0.6 : 6);
    const a = await ev(() => [moon.m, ...moon.P.eye.toArray()]);
    await ev(w => {
      moon.act(w);
    }, what);
    await go(1.6);
    const b = await ev(() => [moon.m, ...moon.P.eye.toArray(), moon.ui.isOpen]);
    say(`${what} opens in ${mode}`, a[0] === mode && b[0] === mode && b[4] && Math.hypot(a[1] - b[1], a[3] - b[3]) < 0.3);
    await pic(k + i++, i === 1 ? 7 : 3);
    await ev(() => {
      document.getElementById('close').click();
    });
    await go(0.6);
    const c = await ev(() => [moon.m, moon.ui.isOpen]);
    say(`closing keeps you in ${mode}`, c[0] === mode && !c[1]);
  }
  // the message sent from the telescope starts the rocket
  await ev(() => {
    moon.place('scope');
  });
  await go(0.2);
  await idle();
  await go(0.5);
  await ev(() => {
    moon.act('mail');
  });
  await go(0.3);
  await ev(() => {
    document.getElementById('msg').value = 'Hi from the telescope';
    document.querySelector('#mailf button').click();
  });
  await go(4);
  say('rocket leaves after a message from the telescope', await ev(() => !!moon.outside.ship && !moon.outside.stars.scope));
  await pic(k + i++, 3);
  await idle(40);
  await go(0.5);
  say('and then you can walk again', ['walk', 'panel'].includes(await ev(() => moon.m)), await ev(() => moon.m));
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
