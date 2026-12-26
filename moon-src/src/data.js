// Everything the house says. moon/facts.json: true things about the work (one entry = one more lamp, one more line, one more row).
// The sentences below belong to the house and can be changed freely.
import own from '../../moon/facts.json';
// moon/facts.json is also online: change it there and the whole Moon follows, without building anything.
// when that file is missing or cannot be read, the copy that was built in is used
const F = { ...own, ...globalThis.FACTS };
const day = s => (s && Date.parse(s + ' UTC')) || Infinity;
// a new fix needs only: repo, pr, short, when, fix, test. everything else is worked out here or left out on the page.
// { "repo": "kubernetes/kubernetes", "pr": 144732, "short": "What was wrong, in one sentence.", "when": "3 January 2027", "fix": 3, "test": 68 }
const known = {};
for (const { repo, name, what, stars } of [...F.fix].reverse()) if (name) known[repo] = { name, what, stars };
const fill = f => {
  const n = String(f.pr).replace(/\D/g, ''),
    base = f.repo.split('/').pop(),
    k = known[f.repo];
  return {
    id: `${base}-${n}`.toLowerCase(),
    name: base,
    what: '',
    ...k,
    fix: 0,
    test: 0,
    cause: '',
    did: '',
    extra: '',
    bad: '',
    good: '',
    code: [],
    link: [`${f.repo}/pull/${n}`, `Pull request #${n}`],
    short: `A fix in ${f.name || k?.name || base}.`,
    ...f,
    pr: '#' + n,
    wait: !!f.wait || !f.when,
  };
};
export const FIX = F.fix.map(fill),
  TOOLS = F.tools,
  CERT = F.cert,
  MAIL = F.mail,
  WORK = F.work,
  SCHOOL = F.school,
  NOTE = F.note,
  DESC = F.desc,
  SITE = 'https://panyuti-ai.github.io/',
  RIGHTS = (WEB ? '' : SITE) + 'moon/licenses.txt',
  GH = 'https://github.com/',
  ME = GH + 'panyuti-ai';
export const LAMPS = [...FIX].sort((a, b) => day(a.when) - day(b.when)),
  DONE = FIX.filter(f => !f.wait),
  WAIT = FIX.filter(f => f.wait),
  sum = k => DONE.reduce((s, f) => s + f[k], 0),
  PROJECTS = new Set(DONE.map(f => f.repo)).size;
const words = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
];
export const word = n => words[n] || String(n),
  Word = n => {
    const w = word(n);
    return w[0].toUpperCase() + w.slice(1);
  };
export const NAME = 'Yu-Ting Pan',
  ROLE = 'Software engineer, Taiwan',
  HERO = ['Far from everything.', 'Close to the question.'],
  LINE = "I like walking into a field I don't know yet.";
