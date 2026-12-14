/* Headless test of LX.Game (the game controller): runs a fresh game with a spending bot for a few
   simulated hours and exercises every action (gacha, hero progression, equipment, fortress, research,
   missions, achievements, login, exploration, tower, boss challenge, offline rewards, settings, save).
   The bot plays like a person: spends the starting tickets first, then levels, gears and upgrades as
   resources allow, visits the tower / boss challenge every 10 game-minutes and waits for expeditions.
   Usage: node scripts/gametest.js [hours=2] [bot=1] */
var fs = require('fs'), vm = require('vm'), path = require('path');
var ROOT = path.join(__dirname, '..', '..');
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
var LX = globalThis.LX, G = LX.Game, D = LX.D, ST = LX.Stats, S = LX.Save, U = LX.Util, BAL = D.BAL;
var HOURS = +(process.argv[2] || 2), BOT = +(process.argv[3] || 1);
var errors = [], checks = 0;
function must(cond, msg) { checks++; if (!cond) { errors.push(msg); console.log('FAIL: ' + msg); } }
function act(r, label) { must(r && r.ok, (r && !r.ok ? r.msg : 'no result') + ' <- ' + label); return r; }
function deny(r, label) { must(r && !r.ok && typeof r.msg === 'string', 'expected refusal with message for ' + label); return r; }
function walk(v, p, bad) {
  var k;
  if (typeof v === 'number') { if (!isFinite(v)) bad.push(p + '=' + v); return; }
  if (v && typeof v === 'object') for (k in v) walk(v[k], p + '.' + k, bad);
}
function invariants(st, where) {
  var k, v, bad = [];
  for (k in st.res) { v = st.res[k]; must(typeof v === 'number' && isFinite(v) && v >= 0, 'resource ' + k + ' invalid (' + v + ') at ' + where); }
  walk(st, 'state', bad);
  must(!bad.length, 'non-finite numbers at ' + where + ': ' + bad.slice(0, 5).join(', '));
}
var events = {};
['achUnlock', 'loot', 'battleResult', 'sim:defeat', 'sim:win', 'sim:waveClear', 'sim:evolve', 'sim:pick', 'sim:bossKill'].forEach(function (ev) {
  LX.Bus.on(ev, function (d) { events[ev] = (events[ev] || 0) + 1; });
});

/* ---------- new game ---------- */
var st = G.newGame();
must(!!st.heroes[D.STARTER_HERO] && st.team.length === 1, 'new game must own the starter hero');
must(st.res.tickets === BAL.START.tickets, 'starting tickets = ' + BAL.START.tickets);
var off = G.init(st);
must(!off, 'a brand new game has no offline report');
must(G.sim && G.mode === 'main' && G.sim.heroes.length === 1, 'sim created with one hero');
must(G.sim.pick === null, 'no pick pending at start');
D.FACILITIES.forEach(function (f) { must(!!G.facInfo(f.id), 'facInfo ' + f.id); });
D.TECHS.forEach(function (t) { must(!!G.techInfo(t.id), 'techInfo ' + t.id); });

/* ---------- locked actions are refused with a message ---------- */
deny(G.upgradeFacility('magic'), 'magic tower before castle 3');
deny(G.levelUp('nobody'), 'unknown hero');
deny(G.ascend(D.STARTER_HERO), 'ascension before player level 6');
deny(G.enhance('i0'), 'enhance unknown item');
deny(G.startTower(), 'tower before player level 3');
deny(G.startBoss(), 'boss challenge before player level 10');
deny(G.learnTalent(D.STARTER_HERO, 0, 0), 'talents before player level 7');
deny(G.research('sharpness'), 'research without lab');
deny(G.forge(), 'forge without blacksmith');
deny(G.setCos('avatar', 'av_crown'), 'locked avatar');
deny(G.setName(''), 'empty name');
deny(G.setSetting('graphics', 'ultra-hd'), 'invalid graphics value');
deny(G.setSetting('nope', 1), 'unknown setting');
deny(G.pull(100001), 'pull count not allowed');

/* ---------- gacha ---------- */
var r = act(G.pull(10), 'first multi pull');
must(r.results.length === 10, '10 results');
must(G.rates().reduce(function (a, b) { return a + b; }, 0) === 100, 'drop rates add up to 100%');
act(G.pull(1, 'featured'), 'single pull on featured banner');
must(st.gacha.banner === 'featured' && !!G.featuredToday(), 'banner set and featured hero chosen');
deny(G.pull(100001), 'pull count not allowed');
var t0 = st.res.tickets; st.res.tickets = 5;
deny(G.pull(10), 'not enough tickets');
st.res.tickets = t0;

