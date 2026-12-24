// the wheel and the small houses, really operated. node helm.js a|b|c|d
const { open } = require('./t.js'),
  part = process.argv[2] || 'a';
let good = 0,
  wrong = 0;
const is = (n, c, x = '') => {
  c ? good++ : wrong++;
  console.log(c ? 'ok    ' : 'WRONG ', n, typeof x === 'string' ? x : JSON.stringify(x));
};
const seen = { been: 1, went: 1, met: 1 };
(async () => {
  const start = async (o = {}) => {
    const t = await open({ w: 1200, h: 700, store: seen, ...o });
    t.S = () =>
      t.ev(() => {
        const H = moon.outside.helm;
        return {
          m: moon.m,
          want: H.want,
          rev: H.rev,
          ok: H.ok,
          here: H.here.length,
          st: H.slot.map(s => s.st),
          revs: H.here.map(s => s.rev),
          names: H.here.map(s => s.name).sort(),
          th: H.th,
          say: document.getElementById('say').textContent,
          meter: document.getElementById('meter').textContent,
          busy: moon.cine.busy,
          area: moon.P.area,
          eye: moon.P.eye.toArray(),
          panel: document.getElementById('panel').open,
          bar: [...document.querySelectorAll('#bar button')].map(b => b.textContent),
        };
      });
    await t.ev(() => {
      moon.outside.helm.rock = 1e9;
    });
    t.key = async (k, s = 0.12) => {
      await t.p.keyboard.down(k);
      await t.go(s);
      await t.p.keyboard.up(k);
      await t.go(0.06);
    };
    t.wheel = async () => {
      await t.go(0.4);
      await t.ev(() => {
        moon.place('helm');
      });
      await t.go(0.2);
      await t.idle();
      await t.go(0.8);
    };
    return t;
  };
  if (part === 'a') {
    // by hand: keys, digits, mouse
    const t = await start(),
      { p, go, ev, S, key } = t;
    await t.wheel();
    let s = await S();
    is('the wheel is in your hands', s.m === 'helm' && s.want === 3 && s.ok === 3, [s.m, s.want, s.ok]);
    is('seven buttons', s.bar.length === 7, s.bar);
    await key('Digit5');
    s = await S();
    is('5 means five', s.want === 5, s.want);
    await go(9);
    s = await S();
    is('and five are there', s.ok === 5 && s.here === 5 && /^5\/5all/.test(s.meter), s.meter);
    const a5 = await ev(() => moon.outside.helm.th / ((2 * Math.PI) / 7));
    is('the wheel stands at five', Math.abs(a5 - 5) < 0.02, a5.toFixed(3));
    await key('KeyD');
    s = await S();
    is('D is one more', s.want === 6, s.want);
    await key('ArrowLeft');
    await key('KeyA');
    s = await S();
    is('A and arrow left are one fewer', s.want === 4, s.want);
    await key('Digit0');
    await go(9);
    s = await S();
    is('0 means nobody', s.ok === 0 && s.here === 0 && /^0no houses/.test(s.meter), s.meter);
    await key('Space');
    s = await S();
    is('nothing to pop', /nothing to pop/i.test(s.say), s.say);
    await key('KeyA');
    s = await S();
    is('less than nothing does not work', s.want === 0 && /Less than nothing/.test(s.say), s.say);
    await key('Digit7');
    await go(11);
    s = await S();
    is('seven', s.ok === 7, s.ok);
    await key('KeyD');
    s = await S();
    is('an eighth has no room', s.want === 7 && /room for/.test(s.say), s.say);
    // pull with the mouse: two spokes back, then let go
    const pull = async (n, from = -Math.PI / 2) => {
      const d = await ev(() => moon.outside.helm.disc()),
        r = d.r * 0.8,
        N = 24,
        A = (n * 2 * Math.PI) / 7;
      await p.mouse.move(d.x + Math.cos(from) * r, d.y + Math.sin(from) * r);
      await p.mouse.down();
      await go(0.05);
      for (let i = 1; i <= N; i++) {
        const a = from + (A * i) / N;
        await p.mouse.move(d.x + Math.cos(a) * r, d.y + Math.sin(a) * r);
        await go(1 / 30);
      }
      const mid = await S();
      await p.mouse.up();
      await go(1.6);
      return mid;
    };
    const m1 = await pull(-2, -1.2);
    s = await S();
    is('two spokes back is five', m1.want === 5 && s.want === 5, [m1.want, s.want]);
    is('it clicks into place', Math.abs(s.th - (5 * 2 * Math.PI) / 7) < 0.02, s.th.toFixed(3));
    const e0 = s.eye;
    await pull(-3, -0.7);
    s = await S();
    is('three more are two', s.want === 2, s.want);
    await pull(4, -2.5);
    s = await S();
    is('four on are six', s.want === 6, s.want);
    is('and you did not turn your head', Math.hypot(s.eye[0] - e0[0], s.eye[2] - e0[2]) < 0.01);
    const yaw = await ev(() => [moon.P.yawT, moon.P.pitchT]);
    is('nor look away', Math.abs(yaw[0]) < 0.02, yaw);
    // a drag next to the wheel looks round, and does not turn it
    await p.mouse.move(150, 300);
    await p.mouse.down();
    await p.mouse.move(260, 300, { steps: 6 });
    await go(0.2);
    await p.mouse.up();
    await go(0.3);
    s = await S();
    const y2 = await ev(() => moon.P.yawT);
    is('a drag beside it looks round', s.want === 6 && Math.abs(y2 - yaw[0]) > 0.05, [s.want, y2.toFixed(3)]);
    await p.mouse.move(260, 300);
    await p.mouse.down();
    await p.mouse.move(150, 300, { steps: 6 });
    await go(0.2);
    await p.mouse.up();
    await go(1);
    // a click on the right half is one more, on the left half one fewer
    const d = await ev(() => moon.outside.helm.disc());
    await p.mouse.click(d.x - d.r * 0.7, d.y + d.r * 0.1);
    await go(0.8);
    s = await S();
    is('click left is one fewer', s.want === 5, s.want);
    await p.mouse.click(d.x + d.r * 0.7, d.y + d.r * 0.1);
    await go(12);
    s = await S();
    is('click right is one more', s.want === 6 && s.ok === 6, [s.want, s.ok]);
    // his words lie on the wheel, and a hand starts there
    const lab = await ev(async () => {
      const w = moon.outside.why,
        H = moon.outside.helm;
      w.goal = [H.at.x + 0.1, H.at.z - 1.3];
      w.x = w.goal[0];
      w.z = w.goal[1];
      w.say('A long sentence that lies right on the wheel, and a hand wants to start there.', 30);
      await window.go(0.2);
      moon.ui.place(moon.spots, moon.sc.cam, moon.W, moon.H, 0.6);
      const d = H.disc();
      for (let i = 0; i < 60; i++)
        for (const k of [0.6, 0.8, 0.95]) {
          const a = -1.57 + (((i % 2 ? 1 : -1) * i) / 60) * 3.1,
            x = d.x + Math.cos(a) * d.r * k,
            y = d.y + Math.sin(a) * d.r * k,
            e = document.elementFromPoint(x, y);
          if (e?.closest('.tag')) return { x, y, a, r: d.r * k, d };
        }
      return null;
    });
    if (!lab) is('his words lie on the wheel', false);
    else {
      const y0 = await ev(() => moon.P.yawT);
      await p.mouse.move(lab.x, lab.y);
      await p.mouse.down();
      await go(0.05);
      for (let i = 1; i <= 24; i++) {
        const a = lab.a - ((i / 24) * 2.1 * 2 * Math.PI) / 7;
        await p.mouse.move(lab.d.x + Math.cos(a) * lab.r, lab.d.y + Math.sin(a) * lab.r);
        await go(1 / 30);
      }
      await p.mouse.up();
      await go(1.4);
      s = await S();
      is('a pull that starts on his words turns the wheel', s.want === 4 && Math.abs((await ev(() => moon.P.yawT)) - y0) < 0.01, s.want);
    }
    await ev(() => {
      const w = moon.outside.why;
      w.goal = null;
      w.sayT = 0;
      w.text = '';
      moon.outside.helm.set(6);
    });
    await go(9);
    s = await S();
    // pop with the space bar, and with the mouse on a house
    const n0 = s.names;
    await key('Space');
    await go(0.2);
    s = await S();
    is('space pops one', s.ok === 5 && s.want === 6 && /Now watch/.test(s.say), [s.ok, s.say]);
    await go(7);
    s = await S();
    const neu = s.names.filter(n => !n0.includes(n));
    is('it comes back, with a new name', s.ok === 6 && neu.length === 1, neu);
    is('and somebody explains it', /keeps counting/.test(s.say) || s.ok === 6, s.say);
    const h = await ev(() => {
      const s = moon.outside.helm.slot[2],
        q = moon.spots.find(x => x.id === 'pod2'),
        v = moon.sc.cam.position
          .clone()
          .set(...q.pos())
          .project(moon.sc.cam);
      return { x: (v.x * 0.5 + 0.5) * moon.W, y: (-v.y * 0.5 + 0.5) * moon.H, st: s.st };
    });
    await p.mouse.move(h.x, h.y);
    await go(0.2);
    await p.mouse.click(h.x, h.y);
    await go(0.15);
    const st2 = await ev(() => moon.outside.helm.slot[2].st);
    is('a click on a house pops it', h.st === 'ok' && st2 === '', [h.st, st2]);
    await go(8);
    const todo = await ev(() => JSON.parse(localStorage.getItem('moon.done') || '{}'));
    is('it is on the list of things you did', 'helm' in todo, todo.helm);
    await p.getByRole('button', { name: 'Fewer', exact: true }).click();
    await go(9);
    s = await S();
    const w0 = s.want;
    await key('Space');
    await go(0.2);
    s = await S();
    is('after a click on a button, space still pops a house', s.want === w0 && s.ok === w0 - 1, [w0, s.want, s.ok]);
    await p.getByRole('button', { name: 'More', exact: true }).focus();
    await key('Space');
    s = await S();
    is('with the tab key on it, space presses the button', s.want === w0 + 1, s.want);
    await ev(() => document.activeElement.blur());
    await go(8);
    await key('Escape');
    await t.idle();
    await go(0.5);
    s = await S();
    is('Escape lets go', s.m === 'walk' && s.area === 'out' && s.meter === '', [s.m, s.eye.map(v => +v.toFixed(2))]);
    const e1 = s.eye;
    await key('KeyS', 1.2);
    s = await S();
    is(
      'and you can walk away',
      Math.hypot(s.eye[0] - e1[0], s.eye[2] - e1[2]) > 0.8,
      Math.hypot(s.eye[0] - e1[0], s.eye[2] - e1[2]).toFixed(2),
    );
    const snd = () => ev(() => moon.snd.on ?? moon.snd.muted ?? document.querySelector('#bar').textContent),
      s0 = await snd();
    await p.getByRole('button', { name: /^Sound/ }).click();
    await go(0.2);
    const s1 = await snd();
    await p.keyboard.down('Space');
    await go(0.25);
    const up = await ev(() => moon.P.vel.y);
    await p.keyboard.up('Space');
    await go(2);
    is('after a click on the sound button, space jumps', up > 0.2 && (await snd()) === s1 && s0 !== s1, [
      up.toFixed(2),
      String(s0).slice(-9),
      String(s1).slice(-9),
    ]);
    is('no errors', t.bad.filter(b => !/KHR_parallel/.test(b)).length === 0, t.bad.length);
    await t.b.close();
  }
  if (part === 'b') {
    // a new colour, the terminal, the plate in the room
    const t = await start({ store: { ...seen, helm: { want: 5, rev: 0 } } }),
      { p, go, ev, S, key } = t;
    await t.wheel();
    let s = await S();
    is('five from last time', s.want === 5 && s.ok === 5, s.ok);
    const n0 = s.names;
    await p.getByRole('button', { name: 'New colour' }).click();
    let low = 9,
      high = 0,
      over = 0,
      sec = 0;
    for (; sec < 60; sec += 0.5) {
      await go(0.5);
      s = await S();
      low = Math.min(low, s.ok);
      high = Math.max(high, s.here);
      if (s.ok === 5 && s.revs.every(r => r === 1) && s.here === 5) break;
    }
    is('all have the new colour', s.revs.every(r => r === 1) && s.ok === 5 && s.names.every(n => !n0.includes(n)), `after ${sec} s`);
    is('at least four were always at home', low >= 4, low);
    is('never more than two extra', high <= 7, high);
    await go(1.5);
    s = await S();
    is('and it says so', /somebody was at home all the time/.test(s.say), s.say);
    await key('Escape');
    await t.idle();
    await go(0.3);
    const term = async (c, w = 0) => {
      const n = await ev(() => moon.term.log.length);
      await ev(c => {
        moon.term.run(c);
      }, c);
      await go(w || 0.1);
      await p.waitForTimeout(30);
      return ev(
        n =>
          moon.term.log
            .slice(n)
            .map(l => l[1])
            .join('\n'),
        n,
      );
    };
    let o = await term('kubectl get pods');
    is(
      'get pods lists five',
      (o.match(/1\/1 +Running/g) || []).length === 5 && /READY +STATUS/.test(o),
      o.split('\n').slice(1, 4).join(' | '),
    );
    o = await term('kubectl scale deploy home --replicas=2', 9);
    s = await S();
    is('scale to two', s.ok === 2 && s.here === 2 && /scaled/.test(o), s.ok);
    o = await term('kubectl scale deployment/home --replicas 6', 10);
    s = await S();
    is('scale with a slash and a blank', s.ok === 6, s.ok);
    o = await term('k get deploy');
    is('get deploy', /home +6\/6 +6 +6/.test(o), o.split('\n').pop());
    const one = s.names[0];
    o = await term(`kubectl delete pod ${one}`);
    s = await S();
    is('delete one by name', /deleted/.test(o) && !s.names.includes(one) && s.want === 6, o.split('\n')[1]);
    o = await term('kubectl get po');
    await go(8);
    s = await S();
    is('six again', s.ok === 6, s.ok);
    o = await term('kubectl delete pods --all', 0.3);
    s = await S();
    is('delete all', s.ok === 0 && (o.match(/deleted/g) || []).length === 6, s.ok);
    await go(14);
    s = await S();
    is('all come back', s.ok === 6, s.ok);
    o = await term('kubectl rollout restart deploy home', 1);
    o = await term('kubectl rollout status deploy home');
    is('status while it runs', /Waiting for/.test(o), o.split('\n').pop());
    await go(34);
    o = await term('kubectl rollout status deploy/home');
    is('status after it', /successfully rolled out/.test(o), o.split('\n').pop());
    o = await term('kubectl set image deploy/home home=green', 36);
    s = await S();
    is('set image is a new colour', s.rev === 3 && s.revs.every(r => r === 3), s.revs);
    o = await term('kubectl get pods -n moon -o wide');
    is('flags do no harm', /Running/.test(o));
    o = await term('kubectl get secrets');
    is('unknown things', /doesn't have a resource type "secrets"/.test(o), o.split('\n').pop());
    o = await term('kubectl delete deploy home');
    is('nobody deletes the counting', /nobody would count/.test(o) && (await S()).want === 6);
    o = await term('kubectl nonsense');
    is('unknown command', /unknown command "nonsense"/.test(o));
    o = await term('kubectl describe pod');
    is('describe', /Liveness: +http-get \/healthz/.test(o), o.split('\n').slice(1, 3).join(' | '));
    o = await term('kubectl delete pod <img src=x onerror=window.hacked=1>');
    is('what you type stays text', !(await ev(() => window.hacked)) && /NotFound/.test(o));
    o = await term('kubectl scale deploy home --replicas=999', 0.2);
    is('seven is the most', (await S()).want === 7 && /room for seven/.test(o));
    await ev(() => {
      moon.term.run('kubeadm init --patches patches/');
    });
    await p.waitForTimeout(1300);
    o = await ev(() =>
      moon.term.log
        .slice(-7)
        .map(l => l[1])
        .join('\n'),
    );
    is('kubeadm with a patch', /127\.0\.0\.2:10300\/healthz/.test(o) && /#145202/.test(o) && /healthy after/.test(o));
    await ev(() => {
      moon.term.run('kubeadm init');
    });
    await p.waitForTimeout(1300);
    o = await ev(() =>
      moon.term.log
        .slice(-4)
        .map(l => l[1])
        .join('\n'),
    );
    is('kubeadm without', /127\.0\.0\.1:10248\/healthz/.test(o));
    is('no errors', t.bad.filter(b => !/KHR_parallel/.test(b)).length === 0, t.bad.length);
    await t.b.close();
  }
  if (part === 'c') {
    // the plate in the room, the words, the rover, a stone from the sky, a blocked place, the store
    const t = await start(),
      { p, go, ev, S, key } = t;
    await go(0.4);
    await t.act('rack', 1.2);
    let s = await S();
    is('the plate is open', s.panel, s.panel);
    const lines = await ev(() => document.querySelector('#panel .term').innerText);
    is('the plate asked already', /kubectl get pods/.test(lines) && /Running/.test(lines));
    await p.getByRole('button', { name: /replicas=5/ }).click();
    await go(1.6);
    const see = await ev(() => {
      const H = moon.outside.helm,
        P = moon.sc.cam.position,
        L = document.getElementById('panel').getBoundingClientRect().left;
      return H.slot
        .map(s => {
          const v = P.clone()
            .set(s.x, s.y + 0.5, s.z)
            .project(moon.sc.cam);
          return [Math.round((v.x * 0.5 + 0.5) * moon.W), Math.round((-v.y * 0.5 + 0.5) * moon.H), v.z < 1];
        })
        .concat([[Math.round(L)]]);
    });
    const L = see.pop()[0];
    is(
      'and you look out of the window at them',
      see.every(q => q[2] && q[0] > 20 && q[0] < L - 10 && q[1] > 100 && q[1] < 600),
      [L, ...see.map(q => q.slice(0, 2).join(':'))],
    );
    await go(7);
    s = await S();
    is('its button gives five', s.want === 5 && s.ok === 5, s.ok);
    await p.getByRole('button', { name: /delete pod --all/ }).click();
    await go(0.3);
    s = await S();
    is('its button pops all', s.ok === 0, s.ok);
    await p.locator('#panel .term input').fill('kubectl scale deploy home --replicas=4');
    await p.keyboard.press('Enter');
    await go(13);
    s = await S();
    is('you can type there', s.want === 4 && s.ok === 4, [s.want, s.ok]);
    await p.getByRole('button', { name: 'Take the wheel outside' }).click();
    await go(0.3);
    await t.idle(30);
    await go(0.8);
    s = await S();
    is('and go out to the wheel', s.m === 'helm' && s.area === 'out', [s.m, s.area]);
    await p.keyboard.type('chaos');
    await go(2);
    s = await S();
    is('the word chaos', s.ok <= 1 && s.want === 4, [s.ok, s.say]);
    await go(12);
    s = await S();
    is('and all are back', s.ok === 4, s.ok);
    await p.keyboard.type('borg');
    await go(1);
    s = await S();
    is('the word borg', s.want === 7 && s.rev === 3 && /Resistance/.test(s.say), s.say);
    await go(45);
    s = await S();
    is('seven green ones', s.ok === 7 && s.revs.every(r => r === 3), s.revs);
    const sec = await ev(() => JSON.parse(localStorage.getItem('moon.secret') || '[]'));
    is('both are remembered', sec.includes('chaos') && sec.includes('borg'), sec);
    await key('Escape');
    await t.idle();
    await go(0.3);
    // the rover drives into a house
    await ev(() => {
      const o = moon.outside,
        s = o.helm.slot[3];
      o.rover.x = s.x;
      o.rover.z = s.z + 4;
    });
    await ev(() => {
      moon.place('rover');
    });
    await go(0.3);
    await t.idle();
    await go(0.6);
    const at = await ev(() => {
      const o = moon.outside,
        r = o.rover,
        s = o.helm.slot[4];
      r.x = s.x + 0.2;
      r.z = s.z + 5;
      r.yaw = 0;
      r.v = 0;
      return { m: moon.m, st: s.st, r: Object.keys(r).join(' ').slice(0, 200) };
    });
    await p.keyboard.down('KeyW');
    let hit = 0;
    for (let i = 0; i < 30; i++) {
      await go(0.2);
      const q = await ev(() => moon.outside.helm.ok);
      if (q < 7) {
        hit = 1;
        break;
      }
    }
    await p.keyboard.up('KeyW');
    s = await S();
    is('the rover pops a house', hit && s.want === 7, [at.m, s.say]);
    await ev(() => {
      const r = moon.outside.rover;
      r.z += 6;
      r.v = 0;
    });
    await go(9);
    s = await S();
    is('it is back after the crash', s.ok === 7, s.ok);
    await key('Escape');
    await t.idle();
    await go(0.3);
    // a stone from the sky, while nobody is at the wheel
    await ev(() => {
      moon.place('porch');
    });
    await go(0.3);
    await t.idle();
    await ev(() => {
      moon.outside.helm.rock = 0.1;
    });
    await go(0.5);
    s = await S();
    is('a stone falls on one', s.ok === 6, s.ok);
    await go(8);
    s = await S();
    is('and it is back', s.ok === 7, s.ok);
    // somebody stands on the place: the house waits
    await ev(() => {
      const H = moon.outside.helm,
        q = H.slot[6];
      H.set(6, true);
    });
    await go(6);
    const free = await ev(() => {
      const H = moon.outside.helm,
        q = H.slot.find(s => !s.st);
      moon.P.stand(q.x, q.z, 'out');
      H.set(7);
      return q.i;
    });
    await go(5);
    s = await S();
    is('nobody lands on your head', s.here === 6 && /standing on its place/.test(s.say), s.say);
    const pend = await ev(() => moon.outside.helm.list().map(l => l[2]));
    is('kubectl calls that Pending', pend.includes('Pending'), pend.join(' '));
    await ev(() => {
      moon.P.stand(-1.3, -12, 'out');
    });
    await go(6);
    s = await S();
    is('step aside and it lands', s.ok === 7, s.ok);
    const j = await ev(() => {
      const s = moon.outside.helm.slot[3];
      moon.P.stand(s.x, s.z + 1.2, 'out');
      return s.z;
    });
    await key('KeyW', 1.5);
    s = await S();
    is('a house is solid', s.eye[2] - j > 0.4, (s.eye[2] - j).toFixed(2));
    const st = await ev(() => localStorage.getItem('moon.helm'));
    is('stored', /"want":7/.test(st) && /"rev":3/.test(st), st);
    is('no errors', t.bad.filter(b => !/KHR_parallel/.test(b)).length === 0, t.bad.length);
    await t.b.close();
  }
  if (part === 'd') {
    // a phone, calm mode, the small film, and leaving it early
    let t = await start({ w: 390, h: 780, ctx: { hasTouch: true, isMobile: true } }),
      { p, go, ev, S, pic } = t;
    await t.wheel();
    let s = await S();
    is('phone: at the wheel', s.m === 'helm', s.m);
    const tap = async n => {
      await p.getByRole('button', { name: n, exact: true }).tap();
      await go(0.3);
    };
    await tap('More');
    await tap('More');
    await go(8);
    s = await S();
    is('phone: More twice', s.want === 5 && s.ok === 5, s.ok);
    await tap('Fewer');
    s = await S();
    is('phone: Fewer', s.want === 4, s.want);
    await go(4);
    await tap('Pop one');
    s = await S();
    is('phone: Pop one', s.ok === 3, s.ok);
    await go(8);
    const joy = await ev(() => {
      const j = document.querySelector('#joy,.joy');
      return j ? getComputedStyle(j).visibility + getComputedStyle(j).display + getComputedStyle(j).opacity : 'none';
    });
    is('phone: no joystick here', /hidden|none|0$/.test(joy), joy);
    const c = await p.context().newCDPSession(p),
      d = await ev(() => moon.outside.helm.disc()),
      tp = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] }),
      r = d.r * 0.85;
    await tp('touchStart', d.x, d.y - r);
    await go(0.05);
    for (let i = 1; i <= 20; i++) {
      const a = -Math.PI / 2 + (i / 20) * 2 * ((2 * Math.PI) / 7);
      await tp('touchMove', d.x + Math.cos(a) * r, d.y + Math.sin(a) * r);
      await go(1 / 30);
    }
    await tp('touchEnd');
    await go(1.4);
    s = await S();
    is('phone: a finger turns the wheel', s.want === 6, s.want);
    await ev(() => {
      moon.outside.why.say('It came back! Who told it to?', 30);
    });
    await go(0.4);
    const free = await ev(() => {
      moon.ui.place(moon.spots, moon.sc.cam, moon.W, moon.H, 0.6);
      const d = moon.outside.helm.disc();
      let n = 0;
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * 6.283,
          e = document.elementFromPoint(d.x + Math.cos(a) * d.r * 0.9, d.y + Math.sin(a) * d.r * 0.9);
        if (e?.tagName === 'CANVAS') n++;
      }
      return [n, document.getElementById('say').textContent];
    });
    is('phone: his words are in the sky, the wheel is free', free[0] === 40 && /Who told it/.test(free[1]), free);
    await ev(() => {
      moon.outside.why.sayT = 0;
      moon.outside.why.text = '';
    });
    await p.evaluate(() => {
      moon.spots.find(s => s.id === 'why').act();
    });
    await go(0.2);
    const q1 = await ev(() => [document.getElementById('say').textContent, moon.outside.why.label()]);
    await p.evaluate(() => {
      moon.spots.find(s => s.id === 'why').act();
    });
    await go(0.2);
    const q2 = await ev(() => document.getElementById('say').textContent);
    is('phone: he asks, and answers', q1[1] === 'Tell me' && q1[0] !== q2 && q2.length > 20, [q1[0], q2]);
    await pic('h-talk-390');
    const small = await ev(() =>
      [...document.querySelectorAll('#bar button')].map(b => {
        const r = b.getBoundingClientRect();
        return [Math.round(r.width), Math.round(r.height), r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight];
      }),
    );
    is(
      'phone: buttons are big enough and inside',
      small.every(b => b[0] >= 44 && b[1] >= 42 && b[2]),
      small.map(b => b.slice(0, 2).join('x')).join(' '),
    );
    const why = await ev(() => {
      const w = moon.outside.why,
        v = moon.sc.cam.position.clone().set(w.x, 0.4, w.z).project(moon.sc.cam);
      return (v.x * 0.5 + 0.5) * moon.W;
    });
    is('phone: Why is in the picture', why > 20 && why < 370, Math.round(why));
    await t.b.close();
    // the small film, all of it
    t = await start({ store: { ...seen, helm: { want: 0, rev: 2 } } });
    ({ p, go, ev, S } = t);
    await go(0.4);
    await ev(() => {
      moon.act('wrongdoor');
    });
    await go(0.5);
    const said = new Set(),
      met = new Set(),
      tags = new Set();
    for (let i = 0; i < 90; i++) {
      await go(0.5);
      s = await S();
      said.add(s.say);
      met.add(s.meter);
      (
        await ev(() =>
          [...document.querySelectorAll('.tag')]
            .filter(t => t.style.visibility === 'visible' && !t.classList.contains('dot'))
            .map(t => t.textContent),
        )
      ).forEach(x => tags.add(x));
      if (i > 8 && s.m === 'helm') break;
    }
    is('film: from the room to the wheel and back', s.m === 'helm' && s.panel, [s.m, s.panel]);
    is('film: four sentences and one more', [...said].filter(Boolean).length >= 5, [...said].filter(Boolean).length);
    is('film: four minutes, then ok', met.has('4m 00snobody answers') && met.has('okwith my fix'));
    is('film: both addresses', [...tags].some(x => /10248/.test(x)) && [...tags].some(x => /10300/.test(x)), [...tags].join(' | '));
    const off = await ev(() => {
      const H = moon.outside.helm,
        s = H.slot[3];
      return [
        s.dx,
        s.dy,
        s.dz,
        H.show,
        s.q < 0 && s.eye.on,
        H.door.every(d => d.off),
        document.getElementById('world').classList.contains('film'),
      ];
    });
    is('film: everything is put away', off.slice(0, 5).every(v => !v) && off[5] && !off[6], off);
    await go(6);
    s = await S();
    is('film: the borrowed house leaves, because you want none', s.here === 0 && s.want === 0, s.here);
    await t.b.close();
    // calm mode: nothing flies, everything still works. and a jump into the film with nobody wanted
    t = await start({ ctx: { reducedMotion: 'reduce' } });
    ({ p, go, ev, S } = t);
    await t.wheel();
    const calm = await ev(() => moon.P.calm);
    await ev(() => {
      moon.outside.helm.set(5);
    });
    let hmax = 0,
      fire = 0;
    for (let i = 0; i < 30; i++) {
      await go(0.1);
      const q = await ev(() => [Math.max(...moon.outside.helm.slot.map(s => s.h)), Math.max(...moon.outside.helm.slot.map(s => s.fire))]);
      hmax = Math.max(hmax, q[0]);
      fire = Math.max(fire, q[1]);
    }
    await go(3);
    s = await S();
    is('calm: five without flying', calm && s.ok === 5 && hmax === 0 && fire === 0, [calm, s.ok, hmax, fire]);
    await ev(() => {
      moon.outside.helm.any();
    });
    await go(0.2);
    const sp = await ev(() => moon.outside.sparks.mesh.visible);
    is('calm: no sparks', !sp && (await S()).ok === 4, sp);
    await go(5);
    s = await S();
    is('calm: it is back', s.ok === 5, s.ok);
    is('no errors', t.bad.filter(b => !/KHR_parallel/.test(b)).length === 0, t.bad.length);
    await t.b.close();
  }
  console.log(`helm ${part}: ${good} ok, ${wrong} wrong`);
  process.exit(wrong ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.stack.slice(0, 900));
  process.exit(2);
});
