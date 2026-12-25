// pretends to be a strict graphics card: a power, root or logarithm of something forbidden gives "not a number", as many real cards do.
const { ONE } = require('./where.js');
// then looks at every place for broken points. node strict.js [places...]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const err = [];
  p.on('pageerror', e => err.push(e.message));
  p.on('console', m => {
    const t = m.text();
    if (m.type() === 'error' || /Shader Error|WebGLProgram/.test(t)) err.push(t.slice(0, 500));
  });
  await p.addInitScript(() => {
    for (const [k, v] of Object.entries({ been: 1, went: 1, met: 1 })) localStorage.setItem('moon.' + k, JSON.stringify(v));
    const w = setInterval(() => {
      if (window.moon) {
        clearInterval(w);
        moon.hold = true;
        moon.fixed = true;
      }
    }, 1);
    const G = WebGL2RenderingContext.prototype,
      S = G.shaderSource;
    const each = (n, t, f) =>
      ['vec2', 'vec3', 'vec4']
        .map(
          (v, i) =>
            `${v} ${n}(${v} a${t}){ return ${v}(${['x', 'y', 'z', 'w']
              .slice(0, i + 2)
              .map(c => f(c))
              .join(',')}); }`,
        )
        .join(' ');
    const add = `\nfloat xNan(){ return uintBitsToFloat(0x7fc00000u); }
float xPow(float a,float b){ return (a<0.||(a==0.&&b<=0.))?xNan():pow(a,b); } vec2 xPow(vec2 a,vec2 b){ return vec2(xPow(a.x,b.x),xPow(a.y,b.y)); } vec3 xPow(vec3 a,vec3 b){ return vec3(xPow(a.x,b.x),xPow(a.y,b.y),xPow(a.z,b.z)); } vec4 xPow(vec4 a,vec4 b){ return vec4(xPow(a.xyz,b.xyz),xPow(a.w,b.w)); }
float xSqrt(float a){ return a<0.?xNan():sqrt(a); } ${each('xSqrt', '', c => `xSqrt(a.${c})`)} float xInv(float a){ return a<=0.?xNan():inversesqrt(a); } float xLog(float a){ return a<=0.?xNan():log(a); } ${each('xLog', '', c => `xLog(a.${c})`)} float xLog2(float a){ return a<=0.?xNan():log2(a); } ${each('xLog2', '', c => `xLog2(a.${c})`)} float xAcos(float a){ return abs(a)>1.?xNan():acos(a); } float xAsin(float a){ return abs(a)>1.?xNan():asin(a); }
float xNorm(float a){ return normalize(a); } vec2 xNorm(vec2 a){ return dot(a,a)<=0.?vec2(xNan()):normalize(a); } vec3 xNorm(vec3 a){ return dot(a,a)<=0.?vec3(xNan()):normalize(a); } vec4 xNorm(vec4 a){ return dot(a,a)<=0.?vec4(xNan()):normalize(a); }\n`;
    G.shaderSource = function (s, src) {
      const at = src.search(/precision highp float;|precision mediump float;/);
      if (at < 0) return S.call(this, s, src);
      const e = src.indexOf('\n', at) + 1;
      let rest = src.slice(e);
      for (const [a, c] of [
        ['pow', 'xPow'],
        ['sqrt', 'xSqrt'],
        ['inversesqrt', 'xInv'],
        ['log', 'xLog'],
        ['log2', 'xLog2'],
        ['acos', 'xAcos'],
        ['asin', 'xAsin'],
        ['normalize', 'xNorm'],
      ])
        rest = rest.replace(new RegExp(`(?<![\\w.])${a}\\s*\\(`, 'g'), c + '(');
      window.__swapped = (window.__swapped || 0) + 1;
      return S.call(this, s, src.slice(0, e) + add + rest);
    };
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
    // broken points in the big picture, before and after the glow
    window.broken = rt => {
      const n = rt.width * rt.height,
        a = new Uint16Array(n * 4);
      moon.sc.r.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, a);
      let c = 0;
      for (let i = 0; i < n; i++)
        if ((a[i * 4] & 0x7c00) === 0x7c00 || (a[i * 4 + 1] & 0x7c00) === 0x7c00 || (a[i * 4 + 2] & 0x7c00) === 0x7c00) c++;
      return c;
    };
    window.who = () => {
      const sc = moon.sc,
        vis = [],
        all = [];
      sc.scene.traverse(o => {
        if (o.isMesh || o.isPoints || o.isLine) all.push(o);
      });
      for (const o of all) vis.push(o.visible);
      const mats = new Map();
      all.forEach((o, i) => {
        if (vis[i]) (mats.get(o.material) || mats.set(o.material, []).get(o.material)).push(o);
      });
      const out = [];
      for (const [m, l] of mats) {
        all.forEach(o => {
          o.visible = false;
        });
        l.forEach(o => {
          o.visible = true;
        });
        moon.draw();
        const c = broken(sc.post.main);
        if (c) out.push(`${l[0].name || l[0].parent?.name || l[0].type} (${c}) ${(m.fragmentShader || '').slice(0, 0)}`);
      }
      all.forEach((o, i) => {
        o.visible = vis[i];
      });
      return out;
    };
  });
  await p.goto(ONE);
  await p.waitForFunction(() => window.moon?.m === 'walk' && !document.querySelector('#load:not(.gone)'), null, { timeout: 90000, polling: 100 });
  console.log('programs made strict', await p.evaluate(() => window.__swapped));
  const go = (s, dt) => p.evaluate(([s, dt]) => window.go(s, dt), [s, dt]),
    idle = () =>
      p.evaluate(async () => {
        for (let i = 0; i < 100; i++) {
          await window.go(0.2);
          if (!moon.cine.busy) break;
        }
      });
  let bad = 0;
  const look = async n => {
    const r = await p.evaluate(() => {
      let a = 0,
        g = 0;
      for (let i = 0; i < 3; i++) {
        moon.draw();
        a = Math.max(a, broken(moon.sc.post.main));
        g = Math.max(g, broken(moon.sc.post.d[0]));
      }
      const env = [moon.sc.probeIn.rt, moon.sc.probeOut.rt].length;
      return { a, g, who: a ? who() : [] };
    });
    if (r.a || r.g) bad++;
    console.log(r.a || r.g ? 'WRONG' : 'ok   ', n.padEnd(14), 'broken points', r.a, 'in the glow', r.g, r.who.join(', ').slice(0, 300));
  };
  const L = process.argv.slice(2);
  const T0 = Date.now();
  await look('home');
  for (const k of L.length
    ? L.filter(k => k !== 'sun')
    : ['garden', 'record', 'porch', 'chair', 'scope', 'rover', 'golf', 'stand', 'rocket', 'dish', 'lamp3', 'edge']) {
    await p.evaluate(k => {
      moon.place(k);
    }, k);
    await go(0.2);
    await idle();
    await go(1);
    await look(k);
    if (k === 'rocket') {
      await p.evaluate(() => {
        moon.outside.launch?.();
      });
      for (let i = 0; i < 4; i++) {
        await go(0.9);
        await look('rocket flies ' + i);
      }
      await idle();
    }
    if (k === 'helm') {
      await p.evaluate(() => {
        moon.outside.helm.rock = 1e9;
        moon.outside.helm.set(7);
      });
      for (let i = 0; i < 3; i++) {
        await go(0.9);
        await look('houses land ' + i);
      }
      await go(5);
      await look('seven');
      await p.evaluate(() => {
        moon.outside.helm.chaos();
      });
      for (let i = 0; i < 3; i++) {
        await go(0.35);
        await look('chaos ' + i);
      }
      await go(9);
      await p.evaluate(() => {
        moon.act('wrongdoor');
      });
      for (let i = 0; i < 4; i++) {
        await go(2.4);
        await look('film ' + i);
      }
    }
    if (k === 'golf') {
      await p.evaluate(() => {
        moon.space(true);
      });
      await go(0.7);
      await p.evaluate(() => {
        moon.space(false);
      });
      await go(0.25);
      await look('ball flies');
      await go(12);
    }
    if (k === 'rover') {
      await p.keyboard.down('KeyW');
      await go(1.6);
      await look('dust');
      await p.keyboard.up('KeyW');
    }
    await p.evaluate(() => {
      if (moon.ui.isOpen) moon.ui.close();
      else if (moon.m !== 'walk') moon.act('quit');
    });
    await idle();
    await go(0.3);
  }
  if (L.includes('sun') || !L.length)
    for (const t of [-1, -0.4, 0, 0.4, 1]) {
      await p.evaluate(t => {
        moon.sc.day(t);
      }, t);
      await go(0.4);
      await look('sun at ' + t);
    }
  console.log('wrong', bad, 'errors', err.length, [...new Set(err)].slice(0, 2).join(' | ').slice(0, 700));
  await b.close();
  process.exit(bad || err.length ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
