/* Prints the exact shape of the data tables so that the UI code can be written against them.
   Usage: node scripts/dumpdata.js [part] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const sandbox = {}; sandbox.window = sandbox; sandbox.globalThis = sandbox; sandbox.console = console;
vm.createContext(sandbox);
const FILES = ['js/core/core.js', 'js/core/strings.js', 'js/core/audio.js', 'js/core/assets.js',
  'js/data/balance.js', 'js/data/heroes.js', 'js/data/enemies.js', 'js/data/abilities.js', 'js/data/equipment.js',
  'js/data/fortress.js', 'js/data/achievements.js', 'js/data/missions.js', 'js/data/customization.js',
  'js/systems/save.js', 'js/systems/stats.js', 'js/systems/wave.js', 'js/systems/sim.js', 'js/systems/game.js'];
FILES.forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f }); });
const LX = sandbox.LX, D = LX.D, G = LX.Game, ST = LX.Stats;
const j = function (v) { return JSON.stringify(v); };
const part = process.argv[2] || 'a';
if (part === 'a') {
  console.log('STAT:', j(D.STAT));
  console.log('RARITY[0]:', j(D.RARITY[0]), 'RAR_PREFIX:', j(D.RAR_PREFIX));
  console.log('HEROES[0]:', j(D.HEROES[0]));
  console.log('BONDS[0]:', j(D.BONDS[0]), D.BONDS.length);
  console.log('FAC[1]:', j(D.FACILITIES[1]), 'ids:', D.FACILITIES.map(function (f) { return f.id + ':' + f.icon + ':' + f.req + ':' + f.plv; }).join(' '));
  console.log('TECHS[0]:', j(D.TECHS[0]), 'ids:', D.TECHS.map(function (f) { return f.id + ':' + f.icon + ':' + f.stat; }).join(' '));
  console.log('SLOTS:', j(D.SLOTS), 'SETS[0]:', j(D.SETS[0]));
  console.log('ACH_CATS:', D.ACH_CATS.map(function (c) { return c.id + ':' + c.icon; }).join(' '), 'METRIC:', Object.keys(D.METRIC).join(','));
  console.log('DAILY:', D.DAILY.map(function (m) { return m.id + ':' + m.key + ':' + m.g + ':' + j(m.r); }).join(' | '));
  console.log('WEEKLY:', D.WEEKLY.map(function (m) { return m.id + ':' + m.key + ':' + m.g + ':' + j(m.r); }).join(' | '));
  console.log('LOGIN:', D.LOGIN.map(j).join(' | '));
  console.log('ZONES:', D.ZONES.map(j).join(' | '));
  console.log('EXPL:', D.EXPLORATIONS.map(j).join(' | '));
  console.log('TOWER:', j(Object.assign({}, D.TOWER, { modifiers: D.TOWER.modifiers.map(function (m) { return m.id + ':' + j(m.n) + ':' + j(m.d); }) })), 'mods keys:', D.TOWER.modifiers.map(function (m) { return Object.keys(m).join(','); }).join(' / '));
  console.log('BOSS_CH:', j(D.BOSS_CH));
  console.log('ENEMIES:', D.ENEMIES.map(function (e) { return e.id + ':min' + e.min + ':' + e.elem; }).join(' '), 'traits keys:', Object.keys(Object.assign.apply(Object, D.ENEMIES.map(function (e) { return e.traits || {}; }))).join(','));
  console.log('BOSSES:', D.BOSSES.map(function (e) { return e.id + ':cores' + e.cores + ':ph' + e.phases.length + ':' + e.elem; }).join(' '), 'special types:', D.BOSSES.map(function (b) { return b.phases.map(function (p) { return p.specials.map(function (s) { return s.type; }).join('+') + '@' + p.above; }).join('/'); }).join(' | '));
  console.log('AB icons:', Object.keys(D.ABILITIES.reduce(function (o, a) { o[a.icon] = 1; return o; }, {})).join(','));
  console.log('COS:', D.AVATARS.map(function (c) { return c.id + (c.free ? ':free' : c.lv ? ':lv' + c.lv : ':' + Object.keys(c).join('')); }).join(' '));
  console.log('TITLES:', D.TITLES.map(function (c) { return c.id + (c.free ? ':free' : c.lv ? ':lv' + c.lv : ':' + j(c)); }).join(' '));
  console.log('BGS:', D.BACKGROUNDS.map(function (c) { return c.id + ':' + j(Object.assign({}, c, { css: '' })); }).join(' '));
}
if (part === 'b') {
  let st = G.newGame(); G.init(st);
  console.log('fresh res:', j(st.res), 'hero kai:', j(st.heroes.kai), 'run:', j(st.run), 'login:', j(st.login), 'explore:', j(st.explore), 'bossCh:', j(st.bossCh), 'tower:', j(st.tower), 'ach:', j(st.ach), 'missions:', j(st.missions), 'gacha:', j(st.gacha), 'fortress keys:', Object.keys(st.fortress).join(','));
  console.log('levelInfo:', j(G.levelInfo('kai')), 'starInfo:', j(G.starInfo('kai')), 'ascInfo:', j(G.ascInfo('kai')));
  console.log('talentInfo:', j(G.talentInfo('kai')), 'giftInfo:', j(G.giftInfo('kai', 'flower')), 'skillCost:', j(G.skillCost('kai')), 'weaponCost:', j(G.weaponCost('kai')));
  console.log('facInfo:', j(G.facInfo('wall')), 'techInfo:', j(G.techInfo(D.TECHS[0].id)), 'forgeInfo:', j(G.forgeInfo()));
  console.log('rates:', j(G.rates()), 'featured:', j(G.featuredToday()), 'exploreLeft:', G.exploreLeft(0), 'loginAvailable:', G.loginAvailable());
  console.log('playerLevel:', j(G.playerLevel()), 'cosUnlocked:', G.cosUnlocked('avatar', D.AVATARS[0].id), 'offlineEff:', G.offlineEff(), 'capHours:', G.offlineCapHours());
  console.log('heroStats kai:', j(ST.heroStats(st, 'kai')));
  console.log('fac:', j(ST.fac(st)), 'tech:', j(ST.tech(st)), 'teamPower:', ST.teamPower(st), 'bonds:', j(ST.bonds(st.team)));
  const it = G.makeItem(5, {});
  st.inv.push(it);
  console.log('item:', j(it), 'enhCost:', j(G.enhCost(it)), 'sellValue:', G.sellValue(it), 'itemStats:', j(ST.itemStats(it)), 'name:', D.equipName(it));
  console.log('mProgress:', j(G.mProgress('daily', D.DAILY[0].id)), 'achDone:', j(G.achDone(D.ACHIEVEMENTS[0])), 'achClaimed:', j(G.achClaimed(D.ACHIEVEMENTS[0])), 'achPoints:', G.achPoints());
  console.log('game keys:', Object.keys(G).join(','));
  console.log('sim keys:', Object.keys(LX.Sim).join(','), 'save keys:', Object.keys(LX.Save).join(','), 'stats keys:', Object.keys(ST).join(','));
  const sim = G.sim;
  console.log('sim fields:', Object.keys(sim).join(','), 'hero fields:', j(sim.heroes[0] && Object.assign({}, sim.heroes[0], { def: '…' })), 'wall:', j(sim.wall), 'info:', j(sim.info && Object.keys(sim.info)));
  console.log('cur strings count:', Object.keys(LX.STRINGS).length);
}
