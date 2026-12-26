// phone sideways, tablet
const { open } = require('./t.js');
(async () => {
  let t = await open({ w: 844, h: 390, dpr: 1, ctx: { hasTouch: true, isMobile: true }, store: { went: 1, met: 1 } });
  await t.go(0.6);
  await t.pic('q1', 7);
  await t.act('laptop', 0.8);
  await t.pic('q2', 1);
  await t.ev(() => moon.laptop.close());
  await t.idle();
  await t.go(0.8);
  await t.ev(() => {
    moon.place('golf');
  });
  await t.idle();
  await t.go(1.5);
  await t.pic('q3', 6);
  console.log('sideways problems', t.bad.length);
  await t.b.close();
  t = await open({ w: 768, h: 1024, dpr: 1, ctx: { hasTouch: true, isMobile: true }, store: { went: 1, met: 1 } });
  await t.go(0.6);
  await t.pic('q4', 7);
  await t.ev(() => {
    moon.act('help');
  });
  await t.idle();
  await t.go(0.8);
  await t.pic('q5', 1);
  console.log('tablet problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 500));
  process.exit(1);
});
