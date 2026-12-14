/* Entry point. Boots the renderer, audio, router and stored settings, then runs the single
   requestAnimationFrame loop (simulation tick, frame, HUD, autosave). Also handles tab switches
   (offline progress while the page is hidden), resizing and audio unlocking. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, G = LX.Game, S = LX.Save, R = LX.Renderer, A = LX.Audio, B = LX.Bus, App = LX.App, H = LX.HUD;
  var Dom = LX.Dom, I = LX.Icons;
  var Main = LX.Main = { started: false, fps: 60 };
  var last = 0, sceneT = 0, hiddenAt = 0, resizeT = 0, sfxT = {}, unlocked = false;

  function getState() { return G.state; }
  Main.setFps = function (n) { Main.fps = n > 0 ? n : 0; };

  /* ---------------- main loop ---------------- */
  function loop(ts) {
    var dt, min;
    root.requestAnimationFrame(loop);
    if (!last) last = ts;
    dt = (ts - last) / 1000;
    /* frame cap: below the display rate frames are skipped (0 = unlimited) */
    if (Main.fps > 0) { min = 1 / Main.fps - 0.002; if (dt < min) return; }
    last = ts;
    if (dt > 0.25) dt = 0.016; /* the tab was hidden or the machine stalled */
    if (G.state && G.sim) G.tick(dt);
    R.frame(dt, ts);
    H.update(dt);
    App.update(dt);
    updScene(dt);
    S.autosave(getState);
  }
  /* music mood follows the current battle */
  function updScene(dt) {
    sceneT -= dt;
    if (sceneT > 0) return;
    sceneT = 0.5;
    A.setScene(!G.state || !G.sim ? 'title' : G.mode === 'boss' || G.mode === 'tower' ? G.mode : 'battle');
  }
  /* battle sounds, throttled per kind so that fast waves stay audible and cheap */
  function hook(name, ms, sfx) {
    B.on('sim:' + name, function (e) {
      var now = U.now();
      if (now - (sfxT[name] || 0) < ms) return;
      sfxT[name] = now;
      A.sfx(sfx, e);
    });
  }
  function bindSfx() {
    hook('skill', 140, 'skill'); hook('kill', 70, 'kill'); hook('wallHit', 220, 'wallhit'); hook('ability', 0, 'magic');
    hook('summon', 160, 'summon'); hook('loot', 0, 'coin'); hook('waveClear', 0, 'coin'); hook('bossSpecial', 250, 'meteor');
    hook('slam', 250, 'meteor'); hook('split', 200, 'spawn'); hook('bossKill', 0, 'boss'); hook('tower', 0, 'tower');
  }

  /* ---------------- page events ---------------- */
  function unlock() {
    var s;
    if (unlocked) return;
    A.start();
    if (!A.isStarted()) return;
    unlocked = true;
    s = App.settings();
    A.setVolumes(s.sfx, s.music);
  }
  function onResize() {
    R.resize();
    if (resizeT) root.clearTimeout(resizeT);
    resizeT = root.setTimeout(function () { resizeT = 0; R.resize(); }, 250);
  }
  function bindPage() {
    root.addEventListener('pointerdown', unlock);
    root.addEventListener('keydown', unlock);
    root.addEventListener('resize', onResize);
    root.addEventListener('orientationchange', onResize);
    document.addEventListener('visibilitychange', function () {
      var away, rep;
      if (document.hidden) {
        hiddenAt = U.now();
        if (G.state) S.flush(getState);
        A.suspend();
        return;
      }
      A.resume();
      away = hiddenAt ? (U.now() - hiddenAt) / 1000 : 0;
      hiddenAt = 0;
      if (away >= 60 && G.state) {
        rep = G.calcOffline();
        if (rep) { G.offline = rep; G.dirty = true; App.offline(rep); }
      }
    });
    function leave() { if (G.state) S.flush(getState); }
    root.addEventListener('pagehide', leave);
    root.addEventListener('beforeunload', leave);
  }

  /* ---------------- boot ---------------- */
  function boot() {
    var sprite = Dom.el('div');
    sprite.setAttribute('aria-hidden', 'true');
    sprite.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    I.mount(sprite);
    document.body.insertBefore(sprite, document.body.firstChild);
    R.init(Dom.q('#game'));
    R.resize();
    R.bind();
    App.init();
    bindSfx();
    bindPage();
    App.showTitle();
    root.requestAnimationFrame(loop);
    Main.started = true;
  }
  try { boot(); } catch (e) { if (root.__bootFail) root.__bootFail(e && e.message ? e.message : 'boot'); else throw e; }
})(typeof window !== 'undefined' ? window : globalThis);
