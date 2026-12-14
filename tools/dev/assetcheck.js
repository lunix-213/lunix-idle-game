/* Verifies every asset key referenced by the data tables exists under assets/img/*.webp,
   and detects orphan .webp files not referenced by any table. Usage: node tools/dev/assetcheck.js */
var fs = require('fs'), vm = require('vm'), path = require('path');
var ROOT = path.join(__dirname, '..', '..');
['core/core.js', 'core/assets.js', 'data/balance.js', 'data/heroes.js', 'data/enemies.js', 'data/abilities.js', 'data/equipment.js', 'data/fortress.js', 'data/achievements.js', 'data/missions.js', 'data/customization.js', 'systems/save.js', 'systems/stats.js', 'systems/wave.js'].forEach(function (f) { vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), { filename: f }); });
var LX = globalThis.LX, IMG = path.join(ROOT, 'assets', 'img');
var expected = LX.Assets.list(), expectedSet = {};
expected.forEach(function (k) { expectedSet[k] = 1; });
var missing = expected.filter(function (k) {
  try { return fs.statSync(path.join(IMG, k + '.webp')).size <= 0; } catch (e) { return true; }
});
var found = [];
(function walk(dir, prefix) {
  fs.readdirSync(dir).forEach(function (name) {
    var full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, prefix + name + '/');
    else if (/\.webp$/i.test(name)) found.push(prefix + name.replace(/\.webp$/i, ''));
  });
})(IMG, '');
var orphan = found.filter(function (k) { return !expectedSet[k]; });
console.log('assets: expected ' + expected.length + ' | found ' + found.length + ' | missing: ' + (missing.join(',') || 'none') + ' | orphan: ' + (orphan.join(',') || 'none'));
process.exit(missing.length || orphan.length ? 1 : 0);
