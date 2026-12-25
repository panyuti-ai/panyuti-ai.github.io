// Drawing programs that Windows cannot translate, found on any computer.   node test/windows.js [address]
//
// On Windows every browser translates the drawing programs for Direct3D, and some things have no translation. Looking up a shadow in
// a vertex program works with texture(), but not with textureLod() or textureGrad(). Then the whole picture is lost. The browsers
// know about it: "Missing the SampleCmp instruction in vertex shaders", https://issues.angleproject.org/issues/40096368
const { chromium } = require('playwright'),
  { ONE } = require('./where.js');

// which calls in this program have no translation?
function untranslatable(kind, text) {
  if (kind !== 'vertex') return [];
  const code = text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*/g, ''),
    shadows = new Set();
  for (const [, names] of code.matchAll(/\bsampler\w*Shadow\s+([\w\s,[\]]+?)(?=[;)]|,\s*(?:in|out|inout|const|highp|mediump|lowp|\w+)\s+\w)/g))
    for (const n of names.split(',')) shadows.add(n.trim().replace(/\[.*/, ''));
  return [...code.matchAll(/\btexture(?:Proj)?(?:Lod|Grad)(?:Offset)?\s*\(\s*(\w+)/g)].filter(m => shadows.has(m[1])).map(m => m[0] + '…');
}

(async () => {
  const fail = [],
    ok = (n, v, more = '') => {
      console.log(v ? 'ok   ' : 'WRONG', n, more);
      if (!v) fail.push(n);
    };
  // does this test see what it should see?
  const see = (kind, text) => untranslatable(kind, text).length;
  ok('a shadow with textureLod in a vertex program', see('vertex', 'uniform highp sampler2DShadow a, sh; void main(){ float k = textureLod( sh, p, 0.); }') === 1);
  ok('also when it is handed to a function', see('vertex', 'float f(sampler2DShadow s,vec3 q){ return textureGrad(s,q,d,d); } void main(){}') === 1);
  ok('texture() is fine', see('vertex', 'uniform sampler2DShadow sh; void main(){ float k=texture(sh,p); }') === 0);
  ok('a picture is no shadow', see('vertex', 'uniform sampler2DShadow sh; uniform sampler2D t; void main(){ vec4 k=textureLod(t,p,0.); /* textureLod(sh */ }') === 0);
  ok('other programs may do it', see('fragment', 'uniform sampler2DShadow sh; void main(){ float k=textureLod(sh,p,0.); }') === 0);

  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => {
    localStorage.setItem('moon.been', '1');
    window.programs = [];
    const { shaderSource } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.shaderSource = function (s, text) {
      window.programs.push([this.getShaderParameter(s, this.SHADER_TYPE) === this.VERTEX_SHADER ? 'vertex' : 'fragment', text]);
      return shaderSource.call(this, s, text);
    };
  });
  await p.goto(process.argv[2] || ONE);
  await p.waitForFunction(() => window.moon?.m === 'walk' && !document.querySelector('#load:not(.gone)'), null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const all = await p.evaluate(() => window.programs),
    wrong = all.flatMap(([kind, text]) => untranslatable(kind, text));
  ok(`${all.length} programs, all of them can be translated for Windows`, all.length > 80 && !wrong.length, [...new Set(wrong)].join(' '));
  await b.close();
  console.log(fail.length ? 'FAILED: ' + fail.join(', ') : 'all good');
  process.exit(fail.length ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.stack.slice(0, 900));
  process.exit(1);
});
