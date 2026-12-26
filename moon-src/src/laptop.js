// The laptop on the desk. You come close to its screen, and the screen is a real desktop: signs to click, windows to move.
// It tells about the person who lives here. The fixes for other people are not in here: they are the lamps outside.
import * as THREE from 'three';
import { NAME, ROLE, ABOUT, WORK, SCHOOL, CERT, MAIL, ME, FREE, TALK, PHOTOS } from './data.js';
import { esc, el, $, $$ } from './ui.js';
import { taipei } from './indoors.js';
import { Lander } from './lander.js';
import home from '../data/photo-home.webp';
import both from '../data/photo-both.webp';
import mocha from '../data/photo-mocha.webp';
import puppy from '../data/photo-puppy.webp';
import chair from '../data/photo-chair.webp';
import house from '../data/photo-house.webp';
const PIC = Object.fromEntries(Object.entries({ home, both, mocha, puppy, chair, house }).map(([k, v]) => [k, v.url || v])),
  W = 1280,
  H = 800,
  // the screen, as it stands on the desk (house.js)
  SCREEN = new THREE.Matrix4()
    .compose(new THREE.Vector3(-0.1, 0.862, -0.66), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.05, 0)), new THREE.Vector3(1.14, 1.14, 1.14))
    .multiply(new THREE.Matrix4().makeTranslation(0, 0.012, -0.115))
    .multiply(new THREE.Matrix4().makeRotationX(-0.24))
    .multiply(new THREE.Matrix4().makeTranslation(0, 0.114, 0.002)),
  WIDE = 0.318,
  HIGH = 0.198,
  spot = (x, y, z = 0) => new THREE.Vector3(x * WIDE, y * HIGH, z).applyMatrix4(SCREEN);
