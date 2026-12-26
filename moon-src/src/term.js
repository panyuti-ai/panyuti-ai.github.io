// The small terminal in the laptop. What you type is also on the screen in the room.
import { FIX, LAMPS, DONE, WAIT, TOOLS, MAIL, NAME, SCHOOL, FREE, TALK, sum } from './data.js';
import { esc, el } from './ui.js';
import { taipei } from './indoors.js';
const strip = s => s.replace(/<[^>]+>/g, '');
export class Term {
  constructor(app) {
    this.a = app;
    this.hist = [];
    this.log = [
      ['c', '$ whoami'],
      ['w', 'yu-ting pan'],
      ['c', '$ ls curious/'],
      ['k', 'networks  kubernetes  ai-agents  ???'],
      ['', 'Type help, or just click around.'],
    ];
  }
  // own: this one stands on the desktop of the laptop, and helps you to know the person
  mount(box, own) {
    if (!box) return;
    this.own = own;
    this.box = box;
    box.innerHTML =
      '<div></div><form><span class="c" aria-hidden="true">$</span><input aria-label="Type a command, for example help" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send"></form>';
    this.out = box.firstElementChild;
    const f = box.lastElementChild,
      i = (this.input = f.querySelector('input'));
    this.log.forEach(l => this.draw(l));
    f.onsubmit = e => {
      e.preventDefault();
      const v = i.value.trim();
      i.value = '';
      this.run(v);
    };
    box.onclick = e => {
      if (!e.target.closest('a') && !String(getSelection())) i.focus({ preventScroll: true });
    };
    i.onkeydown = e => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        this.at = Math.max(0, Math.min(this.hist.length, (this.at ?? this.hist.length) + (e.key === 'ArrowUp' ? -1 : 1)));
        i.value = this.hist[this.at] || '';
      }
      if (e.key === 'Tab' && i.value) {
        const w = i.value.split(' '),
          p = w.pop(),
          m = [...Object.keys(CMD), ...FIX.map(f => f.id), ...TOOLS.map(t => t.name)].find(x => p && x.startsWith(p));
        if (m) {
          e.preventDefault();
          i.value = [...w, m].join(' ');
        }
      }
    };
    box.scrollTop = 1e6;
  }
  draw([k, t, html]) {
    if (!this.out?.isConnected) return;
    const p = el(`<p class="${k}"></p>`);
    if (html) p.innerHTML = t;
    else p.textContent = t;
    this.out.append(p);
    this.box.scrollTop = 1e6;
  }
  // room: a shorter way to say it, for the small screen on the desk
  put(t, k = '', html, room) {
    this.log.push([k, t, html]);
    if (this.log.length > 120) this.log.shift();
    this.draw([k, t, html]);
    const s = room ?? (html ? strip(t) : t),
      I = this.a.inside;
    for (const l of s.split('\n')) I.lines.push([k || 'x', l]);
    I.lines = I.lines.slice(-9);
    I.screen();
  }
  async run(v) {
    const I = this.a.inside;
    if (I.lines.length && I.lines[I.lines.length - 1][1] === '$ ') I.lines.pop();
    this.put('$ ' + v, 'c');
    if (v) {
      this.hist.push(v);
      this.at = undefined;
      const [c, ...r] = v.split(/\s+/),
        f = CMD[c.toLowerCase()] || MORE[c.toLowerCase()];
      this.a.snd.fx('click');
      if (/^k(ubectl)?$/i.test(c) && /^(scale|delete|rollout|set)$/i.test(r[0])) await this.a.outside.helm.peek();
      if (f) await f(this, r.join(' ').toLowerCase(), r);
      else this.put(`${c}: not found. Good, something to be curious about. Try help.`);
    }
    I.lines.push(['c', '$ ']);
    I.lines = I.lines.slice(-9);
    I.screen();
  }
}
const find = n => FIX.find(f => f.id === n || f.pr === n || f.pr === '#' + n || f.name.toLowerCase() === n),
  CMD = {
    help: t =>
      t.put(
        (t.own
          ? 'whoami   who lives here\nschool   what I studied\nhobbies  what I do when nobody asks\nspeak    languages\nopen     open a program, for example: open photos\nping     ping earth\nlights   lights on, lights off\nmusic    put on a record\nmail     say hi\nexit     close the laptop\nclear    wipe the screen'
          : 'whoami   who lives here\nls       what is here\nopen     open something, for example: open kueue\ngit      git log: every fix, newest first\nping     ping earth\nlights   lights on, lights off\nsun      move the sun: sun up, sun down\ngravity  borrow some: gravity 9.81\nmusic    put on a record\nmail     say hi\nkubectl  steer the small houses outside, for example: kubectl get pods\ngo       go outside\nclear    wipe the screen'),
      ),
    school: t => {
      t.put(SCHOOL.name, 'w');
      t.put(`${SCHOOL.degree}, ${SCHOOL.field}, ${SCHOOL.end}`);
    },
    hobbies: t => FREE.forEach(f => t.put('- ' + f[1])),
    speak: t => TALK.forEach(([h, l]) => t.put(`${h}  ${l}`)),
    whoami: t => {
      t.put('yu-ting pan', 'w');
      t.put('Software engineer in Taiwan. Likes walking into unknown fields.');
    },
    ls: (t, a) =>
      t.put(
        a.startsWith('cur')
          ? 'networks  kubernetes  ai-agents  ???'
          : a.startsWith('fix')
            ? FIX.map(f => f.id).join('  ')
            : a.startsWith('sk')
              ? TOOLS.map(x => x.name).join('  ')
              : 'fixes/  skills/  curious/  questions.md  mail',
        'k',
      ),
    open: (t, a, r) => {
      const f = find(a),
        s = TOOLS.findIndex(x => x.name === a);
      if (t.own && t.a.laptop.find(a)) return;
      if (f) return setTimeout(() => t.a.act('fix', f.id), 250);
      if (s >= 0) return setTimeout(() => t.a.act('skill', s), 250);
      if (/quest/.test(a)) return t.a.act('questions');
      if (/mail/.test(a)) return t.a.mail();
      t.put(a ? `No ${a} here. Try: ls fixes` : 'Open what? Try: open kueue');
    },
    git: (t, a) => {
      if (!/^log/.test(a))
        return t.put(/^blame/.test(a) ? 'Everybody. That is why there are tests.' : /^push/.test(a) ? 'Tests first.' : 'Try: git log');
      for (const f of [...LAMPS].reverse())
        t.put(`<span class="k">${f.pr}</span> ${esc(f.name)}: ${esc(strip(f.short))} ${f.wait ? '(in review)' : f.when}`, '', true);
      t.put(`${DONE.length} merged, ${sum('fix')} lines of fixes, ${sum('test')} lines of tests, ${WAIT.length} in review`);
    },
    ping: async (t, a) => {
      const S = t.a.snd;
      if (a && !/earth|home|taiwan|taipei/.test(a)) return t.put(`ping: ${a}: nobody there. Try: ping earth`);
      t.put('PING earth: 56 data bytes, at the speed of light');
      for (let i = 1; i <= 2; i++) {
        S.fx('ping');
        await new Promise(r => setTimeout(r, 2563));
        S.fx('pong');
        t.put(`64 bytes from earth: seq=${i} time=${(2562.4 + Math.random() * 1.4).toFixed(1)} ms`);
      }
      t.put('2 sent, 2 received, 0% lost. Light is not faster than that.');
    },
    lights: (t, a) => {
      t.a.inside.light(/off/.test(a) ? false : /on/.test(a) ? true : undefined);
      t.put(t.a.inside.lights ? 'The lights are on.' : 'The lights are off. Look outside.');
    },
    sun: (t, a) => {
      const s = t.a.sc,
        to = /down|night|off/.test(a)
          ? 0
          : /up|day|on|morning/.test(a)
            ? -0.72
            : /evening/.test(a)
              ? 0.72
              : Math.abs(s.t) < 0.2
                ? -0.72
                : 0;
      t.a.sunTo(to, 3.2);
      t.put(to ? 'Good morning. This one takes two weeks.' : 'Good night. This one takes two weeks.');
    },
    gravity: (t, a) => {
      const g = Math.min(40, Math.max(0.05, parseFloat(a) || 1.62));
      t.a.P.g = g;
      t.put(`Gravity is ${g} m/s² now.${g === 1.62 ? ' That is the Moon.' : ' Close this and jump.'}`);
    },
    music: t => {
      t.a.inside.record();
      t.put('♪');
    },
    mail: t => setTimeout(() => t.a.mail(), 200),
    go: t => {
      t.put('Helmet first.');
      setTimeout(() => t.a.goOut(), 350);
    },
    clear: t => {
      t.log = [];
      t.out.textContent = '';
      t.a.inside.lines = [];
    },
  },
  MORE = {
    date: t =>
      t.put(
        `${taipei({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })} in Taipei. Here: still morning.`,
      ),
    sudo: t => t.put('No boss up here. But you only weigh one sixth.'),
    exit: t => (t.own ? t.a.laptop.close() : t.a.ui.close()),
    pwd: t => t.put('/moon/77-north/home'),
    cd: (t, a) => (/out|door|\.\./.test(a) ? CMD.go(t) : t.put('Use your feet. Close this and press W.')),
    cat: (t, a) => (/quest/.test(a) ? FIX.filter(f => f.q).forEach(f => t.put('- ' + strip(f.q))) : t.put('No cats on the Moon yet.')),
    why: t => {
      t.put('Good question.');
      t.a.outside?.why?.say?.('Good question.');
    },
    rm: t => t.put('No. Somebody lives here.'),
    vim: t => t.put('You are in. Nobody has ever found the way out.'),
    emacs: t => t.put('It would fit, with one sixth of the gravity.'),
    // the houses outside listen to these
    kubectl: (t, a, r) => {
      for (const [s, k, room] of t.a.outside.helm.kubectl(r)) t.put(s, k, false, room);
    },
    k: (t, a, r) => MORE.kubectl(t, a, r),
    kubeadm: async (t, a) => {
      const wait = ms => new Promise(r => setTimeout(r, ms)),
        p = /--patches/.test(a),
        at = p ? '127.0.0.2:10300' : '127.0.0.1:10248';
      if (!/^init/.test(a))
        return t.put(
          /^reset/.test(a)
            ? 'No. Somebody lives here.'
            : /^join/.test(a)
              ? 'One Moon is enough for this house.'
              : 'Try: kubeadm init --patches patches/',
        );
      t.put(
        '[wait-control-plane] Waiting for the kubelet to boot up the control plane as static Pods from directory "/etc/kubernetes/manifests"',
        '',
        false,
        '[wait-control-plane] Waiting…',
      );
      await wait(420);
      t.put(
        `[kubelet-check] Waiting for a healthy kubelet at http://${at}/healthz. This can take up to 4m0s`,
        '',
        false,
        `[kubelet-check] ${at}`,
      );
      t.a.snd.fx('ping');
      await wait(501);
      t.a.snd.fx('pong');
      t.put('[kubelet-check] The kubelet is healthy after 501.3ms', 'k', false, '[kubelet-check] healthy');
      if (p) {
        t.put(
          'The patch moved the health check to another address. Before #145202, this step still asked 127.0.0.1:10248, for four minutes, and gave up.',
          '',
          false,
          'That was #145202.',
        );
        t.put('To see it happen: open kubeadm', 'w');
      } else t.put('Now with a patch: kubeadm init --patches patches/', 'w');
    },
    helm: t => {
      t.put('Hands on the wheel.');
      setTimeout(() => t.a.place('helm'), 400);
    },
    docker: t => t.put('The boxes are outside. Try: kubectl get pods'),
    chaos: t => {
      t.put('You asked for it.');
      t.a.outside.helm.chaos();
    },
    borg: t => {
      t.put('Resistance is futile.');
      t.a.outside.helm.borg();
    },
    hello: t => t.put('Hello, person from Earth.'),
    hi: t => t.put('Hi. Nice that you came all the way up.'),
    neofetch: t =>
      t.put(
        'OS       Moon, 77 degrees north\nHost     one small round house\nUptime   29.5 days (that is one day)\nShell    glass\nCPU      two robots, Why and How',
        'k',
      ),
    make: (t, a) => t.put(/tea/.test(a) ? (t.a.inside.tea(), 'Kettle is on.') : 'make: tea, coffee or a mistake?'),
    curl: t => t.put('Everything is already here. Look around.'),
    traceroute: t => t.put('1  window   0.1 ms\n2  nothing  384,400 km\n3  earth    1281 ms', 'k'),
  };
