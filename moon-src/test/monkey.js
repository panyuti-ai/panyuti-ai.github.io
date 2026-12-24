// somebody who presses everything in any order. after every step the world must still be a world. use: node monkey.js seed steps [touch]
const { open } = require('./t.js');
const seed = +process.argv[2] || 1,
  N = +process.argv[3] || 300,
  touch = process.argv[4] === 'touch';
(async () => {
  const t = await open({
    w: touch ? 390 : 900,
    h: touch ? 780 : 620,
    store: { went: 1, met: 1 },
    ctx: touch ? { hasTouch: true, isMobile: true } : {},
  });
  const { ev, go, bad } = t;
  let err = [];
  t.p.on('pageerror', e => err.push('PAGE ERROR ' + e.message.slice(0, 200)));
  const out = await ev(
    async ([seed, N]) => {
      let s = seed * 7919 + 13;
      const R = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648,
        pick = a => a[Math.floor(R() * a.length)],
        log = [],
        wrong = {},
        seenM = {},
        calm = {},
        m = moon,
        P = m.P,
        W = innerWidth,
        H = innerHeight,
        cv = document.getElementById('c');
      const places = [
          'desk',
          'egg',
          'garden',
          'bed',
          'record',
          'switch',
          'porch',
          'chair',
          'scope',
          'rover',
          'golf',
          'helm',
          'helm',
          'stand',
          'dish',
          'rocket',
          'duck',
          'edge',
          'solar',
          'lamp1',
          'lamp4',
          'lamp9',
        ],
        keys = [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowLeft',
          'ArrowRight',
          'Space',
          'KeyE',
          'KeyL',
          'KeyR',
          'KeyM',
          'KeyP',
          'KeyH',
          'KeyZ',
          'KeyX',
          'KeyV',
          'BracketLeft',
          'BracketRight',
          'KeyG',
          'Escape',
          'Enter',
          'Tab',
          'Digit1',
          'Digit7',
          'ShiftLeft',
          'Slash',
        ],
        words = ['duck', 'snow', 'cheese', 'party', 'why', 'how'];
      const key = (c, type) => {
        const e = new KeyboardEvent(type, {
          code: c,
          key: c.startsWith('Key')
            ? c[3].toLowerCase()
            : c.startsWith('Digit')
              ? c[5]
              : { Space: ' ', Slash: '?', BracketLeft: '[', BracketRight: ']' }[c] || c,
          bubbles: true,
          cancelable: true,
        });
        (document.activeElement || document.body).dispatchEvent(e);
      };
      const step = async sec => {
        for (let i = 0; i < sec * 30; i++) {
          m.step(1 / 30);
          await 0;
        }
        await new Promise(r => setTimeout(r, 0));
      };
      const tests = () => {
        const w = [];
        const fin = (n, ...v) => {
          if (!v.every(Number.isFinite)) w.push(n + ' is not a number');
        };
        fin('sun', m.sc.t);
        fin('eye', ...P.eye.toArray());
        fin('look', P.yaw, P.pitch, P.yawT, P.pitchT, P.fov, P.fovT, P.zoom);
        fin('pos', ...P.pos.toArray());
        fin('exposure', m.exp ?? 1);
        if (Math.abs(m.sc.t) > 1.01) w.push('sun outside ' + m.sc.t);
        if (P.mode === 'walk' && !m.cine.busy) {
          const f = P.floor(P.pos.x, P.pos.z, P.pos.y + 0.5);
          if (P.pos.y < f - 0.3)
            w.push(`under the ground ${P.area} ${P.pos.x.toFixed(1)},${P.pos.z.toFixed(1)} ${P.pos.y.toFixed(2)} < ${f.toFixed(2)}`);
          if (P.area === 'room' && (Math.abs(P.pos.x) > 6 || Math.abs(P.pos.z) > 7))
            w.push(`area says room but stands at ${P.pos.x.toFixed(1)},${P.pos.z.toFixed(1)}`);
          if (P.area === 'out' && Math.abs(P.pos.x) < 2.6 && P.pos.z > 0.4 && P.pos.z < 4 && P.pos.y < 2)
            w.push(`inside the house but area is out ${P.pos.x.toFixed(1)},${P.pos.z.toFixed(1)}`);
        }
        if (!m.cine.busy) {
          const O = m.outside,
            st = O.stars,
            cl = document.getElementById('world').classList;
          if (!!O.rover.on !== (m.m === 'drive')) w.push(`rover on=${O.rover.on} but mode ${m.m}`);
          if (!!st.on !== (m.m === 'star')) w.push(`stars on=${st.on} but mode ${m.m}`);
          if (!!st.scope !== (m.m === 'scope')) w.push(`telescope=${st.scope} but mode ${m.m}`);
          if (m.m === 'walk') {
            if (P.zoom !== 1 && !P.held) {
              calm.zoom = (calm.zoom || 0) + 1;
            }
            if (P.near) w.push('telescope zoom limit left over');
            if (st.mask && +st.mask.style.opacity) w.push('telescope mask left over');
            const g = m.sc.sky.u.at.value;
            if (!m.cine.list.length && Math.hypot(g.x - (97 * Math.PI) / 180, g.y - (17 * Math.PI) / 180) > 0.01)
              w.push(`the Earth stays turned ${(g.x * 57.3).toFixed(0)},${(g.y * 57.3).toFixed(0)}`);
            if (m.expWant !== undefined) w.push('brightness left over ' + m.expWant);
            if (P.mode !== 'walk') w.push('mode walk but the body is ' + P.mode);
            for (const c of ['drive', 'golf', 'star', 'scope', 'cap', 'busy']) if (cl.contains(c)) w.push('class left over: ' + c);
          }
        }
        return w;
      };
      let n = 0;
      for (; n < N; n++) {
        let k = R(),
          what;
        if (k < 0.2 && !['walk', 'panel'].includes(m.m) && R() < 0.7) k = 0.46 + R() * 0.42;
        try {
          if (k < 0.2) {
            const p = pick(places);
            what = 'place ' + p;
            m.act('place', p);
          } else if (k < 0.34) {
            const b = [...document.querySelectorAll('#bar button, #top button:not([data-nav=plain])')];
            if (b.length) {
              const x = pick(b);
              what = 'button ' + x.textContent.trim();
              x.click();
            }
          } else if (k < 0.46) {
            const b = [...document.querySelectorAll('#panel[open] button, #panel[open] input[type=checkbox]')];
            if (b.length) {
              const x = pick(b);
              what = 'panel ' + (x.textContent || x.id).trim().slice(0, 24);
              x.click();
            } else {
              what = 'back';
              m.back();
            }
          } else if (k < 0.64) {
            const c = pick(keys),
              hold = R() < 0.4;
            what = 'key ' + c + (hold ? ' held' : '');
            key(c, 'keydown');
            if (hold) await step(R() * 1.5);
            key(c, 'keyup');
          } else if (k < 0.8) {
            const x = R() * W,
              y = R() * H,
              id = 7;
            what = `tap ${x | 0},${y | 0}`;
            const o = {
              clientX: x,
              clientY: y,
              pointerId: id,
              pointerType: matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse',
              button: 0,
              buttons: 1,
              bubbles: true,
              isPrimary: true,
            };
            cv.dispatchEvent(new PointerEvent('pointerdown', o));
            if (R() < 0.35)
              for (let i = 0; i < 5; i++)
                cv.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x + (R() - 0.5) * 300, clientY: y + (R() - 0.5) * 200 }));
            cv.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0 }));
          } else if (k < 0.88) {
            const l = m.spots.filter(q => q.seen);
            if (l.length) {
              const q = pick(l);
              what = 'spot ' + q.id;
              m.pick(q);
            }
          } else if (k < 0.93) {
            what = 'word';
            const w = pick(words);
            what += ' ' + w;
            for (const c of w) (key('Key' + c.toUpperCase(), 'keydown'), key('Key' + c.toUpperCase(), 'keyup'));
          } else if (k < 0.97) {
            what = 'wheel';
            cv.dispatchEvent(new WheelEvent('wheel', { deltaY: (R() - 0.5) * 900, bubbles: true, cancelable: true }));
          } else {
            what = 'wait';
            await step(3);
          }
        } catch (e) {
          wrong['ERROR ' + e.message.slice(0, 160)] ||= log.slice(-5).concat(what).join(' > ');
        }
        log.push(what || '-');
        await step([0.03, 0.1, 0.3, 0.8, 2][Math.floor(R() * 5)]);
        {
          const q = m.m + (m.ui.isOpen ? (m.m === 'panel' ? '+' : '+' + (m.ui.id || document.getElementById('ptitle')?.textContent)) : '');
          seenM[q] = (seenM[q] || 0) + 1;
        }
        for (const w of tests()) wrong[w.replace(/-?\d+\.?\d*/g, '#')] ||= `[${n}] ${w}: ` + log.slice(-7).join(' > ');
        if (Object.keys(wrong).length > 7) break;
      }
      // at the end everything calms down: is it still possible to play?
      for (let i = 0; i < 6 && (m.cine.busy || m.ui.isOpen || m.m !== 'walk'); i++) {
        m.back();
        await step(5);
      }
      const end = { m: m.m, busy: m.cine.busy, lids: +getComputedStyle(m.lids || document.body).opacity, zoom: P.zoom, area: P.area };
      m.act('place', 'porch');
      await step(6);
      if (m.ui.isOpen) {
        m.ui.close();
        await step(3);
      }
      end.porch = [P.pos.x, P.pos.z].map(v => +v.toFixed(1)).join(',');
      end.mode = m.m;
      end.sun = +m.sc.t.toFixed(2);
      return { n, wrong, end, seenM };
    },
    [seed, N],
  );
  console.log(`seed ${seed}${touch ? ' touch' : ''}: ${out.n} steps`, JSON.stringify(out.end), JSON.stringify(out.seenM));
  for (const [k, v] of Object.entries(out.wrong)) console.log('WRONG', k, '\n   ', v);
  err.slice(0, 5).forEach(e => console.log(e));
  console.log(
    'problems',
    bad.length,
    bad
      .filter(b => !/KHR_parallel/.test(b))
      .slice(0, 3)
      .join(' | ')
      .slice(0, 500),
  );
  await t.pic(`mk${seed}`, 3);
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
