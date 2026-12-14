/* Headless balance test: runs LX.Sim in Node with a simple spending bot and prints progress.
   Usage: node scripts/simtest.js [seconds=3600] [team=kai,luna,kaelith,valeria,raiga] [speed=1] [verbose=0] [stars=1] [asc=0] */
var fs = require('fs'), vm = require('vm'), path = require('path');
var ROOT = path.join(__dirname, '..', '..');
var ORDER = ['core/core.js', 'data/balance.js', 'data/heroes.js', 'data/enemies.js', 'data/abilities.js', 'data/equipment.js',
  'data/fortress.js', 'data/achievements.js', 'data/missions.js', 'data/customization.js', 'systems/save.js', 'systems/stats.js', 'systems/wave.js', 'systems/sim.js'];
ORDER.forEach(function (f) { vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), { filename: f }); });
var LX = globalThis.LX, D = LX.D, ST = LX.Stats, BAL = D.BAL;
var SEC = +(process.argv[2] || 3600), TEAM = (process.argv[3] || 'kai,luna,kaelith,valeria,raiga').split(','), SPEED = +(process.argv[4] || 1), VERB = +process.argv[5] || 0;
var STARS = +(process.argv[6] || 1), ASC = +(process.argv[7] || 0);

function hero() { return { lv: 1, star: STARS, shards: 0, asc: ASC, skill: 1, wpn: 0, tal: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], aff: 0, pts: 0, equip: {} }; }
var state = LX.Save.fresh();
TEAM.forEach(function (id) { state.heroes[id] = hero(); });
state.team = TEAM.slice();
var st = { sim: null, highest: 1, defeats: 0, picks: 0, evos: 0, downs: 0, bossTimes: [], waveTimes: [], waveT0: 0, bossT0: 0, maxWaveTime: 0 };
var res = state.res;
var U0 = LX.Util.fmt;

function newSim() {
  st.sim = LX.Sim.create(state, { mode: 'main', wave: state.run.wave, ab: state.run.ab, rl: state.run.rl, rx: state.run.rx, auto: true });
  return st.sim;
}
function applyRewards(s) {
  res.gold += s.gold; res.heroExp += s.exp;
  state.player.exp += s.exp * 0.25;
  s.gold = 0; s.exp = 0; s.items = 0;
}
/* spending bot: called once per simulated second */
var plan = ['barracks', 'barracks', 'barracks', 'barracks', 'castle', 'wall', 'archer', 'castle', 'wall', 'archer', 'castle', 'healing', 'magic',
  'castle', 'wall', 'archer', 'training', 'cannon', 'residence', 'castle', 'wall', 'watchtower'];
function bot() {
  var s = st.sim, fac = state.fortress, i, id, f, lv, cost;
  for (var guard = 0; guard < 200; guard++) {
    var low = null;
    TEAM.forEach(function (hid) { var hd = state.heroes[hid]; if (!low || hd.lv < state.heroes[low].lv) low = hid; });
    var hd = state.heroes[low], cap = ST.levelCap(hd.star, hd.asc);
    if (hd.lv >= cap) break;
    var need = ST.heroExpNeed(hd.lv);
    if (res.heroExp < need) break;
    res.heroExp -= need; hd.lv++;
  }
  LX.Sim.refresh(s);
  for (i = 0; i < 4; i++) {
    var done = false;
    for (var k = 0; k < plan.length; k++) {
      id = plan[k]; f = D.FAC_BY_ID[id]; lv = fac[id] || 0;
      if (lv >= 60) continue;
      if (D.facMaxFor(f, fac.castle) <= lv) continue;
      if (lv === 0 && f.req && fac.castle < f.req) continue;
      cost = D.facCost(f, lv);
      if (cost <= res.gold) { res.gold -= cost; fac[id] = lv + 1; LX.Sim.refresh(s); done = true; break; }
    }
    if (!done) break;
  }
}
function report(t, note) {
  var s = st.sim, lv = TEAM.map(function (id) { return state.heroes[id].lv; }).join('/');
  var avg = st.waveTimes.length ? st.waveTimes.reduce(function (a, b) { return a + b; }, 0) / st.waveTimes.length : 0;
  console.log('t=' + (t / 60).toFixed(1) + 'm wave=' + s.wave + ' hi=' + st.highest + ' lv=' + lv + ' gold=' + U0(res.gold) + ' exp=' + U0(res.heroExp) +
    ' plv=' + ST.playerLevel(state.player.exp).level + ' castle=' + state.fortress.castle + ' wall=' + (state.fortress.wall || 0) + ' bar=' + (state.fortress.barracks || 0) +
    ' arch=' + (state.fortress.archer || 0) + '/' + (state.fortress.magic || 0) + '/' + (state.fortress.cannon || 0) + ' heal=' + (state.fortress.healing || 0) +
    ' def=' + st.defeats + ' down=' + st.downs + ' ab=' + state.run.ab.length + ' wtime=' + avg.toFixed(0) + 's wallHP=' + (100 * s.wall.hp / s.wall.max).toFixed(0) + '%' +
    (note ? ' ' + note : ''));
}

