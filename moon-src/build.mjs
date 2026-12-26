// Puts the whole site together.
//
//   node build.mjs             ../           what goes online: index.html, the icons, and everything else as small files in moon/.
//                                            it also fills in the end of every write-up and the list of all pages, sitemap.xml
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
  'mocha.pet': 'pets/mocha.bin',
  'dog.pet': 'pets/puppy.bin',
  'suit.pet': 'suit/suit.bin',
  'things.pet': 'things/things.bin',
  'things.webp': 'things/things.webp',
  'things-high.webp': 'things/things-high.webp',
  'leaves.webp': 'things/leaves.webp',
  'mac.pet': 'laptop/laptop.bin',
  'mac-top.webp': 'laptop/keys.webp',
  'wall.webp': 'laptop/jade-mountain.webp',
  'signs.webp': 'laptop/signs.webp',
  'mocha-face.webp': 'pets/mocha.webp',
  'dog-face.webp': 'pets/puppy.webp',
  'photo-home.webp': 'pictures/photo-home.webp',
  'photo-both.webp': 'pictures/photo-both.webp',
  'photo-mocha.webp': 'pictures/photo-mocha.webp',
  'photo-puppy.webp': 'pictures/photo-puppy.webp',
  'photo-chair.webp': 'pictures/photo-chair.webp',
  'photo-house.webp': 'pictures/photo-house.webp',
  'photo-dark.webp': 'pictures/photo-dark.webp',
  'photo-game.webp': 'pictures/photo-game.webp',
};
const FONTS = { hand: 'shantell-sans', b6: 'b612', b6b: 'b612-bold', bm: 'b612-mono', kai: 'lxgw-wenkai-tc', inter: 'inter', jet: 'jetbrains-mono' };

// one file for the web: written next to the page or into moon/, and its address gets a mark that changes with its content.
// browsers keep files for ten minutes; with the mark, a new page never meets an old file
const file = (dir, name, data) => {
  write(dir, name, data);
  return PREVIEW ? name : `${name}?v=${hash(data)}`;
};

