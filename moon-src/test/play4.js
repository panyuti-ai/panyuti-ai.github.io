// pictures that were not looked at again after the last changes: golf, rover, places, small room
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const { ev, go, idle, pic, p } = t,
    say = (n, ok, x = '') => console.log(ok ? 'ok   ' : 'WRONG', n, x);
  await ev(() => {
    moon.place('golf');
  });
  await go(0.2);
  await idle();
  await go(1.3);
  await pic('ka', 7);
  await ev(() => {
    moon.space(true);
  });
  await go(0.55);
  await pic('kb', 1);
  await ev(() => {
    moon.space(false);
  });
  await go(2.6);
  await pic('kc', 2);
  await go(14);
  say('ball counts', await ev(() => !!moon.doneList.golf), await ev(() => String(moon.doneList.golf)));
  await pic('kd', 2);
  await ev(() => {
    moon.act('quit');
  });
  await go(0.2);
  await idle();
  await go(0.3);
  await ev(() => {
    moon.place('rover');
  });
  await go(0.2);
  await idle();
  await go(0.4);
  await idle();
  await go(0.6);
  say('driving', await ev(() => moon.m === 'drive'));
  await ev(() => {
    moon.P.keys = { f: true, run: true };
  });
  await go(4);
  await pic('ke', 5);
  await go(3);
  await pic('kf', 2);
  await ev(() => {
    moon.P.keys = {};
    moon.act('quit');
  });
  await go(0.2);
  await idle();
  await go(0.4);
  await ev(() => {
    moon.act('places');
  });
  await go(0.2);
  await idle();
  await go(0.4);
  await pic('kg', 4);
  await ev(() => moon.ui.close());
  await idle();
  await ev(() => {
    moon.place('desk');
  });
  await go(0.2);
  await idle();
  await go(0.3);
  await ev(() => {
    moon.goOut();
  });
  await go(3.2);
  await pic('kh', 5);
  await go(1.6);
  await pic('ki', 2);
  await go(1.4);
  await pic('kj', 2);
  await go(1.8);
  await pic('kk', 3);
  await go(1.4);
  await pic('kl', 3);
  await idle();
  await go(0.5);
  say('outside', await ev(() => moon.P.area === 'out' && moon.m === 'walk'));
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
