const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const { ev, go, idle, pic } = t;
  await ev(() => {
    moon.place('scope');
  });
  await go(0.2);
  await idle();
  await go(0.4);
  await idle();
  await go(1);
  await pic('ua', 5);
  await ev(() => {
    moon.P.zoom = 0.5;
  });
  await go(1.2);
  await pic('ub', 2);
  await ev(() => {
    moon.P.zoom = 1;
    moon.spots.find(s => s.id === 'tw').act();
  });
  await go(2.6);
  await pic('uc', 2);
  await ev(() => {
    moon.act('over');
  });
  await go(3.5);
  await pic('ud', 3);
  await ev(() => {
    moon.spots.find(s => s.id === 'tw').act();
  });
  await go(2.6);
  await pic('ue', 2);
  console.log(await ev(() => moon.P.fov.toFixed(1)));
  await ev(() => {
    moon.act('quit');
  });
  await go(0.2);
  await idle();
  await go(1);
  await pic('uf', 3);
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