/* ---------- simulation loop with the spending bot ---------- */
var SPEED = 8, DT = 0.05, TICKS = Math.round(HOURS * 3600 / (SPEED * DT)), i, j, k;
G.setSpeed(SPEED);
var plan = ['barracks', 'barracks', 'barracks', 'barracks', 'castle', 'wall', 'archer', 'castle', 'wall', 'archer', 'healing', 'magic', 'castle', 'wall', 'training',
  'cannon', 'residence', 'castle', 'watchtower', 'lab', 'storage', 'blacksmith', 'castle', 'wall', 'archer', 'magic', 'cannon', 'castle', 'wall', 'healing'];
var counters = { pull: 0, lvl: 0, star: 0, asc: 0, skill: 0, wpn: 0, tal: 0, gift: 0, enh: 0, sell: 0, fac: 0, res: 0, forge: 0, tower: 0, boss: 0, explore: 0, login: 0, mis: 0, ach: 0, equip: 0 };
var planI = 0, gameSec = 0, lastTower = -9999, lastBoss = -9999, firstPulls = 0, sample = [];
function top(n) {
  var ids = Object.keys(st.heroes), s = ids.map(function (id) { return { id: id, p: ST.heroStats(st, id, { team: [id] }).atk }; });
  s.sort(function (a, b) { return b.p - a.p; });
  return s.slice(0, n).map(function (x) { return x.id; });
}
function bestItem(slot) {
  var best = null;
  st.inv.forEach(function (it) { if (it.slot === slot && (!best || it.rar * 1000 + it.ilvl > best.rar * 1000 + best.ilvl)) best = it; });
  return best;
}
function bot() {
  var team = st.team.slice(), id, hd, info, a, it, t;
  invariants(st, 'bot start');
  /* tickets: the first rounds spend the welcome tickets in 100-pulls, later only 10-pulls */
  if (firstPulls < 10 && st.res.tickets >= 100) { act(G.pull(100), 'pull 100'); firstPulls++; counters.pull += 100; }
  else if (st.res.tickets >= 10 && gameSec - (bot.lastPull || 0) > 120) { act(G.pull(10), 'pull 10'); bot.lastPull = gameSec; counters.pull += 10; }
  for (j = 0; j < 6; j++) { id = team[j % team.length]; a = G.levelUp(id, 'max'); if (a.ok) counters.lvl += a.n; }
  for (j = 0; j < team.length; j++) {
    id = team[j];
    a = G.starUp(id); if (a.ok) counters.star++;
    a = G.upgradeSkill(id); if (a.ok) counters.skill++;
    a = G.upgradeWeapon(id); if (a.ok) counters.wpn++;
    a = G.ascend(id); if (a.ok) counters.asc++;
  }
  for (j = 0; j < team.length; j++) {
    id = team[j]; info = G.talentInfo(id);
    if (info.unlocked && info.free > 0) for (t = 0; t < 3; t++) if (G.learnTalent(id, 0, t).ok) { counters.tal++; break; }
    ['flower', 'sweet', 'charm'].forEach(function (g) { a = G.giveGift(id, g); if (a.ok) counters.gift++; });
  }
  a = G.setTeam(top(G.teamSlots())); if (a.ok) st.team = a.team;
  /* take the first plan step that is affordable; a facility blocked by the castle cap moves the plan on */
  for (j = 0; j < 6; j++) {
    var done = false, tried = 0;
    while (!done && tried < plan.length) {
      var f = plan[planI % plan.length], fi = G.facInfo(f);
      if (fi.ok) { act(G.upgradeFacility(f), 'upgrade ' + f); counters.fac++; planI++; done = true; }
      else if (fi.why === 'err_gold') break;
      else planI++;
      tried++;
    }
    if (!done) { var ci = G.facInfo('castle'); if (ci.ok) { act(G.upgradeFacility('castle'), 'upgrade castle'); counters.fac++; } else break; }
  }
  if (st.fortress.lab > 0 && G.unlocked('research')) {
    D.TECHS.forEach(function (tech) { if (G.techInfo(tech.id).ok) { act(G.research(tech.id), 'research ' + tech.id); counters.res++; } });
  }
  ['weapon', 'armor', 'accessory'].forEach(function (slot) {
    it = bestItem(slot);
    if (it && (!st.heroes[team[0]].equip[slot] || st.heroes[team[0]].equip[slot].rar < it.rar)) { act(G.equipItem(it.uid, team[0]), 'equip ' + slot); counters.equip++; }
  });
  /* enhance the worn weapon to +15 at most */
  var w = st.heroes[team[0]].equip.weapon;
  if (w && w.enh < D.ENH_MAX && G.unlocked('enhance') && st.res.gold > 100000) { act(G.enhance(w.uid), 'enhance worn weapon'); counters.enh++; }
  if (G.forgeInfo().unlocked && st.inv.length < 30 && counters.forge < 3 && st.res.gold > 200000) { a = G.forge(); if (a.ok) { counters.forge++; act(G.toggleLock(a.item.uid), 'lock'); deny(G.sellItem(a.item.uid), 'sell locked item'); act(G.toggleLock(a.item.uid), 'unlock'); } }
  for (j = st.inv.length - 1; j >= 0 && st.inv.length > 12; j--) if (st.inv[j].rar <= 1 && st.inv[j].rar < st.inv[j].rar + 1) { act(G.sellItem(st.inv[j].uid), 'sell'); counters.sell++; }
  D.DAILY.forEach(function (m) { var p = G.mProgress('daily', m.id); if (p.done && !p.claimed) { act(G.claimMission('daily', m.id), 'daily ' + m.id); counters.mis++; } });
  D.WEEKLY.forEach(function (m) { var p = G.mProgress('weekly', m.id); if (p.done && !p.claimed) { act(G.claimMission('weekly', m.id), 'weekly ' + m.id); counters.mis++; } });
  D.ACHIEVEMENTS.forEach(function (a) { if (G.achDone(a) && !G.achClaimed(a)) { act(G.claimAch(a.id), 'claim ach ' + a.id); counters.ach++; } });
  if (G.loginAvailable()) { act(G.claimLogin(), 'login reward'); counters.login++; }
  deny(G.claimLogin(), 'second login reward the same day');
  /* expeditions: start when a slot is free, collect when the timer really ran out */
  while (st.explore.length < D.EXPLORE_SLOTS) {
    var started = false;
    for (j = D.EXPLORATIONS.length - 1; j >= 0; j--) if (G.startExplore(j).ok) { counters.explore++; started = true; break; }
    if (!started) break;
  }
  for (j = st.explore.length - 1; j >= 0; j--) if (G.exploreLeft(j) === 0) { a = G.claimExplore(j); act(a, 'claim exploration'); must(a.loot && a.loot.gold > 0, 'exploration pays gold'); }
  /* tower and boss challenge every 10 game-minutes */
  if (G.mode === 'main' && G.towerInfo().unlocked && gameSec - lastTower >= 600) { a = G.startTower(); if (a.ok) { counters.tower++; lastTower = gameSec; must(G.mode === 'tower' && G.sim.mode === 'tower', 'tower battle started'); deny(G.startBoss(), 'no second battle while one runs'); } }
  else if (G.mode === 'main' && G.bossInfo().unlocked && G.bossInfo().left > 0 && gameSec - lastBoss >= 600) { a = G.startBoss(); if (a.ok) { counters.boss++; lastBoss = gameSec; must(G.mode === 'boss' && G.sim.tier >= 1, 'boss challenge started'); } }
  invariants(st, 'bot end');
}
for (i = 0; i < TICKS; i++) {
  G.tick(DT);
  gameSec = i * SPEED * DT;
  if (BOT && i % 20 === 0) bot();
  if (i % Math.round(TICKS / 8) === 0) sample.push(Math.round(gameSec / 60) + 'min: wave ' + st.run.wave + ', castle ' + st.fortress.castle + ', lv ' + (st.heroes[st.team[0]] || { lv: 0 }).lv);
}
invariants(st, 'after loop');

