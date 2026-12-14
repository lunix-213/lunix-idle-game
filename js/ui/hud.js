/* HUD (DOM overlay over the battle canvas): player level, wave, enemy count, run level + roguelite
   abilities, resources, fortress HP, hero status, battle speed, auto battle, pause, damage numbers,
   boss HP bar, battle banners and the ability-pick overlay used when Auto Battle is off. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, BAL = LX.D.BAL, G = LX.Game, Sim = LX.Sim, ST = LX.Stats, Wave = LX.Wave, Run = LX.Run;
  var Dom = LX.Dom, W = LX.Widgets, I = LX.Icons;
  var t = LX.t, L = Dom.L, svg = I.svg, fmt = U.fmt, esc = U.esc;
  var H = LX.HUD = {};
  var rootEl = null, el = {}, c = {}, chips = [], bound = false;
  var banner = { timer: 0, stay: false }, lastAbToast = 0, lastLvl = 0, lastCrit = 0, quickT = 0, statT = 0, dps = 0, power = 0;
  var pop = false, list = false, popT = 0, wallWarnT = 0, inGame = false;

  H.show = function (on) { if (rootEl) rootEl.classList.toggle('on', !!on); };
  H.hidePop = function () { pop = false; list = false; if (el.pop) el.pop.hidden = true; if (el.ab) el.ab.hidden = true; };

  H.build = function () {
    if (!rootEl) rootEl = Dom.q('#hud');
    rootEl.innerHTML =
      '<div class="hud-top">' +
        '<div class="hud-left">' +
          '<button class="chip glass-s player-chip" data-act="profile"></button>' +
          '<button class="chip glass-s wave-chip" data-act="wave"></button>' +
          '<div class="glass-s run-strip" id="hud-run"></div>' +
        '</div>' +
        '<div class="hud-right">' +
          '<div class="glass-s res-strip" id="hud-res"></div>' +
          '<div class="quick">' +
            '<button class="ibtn" data-act="missions"></button>' +
            '<button class="ibtn" data-act="login"></button>' +
            '<button class="ibtn" data-act="explore"></button>' +
            '<button class="ibtn ibtn-menu" data-act="menu"></button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="glass wave-pop" id="hud-pop" hidden></div>' +
      '<div class="glass-s boss-bar" id="hud-boss" hidden></div>' +
      '<div class="banner" id="hud-banner" hidden></div>' +
      '<div class="hud-bottom">' +
        '<div class="glass-s wall-panel" id="hud-wall"></div>' +
        '<div class="team-panel" id="hud-team"></div>' +
        '<div class="ctrl-panel">' +
          '<button class="cbtn cbtn-auto" data-act="auto"></button>' +
          '<button class="cbtn cbtn-speed" data-act="speed"></button>' +
          '<button class="cbtn" data-act="nums"></button>' +
          '<button class="cbtn cbtn-pause" data-act="pause"></button>' +
        '</div>' +
      '</div>' +
      '<div class="pausebox" id="hud-pausebox" hidden></div>' +
      '<div class="glass ab-list" id="hud-ab" hidden></div>';
    el = {
      player: Dom.q('.player-chip', rootEl), wave: Dom.q('.wave-chip', rootEl), run: Dom.q('#hud-run', rootEl),
      res: Dom.q('#hud-res', rootEl), quick: Dom.qa('.quick .ibtn', rootEl), pop: Dom.q('#hud-pop', rootEl),
      boss: Dom.q('#hud-boss', rootEl), banner: Dom.q('#hud-banner', rootEl), wall: Dom.q('#hud-wall', rootEl),
      team: Dom.q('#hud-team', rootEl), auto: Dom.q('.cbtn-auto', rootEl), speed: Dom.q('.cbtn-speed', rootEl),
      nums: Dom.q('[data-act="nums"]', rootEl), pause: Dom.q('.cbtn-pause', rootEl), pausebox: Dom.q('#hud-pausebox', rootEl), ab: Dom.q('#hud-ab', rootEl)
    };
    c = {}; chips = []; lastLvl = 0; lastCrit = 0; banner.stay = false; pop = false; list = false; wallWarnT = 0;
    el.quick[0].innerHTML = svg('scroll'); el.quick[1].innerHTML = svg('gift'); el.quick[2].innerHTML = svg('compass'); el.quick[3].innerHTML = svg('menu') + '<span class="ibtn-lbl">' + esc(t('menu')) + '</span>';
    el.quick[0].title = t('missions'); el.quick[1].title = t('login_reward'); el.quick[2].title = t('exploration'); el.quick[3].title = t('menu');
    Dom.act(rootEl, {
      profile: function () { LX.App.go('profile'); },
      missions: function () { LX.App.go('missions'); },
      login: function () { LX.App.go('login'); },
      explore: function () { LX.App.go('explore'); },
      menu: function () { LX.App.menu('pause'); },
      wave: function () { list = false; if (el.ab) el.ab.hidden = true; pop = !pop; el.pop.hidden = !pop; if (pop) { popT = 0; } },
      abs: function () { pop = false; el.pop.hidden = true; list = !list; el.ab.hidden = !list; if (list) renderAbList(); },
      more: function () { resourcesModal(); },
      cast: function (ds, btn) {
        var s = G.sim;
        if (!s) return;
        if (!Sim.castManual(s, +ds.i)) Dom.shake(btn.parentNode && btn.parentNode.parentNode);
      },
      hero: function (ds) { LX.App.go('hero', { id: ds.id }); },
      auto: function () { G.setAuto(!(G.sim && G.sim.auto)); c.ctrl = null; },
      speed: function () { G.setSpeed(G.speed === 8 ? 1 : G.speed * 2); c.ctrl = null; },
      nums: function () { G.setSetting('damageNumbers', !G.state.settings.damageNumbers); c.ctrl = null; },
      pause: function () { G.togglePause(); },
      resume: function () { G.togglePause(); },
      settings: function () { LX.App.go('settings'); },
      title: function () { LX.App.toTitle(); },
      restart: function () { G.restartMain(); },
      return: function () { G.returnMain(); }
    });
    if (!bound) { bound = true; bindBus(); }
    inGame = true;
  };

  H.reset = function () { inGame = false; c = {}; hideBanner(); H.hidePop(); H.hidePick(); };

  /* ---------------- banner ---------------- */
  function showBanner(html, kind, ms, stay) {
    var n = el.banner;
    if (banner.timer) { root.clearTimeout(banner.timer); banner.timer = 0; }
    n.className = 'banner ' + (kind || '') + (stay ? ' stay' : '');
    n.innerHTML = html;
    n.hidden = false;
    banner.stay = !!stay;
    if (!stay) banner.timer = root.setTimeout(hideBanner, ms || 1800);
  }
  function hideBanner() {
    var n = el.banner;
    if (banner.timer) { root.clearTimeout(banner.timer); banner.timer = 0; }
    if (!n || n.hidden) return;
    if (banner.stay) { n.hidden = true; n.className = 'banner'; banner.stay = false; return; }
    n.classList.add('fade');
    root.setTimeout(function () { n.hidden = true; n.className = 'banner'; }, 380);
  }

  /* ---------------- per-frame update ---------------- */
  H.update = function (dt) {
    var st = G.state, s = G.sim;
    if (!inGame || !st || !s) return;
    updPlayer(st); updWave(s); updRun(s); updRes(st); updWall(s); updTeam(s); updCtrl(st, s); updBoss(s);
    quickT -= dt;
    if (quickT <= 0) { quickT = 1; updQuick(st); }
    statT -= dt;
    if (statT <= 0) { statT = 0.5; dps = Sim.teamDps(s); }
    if (s.crits !== lastCrit) { lastCrit = s.crits; LX.Audio.sfx('crit'); }
    if (pop) { popT -= dt; if (popT <= 0) { popT = 0.25; renderPop(s, st); } }
  };

  function updPlayer(st) {
    var pl = ST.playerLevel(st.player.exp), key = pl.level + '|' + st.player.name + '|' + st.player.avatar + '|' + st.player.border + '|' + Math.floor(pl.exp);
    if (c.pl !== key) {
      c.pl = key;
      el.player.innerHTML = Dom.avatar(st.player, 'pc-av') +
        '<span class="pc-info"><span class="pc-top"><span class="pc-name ellip">' + esc(st.player.name) + '</span><span class="pc-lv">' + esc(t('lv')) + ' ' + pl.level + '</span></span>' +
        Dom.bar(pl.exp / pl.need, 'bar-exp pc-bar') + '</span>';
      el.player.title = t('player_profile') + ' · ' + t('player_lv', { n: pl.level });
    }
    if (lastLvl && pl.level > lastLvl) { Dom.toast(t('level_up_toast', { n: pl.level }), 'gold'); LX.Audio.sfx('levelup'); }
    lastLvl = pl.level;
  }

  function modeLabel(s) {
    if (s.mode === 'tower') return t('tower_mode');
    if (s.mode === 'boss') return t('boss_mode');
    return s.info && s.info.zone ? L(s.info.zone.name) : '';
  }

  function updWave(s) {
    var main = s.mode === 'main', num = main ? s.wave : s.mode === 'tower' ? s.floor : s.tier, sub, alive, key, warn = false, zname = modeLabel(s);
    if (s.result === 'defeat') sub = t('defeated');
    else if (s.result === 'win') sub = t('victory');
    else if (s.waveDone) { sub = t('next_wave', { s: Math.max(0, Math.ceil(s.clearT)) }); warn = true; }
    else { alive = Sim.aliveCount(s); sub = t('enemies') + ' ' + alive + ' / ' + (s.total || 0); }
    key = [s.mode, num, sub, zname, s.info && s.info.mod ? s.info.mod.id : -1, warn].join('|');
    if (c.w !== key) {
      c.w = key;
      el.wave.innerHTML = '<span class="wc-badge" title="' + esc(t('wave') + ' ' + num) + '">' + num + '</span><span class="wc-info"><span class="wc-lbl">' + esc(main ? (zname || t('wave')) : s.mode === 'tower' ? t('tower_mode') : t('boss_mode')) + '</span><span class="wc-sub' + (warn ? ' warn' : '') + '">' + esc(sub) + '</span></span>';
      el.wave.title = zname + ' · ' + t('wave') + ' ' + num;
    }
    if (banner.stay) {
      var rt = Dom.q('#hud-restart-t');
      if (rt && G.restartT > 0) rt.textContent = t('restart_in', { n: Math.ceil(G.restartT) });
    }
  }

  function abIcon(a, lv, evo) {
    return '<span class="ab-ic' + (evo ? ' evo' : '') + '" style="--c:' + D.AB_RARITY[a.rar - 1].color + '" title="' + esc(L(a.n) + ' ' + t('lv') + ' ' + lv) + '">' + svg(a.icon) + '<em>' + lv + '</em></span>';
  }

  function updRun(s) {
    var need, abKey, html, i, a;
    if (s.mode !== 'main') {
      if (c.run !== s.mode) {
        c.run = s.mode; c.ab = null;
        el.run.innerHTML = '<span class="run-lv ellip">' + modeLabel(s) + '</span><button class="btn btn-xs btn-ghost" data-act="return">' + t('return_main') + '</button>';
      }
      return;
    }
    if (c.run !== 'main') { c.run = 'main'; c.ab = null; }
    need = BAL.RUN.levelExp(s.rl);
    abKey = s.rl + ':' + s.ab.map(function (x) { return x.id + x.lv; }).join(',');
    if (c.ab !== abKey) {
      c.ab = abKey;
      html = '<span class="run-meta"><span class="run-head"><span class="run-lv">' + esc(t('run_level')) + ' ' + s.rl + '</span><span class="run-exp" id="hud-rx"></span></span>' + Dom.bar(0, 'bar-exp bar-violet run-bar') + '</span>';
      if (s.ab.length) {
        html += '<span class="ab-strip" data-act="abs">';
        for (i = 0; i < s.ab.length && i < 8; i++) { a = D.AB_BY_ID[s.ab[i].id]; if (a) html += abIcon(a, s.ab[i].lv, !!a.evo); }
        if (s.ab.length > 8) html += '<span class="ab-more">+' + (s.ab.length - 8) + '</span>';
        html += '</span>';
      }
      el.run.innerHTML = html;
      if (list) renderAbList();
    }
    var bar = Dom.q('.bar > i', el.run), rx = Dom.q('#hud-rx', el.run);
    if (bar) bar.style.width = (U.clamp(s.rx / need, 0, 1) * 100).toFixed(1) + '%';
    if (rx) rx.textContent = fmt(s.rx) + ' / ' + fmt(need) + ' EXP';
  }

  function updRes(st) {
    var key = st.res.gold + '|' + st.res.heroExp + '|' + st.res.tickets + '|' + st.res.stones;
    if (c.res !== key) {
      c.res = key;
      el.res.innerHTML = Dom.resHtml('gold', st.res.gold) + Dom.resHtml('heroExp', st.res.heroExp, 'v') + Dom.resHtml('tickets', st.res.tickets) + Dom.resHtml('stones', st.res.stones) +
        '<button class="ibtn" data-act="more" title="' + esc(t('others')) + '">' + svg('plus') + '</button>';
    }
  }

  function updQuick(st) {
    var mClaim = false, ready = false, left, i, k;
    for (i = 0; i < D.DAILY.length && !mClaim; i++) { var p = G.mProgress('daily', D.DAILY[i].id); if (p.done && !p.claimed) mClaim = true; }
    for (i = 0; i < D.WEEKLY.length && !mClaim; i++) { var p2 = G.mProgress('weekly', D.WEEKLY[i].id); if (p2.done && !p2.claimed) mClaim = true; }
    for (k = 0; k < st.explore.length; k++) if (G.exploreLeft(k) <= 0) ready = true;
    dot(el.quick[0], mClaim); dot(el.quick[1], G.loginAvailable()); dot(el.quick[2], ready);
  }
  function dot(btn, on) {
    var d = btn._dot;
    if (on && !d) { d = btn._dot = Dom.el('span', 'dot'); btn.appendChild(d); }
    else if (!on && d) { btn._dot = null; if (d.parentNode) d.parentNode.removeChild(d); }
  }

  function updWall(s) {
    var frac = s.wall.max ? s.wall.hp / s.wall.max : 0, key = Math.round(frac * 120) + '|' + Math.round(s.wall.max) + '|' + s.mode;
    if (c.wall !== key) {
      c.wall = key;
      var crit = frac < 0.25 && s.result === 'running';
      el.wall.classList.toggle('crit', crit);
      el.wall.innerHTML = '<span class="wall-ic">' + svg('castle') + '</span><span class="wall-info"><span class="wall-top"><span class="wall-lbl">' + esc(t('fortress_hp')) + '</span><b class="wall-hp">' + fmt(Math.max(0, Math.round(s.wall.hp))) + ' <small>/ ' + fmt(Math.round(s.wall.max)) + '</small></b></span>' + Dom.bar(frac, 'bar-hp' + (frac < 0.4 ? ' low' : '')) + '</span>';
      if (crit && U.now() - wallWarnT > 12000) { wallWarnT = U.now(); showBanner('<h3>' + t('wall_critical') + '</h3>', 'danger', 1500); }
    }
  }

  function updTeam(s) {
    var st = G.state, key = s.heroes.map(function (h) { return h.id + ':' + (st && st.heroes[h.id] ? st.heroes[h.id].lv : 1); }).join(',') + '|' + !!s.auto, manual = !s.auto, html = '', i, h, def, hd, chip;
    if (c.team !== key) {
      c.team = key; chips = [];
      for (i = 0; i < s.heroes.length; i++) {
        h = s.heroes[i]; def = D.HERO_BY_ID[h.id]; hd = st && st.heroes[h.id];
        if (!def) continue;
        /* with Auto Battle on heroes cast by themselves: no manual gem is rendered at all */
        html += '<button class="chip glass-s hchip' + (manual ? ' manual' : '') + '" data-act="hero" data-id="' + h.id + '" style="--c:' + W.rarColor(def.rar) + '" title="' + esc(L(def.name) + ' · ' + L(def.title)) + '">' +
          '<span class="hc-av">' + Dom.img('hero/' + h.id, '', L(def.name), true) +
          (manual ? '<span class="hc-skill manual" data-act="cast" data-i="' + i + '" title="' + esc(t('manual_hint')) + '">' + svg('wand') + '</span>' : '') + '</span>' +
          '<span class="hc-body"><span class="hc-top"><span class="hc-name ellip">' + esc(L(def.name)) + '</span>' + (hd ? '<small class="hc-lv-tag">' + esc(t('lv')) + ' ' + hd.lv + '</small>' : '') + '</span>' +
          Dom.bar(1, 'bar-hp hc-hp') + '</span></button>';
      }
      el.team.innerHTML = html || '<span class="muted tiny">' + t('no_heroes') + '</span>';
      chip = Dom.qa('.hchip', el.team);
      for (i = 0; i < chip.length; i++) chips.push({ root: chip[i], bar: Dom.q('.bar > i', chip[i]), gem: Dom.q('.hc-skill', chip[i]) });
    }
    for (i = 0; i < chips.length && i < s.heroes.length; i++) {
      h = s.heroes[i]; chip = chips[i];
      chip.bar.style.width = (U.clamp(h.hpMax ? h.hp / h.hpMax : 0, 0, 1) * 100).toFixed(1) + '%';
      chip.bar.parentNode.classList.toggle('low', h.hp / h.hpMax < 0.3);
      chip.root.classList.toggle('down', !!h.dead);
      if (chip.gem) {
        chip.gem.className = 'hc-skill manual ' + (h.dead || h.skCd > 0 ? 'cool' : 'ready');
        chip.gem.title = h.dead ? t('hero_down', { name: L(D.HERO_BY_ID[h.id].name) }) : h.skCd > 0 ? h.skCd.toFixed(1) + ' s' : t('manual_hint');
      }
    }
  }

  function updCtrl(st, s) {
    var auto = !!s.auto, key = [auto, G.speed, st.settings.damageNumbers, s.paused, s.result].join('|');
    if (c.ctrl === key) return;
    c.ctrl = key;
    el.auto.className = 'cbtn cbtn-auto' + (auto ? ' on' : '');
    el.auto.innerHTML = svg('wand') + '<span>' + t('auto_battle') + '</span>';
    el.auto.title = t('auto_battle') + ': ' + t(auto ? 'on' : 'off');
    el.auto.setAttribute('aria-pressed', auto);
    el.speed.textContent = '×' + G.speed;
    el.speed.title = t('speed');
    el.nums.className = 'cbtn' + (st.settings.damageNumbers ? ' on' : '');
    el.nums.innerHTML = svg('hash');
    el.nums.title = t('damage_numbers');
    el.pause.innerHTML = svg(s.paused ? 'play' : 'pause');
    el.pause.title = t(s.paused ? 'resume' : 'pause');
    if (s.paused) {
      el.pausebox.hidden = false;
      el.pausebox.innerHTML = '<div class="glass"><h3>' + t('battle_paused') + '</h3><button class="btn btn-gold" data-act="resume">' + svg('play') + t('resume') + '</button>' +
        '<button class="btn btn-ghost" data-act="settings">' + svg('gear') + t('settings') + '</button>' +
        '<button class="btn btn-ghost" data-act="menu">' + svg('menu') + t('menu') + '</button>' +
        '<button class="btn btn-danger" data-act="title">' + svg('logout') + t('back_to_title') + '</button></div>';
    } else el.pausebox.hidden = true;
  }

  function updBoss(s) {
    var b = Sim.boss(s), key, phases, ph, html, i;
    if (!b) { if (!el.boss.hidden) { el.boss.hidden = true; c.boss = null; } return; }
    phases = b.defn.phases ? b.defn.phases.length : 0;
    ph = (b.phase || 0) + 1;
    key = b.defn.id + '|' + ph + '|' + Math.round(b.hp / b.hpMax * 100);
    if (c.boss === key) return;
    c.boss = key;
    el.boss.hidden = false;
    html = '<div class="bb-top"><span class="bb-name">' + (b.rank ? '+' + b.rank + ' ' : '') + esc(L(b.defn.name)) + (phases ? ' · ' + t('boss_phase', { n: ph }) : '') + '</span><span class="bb-hp">' + fmt(Math.max(0, Math.ceil(b.hp))) + ' / ' + fmt(b.hpMax) + '</span></div>' + Dom.bar(b.hp / b.hpMax, 'bar-red');
    if (phases) { html += '<div class="bb-phase">'; for (i = 0; i < phases; i++) html += '<i class="' + (i < ph ? 'on' : '') + '"></i>'; html += '</div>'; }
    el.boss.innerHTML = html;
  }

  /* ---------------- popovers ---------------- */
  function renderPop(s, st) {
    var main = s.mode === 'main', info = s.info, alive = Sim.aliveCount(s), html = '', fac = ST.fac(st), sum, i, mod;
    html += '<h4>' + esc(modeLabel(s)) + '</h4><div class="kv">';
    html += '<div><span class="k">' + (main ? t('wave') : s.mode === 'tower' ? t('floor') : t('tier')) + '</span><span class="v">' + (main ? s.wave : s.mode === 'tower' ? s.floor : s.tier) + '</span></div>';
    if (s.mode === 'tower') { mod = info.mod; if (mod && !mod.none) html += '<div><span class="k">' + t('modifier') + '</span><span class="v">' + esc(L(mod.n)) + '</span></div>'; }
    if (s.mode !== 'main') html += '<div><span class="k">' + t('wave_eq', { n: s.wave }) + '</span><span class="v">' + L(info.bossDef ? info.bossDef.name : (info.list[info.list.length - 1].def ? info.list[info.list.length - 1].def.name : '')) + '</span></div>';
    html += '<div><span class="k">' + t('enemies') + '</span><span class="v">' + alive + ' / ' + (s.total || 0) + '</span></div>';
    if (s.result === 'running' && !s.pick) html += '<div><span class="k">' + (s.waveDone ? t('next_in') : t('fortress_hp')) + '</span><span class="v">' + (s.waveDone ? Math.max(0, Math.ceil(s.clearT)) + ' s' : fmt(Math.max(0, Math.round(s.wall.hp))) + ' / ' + fmt(Math.round(s.wall.max))) + '</span></div>';
    if (main) {
      var need = BAL.RUN.levelExp(s.rl);
      html += '</div><div class="mt-s"><div class="row between small"><span class="violet-t b">' + t('run_level') + ' ' + s.rl + '</span><span class="muted">' + fmt(s.rx) + ' / ' + fmt(need) + ' EXP</span></div>' + Dom.bar(s.rx / need, 'bar-exp') + '</div>';
    } else html += '</div>';
    if (fac.preview && info && info.list) {
      html += '<div class="lbl">' + t('preview') + '</div><div class="prev-list">';
      sum = Wave.summary(info.list);
      for (i = 0; i < sum.length; i++) {
        html += '<span class="prev-en' + (sum[i].boss ? ' boss' : sum[i].elite ? ' elite' : '') + '" title="' + esc(L(sum[i].def.name) + (sum[i].elite ? ' ★' : '')) + '">' +
          Dom.img('enemy/' + sum[i].def.id, '', L(sum[i].def.name)) + (sum[i].elite ? svg('star', 'icon-fill icon-s') + ' ' : '') + '<span class="prev-n">×' + sum[i].n + '</span></span>';
      }
      html += '</div>';
    }
    el.pop.innerHTML = html;
  }

  function renderAbList() {
    var s = G.sim, html = '', i, a;
    if (!s || !s.ab || !s.ab.length) html = '<div class="muted small">' + t('ab_none') + '</div>';
    for (i = 0; i < s.ab.length; i++) {
      a = D.AB_BY_ID[s.ab[i].id];
      if (!a) continue;
      html += '<div class="ab-row">' + abIcon(a, s.ab[i].lv, !!a.evo) + '<div style="min-width:0"><b>' + esc(L(a.n)) + (a.evo ? ' · ' + t('evolution') : '') + '</b><p>' + D.abDesc(a, s.ab[i].lv) + '</p></div></div>';
    }
    el.ab.innerHTML = '<div class="row between"><b>' + t('ab_list_title') + '</b><span class="muted tiny">' + t('run_level') + ' ' + s.rl + '</span></div>' + html;
  }

  function resourcesModal() {
    var st = G.state, keys = ['gold', 'heroExp', 'tickets', 'stones', 'crystals', 'tomes', 'cores', 'shardU', 'giftFlower', 'giftSweet', 'giftCharm'], html = '<div class="res-list">', i;
    for (i = 0; i < keys.length; i++) html += '<div class="row between">' + Dom.resHtml(keys[i], st.res[keys[i]]) + '</div>';
    Dom.modal({ title: t('resources'), body: html + '</div>', foot: '<button class="btn btn-gold" data-close>' + t('ok') + '</button>' });
  }

  /* ---------------- ability pick (Auto Battle off) ---------------- */
  H.hidePick = function () { var host = Dom.q('#pick'); if (host) host.innerHTML = ''; };
  H.showPick = function () {
    var s = G.sim, host = Dom.q('#pick'), choices, i, a, html, cur, names, k;
    if (!host) return;
    if (!s || !s.pick) { host.innerHTML = ''; return; }
    choices = s.pick.choices;
    html = '<div class="pick"><div class="pick-box"><h2>' + t('level_run_up', { n: s.pick.level }) + '</h2><p>' + t('choose_ability') + '<br>' + t('choose_hint') + '</p><div class="pick-cards">';
    for (i = 0; i < choices.length; i++) {
      a = D.AB_BY_ID[choices[i]];
      if (!a) continue;
      cur = Run.level(s.ab, a.id);
      html += '<button class="pick-card' + (a.evo ? ' evo' : '') + '" style="--c:' + D.AB_RARITY[a.rar - 1].color + ';--i:' + i + '" data-act="pick" data-i="' + i + '">' +
        '<span class="pick-ic">' + svg(a.icon) + '</span>' +
        '<div class="row gap-s"><span class="tag tag-r" style="--c:' + D.AB_RARITY[a.rar - 1].color + '">' + esc(L(D.AB_RARITY[a.rar - 1].name)) + '</span>' +
        (a.evo ? '<span class="tag tag-new">' + t('evolution') + '</span>' : cur ? '<span class="tag tag-ok">' + t('ab_owned_lv', { n: cur }) + ' → ' + t('ab_level_to', { n: cur + 1 }) + '</span>' : '<span class="tag tag-new">' + t('ab_new') + '</span>') + '</div>' +
        '<h4>' + esc(L(a.n)) + '</h4><div class="d">' + D.abDesc(a, cur + 1) + '</div>';
      if (a.evo) { names = []; for (k in a.requires) if (D.AB_BY_ID[k]) names.push(L(D.AB_BY_ID[k].n)); html += '<div class="tiny muted">' + t('ab_evo_hint', { names: names.join(' + ') }) + '</div>'; }
      html += '<div class="row between"><span class="tiny muted">' + (cur ? t('current_level') + ' ' + cur : '') + '</span><span class="btn btn-xs btn-gold">' + t('select') + '</span></div></button>';
    }
    host.innerHTML = html + '</div></div></div>';
    Dom.act(host, {
      pick: function (ds) {
        if (!G.sim || !G.sim.pick) { host.innerHTML = ''; return; }
        if (Sim.choose(G.sim, +ds.i)) c.ab = null;
        host.innerHTML = '';
      }
    });
  }

  /* ---------------- events from the simulation ---------------- */
  function heroName(id) { var d = D.HERO_BY_ID[id]; return d ? L(d.name) : id; }
  function bindBus() {
    var B = LX.Bus;
    function on(type, fn) { B.on('sim:' + type, fn); }
    on('waveStart', function (e) {
      var s = G.sim, mod;
      hideBanner(); c.boss = null; c.w = null;
      if (e.boss) { showBanner('<h3>' + t('boss_incoming') + '</h3><p>' + t('boss_title') + '</p>', 'danger', 2600); LX.Audio.sfx('boss'); }
      if (e.floor) { mod = D.TOWER.modifiers[(e.floor - 1) % D.TOWER.modifiers.length]; if (mod && !mod.none) showBanner('<h3>' + t('floor_n', { n: e.floor }) + '</h3><p>' + esc(L(mod.n)) + '</p>', 'violet', 2400); }
    });
    on('waveClear', function (e) {
      if (e.boss) { showBanner('<h3>' + t('boss_defeated') + '</h3>', 'violet', 2400); LX.Audio.sfx('victory'); Dom.toast(t('toast_boss_loot'), 'gold'); }
      else showBanner('<h3>' + t('wave_cleared', { n: e.wave }) + '</h3><p>' + svg('coin', 'icon-s') + ' +' + fmt(e.gold) + '  ·  EXP +' + fmt(e.exp) + '</p>', '', 1700);
    });
    on('defeat', function (e) {
      LX.Audio.sfx('defeat');
      showBanner('<h3>' + t('defeated') + '</h3><p>' + t('wave_n', { n: e.wave }) + '</p><div class="row"><button class="btn btn-gold" data-act="restart">' + t('restart_now') + '</button><span class="muted" id="hud-restart-t"></span></div>', 'danger', 0, true);
    });
    on('win', function () { LX.Audio.sfx('victory'); showBanner('<h3>' + t('victory') + '</h3>', 'violet', 2200); });
    on('levelUp', function () { if (G.sim && !G.sim.auto) { LX.Audio.sfx('levelup'); H.showPick(); } });
    on('pick', function (e) {
      var s = G.sim, a = D.AB_BY_ID[e.id], now = U.now();
      H.hidePick(); c.ab = null;
      if (s && s.auto) { if (now - lastAbToast < 900) return; lastAbToast = now; }
      Dom.toast(t('ability_taken', { name: a ? L(a.n) : e.id, lv: e.level }), 'gold');
      LX.Audio.sfx('pick');
    });
    on('evolve', function (e) {
      var a = D.AB_BY_ID[e.id];
      showBanner('<h3>' + t('evolution') + '</h3><p>' + t('evolved', { name: a ? L(a.n) : e.id }) + '</p>', 'violet', 3000);
      LX.Audio.sfx('evolve');
    });
    on('heroDown', function (e) { Dom.toast(t('hero_down', { name: heroName(e.id) }), 'err'); LX.Audio.sfx('down'); });
    on('revive', function (e) { Dom.toast(t('hero_revived', { name: heroName(e.id) }), 'ok'); LX.Audio.sfx('heal'); });
    on('bossPhase', function () { LX.Audio.sfx('boss'); });
    on('bossSpawn', function () { LX.Audio.sfx('boss'); });
  }
})(typeof window !== 'undefined' ? window : globalThis);
