/* Checks that every generated text in the data tables renders without throwing:
   hero skills, passives, roguelite abilities, facility effects, techs. Usage: node desccheck.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const sandbox = {}; sandbox.window = sandbox; sandbox.globalThis = sandbox; sandbox.console = console;
vm.createContext(sandbox);
const FILES = ['js/core/core.js', 'js/core/strings.js', 'js/core/audio.js', 'js/core/assets.js',
  'js/data/balance.js', 'js/data/heroes.js', 'js/data/enemies.js', 'js/data/abilities.js', 'js/data/equipment.js',
  'js/data/fortress.js', 'js/data/achievements.js', 'js/data/missions.js', 'js/data/customization.js',
  'js/systems/save.js', 'js/systems/stats.js', 'js/systems/wave.js', 'js/systems/sim.js', 'js/systems/game.js'];
FILES.forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f }); });
const LX = sandbox.LX, D = LX.D;
let bad = 0, n = 0;
function chk(where, fn) {
  n++;
  try {
    const s = fn();
    if (!s) { bad++; console.log('EMPTY', LX.I18N.lang, where); }
    else if (/undefined|NaN|\[object/.test(s)) { bad++; console.log('BAD', LX.I18N.lang, where, '=>', s); }
  } catch (e) { bad++; console.log('THROW', LX.I18N.lang, where, e.message); }
}
['id', 'en'].forEach(function (lang) {
  LX.I18N.lang = lang;
  D.HEROES.forEach(function (h) {
    [1, 5, 10].forEach(function (lv) { chk('skill ' + h.id, function () { return D.skillDesc(h.sk, lv); }); });
    [1, 3, 5].forEach(function (lv) { chk('passive ' + h.id, function () { return D.passiveDesc(h.pa, lv); }); });
    chk('hero name ' + h.id, function () { return LX.L(h.name) + '|' + LX.L(h.title.id ? h.title : h.title) + '|' + LX.L(h.bio) + '|' + LX.L(h.arch && D.ARCH[h.arch] ? D.ARCH[h.arch].name : null); });
  });
  D.ABILITIES.forEach(function (a) {
    for (let lv = 1; lv <= a.max; lv++) chk('ability ' + a.id, function () { return D.abDesc(a, lv); });
    chk('ability name ' + a.id, function () { return LX.L(a.n); });
  });
  D.ENEMIES.concat(D.BOSSES).forEach(function (e) { chk('enemy ' + e.id, function () { return LX.L(e.name) + LX.L(e.desc); }); });
  D.FACILITIES.forEach(function (f) {
    for (let lv = 0; lv <= 20; lv++) chk('facility ' + f.id, function () { return f.text(f.eff(lv), lang); });
    chk('facility text ' + f.id, function () { return LX.L(f.name) + LX.L(f.desc); });
  });
  D.TECHS.forEach(function (t) { chk('tech ' + t.id, function () { return LX.L(t.n) + LX.L(t.d) + D.statName(t.stat); }); });
  D.ACHIEVEMENTS.forEach(function (a) { chk('ach ' + a.id, function () { return LX.L(a.n) + LX.L(a.d); }); });
  D.DAILY.concat(D.WEEKLY).forEach(function (m) { chk('mission ' + m.id, function () { return LX.L(m.n) + LX.L(m.d); }); });
  D.EXPLORATIONS.forEach(function (x) { chk('explore ' + x.id, function () { return LX.L(x.n) + LX.L(x.d); }); });
  D.ZONES.forEach(function (z) { chk('zone ' + z.id, function () { return LX.L(z.name); }); });
  Object.keys(D.STAT).forEach(function (k) { chk('stat ' + k, function () { return D.statName(k); }); });
  chk('sets', function () { return D.SETS.map(function (s) { return LX.L(s.name); }).join(''); });
  chk('rarities', function () { return D.RARITY.map(function (r) { return LX.L(r.idn) + LX.L(r.en); }).join(''); });
  chk('tech cost', function () { return String(D.techCost(3)); });
  chk('cosmetic', function () { return D.AVATARS.concat(D.BORDERS, D.BACKGROUNDS, D.TITLES).map(function (c) { return LX.L(c.n); }).join(''); });
});
/* every string key is a pair */
let keys = 0;
for (const k in LX.STRINGS) {
  keys++;
  const v = LX.STRINGS[k];
  if (!Array.isArray(v) || v.length !== 2 || typeof v[0] !== 'string' || typeof v[1] !== 'string' || !v[0] || !v[1]) { bad++; console.log('STRING PAIR', k); }
}
console.log('desccheck: ' + n + ' generated texts, ' + keys + ' string keys, ' + bad + ' problems');
process.exit(bad ? 1 : 0);
