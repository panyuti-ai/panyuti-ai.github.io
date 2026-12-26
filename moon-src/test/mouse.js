// The mouse is your head: it goes to the right, and you look to the right. While you walk with W A S D nobody has to hold a button, and Esc
// gives the mouse back.
//   node test/mouse.js hold | walk | real | use | gone | things 0..3 | flight | refused | safari | button | rover | off | jobs golf | jobs helm |
//     jobs star | jobs egg
const { open } = require('./t.js'),
  part = process.argv[2] || 'hold',
  fail = [],
  ok = (name, yes, more = '') => {
    if (!yes) fail.push(name);
    console.log(yes ? 'ok   ' : 'WRONG', name, more);
  };
(async () => {
  const start = async (o = {}) => {
    const t = await open({ w: 1000, h: 640, ...o, store: { went: 1, met: 1, stroked: 1, helm: 1, ...o.store } }),
      p = t.p;
    await t.ev(() => {
      window.view = () => ({ yaw: moon.P.yawT, pitch: moon.P.pitchT });
      window.locked = () => document.pointerLockElement?.id === 'c';
      // a mouse that is kept in the middle only tells how far it went. the test browser tells nothing sensible, so this is done by hand
      window.nudge = (x, y, o = {}) =>
        document.querySelector('#c').dispatchEvent(
          new PointerEvent('pointermove', {
            bubbles: true,
            pointerId: 1,
            pointerType: 'mouse',
            movementX: x,
            movementY: y,
            clientX: 500,
            clientY: 320,
            ...o,
          }),
        );
    });
    t.wrong = () => t.bad.filter(b => !/KHR_parallel/.test(b));
    // hold a button and pull. how: how much the view changed
    t.pull = async (dx, dy, from = [520, 330], kind = 'mouse') => {
      const a = await t.ev(() => view());
      if (kind === 'mouse') {
        await p.mouse.move(...from);
        await p.mouse.down();
        for (let i = 1; i <= 8; i++) await p.mouse.move(from[0] + (dx * i) / 8, from[1] + (dy * i) / 8);
        await p.mouse.up();
      } else
        await t.ev(
          ([dx, dy, [x, y]]) => {
            const c = document.querySelector('#c'),
              s = (type, i) =>
                c.dispatchEvent(
                  new PointerEvent(type, {
                    bubbles: true,
                    pointerId: 7,
                    pointerType: 'touch',
                    button: 0,
                    buttons: 1,
                    clientX: x + (dx * i) / 8,
                    clientY: y + (dy * i) / 8,
                  }),
                );
            s('pointerdown', 0);
            for (let i = 1; i <= 8; i++) s('pointermove', i);
            s('pointerup', 8);
          },
          [dx, dy, from],
        );
      const b = await t.ev(() => view());
      return { yaw: b.yaw - a.yaw, pitch: b.pitch - a.pitch };
    };
    // walk forward and move the mouse a little: the browser is asked to keep it
    t.stride = async () => {
      await p.mouse.move(480, 300);
      await p.keyboard.down('w');
      await p.mouse.move(490, 302);
      await p.mouse.move(500, 304);
      await p.waitForTimeout(250);
    };
    t.end = async () => {
      ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
      await t.b.close();
    };
    return t;
  };
  const say = q => `yaw ${q.yaw.toFixed(3)}, pitch ${q.pitch.toFixed(3)}`;
  const P = {
    // ---- with a button: the view goes where the mouse goes. a finger still pulls the picture itself
    async hold() {
      const t = await start();
      let q = await t.pull(160, 0);
      ok('mouse to the right, you look to the right', q.yaw < -0.2 && Math.abs(q.pitch) < 0.01, say(q));
      q = await t.pull(-160, 0);
      ok('to the left, to the left', q.yaw > 0.2 && Math.abs(q.pitch) < 0.01, say(q));
      q = await t.pull(0, -90);
      ok('up, up', q.pitch > 0.1 && Math.abs(q.yaw) < 0.01, say(q));
      q = await t.pull(0, 90);
      ok('down, down', q.pitch < -0.1 && Math.abs(q.yaw) < 0.01, say(q));
      q = await t.pull(160, 0, undefined, 'touch');
      ok('a finger pulls the picture, as before', q.yaw > 0.2 && Math.abs(q.pitch) < 0.01, say(q));
      // from a label, too
      const l = await t.ev(() => {
        const b = [...document.querySelectorAll('#tags .tag')]
          .filter(b => !b.hidden && !b.classList.contains('under'))
          .map(b => b.getBoundingClientRect())
          .find(r => r.width > 20 && r.left > 200 && r.right < 700 && r.top > 120 && r.bottom < 480);
        return b && [b.left + b.width / 2, b.top + b.height / 2];
      });
      if (l) {
        q = await t.pull(120, 0, l);
        ok('the same when you start on a label', q.yaw < -0.15, say(q));
        ok('and the label was not pressed', await t.ev(() => moon.m === 'walk' && !moon.ui.isOpen));
      } else ok('there is a label to start on', false);
      ok('the mouse stays free', await t.ev(() => !document.pointerLockElement));
      ok(
        'the cursor is no hand that pulls the picture',
        !/grab/.test(await t.ev(() => getComputedStyle(document.querySelector('#c')).cursor)),
      );
      await t.end();
    },
    // ---- without a button, while you walk
    async walk() {
      const t = await start(),
        p = t.p;
      let a = await t.ev(() => view());
      await p.mouse.move(480, 300);
      await p.mouse.move(560, 300);
      ok('a mouse without a key only points', Math.abs((await t.ev(() => view())).yaw - a.yaw) < 1e-6 && !(await t.ev(() => locked())));
      await p.keyboard.down('w');
      await p.waitForTimeout(200);
      ok('keys alone do not take the mouse', !(await t.ev(() => locked())));
      await p.mouse.move(580, 302);
      await p.waitForTimeout(250);
      ok('key and mouse together: it belongs to your head', await t.ev(() => locked()));
      const turn = (x, y, o) =>
        t.ev(
          ([x, y, o]) => {
            const a = view();
            nudge(x, y, o);
            const b = view();
            return { yaw: b.yaw - a.yaw, pitch: b.pitch - a.pitch };
          },
          [x, y, o],
        );
      let q = await turn(100, 0);
      ok('to the right', q.yaw < -0.15 && q.yaw > -0.6 && !q.pitch, say(q));
      q = await turn(0, -60);
      ok('up', q.pitch > 0.08 && !q.yaw, say(q));
      await p.keyboard.up('w');
      q = await turn(-100, 0);
      ok('it stays like this when you stand still', q.yaw > 0.15, say(q));
      const jump = await t.ev(async () => {
        const by = () => {
            const a = view().yaw;
            nudge(1100, 0);
            return Math.abs(view().yaw - a);
          },
          tick = () => (moon.step(1 / 60), moon.step(1 / 60));
        tick();
        const wild = by();
        // the same way, when the last picture was long ago
        await new Promise(r => setTimeout(r, 200));
        moon.step(1 / 60);
        return { wild, slow: by() };
      });
      ok('a wild jump of the mouse is no movement', !jump.wild, JSON.stringify(jump));
      ok('but a slow computer hears of a long way at once', jump.slow > 1);
      ok('a dot shows where you look', await t.ev(() => +getComputedStyle(document.querySelector('#aim')).opacity > 0.5));
      ok(
        'the page says how to get the mouse back',
        /esc/i.test(await t.ev(() => document.querySelector('#hint').textContent)),
        await t.ev(() => document.querySelector('#hint').textContent),
      );
      await p.keyboard.press('Escape');
      await p.waitForTimeout(200);
      ok('Esc gives it back', !(await t.ev(() => locked())));
      await p.waitForTimeout(300);
      ok('and the dot is gone', await t.ev(() => +getComputedStyle(document.querySelector('#aim')).opacity < 0.1));
      ok('you are still here', await t.ev(() => moon.m === 'walk' && !moon.ui.isOpen));
      // Esc while you walk: it is yours, although the key is still down
      await t.stride();
      ok('walking again takes it again', await t.ev(() => locked()));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(100);
      a = await t.ev(() => view());
      await p.keyboard.down('w');
      await p.mouse.move(520, 300);
      await p.mouse.move(540, 300);
      await p.waitForTimeout(700);
      await p.keyboard.down('w');
      await p.mouse.move(560, 300);
      await p.waitForTimeout(150);
      ok(
        'after Esc it stays yours while you walk on',
        !(await t.ev(() => locked())) && Math.abs((await t.ev(() => view())).yaw - a.yaw) < 1e-6,
      );
      await p.keyboard.up('w');
      await t.stride();
      ok('until the next first step', await t.ev(() => locked()));
      await p.keyboard.up('w');
      await p.keyboard.press('Escape');
      await p.waitForTimeout(100);
      // the arrow keys do not take it: who uses them does not use the mouse
      await p.keyboard.down('ArrowUp');
      await p.mouse.move(400, 300);
      await p.mouse.move(430, 300);
      await p.waitForTimeout(200);
      ok('the arrow keys do not take it', !(await t.ev(() => locked())));
      await p.keyboard.up('ArrowUp');
      await t.end();
    },
    // ---- the browser itself, and not only the page: it keeps the mouse, and gives it back (see o.lock in t.js)
    async real() {
      const t = await start({ lock: true }),
        p = t.p;
      await t.stride();
      ok('the browser keeps the mouse', await t.ev(() => locked()));
      await p.keyboard.up('w');
      await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
      ok('and gives it back', !(await t.ev(() => locked())));
      await t.end();
    },
    // ---- a click uses what is under the dot. as soon as something opens, you have the mouse again
    async use() {
      const t = await start(),
        p = t.p;
      await t.stride();
      await p.keyboard.up('w');
      ok('it belongs to your head', await t.ev(() => locked()));
      const s = await t.ev(async () => {
        moon.P.stand(0.4, 1.4, 'room');
        const s = moon.spots.find(s => s.id === 'laptop');
        moon.P.face(s.pos ? s.pos() : s.at, true);
        await go(0.3);
        return { hover: moon.ui.hover?.id, dot: document.querySelector('#aim').className };
      });
      ok('the thing under the dot', s.hover === 'laptop' && /on/.test(s.dot), JSON.stringify(s));
      // the words of a sign count, too: turn until they are in the middle, and the thing itself is not
      const w = await t.ev(async () => {
        const s = moon.spots.find(s => s.id === 'laptop'),
          b = () => document.querySelectorAll('#tags .tag.on span')[0]?.getBoundingClientRect(),
          out = [];
        for (let i = 0; i < 40; i++) {
          moon.P.pitch = moon.P.pitchT += 0.006;
          await go(0.05);
          const r = b();
          out.push(
            moon.hit(500, 320)?.id === 'laptop'
              ? 'thing'
              : moon.ui.hover?.id === 'laptop' && r && r.top < 320 && r.bottom > 320
                ? 'words'
                : '-',
          );
        }
        return out.join(' ');
      });
      ok('the words of its sign count, too', /thing words words/.test(w), w);
      const click = () =>
        t.ev(() => {
          const c = document.querySelector('#c');
          for (const k of ['pointerdown', 'pointerup'])
            c.dispatchEvent(
              new PointerEvent(k, {
                bubbles: true,
                pointerId: 1,
                pointerType: 'mouse',
                button: 0,
                buttons: k === 'pointerdown' ? 1 : 0,
                clientX: 3,
                clientY: 3,
              }),
            );
        });
      // nothing there: a click does nothing. walking is what the keys are for
      await t.ev(async () => {
        moon.P.face([0.4, 3.1, 1.2], true);
        moon.P.pitch = moon.P.pitchT = 1.2;
        await go(0.3);
      });
      ok('nothing under the dot', await t.ev(() => !moon.ui.hover && !/on/.test(document.querySelector('#aim').className)));
      await click();
      await t.ev(async () => {
        moon.P.pitch = moon.P.pitchT = -1.1;
        moon.P.yaw = moon.P.yawT = 2.4;
        await go(0.3);
      });
      await click();
      ok('a click on the floor does not send you there', await t.ev(() => !moon.P.goal && moon.m === 'walk'));
      await t.ev(async () => {
        const s = moon.spots.find(s => s.id === 'laptop');
        moon.P.face(s.pos ? s.pos() : s.at, true);
        await go(0.3);
      });
      await click();
      await t.ev(() => go(0.2));
      await p.waitForTimeout(200);
      await t.idle();
      ok('a click opens the laptop', await t.ev(() => moon.laptop.on));
      ok('and you have the mouse again', !(await t.ev(() => locked())));
      await t.idle();
      await t.ev(() => moon.laptop.close());
      await t.idle();
      await t.go(0.3);
      ok('closed, and the mouse is still free', await t.ev(() => moon.m === 'walk' && !locked()));
      await t.stride();
      ok('the next steps take it again', await t.ev(() => locked()));
      await p.keyboard.up('w');
      await p.keyboard.press('m');
      await t.ev(() => go(0.2));
      await p.waitForTimeout(150);
      ok('the map gives it back', await t.ev(() => moon.ui.isOpen && !locked()));
      await t.end();
    },
    // ---- something vanishes while you look at it: a house pops under your click, or a stone falls on it. the dot lets go, and that is all.
    // (once every picture after that was a mistake, and a second and a half later there was the plain page)
    async gone() {
      const t = await start({ w: 900, h: 560 }),
        p = t.p;
      await t.stride();
      await p.keyboard.up('w');
      const q = await t.ev(async () => {
        const H = moon.outside.helm,
          c = document.querySelector('#c'),
          // some steps away from a house, and straight at it
          look = async () => {
            const s = H.slot.find(s => s.st === 'ok'),
              spot = moon.spots.find(q => q.id === 'pod' + s.i);
            moon.P.stand(s.x, s.z + 5.5, 'out');
            moon.P.face(spot.pos(), true);
            await go(0.3);
            return { s, spot, before: moon.ui.hover === spot };
          },
          after = async ({ s, spot, before }) => {
            await go(0.1);
            const gone = !spot.pos() && moon.ui.hover !== spot;
            // a new one comes soon, and it can be looked at like the old one
            for (let i = 0; i < 60 && H.ok < H.want; i++) await go(0.5);
            return { before, gone, again: H.ok >= H.want, st: s.st };
          },
          out = {};
        let l = await look();
        for (const k of ['pointerdown', 'pointerup'])
          c.dispatchEvent(
            new PointerEvent(k, { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: k === 'pointerdown' ? 1 : 0 }),
          );
        out.click = await after(l);
        // the stone picks a house by chance. so there is only one, and you look at it
        const was = H.want;
        H.set(1);
        for (let i = 0; i < 60 && !(H.ok === 1 && H.here.length === 1); i++) await go(0.5);
        l = await look();
        H.rock = 0.01;
        await go(0.05);
        out.stone = await after(l);
        H.set(was);
        out.head = locked();
        return out;
      });
      for (const [k, what] of [
        ['click', 'you pop a house'],
        ['stone', 'a stone falls on it'],
      ])
        ok(`${what}, and the dot lets go`, q[k].before && q[k].gone && q[k].again, JSON.stringify(q[k]));
      ok('it still belongs to your head', q.head);
      // and every other thing that can vanish, in every way to ask for its place
      const l = await t.ev(() => {
        const wrong = [];
        for (const s of moon.spots.filter(s => s.pos)) {
          const { pos, seen } = s;
          s.seen = true;
          s.pos = () => null;
          for (const [k, f] of Object.entries({ look: () => moon.hit(500, 300), use: () => moon.use(), face: () => moon.face(s) }))
            try {
              f();
            } catch (e) {
              wrong.push(`${s.id} ${k}: ${e.message}`);
            }
          Object.assign(s, { pos, seen });
          if (moon.cine.busy) moon.cine.skip();
        }
        return wrong;
      });
      ok('nothing minds when a thing is not there', !l.length, l.slice(0, 6).join(' | '));
      // on the plain page you need the mouse
      await t.idle();
      await t.stride();
      await p.keyboard.up('w');
      const had = await t.ev(() => locked());
      await t.ev(() => document.querySelector('[data-nav=plain]').click());
      await p.waitForTimeout(200);
      ok('the plain page gives you the mouse', had && !(await t.ev(() => locked())), `${had}`);
      await t.end();
    },
    // ---- look at every single thing and click it. n: this quarter of them
    async things(n = +process.argv[3] || 0) {
      const t = await start({ w: 700, h: 440, store: { asked: 1 } }),
        l = await t.ev(async n => {
          const c = document.querySelector('#c'),
            P = moon.P,
            out = [],
            at = s => (s.pos ? s.pos() : s.at),
            key = (type, code) =>
              document.body.dispatchEvent(
                new KeyboardEvent(type, { code, key: code.slice(3).toLowerCase(), bubbles: true, cancelable: true }),
              ),
            home = async () => {
              for (let i = 0; i < 9 && (moon.m !== 'walk' || moon.ui.isOpen || moon.cine.busy); i++) {
                moon.back();
                await go(2);
              }
            },
            // from where can it be seen, and be under the dot?
            find = async s => {
              // a house on the platform is sometimes away for a moment, and comes back by itself
              for (let i = 0; i < 60 && !at(s); i++) await go(0.5);
              for (let d = s.area === 'room' ? 1 : 2; d < 9; d += s.area === 'room' ? 0.5 : 1)
                for (let k = 0; k < 12; k++) {
                  if (!at(s)) continue;
                  const [x, , z] = at(s),
                    X = x + Math.sin(k * 0.5236) * d,
                    Z = z + Math.cos(k * 0.5236) * d;
                  if (s.area === 'room' && (Math.abs(X) > 2.4 || Z < -0.7 || Z > 3.6)) continue;
                  P.stand(X, Z, s.area === 'room' ? 'room' : 'out');
                  P.face(at(s), true);
                  await go(0.1);
                  if (moon.ui.hover === s) return true;
                }
            };
          Object.assign(moon.outside.items.swing, { k: 1 });
          Object.assign(moon.outside.items.door, { k: 1 });
          Object.assign(moon.outside.items.dome, { k: 1 });
          moon.outside.flagAt ||= [9, moon.outside.sc.h?.(9, 9) ?? 0, 9];
          const all = moon.spots.filter(s => s.r && s.area !== 'sky' && !s.off && (!s.in || s.in === 'helm') && at(s));
          for (const s of all.filter((_, i) => i % 4 === n)) {
            await home();
            for (let i = 0; i < 60 && !locked(); i++) {
              key('keydown', 'KeyW');
              nudge(1, 0);
              await new Promise(r => setTimeout(r, 50));
              nudge(1, 0);
              key('keyup', 'KeyW');
              await go(0.04);
            }
            const r = { id: s.id, head: locked(), found: !!(await find(s)) };
            for (const k of ['pointerdown', 'pointerup'])
              c.dispatchEvent(
                new PointerEvent(k, { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: k === 'pointerdown' ? 1 : 0 }),
              );
            await go(3);
            r.m = moon.m;
            out.push(r);
          }
          await home();
          return out;
        }, n);
      ok(
        'every thing can be looked at and clicked',
        l.length > 9 && l.every(r => r.head && r.found),
        l.map(r => `${r.id}${r.head && r.found ? '' : ` (${r.head ? 'not found' : 'no head'})`} ${r.m}`).join(', '),
      );
      await t.end();
    },
    // ---- on the way through the airlock nobody turns your head, and outside it goes on
    async flight() {
      const t = await start({ w: 700, h: 460 });
      await t.stride();
      await t.p.keyboard.up('w');
      const q = await t.ev(async () => {
        void moon.goOut();
        const o = { n: 0, turned: 0 };
        for (let i = 0; i < 900 && (i < 20 || moon.cine.busy); i++) {
          await go(1 / 30);
          if (moon.cine.busy && locked()) {
            const a = view();
            nudge(60, 20);
            o.n++;
            o.turned = Math.max(o.turned, Math.abs(view().yaw - a.yaw), Math.abs(view().pitch - a.pitch));
          }
        }
        return o;
      });
      ok('on the way nobody turns your head', q.n > 50 && !q.turned, JSON.stringify(q));
      await t.go(0.5);
      ok('outside it still belongs to your head', await t.ev(() => moon.m === 'walk' && moon.P.area === 'out' && locked()));
      const yaw = await t.ev(() => {
        const a = view().yaw;
        nudge(100, 0);
        return view().yaw - a;
      });
      ok('and you look around again', yaw < -0.15, yaw.toFixed(3));
      await t.end();
    },
    // ---- a browser that does not want to: the mouse turns your head as long as you walk
    async refused() {
      for (const how of ['says no', 'only sends an event', 'throws', 'has never heard of it']) {
        const t = await start(),
          p = t.p;
        await t.ev(how => {
          window.asked = 0;
          const c = document.querySelector('#c');
          c.requestPointerLock = {
            'says no': () => (asked++, Promise.reject(new DOMException('no', 'NotAllowedError'))),
            'only sends an event': () => (asked++, setTimeout(() => document.dispatchEvent(new Event('pointerlockerror'))), undefined),
            throws: () => {
              asked++;
              throw new Error('no');
            },
          }[how];
        }, how);
        const a = await t.ev(() => view());
        await p.mouse.move(480, 300);
        await p.keyboard.down('w');
        for (let i = 0; i < 6; i++) await p.mouse.move(490 + i * 12, 300);
        const b = await t.ev(() => view());
        await p.keyboard.up('w');
        for (let i = 0; i < 6; i++) await p.mouse.move(560 - i * 12, 300);
        const c = await t.ev(() => view());
        ok(
          `${how}: the mouse turns your head while you walk`,
          b.yaw - a.yaw < -0.08,
          `yaw ${(b.yaw - a.yaw).toFixed(3)}, asked ${await t.ev(() => asked)} times`,
        );
        ok(`${how}: and points again when you stand`, Math.abs(c.yaw - b.yaw) < 1e-6);
        ok(`${how}: nothing broke`, !t.wrong().length, t.wrong().join(' | '));
        await t.b.close();
      }
    },
    // ---- Safari: only while a key goes down. a key that is held down goes down again and again
    async safari() {
      const t = await start(),
        p = t.p;
      await t.ev(() => {
        window.asked = [];
        const c = document.querySelector('#c'),
          real = c.requestPointerLock.bind(c);
        c.requestPointerLock = () => {
          const key = window.event?.type === 'keydown';
          asked.push(key);
          if (key) real();
          else setTimeout(() => document.dispatchEvent(new Event('pointerlockerror')));
        };
      });
      await p.mouse.move(480, 300);
      await p.keyboard.down('w');
      const a = await t.ev(() => view());
      await p.mouse.move(520, 300);
      await p.waitForTimeout(100);
      ok(
        'the first movement cannot take it, but it turns your head',
        await t.ev(a => !locked() && view().yaw < a.yaw - 0.03, a),
        JSON.stringify(await t.ev(() => asked)),
      );
      await p.keyboard.down('w');
      await p.waitForTimeout(250);
      ok('the key repeats itself: now it belongs to your head', await t.ev(() => locked()), JSON.stringify(await t.ev(() => asked)));
      await p.keyboard.up('w');
      await t.end();
    },
    // ---- a button that is still down when the browser takes the mouse
    async button() {
      const t = await start(),
        p = t.p;
      await t.ev(() => {
        const c = document.querySelector('#c'),
          real = c.requestPointerLock.bind(c);
        c.requestPointerLock = () => new Promise(r => setTimeout(() => r(real()), 200));
      });
      await p.mouse.move(480, 300);
      await p.keyboard.down('w');
      await p.mouse.move(490, 300);
      await p.mouse.down();
      ok('the hand holds something', await t.ev(() => moon.P.held));
      await p.waitForTimeout(450);
      ok('now the browser has taken the mouse', await t.ev(() => locked()));
      await p.mouse.up();
      ok('the hand is empty again', await t.ev(() => !moon.P.held));
      await p.keyboard.up('w');
      // a finger on the same screen works as always
      const q = await t.pull(160, 0, undefined, 'touch');
      ok('a finger still pulls the picture', q.yaw > 0.2, say(q));
      await t.end();
    },
    // ---- where the mouse has another job, you have it
    async jobs() {
      const t = await start({ w: 700, h: 460 }),
        p = t.p,
        which = process.argv[3];
      for (const [name, go, mode] of [
        ['golf', () => void moon.place('golf'), 'golf'],
        ['the wheel', () => void moon.place('helm'), 'helm'],
        ['the stars', () => void moon.place('chair'), 'star'],
        ['the hanging chair', () => void moon.spots.find(s => s.id === 'egg').act(), 'egg'],
      ].filter(q => !which || q[2] === which)) {
        await t.stride();
        const before = await t.ev(() => locked());
        await p.keyboard.up('w');
        await t.ev(go);
        await t.idle();
        await t.go(0.4);
        await p.waitForTimeout(150);
        const q = await t.ev(() => ({ m: moon.m, locked: locked() }));
        ok(`${name}: you have the mouse`, before && q.m === mode && !q.locked, JSON.stringify({ before, ...q }));
        await t.ev(m => void moon.act(m === 'egg' ? 'up' : 'quit'), mode);
        await t.idle();
        await t.go(0.5);
      }
      await t.end();
    },
    // ---- in the rover you look around with the mouse, too. the first Esc is for the mouse, the second one for getting out
    async rover() {
      const t = await start({ w: 700, h: 460 }),
        p = t.p;
      await t.ev(() => {
        moon.P.stand(2, -9, 'out');
        moon.noAir?.();
      });
      await t.act('rover', 0.5);
      await t.stride();
      ok('driving: it belongs to your head', await t.ev(() => moon.m === 'drive' && locked()));
      const q = await t.ev(async () => {
        const R = moon.outside.rover,
          off = () => moon.P.yaw - R.yaw,
          a = off();
        for (let i = 0; i < 12; i++) {
          nudge(25, 0);
          moon.step(1 / 60);
        }
        const b = off();
        for (let i = 0; i < 45; i++) moon.step(1 / 60);
        const c = off();
        for (let i = 0; i < 400; i++) moon.step(1 / 60);
        return { turned: b - a, kept: c - a, late: off() - a };
      });
      ok('you can look to the side while you drive', q.turned < -0.4 && q.kept < -0.3, JSON.stringify(q));
      ok('later your eyes are on the way again', Math.abs(q.late) < 0.35, q.late.toFixed(2));
      await p.keyboard.up('w');
      await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
      ok('one Esc: the mouse is yours, and you still sit', await t.ev(() => moon.m === 'drive' && !locked()));
      await p.waitForTimeout(300);
      await p.keyboard.press('Escape');
      await t.idle();
      await t.go(0.5);
      ok('another one: you are out', await t.ev(() => moon.m === 'walk'));
      await t.end();
    },
    // ---- who does not like it, turns it off
    async off() {
      const t = await start(),
        p = t.p;
      await t.ev(() => moon.act('help'));
      await t.idle();
      const box = await t.ev(() => {
        const b = document.querySelector('#steer');
        return b && { on: b.checked, text: b.parentNode.textContent.trim() };
      });
      ok('the help has a switch for it', !!box?.on, JSON.stringify(box));
      await t.ev(() => document.querySelector('#steer')?.click());
      await t.ev(() => moon.ui.close());
      await t.idle();
      await t.go(0.3);
      const a = await t.ev(() => view());
      await t.stride();
      ok('off: the mouse stays free', await t.ev(() => !locked()));
      ok('and does not turn your head', Math.abs((await t.ev(() => view())).yaw - a.yaw) < 1e-6);
      await p.keyboard.up('w');
      ok('the page remembers it', await t.ev(() => /"?steer/.test(JSON.stringify({ ...localStorage })) && !moon.mouse.want));
      const f = await start({ ctx: { hasTouch: true, isMobile: true }, w: 390, h: 760 });
      ok(
        'a phone does not have this switch',
        await f.ev(async () => {
          moon.act('help');
          await go(2);
          return moon.ui.touch && moon.ui.isOpen && !document.querySelector('#steer');
        }),
      );
      await f.b.close();
      await t.end();
    },
  };
  if (!P[part]) throw new Error('there is no part ' + part);
  await P[part]();
  console.log(fail.length ? `FAILED: ${fail.join('; ')}` : 'all fine');
  process.exit(fail.length ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.stack || e);
  process.exit(1);
});
