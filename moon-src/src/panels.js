// What is written on the white plate. All of it comes from data.js.
import {
  FIX,
  LAMPS,
  DONE,
  WAIT,
  TOOLS,
  CERT,
  MAIL,
  WORK,
  SCHOOL,
  NOTE,
  ABOUT,
  NAME,
  GH,
  ME,
  SITE,
  RIGHTS,
  TODO,
  SECRET,
  CREDITS,
  PROJECTS,
  sum,
  word,
  Word,
} from './data.js';
import { esc } from './ui.js';
const a = (h, t) => `<a href="${h}" target="_blank" rel="noopener">${t}</a>`,
  strip = s => s.replace(/<[^>]+>/g, '');
export const link = f => GH + f.link[0];
const n1 = (n, w) => `${n} ${n === 1 ? w : w + 's'}`,
  size = f =>
    f.fix ? `${n1(f.fix, 'line')} of fix${f.test ? `, ${f.test} of tests` : ''}` : f.test ? `${n1(f.test, 'line')} of tests` : 'Merged',
  two = f =>
    f.bad && f.good
      ? `<div class="two"><div><small>Before</small>${f.bad}</div><div><small>${f.wait ? 'With the fix' : 'Now'}</small>${f.good}</div></div>`
      : '',
  story = f => `<p>${f.cause || f.short}</p>${f.did ? `<h3>The answer</h3><p>${f.did} ${f.extra}</p>` : ''}`;
export const diff = f =>
  !f.code.length
    ? ''
    : `<pre class="diff" tabindex="0" aria-label="The lines that changed">${f.code.map(([s, l]) => `<span class="${s === '+' ? 'add' : s === '-' ? 'del' : ''}"><b aria-hidden="true">${s === '-' ? '−' : s}</b>${s === ' ' ? '' : `<i class="vh">${s === '+' ? 'added' : 'removed'}: </i>`}${esc(l)}</span>`).join('')}</pre>`;
export const rows = (list, o = {}) =>
  `<ul class="rows">${list.map(f => `<li><button type="button" data-do="fix" data-arg="${f.id}"><i class="${f.wait ? 'wait' : ''}"></i><span>${o.q ? f.q : `<b>${f.name} ${f.pr}</b><br>${f.short}`}<small>${o.q ? `${f.name}. ` : ''}${f.wait ? 'Still in review' : o.q ? 'Solved' : size(f)}</small></span></button></li>`).join('')}</ul>`;
export const certs = () =>
  `<ul class="rows">${CERT.map(([u, t]) => `<li><a class="r" href="${u}" target="_blank" rel="noopener"><i class="tick"></i><span>${t}<small>Google Cloud on Coursera, December 2026. Check the certificate</small></span></a></li>`).join('')}</ul>`;
export const tools = () =>
  `<ul class="rows">${TOOLS.map((t, i) => `<li><button type="button" data-do="skill" data-arg="${i}"><i></i><span><b>${t.name}</b><small>${t.q}</small></span></button></li>`).join('')}</ul>`;