/* ---------- result summary ---------- */
var plv = G.playerLevel(), keys2 = Object.keys(st.heroes), starMax = 0, lvMax = 0, ascMax = 0, affMax = 0, talSpent = 0;
keys2.forEach(function (id) { var h = st.heroes[id]; starMax = Math.max(starMax, h.star); lvMax = Math.max(lvMax, h.lv); ascMax = Math.max(ascMax, h.asc); affMax = Math.max(affMax, h.aff); talSpent += ST.talents(h).spent; });
var achDone = D.ACHIEVEMENTS.filter(G.achDone).length, achClaimed = D.ACHIEVEMENTS.filter(G.achClaimed).length;
console.log('--- game test: ' + HOURS + ' simulated hour(s), speed x' + SPEED + ', bot ' + BOT + ' ---');
console.log('progress: ' + sample.join(' | '));
console.log('wave ' + st.run.wave + ' (highest ' + st.run.highestWave + ', best run ' + st.stats.bestRun + ', defeats ' + st.stats.defeats + ', run level ' + st.run.rl + ')');
console.log('player level ' + plv.level + ', heroes ' + keys2.length + '/' + D.HEROES.length + ', max star ' + starMax + ', max level ' + lvMax + ', asc ' + ascMax + ', affinity ' + affMax + ', talent points spent ' + talSpent);
console.log('team ' + st.team.join(',') + ' | kills ' + st.stats.kills + ' | bosses ' + st.stats.bosses + ' | waves cleared ' + st.stats.waves + ' | evolutions ' + st.stats.evolutions + ' | crits ' + st.stats.crits + ' | playtime ' + Math.round(st.stats.playtime) + 's');
console.log('castle ' + st.fortress.castle + ' | facilities built ' + D.FACILITIES.filter(function (f) { return st.fortress[f.id] > 0; }).length + '/13 | research levels ' + Object.keys(st.fortress.techs).length + ' | points ' + Math.round(st.fortress.research));
console.log('pulls ' + st.stats.pulls + ' | tickets left ' + st.res.tickets + ' | mythics ' + st.stats.mythics + ' | history ' + st.gacha.history.length + ' | pity E/L ' + st.gacha.pityE + '/' + st.gacha.pityL);
console.log('achievements done ' + achDone + '/' + D.ACHIEVEMENTS.length + ', claimed ' + achClaimed + ' | points ' + G.achPoints() + ' | tower floor ' + st.tower.floor + ' (highest ' + st.tower.highest + ') | boss tier cleared ' + (st.bossCh.tiers.cleared || 0) + ', attempts used ' + st.bossCh.used);
console.log('inventory ' + st.inv.length + ' | missions claimed ' + st.missions.dc.length + '/' + D.DAILY.length + ' daily, ' + st.missions.wc.length + '/' + D.WEEKLY.length + ' weekly | login day index ' + st.login.idx + ' | bestiary ' + Object.keys(st.bestiary).length);
console.log('bot actions: ' + JSON.stringify(counters));
console.log('events: ' + JSON.stringify(events));
console.log('rates ' + G.rates().join('/') + ' | featured ' + G.featuredToday() + ' | offline eff ' + G.offlineEff().toFixed(2) + ', cap ' + G.offlineCapHours() + ' h');

