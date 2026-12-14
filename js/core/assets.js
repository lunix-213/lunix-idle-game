/* Asset loader. Keys: hero/<id>, enemy/<id>, zone/<id>, bg/keyart, avatar/<id>.
   Folder build: images load lazily from assets/img/<key>.webp (works from file://).
   Single-file build: tools/build.js defines LX.ASSET_DATA with data URIs, so nothing is fetched. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var AS = LX.Assets = {};
  var cache = {}, listeners = {}, DATA = null;

  AS.setData = function (map) { DATA = map || null; };
  AS.hasData = function () { return !!(DATA && Object.keys(DATA).length); };
  AS.url = function (key) { return DATA && DATA[key] ? DATA[key] : 'assets/img/' + key + '.webp'; };
  AS.path = function (key) { return 'assets/img/' + key + '.webp'; };

  /* all keys known from the data tables */
  AS.list = function () {
    var D = LX.D, out = ['bg/keyart'], i;
    if (!D) return out;
    for (i = 0; i < D.HEROES.length; i++) out.push('hero/' + D.HEROES[i].id);
    for (i = 0; i < D.ENEMIES.length; i++) out.push('enemy/' + D.ENEMIES[i].id);
    for (i = 0; i < D.BOSSES.length; i++) out.push('enemy/' + D.BOSSES[i].id);
    for (i = 0; i < D.ZONES.length; i++) out.push('zone/' + D.ZONES[i].id);
    for (i = 0; i < D.AVATARS.length; i++) out.push('avatar/' + D.AVATARS[i].id);
    return out;
  };
  function done(key, img, ok) {
    cache[key] = img;
    if (listeners[key]) { listeners[key].slice().forEach(function (fn) { fn(img, ok); }); listeners[key] = null; }
  }
  /* synchronous accessor for canvases: returns the Image (maybe still loading) */
  AS.img = function (key) {
    if (cache[key]) return cache[key];
    var img = new Image();
    cache[key] = img;
    img.onload = function () { done(key, img, true); };
    img.onerror = function () { done(key, img, false); LX.Bus.emit('assetError', key); };
    img.src = AS.url(key);
    return img;
  };
  AS.ready = function (key) { var i = cache[key]; return !!(i && i.complete && i.naturalWidth > 0); };
  AS.whenReady = function (key, fn) {
    if (AS.ready(key)) { fn(AS.img(key)); return; }
    (listeners[key] = listeners[key] || []).push(fn);
    AS.img(key);
  };
  /* preload a list; onProgress(done, total) is called after each image settles */
  AS.preload = function (keys, onProgress, onDone) {
    var n = 0, total = keys.length;
    if (!total) { if (onDone) onDone(total, 0); return; }
    keys.forEach(function (k) {
      AS.whenReady(k, function () {
        n++;
        if (onProgress) onProgress(n, total);
        if (n >= total && onDone) { var failed = keys.filter(function (x) { return !AS.ready(x); }).length; onDone(total, failed); }
      });
    });
  };
  AS.failedCount = function () { var n = 0, k; for (k in cache) if (cache[k] && cache[k].complete && !cache[k].naturalWidth) n++; return n; };
})(typeof window !== 'undefined' ? window : globalThis);
