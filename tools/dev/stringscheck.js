/* Checks the i18n table: every entry is [id, en], no duplicate keys, and every LX.t('key') used in the
   UI / renderer / main exists in both languages. Usage: node scripts/stringscheck.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/core/core.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/core/strings.js'), 'utf8') + ';this.LX=LX;', ctx);
const LX = ctx.LX, keys = Object.keys(LX.STRINGS);
let bad = 0;
keys.forEach(k => { const e = LX.STRINGS[k]; if (!Array.isArray(e) || e.length !== 2 || typeof e[0] !== 'string' || typeof e[1] !== 'string') { bad++; console.log('BAD ENTRY', k); } });
/* duplicate keys are silently overwritten: detect them in the source text */
const src = fs.readFileSync(path.join(ROOT, 'js/core/strings.js'), 'utf8');
const seen = {}; let dup = 0;
src.replace(/^\s*([A-Za-z0-9_]+):\s*S\(/gm, (m, k) => { if (seen[k]) { dup++; console.log('DUPLICATE', k); } seen[k] = 1; return m; });
/* every fail('err_x') / msg: 'err_x' in game.js must exist */
const game = fs.readFileSync(path.join(ROOT, 'js/systems/game.js'), 'utf8');
let missingErr = 0;
game.replace(/'(err_[a-z_]+)'/g, (m, k) => { if (!LX.STRINGS[k]) { missingErr++; console.log('MISSING ERROR STRING', k); } return m; });
/* every LX.t('key'...) used in ui / render / main */
const dirs = ['js/ui', 'js/render', 'js/core', 'js/main.js']; let used = 0, missing = 0;
function scan(p) {
  if (!fs.existsSync(p)) return;
  const st = fs.statSync(p); if (st.isDirectory()) { fs.readdirSync(p).forEach(f => scan(path.join(p, f))); return; }
  if (!/\.js$/.test(p) || /strings\.js$/.test(p)) return;
  const t = fs.readFileSync(p, 'utf8');
  t.replace(/(?:LX\.t|LX\.Dom\.t)\(\s*'([A-Za-z0-9_]+)'|(^|[^\w$.])t\(\s*'([A-Za-z0-9_]+)'/g, (m, k1, pre, k2) => { const k = k1 || k2; if (/_$/.test(k)) return m; /* dynamic prefix such as 'guide_' + i */ used++; if (!LX.STRINGS[k]) { missing++; console.log('MISSING STRING', k, 'in', path.relative(ROOT, p)); } return m; });
  /* titles / labels stored as plain string keys in screen objects: t(scr.title) etc. */
}
dirs.forEach(d => scan(path.join(ROOT, d)));
/* error keys returned by Game are translated through UI.err -> LX.t(msg): check dynamic list too */
console.log('strings:', keys.length, '| bad entries:', bad, '| duplicate keys:', dup, '| error keys missing:', missingErr, '| LX.t usages:', used, '| missing usages:', missing);
process.exit(bad || dup || missingErr || missing ? 1 : 0);
