// reduced motion: nothing may fly, nothing may bob
const { open } = require('./t.js');
(async () => {
  const t = await open({ ctx: { reducedMotion: 'reduce' }, store: { been: 0 } });
  const { ev, go, idle, pic, act } = t,
    say = (n, ok, x = '') => console.log(ok ? 'ok   ' : 'WRONG', n, x);
  say('calm is on by itself', await ev(() => moon.P.calm));
  say('no opening flight', await ev(() => moon.m === 'walk' && !moon.intro));
  await go(1);
  const track = async (fn, s = 6) =>
    ev(
      async ([src, s]) => {
        const f = eval(src),
          P = moon.P;
        let last = P.eye.clone(),
          moved = 0,
          turns = 0,
          y = P.yaw,
          cuts = 0;
        f();
        for (let i = 0; i < s * 30; i++) {
          await window.go(1 / 30);
          const d = P.eye.distanceTo(last);
          if (d > 0.5) cuts++;
          else moved += d;
          last = P.eye.clone();
        }
        return { moved: +moved.toFixed(2), cuts, m: moon.m };
      },
      [fn.toString(), s],
    );
  let r = await track(() => {
    moon.spots.find(s => s.id === 'laptop').act();
  }, 2);
  say('laptop: a cut, no flight', r.moved < 0.3, JSON.stringify(r));
  await ev(() => moon.laptop.close());
  await idle();
  await go(0.3);
  r = await track(() => {
    moon.goOut();
  }, 3);
  say('going out', r.moved < 0.3 && (await ev(() => moon.P.area === 'out')), JSON.stringify(r));
  await ev(() => {
    moon.P.keys = { f: true };
  });
  const ys = [];
  for (let i = 0; i < 40; i++) {
    await go(1 / 15, 1 / 30);
    ys.push(await ev(() => moon.P.eye.y - moon.sc.ter.height(moon.P.eye.x, moon.P.eye.z)));
  }
  await ev(() => {
    moon.P.keys = {};
  });
  const q = ys.slice(20);
  say('walking without bobbing', Math.max(...q) - Math.min(...q) < 0.06, (Math.max(...q) - Math.min(...q)).toFixed(3) + ' m');
  for (const k of ['chair', 'scope', 'rover', 'golf', 'dish', 'duck', 'lamp3']) {
    r = await track(eval(`() => { moon.place('${k}'); }`), 3);
    say('place ' + k, r.moved < 0.6, JSON.stringify(r));
    await ev(() => {
      if (moon.ui.isOpen) moon.ui.close();
      else moon.act('quit');
    });
    await idle();
    await go(0.3);
  }
  await ev(() => {
    moon.outside.send('test');
  });
  await go(3);
  await pic('xa', 3);
  await idle(60);
  say('rocket works', await ev(() => moon.ui.id === 'sent'));
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
