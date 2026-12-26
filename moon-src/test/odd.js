// Things that hardly ever happen, but do happen to somebody.   node test/odd.js <part>
const { chromium } = require('playwright'),
  { pages } = require('./pages.js');
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const half = b => b.subarray(0, b.length >> 1),
  empty = () => Buffer.alloc(0),
  // a hotel or an airport answers with its own page first
  hotel = () => Buffer.from('<!DOCTYPE html><title>Welcome</title><p>Please accept our terms to use this network.</p>'),
  scratch = b => {
    const c = Buffer.from(b);
    for (let i = c.length >> 1; i < (c.length >> 1) + 400 && i < c.length; i++) c[i] ^= 0x5a;
    return c;
  };

(async () => {
  const part = process.argv[2],
    fail = [],
    ok = (n, v, more = '') => {
      console.log(v ? 'ok   ' : 'WRONG', n, typeof more === 'string' ? more : JSON.stringify(more));
      if (!v) fail.push(n);
    },
    b = await chromium.launch({ args: GL });
  // opens the page. before: runs inside it before everything else. gives what a visitor sees then
  const open = async ({ before, net = {}, size = [640, 360], been = true, ctx = {}, at = '' } = {}) => {
    const s = await pages(net),
      c = await b.newContext({ viewport: { width: size[0], height: size[1] }, ...ctx }),
      p = await c.newPage(),
      bad = [];
    p.on('pageerror', e => bad.push(e.message.slice(0, 200)));
    if (been) await p.addInitScript(() => localStorage.setItem('moon.been', '1'));
    if (before) await p.addInitScript(before);
    await p.goto(s.base + at);
    return { s, c, p, bad, end: () => (s.close(), c.close()) };
  };
  const see = async t => {
    await t.p.waitForFunction(
      () =>
        !document.documentElement.classList.contains('moon') ||
        (window.moon && !document.querySelector('#load:not(.gone)') && (moon.m === 'walk' || moon.intro)),
      null,
      { timeout: 90000, polling: 100 },
    );
    await t.p.waitForTimeout(700);
    return t.p.evaluate(() => {
      const n = document.querySelector('#nogl');
      return {
        moon: document.documentElement.classList.contains('moon'),
        m: window.moon?.m,
        pets: !!window.moon?.pets,
        note: n.hidden ? '' : n.textContent,
        back: !document.querySelector('#back').hidden,
      };
    });
  };
  // are there numbers in the scene that are none? the picture of such a thing is gone, or everywhere
  const numbers = t =>
    t.p.evaluate(() => {
      const bad = [];
      moon.sc.scene.updateMatrixWorld();
      moon.sc.scene.traverse(o => {
        if (o.matrixWorld.elements.some(v => !Number.isFinite(v))) bad.push(o.name || o.type);
      });
      for (const p of moon.pets?.list || []) if (p.coat.bone.some(m => m.elements.some(v => !Number.isFinite(v)))) bad.push('the bones of ' + p.who);
      const P = moon.P;
      for (const [k, v] of Object.entries({ yaw: P.yaw, pitch: P.pitch, fov: P.fov, x: P.eye.x, y: P.eye.y, z: P.eye.z })) if (!Number.isFinite(v)) bad.push(k);
      return bad;
    });

  const files = async part => {
    for (const [file, f, how] of [
      ['moon.js', half, 'half'],
      ['moon.js', hotel, 'hotel'],
      ['house', half, 'half'],
      ['yard', scratch, 'scratch'],
      ['stars.bin', half, 'half'],
      ['milky-way', half, 'half'],
      ['earth-day.webp', empty, 'empty'],
      ['earth-water', hotel, 'hotel'],
      ['facts.json', half, 'half'],
      ['facts.json', hotel, 'hotel'],
      ['window-earth', half, 'half'],
      ['window-ground', empty, 'empty'],
      ['things.bin', half, 'half'],
      ['things.bin', hotel, 'hotel'],
      ['things.webp', empty, 'empty'],
      ['leaves.webp', hotel, 'hotel'],
    ].filter((_, i) => i % 2 === part)) {
      const t = await open({ net: { change: (u, b) => (u.includes(file) ? f(b) : b) } }),
        r = await see(t),
        needed = !/facts|window/.test(file);
      // stars and pictures may also be there in part
      ok(
        `${file} is ${how}: ${r.moon ? 'the Moon' : 'the text, and it says so'}`,
        r.moon ? r.m === 'walk' && (!needed || /stars|milky/.test(file)) : needed && /did not load|could not draw/.test(r.note),
        { ...r, bad: t.bad.slice(0, 2) },
      );
      await t.end();
    }
  };

  const PARTS = {
    // ---- a browser that is a few years old
    async old() {
      const t = await open({
          before: () => {
            for (const k of ['findLast', 'findLastIndex', 'toSorted', 'toReversed', 'toSpliced', 'with']) delete Array.prototype[k];
            for (const k of ['groupBy', 'fromAsync']) {
              delete Object[k];
              delete Array[k];
            }
            delete Promise.withResolvers;
            delete window.structuredClone;
          },
        }),
        r = await see(t);
      ok('it is on the Moon, too', r.moon && r.m === 'walk' && !t.bad.length, { ...r, bad: t.bad });
      await t.end();
    },
    // ---- a mistake that nobody knows of yet
    async mistake() {
      let t = await open(),
        r;
      await t.p.waitForFunction(() => window.moon);
      await t.p.evaluate(() =>
        Object.defineProperty(moon, 'first', {
          set() {},
          get: () => async () => {
            throw new Error('something new');
          },
        }),
      );
      r = await see(t);
      ok('while it is loading: there is the text, not a loading screen that stays', !r.moon && /could not draw/.test(r.note) && !r.back, r);
      await t.end();
      t = await open();
      await see(t);
      await t.p.evaluate(() => {
        const { step } = moon;
        let n = 0;
        moon.step = function (dt) {
          if (++n < 20) throw new Error('only a few pictures');
          return step.call(this, dt);
        };
      });
      await t.p.waitForTimeout(6000);
      r = await see(t);
      ok('in a few pictures: nobody notices', r.moon && r.m === 'walk' && t.bad.length > 9, { ...r, mistakes: t.bad.length });
      await t.end();
    },
    // ---- the same mistake in every picture, and only one part of the Moon is missing
    async part() {
      const t = await open({ size: [360, 200] });
      let r = await see(t);
      const same = () => t.p.evaluate(() => !!window.same);
      // it is the Moon without these. it goes on, and the mistake is told, but not in every picture
      await t.p.evaluate(() => {
        window.same = 1;
        window.pictures = 0;
        // everything but the drawing itself, which takes a long time here
        moon.draw = function () {
          this.ready();
          this.sc.ready(this.time);
          window.pictures++;
        };
        for (const [o, k] of [
          [moon.snd, 'tick'],
          [moon.you, 'step'],
          [moon.visor, 'draw'],
          [moon.pets, 'step'],
          [moon.pets, 'draw'],
        ])
          o[k] = () => {
            throw new Error('no ' + k);
          };
      });
      const z = await t.p.evaluate(() => moon.P.pos.z);
      await t.p.keyboard.down('s');
      await t.p.waitForFunction(() => window.pictures > 130, null, { timeout: 60000, polling: 100 }).catch(() => {});
      await t.p.keyboard.up('s');
      r = await see(t);
      const n = await t.p.evaluate(() => ({ pictures: window.pictures, z: moon.P.pos.z }));
      ok('no sound, no shadow, no animals: you can still walk around', r.moon && (await same()) && n.z > z + 0.3, { ...r, ...n, from: z });
      ok('and it is told, but not in every picture', t.bad.length > 3 && t.bad.length < 20, String(t.bad.length));
      // a mistake while your eyes are closed on the way to another place
      const eyes = await t.p.evaluate(async () => {
        const { inAir } = moon;
        let shut = 0;
        moon.inAir = () => {
          moon.inAir = inAir;
          shut = +moon.lids.style.opacity;
          throw new Error('no air');
        };
        await moon.place('desk').catch(() => {});
        return { shut, now: +moon.lids.style.opacity, busy: moon.cine.busy, m: moon.m };
      });
      ok('your eyes open again, whatever went wrong behind them', eyes.shut === 1 && !eyes.now && !eyes.busy && eyes.m === 'walk', eyes);
      await t.end();
    },
    // ---- a mistake in the middle of a film: it goes on with the next movement, and at the end you can walk
    async film() {
      const t = await open({ size: [360, 200] });
      await see(t);
      for (const [way, skip] of [
        ['goOut', false],
        ['goIn', false],
        ['goOut', true],
        ['goIn', true],
      ]) {
        const r = await t.p.evaluate(
          async ([way, skip]) => {
            moon.hold = true;
            const go = async s => {
              for (let i = 0; i < s * 30; i++) {
                moon.step(1 / 30);
                for (let j = 0; j < 12; j++) await null;
                if (i % 20 === 0) await new Promise(r => setTimeout(r));
              }
            };
            const { outerDoor, innerDoor } = moon;
            let stuck = 0;
            moon.outerDoor = moon.innerDoor = () => {
              if (!moon.cine.busy) return;
              stuck++;
              throw new Error('the door is stuck');
            };
            moon[way]().catch(() => {});
            await go(0.5);
            if (skip) moon.cine.skip();
            for (let i = 0; i < 60 && moon.cine.busy; i++) await go(0.5);
            await go(1);
            Object.assign(moon, { outerDoor, innerDoor });
            return { stuck, busy: moon.cine.busy, m: moon.m, body: moon.P.mode, area: moon.P.area, lids: +(moon.lids?.style.opacity || 0) };
          },
          [way, skip],
        );
        ok(
          `${way}${skip ? ', skipped' : ''}: the doors are stuck, and you get there all the same`,
          r.stuck && !r.busy && r.m === 'walk' && r.body === 'walk' && !r.lids && (r.area === 'out') === (way === 'goOut'),
          r,
        );
      }
      // the film is over, and then something goes wrong: nobody brings you back
      await t.p.evaluate(() => {
        window.same = 1;
        moon.innerDoor = () => {
          if (!moon.cine.busy) throw new Error('the door is gone');
        };
        moon.goOut().catch(() => {});
        moon.cine.skip();
        moon.hold = false;
      });
      await t.p.waitForFunction(() => !window.same, null, { timeout: 60000, polling: 100 }).catch(() => {});
      const r = await see(t);
      ok('left alone in a film, the Moon starts afresh', !(await t.p.evaluate(() => !!window.same)) && r.moon && r.m === 'walk', r);
      await t.end();
    },
    // ---- a part that you need is missing in every picture. whoever reads something may read on, and then the Moon starts afresh
    async need() {
      const t = await open({ size: [360, 200] }),
        same = () => t.p.evaluate(() => !!window.same);
      let r = await see(t);
      await t.p.evaluate(() => {
        window.same = 1;
        window.pictures = 0;
        moon.draw = () => window.pictures++;
        moon.help();
        moon.outside.step = () => {
          throw new Error('no yard');
        };
      });
      await t.p.waitForFunction(() => window.pictures > 130, null, { timeout: 60000, polling: 100 }).catch(() => {});
      ok(
        'while you read, nothing happens',
        (await same()) && (await t.p.evaluate(() => moon.ui.isOpen && document.documentElement.classList.contains('moon'))),
      );
      await t.p.evaluate(() => moon.ui.close());
      await t.p.waitForFunction(() => !window.same, null, { timeout: 60000, polling: 100 }).catch(() => {});
      r = await see(t);
      ok('then it starts afresh, and is well again', !(await same()) && r.moon && r.m === 'walk' && !r.note, r);
      // once more, a moment later: not again. it goes on as well as it can
      await t.p.evaluate(() => {
        window.same = 1;
        window.pictures = 0;
        moon.draw = () => window.pictures++;
        moon.outside.step = () => {
          throw new Error('no yard');
        };
      });
      await t.p.waitForFunction(() => window.pictures > 300, null, { timeout: 60000, polling: 100 }).catch(() => {});
      r = await see(t);
      ok('not twice in a row: it goes on without that part', (await same()) && r.moon && r.m === 'walk', r);
      await t.end();
    },
    // ---- the same mistake in every picture, and there is no picture at all
    async blind() {
      const t = await open({ size: [360, 200] }),
        broken = () =>
          t.p.evaluate(() => {
            window.same = 1;
            moon.draw = () => {
              throw new Error('no picture');
            };
          }),
        same = () => t.p.evaluate(() => !!window.same);
      let r = await see(t);
      await broken();
      await t.p.waitForFunction(() => !window.same, null, { timeout: 60000, polling: 100 }).catch(() => {});
      r = await see(t);
      ok('the Moon starts afresh by itself', !(await same()) && r.moon && r.m === 'walk' && !r.note, r);
      await t.p.evaluate(() => moon.sound(true));
      await broken();
      await t.p.waitForFunction(() => !document.documentElement.classList.contains('moon'), null, { timeout: 60000 });
      r = await see(t);
      ok('the second time there is the text, and a way back', (await same()) && !r.moon && /could not draw/.test(r.note) && r.back, r);
      // it is quiet there, and stays so when you have looked at something else
      const quiet = () => t.p.evaluate(() => moon.snd.c.state);
      const before = await quiet();
      await t.p.evaluate(async () => {
        for (const h of [true, false]) {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
          document.dispatchEvent(new Event('visibilitychange'));
          await new Promise(r => setTimeout(r, 300));
        }
      });
      ok(
        'the text is quiet, also after you were away',
        before === 'suspended' && (await quiet()) === 'suspended',
        `${before} ${await quiet()}`,
      );
      await t.p.click('#back');
      await t.p.waitForFunction(() => !window.same, null, { timeout: 60000, polling: 100 }).catch(() => {});
      r = await see(t);
      ok('the way back leads to a Moon that is well', !(await same()) && r.moon && r.m === 'walk' && !r.note, r);
      await t.end();
    },
    // ---- you are nowhere: a number that is none, and the picture would be black for ever
    async nowhere() {
      const t = await open({ size: [360, 200] });
      let r = await see(t);
      await t.p.evaluate(() => {
        window.same = 1;
        moon.P.pos.x = NaN;
      });
      await t.p.waitForFunction(() => !window.same, null, { timeout: 60000, polling: 100 }).catch(() => {});
      r = await see(t);
      ok(
        'the Moon starts afresh, and you are somewhere',
        !(await t.p.evaluate(() => !!window.same)) && r.moon && !(await numbers(t)).length,
        r,
      );
      await t.end();
    },
    // ---- nothing that could make a sound
    async silent() {
      for (const how of ['throws', 'missing']) {
        const t = await open({
          before:
            how === 'throws'
              ? () => {
                  window.AudioContext = window.webkitAudioContext = class {
                    constructor() {
                      throw new DOMException('no loudspeaker', 'NotSupportedError');
                    }
                  };
                }
              : () => {
                  delete window.AudioContext;
                  delete window.webkitAudioContext;
                },
        });
        await see(t);
        await t.p.evaluate(() => document.querySelector('#bar [data-id=sound]').click());
        await t.p.waitForTimeout(500);
        const on = await t.p.evaluate(() => [moon.snd.on, document.querySelector('#bar [data-id=sound]').textContent]);
        ok(`the sound ${how}: the button does not promise any`, on[0] === false && on[1] === 'Sound off' && !t.bad.length, { on, bad: t.bad });
        await t.end();
      }
    },
    memory0: () => PARTS.memory(0),
    memory1: () => PARTS.memory(1),
    // ---- something strange is in the memory of the browser
    async memory(half) {
      const KEYS = 'alone ask been calm done flag golf golfAt helm met pace pets secret seen star stroked tired went why'.split(' ');
      for (const v of ['null', '"nonsense"', '{}', '[]', '[null,null,null]', '-1', 'true', '{broken'].filter((_, i) => i % 2 === half)) {
        const t = await open({
          been: false,
          before: `for (const k of ${JSON.stringify(KEYS)}) localStorage.setItem('moon.' + k, ${JSON.stringify(v)}); localStorage.setItem('moon.been', '1');`,
        });
        await t.p.waitForFunction(() => window.moon);
        const r = await see(t);
        // out through the door and to all the places where something is remembered
        const go = await t.p.evaluate(async () => {
          try {
            for (const k of ['places', 'help', 'questions', 'about']) {
              moon.act(k);
              await new Promise(f => setTimeout(f, 60));
              moon.ui.close();
            }
            for (const s of ['out', 'room']) {
              moon.P.stand(0, s === 'out' ? -6 : 2, s);
              for (let i = 0; i < 40; i++) moon.step(0.05);
              moon.draw();
            }
          } catch (e) {
            return e.stack.slice(0, 300);
          }
          return '';
        });
        ok(`everything it remembers is ${v}`, r.moon && r.m === 'walk' && r.pets === true && !go && !t.bad.length && !(await numbers(t)).length, {
          ...r,
          go,
          bad: t.bad,
        });
        await t.end();
      }
    },
    // ---- the files of the animals do not arrive, or not in one piece
    async animals() {
      for (const [how, f] of Object.entries({ half, empty, hotel, scratch })) {
        for (const file of how === 'half' ? ['mocha', 'puppy', 'air'] : ['mocha']) {
          const t = await open({ net: { change: (u, b) => (u.includes(file) ? f(b) : b) } }),
            r = await see(t);
          ok(`${file} is ${how}: the Moon without animals`, r.moon && r.m === 'walk' && !r.pets && !t.bad.length, { ...r, bad: t.bad });
          await t.end();
        }
      }
    },
    // ---- the same with everything else. the text is always there
    files0: () => files(0),
    files1: () => files(1),
    // ---- the browser translates the page: every text becomes another one, inside new elements
    async translated() {
      const t = await open({
        before: () => {
          window.changes = 0;
          const done = new WeakSet(),
            turn = n => {
              if (n.nodeType === 3) {
                if (!n.data.trim() || done.has(n) || n.parentElement?.closest('script,style,canvas,[translate=no],.notranslate')) return;
                const a = document.createElement('font'),
                  c = document.createElement('font');
                a.style.verticalAlign = c.style.verticalAlign = 'inherit';
                c.textContent = n.data.replace(/[A-Za-z][A-Za-z' ]*/g, '月球');
                done.add(c.firstChild);
                a.append(c);
                n.replaceWith(a);
                changes++;
              } else if (n.nodeType === 1) for (const k of [...n.childNodes]) turn(k);
            };
          addEventListener('DOMContentLoaded', () => {
            document.documentElement.classList.add('translated-ltr');
            turn(document.body);
            new MutationObserver(l => l.forEach(m => (m.type === 'characterData' ? turn(m.target) : m.addedNodes.forEach(turn)))).observe(document.body, {
              childList: true,
              characterData: true,
              subtree: true,
            });
          });
        },
      });
      const r = await see(t);
      ok('the Moon is there', r.moon && r.m === 'walk' && !t.bad.length, { ...r, bad: t.bad });
      await t.p.waitForTimeout(3000);
      const a = await t.p.evaluate(() => changes);
      await t.p.waitForTimeout(5000);
      const n = (await t.p.evaluate(() => changes)) - a;
      ok('nothing is written again and again', n < 12, `${n} changes in 5 seconds, ${a} before`);
      for (const k of ['about', 'things', 'places', 'help', 'questions', 'fix']) {
        await t.p.evaluate(k => moon.act(k), k);
        await t.p.waitForFunction(() => moon.ui.isOpen, null, { timeout: 30000 });
        // the camera is still on its way to the plate. it closes all the same
        await t.p.keyboard.press('Escape');
        const back = await t.p
          .waitForFunction(() => !moon.ui.isOpen && document.querySelector('#bar [data-id=goout] font font'), null, { timeout: 20000 })
          .catch(() => 0);
        if (!back) ok(`back from "${k}"`, false, await t.p.evaluate(() => [moon.m, moon.ui.isOpen, document.querySelector('#bar').innerHTML.slice(0, 300)]));
      }
      // the buttons and labels work by what they are, not by what is written on them
      await t.p.evaluate(() => [...document.querySelectorAll('#bar font font')].find(f => f.closest('[data-id=goout]')).click());
      await t.p.waitForFunction(() => moon.P.area === 'out' && moon.m === 'walk' && !moon.cine.busy, null, { timeout: 60000 });
      ok('the buttons still work', true);
      for (const k of ['z', 'x', 'v', 'h', '?', 'Escape', 'p', 'Escape']) {
        await t.p.keyboard.press(k);
        await t.p.waitForTimeout(250);
      }
      await t.p.evaluate(() => document.querySelector('[data-nav=plain]').click());
      await t.p.waitForTimeout(500);
      ok('and the text version', await t.p.evaluate(() => !document.documentElement.classList.contains('moon') && document.querySelector('#plain').offsetHeight > 500));
      ok('no mistakes', !t.bad.length, t.bad);
      await t.p.screenshot({ path: require('./where.js').OUT + 'translated.png' });
      await t.end();
    },
    // ---- to an article and back, reload, forward
    async history() {
      const t = await open();
      let r = await see(t);
      ok('the Moon', r.moon && r.m === 'walk');
      const link = 'kueue-20824.html';
      await t.p.evaluate(l => (location.href = l), link);
      await t.p.waitForURL('**/' + link);
      await t.p.waitForLoadState();
      ok('an article', await t.p.evaluate(() => !!document.querySelector('article')), link);
      await t.p.goBack();
      r = await see(t);
      ok('back on the Moon', r.moon && r.m === 'walk' && !r.note, r);
      await t.p.goForward();
      await t.p.waitForURL('**/' + link);
      await t.p.goBack();
      r = await see(t);
      ok('and once more', r.moon && r.m === 'walk' && !r.note, r);
      await t.p.reload();
      r = await see(t);
      ok('and after reloading', r.moon && r.m === 'walk' && !r.note && !t.bad.length, { ...r, bad: t.bad });
      await t.end();
    },
    // ---- every size a window can have, also while it is open
    async zoom() {
      const t = await open({ size: [1280, 720] });
      await see(t);
      const c = await t.c.newCDPSession(t.p);
      // without a graphics card a large picture takes minutes, so only small ones are drawn
      await t.p.evaluate(() => {
        const { draw } = moon;
        moon.hold = true;
        moon.draw = function () {
          if (this.cv.width * this.cv.height < 1.5e6) draw.call(this);
        };
      });
      for (const [w, h, d, how] of [
        [3840, 2160, 1, '4K'],
        [2560, 1440, 1.5, '4K, larger letters'],
        [7680, 4320, 1, '8K'],
        [5120, 1440, 1, 'very wide'],
        [384, 182, 5, 'zoomed to 500 %'],
        [640, 304, 3, 'zoomed to 300 %'],
        [7680, 3644, 0.25, 'zoomed out to 25 %'],
        [200, 800, 1, 'very narrow'],
        [1200, 120, 1, 'very flat'],
        [1, 1, 1, 'one dot'],
        [1280, 720, 1, 'as before'],
      ]) {
        await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: d, mobile: false });
        await t.p.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [w, h], { timeout: 20000 });
        await t.p.waitForTimeout(400);
        const q = await t.p.evaluate(() => {
          if (!moon.fits) moon.size();
          moon.step(0.02);
          moon.draw();
          const c = moon.cv,
            { res } = moon;
          // with a graphics card
          moon.res = 1;
          const [W, H, d] = moon.want;
          moon.res = res;
          return { most: Math.round(W * H * d * d), dots: c.width * c.height, wide: c.width, high: c.height, a: moon.sc.cam.aspect, lost: moon.sc.r.getContext().isContextLost() };
        });
        ok(how.padEnd(20), q.most < 8.4e6 && Math.abs(q.a - w / h) < 0.01 && !q.lost && !(await numbers(t)).length && !t.bad.length, { ...q, bad: t.bad });
      }
      await t.end();
    },
    // ---- the window goes to another screen, and the dots get finer
    async screen() {
      const t = await open({ size: [640, 360] });
      await see(t);
      const c = await t.c.newCDPSession(t.p),
        to = async d => {
          await c.send('Emulation.setDeviceMetricsOverride', { width: 640, height: 360, deviceScaleFactor: d, mobile: false });
          // it looks once a second
          await t.p.waitForFunction(() => moon.fits, null, { timeout: 40000 }).catch(() => 0);
          return t.p.evaluate(() => moon.cv.width / moon.res);
        },
        a = [await to(1), await to(1.5), await to(1), await to(1.25)];
      ok('the picture gets as fine as the screen', a.every((v, i) => Math.abs(v - [640, 960, 640, 800][i]) < 3), a);
      await t.end();
    },
    // ---- a computer so slow that every picture takes longer than a second. then the phone is turned
    async slow() {
      const t = await open({ size: [640, 360] });
      await see(t);
      await t.p.evaluate(() => {
        const draw = moon.draw.bind(moon);
        moon.fixed = true;
        moon.draw = () => {
          draw();
          for (const end = performance.now() + 1100; performance.now() < end; );
        };
      });
      await t.p.waitForTimeout(3000);
      await t.p.setViewportSize({ width: 360, height: 640 });
      await t.p.waitForTimeout(6000);
      const r = await t.p.evaluate(() => [moon.fits, moon.W, moon.H, moon.cv.width < moon.cv.height]);
      ok('the picture turns, too', r[0] && r[1] === 360 && r[2] === 640 && r[3], r);
      await t.end();
    },
    // ---- Windows with high contrast: the system chooses all colours, and paints over every background
    async contrast() {
      const t = await open({ size: [1280, 640], ctx: { forcedColors: 'active' } }),
        r = await see(t),
        seen = q =>
          t.p.evaluate(q => {
            const [s, side] = q.split('::'),
              e = document.querySelector(s),
              own = getComputedStyle(e, '::' + side).backgroundColor;
            let under = 'rgba(0, 0, 0, 0)';
            for (let z = e; z && /^rgba.*, 0\)$/.test(under); z = z.parentElement) under = getComputedStyle(z).backgroundColor;
            return [own, under];
          }, q);
      ok('high contrast: the Moon is there', r.moon && r.m === 'walk', r);
      await t.p.evaluate(() => moon.act('about'));
      await t.p.waitForFunction(() => moon.ui.isOpen && !moon.cine.busy, null, { timeout: 30000 });
      const [cross, plate] = await seen('#panel .x::before');
      ok('high contrast: the plate has a cross to close it', cross !== plate && !/^rgba.*, 0\)$/.test(cross), { cross, plate });
      await t.end();
    },
    // ---- a browser that hides the exact time (Firefox can do it): two pictures in a row often have the same one
    async clock() {
      const t = await open({
          before: () => {
            const raf = window.requestAnimationFrame;
            let n = 0,
              was = 0;
            window.requestAnimationFrame = f => raf.call(window, t => f(n++ % 2 ? was : (was = t)));
          },
        }),
        r = await see(t);
      ok('a rough clock: the Moon and the animals are there', r.moon && r.m === 'walk' && r.pets, r);
      await t.p.waitForTimeout(1500);
      let bad = await numbers(t);
      ok('a rough clock: no number breaks', !bad.length, bad.slice(0, 4));
      await t.p.evaluate(() => moon.pets.call());
      await t.p.waitForTimeout(3000);
      bad = await numbers(t);
      ok('a rough clock: they come when they are called', !bad.length && (await t.p.evaluate(() => moon.pets.list.every(p => p.with))), bad.slice(0, 4));
      await t.end();
    },
    // ---- when the pictures take long, they get coarser by themselves. a new size empties the picture, and nobody should ever see that
    async blink() {
      const t = await open({
        size: [320, 180],
        before: () => {
          // the very first picture was quick, so it begins with fine ones
          const w = setInterval(() => {
            if (!window.moon?.sc) return;
            clearInterval(w);
            Object.defineProperty(moon.sc, 'took', { get: () => 100, set() {} });
          }, 1);
          // how long the others take: the page believes what it is told here
          const raf = window.requestAnimationFrame.bind(window);
          let real = 0,
            told = 0;
          window.requestAnimationFrame = f =>
            raf(t => {
              if (t !== real) told = window.takes ? told + window.takes : t;
              real = t;
              f(told);
            });
        },
      });
      await see(t);
      // comes after the page in every round: what is in the picture that the browser is about to show?
      await t.p.evaluate(() => {
        const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        g.canvas.width = 32;
        g.canvas.height = 18;
        window.seen = { pictures: 0, empty: 0, wide: [moon.cv.width] };
        const look = () => {
          requestAnimationFrame(look);
          g.clearRect(0, 0, 32, 18);
          g.drawImage(moon.cv, 0, 0, 32, 18);
          seen.pictures++;
          if (!g.getImageData(0, 0, 32, 18).data.some((v, i) => i % 4 < 3 && v > 40)) seen.empty++;
          if (seen.wide.at(-1) !== moon.cv.width) seen.wide.push(moon.cv.width);
        };
        requestAnimationFrame(look);
        window.takes = 100;
      });
      await t.p.waitForFunction(() => seen.wide.length > 3, null, { timeout: 90000, polling: 50 }).catch(() => 0);
      const r = await t.p.evaluate(() => seen);
      ok('the pictures got coarser, step by step', r.wide.join() === '320,230,165,160', r.wide);
      ok('and none of them was empty', !r.empty, r);
      await t.end();
    },
    // ---- twenty tabs of it. a browser keeps 16 pictures at a time and takes the oldest away
    async tabs() {
      const t = await open({ size: [320, 200] });
      await see(t);
      await t.p.waitForTimeout(500);
      await t.p.evaluate(() => {
        window.more = Array.from({ length: 20 }, () => document.createElement('canvas').getContext('webgl2'));
      });
      await t.p.waitForTimeout(4000);
      const r = await see(t);
      ok('the picture was taken away and came back', r.moon && r.m === 'walk' && !r.note, r);
      await t.end();
    },
  };
  if (!PARTS[part]) {
    console.log('parts:', Object.keys(PARTS).join(' '));
    process.exit(1);
  }
  await PARTS[part]();
  await b.close();
  console.log(fail.length ? 'FAILED: ' + fail.join(', ') : 'all good');
  process.exit(fail.length ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.stack.slice(0, 900));
  process.exit(1);
});
