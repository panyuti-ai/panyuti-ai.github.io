// The laptop on the desk. You come close to its screen, and the screen is a real desktop: a bar with menus, a dock, windows to move.
// It tells about the person who lives here. The fixes for other people are not in here: they are the lamps outside.
import * as THREE from 'three';
import { NAME, ROLE, ABOUT, WORK, SCHOOL, CERT, MAIL, ME, FREE, TALK, PHOTOS } from './data.js';
import { esc, el, $, $$ } from './ui.js';
import { taipei } from './indoors.js';
import { Lander } from './lander.js';
import { GLASS, MAC } from './mac.js';
import home from '../data/photo-home.webp';
import both from '../data/photo-both.webp';
import mocha from '../data/photo-mocha.webp';
import puppy from '../data/photo-puppy.webp';
import chair from '../data/photo-chair.webp';
import house from '../data/photo-house.webp';
import dark from '../data/photo-dark.webp';
import game from '../data/photo-game.webp';
import wall from '../data/wall.webp';
import signs from '../data/signs.webp';
const url = v => new URL(v.url || v, document.baseURI).href,
  PIC = Object.fromEntries(Object.entries({ home, both, mocha, puppy, chair, house, dark, game }).map(([k, v]) => [k, v.url || v])),
  // the picture of this screen for the room
  W = 2048,
  H = Math.round((W * MAC.high) / MAC.wide),
  spot = (x, y, z = 0) => new THREE.Vector3(x * MAC.wide, y * MAC.high, z).applyMatrix4(GLASS);