/* ---------- behaviour checks ---------- */
must(events['sim:waveClear'] > 0, 'waves were cleared');
must(st.stats.waves > 0 && st.run.rate && st.run.rate.g > 0, 'run rates recorded for offline rewards');
must(events['sim:pick'] > 0, 'roguelite picks happened');
must(st.gacha.pityE < D.GACHA.pityEpic && st.gacha.pityL < D.GACHA.pityLegend, 'pity counters stay below the guarantees');
must(Object.keys(st.bestiary).length > 3, 'bestiary tracks kills: ' + Object.keys(st.bestiary).length);
if (BOT) {
  must(achDone > 0, 'achievements unlocked');
  must(counters.fac > 0 && counters.lvl > 0, 'bot performed facility and level actions');
  must(counters.pull > 0 && st.stats.pulls >= 1000, 'welcome tickets spent in pulls');
}

/* manual ability choice freezes the battle */
if (G.mode !== 'main') G.returnMain();
G.setAuto(false);
var pickSeen = false, t0;
for (i = 0; i < 6000 && !pickSeen; i++) { G.tick(DT); if (G.sim.pick) pickSeen = true; }
if (pickSeen) {
  t0 = G.sim.t; for (i = 0; i < 40; i++) G.tick(DT);
  must(G.sim.t === t0, 'battle frozen while a manual pick is pending');
  must(G.sim.pick.choices.length === 3, 'three abilities offered');
  must(LX.Sim.choose(G.sim, 0), 'choice accepted');
  for (i = 0; i < 40; i++) G.tick(DT);
  must(G.sim.t > t0, 'battle resumes after the choice');
} else console.log('note: no pick pending within the manual-mode window');
G.setAuto(true);

