/* Fortress: the 13 facilities (live effect values, upgrade cost, castle requirements) and the
   research technologies of the laboratory. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, BAL = LX.D.BAL, UNL = BAL.PLAYER.unlock, G = LX.Game, ST = LX.Stats, A = LX.Audio;
  var Dom = LX.Dom, W = LX.Widgets, I = LX.Icons, App = LX.App;
  var t = LX.t, L = Dom.L, svg = I.svg, esc = U.esc, fmt = U.fmt;
  LX.Screens = LX.Screens || {};
  var tab = 'fac', upgId = null, upgAt = 0;

  function srow(label, val) { return '<div class="stat"><span>' + esc(label) + '</span><b>' + val + '</b></div>'; }
  function tabs() {
    return '<div class="tab-row">' + [['fac', 'facility', 'castle'], ['tech', 'research', 'flask']].map(function (x) {
      return '<button class="tab ' + (tab === x[0] ? 'on' : '') + '" data-act="tab" data-v="' + x[0] + '">' + svg(x[2]) + esc(t(x[1])) + '</button>';
    }).join('') + '</div>';
  }
  /* fortress wide summary */
  function summary() {
    var st = G.state, castle = st.fortress.castle, fac = ST.fac(st), built = 0;
    D.FACILITIES.forEach(function (fc) { if (st.fortress[fc.id] > 0) built++; });
    return '<div class="card mb fort-summary"><div class="stat-grid">' +
      srow(L(D.FAC_BY_ID.castle.name), esc(t('lv')) + ' ' + castle + ' · ' + esc(t('castle_cap', { n: castle * 3 }))) +
      srow(t('facility'), built + ' / ' + D.FACILITIES.length) +
      srow(t('team'), st.team.length + ' / ' + fac.slots) +
      srow(t('offline_cap'), esc(t('offline_hours', { n: G.offlineCapHours() })) + ' · ' + esc(t('offline_eff')) + ' ' + Math.round(G.offlineEff() * 100) + '%') +
      srow(L(D.FAC_BY_ID.lab.name), fac.labRate > 0 ? esc(t('research_rate', { n: fac.labRate })) : esc(t('not_built'))) +
      '</div>' + W.note(t('fortress_visual'), 'gold') + '</div>';
  }
  function facCard(fc, plv) {
    var st = G.state, info = G.facInfo(fc.id), lv = info.lv, locked = st.fortress.castle < fc.req || plv < fc.plv, cls, h;
    cls = info.maxed ? 'max' : info.ok ? 'can' : locked ? 'locked' : '';
    if (upgId === fc.id && U.now() - upgAt < 1000) cls += ' upg';
    h = '<div class="fac ' + cls + '"><div class="fac-head"><span class="fac-ic">' + svg(fc.icon) + '</span><div class="fac-title"><b>' + esc(L(fc.name)) + '</b>' +
      '<span>' + esc(t('facility_lv', { n: lv })) + (fc.id === 'castle' ? '' : ' / ' + info.cap) + '</span></div></div>' +
      '<div class="fac-desc">' + esc(L(fc.desc)) + '</div>';
    if (lv > 0) h += '<div class="eff"><span class="lbl">' + esc(t('effect_now')) + '</span><span>' + esc(fc.text(info.eff, LX.I18N.lang)) + '</span></div>';
    if (!info.maxed) h += '<div class="eff next"><span class="lbl">' + esc(t('effect_next')) + '</span><span>' + esc(fc.text(info.next, LX.I18N.lang)) + '</span></div>';
    h += '<div class="fac-foot">';
    if (info.maxed) h += '<span></span><span class="tag tag-ok">' + esc(t('max_level')) + '</span>';
    else h += '<button class="btn ' + (info.ok ? 'btn-gold' : 'btn-ghost') + ' btn-sm" data-act="up" data-id="' + fc.id + '"' + (info.ok ? '' : ' disabled') + '>' +
      svg(lv ? 'arrow' : 'plus') + esc(t(lv ? 'upgrade' : 'build')) + '</button>' + Dom.costHtml('gold', info.cost);
    h += '</div>';
    if (st.fortress.castle < fc.req) h += '<p class="tiny muted">' + esc(t('requires_castle', { n: fc.req })) + '</p>';
    if (plv < fc.plv) h += '<p class="tiny muted">' + esc(t('requires_player', { n: fc.plv })) + '</p>';
    return h + '</div>';
  }
  function techTab() {
    var st = G.state, lab = ST.fac(st).labRate, unlocked = G.unlocked('research'), h;
    h = '<div class="card mb"><div class="row-nw gap-s"><span class="row-ic">' + svg('flask') + '</span><div class="grow"><b>' + esc(t('research')) + '</b>' +
      '<p class="small muted">' + (!unlocked ? esc(t('research_locked_note', { n: UNL.research })) : lab > 0 ? esc(t('research_rate', { n: lab })) : esc(t('lab_required'))) + '</p></div>' +
      '<span class="bignum">' + fmt(Math.floor(st.fortress.research)) + '</span></div><p class="tiny muted">' + esc(t('research_pts')) + '</p></div>';
    h += '<div class="list">';
    D.TECHS.forEach(function (tc) {
      var info = G.techInfo(tc.id), i2, pips = '';
      for (i2 = 0; i2 < D.TECH_MAX; i2++) pips += '<i class="' + (i2 < info.lv ? 'on' : '') + '"></i>';
      h += '<div class="row-item tech-row"><span class="row-ic">' + svg(tc.icon) + '</span><div class="row-main"><b>' + esc(L(tc.n)) + ' <span class="gold">' + esc(t('tech_lv', { n: info.lv })) + '</span></b>' +
        '<p>' + esc(L(tc.d)) + '</p><div class="tech-bar">' + pips + '</div></div><div class="row-side">' +
        (info.maxed ? '<span class="tag tag-ok">' + esc(t('tech_max')) + '</span>' : '<span class="res ' + (info.ok ? 'ok-t' : 'bad-t') + '">' + svg('flask') + fmt(info.cost) + '</span>' +
          '<button class="btn btn-xs ' + (info.ok ? 'btn-gold' : 'btn-ghost') + '" data-act="tech" data-id="' + tc.id + '"' + (info.ok ? '' : ' disabled') + '>' + svg('arrow') + esc(t('research')) + '</button>') +
        '</div></div>';
    });
    return h + '</div>';
  }
  LX.Screens.fortress = {
    title: 'fortress', icon: 'castle', res: ['gold'],
    sig: function () {
      var out = [];
      D.FACILITIES.forEach(function (fc) { var i = G.facInfo(fc.id); out.push(i.lv + (i.ok ? '+' : '-')); });
      D.TECHS.forEach(function (tc) { var i = G.techInfo(tc.id); out.push(i.lv + (i.ok ? '+' : '-')); });
      return out.join(',') + '|' + tab + '|' + LX.I18N.lang;
    },
    render: function (el) {
      var plv = ST.playerLevel(G.state.player.exp).level, h = tabs();
      if (tab === 'tech') h += techTab();
      else h += summary() + '<div class="fac-grid">' + D.FACILITIES.map(function (fc) { return facCard(fc, plv); }).join('') + '</div>';
      el.innerHTML = h;
    },
    act: {
      tab: function (ds) { tab = ds.v; A.sfx('click'); App.refresh(); },
      up: function (ds) {
        var r = G.upgradeFacility(ds.id);
        if (!r.ok) { Dom.result(r); return; }
        upgId = ds.id; upgAt = U.now();
        A.sfx('upgrade');
        Dom.toast(t('facility_upgraded', { name: L(D.FAC_BY_ID[ds.id].name), n: r.lv }), 'gold', 1800);
        App.refresh();
      },
      tech: function (ds) {
        var r = G.research(ds.id);
        if (!r.ok) { Dom.result(r); return; }
        A.sfx('magic');
        Dom.toast(t('research_done', { name: L(D.TECHS.filter(function (x) { return x.id === ds.id; })[0].n), n: r.lv }), 'gold', 1800);
        App.refresh();
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
