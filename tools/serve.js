/* Tiny static server for development (no dependencies): node tools/serve.js [port=8080]
   then open http://localhost:8080 . Serves the folder the tools/ directory lives in. */
var http = require('http'), fs = require('fs'), path = require('path'), url = require('url');
var ROOT = path.join(__dirname, '..'), PORT = +(process.argv[2] || 8080);
var TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };
http.createServer(function (req, res) {
  var p = decodeURIComponent(url.parse(req.url).pathname), file = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (file.indexOf(ROOT) !== 0) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, function (err, body) {
    if (err) { res.writeHead(404); return res.end('Not found: ' + p); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  });
}).listen(PORT, function () { console.log('LUNIX ISEKAI WORLD — http://localhost:' + PORT + '  (Ctrl+C to stop)'); });
