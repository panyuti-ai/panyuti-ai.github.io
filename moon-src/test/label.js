// a finger or the mouse may start on a label: pulling turns the view, two fingers look closer, a short tap still picks the thing
const { open } = require('./t.js');
(async () => {
  let bad = 0;
  const say = (ok, ...a) => {
    if (!ok) bad++;
    console.log(ok ? 'ok   ' : 'WRONG', ...a);
  };
  const find = ev =>
    ev(() => {
      const l = [...document.querySelectorAll('.tag')]
        .filter(b => getComputedStyle(b).visibility === 'visible' && !b.classList.contains('dot') && !b.classList.contains('under'))
        .map(b => {
          const r = b.firstElementChild.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: b.textContent.slice(0, 40), w: r.width };
        })
        .filter(r => {
          const e = document.elementFromPoint(r.x, r.y);
          return e && e.closest('.tag');
        });
      return l[0] || null;
    });
  {
    const t = await open({ w: 390, h: 844, ctx: { hasTouch: true, isMobile: true }, store: { went: 1, met: 1 } }),
      { ev, go, idle } = t,
      s = await t.c.newCDPSession(t.p),
      T = (type, pts) => s.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    await go(0.5);
    let l = await find(ev);
    console.log('phone label', JSON.stringify(l));
    const y0 = await ev(() => [moon.P.yaw, moon.P.pitch]);
    await T('touchStart', [[l.x, l.y]]);
    for (let i = 1; i < 9; i++) await T('touchMove', [[l.x + i * 9, l.y]]);
    await T('touchEnd', []);
    await go(0.6);
    const y1 = await ev(() => [moon.P.yaw, moon.P.pitch, moon.ui.isOpen, moon.m]);
    say(
      Math.abs(y1[0] - y0[0]) > 0.05 && !y1[2] && y1[3] === 'walk',
      'finger pulls from a label: view turns, nothing is picked',
      y0[0].toFixed(2),
      '->',
      y1[0].toFixed(2),
      y1[2],
      y1[3],
    );
    await ev(() => {
      moon.P.zoom = 1;
    });
    await go(0.6);
    l = await find(ev);
    const f0 = await ev(() => moon.P.zoom);
    await T('touchStart', [
      [l.x, l.y],
      [l.x, l.y + 90],
    ]);
    for (let i = 1; i < 9; i++)
      await T('touchMove', [
        [l.x, l.y - i * 6],
        [l.x, l.y + 90 + i * 9],
      ]);
    await T('touchEnd', []);
    const f1 = await ev(() => moon.P.zoom);
    say(f1 < f0 * 0.8, 'two fingers, one of them on a label', f0.toFixed(2), '->', f1.toFixed(2));
    await ev(() => {
      moon.P.zoom = 1;
    });
    await go(0.6);
    l = await find(ev);
    await T('touchStart', [[l.x, l.y]]);
    await T('touchEnd', []);
    await t.p.waitForTimeout(400);
    await go(0.3);
    const a = await ev(() => [moon.ui.isOpen, moon.m, moon.cine.busy, !!moon.path || !!moon.P.path || !!moon.P.goal]);
    say(
      a.some((v, i) => (i === 1 ? v !== 'walk' : v)),
      'a tap on the label',
      JSON.stringify(l.t),
      'still picks',
      JSON.stringify(a),
    );
    await t.b.close();
  }
  {
    const t = await open({ w: 1200, h: 700, store: { went: 1, met: 1 } }),
      { ev, go, idle } = t;
    await go(0.5);
    const l = await find(ev);
    console.log('mouse label', JSON.stringify(l));
    const y0 = await ev(() => moon.P.yaw);
    await t.p.mouse.move(l.x, l.y);
    await t.p.mouse.down();
    for (let i = 1; i < 9; i++) await t.p.mouse.move(l.x + i * 14, l.y);
    await t.p.mouse.up();
    await go(0.6);
    const y1 = await ev(() => [moon.P.yaw, moon.ui.isOpen, moon.m, moon.cine.busy]);
    say(
      Math.abs(y1[0] - y0) > 0.05 && !y1[1] && y1[2] === 'walk' && !y1[3],
      'mouse pulls from a label: view turns, nothing is picked',
      y0.toFixed(2),
      '->',
      y1[0].toFixed(2),
      y1.slice(1).join(' '),
    );
    await go(0.5);
    const l2 = await find(ev);
    await t.p.mouse.click(l2.x, l2.y);
    await go(0.3);
    const a = await ev(() => [moon.ui.isOpen, moon.m, moon.cine.busy, !!moon.path || !!moon.P.path || !!moon.P.goal]);
    say(
      a.some((v, i) => (i === 1 ? v !== 'walk' : v)),
      'a click on the label',
      JSON.stringify(l2.t),
      'still picks',
      JSON.stringify(a),
    );
    await t.b.close();
  }
  console.log('wrong', bad);
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
