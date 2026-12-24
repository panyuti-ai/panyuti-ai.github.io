// boot prints and wheel marks
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const { ev, go, idle, pic } = t;
  await ev(() => {
    moon.place('porch');
  });
  await go(0.2);
  await idle();
  await ev(() => {
    moon.P.stand(8, -8, 'out');
    moon.P.face([8, 1.5, -40], true);
  });
  await go(0.3);
  await ev(() => {
    moon.P.keys = { f: true };
  });
  await go(5);
  await ev(() => {
    moon.P.keys = {};
  });
  await go(0.8);
  await ev(() => {
    const P = moon.P;
    P.face([P.pos.x + 0.1, -0.3, P.pos.z + 5.5], true);
  });
  await go(0.3);
  await pic('ya', 5);
  await ev(() => {
    const P = moon.P;
    P.face([P.pos.x + 0.05, -0.3, P.pos.z + 2.0], true);
  });
  await go(0.3);
  await pic('yb', 2);
  await ev(() => {
    moon.place('rover');
  });
  await go(0.2);
  await idle();
  await go(0.3);
  await idle();
  await ev(() => {
    moon.P.keys = { f: true };
  });
  await go(4);
  await ev(() => {
    moon.P.keys = { f: true, l: true };
  });
  await go(2.4);
  await ev(() => {
    moon.P.keys = { b: true };
  });
  await go(1.6);
  await ev(() => {
    moon.P.keys = {};
    moon.act('quit');
  });
  await go(0.2);
  await idle();
  await go(0.5);
  await ev(() => {
    const r = moon.outside.rover,
      P = moon.P,
      q = r.at(-1.9, 0, 3.2);
    P.stand(q.x, q.z, 'out');
    const l = r.at(0.2, 0, 7);
    P.face([l.x, -0.4, l.z], true);
  });
  await go(0.4);
  await pic('yc', 4);
  await ev(() => {
    const r = moon.outside.rover,
      P = moon.P,
      q = r.at(-3.6, 0, 1.2);
    P.stand(q.x, q.z, 'out');
    const l = r.at(0, 0.6, 0);
    P.face([l.x, l.y, l.z], true);
  });
  await go(0.4);
  await pic('yd', 3);
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
