/* Mode screens: login reward, exploration, Endless Tower, Boss Challenge and the Enemy Codex. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, G = LX.Game, A = LX.Audio;
  var Dom = LX.Dom, W = LX.Widgets, I = LX.Icons, App = LX.App;
  var t = LX.t, L = Dom.L, svg = I.svg, esc = U.esc, fmt = U.fmt;
  LX.Screens = LX.Screens || {};
  var BC = D.BOSS_CH;
  /* exploration location -> zone art key */
  var ZONE = { border_forest: 'borderlands', ruined_city: 'ember_woods', frozen_peak: 'frostveil', abyss_rift: 'abyss_rift' };
  /* boss special attack -> text key (static map keeps every key visible to the string checker) */
  var SP_KEY = { summon: 'sp_summon', slam: 'sp_slam', frenzy: 'sp_frenzy', nova: 'sp_nova', curse: 'sp_curse', rain: 'sp_rain', stomp: 'sp_stomp', shield: 'sp_shield', breath: 'sp_breath', wallcrush: 'sp_wallcrush' };
  function zoneArt(def) { return '<div class="zone-art">' + Dom.img('zone/' + ZONE[def.id], '', L(def.n), true) + '<span class="za-lbl">' + esc(L(def.n)) + '</span></div>'; }
  function act(fn) { return function (ds) { var r = fn(ds); if (!r || !r.ok) { Dom.result(r); return false; } return true; }; }

  /* ---------------- login reward (7-day cycle) ---------------- */
  LX.Screens.login = {
    title: 'login_reward', icon: 'gift', res: ['tickets', 'gold'],
    sig: function () { return (G.loginAvailable() ? 1 : 0) + '|' + (G.state.login.idx % D.LOGIN.length) + '|' + LX.I18N.lang; },
    render: function (el) {
      var next = G.state.login.idx % D.LOGIN.length, avail = G.loginAvailable(), h;
      h = '<div class="card"><div class="lbl">' + esc(t('login_today')) + '</div><div class="login-grid mt-s">';
      D.LOGIN.forEach(function (r, i) {
        var done = i < next || (next === 0 && !avail), cls = done ? ' done' : (avail && i === next ? ' today' : '');
        h += '<div class="login-cell' + cls + '"><span class="day">' + esc(t('day_n', { n: i + 1 })) + '</span>' + W.rewardHtml(r, true) + '</div>';
      });
      h += '</div><p class="tiny muted mt-s">' + esc(t('cycle_note')) + '</p>';
      h += '<div class="center mt">' + (avail ? '<button class="btn btn-gold" data-act="claim">' + svg('gift') + esc(t('claim_login')) + '</button>' : W.tag(t('claimed_today'), 'tag-ok')) + '</div></div>';
      el.innerHTML = h;
    },
    act: {
      claim: act(function () {
        var r = G.claimLogin();
        if (r.ok) { A.sfx('claim'); Dom.claimFx(r.loot, t('day_n', { n: r.day })); App.refresh(); }
        return r;
      })
    }
  };

  /* ---------------- exploration ---------------- */
  function lootHtml(def) {
    var r = U.extend({}, def.loot), gifts = r.gifts, h;
    delete r.gifts;
    if (!r.equip) delete r.equip;
    h = W.rewardHtml(r, true);
    if (gifts) h += '<div class="reward-line small"><span class="res">' + svg('heart') + '<b>' + esc(t('gift_range', { a: gifts[0], b: gifts[1] })) + '</b></span></div>';
    return h;
  }
  function activeCard(k) {
    var e = G.state.explore[k], def = D.EXPLORATIONS[e.z], left = G.exploreLeft(k);
    return '<div class="explore-card mb"><div class="ex-main">' + zoneArt(def) + '<div class="grow" style="min-width:0"><b>' + esc(L(def.n)) + '</b>' +
      '<div class="row-nw gap-s mt-s small"><span class="lbl">' + esc(t('ready_in')) + '</span><span class="timer" data-timer="' + k + '">' + esc(left > 0 ? Dom.time(left) : t('ready')) + '</span></div>' +
      '<div class="mt-s" data-xbar="' + k + '">' + Dom.bar(1 - left / e.dur, 'bar-exp', '') + '</div></div></div>' +
      '<div class="ex-side"><span class="small muted">' + esc(Dom.time(e.dur)) + '</span><button class="btn btn-sm" data-act="claimX" data-k="' + k + '" data-claim' + (left > 0 ? ' disabled' : '') + '>' + svg('gift') + esc(t('claim')) + '</button></div></div>';
  }
  function locCard(def, i) {
    var ok = G.playerLevel().level >= def.plv, full = G.state.explore.length >= D.EXPLORE_SLOTS, note = '';
    if (!ok) note = W.lockNote('explore_locked_note', { n: def.plv });
    else if (full) note = W.note(esc(t('err_no_slot')), 'warn');
    return '<div class="explore-card' + (ok ? '' : ' locked') + ' mb"><div class="ex-main">' + zoneArt(def) +
      '<div class="grow" style="min-width:0"><b>' + esc(L(def.n)) + '</b><p class="small muted">' + esc(L(def.d)) + '</p><div class="mt-s">' + lootHtml(def) + '</div></div></div>' +
      '<div class="ex-side"><span class="small muted">' + svg('clock') + ' ' + esc(Dom.time(def.dur)) + '</span>' +
      '<button class="btn btn-sm" data-act="startX" data-i="' + i + '"' + (ok && !full ? '' : ' disabled') + '>' + svg('compass') + esc(t('start_expedition')) + '</button></div>' +
      (note ? '<div class="ex-note">' + note + '</div>' : '') + '</div>';
  }
  LX.Screens.explore = {
    title: 'exploration', icon: 'compass', res: ['gold', 'stones', 'giftFlower'],
    sig: function () {
      return G.state.explore.map(function (e, k) { return e.z + ':' + (G.exploreLeft(k) > 0 ? 0 : 1); }).join(',') + '|' + G.playerLevel().level + '|' + LX.I18N.lang;
    },
    render: function (el) {
      var st = G.state, h = '<div class="lbl mb">' + esc(t('active_expeditions')) + ' · ' + esc(t('exp_slots', { a: st.explore.length, b: D.EXPLORE_SLOTS })) + '</div>';
      h += st.explore.length ? st.explore.map(function (e, k) { return activeCard(k); }).join('') : W.note(t('no_expedition'));
      h += '<div class="lbl mt mb">' + esc(t('locations')) + '</div>' + D.EXPLORATIONS.map(locCard).join('');
      el.innerHTML = h;
    },
    /* countdowns and the claim button keep working even while the panel is hovered (no re-render then) */
    update: function (el) {
      Dom.qa('[data-timer]', el).forEach(function (e) {
        var k = +e.getAttribute('data-timer'), left = G.exploreLeft(k), btn, i, en = G.state.explore[k];
        if (!en) return;
        e.textContent = left > 0 ? Dom.time(left) : t('ready');
        btn = Dom.q('[data-claim][data-k="' + k + '"]', el);
        if (btn) btn.disabled = left > 0;
        i = Dom.q('[data-xbar="' + k + '"] > i', el);
        if (i) i.style.width = (U.clamp(1 - left / en.dur, 0, 1) * 100).toFixed(1) + '%';
      });
    },
    act: {
      startX: act(function (ds) {
        var r = G.startExplore(+ds.i);
        if (r.ok) { A.sfx('spawn'); Dom.toast(t('explore_started'), 'ok'); App.refresh(); }
        return r;
      }),
      claimX: act(function (ds) {
        var r = G.claimExplore(+ds.k);
        if (r.ok) { A.sfx('claim'); Dom.claimFx(r.loot, t('explore_claimed')); App.refresh(); }
        return r;
      })
    }
  };

  /* ---------------- Endless Tower ---------------- */
  LX.Screens.tower = {
    title: 'tower_mode', icon: 'tower', res: ['gold', 'tickets'],
    sig: function () { var i = G.towerInfo(); return [i.floor, i.highest, i.unlocked ? 1 : 0, G.mode === 'main' ? 1 : 0, LX.I18N.lang].join('|'); },
    render: function (el) {
      var info = G.towerInfo(), mod = info.mod, can = info.unlocked && G.mode === 'main', h;
      h = '<div class="mode-head"><span class="mode-ic">' + svg('tower') + '</span><div class="grow" style="min-width:0"><b>' + esc(t('floor_n', { n: info.floor })) + '</b>' +
        '<p class="small muted">' + esc(t('highest_floor', { n: info.highest })) + ' · ' + esc(t('wave_eq', { n: info.wave })) + '</p></div>' +
        '<button class="btn ' + (can ? 'btn-gold' : 'btn-ghost') + '" data-act="start"' + (can ? '' : ' disabled') + '>' + svg('sword') + esc(t('enter_tower')) + '</button></div>';
      h += '<div class="grid-2 mb">' +
        '<div class="card"><div class="lbl">' + esc(t('modifier')) + '</div><b>' + esc(L(mod.n)) + '</b><p class="small muted">' + esc(L(mod.d)) + '</p></div>' +
        '<div class="card"><div class="lbl">' + esc(t('reward')) + '</div>' + W.rewardHtml(info.reward) + '<p class="tiny muted mt-s">' + esc(t('guards', { n: D.TOWER.guards })) + '</p></div></div>';
      h += W.note(t('tower_rules') + ' · ' + t('tower_hint'), 'gold');
      if (!info.unlocked) h += '<div class="mt-s">' + W.lockNote('tower_locked', { n: G.unlockLevel('tower') }) + '</div>';
      if (info.unlocked && G.mode !== 'main') h += '<div class="mt-s">' + W.note(t('not_in_main'), 'warn') + '</div>';
      el.innerHTML = h;
    },
    act: {
      start: act(function () {
        var r = G.startTower();
        if (r.ok) { A.sfx('boss'); App.close(); }
        return r;
      })
    }
  };

  /* ---------------- Boss Challenge ---------------- */
  function spTxt(sp) {
    var key = SP_KEY[sp.type], u = sp.unit ? D.ENEMY_BY_ID[sp.unit] : null;
    return key ? t(key, { n: sp.count, p: sp.pct, t: sp.every, a: sp.atk, s: sp.aspd, d: sp.dur, w: sp.wall, u: u ? L(u.name) : '' }) : '';
  }
  /* the special attacks of every phase: the last phase is everything below its threshold */
  function phasesHtml(def) {
    return '<div class="lbl mt-s">' + esc(t('boss_traits')) + '</div><div class="specials">' + def.phases.map(function (ph, i) {
      var last = i === def.phases.length - 1;
      return '<div class="phase"><b>' + esc(t(last ? 'phase_last' : 'phase_n', { n: i + 1, p: Math.round(ph.above * 100) })) + '</b><ul>' +
        ph.specials.map(function (sp) { return '<li>' + esc(spTxt(sp)) + '</li>'; }).join('') + '</ul></div>';
    }).join('') + '</div>';
  }
  LX.Screens.boss = {
    title: 'boss_mode', icon: 'skull', res: ['cores', 'tickets'],
    sig: function () {
      var i = G.bossInfo();
      return [i.tier, i.def.id, i.left, i.unlocked ? 1 : 0, G.mode === 'main' ? 1 : 0, LX.I18N.lang].join('|');
    },
    render: function (el) {
      var info = G.bossInfo(), def = info.def, can = info.unlocked && G.mode === 'main' && info.left > 0, cleared = G.state.bossCh.tiers.cleared || 0, h;
      h = '<div class="mode-head"><span class="mode-ic danger">' + svg('skull') + '</span><div class="grow" style="min-width:0"><b>' + esc(t('boss_next')) + ': ' + esc(L(def.name)) + '</b>' +
        '<p class="small muted">' + esc(t('tier')) + ' ' + info.tier + ' · ' + esc(t('wave_target', { n: info.wave })) + '</p></div>' +
        '<button class="btn btn-danger" data-act="start"' + (can ? '' : ' disabled') + '>' + svg('sword') + esc(t('challenge')) + '</button></div>';
      h += '<div class="card boss-card mb"><div class="boss-art">' + Dom.img('enemy/' + def.id, '', L(def.name), true) + '</div><div class="grow" style="min-width:0">' +
        '<div class="row-nw gap-s"><b>' + esc(L(def.name)) + '</b>' + W.elem(def.elem) + '</div><p class="small muted">' + esc(L(def.desc)) + '</p>' +
        '<div class="kv mt-s"><div><span class="k">' + esc(t('attempts', { a: info.left, b: BC.attemptsPerDay })) + '</span><span class="v">' + esc(t('boss_cores', { n: info.reward.cores })) + '</span></div>' +
        '</div><div class="lbl mt-s">' + esc(t('reward')) + '</div>' + W.rewardHtml(info.reward) +
        '<p class="tiny muted mt-s">' + esc(t('attempts_reset')) + (cleared ? ' · ' + esc(t('boss_cleared', { n: cleared })) : '') + '</p>' + phasesHtml(def) + '</div></div>';
      if (!info.unlocked) h += W.lockNote('boss_challenge_locked', { n: G.unlockLevel('boss') });
      if (info.unlocked && G.mode !== 'main') h += '<div class="mt-s">' + W.note(t('not_in_main'), 'warn') + '</div>';
      if (info.unlocked && G.mode === 'main' && !info.left) h += '<div class="mt-s">' + W.note(esc(t('err_no_attempt')) + ' ' + esc(t('attempts_reset')), 'warn') + '</div>';
      el.innerHTML = h;
    },
    act: {
      start: act(function () {
        var r = G.startBoss();
        if (r.ok) { A.sfx('boss'); App.close(); }
        return r;
      })
    }
  };

  /* ---------------- Enemy Codex ---------------- */
  function seen(id) { var b = G.state.bestiary[id]; return !!(b && b.kills > 0); }
  function kills(id) { var b = G.state.bestiary[id]; return b ? b.kills : 0; }
  function codexCard(def) {
    var s = seen(def.id), boss = !!def.isBoss;
    return '<button class="codex-card' + (boss ? ' boss' : '') + (s ? '' : ' unseen') + '" data-act="info" data-id="' + def.id + '">' + Dom.img('enemy/' + def.id, s ? '' : 'sil', '', true) +
      '<span class="row-main"><b>' + esc(s ? L(def.name) : t('secret')) + '</b><span class="small muted" data-kills="' + def.id + '">' + esc(s ? t('kills') + ': ' + fmt(kills(def.id)) : t('never_seen')) + '</span></span></button>';
  }
  function section(list, titleKey) {
    var n = list.filter(function (d) { return seen(d.id); }).length;
    return '<div class="row-nw gap-s"><span class="lbl mt mb">' + esc(t(titleKey)) + '</span><span class="tiny muted mt mb">' + esc(t('enemies_n', { n: n, m: list.length })) + '</span></div>' +
      '<div class="codex-grid mb">' + list.map(codexCard).join('') + '</div>';
  }
  function kv(k, v) { return '<div><span class="k">' + esc(k) + '</span><span class="v">' + v + '</span></div>'; }
  function mult(def) {
    return kv(t('stat_hp'), '×' + def.hp) + kv(t('stat_atk'), '×' + def.atk) + kv(t('stat_def'), '×' + def.def) + kv(t('stat_spd'), '×' + def.spd);
  }
  function infoModal(ds) {
    var def = D.ENEMY_BY_ID[ds.id], boss, s, h;
    if (!def) return;
    boss = !!def.isBoss; s = seen(def.id);
    h = '<div class="row-nw gap-s"><span class="codex-art' + (boss ? ' boss' : '') + '">' + Dom.img('enemy/' + def.id, s ? '' : 'sil', '', true) + '</span>' +
      '<div class="grow" style="min-width:0"><div class="codex-name">' + esc(s ? L(def.name) : t('secret')) + '</div><div class="row-nw gap-s mt-s">' + W.elem(def.elem) + W.tag(boss ? t('codex_bosses') : t('codex_enemies')) + '</div></div></div>';
    if (s) {
      h += '<p class="small mt-s">' + esc(L(def.desc)) + '</p>';
      h += '<div class="lbl mt-s">' + esc(t('stat_mult')) + '</div><div class="kv">' + mult(def) + kv(t('kills'), fmt(kills(def.id))) + '</div>' +
        '<p class="tiny muted mt-s">' + esc(t('enemy_base_note')) + '</p>';
      if (boss) h += phasesHtml(def);
      h += '<p class="tiny muted mt-s">' + esc(t(boss ? 'boss_every' : 'first_seen_wave', { n: boss ? D.BAL.ENEMY.bossEvery : def.min })) + '</p>';
    } else {
      h += '<p class="small muted mt-s">' + esc(t('never_seen')) + '</p><p class="tiny muted mt-s">' + esc(t(boss ? 'boss_every' : 'first_seen_wave', { n: boss ? D.BAL.ENEMY.bossEvery : def.min })) + '</p>';
    }
    Dom.modal({ title: s ? L(def.name) : t('enemy_codex'), body: h, wide: boss, foot: '<button class="btn btn-gold" data-close>' + esc(t('close')) + '</button>' });
  }
  LX.Screens.codex = {
    title: 'enemy_codex', icon: 'book', res: ['gold'],
    sig: function () {
      return D.ENEMIES.concat(D.BOSSES).map(function (d) { return seen(d.id) ? 1 : 0; }).join('') + LX.I18N.lang;
    },
    render: function (el) {
      el.innerHTML = section(D.ENEMIES, 'codex_enemies') + section(D.BOSSES, 'codex_bosses') + '<p class="tiny muted center">' + esc(t('codex_hint')) + '</p>';
    },
    update: function (el) {
      Dom.qa('[data-kills]', el).forEach(function (e) { var id = e.getAttribute('data-kills'); if (seen(id)) e.textContent = t('kills') + ': ' + fmt(kills(id)); });
    },
    act: { info: infoModal }
  };
})(typeof window !== 'undefined' ? window : globalThis);
