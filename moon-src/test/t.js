// opens the real page and gives small helpers. use: const { open } = require('./t.js')
const { chromium } = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  path = require('path'),
  { OUT } = require('./where.js'),
  TYPE = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp' };
const serve = () =>
  new Promise(ok => {
    const s = http.createServer((q, r) => {
      const f = path.join(OUT, path.basename(q.url.split(/[?#]/)[0]) || 'index.html');
      fs.readFile(f, (e, d) => {
        r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' });
        r.end(e ? '' : d);
      });
    });
    s.listen(0, '127.0.0.1', () => ok(s));
  });
exports.open = async (o = {}) => {
  const b = await chromium.launch({
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--autoplay-policy=no-user-gesture-required',
      ],
    }),
    c = await b.newContext({ viewport: { width: o.w || 1280, height: o.h || 720 }, deviceScaleFactor: o.dpr || 1, ...(o.ctx || {}) }),
    p = await c.newPage();
  const bad = [];
  let n = 0;
  p.on('console', m => {
    const t = m.text();
    if (/GL Driver|GPU stall/.test(t)) return;
    if (m.type() === 'error' || m.type() === 'warning') {
      bad.push(t.slice(0, 900));
      if (n++ < 8) console.log(m.type(), t.slice(0, 900));
    } else if (o.log) console.log(t.slice(0, 300));
  });
  p.on('pageerror', e => {
    bad.push(e.message);
    if (n++ < 8) console.log('PAGE ERROR', e.message.slice(0, 500), (e.stack || '').split('\n').slice(1, 5).join(' | ').slice(0, 600));
  });
  await p.addInitScript(
    s => {
      for (const [k, v] of Object.entries(s)) localStorage.setItem('moon.' + k, JSON.stringify(v));
      window.addEventListener('DOMContentLoaded', () => {});
      const w = setInterval(() => {
        if (window.moon) {
          clearInterval(w);
          if (!window.__run) window.moon.hold = true;
          window.moon.fixed = true;
        }
      }, 1);
      window.go = async (s, dt = 1 / 30) => {
        for (let i = 0, k = Math.round(s / dt); i < k; i++) {
          moon.step(dt);
          for (let j = 0; j < 12; j++) await null;
          if (i % 20 === 0)
            await new Promise(r => {
              const c = new MessageChannel();
              c.port1.onmessage = () => r();
              c.port2.postMessage(0);
            });
        }
      };
      window.shoot = (n = 1) => {
        for (let i = 0; i < n; i++) moon.draw();
      };
    },
    { been: 1, ...(o.store || {}) },
  );
  if (o.run)
    await p.addInitScript(() => {
      window.__run = true;
    });
  // while a browser without a window keeps the mouse, it sends itself mouse messages without an end, and a busy computer does not get to
  // anything else. one with a window does not do that. so here the page only believes that the mouse is kept. o.lock, or LOCK=1 for
  // every test: ask the browser itself
  if (!o.lock && !process.env.LOCK)
    await p.addInitScript(() => {
      let kept = null;
      const set = el =>
        setTimeout(() => {
          if (kept === el) return;
          kept = el;
          document.dispatchEvent(new Event('pointerlockchange'));
        });
      Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => kept });
      Element.prototype.requestPointerLock = async function () {
        set(this);
      };
      document.exitPointerLock = () => void set(null);
    });
  const sv = process.env.ONE ? await serve() : await require('./pages.js').pages(o.net),
    base = sv.base || `http://127.0.0.1:${sv.address().port}/`;
  b.on('disconnected', () => sv.close());
  const t0 = Date.now();
  await p.goto(base + (o.page || 'index.html') + (o.hash || ''));
  if (!o.nowait)
    await p.waitForFunction(
      () =>
        document.documentElement.className !== 'moon' ||
        (window.moon?.m === 'walk' && !document.querySelector('#load:not(.gone)')),
      null,
      { timeout: 90000, polling: 100 },
    );
  const ready = Date.now() - t0;
  const go = (s, dt) => p.evaluate(([s, dt]) => window.go(s, dt), [s, dt]),
    pic = async (name, k = 2) => {
      await p.evaluate(k => {
        shoot(k);
        moon.ui.place(moon.spots, moon.sc.cam, moon.W, moon.H, 0.6);
        moon.ui.place(moon.spots, moon.sc.cam, moon.W, moon.H, 0.6);
      }, k);
      await p.waitForTimeout(o.settle ?? 420);
      await p.screenshot({ path: OUT + name + '.png' });
    };
  const idle = (max = 20) =>
      p.evaluate(async m => {
        for (let i = 0; i < m * 5; i++) {
          await window.go(0.2);
          if (!moon.cine.busy) break;
        }
      }, max),
    act = async (id, s = 0.4) => {
      await p.evaluate(id => {
        moon.spots.find(q => q.id === id).act();
      }, id);
      await idle();
      await go(s);
    };
  return { b, c, p, base, sv, go, pic, idle, act, bad, ready, ev: (f, a) => p.evaluate(f, a), T0: Date.now() };
};
