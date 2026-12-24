// the rover from its parking place: only W, nothing else
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const { ev, go, idle, pic } = t;
  await ev(() => {
    moon.place('porch');
  });
  await idle();
  await ev(() => {
    moon.P.stand(6.0, 11.5, 'out');
    moon.P.face([9.4, 0.7, 7], true);
  });
  await go(0.5);
  await pic('la', 7);
  await ev(() => {
    moon.place('rover');
  });
  await go(0.2);
  await idle();
  await go(0.3);
  await idle();
  await go(0.6);
  await pic('lb', 5);
  await ev(() => {
    moon.P.keys = { f: true, run: true };
  });
  const l = [];
  let air = 0;
  for (let i = 0; i < 24; i++) {
    await go(0.5);
    l.push(
      await ev(() => {
        const r = moon.outside.rover;
        return `${r.x.toFixed(0)},${r.z.toFixed(0)} ${(r.v * 3.6).toFixed(0)}km/h${r.fly ? ' air ' + r.air.toFixed(1) : ''}`;
      }),
    );
    if (i === 6) await pic('lc', 3);
    if (i === 13) await pic('ld', 3);
  }
  console.log(l.join(' | '));
  await pic('le', 3);
  console.log('best', await ev(() => moon.outside.rover.best), await ev(() => JSON.stringify(moon.doneList)), 'problems', t.bad.length);
  await ev(() => {
    moon.P.keys = {};
    moon.act('quit');
  });
  await go(0.2);
  await idle();
  await ev(() => {
    moon.place('golf');
  });
  await go(0.2);
  await idle();
  await go(1.3);
  await pic('lf', 4);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