// ---- the signs lie in one picture, four in a row (mac/signs.py)
const ORDER = ['me', 'school', 'skills', 'certs', 'free', 'talk', 'photos', 'lander', 'shell', 'mail', 'folder1', 'folder2', 'bin'],
  ic = k => {
    const i = ORDER.indexOf(k);
    return `<i class="ic" style="--x:${i % 4};--y:${i >> 2}" aria-hidden="true"></i>`;
  },
  art = (d, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true">${d}</svg>`,
  MOON1 = 'M20.500 14.700A8.900 8.900 0 1 1 9.300 3.500a7.200 7.200 0 0 0 11.200 11.200z',
  MOON = art(`<path d="${MOON1}" fill="currentColor"/>`),
  WIFI1 = 'M12 19.800 8.700 16.400a4.700 4.700 0 0 1 6.600 0zM5.600 13.200a9.100 9.100 0 0 1 12.800 0l-1.700 1.750a6.600 6.600 0 0 0-9.400 0zM2.300 9.800a13.800 13.800 0 0 1 19.400 0L20 11.550a11.400 11.400 0 0 0-16 0z',
  WIFI = art(`<path d="${WIFI1}" fill="currentColor"/>`),
  POWER = art('<rect x=".6" y=".6" width="22.800" height="10.800" rx="3.300" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="1.100"/><rect x="2.200" y="2.200" width="17" height="7.600" rx="1.900" fill="currentColor"/><path d="M24.700 4v4a2.200 2.200 0 0 0 0-4z" fill="currentColor" fill-opacity=".5"/>', '0 0 26.500 12'),
  KNOBS = art('<rect x="2.700" y="4" width="18.600" height="7" rx="3.500" fill="none" stroke="currentColor" stroke-width="1.700"/><circle cx="17.700" cy="7.500" r="3.500" fill="currentColor"/><rect x="2.700" y="13.500" width="18.600" height="7" rx="3.500" fill="currentColor"/><circle cx="6.300" cy="17" r="2.100" fill="#26334d"/>'),
  NEXT = art('<path d="m9.500 5.500 6.500 6.500-6.500 6.500" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>'),
  PLANE = art('<path d="M3 11.200 20.800 3.300 13.600 21l-2.900-7zM10.700 14 20.800 3.300" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/>'),
  // small pictures in front of a line
  MARK = {
    talk: ['#4a7dff', '<path d="M4 6.500h11v8H9l-3.500 3v-3H4zM18 9.500h2v7h-1.500v2.500l-3-2.500H11"/>'],
    net: ['#2fa36b', '<circle cx="12" cy="5.500" r="2.300"/><circle cx="5.500" cy="17.500" r="2.300"/><circle cx="18.500" cy="17.500" r="2.300"/><path d="M11 7.600 6.600 15.400M13 7.600l4.400 7.800M8 17.500h8"/>'],
    bot: ['#d9713a', '<path d="M12 3.500v3M6 8.500h12a1.500 1.500 0 0 1 1.500 1.500v7a1.500 1.500 0 0 1-1.500 1.500H6A1.500 1.500 0 0 1 4.500 17v-7A1.500 1.500 0 0 1 6 8.500zM9 12v2M15 12v2"/>'],
    more: ['#8a63d2', '<path d="M12 5v14M5 12h14"/>'],
  },
  mark = k => `<i class="mark" style="--c:${MARK[k][0]}">${art(`<g fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round">${MARK[k][1]}</g>`)}</i>`;
const go = (k, t, c = '') => `<button class="push ${c}" type="button" data-go="${k}">${t}</button>`,
  rows = l => `<dl class="lines">${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`,
  // the column on the left. a place in it is a program, too
  side = (on, l) => `<nav class="side" aria-label="Places">${l.map(k => `<button type="button" data-go="${k}"${k === on ? ' aria-current="true"' : ''}>${ic(k)}<span>${APPS[k][0]}</span></button>`).join('')}</nav>`,
  SKILL = [
    ['Languages', WORK[0], 'talk'],
    ['Field', WORK[1], 'net'],
    ['Agents', WORK[2], 'bot'],
    ['Also', WORK[3], 'more'],
  ],
  parts = v =>
    v
      .replace(/\((.*?)\)/, (_, q) => `(${q.replaceAll(', ', '; ')})`)
      .split(/, | and /)
      .map(x => esc(x.replaceAll('; ', ', '))),
  PLACES = ['me', 'school', 'certs', 'photos'],
  BACK = { film: 'dark', pad: 'game', two: 'both', alone: 'chair' };
// ---- the programs: name, how wide, what is in it, what kind of window
const APPS = {
  me: [
    'About me',
    27,
    () =>
      `<div class="hi">${ic('me')}<h3>${NAME}</h3><p>${ROLE}</p></div>${ABOUT.map(p => `<p>${p}</p>`).join('')}${rows([
        ['Studied', `${SCHOOL.field}, ${SCHOOL.name}`],
        ['Works with', WORK[0]],
        ['Likes', 'Films, games, friends, and quiet'],
      ])}<p class="end">${go('free', 'My free time', 'b')}${go('school', 'My studies')}</p>`,
  ],
  school: [
    'Studies',
    45,
    () =>
      `${side('school', PLACES)}<div class="pane" tabindex="0"><div class="file">${ic('folder1')}<div><h3>${SCHOOL.name}</h3><p>${SCHOOL.place}</p></div></div>${rows([
        ['Degree', SCHOOL.degree],
        ['Department', SCHOOL.field],
        ['Finished', SCHOOL.end],
      ])}<p>I did not stop there. ${CERT.length === 3 ? 'Three' : CERT.length} more courses came after it.</p><p class="end">${go('certs', 'Show me')}</p></div>`,
    'split',
  ],
  skills: [
    'What I work with',
    48,
    () =>
      `<nav class="side" aria-label="Places">${SKILL.map(([k, , m], i) => `<button type="button" data-to="${i}"${i ? '' : ' aria-current="true"'}>${mark(m)}<span>${k}</span></button>`).join('')}</nav><div class="pane" tabindex="0">${SKILL.map(([k, v]) => `<section><h4>${k}</h4><ul class="lines">${parts(v).map(x => `<li>${x}</li>`).join('')}</ul></section>`).join('')}</div>`,
    'split',
  ],
  certs: [
    'Finished courses',
    48,
    () =>
      `${side('certs', PLACES)}<div class="pane" tabindex="0"><p>Because the machines that AI runs on are a field I wanted to walk into.</p><ul class="files">${CERT.map(([u, t]) => `<li><a href="${u}" target="_blank" rel="noopener"><i class="file1" aria-hidden="true"><i class="paper"></i></i><span><b>${t}</b><small>Google Cloud on Coursera, December 2026. Check the certificate</small></span>${NEXT}</a></li>`).join('')}</ul></div>`,
    'split',
  ],
  free: [
    'Free time',
    44,
    () =>
      `<ul class="moods">${FREE.map(([k, t, s, to, b]) => `<li><img src="${PIC[BACK[k]]}" alt="" width="960" height="600"><div><h3>${t}</h3><p>${s}</p></div><button type="button" data-go="${to}">${b}</button></li>`).join('')}</ul>`,
  ],
  talk: [
    'Languages I speak',
    38,
    () => `<div class="talk">${TALK.map(([h, l, s], i) => `<div><h3>${l}</h3><b lang="${i ? 'en' : 'zh-Hant'}">${h}</b><p>${s}</p></div>`).join('')}</div>`,
  ],
  photos: [
    'Photos',
    47,
    () =>
      `<figure class="photo"><img alt="" width="960" height="600"><figcaption><b></b><span></span></figcaption></figure><div class="reel">${PHOTOS.map(([k, t], i) => `<button type="button" data-photo="${i}" aria-label="${esc(t)}"><img src="${PIC[k]}" alt="" loading="lazy" width="960" height="600"></button>`).join('')}</div>`,
    'photos night',
  ],
  lander: ['Moon Lander', 44, () => '<div class="game"></div>', 'game night'],
  shell: ['Terminal', 43, () => '<div class="term"></div>', 'shell night'],
  mail: [
    'Say hi',
    36,
    () =>
      `<dl class="mail"><div><dt>Email</dt><dd><a href="mailto:${MAIL}">${MAIL}</a></dd></div><div><dt>GitHub</dt><dd><a href="${ME}" target="_blank" rel="noopener">panyuti-ai</a></dd></div></dl><p class="text">Found a question I would like? Tell me.</p><p class="end">${go('copy', 'Copy the address', 'b')}${go('rocket', `${PLANE}Send it by rocket`)}</p>`,
  ],
};
const DOCK = [...Object.keys(APPS), 'bin'],
  FOLDER = { folder1: 'school', folder2: 'certs' },
  name = k => (k === 'bin' ? 'Bin' : APPS[k][0]);
// ---- the calendar: weeks of this month, as in Taipei
const cal = () => {
    const [y, m, d] = ['year', 'month', 'day'].map(k => +taipei({ [k]: 'numeric' })),
      first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7,
      n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return { d, first, n, month: taipei({ month: 'long' }), day: taipei({ weekday: 'long' }) };
  },
  stamp = () => `${taipei({ weekday: 'short' })} ${taipei({ day: 'numeric', month: 'short' })}`;
export class Laptop {
  // desk: its two pictures, the mountain and the signs
  constructor(app, desk) {
    this.a = app;
    this.pics = desk;
    this.open_ = new Map();
    this.z = 1;
    const p = (this.pets = new Image());
    p.onload = () => app.inside?.screen();
    p.src = PIC.both;
  }
  // ---- how the screen looks while nobody sits in front of it
  draw(g, lines) {
    // letters as large as on the page (.os in style.css), so that nothing jumps when you sit down
    const wide1 = (this.share * this.a.H * MAC.wide) / MAC.high,
      E = W * (this.small || !wide1 ? 0.0102 : Math.min(18, Math.max(14, wide1 * 0.0102)) / wide1),
      f = (n, w = 400, k = 'Mac') => `${w} ${n * E}px ${k}, 'PingFang TC', 'Microsoft JhengHei', sans-serif`,
      box = (x, y, w, h, r, c) => {
        g.beginPath();
        g.roundRect(x * E, y * E, w * E, h * E, r * E);
        g.fillStyle = c;
        g.fill();
      },
      say = (t, x, y, font, c, at = 'left') => {
        g.font = font;
        g.fillStyle = c;
        g.textAlign = at;
        g.fillText(t, x * E, y * E);
      },
      sign = (k, x, y, s) => {
        const i = ORDER.indexOf(k);
        if (this.pics.signs) g.drawImage(this.pics.signs, (i % 4) * 256, (i >> 2) * 256, 256, 256, x * E, y * E, s * E, s * E);
      },
      shade = (b, y, c) => Object.assign(g, { shadowBlur: b * E, shadowOffsetY: y * E, shadowColor: c }),
      wide = W / E,
      high = H / E;
    g.textBaseline = 'middle';
    g.fillStyle = '#5b83b4';
    g.fillRect(0, 0, W, H);
    const p = this.pics.wall;
    if (p) {
      const s = Math.max(W / p.width, H / p.height);
      g.drawImage(p, (W - p.width * s) / 2, (H - p.height * s) / 2, p.width * s, p.height * s);
    }
    // the bar
    g.fillStyle = 'rgba(20,38,72,.26)';
    g.fillRect(0, 0, W, 1.95 * E);
    // a small sign, 24 steps wide
    const mark1 = (x, f) => {
      g.save();
      g.translate(x * E, 0.44 * E);
      g.scale(E / 22.2, E / 22.2);
      g.fillStyle = g.strokeStyle = '#fff';
      f();
      g.restore();
    };
    mark1(1.05, () => g.fill(new Path2D(MOON1)));
    if (!this.small) {
      mark1(wide - 16.9, () => g.fill(new Path2D(WIFI1)));
      mark1(wide - 14.45, () => {
        const p = new Path2D();
        p.roundRect(2.7, 4, 18.6, 7, 3.5);
        g.lineWidth = 1.7;
        g.stroke(p);
        const q = new Path2D();
        q.arc(17.7, 7.5, 3.5, 0, 7);
        q.roundRect(2.7, 13.5, 18.6, 7, 3.5);
        g.fill(q);
        g.fillStyle = '#26334d';
        g.beginPath();
        g.arc(6.3, 17, 2.1, 0, 7);
        g.fill();
      });
      mark1(wide - 11.95, () => {
        g.scale(1.4, 1.4);
        g.translate(0, 2.4);
        const p = new Path2D(),
          q = new Path2D();
        p.roundRect(0.6, 0.6, 22.8, 10.8, 3.3);
        q.roundRect(2.2, 2.2, 17, 7.6, 1.9);
        g.lineWidth = 1.1;
        g.globalAlpha = 0.5;
        g.stroke(p);
        g.fill(new Path2D('M24.700 4v4a2.200 2.200 0 0 0 0-4z'));
        g.globalAlpha = 1;
        g.fill(q);
      });
    }
    let x = 3.52;
    for (const [i, t] of [lines ? 'Terminal' : 'Desktop', 'Go', 'Window', 'Help'].entries()) {
      say(t, x, 1, f(0.93, i ? 500 : 700), '#fff');
      x += g.measureText(t).width / E + 1.4;
    }
    say(`${stamp()}  ${taipei()}`, wide - 1, 1, f(0.93, 500), '#fff', 'right');
    // small things that lie on the desktop
    const c = cal(),
      A = 9.6;
    shade(1.4, 0.4, 'rgba(6,14,32,.28)');
    box(1.3, 3.2, A, A, 1.7, 'rgba(255,255,255,.9)');
    box(1.3 + A + 1, 3.2, A, A, 1.7, 'rgba(24,30,44,.86)');
    box(1.3, 3.2 + A + 1, A * 2 + 1, A, 1.7, '#22304a');
    shade(0, 0, 'transparent');
    say(c.month.toUpperCase(), 2.35, 4.5, f(0.72, 700), '#d2382c');
    for (let i = 0; i < 7; i++) say('MTWTFSS'[i], 2.65 + i * 1.15, 5.75, f(0.62, 600), i > 4 ? '#6a7180' : '#3b4252', 'center');
    for (let i = 1; i <= c.n; i++) {
      const q = c.first + i - 1,
        X = 2.65 + (q % 7) * 1.15,
        Y = 7 + Math.floor(q / 7) * (c.first + c.n > 35 ? 0.98 : 1.15);
      if (i === c.d) box(X - 0.52, Y - 0.54, 1.04, 1.04, 0.52, '#d2382c');
      say(i, X, Y, f(0.66, 600), i === c.d ? '#fff' : q % 7 > 4 ? '#6a7180' : '#1c2230', 'center');
    }
    this.face(g, (1.3 + A + 1 + A / 2) * E, (3.2 + A / 2) * E, 4.1 * E);
    if (this.pets.complete && this.pets.width) {
      g.save();
      g.beginPath();
      g.roundRect(1.3 * E, (4.2 + A) * E, (A * 2 + 1) * E, A * E, 1.7 * E);
      g.clip();
      const w = A * 2 + 1,
        h = w / 1.6;
      g.drawImage(this.pets, 1.3 * E, (4.2 + A - (h - A) * 0.62) * E, w * E, h * E);
      g.restore();
    }
    Object.entries(FOLDER).forEach(([k, a], i) => {
      sign(k, wide - 6.8, 2.6 + i * 6.02, 5.4);
      shade(0.35, 0.05, 'rgba(6,14,32,.9)');
      const t = APPS[a][0].split(' ');
      for (const [n, q] of t.entries()) say(q, wide - 4.1, 7.75 + i * 6.02 + n * 1.08, f(0.86, 500), '#fff', 'center');
      shade(0, 0, 'transparent');
    });
    // the dock
    const s = 3.7,
      w = DOCK.length * s + 1.7,
      X = (wide - w) / 2,
      Y = high - s - 1.25;
    shade(1.6, 0.3, 'rgba(6,14,32,.32)');
    box(X, Y, w, s + 0.75, 1.55, 'rgba(208,218,236,.42)');
    shade(0, 0, 'transparent');
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 1.5;
    g.stroke();
    DOCK.forEach((k, i) => sign(k, X + 0.4 + i * s + (k === 'bin' ? 0.9 : 0), Y + 0.2, s));
    box(X + 0.6 + (DOCK.length - 1) * s, Y + 0.7, 0.07, s - 0.7, 0, 'rgba(255,255,255,.4)');
    if (lines) {
      // the terminal, when somebody has used one
      const [a, b, q, r] = [27, 5.2, 58, 37];
      shade(3.2, 1.4, 'rgba(6,14,32,.5)');
      box(a, b, q, r, 0.8, '#171b24');
      shade(0, 0, 'transparent');
      box(a, b, q, 2.6, [0.8 * E, 0.8 * E, 0, 0].map(v => v / E), '#2c323e');
      ['#ff5f57', '#febc2e', '#28c840'].forEach((o, i) => box(a + 1 + i * 1.3, b + 0.9, 0.82, 0.82, 0.41, o));
      say('Terminal', a + q / 2, b + 1.35, f(0.95, 600), '#d5deea', 'center');
      lines.slice(-10).forEach(([k, t], i) => {
        const c = { c: '#ffd27a', w: '#f4f7fb', k: '#8fd0ff' }[k] || '#d5deea';
        say(t.slice(0, 38), a + 1.6, b + 5 + i * 3.25, f(2.3, k === 'w' ? 700 : 400, 'Jet'), c);
      });
    }
    // where the camera sits, and the round corners of the glass
    g.fillStyle = '#000';
    g.beginPath();
    g.roundRect(W / 2 - 5.2 * E, -E, 10.4 * E, 2.86 * E, 0.62 * E);
    g.fill();
    const R = 1.25 * E;
    for (const m of [0, 1]) {
      g.beginPath();
      g.moveTo(m * W, 0);
      g.lineTo(m * W, R);
      g.arc(m ? W - R : R, R, R, m ? 0 : Math.PI, -Math.PI / 2, !!m);
      g.fill();
    }
  }
  // a clock with hands
  face(g, x, y, r) {
    const [h, m] = taipei().split(':').map(Number);
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fillStyle = '#fff';
    g.fill();
    g.fillStyle = '#1c2230';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `600 ${r * 0.245}px Mac, sans-serif`;
    for (let i = 1; i < 13; i++) g.fillText(i, Math.sin((i * Math.PI) / 6) * r * 0.77, -Math.cos((i * Math.PI) / 6) * r * 0.77 + r * 0.015);
    g.lineCap = 'round';
    for (const [a, l, w, c] of [
      [((h % 12) + m / 60) / 12, 0.45, 0.075, '#1c2230'],
      [m / 60, 0.7, 0.06, '#1c2230'],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = r * w;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.sin(a * 2 * Math.PI) * r * l, -Math.cos(a * 2 * Math.PI) * r * l);
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 0, r * 0.06, 0, 7);
    g.fillStyle = '#e8792b';
    g.fill();
    g.restore();
  }
  // ---- where to stand: straight in front of the screen
  view() {
    const fov = 40,
      far = MAC.high / this.share / (2 * Math.tan((fov * Math.PI) / 360)),
      p = spot(0, 0, far),
      d = spot(0, 0).sub(p);
    return { p: p.toArray(), dir: [Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))], fov };
  }
  // how much of the height of the picture is glass
  get share() {
    const { W: w, H: h } = this.a,
      k = MAC.wide / MAC.high;
    return this.small ? Math.max(1.02, (w / h / k) * 1.02) : Math.min(0.9, (w * 0.94) / h / k);
  }
  // no room for a frame around it: then it is the whole picture
  get small() {
    return this.a.W < 760 || this.a.H < 480;
  }
  get on() {
    return !!this.box?.open;
  }
  make() {
    const drop = (k, t, c = '') => `<button type="button" role="menuitem" aria-haspopup="menu" aria-expanded="false" data-menu="${k}" class="${c}">${t}</button><div class="menu" role="menu"></div>`;
    const b = (this.box = el(`<dialog id="mac" tabindex="-1" aria-label="The laptop of ${NAME}">
<div class="os"><div class="mbar"><div role="menubar" aria-label="Menus of the laptop">${drop('moon', `${MOON}<span class="vh">Moon</span>`)}${drop('app', '', 'app')}${drop('go', 'Go')}${drop('window', 'Window')}${drop('help', 'Help')}<span class="gap"></span>${drop('net', `${WIFI}<span class="vh">Wi-Fi</span>`)}${drop('knobs', `${KNOBS}<span class="vh">Room</span>`)}</div><span class="power" aria-hidden="true">${POWER}</span><button class="time" type="button" data-go="time"></button></div>
<div class="lie"><button class="wid cal" type="button" data-go="time" aria-label="Today"></button><button class="wid clock" type="button" data-go="time" aria-label="Time in Taipei"><canvas width="256" height="256"></canvas></button><button class="wid pets" type="button" data-go="photos" aria-label="${PHOTOS[1][0] && esc(PHOTOS[1][1])}"><img src="${PIC.both}" alt="" width="960" height="600"></button></div>
<ul class="folders">${Object.entries(FOLDER)
      .map(([k, a]) => `<li><button type="button" data-go="${a}">${ic(k)}<span>${name(a)}</span></button></li>`)
      .join('')}</ul>
<div class="wins"></div>
<nav class="dock" aria-label="Programs"><ul>${DOCK.map(k => `<li${k === 'bin' ? ' class="bin"' : ''}><button type="button" data-go="${k}">${ic(k)}<span>${name(k)}</span></button></li>`).join('')}</ul></nav>
<p class="vh" aria-live="polite"></p></div>
<button class="leave" type="button" data-go="off">Close the laptop</button></dialog>`));
    b.style.setProperty('--wall', `url("${url(wall)}")`);
    b.style.setProperty('--signs', `url("${url(signs)}")`);
    this.a.w.append(b);
    b.addEventListener('click', e => {
      const s = e.target.closest('[data-go]');
      if (s) {
        this.menu();
        this.go(s.dataset.go, s);
      }
      const f = e.target.closest('[data-photo]');
      if (f) this.photo(+f.dataset.photo);
      const t = e.target.closest('[data-to]');
      if (t) this.part(t);
      // beside the laptop: you step back
      if (e.target === b) this.close();
    });
    // the keys belong to the laptop now, and not to your feet
    b.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        const top = this.top;
        this.shown ? this.menu(null, true) : top ? this.shut(top) : this.close();
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && !this.keys(e)) {
        if (this.top === 'lander') this.game?.key(e, true);
        const i = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (i && this.top === 'photos' && !e.target.closest('.grip')) this.photo((this.seen + i + PHOTOS.length) % PHOTOS.length, true);
      }
      e.stopPropagation();
    });
    b.addEventListener('keyup', e => {
      this.game?.key(e, false);
      if (e.code === 'Space') e.stopPropagation();
    });
    b.addEventListener('pointerdown', e => {
      if (!e.target.closest('.mbar')) this.menu();
      if (!e.target.closest('button,a,input')) b.focus({ preventScroll: true });
    });
    this.bar();
    this.grow($('.dock', b));
  }
  // ---- the menus in the bar. one stop for Tab; left and right go from menu to menu
  bar() {
    const m = $('[role=menubar]', this.box),
      all = (this.heads = $$('[data-menu]', m));
    all.forEach((b, i) => {
      b.tabIndex = i ? -1 : 0;
      b.addEventListener('pointerdown', () => (this.was = this.shown === b));
      b.addEventListener('click', e => this.menu(this.was && e.detail ? null : b, true));
      // another one is open already: then pointing is enough
      b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && this.shown && this.shown !== b && this.menu(b, true));
      // coming here with Tab shows what is in it
      b.addEventListener('focus', () => b.matches(':focus-visible') && !this.quiet && this.menu(b));
    });
    m.addEventListener('focusout', e => !m.contains(e.relatedTarget) && document.hasFocus() && this.menu());
  }
  keys(e) {
    const t = e.target.closest?.('[role=menubar] button');
    if (!t) return false;
    const i = this.heads.indexOf(t),
      head = i < 0 ? this.shown : t,
      step = { ArrowLeft: -1, ArrowRight: 1 }[e.key],
      items = this.shown ? $$('button:not([disabled])', this.shown.nextElementSibling) : [];
    let to;
    if (step) {
      const n = this.heads.length,
        q = this.heads[(this.heads.indexOf(head) + step + n) % n];
      this.menu(q, true);
      return e.preventDefault(), true;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
      if (!this.shown) this.menu(head);
      const l = $$('button:not([disabled])', head.nextElementSibling),
        a = items.indexOf(t);
      to = { ArrowDown: a + 1, ArrowUp: a < 0 ? l.length - 1 : a - 1, Home: 0, End: l.length - 1 }[e.key];
      l[(to + l.length) % l.length]?.focus({ preventScroll: true });
      return e.preventDefault(), true;
    }
    return false;
  }
  menu(b = null, focus) {
    const old = this.shown;
    if (old && old !== b) {
      old.setAttribute('aria-expanded', false);
      old.nextElementSibling.classList.remove('show');
    }
    this.shown = b;
    if (!b) {
      if (old && focus) this.still(old);
      return;
    }
    const m = b.nextElementSibling,
      k = b.dataset.menu;
    m.innerHTML = this.items(k)
      .map(([t, to, o = {}]) =>
        t ? `<button type="button" role="${o.on === undefined ? 'menuitem' : 'menuitemcheckbox'}"${o.on === undefined ? '' : ` aria-checked="${o.on}"`} tabindex="-1" ${to ? `data-go="${to}"` : 'disabled'}>${o.ic || ''}<span>${t}</span>${o.key ? `<kbd>${o.key}</kbd>` : ''}</button>` : '<hr>',
      )
      .join('');
    b.setAttribute('aria-expanded', true);
    m.classList.add('show');
    // it hangs under its name, and stays on the glass
    m.style.left = '0';
    m.style.left = Math.max(4, Math.min(b.offsetLeft, this.os.clientWidth - m.offsetWidth - 6)) + 'px';
    for (const q of this.heads) q.tabIndex = q === b ? 0 : -1;
    if (focus) this.still(b);
  }
  still(b) {
    this.quiet = true;
    b.focus({ preventScroll: true });
    this.quiet = false;
  }
  items(k) {
    const { a, top } = this,
      v = top && this.open_.get(top),
      lit = a.inside.lights;
    return {
      moon: [['About me', 'me'], [], [lit ? 'Turn the lights off' : 'Turn them on again', 'light'], [], ['Close the laptop', 'off']],
      app: top
        ? [
            ['Into the dock', 'min'],
            [v.full ? 'Smaller again' : 'As large as it gets', 'max'],
            [],
            ['Close this window', 'shut', { key: 'esc' }],
          ]
        : [['Nothing is open']],
      go: Object.keys(APPS).map(k => [name(k), k, { ic: ic(k) }]),
      window: this.open_.size ? [...this.open_.keys()].map(k => [name(k), k, { on: k === top }]) : [['Nothing is open']],
      help: [['Which keys work here?', 'keys']],
      net: [['Earth, 1.28 seconds away', 'net', { on: true }]],
      knobs: [
        ['Lights', 'light', { on: !!lit }],
        ['Sound', 'sound', { on: !!a.snd.on }],
      ],
    }[k];
  }
  // the signs in the dock grow where the mouse is
  grow(d) {
    const l = $$('li', d);
    d.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || this.small || this.a.reduce?.matches) return;
      const at = l.map(i => {
        const r = i.getBoundingClientRect();
        return [r.left + r.width / 2, r.width];
      });
      l.forEach((i, n) => {
        const q = Math.min(1, Math.abs(e.clientX - at[n][0]) / (this.em * 9.5));
        i.style.setProperty('--m', (1 + 0.55 * Math.cos((q * Math.PI) / 2) ** 2).toFixed(3));
      });
    });
    d.addEventListener('pointerleave', () => l.forEach(i => i.style.removeProperty('--m')));
  }
  get os() {
    return $('.os', this.box);
  }
  get em() {
    return parseFloat(getComputedStyle($('.dock', this.box)).fontSize) || 15;
  }
  open(first) {
    if (!this.box) this.make();
    const a = this.a;
    a.w.classList.add('mac');
    for (const e of $$('#tags,#top,#bar,#pets')) e.inert = true;
    this.lay();
    this.box.show();
    this.day = null;
    this.tick();
    this.clock = setInterval(() => this.tick(), 1000);
    if (first || !this.open_.size) this.go(first || 'me');
    else this.box.focus({ preventScroll: true });
  }
  // stay: something else opens now, so you do not walk back
  close(stay) {
    this.a.w.classList.remove('mac');
    if (!this.on) return;
    clearInterval(this.clock);
    this.menu();
    this.game?.stop();
    this.box.close();
    for (const e of $$('#tags,#top,#bar,#pets')) e.inert = false;
    if (!stay) this.a.leave();
  }
  tick() {
    const t = $('.time', this.box),
      s = `<span>${stamp()}</span> ${taipei()}`;
    if (t.innerHTML === s) return;
    t.innerHTML = s;
    this.a.inside.screen();
    const g = $('.clock canvas', this.box).getContext('2d');
    g.clearRect(0, 0, 256, 256);
    this.face(g, 128, 128, 126);
    const c = cal();
    if (this.day === c.d) return;
    this.day = c.d;
    $('.cal', this.box).innerHTML =
      `<b>${c.month}</b><i style="--rows:${Math.ceil((c.first + c.n) / 7)}">${[...'MTWTFSS'].map(d => `<u>${d}</u>`).join('')}${Array.from({ length: c.n }, (_, i) => `<s${i + 1 === c.d ? ' class="now"' : (c.first + i) % 7 > 4 ? ' class="off"' : ''}${i ? '' : ` style="grid-column:${c.first + 1}"`}>${i + 1}</s>`).join('')}</i>`;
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
      this.a.inside.screen();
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
    Object.assign(this.os.style, { left: x, top: y, width: r, height: d });
    this.box.classList.toggle('small', this.small);
    this.menu();
    for (const v of this.open_.values()) this.put(v);
  }
  // ---- windows
  get top() {
    return [...this.open_.entries()].filter(e => !e[1].down).sort((a, b) => b[1].z - a[1].z)[0]?.[0];
  }
  go(k, from) {
    const a = this.a;
    a.snd.fx('click');
    const f = {
      off: () => this.close(),
      light: () => {
        a.inside.light();
        this.lit();
      },
      sound: () => a.sound(!a.snd.on),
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
      net: () => this.tell('Connected to the Earth. Every ping takes more than two and a half seconds.'),
      keys: () => this.tell('Esc closes the window on top. Select the top of a window, and the arrow keys move it.'),
      bin: () => this.tell('The bin is empty.'),
      shut: () => this.top && this.shut(this.top),
      min: () => this.top && this.down(this.top),
      max: () => this.top && this.fill(this.top),
    }[k];
    if (f) return f();
    let v = this.open_.get(k);
    if (!v) {
      const [t, wide, html, kind = ''] = APPS[k];
      const n = this.open_.size,
        w = el(
          `<section class="win app-${k} ${kind}" aria-label="${t}" style="--wide:${wide}em"><header><div class="lights"><button class="x" type="button" aria-label="Close ${t}"></button><button class="min" type="button" aria-label="Put ${t} into the dock"></button><button class="max" type="button" aria-label="Make ${t} larger" aria-pressed="false"></button></div><button class="grip" type="button" aria-label="Move the window ${t} with the arrow keys"><span>${t}</span></button></header><div class="in"${kind === 'split' ? '' : ' tabindex="0"'}>${html()}</div></section>`,
        );
      v = { w, x: Math.min(0.9, 0.62 + (n % 4) * 0.07), y: 0.22 + (n % 4) * 0.13 };
      $('.wins', this.box).append(w);
      this.open_.set(k, v);
      $('.x', w).onclick = () => this.shut(k);
      $('.min', w).onclick = () => this.down(k);
      $('.max', w).onclick = () => this.fill(k);
      w.addEventListener('pointerdown', () => this.front(k));
      w.addEventListener('focusin', () => this.front(k));
      this.drag($('.grip', w), v, k);
      if (k === 'shell') a.term.mount($('.term', w), true);
      if (k === 'free') this.lit();
      if (k === 'photos') this.photo(0);
      if (k === 'lander') this.game = new Lander($('.game', w), a);
      this.put(v);
      v.sign = $(`.dock [data-go="${k}"]`, this.box);
      v.sign.classList.add('on');
    }
    v.down = false;
    v.w.classList.remove('down');
    v.w.inert = false;
    this.front(k);
    $(k === 'shell' ? 'input' : k === 'lander' ? '.in' : '.x', v.w).focus({ preventScroll: true });
  }
  lit() {
    const b = $('.moods [data-go=light]', this.box);
    if (b) b.textContent = this.a.inside.lights ? 'Turn the lights off' : 'Turn them on again';
  }
  front(k) {
    const v = this.open_.get(k);
    if (!v || v.down) return;
    if (v.z !== this.z) v.w.style.zIndex = v.z = ++this.z;
    for (const [q, o] of this.open_) o.w.classList.toggle('top', q === k);
    $('.mbar .app', this.box).textContent = name(k);
  }
  next(from) {
    const t = this.top;
    if (t) return this.front(t);
    $('.mbar .app', this.box).textContent = 'Desktop';
    from?.focus({ preventScroll: true });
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
    v.sign.classList.remove('on');
    this.open_.delete(k);
    this.next();
    v.sign.focus({ preventScroll: true });
  }
  // into the dock. a click on its sign brings it back
  down(k) {
    const v = this.open_.get(k);
    if (!v) return;
    this.a.snd.fx('close');
    if (k === 'lander') this.game?.stop();
    const r = v.sign.getBoundingClientRect(),
      o = v.w.getBoundingClientRect();
    v.w.style.setProperty('--tx', Math.round(r.left + r.width / 2 - o.left - o.width / 2) + 'px');
    v.w.style.setProperty('--ty', Math.round(r.top + r.height / 2 - o.top - o.height / 2) + 'px');
    v.down = true;
    v.w.classList.add('down');
    v.w.classList.remove('top');
    v.w.inert = true;
    this.next();
    v.sign.focus({ preventScroll: true });
  }
  // as large as the free room, and back
  fill(k) {
    const v = this.open_.get(k),
      b = $('.max', v.w);
    v.full = !v.full;
    v.w.classList.toggle('full', v.full);
    b.setAttribute('aria-pressed', v.full);
    b.ariaLabel = `Make ${name(k)} ${v.full ? 'smaller' : 'larger'}`;
    this.put(v);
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
  drag(e, v, k) {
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
    e.addEventListener('dblclick', () => !this.small && this.fill(k));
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
    const b = el(`<div class="toast" aria-hidden="true">${ic('me')}<span>${esc(t)}</span></div>`);
    this.os.append(b);
    setTimeout(() => b.remove(), 5200);
  }
  photo(i, focus) {
    const w = this.open_.get('photos')?.w;
    if (!w) return;
    const [k, t, s] = PHOTOS[(this.seen = i)],
      m = $('.photo img', w);
    m.src = PIC[k];
    m.alt = t;
    $('.photo b', w).textContent = t;
    $('.photo span', w).textContent = s;
    const l = $$('.reel button', w);
    l.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    if (focus && document.activeElement?.closest('.reel')) l[i].focus({ preventScroll: true });
  }
  // a place in the column on the left: that part comes to the top
  part(b) {
    const w = b.closest('.win'),
      s = $$('.pane section', w)[+b.dataset.to];
    for (const q of $$('.side button', w)) q === b ? q.setAttribute('aria-current', true) : q.removeAttribute('aria-current');
    s.parentElement.scrollTo({ top: s.offsetTop - s.parentElement.offsetTop - 14, behavior: this.a.reduce?.matches ? 'auto' : 'smooth' });
    s.classList.remove('hey');
    void s.offsetWidth;
    s.classList.add('hey');
  }
}
