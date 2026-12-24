// real fingers on a phone: stick, jump button, tap, hold, two fingers
const { open } = require('./t.js');
(async () => {
  const part = process.argv[2];
  const t = await open({ w: 390, h: 844, ctx: { hasTouch: true, isMobile: true }, store: { went: 1, met: 1 } });
  const { ev, go, idle, pic, p } = t,
    cdp = await t.c.newCDPSession(p),
    say = (n, ok, x = '') => console.log(ok ? 'ok   ' : 'WRONG', n, x);
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) }),
    mid = s =>
      ev(s => {
        const r = document.querySelector(s).getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2, r.width];
      }, s),
    wait = ms => p.waitForTimeout(ms);
  if (part === 'a') {
    await ev(() => {
      moon.place('porch');
    });
    await go(0.2);
    await idle();
    await wait(500);
    const s = await mid('#stick'),
      a = await ev(() => [moon.P.pos.x, moon.P.pos.z]);
    await T('touchStart', [[s[0], s[1]]]);
    await T('touchMove', [[s[0], s[1] - 50]]);
    await go(1.6);
    const b = await ev(() => [moon.P.pos.x, moon.P.pos.z]);
    await T('touchEnd', []);
    say('stick walks', Math.hypot(b[0] - a[0], b[1] - a[1]) > 2, Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(1) + ' m');
    await go(0.8);
    say('stops when you let go', (await ev(() => Math.hypot(moon.P.vel.x, moon.P.vel.z))) < 0.1);
    const h = await mid('#hop');
    await T('touchStart', [[h[0], h[1]]]);
    await go(0.4);
    say('jump button', await ev(() => moon.P.air && moon.P.big));
    await T('touchEnd', []);
    await go(3.5);
    const y0 = await ev(() => moon.P.yaw);
    await T('touchStart', [[200, 330]]);
    for (let i = 1; i < 9; i++) await T('touchMove', [[200 + i * 16, 330]]);
    await T('touchEnd', []);
    await go(0.5);
    say('one finger looks around', Math.abs((await ev(() => moon.P.yaw)) - y0) > 0.2);
    await ev(() => {
      moon.P.face([moon.P.pos.x - 2, 0.2, moon.P.pos.z - 5], true);
    });
    await go(0.2);
    const g0 = await ev(() => [moon.P.pos.x, moon.P.pos.z]);
    await T('touchStart', [[195, 560]]);
    await T('touchEnd', []);
    await go(2);
    say('tap on the ground walks there', (await ev(g => Math.hypot(moon.P.pos.x - g[0], moon.P.pos.z - g[1]), g0)) > 0.8);
    await ev(() => {
      moon.place('rover');
    });
    await go(0.2);
    await idle();
    await go(0.3);
    await idle();
    await wait(500);
    say(
      'stick is there in the rover',
      await ev(() => getComputedStyle(document.querySelector('#pad')).display !== 'none' && moon.m === 'drive'),
    );
    await pic('ta', 4);
    const q = await mid('#stick');
    await T('touchStart', [[q[0], q[1]]]);
    await T('touchMove', [[q[0] + 6, q[1] - 52]]);
    await go(2.5);
    say('stick drives', (await ev(() => moon.outside.rover.v)) > 4, (await ev(() => moon.outside.rover.v * 3.6)).toFixed(0) + ' km/h');
    const j = await mid('#hop');
    await T('touchStart', [
      [q[0] + 6, q[1] - 52],
      [j[0], j[1]],
    ]);
    await go(0.25);
    say('second finger hops', await ev(() => moon.outside.rover.fly));
    await T('touchEnd', []);
    await go(1);
    await pic('tb', 2);
  } else {
    await ev(() => {
      moon.place('golf');
    });
    await go(0.2);
    await idle();
    await go(1.2);
    await T('touchStart', [[200, 420]]);
    await go(1.1);
    await pic('tc', 4);
    await T('touchEnd', []);
    await go(0.6);
    say('hold and let go: ball flies', await ev(() => moon.outside.golf.on === 'fly'));
    await go(6);
    await pic('td', 2);
    await ev(() => {
      moon.act('quit');
    });
    await go(0.2);
    await idle();
    await go(0.3);
    await ev(() => {
      const o = moon.outside,
        s = o.items.swing;
      moon.P.stand(s.x + 3, s.z + 6, 'out');
    });
    await go(4.5);
    await ev(() => {
      moon.spots.find(s => s.id === 'swing').act();
    });
    await go(0.2);
    await idle();
    await go(0.3);
    say('on the swing', await ev(() => moon.m === 'swing'), await ev(() => document.querySelector('#say').textContent));
    await T('touchStart', [[200, 420]]);
    await go(16);
    const hi = await ev(() => {
      const o = moon.outside,
        g = moon.P.g / 3.9;
      return Math.acos(Math.max(-1, 1 - ((o.sv * o.sv) / 2 / g + 1 - Math.cos(o.sa)))) * 57.3;
    });
    await T('touchEnd', []);
    say('holding swings higher', hi > 25, hi.toFixed(0) + ' degrees');
    await pic('te', 4);
    await ev(() => {
      moon.act('quit');
    });
    await go(3);
    await ev(() => {
      moon.place('scope');
    });
    await go(0.2);
    await idle();
    await go(0.4);
    await idle();
    await go(0.8);
    const f0 = await ev(() => moon.P.fov);
    await T('touchStart', [
      [150, 420],
      [240, 420],
    ]);
    for (let i = 1; i < 9; i++)
      await T('touchMove', [
        [150 - i * 9, 420],
        [240 + i * 9, 420],
      ]);
    await T('touchEnd', []);
    await go(1);
    const f1 = await ev(() => moon.P.fov);
    say('two fingers look closer', f1 < f0 * 0.8, `${f0.toFixed(1)} -> ${f1.toFixed(1)}`);
    await pic('tf', 3);
  }
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