// pictures, star places, light and animals. on the web: files in moon/. in one file: inside the program
const heavy = dir => ({
  name: 'heavy',
  setup(b) {
    b.onLoad({ filter: /\.(webp|bin|light|pet)$/ }, a => {
      const base = path.basename(a.path),
        light = base.endsWith('.light'),
        raw = fs.readFileSync(a.path),
        data = light || base.endsWith('.pet') ? zlib.gzipSync(raw, { level: 9 }) : raw;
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
// the loading screen shows the view from the window (window.mjs): the horizon is the edge of the ground picture
const VIEW = JSON.parse(read('data/window.json')),
  part = v => `${+(v * 100).toFixed(2)}%`,
  edge = VIEW.line.map((y, i) => `${part(i / (VIEW.line.length - 1))} ${part((VIEW.low - y) / (VIEW.low + VIEW.up))}`);
const style = (font, picture) =>
  Object.entries({
    HANDFONT: () => font('hand'),
    B6BFONT: () => font('b6b'),
    B6FONT: () => font('b6'),
    BMFONT: () => font('bm'),
    KAIFONT: () => font('kai'),
    INTERFONT: () => font('inter'),
    JETFONT: () => font('jet'),
    SKYPIC: () => picture('sky'),
    GROUNDPIC: () => picture('ground'),
    EARTHPIC: () => picture('earth'),
    EARTHX: () => VIEW.at[0],
    EARTHY: () => VIEW.at[1],
    HORIZON: () => [...edge, '100% 100%', '0 100%'].join(),
  }).reduce((css, [word, what]) => {
    if (!css.includes(word)) throw new Error(`style.css has no place for ${word}`);
    return css.replaceAll(word, what);
  }, CSS);
// the program of the loading screen, a small one of its own inside the page
const FIRST = (
  await build({ entryPoints: [at('src/first.js')], bundle: true, format: 'iife', target: 'es2022', minify: !DEV, write: false, logLevel: 'warning' })
).outputFiles[0].text.trim();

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
  FIRST,
  PLAIN: p.plain(),
  SHARETEXT: `${p.HERO.join(' ')} ${facts.desc.replace(/^[^,]+, software engineer in Taiwan\. /, '')}`.replace(/"/g, '&quot;'),
});

// who this is, in the way search engines read it. nothing in it that the page does not say itself
const who = p =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', name: p.NAME, url: HOME },
      {
        '@type': 'Person',
        name: p.NAME,
        jobTitle: 'Software engineer',
        homeLocation: { '@type': 'Country', name: 'Taiwan' },
        knowsAbout: ['Go', 'Kubernetes', 'Networking'],
        url: HOME,
        sameAs: ['https://github.com/panyuti-ai'],
      },
    ],
  });

// a write-up ends with the way to the two lamps beside it. before the first one is the house, and behind the last one the ground that
// nobody has drawn yet. title and pictures come from those pages, so when you walk over, the picture is already there
function walk(dir, lamps) {
  const pages = lamps
    .filter(f => f.more && !f.wait)
    .map(f => {
      const html = fs.readFileSync(path.join(dir, f.more), 'utf8'),
        [, at, pictures] = /<div class="scene" style="(.*?)">(.*?)<button/s.exec(html);
      return { html, to: f.more, at, about: `${f.name} ${f.pr}`, title: /<h1>(.*?)<\/h1>/s.exec(html)[1].replace(/<.*?>/g, ''), pictures };
    });
  const image = (name, w, h) => `src="${name}" alt="" width="${w}" height="${h}"`,
    door = end => `<picture${end && ' class="glow"'}>
            <source media="(max-width: 640px)" srcset="write-ups/door-tall${end}.webp" width="960" height="1480">
            <img ${image(`write-ups/door${end}.webp`, 2400, 1000)}>
          </picture>`,
    house = {
      to: './',
      about: 'The path starts here',
      title: 'Back to the house',
      kind: ' house',
      pictures: `<img ${image('moon/share.jpg', 1200, 630)}>`,
    },
    ground = {
      to: './#open-source',
      about: 'The path ends here, for now',
      title: 'All the fixes in one list',
      kind: ' door',
      at: '--x: 21%; --y: 78.3%; --tall-x: 39.6%; --tall-y: 79.9%',
      pictures: door('') + '\n          ' + door('-open'),
    };
  const card = ({ to, at, about, title, kind = '', pictures }, which, key) => `
    <a href="${to}" aria-keyshortcuts="Arrow${key}">
      <span class="near${kind}"${at ? ` style="${at}"` : ''}>
          ${pictures.trim().replaceAll('<img ', '<img loading="lazy" ').replace(' fetchpriority="high"', '')}
      </span>
      <small>${kind ? about : `${which} lamp, ${about}`}</small>
      <b>${title}</b>
    </a>`;
  // whoever points at one of them will probably go there: the browser may fetch that page already
  const EARLY = `
    <script type="speculationrules">{ "prefetch": [{ "where": { "selector_matches": ".walk a" }, "eagerness": "moderate" }] }</script>`;
  pages.forEach(({ html, to }, i) => {
    const beside = card(pages[i - 1] || house, 'Previous', 'Left') + card(pages[i + 1] || ground, 'Next', 'Right'),
      place = /(<nav class="walk".*?>).*?(\n *<\/nav>)/s;
    if (!place.test(html)) throw new Error(`${to} has no place for the lamps beside it: <nav class="walk">`);
    fs.writeFileSync(
      path.join(dir, to),
      html.replace(place, (_, a, b) => a + beside + EARLY + b),
    );
  });
  // every page there is, for search engines. ../robots.txt tells them about this list
  const list = ['', ...pages.map(x => x.to)].map(to => `  <url><loc>${HOME}${to}</loc></url>\n`).join('');
  write(
    dir,
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list}</urlset>\n`,
  );
}

async function web(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const js = await program(dir),
    moonjs = file(dir, 'moon/moon.js', js),
    p = await text(true);
  const fonts = Object.fromEntries(
    Object.entries(FONTS).map(([k, n]) => [k, file(dir, `moon/fonts/${n}.woff2`, fs.readFileSync(at('fonts', k + '.woff2')))]),
  );
  const [ICONSVG, ICONPNG, ICONICO] = ['icon.svg', 'icon-180.png', 'favicon.ico'].map(n => file(dir, n, ICONS[n]));
  const put = { ...words(p), HOME, WHO: who(p), MOONJS: moonjs, ICONSVG, ICONPNG, ICONICO, FONTHAND: fonts.hand, FONTB6: fonts.b6 };
  const picture = k => file(dir, `moon/pictures/window-${k}.webp`, fs.readFileSync(at('data', `window-${k}.webp`)));
  let html = page('web', { ...put, CSS: style(k => fonts[k], picture) }),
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
  if (!PREVIEW) walk(dir, p.LAMPS);
}

async function one(dir) {
  const js = (await program(null)).replace(/<\/script/g, '<\\/script'),
    p = await text(false),
    base64 = f => fs.readFileSync(at(f)).toString('base64');
  const put = {
    ...words(p),
    JS: js,
    CSS: style(
      k => `data:font/woff2;base64,${base64(`fonts/${k}.woff2`)}`,
      k => `data:image/webp;base64,${base64(`data/window-${k}.webp`)}`,
    ),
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