// ---- signs: a round square and a drawing in 48 steps
const sign = (a, b, d) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96" aria-hidden="true"><defs><linearGradient id="g${a.slice(1)}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="48" height="48" rx="11" fill="url(#g${a.slice(1)})"/><path d="M11 .7h26A10.300 10.300 0 0 1 47.300 11" fill="none" stroke="#fff" stroke-opacity=".28"/><g fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`,
  ART = {
    me: sign('#ffb84d', '#d9712a', '<circle cx="24" cy="21" r="11.500" fill="#fff" stroke="none"/><rect x="15.500" y="15.500" width="17" height="11.500" rx="5.700" fill="#23344d" stroke="none"/><path d="M19 19.500q2-2 5-1.800" stroke="#ffd9a0" stroke-width="2"/><path d="M11.500 40c1.500-7 6-8.500 12.500-8.500S35 33 36.500 40"/>'),
    school: sign('#5aa2dc', '#275c93', '<path d="M24 12 6.500 20 24 28l17.500-8z" fill="#fff"/><path d="M13.500 24v8.500c5.500 5 15.500 5 21 0V24M41 20.500V31"/>'),
    skills: sign('#5cc3a4', '#1f7a68', '<path d="m17 15-9 9 9 9M31 15l9 9-9 9M27 11l-6 26"/>'),
    certs: sign('#f2c75c', '#c48a1e', '<circle cx="24" cy="19" r="10" fill="#fff" fill-opacity=".25"/><path d="m19.500 19 3.200 3.200 6-6.200M17.500 27.500 15 39l9-4.500 9 4.500-2.500-11.500"/>'),
    free: sign('#ee7f6d', '#b23c46', '<path d="M14.500 18h19c6 0 8 14 5.500 16.500-3 3-6.500-4.500-9-4.500H18c-2.500 0-6 7.500-9 4.500C6.500 32 8.500 18 14.500 18z" fill="#fff" fill-opacity=".22"/><path d="M17 21.500v6M14 24.500h6M31 22.500v.1M34 26.500v.1"/>'),
    talk: sign('#8d8be8', '#4a45a8', '<path d="M9 12h22a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H19l-7 6v-6H9a3 3 0 0 1-3-3V15a3 3 0 0 1 3-3z" fill="#fff" fill-opacity=".22"/><path d="M39 20a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3v5l-6-5h-9"/>'),
    photos: sign('#6fc4e8', '#2b6fb0', '<rect x="8" y="11" width="32" height="26" rx="4"/><path d="m9 33 9-10 7 7 5-5 9 8"/><circle cx="30.500" cy="18.500" r="2.600" fill="#fff"/>'),
    lander: sign('#3b4a78', '#141b3a', '<path d="M18 26v-6a6 6 0 0 1 12 0v6zM18 26l-5 8M30 26l5 8M10 35h6M32 35h6" fill="#fff" fill-opacity=".2"/><path d="M24 30v6" stroke="#ffc95e" stroke-width="4"/><path d="M8 11v.1M39 9v.1M41 21v.1"/>'),
    shell: sign('#46536b', '#161d2a', '<path d="m12 16 8 8-8 8M24 33h12"/>'),
    mail: sign('#7ad08a', '#2d8a52', '<rect x="8" y="13" width="32" height="23" rx="4" fill="#fff" fill-opacity=".2"/><path d="m9.500 16.500 14.500 11 14.500-11"/>'),
  },
  MOODS = {
    film: '<path d="M8 20h32v17a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3zM8 20l31-9 1.500 5.500L16 23M16 17.700l4 4.800M25 15l4 4.500"/>',
    pad: '<path d="M15 17h18c7 0 9 15 6 18s-7-5-10-5H19c-3 0-7 8-10 5s-1-18 6-18zM17 21v6M14 24h6M31 22v.1M34.500 26v.1"/>',
    two: '<circle cx="17" cy="17" r="6"/><circle cx="33" cy="20" r="5"/><path d="M6 39c1-9 5-12 11-12s10 3 11 12M31 30c6 0 10 2 11 9"/>',
    alone: '<path d="M37 28A15 15 0 1 1 21 10a12 12 0 0 0 16 18zM35 9v6M32 12h6"/>',
  };
const link = (h, t, c = 'act') => `<a class="${c}" href="${h}" target="_blank" rel="noopener">${t}</a>`,
  go = (k, t, c = '') => `<button class="act ${c}" type="button" data-go="${k}">${t}</button>`;
// ---- the programs: name, how wide, what is in it
const APPS = {
  me: [
    'About me',
    34,
    () =>
      `<div class="hi">${ART.me}<div><h3>${NAME}</h3><p>${ROLE}</p></div></div>${ABOUT.map(p => `<p>${p}</p>`).join('')}<dl><dt>Studied</dt><dd>${SCHOOL.field}, ${SCHOOL.name}</dd><dt>Works with</dt><dd>${WORK[0]}</dd><dt>Likes</dt><dd>Films, games, friends, and quiet</dd></dl><p>${go('school', 'My studies')}${go('free', 'My free time', 'b')}</p>`,
  ],
  school: [
    'Studies',
    36,
    () =>
      `<div class="campus" aria-hidden="true"><svg viewBox="0 0 360 120" preserveAspectRatio="xMidYMax slice"><rect width="360" height="120" fill="#ffcf8a"/><circle cx="286" cy="40" r="20" fill="#fff1d0"/><path d="M0 88 60 52l46 26 52-40 60 44 44-24 98 40v32H0z" fill="#e59a63"/><path d="M0 100q90-18 180-6t180-4v30H0z" fill="#3b7a6c"/><path d="M128 60h104v44H128z" fill="#fff6e6"/><path d="M120 60 180 34l60 26z" fill="#b5483a"/><path d="M140 66h8v34h-8zM156 66h8v34h-8zM196 66h8v34h-8zM212 66h8v34h-8z" fill="#e3cfae"/><path d="M171 76h18v28h-18z" fill="#275c93"/><g fill="#23594d"><circle cx="100" cy="88" r="13"/><circle cx="84" cy="94" r="10"/><circle cx="262" cy="88" r="13"/><circle cx="279" cy="95" r="10"/></g><path d="M100 96v12M262 96v12" stroke="#4d2f1e" stroke-width="3"/></svg></div><h3>${SCHOOL.name}</h3><p>${SCHOOL.place}</p><dl><dt>Degree</dt><dd>${SCHOOL.degree}</dd><dt>Department</dt><dd>${SCHOOL.field}</dd><dt>Finished</dt><dd>${SCHOOL.end}</dd></dl><p>I did not stop there. ${CERT.length === 3 ? 'Three' : CERT.length} more courses came after it.</p><p>${go('certs', 'Show me')}</p>`,
  ],
  skills: [
    'What I work with',
    36,
    () =>
      [
        ['Languages', WORK[0]],
        ['Field', WORK[1]],
        ['Agents', WORK[2]],
        ['Also', WORK[3]],
      ]
        .map(([k, v]) => `<h4>${k}</h4><ul class="chips">${v.replace(/\((.*?)\)/, (_, q) => `(${q.replaceAll(', ', '; ')})`).split(/, | and /).map(x => `<li>${esc(x.replaceAll('; ', ', '))}</li>`).join('')}</ul>`)
        .join(''),
  ],
  certs: [
    'Finished courses',
    36,
    () =>
      `<p>Because the machines that AI runs on are a field I wanted to walk into.</p><ul class="cards">${CERT.map(([u, t]) => `<li><a href="${u}" target="_blank" rel="noopener"><i class="tick"></i><span><b>${t}</b><small>Google Cloud on Coursera, December 2026. Check the certificate</small></span></a></li>`).join('')}</ul>`,
  ],
  free: [
    'Free time',
    40,
    () =>
      `<ul class="moods">${FREE.map(([k, t, s, to, b]) => `<li class="is-${k}"><svg viewBox="0 0 48 48" aria-hidden="true">${MOODS[k]}</svg><h3>${t}</h3><p>${s}</p><button type="button" data-go="${to}">${b}</button></li>`).join('')}</ul>`,
  ],
  talk: ['Languages I speak', 32, () => `<div class="talk">${TALK.map(([h, l, s]) => `<div><b>${h}</b><h3>${l}</h3><p>${s}</p></div>`).join('')}</div>`],
  photos: [
    'Photos',
    44,
    () =>
      `<figure class="big"><img alt="" width="960" height="600"><figcaption><b></b><span></span></figcaption></figure><div class="strip">${PHOTOS.map(([k, t], i) => `<button type="button" data-photo="${i}" aria-label="${esc(t)}"><img src="${PIC[k]}" alt="" loading="lazy" width="960" height="600"></button>`).join('')}</div>`,
    'photos',
  ],
  lander: ['Moon Lander', 42, () => '<div class="game"></div>', 'game'],
  shell: ['Terminal', 38, () => '<div class="term"></div>', 'shell'],
  mail: [
    'Say hi',
    30,
    () =>
      `<p>Found a question I would like? Tell me.</p><dl><dt>Email</dt><dd><a href="mailto:${MAIL}">${MAIL}</a></dd><dt>GitHub</dt><dd><a href="${ME}" target="_blank" rel="noopener">panyuti-ai</a></dd></dl><p>${go('rocket', 'Send it by rocket')}${go('copy', 'Copy the address', 'b')}</p>`,
  ],
};
// ---- the picture on the desktop: mountains of home in the evening, and the Moon above them
function wall(g, w, h) {
  const s = g.createLinearGradient(0, 0, 0, h);
  for (const [k, c] of [
    [0, '#0b1a38'],
    [0.34, '#1d3f73'],
    [0.6, '#4d7fae'],
    [0.76, '#e0a98a'],
    [1, '#f3cf9f'],
  ])
    s.addColorStop(k, c);
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const y = rnd() ** 1.6 * h * 0.5;
    g.fillStyle = `rgba(255,255,255,${(0.75 - y / h) * (0.25 + rnd() * 0.75)})`;
    g.beginPath();
    g.arc(rnd() * w, y, 0.5 + rnd() * 1.3, 0, 7);
    g.fill();
  }
  const mx = w * 0.735,
    my = h * 0.27,
    R = h * 0.105,
    halo = g.createRadialGradient(mx, my, R * 0.9, mx, my, R * 3);
  halo.addColorStop(0, 'rgba(255,240,205,.3)');
  halo.addColorStop(1, 'rgba(255,240,205,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, w, h);
  g.save();
  g.beginPath();
  g.arc(mx, my, R, 0, 7);
  g.fillStyle = '#fff3d8';
  g.fill();
  g.clip();
  g.fillStyle = 'rgba(178,160,140,.42)';
  for (const [x, y, q] of [
    [-0.35, -0.3, 0.34],
    [0.12, -0.42, 0.24],
    [-0.42, 0.18, 0.27],
    [0.34, -0.12, 0.2],
    [0.05, 0.12, 0.16],
    [0.42, 0.42, 0.12],
  ]) {
    g.beginPath();
    g.ellipse(mx + x * R, my + y * R, q * R * 1.15, q * R, 0.4, 0, 7);
    g.fill();
  }
  g.restore();
  // a warm spot, up there: somebody left the light on
  g.fillStyle = '#ff9d2e';
  g.beginPath();
  g.arc(mx + R * 0.22, my - R * 0.72, h * 0.0032, 0, 7);
  g.fill();
  const ridge = (y, high, seed, top, low) => {
    const f = x => {
      let v = 0;
      for (let o = 0; o < 6; o++) v += Math.abs(Math.sin(x * 2 ** o * 1.7 + seed * (o + 1.3))) / 2 ** o;
      return y - (v / 2 - 0.36) * high;
    };
    const c = g.createLinearGradient(0, (y - high * 0.7) * h, 0, (y + 0.16) * h);
    c.addColorStop(0, top);
    c.addColorStop(1, low);
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 2) g.lineTo(x, f((x / w) * 2.4) * h);
    g.lineTo(w, h);
    g.fill();
  };
  ridge(0.66, 0.2, 2.1, '#5f86a9', '#d9b39a');
  ridge(0.74, 0.21, 5.4, '#3f6890', '#a9a3a3');
  ridge(0.83, 0.2, 8.8, '#284d74', '#6f8ba0');
  ridge(0.93, 0.18, 1.2, '#17324f', '#2b5070');
  ridge(1.03, 0.16, 3.9, '#0c1d30', '#0f2438');
}
export class Laptop {
  constructor(app) {
    this.a = app;
    const c = (this.wall = document.createElement('canvas'));
    c.width = W;
    c.height = H;
    wall(c.getContext('2d'), W, H);
    this.signs = [];
    this.open_ = new Map();
    this.z = 1;
    // the signs for the small screen on the desk
    Object.values(ART).forEach((s, i) => {
      const p = new Image();
      p.onload = () => {
        this.signs[i] = p;
        clearTimeout(this.later);
        this.later = setTimeout(() => app.inside.screen(), 60);
      };
      p.src = 'data:image/svg+xml,' + encodeURIComponent(s);
    });
  }
  // ---- how the screen looks while nobody sits in front of it
  draw(g, lines) {
    g.drawImage(this.wall, 0, 0, W, H);
    g.textAlign = 'center';
    g.textBaseline = 'top';
    Object.values(APPS).forEach(([t], i) => {
      const x = 74 + Math.floor(i / 5) * 122,
        y = 30 + (i % 5) * 136;
      if (this.signs[i]) g.drawImage(this.signs[i], x - 35, y, 70, 70);
      g.font = '18px B6, sans-serif';
      g.shadowColor = 'rgba(4,12,28,.9)';
      g.shadowBlur = 6;
      g.fillStyle = '#fff';
      g.fillText(t.length > 12 ? t.slice(0, 11) + '…' : t, x, y + 78);
      g.shadowBlur = 0;
    });
    g.fillStyle = 'rgba(9,18,36,.72)';
    g.fillRect(0, H - 56, W, 56);
    g.fillStyle = '#fff';
    g.font = '21px B6, sans-serif';
    g.textAlign = 'right';
    g.fillText(taipei(), W - 24, H - 39);
    g.textAlign = 'left';
    if (!lines) return;
    // the terminal, when somebody has used one
    g.fillStyle = '#0b1220';
    g.fillRect(372, 120, 830, 520);
    g.fillStyle = '#2a3750';
    g.fillRect(372, 120, 830, 44);
    lines.slice(-10).forEach(([k, t], i) => {
      g.fillStyle = { c: '#6fc3ff', w: '#f4f7fb', k: '#ffcf7a' }[k] || '#d5deea';
      g.font = `${k === 'w' ? 'bold ' : ''}32px BM, monospace`;
      g.fillText(t.slice(0, 40), 398, 184 + i * 44);
    });
  }
  // ---- where to stand: straight in front of the screen
  view() {
    const { W: w, H: h } = this.a,
      full = this.small,
      part = full ? Math.max(1.02, (w / h / (WIDE / HIGH)) * 1.02) : Math.min(0.9, (w * 0.94) / h / (WIDE / HIGH)),
      fov = 40,
      far = (HIGH * 1.14) / part / (2 * Math.tan((fov * Math.PI) / 360));
    const p = spot(0, 0, far / 1.14),
      q = spot(0, 0),
      d = q.clone().sub(p);
    return { p: p.toArray(), dir: [Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))], fov };
  }
  // no room for a frame around it: then it is the whole picture
  get small() {
    return this.a.W < 760 || this.a.H < 480;
  }
  get on() {
    return !!this.box?.open;
  }
  make() {
    const b = (this.box = el(`<dialog id="mac" tabindex="-1" aria-label="The laptop of ${NAME}">
