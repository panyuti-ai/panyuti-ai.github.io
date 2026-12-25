// Somebody stays for a long time. Some things only happen when the time has come: a stone falls on a house every minute or two, the animals
// go to sleep, a record ends. In every place some minutes go by, with the mouse as the head, the animals around and the sound on. Nothing
// may break, and nothing may pile up.   node test/long.js 0..3
const { open } = require('./t.js'),
  part = +process.argv[2] || 0;
(async () => {
  const t = await open({ w: 700, h: 440, store: { went: 1, met: 1, stroked: 1, helm: 1, asked: 1 } }),
    fail = [],
    ok = (name, yes, more = '') => {
      if (!yes) fail.push(name);
      console.log(yes ? 'ok   ' : 'WRONG', name, more);
    },
    l = await t.ev(async part => {
      const c = document.querySelector('#c'),
        P = moon.P,
        O = moon.outside,
        out = [],
        head = () => !!document.pointerLockElement,
        key = (type, code) =>
          document.body.dispatchEvent(new KeyboardEvent(type, { code, key: code.slice(3).toLowerCase(), bubbles: true, cancelable: true })),
        slide = (x, y) =>
          c.dispatchEvent(
            new PointerEvent('pointermove', { bubbles: true, pointerId: 1, pointerType: 'mouse', movementX: x, movementY: y }),
          ),
        // everything that could pile up
        heap = () => ({
          films: moon.cine.list.length,
          lights: O.extra.length,
          elements: document.querySelectorAll('*').length,
          things: (() => {
            let n = 0;
            moon.sc.scene.traverse(() => n++);
            return n;
          })(),
          pictures: moon.sc.r.info.memory.textures,
          shapes: moon.sc.r.info.memory.geometries,
        }),
        PLACES = {
          desk: () => moon.place('desk'),
          egg: async () => {
            await moon.place('desk');
            await moon.spots.find(s => s.id === 'egg').act();
          },
          night: async () => {
            await moon.place('desk');
            moon.sunAt(-0.7);
          },
          houses: async () => {
            await moon.place('porch');
            const l = O.helm.slot.filter(s => s.st === 'ok'),
              s = l[l.length >> 1];
            P.stand(s.x + 0.5, s.z + 6, 'out');
            P.face([s.x, s.y + 1, s.z], true);
          },
          wheel: () => moon.place('helm'),
          porch: () => moon.place('porch'),
          lamp: () => moon.place('lamp4'),
          stars: () => moon.place('chair'),
          scope: () => moon.place('scope'),
          rover: () => moon.place('rover'),
          golf: () => moon.place('golf'),
          swing: async () => {
            await moon.place('porch');
            O.items.swing.k = 1;
            await moon.spots.find(s => s.id === 'swing').act();
          },
        };
      moon.sound(true);
      moon.pets.call();
      for (const k of Object.keys(PLACES).filter((_, i) => i % 4 === part)) {
        for (let i = 0; i < 9 && (moon.m !== 'walk' || moon.ui.isOpen || moon.cine.busy); i++) {
          moon.back();
          await go(2);
        }
        void PLACES[k]();
        for (let i = 0; i < 30; i++) {
          await go(1);
          if (!moon.cine.busy && i > 3) break;
        }
        if (moon.m === 'walk')
          for (let i = 0; i < 60 && !head(); i++) {
            key('keydown', 'KeyW');
            slide(1, 0);
            await new Promise(r => setTimeout(r, 50));
            slide(1, 0);
            key('keyup', 'KeyW');
            await go(0.04);
          }
        const r = { k, m: moon.m, head: head() },
          a = heap();
        let sick = 0;
        // five minutes. now and then you look around a little
        for (let i = 0; i < 5 * 60; i++) {
          if (r.head) slide(Math.sin(i) * 9, Math.cos(i * 0.7) * 3);
          await go(1, 1 / 20);
          moon.ready();
          if (moon.ill) sick++;
        }
        const b = heap();
        Object.assign(r, {
          after: moon.m,
          sick,
          told: { ...moon.told },
          more: Object.entries(b)
            .filter(([k, v]) => v > a[k] * 1.25 + 6)
            .map(([k, v]) => `${k} ${a[k]} > ${v}`),
        });
        out.push(r);
      }
      return out;
    }, part);
  for (const r of l)
    ok(
      `five minutes: ${r.k}`,
      !r.sick && !Object.keys(r.told).length && !r.more.length && r.after === r.m && (r.m !== 'walk' || r.head),
      JSON.stringify(r),
    );
  ok('nothing broke', !t.bad.filter(b => !/KHR_parallel/.test(b)).length, t.bad.slice(0, 4).join(' | '));
  await t.b.close();
  console.log(fail.length ? `FAILED: ${fail.join('; ')}` : 'all fine');
  process.exit(fail.length ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.stack || e);
  process.exit(1);
});
