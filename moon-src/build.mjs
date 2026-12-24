// Puts the whole site together.
//
//   node build.mjs             ../           what goes online: index.html, the icons, and everything else as small files in moon/
//                              out/          index.html and one.html, the same site inside one file (for tests, or to open by double click)
//   node build.mjs --dev       the same, but the program stays readable, so that errors make sense
//   node build.mjs --preview   out/preview/  for a private preview: another mail address, no version marks, and the .bin files
//                              inside the program, because the server for previews does not hand them out
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { build, transform } from 'esbuild';
import { drawIcon } from './icon.mjs';

const ROOT = import.meta.dirname,
  at = (...p) => path.join(ROOT, ...p);
const DEV = process.argv.includes('--dev'),
  PREVIEW = process.argv.includes('--preview');
const HOME = 'https://panyuti-ai.github.io/';
const read = p => fs.readFileSync(at(p), 'utf8');
const hash = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 8);
const write = (dir, name, data) => {
  const p = path.join(dir, name);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data);
};

// file names on the web, in moon/. everything else keeps its own name
const NAMES = {
  'milky.webp': 'pictures/milky-way.webp',
  'earth-day.webp': 'pictures/earth-day.webp',
  'earth-night-clouds.webp': 'pictures/earth-night-clouds.webp',
  'earth-water.webp': 'pictures/earth-water.webp',
  'earth-day-big.webp': 'pictures/earth-day-big.webp',
  'earth-night-clouds-big.webp': 'pictures/earth-night-clouds-big.webp',
  'stars.bin': 'pictures/stars.bin',
};
const FONTS = { hand: 'shantell-sans', b6: 'b612', b6b: 'b612-bold', bm: 'b612-mono', kai: 'lxgw-wenkai-tc' };

// one file for the web: written next to the page or into moon/, and its address gets a mark that changes with its content.
// browsers keep files for ten minutes; with the mark, a new page never meets an old file
const file = (dir, name, data) => {
  write(dir, name, data);
  return PREVIEW ? name : `${name}?v=${hash(data)}`;
};

// pictures, star places and light. on the web: files in moon/. in one file: inside the program
const heavy = dir => ({
  name: 'heavy',
  setup(b) {
    b.onLoad({ filter: /\.(webp|bin|light)$/ }, a => {
      const base = path.basename(a.path),
        light = base.endsWith('.light'),
        raw = fs.readFileSync(a.path),
        data = light ? zlib.gzipSync(raw, { level: 9 }) : raw;
      if (dir && !(PREVIEW && !base.endsWith('.webp')))
        return {
          contents: `export default ${JSON.stringify({ url: file(dir, `moon/${light ? `light/${base.replace('.light', '.bin')}` : NAMES[base]}`, data), size: data.length })}`,
          loader: 'js',
        };
      if (base.includes('-big')) return { contents: `export default ${JSON.stringify({ url: base })}`, loader: 'js' };
      return { contents: data, loader: base.endsWith('.webp') ? 'dataurl' : 'binary' };
    });
  },
});

// the sums that run beside the page, as text: the page starts them by itself
const worker = {
  name: 'worker',
  setup(b) {
    b.onResolve({ filter: /^worker-text$/ }, () => ({ path: 'worker-text', namespace: 'worker' }));
    b.onLoad({ filter: /.*/, namespace: 'worker' }, async () => {
      const r = await build({
        entryPoints: [at('src/worker.js')],
        bundle: true,
        format: 'iife',
        minify: true,
        write: false,
        logLevel: 'warning',
      });
      return { contents: r.outputFiles[0].text, loader: 'text' };
    });
  },
};

const program = async dir => {
  const r = await build({
    entryPoints: [at('src/entry.js')],
    bundle: true,
    format: 'iife',
    target: 'es2022',
    minify: !DEV,
    write: false,
    logLevel: 'warning',
    define: { WEB: String(!!dir) },
    plugins: [heavy(dir), worker],
  });
  return r.outputFiles[0].text;
};

// the text version is made from the same list, here, so that it is on the page without any program
const text = async web => {
  const out = at('out', `panels-${web ? 'web' : 'one'}.mjs`);
  await build({
    entryPoints: [at('src/panels.js')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: out,
    define: { WEB: String(web) },
    logLevel: 'error',
  });
  return import(pathToFileURL(out) + '?' + Date.now());
};

const page = (mode, put) => {
  let s = read('src/page.html');
  for (const m of ['one', 'web'])
    s = s.replaceAll(new RegExp(`\\[${m}\\]([\\s\\S]*?)\\[/${m}\\]`, 'g'), (_, inner) => (mode.includes(m) ? inner : ''));
  return s.replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (put[k] === undefined) throw new Error(`nothing to put for ${k}`);
    return put[k];
  });
};
const CSS = (await transform(read('src/style.css'), { loader: 'css', minifyWhitespace: true })).code.trim();
const style = font =>
  Object.entries({ hand: 'HANDFONT', b6b: 'B6BFONT', b6: 'B6FONT', bm: 'BMFONT', kai: 'KAIFONT' }).reduce(
    (css, [k, word]) => css.replace(word, () => font(k)),
    CSS,
  );

