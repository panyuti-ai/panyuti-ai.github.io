// A graphics card needs a moment for everything it does for the first time: reading a drawing program, using it, taking in a picture.
// All of it at once would be the longest wait of the whole loading, without a sign of life. So it happens here, piece by piece, and
// the number on the loading screen can tell how much is really done.
//
//   step(0 … 1)      this much is done
//   await pause()    lets the page breathe, and waits while somebody reads the text instead
import * as THREE from 'three';
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---- every drawing program goes to the card. most browsers let it read several at a time and tell which ones are ready. the others
// only read a program when somebody asks about it, and then the whole page waits, so they are asked about one after the other
export async function read({ r, scene, cam, sun, post }, step, pause) {
  const g = r.getContext(),
    tells = g.getExtension('KHR_parallel_shader_compile') ? 0.85 : 0;
  try {
    r.compile(scene, cam);
    sun.compile(cam);
    post.compile();
  } catch {
    /* older browser: it reads them while drawing */
  }
  const all = [...r.info.programs];
  for (let left = all; tells && !g.isContextLost(); await wait(40), await pause()) {
    left = left.filter(p => !p.isReady());
    step(tells * (1 - left.length / all.length));
    if (!left.length) break;
  }
  let t = performance.now();
  for (const [i, p] of all.entries()) {
    g.getProgramParameter(p.program, g.LINK_STATUS);
    p.getUniforms();
    p.getAttributes();
    if (performance.now() - t < 12) continue;
    step(tells + (1 - tells) * ((i + 1) / all.length));
    await pause();
    t = performance.now();
  }
  step(1);
}

// ---- the first picture. at first everything around you is drawn once, very small, also what is behind you, so nothing has to wait
// later when you turn around. each turn brings one new way of drawing. a few turns are always on their way, because a card can get
// several things ready at the same time, but never so many that the page has to wait for it.
// then comes the real picture. the answer: did it arrive? some graphics cards say yes to everything and then draw nothing
export async function first(sc, time, step, pause) {
  const { r, scene, cam, post } = sc,
    g = r.getContext(),
    TURN = 30, // a layer that nothing else is on
    REAL = 6, // the real picture counts as many turns, and its last touch as one more
    eyes = cam.layers.mask,
    tiny = new THREE.WebGLRenderTarget(32, 18, { type: THREE.HalfFloatType, samples: post.main.samples }),
    turns = [],
    met = new Set(),
    marks = [];
  let done = 0,
    patience = 20000;
  // a mark in the line of work. as soon as the card has passed it, everything before it is done, too
  const mark = (worth = 1) => {
      marks.push([g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0), worth]);
      g.flush();
    },
    // waits until only so many pieces are still on their way. false: there is no point in going on
    behind = async many => {
      for (let i = 0; marks.length > many; i++) {
        const t = performance.now();
        await (i % 2 && !document.hidden ? wait(4) : pause());
        patience -= Math.min(1000, performance.now() - t);
        if (g.isContextLost() || patience < 0) return false;
        while (marks.length && (!marks[0][0] || g.clientWaitSync(marks[0][0], g.SYNC_FLUSH_COMMANDS_BIT, 0) !== g.TIMEOUT_EXPIRED)) {
          const [m, worth] = marks.shift();
          g.deleteSync(m);
          step((done += worth) / (1 + turns.length + REAL + 1));
        }
      }
      return !g.isContextLost();
    };
  // you, too: your shadow, and your picture in the golden visor
  if (sc.visor) sc.visor.first(() => sc.ready(time));
  else sc.ready(time);
  mark();
  scene.traverseVisible(o => {
    if (!o.material || !o.layers.test(cam.layers)) return;
    const p = [o.material].flat().map(m => r.properties.get(m).currentProgram);
    if (!turns.length || p.some(q => !met.has(q))) turns.push([]);
    for (const q of p) met.add(q);
    turns.at(-1).push([o, o.frustumCulled]);
  });
  r.setRenderTarget(tiny);
  r.clear();
  for (const t of turns) {
    if (!(await behind(8))) break;
    for (const [o] of t) {
      o.layers.enable(TURN);
      o.frustumCulled = false;
    }
    cam.layers.set(TURN);
    r.setRenderTarget(tiny);
    r.render(scene, cam);
    cam.layers.mask = eyes;
    for (const [o, cull] of t) {
      o.layers.disable(TURN);
      o.frustumCulled = cull;
    }
    mark();
  }
  tiny.dispose();
  await behind(0);
  if (g.isContextLost()) return false;
  const had = patience;
  sc.paint(time);
  mark(REAL);
  await behind(0);
  sc.took = had - patience;
  if (g.isContextLost()) return false;
  // a few points of the picture, on their way back while the page goes on
  post.finish(time);
  const N = 24,
    dots = new Uint8Array(N * 4),
    b = g.createBuffer(),
    W = g.drawingBufferWidth,
    H = g.drawingBufferHeight;
  g.bindBuffer(g.PIXEL_PACK_BUFFER, b);
  g.bufferData(g.PIXEL_PACK_BUFFER, dots.length, g.STREAM_READ);
  for (let i = 0; i < N; i++)
    g.readPixels((W * (((i * 7) % N) + 0.5)) / N, (H * (i + 0.5)) / N, 1, 1, g.RGBA, g.UNSIGNED_BYTE, i * 4);
  g.bindBuffer(g.PIXEL_PACK_BUFFER, null);
  mark();
  await behind(0);
  g.bindBuffer(g.PIXEL_PACK_BUFFER, b);
  g.getBufferSubData(g.PIXEL_PACK_BUFFER, 0, dots);
  g.bindBuffer(g.PIXEL_PACK_BUFFER, null);
  g.deleteBuffer(b);
  step(1);
  let light = 0;
  for (let i = 0; i < N; i++) if (dots[i * 4] + dots[i * 4 + 1] + dots[i * 4 + 2] > 12) light++;
  return light > 3;
}
