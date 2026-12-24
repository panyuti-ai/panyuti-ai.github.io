const { open } = require('./t.js');
(async () => {
  const t = await open();
  console.log(
    'ready',
    t.ready,
    'ms',
    await t.ev(() => [moon.m, moon.W, moon.H, document.documentElement.className, moon.spots.length].join(' ')),
  );
  await t.go(1);
  await t.pic('p-home');
  await t.b.close();
})();
