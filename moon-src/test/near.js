// the small things you look at from very near: tea, the glass ball, bubble tea, the very small data centre.  node near.js [calm]
const { open } = require('./t.js'),
  calm = process.argv[2] === 'calm';
(async () => {
  const t = await open({ w: 900, h: 600, store: { went: 1, met: 1, ...(calm ? { calm: true } : {}) } }),
    { ev, go, pic } = t,
    say = (n, ok, x = '') => console.log(ok ? 'ok   ' : 'WRONG', n, x),
    kettle = () => ev(() => moon.sc.house.parts.kettle.matrix.elements.map(v => +v.toFixed(4))),
    home = m => m.every((v, i) => Math.abs(v - (i % 5 ? 0 : 1)) < 1e-3);
  await ev(() => {
    moon.P.stand(1.7, 1.3, 'room');
    moon.P.face([2.5, 0.98, 1.2], true);
  });
  // ---- tea, for both cups, and once more for the first
  for (const [round, cup] of [0, 1, 0].entries()) {
    const before = await ev(i => moon.inside.pot.level[i], cup);
    await ev(() => moon.spots.find(s => s.id === 'kettle').act());
    const seen = await ev(async i => {
      const p = moon.inside.pot,
        o = [];
      for (let k = 0; k < 85; k++) {
        await window.go(0.1);
        const u = p.u,
          s = u.part.value.y,
          a = u.p0.value,
          v = u.v0.value,
          m = p.tops[i].position;
        o.push({
          T: p.t,
          on: p.line.visible,
          level: p.level[i],
          other: p.level[1 - i],
          // where the line of tea ends, from the middle of the cup, and how far above the tea
          off: Math.hypot(a.x + v.x * s - m.x, a.z + v.z * s - m.z),
          high: a.y + v.y * s - 0.5 * 1.62 * s * s - m.y,
          tip: a.y - 0.98,
          full: u.part.value.x === 0,
        });
      }
      return o;
    }, cup);
    const pour = seen.filter(q => q.on),
      lands = pour.filter(q => q.high < 0.002);
    if (!calm) {
      say(`round ${round + 1}: a line of tea can be seen for some seconds`, pour.length > 30 && pour.length < 50, pour.length / 10);
      say(
        'it falls into the cup, not beside it',
        lands.length > 25 && lands.every(q => q.off < 0.03),
        Math.max(...lands.map(q => q.off)).toFixed(4),
      );
      say(
        'the spout is near above the cup, but not in it',
        pour.every(q => q.tip > 0.02 && q.tip < 0.11),
        pour
          .map(q => q.tip.toFixed(3))
          .filter((_, i) => i % 12 === 0)
          .join(' '),
      );
    } else say('calm: nothing flies through the room', !pour.length && home(await kettle()));
    say(
      'the cup gets full, and never too full',
      seen[84].level > 0.9 && seen.every(q => q.level <= 1),
      `${before.toFixed(2)} → ${seen[84].level.toFixed(2)}`,
    );
    const rise = seen.filter(q => q.T > 1.2).every((q, i, l) => !i || q.level >= l[i - 1].level);
    say('it only rises while tea comes', rise);
    say('the other cup stays as it was', new Set(seen.map(q => q.other)).size === 1);
    say('the kettle is back on its plate', home(await kettle()));
  }
  // somebody who cannot wait
  await ev(() => {
    const act = moon.spots.find(s => s.id === 'kettle').act;
    act();
    act();
  });
  await go(1);
  const T = await ev(() => {
    moon.spots.find(s => s.id === 'kettle').act();
    return moon.inside.pot.t;
  });
  say('a second click while it pours changes nothing', T > 0.8, T);
  await go(7.5);
  // ---- the glass ball
  const ball = () =>
    ev(() => {
      const b = moon.inside.ball,
        e = moon.sc.house.parts.globe.matrix.elements;
      let out = 0,
        under = 0,
        sum = 0;
      for (let i = 0; i < b.p.length; i += 3) {
        const [x, y, z] = b.p.subarray(i, i + 3);
        if (!(Math.hypot(x, y, z) < 0.0575)) out++;
        if (!(y >= b.low(Math.hypot(x, z)) - 1e-5)) under++;
        sum += y;
      }
      return {
        t: b.t,
        out,
        under,
        mid: sum / (b.p.length / 3),
        up: e[5],
        lies: b.lies.reduce((a, v) => a + v, 0),
        n: b.lies.length,
        home: Math.abs(e[12]) + Math.abs(e[13]) + Math.abs(e[14]) + Math.abs(e[5] - 1) < 1e-6,
      };
    });
  const rest = await ball();
  say('the snow lies on the ground', rest.lies === rest.n && !rest.out && !rest.under, JSON.stringify(rest));
  await ev(() => moon.spots.find(s => s.id === 'globe').act());
  await go(1.15);
  const over = await ball();
  say(calm ? 'calm: the ball stays where it is' : 'the ball is turned over', calm ? over.home : over.up < -0.4, over.up.toFixed(2));
  await go(2.6);
  const air = await ball();
  say(
    'the snow is everywhere in the water',
    air.mid > rest.mid + (calm ? 0.002 : 0.008) && !air.out && !air.under,
    `${rest.mid.toFixed(4)} → ${air.mid.toFixed(4)}`,
  );
  say('the ball stands on the desk again', air.home);
  await pic(calm ? 'near-calm' : 'near', 3);
  await go(24, 1 / 15);
  const down = await ball();
  say('and then it has fallen', down.lies > down.n * 0.97 && !down.out && !down.under, `${down.lies} of ${down.n}`);
  // ---- everything is drawn by a program that the card understood, also with the lights off
  await ev(() => moon.inside.light(false));
  await go(2);
  await ev(() => shoot(3));
  const all = await ev(() => {
    const m = moon.sc.house.mats,
      names = Object.keys(m).map(k => k.split('@')[0]);
    return ['boba', 'water', 'shell', 'led', 'vent', 'film', 'straw', 'walnut', 'snowy', 'twr'].filter(n => !names.includes(n));
  });
  say('all new surfaces are there', !all.length, all.join(' '));
  say('nothing broke', !t.bad.length, t.bad.join(' | ').slice(0, 400));
  await t.b.close();
  process.exit(0);
})().catch(e => {
  console.log('WRONG', e.stack);
  process.exit(1);
});
