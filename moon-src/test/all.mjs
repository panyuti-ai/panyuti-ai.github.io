// Runs the tests, four at a time, and shows what is wrong. Each test opens the real page in Chromium and plays with it.
//
//   npm test                      everything, about a quarter of an hour
//   npm test -- words "lap 2"     only these
//
// The tests need Playwright and its browser: npm install --no-save playwright && npx playwright install chromium
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const HERE = import.meta.dirname;
const LOGS = path.join(HERE, '../out/log');
const AT_ONCE = Number(process.env.J) || 4;
const LONGEST = 175_000;

const ALL = [
  // the page, the text version, a bad connection, browsers and graphics cards that make trouble
  ...['words', 'thinks', 'coarse', 'film', 'left'].map(c => `start2 ${c}`),
  ...['first', 'plain', 'no3d', 'trouble', 'strict', 'windows', 'limits', 'onefile', 'pace', 'icon'],
  ...['number', 'same', 'text', 'size', 'calm', 'without', 'hidden', 'plain'].map(c => `loading ${c}`),
  ...['windows', 'refuse', 'retry', 'ground', 'fur', 'loading', 'back', 'all', 'later', 'hidden', 'reading', 'plain', 'nostore', 'one', 'blocked', 'real'].map(c => `again ${c}`),
  ...['old', 'mistake', 'part', 'film', 'need', 'blind', 'nowhere', 'silent', 'memory0', 'memory1', 'animals', 'files0', 'files1', 'translated', 'history', 'zoom', 'screen', 'slow', 'contrast', 'clock', 'blink', 'tabs'].map(c => `odd ${c}`),
  ...['write-ups 0', 'write-ups 1', 'write-ups 2', 'write-ups walk'],
  ...['noscript', 'noprogram', 'nofacts', 'newfix', 'newfix2', 'lateFacts', 'nolight'].map(c => `net ${c}`),
  ...['flaky', 'address', 'early', 'slow', 'nothreed', 'old'].map(c => `net ${c}`),
  // keys, mouse, fingers
  ...['words', 'keys', 'ime', 'nav1', 'nav2', 'label', 'sel', 'touch a', 'touch b'],
  ...['list-go 0 1200 610 0 2', 'list-go 0 1200 610 1 2', 'list-go 1 1200 610 0 2', 'list-go 1 1200 610 1 2'],
  ...['hold', 'walk', 'real', 'use', 'gone', 'things 0', 'things 1', 'things 2', 'things 3', 'flight', 'refused', 'safari', 'button', 'rover', 'off', 'jobs golf', 'jobs helm', 'jobs star', 'jobs egg'].map(c => `mouse ${c}`),
  // is there room for everything, in every size of window?
  ...['widths 0', 'widths 1', 'widths 2', 'widths 3', ...Array.from({ length: 9 }, (_, i) => `lap ${i}`), 'over 0', 'over 1', 'ph1', 'ph2'],
  ...['film-gap 1100 640', 'film-gap 390 780 touch'],
  // the things to do
  ...['smoke-in', 'smoke-out', 'play1', 'play2', 'play3', 'play4', 'helm a', 'helm b', 'helm c', 'helm d'],
  ...['drive', 'out1', 'lock', 'marks', 'tele', 'cap', 'quiet', 'sits', 'sits phone', 'bed', 'near', 'near calm', 'blend', 'black', 'calm', 'snd', 'many'],
  // the laptop on the desk: a desktop with programs about the person who lives here
  ...['laptop wide', 'laptop touch'],
  // you: your shadow outside, and yourself in the golden visor of the helmet
  ...['shadow', 'steps', 'jump', 'rover', 'golf', 'sit', 'film', 'visor', 'gone'].map(c => `you ${c}`),
  // Mocha and the puppy
  ...['keys', 'doors', 'call', 'stroke', 'ride', 'walk', 'views', 'sleep', 'calm', 'gone'].map(c => `pets ${c}`),
  // somebody who stays for a long time, and somebody who presses everything in any order
  ...['long 0', 'long 1', 'long 2', 'long 3'],
  ...['monkey 11 90', 'monkey 12 90', 'monkey 13 90 touch'],
];

const wanted = process.argv.slice(2);
const queue = wanted.length ? wanted : ALL;
fs.mkdirSync(LOGS, { recursive: true });

function run(name) {
  const [file, ...args] = name.split(' ');
  const script = ['.js', '.mjs'].map(end => path.join(HERE, file + end)).find(f => fs.existsSync(f));
  if (!script) return Promise.resolve({ name, seconds: 0, wrong: ['there is no such test'] });
  const start = Date.now();
  return new Promise(done => {
    let said = '';
    const child = spawn(process.execPath, [script, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    const clock = setTimeout(() => child.kill(), LONGEST);
    for (const s of [child.stdout, child.stderr]) s.on('data', d => (said += d));
    child.on('close', code => {
      clearTimeout(clock);
      fs.writeFileSync(path.join(LOGS, name.replaceAll(' ', '-') + '.txt'), said);
      const wrong = said.split('\n').filter(l => /WRONG|FAILED|PAGE ERROR|WEBGL/.test(l));
      if (code !== 0) wrong.push(`ended with ${code ?? 'no answer in time'}`);
      done({ name, seconds: Math.round((Date.now() - start) / 1000), wrong });
    });
  });
}

let bad = 0;
const next = async () => {
  for (let name; (name = queue.shift()); ) {
    const r = await run(name);
    console.log(`${r.wrong.length ? 'WRONG' : 'ok   '} ${r.name.padEnd(24)} ${r.seconds} s`);
    for (const line of r.wrong.slice(0, 12)) console.log('      ' + line.slice(0, 260));
    if (r.wrong.length) bad++;
  }
};
await Promise.all(Array.from({ length: AT_ONCE }, next));
console.log(bad ? `${bad} went wrong, see out/log/` : 'everything is fine');
process.exit(bad ? 1 : 0);
