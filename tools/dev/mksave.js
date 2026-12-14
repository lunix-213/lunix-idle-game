/* Builds a progressed save for the Playwright UI test: a level-25 player with a hero roster, items,
   fortress levels, mission progress, bestiary entries and running expeditions, so that every screen
   has real content to show. Writes work/save_prog.json and prints a short summary.
   Usage: node scripts/mksave.js */
var fs = require('fs'), vm = require('vm'), path = require('path');
var ROOT = path.join(__dirname, '..', '..');
var WORK = path.join(__dirname, '.work');
var ORDER = ['core/core.js', 'data/balance.js', 'data/heroes.js', 'data/enemies.js', 'data/abilities.js', 'data/equipment.js',
  'data/fortress.js', 'data/achievements.js', 'data/missions.js', 'data/customization.js',
  'systems/save.js', 'systems/stats.js', 'systems/wave.js', 'systems/sim.js', 'systems/game.js'];
/* minimal localStorage so Save works in Node */
var store = {};
globalThis.localStorage = {
  getItem: function (k) { return store[k] === undefined ? null : store[k]; },
  setItem: function (k, v) { store[k] = String(v); },
  removeItem: function (k) { delete store[k]; }
};
ORDER.forEach(function (f) { vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), { filename: f }); });
var LX = globalThis.LX, G = LX.Game, D = LX.D, ST = LX.Stats, U = LX.Util;
var DT = 0.25, i, k, r;

/* smallest experience value that yields the wanted player level */
function expFor(lv) {
  var hi = 1, lo = 0, m;
  while (ST.playerLevel(hi).level < lv) hi *= 2;
  while (hi - lo > 1) { m = Math.floor((lo + hi) / 2); if (ST.playerLevel(m).level >= lv) hi = m; else lo = m; }
  return hi;
}

var st = G.newGame();
st.res.gold = 2e6; st.res.tickets = 5000; st.res.stones = 400; st.res.crystals = 60; st.res.tomes = 40; st.res.cores = 12;
st.player.exp = expFor(25);
G.init(st);

/* 40 multi pulls, the strongest heroes form the team */
for (i = 0; i < 40; i++) { r = G.pull(10); if (!r.ok) break; }
var owned = Object.keys(st.heroes);
owned.sort(function (a, b) { return ST.heroPower(ST.heroStats(st, b)) - ST.heroPower(ST.heroStats(st, a)); });
r = G.setTeam(owned.slice(0, G.teamSlots()));
if (r.ok) st.team = r.team;
st.res.heroExp = 5e5;
st.team.forEach(function (id) { for (k = 0; k < 200; k++) { if (!G.levelUp(id, 5).ok) break; } });

/* fortress: several passes of facility upgrades, then research */
for (i = 0; i < 8; i++) D.FACILITIES.forEach(function (f) { var fi = G.facInfo(f.id); if (fi.ok) G.upgradeFacility(f.id); });
for (i = 0; i < 3; i++) D.TECHS.forEach(function (tc) { var ti = G.techInfo(tc.id); if (ti.ok) G.research(tc.id); });
/* the barracks add team slots: fill the team once the fortress stands */
r = G.setTeam(owned.slice(0, G.teamSlots()));
if (r.ok) st.team = r.team;
st.team.forEach(function (id) { for (k = 0; k < 200; k++) { if (!G.levelUp(id, 5).ok) break; } });

/* two game hours of battle: kills, items, mission progress, achievements */
for (i = 0; i < 2 * 3600 / DT; i++) G.tick(DT);

/* the best item of every slot goes to the first team hero, the rest is enhanced a little */
var snapshot = st.inv.slice(), worn = {};
snapshot.sort(function (a, b) { return b.ilvl - a.ilvl; });
snapshot.forEach(function (it) {
  var e;
  if (worn[it.slot]) return;
  e = G.equipItem(it.uid, st.team[0]);
  if (e.ok) worn[it.slot] = it.uid;
});
st.inv.slice(0, 12).forEach(function (it) { for (k = 0; k < 3; k++) { if (!G.enhance(it.uid).ok) break; } });

/* progress markers, bestiary (the last two enemies and bosses stay unseen) and expeditions */
st.tower.floor = 6; st.tower.highest = 5;
st.bossCh.tiers.cleared = 2; st.bossCh.used = 1;
D.ENEMIES.slice(0, -2).forEach(function (e, n) { st.bestiary[e.id] = st.bestiary[e.id] || { kills: 0 }; st.bestiary[e.id].kills += 10 + n * 7; });
D.BOSSES.slice(0, -2).forEach(function (b, n) { st.bestiary[b.id] = st.bestiary[b.id] || { kills: 0 }; st.bestiary[b.id].kills += 1 + n; });
st.explore = [{ z: 0, start: U.now() - 301000, dur: 300 }, { z: 1, start: U.now(), dur: 1800 }];
G.checkAch();
/* the player was away for two hours: Continue opens the offline report */
st.lastSeen = U.now() - 2 * 3600 * 1000;

fs.mkdirSync(WORK, { recursive: true });
fs.writeFileSync(path.join(WORK, 'save_prog.json'), JSON.stringify(st));
var doneMissions = D.DAILY.concat(D.WEEKLY).filter(function (def) { var s = D.DAILY.indexOf(def) >= 0 ? 'daily' : 'weekly'; return G.mProgress(s, def.id).done; }).length;
console.log('player level ' + ST.playerLevel(st.player.exp).level + ' | heroes ' + owned.length + ' | team ' + st.team.join(',') +
  ' | inventory ' + st.inv.length + ' | wave ' + st.run.wave + ' | gold ' + Math.round(st.res.gold) + ' | tickets ' + st.res.tickets +
  ' | castle ' + st.fortress.castle + ' | missions done ' + doneMissions + ' | achievements done ' + D.ACHIEVEMENTS.filter(G.achDone).length +
  ' | bestiary ' + Object.keys(st.bestiary).length + ' | json KB ' + Math.round(JSON.stringify(st).length / 1024));
