// Works out how much light reaches every corner of the shapes, so that the page does not have to.
// Only needed after a shape or a lamp in src/ has moved. Needs a C++ compiler (g++).
//
//   node light/bake.mjs pad lamp          writes data/pad.light and data/lamp.light
//   node light/bake.mjs --quick yard      a rough version within seconds, to look at
//
// Everything there is: house yard lamp field helm pod pad air
// air is the light in the middle of the room, for the animals that walk through it
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { AIR } from '../src/plan.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const at = (...p) => path.join(ROOT, ...p);
const quick = process.argv.includes('--quick');
const names = process.argv.slice(2).filter(n => !n.startsWith('-'));

fs.mkdirSync(at('out'), { recursive: true });
execFileSync('g++', ['-O3', '-march=native', '-ffast-math', '-std=c++20', '-pthread', '-o', at('out/bake'), at('light/bake.cpp')], {
  stdio: 'inherit',
});
await build({
  entryPoints: [at('src/worlds.js')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: at('out/worlds.mjs'),
  logLevel: 'warning',
});
const { bakeable, unpack } = await import(pathToFileURL(at('out/worlds.mjs')));
unpack(fs.readFileSync(at('data/things.pet')));
unpack(fs.readFileSync(at('data/mac.pet')), true);

// the sums themselves: shapes and lamps go in as one file, three numbers of light for every point come back
function run(world, name) {
  const scene = at('out', name + '.scene'),
    result = at('out', name + '.result');
  fs.writeFileSync(scene, Buffer.concat(world.dump().map(p => Buffer.from(p.buffer, p.byteOffset, p.byteLength))));
  execFileSync(at('out/bake'), [scene, result], { stdio: 'inherit' });
  const b = fs.readFileSync(result);
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}

// large walls and floors: take the saw teeth out of the edges of shadows, by looking at the neighbours twice
const FLAT = new Set(['panel', 'floor', 'rug', 'slat']);
function smooth(world, count, ...lights) {
  let first = 0;
  for (const batch of world.batch.values()) {
    if (first >= count) break;
    const { n, nor, idx } = batch;
    if (FLAT.has(batch.mat)) {
      for (let round = 0; round < 2; round++) {
        const found = new Uint16Array(n),
          sums = lights.map(() => new Float32Array(n * 3));
        for (let k = 0; k < idx.length; k += 3) {
          for (let e = 0; e < 3; e++) {
            const i = idx[k + e],
              j = idx[k + ((e + 1) % 3)];
            if (nor[i * 3] * nor[j * 3] + nor[i * 3 + 1] * nor[j * 3 + 1] + nor[i * 3 + 2] * nor[j * 3 + 2] < 0.9) continue;
            for (const [p, q] of [
              [i, j],
              [j, i],
            ]) {
              found[p]++;
              lights.forEach((light, l) => {
                for (let c = 0; c < 3; c++) sums[l][p * 3 + c] += light[(first + q) * 3 + c];
              });
            }
          }
        }
        for (let i = 0; i < n; i++) {
          if (!found[i]) continue;
          lights.forEach((light, l) => {
            for (let c = 0; c < 3; c++) {
              const o = (first + i) * 3 + c;
              light[o] = light[o] * 0.4 + (sums[l][i * 3 + c] / found[i]) * 0.6;
            }
          });
        }
      }
    }
    first += n;
  }
}

// points inside a wall or a table see nothing. they get the light of the points beside them
function fill(count, ...lights) {
  const [X, Y, Z] = [AIR.x[2], AIR.y[2], AIR.z[2]],
    dark = Array.from({ length: count / 6 }, (_, i) => {
      const o = i * 18;
      return lights.reduce((s, l) => s + l.subarray(o, o + 18).reduce((a, b) => a + b, 0), 0) < 0.35;
    });
  for (let round = 0; round < 20 && dark.includes(true); round++) {
    const was = [...dark];
    for (let i = 0; i < was.length; i++) {
      if (!was[i]) continue;
      const x = i % X,
        z = ((i / X) | 0) % Z,
        y = (i / X / Z) | 0,
        near = [];
      if (x > 0) near.push(i - 1);
      if (x < X - 1) near.push(i + 1);
      if (z > 0) near.push(i - X);
      if (z < Z - 1) near.push(i + X);
      if (y > 0) near.push(i - X * Z);
      if (y < Y - 1) near.push(i + X * Z);
      const good = near.filter(k => !was[k]);
      if (!good.length) continue;
      for (const l of lights) for (let c = 0; c < 18; c++) l[i * 18 + c] = good.reduce((s, k) => s + l[k * 18 + c], 0) / good.length;
      dark[i] = false;
    }
  }
}

// five bytes for every point: red, green, blue and how bright all three are, then the light from the sky
function pack(count, lamps, sky) {
  const out = Buffer.alloc(count * 5),
    byte = v => Math.max(0, Math.min(255, v));
  for (let i = 0; i < count; i++) {
    const most = Math.max(lamps[i * 3], lamps[i * 3 + 1], lamps[i * 3 + 2]);
    if (most > 1e-6 && isFinite(most)) {
      const power = Math.max(-127, Math.ceil(Math.log2(most)));
      for (let c = 0; c < 3; c++) out[i * 4 + c] = byte(Math.floor(lamps[i * 3 + c] * (256 / 2 ** power)));
      out[i * 4 + 3] = power + 128;
    }
    out[count * 4 + i] = byte(Math.round(Math.sqrt(Math.max(0, sky[i * 3 + 1]) / 2) * 255));
  }
  return out;
}

// you walk around in these, so they get six times as many rays
const BIG = new Set(['house', 'yard', 'lamp', 'field']);

for (const name of names) {
  const start = Date.now(),
    world = bakeable(name);
  if (quick) world.bake = { gather: 110, bounces: 1 };
  else if (BIG.has(name)) world.bake = { gather: world.bake.gather * 6, bounces: world.bake.bounces + 1 };
  const shapes = [...world.batch.values()].reduce((s, b) => s + b.n, 0),
    count = world.air ? world.air.pos.length / 3 : (world.points ?? shapes),
    wanted = light => (world.air ? light.subarray(shapes * 3) : light);
  world.sky = () => [0, 0, 0];
  const lamps = wanted(run(world, name));
  world.lights = [];
  world.sky = world.sky2;
  const sky = wanted(run(world, name));
  if (world.air) fill(count, lamps, sky);
  else smooth(world, count, lamps, sky);
  const out = pack(count, lamps, sky);
  fs.writeFileSync(at('data', name + '.light'), out);
  console.log(name, count, 'points', Math.round(out.length / 1024), 'KB', Math.round((Date.now() - start) / 1000), 's');
}
