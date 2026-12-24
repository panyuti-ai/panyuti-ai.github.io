// A small server that behaves like GitHub Pages: the live site at /, the Moon at /moon/.
//   const { pages } = require('./pages.js'); const s = await pages({ kbps, lose, late }); s.base, s.close(), s.log
//   npm start, or: node test/pages.js [port]      to look at it by hand
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  zlib = require('zlib'),
  crypto = require('crypto');
const SITE = path.join(__dirname, '../..'),
  MOON = path.join(SITE, 'moon');
const TYPE = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/vnd.microsoft.icon',
  '.woff2': 'font/woff2',
};
const SMALL = /\.(html|js|json|svg|txt|css)$/;

exports.pages = (o = {}) =>
  new Promise(ok => {
    const log = [];
    const s = http.createServer(async (q, r) => {
      const url = decodeURIComponent(q.url.split(/[?#]/)[0]),
        t0 = Date.now(),
        end = (code, head, body = '') => {
          log.push({ url: q.url, code, size: body.length, at: t0 });
          r.writeHead(code, head);
          r.end(body);
        };
      if (url === '/moon') return end(301, { location: '/moon/' });
      if (o.lose?.test(q.url)) {
        log.push({ url: q.url, code: 0, size: 0, at: t0 });
        return q.socket.destroy();
      }
      const inMoon = url.startsWith('/moon/'),
        dir = inMoon ? MOON : SITE;
      let f = path.join(dir, inMoon ? url.slice(6) : url);
      if (url.endsWith('/')) f = path.join(f, 'index.html');
      if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory())
        return end(404, { 'content-type': TYPE['.html'] }, '<!DOCTYPE html><title>Site not found</title><h1>404</h1>');
      let b = fs.readFileSync(f);
      if (o.change) b = o.change(url, b) ?? b;
      const tag = '"' + crypto.createHash('md5').update(b).digest('hex').slice(0, 16) + '"',
        head = {
          'content-type': TYPE[path.extname(f)] || 'application/octet-stream',
          'cache-control': 'max-age=600',
          etag: tag,
          'access-control-allow-origin': '*',
        };
      if (q.headers['if-none-match'] === tag) return end(304, head);
      if (SMALL.test(f) && /gzip/.test(q.headers['accept-encoding'] || '')) {
        b = zlib.gzipSync(b);
        head['content-encoding'] = 'gzip';
        head.vary = 'Accept-Encoding';
      }
      head['content-length'] = b.length;
      if (o.late) await new Promise(k => setTimeout(k, o.late));
      if (!o.kbps) return end(200, head, b);
      // a slow line, shared by everything that is on the way
      log.push({ url: q.url, code: 200, size: b.length, at: t0 });
      r.writeHead(200, head);
      for (let i = 0; i < b.length; i += 8192) {
        const p = b.subarray(i, i + 8192);
        s.free = Math.max(s.free || 0, Date.now()) + (p.length * 8) / o.kbps;
        await new Promise(k => setTimeout(k, s.free - Date.now()));
        if (r.destroyed) return;
        r.write(p);
      }
      r.end();
    });
    s.listen(o.port || 0, '127.0.0.1', () => {
      const root = `http://127.0.0.1:${s.address().port}/`;
      ok({
        root,
        base: root + 'moon/',
        log,
        close: () => {
          s.closeAllConnections?.();
          s.close();
        },
      });
    });
  });
if (require.main === module) exports.pages({ port: +process.argv[2] || 8080 }).then(s => console.log(s.base));
