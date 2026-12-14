/* Player profile: identity card, lifetime statistics, profile customization (avatar, border,
   background, title) and save data (manual save, export code, import, delete). */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, G = LX.Game, S = LX.Save, ST = LX.Stats, H = LX.HUD, A = LX.Audio;
  var Dom = LX.Dom, W = LX.Widgets, I = LX.Icons, App = LX.App;
  var t = LX.t, L = Dom.L, svg = I.svg, esc = U.esc, fmt = U.fmt;
  LX.Screens = LX.Screens || {};
  var tab = 'look', flash = null;
  var KINDS = [['avatar', 'avatar'], ['border', 'border'], ['bg', 'background'], ['title', 'title']];

  function tabs() {
    return '<div class="tab-row">' + [['look', 'tab_look', 'user'], ['data', 'tab_data', 'save']].map(function (x) {
      return '<button class="tab ' + (tab === x[0] ? 'on' : '') + '" data-act="tab" data-v="' + x[0] + '">' + svg(x[2]) + esc(t(x[1])) + '</button>';
    }).join('') + '</div>';
  }
  /* statistic rows: label key + value function (patched live by update) */
  function statDefs() {
    var st = G.state, s = st.stats, n = function (o) { return Object.keys(o).length; };
    return [
      ['player_level', function () { return String(ST.playerLevel(st.player.exp).level); }],
      ['ach_points', function () { return fmt(G.achPoints()); }],
      ['total_heroes', function () { return n(st.heroes) + ' / ' + D.HEROES.length; }],
      ['monsters_defeated', function () { return fmt(s.kills); }],
      ['playtime', function () { return U.fmtTime(s.playtime); }],
      ['highest_wave', function () { return fmt(st.run.highestWave); }],
      ['bosses_killed', function () { return fmt(s.bosses); }],
      ['pulls_done', function () { return fmt(s.pulls); }],
      ['best_run', function () { return fmt(s.bestRun); }],
      ['tower_highest', function () { return String(st.tower.highest); }],
      ['boss_tier', function () { return String((st.bossCh.tiers.cleared || 0) + 1); }],
      ['stat_gold', function () { return fmt(s.goldEarned); }],
      ['stat_tickets', function () { return fmt(s.ticketsSpent); }],
      ['stat_crits', function () { return fmt(s.crits); }],
      ['stat_waves', function () { return fmt(s.waves); }],
      ['stat_defeats', function () { return fmt(s.defeats); }],
      ['stat_evo', function () { return fmt(s.evolutions); }],
      ['stat_expl', function () { return fmt(s.explorations); }],
      ['stat_upg', function () { return fmt(s.facUpgrades); }],
      ['stat_enh', function () { return '+' + s.enhMax; }],
      ['stat_mythic', function () { return fmt(s.mythics); }],
      ['stat_offline', function () { return U.fmtTime(s.offlineBest); }]
    ];
  }
  function headCard() {
    var st = G.state, p = st.player, pl = ST.playerLevel(p.exp), bg = D.BG_BY_ID[p.bg] || D.BACKGROUNDS[0], title = D.TITLE_BY_ID[p.title] || D.TITLES[0];
    return '<div class="profile-head mb"><div class="pb" style="background:' + esc(bg.css) + '"></div>' + Dom.avatar(p, 'ph-av') +
      '<div class="grow ph-body"><div class="ph-name"><span class="ellip">' + esc(p.name) + '</span><button class="btn btn-ghost btn-xs" data-act="editName" title="' + esc(t('name')) + '" aria-label="' + esc(t('name')) + '">' + svg('edit') + '</button></div>' +
      '<div class="ph-title"><span class="ph-lv-pill">' + esc(t('player_lv', { n: pl.level })) + '</span><span class="ellip">' + esc(L(title.n)) + '</span></div>' +
      '<div class="ph-exp">' + Dom.bar(pl.exp / pl.need, 'bar-exp', fmt(pl.exp) + ' / ' + fmt(pl.need) + ' EXP') + '</div></div>' +
      '<div class="ph-pts" title="' + esc(t('ach_points')) + '"><span class="res">' + svg('trophy') + '<b data-stat="ach_points">' + fmt(G.achPoints()) + '</b></span><small>' + esc(t('ach_points')) + '</small></div></div>';
  }
  function statsHtml() {
    var defs = statDefs(), i, h = '<div class="card mb profile-stats"><div class="lbl">' + esc(t('statistics')) + '</div><div class="stat-grid mt-s">';
    for (i = 0; i < 11; i++) h += '<div class="stat"><span>' + esc(t(defs[i][0])) + '</span><b data-stat="' + defs[i][0] + '">' + defs[i][1]() + '</b></div>';
    h += '</div><div class="kv kv-2 mt">';
    for (i = 11; i < defs.length; i++) h += '<div><span class="k">' + esc(t(defs[i][0])) + '</span><span class="v" data-stat="' + defs[i][0] + '">' + defs[i][1]() + '</span></div>';
    return h + '</div></div>';
  }
  function cosTile(kind, item, cur, avatarId) {
    var unlocked = G.cosUnlocked(kind, item.id), a, inner, hint = '';
    if (!unlocked) {
      if (item.lv) hint = t('unlock_by_lv', { n: item.lv });
      else if (item.ach) { a = D.ACH_BY_ID[item.ach]; hint = t('unlock_by_ach', { name: a ? L(a.n) : item.ach }); }
      else hint = t('cos_locked');
    }
    if (kind === 'avatar') inner = '<span class="pfp">' + Dom.img('avatar/' + item.id, '', L(item.n), true) + '</span>';
    else if (kind === 'border') inner = '<span class="pfp b-' + item.css + '">' + Dom.img('avatar/' + avatarId, '', '', true) + '</span>';
    else if (kind === 'bg') inner = '<span class="sw" style="background:' + esc(item.css) + '"></span>';
    else inner = '<span class="sw cos-sw">' + svg('crown') + '</span>';
    return '<button class="cos-tile' + (cur === item.id ? ' sel' : '') + (unlocked ? '' : ' locked') + (flash === kind + item.id ? ' flash' : '') + '" data-act="cos" data-k="' + kind + '" data-id="' + item.id + '"' +
      (unlocked ? '' : ' disabled') + '>' + inner + '<b>' + esc(L(item.n)) + '</b><small>' + esc(hint) + '</small></button>';
  }
  function lookTab() {
    var p = G.state.player, h = '<div class="grid-2">';
    KINDS.forEach(function (g) {
      h += '<div class="card"><div class="lbl">' + esc(t(g[1])) + '</div><div class="cos-grid mt-s">' + G.cosList(g[0]).map(function (item) { return cosTile(g[0], item, p[g[0]], p.avatar); }).join('') + '</div></div>';
    });
    return h + '</div>';
  }
  function stamp(ms) {
    var d = new Date(ms), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function dataTab() {
    var st = G.state;
    return '<div class="card"><div class="kv mb"><div><span class="k">' + esc(t('save_created')) + '</span><span class="v">' + stamp(st.created) + '</span></div>' +
      '<div><span class="k">' + esc(t('save_size')) + '</span><span class="v">' + Math.round(JSON.stringify(st).length / 1024) + ' KB</span></div></div>' +
      '<div class="row gap-s"><button class="btn btn-gold" data-act="saveNow">' + svg('save') + esc(t('save_now')) + '</button>' +
      '<button class="btn btn-ghost" data-act="export">' + svg('download') + esc(t('export_save')) + '</button>' +
      '<button class="btn btn-ghost" data-act="import">' + svg('upload') + esc(t('import_save')) + '</button>' +
      '<button class="btn btn-danger" data-act="wipe">' + svg('trash') + esc(t('delete_data')) + '</button></div>' +
      '<p class="tiny muted mt-s">' + esc(t('storage_note')) + '</p></div>';
  }
  /* ---------------- name ---------------- */
  function nameModal() {
    var m = Dom.modal({ title: t('name'), body: '<input class="inpt w" maxlength="16" value="' + esc(G.state.player.name) + '" placeholder="' + esc(t('name_ph')) + '" aria-label="' + esc(t('name')) + '">',
      foot: '<button class="btn btn-ghost" data-close>' + esc(t('cancel')) + '</button><button class="btn btn-gold" data-act="saveName">' + svg('check') + esc(t('save')) + '</button>' }), inp;
    inp = m.body.querySelector('input');
    function save() {
      var r = G.setName(inp.value);
      if (!r.ok) { Dom.result(r); return; }
      m.close(); A.sfx('click');
      Dom.toast(t('name_saved'), 'ok');
      App.refresh();
    }
    m.act({ saveName: save });
    if (inp) { inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); save(); } }); inp.focus(); inp.select(); }
  }
  /* ---------------- save data ---------------- */
  function wipe() {
    G.sim = null; G.state = null;
    S.clear();
    H.reset(); H.hidePick(); H.show(false);
    Dom.closeModal();
    A.setScene('title');
    App.showTitle();
  }
  function doImport(m) {
    var ta = m.body.querySelector('textarea'), st = null;
    try { st = S.importCode(String(ta.value).trim()); } catch (e) { st = null; }
    if (!st) { Dom.toast(t('invalid_code'), 'err'); A.sfx('error'); return; }
    m.close();
    S.write(st);
    App.pre = U.clone(st.settings);
    App.enterGame(false);
    Dom.toast(t('import_ok'), 'gold', 3200);
  }
  function exportModal() {
    var code = S.exportCode(G.state), m = Dom.modal({ title: t('export_save'), wide: true,
      body: '<p class="small muted">' + esc(t('export_hint')) + '</p><textarea class="inpt code selectable" rows="7" readonly>' + esc(code) + '</textarea>',
      foot: '<button class="btn btn-ghost" data-close>' + esc(t('close')) + '</button><button class="btn btn-gold" data-act="copy">' + svg('copy') + esc(t('copy')) + '</button>' });
    m.act({ copy: function () { var okc = Dom.copy(code); A.sfx('click'); Dom.toast(t(okc ? 'copied' : 'copy_fail'), okc ? 'ok' : 'err'); } });
  }
  function importModal() {
    var m = Dom.modal({ title: t('import_save'), wide: true,
      body: '<p class="small muted">' + esc(t('import_hint')) + '</p><textarea class="inpt code selectable" rows="7" placeholder="' + esc(t('paste_ph')) + '"></textarea>',
      foot: '<button class="btn btn-ghost" data-close>' + esc(t('cancel')) + '</button><button class="btn btn-gold" data-act="doImport">' + svg('check') + esc(t('save')) + '</button>' });
    m.act({ doImport: function () { doImport(m); } });
  }

  LX.Screens.profile = {
    title: 'player_profile', icon: 'user', res: ['gold'],
    sig: function () {
      var st = G.state, p = st.player;
      return [p.name, p.avatar, p.border, p.bg, p.title, tab, ST.playerLevel(p.exp).level, Object.keys(st.heroes).length, Object.keys(st.ach).length, st.tower.highest, LX.I18N.lang].join('|');
    },
    render: function (el) {
      var h = headCard() + tabs();
      h += tab === 'data' ? dataTab() : statsHtml() + lookTab();
      el.innerHTML = h;
      flash = null;
    },
    update: function (el) {
      var st = G.state, pl = ST.playerLevel(st.player.exp), bar = Dom.q('.ph-exp .bar > i', el), lbl = Dom.q('.ph-exp .bar span', el), defs = statDefs(), i, e;
      if (bar) bar.style.width = U.clamp(pl.exp / pl.need, 0, 1) * 100 + '%';
      if (lbl) lbl.textContent = fmt(pl.exp) + ' / ' + fmt(pl.need) + ' EXP';
      for (i = 0; i < defs.length; i++) { e = Dom.q('[data-stat="' + defs[i][0] + '"]', el); if (e) e.textContent = defs[i][1](); }
    },
    act: {
      tab: function (ds) { tab = ds.v; A.sfx('click'); App.refresh(); },
      editName: nameModal,
      cos: function (ds) {
        var r = G.setCos(ds.k, ds.id);
        if (!r.ok) { Dom.result(r); return; }
        flash = ds.k + ds.id;
        A.sfx('claim');
        App.refresh();
      },
      saveNow: function () { S.flush(function () { return G.state; }); A.sfx('save'); Dom.toast(t('saved_toast'), 'ok'); },
      export: exportModal,
      import: importModal,
      wipe: function () { Dom.confirm(esc(t('confirm_reset')), t('delete_data'), wipe, true); }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
