/* Save system: LocalStorage persistence, autosave, schema merge, export/import. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var U = LX.Util;
  var S = LX.Save = {};

  S.defaultsSettings = function () {
    return {
      graphics: 'high',       // low | medium | high | ultra
      animation: 'high',      // low | high
      particles: 100,          // 0..100
      damageNumbers: true,
      screenShake: true,
      fps: 60,                 // 30 | 60 | 120 | 0 (unlimited)
      sfx: 70, music: 50,
      uiScale: 100,            // 80..130
      lang: 'id',
      autoBattle: true,
      performance: false,
      offlineCap: 8            // hours chosen by the player (<= unlocked cap)
    };
  };

  S.fresh = function () {
    var now = U.now(), B = LX.D.BAL.START;
    return {
      v: LX.SAVE_VERSION, created: now, lastSeen: now,
      player: { name: 'Komandan', exp: 0, avatar: 'av_star', border: 'b_none', bg: 'p_navy', title: 't_rookie' },
      res: { gold: B.gold, heroExp: B.heroExp, tickets: B.tickets, stones: B.stones, crystals: B.crystals, tomes: B.tomes, cores: 0, shardU: 0, giftFlower: 0, giftSweet: 0, giftCharm: 0 },
      fortress: { castle: 1, wall: 0, watchtower: 0, archer: 0, magic: 0, cannon: 0, healing: 0, barracks: 0, training: 0, lab: 0, storage: 0, blacksmith: 0, residence: 0, research: 0, techs: {} },
      heroes: {},
      team: [],
      inv: [],
      nextUid: 1,
      gacha: { pityE: 0, pityL: 0, total: 0, featuredDay: '', featured: '', history: [], banner: 'standard' },
      run: { wave: 1, highestWave: 1, bestRun: 0, ab: [], rl: 1, rx: 0, auto: true, kills: 0, taken: 0, evo: 0, cleared: 0, rate: null },
      stats: { kills: 0, crits: 0, waves: 0, bestRun: 0, bosses: 0, bossWins: 0, facUpgrades: 0, enhMax: 0, pulls: 0, explorations: 0, defeats: 0, goldEarned: 0, ticketsSpent: 0, offlineBest: 0, lowWallWins: 0, mythics: 0, playtime: 0, evolutions: 0 },
      bestiary: {},
      ach: {},
      missions: { day: '', week: '', dp: {}, wp: {}, dc: [], wc: [] },
      login: { lastClaim: '', idx: 0 },
      explore: [],
      bossCh: { day: '', used: 0, tiers: {} },
      tower: { floor: 1, highest: 0 },
      settings: S.defaultsSettings()
    };
  };

  function merge(def, saved) {
    if (saved === null || saved === undefined) return def;
    if (Array.isArray(def)) return Array.isArray(saved) ? saved : def;
    if (typeof def === 'object') {
      var out = {};
      for (var k in def) out[k] = merge(def[k], saved[k]);
      for (var k2 in saved) if (out[k2] === undefined) out[k2] = saved[k2];
      return out;
    }
    return typeof saved === typeof def ? saved : def;
  }

  S.load = function () {
    try {
      var raw = root.localStorage && root.localStorage.getItem(LX.SAVE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || typeof data !== 'object' || !data.player) return null;
      return merge(S.fresh(), data);
    } catch (e) {
      LX.Bus.emit('saveError', e);
      return null;
    }
  };
  S.exists = function () { try { return !!(root.localStorage && root.localStorage.getItem(LX.SAVE_KEY)); } catch (e) { return false; } };

  S.write = function (state) {
    try {
      state.lastSeen = U.now();
      root.localStorage.setItem(LX.SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      LX.Bus.emit('saveError', e);
      return false;
    }
  };
  S.clear = function () { try { root.localStorage.removeItem(LX.SAVE_KEY); } catch (e) { /* ignore */ } };

  /* export / import as a portable text code */
  S.exportCode = function (state) {
    var json = JSON.stringify(state);
    if (root.btoa) return root.btoa(unescape(encodeURIComponent(json)));
    return json;
  };
  S.importCode = function (code) {
    var json = /^[A-Za-z0-9+/=]+$/.test(code) ? decodeURIComponent(escape(root.atob(code))) : code;
    var data = JSON.parse(json);
    if (!data || !data.player || !data.res) throw new Error('invalid');
    return merge(S.fresh(), data);
  };

  /* debounced autosave: writes at most once per interval, forced when needed */
  var timer = null, last = 0, INTERVAL = 10000;
  S.autosave = function (getState, force) {
    var t = U.now();
    if (force && timer) { root.clearTimeout(timer); timer = null; }
    if (timer) return;
    var wait = force ? 0 : Math.max(0, INTERVAL - (t - last));
    timer = root.setTimeout(function () {
      timer = null; last = U.now();
      var st = getState();
      if (st && S.write(st)) LX.Bus.emit('saved');
    }, wait);
  };
  S.flush = function (getState) { if (timer) { root.clearTimeout(timer); timer = null; } var st = getState(); if (st) S.write(st); last = U.now(); };
})(typeof window !== 'undefined' ? window : globalThis);
