// thirty fixes instead of ten, only by another facts.json next to the page. do the lamps, the list, the text and the sums follow?
const { open } = require('./t.js');
(async () => {
  const change = (u, b) => {
    if (!u.endsWith('facts.json')) return;
    const f = JSON.parse(b),
      base = f.fix.length;
    for (let i = base; i < 30; i++)
      f.fix.push({
        repo: ['kubernetes/kubernetes', 'cilium/cilium', 'google/gvisor', 'istio/istio'][i % 4],
        pr: 200000 + i,
        short: `Fix number ${i + 1}, only here to see if there is room.`,
        when: `${(i % 27) + 1} March 2027`,
        fix: 3,
        test: 40,
      });
    return JSON.stringify(f);
  };
  const t = await open({ w: 1280, h: 720, store: { went: 1, met: 1 }, net: { change } }),
    { ev, go, idle, pic } = t,
    ok = (n, y, x = '') => console.log(y ? 'ok   ' : 'WRONG', n, JSON.stringify(x));
  const n = await ev(() => [
    moon.sc.lamps,
    moon.sc.lampAt.length,
    document.querySelectorAll('#plain details').length,
    document.querySelector('#plain').textContent.match(/[A-Z][a-z-]* fixes merged into [a-z]+ projects[^.]*/)?.[0],
  ]);
  ok('thirty lamps and thirty lines', n[0] === 30 && n[1] === 30 && n[2] === 30, n);
  await ev(() => {
    moon.place('lamp30');
  });
  await go(0.2);
  await idle();
  await go(1.5);
  await pic('many0', 4);
  await ev(() => {
    moon.P.face([0, 2, 0], true);
  });
  await go(1.2);
  await pic('many1', 3);
  await ev(() => {
    moon.place('edge');
  });
  await go(0.3);
  await idle();
  await go(2);
  await pic('many2', 3);
  await ev(() => {
    moon.act('places');
  });
  await go(0.4);
  await idle();
  await go(1);
  await pic('many3', 3);
  ok('no trouble', !t.bad.filter(b => !/KHR_par/.test(b)).length, t.bad.slice(0, 3));
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