newSim();
var dt = 1 / 30 * SPEED, step = 0;
for (var t = 0; t < SEC; t += dt) {
  var s = st.sim;
  if (s.pick) { LX.Sim.autoChoose(s); st.picks++; }
  LX.Sim.step(s, dt);
  LX.Sim.drain(s).forEach(function (ev) {
    if (ev.type === 'waveStart') { st.waveT0 = t; }
    else if (ev.type === 'bossSpawn') { st.bossT0 = t; }
    else if (ev.type === 'bossKill') { st.bossTimes.push({ wave: ev.wave, t: Math.round(t - st.bossT0) }); }
    else if (ev.type === 'heroDown') { st.downs++; }
    else if (ev.type === 'waveClear') {
      if (VERB >= 2) console.log('  clear w' + ev.wave + ' exp=' + Math.round(s.waveExp) + ' gold=' + Math.round(s.waveGold) + ' dur=' + (t - st.waveT0).toFixed(0) + 's kills=' + s.waveKills + ' rl=' + s.rl);
      applyRewards(s);
      st.waveTimes.push(t - st.waveT0); if (st.waveTimes.length > 12) st.waveTimes.shift();
      state.run.wave = ev.wave + 1;
      if (ev.wave > st.highest) st.highest = ev.wave;
      state.run.ab = s.ab; state.run.rl = s.rl; state.run.rx = s.rx;
    } else if (ev.type === 'defeat') {
      st.defeats++;
      if (VERB) console.log('  DEFEAT at wave ' + ev.wave + ' t=' + (t / 60).toFixed(1) + 'm lv=' + TEAM.map(function (id) { return state.heroes[id].lv; }).join('/'));
      applyRewards(s);
      state.run.ab = []; state.run.rl = 1; state.run.rx = 0;
      state.run.wave = Math.max(1, Math.floor(st.highest / 2));
      newSim();
    } else if (ev.type === 'evolve') st.evos++;
  });
  if (s.wave > st.highest) st.highest = s.wave;
  if (++step % Math.round(30 / SPEED) === 0) bot();
  if (VERB && step % Math.round(900 / SPEED) === 0) report(t);
}
applyRewards(st.sim);
report(SEC, 'picks=' + st.picks + ' evos=' + st.evos);
console.log('boss kill seconds: ' + st.bossTimes.slice(-8).map(function (b) { return 'w' + b.wave + ':' + b.t + 's'; }).join(' '));
var hs = ST.heroStats(state, TEAM[0]);
console.log('hero0 lv=' + state.heroes[TEAM[0]].lv + ' atk=' + U0(hs.atk) + ' hp=' + U0(hs.hp) + ' def=' + U0(hs.def) + ' aspd=' + hs.aspd.toFixed(2) + ' crit=' + hs.crit.toFixed(2) + ' range=' + hs.range.toFixed(1) + ' teamDps=' + U0(LX.Sim.teamDps(st.sim)));
var e = D.ENEMIES[0], w = st.highest, es = ST.enemyStats(e, w, {});
console.log('wave ' + w + ' slime hp=' + U0(es.hp) + ' atk=' + U0(es.atk) + ' def=' + U0(es.def) + ' | wall max=' + U0(st.sim.wall.max));
console.log('abilities: ' + state.run.ab.map(function (a) { return a.id + a.lv; }).join(' '));