// the list of fixes lives in moon/. it is read here, never written
const facts = JSON.parse(read('../moon/facts.json'));
const ICONS = await drawIcon(facts.fix.filter(x => x.when && !x.wait).length);
const words = p => ({
  NAME: p.NAME,
  ROLE: p.ROLE,
  DESC: facts.desc.replace(/"/g, '&quot;'),
  HERO: p.HERO.join('<br>'),
  LINE: p.LINE,
  INTRO: p.LOADING[0][1],
  PLAIN: p.plain(),
  SHARETEXT: `${p.HERO.join(' ')} ${facts.desc.replace(/^[^,]+, software engineer in Taiwan\. /, '')}`.replace(/"/g, '&quot;'),
});

async function web(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const js = await program(dir),
    moonjs = file(dir, 'moon/moon.js', js),
    p = await text(true);
  const fonts = Object.fromEntries(
    Object.entries(FONTS).map(([k, n]) => [k, file(dir, `moon/fonts/${n}.woff2`, fs.readFileSync(at('fonts', k + '.woff2')))]),
  );
  const [ICONSVG, ICONPNG, ICONICO] = ['icon.svg', 'icon-180.png', 'favicon.ico'].map(n => file(dir, n, ICONS[n]));
  const put = { ...words(p), HOME, MOONJS: moonjs, ICONSVG, ICONPNG, ICONICO, FONTHAND: fonts.hand, FONTB6: fonts.b6 };
  let html = page('web', { ...put, CSS: style(k => fonts[k]) }),
    list = JSON.stringify(facts, null, 2) + '\n';
  if (PREVIEW) {
    const search = /\[one\](<meta name="claude:search"[^\n]*)/.exec(read('src/page.html'))[1],
      other = s => s.replaceAll(facts.mail, 'not-in-this-preview@example.com');
    html = other(html.replace('<meta charset', search + '\n<meta charset'));
    list = other(list);
    write(dir, 'moon/moon.js', other(js));
  }
  write(dir, 'index.html', html);
  if (PREVIEW) write(dir, 'moon/facts.json', list);
  else write(dir, 'moon/index.html', read('src/moved.html'));
  for (const n of ['licenses.txt', 'share.jpg']) write(dir, 'moon/' + n, fs.readFileSync(at('src', n)));
}

async function one(dir) {
  const js = (await program(null)).replace(/<\/script/g, '<\\/script'),
    p = await text(false),
    base64 = f => fs.readFileSync(at(f)).toString('base64');
  const put = {
    ...words(p),
    JS: js,
    CSS: style(k => `data:font/woff2;base64,${base64(`fonts/${k}.woff2`)}`),
    ICON: encodeURIComponent(ICONS['icon.svg'].trim())
      .replace(/%20/g, ' ')
      .replace(/%3D/g, '=')
      .replace(/%22/g, "'")
      .replace(/%3A/g, ':')
      .replace(/%2F/g, '/'),
  };
  const big = ['earth-day-big', 'earth-night-clouds-big'];
  write(dir, 'index.html', page('one', { ...put, BIG: '' }));
  write(
    dir,
    'one.html',
    page('one', { ...put, BIG: big.map(n => `<script type="text/plain" id="${n}">${base64(`data/${n}.webp`)}</script>`).join('\n') }),
  );
  for (const n of big) fs.copyFileSync(at('data', n + '.webp'), path.join(dir, n + '.webp'));
}

if (PREVIEW) await web(at('out/preview'));
else {
  await web(at('..'));
  await one(at('out'));
}

const size = (dir, n) => {
  const b = fs.readFileSync(path.join(dir, n));
  return `${n.padEnd(38)} ${String(b.length).padStart(8)}  ${/\.(html|js|json|svg|txt)$/.test(n) ? `on the way ${String(zlib.gzipSync(b).length).padStart(7)}` : ''}`;
};
const dir = at(PREVIEW ? 'out/preview' : '..'),
  all = ['index.html', ...Object.keys(ICONS), ...fs.readdirSync(path.join(dir, 'moon'), { recursive: true }).map(n => path.join('moon', n))]
    .filter(n => fs.statSync(path.join(dir, n)).isFile())
    .sort();
console.log(all.map(n => size(dir, n)).join('\n'));
