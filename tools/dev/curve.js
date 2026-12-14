/* Progression curve check: which hero level the EXP income supports at each wave (uses the real data files).
   Usage: node scripts/curve.js [teamSize=5] */
var fs = require('fs'), vm = require('vm'), path = require('path');
var ROOT = path.join(__dirname, '..', '..');
['core/core.js', 'data/balance.js', 'data/heroes.js', 'data/enemies.js', 'data/abilities.js', 'data/equipment.js', 'data/fortress.js', 'data/achievements.js', 'data/missions.js', 'data/customization.js', 'systems/save.js', 'systems/stats.js', 'systems/wave.js'].forEach(function (f) { vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), { filename: f }); });
var LX = globalThis.LX, D = LX.D, ST = LX.Stats, E = D.BAL.ENEMY, HB = D.BAL.HERO;
var team = +(process.argv[2] || 5);
var U = LX.Util;
/* expected EXP/gold of one wave n: sample the generator many times */
function waveValue(n) {
  var xp = 0, gold = 0, i, j, e, es;
  for (i = 0; i < 40; i++) {
    var w = LX.Wave.make(n);
    for (j = 0; j < w.list.length; j++) {
      e = w.list[j];
      es = ST.enemyStats(e.def, n, { elite: e.elite, rank: e.rank });
      xp += es.exp; gold += es.gold;
      if (e.def.traits && e.def.traits.split && !e.boss) { xp += es.exp * 0.15 * e.def.traits.split.count; gold += es.gold * 0.15 * e.def.traits.split.count; }
    }
  }
  return { xp: xp / 40, gold: gold / 40, count: w.list.length };
}
function cumLevel(total, teamSize) {   // highest level whose cumulative cost fits
  var lv = 1, cost = 0, need;
  while (lv < 2000) { need = ST.heroExpNeed(lv) * teamSize; if (cost + need > total) break; cost += need; lv++; }
  return lv;
}
var cumXp = 0, cumGold = 0, rows = [];
for (var n = 1; n <= 300; n++) {
  var v = waveValue(n);
  cumXp += v.xp; cumGold += v.gold;
  if ([1, 5, 10, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300].indexOf(n) >= 0) {
    var es = ST.enemyStats(D.ENEMIES[0], n, {}), hero = Math.pow(HB.levelGrowth, n - 1);
    rows.push({ wave: n, perWaveXp: Math.round(v.xp), cumXp: Math.round(cumXp), lvlSupported: cumLevel(cumXp, team), enemyX1: n, cumGold: Math.round(cumGold), facCostAtCastle10: D.facCost(D.FAC_BY_ID.castle, 10) });
  }
}
console.log('team size ' + team + ' | hero expBase ' + HB.expBase + ' growth ' + HB.expGrowth + ' | enemy expBase ' + E.expBase + ' growth ' + E.expGrowth + ' goldBase ' + E.goldBase + ' growth ' + E.goldGrowth);
rows.forEach(function (r) { console.log('wave ' + r.wave + ': xp/wave ' + r.perWaveXp + ', cum ' + r.cumXp + ', supports lvl ' + r.lvlSupported + ', cum gold ' + r.cumGold + ', castle10 cost ' + r.facCostAtCastle10); });
/* time model: seconds per wave assuming the team kills at parity DPS */
console.log('hero hp x' + Math.pow(HB.levelGrowth, 100).toExponential(2) + ' at lvl 101; slime hp x' + Math.pow(E.hpGrowth, 100).toExponential(2) + ' at wave 101; slime atk x' + Math.pow(E.atkGrowth, 100).toExponential(2));
