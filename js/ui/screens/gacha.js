/* Recruitment (gacha): two banners, drop rates with pity, pull history and the summon
   animation (magic circle + card flip reveal) played in the #stage overlay. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, BAL = LX.D.BAL, G = LX.Game, ST = LX.Stats, A = LX.Audio;
  var Dom = LX.Dom, W = LX.Widgets, I = LX.Icons, App = LX.App;
  var t = LX.t, L = Dom.L, svg = I.svg, esc = U.esc, fmt = U.fmt;
  LX.Screens = LX.Screens || {};
  var timers = [], lastN = 10, run = null, bound = false;

  function clearTimers() { timers.forEach(function (id) { root.clearTimeout(id); }); timers = []; }
  function stageEl() { return Dom.q('#summon-stage'); }
  function pct(v) { return (Math.round(v * 100) / 100) + '%'; }
  var PULL_KEY = { 1: 'pull1', 10: 'pull10', 100: 'pull100' };
  function tagR(txt, c) { return '<span class="tag tag-r" style="--c:' + c + '">' + esc(txt) + '</span>'; }

  /* ---------------- page ---------------- */
  function art(st, cur, b) {
    var h = '<div class="gacha-art">';
    if (cur === 'featured') {
      var fid = G.featuredToday(), fd = D.HERO_BY_ID[fid];
      h += Dom.img('hero/' + fid, '', L(fd.name), true) + '<div class="gacha-txt"><h3>' + esc(L(fd.name)) + '</h3><p>' + esc(L(fd.title)) + '</p>' +
        '<div class="row-nw gap-s mt-s">' + tagR(W.rarName(fd.rar), W.rarColor(fd.rar)) + W.elem(fd.elem) + W.tag(t('featured_today')) + '</div>' +
        '<p class="tiny muted mt-s">' + esc(t('featured_note')) + '</p></div>';
    } else h += Dom.img('bg/keyart', '', L(b.n), true) + '<div class="gacha-txt"><h3>' + esc(L(b.n)) + '</h3><p>' + esc(L(b.d)) + '</p></div>';
    return h + '</div>';
  }
  function render(el) {
    var st = G.state, g = st.gacha, cur = g.banner === 'featured' ? 'featured' : 'standard', rates = G.rates(), luck = Math.round((ST.tech(st).luck || 0) * 100) / 100, html;
    html = '<div class="banner-row">' + D.GACHA.banners.map(function (b) {
      return '<button class="card banner-card' + (b.id === cur ? ' on' : '') + '" data-act="banner" data-b="' + b.id + '">' +
        '<div class="row-nw gap-s"><span class="row-ic">' + svg(b.id === 'featured' ? 'star' : 'orb') + '</span><div class="grow"><b>' + esc(L(b.n)) + '</b>' +
        '<p class="small muted">' + esc(L(b.d)) + '</p></div>' + (b.id === cur ? W.tag(t('selected'), 'tag-ok') : '') + '</div></button>';
    }).join('') + '</div>';
    html += '<div class="gacha-main"><div>' + art(st, cur, D.GACHA.banners.filter(function (b) { return b.id === cur; })[0]) + '</div><div class="card">';
    html += '<div class="lbl">' + esc(t('rates')) + '</div><div class="kv">' + rates.map(function (r, i) {
      return '<div><span class="k" style="color:' + D.RARITY[i].color + '">' + esc(D.rarName(i)) + '</span><span class="v">' + pct(r) + '</span></div>';
    }).join('') + '</div>';
    if (luck) html += '<p class="tiny gold">' + esc(t('luck_bonus', { n: luck })) + '</p>';
    html += '<div class="pity-line"><span>' + esc(t('pity_epic', { n: D.GACHA.pityEpic })) + '</span><b>' + esc(t('pity_now', { n: g.pityE })) + '</b></div>' +
      '<div class="pity-line"><span>' + esc(t('pity_legend', { n: D.GACHA.pityLegend })) + '</span><b>' + esc(t('pity_now_l', { n: g.pityL })) + '</b></div>';
    html += '<div class="pulls mt">' + [1, 10, 100].map(function (n) {
      var dis = st.res.tickets < n;
      return '<button class="btn ' + (dis ? 'btn-ghost' : 'btn-gold') + '" data-act="pull" data-n="' + n + '"' + (dis ? ' disabled' : '') + '><b>' + esc(t(PULL_KEY[n])) + '</b><small>' +
        svg('ticket') + n + ' ' + esc(Dom.resName('tickets')) + '</small></button>';
    }).join('') + '</div>';
    html += '<div class="kv mt"><div><span class="k">' + esc(t('tickets_left')) + '</span><span class="v">' + fmt(st.res.tickets) + '</span></div>' +
      '<div><span class="k">' + esc(t('total_pulls')) + '</span><span class="v">' + fmt(g.total) + '</span></div></div>';
    html += '<div class="row-nw gap-s mt"><button class="btn btn-ghost btn-sm" data-act="rates">' + svg('info') + esc(t('rate_table')) + '</button>' +
      '<button class="btn btn-ghost btn-sm" data-act="history">' + svg('scroll') + esc(t('show_history')) + '</button></div></div></div>';
    el.innerHTML = html;
  }

  /* ---------------- rate table and history ---------------- */
  function rateModal() {
    var st = G.state, luck = Math.round((ST.tech(st).luck || 0) * 100) / 100, h = '<p class="small muted">' + esc(t('rate_detail')) + '</p>' +
      '<div class="tbl-wrap"><table class="rate-tbl"><thead><tr><th>' + esc(t('rarity')) + '</th><th>' + esc(t('rates')) + '</th><th>' + esc(t('rate_heroes', { n: '' }).trim()) + '</th><th>' + esc(t('per_hero_rate', { n: '' }).trim()) + '</th></tr></thead><tbody>';
    G.rates().forEach(function (r, i) {
      var n = D.HEROES.filter(function (hh) { return hh.rar === i; }).length;
      h += '<tr><td><span class="rarity" style="--c:' + D.RARITY[i].color + '">' + esc(D.rarName(i)) + '</span></td><td>' + pct(r) + '</td><td>' + esc(t('rate_heroes', { n: n })) + '</td><td>' +
        esc(t('per_hero_rate', { n: Math.round(r / n * 1000) / 1000 })) + '</td></tr>';
    });
    h += '</tbody></table></div>';
    if (st.gacha.banner === 'featured') {
      var fd = D.HERO_BY_ID[G.featuredToday()];
      h += '<p class="small mt-s">' + esc(t('featured_today')) + ': <span class="rarity" style="--c:' + W.rarColor(fd.rar) + '">' + esc(L(fd.name)) + '</span> · ' + pct(G.rates()[fd.rar] * 0.5) + '</p>' +
        '<p class="tiny muted">' + esc(t('featured_note')) + '</p>';
    }
    if (luck) h += '<p class="small gold">' + esc(t('luck_bonus', { n: luck })) + '</p>';
    h += '<p class="small mt-s">' + esc(t('pity_epic', { n: D.GACHA.pityEpic })) + ' · ' + esc(t('pity_legend', { n: D.GACHA.pityLegend })) + '</p>';
    Dom.modal({ title: t('rate_table'), body: h, wide: true, foot: '<button class="btn btn-gold" data-close>' + t('ok') + '</button>' });
  }
  function stamp(ms) {
    var d = new Date(ms), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function histModal() {
    var list = G.state.gacha.history, h;
    if (!list.length) h = W.note(t('no_history'));
    else {
      h = '<div class="tbl-wrap"><table class="rate-tbl"><thead><tr><th>' + esc(t('hist_time')) + '</th><th>' + esc(t('hist_hero')) + '</th><th>' + esc(t('hist_rarity')) + '</th></tr></thead><tbody>';
      list.slice(0, 60).forEach(function (e) {
        h += '<tr><td>' + stamp(e.t) + '</td><td><span class="rarity" style="--c:' + D.RARITY[e.rar].color + '">' + esc(L(D.HERO_BY_ID[e.id].name)) + '</span></td><td>' + esc(D.rarName(e.rar)) + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    Dom.modal({ title: t('history'), body: h, wide: true, foot: '<button class="btn btn-gold" data-close>' + t('ok') + '</button>' });
  }

  /* ---------------- summon animation ---------------- */
  function card(e, i, many) {
    return function () {
      var host, def;
      if (!run || run.shown[i] || !stageEl()) return;
      host = Dom.q('.gcard[data-i="' + i + '"]');
      if (!host) return;
      run.shown[i] = 1;
      def = D.HERO_BY_ID[e.id];
      host.style.setProperty('--c', W.rarColor(e.rar));
      host.style.setProperty('--d', '0s');
      if (e.rar >= 4) host.classList.add('hi');
      host.innerHTML = '<div class="gc-in"><div class="gc-back">' + svg('star', 'icon-fill') + '</div><div class="gc-front">' + Dom.img('hero/' + e.id, '', L(def.name), true) +
        '<div class="gc-name"><b>' + esc(L(def.name)) + '</b><small>' + esc(D.rarName(e.rar)) + '</small></div>' +
        (e.isNew ? '' : '<div class="gc-dupe">' + (many ? '+' + e.shards + ' ' + svg('shard') : esc(t('dupe_conv', { n: e.shards, g: fmt(e.gold) }))) + '</div>') +
        '<span class="gc-rar">' + esc(D.rarName(e.rar)) + '</span>' + (e.isNew ? '<span class="gc-new">' + esc(t('new_badge')) + '</span>' : '') + '</div></div>';
      A.sfx('reveal', e.rar);
    };
  }
  function finish() {
    var list, i, nn = 0, sh = 0, gd = 0, sum, foot, html, can;
    if (!run || !stageEl()) return;
    clearTimers();
    list = run.list;
    for (i = 0; i < list.length; i++) card(list[i], i, run.many)();
    list.forEach(function (e) { if (e.isNew) nn++; else { sh += e.shards; gd += e.gold; } });
    sum = Dom.q('#st-sum'); foot = Dom.q('#st-foot');
    if (!sum || !foot) return;
    html = '<div class="st-result"><h3>' + esc(t('results')) + '</h3><div class="st-sum">';
    if (nn) html += '<span>' + esc(t('result_new_n', { n: nn })) + '</span>';
    if (list.length - nn) html += '<span>' + esc(t('result_dupe_n', { n: list.length - nn })) + '</span>';
    if (sh) html += '<span>' + svg('shard') + ' +' + sh + '</span>';
    if (gd) html += '<span>' + svg('coin') + ' +' + fmt(gd) + '</span>';
    html += '</div></div>';
    sum.innerHTML = html;
    can = G.state.res.tickets >= lastN;
    foot.innerHTML = '<button class="btn ' + (can ? 'btn-gold' : 'btn-ghost') + '" data-act="again"' + (can ? '' : ' disabled') + '>' + svg('ticket') + esc(t('summon_again')) + ' ×' + lastN + '</button>' +
      '<button class="btn btn-ghost" data-act="close">' + svg('check') + esc(t('ok')) + '</button>';
  }
  function skip() {
    var s = stageEl();
    if (!s) return;
    s.classList.add('skip');
    finish();
  }
  function closeStage() {
    clearTimers(); run = null;
    Dom.q('#stage').innerHTML = '';
    if (App.cur === 'gacha') App.refresh();
  }
  function play(list) {
    var stage = Dom.q('#stage'), many = list.length > 10, i, html, step, start;
    if (!stage) return;
    clearTimers();
    run = { list: list, many: many, shown: {} };
    html = '<div class="stage" id="summon-stage"><div class="mc"></div><div class="mc mc2"></div><div class="st-title">' + esc(t('summoning')) + '</div><div class="st-cards' + (many ? ' many' : '') + '">';
    for (i = 0; i < list.length; i++) html += '<div class="gcard" data-i="' + i + '"></div>';
    html += '</div><div id="st-sum"></div><div class="st-foot" id="st-foot"><button class="btn btn-ghost" data-act="skip">' + svg('fast') + esc(t('skip')) + '</button></div></div>';
    stage.innerHTML = html;
    if (!bound) { bound = true; Dom.act(stage, { skip: skip, again: function () { summon(lastN); }, close: closeStage }); }
    A.sfx('gacha');
    step = many ? 60 : 240; start = many ? 300 : 800;
    for (i = 0; i < list.length; i++) timers.push(root.setTimeout(card(list[i], i, many), start + i * step));
    timers.push(root.setTimeout(finish, start + list.length * step + 650));
  }
  function summon(n) {
    var r = G.pull(n);
    if (!r.ok) { Dom.result(r); App.refresh(); return; }
    lastN = n;
    App.refresh(); /* tickets and pity update under the animation */
    play(r.results);
  }
  LX.Screens.gacha = {
    title: 'gacha_title', icon: 'ticket', res: ['tickets'],
    sig: function () {
      var st = G.state, g = st.gacha;
      return [g.banner, g.pityE, g.pityL, g.total, g.history.length, Object.keys(st.heroes).length, st.res.tickets >= 1 ? 1 : 0, st.res.tickets >= 10 ? 1 : 0,
        st.res.tickets >= 100 ? 1 : 0, st.res.tickets >= lastN ? 1 : 0, G.featuredToday(), LX.I18N.lang].join('|');
    },
    render: render,
    act: {
      banner: function (ds) { G.state.gacha.banner = ds.b; G.dirty = true; A.sfx('click'); App.refresh(); },
      pull: function (ds) { summon(+ds.n); },
      rates: rateModal,
      history: histModal
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
