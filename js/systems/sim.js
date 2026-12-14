/* Battle simulation: pure logic (no DOM). The renderer draws it, the UI controls it, Node tests run it headless.
   World: 100 units wide. Enemies spawn at x = -5 and march to the fortress wall at x = 96. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var U = LX.Util, D = LX.D, BAL = D.BAL, ST = LX.Stats, E = BAL.ENEMY, F = BAL.FIELD, RB = BAL.RUN;
  var Sim = LX.Sim = {};
  var K = BAL.DEF_K, WALL_X = F.wallX, MAXN = 90;

  function alive(u) { return u && !u.dead && u.hp > 0; }
  /* damage after DEF: reduction = DEF / (DEF + ATK * K) */
  function mit(raw, def) { var a = raw * K; return raw * a / (a + Math.max(0, def)); }
  function emit(s, type, data) {
    s.events.push(data ? U.extend({ type: type }, data) : { type: type });
    if (s.events.length > 240) s.events.shift();
  }
  function fx(s, type, x, row, ttl, extra) {
    if (s.fx.length > 160) s.fx.shift();
    s.fx.push(U.extend({ type: type, x: x, row: row, t: ttl, t0: ttl }, extra || {}));
  }
  function num(s, x, row, v, kind) {
    if (s.nums.length > MAXN) s.nums.shift();
    s.nums.push({ x: x + U.rnd(-1.4, 1.4), row: row, v: v, t: 0.9, t0: 0.9, kind: kind || 'dmg' });
  }
  /* element helpers */
  function slowEnemy(s, e, pct, dur) {
    if (e.boss) pct *= 0.5;
    if (pct >= e.slowPct || s.t >= e.slowUntil) e.slowPct = Math.min(80, pct);
    e.slowUntil = Math.max(e.slowUntil, s.t + dur);
  }
  function stunEnemy(s, e, dur) {
    var d = e.boss ? dur * (1 - BAL.BOSS_STUN_RESIST) : e.elite ? dur * 0.5 : dur;
    e.stunUntil = Math.max(e.stunUntil, s.t + d);
    e.atkT = Math.max(e.atkT, d);
    fx(s, 'stun', e.x, e.row, d, { size: e.size });
  }

  /* ---------------- hero unit ---------------- */
  /* formation: melee hold the front line, one per lane (row); ranged stand behind. First hero takes the middle lane. */
  function slots(xs) { var o = [], r = [1, 0, 2], i, j; for (i = 0; i < xs.length; i++) for (j = 0; j < 3; j++) o.push({ x: xs[i], row: r[j] }); return o; }
  var POS = { melee: slots(F.frontX), ranged: slots(F.backX) };
  function freePos(s, melee) {
    var order = melee ? POS.melee : POS.ranged, used = {}, i, k;
    for (i = 0; i < s.heroes.length; i++) used[s.heroes[i].x + ':' + s.heroes[i].row] = true;
    for (i = 0; i < order.length; i++) if (!used[order[i].x + ':' + order[i].row]) return { x: order[i].x, row: order[i].row };
    var f = order[order.length - 1];
    return { x: f.x, row: f.row };
  }
  function heroUnit(s, id, slot) {
    var AB = s.AB, hs = ST.heroStats(s.state, id), def = D.HERO_BY_ID[id], A = D.ARCH[def.arch], melee = A.type === 'melee', p = freePos(s, melee);
    var h = {
      kind: 'hero', side: 1, id: id, def: def, st: hs, melee: melee, slot: slot, x: p.x, row: p.row,
      hpMax: hs.hp * (1 + (AB.hp || 0) / 100),
      atk: hs.atk * (1 + (AB.atk || 0) / 100) * (1 + (AB.dmg || 0) / 100),
      def: hs.def * (1 + (AB.def || 0) / 100),
      crit: Math.min(1, hs.crit + (AB.crit || 0) / 100),
      critDmg: hs.critDmg + (AB.critDmg || 0) / 100,
      aspd: hs.aspd * (1 + (AB.aspd || 0) / 100 + (AB.spd || 0) / 400),
      range: hs.range * (1 + (AB.range || 0) / 100),
      sk: def.sk, skPow: (1 + BAL.HERO.skillGrowth * ((s.state.heroes[id] && s.state.heroes[id].skill || 1) - 1)) * hs.skillPow * (1 + (AB.skillPow || 0) / 100),
      cdr: Math.min(0.75, hs.cdr + (AB.cdr || 0) / 100),
      lifesteal: hs.lifesteal + (AB.lifesteal || 0) / 100,
      regen: hs.regen + (AB.regen || 0) / 100,
      thorns: hs.thorns + (AB.thorns || 0) / 100,
      block: Math.min(0.75, hs.block || 0),
      dodge: Math.min(0.75, hs.dodge || 0),
      dmgRed: Math.min(0.85, hs.dmgRed + (AB.dmgRed || 0) / 100),
      healPow: hs.healPow, magicPen: hs.magicPen, summonPower: hs.summonPower,
      elem: hs.elem, dmgType: A.dmg,
      ex: { burn: hs.burn, burnDur: hs.burnDur, frost: hs.frostbite, stun: hs.stunHit, stunDur: hs.stunDur, splash: hs.splash, multishot: hs.multishot, healOnCrit: hs.healOnCrit, enrage: hs.enrage, elemDmg: hs.elemDmg, pierceShot: hs.pierceShot },
      cd: 0, skCd: 0.8 + slot * 0.4, anim: 0, casts: 0, dmgDone: 0, kills: 0,
      buffs: [], dots: [], shield: 0, shieldUntil: 0, healBanUntil: 0,
      dead: false, reviveAt: 0, secondWind: AB.secondWind || 0, hitT: 0, echoing: false
    };
    h.hp = h.hpMax;
    return h;
  }

  /* ---------------- summoned unit ---------------- */
  function summonUnit(s, owner, kind, x, ttl) {
    var S = D.SUMMONS[kind], pw = owner.summonPower || 1;
    var u = {
      kind: 'summon', summon: kind, side: 1, owner: owner, id: kind, def: null, melee: S.type === 'melee',
      x: x, row: owner.row, hpMax: owner.hpMax * S.hp / 100 * pw, hp: 0, atk: owner.atk * S.atk / 100 * pw, def: owner.def * 0.3,
      crit: 0.05, critDmg: 1.5, aspd: S.aspd, range: S.range, elem: S.elem, dmgType: S.dmg, meleeReach: S.type === 'melee',
      ttl: ttl, cd: 0.2, anim: 0, buffs: [], dots: [], shield: 0, shieldUntil: 0, regen: 0, lifesteal: 0, thorns: 0, dmgRed: 0,
      dead: false, hitT: 0, berserk: false
    };
    u.hp = u.hpMax;
    if (kind === 'clone') u.berserk = !!s.AB.cloneBerserk;
    s.summons.push(u);
    return u;
  }

  /* ---------------- enemy unit ---------------- */
  function enemyUnit(s, ent, x) {
    var def = ent.def, tr = def.traits || {}, es = ST.enemyStats(def, s.wave, { elite: ent.elite, rank: ent.rank, mult: s.mult });
    if (ent.child) { es.hp *= tr.split.mult; es.atk *= tr.split.mult; es.gold *= 0.15; es.exp *= 0.15; }
    if (ent.minion) { es.hp *= 0.6; es.gold *= 0.4; es.exp *= 0.4; }
    var boss = !!ent.boss, row0 = ent.row !== undefined ? ent.row : U.rndi(0, 2);
    return {
      kind: 'enemy', side: -1, defn: def, elite: !!ent.elite, boss: boss, rank: ent.rank, child: !!ent.child, noSplit: !!ent.child || !!ent.minion,
      x: x, row: row0, rowF: row0, hp: es.hp, hpMax: es.hp, atk: es.atk, def: es.def, spd: es.spd, gold: es.gold, exp: es.exp,
      elem: def.elem, size: def.size * (ent.elite ? 1.35 : 1) * (ent.child ? 0.6 : 1),
      atkCd: boss ? 2.0 : ent.elite ? 1.5 : 1.6, atkT: U.rnd(0.4, 1.0),
      range: tr.ranged ? tr.ranged.range : 0, shootCd: tr.ranged ? tr.ranged.cd : 1.6,
      fly: !!tr.fly, ghost: !!tr.ghost, tr: tr,
      slowPct: 0, slowUntil: 0, stunUntil: 0, defDown: 0, defDownUntil: 0, atkDown: 0, atkDownUntil: 0,
      dots: [], rage: 0, atkUp: 0, aspdUp: 0, shield: 0, shieldUntil: 0, phase: -1, spT: [], done: [], buffs: [],
      chargeT: tr.charge ? tr.charge.every : 0, slamT: tr.slam ? tr.slam.every : 0,
      dead: false, hitT: 0, anim: 0, stopOff: U.rnd(0, 1.6), spawnT: 0.45
    };
  }
  function spawnEnemy(s, ent, x) {
    if (s.enemies.length >= 90) return null;
    var e = enemyUnit(s, ent, x);
    s.enemies.push(e);
    fx(s, 'spawn', e.x, e.row, 0.45, { size: e.size });
    if (e.boss) { emit(s, 'bossSpawn', { id: e.defn.id, hp: e.hpMax, x: e.x }); s.shake = Math.max(s.shake, 0.8); }
    return e;
  }

  /* ---------------- creation ---------------- */
  Sim.create = function (state, cfg) {
    cfg = cfg || {};
    var mode = cfg.mode || 'main', ab = cfg.ab || [], i;
    var s = {
      mode: mode, t: 0, speed: 1, paused: false, result: 'running', state: state, ab: ab, AB: Run.agg(ab),
      wave: 1, info: null, list: [], total: 0, spawned: 0, spawnT: 0.6, interval: 1, waveDone: false, clearT: 0,
      waveKills: 0, waveGold: 0, waveExp: 0, waveStart: 0, waveLen: 0, inter: E.interWaveDelay,
      mult: { hp: 1, atk: 1, def: 1, spd: 1, gold: 1, exp: 1 }, healMult: 1, mod: null,
      heroes: [], enemies: [], summons: [], projs: [], turrets: [], towers: [], zones: [], fx: [], nums: [], events: [], pend: [],
      wall: { hp: 1, max: 1, hitT: 0 }, abT: {}, shake: 0,
      kills: 0, gold: 0, exp: 0, items: 0, bosses: 0, downed: 0, revives: 0, crits: 0,
      rl: cfg.rl || state.run.rl || 1, rx: cfg.rx || state.run.rx || 0, pick: null, pending: 0, overflow: 0,
      auto: cfg.auto !== undefined ? !!cfg.auto : state.run.auto !== false,
      tier: cfg.tier || 0, floor: cfg.floor || 0, goldFind: 0, refHero: null, refAtk: 0
    };
    s.fac = ST.fac(state);
    s.tech = ST.tech(state);
    s.wave = mode === 'main' ? Math.max(1, cfg.wave || state.run.wave || 1) : 1;
    var n = Math.min(s.fac.slots, state.team.length);
    for (i = 0; i < n; i++) if (state.heroes[state.team[i]]) s.heroes.push(heroUnit(s, state.team[i], i));
    s.wall.max = s.fac.wallHpMax;
    s.wall.hp = s.wall.max;
    Sim.refresh(s, true);
    loadWave(s);
    return s;
  };
  var Run = LX.Run;

  /* rebuild everything that depends on the fortress / hero stats, keeping the battle state */
  Sim.refresh = function (s, keepWall) {
    var old = {}, i, h, fac, ratio = s.wall.max ? s.wall.hp / s.wall.max : 1;
    for (i = 0; i < s.heroes.length; i++) old[s.heroes[i].id] = s.heroes[i];
    fac = ST.fac(s.state);
    s.fac = fac; s.tech = ST.tech(s.state); s.AB = Run.agg(s.ab);
    var slots = Math.min(fac.slots, s.state.team.length), heroes = [], k, o;
    for (i = 0; i < slots; i++) {
      k = s.state.team[i];
      if (!s.state.heroes[k]) continue;
      h = heroUnit(s, k, i);
      o = old[k];
      if (o) {
        h.x = o.x; h.row = o.row; h.cd = o.cd; h.skCd = o.skCd; h.casts = o.casts; h.dmgDone = o.dmgDone; h.kills = o.kills; h.anim = o.anim;
        h.buffs = o.buffs; h.shield = o.shield; h.shieldUntil = o.shieldUntil; h.healBanUntil = o.healBanUntil;
        if (o.dead) { h.dead = true; h.reviveAt = o.reviveAt; h.hp = 0; }
        else h.hp = Math.min(h.hpMax, h.hpMax * Math.max(0.01, o.hp / o.hpMax));
        if (keepWall) { h.hp = h.hpMax; h.dead = false; h.reviveAt = 0; h.buffs = []; h.shield = 0; }
      }
      heroes.push(h);
    }
    s.heroes = heroes;
    s.goldFind = 0; s.refHero = null;
    for (i = 0; i < heroes.length; i++) {
      s.goldFind += heroes[i].st.goldFind || 0;
      if (!s.refHero || heroes[i].atk > s.refHero.atk) s.refHero = heroes[i];
    }
    s.refAtk = s.refHero ? s.refHero.atk : 0;
    s.towers = [];
    for (i = 0; i < fac.towers.length; i++) { var tw = { t: 0.4 + i * 0.3 }; U.extend(tw, fac.towers[i]); s.towers.push(tw); }
    s.wall.max = fac.wallHpMax;
    s.wall.hp = keepWall ? s.wall.max : Math.max(1, s.wall.max * ratio);
  };

  function loadWave(s) {
    var info = s.mode === 'tower' ? LX.Wave.tower(s.floor) : s.mode === 'boss' ? LX.Wave.boss(s.tier) : LX.Wave.make(s.wave);
    var i;
    s.info = info; s.wave = info.n; s.list = info.list; s.total = info.list.length;
    s.spawned = 0; s.spawnT = 0.6; s.interval = info.interval;
    s.waveDone = false; s.clearT = 0; s.waveKills = 0; s.waveGold = 0; s.waveExp = 0; s.waveStart = s.t; s.waveLen = 0;
    s.mod = info.mod || null;
    s.mult = info.mult || LX.Wave.modMult(s.mod) || { hp: 1, atk: 1, def: 1, spd: 1, gold: 1, exp: 1 };
    s.healMult = s.mod && s.mod.heal ? 1 + s.mod.heal : 1;
    for (i = 0; i < s.heroes.length; i++) {
      s.heroes[i].secondWind = s.AB.secondWind || 0;
      if (s.AB.rally) s.heroes[i].buffs.push({ id: 'rally', stat: 'atk', val: s.AB.rally, until: s.t + 10 });
    }
    emit(s, 'waveStart', { wave: s.wave, boss: !!info.boss, zone: info.zone ? info.zone.id : null, floor: s.floor, tier: s.tier, mod: s.mod ? s.mod.id : null, list: info.list.length });
  }
  Sim.zone = D.zoneForWave;

  /* ---------------- queries used by the HUD and renderer ---------------- */
  Sim.aliveCount = function (s) { var n = 0, i; for (i = 0; i < s.enemies.length; i++) if (alive(s.enemies[i])) n++; return n; };
  Sim.boss = function (s) { for (var i = 0; i < s.enemies.length; i++) if (s.enemies[i].boss && alive(s.enemies[i])) return s.enemies[i]; return null; };
  Sim.teamDps = function (s) { var d = 0, i; for (i = 0; i < s.heroes.length; i++) { var h = s.heroes[i]; if (h.dead) continue; d += heroAtk(s, h) * heroAspd(s, h) * (1 + h.crit * (h.critDmg - 1)); } return d; };
  Sim.drain = function (s) { var e = s.events; s.events = []; return e; };

  /* ---------------- part 2: combat ---------------- */
  function bsum(u, stat) { var v = 0, i; for (i = 0; i < u.buffs.length; i++) if (u.buffs[i].stat === stat) v += u.buffs[i].val; return v; }
  function pruneBuffs(s, u) { var i; for (i = u.buffs.length - 1; i >= 0; i--) if (s.t >= u.buffs[i].until) u.buffs.splice(i, 1); }
  function heroAtk(s, u) {
    var a = u.atk * (1 + bsum(u, 'atk') / 100);
    if (u.ex && u.ex.enrage) a *= 1 + u.ex.enrage / 100 * Math.floor(10 * (1 - Math.max(0, u.hp) / u.hpMax));
    if (s.AB.berserkAtk && u.hp / u.hpMax < (s.AB.berserkThresh || 40) / 100) a *= 1 + s.AB.berserkAtk / 100;
    if (u.berserk) a *= 1.5;
    return a;
  }
  function heroAspd(s, u) {
    var a = u.aspd * (1 + bsum(u, 'aspd') / 100), f = u.hp / u.hpMax;
    if (s.AB.berserkAspd && f < (s.AB.berserkThresh || 40) / 100) a *= 1 + s.AB.berserkAspd / 100;
    if (s.AB.bloodAspd && f < 0.5) a *= 1 + s.AB.bloodAspd / 100;
    if (u.berserk) a *= 1.5;
    return Math.min(a, 14);
  }
  function heroDef(s, u) { return u.def * (1 + bsum(u, 'def') / 100); }
  function heroLifesteal(s, u) {
    return u.lifesteal + ((s.AB.bloodLifesteal && u.hp / u.hpMax < 0.5) ? s.AB.bloodLifesteal / 100 : 0);
  }
  function enemyAtk(s, e) { return e.atk * (1 + e.rage / 100) * (1 + e.atkUp / 100) * (1 - (s.t < e.atkDownUntil ? e.atkDown : 0)) * (1 + bsum(e, 'atk') / 100); }

  /* damage dealt to an enemy before shields: crit, element, DEF */
  function enemyDamage(s, src, e, raw, o) {
    o = o || {};
    var crit = !o.noCrit && src && U.chance(src.crit);
    var dmg = raw * (crit ? src.critDmg : 1);
    if (src && src.ex && src.ex.elemDmg) dmg *= src.ex.elemDmg;
    if (s.AB.execute && e.hp < e.hpMax * 0.3) dmg *= 1 + s.AB.execute / 100;
    dmg *= D.elemMult(src ? src.elem : 'neutral', e.elem);
    if (e.ghost && src && src.dmgType === 'phys') dmg *= 1 - e.tr.ghost.resist;
    var def = e.def * (1 - (s.t < e.defDownUntil ? e.defDown : 0));
    if (src && src.dmgType === 'magic' && src.magicPen) def *= 1 - src.magicPen;
    dmg = mit(dmg, def);
    if (e.boss && e.tr.meleeResist && src && src.melee) dmg *= 1 - e.tr.meleeResist;
    return { dmg: dmg, crit: crit };
  }
  /* true damage as % of Max HP (fortress towers): bosses and elites resist 70% */
  function pctDamage(s, e, f) {
    if (!alive(e)) return 0;
    return hitEnemy(s, e, e.hpMax * f * (e.boss || e.elite ? 0.3 : 1), null, { kind: 'tower' });
  }
  function onKill(s, e, src) {
    e.dead = true; e.hp = 0;
    s.kills++; s.waveKills++;
    var AB = s.AB, g = e.gold * (1 + (AB.gold || 0) / 100 + s.goldFind + (s.fac.gold || 0) / 100 + (s.tech.gold || 0) / 100);
    var xp = e.exp * (1 + (AB.exp || 0) / 100 + (s.fac.exp || 0) / 100 + (s.tech.exp || 0) / 100);
    s.gold += g; s.exp += xp; s.waveGold += g; s.waveExp += xp;
    if (src && src.kind === 'hero') src.kills++;
    fx(s, 'death', e.x, e.row, 0.5, { size: e.size, boss: e.boss });
    if (e.boss) { s.bosses++; s.shake = Math.max(s.shake, 1); emit(s, 'bossKill', { id: e.defn.id, wave: s.wave, x: e.x, row: e.row }); }
    emit(s, 'kill', { id: e.defn.id, boss: e.boss, elite: e.elite, elem: e.elem, x: e.x, row: e.row, gold: g, exp: xp });
    if (e.tr.split && !e.noSplit) {
      for (var i = 0; i < e.tr.split.count; i++) spawnEnemy(s, { def: e.defn, child: true }, e.x - 1 - i * 1.2);
      emit(s, 'split', { x: e.x });
    }
    if (src && src.kind === 'hero' && AB.adrenaline) stackBuff(s, src, 'adr', 'aspd', AB.adrenaline, 4, AB.adrenalineMax);
    if (AB.warcry) for (var j = 0; j < s.heroes.length; j++) if (!s.heroes[j].dead) stackBuff(s, s.heroes[j], 'warcry', 'atk', AB.warcry, 5, AB.warcryMax);
    if (s.mode === 'main') s.rx += RB.expPerKill;
  }
  function hitEnemy(s, e, dmg, src, o) {
    o = o || {};
    if (!alive(e)) return 0;
    if (e.shield > 0) { var abs = Math.min(e.shield, dmg); e.shield -= abs; dmg -= abs; if (abs > 0) fx(s, 'shieldHit', e.x, e.row, 0.25, { size: e.size }); }
    if (e.tr.enrage) e.rage = Math.min(e.tr.enrage.max, e.rage + e.tr.enrage.perHit);
    e.hp -= dmg; e.hitT = 0.12;
    if (src && src.kind === 'hero') { src.dmgDone += dmg; if (o.crit) s.crits++; }
    if (!o.silent) num(s, e.x, e.row, dmg, o.crit ? 'crit' : (o.kind === 'tower' ? 'tower' : o.dot ? 'dot' : 'dmg'));
    if (e.hp <= 0) onKill(s, e, src);
    return dmg;
  }
  function stackBuff(s, u, id, stat, val, dur, max) {
    var n = 0, i;
    for (i = 0; i < u.buffs.length; i++) if (u.buffs[i].id === id) { u.buffs[i].until = s.t + dur; n++; }
    if (n < max) u.buffs.push({ id: id, stat: stat, val: val, until: s.t + dur, stack: true });
  }
  function healUnit(s, u, amt, pow, silent) {
    if (!alive(u) || amt <= 0) return 0;
    amt *= (pow || 1) * s.healMult * (s.t < u.healBanUntil ? 0.5 : 1);
    if (u.hp >= u.hpMax) return 0;
    var real = Math.min(u.hpMax - u.hp, amt);
    u.hp += real;
    if (!silent && real > u.hpMax * 0.01) { num(s, u.x, u.row, real, 'heal'); fx(s, 'heal', u.x, u.row, 0.5); }
    return real;
  }
  function healTeamPct(s, pct) { for (var i = 0; i < s.heroes.length; i++) healUnit(s, s.heroes[i], s.heroes[i].hpMax * pct / 100, 1, true); }
  function heroDown(s, h) {
    if (h.secondWind > 0) {
      h.secondWind--; h.hp = h.hpMax * 0.3;
      fx(s, 'wind', h.x, h.row, 0.7); emit(s, 'secondWind', { id: h.id });
      return;
    }
    h.hp = 0; h.dead = true; h.buffs.length = 0; h.shield = 0; h.dots.length = 0;
    h.reviveAt = isFinite(s.fac.heal.revive) ? s.t + s.fac.heal.revive : 0;
    s.downed++;
    fx(s, 'down', h.x, h.row, 0.8); emit(s, 'heroDown', { id: h.id });
  }
  function damageHero(s, h, raw, o) {
    o = o || {};
    if (!alive(h)) return 0;
    var dmg = mit(raw, heroDef(s, h));
    if (h.dodge && U.chance(h.dodge)) { num(s, h.x, h.row, 0, 'miss'); return 0; }
    if (h.block && U.chance(h.block)) dmg *= 0.7;
    dmg *= 1 - h.dmgRed;
    if (h.shield > 0) { var abs = Math.min(h.shield, dmg); h.shield -= abs; dmg -= abs; }
    h.hp -= dmg; h.hitT = 0.12;
    if (!o.silent) num(s, h.x, h.row, dmg, 'taken');
    if (h.thorns > 0 && o.src && alive(o.src) && !o.dot) hitEnemy(s, o.src, h.thorns * dmg, h, { silent: true });
    if (h.hp <= 0) heroDown(s, h);
    return dmg;
  }
  function damageWall(s, raw, src) {
    var dmg = raw;
    s.wall.hp -= dmg; s.wall.hitT = 0.25;
    num(s, WALL_X - 3, 1, dmg, 'wall');
    if (dmg > s.wall.max * 0.04) s.shake = Math.max(s.shake, 0.3);
    emit(s, 'wallHit', { dmg: dmg, src: src ? src.defn.id : null });
    if (s.wall.hp <= 0) defeat(s);
  }
  function defeat(s) {
    if (s.result !== 'running') return;
    s.wall.hp = 0; s.result = 'defeat';
    emit(s, 'defeat', { wave: s.wave, kills: s.kills, gold: s.gold, exp: s.exp });
  }

  /* foremost living enemy within reach (melee in the back ranks reach over the front line) */
  function targetFor(s, u) {
    var best = null, i, e, d, r = u.range + (u.kind === 'hero' && u.melee ? Math.max(0, u.x - F.frontX[0]) : 0);
    for (i = 0; i < s.enemies.length; i++) {
      e = s.enemies[i];
      if (!alive(e)) continue;
      d = Math.abs(e.x - u.x);
      if (d <= r + e.size * 0.5 && (!best || e.x > best.x)) best = e;
    }
    return best;
  }
  function enemiesNear(s, x, r, skip) {
    var out = [], i, e;
    for (i = 0; i < s.enemies.length; i++) {
      e = s.enemies[i];
      if (!alive(e) || e === skip) continue;
      if (Math.abs(e.x - x) <= r + e.size * 0.5) out.push(e);
    }
    return out;
  }
  /* single hit: mitigation + crit roll, damage application, on-hit effects */
  function strike(s, src, e, raw, o) {
    o = o || {};
    if (!alive(e)) return 0;
    var r = enemyDamage(s, src, e, raw, o);
    var dealt = hitEnemy(s, e, r.dmg, src, { crit: r.crit, noProc: o.noProc, dot: o.dot, kind: o.kind });
    if (!o.dot) onHit(s, src, e, dealt, r.crit, o);
    return dealt;
  }
  function onHit(s, src, e, dmg, crit, o) {
    o = o || {};
    if (src.kind === 'hero') {
      var ls = heroLifesteal(s, src);
      if (ls) healUnit(s, src, dmg * ls, 1, true);
    }
    if (o.noProc || o.dot) return;
    var AB = s.AB, i, list;
    if (crit) {
      if (AB.critHeal) healTeamPct(s, AB.critHeal);
      if (src.ex && src.ex.healOnCrit) healTeamPct(s, src.ex.healOnCrit);
    }
    if (AB.venom && !e.boss) e.dots.push({ dps: dmg * AB.venom / 100 / AB.venomDur, until: s.t + AB.venomDur, src: src });
    if (AB.frostbite) slowEnemy(s, e, AB.frostbite, 2);
    if (src.ex && src.ex.frost) slowEnemy(s, e, src.ex.frost, 2);
    if (src.ex && src.ex.burn && U.chance(src.ex.burn / 100)) e.dots.push({ dps: heroAtk(s, src) * 0.3, until: s.t + src.ex.burnDur, src: src, burn: true });
    if (src.ex && src.ex.stun && U.chance(src.ex.stun / 100) && s.t >= (e.stunCd || 0)) { stunEnemy(s, e, src.ex.stunDur); e.stunCd = s.t + 3; }   // proc stuns cannot lock a target
    if (AB.timewarp && U.chance(AB.timewarp / 100)) src.skCd = 0;
    if (AB.chain && U.chance(AB.chain / 100)) chainLightning(s, src, e, heroAtk(s, src) * AB.chainPct / 100, AB.chainJumps);
    if (AB.explode && U.chance(AB.explode / 100)) explode(s, src, e.x, 4, heroAtk(s, src) * AB.explodePct / 100, e, AB.freezeDur, 'explode');
  }
  function chainLightning(s, src, from, raw, jumps) {
    var hit = [from], cur = from, i, j, e, best, bd, d;
    for (i = 0; i < jumps; i++) {
      best = null; bd = 10;
      for (j = 0; j < s.enemies.length; j++) {
        e = s.enemies[j];
        if (!alive(e) || hit.indexOf(e) >= 0) continue;
        d = Math.abs(e.x - cur.x);
        if (d < bd) { bd = d; best = e; }
      }
      if (!best) break;
      strike(s, src, best, raw, { noCrit: true, noProc: true });
      fx(s, 'bolt', (cur.x + best.x) / 2, best.row, 0.25, { len: Math.max(2, Math.abs(best.x - cur.x)) });
      hit.push(best); cur = best;
    }
  }
  function explode(s, src, x, r, raw, skip, freeze, type) {
    var list = enemiesNear(s, x, r), i;
    fx(s, type || 'explode', x, skip ? skip.row : 1, 0.45, { r: r });
    for (i = 0; i < list.length; i++) {
      strike(s, src, list[i], raw, { noProc: true });
      if (freeze && alive(list[i]) && s.t >= (list[i].freezeCd || 0)) { stunEnemy(s, list[i], freeze); list[i].freezeCd = s.t + 5; }
    }
  }
  function fireProj(s, src, tgt, raw, o) {
    o = o || {};
    s.projs.push({
      x: o.x !== undefined ? o.x : src.x, row: o.row !== undefined ? o.row : src.row, tgt: tgt, lx: tgt.x, ly: tgt.row,
      raw: raw, src: src, speed: o.speed || 46, pierce: o.pierce || 0, hit: [tgt], kind: o.kind || 'arrow', elem: src ? src.elem : 'neutral',
      side: o.side !== undefined ? o.side : (src ? src.side : 1), noProc: !!o.noProc, pct: o.pct || 0, traits: !!o.traits, home: o.home
    });
  }
  function otherTargets(s, h, skip, n) {
    var out = [], i, e, d;
    for (i = 0; i < s.enemies.length && out.length < n; i++) {
      e = s.enemies[i];
      if (!alive(e) || e === skip) continue;
      d = Math.abs(e.x - h.x);
      if (d <= h.range + e.size * 0.5) out.push(e);
    }
    return out;
  }
  function heroAttack(s, h, noProc) {
    var t = targetFor(s, h);
    if (!t) return false;
    h.anim = 0.25;
    var raw = heroAtk(s, h), i, extra, list;
    if (h.melee) {
      strike(s, h, t, raw, { noProc: noProc });
      fx(s, 'slash', t.x, t.row, 0.22, { size: t.size });
      if (h.ex.splash && !noProc) {
        list = enemiesNear(s, t.x, 2.2, t);
        for (i = 0; i < list.length; i++) strike(s, h, list[i], raw * h.ex.splash / 100, { noCrit: true, noProc: true });
      }
      if (s.AB.twin && !noProc && U.chance(s.AB.twin / 100)) {
        s.pend.push({ t: 0.12, fn: function () {
          var t2 = alive(h) && targetFor(s, h);
          if (t2) { strike(s, h, t2, heroAtk(s, h), { noProc: true }); fx(s, 'slash', t2.x, t2.row, 0.22, { size: t2.size }); }
        } });
      }
    } else {
      fireProj(s, h, t, raw, { noProc: noProc, pierce: (s.AB.pierce || 0) + (h.ex.pierceShot || 0) });
      extra = (s.AB.extraProj || 0);
      if (extra) {
        list = otherTargets(s, h, t, extra);
        for (i = 0; i < extra; i++) fireProj(s, h, list[i % Math.max(1, list.length)] || t, raw * 0.5, { noProc: noProc, pierce: 0 });
      }
      if (h.ex.multishot && !noProc && U.chance(h.ex.multishot / 100)) fireProj(s, h, t, raw, { noProc: true });
    }
    return true;
  }
  /* generic attack for summons and turrets */
  function unitAttack(s, u, noProc) {
    var t = targetFor(s, u);
    if (!t) return false;
    u.anim = 0.25;
    var raw = u.atk * (u.berserk ? 1.5 : 1);
    if (u.melee) { strike(s, u, t, raw, { noProc: true }); fx(s, 'slash', t.x, t.row, 0.2, { size: t.size * 0.7 }); }
    else fireProj(s, u, t, raw, { noProc: true, kind: u.summon === 'shade' ? 'shade' : 'orb', speed: 34 });
    return true;
  }

  /* ---------------- active skills ---------------- */
  function castSkill(s, h) {
    var sk = h.sk;
    if (!sk) return false;
    var t = targetFor(s, h);
    if (!t) return false;
    var echo = h.echoing;
    var m = h.skPow * (echo ? 0.6 : 1), raw = heroAtk(s, h), i, e, list, n;
    var pow = (sk.pow || 0) / 100 * m, pct = (sk.pct || 0) / 100 * m;
    var dur = sk.dur || 0;
    h.echoing = false;
    if (!echo) h.skCd = sk.cd * (1 - h.cdr);
    h.casts++; h.anim = 0.4;
    fx(s, 'cast', h.x, h.row, 0.45, { elem: h.elem });
    emit(s, 'skill', { id: h.id, x: h.x, row: h.row, elem: h.elem, name: sk.n, type: sk.t });
    function healTarget(u, amt) { healUnit(s, u, amt, h.healPow); }
    function heroesAll() { return s.heroes.filter(function (u) { return !u.dead; }); }
    function aoe(x, r, frac, o) {
      var l = enemiesNear(s, x, r), i2;
      for (i2 = 0; i2 < l.length; i2++) strike(s, h, l[i2], raw * frac, U.extend({ noProc: true }, o || {}));
      return l;
    }
    switch (sk.t) {
      case 'strike': strike(s, h, t, raw * pow, { noProc: true }); fx(s, 'slashBig', t.x, t.row, 0.35, { size: t.size }); break;
      case 'cleave': aoe(h.melee ? h.x - 1.5 : t.x, sk.radius, pow); fx(s, 'cleave', h.melee ? h.x - 1.5 : t.x, t.row, 0.4, { r: sk.radius }); break;
      case 'dash':
        for (i = 0; i < sk.hits; i++) {
          s.pend.push({ t: 0.08 * i, fn: (function (k) { return function () {
            var t2 = alive(h) && targetFor(s, h);
            if (t2) { strike(s, h, t2, heroAtk(s, h) * (sk.pow / 100) * m, { noProc: true }); fx(s, 'slash', t2.x, t2.row, 0.22, { size: t2.size, big: k % 2 === 1 }); }
          }; })(i) });
        }
        break;
      case 'volley':
        list = otherTargets(s, h, t, sk.count - 1); list.unshift(t); n = list.length;
        for (i = 0; i < sk.count; i++) fireProj(s, h, list[i % n] || t, raw * pow, { noProc: true, speed: 52 });
        break;
      case 'burstFire':
        for (i = 0; i < sk.count; i++) {
          s.pend.push({ t: 0.06 * i, fn: (function () { return function () {
            var t2 = alive(h) && targetFor(s, h);
            if (t2) { strike(s, h, t2, heroAtk(s, h) * (sk.pow / 100) * m, { noProc: true }); fx(s, 'hit', t2.x, t2.row, 0.2); }
          }; })() });
        }
        break;
      case 'beam':
        list = s.enemies; n = h.x;
        for (i = 0; i < list.length; i++) { e = list[i]; if (alive(e) && e.x <= n + 1 && e.x >= n - h.range * 2.5) strike(s, h, e, raw * pow, { noProc: true }); }
        fx(s, 'beam', n - h.range * 1.25, h.row, 0.4, { len: h.range * 2.5, elem: h.elem });
        break;
      case 'chain': strike(s, h, t, raw * pow, { noProc: true }); fx(s, 'bolt', t.x, t.row, 0.3, { len: 3 }); chainLightning(s, h, t, raw * pow * 0.85, sk.jumps); break;
      case 'meteor': {
        var best = t, bn = -1;
        list = s.enemies;
        for (i = 0; i < list.length; i++) if (alive(list[i])) { var c = enemiesNear(s, list[i].x, 5).length; if (c > bn) { bn = c; best = list[i]; } }
        meteorAt(s, h, best.x, best.row, 5, raw * pow, 0.5);
        break;
      }
      case 'rain': for (i = 0; i < sk.count; i++) { var r = U.pick(s.enemies.filter(alive)) || t; meteorAt(s, h, r.x + U.rnd(-3, 3), r.row, 4, raw * pow, 0.3 + i * 0.22); } break;
      case 'bomb': for (i = 0; i < sk.count; i++) { var b = U.pick(s.enemies.filter(alive)) || t; bombAt(s, h, b.x + U.rnd(-2, 2), b.row, sk.radius, raw * pow, 0.4 + i * 0.2); } break;
      case 'nova': aoe(h.x, sk.radius, pow); list = enemiesNear(s, h.x, sk.radius); for (i = 0; i < list.length; i++) slowEnemy(s, list[i], sk.slow, dur); fx(s, 'nova', h.x, h.row, 0.5, { r: sk.radius, elem: h.elem }); break;
      case 'stun': aoe(t.x, sk.radius, pow); list = enemiesNear(s, t.x, sk.radius); for (i = 0; i < list.length; i++) stunEnemy(s, list[i], dur); fx(s, 'stomp', t.x, t.row, 0.45, { r: sk.radius }); break;
      case 'dot': {
        var d0 = strike(s, h, t, raw * pow, { noProc: true });
        var per = enemyDamage(s, h, t, raw * pow, { noCrit: true }).dmg;
        t.dots.push({ dps: per / dur, until: s.t + dur, src: h, burn: h.elem === 'fire' });
        fx(s, 'hit', t.x, t.row, 0.3, { elem: h.elem });
        break;
      }
      case 'drain': { var d1 = strike(s, h, t, raw * pow, { noProc: true }); healTarget(h, d1 * sk.ratio / 100); fx(s, 'drain', h.x, h.row, 0.4); break; }
      case 'execute': strike(s, h, t, raw * (sk.pow / 100) * (t.hp < t.hpMax * sk.thresh ? 1 + sk.bonus / 100 : 1) * m, { noProc: true }); fx(s, 'slashBig', t.x, t.row, 0.4, { size: t.size, elem: h.elem }); break;
      case 'snipe': {
        var hi = t; list = s.enemies;
        for (i = 0; i < list.length; i++) if (alive(list[i]) && list[i].hp > hi.hp && Math.abs(list[i].x - h.x) <= h.range) hi = list[i];
        strike(s, h, hi, raw * pow, { noProc: true }); fx(s, 'snipe', h.x, h.row, 0.35, { tx: hi.x }); break;
      }
      case 'heal': {
        var hurt = heroesAll().sort(function (a, b) { return (b.hpMax - b.hp) / b.hpMax - (a.hpMax - a.hp) / a.hpMax; });
        for (i = 0; i < Math.min(sk.count, hurt.length); i++) { healTarget(hurt[i], raw * pct); if (sk.regen) hurt[i].buffs.push({ id: 'regen', stat: 'regen', val: sk.regen, until: s.t + dur }); }
        break;
      }
      case 'healAll': list = heroesAll(); for (i = 0; i < list.length; i++) healTarget(list[i], raw * pct); fx(s, 'healAll', h.x, 0.5, 0.6, { elem: h.elem }); break;
      case 'sanctuary':
        list = heroesAll(); for (i = 0; i < list.length; i++) { healTarget(list[i], raw * pct); list[i].buffs.push({ id: 'regen', stat: 'regen', val: sk.regen, until: s.t + dur }); }
        fx(s, 'sanctuary', h.x, 0.5, 0.8, { elem: h.elem });
        break;
      case 'shield': list = heroesAll(); for (i = 0; i < list.length; i++) { list[i].shield = Math.max(list[i].shield, list[i].hpMax * pct); list[i].shieldUntil = s.t + dur; } fx(s, 'shieldAll', h.x, 0.5, 0.6); break;
      case 'buffAtk': list = heroesAll(); for (i = 0; i < list.length; i++) list[i].buffs.push({ id: 'atkUp', stat: 'atk', val: pct * 100, until: s.t + dur }); fx(s, 'buff', h.x, 0.5, 0.6, { elem: 'fire' }); emit(s, 'teamBuff', { stat: 'atk' }); break;
      case 'buffAspd': list = heroesAll(); for (i = 0; i < list.length; i++) list[i].buffs.push({ id: 'aspdUp', stat: 'aspd', val: pct * 100, until: s.t + dur }); fx(s, 'buff', h.x, 0.5, 0.6, { elem: 'thunder' }); emit(s, 'teamBuff', { stat: 'aspd' }); break;
      case 'debuffDef': aoe(t.x, sk.radius, pow); list = enemiesNear(s, t.x, sk.radius); for (i = 0; i < list.length; i++) { list[i].defDown = Math.max(list[i].defDown, pct); list[i].defDownUntil = s.t + dur; } fx(s, 'curse', t.x, t.row, 0.5, { r: sk.radius, elem: h.elem }); break;
      case 'curse': aoe(t.x, 6, pow); list = enemiesNear(s, t.x, 6); for (i = 0; i < list.length; i++) { list[i].atkDown = Math.max(list[i].atkDown, pct); list[i].atkDownUntil = s.t + dur; } fx(s, 'curse', t.x, t.row, 0.5, { r: 6, elem: h.elem }); break;
      case 'revive': {
        var deadHero = null;
        for (i = 0; i < s.heroes.length; i++) if (s.heroes[i].dead) { deadHero = s.heroes[i]; break; }
        if (!deadHero) { h.casts--; return false; }
        deadHero.dead = false; deadHero.reviveAt = 0; deadHero.hp = deadHero.hpMax * pct;
        s.revives++; fx(s, 'revive', deadHero.x, deadHero.row, 0.9, { elem: h.elem }); emit(s, 'revive', { id: deadHero.id });
        break;
      }
      case 'summon': for (i = 0; i < sk.count; i++) { var su = summonUnit(s, h, sk.unit, h.x - 2.5 - i * 1.4, sk.ttl); fx(s, 'summon', su.x, su.row, 0.6, { elem: h.elem }); } emit(s, 'summon', { id: h.id, unit: sk.unit }); break;
      case 'turret': s.turrets.push({ x: h.x - 5, row: h.row, ttl: sk.ttl, atk: raw * (sk.pow / 100) * m, t: 0.3, owner: h, range: 34, anim: 0 }); fx(s, 'summon', h.x - 5, h.row, 0.6, { elem: h.elem }); break;
      case 'knockback': {
        list = s.enemies; n = 0;
        for (i = 0; i < list.length; i++) {
          e = list[i];
          if (!alive(e) || e.x > h.x) continue;
          if (Math.abs(e.x - h.x) > h.range + 12) continue;
          strike(s, h, e, raw * pow, { noProc: true });
          if (alive(e)) e.x = Math.max(F.spawnX, e.x - sk.dist * (e.boss ? 0.25 : 1));
          n++;
        }
        fx(s, 'gust', h.x - 8, h.row, 0.5, { len: 22 });
        break;
      }
      default: strike(s, h, t, raw * pow, { noProc: true });
    }
    if (s.AB.echo && !echo && sk.t !== 'revive') {
      s.pend.push({ t: 0.45, fn: function () { if (alive(h)) { h.echoing = true; castSkill(s, h); } } });
    }
    return true;
  }
  function meteorAt(s, h, x, row, r, raw, delay) {
    fx(s, 'meteorIn', x, row, delay, { r: r });
    s.pend.push({ t: delay, fn: function () { explode(s, h, x, r, raw, null, 0, 'meteor'); s.shake = Math.max(s.shake, 0.25); } });
  }
  function bombAt(s, h, x, row, r, raw, delay) {
    s.pend.push({ t: delay, fn: function () { explode(s, h, x, r, raw, null, 0, 'boom'); } });
  }
  /* skill cast by the player (manual mode); returns false when not ready */
  Sim.castManual = function (s, idx) {
    var h = s.heroes[idx];
    if (!h || h.dead || s.result !== 'running' || s.paused || s.pick) return false;
    if (h.skCd > 0 || !h.sk) return false;
    return castSkill(s, h);
  };

  /* ---------------- hero / summon updates ---------------- */
  function heroUpdate(s, h, dt) {
    if (h.dead) {
      if (h.reviveAt && s.t >= h.reviveAt) {
        h.dead = false; h.reviveAt = 0; h.hp = h.hpMax * 0.4; h.cd = 0.5; h.skCd = 1;
        s.revives++; fx(s, 'revive', h.x, h.row, 0.9, { elem: 'light' }); emit(s, 'revive', { id: h.id });
      }
      return;
    }
    pruneBuffs(s, h);
    if (h.hitT > 0) h.hitT -= dt;
    if (h.anim > 0) h.anim -= dt;
    var i, d, sum = 0;
    for (i = h.dots.length - 1; i >= 0; i--) { d = h.dots[i]; if (s.t >= d.until) { h.dots.splice(i, 1); continue; } sum += d.dps; }
    for (i = 0; i < s.zones.length; i++) if (Math.abs(s.zones[i].x - h.x) <= s.zones[i].r) sum += s.zones[i].dps;
    if (sum > 0) {
      var dot = sum * dt;
      if (h.shield > 0) { var ab = Math.min(h.shield, dot); h.shield -= ab; dot -= ab; }
      h.hp -= dot;
      if (h.hp <= 0) { heroDown(s, h); return; }
    }
    var reg = h.regen + s.fac.heal.regen / 100 + bsum(h, 'regen') / 100;
    if (reg > 0 && h.hp < h.hpMax) healUnit(s, h, h.hpMax * reg * dt, 1, true);
    if (h.shield > 0 && s.t >= h.shieldUntil) h.shield = 0;
    h.cd -= dt * heroAspd(s, h);
    if (h.cd <= 0 && heroAttack(s, h, false)) h.cd += 1;
    h.skCd -= dt;
    if (s.auto && h.skCd <= 0) castSkill(s, h);
  }
  function summonUpdate(s, u, dt) {
    if (!alive(u)) return;
    u.ttl -= dt;
    if (u.ttl <= 0) { u.dead = true; u.hp = 0; fx(s, 'poof', u.x, u.row, 0.35); return; }
    if (u.hitT > 0) u.hitT -= dt;
    if (u.anim > 0) u.anim -= dt;
    u.cd -= dt * u.aspd * (u.berserk ? 1.5 : 1);
    if (u.cd <= 0 && unitAttack(s, u)) u.cd += 1;
  }

  /* ---------------- enemy updates ---------------- */
  /* enemies are blocked only by allies standing in their lane */
  function findBlocker(s, e) {
    var best = null, i, u, d, arr;
    for (var k = 0; k < 2; k++) {
      arr = k === 0 ? s.heroes : s.summons;
      for (i = 0; i < arr.length; i++) {
        u = arr[i];
        if (!alive(u) || (k === 1 && !u.melee) || u.row !== e.row) continue;
        d = u.x - e.x;
        if (d >= -0.5 && d <= F.meleeReach + e.stopOff && (!best || u.x < best.x)) best = u;
      }
    }
    return best;
  }
  /* nearest living ally for a ranged enemy, same lane first */
  function nearestAlly(s, e, range) {
    var best = null, bd = 1e9, i, u, d, arr;
    for (var k = 0; k < 2; k++) {
      arr = k === 0 ? s.heroes : s.summons;
      for (i = 0; i < arr.length; i++) {
        u = arr[i];
        if (!alive(u)) continue;
        d = Math.abs(u.x - e.x) + (u.row !== e.row ? 3 : 0);
        if (d <= range + 3 && (d < bd || (d === bd && best.kind !== 'hero'))) { best = u; bd = d; }
      }
    }
    return best;
  }
  /* enemies drift toward the nearest lane that still has a standing hero */
  function laneShift(s, e, dt) {
    var i, h, has = false, best = null, bd = 9;
    for (i = 0; i < s.heroes.length; i++) {
      h = s.heroes[i];
      if (h.dead) continue;
      if (h.row === e.row) { has = true; break; }
      if (Math.abs(h.row - e.row) < bd) { bd = Math.abs(h.row - e.row); best = h.row; }
    }
    if (has || best === null) return;
    e.rowF += (best > e.rowF ? 1 : -1) * Math.min(dt * 0.9, Math.abs(best - e.rowF));
    e.row = Math.round(e.rowF);
  }
  function applyEnemyTraits(s, e, target, dealt) {
    var tr = e.tr;
    if (tr.poison) target.dots.push({ dps: enemyAtk(s, e) * tr.poison.pct / 100, until: s.t + tr.poison.dur });
    if (tr.drain && dealt > 0) { e.hp = Math.min(e.hpMax, e.hp + dealt * tr.drain); fx(s, 'heal', e.x, e.row, 0.4); }
    if (tr.hex) target.buffs.push({ id: 'hex', stat: 'atk', val: -tr.hex.pct, until: s.t + tr.hex.dur });
  }
  function wallHit(s, e) {
    damageWall(s, enemyAtk(s, e), e);
    if (e.tr.steal) { var st = s.gold * e.tr.steal.pct; s.gold -= st; s.waveGold = Math.max(0, s.waveGold - st); }
  }
  function slam(s, e, pct) {
    var raw = enemyAtk(s, e) * pct / 100, i;
    fx(s, 'stomp', e.x, e.row, 0.45, { r: 8 });
    s.shake = Math.max(s.shake, 0.3);
    for (i = 0; i < s.heroes.length; i++) if (!s.heroes[i].dead && s.heroes[i].x <= e.x + 8) damageHero(s, s.heroes[i], raw, { elem: e.elem, src: e });
    emit(s, 'slam', { x: e.x });
  }
  function enemyAttack(s, e, target) {
    if (!alive(target)) return;
    var raw = enemyAtk(s, e);
    if (e.range && target.x - e.x > F.meleeReach + 2) { fireProj(s, e, target, raw, { kind: 'orb', speed: 30 }); return; }
    var dealt = damageHero(s, target, raw, { elem: e.elem, src: e });
    fx(s, 'claw', target.x, target.row, 0.25);
    applyEnemyTraits(s, e, target, dealt);
  }
  function enemyUpdate(s, e, dt) {
    if (!alive(e)) return;
    if (e.hitT > 0) e.hitT -= dt;
    if (e.anim > 0) e.anim -= dt;
    if (e.spawnT > 0) e.spawnT -= dt;
    var i, d;
    for (i = e.dots.length - 1; i >= 0; i--) {
      d = e.dots[i];
      if (s.t >= d.until) { e.dots.splice(i, 1); continue; }
      hitEnemy(s, e, d.dps * dt, d.src, { silent: true, dot: true });   // damage over time ignores DEF
      if (!alive(e)) return;
    }
    if (e.shield > 0 && s.t >= e.shieldUntil) e.shield = 0;
    if (s.t < e.stunUntil) return;
    if (e.boss) bossUpdate(s, e, dt);
    if (!(e.fly || e.ghost)) laneShift(s, e, dt);
    var blocker = (e.fly || e.ghost) ? null : findBlocker(s, e);
    var target = blocker;
    if (!target && e.range) target = nearestAlly(s, e, e.range);
    var haste = 1 + e.aspdUp / 100;
    if (target) {
      e.atkT -= dt * haste;
      if (e.atkT <= 0) { e.atkT += blocker || !e.range ? e.atkCd : e.shootCd; e.anim = 0.25; enemyAttack(s, e, target); }
      if (!blocker) e.x += e.spd * 0.35 * dt;         // ranged units creep forward while shooting
    } else {
      e.x += e.spd * (1 - (s.t < e.slowUntil ? e.slowPct / 100 : 0)) * dt;
      if (e.x >= WALL_X - 1.6) {
        e.x = WALL_X - 1.6;
        e.atkT -= dt * haste;
        if (e.atkT <= 0) { e.atkT = e.atkCd; e.anim = 0.25; wallHit(s, e); if (s.result !== 'running') return; }
      }
    }
    if (e.tr.charge) { e.chargeT -= dt; if (e.chargeT <= 0) { e.chargeT = e.tr.charge.every; if (!blocker && e.x < WALL_X - 8) { e.x += e.tr.charge.dist; fx(s, 'dash', e.x - 3, e.row, 0.3); } } }
    if (e.tr.slam) { e.slamT -= dt; if (e.slamT <= 0) { e.slamT = e.tr.slam.every; slam(s, e, e.tr.slam.pct); } }
  }

  /* boss phases: phase p is active while HP% is below phases[p-1].above (phase 0 from the start) */
  function bossUpdate(s, e, dt) {
    var f = e.hp / e.hpMax, ph = e.defn.phases, p = 0, i, sp;
    while (p + 1 < ph.length && f < ph[p].above) p++;
    if (p !== e.phase) {
      e.phase = p; e.spT = []; e.done = [];
      s.shake = Math.max(s.shake, 0.7);
      fx(s, 'roar', e.x, e.row, 0.8, { size: e.size });
      emit(s, 'bossPhase', { id: e.defn.id, phase: p, x: e.x, row: e.row });
    }
    for (i = 0; i < ph[p].specials.length; i++) {
      sp = ph[p].specials[i];
      if (sp.once) { if (e.done[i]) continue; e.done[i] = true; bossSpecial(s, e, sp); continue; }
      if (e.spT[i] === undefined) e.spT[i] = Math.min(sp.every, 1 + sp.every * 0.5);
      e.spT[i] -= dt;
      if (e.spT[i] <= 0) { e.spT[i] += sp.every; bossSpecial(s, e, sp); }
    }
  }
  function bossSpecial(s, e, sp) {
    var i, j, h, list = s.heroes, raw;
    fx(s, 'cast', e.x, e.row, 0.4, { boss: true });
    emit(s, 'bossSpecial', { id: e.defn.id, type: sp.type, x: e.x, row: e.row });
    switch (sp.type) {
      case 'summon':
        for (i = 0; i < sp.count; i++) if (spawnEnemy(s, { def: D.ENEMY_BY_ID[sp.unit], minion: true, rank: e.rank }, e.x - 2 - i * 1.4)) fx(s, 'spawn', e.x - 2, 1, 0.4, { size: 1 });
        break;
      case 'slam': slam(s, e, sp.pct); break;
      case 'frenzy': e.atkUp += sp.atk; e.aspdUp += sp.aspd; fx(s, 'rage', e.x, e.row, 0.8, { size: e.size }); break;
      case 'nova':
        raw = enemyAtk(s, e) * sp.pct / 100;
        fx(s, 'nova', e.x, e.row, 0.6, { r: 30, elem: e.elem, boss: true }); s.shake = Math.max(s.shake, 0.6);
        for (i = 0; i < list.length; i++) if (!list[i].dead) damageHero(s, list[i], raw, { elem: e.elem, src: e });
        break;
      case 'curse':
        for (i = 0; i < list.length; i++) if (!list[i].dead) { list[i].buffs.push({ id: 'curse', stat: 'atk', val: -sp.pct, until: s.t + 15 }); fx(s, 'curse', list[i].x, list[i].row, 0.6); }
        break;
      case 'rain':
        for (i = 0; i < sp.count; i++) {
          h = U.pick(list) || { x: 80, row: 1 };
          s.pend.push({ t: 0.7, fn: (function (hx, hr) { return function () {
            var rr = enemyAtk(s, e) * sp.pct / 100, k;
            if (!alive(e)) rr = rr;
            fx(s, 'meteor', hx, hr, 0.45, { r: 4 });
            for (k = 0; k < s.heroes.length; k++) if (!s.heroes[k].dead && Math.abs(s.heroes[k].x - hx) <= 4) damageHero(s, s.heroes[k], rr, { elem: 'fire', src: e });
            s.zones.push({ x: hx, r: 4, until: s.t + sp.dur, dps: e.atk * 0.08, kind: 'fire' });
          }; })(h.x, h.row) });
        }
        break;
      case 'stomp':
        raw = enemyAtk(s, e) * sp.pct / 100;
        fx(s, 'stomp', e.x, e.row, 0.6, { r: 30, boss: true }); s.shake = Math.max(s.shake, 1);
        for (i = 0; i < list.length; i++) if (!list[i].dead) damageHero(s, list[i], raw, { elem: e.elem, src: e });
        emit(s, 'slam', { x: e.x });
        break;
      case 'shield': e.shield = e.hpMax * sp.pct / 100; e.shieldUntil = s.t + 8; fx(s, 'shield', e.x, e.row, 0.6, { size: e.size }); break;
      case 'breath':
        for (i = 0, j = 0; i < list.length && j < sp.count; i++, j++) {
          h = list[(i + U.rndi(0, 2)) % list.length];
          if (h.dead) continue;
          damageHero(s, h, enemyAtk(s, e) * sp.pct / 100, { elem: e.elem, src: e });
          h.healBanUntil = Math.max(h.healBanUntil, s.t + 6);
          fx(s, 'breath', (h.x + e.x) / 2, h.row, 0.5, { len: Math.max(3, Math.abs(h.x - e.x)), elem: e.elem });
        }
        break;
      case 'wallcrush':
        raw = enemyAtk(s, e) * sp.pct / 100;
        fx(s, 'crush', e.x, 0.6, 0.7, { boss: true }); s.shake = Math.max(s.shake, 1);
        for (i = 0; i < list.length; i++) if (!list[i].dead) damageHero(s, list[i], raw, { elem: e.elem, src: e });
        if (s.result === 'running') damageWall(s, s.wall.max * sp.wall / 100, e);
        break;
    }
  }

  /* ---------------- projectiles ---------------- */
  function projUpdate(s, p, dt) {
    var t = p.tgt, i, e, best, bd, d, arr;
    if (!alive(t)) {
      best = null; bd = p.side > 0 ? 9 : 7;
      if (p.side > 0) {
        for (i = 0; i < s.enemies.length; i++) {
          e = s.enemies[i];
          if (!alive(e) || p.hit.indexOf(e) >= 0) continue;
          d = Math.abs(e.x - p.lx);
          if (d < bd) { bd = d; best = e; }
        }
      } else {
        for (var k = 0; k < 2; k++) {
          arr = k === 0 ? s.heroes : s.summons;
          for (i = 0; i < arr.length; i++) {
            e = arr[i];
            if (!alive(e)) continue;
            d = Math.abs(e.x - p.lx);
            if (d < bd && (best ? (k === 0 && best.kind !== 'hero') || d < Math.abs(best.x - p.lx) : true)) { bd = d; best = e; }
          }
        }
      }
      t = p.tgt = best;
      if (best) { p.lx = best.x; p.ly = best.row; if (p.side > 0) p.hit.push(best); }
    } else { p.lx = t.x; p.ly = t.row; }
    var dir = p.side > 0 ? -1 : 1;
    p.x += dir * p.speed * dt;
    p.row += (p.ly - p.row) * Math.min(1, dt * 10);
    if ((p.x - p.lx) * dir >= -0.3) { if (!t) { p.gone = true; return; } projHit(s, p, t); }
  }
  function projHit(s, p, t) {
    if (!alive(t)) { p.gone = true; return; }
    if (p.pct) {
      hitEnemy(s, t, t.hpMax * p.pct * (t.boss || t.elite ? 0.3 : 1), null, { kind: 'tower' });
      fx(s, 'impact', p.x, p.row, 0.2, { kind: p.kind });
    } else if (p.side > 0) {
      strike(s, p.src, t, p.raw, { noProc: p.noProc });
      fx(s, 'impact', p.x, p.row, 0.2, { kind: p.kind, elem: p.elem });
    } else {
      var dealt = damageHero(s, t, p.raw, { elem: p.elem, src: p.src });
      fx(s, 'impact', p.x, p.row, 0.2, { kind: 'orb', elem: p.elem });
      if (p.src && p.src.kind === 'enemy') applyEnemyTraits(s, p.src, t, dealt);
    }
    if (p.side > 0 && p.pierce > 0) {
      var best = null, i, e;
      for (i = 0; i < s.enemies.length; i++) {
        e = s.enemies[i];
        if (!alive(e) || p.hit.indexOf(e) >= 0) continue;
        if (e.x <= t.x && t.x - e.x <= 14 && (!best || e.x > best.x)) best = e;
      }
      if (best) { p.pierce--; p.hit.push(best); p.tgt = best; p.lx = best.x; p.ly = best.row; return; }
    }
    p.gone = true;
  }

  /* ---------------- turrets, towers, periodic abilities ---------------- */
  function turretUpdate(s, dt) {
    for (var i = s.turrets.length - 1; i >= 0; i--) {
      var u = s.turrets[i];
      u.ttl -= dt;
      if (u.anim > 0) u.anim -= dt;
      if (u.ttl <= 0) { fx(s, 'poof', u.x, u.row, 0.35); s.turrets.splice(i, 1); continue; }
      u.t -= dt;
      if (u.t > 0) continue;
      var best = null;
      for (var j = 0; j < s.enemies.length; j++) { var e = s.enemies[j]; if (alive(e) && e.x <= u.x + 2 && e.x >= u.x - u.range && (!best || e.x > best.x)) best = e; }
      if (!best) continue;
      u.t = 0.8; u.anim = 0.2;
      fireProj(s, u.owner, best, u.atk, { x: u.x, row: u.row, kind: 'gear', noProc: true, speed: 40 });
    }
  }
  function towerUpdate(s, dt) {
    var mult = Math.min(2, 1 + (s.AB.towerDmg || 0) / 100 + (s.tech.tower || 0) / 100), rate = Math.min(1.5, 1 + (s.AB.towerAspd || 0) / 100), i, j;
    var src = { x: WALL_X - 4, row: 1, elem: 'neutral', side: 1, kind: 'tower' };
    for (i = 0; i < s.towers.length; i++) {
      var tw = s.towers[i];
      tw.t -= dt * rate;
      if (tw.t > 0) continue;
      var aliveList = [], e;
      for (j = 0; j < s.enemies.length; j++) if (alive(s.enemies[j])) aliveList.push(s.enemies[j]);
      aliveList.sort(function (a, b) { return b.x - a.x; });
      if (!aliveList.length) { tw.t = 0.1; continue; }
      tw.t += tw.cd;
      tw.flash = 0.2;
      if (tw.id === 'archer') {
        fireProj(s, src, aliveList[0], 0, { x: WALL_X - 4, row: aliveList[0].row, kind: 'arrow', pct: tw.pct / 100 * mult, speed: 60, home: 'tower' });
      } else if (tw.id === 'magic') {
        for (j = 0; j < Math.min(tw.count, aliveList.length); j++) fireProj(s, src, aliveList[j], 0, { x: WALL_X - 6, row: aliveList[j].row, kind: 'magic', pct: tw.pct / 100 * mult, speed: 34, home: 'tower' });
      } else {
        var x = aliveList[0].x, hit = 0;
        for (j = 0; j < aliveList.length; j++) {
          e = aliveList[j];
          if (Math.abs(e.x - x) <= tw.radius + e.size * 0.5) {
            pctDamage(s, e, tw.pct / 100 * mult); hit++;
            if (!e.boss) e.x = Math.max(F.spawnX, e.x - 5);
          }
        }
        fx(s, 'boom', x, aliveList[0].row, 0.5, { r: tw.radius });
        s.shake = Math.max(s.shake, 0.3);
      }
      emit(s, 'tower', { id: tw.id });
    }
  }
  function tickT(s, key, every, dt, fn) {
    if (!every) { if (s.abT[key] !== undefined) delete s.abT[key]; return; }
    var v = s.abT[key];
    if (v === undefined) v = Math.min(1.5, every * 0.5);
    v -= dt;
    var guard = 0;
    while (v <= 0 && guard++ < 4) { v += every; fn(); }
    s.abT[key] = v;
  }
  function livingEnemies(s) { var out = [], i; for (i = 0; i < s.enemies.length; i++) if (alive(s.enemies[i])) out.push(s.enemies[i]); return out; }
  function abilityTick(s, dt) {
    var AB = s.AB, h = s.refHero && !s.refHero.dead ? s.refHero : null, i, list, raw;
    if (!h) { for (i = 0; i < s.heroes.length; i++) if (!s.heroes[i].dead) { h = s.heroes[i]; break; } }
    if (!h) return;
    raw = s.refAtk;
    tickT(s, 'nova', AB.novaEvery, dt, function () {
      list = livingEnemies(s);
      for (i = 0; i < list.length; i++) { strike(s, h, list[i], raw * AB.novaPct / 100, { noProc: true }); if (alive(list[i])) slowEnemy(s, list[i], AB.novaSlow, 2); }
      fx(s, 'nova', 78, 0.62, 0.6, { r: 26 }); emit(s, 'ability', { id: 'nova' });
    });
    tickT(s, 'clone', AB.cloneEvery, dt, function () {
      var u = summonUnit(s, h, 'clone', F.frontX[0] - 2 - Math.random() * 2, AB.cloneTtl);
      fx(s, 'summon', u.x, u.row, 0.6, { elem: 'dark' }); emit(s, 'ability', { id: 'clone' });
    });
    tickT(s, 'fam', AB.familiarMax ? 0.8 : 0, dt, function () {
      var n = 0, k;
      for (k = 0; k < s.summons.length; k++) if (alive(s.summons[k]) && s.summons[k].summon === 'familiar') n++;
      if (n < AB.familiarMax) { var u = summonUnit(s, h, 'familiar', F.backX[0] - 3 - Math.random() * 2, AB.familiarTtl); fx(s, 'summon', u.x, u.row, 0.6, { elem: 'light' }); emit(s, 'ability', { id: 'familiar' }); }
    });
    tickT(s, 'holy', AB.holyEvery, dt, function () {
      for (i = 0; i < s.heroes.length; i++) if (!s.heroes[i].dead) { s.heroes[i].shield = Math.max(s.heroes[i].shield, s.heroes[i].hpMax * AB.holyPct / 100); s.heroes[i].shieldUntil = s.t + 8; }
      fx(s, 'shieldAll', 82, 0.62, 0.6); emit(s, 'ability', { id: 'holy' });
    });
    tickT(s, 'meteor', AB.meteorEvery, dt, function () {
      list = livingEnemies(s);
      for (i = 0; i < AB.meteorCount; i++) {
        var me = U.pick(list);
        if (me) meteorAt2(s, h, me.x + U.rnd(-2, 2), me.row, 5, raw * AB.meteorPct / 100, raw * (AB.meteorBurn || 0) / 100, 0.45);
      }
      if (list.length) emit(s, 'ability', { id: 'meteor' });
    });
    tickT(s, 'storm', AB.stormEvery || (AB.stormPct ? 8 : 0), dt, function () {
      list = livingEnemies(s);
      for (i = 0; i < AB.stormCount && list.length; i++) { var se = U.pick(list); strike(s, h, se, raw * AB.stormPct / 100, { noProc: true }); fx(s, 'strike', se.x, se.row, 0.35); }
      if (list.length) emit(s, 'ability', { id: 'storm' });
    });
    tickT(s, 'star', AB.starfallEvery || (AB.starfallPct ? 10 : 0), dt, function () {
      list = livingEnemies(s);
      for (i = 0; i < AB.starfallCount && list.length; i++) { var te = U.pick(list); explode(s, h, te.x, 4, raw * AB.starfallPct / 100, null, 0, 'star'); }
      if (list.length) emit(s, 'ability', { id: 'starfall' });
    });
    tickT(s, 'dragon', AB.dragonEvery || (AB.dragonPct ? 15 : 0), dt, function () {
      list = livingEnemies(s);
      for (i = 0; i < list.length; i++) strike(s, h, list[i], raw * AB.dragonPct / 100, { noProc: true });
      fx(s, 'dragon', 50, 0.62, 0.9); s.shake = Math.max(s.shake, 0.8);
      if (list.length) emit(s, 'ability', { id: 'dragon' });
    });
    tickT(s, 'apoc', AB.apocEvery || (AB.apocPct ? 20 : 0), dt, function () {
      list = livingEnemies(s);
      for (i = 0; i < list.length; i++) strike(s, h, list[i], raw * AB.apocPct / 100, { noProc: true });
      fx(s, 'apoc', 50, 0.62, 1); s.shake = Math.max(s.shake, 1);
      if (list.length) emit(s, 'ability', { id: 'apoc' });
    });
    tickT(s, 'blade', AB.bladestormPct ? 6 : 0, dt, function () {
      var any = false;
      for (i = 0; i < s.heroes.length; i++) if (!s.heroes[i].dead && s.heroes[i].melee) { explode(s, s.heroes[i], s.heroes[i].x - 2, 5, heroAtk(s, s.heroes[i]) * AB.bladestormPct / 100, null, 0, 'whirl'); any = true; }
      if (any) emit(s, 'ability', { id: 'blade' });
    });
  }
  function meteorAt2(s, h, x, row, r, raw, burn, delay) {
    fx(s, 'meteorIn', x, row, delay, { r: r });
    s.pend.push({ t: delay, fn: function () {
      var l = enemiesNear(s, x, r), k;
      fx(s, 'meteor', x, row, 0.5, { r: r }); s.shake = Math.max(s.shake, 0.3);
      for (k = 0; k < l.length; k++) {
        strike(s, h, l[k], raw, { noProc: true });
        if (burn && alive(l[k])) l[k].dots.push({ dps: burn / 3, until: s.t + 3, src: h, burn: true });
      }
    } });
  }

  /* ---------------- run level-ups (ability choice) ---------------- */
  function makePick(s) {
    s.pending--;
    var comp = { ranged: false, melee: false }, i;
    for (i = 0; i < s.heroes.length; i++) { if (s.heroes[i].melee) comp.melee = true; else comp.ranged = true; }
    var ids = LX.Run.offer(s.ab, 3, comp);
    if (!ids.length) { LX.Run.addOverflow(s.ab); s.overflow++; s.AB = Run.agg(s.ab); Sim.refresh(s); emit(s, 'overflow', { level: s.rl }); return; }
    s.pick = { level: s.rl, choices: ids, t: s.t };
    emit(s, 'levelUp', { level: s.rl, choices: ids });
  }
  Sim.choose = function (s, idx) {
    if (!s.pick || s.result !== 'running') return false;
    var id = s.pick.choices[idx];
    if (!id) return false;
    var evo = LX.Run.pick(s.ab, id);
    s.pick = null;
    s.AB = Run.agg(s.ab); Sim.refresh(s);
    emit(s, 'pick', { id: id, evo: evo, level: s.rl });
    if (evo) emit(s, 'evolve', { id: id });
    return true;
  };
  Sim.autoChoose = function (s) {
    if (!s.pick) return false;
    var best = 0, bs = -Infinity, i, id, a, sc;
    for (i = 0; i < s.pick.choices.length; i++) {
      id = s.pick.choices[i]; a = D.AB_BY_ID[id];
      sc = (a.evo ? 1000 : 0) + a.rar * 10 + (LX.Run.level(s.ab, id) ? 0 : 5);
      if (sc > bs) { bs = sc; best = i; }
    }
    return Sim.choose(s, best);
  };

  /* ---------------- main step ---------------- */
  function waveClear(s) {
    var i, h;
    s.waveDone = true; s.clearT = s.inter; s.waveLen = s.t - s.waveStart;
    for (i = 0; i < s.heroes.length; i++) {
      h = s.heroes[i];
      if (h.dead) { h.dead = false; h.reviveAt = 0; h.hp = h.hpMax * 0.25; h.dots.length = 0; fx(s, 'revive', h.x, h.row, 0.7, { elem: 'light' }); }
      else healUnit(s, h, h.hpMax * 0.3, 1, true);
    }
    if (s.mode === 'main') {
      var ED = BAL.EQUIP_DROP, ch = Math.min(ED.max, ED.base + ED.perWave * s.wave) * (1 + (s.tech.drop || 0) / 100);
      if (U.chance(ch)) { s.items++; emit(s, 'loot', { wave: s.wave }); }
      emit(s, 'waveClear', { wave: s.wave, kills: s.waveKills, gold: s.waveGold, exp: s.waveExp, len: s.waveLen, boss: !!s.info.boss });
    } else {
      s.result = 'win';
      emit(s, 'win', { mode: s.mode, wave: s.wave, tier: s.tier, floor: s.floor, kills: s.kills, gold: s.gold, exp: s.exp, bosses: s.bosses });
    }
  }
  function compact(arr, pred) { var j = 0, i; for (i = 0; i < arr.length; i++) if (!pred(arr[i])) arr[j++] = arr[i]; arr.length = j; }
  function decay(s, dt) {
    var i, o;
    for (i = 0; i < s.fx.length; i++) { o = s.fx[i]; o.t -= dt; }
    for (i = 0; i < s.nums.length; i++) { o = s.nums[i]; o.t -= dt; o.y = (o.y || 0) + dt * 2.2; }
    for (i = 0; i < s.projs.length; i++) { o = s.projs[i]; if (o.gone) o.goneT = (o.goneT || 0) + dt; }
    compact(s.fx, function (f) { return f.t <= 0; });
    compact(s.nums, function (n) { return n.t <= 0; });
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 1.6);
    if (s.wall.hitT > 0) s.wall.hitT -= dt;
  }
  function sub(s, dt) {
    var i;
    s.t += dt;
    if (s.spawned < s.list.length) {
      s.spawnT -= dt;
      while (s.spawnT <= 0 && s.spawned < s.list.length) {
        spawnEnemy(s, s.list[s.spawned], F.spawnX - (s.spawned % 3) * 0.8);
        s.spawned++; s.spawnT += s.interval;
      }
    }
    for (i = s.pend.length - 1; i >= 0; i--) { var p = s.pend[i]; p.t -= dt; if (p.t <= 0) { s.pend.splice(i, 1); p.fn(); } }
    for (i = 0; i < s.heroes.length; i++) heroUpdate(s, s.heroes[i], dt);
    for (i = 0; i < s.summons.length; i++) summonUpdate(s, s.summons[i], dt);
    for (i = 0; i < s.enemies.length; i++) { if (alive(s.enemies[i])) enemyUpdate(s, s.enemies[i], dt); if (s.result !== 'running') break; }
    for (i = 0; i < s.projs.length; i++) if (!s.projs[i].gone) projUpdate(s, s.projs[i], dt);
    turretUpdate(s, dt);
    towerUpdate(s, dt);
    abilityTick(s, dt);
    for (i = 0; i < s.towers.length; i++) if (s.towers[i].flash > 0) s.towers[i].flash -= dt;
    compact(s.zones, function (z) { return z.until <= s.t; });
    compact(s.summons, function (u) { return u.dead; });
    compact(s.enemies, function (e) { return e.dead; });
    compact(s.projs, function (p) { return p.gone; });
    decay(s, dt);
    if (s.wall.hp > 0 && s.wall.hp < s.wall.max) s.wall.hp = Math.min(s.wall.max, s.wall.hp + s.wall.max * s.fac.wallRegen / 100 * dt);
    if (!s.waveDone && s.spawned >= s.list.length) {
      var living = false;
      for (i = 0; i < s.enemies.length; i++) if (alive(s.enemies[i])) { living = true; break; }
      if (!living) waveClear(s);
    }
    if (s.result !== 'running') return;
    if (s.waveDone) { s.clearT -= dt; if (s.clearT <= 0) { s.wave += 1; loadWave(s); } }
    if (s.mode === 'main') {
      var need;
      while (s.rl < RB.maxLevel && s.rx >= (need = RB.levelExp(s.rl))) { s.rx -= need; s.rl++; s.pending++; }
      if (!s.pick && s.pending > 0) makePick(s);
    }
  }
  Sim.step = function (s, dt) {
    /* a pending ability choice freezes the battle until Sim.choose / autoChoose resolves it */
    if (s.paused || s.result !== 'running' || s.pick) { decay(s, Math.min(dt, 0.1)); return; }
    dt = Math.min(dt, 0.5);
    var n = Math.max(1, Math.ceil(dt / 0.05)), h = dt / n;
    for (var i = 0; i < n; i++) { sub(s, h); if (s.pick || s.result !== 'running') break; }
  };
  Sim.setSpeed = function (s, sp) { s.speed = [1, 2, 4, 8].indexOf(sp) >= 0 ? sp : 1; };
  Sim.togglePause = function (s) { s.paused = !s.paused; emit(s, s.paused ? 'pause' : 'resume'); return s.paused; };
})(typeof window !== 'undefined' ? window : globalThis);
