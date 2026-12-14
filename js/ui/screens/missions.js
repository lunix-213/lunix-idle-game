/* Missions: daily and weekly goals with live progress, rewards and a claim-all button. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, G = LX.Game, A = LX.Audio;
  var Dom = LX.Dom, W = LX.Widgets, I = LX.Icons, App = LX.App;
  var t = LX.t, L = Dom.L, svg = I.svg, esc = U.esc, fmt = U.fmt;
  LX.Screens = LX.Screens || {};
  var tab = 'daily';

  /* seconds until the daily / weekly counters reset (local time) */
  function resetsIn(scope) {
    var d = new Date();
    if (scope === 'daily') { d.setHours(24, 0, 0, 0); return (d.getTime() - U.now()) / 1000; }
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);   // Monday of this week
    d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 7);
    return (d.getTime() - U.now()) / 1000;
  }
  function scopeOf(def) { return D.DAILY.indexOf(def) >= 0 ? 'daily' : 'weekly'; }
  function row(def) {
    var scope = scopeOf(def), info = G.mProgress(scope, def.id), side;
    if (info.claimed) side = W.tag(t('claimed'), 'tag-ok');
    else if (info.done) side = '<button class="btn btn-gold btn-xs" data-act="claim" data-s="' + scope + '" data-id="' + def.id + '">' + svg('gift') + esc(t('claim')) + '</button>';
    else side = '<small class="muted">' + esc(t('progress')) + '</small>';
    return '<div class="row-item mission-row' + (info.claimed ? ' done' : '') + '"><span class="row-ic"' + (info.done ? '' : ' style="opacity:0.55"') + '>' + svg(scope === 'daily' ? 'sun' : 'moon') + '</span>' +
      '<div class="row-main"><b>' + esc(L(def.n)) + '</b><p>' + esc(L(def.d)) + '</p><div class="ach-prog">' + Dom.bar(info.p / info.goal, info.done ? 'bar-gold' : '', fmt(info.p) + ' / ' + fmt(info.goal)) + '</div></div>' +
      '<div class="claim-col">' + W.rewardHtml(def.r, true) + side + '</div></div>';
  }
  function claimable(scope) {
    return (scope === 'daily' ? D.DAILY : D.WEEKLY).filter(function (def) { var i = G.mProgress(scope, def.id); return i.done && !i.claimed; }).length;
  }
  function claimAll() {
    var loot = {}, n = 0, k;
    [['daily', D.DAILY], ['weekly', D.WEEKLY]].forEach(function (p) {
      p[1].forEach(function (def) {
        var i = G.mProgress(p[0], def.id), r;
        if (!i.done || i.claimed) return;
        r = G.claimMission(p[0], def.id);
        if (r.ok) { n++; for (k in r.loot) loot[k] = typeof r.loot[k] === 'number' ? (loot[k] || 0) + r.loot[k] : r.loot[k]; }
      });
    });
    if (!n) { Dom.toast(t('nothing_claimable'), 'info'); return; }
    Dom.claimFx(loot, t('claimed_all'));
    App.refresh();
  }
  LX.Screens.missions = {
    title: 'missions', icon: 'scroll', res: ['gold', 'tickets'],
    sig: function () {
      var m = G.state.missions, out = [];
      D.DAILY.concat(D.WEEKLY).forEach(function (def) {
        var i = G.mProgress(scopeOf(def), def.id);
        out.push((i.done ? 1 : 0) + '' + (i.claimed ? 1 : 0) + (i.done ? '' : Math.floor(i.p / i.goal * 10)));
      });
      return out.join(' ') + '|' + tab + '|' + m.day + '|' + m.week + '|' + LX.I18N.lang;
    },
    render: function (el) {
      var list = tab === 'daily' ? D.DAILY : D.WEEKLY, n = claimable(tab), h;
      h = '<div class="tab-row">' + [['daily', 'daily', 'sun'], ['weekly', 'weekly', 'moon']].map(function (x) {
        var c = claimable(x[0]);
        return '<button class="tab ' + (tab === x[0] ? 'on' : '') + '" data-act="tab" data-v="' + x[0] + '">' + svg(x[2]) + esc(t(x[1])) + (c ? '<small>' + c + '</small>' : '') + '</button>';
      }).join('') + '</div>';
      h += '<div class="row mb"><span class="small muted" data-reset>' + esc(t('resets_in', { t: Dom.time(resetsIn(tab)) })) + '</span><span class="grow"></span>' +
        '<button class="btn ' + (n ? 'btn-gold' : 'btn-ghost') + ' btn-sm" data-act="claimAll"' + (n ? '' : ' disabled') + '>' + svg('gift') + esc(t('claim_all')) + '</button></div>';
      h += '<div class="list">' + list.map(row).join('') + '</div>';
      el.innerHTML = h;
    },
    update: function (el) {
      var e = Dom.q('[data-reset]', el);
      if (e) e.textContent = t('resets_in', { t: Dom.time(resetsIn(tab)) });
    },
    act: {
      tab: function (ds) { tab = ds.v; A.sfx('click'); App.refresh(); },
      claim: function (ds) {
        var r = G.claimMission(ds.s, ds.id);
        if (!r.ok) { Dom.result(r); return; }
        Dom.claimFx(r.loot);
        App.refresh();
      },
      claimAll: claimAll
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
