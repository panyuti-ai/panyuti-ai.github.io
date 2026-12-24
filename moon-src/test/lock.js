// the small room with its amber light, and the flag again
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const { ev, go, idle, pic } = t;
  await ev(() => {
    moon.goOut();
  });
  await go(0.4);
  for (let i = 0; i < 60; i++) {
    if (await ev(() => moon.sc.S.amber.value > 1.8)) break;
    await go(0.1);
  }
  await pic('ma', 7);
  await go(0.25);
  await pic('mb', 1);
  await idle();
  await ev(() => {
    localStorage.setItem('moon.ask', '"Why does nobody test this?"');
    const u = moon.outside.un;
    moon.P.stand(u.x + 6, u.z + 38, 'out');
    moon.P.yaw = moon.P.yawT = 0.15;
  });
  await go(1.5);
  await ev(() => {
    moon.act('plant');
  });
  await go(3);
  await ev(() => {
    const f = moon.outside.flagAt;
    moon.P.face([f[0], f[1] + 1.4, f[2]], true);
  });
  await go(0.3);
  await pic('mc', 5);
  await ev(() => {
    const f = moon.outside.flagAt;
    moon.P.stand(f[0] + 1, f[2] - 3.4, 'out');
    moon.P.face([f[0], f[1] + 1.5, f[2]], true);
  });
  await go(0.3);
  await pic('md', 3);
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
