// does every drawing program fit into what real graphics cards and phones allow?
const { open } = require('./t.js');
(async () => {
  const t = await open({ w: 480, h: 270 });
  const r = await t.ev(() => {
    const g = moon.sc.r.getContext(),
      L = {};
    for (const k of [
      'MAX_TEXTURE_IMAGE_UNITS',
      'MAX_VERTEX_TEXTURE_IMAGE_UNITS',
      'MAX_COMBINED_TEXTURE_IMAGE_UNITS',
      'MAX_VARYING_VECTORS',
      'MAX_FRAGMENT_UNIFORM_VECTORS',
      'MAX_VERTEX_UNIFORM_VECTORS',
      'MAX_VERTEX_ATTRIBS',
      'MAX_TEXTURE_SIZE',
      'MAX_SAMPLES',
      'MAX_ELEMENTS_INDICES',
    ])
      L[k] = g.getParameter(g[k]);
    const S = new Set([g.SAMPLER_2D, g.SAMPLER_CUBE, g.SAMPLER_3D, g.SAMPLER_2D_SHADOW, g.SAMPLER_2D_ARRAY, g.SAMPLER_CUBE_SHADOW]),
      out = [];
    for (const p of moon.sc.r.info.programs) {
      const P = p.program,
        n = g.getProgramParameter(P, g.ACTIVE_UNIFORMS),
        [f, v] = g
          .getAttachedShaders(P)
          .sort((a, b) => (g.getShaderParameter(b, g.SHADER_TYPE) === g.FRAGMENT_SHADER ? 1 : -1))
          .map(s => g.getShaderSource(s));
      let sf = 0,
        sv = 0,
        vec = 0;
      for (let i = 0; i < n; i++) {
        const u = g.getActiveUniform(P, i),
          nm = u.name.replace(/\[.*/, ''),
          used = q => new RegExp('\\b' + nm + '\\b').test(q.replace(new RegExp('uniform[^;]*\\b' + nm + '\\b[^;]*;', 'g'), ''));
        if (S.has(u.type)) {
          if (used(f)) sf += u.size;
          if (used(v)) sv += u.size;
        } else vec += u.size * (u.type === g.FLOAT_MAT4 ? 4 : u.type === g.FLOAT_MAT3 ? 3 : 1);
      }
      const at = g.getProgramParameter(P, g.ACTIVE_ATTRIBUTES),
        va = new Set(
          [...v.matchAll(/^\s*(?:flat\s+)?(?:varying|out)\s+(?:highp\s+|mediump\s+)?(\w+)\s+([^;]+);/gm)].flatMap(m =>
            m[2].split(',').map(s => s.trim()),
          ),
        ).size;
      out.push({ name: p.name || p.type, sf, sv, vec, at, va, size: f.length });
    }
    return { L, out };
  });
  console.log(JSON.stringify(r.L));
  const m = k => Math.max(...r.out.map(o => o[k]));
  console.log(
    'most pictures in a pixel program',
    m('sf'),
    '| in a point program',
    m('sv'),
    '| most numbers',
    m('vec'),
    '| most point values',
    m('at'),
    '| most handed over',
    m('va'),
  );
  r.out
    .sort((a, b) => b.sf - a.sf)
    .slice(0, 8)
    .forEach(o => console.log(JSON.stringify(o)));
  await t.b.close();
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});
