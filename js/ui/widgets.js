/* Small game-specific building blocks: element badges, stars, segmented controls, toggles, ranges,
   stat rows, reward lists, equipment cards. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, ST = LX.Stats, G = LX.Game, Dom = LX.Dom, I = LX.Icons;
  var t = LX.t, L = Dom.L, svg = I.svg, fmt = U.fmt;
  var W = LX.Widgets = {};

  var ELEM_ICON = { fire: 'flame', water: 'drop', nature: 'leaf', thunder: 'bolt', light: 'sun', dark: 'moon', neutral: 'star' };
  W.elem = function (e, small) {
    var d = D.ELEM[e] || { color: '#c9d3e8' };
    return '<span class="elem' + (small ? ' s' : '') + '" style="--c:' + d.color + '" title="' + U.esc(W.elemName(e)) + '">' + svg(ELEM_ICON[e] || 'star') + '</span>';
  };
  W.elemName = function (e) { return D.ELEM[e] ? L(D.ELEM[e].name) : e; };
  W.rarName = function (r) { return D.rarName(r); };
  W.rarColor = function (r) { return D.RARITY[r].color; };

  W.stars = function (n, max, cls) {
    var i, h = '<span class="stars ' + (cls || '') + '" title="' + n + '/' + max + '">';
    for (i = 0; i < max; i++) h += svg('star', 'icon-fill' + (i < n ? '' : ' off'));
    return h + '</span>';
  };
  W.tag = function (txt, cls) { return '<span class="tag ' + (cls || '') + '">' + txt + '</span>'; };
  W.lock = function (cls) { return '<span class="lock-badge ' + (cls || '') + '">' + svg('lock') + '</span>'; };

  /* segmented control; opts = [{v, label}] */
  W.seg = function (opts, val, act, extra) {
    return '<div class="seg">' + opts.map(function (o) {
      return '<button class="seg-b ' + (o.v === val ? 'on' : '') + '" data-act="' + act + '" data-v="' + o.v + '"' + (extra || '') + '>' + o.label + '</button>';
    }).join('') + '</div>';
  };
  W.toggle = function (on, act, extra) {
    return '<button class="tgl ' + (on ? 'on' : '') + '" data-act="' + act + '" aria-pressed="' + (!!on) + '"' + (extra ? ' ' + extra : '') + '><i></i></button>';
  };
  W.pips = function (n, max, cls) {
    var i, h = '<span class="pips ' + (cls || '') + '">';
    for (i = 0; i < max; i++) h += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return h + '</span>';
  };
  W.range = function (act, val, min, max, step, extra) {
    var pct = (val - min) / (max - min) * 100;
    return '<input type="range" class="rng" data-live="' + act + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" style="--p:' + pct.toFixed(0) + '%" aria-label="' + act + '"' + (extra ? ' ' + extra : '') + '>';
  };

  /* ---------------- stats ---------------- */
  var PCT = { hpPct: 1, atkPct: 1, defPct: 1, crit: 1, critDmg: 1, aspd: 1, lifesteal: 1, elemDmg: 1, cdr: 1, dmgRed: 1, healPow: 1, goldFind: 1, expGain: 1, skillPow: 1, summonPower: 1, burn: 1, frostbite: 1, block: 1, dodge: 1, thorns: 1, multishot: 1, splash: 1, stunHit: 1, hpRegen: 1 };
  W.statName = function (k) { return D.STAT[k] ? D.statName(k) : (LX.STRINGS['st_' + k] ? t('st_' + k) : k); };
  W.statVal = function (k, v) {
    if (typeof v !== 'number' || !isFinite(v)) return '0';
    if (k === 'range' || k === 'rangeAdd') return v.toFixed(1);
    if (k === 'spd') return fmt(v);
    if (PCT[k]) return (Math.abs(v) >= 100 ? Math.round(v * 10) / 10 : Math.round(v * 10) / 10) + '%';
    return Math.abs(v) < 10 ? (Math.round(v * 100) / 100) : fmt(Math.round(v));
  };
  W.statLine = function (k, v, cls) {
    return '<div class="' + (cls || '') + '"><span>' + W.statName(k) + '</span><b>' + W.statVal(k, v) + '</b></div>';
  };

  /* ---------------- rewards ---------------- */
  var COS_KIND = { avatar: 'avatar', border: 'border', background: 'bg', title: 'title' };
  W.cosHtml = function (kind, id) {
    var item = D.AVATAR_BY_ID[id] || D.BORDER_BY_ID[id] || D.BG_BY_ID[id] || D.TITLE_BY_ID[id], label;
    if (!item) return '';
    label = kind === 'avatar' ? t('avatar') : kind === 'border' ? t('border') : kind === 'background' ? t('background') : t('title');
    return '<span class="res">' + (kind === 'avatar' ? Dom.img('avatar/' + id, 'cos-res') : svg(kind === 'border' ? 'ring' : kind === 'background' ? 'image' : 'crown')) + U.esc(label) + ': ' + U.esc(L(item.n)) + '</span>';
  };
  /* reward description before claiming (r = reward spec of an achievement / mission / login day) */
  W.rewardHtml = function (r, small) {
    var h = '', k, v;
    if (!r) return '';
    for (k in r) {
      v = r[k];
      if (k === 'goldW') h += Dom.resHtml('gold', G.state ? G.waveGoldBase() * v : v * 20);
      else if (k === 'bossCore') h += Dom.resHtml('cores', v);
      else if (k === 'equip') h += '<span class="res">' + svg('chest') + (v === true ? t('equip_chance', { n: 100 }) : t('equip_chance', { n: Math.round(v * 100) })) + '</span>';
      else if (COS_KIND[k]) h += W.cosHtml(COS_KIND[k], v);
      else if (Array.isArray(v)) h += '<span class="res">' + svg(Dom.resIcon(k)) + Dom.resName(k) + ' ' + fmt(v[0]) + '–' + fmt(v[1]) + '</span>';
      else if (typeof v === 'number') h += Dom.resHtml(k, v);
    }
    return h ? '<div class="reward-line' + (small ? ' small' : '') + '">' + h + '</div>' : '';
  };

  /* ---------------- equipment ---------------- */
  W.itemColor = function (it) { return D.RARITY[it.rar].color; };
  W.slotName = function (s) { return L(D.SLOTS[s].name); };
  W.itemCard = function (it, opts) {
    var c = W.itemColor(it), extra = opts && opts.extra ? opts.extra : '', h;
    h = '<button class="item-card" style="--c:' + c + '" data-act="' + (opts && opts.act || 'item') + '" data-uid="' + it.uid + '"' + extra + ' title="' + U.esc(D.equipName(it)) + '">';
    h += (it.enh ? '<span class="plus">+' + it.enh + '</span>' : '') + '<span class="ic">' + svg(D.SLOTS[it.slot].icon) + '</span><b>' + U.esc(D.equipName(it)) + '</b><small>' + W.slotName(it.slot) + ' · ' + t('ilvl', { n: it.ilvl }) + '</small>';
    if (it.lock) h += '<span class="lock-ic">' + svg('lock') + '</span>';
    if (opts && opts.worn) h += '<span class="worn" title="' + U.esc(t('equipped')) + '">' + svg('user') + '</span>';
    return h + '</button>';
  };
  /* list of the item's stats with the enhancement bonus applied */
  W.itemStatsHtml = function (it) {
    var s = ST.itemStats(it), k, h = '<div class="sub-list"><div class="main"><span>' + W.statName(it.main) + '</span><b>' + W.statVal(it.main, s[it.main]) + (it.enh ? ' <small>(+' + it.enh + ')</small>' : '') + '</b></div>';
    for (k in s) if (k !== it.main) h += '<div><span>' + W.statName(k) + '</span><b>' + W.statVal(k, s[k]) + '</b></div>';
    return h + '</div>';
  };
  W.itemHtml = function (it) {
    var c = W.itemColor(it), set = D.SET_BY_ID[it.set];
    return '<div class="item-big" style="--c:' + c + '"><span class="ic">' + svg(D.SLOTS[it.slot].icon) + '</span><div style="min-width:0">' +
      '<div class="rarity" style="--c:' + c + '">' + U.esc(D.equipName(it)) + '</div>' +
      '<div class="row gap-s">' + W.tag(W.slotName(it.slot)) + W.tag(L(set.name), 'tag-r') + W.tag(t('ilvl', { n: it.ilvl })) + (it.enh ? W.tag('+' + it.enh, 'tag-ok') : '') + (it.lock ? W.tag(t('lock_item'), 'tag-new') : '') + '</div>' +
      '</div></div>' + W.itemStatsHtml(it);
  };

  /* ---------------- hero mini chip (team strip) ---------------- */
  W.heroMini = function (id, opts) {
    var def = D.HERO_BY_ID[id], c = W.rarColor(def.rar);
    return '<span class="hero-mini' + (opts && opts.rm ? ' rm" data-act="teamRm" data-id="' + id + '" title="' + U.esc(t('remove_team')) + '"' : '"') + ' style="--c:' + c + '">' +
      Dom.img('hero/' + id, '', L(def.name)) + '<span>' + U.esc(L(def.name)) + '</span>' + (opts && opts.lv ? '<small>' + t('lv') + ' ' + opts.lv + '</small>' : '') + '</span>';
  };
  W.note = function (txt, kind) { return '<div class="note ' + (kind || '') + '">' + txt + '</div>'; };
  W.lockNote = function (key, params) { return W.note(svg('lock') + ' ' + t(key, params), 'warn'); };
})(typeof window !== 'undefined' ? window : globalThis);