export const ABOUT = [
  "I like walking into a field I don't know yet. When a question won't leave me alone, I build the answer with AI agents: Claude Code every day, Codex CLI next to it.",
  'When the lesson is worth keeping, I turn it into a skill so the agent knows it next time.',
];
// what is on the desktop of the laptop. it is only about the person who lives here
export const FREE = [
  ['film', 'Watching films', 'Lights off, please.', 'light', 'Turn the lights off'],
  ['pad', 'Playing games', 'There is one on this laptop.', 'lander', 'Play it'],
  ['two', 'Going out with friends', 'That part needs the Earth.', 'photos', 'Who is here right now?'],
  ['alone', 'Sometimes, just being alone and thinking', 'There is a chair for that here.', 'egg', 'Take me there'],
];
export const TALK = [
  ['你好', 'Chinese', 'my first language'],
  ['Hello', 'English', 'what this Moon is written in'],
];
export const PHOTOS = [
  ['home', 'Home, seen from home', 'The white dot is Taiwan.'],
  ['both', 'Who else lives here', 'Puppy on the left, Mocha on the right.'],
  ['mocha', 'Mocha', 'Comes when you press Z. Sometimes.'],
  ['puppy', 'Puppy', 'Comes when you press X. Always.'],
  ['chair', 'My thinking chair', 'It hangs, and it is very quiet.'],
  ['house', 'The house', 'Someone left the light on.'],
];
export const INTRO = ['384,400 km from Earth,', 'someone left the light on.'];
// what the loading screen says, and from which point on
export const LOADING = [
  [0, 'Packing light…'],
  [0.1, 'Smoothing the craters…'],
  [0.6, 'Hanging up the stars…'],
  [0.9, 'Turning on the light…'],
];
export const TODO = [
  ['sit', 'Sit in the egg chair and do nothing for ten seconds', 'egg'],
  ['music', 'Put on a record', 'record'],
  ['dark', 'Turn the lights off and look out of the window', 'switch'],
  ['jump', 'Jump higher than the best jump on Earth, 2.45 m', 'out'],
  ['ping', 'Ping the Earth and wait for the answer', 'dish'],
  ['drop', 'Drop a hammer and a feather', 'stand'],
  ['golf', 'Hit a golf ball further than in 1971', 'golf'],
  ['helm', 'Pop a small house and see who notices', 'helm'],
  ['drive', 'Fly over a crater with the rover', 'rover'],
  ['map', 'Step onto ground that nobody has drawn yet', 'edge'],
  ['birth', 'Find the starlight from the year you were born', 'chair'],
  ['star', 'Draw your own constellation', 'chair'],
  ['mail', 'Send a rocket', 'rocket'],
];
export const SECRET = {
  roof: 'Stood on the roof',
  duck: 'Explained a bug to the duck',
  swing: 'Found the swing',
  rain: 'Made it rain ducks',
  wave: 'Knocked on the window',
  chaos: 'Popped every small house at once',
  borg: 'Met the Borg',
};
export const CREDITS = [
  [
    'Milky Way',
    'NASA/Goddard Space Flight Center Scientific Visualization Studio, “Deep Star Maps 2020”, with data from Hipparcos, Tycho-2 and ESA Gaia',
    'https://svs.gsfc.nasa.gov/4851',
  ],
  ['Earth', 'NASA Blue Marble and night lights pictures, from the three-globe project (MIT)', 'https://github.com/vasturiano/three-globe'],
  [
    'Star places, colours and distances',
    'HYG Database by David Nash (CC BY-SA 4.0), from the Hipparcos catalogue',
    'https://github.com/astronexus/HYG-Database',
  ],
  ['Constellation lines', 'd3-celestial by Olaf Frohn (BSD 3-Clause)', 'https://github.com/ofrohn/d3-celestial'],
  ['Drawing in 3D', 'three.js (MIT)', 'https://threejs.org'],
  ['Mocha and the puppy', 'Built with code in Blender', 'https://www.blender.org'],
  [
    'Letters',
    'Shantell Sans, B612 (made for aircraft cockpits), B612 Mono and LXGW WenKai TC, all under the SIL Open Font License',
    'https://openfontlicense.org',
  ],
];
export const TALES = {
  Lyr: 'The bright one is Vega. In Taiwan she is Zhinü, the Weaver Girl.',
  Aql: 'The bright one is Altair: Niulang, the Cowherd. The Milky Way keeps him and Vega apart.',
  Cyg: 'The Swan flies along the Milky Way, right between the Weaver Girl and the Cowherd. One night a year, magpies build them a bridge.',
  UMa: 'The Big Dipper. Follow the two stars at the end of the bowl and you find Polaris.',
  UMi: 'Polaris sits at the end of the tail. It shows north on the Earth, but not on the Moon.',
  Dra: 'The Dragon keeps a secret: the sky of the Moon turns around a point in here, and not around Polaris.',
  Sgr: 'Behind this one is the middle of our galaxy, about 26,000 light-years away.',
  Boo: 'The orange one is Arcturus. Follow the handle of the Big Dipper and you will always find it.',
  Vir: 'The bright blue one is Spica. It is really two stars, very close together.',
  Cas: 'Five stars. A W, or an M, as you like.',
  CrB: 'Half a ring of stars: the Northern Crown.',
  Peg: 'The big square is the body of the flying horse.',
  And: 'Next to these stars is another galaxy. It is the farthest thing most people ever see with their own eyes.',
  Leo: 'The Lion is just coming up over the hills.',
  Oph: 'The Sun walks through this one, too. It still did not make it into the horoscopes.',
  Del: 'Small, but it really looks like a dolphin.',
};
// what Why asks on the way, and what How would answer
export const WHY = [
  ['Why is the sky black, even with the sun up?', 'No air. On Earth the air spreads the blue light over the whole sky.'],
  ['Why does the Earth never go down here?', 'The Moon always shows the Earth the same side. So from here, the Earth stays in one place.'],
  ['Why is it so quiet?', 'Sound needs something to travel through. There is nothing out here.'],
  ['Why do our footprints stay?', 'No wind and no rain. They can stay for millions of years.'],
  ['Why do the stars not twinkle?', 'Moving air makes them twinkle. See above.'],
  ['Why is the sun always so low?', 'We are far up north, at 77 degrees.'],
  ['Why do you walk so funny?', 'You weigh one sixth. Your legs still think you weigh six.'],
  ['Why is one day so long?', 'The Moon turns very slowly. From noon to noon it takes 29.5 Earth days.'],
];
// what he asks at the wheel
export const KUBE = [
  [
    'Why does it have seven spokes?',
    'Before it had a name, Kubernetes was “Project Seven of Nine”, after somebody in Star Trek. Its logo still has seven sides.',
  ],
  ['Why do people write K8s?', 'Count the letters between the K and the s.'],
  ['Why is it called Kubernetes?', 'It is Greek for the person who steers the ship.'],
  [
    'Why do the little lights fly over there?',
    'They ask every house: are you well? One fix by the person who lives here is about exactly this question.',
  ],
];
export const DUCK = [
  ['What should it do?', 'It should…'],
  ['And what does it do?', 'But it…'],
  ['What did you change last?', 'Yesterday I…'],
  ['Which line did you never check, because it cannot be that one?', 'Well, there is…'],
];