export const P = {
  about: () => ({
    title: `Hi, I'm ${NAME}.`,
    html: `${ABOUT.map(p => `<p>${p}</p>`).join('')}<div class="num"><div><b>${DONE.length}</b>fixes merged into<br>${word(PROJECTS)} projects, one of<br>them Kubernetes itself</div><div><b>${sum('fix')}</b>lines of fixes</div><div><b>${sum('test')}</b>lines of tests</div></div><h3>What I work with</h3><dl><dt>Languages</dt><dd>${WORK[0]}</dd><dt>Field</dt><dd>${WORK[1]}</dd><dt>Agents</dt><dd>${WORK[2]}</dd><dt>Also</dt><dd>${WORK[3]}</dd><dt>Home</dt><dd>Taiwan</dd></dl><h3>Three finished courses</h3>${certs()}<p><button class="act" type="button" data-do="things">Things I made</button><button class="act b" type="button" data-do="mail">Say hi</button></p>`,
  }),
  things: () => ({
    title: 'Things I made',
    lead: `${Word(DONE.length)} fixes in other people's projects, each one with a test.${WAIT.length ? ` ${Word(WAIT.length)} more ${WAIT.length === 1 ? 'is' : 'are'} in review.` : ''} And ${word(TOOLS.length)} skills for AI agents.`,
    html: `<div class="term" id="term"></div><h3>Fixes</h3>${rows(FIX)}<h3>Skills</h3>${tools()}<p class="fine">Outside, every fix is a lamp on the path. A new one makes the path longer.</p>`,
  }),
  questions: q => ({
    title: "Questions that won't leave me alone",
    html: `${rows(
      FIX.filter(f => f.q),
      { q: 1 },
    )}<h3>And yours?</h3><p>Write it down. It stays in this browser, and it will be on your flag when you walk into the unknown outside.</p><form class="field" id="askf"><input id="ask" maxlength="60" value="${esc(q || '')}" placeholder="Why does…" aria-label="Your question"><button class="act" style="margin:0">Keep it</button></form><p id="askok" class="fine" role="status"></p>`,
  }),
  fix: (f, o = {}) => ({
    title: f.q || f.short,
    lead: `<b>${f.name} ${f.pr}</b>${f.what ? ', ' + f.what : ''}`,
    html: `${f.play ? `<p><button class="act" type="button" data-do="${f.play[0]}">${f.play[1]}</button></p>` : ''}${f.q || f.cause ? story(f) : ''}${two(f)}${diff(f)}<p class="fine">${f.wait ? `This one is still in review${f.fix ? ': ' + size(f) : ''}. Its lamp outside blinks until it is done.` : `${size(f)}. ${f.when}.`} ${f.code.length ? NOTE : ''}</p><p><a class="act" href="${link(f)}" target="_blank" rel="noopener">${f.link[1]}</a>${f.more ? `<a class="act b" href="${SITE + f.more}" target="_blank" rel="noopener">The whole story</a>` : ''}${o.next ? `<button class="act b" type="button" data-do="nextlamp" data-arg="${o.next}">Next lamp</button>` : `<button class="act b" type="button" data-do="${o.back || 'things'}">All of them</button>`}</p>`,
  }),
  crew: () => ({
    title: 'My AI crew',
    lead: 'The yellow one outside is Why. The blue one here is How.',
    html: `<p>Why asks, How builds. That is how I work, too.</p><ul class="rows"><li><a class="r" href="#q" data-do="questions"><i></i><span><b>Ask.</b> Something does not add up in a field I don't know yet.<small>See the questions</small></span></a></li><li><a class="r" href="#t" data-do="things"><i></i><span><b>Build the answer with AI agents.</b> Claude Code every day, Codex CLI next to it.<small>See the fixes</small></span></a></li><li><a class="r" href="#l" data-do="things"><i></i><span><b>Test it.</b> A test that fails without the fix and passes with it.<small>${sum('test')} lines of tests for ${sum('fix')} lines of fixes</small></span></a></li><li><a class="r" href="#s" data-do="garden"><i></i><span><b>Keep the lesson.</b> If it is worth keeping, it becomes a skill, so the agent knows it next time.<small>Three of them grow under glass, over there</small></span></a></li></ul>`,
  }),
  skill: t => ({
    title: t.name,
    lead: t.kind[0].toUpperCase() + t.kind.slice(1),
    html: `<p style="font:23px/1.3 Hand;margin-top:4px">${t.q}</p><p>${t.d}</p><p>${`<a class="act" href="${t.url}" target="_blank" rel="noopener">Open it on GitHub</a>`}<button class="act b" type="button" data-do="nextskill" data-arg="${t.name}">Next plant</button></p>`,
  }),
  certs: () => ({
    title: 'Three finished courses',
    lead: 'Because the machines that AI runs on are a field I wanted to walk into.',
    html: certs(),
  }),
  books: n => ({
    title: 'How this place was made',
    html: `<p>There is no photo and no ready-made 3D model in this house. Every wall, cup and crater is written as code, with Claude Code as the building crew.</p><p>The ground is worked out from rules, with thousands of craters. The lamp light in this room was calculated point by point before you came. And the sky is real: ${n.toLocaleString('en')} stars, where they stand for somebody at 77 degrees north on the Moon.</p><h3>Not quite true</h3><p>The Earth looks about ten times bigger than it would. By day, your eyes would hardly see a star up here. And the Moon has no unfinished edge, as far as we know.</p><h3>With thanks to</h3><dl>${CREDITS.map(([k, t, u]) => `<dt>${k}</dt><dd>${a(u, t)}</dd>`).join('')}</dl><p class="fine">${a(RIGHTS, 'All licences')}</p>`,
  }),
  todo: (done, secret) => ({
    title: "While I'm out",
    lead: 'Small things to do on a Moon.',
    html: `<ul class="rows">${TODO.map(([k, t, go]) => `<li><button type="button" data-do="place" data-arg="${go}"><i class="${done[k] ? 'tick' : 'off'}"></i><span>${t}<small>${done[k] ? (typeof done[k] === 'string' ? esc(done[k]) : 'Done') : 'Take me there'}</small></span></button></li>`).join('')}</ul><p class="fine">${Object.keys(done).length} of ${TODO.length} done.${secret.length ? ` And something that is not on the list: ${secret.map(k => SECRET[k].toLowerCase()).join(', ')}.` : ' There are a few things that are not on the list.'}</p>`,
  }),
  mail: () => ({
    title: 'Say hi',
    lead: 'Found a question I would like? Tell me.',
    html: `<form id="mailf"><label class="vh" for="msg">Your message</label><div class="field"><textarea id="msg" placeholder="Hi Yu-Ting, …"></textarea></div><button class="act" type="submit">Put it in the rocket</button></form><p id="mailok" role="status"></p><h3>Or the short way</h3><dl><dt>Email</dt><dd><a href="mailto:${MAIL}">${MAIL}</a></dd><dt>GitHub</dt><dd>${a(ME, 'panyuti-ai')}</dd></dl><button class="act b" type="button" data-do="copymail">Copy the address</button>`,
  }),
  help: touch => ({
    title: 'How to move',
    html: touch
      ? `<div class="keys"><span>Drag</span><span>look around</span><span>Tap a thing</span><span>go there and use it</span><span>Tap the ground</span><span>walk there</span><span>Joystick</span><span>walk</span><span>Jump</span><span>hold it to jump higher</span><span>Two fingers</span><span>zoom</span><span>The two faces</span><span>take Mocha or the puppy with you, or send them home</span></div>${settings()}`
      : `<div class="keys"><span>Drag</span><span>look around</span><span>Click</span><span>use a thing, or walk to that spot</span><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span>walk, <kbd>Shift</kbd> faster</span><span>Mouse</span><span>turns your head while you walk, <kbd>Esc</kbd> gives it back</span><span><kbd>←</kbd><kbd>→</kbd></span><span>turn</span><span><kbd>Space</kbd></span><span>jump, hold it to jump higher</span><span><kbd>E</kbd></span><span>use the nearest thing</span><span><kbd>Tab</kbd></span><span>go through everything around you</span><span><kbd>L</kbd></span><span>lights</span><span><kbd>R</kbd></span><span>record</span><span><kbd>[</kbd><kbd>]</kbd></span><span>move the sun</span><span><kbd>G</kbd></span><span>borrow another planet's gravity</span><span><kbd>M</kbd></span><span>places</span><span><kbd>P</kbd></span><span>postcard</span><span><kbd>Z</kbd><kbd>X</kbd></span><span>take Mocha or the puppy with you, or send them home</span><span><kbd>V</kbd></span><span>both of them</span><span><kbd>H</kbd></span><span>hide everything except the Moon</span><span><kbd>1</kbd>–<kbd>${Math.min(9, LAMPS.length)}</kbd></span><span>jump to a lamp</span></div><p class="fine">A gamepad works, too. And some words do something when you just type them. Rubber ducks like rain.</p>${settings(true)}`,
  }),
};
const settings = keys =>
  `<p><button class="act b" type="button" data-do="arrive">See the arrival again</button></p><h3>Comfort</h3><p><label><input type="checkbox" id="calm"> Calm camera: no hopping, no flights</label></p>${keys ? '<p><label><input type="checkbox" id="steer"> The mouse turns your head while you walk</label></p>' : ''}<p><label for="sun">Where the sun stands</label><input type="range" id="sun" min="-1" max="1" step="0.01"></p>`;
