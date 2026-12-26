// the laptop: from the desk to its desktop, every program, windows with mouse, finger and keys, the game, and back again
const { open } = require('./t.js');
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log(v ? 'ok  ' : 'BAD ', n, v ? '' : x);
};
const inside = t =>
  t.ev(() => {
    const D = document.querySelector('.os').getBoundingClientRect(),
      c = document.querySelector('#c').getBoundingClientRect(),
      out = [];
    for (const w of document.querySelectorAll('.win')) {
      const r = w.getBoundingClientRect(),
        i = w.querySelector('.in');
      if (r.left < D.left - 1 || r.right > D.right + 1 || r.top < D.top - 1 || r.bottom > D.bottom + 1) out.push('outside: ' + w.className);
      if (i.scrollWidth > i.clientWidth + 1) out.push('too wide: ' + w.className);
    }
    return { out, w: Math.round(D.width), h: Math.round(D.height), part: D.height / c.height, ratio: D.width / D.height };
  });
const shot = (t, n) => t.p.screenshot({ path: `${__dirname}/../out/${n}.png` });
const APPS = ['me', 'school', 'skills', 'certs', 'free', 'talk', 'photos', 'lander', 'shell', 'mail'];
const PART = process.argv[2];
(async () => {
  let t;
  if (PART !== 'touch') {
  t = await open({ w: 1280, h: 720, dpr: 1, store: { went: 1, met: 1 } });
  const { p, ev, go } = t;
  await go(0.4);
  await t.act('laptop', 0.3);
  let r = await inside(t);
  ok('the desktop is open and as wide as the glass', Math.abs(r.ratio - 1.547) < 0.01 && r.part > 0.86 && r.part < 0.94, JSON.stringify(r));
  ok('it starts with who I am', await ev(() => !!document.querySelector('.win.top.app-me') && document.querySelector('#mac').contains(document.activeElement)));
  await t.pic('laptop-me', 1);
  for (const k of APPS) {
    await p.locator(`.dock [data-go=${k}]`).evaluate(b => b.click());
    await p.waitForTimeout(260);
    const s = await inside(t);
    ok('open ' + k, !s.out.length && (await ev(k => document.querySelector('.win.top').classList.contains('app-' + k), k)), s.out.join());
    if (k !== 'me') {
      await shot(t, 'laptop-' + k);
      await ev(k => document.querySelector(`.app-${k} .x`).click(), k);
    }
  }
  ok('nothing about pull requests', await ev(() => !/#\d{3,}|pull request/i.test([...document.querySelectorAll('.dock, .folders, .win:not(.app-shell)')].map(e => e.textContent).join())));
  // the desktop lies on the glass of the laptop in the room: the picture there and the page here show the same thing in the same place
  const off = await ev(() => {
    const m = moon.inside.h.mats.mac && moon.sc.scene.getObjectByName('mac'),
      q = m.geometry.attributes.position,
      cam = moon.sc.cam,
      o = document.querySelector('.os').getBoundingClientRect(),
      l = [];
    for (let i = 0; i < q.count; i++) {
      const v = cam.position.clone().fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld).project(cam);
      l.push([(v.x * 0.5 + 0.5) * moon.W, (0.5 - v.y * 0.5) * moon.H]);
    }
    const [x, y] = [l.map(k => k[0]), l.map(k => k[1])];
    return Math.max(Math.abs(Math.min(...x) - o.left), Math.abs(Math.max(...x) - o.right), Math.abs(Math.min(...y) - o.top), Math.abs(Math.max(...y) - o.bottom));
  });
  ok('it lies exactly on the glass', off < 1.5, off);
  // yellow: into the dock. green: as large as it gets
  await p.locator('.app-me .min').click();
  await p.waitForTimeout(400);
  ok('into the dock', await ev(() => document.querySelector('.app-me').inert && !document.querySelector('.win.top') && document.activeElement.dataset.go === 'me' && getComputedStyle(document.querySelector('.app-me')).visibility === 'hidden'));
  await p.locator('.dock [data-go=me]').click();
  await p.waitForTimeout(400);
  ok('and out again', await ev(() => !!document.querySelector('.win.top.app-me')));
  await p.locator('.app-me .max').click();
  ok('as large as it gets', await ev(() => { const w = document.querySelector('.app-me').getBoundingClientRect(), r = document.querySelector('.wins').getBoundingClientRect(); return Math.abs(w.width - r.width) < 1.5 && Math.abs(w.height - r.height) < 1.5; }));
  await p.locator('.app-me .max').click();
  // the menus: with the mouse, and with keys alone
  await p.locator('[data-menu=go]').click();
  await p.locator('[data-menu=window]').hover();
  ok('one menu at a time', await ev(() => document.querySelectorAll('.menu.show').length === 1 && document.querySelector('[data-menu=window]').getAttribute('aria-expanded') === 'true'));
  ok('the menu stays on the glass', await ev(() => { const o = document.querySelector('.os').getBoundingClientRect(); return [...document.querySelectorAll('[data-menu]')].every(b => { moon.laptop.menu(b); const r = b.nextElementSibling.getBoundingClientRect(); return r.left >= o.left && r.right <= o.right && r.bottom <= o.bottom; }); }));
  await p.keyboard.press('Escape');
  ok('escape closes the menu first', await ev(() => !document.querySelector('.menu.show') && !!document.querySelector('.app-me')));
  await ev(() => document.querySelector('[data-menu=moon]').focus());
  for (const k of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter']) await p.keyboard.press(k);
  await p.waitForTimeout(260);
  ok('keys alone open a program', await ev(() => !!document.querySelector('.win.top.app-skills')), await ev(() => document.querySelector('.win.top')?.className));
  ok('its name is in the bar', await ev(() => document.querySelector('.mbar .app').textContent === 'What I work with'));
  await ev(() => document.querySelectorAll('.app-skills .side button')[3].click());
  await p.waitForTimeout(600);
  ok('a place on the left', await ev(() => document.querySelectorAll('.app-skills .side button')[3].getAttribute('aria-current') === 'true'));
  await ev(() => document.querySelector('.app-skills .x').click());
  // the lights of the room, from two places
  await ev(() => { moon.laptop.go('light'); moon.laptop.go('free'); });
  ok('lights off', await ev(() => !moon.inside.lights && /on again/.test(document.querySelector('.moods [data-go=light]').textContent)));
  await ev(() => { document.querySelector('.moods [data-go=light]').click(); document.querySelector('.app-free .x').click(); });
  ok('lights on', await ev(() => moon.inside.lights));
  // a window follows the mouse, and the arrow keys, and never leaves the screen
  const at = () => ev(() => { const r = document.querySelector('.app-me').getBoundingClientRect(); return [r.left, r.top]; });
  const g = await p.locator('.app-me .grip').boundingBox(), a = await at();
  await p.mouse.move(g.x + 90, g.y + 12);
  await p.mouse.down();
  await p.mouse.move(g.x + 150, g.y + 52, { steps: 4 });
  const b = await at();
  await p.mouse.move(3000, 3000);
  const far = await inside(t);
  await p.mouse.up();
  ok('it follows the mouse', Math.abs(b[0] - a[0] - 60) < 3 && Math.abs(b[1] - a[1] - 40) < 3, a + ' ' + b);
  ok('and stays on the screen', !far.out.length, far.out.join());
  const c = await at();
  await p.locator('.app-me .grip').focus();
  await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('ArrowUp');
  const d = await at();
  ok('the arrow keys move it', Math.abs(c[0] - d[0] - 20) < 2 && Math.abs(c[1] - d[1] - 20) < 2, c + ' ' + d);
  // your feet and the other keys of the house sleep
  const was = await ev(() => [moon.P.eye.x, moon.P.eye.z, moon.inside.lights, moon.m]);
  await ev(() => document.querySelector('#mac').focus());
  for (const k of ['w', 'l', 'm', 'z']) await p.keyboard.press(k);
  await go(0.4);
  ok('the keys of the house do nothing', JSON.stringify(was) === JSON.stringify(await ev(() => [moon.P.eye.x, moon.P.eye.z, moon.inside.lights, moon.m])));
  // the terminal, as the README says
  await ev(() => document.querySelector('.dock [data-go=shell]').click());
  await p.keyboard.type('kubeadm init');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(1300);
  ok('kubeadm init', await ev(() => /healthy after 501\.3ms/.test(document.querySelector('.app-shell').textContent)));
  await p.keyboard.type('open photos');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(500);
  ok('open photos', await ev(() => !!document.querySelector('.win.top.app-photos')));
  await ev(() => document.querySelectorAll('.reel button')[2].click());
  ok('another photo', await ev(() => document.querySelector('.photo b').textContent === 'Mocha'));
  // the game: one soft landing, one that is not
  await ev(() => document.querySelector('.dock [data-go=lander]').click());
  const land = v =>
    ev(v => {
      const G = moon.laptop.game;
      G.start();
      Object.assign(G.s, { x: (G.pad + G.wide / 2) * 40, y: G.land[G.pad] - 16, vx: 0, vy: v, a: 0 });
      for (let i = 0; i < 60 && !G.over; i++) G.step(0.02);
      return [G.good, G.level];
    }, v);
  ok('a soft landing', JSON.stringify(await land(10)) === '[true,1]');
  ok('too fast', JSON.stringify(await land(60)) === '[false,0]');
  await ev(() => moon.laptop.game.start());
  await p.keyboard.down('ArrowUp');
  await p.waitForTimeout(400);
  ok('the engine', await ev(() => moon.laptop.game.s.fuel < 1));
  await p.keyboard.up('ArrowUp');
  // another size: it is still on the glass
  await p.setViewportSize({ width: 1000, height: 640 });
  await p.waitForFunction(() => moon.W === 1000, null, { timeout: 20000, polling: 100 });
  await go(0.2);
  r = await inside(t);
  ok('another size', Math.abs(r.ratio - 1.547) < 0.01 && r.part < 0.97 && r.w <= 1000 && !r.out.length, JSON.stringify(r));
  await p.setViewportSize({ width: 700, height: 900 });
  await p.waitForFunction(() => moon.W === 700, null, { timeout: 20000, polling: 100 });
  await go(0.2);
  r = await inside(t);
  ok('a narrow window: the whole picture', r.w === 700 && r.h === 900 && !r.out.length, JSON.stringify(r));
  await p.setViewportSize({ width: 1280, height: 720 });
  await p.waitForFunction(() => moon.W === 1280, null, { timeout: 20000, polling: 100 });
  await go(0.2);
  r = await inside(t);
  ok('and wide again', Math.abs(r.ratio - 1.547) < 0.01 && r.part > 0.86 && r.part < 0.94 && !r.out.length, JSON.stringify(r));
  // escape: window after window, then you stand in the room again
  let n = 0;
  while (n++ < 14 && (await ev(() => moon.laptop.on))) await p.keyboard.press('Escape');
  await t.idle();
  await go(0.4);
  ok('escape leads back into the room', n === 6 && (await ev(() => moon.m === 'walk' && !document.querySelector('.moon.mac, .mac') && !document.querySelector('#top').inert)), n + (await ev(() => moon.m)));
  // away from there without closing it
  await t.act('laptop', 0.2);
  await ev(() => { moon.laptop.go('free'); document.querySelector('[data-go=egg]').click(); });
  await t.idle();
  await go(0.4);
  ok('to the thinking chair', await ev(() => !moon.laptop.on && moon.m === 'walk'));
  console.log('problems', t.bad.length, t.bad.join('|').slice(0, 600));
  bad += t.bad.length;
  await t.b.close();
  }
  if (PART !== 'wide')
  for (const [w, h] of [[390, 800], [844, 390]]) {
    t = await open({ w, h, dpr: 1, ctx: { hasTouch: true, isMobile: true }, store: { went: 1, met: 1 } });
    await t.go(0.4);
    await t.act('laptop', 0.3);
    for (const k of APPS) {
      await t.ev(k => moon.laptop.go(k), k);
      await t.p.waitForTimeout(260);
      const s = await inside(t);
      ok(`${w}: ${k}`, !s.out.length && s.w === w && s.h === h, JSON.stringify(s));
      if (['school', 'free', 'photos', 'lander'].includes(k)) await shot(t, `laptop-${w}-${k}`);
      await t.ev(k => document.querySelector(`.app-${k} .x`).click(), k);
    }
    await shot(t, `laptop-${w}`);
    await t.p.locator('.leave').tap();
    await t.idle();
    ok(`${w}: closed`, await t.ev(() => moon.m === 'walk' && !moon.laptop.on));
    bad += t.bad.length;
    if (t.bad.length) console.log(t.bad.join('|').slice(0, 500));
    await t.b.close();
  }
  console.log(bad ? `BAD ${bad}` : 'all good');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 700));
  process.exit(1);
});
