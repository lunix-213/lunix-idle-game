/* Equipment: the three slots of a hero, the inventory (filter + sort), item details with
   enhancement / lock / sell / equip / unequip, selling all junk and forging at the Blacksmith. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, BAL = LX.D.BAL, UNL = BAL.PLAYER.unlock, G = LX.Game, ST = LX.Stats, A = LX.Audio;
  var Dom = LX.Dom, W = LX.Widgets, I = LX.Icons, App = LX.App;
  var t = LX.t, L = Dom.L, svg = I.svg, esc = U.esc, fmt = U.fmt;
  LX.Screens = LX.Screens || {};
  var f = { slot: 'all', rar: 'all', sort: 'ilvl' }, hero = null, cur = { m: null, uid: null };

  function sel(name, val, items) {
    var i, h = '<select class="sel" data-sel="' + name + '" aria-label="' + name + '">';
    for (i = 0; i < items.length; i++) h += '<option value="' + esc(items[i][0]) + '"' + (String(items[i][0]) === String(val) ? ' selected' : '') + '>' + esc(items[i][1]) + '</option>';
    return h + '</select>';
  }
  /* where an item is worn: { hero, slot } or null when it is in the inventory */
  function wornAt(uid) {
    var ids = Object.keys(G.state.heroes), i, k, eq;
    for (i = 0; i < ids.length; i++) {
      eq = G.state.heroes[ids[i]].equip;
      for (k in eq) if (eq[k] && eq[k].uid === uid) return { hero: ids[i], slot: k };
    }
    return null;
  }
  function items() {
    var out = G.state.inv.filter(function (it) { return (f.slot === 'all' || it.slot === f.slot) && (f.rar === 'all' || String(it.rar) === f.rar); });
    if (f.sort === 'new') out.reverse();
    else out.sort(function (a, b) { return f.sort === 'rar' ? (b.rar - a.rar) || (b.ilvl - a.ilvl) : (b.ilvl - a.ilvl) || (b.rar - a.rar); });
    return out;
  }
  /* owned heroes: the active team first, then by power */
  function owned() {
    var st = G.state, pw = {}, ids = Object.keys(st.heroes);
    ids.forEach(function (id) { pw[id] = ST.heroPower(ST.heroStats(st, id)); });
    return ids.sort(function (a, b) { return (st.team.indexOf(b) !== -1) - (st.team.indexOf(a) !== -1) || pw[b] - pw[a]; });
  }
  function junkCount() {
    return G.state.inv.filter(function (it) { return it.rar <= 1 && !it.lock; }).length;
  }
  /* stat bonuses of a set as one short line */
  function bonusTxt(o) {
    var s = '', k;
    for (k in o) s += (s ? ' · ' : '') + W.statName(k) + ' ' + W.statVal(k, o[k]);
    return s;
  }
  function setBonus(hd) {
    var h = '', cnt;
    if (!hd) return '';
    cnt = ST.setPieces(hd);
    D.SETS.forEach(function (set) {
      var n = cnt[set.id] || 0;
      if (n < 2) return;
      h += '<p class="small" style="color:' + set.color + '"><b>' + esc(L(set.name)) + ' · ' + esc(t('pieces', { n: n })) + '</b>: ' + esc(bonusTxt(set.two)) +
        (n >= 3 ? ' · ' + esc(bonusTxt(set.three)) : '<span class="muted"> · ' + esc(t('pieces', { n: 3 })) + ': ' + esc(bonusTxt(set.three)) + '</span>') + '</p>';
    });
    return h ? '<div class="set-bonus"><span class="lbl">' + esc(t('set_bonus')) + '</span>' + h + '</div>' : '';
  }

  function render(el, p) {
    var st = G.state, list = items(), ids = owned(), i, h, hd, def, fi = G.forgeInfo(), worn = 0, can;
    if (p && p.hero && st.heroes[p.hero]) hero = p.hero;
    if (!hero || !st.heroes[hero]) hero = st.team[0] || ids[0] || null;
    hd = hero ? st.heroes[hero] : null; def = hero ? D.HERO_BY_ID[hero] : null;
    /* hero picker: horizontal scrollable rail so owning 54 heroes stays one compact row */
    h = '<div class="hero-pick-wrap"><div class="hero-pick">';
    ids.forEach(function (id) {
      var d = D.HERO_BY_ID[id], inT = st.team.indexOf(id) >= 0;
      h += '<button class="hero-mini pick-hero' + (id === hero ? ' on' : '') + (inT ? ' in-t' : '') + '" style="--c:' + W.rarColor(d.rar) + '" data-act="pickHero" data-id="' + id + '">' +
        Dom.img('hero/' + id, '', L(d.name)) + '<span>' + esc(L(d.name)) + '</span><small>' + esc(t('lv')) + ' ' + st.heroes[id].lv + '</small></button>';
    });
    h += '</div></div>';
    /* the three slots of the selected hero */
    h += '<div class="card mb"><div class="lbl">' + esc(t('equipped')) + (def ? ' · <span class="rarity" style="--c:' + W.rarColor(def.rar) + '">' + esc(L(def.name)) + '</span>' : '') + '</div><div class="slot-row mt-s">';
    D.SLOT_ORDER.forEach(function (s) {
      var it = hd && hd.equip[s];
      h += it ? W.itemCard(it, { worn: true }) : '<div class="item-card empty"><span class="ic">' + svg(D.SLOTS[s].icon) + '</span><b>' + esc(W.slotName(s)) + '</b><small>' + esc(t('empty')) + '</small></div>';
    });
    h += '</div>' + setBonus(hd) + '</div>';
    /* toolbar */
    h += '<div class="filters"><span class="small muted">' + esc(t('inv_used', { a: st.inv.length, b: G.INV_MAX })) + '</span>' +
      sel('slot', f.slot, [['all', t('slot_all')]].concat(D.SLOT_ORDER.map(function (s) { return [s, W.slotName(s)]; }))) +
      sel('rar', f.rar, [['all', t('rarity_all')]].concat(D.RARITY.map(function (r, i2) { return [i2, D.rarName(i2)]; }))) +
      sel('sort', f.sort, [['ilvl', t('sort') + ': ' + t('sort_ilvl')], ['rar', t('sort') + ': ' + t('sort_rarity')], ['new', t('sort') + ': ' + t('sort_new')]]) +
      '<button class="btn btn-ghost btn-xs" data-act="junk"' + (junkCount() ? '' : ' disabled') + '>' + svg('trash') + esc(t('sell_all_junk')) + '</button></div>';
    /* inventory */
    h += '<div class="inv-grid">';
    list.forEach(function (it) { h += W.itemCard(it); });
    for (i = list.length; i < 8; i++) h += '<div class="item-card empty"><b>' + esc(t('empty')) + '</b></div>';
    h += '</div>';
    if (!list.length) h += W.note(t(st.inv.length ? 'no_match' : 'no_items'), 'warn');
    /* items worn by the other heroes */
    h += '<div class="card mt"><div class="lbl">' + esc(t('equipped')) + '</div><div class="list mt-s">';
    ids.forEach(function (id) {
      var eq = st.heroes[id].equip, row = '';
      if (id === hero) return;
      D.SLOT_ORDER.forEach(function (s) { if (eq[s]) row += W.itemCard(eq[s], { worn: true }); });
      if (row) { worn++; h += '<div class="row-nw gap-s wear-row"><span class="wear-hero">' + W.heroMini(id, { lv: st.heroes[id].lv }) + '</span><div class="row gap-s">' + row + '</div></div>'; }
    });
    h += '</div>' + (worn ? '' : '<p class="tiny muted mt-s">' + esc(t('equip_none')) + '</p>') + '</div>';
    /* forge */
    can = fi.unlocked && st.res.gold >= fi.cost && st.inv.length < G.INV_MAX;
    h += '<div class="card mt"><div class="row gap-s"><span class="row-ic">' + svg('anvil') + '</span><div class="row-main"><b>' + esc(t('forge')) + '</b><p>' +
      (fi.unlocked ? esc(t('forge_desc', { n: fi.ilvl })) : esc(L(D.FAC_BY_ID.blacksmith.name)) + ' — ' + esc(t('not_built'))) + '</p>' +
      (st.inv.length >= G.INV_MAX ? '<p>' + W.tag(t('inv_full'), 'tag-bad') + '</p>' : '') + '</div>' +
      '<button class="btn ' + (can ? 'btn-gold' : 'btn-ghost') + ' btn-sm" data-act="forge"' + (can ? '' : ' disabled') + '>' + svg('anvil') + esc(t('forge')) + '</button>' + Dom.costHtml('gold', fi.cost) +
      (fi.unlocked ? '' : '<button class="btn btn-ghost btn-xs" data-act="goFort">' + svg('castle') + esc(t('fortress')) + '</button>') + '</div></div>';
    el.innerHTML = h;
  }

  /* ---------------- item detail modal ---------------- */
  var modalAct = {
    enh: function () {
      var r = G.enhance(cur.uid);
      if (!r.ok) { Dom.result(r); return; }
      A.sfx('upgrade');
      Dom.toast(t('item_enhanced', { n: r.enh }), 'gold', 1400);
      fill(); App.refresh();
    },
    lock: function () {
      var r = G.toggleLock(cur.uid);
      if (!r.ok) { Dom.result(r); return; }
      A.sfx('click');
      Dom.toast(t(r.lock ? 'item_lock_on' : 'item_lock_off'), 'ok', 1100);
      fill(); App.refresh();
    },
    sell: function () {
      var r = G.sellItem(cur.uid);
      if (!r.ok) { Dom.result(r); return; }
      A.sfx('coin');
      Dom.toast(t('sold_for', { g: r.gold }), 'gold', 1500);
      closeItem();
    },
    equip: function () {
      var r = G.equipItem(cur.uid, hero);
      if (!r.ok) { Dom.result(r); return; }
      A.sfx('equip');
      Dom.toast(t('item_equipped'), 'ok');
      closeItem();
    },
    unequip: function () {
      var w = wornAt(cur.uid), r = w ? G.unequip(w.hero, w.slot) : { ok: false, msg: 'err_item' };
      if (!r.ok) { Dom.result(r); return; }
      A.sfx('equip');
      closeItem();
    }
  };
  function fill() {
    var m = cur.m, it, st, w, hd, old, h, foot, c, locked, maxed, canEnh;
    if (!m) return;
    it = G.findItem(cur.uid);
    if (!it) { closeItem(); return; }
    st = G.state; w = wornAt(cur.uid); hd = hero ? st.heroes[hero] : null;
    old = hd && !w ? hd.equip[it.slot] : null;
    h = W.itemHtml(it);
    if (w) h += '<p class="small mt-s">' + svg('user') + ' ' + esc(t('worn_by', { name: L(D.HERO_BY_ID[w.hero].name) })) + '</p>';
    if (old && old.uid !== it.uid) h += '<p class="small muted">' + esc(t('replaces')) + ' <span class="rarity" style="--c:' + W.itemColor(old) + '">' + esc(D.equipName(old)) + '</span>' +
      (old.enh ? ' +' + old.enh : '') + ' · ' + esc(bonusTxt(ST.itemStats(old))) + '</p>';
    locked = !G.unlocked('enhance'); maxed = it.enh >= D.ENH_MAX; c = G.enhCost(it); canEnh = !locked && !maxed && st.res.gold >= c;
    h += '<p class="tiny muted mt-s">' + esc(t('enhance_note', { n: Math.round(D.ENH_BONUS * 100) })) + '</p>';
    if (locked) h += '<p class="tiny muted">' + esc(t('enhance_locked_note', { n: UNL.enhance })) + '</p>';
    m.set(h);
    foot = '<div class="row gap-s">';
    if (maxed) foot += W.tag(t('max_level'), 'tag-ok');
    else foot += '<button class="btn ' + (canEnh ? 'btn-gold' : 'btn-ghost') + ' btn-sm" data-act="enh"' + (canEnh ? '' : ' disabled') + '>' + svg('plus') + esc(t('enhance')) + '</button>' + Dom.costHtml('gold', c);
    if (!w) {
      foot += '<button class="btn btn-ghost btn-sm" data-act="lock">' + svg('lock') + esc(t(it.lock ? 'unlock_item' : 'lock_item')) + '</button>' +
        '<button class="btn btn-ghost btn-sm" data-act="sell"' + (it.lock ? ' disabled' : '') + '>' + svg('coin') + esc(t('sell')) + ' · ' + fmt(G.sellValue(it)) + '</button>' +
        '<button class="btn btn-blue btn-sm" data-act="equip"' + (hd ? '' : ' disabled') + '>' + svg('check') + esc(t('equip_to')) + (hd ? ' ' + esc(L(D.HERO_BY_ID[hero].name)) : '') + '</button>';
    } else foot += '<button class="btn btn-ghost btn-sm" data-act="unequip">' + svg('back') + esc(t('unequip')) + '</button>';
    m.box.querySelector('.m-foot').innerHTML = foot + '</div>';
  }
  function openItem(uid) {
    var m = Dom.modal({ title: t('detail'), foot: '<div class="row gap-s"></div>' });
    cur.m = m; cur.uid = uid;
    m.act(modalAct);
    fill();
  }
  function closeItem() {
    var m = cur.m;
    cur.m = null; cur.uid = null;
    if (m) m.close();
    App.refresh();
  }
  function sellJunk() {
    var st = G.state, g = 0, i, it;
    for (i = st.inv.length - 1; i >= 0; i--) {
      it = st.inv[i];
      if (it.rar <= 1 && !it.lock) { g += G.sellValue(it); G.sellItem(it.uid); }
    }
    if (!g) { Dom.toast(t('none'), 'info'); return; }
    A.sfx('coin');
    Dom.toast(t('sold_for', { g: g }), 'gold', 1600);
    App.refresh();
  }

  LX.Screens.equipment = {
    title: 'equipment', icon: 'gear', res: ['gold'],
    sig: function () {
      var st = G.state, out = [], ids = Object.keys(st.heroes), i, k, eq;
      st.inv.forEach(function (it) { out.push(it.uid + it.enh + (it.lock ? 'L' : '')); });
      for (i = 0; i < ids.length; i++) { eq = st.heroes[ids[i]].equip; for (k in eq) out.push(eq[k].uid + eq[k].enh); }
      return out.join(',') + '|' + [f.slot, f.rar, f.sort, hero, ids.length, G.unlocked('enhance') ? 1 : 0, G.forgeInfo().unlocked ? 1 : 0,
        G.state.res.gold >= G.forgeInfo().cost ? 1 : 0, LX.I18N.lang].join('|');
    },
    render: render,
    change: function (name, val) {
      if (name === 'slot' || name === 'rar' || name === 'sort') { f[name] = val; App.refresh(); }
    },
    act: {
      item: function (ds) { A.sfx('click'); openItem(ds.uid); },
      pickHero: function (ds) { hero = ds.id; A.sfx('click'); App.refresh(); },
      junk: function () { Dom.confirm(esc(t('sell_all_junk_hint')), t('sell_all_junk'), sellJunk, true); },
      forge: function () {
        var r = G.forge();
        if (!r.ok) { Dom.result(r); return; }
        A.sfx('equip');
        Dom.toast(t('item_forged', { name: D.equipName(r.item) }), 'gold', 1800);
        App.refresh();
      },
      goFort: function () { App.go('fortress'); }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
