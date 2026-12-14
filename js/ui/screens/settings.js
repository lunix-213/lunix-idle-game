/* Settings: every option is applied the moment it changes — graphics, animation quality,
   particles, damage numbers, screen shake, FPS limit, volumes, UI scale, language,
   performance mode, Auto Battle and the offline cap. Works on the title screen too. */
(function (root) {
  'use strict';
  var LX = root.LX, U = LX.Util, D = LX.D, G = LX.Game, S = LX.Save, A = LX.Audio;
  var Dom = LX.Dom, W = LX.Widgets, I = LX.Icons, App = LX.App;
  var t = LX.t, svg = I.svg, esc = U.esc;
  LX.Screens = LX.Screens || {};

  function row(label, hint, ctl) {
    return '<div class="set-row"><div class="set-main"><b class="set-lbl">' + esc(label) + '</b>' + (hint ? '<p class="set-hint">' + esc(hint) + '</p>' : '') + '</div><div class="set-ctl">' + ctl + '</div></div>';
  }
  function seg(label, hint, opts, val, act) {
    return row(label, hint, W.seg(opts.map(function (o) { return { v: o[0], label: o[1] }; }), val, act));
  }
  function tog(label, hint, on, act) { return row(label, hint, W.toggle(on, act)); }
  function slider(name, val, min, max, text) {
    return W.range(name, val, min, max, 1) + '<span class="set-val" data-val="' + name + '">' + esc(text) + '</span>';
  }
  function render(el) {
    var s = App.settings(), caps = D.BAL.OFFLINE.capChoices, inGame = !!G.state, h;
    h = '<div class="set-list"><div class="lbl">' + esc(t('sec_display')) + '</div>';
    h += seg(t('graphics'), t('graphics_hint'), [['low', t('low')], ['medium', t('medium')], ['high', t('high')], ['ultra', t('ultra')]], s.graphics, 'graphics');
    h += seg(t('animation_quality'), t('animation_hint'), [['low', t('low')], ['high', t('high')]], s.animation, 'animation');
    h += row(t('particles'), t('particles_hint'), slider('particles', s.particles, 0, 100, t('pct_n', { n: s.particles })));
    h += tog(t('damage_numbers'), '', s.damageNumbers, 'damageNumbers');
    h += tog(t('screen_shake'), '', s.screenShake, 'screenShake');
    h += seg(t('fps_limit'), t('fps_hint'), [[30, '30'], [60, '60'], [120, '120'], [0, t('unlimited')]], s.fps, 'fps');
    h += '<div class="lbl mt">' + esc(t('sec_game')) + '</div>';
    h += row(t('sfx_volume'), t('sound_hint'), slider('sfx', s.sfx, 0, 100, t('pct_n', { n: s.sfx })) + '<button class="btn btn-ghost btn-xs" data-act="soundTest">' + svg('sound') + esc(t('sound_test')) + '</button>');
    h += row(t('music_volume'), '', slider('music', s.music, 0, 100, t('pct_n', { n: s.music })));
    h += row(t('ui_scale'), t('ui_scale_hint'), slider('uiScale', s.uiScale, 80, 130, t('pct_n', { n: s.uiScale })));
    h += seg(t('language'), '', [['id', t('lang_id')], ['en', t('lang_en')]], s.lang, 'lang');
    h += tog(t('performance_mode'), t('performance_hint'), s.performance, 'performance');
    if (inGame) h += tog(t('auto_battle'), t('auto_hint'), s.autoBattle, 'autoBattle');
    h += seg(t('offline_cap'), t('offline_cap_hint'), caps.map(function (c) { return [c, t('offline_hours', { n: c })]; }), s.offlineCap, 'offlineCap');
    h += '</div><div class="row center mt"><button class="btn btn-ghost" data-act="reset">' + svg('refresh') + esc(t('reset_defaults')) + '</button></div>';
    if (inGame) h += W.note(t('storage_note'));
    el.innerHTML = h;
  }
  function resetDefaults() {
    var def = S.defaultsSettings(), k;
    for (k in def) { if (G.state) G.setSetting(k, def[k]); else App.setPre(k, def[k]); }
    A.sfx('click');
    App.refresh();
    Dom.toast(t('settings_saved'), 'info', 1400);
  }
  function flip(k) { App.setSetting(k, !App.settings()[k]); }
  LX.Screens.settings = {
    title: 'settings', icon: 'gear', res: ['gold'],
    sig: function () { return JSON.stringify(App.settings()) + '|' + (!!G.state) + '|' + LX.I18N.lang; },
    render: render,
    /* sliders: applied on every input event, without the toast of the discrete controls */
    live: function (name, e) {
      var v = +e.value, out = Dom.q('[data-val="' + name + '"]');
      if (G.state) G.setSetting(name, v); else App.setPre(name, v);
      if (out) out.textContent = t('pct_n', { n: v });
    },
    act: {
      graphics: function (ds) { App.setSetting('graphics', ds.v); },
      animation: function (ds) { App.setSetting('animation', ds.v); },
      lang: function (ds) { App.setSetting('lang', ds.v); },
      fps: function (ds) { App.setSetting('fps', +ds.v); },
      offlineCap: function (ds) { App.setSetting('offlineCap', +ds.v); },
      damageNumbers: function () { flip('damageNumbers'); },
      screenShake: function () { flip('screenShake'); },
      performance: function () { flip('performance'); },
      autoBattle: function () { flip('autoBattle'); },
      soundTest: function () { A.sfx('levelup'); },
      reset: function () { Dom.confirm(esc(t('confirm_reset_settings')), t('reset_defaults'), resetDefaults, false); }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
