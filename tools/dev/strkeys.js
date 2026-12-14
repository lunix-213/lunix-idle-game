/* Lists string keys (optionally filtered by regex) with the {placeholders} of their Indonesian text.
   Usage: node scripts/strkeys.js [regex]   (no regex = every key) */
var fs = require('fs'), path = require('path'), vm = require('vm');
var base = path.join(__dirname, '..', '..', 'js');
var ctx = { console: console };
vm.createContext(ctx);
['core/core.js', 'core/strings.js'].forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(base, f), 'utf8'), ctx, { filename: f });
});
var S = ctx.LX.STRINGS, keys = Object.keys(S), re = process.argv[2] ? new RegExp(process.argv[2]) : null, out = [];
var full = process.argv[3] === 'full';
keys.forEach(function (k) {
  var rePh = /\{(\w+)\}/g, mm, ph = [], txt;
  if (re && !re.test(k)) return;
  txt = S[k][0];
  if (full) { out.push(k + ' | ' + txt + ' | ' + S[k][1]); return; }
  while ((mm = rePh.exec(txt))) ph.push(mm[1]);
  out.push(k + (ph.length ? ' {' + ph.join(',') + '}' : ''));
});
console.log(out.length + ' keys');
console.log(out.join(full ? '\n' : ' '));
