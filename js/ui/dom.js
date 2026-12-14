/* DOM helpers shared by every screen: element builders, image tags, resources, bars, loot lists,
   toasts, modals, confirmations and action-result translation. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, I = LX.Icons;
  var Dom = LX.Dom = {};
  var t = LX.t, L = function (v) { return v ? LX.L(v) : ''; };
  var MISS = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 64 64%22%3E%3Crect width=%2264%22 height=%2264%22 rx=%2212%22 fill=%22%231a0f3c%22/%3E%3Cpath d=%22M32 8l5.5 13 14 1-10.7 9.2 3.3 13.8L32 36l-12.1 9 3.3-13.8L12.5 22l14-1z%22 fill=%22%237a4bd0%22/%3E%3C/svg%3E';

  Dom.t = t; Dom.L = L; Dom.esc = U.esc; Dom.icon = I.svg; Dom.fmt = U.fmt;
  Dom.q = function (s, el) { return (el || document).querySelector(s); };
  Dom.qa = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  Dom.el = function (tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  Dom.img = function (key, cls, alt, eager) {
    return '<img src="' + LX.Assets.url(key) + '" class="' + (cls || '') + '" alt="' + (alt ? U.esc(alt) : '') + '" draggable="false"' + (eager ? '' : ' loading="lazy"') + '>';
  };
  /* broken image -> neutral placeholder (capture listener, error does not bubble) */
  document.addEventListener('error', function (ev) {
    var img = ev.target;
    if (img && img.tagName === 'IMG' && !img.dataset.miss) { img.dataset.miss = '1'; img.src = MISS; img.classList.add('img-miss'); }
  }, true);

  /* ---------------- avatar / resources ---------------- */
  Dom.avatar = function (p, cls) {
    var b = D.BORDER_BY_ID[p.border], a = D.AVATAR_BY_ID[p.avatar];
    return '<span class="pfp ' + (cls || '') + ' b-' + (b ? b.css : 'none') + '">' + Dom.img('avatar/' + p.avatar, '', a ? L(a.n) : '', true) + '</span>';
  };
  var RES_ICON = { gold: 'coin', heroExp: 'spark', tickets: 'ticket', stones: 'gem', crystals: 'crystal', tomes: 'book', cores: 'core', shardU: 'shard', giftFlower: 'flower', giftSweet: 'sweet', giftCharm: 'charm', exp: 'spark' };
  Dom.resIcon = function (k) { return RES_ICON[k] || 'star'; };
  Dom.resName = function (k) { return LX.STRINGS['res_' + k] ? t('res_' + k) : (LX.STRINGS[k] ? t(k) : k); };
  /* inline resource chip: icon + value */
  Dom.resHtml = function (k, v, cls) {
    return '<span class="res ' + (cls || '') + '" title="' + U.esc(Dom.resName(k)) + '">' + I.svg(Dom.resIcon(k)) + '<b>' + U.fmt(v) + '</b></span>';
  };
  /* price tag, green when affordable, red when not (refreshed live by App.update through data-ck) */
  Dom.costHtml = function (k, need, have) {
    var okr = (have == null ? (LX.Game.state ? LX.Game.state.res[k] : 0) : have) >= need;
    return '<span class="cost ' + (okr ? 'ok' : 'lack') + '" data-ck="' + k + '" data-need="' + need + '" title="' + U.esc(Dom.resName(k)) + '">' + I.svg(Dom.resIcon(k)) + U.fmt(need) + '</span>';
  };
  Dom.bar = function (frac, cls, label) {
    var pct = (U.clamp(frac || 0, 0, 1) * 100).toFixed(1);
    return '<div class="bar ' + (cls || '') + (label ? ' has-lbl' : '') + '"><i style="width:' + pct + '%"></i>' + (label ? '<span>' + label + '</span>' : '') + '</div>';
  };
  Dom.time = function (sec) { return U.fmtTime(sec, LX.I18N.lang); };
  /* list of granted rewards: loot = { gold: 120, item: {...}, ... } */
  Dom.loot = function (loot) {
    if (!loot) return '';
    var html = '', k, v;
    for (k in loot) {
      v = loot[k];
      if (k === 'item' && v) html += '<span style="color:' + D.RARITY[v.rar].color + '">' + I.svg('chest') + U.esc(D.equipName(v)) + '</span>';
      else if (typeof v === 'number' && v) html += '<span>' + I.svg(Dom.resIcon(k)) + Dom.resName(k) + ' +' + U.fmt(v) + '</span>';
    }
    return html ? '<div class="loot">' + html + '</div>' : '';
  };

  /* ---------------- toasts ---------------- */
  var TOAST_ICON = { ok: 'check', err: 'alert', gold: 'spark', ach: 'trophy', info: 'info' };
  Dom.toast = function (msg, kind, ms) {
    var host = Dom.q('#toasts'), e;
    if (!host || !msg) return;
    while (host.children.length >= 4) host.removeChild(host.firstChild);
    e = Dom.el('div', 'toast t-' + (kind || 'info'), I.svg(TOAST_ICON[kind] || 'info') + '<span class="tt">' + msg + '</span>');
    host.appendChild(e);
    root.setTimeout(function () { e.classList.add('out'); root.setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 260); }, ms || 2600);
  };
  Dom.shake = function (el) {
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    root.setTimeout(function () { el.classList.remove('shake'); }, 300);
  };

  /* ---------------- modal ---------------- */
  var cur = null;
  Dom.closeModal = function () { if (cur) cur.close(); };
  /* o = { title, body, foot, wide, closable, onClose }; returns { root, box, body, set, close, act } */
  Dom.modal = function (o) {
    if (cur) cur.close();
    var back = Dom.el('div', 'modal-back'), box = Dom.el('div', 'modal glass' + (o.wide ? ' wide' : ''));
    box.setAttribute('role', 'dialog');
    box.innerHTML = '<div class="m-head">' + (o.title || '') + (o.closable === false ? '' : '<button class="btn btn-ghost btn-icon" data-close title="' + U.esc(t('close')) + '" aria-label="' + U.esc(t('close')) + '">' + I.svg('close') + '</button>') + '</div><div class="m-body"></div>' + (o.foot ? '<div class="m-foot">' + o.foot + '</div>' : '');
    var body = box.childNodes[1];
    body.innerHTML = o.body || '';
    back.appendChild(box);
    Dom.q('#modal').appendChild(back);
    root.requestAnimationFrame(function () { back.classList.add('on'); });
    var api = {
      root: back, box: box, body: body,
      set: function (h) { body.innerHTML = h; },
      close: function () {
        if (cur !== api) return;
        cur = null;
        if (back.parentNode) back.parentNode.removeChild(back);
        if (o.onClose) o.onClose();
      },
      /* delegated handlers for [data-act] buttons inside the modal */
      act: function (map) { Dom.act(box, map); }
    };
    back.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-close]') : null;
      if (b) { api.close(); return; }
      if (ev.target === back && o.closable !== false) api.close();
    });
    cur = api;
    return api;
  };
  Dom.confirm = function (msg, yesLabel, onYes, danger) {
    var m = Dom.modal({
      title: t('confirm'), body: '<p>' + msg + '</p>',
      foot: '<button class="btn btn-ghost" data-close>' + t('cancel') + '</button><button class="btn ' + (danger ? 'btn-danger' : 'btn-gold') + '" data-act="yes">' + (yesLabel || t('confirm')) + '</button>'
    });
    m.act({ yes: function () { m.close(); if (onYes) onYes(); } });
    return m;
  };
  /* delegated click handler: buttons carry data-act and optional data-* values */
  Dom.act = function (el, map) {
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-act]') : null;
      if (!b || !el.contains(b)) return;
      if (b.disabled) return;
      var name = b.getAttribute('data-act');
      if (map[name]) { ev.preventDefault(); map[name](b.dataset, b, ev); }
    });
  };

  /* ---------------- action results ---------------- */
  /* every Game action returns {ok:true,...} or {ok:false,msg:<string key>[,lv]} */
  Dom.result = function (r, okMsg, params, sfx) {
    if (!r) return r;
    if (r.ok === false) { Dom.toast(t(r.msg || 'err_setting', r), 'err'); LX.Audio.sfx('error'); return r; }
    LX.Audio.sfx(sfx || 'upgrade');
    if (okMsg) Dom.toast(t(okMsg, params || r), 'gold');
    return r;
  };
  /* generic feedback for a granted reward: toast + optional summary modal */
  Dom.claimFx = function (loot, msg) {
    LX.Audio.sfx('claim');
    if (msg) Dom.toast(msg, 'gold');
    if (loot) {
      var m = Dom.modal({ title: t('reward'), body: Dom.loot(loot), foot: '<button class="btn btn-gold" data-close>' + t('ok') + '</button>' });
      root.setTimeout(function () { if (cur === m) m.close(); }, 2600);
    }
  };

  /* ---------------- clipboard ---------------- */
  Dom.copy = function (text) {
    var ta, okr = false;
    try { ta = Dom.el('textarea', 'sel'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); okr = document.execCommand('copy'); document.body.removeChild(ta); } catch (e) { okr = false; }
    return okr;
  };
})(typeof window !== 'undefined' ? window : globalThis);