<div class="os"><ul class="signs">${Object.entries(APPS)
      .map(([k, [t]]) => `<li><button type="button" data-go="${k}">${ART[k]}<span>${t}</span></button></li>`)
      .join('')}</ul><div class="wins"></div>
<footer><button class="off" type="button" data-go="off"><i aria-hidden="true"></i>Close the laptop</button><div class="tabs" role="group" aria-label="Open windows"></div><button class="time" type="button" data-go="time"></button></footer>
<p class="vh" aria-live="polite"></p></div></dialog>`));
    this.wall.toBlob(q => q && b.style.setProperty('--wall', `url(${URL.createObjectURL(q)})`), 'image/webp', 0.9);
    this.a.w.append(b);
    b.addEventListener('click', e => {
      const s = e.target.closest('[data-go]');
      if (s) this.go(s.dataset.go, s);
      const f = e.target.closest('[data-photo]');
      if (f) this.photo(+f.dataset.photo);
    });
    // the keys belong to the laptop now, and not to your feet
    b.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        const top = this.top;
        top ? this.shut(top) : this.close();
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey) this.game?.key(e, true);
      e.stopPropagation();
    });
    b.addEventListener('keyup', e => {
      this.game?.key(e, false);
      if (e.code === 'Space') e.stopPropagation();
    });
    b.addEventListener('pointerdown', e => {
      if (!e.target.closest('button,a,input')) b.focus({ preventScroll: true });
    });
  }
  open(first) {
    if (!this.box) this.make();
    const a = this.a;
    a.w.classList.add('mac');
    for (const e of $$('#tags,#top,#bar,#pets')) e.inert = true;
    this.lay();
    this.box.show();
    this.tick();
    this.clock = setInterval(() => this.tick(), 1000);
    if (first || !this.open_.size) this.go(first || 'me');
    else this.box.focus({ preventScroll: true });
  }
  // stay: something else opens now, so you do not walk back
  close(stay) {
    if (!this.on) return;
    clearInterval(this.clock);
    this.game?.stop();
    this.box.close();
    this.a.w.classList.remove('mac');
    for (const e of $$('#tags,#top,#bar,#pets')) e.inert = false;
    if (!stay) this.a.leave();
  }
  tick() {
    const t = $('.time', this.box),
      s = `${taipei()}<small>Taipei</small>`;
    if (t.innerHTML !== s) {
      t.innerHTML = s;
      this.a.inside.screen();
    }
  }
  // the desktop lies exactly on the glass, wherever that is in the picture
  lay() {
    if (!this.box) return;
    const { W: w, H: h, sc, P } = this.a,
      size = w + ' ' + h;
    // another window, or the phone was turned: you sit where the whole screen fits again
    if (this.size !== size && this.on) {
      const v = this.view();
      P.eye.set(...v.p);
      P.fov = P.fovT = v.fov;
      P.look();
      sc.cam.updateMatrixWorld();
    }
    this.size = size;
    let k = [0, 0, w, h];
    if (!this.small) {
      const [p, q] = [spot(-0.5, 0.5), spot(0.5, -0.5)].map(v => v.project(sc.cam));
      k = [(p.x * 0.5 + 0.5) * w, (0.5 - p.y * 0.5) * h, ((q.x - p.x) / 2) * w, ((p.y - q.y) / 2) * h];
    }
    const s = k.map(v => v.toFixed(1) + 'px').join();
    if (s === this.at) return;
    this.at = s;
    const [x, y, r, d] = s.split(',');
    Object.assign(this.box.style, { left: x, top: y, width: r, height: d });
    this.box.classList.toggle('small', this.small);
    for (const v of this.open_.values()) this.put(v);
  }
  // ---- windows
  get top() {
    return [...this.open_.entries()].sort((a, b) => b[1].z - a[1].z)[0]?.[0];
  }
  go(k, from) {
    const a = this.a;
    a.snd.fx('click');
    const f = {
      off: () => this.close(),
      dark: () => {
        a.inside.light();
        from.textContent = a.inside.lights ? 'Turn the lights off' : 'Turn them on again';
      },
      egg: () => {
        this.close(true);
        a.place('egg');
      },
      rocket: () => {
        this.close(true);
        a.back1 = null;
        a.mail();
      },
      copy: () => a.copy(MAIL, from),
      time: () => this.tell(`It is ${taipei({ weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false })} in Taipei.`),
    }[k];
    if (f) return f();
    let v = this.open_.get(k);
    if (!v) {
      const [t, wide, html, kind] = APPS[k];
      const n = this.open_.size,
        w = el(`<section class="win app-${k}" aria-label="${t}" style="--wide:${wide}em"><header><button class="grip" type="button" aria-label="Move the window ${t} with the arrow keys">${ART[k]}<span>${t}</span></button><button class="x" type="button" aria-label="Close ${t}"></button></header><div class="in" tabindex="0">${html()}</div></section>`);
      v = { w, x: 0.55 + (n % 4) * 0.055 - 0.08, y: 0.1 + (n % 4) * 0.09 };
      $('.wins', this.box).append(w);
      this.open_.set(k, v);
      $('.x', w).onclick = () => this.shut(k);
      w.addEventListener('pointerdown', () => this.front(k));
      w.addEventListener('focusin', () => this.front(k));
      this.drag($('.grip', w), v);
      this.put(v);
      if (kind === 'shell') a.term.mount($('.term', w), true);
      if (kind === 'photos') this.photo(0);
      if (kind === 'game') this.game = new Lander($('.game', w), a);
      const s = el(`<button type="button" data-go="${k}" aria-label="${t}">${ART[k]}</button>`);
      $('.tabs', this.box).append(s);
      v.tab = s;
    }
    this.front(k);
    $(k === 'shell' ? 'input' : k === 'lander' ? '.in' : '.x', v.w).focus({ preventScroll: true });
  }
  front(k) {
    const v = this.open_.get(k);
    if (!v || v.z === this.z) return;
    v.w.style.zIndex = v.z = ++this.z;
    for (const [q, o] of this.open_) {
      o.w.classList.toggle('top', q === k);
      o.tab?.classList.toggle('on', q === k);
    }
  }
  shut(k) {
    const v = this.open_.get(k);
    if (!v) return;
    this.a.snd.fx('close');
    if (k === 'lander') {
      this.game?.stop(true);
      this.game = null;
    }
    v.w.remove();
    v.tab.remove();
    this.open_.delete(k);
    const t = this.top;
    if (t) this.front(t);
    $(`.signs [data-go="${k}"]`, this.box).focus({ preventScroll: true });
  }
  // x and y: how much of the free room is left of it and above it
  put(v) {
    const r = $('.wins', this.box),
      w = Math.max(0, r.clientWidth - v.w.offsetWidth),
      h = Math.max(0, r.clientHeight - v.w.offsetHeight);
    v.x = Math.min(1, Math.max(0, v.x));
    v.y = Math.min(1, Math.max(0, v.y));
    v.w.style.translate = this.small ? '' : `${Math.round(v.x * w)}px ${Math.round(v.y * h)}px`;
    return [w, h];
  }
  drag(e, v) {
    let s = null;
    const by = (x, y) => {
      const [w, h] = this.put(v);
      if (w) v.x = (s ? s[2] * w : v.x * w) / w + x / w;
      if (h) v.y = (s ? s[3] * h : v.y * h) / h + y / h;
      this.put(v);
    };
    e.addEventListener('pointerdown', q => {
      if (q.button || this.small) return;
      s = [q.clientX, q.clientY, v.x, v.y];
      e.setPointerCapture(q.pointerId);
    });
    e.addEventListener('pointermove', q => s && by(q.clientX - s[0], q.clientY - s[1]));
    e.addEventListener('lostpointercapture', () => (s = null));
    e.addEventListener('keydown', q => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[q.key];
      if (!d) return;
      q.preventDefault();
      by(d[0] * 20, d[1] * 20);
      this.tell({ ArrowLeft: 'Moved left', ArrowRight: 'Moved right', ArrowUp: 'Moved up', ArrowDown: 'Moved down' }[q.key], true);
    });
  }
  // for the terminal: open photos, open studies
  find(a) {
    const k = a && Object.keys(APPS).find(k => k !== 'shell' && (k === a || APPS[k][0].toLowerCase().includes(a)));
    if (k) setTimeout(() => this.go(k), 250);
    return k;
  }
  tell(t, quiet) {
    const p = $('.os > p', this.box);
    p.textContent = t;
    if (quiet) return;
    $('.toast', this.box)?.remove();
    const b = el(`<div class="toast" aria-hidden="true">${esc(t)}</div>`);
    $('.os', this.box).append(b);
    setTimeout(() => b.remove(), 3600);
  }
  photo(i) {
    const w = this.open_.get('photos')?.w;
    if (!w) return;
    const [k, t, s] = PHOTOS[i],
      m = $('.big img', w);
    m.src = PIC[k];
    m.alt = t;
    $('.big b', w).textContent = t;
    $('.big span', w).textContent = s;
    $$('.strip button', w).forEach((b, n) => b.setAttribute('aria-pressed', n === i));
  }
}
