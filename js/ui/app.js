/* Screen router, title screen, in-game menu, offline report, settings application and the
   global feedback for events emitted by the game controller (loot, achievements, battle results).
   Every screen registers itself in LX.Screens[name] = { title, icon, res, render(el, params), ... }. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, UNL = LX.D.BAL.PLAYER.unlock, G = LX.Game, S = LX.Save, ST = LX.Stats, R = LX.Renderer, A = LX.Audio, B = LX.Bus;
  var Dom = LX.Dom, W = LX.Widgets, I = LX.Icons, H = LX.HUD;
  var t = LX.t, L = Dom.L, svg = I.svg, esc = U.esc, fmt = U.fmt;
  LX.Screens = LX.Screens || {};
  var App = LX.App = { stack: [], cur: null, params: null, pre: S.defaultsSettings(), fps: 60, save: null, offlineReport: null, quiet: false };
  var body = null, wrap = null, lastSig = null, uiT = 0, saveErrT = 0, bound = false, tutT = [], logoN = 0, pressing = 0;

  function host() { return Dom.q('#screen'); }
  function getState() { return G.state; }
  function countKeys(o) { var n = 0, k; for (k in o) n++; return n; }
  function logo() { logoN++; return I.logo('l' + logoN); }

  App.settings = function () { return G.state ? G.state.settings : App.pre; };

  /* ---------------- settings (chosen in the title screen too, before any save exists) ---------------- */
  App.apply = function (k, s) {
    s = s || App.settings();
    switch (k) {
      case 'graphics': case 'performance': case 'particles': case 'animation': case 'screenShake': case 'damageNumbers':
        R.applySettings(s);
        document.body.classList.toggle('perf', !!s.performance);
        document.body.classList.toggle('no-anim', s.animation === 'low');
        A.setPerformance(!!s.performance);
        break;
      case 'fps': App.fps = +s.fps > 0 ? +s.fps : 0; if (LX.Main && LX.Main.setFps) LX.Main.setFps(App.fps); break;
      case 'uiScale': document.documentElement.style.setProperty('--ui-scale', (+s.uiScale || 100) / 100); R.resize(); break;
      case 'lang':
        LX.I18N.lang = s.lang === 'en' ? 'en' : 'id';
        document.documentElement.lang = LX.I18N.lang;
        if (!App.quiet) App.retranslate();
        break;
      case 'sfx': case 'music': A.setVolumes(s.sfx, s.music); break;
      case 'autoBattle': if (G.state) G.setAuto(s.autoBattle); break;
      default: break; /* offlineCap is read by Game.calcOffline whenever it runs */
    }
  };
  App.applyAll = function () { var s = App.settings(), k, q = App.quiet; App.quiet = true; for (k in s) App.apply(k, s); App.quiet = q; };
  App.setPre = function (k, v) {
    var def = S.defaultsSettings(), allowed = { graphics: ['low', 'medium', 'high', 'ultra'], animation: ['low', 'high'], fps: [30, 60, 120, 0], lang: ['id', 'en'], offlineCap: D.BAL.OFFLINE.capChoices };
    if (!(k in def)) return false;
    if (allowed[k] && allowed[k].indexOf(v) < 0) return false;
    App.pre[k] = (typeof v === typeof def[k]) ? v : def[k];
    if (k === 'particles' || k === 'uiScale' || k === 'sfx' || k === 'music') App.pre[k] = U.clamp(Math.round(+v || 0), k === 'uiScale' ? 80 : 0, k === 'uiScale' ? 130 : 100);
    App.apply(k);
    return true;
  };
  /* one entry point for every settings control */
  App.setSetting = function (k, v) {
    var r = G.state ? G.setSetting(k, v) : (App.setPre(k, v) ? { ok: true } : { ok: false, msg: 'err_setting' });
    if (r && r.ok) Dom.toast(t('settings_saved'), 'info', 1400);
    return r;
  };
  App.retranslate = function () {
    if (G.state) H.build();
    Dom.closeModal();
    if (App.cur) renderScreen();
  };

  /* ---------------- menu tiles (title screen + in-game menu) ---------------- */
  var TILES = [
    { s: 'heroes', k: 'hero_collection', ic: 'users' },
    { s: 'gacha', k: 'recruitment', ic: 'ticket' },
    { s: 'fortress', k: 'fortress', ic: 'castle' },
    { s: 'equipment', k: 'equipment', ic: 'gear' },
    { s: 'missions', k: 'missions', ic: 'scroll' },
    { s: 'login', k: 'login_reward', ic: 'gift' },
    { s: 'explore', k: 'exploration', ic: 'compass', lv: 'exploration', lock: 'exploration_locked' },
    { s: 'tower', k: 'tower', ic: 'tower', lv: 'tower', lock: 'tower_locked' },
    { s: 'boss', k: 'boss_challenge', ic: 'skull', lv: 'boss', lock: 'boss_challenge_locked' },
    { s: 'codex', k: 'enemy_codex', ic: 'book' },
    { s: 'achievements', k: 'achievements', ic: 'trophy' },
    { s: 'profile', k: 'player_profile', ic: 'user' },
    { s: 'settings', k: 'settings', ic: 'gear' }
  ];
  function claimable(st) {
    var m = st.missions, list = D.DAILY.concat(D.WEEKLY), n = 0, i, def, daily, p;
    if (m.day !== U.today() || m.week !== U.week()) return 0;
    for (i = 0; i < list.length; i++) {
      def = list[i]; daily = i < D.DAILY.length;
      p = (daily ? m.dp : m.wp)[def.key] || 0;
      if (p >= def.g && (daily ? m.dc : m.wc).indexOf(def.id) < 0) n++;
    }
    return n;
  }
  function achPts(st) { var p = 0; D.ACHIEVEMENTS.forEach(function (a) { if (st.ach[a.id] && st.ach[a.id].p) p += a.pts; }); return p; }
  function tileSub(tl, st) {
    var n, seen = 0, i, k, binfo = (st.bossCh.tiers.cleared || 0) + 1;
    if (tl.s === 'heroes') return t('heroes_owned', { n: countKeys(st.heroes), m: D.HEROES.length });
    if (tl.s === 'gacha') return fmt(st.res.tickets);
    if (tl.s === 'fortress') { n = 0; for (k in st.fortress) if (D.FAC_BY_ID[k] && st.fortress[k] > 0) n++; return n + ' / ' + D.FACILITIES.length; }
    if (tl.s === 'equipment') return t('equip_count', { n: st.inv.length });
    if (tl.s === 'missions') { n = claimable(st); return n ? t('claimable') : t('missions_all'); }
    if (tl.s === 'login') return st.login.lastClaim === U.today() ? t('claimed') : t('claimable');
    if (tl.s === 'explore') return st.explore.length + ' / ' + D.EXPLORE_SLOTS;
    if (tl.s === 'tower') return t('floor_n', { n: st.tower.floor });
    if (tl.s === 'boss') return t('tier') + ' ' + binfo;
    if (tl.s === 'codex') { for (k in st.bestiary) seen++; return seen + ' / ' + (D.ENEMIES.length + D.BOSSES.length); }
    if (tl.s === 'achievements') return t('pts_n', { n: achPts(st) });
    if (tl.s === 'profile') return t('player_lv', { n: ST.playerLevel(st.player.exp).level });
    if (tl.s === 'settings') return t(st.settings.lang === 'en' ? 'lang_en' : 'lang_id');
    return '';
  }
  function tilesHtml(st) {
    var pl = ST.playerLevel(st.player.exp).level, html = '', i, tl, lv, locked, ic;
    for (i = 0; i < TILES.length; i++) {
      tl = TILES[i]; lv = tl.lv ? (UNL[tl.lv] || 1) : 1; locked = pl < lv;
      ic = tl.s + (locked ? 'L' : '');
      html += '<button class="menu-tile' + (locked ? ' lock' : '') + '" data-act="tile" data-s="' + tl.s + '"' + (locked ? ' data-lock="' + tl.lock + '" data-lv="' + lv + '"' : '') + ' title="' + esc(t(tl.k)) + '">' +
        '<span class="mt-ic">' + svg(tl.ic) + '</span><span class="mt-lbl">' + esc(t(tl.k)) + '</span><span class="mt-sub">' + esc(tileSub(tl, st)) + '</span>' +
        (locked ? '<span class="lock-ic">' + svg('lock') + '</span>' : '') + '</button>';
    }
    return html;
  }
  function tileAct(ds) {
    var scr = LX.Screens[App.cur];
    if (ds.lock) { Dom.toast(t(ds.lock, { n: +ds.lv }), 'err'); A.sfx('error'); return; }
    if (App.cur === 'title') App.enterGame(false);
    if (G.state) App.go(ds.s);
    if (scr && scr.after) scr.after(ds.s);
  }
  LX.Screens.title = {
    frame: false,
    render: function (el) {
      var st = App.save, html, pl, i, sum = '';
      if (st) {
        pl = ST.playerLevel(st.player.exp);
        for (i = 0; i < 3; i++) sum += '<span class="muted">' + esc([t('player_lv', { n: pl.level }), t('wave_n', { n: st.run.wave }), t('heroes_owned', { n: countKeys(st.heroes), m: D.HEROES.length })][i]) + '</span>';
        sum += '<span class="muted">' + esc(U.fmtTime(st.stats.playtime)) + '</span>';
      }
      html = '<div class="title-bg">' + Dom.img('bg/keyart', '', '', true) + '</div><div class="menu-head">' + logo() + '</div><div class="title-sub">' + esc(t('tagline')) + '</div>';
      if (st) html += '<div class="title-actions"><button class="btn btn-gold" data-act="continue">' + svg('play') + t('continue_game') + '</button>' +
        '<button class="btn btn-ghost" data-act="newGame">' + svg('star') + t('new_game') + '</button></div>' +
        '<div class="save-sum">' + Dom.resHtml('gold', st.res.gold) + Dom.resHtml('tickets', st.res.tickets) + sum + '</div>' +
        '<div class="menu-grid">' + tilesHtml(st) + '</div>';
      else html += '<div class="title-actions"><button class="btn btn-gold" data-act="start">' + svg('play') + t('start_game') + '</button></div>';
      html += '<div class="title-foot"><button data-act="guide">' + esc(t('guide')) + '</button><button data-act="settings">' + esc(t('settings')) + '</button>' +
        '<span>' + esc(t('credits')) + '</span><span>' + esc(t('version', { v: LX.VERSION })) + '</span></div>';
      el.innerHTML = '<div class="title">' + html + '</div>';
    },
    act: {
      start: function () { App.enterGame(true); },
      continue: function () { App.enterGame(false); },
      newGame: function () { Dom.confirm(t('confirm_new_game'), t('new_game'), function () { App.enterGame(true); }, true); },
      tile: tileAct,
      guide: guideModal,
      settings: function () { App.go('settings'); }
    }
  };
  LX.Screens.pause = {
    frame: false,
    render: function (el) {
      var st = G.state, pl = G.playerLevel();
      el.innerHTML = '<div class="glass menu-panel"><div class="menu-head">' + logo() + '</div>' +
        '<div class="title-sub">' + esc(t('title_welcome') + ', ' + st.player.name) + '</div>' +
        '<div class="title-actions"><button class="btn btn-gold" data-act="resume">' + svg('play') + t('resume') + '</button>' +
        '<button class="btn btn-ghost" data-act="title">' + svg('logout') + t('back_to_title') + '</button></div>' +
        '<div class="save-sum">' + Dom.resHtml('gold', st.res.gold) + Dom.resHtml('tickets', st.res.tickets) +
        '<span class="muted">' + esc(t('player_lv', { n: pl.level }) + ' · ' + t('wave_n', { n: st.run.wave }) + ' · ' + t('team_power') + ' ' + fmt(ST.teamPower(st))) + '</span></div>' +
        '<div class="menu-grid">' + tilesHtml(st) + '</div>' +
        '<div class="title-foot"><button data-act="guide">' + esc(t('guide')) + '</button><span>' + esc(t('credits')) + '</span></div></div>';
    },
    act: {
      resume: function () { App.close(); },
      title: function () { App.toTitle(); },
      tile: tileAct,
      guide: guideModal
    }
  };
  function guideModal() {
    var html = '<div class="guide-list">', i;
    for (i = 1; i <= 4; i++) html += '<div>' + svg(['play', 'star', 'shield', 'tower'][i - 1]) + '<span>' + esc(t('guide_' + i)) + '</span></div>';
    A.sfx('click');
    Dom.modal({ title: t('guide_title'), body: html + '</div>', foot: '<button class="btn btn-gold" data-close>' + t('got_it') + '</button>' });
  }

  /* ---------------- router ---------------- */
  function resHtml(scr) {
    var st = G.state, keys = scr.res || [], html = '', i, k;
    if (!st) return '';
    if (keys.indexOf('gold') < 0) keys = ['gold'].concat(keys);
    for (i = 0; i < keys.length; i++) { k = keys[i]; if (typeof st.res[k] === 'number') html += Dom.resHtml(k, st.res[k], k === 'heroExp' ? 'v' : ''); }
    return html;
  }
  function head(scr) {
    var back = App.stack.length > 0, title = scr.title ? (typeof scr.title === 'function' ? scr.title(App.params) : t(scr.title)) : '';
    return '<div class="s-head"><button class="btn btn-ghost btn-icon s-close" data-act="navBack" title="' + esc(t(back ? 'back' : 'close')) + '" aria-label="' + esc(t(back ? 'back' : 'close')) + '">' + svg(back ? 'back' : 'close') + '</button>' +
      (scr.icon ? '<span class="s-ic">' + svg(scr.icon) + '</span>' : '') +
      '<div class="s-title ellip">' + esc(title) + '</div><div class="s-sub" id="s-res">' + resHtml(scr) + '</div></div>';
  }
  function renderScreen() {
    var scr = LX.Screens[App.cur], el = host(), top;
    lastSig = null;
    if (!scr) { App.close(); return; }
    if (scr.frame === false) {
      el.innerHTML = '<div class="screen-wrap" id="s-wrap"></div>';
      wrap = Dom.q('#s-wrap', el); body = wrap;
    } else {
      el.innerHTML = '<div class="screen-wrap" id="s-wrap"><div class="screen glass">' + head(scr) + '<div class="s-body"></div></div></div>';
      wrap = Dom.q('#s-wrap', el); body = Dom.q('.s-body', el);
    }
    scr.render(body, App.params);
    if (!bound) bind();
  }
  function bind() {
    var h = host();
    bound = true;
    Dom.act(h, { navBack: function () { App.back(); } });
    h.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-act]') : null, scr, name;
      if (!b || b.disabled || !h.contains(b) || b.hasAttribute('data-close') || b.hasAttribute('data-sel')) return;
      name = b.getAttribute('data-act');
      if (name === 'navBack') return;
      scr = LX.Screens[App.cur];
      if (scr && scr.act && scr.act[name]) { ev.preventDefault(); scr.act[name](b.dataset, b, ev); }
    });
    h.addEventListener('input', function (ev) {
      var e = ev.target.closest ? ev.target.closest('[data-live]') : null, scr = LX.Screens[App.cur];
      if (e && scr && scr.live) scr.live(e.getAttribute('data-live'), e, ev);
    });
    h.addEventListener('change', function (ev) {
      var e = ev.target.closest ? ev.target.closest('[data-sel]') : null, scr = LX.Screens[App.cur];
      if (e && scr && scr.change) { ev.preventDefault(); scr.change(e.getAttribute('data-sel'), e.value, e, ev); }
    });
    root.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (Dom.q('#modal .modal-back')) { Dom.closeModal(); return; }
      if (App.cur && App.cur !== 'title') App.back();
    });
    /* no re-render of the open panel while the pointer button is held */
    root.addEventListener('pointerdown', function () { pressing = U.now(); }, true);
    root.addEventListener('pointerup', function () { pressing = 0; }, true);
    root.addEventListener('pointercancel', function () { pressing = 0; }, true);
  }
  App.go = function (name, params, replace) {
    var scr = LX.Screens[name];
    if (!scr) return false;
    Dom.closeModal();
    if (G.state) H.hidePop();
    Dom.q('#stage').innerHTML = '';
    if (App.cur) { if (!replace) App.stack.push({ name: App.cur, params: App.params }); }
    else App.stack.length = 0;
    App.cur = name; App.params = params || null;
    renderScreen();
    A.sfx('click');
    return true;
  };
  App.replace = function (name, params) { return App.go(name, params, true); };
  App.back = function () {
    var prev = App.stack.pop(), top;
    Dom.closeModal();
    if (!prev) { App.close(); return; }
    App.cur = prev.name; App.params = prev.params;
    renderScreen();
    A.sfx('click');
  };
  App.menu = function (name) { return App.go(name || 'pause'); };
  App.close = function () {
    var old = wrap;
    App.stack.length = 0; App.cur = null; App.params = null; body = null;
    /* fade the panel out; a screen opened meanwhile has already replaced the node */
    if (old && old.parentNode) {
      old.classList.add('out');
      root.setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 170);
    }
    Dom.q('#stage').innerHTML = '';
  };
  /* partial re-render of the open screen after an action (keeps the scroll position) */
  App.refresh = function (force) {
    var scr = LX.Screens[App.cur], top;
    if (!scr || !body || scr.frame === false) { if (scr) renderScreen(); return; }
    top = body.scrollTop;
    scr.render(body, App.params);
    body.scrollTop = top;
    var r = Dom.q('#s-res'); if (r) r.innerHTML = resHtml(scr);
    lastSig = scr.sig ? scr.sig() : null;
  };
  function busy() {
    var a = document.activeElement;
    if (pressing) return true;
    if (a && body && body.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return true;
    return !!(body && body.matches && body.matches(':hover'));
  }
  /* price tags turn green / red live, even while the pointer rests on the panel */
  function updCosts() {
    if (!body || !G.state) return;
    Dom.qa('.cost[data-ck]', body).forEach(function (c) {
      var okr = (G.state.res[c.getAttribute('data-ck')] || 0) >= +c.getAttribute('data-need');
      c.classList.toggle('ok', okr); c.classList.toggle('lack', !okr);
    });
  }
  /* called every frame from the main loop: header resources, timers and change-driven refresh */
  App.update = function (dt) {
    var scr, sig, r, h;
    if (!App.cur || !G.state) return;
    scr = LX.Screens[App.cur];
    if (!scr) return;
    uiT -= dt;
    if (uiT > 0) return;
    uiT = 0.5;
    if (scr.frame !== false) { r = Dom.q('#s-res'); h = resHtml(scr); if (r && r.innerHTML !== h) r.innerHTML = h; }
    if (scr.update) scr.update(body, App.params);
    if (scr.frame !== false) updCosts();
    if (scr.sig) {
      sig = scr.sig();
      if (sig !== lastSig && !busy()) { lastSig = sig; App.refresh(true); }
    }
  };

  /* ---------------- entering / leaving the game ---------------- */
  function clearTut() { tutT.forEach(function (id) { root.clearTimeout(id); }); tutT = []; }
  function tutorial() {
    [[1600, 'tut_1'], [7200, 'tut_2'], [13400, 'tut_3'], [20600, 'tut_4'], [28800, 'tut_5'], [37000, 'tut_6']].forEach(function (p) {
      tutT.push(root.setTimeout(function () { if (G.state) Dom.toast(t(p[1]), 'gold', 6500); }, p[0]));
    });
  }
  App.enterGame = function (isNew) {
    var st = null, k, rep;
    if (!isNew) st = S.load();
    if (!st) { isNew = true; st = G.newGame(); }
    /* options chosen on the title screen win over the stored ones */
    for (k in App.pre) if (k in st.settings) st.settings[k] = App.pre[k];
    App.close(); App.offlineReport = null; App.save = null;
    G.init(st);
    H.build(); H.show(true);
    App.applyAll();
    rep = G.offline;
    if (rep) { App.offlineReport = rep; App.offline(rep); }
    if (isNew) tutorial();
    A.setScene('battle');
  };
  App.showTitle = function () {
    App.save = S.load();
    App.pre = App.save ? U.clone(App.save.settings) : S.defaultsSettings();
    App.offlineReport = null;
    App.close();
    App.go('title');
    App.applyAll();
  };
  App.toTitle = function () {
    clearTut();
    if (G.state) S.flush(getState);
    H.reset(); H.hidePick(); H.show(false);
    Dom.closeModal();
    G.sim = null; G.state = null;
    A.setScene('title');
    App.showTitle();
  };

  /* ---------------- offline report + battle results ---------------- */
  function cell(ic, lbl, val) { return '<div class="off-cell">' + svg(ic) + '<b>' + esc(val) + '</b><span>' + esc(lbl) + '</span></div>'; }
  App.offline = function (rep) {
    var html, i, n = Math.min(rep.got.length, 12);
    if (!rep) return;
    html = '<p class="violet-t b">' + esc(t('welcome_back')) + '</p><p class="small muted">' + esc(t('while_away')) + '</p><div class="off-rows mt-s">' +
      cell('clock', t('offline_away'), U.fmtTime(rep.sec)) + cell('hourglass', t('offline_used'), U.fmtTime(rep.used)) + cell('spark', t('offline_eff'), Math.round(rep.eff * 100) + '%') +
      cell('chest', t('offline_cap'), t('offline_hours', { n: fmt(rep.cap) })) + cell('coin', t('offline_gold'), '+' + fmt(rep.gold)) + cell('spark', t('offline_exp'), '+' + fmt(rep.exp)) +
      cell('skull', t('offline_kills'), fmt(rep.kills)) + cell('gear', t('offline_items'), String(rep.items)) + '</div>';
    if (rep.sold) html += '<p class="small muted mt-s">' + esc(t('offline_sold', { n: rep.sold })) + '</p>';
    if (n) {
      html += '<div class="loot mt-s">';
      for (i = 0; i < n; i++) html += '<span style="color:' + D.RARITY[rep.got[i].rar].color + '">' + svg('gear') + esc(D.equipName(rep.got[i])) + '</span>';
      if (rep.got.length > n) html += '<span class="muted">+' + (rep.got.length - n) + '</span>';
      html += '</div>';
    } else if (!rep.sold) html += W.note(t('offline_none'));
    A.sfx('claim');
    Dom.modal({ title: t('offline_title'), body: html, foot: '<button class="btn btn-gold" data-close>' + t('ok') + '</button>' });
  };
  function resultModal(e) {
    var m, win = e.kind === 'tower' ? t('tower_win', { n: e.title }) : t('boss_win', { n: e.title }), html = '<div class="bignum center">' + svg(e.kind === 'boss' ? 'skull' : 'trophy', 'icon-l') + ' ' + esc(t('victory')) + '</div><p class="center mt-s b">' + esc(win) + '</p>';
    if (e.loot) html += Dom.loot(e.loot);
    m = Dom.modal({ title: t('result'), body: html, foot: '<button class="btn btn-ghost" data-close>' + t('close') + '</button><button class="btn btn-gold" data-act="return">' + svg('castle') + t('return_main') + '</button>' });
    m.act({ return: App.actReturn });
    A.sfx('victory');
  }
  function loseModal() {
    var m, html, n;
    if (G.mode === 'main' || !G.sim) return;
    n = G.mode === 'tower' ? G.sim.floor : G.sim.tier;
    html = '<div class="bignum center">' + svg('skull', 'icon-l') + ' ' + esc(t('defeated')) + '</div><p class="center mt-s b">' + esc(t(G.mode === 'tower' ? 'tower_lose' : 'boss_lose', { n: n })) + '</p>';
    m = Dom.modal({ title: t('battle_lose'), body: html, foot: '<button class="btn btn-gold" data-act="return">' + svg('castle') + t('return_main') + '</button>' });
    m.act({ return: App.actReturn });
  }

  /* ---------------- global feedback ---------------- */
  App.init = function () {
    B.on('loot', function (e) {
      if (e.sold) Dom.toast(t('toast_sold', { g: fmt(e.gold) }), 'err');
      else Dom.toast(t('toast_item', { name: esc(D.equipName(e.item)) }), 'gold');
    });
    B.on('achUnlock', function (id) {
      var a = D.ACH_BY_ID[id];
      if (!a) return;
      Dom.toast(t('ach_unlocked_toast', { name: esc(L(a.n)) }), 'ach', 4200);
      A.sfx('achievement');
    });
    B.on('battleResult', function (e) { resultModal(e); });
    B.on('saveError', function () {
      if (U.now() - saveErrT < 30000) return;
      saveErrT = U.now();
      Dom.toast(t('save_fail'), 'err', 5000);
    });
    B.on('setting', function (e) { App.apply(e.k); });
    B.on('sim:defeat', loseModal);
  };
  /* leave a tower floor or boss challenge and show the main defense again */
  App.actReturn = function () { Dom.closeModal(); if (G.mode !== 'main') G.returnMain(); };
})(typeof window !== 'undefined' ? window : globalThis);
