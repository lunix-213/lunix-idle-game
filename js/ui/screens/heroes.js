/* Hero collection (grid, filters, active team) and the hero detail page: stats, level / star /
   ascension, skill + passive + weapon, talent tree, equipment, affinity and bonds. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, BAL = LX.D.BAL, HB = BAL.HERO, UNL = BAL.PLAYER.unlock, G = LX.Game, ST = LX.Stats, A = LX.Audio;
  var Dom = LX.Dom, W = LX.Widgets, I = LX.Icons, App = LX.App;
  var t = LX.t, L = Dom.L, svg = I.svg, esc = U.esc, fmt = U.fmt;
  LX.Screens = LX.Screens || {};

  var f = { rar: 'all', elem: 'all', arch: 'all', owned: false, sort: 'rar' };
  var TABS = [['prog', 'progress_tab', 'spark'], ['skill', 'skill', 'bolt'], ['talent', 'talent_tree', 'atom'], ['equip', 'equip_slots', 'gear'], ['aff', 'affinity', 'heart']];
  /* talent branches: label key, icon, colour, stat of each of the three nodes */
  var TAL = [
    ['talent_war', 'sword', '#ff8a5c', ['atkPct', 'critDmg', 'aspd']],
    ['talent_guard', 'shield', '#6fd3ff', ['hpPct', 'defPct', 'dmgRed']],
    ['talent_spirit', 'orb', '#c98bff', ['crit', 'skillPow', 'cdr']]
  ];
  var GIFTS = [['flower', 'flower'], ['sweet', 'sweet'], ['charm', 'charm']];
  var dtab = 'prog', dtabId = null, pop = false;

  /* ---------- shared bits ---------- */
  function sel(name, val, items) {
    var i, h = '<select class="sel" data-sel="' + name + '" aria-label="' + name + '">';
    for (i = 0; i < items.length; i++) h += '<option value="' + esc(items[i][0]) + '"' + (String(items[i][0]) === String(val) ? ' selected' : '') + '>' + esc(items[i][1]) + '</option>';
    return h + '</select>';
  }
  /* price tag that is not refreshed live (used when affordability depends on more than one pool) */
  function cost(k, need, okr) { return '<span class="cost ' + (okr ? 'ok' : 'lack') + '" title="' + esc(Dom.resName(k)) + '">' + svg(Dom.resIcon(k)) + fmt(need) + '</span>'; }
  /* action button: gold when it can be used now, dimmed when it cannot */
  function abtn(act, data, label, icon, price, dis) {
    return '<button class="btn ' + (dis ? 'btn-ghost' : 'btn-gold') + '" data-act="' + act + '"' + (data || '') + (dis ? ' disabled' : '') + '>' + svg(icon) + '<span>' + esc(label) + '</span>' + (price || '') + '</button>';
  }
  /* run a Game action and report: error toast, or a gold toast and a re-render of the open screen */
  function done(r, key, sfx) {
    if (!r || r.ok === false) { Dom.result(r); App.refresh(); return false; }
    A.sfx(sfx || 'upgrade');
    Dom.toast(t(key, r), 'gold', 1600);
    App.refresh();
    return true;
  }
  function curId() { return App.params && App.params.id; }
  function perPoint(b, i) { var tt = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; tt[b][i] = 1; return ST.talentBonus({ tal: tt })[TAL[b][3][i]]; }
  function statName(k) { return k === 'skillPow' ? t('st_skillPow') : W.statName(k); }
  function statsLine(it) {
    var s = ST.itemStats(it), out = [], k;
    for (k in s) out.push(W.statName(k) + ' +' + W.statVal(k, s[k]));
    return out.join(', ');
  }
  function block(icon, title, inner) { return '<div class="block"><h4>' + svg(icon) + '<span>' + esc(title) + '</span></h4>' + inner + '</div>'; }
  function srow(key, val) { return '<div class="stat"><span>' + esc(t(key)) + '</span><b>' + val + '</b></div>'; }

  function setTeam(ids) {
    var r = G.setTeam(ids);
    if (!r.ok) { Dom.result(r); return false; }
    A.sfx('click');
    App.refresh();
    return true;
  }
  function toggleTeam(id) {
    var st = G.state;
    if (st.team.indexOf(id) >= 0) { if (setTeam(st.team.filter(function (x) { return x !== id; }))) Dom.toast(t('team_updated'), 'ok', 1200); return; }
    if (st.team.length >= G.teamSlots()) { Dom.toast(t('team_full'), 'err'); A.sfx('error'); return; }
    if (setTeam(st.team.concat([id]))) Dom.toast(t('team_updated'), 'ok', 1200);
  }

  /* ---------------- collection ---------------- */
  function list() {
    var st = G.state, out = [], pow = {}, i, def, hd;
    for (i = 0; i < D.HEROES.length; i++) {
      def = D.HEROES[i]; hd = st.heroes[def.id];
      if (f.rar !== 'all' && def.rar !== +f.rar) continue;
      if (f.elem !== 'all' && def.elem !== f.elem) continue;
      if (f.arch !== 'all' && def.arch !== f.arch) continue;
      if (f.owned && !hd) continue;
      pow[def.id] = hd ? ST.heroPower(ST.heroStats(st, def.id)) : -1;
      out.push(def);
    }
    out.sort(function (a, b) {
      var ha = st.heroes[a.id] ? 1 : 0, hb = st.heroes[b.id] ? 1 : 0;
      if (ha !== hb) return hb - ha; /* owned heroes always come first */
      if (f.sort === 'lv') return st.heroes[b.id].lv - st.heroes[a.id].lv || a.id.localeCompare(b.id);
      if (f.sort === 'pow') return pow[b.id] - pow[a.id] || a.id.localeCompare(b.id);
      if (f.sort === 'name') return L(a.name).localeCompare(L(b.name));
      return b.rar - a.rar || pow[b.id] - pow[a.id] || a.id.localeCompare(b.id);
    });
    return { list: out, pow: pow };
  }
  function card(def, hd, pow) {
    var st = G.state, c = W.rarColor(def.rar), inTeam = st.team.indexOf(def.id) >= 0;
    return '<button class="hero-card' + (hd ? ' owned' : ' unowned') + (inTeam ? ' in-team' : '') + '" style="--c:' + c + '" data-act="open" data-id="' + def.id + '" title="' + esc(L(def.name) + ' · ' + L(def.title)) + '">' +
      '<span class="hc-art">' + Dom.img('hero/' + def.id, hd ? '' : 'sil', L(def.name)) +
        '<span class="hc-corner">' + W.elem(def.elem, true) + '</span>' +
        (hd ? '<span class="hc-lv">' + esc(t('lv')) + ' ' + hd.lv + '</span>' : '<span class="hc-lv locked-lv">' + svg('lock') + '</span>') +
        (inTeam ? '<span class="hc-team-pill" title="' + esc(t('in_team')) + '">' + svg('flag', 'icon-fill') + '</span>' : '') +
      '</span>' +
      '<span class="hc-info"><b>' + esc(L(def.name)) + '</b>' +
        '<span class="hc-sub"><span class="row-nw gap-s">' + (hd ? W.stars(hd.star, 6) : '<small class="hc-rar" style="color:' + c + '">' + esc(W.rarName(def.rar)) + '</small>') + '</span>' +
        (hd ? '<small class="hc-pow">' + fmt(Math.round(pow)) + '</small>' : '<small class="muted">' + esc(D.archName(def.arch)) + '</small>') + '</span></span></button>';
  }
  function teamStrip() {
    var st = G.state, slots = G.teamSlots(), html = '<div class="team-slots"><span class="lbl">' + esc(t('team')) + '</span>', i, hd;
    st.team.forEach(function (id) { hd = st.heroes[id]; if (hd) html += W.heroMini(id, { rm: true, lv: hd.lv }); });
    for (i = st.team.length; i < slots; i++) html += '<span class="slot-empty">' + svg('plus') + '</span>';
    return html + '<span class="tiny muted">' + esc(t('team_slots', { a: st.team.length, b: slots })) + '</span><span class="grow"></span>' +
      '<span class="small">' + esc(t('team_power')) + ' <b class="gold">' + fmt(Math.round(ST.teamPower(st))) + '</b></span></div>';
  }
  function filters() {
    var srt = t('sort') + ': ', h = '<div class="filters">';
    h += sel('rar', f.rar, [['all', t('rarity_all')]].concat(D.RARITY.map(function (r, i) { return [String(i), D.rarName(i)]; })));
    h += sel('elem', f.elem, [['all', t('elem_all')]].concat(Object.keys(D.ELEM).map(function (e) { return [e, W.elemName(e)]; })));
    h += sel('arch', f.arch, [['all', t('arch_all')]].concat(D.ARCH_ORDER.map(function (a) { return [a, D.archName(a)]; })));
    h += sel('sort', f.sort, [['rar', srt + t('sort_rarity')], ['lv', srt + t('level')], ['pow', srt + t('sort_power')], ['name', srt + t('name')]]);
    return h + '<button class="btn btn-sm ' + (f.owned ? 'btn-gold' : 'btn-ghost') + '" data-act="owned">' + svg('check') + t('filter_owned') + '</button></div>';
  }
  LX.Screens.heroes = {
    title: 'hero_collection', icon: 'users', res: ['heroExp'],
    sig: function () {
      var st = G.state;
      return st.team.join(',') + '|' + G.teamSlots() + '|' + Object.keys(st.heroes).length + '|' + LX.I18N.lang + '|' + [f.rar, f.elem, f.arch, f.owned ? 1 : 0, f.sort].join('.');
    },
    render: function (el) {
      var res = list(), html = teamStrip() + filters(), st = G.state;
      html += '<div class="hero-grid">';
      res.list.forEach(function (def) { html += card(def, st.heroes[def.id], res.pow[def.id]); });
      html += '</div>';
      if (!res.list.length) html += W.note(t('no_match'), 'warn');
      el.innerHTML = html;
    },
    change: function (name, val) { if (name in f) { f[name] = val; App.refresh(); } },
    act: {
      open: function (ds) { App.go('hero', { id: ds.id }); },
      owned: function () { f.owned = !f.owned; App.refresh(); },
      teamRm: function (ds) { setTeam(G.state.team.filter(function (x) { return x !== ds.id; })); }
    }
  };

  /* ---------------- detail ---------------- */
  function sigDetail(id) {
    var st = G.state, hd = st.heroes[id], r = st.res, li, si, ai, ti, g = '', i, sc, wc;
    if (!hd) return 'new';
    li = G.levelInfo(id); si = G.starInfo(id); ai = G.ascInfo(id); ti = G.talentInfo(id); sc = G.skillCost(id); wc = G.weaponCost(id);
    for (i = 0; i < 3; i++) g += r['gift' + GIFTS[i][0][0].toUpperCase() + GIFTS[i][0].slice(1)] > 0 ? 1 : 0;
    /* only booleans: live amounts are shown by the header chips and the price tags */
    return JSON.stringify(hd) + '|' + [li.atCap ? 1 : 0, li.max > 0 ? 1 : 0, si.max ? 1 : 0, si.have >= si.need && r.gold >= si.gold ? 1 : 0, ai.max ? 1 : 0,
      r.crystals >= ai.crystals && r.cores >= ai.cores ? 1 : 0, sc > 0 && r.tomes >= sc ? 1 : 0, wc > 0 && r.stones >= wc ? 1 : 0,
      ti.unlocked ? 1 : 0, ti.free > 0 ? 1 : 0, ti.spent > 0 && r.gold >= ti.respecGold ? 1 : 0].join('') + '|' + g + '|' + st.team.join(',') + '|' + LX.I18N.lang;
  }
  function tabs() {
    var h = '<div class="tab-row">', i;
    for (i = 0; i < TABS.length; i++) h += '<button class="tab ' + (dtab === TABS[i][0] ? 'on' : '') + '" data-act="tab" data-v="' + TABS[i][0] + '">' + svg(TABS[i][2]) + esc(t(TABS[i][1])) + '</button>';
    return h + '</div>';
  }
  function tagR(txt, c) { return '<span class="tag tag-r" style="--c:' + c + '">' + esc(txt) + '</span>'; }

  function tabProg(id, hd) {
    var st = G.state, li = G.levelInfo(id), si = G.starInfo(id), ai = G.ascInfo(id), h, infinite = !isFinite(li.cap), wasPop = pop;
    pop = false;
    h = '<div class="block"><h4>' + svg('spark') + '<span>' + esc(t('level')) + '</span><span class="grow"></span><b class="gold' + (wasPop ? ' lv-pop' : '') + '">' + esc(t('lv')) + ' ' + li.lv + (infinite ? '' : ' / ' + li.cap) + '</b></h4>';
    h += '<p>' + esc(t('exp_pool')) + ': <b class="gold">' + fmt(st.res.heroExp) + '</b> · ' + esc(t('exp_next')) + ': ' + fmt(li.need) + '</p>';
    if (li.atCap) h += W.note(t('level_cap_note'), 'warn');
    else {
      h += '<div class="row gap-s mt-s">' + abtn('lv', ' data-n="1"', t('level_up_n', { n: 1 }), 'plus', Dom.costHtml('heroExp', li.need), li.max < 1);
      if (li.max >= 10) h += abtn('lv', ' data-n="10"', t('level_up_n', { n: 10 }), 'plus', null, false);
      h += abtn('lv', ' data-n="max"', t('level_up_max'), 'fast', null, li.max < 1) + '</div>';
    }
    h += '</div>';
    h += '<div class="block"><h4>' + svg('star', 'icon-fill') + '<span>' + esc(t('star')) + '</span><span class="grow"></span>' + W.stars(hd.star, 6) + '</h4>';
    if (si.max) h += W.note(t('max_level'), 'gold');
    else {
      h += '<p>' + esc(t('star_next', { a: hd.star, b: hd.star + 1 })) + '</p>' +
        '<div class="row between small"><span>' + esc(t('shard_have', { a: si.have, b: si.need })) + '</span><span class="tiny muted">' + esc(t('shard_uni', { n: st.res.shardU })) + '</span></div>' +
        '<div class="row between small"><span>' + esc(t('requires')) + '</span><span class="row-nw gap-s">' + cost('shardU', si.need, si.have >= si.need) + Dom.costHtml('gold', si.gold) + '</span></div>' +
        abtn('star', '', t('star_up'), 'star', null, !(si.have >= si.need && st.res.gold >= si.gold)) +
        '<p class="tiny muted mt-s">' + esc(t('star_note')) + ' ' + esc(t('shard_use_note')) + '</p>';
    }
    h += '</div>';
    h += '<div class="block"><h4>' + svg('moon') + '<span>' + esc(t('ascension')) + '</span><span class="grow"></span>' + W.pips(hd.asc, HB.ascMax, 'v') + '</h4>';
    if (ai.max) h += W.note(t('max_level'), 'gold');
    else {
      h += '<p>' + esc(t('asc_next', { a: hd.asc, b: hd.asc + 1 })) + '</p>' +
        '<div class="row between small"><span>' + esc(t('requires')) + '</span><span class="row-nw gap-s">' + Dom.costHtml('crystals', ai.crystals) + Dom.costHtml('cores', ai.cores) + '</span></div>' +
        abtn('asc', '', t('ascend'), 'moon', null, !(G.unlocked('ascension') && st.res.crystals >= ai.crystals && st.res.cores >= ai.cores));
      if (!G.unlocked('ascension')) h += W.lockNote('asc_locked_note', { n: UNL.ascension });
      h += '<p class="tiny muted mt-s">' + esc(t('asc_note')) + '</p>';
    }
    return h + '</div>';
  }
  function tabSkill(id, def, hd) {
    var st = G.state, sc = G.skillCost(id), wc = G.weaponCost(id), h;
    h = block('bolt', t('active_skill') + ': ' + L(def.sk.n),
      '<p class="gold">' + esc(t('skill_lv', { n: hd.skill, m: HB.skillMax })) + '</p><p>' + esc(D.skillDesc(def.sk, hd.skill)) + '</p>' +
      (sc ? '<p class="small muted">' + esc(t('skill_next', { n: hd.skill + 1 })) + ': ' + esc(D.skillDesc(def.sk, hd.skill + 1)) + '</p>' +
        abtn('skill', '', t('level_up'), 'book', Dom.costHtml('tomes', sc), st.res.tomes < sc) : W.note(t('max_level'), 'gold')));
    h += block('star', t('passive') + ': ' + L(def.pa.n), '<p>' + esc(D.passiveDesc(def.pa, hd.lv)) + '</p>');
    h += block('sword', t('weapon_refine'),
      '<p>' + esc(t('weapon_lv', { n: hd.wpn, m: HB.weaponMax })) + ' · ' + esc(t('weapon_note')) + '</p>' +
      (wc ? abtn('weapon', '', t('refine'), 'anvil', Dom.costHtml('stones', wc), st.res.stones < wc) : W.note(t('max_level'), 'gold')));
    return h;
  }
  function tabTalent(id, hd) {
    var st = G.state, ti = G.talentInfo(id), h;
    h = '<div class="block"><h4>' + svg('atom') + '<span>' + esc(t('talent_pts')) + '</span><span class="grow"></span><b class="gold">' + esc(t('free_pts')) + ': ' + ti.free + '</b></h4>' +
      '<p class="small">' + esc(t('talent_earned', { n: ti.earned })) + '</p><p class="tiny muted">' + esc(t('talent_note')) + '</p>' +
      (ti.unlocked ? '' : W.lockNote('no_talent_yet', { lv: UNL.talents })) + '</div>';
    h += '<div class="tal-branches">';
    TAL.forEach(function (br, b) {
      h += '<div class="tal-br" style="--c:' + br[2] + '"><h5>' + svg(br[1]) + esc(t(br[0])) + '</h5>';
      br[3].forEach(function (k, i) {
        var lv = hd.tal[b][i], max = lv >= HB.talentMaxLv, off = max || !ti.unlocked || ti.free <= 0;
        h += '<div class="tal-row"><div><b>' + esc(statName(k)) + '</b><small>' + (max ? esc(t('max_level')) : esc(t('per_level')) + ' +' + W.statVal(k, perPoint(b, i))) + '</small></div>' +
          '<b class="gold">+' + W.statVal(k, perPoint(b, i) * lv) + '</b>' +
          '<button class="btn btn-xs ' + (off ? 'btn-ghost' : 'btn-gold') + '" data-act="tal" data-b="' + b + '" data-i="' + i + '"' + (off ? ' disabled' : '') +
            ' title="' + esc(t('lv')) + ' ' + lv + ' / ' + HB.talentMaxLv + '">' + svg('plus') + '</button></div>';
      });
      h += '</div>';
    });
    h += '</div>';
    h += '<div class="row-nw gap-s mt"><button class="btn btn-ghost" data-act="respec"' +
      (!ti.unlocked || !ti.spent || st.res.gold < ti.respecGold ? ' disabled' : '') + '>' + svg('refresh') + esc(t('respec')) + '</button>' +
      Dom.costHtml('gold', ti.respecGold) + '</div>';
    return h;
  }
  function tabEquip(id, hd) {
    var h, pieces = ST.setPieces(hd);
    function bon(o, n, on) {
      var out = [], k;
      for (k in o) out.push(W.statName(k) + ' +' + W.statVal(k, o[k]));
      return '<span class="' + (on ? 'ok-t' : 'dim') + '">' + esc(t('pieces', { n: n })) + ': ' + esc(out.join(', ')) + '</span>';
    }
    h = '<div class="block"><h4>' + svg('gear') + '<span>' + esc(t('gear_equipped_n', { n: D.SLOT_ORDER.filter(function (s) { return !!hd.equip[s]; }).length })) + '</span></h4>';
    D.SLOT_ORDER.forEach(function (slot) {
      var it = hd.equip[slot];
      h += '<div class="slot"><span class="slot-ic">' + svg(D.SLOTS[slot].icon) + '</span><div class="slot-main"><b>' + esc(W.slotName(slot)) + '</b>' +
        (it ? '<span class="rarity" style="--c:' + W.itemColor(it) + '">' + esc(D.equipName(it)) + (it.enh ? ' +' + it.enh : '') + '</span><small>' + esc(statsLine(it)) + '</small>'
          : '<small>' + esc(t('no_equip')) + '</small>') + '</div></div>';
    });
    D.SETS.forEach(function (set) {
      if (!pieces[set.id]) return;
      h += '<p class="small"><span class="rarity" style="--c:' + set.color + '">' + esc(L(set.name)) + '</span> · ' + esc(t('pieces', { n: pieces[set.id] })) + '<br>' +
        bon(set.two, 2, pieces[set.id] >= 2) + '<br>' + bon(set.three, 3, pieces[set.id] >= 3) + '</p>';
    });
    return h + '<button class="btn btn-blue" data-act="goEquip">' + svg('bag') + esc(t('equipment')) + '</button></div>';
  }
  function tabAff(id, hd, st) {
    var need = HB.affinityNeed(hd.aff), max = hd.aff >= HB.affinityMax, inTeam = st.team.indexOf(id) >= 0, h;
    h = '<div class="block"><h4>' + svg('heart') + '<span>' + esc(t('affinity_lv', { n: hd.aff })) + '</span><span class="grow"></span>' +
      '<span class="small gold">' + esc(t('affinity_bonus', { n: Math.round(HB.affinityMult * 100 * hd.aff) })) + '</span></h4>';
    h += max ? W.note(t('affinity_max'), 'gold') : Dom.bar(hd.pts / need, 'bar-red', t('aff_progress', { a: Math.floor(hd.pts), b: need }));
    h += '<div class="row-nw gap-s mt-s">';
    GIFTS.forEach(function (g) {
      var gi = G.giftInfo(id, g[0]), key = 'gift' + g[0][0].toUpperCase() + g[0].slice(1);
      h += '<button class="gift-btn" data-act="gift" data-k="' + g[0] + '"' + (gi.have <= 0 || max ? ' disabled' : '') + ' title="' + esc(t('give_gift')) + '">' + svg(g[1]) +
        '<span>' + esc(Dom.resName(key)) + '</span><small>' + esc(t('gift_owned', { n: gi.have })) + '</small><small>' + esc(t('gift_value', { n: fmt(Math.round(gi.value)) })) + '</small></button>';
    });
    h += '</div></div>';
    h += '<div class="block"><h4>' + svg('link') + '<span>' + esc(t('bonds')) + '</span></h4><div class="list">';
    D.BONDS.forEach(function (b) {
      var other = b.a === id ? b.b : b.a, od = D.HERO_BY_ID[other], on;
      if (b.a !== id && b.b !== id) return;
      on = inTeam && st.team.indexOf(other) >= 0;
      h += '<div class="row-item">' + W.heroMini(other) + '<div class="row-main"><b>' + esc(L(b.name)) + '</b><p>' + esc(t('bond_with', { name: L(od.name) })) + '</p></div>' +
        '<div class="row-side">' + (on ? W.tag(t('bond_active', { n: Math.round(HB.bondAtk * 100) }), 'tag-ok') : '<span class="tiny muted">' + esc(t('bond_inactive')) + '</span>') + '</div></div>';
    });
    return h + '</div></div>';
  }
  function renderDetail(el, p) {
    var st = G.state, id = p && p.id, def = D.HERO_BY_ID[id], hd = def && st.heroes[id], A = def && D.ARCH[def.arch], c = W.rarColor(def.rar), inTeam, s, html;
    if (!def) { el.innerHTML = W.note(t('err_no_hero'), 'bad'); return; }
    if (dtabId !== id) { dtabId = id; dtab = 'prog'; }
    inTeam = st.team.indexOf(id) >= 0;
    s = hd ? ST.heroStats(st, id) : null;
    html = '<div class="two-col"><div>' +
      '<div class="hd-art" style="--c:' + c + '">' + Dom.img('hero/' + id, hd ? '' : 'sil', L(def.name), true) +
        '<div class="hd-top">' + tagR(D.rarName(def.rar), c) + W.elem(def.elem) + '</div></div>' +
      '<div class="hd-name"><h3 style="--c:' + c + '">' + esc(L(def.name)) + '</h3><p>' + esc(L(def.title)) + '</p>' +
        '<div class="hd-meta">' + W.stars(hd ? hd.star : 0, 6) + W.tag(D.archName(def.arch)) +
          W.tag(t(A.type === 'melee' ? 'type_melee' : 'type_ranged') + ' · ' + t(A.dmg === 'phys' ? 'dmg_phys' : 'dmg_magic')) + '</div>' +
        (hd ? '<p class="small">' + esc(t('power')) + ' <b class="gold">' + fmt(Math.round(ST.heroPower(s))) + '</b></p>' : '') + '</div>';
    html += hd
      ? '<button class="btn btn-block ' + (inTeam ? 'btn-ghost' : 'btn-gold') + '" data-act="team">' + svg(inTeam ? 'close' : 'flag') + esc(t(inTeam ? 'remove_team' : 'add_team')) + '</button>'
      : '<button class="btn btn-gold btn-block" data-act="gacha">' + svg('ticket') + esc(t('recruitment')) + '</button>';
    if (hd) html += block('spark', t('base_stats'), '<div class="stat-grid hero-stats">' +
      srow('stat_hp', fmt(Math.round(s.hp))) + srow('stat_atk', fmt(Math.round(s.atk))) + srow('stat_def', fmt(Math.round(s.def))) + srow('stat_spd', fmt(Math.round(s.spd))) +
      srow('stat_crit', U.fmtPct(s.crit)) + srow('stat_critDmg', U.fmtPct(s.critDmg)) + srow('stat_range', s.range.toFixed(1)) +
      srow('stat_aspd', s.aspd.toFixed(2) + '/' + t('seconds_short')) + '</div>');
    html += block('scroll', t('bio'), '<p class="bio">' + esc(L(def.bio)) + '</p>') + '</div><div>';
    if (hd) {
      html += tabs();
      if (dtab === 'skill') html += tabSkill(id, def, hd);
      else if (dtab === 'talent') html += tabTalent(id, hd);
      else if (dtab === 'equip') html += tabEquip(id, hd);
      else if (dtab === 'aff') html += tabAff(id, hd, st);
      else html += tabProg(id, hd);
    } else html += block('bolt', t('active_skill') + ': ' + L(def.sk.n), '<p>' + esc(D.skillDesc(def.sk, 1)) + '</p>') +
      block('star', t('passive') + ': ' + L(def.pa.n), '<p>' + esc(D.passiveDesc(def.pa, 1)) + '</p>') + W.note(t('not_owned'), 'warn');
    el.innerHTML = html + '</div></div>';
  }
  LX.Screens.hero = {
    title: function (p) { var d = D.HERO_BY_ID[p && p.id]; return d ? L(d.name) : t('hero_collection'); },
    icon: 'user', res: ['heroExp', 'shardU', 'stones', 'tomes'],
    sig: function () { return sigDetail(curId()); },
    render: renderDetail,
    act: {
      tab: function (ds) { dtab = ds.v; App.refresh(); },
      team: function () { toggleTeam(curId()); },
      gacha: function () { App.go('gacha'); },
      goEquip: function () { App.go('equipment', { hero: curId() }); },
      lv: function (ds) {
        var r = G.levelUp(curId(), ds.n === 'max' ? 'max' : +ds.n);
        if (!r || r.ok === false) { Dom.result(r); App.refresh(); return; }
        pop = true; A.sfx('levelup');
        Dom.toast(t('level_hero_done') + ' · ' + t('lv') + ' ' + r.lv, 'gold', 1400);
        App.refresh();
      },
      star: function () { done(G.starUp(curId()), 'star_up_done', 'evolve'); },
      asc: function () { done(G.ascend(curId()), 'ascension_done', 'evolve'); },
      skill: function () { done(G.upgradeSkill(curId()), 'skill_up_done'); },
      weapon: function () { done(G.upgradeWeapon(curId()), 'weapon_up_done'); },
      tal: function (ds) { done(G.learnTalent(curId(), +ds.b, +ds.i), 'talent_learned'); },
      respec: function () {
        var id = curId(), ti = G.talentInfo(id);
        Dom.confirm(esc(t('reset_talent_cost', { g: ti.respecGold })), t('respec'), function () { done(G.respecTalent(id), 'talent_reset'); }, true);
      },
      gift: function (ds) {
        var r = G.giveGift(curId(), ds.k);
        if (!r || r.ok === false) { Dom.result(r); App.refresh(); return; }
        if (r.up) { A.sfx('levelup'); Dom.toast(t('affinity_up', { n: r.aff }), 'gold', 1800); }
        else { A.sfx('heal'); Dom.toast(t('gift_given'), 'ok', 1100); }
        App.refresh();
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
