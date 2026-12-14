/* LUNIX ISEKAI WORLD - core: namespace, utilities, event bus, i18n helpers.
   Pure JS (no DOM at load time) so the same module can run in Node for tests. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  LX.VERSION = '1.0.0';
  LX.SAVE_KEY = 'lunix_isekai_world_save';
  LX.SAVE_VERSION = 1;

  /* ---------------- utilities ---------------- */
  var U = LX.Util = {};
  U.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  U.lerp = function (a, b, t) { return a + (b - a) * t; };
  U.rnd = function (a, b) { if (b === undefined) { b = a; a = 0; } return a + Math.random() * (b - a); };
  U.rndi = function (a, b) { return Math.floor(U.rnd(a, b + 1)); };
  U.chance = function (p) { return Math.random() < p; };
  U.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  U.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  U.weighted = function (items, wf) {
    var total = 0, i;
    for (i = 0; i < items.length; i++) total += wf(items[i]);
    var r = Math.random() * total;
    for (i = 0; i < items.length; i++) { r -= wf(items[i]); if (r <= 0) return items[i]; }
    return items[items.length - 1];
  };
  U.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  U.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  U.sum = function (arr, f) { var s = 0; for (var i = 0; i < arr.length; i++) s += f ? f(arr[i], i) : arr[i]; return s; };
  U.max = function (arr, f) { var m = -Infinity, best = null; for (var i = 0; i < arr.length; i++) { var v = f(arr[i]); if (v > m) { m = v; best = arr[i]; } } return best; };
  U.extend = function (o, p) { for (var k in p) o[k] = p[k]; return o; };
  U.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var TIERS = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'];
  U.fmt = function (n) {
    if (n === Infinity || n === -Infinity) return '∞';
    if (isNaN(n)) return '0';
    if (n < 0) return '-' + U.fmt(-n);
    if (n < 1000) return n >= 100 || n % 1 === 0 ? Math.floor(n).toString() : n.toFixed(1);
    var t = Math.floor(Math.log10(n) / 3) - 1;
    if (t >= TIERS.length) return n.toExponential(2).replace('+', '');
    var v = n / Math.pow(1000, t + 1);
    var d = v >= 100 ? 0 : v >= 10 ? 1 : 2;
    return v.toFixed(d) + TIERS[t];
  };
  U.fmtInt = function (n, lang) {
    var s = Math.floor(Math.abs(n)).toString(), out = '', sep = lang === 'id' ? '.' : ',';
    for (var i = 0; i < s.length; i++) { if (i && (s.length - i) % 3 === 0) out += sep; out += s[i]; }
    return (n < 0 ? '-' : '') + out;
  };
  U.fmtPct = function (x, d) { return (x * 100).toFixed(d === undefined ? (x * 100 % 1 ? 1 : 0) : d) + '%'; };
  /* duration string: "1j 23m 45d" (id) / "1h 23m 45s" (en) */
  U.fmtTime = function (sec, lang, short) {
    sec = Math.max(0, Math.floor(sec));
    var L = lang === 'en' ? ['y', 'd', 'h', 'm', 's'] : ['t', 'h', 'j', 'm', 'd'];
    var d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    var parts = [];
    if (d) parts.push(d + L[1]);
    if (h || d) parts.push(h + L[2]);
    if (m || h || d) parts.push(m + L[3]);
    if (!short || (!d && !h && !m)) parts.push(s + L[4]);
    return parts.join(' ');
  };
  U.now = function () { return Date.now(); };
  /* local calendar keys used for daily / weekly resets */
  U.today = function (t) {
    var d = t ? new Date(t) : new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  };
  U.week = function (t) {
    var d = t ? new Date(t) : new Date(), day = (d.getDay() + 6) % 7; // Monday as first day
    d.setDate(d.getDate() - day);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  };
  U.hash = function (str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); };

  /* ---------------- event bus ---------------- */
  var listeners = {};
  LX.Bus = {
    on: function (ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); return fn; },
    off: function (ev, fn) { var l = listeners[ev]; if (l) { var i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } },
    emit: function (ev, data) { var l = listeners[ev]; if (!l) return; l.slice().forEach(function (fn) { fn(data); }); }
  };

  /* ---------------- i18n ---------------- */
  var I18N = LX.I18N = { lang: 'id' };
  LX.t = function (key, params) {
    var e = LX.STRINGS[key], s = e ? (I18N.lang === 'en' ? e[1] : e[0]) : key;
    if (params) for (var k in params) s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), params[k]);
    return s;
  };
  /* bilingual data value: {id:'..', en:'..'} or a plain string shared by both languages */
  LX.L = function (v) { if (v === null || v === undefined) return ''; return typeof v === 'string' ? v : (I18N.lang === 'en' ? (v.en || v.id) : (v.id || v.en)); };
})(typeof window !== 'undefined' ? window : globalThis);
