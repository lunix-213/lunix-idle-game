/* Game controller: every action that changes the save state (hero progression, equipment, fortress,
   gacha, missions, achievements, login, exploration, tower, boss challenge, offline rewards).
   Pure logic (no DOM): the UI calls these functions, Node tests call them headless.
   Results are { ok, ... } or { ok: false, msg: <string key> }; the UI translates msg with LX.t.
   Battle events from LX.Sim are re-emitted on LX.Bus as "sim:<type>" plus toasts on "loot" / "achUnlock". */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var U = LX.Util, D = LX.D, BAL = D.BAL, ST = LX.Stats, S = LX.Save, Sim = LX.Sim;
  var G = LX.Game = {};
  var HB = BAL.HERO, OFF = BAL.OFFLINE, UNL = BAL.PLAYER.unlock;
  var INV_MAX = 60, GIFT_KEYS = ['giftFlower', 'giftSweet', 'giftCharm'];
  var RES_KEYS = ['gold', 'heroExp', 'tickets', 'stones', 'crystals', 'tomes', 'cores', 'shardU'].concat(GIFT_KEYS);

  G.state = null; G.sim = null; G.mode = 'main'; G.speed = 1;
  G.offline = null; G.dirty = true; G.endT = 0; G.restartT = 0; G.lastResult = null; G.achT = 0;
  var critCredited = 0;

  function fail(msg) { return { ok: false, msg: msg }; }
  function need(k) { return { ok: false, msg: 'err_unlock', lv: UNL[k] || 1 }; }
  function ok(extra) { var r = { ok: true }; if (extra) U.extend(r, extra); return r; }
  function playerLv(state) { return ST.playerLevel(state.player.exp).level; }
  G.playerLevel = function () { return ST.playerLevel(G.state.player.exp); };
  /* feature unlocks by player level */
  G.unlocked = function (k) { return playerLv(G.state) >= (UNL[k] || 1); };
  G.unlockLevel = function (k) { return UNL[k] || 1; };
  /* gold value of one wave of the current main-run difficulty (rewards use "goldW" multiples of it) */
  G.waveGoldBase = function () {
    var E = BAL.ENEMY, w = Math.max(1, G.state.run.wave);
    return E.goldBase * E.waveCount(w) * Math.pow(E.goldGrowth, w - 1) * 1.1;
  };

  /* ---------------- lifecycle ---------------- */
  G.newHero = function (id) {
    return { id: id, lv: 1, star: 1, shards: 0, asc: 0, skill: 1, wpn: 0, tal: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], aff: 0, pts: 0, equip: {} };
  };
  G.newGame = function () {
    var st = S.fresh(), id = D.STARTER_HERO;
    st.heroes[id] = G.newHero(id);
    st.team = [id];
    S.write(st);
    return st;
  };
  G.init = function (state) {
    G.state = state; G.mode = 'main'; G.speed = 1; G.endT = 0; G.restartT = 0; G.dirty = true; G.lastResult = null;
    critCredited = 0;
    LX.I18N.lang = state.settings.lang || 'id';
    G.syncPeriods();
    G.offline = G.calcOffline();
    state.lastSeen = U.now();
    G.startMain();
    G.checkAch();
    return G.offline;
  };
  /* rebuild the battle units after any change to heroes / team / fortress / equipment */
  G.INV_MAX = INV_MAX;
  G.changed = function () { if (G.sim) Sim.refresh(G.sim, false); G.dirty = true; };
  G.setAuto = function (on) {
    G.state.run.auto = !!on; G.state.settings.autoBattle = !!on;
    if (G.sim) G.sim.auto = !!on;
    G.dirty = true;
  };

  /* ---------------- heroes ---------------- */
  G.hero = function (id) { return G.state.heroes[id] || null; };
  /* levels that can be bought right now with the shared Hero EXP pool */
  G.levelInfo = function (id) {
    var st = G.state, hd = st.heroes[id];
    if (!hd) return null;
    var cap = ST.levelCap(hd.star, hd.asc), lv = hd.lv, need = ST.heroExpNeed(lv), exp = st.res.heroExp, n = 0;
    while (lv < cap && exp >= need && n < 100000) { exp -= need; lv++; n++; need = ST.heroExpNeed(lv); }
    return { lv: hd.lv, cap: cap, need: ST.heroExpNeed(hd.lv), max: n, atCap: hd.lv >= cap };
  };
  G.levelUp = function (id, n) {
    var st = G.state, info = G.levelInfo(id);
    if (!info) return fail('err_no_hero');
    if (info.atCap) return fail('err_level_cap');
    if (!info.max) return fail('err_hero_exp');
    var k = n === 'max' ? info.max : Math.min(info.max, Math.max(1, Math.round(+n || 1))), lv = st.heroes[id].lv, i;
    for (i = 0; i < k; i++) { st.res.heroExp -= ST.heroExpNeed(lv); lv++; }
    st.heroes[id].lv = lv;
    G.mTrack('upgrade', k); G.changed();
    return ok({ n: k, lv: lv });
  };
  G.starInfo = function (id) {
    var hd = G.hero(id); if (!hd) return null;
    var need = hd.star >= 6 ? 0 : HB.starShards[hd.star - 1], gold = hd.star >= 6 ? 0 : HB.starGold(hd.star);
    return { max: hd.star >= 6, need: need, gold: gold, have: hd.shards + G.state.res.shardU };
  };
  G.starUp = function (id) {
    var st = G.state, hd = st.heroes[id], info = G.starInfo(id);
    if (!hd) return fail('err_no_hero');
    if (info.max) return fail('err_star_max');
    if (info.have < info.need) return fail('err_shards');
    if (st.res.gold < info.gold) return fail('err_gold');
    st.res.gold -= info.gold;
    var use = Math.min(hd.shards, info.need);
    hd.shards -= use; st.res.shardU -= info.need - use;
    hd.star++;
    G.mTrack('upgrade', 1); G.changed();
    return ok({ star: hd.star });
  };
  G.ascInfo = function (id) {
    var hd = G.hero(id); if (!hd) return null;
    return { max: hd.asc >= HB.ascMax, crystals: hd.asc >= HB.ascMax ? 0 : HB.ascCrystal[hd.asc], cores: hd.asc >= HB.ascMax ? 0 : HB.ascBossCore[hd.asc] };
  };
  G.ascend = function (id) {
    var st = G.state, hd = st.heroes[id], info = G.ascInfo(id);
    if (!hd) return fail('err_no_hero');
    if (!G.unlocked('ascension')) return need('ascension');
    if (info.max) return fail('err_asc_max');
    if (st.res.crystals < info.crystals || st.res.cores < info.cores) return fail('err_asc_mat');
    st.res.crystals -= info.crystals; st.res.cores -= info.cores;
    hd.asc++;
    G.mTrack('upgrade', 1); G.changed();
    return ok({ asc: hd.asc });
  };
  G.skillCost = function (id) { var hd = G.hero(id); return hd && hd.skill < HB.skillMax ? HB.skillTomeCost(hd.skill) : 0; };
  G.upgradeSkill = function (id) {
    var st = G.state, hd = st.heroes[id], cost = G.skillCost(id);
    if (!hd) return fail('err_no_hero');
    if (hd.skill >= HB.skillMax) return fail('err_skill_max');
    if (st.res.tomes < cost) return fail('err_tomes');
    st.res.tomes -= cost; hd.skill++;
    G.mTrack('upgrade', 1); G.changed();
    return ok({ skill: hd.skill });
  };
  G.weaponCost = function (id) { var hd = G.hero(id); return hd && hd.wpn < HB.weaponMax ? HB.weaponCost(hd.wpn) : 0; };
  G.upgradeWeapon = function (id) {
    var st = G.state, hd = st.heroes[id], cost = G.weaponCost(id);
    if (!hd) return fail('err_no_hero');
    if (hd.wpn >= HB.weaponMax) return fail('err_weapon_max');
    if (st.res.stones < cost) return fail('err_stones');
    st.res.stones -= cost; hd.wpn++;
    G.mTrack('upgrade', 1); G.changed();
    return ok({ wpn: hd.wpn });
  };
  G.talentInfo = function (id) {
    var hd = G.hero(id); if (!hd) return null;
    var t = ST.talents(hd);
    return { free: t.free, spent: t.spent, earned: t.earned, unlocked: G.unlocked('talents'), respecGold: HB.talentRespecGold };
  };
  G.learnTalent = function (id, b, i) {
    var st = G.state, hd = st.heroes[id], info;
    if (!hd || !hd.tal[b] || hd.tal[b][i] === undefined) return fail('err_no_hero');
    info = G.talentInfo(id);
    if (!info.unlocked) return need('talents');
    if (hd.tal[b][i] >= HB.talentMaxLv) return fail('err_talent_max');
    if (info.free <= 0) return fail('err_talent_pts');
    hd.tal[b][i]++;
    G.mTrack('upgrade', 1); G.changed();
    return ok({ lv: hd.tal[b][i] });
  };
  G.respecTalent = function (id) {
    var st = G.state, hd = st.heroes[id], info;
    if (!hd) return fail('err_no_hero');
    info = G.talentInfo(id);
    if (!info.unlocked) return need('talents');
    if (!info.spent) return fail('err_talent_none');
    if (st.res.gold < HB.talentRespecGold) return fail('err_gold');
    st.res.gold -= HB.talentRespecGold;
    hd.tal = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    G.changed();
    return ok({});
  };
  G.giftInfo = function (id, kind) {
    var hd = G.hero(id), val = BAL.GIFTS[kind];
    if (!hd || !val) return null;
    return { have: G.state.res['gift' + kind[0].toUpperCase() + kind.slice(1)], value: val * (1 + ST.fac(G.state).gift / 100), need: hd.aff >= HB.affinityMax ? 0 : HB.affinityNeed(hd.aff) };
  };
  G.giveGift = function (id, kind) {
    var st = G.state, hd = st.heroes[id], info = G.giftInfo(id, kind);
    if (!info) return fail('err_no_hero');
    if (hd.aff >= HB.affinityMax) return fail('err_aff_max');
    if (info.have <= 0) return fail('err_gift');
    st.res['gift' + kind[0].toUpperCase() + kind.slice(1)]--;
    hd.pts += info.value;
    var up = 0;
    while (hd.aff < HB.affinityMax && hd.pts >= HB.affinityNeed(hd.aff)) { hd.pts -= HB.affinityNeed(hd.aff); hd.aff++; up++; }
    G.changed();
    return ok({ aff: hd.aff, up: up, pts: hd.pts, need: hd.aff >= HB.affinityMax ? 0 : HB.affinityNeed(hd.aff) });
  };
  G.teamSlots = function () { return ST.fac(G.state).slots; };
  G.setTeam = function (ids) {
    var st = G.state, out = [], i, slots = G.teamSlots();
    for (i = 0; i < ids.length && out.length < slots; i++) if (st.heroes[ids[i]] && out.indexOf(ids[i]) < 0) out.push(ids[i]);
    if (!out.length) return fail('err_team_empty');
    st.team = out; G.changed();
    return ok({ team: out });
  };

  /* ---------------- equipment ---------------- */
  G.rarWeights = function (wave) {
    var w = Math.max(1, wave);
    return [Math.max(5, 60 - w), 25 + w * 0.2, 10 + w * 0.25, 4 + w * 0.12, 0.6 + w * 0.04, 0.1 + w * 0.012];
  };
  G.makeItem = function (wave, o) {
    o = o || {};
    var ilvl = Math.max(1, Math.round(o.ilvl || Math.max(1, wave) / 2)), weights = G.rarWeights(wave);
    var rar = o.rar !== undefined ? o.rar : U.weighted([0, 1, 2, 3, 4, 5], function (i) { return weights[i]; });
    var slot = o.slot || U.pick(D.SLOT_ORDER), main = U.pick(D.SLOTS[slot].main), set = U.pick(D.SETS).id;
    var m = D.MAIN[main], mult = D.RAR_MULT[rar];
    var mainV = m.base * (1 + m.growth * (ilvl - 1)) * mult;
    if (m.max) mainV = Math.min(m.max, mainV);
    var keys = U.shuffle(D.SUB_KEYS.filter(function (k) { return k !== main; })), subs = [], i, def, v;
    for (i = 0; i < D.RARITY[rar].subs && i < keys.length; i++) {
      def = D.SUBS[keys[i]];
      v = (U.rnd(def.r[0], def.r[1]) + def.g * (ilvl - 1)) * mult;
      subs.push({ k: keys[i], v: Math.round(Math.min(def.cap, v) * 10) / 10 });
    }
    G.state.nextUid = (G.state.nextUid || 1) + 1;
    return { uid: 'i' + G.state.nextUid, slot: slot, set: set, rar: rar, main: main, mainV: Math.round(mainV * 10) / 10, subs: subs, enh: 0, ilvl: ilvl, lock: false };
  };
  G.item = function (uid) { var inv = G.state.inv; for (var i = 0; i < inv.length; i++) if (inv[i].uid === uid) return inv[i]; return null; };
  /* an item anywhere: inventory or equipped on a hero (enhancement works on worn items too) */
  G.findItem = function (uid) {
    var it = G.item(uid), ids = Object.keys(G.state.heroes), i, k;
    if (it) return it;
    for (i = 0; i < ids.length; i++) { var eq = G.state.heroes[ids[i]].equip; for (k in eq) if (eq[k].uid === uid) return eq[k]; }
    return null;
  };
  G.sellValue = function (it) { return Math.round(D.RARITY[it.rar].sell * (1 + it.ilvl / 8)); };
  /* put an item into the inventory; a full inventory auto-sells it */
  G.addItem = function (it) {
    var st = G.state;
    if (st.inv.length >= INV_MAX) { var g = G.sellValue(it); st.res.gold += g; st.stats.goldEarned += g; return { full: true, gold: g }; }
    st.inv.push(it); G.dirty = true;
    return { full: false, item: it };
  };
  G.enhCost = function (it) {
    var fac = ST.fac(G.state);
    return Math.round((40 + 14 * it.ilvl) * (1 + 0.45 * it.rar) * (1 + 0.6 * it.enh) * (1 - fac.smith.cost / 100));
  };
  G.enhance = function (uid) {
    var st = G.state, it = G.findItem(uid), c;
    if (!it) return fail('err_item');
    if (!G.unlocked('enhance')) return need('enhance');
    if (it.enh >= D.ENH_MAX) return fail('err_enh_max');
    c = G.enhCost(it);
    if (st.res.gold < c) return fail('err_gold');
    st.res.gold -= c; it.enh++;
    st.stats.enhMax = Math.max(st.stats.enhMax, it.enh);
    G.mTrack('enhance', 1); G.mTrack('upgrade', 1); G.changed();
    return ok({ enh: it.enh });
  };
  G.sellItem = function (uid) {
    var st = G.state, it = G.item(uid);
    if (!it) return fail('err_item');
    if (it.lock) return fail('err_locked');
    st.inv.splice(st.inv.indexOf(it), 1);
    var g = G.sellValue(it);
    st.res.gold += g; st.stats.goldEarned += g; G.dirty = true;
    return ok({ gold: g });
  };
  G.toggleLock = function (uid) { var it = G.item(uid); if (!it) return fail('err_item'); it.lock = !it.lock; G.dirty = true; return ok({ lock: it.lock }); };
  G.equipItem = function (uid, heroId) {
    var st = G.state, it = G.item(uid), hd = st.heroes[heroId], old, sold = 0;
    if (!it || !hd) return fail('err_item');
    st.inv.splice(st.inv.indexOf(it), 1);
    old = hd.equip[it.slot];
    hd.equip[it.slot] = it;
    if (old) { if (st.inv.length < INV_MAX) st.inv.push(old); else { sold = G.sellValue(old); st.res.gold += sold; st.stats.goldEarned += sold; } }
    G.changed();
    return ok({ sold: sold });
  };
  G.unequip = function (heroId, slot) {
    var st = G.state, hd = st.heroes[heroId], it = hd && hd.equip[slot];
    if (!it) return fail('err_item');
    if (st.inv.length >= INV_MAX) return fail('err_inv_full');
    delete hd.equip[slot];
    st.inv.push(it); G.changed();
    return ok({});
  };
  G.forgeInfo = function () {
    var fac = ST.fac(G.state), ilvl = fac.smith.ilvl;
    return { unlocked: ilvl > 0, ilvl: ilvl, cost: Math.round(200 * Math.max(1, ilvl) * (1 - fac.smith.cost / 100)) };
  };
  G.forge = function () {
    var st = G.state, info = G.forgeInfo();
    if (!info.unlocked) return fail('err_no_blacksmith');
    if (st.inv.length >= INV_MAX) return fail('err_inv_full');
    if (st.res.gold < info.cost) return fail('err_gold');
    st.res.gold -= info.cost;
    var it = G.makeItem(st.run.highestWave + 20, { ilvl: info.ilvl });
    st.inv.push(it); G.dirty = true;
    return ok({ item: it });
  };

  /* ---------------- fortress ---------------- */
  G.facInfo = function (id) {
    var st = G.state, f = D.FAC_BY_ID[id], lv = st.fortress[id] || 0;
    if (!f) return null;
    var cap = D.facMaxFor(f, st.fortress.castle), cost = D.facCost(f, lv), maxed = lv >= cap;
    var why = maxed ? 'err_fac_max' : playerLv(st) < f.plv ? 'err_unlock' : st.fortress.castle < f.req ? 'err_castle_lv' : st.res.gold < cost ? 'err_gold' : null;
    return { lv: lv, cap: cap, cost: cost, maxed: maxed, ok: !why, why: why, eff: f.eff(lv), next: f.eff(lv + 1), needCastle: f.req, needLv: f.plv };
  };
  G.upgradeFacility = function (id) {
    var st = G.state, info = G.facInfo(id);
    if (!info) return fail('err_fac');
    if (!info.ok) return fail(info.why);
    st.res.gold -= info.cost; st.fortress[id] = info.lv + 1;
    st.stats.facUpgrades++; G.mTrack('upgrade', 1); G.changed();
    return ok({ lv: info.lv + 1 });
  };
  G.techInfo = function (id) {
    var st = G.state, def = D.TECHS.filter(function (t) { return t.id === id; })[0], lv = (st.fortress.techs[id] || 0);
    if (!def) return null;
    var hasLab = st.fortress.lab > 0, cost = D.techCost(lv), maxed = lv >= D.TECH_MAX;
    var why = maxed ? 'err_tech_max' : !G.unlocked('research') ? 'err_unlock' : !hasLab ? 'err_no_lab' : st.fortress.research < cost ? 'err_research' : null;
    return { lv: lv, cost: cost, maxed: maxed, ok: !why, why: why, hasLab: hasLab };
  };
  G.research = function (id) {
    var st = G.state, info = G.techInfo(id);
    if (!info) return fail('err_tech');
    if (!info.ok) return fail(info.why);
    st.fortress.research -= info.cost;
    st.fortress.techs[id] = info.lv + 1;
    G.changed();
    return ok({ lv: info.lv + 1 });
  };

  /* ---------------- gacha ---------------- */
  G.featuredToday = function () {
    var g = G.state.gacha, today = U.today(), pool = D.GACHA.featuredPool;
    if (g.featuredDay !== today || !D.HERO_BY_ID[g.featured]) {
      g.featuredDay = today;
      g.featured = pool[U.hash(today) % pool.length];
    }
    return g.featured;
  };
  /* drop rates in percent for the hero rarities Common .. Mythic (research "luck" shifts the top two) */
  G.rates = function () {
    var w = D.GACHA.rates.slice(), luck = Math.round((ST.tech(G.state).luck || 0) * 1000) / 1000;
    w[4] = Math.round((w[4] + luck) * 1000) / 1000;
    w[5] = Math.round((w[5] + luck) * 1000) / 1000;
    w[0] = Math.round((w[0] - 2 * luck) * 1000) / 1000;
    return w;
  };
  G.pull = function (n, banner) {
    var st = G.state, g = st.gacha, w, out = [], i, min, r, pool, id, hd, featured, res, got;
    n = Math.round(+n || 1);
    if ([1, 10, 100].indexOf(n) < 0) return fail('err_pull_count');
    if (banner && D.GACHA.banners.some(function (b) { return b.id === banner; })) g.banner = banner;
    if (st.res.tickets < n) return fail('err_tickets');
    st.res.tickets -= n; st.stats.ticketsSpent += n; st.stats.pulls += n; g.total += n;
    w = G.rates();
    featured = g.banner === 'featured' ? G.featuredToday() : null;
    for (i = 0; i < n; i++) {
      min = g.pityL >= D.GACHA.pityLegend - 1 ? 4 : g.pityE >= D.GACHA.pityEpic - 1 ? 3 : 0;
      r = U.weighted([0, 1, 2, 3, 4, 5], function (k) { return w[k]; });
      if (r < min) r = min;
      g.pityE = r >= 3 ? 0 : g.pityE + 1;
      g.pityL = r >= 4 ? 0 : g.pityL + 1;
      pool = D.HEROES.filter(function (h) { return h.rar === r; }).map(function (h) { return h.id; });
      got = { id: null, rar: r, isNew: false, featured: false, shards: 0, gold: 0 };
      if (featured && D.HERO_BY_ID[featured].rar === r && U.chance(0.5)) got.id = featured;
      else got.id = U.pick(pool.length > 1 ? pool.filter(function (h) { return h !== featured; }) : pool);
      got.featured = !!featured && got.id === featured;
      hd = st.heroes[got.id];
      if (hd) { got.shards = HB.shardPerDupe; got.gold = HB.dupeGold[r]; hd.shards += HB.shardPerDupe; st.res.gold += HB.dupeGold[r]; }
      else { got.isNew = true; st.heroes[got.id] = G.newHero(got.id); }
      if (r === 5) st.stats.mythics++;
      g.history.unshift({ id: got.id, rar: r, t: U.now() });
      out.push(got);
    }
    if (g.history.length > D.GACHA.historyMax) g.history.length = D.GACHA.historyMax;
    G.mTrack('pull', n); G.changed();
    return ok({ results: out });
  };

  /* ---------------- rewards ---------------- */
  /* applies a reward object: numbers are resource amounts, [a,b] is a range, goldW = wave-gold multiples,
     equip = chance (or true) of an item; exp also feeds the player level */
  G.grant = function (r, mult) {
    var st = G.state, out = {}, k, v;
    mult = mult || 1;
    function add(key, val) {
      if (!val) return;
      val = Math.round(val);
      if (key === 'exp') { st.res.heroExp += val; st.player.exp += val * BAL.PLAYER.expShare; }
      else if (key === 'gold') { st.res.gold += val; st.stats.goldEarned += val; }
      else if (RES_KEYS.indexOf(key) < 0) return;
      else st.res[key] += val;
      out[key] = (out[key] || 0) + val;
    }
    for (k in r) {
      v = r[k];
      if (k === 'goldW') add('gold', G.waveGoldBase() * v * mult);
      else if (Array.isArray(v)) add(k, U.rndi(v[0], v[1]) * mult);
      else if (k === 'equip') { if (v === true || U.chance(v)) { var a = G.addItem(G.makeItem(st.run.highestWave)); if (a.full) add('gold', a.gold); else out.item = a.item; } }
      else if (typeof v === 'number') add(k, v * mult);
    }
    G.dirty = true;
    return out;
  };

  /* ---------------- missions (daily / weekly) ---------------- */
  G.syncPeriods = function () {
    var st = G.state, m = st.missions, today = U.today(), week = U.week();
    if (m.day !== today) { m.day = today; m.dp = {}; m.dc = []; }
    if (m.week !== week) { m.week = week; m.wp = {}; m.wc = []; }
    if (st.bossCh.day !== today) { st.bossCh.day = today; st.bossCh.used = 0; }
  };
  G.mTrack = function (key, n) { var m = G.state.missions; m.dp[key] = (m.dp[key] || 0) + n; m.wp[key] = (m.wp[key] || 0) + n; };
  G.mProgress = function (scope, id) {
    var st = G.state, m = st.missions, list = scope === 'daily' ? D.DAILY : D.WEEKLY, def = null, i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) def = list[i];
    if (!def) return null;
    var p = (scope === 'daily' ? m.dp : m.wp)[def.key] || 0;
    return { def: def, p: p, goal: def.g, done: p >= def.g, claimed: (scope === 'daily' ? m.dc : m.wc).indexOf(id) >= 0 };
  };
  G.claimMission = function (scope, id) {
    var st = G.state, info = G.mProgress(scope, id), key = scope === 'daily' ? 'dc' : 'wc';
    if (!info) return fail('err_mission');
    if (info.claimed) return fail('err_claimed');
    if (!info.done) return fail('err_not_ready');
    var loot = G.grant(info.def.r);
    st.missions[key].push(id); G.dirty = true;
    return ok({ loot: loot });
  };

  /* ---------------- achievements ---------------- */
  G.achDone = function (a) { var x = G.state.ach[a.id]; return !!(x && x.p); };
  G.achClaimed = function (a) { var x = G.state.ach[a.id]; return !!(x && x.c); };
  G.achProgress = function (a) { return Math.min(a.g, D.METRIC[a.m](G.state, a.a)); };
  G.achPoints = function () { var p = 0; D.ACHIEVEMENTS.forEach(function (a) { if (G.achDone(a)) p += a.pts; }); return p; };
  G.checkAch = function () {
    var st = G.state, n = 0;
    D.ACHIEVEMENTS.forEach(function (a) {
      if (st.ach[a.id]) return;
      if (D.METRIC[a.m](st, a.a) >= a.g) { st.ach[a.id] = { p: 1, c: false, t: U.now() }; n++; LX.Bus.emit('achUnlock', a.id); }
    });
    return n;
  };
  G.claimAch = function (id) {
    var st = G.state, a = D.ACH_BY_ID[id], x = st.ach[id];
    if (!a) return fail('err_ach');
    if (!x || !x.p) return fail('err_not_ready');
    if (x.c) return fail('err_claimed');
    x.c = true;
    var loot = G.grant(a.r);
    if (a.r.bossCore) { st.res.cores += a.r.bossCore; loot.cores = (loot.cores || 0) + a.r.bossCore; }
    G.dirty = true;
    return ok({ loot: loot, pts: a.pts });
  };

  /* ---------------- login reward ---------------- */
  G.loginAvailable = function () { return G.state.login.lastClaim !== U.today(); };
  G.claimLogin = function () {
    var st = G.state;
    if (!G.loginAvailable()) return fail('err_claimed');
    var idx = st.login.idx % D.LOGIN.length, loot = G.grant(D.LOGIN[idx]);
    st.login.idx = (idx + 1) % D.LOGIN.length; st.login.lastClaim = U.today();
    G.dirty = true;
    return ok({ loot: loot, day: idx + 1 });
  };

  /* ---------------- exploration ---------------- */
  G.startExplore = function (i) {
    var st = G.state, def = D.EXPLORATIONS[i];
    if (!def) return fail('err_explore');
    if (playerLv(st) < def.plv) return { ok: false, msg: 'err_unlock', lv: def.plv };
    if (st.explore.length >= D.EXPLORE_SLOTS) return fail('err_no_slot');
    st.explore.push({ z: i, start: U.now(), dur: def.dur });
    G.dirty = true;
    return ok({});
  };
  /* seconds left before the expedition can be collected */
  G.exploreLeft = function (k) { var e = G.state.explore[k]; return e ? Math.max(0, (e.start + e.dur * 1000 - U.now()) / 1000) : 0; };
  G.claimExplore = function (k) {
    var st = G.state, e = st.explore[k], def, r, i, key;
    if (!e) return fail('err_explore');
    if (G.exploreLeft(k) > 0) return fail('err_not_ready');
    def = D.EXPLORATIONS[e.z];
    r = U.extend({}, def.loot);
    delete r.gifts;
    if (def.loot.gifts) {
      var n = U.rndi(def.loot.gifts[0], def.loot.gifts[1]);
      for (i = 0; i < n; i++) { key = U.pick(GIFT_KEYS); r[key] = (r[key] || 0) + 1; }
    }
    var loot = G.grant(r);
    st.explore.splice(k, 1); st.stats.explorations++; G.mTrack('explore', 1);
    return ok({ loot: loot, name: def.n });
  };

  /* ---------------- tower + boss challenge ---------------- */
  G.towerInfo = function () {
    var st = G.state, fl = st.tower.floor;
    return { floor: fl, highest: st.tower.highest, unlocked: G.unlocked('tower'), mod: D.TOWER.modifiers[(fl - 1) % D.TOWER.modifiers.length], wave: D.TOWER.floorWave(fl), reward: D.TOWER.reward(fl) };
  };
  G.startTower = function () {
    var st = G.state;
    if (G.mode !== 'main') return fail('err_in_battle');
    if (!G.unlocked('tower')) return need('tower');
    G.mode = 'tower'; G.endT = 0; G.lastResult = null; critCredited = 0;
    G.sim = Sim.create(st, { mode: 'tower', floor: st.tower.floor, auto: st.run.auto !== false });
    return ok({});
  };
  G.bossInfo = function () {
    var st = G.state, tier = (st.bossCh.tiers.cleared || 0) + 1, BC = D.BOSS_CH;
    return { tier: tier, def: D.BOSSES[(tier - 1) % D.BOSSES.length], left: Math.max(0, BC.attemptsPerDay - st.bossCh.used), unlocked: G.unlocked('boss'),
      wave: BC.baseWave + 3 * (tier - 1), reward: BC.reward(tier, D.BOSSES[(tier - 1) % D.BOSSES.length]) };
  };
  G.startBoss = function () {
    var st = G.state, info = G.bossInfo();
    if (G.mode !== 'main') return fail('err_in_battle');
    if (!info.unlocked) return need('boss');
    if (!info.left) return fail('err_no_attempt');
    st.bossCh.used++;
    G.mode = 'boss'; G.endT = 0; G.lastResult = null; critCredited = 0;
    G.sim = Sim.create(st, { mode: 'boss', tier: info.tier, auto: st.run.auto !== false });
    return ok({ tier: info.tier });
  };
  G.startMain = function () {
    var st = G.state;
    G.mode = 'main'; G.endT = 0; G.restartT = 0; G.lastResult = null; critCredited = 0;
    G.sim = Sim.create(st, { mode: 'main', wave: st.run.wave, ab: st.run.ab, auto: st.run.auto !== false });
  };
  G.returnMain = function () { if (G.mode !== 'main') G.startMain(); };
  /* instant restart after a defeat (the automatic restart follows in RESTART seconds otherwise) */
  G.restartMain = function () { if (G.mode !== 'main') { G.startMain(); return; } G.restartT = 0; G.startMain(); };
  G.onWin = function (e) {
    var st = G.state, loot;
    if (e.mode === 'tower') {
      loot = G.grant(D.TOWER.reward(e.floor));
      st.tower.highest = Math.max(st.tower.highest, e.floor);
      st.tower.floor = Math.max(st.tower.floor, e.floor + 1);
      G.lastResult = { kind: 'tower', title: e.floor, loot: loot };
    } else if (e.mode === 'boss') {
      var def = D.BOSSES[(e.tier - 1) % D.BOSSES.length], r = D.BOSS_CH.reward(e.tier, def);
      delete r.equip;
      loot = G.grant(r);
      var it = G.makeItem(D.BOSS_CH.baseWave + 3 * (e.tier - 1), { ilvl: Math.round((D.BOSS_CH.baseWave + 3 * (e.tier - 1)) / 2) + e.tier });
      var a = G.addItem(it);
      if (a.full) { st.res.gold += a.gold; loot.gold = (loot.gold || 0) + a.gold; } else loot.item = it;
      st.bossCh.tiers.cleared = Math.max(st.bossCh.tiers.cleared || 0, e.tier);
      st.stats.bossWins++;
      G.lastResult = { kind: 'boss', title: e.tier, loot: loot };
    }
    G.dirty = true;
    LX.Bus.emit('battleResult', G.lastResult);
  };

  /* ---------------- offline rewards ---------------- */
  G.offlineCapHours = function () { return Math.min(G.state.settings.offlineCap || OFF.capChoices[1], ST.fac(G.state).storage.cap); };
  G.offlineEff = function () { return Math.min(1, OFF.efficiency + ST.fac(G.state).storage.eff / 100 + (ST.tech(G.state).offl || 0) / 100); };
  /* gold / exp / kills per second of the last cleared wave, kept across sessions */
  G.calcOffline = function () {
    var st = G.state, r = st.run.rate, away, hours, eff, T, gold, exp, kills, drop, items, got = [], i, n, a, sold = 0;
    if (!r || !st.team.length || !st.heroes[st.team[0]]) return null;
    away = Math.max(0, (U.now() - (st.lastSeen || U.now())) / 1000);
    if (away < OFF.minSeconds) return null;
    hours = Math.min(G.offlineCapHours(), away / 3600);
    eff = G.offlineEff(); T = hours * 3600;
    gold = Math.round(r.g * T * eff); exp = Math.round(r.e * T * eff); kills = Math.round(r.k * T * eff);
    drop = Math.min(BAL.EQUIP_DROP.max, BAL.EQUIP_DROP.base + BAL.EQUIP_DROP.perWave * st.run.wave);
    items = Math.min(OFF.maxItems, Math.floor(T / Math.max(20, r.len) * drop * eff));
    for (i = 0; i < items; i++) {
      a = G.addItem(G.makeItem(st.run.wave));
      if (a.full) { st.res.gold += a.gold; sold++; } else got.push(a.item);
    }
    st.res.gold += gold; st.stats.goldEarned += gold;
    st.res.heroExp += exp; st.player.exp += exp * BAL.PLAYER.expShare;
    st.stats.kills += kills;
    st.stats.offlineBest = Math.max(st.stats.offlineBest, away);
    return { sec: away, used: T, eff: eff, gold: gold, exp: exp, kills: kills, items: items, got: got, sold: sold, cap: G.offlineCapHours() };
  };

  /* ---------------- settings, profile ---------------- */
  G.setSetting = function (k, v) {
    var st = G.state, def = S.defaultsSettings(), allowed = { graphics: ['low', 'medium', 'high', 'ultra'], animation: ['low', 'high'], fps: [30, 60, 120, 0], lang: ['id', 'en'], offlineCap: OFF.capChoices };
    if (!(k in def)) return fail('err_setting');
    if (allowed[k] && allowed[k].indexOf(v) < 0) return fail('err_setting');
    st.settings[k] = (typeof v === typeof def[k]) ? v : def[k];
    if (k === 'autoBattle') G.setAuto(!!v);
    if (k === 'lang') LX.I18N.lang = v;
    if (k === 'particles') st.settings[k] = U.clamp(Math.round(+v || 0), 0, 100);
    if (k === 'uiScale') st.settings[k] = U.clamp(Math.round(+v || 100), 80, 130);
    if (k === 'sfx' || k === 'music') st.settings[k] = U.clamp(Math.round(+v || 0), 0, 100);
    LX.Bus.emit('setting', { k: k, v: st.settings[k] });
    G.dirty = true;
    return ok({ v: st.settings[k] });
  };
  G.cosList = function (kind) { return kind === 'avatar' ? D.AVATARS : kind === 'border' ? D.BORDERS : kind === 'bg' ? D.BACKGROUNDS : kind === 'title' ? D.TITLES : []; };
  G.cosUnlocked = function (kind, id) {
    var item = G.cosList(kind).filter(function (c) { return c.id === id; })[0];
    return !!(item && D.cosUnlocked(item, G.state));
  };
  G.setCos = function (kind, id) {
    var key = { avatar: 'avatar', border: 'border', bg: 'bg', title: 'title' }[kind];
    if (!key) return fail('err_setting');
    if (!G.cosUnlocked(kind, id)) return fail('err_locked');
    G.state.player[key] = id; G.dirty = true;
    return ok({});
  };
  G.setName = function (name) {
    var s = String(name || '').replace(/[<>"'&]/g, '').trim().slice(0, 16);
    if (!s) return fail('err_name');
    G.state.player.name = s; G.dirty = true;
    return ok({ name: s });
  };
  G.setSpeed = function (sp) { sp = [1, 2, 4, 8].indexOf(sp) >= 0 ? sp : 1; G.speed = sp; if (G.sim) Sim.setSpeed(G.sim, sp); return sp; };
  G.togglePause = function () { if (!G.sim) return false; return Sim.togglePause(G.sim); };

  /* ---------------- main loop ---------------- */
  var RESTART = 5;
  G.drain = function () {
    var st = G.state, s = G.sim, evs = Sim.drain(s), i, e, it, a, b, crit;
    for (i = 0; i < evs.length; i++) {
      e = evs[i];
      switch (e.type) {
        case 'kill':
          st.stats.kills++; st.run.kills++;
          b = st.bestiary[e.id] || (st.bestiary[e.id] = { kills: 0 });
          b.kills++;
          st.res.gold += e.gold; st.res.heroExp += e.exp;
          st.player.exp += e.exp * BAL.PLAYER.expShare;
          st.stats.goldEarned += e.gold;
          G.mTrack('kill', 1);
          break;
        case 'bossKill':
          st.stats.bosses++; G.mTrack('boss', 1);
          st.res.shardU += 1;
          st.res[U.pick(GIFT_KEYS)] += 1;
          break;
        case 'evolve': st.stats.evolutions++; st.run.evo++; break;
        case 'loot':
          it = G.makeItem(e.wave); a = G.addItem(it);
          LX.Bus.emit('loot', a.full ? { sold: true, gold: a.gold, item: it } : { sold: false, item: it });
          break;
        case 'waveClear':
          st.run.wave = e.wave + 1;
          st.run.highestWave = Math.max(st.run.highestWave, e.wave + 1);
          st.run.cleared++; st.stats.waves++;
          st.stats.bestRun = Math.max(st.stats.bestRun, st.run.cleared);
          crit = Math.max(0, s.crits - critCredited); critCredited = s.crits; st.stats.crits += crit;
          if (s.wall.hp / s.wall.max < 0.05) st.stats.lowWallWins++;
          st.run.rate = { g: e.gold / Math.max(5, e.len), e: e.exp / Math.max(5, e.len), k: e.kills / Math.max(5, e.len), len: Math.max(5, e.len) };
          G.mTrack('wave', 1);
          break;
        case 'defeat':
          crit = Math.max(0, s.crits - critCredited); critCredited = s.crits; st.stats.crits += crit;
          if (G.mode === 'main') {
            st.stats.defeats++;
            st.run.wave = Math.max(1, Math.floor(st.run.highestWave * 0.5));
            st.run.ab = []; st.run.rl = 1; st.run.rx = 0; st.run.cleared = 0; st.run.rate = null;
            G.restartT = RESTART;
          } else G.endT = RESTART;
          break;
        case 'win': G.onWin(e); G.endT = RESTART; break;
      }
      LX.Bus.emit('sim:' + e.type, e);
    }
    G.dirty = true;
  };
  /* advance the battle by dt real seconds; call once per frame */
  G.tick = function (dt) {
    var st = G.state, s = G.sim;
    if (!st || !s) return;
    dt = Math.min(dt, 0.25);
    st.stats.playtime += dt;
    var lab = ST.fac(st).labRate;
    if (lab > 0) st.fortress.research += lab / 60 * dt;
    if (s.pick && s.auto) Sim.autoChoose(s);
    if (s.result === 'running' && !s.pick) Sim.step(s, dt * G.speed);
    G.drain();
    st.run.rl = s.rl; st.run.rx = s.rx;
    if (G.endT > 0) { G.endT -= dt; if (G.endT <= 0) G.returnMain(); }
    if (G.restartT > 0) { G.restartT -= dt; if (G.restartT <= 0) G.startMain(); }
    G.achT += dt;
    if (G.dirty && G.achT >= 1) { G.achT = 0; G.dirty = false; G.syncPeriods(); G.checkAch(); }
  };
  })(typeof window !== 'undefined' ? window : globalThis);
