// flag with an own question, the door that leads home, the swing
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const { ev, go, idle, pic, p } = t,
    say = (n, ok, x = '') => console.log(ok ? 'ok   ' : 'WRONG', n, x);
  await ev(() => {
    moon.place('edge');
  });
  await idle();
  await go(0.6);
  await ev(() => {
    const u = moon.outside.un;
    moon.P.stand(u.x + 6, u.z + 38, 'out');
    moon.P.yaw = moon.P.yawT = 0.15;
  });
  await go(1.5);
  say('button to plant', await ev(() => !!document.querySelector('#bar [data-id=plant]')));
  await ev(() => {
    moon.act('plant');
  });
  await go(0.4);
  say('asks for the question', await ev(() => /on your flag/.test(moon.ui.head.textContent)));
  await pic('fa', 5);
  await p.fill('#qq', 'Why does nobody test this?');
  await p.press('#qq', 'Enter');
  await go(3.5);
  say('flag stands', await ev(() => !!moon.outside.flagAt));
  say('question kept', await ev(() => localStorage.getItem('moon.ask') === '"Why does nobody test this?"'));
  await ev(() => {
    const f = moon.outside.flagAt;
    moon.P.face([f[0], f[1] + 1.4, f[2]], true);
  });
  await go(0.3);
  await pic('fb', 3);
  await ev(() => {
    const d = moon.outside.items.door;
    moon.P.stand(d.x + 1.5, d.z + 5, 'out');
    moon.P.face([d.x, d.y + 1.3, d.z], true);
  });
  await go(5.5);
  say('door is built', await ev(() => moon.outside.items.door.k >= 1));
  await pic('fc', 3);
  await ev(() => {
    moon.spots.find(s => s.id === 'fdoor').act();
  });
  await go(0.2);
  await idle();
  await go(0.5);
  say('door leads home', await ev(() => moon.P.area === 'room' && moon.m === 'walk'));
  await ev(() => {
    moon.place('edge');
  });
  await idle();
  await ev(() => {
    const s = moon.outside.items.swing;
    moon.P.stand(s.x + 1, s.z + 5, 'out');
    moon.P.face([s.x, s.y + 2, s.z], true);
  });
  await go(5);
  await pic('fd', 3);
  await ev(() => {
    moon.spots.find(s => s.id === 'swing').act();
  });
  await go(0.2);
  await idle();
  await ev(() => {
    moon.space(true);
  });
  let top = 0;
  for (let i = 0; i < 22; i++) {
    await go(1);
    top = Math.max(top, await ev(() => Math.abs(moon.outside.sa)));
  }
  say('swings high', top > 0.7, (top * 57.3).toFixed(0) + ' degrees');
  await pic('fe', 3);
  await ev(() => {
    moon.space(false);
    moon.act('quit');
  });
  await go(0.4);
  let air = 0;
  for (let i = 0; i < 40; i++) {
    if (!(await ev(() => moon.P.air))) break;
    await go(0.2);
    air += 0.2;
  }
  say('jumps off and lands', await ev(() => moon.m === 'walk' && !moon.P.air), air.toFixed(1) + ' s in the air');
  await p.reload();
  await p.waitForFunction(() => window.moon?.m === 'walk' && !document.querySelector('#load:not(.gone)'), null, { timeout: 60000 });
  await go(0.3);
  say('flag is still there after a reload', await ev(() => !!moon.outside.flagAt));
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
