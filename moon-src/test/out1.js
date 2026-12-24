// straight out of the door: W and nothing else
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const { ev, go, idle, pic } = t;
  await ev(() => {
    moon.goOut();
  });
  await go(0.4);
  await idle(80);
  await go(0.4);
  await pic('oa', 7);
  await ev(() => {
    moon.P.keys = { f: true };
  });
  const l = [];
  for (let i = 0; i < 9; i++) {
    await go(0.5);
    l.push(await ev(() => `${moon.P.pos.x.toFixed(1)},${moon.P.pos.y.toFixed(2)},${moon.P.pos.z.toFixed(1)}`));
    if (i === 2) await pic('ob', 3);
  }
  console.log(l.join(' | '));
  await pic('oc', 3);
  await ev(() => {
    moon.P.keys = {};
    moon.P.stand(8.6, -2, 'out');
    moon.P.face([6, 1, 3], true);
  });
  await go(0.3);
  await pic('od', 4);
  await ev(() => {
    moon.P.stand(6.2, 0.8, 'out');
    moon.P.face([6.2, 1, 5], true);
    moon.P.keys = { f: true };
  });
  const y = [];
  for (let i = 0; i < 26; i++) {
    await go(0.05);
    y.push(await ev(() => moon.P.eye.y.toFixed(2)));
  }
  console.log('eye height going up the porch', y.join(' '));
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
