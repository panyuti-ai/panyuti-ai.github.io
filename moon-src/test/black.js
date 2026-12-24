// why is the picture black after: chair, draw, quit, rover?
const { open } = require('./t.js');
(async () => {
  const t = await open({ w: 700, h: 480, store: { went: 1, met: 1 } });
  const { ev, go, idle, pic } = t;
  const st = n =>
    ev(n => {
      const P = moon.P;
      return (
        n +
        ' ' +
        JSON.stringify({
          lids: getComputedStyle(moon.lids).opacity,
          st: moon.lids.getAttribute('style'),
          mode: P.mode,
          pos: P.eye.toArray().map(v => +v.toFixed(1)),
          yaw: +P.yaw.toFixed(2),
          pitch: +P.pitch.toFixed(2),
          fov: P.fov,
          w: document.getElementById('world').className,
          exp: moon.sc.exp,
          day: moon.sc.t,
        })
      );
    }, n);
  await ev(() => {
    moon.place('chair');
  });
  await go(0.2);
  await idle();
  await go(1.5);
  console.log(await st('chair'));
  await ev(() => {
    moon.act('drawstar');
  });
  await go(0.6);
  console.log(await st('draw'));
  await ev(() => {
    moon.act('quit');
  });
  await go(0.2);
  await idle();
  console.log(await st('quit'));
  await pic('bk0', 6);
  await ev(() => {
    moon.place('rover');
  });
  await go(0.2);
  console.log(await st('rover 0'));
  await idle();
  console.log(await st('rover 1'));
  await go(0.7);
  await pic('bk1', 3);
  console.log(await st('rover'));
  await new Promise(r => setTimeout(r, 1500));
  await go(0.5);
  console.log(await st('rover later'));
  await pic('bk2', 3);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
