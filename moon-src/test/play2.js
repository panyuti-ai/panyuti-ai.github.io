// your own constellation, the light that is as old as you
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } });
  const { ev, go, idle, pic, p } = t,
    say = (n, ok, x = '') => console.log(ok ? 'ok   ' : 'WRONG', n, x);
  await ev(() => {
    moon.place('chair');
  });
  await go(0.3);
  await idle();
  await go(0.3);
  await idle();
  await go(1);
  say('lying down', await ev(() => moon.m === 'star'));
  await ev(() => {
    moon.act('drawstar');
  });
  await go(0.4);
  say('drawing', await ev(() => !!moon.outside.stars.draw));
  const pts = await ev(() => {
    const s = moon.outside.stars,
      c = moon.sc.cam,
      l = [];
    for (let i = 0; i < s.st.n && l.length < 400; i++) {
      if (s.st.m[i] > 3.6) continue;
      const v = s.star(i);
      if (v.y < 0.05) continue;
      v.multiplyScalar(900).add(c.position).project(c);
      if (v.z > 1 || Math.abs(v.x) > 0.55 || Math.abs(v.y) > 0.6) continue;
      l.push([(v.x * 0.5 + 0.5) * moon.W, (-v.y * 0.5 + 0.5) * moon.H, s.st.m[i]]);
    }
    l.sort((a, b) => a[0] - b[0]);
    const o = [];
    for (const q of l) if (!o.length || Math.hypot(q[0] - o[o.length - 1][0], q[1] - o[o.length - 1][1]) > 70) o.push(q);
    return o.slice(0, 7);
  });
  for (const q of pts) {
    await p.mouse.click(q[0], q[1]);
    await go(0.15);
  }
  const n = await ev(() => moon.outside.stars.draw.length);
  say('real clicks on stars', n >= Math.min(5, pts.length - 1), n + ' of ' + pts.length);
  await pic('ga', 6);
  await p.keyboard.press('u');
  await go(0.1);
  say('u: one back', (await ev(() => moon.outside.stars.draw.length)) === n - 1);
  await ev(() => {
    moon.act('finish');
  });
  await go(0.3);
  await p.fill('#nn', 'The Late Bus');
  await p.press('#nn', 'Enter');
  await go(1);
  say('named and kept', await ev(() => JSON.parse(localStorage.getItem('moon.star')).name === 'The Late Bus' && moon.m === 'star'));
  say('on the list', await ev(() => moon.doneList.star === 'The Late Bus'));
  await go(2);
  await pic('gb', 2);
  await ev(() => {
    moon.act('birth');
  });
  await go(0.3);
  for (const y of ['2030', '1900', '2020', '2003']) {
    await p.fill('#by', y);
    await p.press('#by', 'Enter');
    await go(0.2);
    console.log('      ', y, (await ev(() => document.querySelector('#bo').textContent)).slice(0, 200));
  }
  await go(1.6);
  await pic('gc', 2);
  await ev(() => moon.ui.close());
  await go(0.3);
  say('back in the chair', await ev(() => moon.m === 'star'));
  await ev(() => {
    moon.act('names');
  });
  await go(1.5);
  await pic('gd', 1);
  await ev(() => {
    moon.act('quit');
  });
  await go(0.2);
  await idle();
  await go(4);
  say('stands up, sun is back', await ev(() => moon.m === 'walk' && Math.abs(moon.sc.t + 0.72) < 0.02));
  console.log('problems', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
