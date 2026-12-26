// jump onto the bed with the real keys, stand on it, jump on it, and get down again
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } }),
    { ev, go, p, pic } = t,
    say = (n, ok, x = '') => console.log(ok ? 'ok   ' : 'WRONG', n, x),
    at = () => ev(() => [...moon.P.pos.toArray(), moon.P.eye.y, +moon.P.air]),
    stand = (x, z, to) =>
      ev(
        ([x, z, to]) => {
          moon.P.stand(x, z, 'room');
          moon.P.face(to, true);
        },
        [x, z, to],
      );
  // the edge of the bed is a wall for somebody who only walks
  await stand(-0.9, 1.6, [-2.42, 1.5, 1.6]);
  await p.keyboard.down('w');
  await go(1.2);
  let q = await at();
  say('walking stops at the bed', q[0] > -1.7 && q[1] === 0, q.map(v => v.toFixed(2)).join(' '));
  // a jump, a short one and a long one
  for (const [name, hold] of [
    ['a short jump', 0.05],
    ['a long jump', 0.5],
  ]) {
    await p.keyboard.up('w');
    await stand(-1.2, 1.6, [-2.42, 1.5, 1.6]);
    await go(0.3);
    await p.keyboard.down('w');
    await p.keyboard.down('Space');
    await go(hold);
    await p.keyboard.up('Space');
    await go(1.4 - hold);
    await p.keyboard.up('w');
    await go(5);
    q = await at();
    say(`${name} lands on the bed`, q[0] < -1.88 && Math.abs(q[1] - 0.59) < 0.03 && !q[4], q.map(v => v.toFixed(2)).join(' '));
  }
  await pic('bed-on', 3);
  say('your eyes are higher', q[3] > 2.05 && q[3] < 2.3, q[3].toFixed(2));
  // the mattress gives a little: whoever lands hard goes up once more
  await p.keyboard.down('Space');
  await go(0.4);
  await p.keyboard.up('Space');
  const way = await ev(async () => {
    const y = [];
    for (let i = 0; i < 240; i++) {
      await window.go(1 / 30);
      y.push([moon.P.pos.y, moon.P.air, moon.P.eye.toArray()]);
    }
    return y;
  });
  const first = way.findIndex(([y], i) => i > 5 && y < 0.592),
    again = Math.max(...way.slice(first).map(([y]) => y));
  say('the mattress bounces', first > 0 && again > 0.63 && again < 1.2, again.toFixed(2));
  say('and comes to rest', !way[239][1] && Math.abs(way[239][0] - 0.59) < 0.03);
  const { cut } = await ev(() => {
    // nowhere may your head go through the round wall
    const f = (x, y) => {
      const X = Math.abs(x) / 2.95,
        Y = (y - 1.7) / 1.86,
        e = Y < 0 ? 0.4 : 0.6;
      return X ** (2 / e) + Math.abs(Y) ** (2 / e);
    };
    return { cut: f.toString() };
  });
  const inside = new Function('return ' + cut)();
  const worst = Math.max(...way.map(([, , e]) => inside(e[0] - 0.12, e[1] + 0.05)));
  say('the head stays inside the round wall', worst < 1, worst.toFixed(3));
  // walk over the whole bed: up and down, always on it
  const seen = [];
  for (const z of [2.45, 0.5, 2.45]) {
    await ev(z => moon.P.face([-2.3, 2.1, z], true), z);
    await p.keyboard.down('w');
    for (let i = 0; i < 4; i++) {
      await go(0.12);
      seen.push((await at())[1]);
    }
    await p.keyboard.up('w');
    await go(0.4);
  }
  say(
    'you can walk on it',
    seen.every(y => Math.abs(y - 0.59) < 0.03),
    seen.map(y => y.toFixed(2)).join(' '),
  );
  // and down again
  await ev(() => {
    moon.P.pos.set(-2.2, 0.59, 1.5);
    moon.P.vel.set(0, 0, 0);
    moon.P.face([0, 2.1, 1.5], true);
  });
  let jump = 0,
    last = await at();
  await p.keyboard.down('w');
  for (let i = 0; i < 60; i++) {
    await go(1 / 30);
    const n = await at();
    jump = Math.max(jump, Math.hypot(n[0] - last[0], n[2] - last[2]));
    last = n;
  }
  await p.keyboard.up('w');
  await go(1);
  last = await at();
  say('walks off the edge onto the floor', last[0] > -1.6 && last[1] === 0 && !last[4], last.map(v => v.toFixed(2)).join(' '));
  say('without a push', jump < 0.12, jump.toFixed(3));
  // standing right at the edge, and then stepping back down slowly
  await ev(() => {
    moon.P.pos.set(-1.86, 0.59, 1.5);
    moon.P.vel.set(0, 0, 0);
  });
  await go(2.5);
  last = await at();
  say(
    'never stuck at the edge',
    (last[1] === 0 && last[0] >= -1.65) || Math.abs(last[1] - 0.59) < 0.03,
    last.map(v => v.toFixed(2)).join(' '),
  );
  // the other furniture stays what it was
  await stand(1.6, 1.4, [2.6, 1.5, 1.4]);
  await p.keyboard.down('w');
  await p.keyboard.down('Space');
  await go(2.5);
  await p.keyboard.up('Space');
  await p.keyboard.up('w');
  await go(2);
  q = await at();
  say('the kitchen is not a place to stand', q[0] < 2 && q[1] === 0, q.map(v => v.toFixed(2)).join(' '));
  // sleeping while standing on the bed
  await ev(() => {
    moon.P.stand(-1.2, 1.6, 'room');
    moon.P.pos.set(-2.2, 0.59, 1.5);
  });
  await go(0.2);
  await t.act('bed');
  await go(1);
  q = await at();
  say(
    'sleep from the bed, and wake up standing',
    (await ev(() => moon.m)) === 'walk' && Number.isFinite(q[3]),
    q.map(v => v.toFixed(2)).join(' '),
  );
  say('nothing broke', !t.bad.length, t.bad.join(' | '));
  await t.b.close();
  process.exit(0);
})();
