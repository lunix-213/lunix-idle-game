/* Builds dist/LUNIX-ISEKAI-WORLD.html: one self-contained file with the stylesheet, every script and
   all images (as data URIs) inlined, so the game runs from a single file without a server.
   Usage: node tools/build.js   (no dependencies) */
var fs = require('fs'), path = require('path');
var ROOT = path.join(__dirname, '..');
var DIST = path.join(ROOT, 'dist');
var html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
var count = { scripts: 0, images: 0 }, i, files, keys;

/* images: assets/img/<key>.webp -> data URI, keyed the way LX.Assets expects */
var data = {};
(function walk(dir, prefix) {
  fs.readdirSync(dir).forEach(function (name) {
    var full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, prefix + name + '/');
    else if (/\.webp$/i.test(name)) { data[prefix + name.replace(/\.webp$/i, '')] = 'data:image/webp;base64,' + fs.readFileSync(full).toString('base64'); count.images++; }
  });
})(path.join(ROOT, 'assets', 'img'), '');
keys = Object.keys(data).sort();

html = html.replace(/<link rel="stylesheet" href="([^"]+)">\s*/, function (m, file) {
  return '<style>\n' + fs.readFileSync(path.join(ROOT, file), 'utf8') + '\n</style>\n';
});
html = html.replace(/<script src="([^"]+)"><\/script>\s*/g, function (m, file) {
  var code = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (/<\/script/i.test(code)) { console.error('ERROR: ' + file + ' contains "</script", it cannot be inlined'); process.exit(1); }
  count.scripts++;
  var out = '<script>\n/* ---- ' + file + ' ---- */\n' + code + '\n</script>\n';
  if (file === 'js/core/assets.js') {
    out += '<script>\n/* ---- image data (' + keys.length + ' files, inlined by tools/build.js) ---- */\nLX.Assets.setData(' + JSON.stringify(data) + ');\n</script>\n';
  }
  return out;
});
fs.mkdirSync(DIST, { recursive: true });
var out = path.join(DIST, 'LUNIX-ISEKAI-WORLD.html');
fs.writeFileSync(out, html);
console.log('built ' + path.relative(process.cwd(), out) + ' — ' + count.scripts + ' scripts, ' + count.images + ' images, ' + (fs.statSync(out).size / 1048576).toFixed(2) + ' MB');
