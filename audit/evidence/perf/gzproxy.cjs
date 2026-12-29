// Local stand-in for production nginx gzip: proxies to the app and gzips text responses.
const http = require('http'); const zlib = require('zlib');
const [listen, target] = process.argv.slice(2).map(Number);
http.createServer((req, res) => {
  const up = http.request({ host: '127.0.0.1', port: target, path: req.url, method: req.method, headers: { ...req.headers, host: 'localhost' } }, (r) => {
    const type = r.headers['content-type'] || ''; const gz = /text|javascript|json|css|xml|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '') && !r.headers['content-encoding'];
    const h = { ...r.headers }; if (gz) { delete h['content-length']; h['content-encoding'] = 'gzip'; h['vary'] = 'Accept-Encoding'; }
    res.writeHead(r.statusCode, h); (gz ? r.pipe(zlib.createGzip({ level: 6 })) : r).pipe(res);
  });
  up.on('error', () => { res.writeHead(502); res.end(); }); req.pipe(up);
}).listen(listen, () => console.log('gzip proxy', listen, '->', target));
