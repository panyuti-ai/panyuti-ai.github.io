// no caption of the last place may follow you to the next one
const { open } = require('./t.js');
(async () => {
  const t = await open({ store: { went: 1, met: 1 } }),
    { ev, go, idle } = t;
  const say = () => ev(() => document.getElementById('say').textContent);
  let bad = 0;
  for (const [from, how] of [
    ['scope', 'place'],
    ['scope', 'back'],
    ['chair', 'back'],
    ['chair', 'place'],
    ['rover', 'place'],
    ['golf', 'place'],
    ['golf', 'quit'],
    ['rover', 'quit'],
  ]) {
    await ev(p => {
      moon.place(p);
    }, from);
    await go(0.2);
    await idle();
    await go(1.2);
    const a = await say();
    await ev(h => {
      if (h === 'place') moon.place('lamp1');
      else if (h === 'back') moon.back();
      else moon.act('quit');
    }, how);
    await go(0.2);
    await idle();
    await go(0.3);
    const b = await say(),
      ok = !a || a !== b;
    if (!ok) bad++;
    console.log(ok ? 'ok   ' : 'WRONG', from, how, '|', a.slice(0, 40), '=>', b.slice(0, 40));
  }
  console.log('problems', t.bad.length, 'wrong', bad);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
