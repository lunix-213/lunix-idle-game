/* Achievements: 7 categories, live progress, rewards (tickets, boss cores, profile customization),
   claiming one by one or all at once, and the achievement point total. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, G = LX.Game, A = LX.Audio;
  var Dom = LX.Dom, W = LX.Widgets, I = LX.Icons, App = LX.App;
  var t = LX.t, L = Dom.L, svg = I.svg, esc = U.esc, fmt = U.fmt;
  LX.Screens = LX.Screens || {};
  var cat = 'combat', flash = null;

  function bar(a, p) { return '<div class="ach-prog">' + Dom.bar(p / a.g, '', fmt(p) + ' / ' + fmt(a.g)) + '</div>'; }
  function row(a) {
    var done = G.achDone(a), claimed = G.achClaimed(a), hid = !!a.hidden && !done, c = D.ACH_CATS.filter(function (x) { return x.id === a.cat; })[0], side;
    if (claimed) side = W.tag(t('claimed'), 'tag-ok');
    else if (done) side = '<button class="btn btn-gold btn-xs" data-act="claim" data-id="' + a.id + '">' + svg('gift') + esc(t('claim')) + '</button>';
    else side = W.tag('+' + a.pts + ' ' + t('points'));
    return '<div class="row-item ach-row' + (claimed ? ' done' : '') + (flash === a.id ? ' flash' : '') + '"><span class="row-ic"' + (done ? '' : ' style="opacity:0.45"') + '>' +
      svg(c ? c.icon : 'trophy') + '</span><div class="row-main"><b>' + esc(hid ? t('secret') : L(a.n)) + '</b><p>' + esc(hid ? t('hidden_ach') : L(a.d)) + '</p>' +
      (hid ? '' : bar(a, done ? a.g : G.achProgress(a))) + W.rewardHtml(a.r, true) + '</div><div class="claim-col">' + side + '</div></div>';
  }
  /* merged loot of several claims for the summary modal */
  function merged(list) {
    var loot = {}, k;
    list.forEach(function (r) { for (k in r.loot) loot[k] = typeof r.loot[k] === 'number' ? (loot[k] || 0) + r.loot[k] : r.loot[k]; });
    return loot;
  }
  function render(el) {
    var all = D.ACHIEVEMENTS, nDone = 0, nClaim = 0, pts = G.achPoints(), cur, list, h;
    all.forEach(function (a) { if (G.achDone(a)) { nDone++; if (!G.achClaimed(a)) nClaim++; } });
    cur = D.ACH_CATS.filter(function (x) { return x.id === cat; })[0] || D.ACH_CATS[0];
    list = all.filter(function (a) { return a.cat === cat; });
    h = '<div class="card mb"><div class="row-nw gap-s"><span class="row-ic">' + svg('trophy') + '</span><div class="grow"><b>' + esc(t('ach_n', { n: nDone, m: all.length })) + '</b>' +
      '<div class="mt-s">' + Dom.bar(nDone / all.length, 'bar-gold', '') + '</div></div><span class="bignum">' + fmt(pts) + '</span></div>' +
      '<p class="tiny muted mt-s">' + esc(t('ach_points')) + ' · ' + esc(t('total_points')) + ': ' + fmt(pts) + '</p></div>';
    h += '<div class="tab-row cat-tabs mb">' + D.ACH_CATS.map(function (c) {
      var n = all.filter(function (a) { return a.cat === c.id && G.achDone(a); }).length, m = all.filter(function (a) { return a.cat === c.id; }).length;
      return '<button class="tab ' + (c.id === cat ? 'on' : '') + '" data-act="cat" data-v="' + c.id + '">' + svg(c.icon) + esc(L(c.name)) + '<small>' + n + '/' + m + '</small></button>';
    }).join('') + '</div>';
    h += '<div class="row mb"><span class="small muted grow">' + esc(L(cur.name)) + '</span><button class="btn ' + (nClaim ? 'btn-gold' : 'btn-ghost') + ' btn-sm" data-act="claimAll"' + (nClaim ? '' : ' disabled') + '>' +
      svg('gift') + esc(t('claim_all')) + '</button></div>';
    h += '<div class="list">' + list.map(row).join('') + '</div>';
    if (cat === 'hidden') h += W.note(t('hidden_ach'), 'gold');
    el.innerHTML = h;
    flash = null;
  }
  function claimAll() {
    var loot = {}, n = 0, pts = 0;
    D.ACHIEVEMENTS.forEach(function (a) {
      var r;
      if (!G.achDone(a) || G.achClaimed(a)) return;
      r = G.claimAch(a.id);
      if (r.ok) { n++; pts += r.pts; loot = merged([loot, r]); }
    });
    if (!n) { Dom.toast(t('nothing_claimable'), 'info'); return; }
    A.sfx('claim');
    Dom.toast(t('ach_claimed_toast'), 'gold');
    Dom.modal({ title: t('reward'), body: '<p class="b"><span class="gold">+' + pts + '</span> ' + esc(t('points')) + '</p>' + Dom.loot(loot), foot: '<button class="btn btn-gold" data-close>' + esc(t('ok')) + '</button>' });
    App.refresh();
  }
  LX.Screens.achievements = {
    title: 'achievements', icon: 'trophy', res: ['tickets'],
    sig: function () {
      var out = [];
      D.ACHIEVEMENTS.forEach(function (a) { var d = G.achDone(a); out.push((d ? 1 : 0) + '' + (G.achClaimed(a) ? 1 : 0) + (d ? '' : Math.floor(G.achProgress(a) / a.g * 10))); });
      return out.join(' ') + '|' + cat + '|' + LX.I18N.lang;
    },
    render: render,
    act: {
      cat: function (ds) { cat = ds.v; A.sfx('click'); App.refresh(); },
      claim: function (ds) {
        var r = G.claimAch(ds.id);
        if (!r.ok) { Dom.result(r); return; }
        flash = ds.id;
        A.sfx('claim');
        Dom.toast(t('ach_claimed_toast'), 'gold');
        App.refresh();
      },
      claimAll: claimAll
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
