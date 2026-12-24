// Mocha and the puppy: both keys, all four combinations, through the doors with you, skipping the film, less motion, called from far
// away, sent home, stroked, on the rover, asleep when the light is off, and a long walk on which they must keep up. node pets.js [part]
const { open } = require('./t.js'),
  part = process.argv[2] || 'keys',
  fail = [],
  ok = (name, yes, more = '') => {
    if (!yes) fail.push(name);
    console.log(yes ? 'ok   ' : 'WRONG', name, more);
  };
const S = () =>
  moon.pets.list.map(p => ({
    who: p.who,
    with: p.with,
    now: p.now,
    stage: p.stage,
    area: p.area,
    at: p.b.at.toArray(),
    far: p.toYou,
    seen: p.inView(),
    helm: p.worn,
    nan: !p.b.at.toArray().every(Number.isFinite),
  }));
(async () => {
  const start = async o => {
      const t = await open({ w: 640, h: 360, ...o, store: { went: 1, met: 1, stroked: 1, ...o?.store } });
      return { ...t, s: () => t.ev(S), wrong: () => t.bad.filter(b => !/KHR_parallel/.test(b)) };
    },
    P = {
      // ---- the keys and what is remembered
      async keys() {
        let t = await start();
        await t.go(0.5);
        let q = await t.s();
        ok('both start at home', q.every(p => !p.with && p.stage === 'in' && p.area === 'room'));
        ok('two buttons', (await t.p.locator('#pets .pet').count()) === 2 && (await t.p.locator('#pets').isVisible()));
        for (const [key, want] of [
          ['KeyZ', [true, false]],
          ['KeyX', [true, true]],
          ['KeyZ', [false, true]],
          ['KeyX', [false, false]],
          ['KeyV', [true, true]],
          ['KeyV', [false, false]],
          ['KeyZ', [true, false]],
          ['KeyV', [true, true]],
        ]) {
          await t.p.keyboard.press(key);
          await t.go(0.2);
          q = await t.s();
          const chips = await t.p.locator('#pets .pet').evaluateAll(l => l.map(b => b.getAttribute('aria-pressed') + ' ' + b.querySelector('small').textContent));
          ok(`${key} gives ${want}`, q.every((p, i) => p.with === want[i]) && chips.every((c, i) => c === (want[i] ? 'true with you' : 'false at home')), chips.join(', '));
        }
        await t.go(5);
        q = await t.s();
        ok('they sit in front of you', q.every(p => p.now === 'follow' && p.far < 3.4), q.map(p => p.far.toFixed(1)).join(' '));
        await t.p.locator('#pets .pet').first().click();
        await t.go(0.3);
        q = await t.s();
        ok('a click on the face sends Mocha home', !q[0].with && q[1].with);
        await t.go(6);
        q = await t.s();
        ok('Mocha is at its place again', q[0].now === 'home' && q[0].stage === 'in');
        ok('the choice is kept', (await t.ev(() => localStorage.getItem('moon.pets'))) === '["dog"]');
        ok('nothing broke', !t.wrong().length && !q.some(p => p.nan), t.wrong().join(' | '));
        await t.b.close();
        t = await start({ store: { pets: ['dog'] } });
        await t.go(0.3);
        q = await t.s();
        ok('after coming back the puppy is with you', !q[0].with && q[1].with && q[1].now === 'follow');
        ok('nothing broke then', !t.wrong().length, t.wrong().join(' | '));
        await t.b.close();
      },
      // ---- together through the airlock, there and back, and the film skipped
      async doors() {
        const t = await start({ store: { pets: ['mocha', 'dog'] } });
        await t.go(1);
        for (const [f, area, stage] of [
          ['goOut', 'out', 'out'],
          ['goIn', 'room', 'in'],
        ]) {
          await t.ev(f => {
            moon[f]();
          }, f);
          let marks = [0, 0],
            T = 0;
          for (; T < 24 && (await t.ev(() => moon.cine.busy > 0)); T += 0.25) {
            await t.go(0.25);
            const m = await t.ev(() => (moon.pets.film ? moon.pets.list.map(p => p.mark) : null));
            if (m) marks = marks.map((v, i) => Math.max(v, m[i]));
          }
          await t.go(3);
          const q = await t.s();
          ok(`${f}: both come along`, q.every(p => p.stage === stage && p.now === 'follow'), `${T.toFixed(1)} s, marks ${marks}`);
          ok(`${f}: they did their part`, marks.every(m => m >= 2) && T < 17);
          ok(`${f}: helmets`, q.every(p => p.helm === (area === 'out')));
          ok(`${f}: they are near`, q.every(p => p.far < 6.5), q.map(p => p.far.toFixed(1)).join(' '));
          ok(`${f}: the doors are shut`, await t.ev(() => !Object.values(moon.doors).some(d => Object.values(d).some(k => k > 0.01))));
        }
        for (const [f, wait, area] of [
          ['goOut', 0.4, 'out'],
          ['goIn', 2.5, 'room'],
          ['goOut', 4.2, 'out'],
          ['goIn', 0.1, 'room'],
          ['goOut', 8.6, 'out'],
        ]) {
          await t.ev(f => {
            moon[f]();
          }, f);
          await t.go(wait);
          await t.ev(() => moon.cine.skip());
          await t.idle();
          await t.go(1.5);
          const q = await t.s();
          ok(`${f} skipped after ${wait} s`, q.every(p => p.stage === (area === 'out' ? 'out' : 'in') && p.far < 8 && p.helm === (area === 'out')) && (await t.ev(() => moon.m)) === 'walk', q.map(p => p.now + ' ' + p.far.toFixed(1)).join(', '));
        }
        ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
        await t.b.close();
      },
      // ---- only one of them, called and sent home from outside, and home alone
      async call() {
        const t = await start();
        await t.go(0.3);
        await t.ev(() => {
          moon.goOut();
        });
        await t.idle();
        let q = await t.s();
        ok('nobody comes along uninvited', q.every(p => p.stage === 'in' && p.area === 'room'));
        for (const [place, most] of [
          ['porch', 9],
          ['lamp1', 11],
          ['lamp5', 14],
          ['golf', 14],
          ['dish', 14],
        ]) {
          await t.ev(p => {
            moon.place(p);
          }, place);
          await t.idle();
          for (const i of [0, 1]) {
            await t.ev(i => moon.pets.call(i), i);
            let T = 0;
            for (; T < most; T += 0.5) {
              await t.go(0.5);
              if ((await t.s())[i].far < 5.8 && (await t.s())[i].now === 'follow') break;
            }
            q = await t.s();
            ok(`${place}: ${q[i].who} comes to you`, q[i].far < 5.8 && q[i].helm, `after ${T.toFixed(1)} s, ${q[i].far.toFixed(1)} m`);
          }
          await t.go(2);
          q = await t.s();
          ok(`${place}: you see them`, q.every(p => p.seen), q.map(p => p.far.toFixed(1) + (p.seen ? '' : ' hidden')).join(', '));
          await t.ev(() => moon.pets.call());
          let T = 0;
          for (; T < 30 && (await t.s()).some(p => p.stage !== 'in'); T += 1) await t.go(1);
          q = await t.s();
          ok(`${place}: both are home again`, q.every(p => p.stage === 'in' && p.area === 'room' && !p.helm), `after ${T} s`);
        }
        // one of each
        await t.ev(() => moon.pets.call(1));
        await t.go(9);
        await t.ev(() => {
          moon.goIn();
        });
        await t.idle();
        await t.go(4);
        q = await t.s();
        ok('one was at home, one was with you', q[0].stage === 'in' && q[1].stage === 'in' && q[1].now === 'follow' && q[0].now === 'home', q.map(p => p.now).join(' '));
        ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
        await t.b.close();
      },
      // ---- kneel down and stroke, with the mouse, with the space key, and stand up in every way
      async stroke() {
        const t = await start({ store: { pets: ['dog'] } });
        await t.go(3);
        const click = async i => {
            const [x, y] = await t.ev(i => {
              const p = moon.pets.list[i],
                v = p.b.at.clone();
              v.y += p.K.high * 0.62;
              v.project(moon.sc.cam);
              return [(v.x * 0.5 + 0.5) * moon.W, (-v.y * 0.5 + 0.5) * moon.H];
            }, i);
            await t.p.mouse.move(x, y);
            await t.go(0.1);
            await t.p.mouse.click(x, y);
            await t.idle();
            await t.go(0.2);
          },
          m = () => t.ev(() => moon.m + ' ' + (moon.pets.held?.who || '-'));
        await t.ev(() => {
          moon.P.pitch = moon.P.pitchT = -0.3;
        });
        await t.go(0.2);
        await click(1);
        ok('a click kneels down to the puppy', (await m()) === 'pet dog', await m());
        for (let i = 0; i < 40; i++) {
          await t.p.mouse.move(300 + 40 * Math.sin(i / 2), 150 + 10 * Math.cos(i / 3));
          await t.go(0.1);
        }
        ok('it likes the hand', (await t.ev(() => moon.pets.list[1].joy)) > 0.6);
        await t.p.keyboard.press('Escape');
        await t.idle();
        ok('Escape: standing again', (await m()) === 'walk -', await m());
        await t.go(1);
        ok('eyes at the right height', await t.ev(() => Math.abs(moon.P.eye.y - 1.55) < 0.06));
        await t.ev(() => {
          moon.pets.kneel(moon.pets.list[0]);
        });
        await t.idle();
        ok('Mocha on the desk', (await m()) === 'pet mocha', await m());
        await t.p.keyboard.down('Space');
        await t.go(2.5);
        ok('the space key strokes, too', (await t.ev(() => moon.pets.hand.on)) > 0.5);
        await t.p.keyboard.up('Space');
        await t.p.keyboard.down('KeyW');
        await t.go(0.2);
        await t.p.keyboard.up('KeyW');
        await t.idle();
        ok('walking away stands up', (await m()) === 'walk -', await m());
        for (const how of ['call', 'place', 'plate']) {
          await t.ev(() => {
            moon.pets.kneel(moon.pets.list[1]);
          });
          await t.idle();
          await t.ev(how => {
            if (how === 'call') moon.pets.call(1);
            else if (how === 'place') moon.place('porch');
            else moon.act('about');
          }, how);
          await t.go(0.5);
          await t.idle();
          await t.go(1);
          if (how === 'plate') ok('a plate opens beside it', (await t.ev(() => moon.ui.isOpen)) && (await m()) === 'pet dog', await m());
          await t.ev(() => {
            moon.ui.close();
            if (moon.m === 'pet') moon.pets.rise();
          });
          await t.idle();
          await t.go(0.5);
          ok(`${how} while you kneel`, (await m()) === 'walk -', await m());
        }
        ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
        await t.b.close();
      },
      // ---- the rover takes them along
      async ride() {
        const t = await start({ store: { pets: ['mocha', 'dog'] } });
        await t.ev(() => {
          moon.place('rover');
        });
        await t.idle();
        await t.go(1);
        let q = await t.s();
        ok('both sit on the rover', q.every(p => p.now === 'ride' && p.far < 2.2), q.map(p => p.far.toFixed(1)).join(' '));
        await t.p.keyboard.down('KeyW');
        let far = 0;
        for (let i = 0; i < 24; i++) {
          await t.go(0.25);
          far = Math.max(far, ...(await t.s()).map(p => p.far));
        }
        await t.p.keyboard.up('KeyW');
        ok('they stay on it over the hills', far < 2.4, far.toFixed(2));
        await t.ev(() => moon.pets.call(0));
        await t.go(3);
        q = await t.s();
        ok('Mocha gets off when you send it home', q[0].now === 'goHome' || q[0].stage === 'in', q[0].now);
        await t.go(2);
        await t.ev(() => {
          moon.act('quit');
        });
        await t.idle();
        await t.go(3);
        q = await t.s();
        ok('the puppy is with you after the ride', q[1].now === 'follow' && q[1].far < 6.5, q[1].far.toFixed(1));
        ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
        await t.b.close();
      },
      // ---- a long walk in every direction: do they keep up, do you see them, are they ever inside a wall
      async walk() {
        const t = await start({ store: { pets: ['mocha', 'dog'] } });
        for (const area of ['room', 'out']) {
          if (area === 'out') {
            await t.ev(() => {
              moon.place('porch');
            });
            await t.idle();
          }
          const r = await t.ev(async area => {
            let seed = 7;
            const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647),
              keys = ['KeyW', 'KeyW', 'KeyW', 'KeyA', 'KeyD', 'KeyS'],
              out = { n: 0, far: [0, 0], seen: 0, wall: 0, lost: 0, worst: 0, nan: 0, close: 9, tight: 0 };
            const lost = [0, 0];
            for (let i = 0; i < 60; i++) {
              const k = keys[(rnd() * keys.length) | 0],
                run = rnd() < 0.3,
                rest = rnd() < 0.35;
              moon.P.yawT += (rnd() - 0.5) * 2.4;
              if (!rest) dispatchEvent(new KeyboardEvent('keydown', { code: k, key: k, bubbles: true }));
              if (run) dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift', bubbles: true }));
              for (let j = 0; j < 60; j++) {
                moon.step(1 / 30);
                out.n++;
                moon.pets.list.forEach((p, q) => {
                  const { x, y, z } = p.b.at;
                  if (![x, y, z].every(Number.isFinite)) out.nan++;
                  out.far[q] = Math.max(out.far[q], p.toYou);
                  const see = area === 'room' ? p.shows() : p.inView();
                  out.seen += see / 2;
                  lost[q] = see ? 0 : lost[q] + 1 / 30;
                  out.worst = Math.max(out.worst, lost[q]);
                  if (area === 'out' && !p.b.air && ((x > -3.2 && x < 3.2 && z > -1.4 && z < 5.1) || (x > 2.9 && x < 5.2 && z > 1.8 && z < 4))) out.wall++;
                  if (area === 'room' && (x < -2.9 || x > 2.9 || z < -1.15 || z > 4.4)) out.wall++;
                });
                const [a, b] = moon.pets.list.map(p => p.b.at);
                const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
                out.close = Math.min(out.close, d);
                out.tight += d < 0.25;
              }
              for (const c of [k, 'ShiftLeft']) dispatchEvent(new KeyboardEvent('keyup', { code: c, key: c, bubbles: true }));
            }
            out.seen = Math.round((out.seen / out.n) * 100);
            out.tight = Math.round((out.tight / out.n) * 1000) / 10;
            return out;
          }, area);
          ok(`${area}: they keep up`, r.far.every(f => f < (area === 'room' ? 5.2 : 26)), r.far.map(f => f.toFixed(1)).join(' '));
          ok(`${area}: never in a wall`, !r.wall, r.wall);
          ok(`${area}: no broken numbers`, !r.nan);
          const more = `${r.seen}%, longest without ${r.worst.toFixed(1)} s, closest ${r.close.toFixed(2)} m, too close ${r.tight}%`;
          if (area === 'out') ok('out: you see them most of the time', r.seen > 60 && r.worst < 6, more);
          else console.log('     ', more);
        }
        ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
        await t.b.close();
      },
      // ---- you stand still in the room and look somewhere, in 48 ways: soon you see at least one of them
      async views() {
        const t = await start({ store: { pets: ['mocha', 'dog'] }, w: 1280, h: 720 });
        const [r, signs] = await t.ev(async () => {
          const out = [],
            signs = new Set();
          for (const [name, x, z] of [
            ['desk', 0, 1.0],
            ['middle', 0, 2.25],
            ['garden', -1.2, 2.5],
            ['bed', -1.2, 1.4],
            ['record', 0.5, 2.9],
            ['switch', 2.0, 2.2],
          ])
            for (let k = 0; k < 8; k++) {
              moon.P.stand(x, z, 'room');
              moon.P.yaw = moon.P.yawT = (k * Math.PI) / 4;
              moon.P.pitch = moon.P.pitchT = -0.01;
              let first = 99,
                seen = 0;
              for (let i = 0; i < 270; i++) {
                moon.step(1 / 30);
                if (i % 30 === 29)
                  for (const p of moon.pets.shapes())
                    for (const [s, q] of moon.ui.tagOf)
                      if (s !== p.s && q.on && q.show && s !== moon.ui.hover) {
                        const [x, y] = [q.x + Math.max(q.w, 32) / 2, q.y + q.h / 2],
                          [cx, cy, r] = p.round[0];
                        if (Math.max(0, Math.abs(x - cx) - q.w / 2) ** 2 + Math.max(0, Math.abs(y - cy) - q.h / 2) ** 2 < (r * 0.8) ** 2) signs.add(q.text);
                      }
                if (moon.pets.list.some(p => p.shows())) {
                  seen++;
                  first = Math.min(first, i / 30);
                }
              }
              out.push([name, k * 45, first, Math.round(seen / 2.7)]);
            }
          return [out, [...signs]];
        });
        for (const n of new Set(r.map(q => q[0]))) console.log('     ', n.padEnd(7), r.filter(q => q[0] === n).map(q => `${q[1]}°: ${q[2] === 99 ? 'never' : q[2].toFixed(1) + ' s'} ${q[3]}%`).join('  '));
        // with your nose to a cupboard there is no room for them before you
        const n = r.filter(q => q[2] < 7).length;
        ok('in most directions one of them comes or jumps up to you within 7 s', n > 30, `${n} of 48, on average ${Math.round(r.reduce((s, q) => s + q[3], 0) / 48)}% of the time`);
        ok('no sign hangs in front of a face', !signs.length, signs.join(', '));
        ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
        await t.b.close();
      },
      // ---- the light is off: the puppy lies down, and the kitten sleeps on its back
      async sleep() {
        const t = await start(),
          lamp = () =>
            t.ev(() => {
              moon.inside.light();
            }),
          pose = () => t.ev(() => moon.pets.list.map(p => p.b.name)),
          apart = q => Math.hypot(q[0].at[0] - q[1].at[0], q[0].at[2] - q[1].at[2]),
          // in how many pictures the kitten lies up there although nobody is under it
          float = s =>
            t.ev(s => {
              const [m, d] = moon.pets.list;
              let n = 0;
              for (let i = 0; i < s * 30; i++) {
                moon.step(1 / 30);
                if (m.onTop && !m.b.air && (d.far(m.b.at.x, m.b.at.z) > 0.25 || d.b.air)) n++;
              }
              return n;
            }, s);
        await t.go(1);
        await lamp();
        let s = 0;
        for (; s < 60; s++) {
          await t.go(1);
          if ((await pose()).every(n => n === 'curl') && apart(await t.s()) < 0.2) break;
        }
        await t.go(4);
        let q = await t.s();
        const both = (await pose()).join() === 'curl,curl' && apart(q) < 0.2;
        ok('the kitten sleeps on the puppy', both && q[0].at[1] > 0.15 && q[1].at[1] < 0.05, `after ${s} s, ${q[0].at[1].toFixed(2)} m high`);
        // the puppy goes with you: it waits until the kitten has jumped down, and the kitten finds another place
        await t.p.keyboard.press('KeyX');
        let n = await float(5);
        ok('nobody hangs in the air', n < 3, `${n} pictures`);
        await t.go(25);
        q = await t.s();
        ok('alone it goes to the bed', q[0].at[1] > 0.4 && (await pose())[0] === 'curl', q[0].at.map(n => n.toFixed(1)).join(' '));
        ok('the puppy is with you', q[1].with && q[1].far < 3.6);
        await t.p.keyboard.press('KeyX');
        await t.go(20);
        await t.ev(() => {
          for (const p of moon.pets.list) p.soon = 'sit';
        });
        await lamp();
        await t.go(6);
        q = await t.s();
        ok('they wake up with the light', q.every(p => p.stage === 'in' && !p.nan) && apart(q) > 0.3 && !(await pose()).includes('curl'), `${apart(q).toFixed(2)} m, ${await pose()}`);
        // the puppy takes a nap by day: the kitten comes, too, and is down again before the puppy gets up
        await t.ev(() => {
          const d = moon.pets.list[1],
            r = Math.random;
          let n = 0;
          Math.random = () => (++n % 7 ? r() : 0.001);
          d.put(...[0, 2].map(i => d.K.home.bed.at[i]), 0);
          d.here = d.K.home.bed;
          d.soon = 'curl';
          d.now = null;
        });
        for (s = 0; s < 27; s++) {
          await t.go(1);
          if ((await pose()).join() === 'curl,curl' && apart(await t.s()) < 0.2) break;
        }
        ok('a nap by day', s < 27, `after ${s} s`);
        n = await float(70);
        ok('nobody hangs in the air then', n < 3, `${n} pictures, ${await pose()}`);
        ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
        await t.b.close();
      },
      // ---- less motion: no films, no camera that moves by itself
      async calm() {
        const t = await start({ ctx: { reducedMotion: 'reduce' }, store: { pets: ['mocha'] } });
        await t.go(0.5);
        ok('calm', await t.ev(() => moon.P.calm));
        const y = await t.ev(() => [moon.P.yawT, moon.P.pitchT]);
        await t.p.keyboard.press('KeyX');
        await t.go(3);
        ok('calling does not turn the picture', JSON.stringify(y) === JSON.stringify(await t.ev(() => [moon.P.yawT, moon.P.pitchT])));
        await t.ev(() => {
          moon.goOut();
        });
        await t.idle();
        await t.go(0.5);
        let q = await t.s();
        ok('both are outside with you', q.every(p => p.stage === 'out' && p.far < 7 && p.helm), q.map(p => p.far.toFixed(1)).join(' '));
        await t.ev(() => {
          moon.goIn();
        });
        await t.idle();
        await t.go(0.5);
        q = await t.s();
        ok('and inside again', q.every(p => p.stage === 'in' && !p.helm));
        ok('nothing broke', !t.wrong().length, t.wrong().join(' | '));
        await t.b.close();
      },
      // ---- without their files the Moon is there anyway
      async gone() {
        const t = await start({ net: { lose: /pets\/puppy\.bin/ } });
        await t.go(0.5);
        ok('the Moon works without them', (await t.ev(() => moon.m)) === 'walk' && (await t.ev(() => !moon.pets)));
        ok('no buttons', !(await t.p.locator('#pets').isVisible()));
        await t.p.keyboard.press('KeyZ');
        await t.go(0.3);
        await t.ev(() => {
          moon.goOut();
        });
        await t.idle();
        ok('you can go outside', (await t.ev(() => moon.P.area)) === 'out');
        const real = t.wrong().filter(b => !/did not arrive|Failed to load resource/.test(b));
        ok('nothing else broke', !real.length, real.join(' | '));
        await t.b.close();
      },
    };
  if (!P[part]) throw Error('no such part: ' + part);
  console.log('pets', part);
  await P[part]();
  if (fail.length) {
    console.log('FAILED:', fail.join(', '));
    process.exit(1);
  }
  console.log('all good');
})().catch(e => {
  console.log('FAILED', e.stack.slice(0, 1200));
  process.exit(1);
});
