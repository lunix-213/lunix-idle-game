/* Wave generation (main run / Endless Tower / Boss Challenge) + roguelite run abilities.
   Pure logic (no DOM) so it can run headless in Node for balance tests. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var U = LX.Util, D = LX.D, BAL = D.BAL, E = BAL.ENEMY;
  var W = LX.Wave = {}, Run = LX.Run = {};

  function entry(def, elite, boss, rank, child) { return { def: def, elite: !!elite, boss: !!boss, rank: rank || 0, child: !!child }; }

  /* ---------- main run wave ---------- */
  W.make = function (n) {
    n = Math.max(1, Math.round(n));
    var pool = D.ENEMIES.filter(function (e) { return e.min <= n; });
    var boss = n % E.bossEvery === 0;
    var count = E.waveCount(n);
    if (boss) count = Math.max(4, Math.round(count * 0.55));
    var late = pool.slice(-3), list = [], i;
    for (i = 0; i < count; i++) list.push(entry(U.chance(0.7) ? U.pick(late) : U.pick(pool)));
    if (n % E.eliteEvery === 0 && !boss) {
      var ec = Math.min(4, 1 + Math.floor(n / 60));
      for (i = 0; i < ec; i++) list[Math.floor((i + 1) * count / (ec + 1))].elite = true;
    }
    if (boss) {
      if (n >= E.bossEvery * 3) list[Math.floor(count * 0.3)].elite = true;
      list.push(entry(D.bossForWave(n), false, true, D.bossRank(n)));
    }
    return { n: n, zone: D.zoneForWave(n), list: list, boss: boss, interval: E.waveInterval(n), mod: null };
  };

  /* ---------- Endless Tower floor ---------- */
  W.tower = function (floor) {
    floor = Math.max(1, Math.round(floor));
    var wave = D.TOWER.floorWave(floor);
    var pool = D.ENEMIES.filter(function (e) { return e.min <= wave; });
    var late = pool.slice(-3);
    var count = 6 + Math.min(8, Math.floor(floor / 2));
    var mod = D.TOWER.modifiers[(floor - 1) % D.TOWER.modifiers.length];
    var list = [], i;
    for (i = 0; i < count; i++) list.push(entry(U.chance(0.75) ? U.pick(late) : U.pick(pool)));
    for (i = 0; i < D.TOWER.guards; i++) list[Math.floor((i + 0.5) * count / D.TOWER.guards)].elite = true;
    if (floor % 5 === 0) {
      var bi = floor / 5 - 1;
      list.push(entry(D.BOSSES[bi % D.BOSSES.length], false, true, Math.floor(bi / D.BOSSES.length)));
    }
    return { n: wave, floor: floor, list: list, boss: floor % 5 === 0, interval: Math.max(0.4, 1.0 - floor * 0.01), mod: mod };
  };

  /* ---------- Boss Challenge tier ---------- */
  W.boss = function (tier) {
    tier = Math.max(1, Math.round(tier));
    var BC = D.BOSS_CH, def = D.BOSSES[(tier - 1) % D.BOSSES.length];
    var wave = BC.baseWave + 3 * (tier - 1);
    var pool = D.ENEMIES.filter(function (e) { return e.min <= wave; });
    var list = [], i;
    for (i = 0; i < 3 + Math.min(7, Math.floor(tier / 2)); i++) list.push(entry(U.pick(pool)));
    list.push(entry(def, false, true, Math.floor((tier - 1) / D.BOSSES.length)));
    return {
      n: wave, tier: tier, list: list, boss: true, bossDef: def, interval: Math.max(0.45, 1.1 - tier * 0.02), mod: null,
      mult: { hp: Math.pow(BC.tierScale, tier - 1), atk: Math.pow(BC.tierScale, tier - 1), def: Math.pow(1.15, tier - 1), spd: 1, gold: 1, exp: 1 }
    };
  };

  /* modifier -> enemy multipliers */
  W.modMult = function (mod) {
    if (!mod || mod.none) return null;
    return { hp: 1 + (mod.hp || 0), atk: 1 + (mod.atk || 0), def: 1 + (mod.def || 0), spd: 1 + (mod.spd || 0), gold: 1, exp: 1 };
  };

  /* compact composition for the watchtower preview */
  W.summary = function (list) {
    var out = [], map = {}, i, e, k;
    for (i = 0; i < list.length; i++) {
      e = list[i];
      k = e.def.id + (e.elite ? '#' : '') + (e.boss ? '*' : '');
      if (map[k] === undefined) { map[k] = out.length; out.push({ def: e.def, elite: e.elite, boss: e.boss, n: 0 }); }
      out[map[k]].n++;
    }
    return out;
  };

  /* ---------- roguelite abilities ---------- */
  Run.agg = function (ab) {
    var AB = {}, i, a, k, lv;
    for (i = 0; i < (ab || []).length; i++) {
      a = D.AB_BY_ID[ab[i].id];
      if (!a) continue;
      lv = ab[i].lv || 1;
      if (a.id === 'overflow') { AB.atk = (AB.atk || 0) + 2 * lv; AB.hp = (AB.hp || 0) + 2 * lv; continue; }
      for (k in a.eff) AB[k] = (AB[k] || 0) + a.eff[k][Math.min(lv, a.eff[k].length) - 1];
    }
    return AB;
  };
  Run.level = function (ab, id) {
    for (var i = 0; i < (ab || []).length; i++) if (ab[i].id === id) return ab[i].lv || 1;
    return 0;
  };
  Run.evoReady = function (ab, e) {
    var k, owned = Run.level(ab, e.id) > 0;
    for (k in e.requires) if (!(owned || Run.level(ab, k) >= e.requires[k])) return false;
    return true;
  };
  /* k distinct ability ids offered at a run level-up; comp tells which attack styles the team has */
  Run.offer = function (ab, k, comp) {
    comp = comp || { ranged: true, melee: true };
    var lv = function (id) { return Run.level(ab, id); };
    var pool = D.AB_BASE.filter(function (a) {
      if (lv(a.id) >= a.max) return false;
      if (a.tags === 'ranged' && !comp.ranged) return false;
      if (a.tags === 'melee' && !comp.melee) return false;
      return true;
    });
    var evos = D.EVOLUTIONS.filter(function (e) { return lv(e.id) < e.max && Run.evoReady(ab, e); });
    var out = [], guard = 0;
    while (out.length < k && guard++ < 300) {
      var a = null;
      if (evos.length && out.length === 0 && U.chance(0.12 + 0.1 * evos.length)) a = U.pick(evos);
      else if (pool.length) {
        var rar = U.weighted([1, 2, 3, 4], function (r) { return pool.some(function (x) { return x.rar === r; }) ? BAL.RUN.pickRarity[r - 1] : 0; });
        var c = pool.filter(function (x) { return x.rar === rar; });
        if (!c.length) c = pool;
        a = U.weighted(c, function (x) { return lv(x.id) ? 0.7 : 1; });
      }
      if (a && out.indexOf(a.id) < 0) out.push(a.id);
    }
    return out;
  };
  /* apply a choice; returns true when an evolution was formed (components replaced) */
  Run.pick = function (ab, id) {
    var a = D.AB_BY_ID[id], evo = false, i;
    if (!a) return false;
    if (a.evo && !Run.level(ab, id)) {
      for (i = ab.length - 1; i >= 0; i--) if (a.requires[ab[i].id] !== undefined) ab.splice(i, 1);
      evo = true;
    }
    for (i = 0; i < ab.length; i++) if (ab[i].id === id) { ab[i].lv = Math.min(a.max, (ab[i].lv || 1) + 1); return evo; }
    ab.push({ id: id, lv: 1 });
    return evo;
  };
  Run.addOverflow = function (ab) { var i; for (i = 0; i < ab.length; i++) if (ab[i].id === 'overflow') { ab[i].lv++; return; } ab.push({ id: 'overflow', lv: 1 }); };
})(typeof window !== 'undefined' ? window : globalThis);
