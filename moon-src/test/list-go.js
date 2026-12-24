// every entry of the list "Places", clicked with a real mouse: right after the list opens (the view still moves) and after a pause. node list-go.js 0|1 w h
const { open } = require('./t.js');
(async () => {
  const late = process.argv[2] === '1',
    w = +(process.argv[3] || 1200),
    h = +(process.argv[4] || 610),
    part = +(process.argv[5] || 0),
    parts = +(process.argv[6] || 1);
  const t = await open({ w, h, store: { been: 1, went: 1, met: 1 } }),
    { ev, go, idle, p } = t;
  let bad = 0;
  await ev(() => {
    moon.outside.helm.rock = 1e9;
  });
  await go(0.3);
  const all = await ev(() => {
    moon.act('places');
    return new Promise(ok =>
      setTimeout(() => ok([...document.querySelectorAll('#body [data-do=place]')].map(b => [b.dataset.arg, b.textContent.trim()])), 50),
    );
  });
  await go(2);
  await ev(() => moon.ui.close());
  await go(0.2);
  await idle();
  await go(0.5);
  console.log('entries', all.length);
  const st = () =>
    ev(() => ({ m: moon.m, area: moon.P.area, x: +moon.P.eye.x.toFixed(1), z: +moon.P.eye.z.toFixed(1), open: moon.ui.isOpen }));
  for (const [i, [k, name]] of all.entries()) {
    if (i % parts !== part) continue;
    const start = await ev(async k => {
      moon.shut();
      moon.place(k);
    }, k).then(async () => {
      await go(0.2);
      await idle();
      await go(0.6);
      return st();
    });
    await ev(() => {
      moon.place('desk');
    });
    await go(0.2);
    await idle();
    await go(0.4);
    await p.locator('#bar [data-id=places]').click({ timeout: 8000 });
    await go(late ? 2 : 0.15);
    const busy = await ev(() => moon.cine.busy);
    const b = p.locator(`#body [data-do=place][data-arg="${k}"]`).first();
    await b.scrollIntoViewIfNeeded({ timeout: 5000 });
    await b.click({ timeout: 5000 });
    await go(0.2);
    await idle();
    await go(0.6);
    const end = await st();
    const ok = end.m === start.m && end.area === start.area && Math.hypot(end.x - start.x, end.z - start.z) < 1.2 && !end.open;
    if (!ok) bad++;
    console.log(
      ok ? 'ok   ' : 'WRONG',
      k.padEnd(9),
      name.slice(0, 22).padEnd(22),
      'moving',
      busy,
      JSON.stringify(end),
      ok ? '' : 'should be ' + JSON.stringify(start),
    );
  }
  console.log('wrong', bad, 'page errors', t.bad.filter(b => !/KHR_parallel/.test(b)).length);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
