const { open } = require('./t.js');
(async () => {
  const t = await open(),
    { ev, go, idle, p } = t;
  const s = () =>
    ev(() =>
      [
        document.getElementById('world').className,
        getComputedStyle(document.getElementById('hero')).opacity,
        getComputedStyle(document.getElementById('dim'), '::after').opacity,
      ].join(' | '),
    );
  await go(0.5);
  console.log('start   ', await s());
  await ev(() => {
    moon.place('garden');
  });
  await go(0.2);
  await idle();
  await go(0.5);
  await p.waitForTimeout(1100);
  console.log('garden  ', await s());
  await p.keyboard.press('Digit3');
  await go(0.3);
  await idle();
  await p.waitForTimeout(1100);
  console.log('key 3   ', await s(), await ev(() => moon.P.area));
  await t.b.close();
  const u = await open();
  await u.go(0.5);
  await u.p.keyboard.press('Digit3');
  await u.go(0.6);
  await u.idle();
  await u.go(0.5);
  await u.p.waitForTimeout(1100);
  console.log(
    'key 3 at the very start',
    await u.ev(() =>
      [document.getElementById('world').className, getComputedStyle(document.getElementById('hero')).opacity, moon.P.area].join(' | '),
    ),
  );
  await u.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
