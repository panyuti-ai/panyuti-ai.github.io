const { open } = require('./t.js');
(async () => {
  const t = await open({ w: 640, h: 360 });
  const { ev, go } = t;
  const st = () =>
    ev(
      () =>
        `m=${moon.m} area=${moon.P.area} pos=${moon.P.pos.toArray().map(v => v.toFixed(2))} panel=${moon.ui.isOpen ? moon.ui.id : '-'} busy=${moon.cine.busy}`,
    );
  const ids = await ev(() => moon.inside.spots.map(s => s.id));
  console.log('room spots', ids.join(' '));
  for (const id of ids) {
    const r = await ev(id => {
      try {
        const s = moon.inside.spots.find(q => q.id === id);
        s.act();
        return 'ok';
      } catch (e) {
        return 'ERR ' + e.stack.slice(0, 300);
      }
    }, id);
    await go(3);
    const a = await st();
    const lab = await ev(id => {
      const s = moon.inside.spots.find(q => q.id === id);
      return typeof s.label === 'function' ? s.label() : s.label;
    }, id);
    if (await ev(() => moon.ui.isOpen)) {
      await ev(() => moon.ui.close());
      await go(2.2);
    }
    if ((await ev(() => moon.m)) !== 'walk') {
      await ev(() => moon.back());
      await go(2.5);
    }
    console.log(id.padEnd(10), r, '|', lab, '|', a, '=>', await st());
  }
  await ev(() => {
    moon.act('about');
  });
  await go(2.5);
  console.log('about', await st());
  await ev(() => moon.act('things'));
  await go(2.5);
  console.log('things', await st());
  await ev(() => moon.act('mail'));
  await go(2.5);
  console.log('mail', await st());
  await ev(() => moon.ui.close());
  await go(2);
  for (const k of ['places', 'help']) {
    await ev(k => moon.act(k), k);
    await go(2);
    console.log(k, await st());
    await ev(() => moon.ui.close());
    await go(2);
  }
  // walls: walk in all directions for a while
  const out = await ev(async () => {
    let bad = 0;
    for (let i = 0; i < 16; i++) {
      moon.P.stand(0, 2.25, 'room');
      moon.P.yaw = moon.P.yawT = (i * Math.PI) / 8;
      moon.P.keys = { f: true, run: true };
      await go(3);
      const p = moon.P.pos;
      if (Math.abs(p.x) > 2.4 || p.z < -1 || p.z > 4.2) bad++;
    }
    moon.P.keys = {};
    return bad;
  });
  console.log('walk through walls:', out);
  const j = await ev(async () => {
    moon.P.stand(0, 2.4, 'room');
    let top = 0;
    moon.space(true);
    for (let i = 0; i < 90; i++) {
      await go(1 / 30);
      top = Math.max(top, moon.P.pos.y);
    }
    moon.space(false);
    return top;
  });
  console.log('jump in the room', j.toFixed(2));
  console.log('problems:', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('TEST FAILED', e.message.slice(0, 600));
  process.exit(1);
});
