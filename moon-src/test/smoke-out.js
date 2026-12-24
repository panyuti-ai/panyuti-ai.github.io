const { open } = require('./t.js');
(async () => {
  const t = await open({ w: 640, h: 360 });
  const { ev, go } = t;
  const st = () =>
    ev(
      () =>
        `m=${moon.m} area=${moon.P.area} pos=${moon.P.pos.toArray().map(v => v.toFixed(2))} eye=${moon.P.eye.toArray().map(v => v.toFixed(2))} panel=${moon.ui.isOpen ? moon.ui.id : '-'} busy=${moon.cine.busy}`,
    );
  await ev(() => {
    moon.goOut();
  });
  await go(26);
  console.log('out', await st());
  const j = await ev(async () => {
    let top = 0;
    const y = moon.P.pos.y;
    moon.space(true);
    for (let i = 0; i < 160; i++) {
      await go(1 / 30);
      top = Math.max(top, moon.P.pos.y - y);
    }
    moon.space(false);
    await go(2);
    return top;
  });
  console.log('jump outside', j.toFixed(2), 'done', JSON.stringify(await ev(() => moon.doneList)));
  const ids = await ev(() => moon.outside.spots.filter(s => s.area === 'out').map(s => s.id));
  console.log(ids.join(' '));
  for (const id of ids.filter(i => !['door2', 'fdoor', 'rocket', 'flag'].includes(i))) {
    const r = await ev(id => {
      try {
        const s = moon.outside.byId[id];
        if (s.pos && !s.pos()) return 'not there';
        s.act();
        return 'ok';
      } catch (e) {
        return 'ERR ' + e.stack.slice(0, 400);
      }
    }, id);
    await go(id === 'chair' ? 9 : 5);
    const a = await st();
    const lab = await ev(id => {
      const s = moon.outside.byId[id];
      return typeof s.label === 'function' ? s.label() : s.label;
    }, id);
    let n = 0;
    while (n++ < 3 && (await ev(() => moon.m)) !== 'walk') {
      await ev(() => moon.back());
      await go(5);
    }
    console.log(id.padEnd(8), r, '|', lab, '|', a, '=>', await st());
  }
  console.log('done list', JSON.stringify(await ev(() => moon.doneList)), 'problems:', t.bad.length);
  await t.b.close();
})().catch(e => {
  console.log('TEST FAILED', e.message.slice(0, 600));
  process.exit(1);
});