/* ---------- tower + boss challenge outcomes (driven through the controller) ---------- */
if (G.towerInfo().unlocked) {
  if (G.mode !== 'main') G.returnMain();
  var fl0 = st.tower.floor;
  act(G.startTower(), 'start tower');
  for (i = 0; i < 20000 && G.mode === 'tower'; i++) G.tick(DT);
  must(G.mode === 'main', 'tower battle ended and returned to the main run');
  must(st.tower.floor >= fl0 && st.tower.highest >= 0, 'tower state valid: floor ' + st.tower.floor + ' highest ' + st.tower.highest);
  console.log('tower check: floor before ' + fl0 + ', after ' + st.tower.floor + ', highest ' + st.tower.highest);
}
if (G.bossInfo().unlocked && G.bossInfo().left > 0) {
  if (G.mode !== 'main') G.returnMain();
  act(G.startBoss(), 'start boss challenge');
  var used = st.bossCh.used, tier0 = st.bossCh.tiers.cleared || 0;
  for (i = 0; i < 30000 && G.mode === 'boss'; i++) G.tick(DT);
  must(G.mode === 'main' && st.bossCh.used === used, 'boss challenge consumed exactly one attempt');
  console.log('boss check: tier cleared before ' + tier0 + ', after ' + (st.bossCh.tiers.cleared || 0) + ', attempts used ' + st.bossCh.used);
}
if (G.unlocked('boss')) {
  st.bossCh.used = D.BOSS_CH.attemptsPerDay;
  if (G.mode !== 'main') G.returnMain();
  deny(G.startBoss(), 'no attempts left today');
  st.bossCh.day = '2000-1-1'; G.syncPeriods();
  must(st.bossCh.used === 0, 'daily reset restores boss attempts');
}
/* daily / weekly mission reset */
var dp0 = Object.keys(st.missions.dp).length;
st.missions.day = '2000-1-1'; G.syncPeriods();
must(Object.keys(st.missions.dp).length === 0 && st.missions.dc.length === 0 && dp0 > 0, 'daily missions reset on a new day');

/* ---------- exploration (fast-forwarded for the test) ---------- */
st.explore.forEach(function (e) { e.start -= (e.dur + 1) * 1000; });
while (st.explore.length) act(G.claimExplore(st.explore.length - 1), 'claim queued expedition');
act(G.startExplore(0), 'start expedition');
must(G.exploreLeft(st.explore.length - 1) > 290, 'expedition timer running');
deny(G.claimExplore(st.explore.length - 1), 'cannot collect before the timer ends');
var exped = st.explore[st.explore.length - 1];
exped.start -= (exped.dur + 1) * 1000;
var ex = act(G.claimExplore(st.explore.length - 1), 'claim finished expedition');
must(ex.loot && ex.loot.gold > 0, 'expedition pays gold');

/* ---------- offline rewards ---------- */
var gold0 = st.res.gold, exp0 = st.player.exp, kills0 = st.stats.kills, inv0 = st.inv.length;
st.lastSeen = U.now() - 3 * 3600 * 1000;
G.init(st);
must(G.offline && G.offline.sec >= 3 * 3600 - 5 && G.offline.gold > 0 && G.offline.exp > 0 && G.offline.kills > 0, 'offline report computed: ' + JSON.stringify(G.offline && { gold: G.offline.gold, exp: G.offline.exp, kills: G.offline.kills, items: G.offline.items, sold: G.offline.sold, cap: G.offline.cap }));
must(st.res.gold > gold0 && st.player.exp > exp0 && st.stats.kills > kills0, 'offline resources were granted');
st.settings.offlineCap = 72;
must(G.offlineCapHours() <= ST.fac(st).storage.cap, 'offline cap limited by storage: ' + G.offlineCapHours());
invariants(st, 'after offline');
/* no report when the save is fresh */
st.lastSeen = U.now();
must(!G.calcOffline(), 'no offline report right after a save');
if (G.mode !== 'main') G.returnMain();

