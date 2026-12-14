/* Stat computation: everything that turns saved state into numbers. Pure functions (no DOM). */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var U = LX.Util, D = LX.D, BAL = D.BAL, HB = BAL.HERO;
  var ST = LX.Stats = {};

  /* ---------- player ---------- */
  ST.playerLevel = function (exp) {
    var lv = 1, need = BAL.PLAYER.expBase, g = BAL.PLAYER.expGrowth;
    while (exp >= need && lv < 999) { exp -= need; lv++; need = Math.floor(need * g); }
    return { level: lv, exp: exp, need: need };
  };

  /* ---------- hero progression ---------- */
  /* level cap = 30 x star x (1 + ascension); unlimited once a hero reaches 6 stars and ascension 6 */
  ST.levelCap = function (star, asc) {
    if (star >= 6 && (asc || 0) >= HB.ascMax) return Infinity;
    return HB.levelCapBase * Math.max(1, star) * (1 + (asc || 0));
  };
  ST.heroExpNeed = function (lv) { return Math.floor(HB.expBase * Math.pow(HB.expGrowth, lv - 1)); };
  ST.talents = function (hd) {
    var spent = 0, i, j;
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) spent += hd.tal[i][j];
    return { spent: spent, earned: HB.talentPerAsc * hd.asc + HB.talentPerStar * (hd.star - 1), free: HB.talentPerAsc * hd.asc + HB.talentPerStar * (hd.star - 1) - spent };
  };
  /* branch 0 War: atk%, critDmg%, aspd% | 1 Guard: hp%, def%, dmgRed% | 2 Spirit: crit%, skillPow%, cdr% */
  ST.talentBonus = function (hd) {
    var t = hd.tal, b = {};
    b.atkPct = 3 * t[0][0]; b.critDmg = 4 * t[0][1]; b.aspd = 2 * t[0][2];
    b.hpPct = 4 * t[1][0]; b.defPct = 5 * t[1][1]; b.dmgRed = 1.5 * t[1][2];
    b.crit = 1 * t[2][0]; b.skillPow = 4 * t[2][1]; b.cdr = 2 * t[2][2];
    return b;
  };

  /* ---------- equipment ---------- */
  ST.itemStats = function (it) {
    var out = {}, v, i;
    v = it.mainV * (1 + D.ENH_BONUS * it.enh);
    out[it.main] = v;
    for (i = 0; i < it.subs.length; i++) { var k = it.subs[i].k; out[k] = (out[k] || 0) + it.subs[i].v; }
    return out;
  };
  /* bonus of the items equipped by a hero, including set bonuses */
  ST.equipBonus = function (hd, skipSet) {
    var b = {}, sets = {}, n = 0, i, k;
    D.SLOT_ORDER.forEach(function (slot) {
      var it = hd.equip[slot];
      if (!it) return;
      n++;
      var s = ST.itemStats(it);
      for (k in s) b[k] = (b[k] || 0) + s[k];
      sets[it.set] = (sets[it.set] || 0) + 1;
    });
    if (!skipSet && n >= 2) {
      D.SETS.forEach(function (set) {
        if (sets[set.id] >= 2) for (k in set.two) b[k] = (b[k] || 0) + set.two[k];
        if (sets[set.id] >= 3) for (k in set.three) b[k] = (b[k] || 0) + set.three[k];
      });
    }
    return b;
  };
  ST.setPieces = function (hd) {
    var c = {};
    D.SLOT_ORDER.forEach(function (slot) { var it = hd.equip[slot]; if (it) c[it.set] = (c[it.set] || 0) + 1; });
    return c;
  };

  /* ---------- team wide sources ---------- */
  ST.teamAura = function (team) {
    var a = { atk: 0, hp: 0, def: 0, aspd: 0, regen: 0 }, i, pa;
    for (i = 0; i < team.length; i++) {
      pa = D.HERO_BY_ID[team[i]] && D.HERO_BY_ID[team[i]].pa;
      if (!pa) continue;
      if (pa.t === 'aura') a[pa.stat] += pa.v;
      else if (pa.t === 'auraAll') { a.hp += pa.hp; a.atk += pa.atk; }
      else if (pa.t === 'auraRegen') a.regen += pa.v;
    }
    return a;
  };
  ST.bonds = function (team) {
    var out = [], i;
    for (i = 0; i < D.BONDS.length; i++) if (team.indexOf(D.BONDS[i].a) >= 0 && team.indexOf(D.BONDS[i].b) >= 0) out.push(D.BONDS[i]);
    return out;
  };
  ST.fac = function (state) {
    var f = state.fortress, o = { each: {}, atk: 0, hp: 0, slots: 1, wallHp: 0, wallRegen: 0, gold: 0, exp: 0, towers: [], heal: { regen: 0, revive: Infinity }, storage: { cap: 2, eff: 0 }, smith: { cost: 0, ilvl: 0 }, gift: 0, labRate: 0, preview: false };
    D.FACILITIES.forEach(function (fc) {
      var lv = f[fc.id] || 0, e = fc.eff(lv);
      o.each[fc.id] = { lv: lv, eff: e };
      if (lv <= 0) return;
      switch (fc.id) {
        case 'castle': o.atk += e.atk; o.hp += e.hp; break;
        case 'wall': o.wallHp += e.hp; o.wallRegen += e.regen; break;
        case 'watchtower': o.gold += e.gold; o.exp += e.exp; o.preview = true; break;
        case 'archer': o.towers.push({ id: 'archer', pct: e.pct, cd: e.cd }); break;
        case 'magic': o.towers.push({ id: 'magic', pct: e.pct, cd: e.cd, count: e.count }); break;
        case 'cannon': o.towers.push({ id: 'cannon', pct: e.pct, cd: e.cd, radius: e.radius }); break;
        case 'healing': o.heal.regen += e.regen; o.heal.revive = Math.min(o.heal.revive, e.revive); break;
        case 'barracks': o.slots = e.slots; o.hp += e.hp; break;
        case 'training': o.exp += e.exp; break;
        case 'lab': o.labRate = e.rate; break;
        case 'storage': o.storage.cap = Math.max(o.storage.cap, e.cap); o.storage.eff += e.eff; break;
        case 'blacksmith': o.smith.cost = Math.max(o.smith.cost, e.cost); o.smith.ilvl = Math.max(o.smith.ilvl, e.ilvl); break;
        case 'residence': o.atk += e.stat; o.hp += e.stat; o.gift += e.gift; break;
      }
    });
    /* fortress HP grows with the castle (level × 1.22^level) and the wall */
    o.wallHpMax = 600 * Math.max(1, f.castle || 0) * Math.pow(1.22, f.castle || 0) * (1 + 0.35 * (f.wall || 0)) * (1 + o.hp / 100);
    return o;
  };
  ST.tech = function (state) {
    var t = state.fortress.techs || {}, o = {}, i;
    for (i = 0; i < D.TECHS.length; i++) o[D.TECHS[i].stat] = (o[D.TECHS[i].stat] || 0) + (t[D.TECHS[i].id] || 0) * D.TECHS[i].per;
    return o;
  };
  ST.summonMult = function (state) { return 1 + (ST.tech(state).summ || 0) / 100; };

  /* passive types that are plain self stat modifiers (percent points, same units as equipment) */
  var SELF_PA = ['atkPct', 'hpPct', 'defPct', 'crit', 'critDmg', 'aspd', 'cdr', 'skillPow', 'lifesteal', 'thorns', 'block', 'dodge', 'goldFind'];
  ST.passiveBonus = function (pa) {
    var b = {};
    if (SELF_PA.indexOf(pa.t) >= 0) b[pa.t] = pa.v;
    else if (pa.t === 'hpRegen') b.regen = pa.v;
    else if (pa.t === 'healPow') b.healPow = pa.v;
    else if (pa.t === 'magicPen') b.magicPen = pa.v;
    else if (pa.t === 'summonPower') b.summonPower = pa.v;
    else if (pa.t === 'enrage') b.enrage = pa.v;
    else if (pa.t === 'burnOnHit') b.burn = pa.v;
    else if (pa.t === 'frostbite') b.frostbite = pa.v;
    else if (pa.t === 'stunOnHit') b.stunHit = pa.v;
    else if (pa.t === 'pierceShot') b.pierceShot = pa.v;
    else if (pa.t === 'multishot') b.multishot = pa.v;
    else if (pa.t === 'splash') b.splash = pa.v;
    else if (pa.t === 'healOnCrit') b.healOnCrit = pa.v;
    return b;
  };

  /* ---------- full hero stats ---------- */
  ST.heroStats = function (state, id, opts) {
    opts = opts || {};
    var def = D.HERO_BY_ID[id], hd = state.heroes[id], A = D.ARCH[def.arch], rar = D.RARITY[def.rar].mult;
    var team = opts.team || state.team, fac = opts.fac || ST.fac(state), tech = opts.tech || ST.tech(state);
    var aura = ST.teamAura(team), tb = ST.talentBonus(hd), pb = ST.passiveBonus(def.pa), eb = opts.noEquip ? {} : ST.equipBonus(hd);
    var all = {};
    function add(o) { for (var k in o) all[k] = (all[k] || 0) + o[k]; }
    add(tb); add(pb); add(eb);
    var plv = ST.playerLevel(state.player.exp).level;
    var lv = hd.lv, bond = 0, k;
    ST.bonds(team).forEach(function (b) { if (b.a === id || b.b === id) bond += 1; });
    var core = Math.pow(HB.levelGrowth, lv - 1) * (1 + HB.starMult * (hd.star - 1)) * (1 + HB.ascMult * hd.asc)
      * (1 + HB.playerMult * (plv - 1)) * (1 + HB.affinityMult * hd.aff);
    var s = {
      id: id, hero: def, elem: def.elem, type: A.type, dmgType: A.dmg,
      hp: HB.baseHp * A.hp * rar * core * (1 + (fac.hp) / 100) * (1 + (tech.hp || 0) / 100) * (1 + (all.hpPct || 0) / 100) * (1 + HB.bondHp * bond) * (1 + aura.hp / 100),
      atk: HB.baseAtk * A.atk * rar * core * (1 + HB.weaponMult * hd.wpn) * (1 + fac.atk / 100) * (1 + (tech.atk || 0) / 100) * (1 + HB.bondAtk * bond)
         * (1 + (all.atkPct || 0) / 100) * (1 + aura.atk / 100),
      def: HB.baseDef * A.def * rar * core * (1 + (tech.def || 0) / 100) * (1 + (all.defPct || 0) / 100) * (1 + aura.def / 100),
      crit: A.crit + (all.crit || 0) / 100,
      critDmg: A.critDmg + (all.critDmg || 0) / 100,
      range: A.range * (1 + (all.range || 0) / 100),
      spd: A.spd + (all.spd || 0),
      aspd: A.aspd * (1 + (all.aspd || 0) / 100 + aura.aspd / 100 + (tech.aspd || 0) / 100)
    };
    s.aspd *= 1 + (s.spd - 100) / 400;
    s.skillLv = hd.skill;
    s.lifesteal = (all.lifesteal || 0) / 100;
    s.thorns = (all.thorns || 0) / 100;
    s.block = (all.block || 0) / 100;
    s.dodge = (all.dodge || 0) / 100;
    s.goldFind = (all.goldFind || 0) / 100;
    s.regen = (all.regen || 0) / 100 + aura.regen / 100;
    s.cdr = Math.min(0.6, (all.cdr || 0) / 100);
    s.skillPow = 1 + (all.skillPow || 0) / 100;
    s.healPow = 1 + (all.healPow || 0) / 100 + (tech.heal || 0) / 100;
    s.elemDmg = 1 + (all.elemDmg || 0) / 100;
    s.dmgRed = Math.min(0.75, (all.dmgRed || 0) / 100);
    s.magicPen = (all.magicPen || 0) / 100;
    s.summonPower = 1 + (all.summonPower || 0) / 100 + (tech.summ || 0) / 100;
    s.burn = all.burn || 0; s.burnDur = def.pa.dur || 3;
    s.frostbite = all.frostbite || 0;
    s.stunHit = all.stunHit || 0; s.stunDur = def.pa.dur || 0.8;
    s.pierceShot = all.pierceShot || 0;
    s.multishot = all.multishot || 0;
    s.splash = all.splash || 0;
    s.healOnCrit = all.healOnCrit || 0;
    s.enrage = all.enrage || 0;
    s.bonds = ST.bonds(team).filter(function (b) { return b.a === id || b.b === id; }).length;
    return s;
  };

  /* ---------- enemies ---------- */
  ST.enemyStats = function (def, wave, o) {
    o = o || {};
    var E = BAL.ENEMY, w = Math.max(1, wave), elite = !!o.elite, boss = !!def.isBoss;
    var mult = o.mult || { hp: 1, atk: 1, def: 1, spd: 1, gold: 1, exp: 1 };
    var em = elite ? { hp: E.eliteHp, atk: E.eliteAtk, def: 1.3, spd: 1, gold: E.eliteGold, exp: E.eliteExp } : { hp: 1, atk: 1, def: 1, spd: 1, gold: 1, exp: 1 };
    var cycle = boss ? 1 + 0.35 * (o.rank || 0) : 1;  // bosses get stronger on each repeat cycle
    return {
      hp: E.hpBase * def.hp * em.hp * mult.hp * Math.pow(E.hpGrowth, w - 1) * cycle,
      atk: E.atkBase * def.atk * em.atk * mult.atk * Math.pow(E.atkGrowth, w - 1) * (boss ? cycle : 1),
      def: E.defBase * (def.def || 0) * em.def * mult.def * Math.pow(E.defGrowth, w - 1),
      spd: E.spdBase * def.spd * em.spd * mult.spd,
      gold: E.goldBase * (def.gold || 1) * em.gold * mult.gold * Math.pow(E.goldGrowth, w - 1) * (boss ? 1 + 0.2 * (o.rank || 0) : 1),
      exp: E.expBase * (def.exp || 1) * em.exp * mult.exp * Math.pow(E.expGrowth, w - 1) * (boss ? 1 + 0.2 * (o.rank || 0) : 1)
    };
  };

  /* rough power of one hero (damage per second estimate plus survivability); used for sorting and the team total */
  ST.heroPower = function (s) { return s.atk * s.aspd * (1 + s.crit * (s.critDmg - 1)) * 10 + s.hp * 0.5 + s.def * 5; };
  /* rough team power used for offline estimates and the UI */
  ST.teamPower = function (state) {
    var p = 0, i;
    for (i = 0; i < state.team.length; i++) {
      if (!state.heroes[state.team[i]]) continue;
      p += ST.heroPower(ST.heroStats(state, state.team[i]));
    }
    return p;
  };
})(typeof window !== 'undefined' ? window : globalThis);