export const places = map =>
  `<div class="plan">${map ? `<img class="map" src="${map}" alt="A map of the house and everything around it">` : ''}<div><h3>In the house</h3><ul class="go">${[
    ['desk', 'The desk'],
    ['egg', 'The egg chair'],
    ['garden', 'The glass garden'],
    ['bed', 'The bed'],
  ]
    .map(b => `<li><button type="button" data-do="place" data-arg="${b[0]}">${b[1]}</button></li>`)
    .join('')}</ul><h3>Outside</h3><ul class="go">${[
    ['porch', 'The porch'],
    ['chair', 'Chair and telescope'],
    ['lamp1', 'The path of lamps'],
    ['edge', 'The edge of the map'],
    ['rover', 'The rover'],
    ['golf', 'Golf'],
    ['helm', 'The wheel'],
    ['stand', 'Hammer and feather'],
    ['dish', 'The big dish'],
    ['rocket', 'The mail rocket'],
    ['duck', 'The duck'],
  ]
    .map(b => `<li><button type="button" data-do="place" data-arg="${b[0]}">${b[1]}</button></li>`)
    .join('')}</ul></div></div>`;
// the same facts as one plain page: works without 3D and without scripts
const picture = `<svg class="far" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#fff">${Array.from(
  { length: 70 },
  (_, i) => {
    const a = (i * 7919) % 1200,
      b = (i * 104729) % 170;
    return `<circle cx="${a}" cy="${b}" r="${(0.6 + ((i * 37) % 10) / 9).toFixed(1)}" opacity="${(0.35 + ((i * 53) % 10) / 17).toFixed(2)}"/>`;
  },
).join(
  '',
)}</g><circle cx="905" cy="66" r="27" fill="#2f7fd0"/><path d="M905 39a27 27 0 0 1 19 46q-11-3-13-14t-12-13 6-19z" fill="#eaf4ff" opacity=".75"/><path d="M0 178q150-26 330-8t330 6 300-12 240 8v60H0z" fill="#8d949e"/><path d="M0 196q220-22 470-6t420-2 310 4v40H0z" fill="#b9c0c8"/><g fill="#e9edf1"><rect x="196" y="120" width="118" height="66" rx="30"/><rect x="306" y="150" width="34" height="34" rx="6"/></g><circle cx="244" cy="152" r="17" fill="#ffd27a"/><g fill="#ffd27a">${[380, 440, 505, 575, 650, 730].map((x, i) => `<circle cx="${x}" cy="${178 - i}" r="${(4 - i * 0.4).toFixed(1)}"/>`).join('')}</g></svg>`;
export { NAME, ROLE, HERO, LINE, LOADING, LAMPS } from './data.js';
export const plain =
  () => `<main id="plain" tabindex="-1">${picture}<div class="wrap"><p id="nogl" role="status" hidden></p><header><h1>${NAME}</h1><p class="big">Software engineer in Taiwan. Go, JavaScript, Python. Kubernetes and networking.</p><p class="jump"><a href="#open-source">Open source</a><a href="#work">Work</a><a href="#contact">Contact</a><button type="button" id="back">Walk around on the Moon instead</button></p></header>${ABOUT.map(p => `<p>${p}</p>`).join('')}
<section id="open-source"><h2>Open source</h2><p id="fixes">${Word(DONE.length)} fixes merged into ${word(PROJECTS)} projects: ${sum('fix')} lines of fixes, ${sum('test')} lines of tests.${WAIT.length ? ` ${Word(WAIT.length)} more in review.` : ''}</p>${FIX.map(f => `<details id="${f.id}"><summary><span><b>${f.name} ${f.pr}</b> <i class="${f.wait ? 'w' : ''}">${f.wait ? 'in review' : 'merged'}</i><br>${strip(f.short)}</span></summary>${f.q ? `<p class="q">${f.q}</p>` : ''}${f.cause ? `<p>${f.cause}</p>` : ''}${f.did ? `<p>${f.did} ${f.extra}</p>` : ''}${diff(f)}<p>${f.wait && !f.fix ? '' : size(f) + '. '}${f.wait ? 'Still in review.' : f.when + '.'} <a href="${link(f)}">${f.link[1]}</a>${f.more ? `, <a href="${SITE + f.more}">the whole story</a>` : ''}</p></details>`).join('')}<p class="fine">${NOTE}</p></section>
<section id="work"><h2>Work</h2><dl><dt>Languages</dt><dd>${WORK[0]}</dd><dt>Field</dt><dd>${WORK[1]}</dd><dt>Agents</dt><dd>${WORK[2]}</dd><dt>Also</dt><dd>${WORK[3]}</dd><dt>Studies</dt><dd>${SCHOOL.field}, ${SCHOOL.name} (${SCHOOL.end})</dd></dl><h3>Skills for AI agents</h3><ul>${TOOLS.map(t => `<li><a href="${t.url}">${t.name}</a>, ${t.kind}. ${t.d}</li>`).join('')}</ul><h3>Courses, Google Cloud on Coursera, December 2026</h3><ul>${CERT.map(([u, t]) => `<li><a href="${u}">${t}</a></li>`).join('')}</ul></section>
<section id="contact"><h2>Contact</h2><dl><dt>Email</dt><dd><a href="mailto:${MAIL}">${MAIL}</a></dd><dt>GitHub</dt><dd><a href="${ME}">panyuti-ai</a></dd></dl></section><footer class="fine"><p>Built with Claude Code. ${CREDITS.map(([k, t, u]) => `${k}: <a href="${u}">${t}</a>.`).join(' ')} <a href="${RIGHTS}">All licences</a>.</p></footer></div></main>`;