/* ---------- settings, profile, cosmetics ---------- */
act(G.setName('  Komandan <b>Aria</b> '), 'rename');
must(st.player.name === 'Komandan bAria/b' && /[<>&"]/.test(st.player.name) === false, 'name sanitized: ' + JSON.stringify(st.player.name));
act(G.setSetting('graphics', 'low'), 'graphics low');
act(G.setSetting('fps', 30), 'fps 30');
act(G.setSetting('lang', 'en'), 'lang en');
must(LX.I18N.lang === 'en' && typeof D.HEROES[0].title === 'object', 'language switched');
act(G.setSetting('lang', 'id'), 'lang id');
act(G.setSetting('uiScale', 120), 'ui scale');
act(G.setSetting('offlineCap', 24), 'offline cap');
act(G.setSetting('particles', 250), 'particles clamped');
must(st.settings.particles === 100, 'particles clamped to 100');
var freeAv = D.AVATARS.filter(function (a) { return G.cosUnlocked('avatar', a.id); });
act(G.setCos('avatar', freeAv[0].id), 'equip avatar');
var lvAv = D.AVATARS.filter(function (a) { return a.lv && !G.cosUnlocked('avatar', a.id); })[0];
if (lvAv) deny(G.setCos('avatar', lvAv.id), 'level-locked avatar');
act(G.setCos('title', 't_rookie'), 'title');
deny(G.setCos('nonsense', 'x'), 'unknown cosmetic kind');

/* ---------- regression checks: passives, summon tech, gacha luck, multi-ach cosmetics ---------- */
(function () {
  var rs = S.fresh();
  rs.fortress.barracks = 4;        // 5 active team slots
  ['ignis', 'yuki', 'raiga', 'reina', 'tobias', 'mira', 'suzu', 'gareth', 'elowen', 'morwenna', 'bran'].forEach(function (id) { rs.heroes[id] = G.newHero(id); });
  rs.team = ['ignis', 'suzu', 'gareth', 'elowen', 'bran'];
  rs.fortress.techs.summoning = 2; // +12% summon stats
  rs.fortress.techs.luck = 3;      // +0.3% Legendary & Mythic gacha rate
  must(ST.heroStats(rs, 'ignis').burn === 25, 'burnOnHit stays in percent points (25)');
  must(ST.heroStats(rs, 'yuki').frostbite === 15, 'frostbite stays in percent points (15)');
  must(ST.heroStats(rs, 'raiga').stunHit === 15, 'stunOnHit stays in percent points (15)');
  must(ST.heroStats(rs, 'reina').multishot === 20, 'multishot stays in percent points (20)');
  must(ST.heroStats(rs, 'tobias').splash === 30, 'splash stays in percent points (30)');
  must(ST.heroStats(rs, 'mira').healOnCrit === 3, 'healOnCrit stays in percent points (3)');
  must(Math.abs(ST.heroStats(rs, 'morwenna').summonPower - 1.42) < 1e-9, 'summonPower includes Summoning research');
  var rsim = LX.Sim.create(rs, { mode: 'main', wave: 1, ab: [], auto: true });
  var uSuzu = rsim.heroes.filter(function (u) { return u.id === 'suzu'; })[0];
  var uGareth = rsim.heroes.filter(function (u) { return u.id === 'gareth'; })[0];
  var uElowen = rsim.heroes.filter(function (u) { return u.id === 'elowen'; })[0];
  must(Math.abs(uSuzu.dodge - 0.15) < 1e-9 && Math.abs(uGareth.block - 0.22) < 1e-9, 'heroUnit copies dodge and block stats');
  must(Math.abs(rsim.goldFind - 0.10) < 1e-9, 'sim goldFind sums hero goldFind fraction (0.10)');
  /* Elowen fires piercing projectiles even without the Piercing Shot roguelite ability */
  LX.Sim.step(rsim, 1.5);
  var elProj = rsim.projs.filter(function (p) { return p.src === uElowen; })[0];
  if (elProj) must(elProj.pierce === 2 && !isNaN(elProj.pierce), 'pierceShot works without AB.pierce');
  var prevSt = G.state;
  G.state = rs;
  var lr = G.rates();
  must(lr[4] === 3.8 && lr[5] === 0.8 && lr[0] === 44.4, 'Fortune research adds +0.1%/lv to Legendary & Mythic rates');
  rs.ach.b10 = { p: 1, c: true }; rs.ach.p10 = { p: 1, c: true };
  must(G.cosUnlocked('bg', 'p_ember') && G.cosUnlocked('bg', 'p_void'), 'cosmetic backgrounds unlock from any achievement rewarding them');
  G.state = prevSt;
})();

/* ---------- save / load / export ---------- */
must(S.write(st), 'save written');
var loaded = S.load();
must(loaded && loaded.run.wave === st.run.wave && Object.keys(loaded.heroes).length === keys2.length, 'save reloads with the same progress');
var code = S.exportCode(st), back = S.importCode(code);
must(JSON.stringify(back) === JSON.stringify(loaded), 'export / import code round trip');
try { S.importCode('not a save'); must(false, 'invalid import code must throw'); } catch (e) { checks++; }
S.clear();
must(S.load() === null, 'cleared save is gone');

console.log('--- ' + checks + ' checks, ' + errors.length + ' failed ---');
process.exit(errors.length ? 1 : 0);
