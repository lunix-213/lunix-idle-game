/* Profile customization: avatar emblems, borders, backgrounds, titles + how each is unlocked. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var D = LX.D = LX.D || {};
  var B = function (id, en) { return { id: id, en: en }; };

  D.AVATARS = [
    { id: 'av_star', n: B('Bintang Zenith', 'Zenith Star'), free: true },
    { id: 'av_crown', n: B('Mahkota Komandan', "Commander's Crown"), ach: 'p2' },
    { id: 'av_wing', n: B('Sayap Pelindung', 'Guardian Wing'), lv: 8 },
    { id: 'av_dragon', n: B('Mata Naga', 'Dragon Eye'), ach: 'b3' },
    { id: 'av_phoenix', n: B('Phoenix Fajar', 'Dawn Phoenix'), ach: 'b7' },
    { id: 'av_wolf', n: B('Serigala Badai', 'Storm Wolf'), ach: 'e3' },
    { id: 'av_moon', n: B('Bulan Mistis', 'Mystic Moon'), ach: 'x6' },
    { id: 'av_lotus', n: B('Teratai Kristal', 'Crystal Lotus'), ach: 'x7' },
    { id: 'av_lion', n: B('Singa Penjaga', 'Guardian Lion'), ach: 'c3' },
    { id: 'av_skull', n: B('Tengkorak Kutuk', 'Cursed Skull'), ach: 'e6' }
  ];
  D.AVATAR_BY_ID = {};
  D.AVATARS.forEach(function (a) { D.AVATAR_BY_ID[a.id] = a; });

  D.BORDERS = [
    { id: 'b_none', n: B('Tanpa Bingkai', 'No Border'), free: true, css: 'none' },
    { id: 'b_bronze', n: B('Perunggu', 'Bronze'), lv: 3, css: 'bronze' },
    { id: 'b_silver', n: B('Perak', 'Silver'), ach: 'x3', css: 'silver' },
    { id: 'b_gold', n: B('Emas', 'Gold'), ach: 'h6', css: 'gold' },
    { id: 'b_platinum', n: B('Platinum', 'Platinum'), ach: 'f7', css: 'platinum' },
    { id: 'b_crimson', n: B('Kirmizi', 'Crimson'), ach: 'p3', css: 'crimson' },
    { id: 'b_violet', n: B('Violet', 'Violet'), ach: 'h3', css: 'violet' },
    { id: 'b_aurora', n: B('Aurora', 'Aurora'), ach: 'c8', css: 'aurora', anim: true },
    { id: 'b_royal', n: B('Kerajaan', 'Royal'), lv: 40, css: 'royal' },
    { id: 'b_void', n: B('Kekosongan', 'Void'), ach: 'h10', css: 'void', anim: true }
  ];
  D.BORDER_BY_ID = {};
  D.BORDERS.forEach(function (b) { D.BORDER_BY_ID[b.id] = b; });

  D.BACKGROUNDS = [
    { id: 'p_navy', n: B('Navy', 'Navy'), free: true, css: 'linear-gradient(135deg,#0b1030 0%,#1b2a6b 50%,#3b1f66 100%)' },
    { id: 'p_violet', n: B('Violet', 'Violet'), lv: 5, css: 'linear-gradient(135deg,#2a0f4a 0%,#6a2ba9 60%,#c47aff 100%)' },
    { id: 'p_ember', n: B('Bara', 'Ember'), ach: 'p6', achs: ['p6', 'b10', 'e7'], css: 'linear-gradient(135deg,#3a0b0b 0%,#b3301a 55%,#ff8a3a 100%)' },
    { id: 'p_gale', n: B('Angin', 'Gale'), ach: 'f4', css: 'linear-gradient(135deg,#0b2a3a 0%,#1a8a8a 55%,#a0f0d0 100%)' },
    { id: 'p_tide', n: B('Pasang', 'Tide'), ach: 'e5', css: 'linear-gradient(135deg,#0a1a4a 0%,#1f5fbf 55%,#9ad8ff 100%)' },
    { id: 'p_radiant', n: B('Cahaya', 'Radiant'), ach: 'h9', css: 'linear-gradient(135deg,#4a3a0a 0%,#d9a520 55%,#fff6c0 100%)' },
    { id: 'p_void', n: B('Kosong', 'Void'), ach: 'p8', achs: ['p8', 'p10'], css: 'linear-gradient(135deg,#12001a 0%,#3a0055 55%,#8a2be2 100%)' },
    { id: 'p_aurora', n: B('Aurora', 'Aurora'), lv: 15, css: 'linear-gradient(135deg,#031b2b 0%,#0b7a8f 45%,#5bd67a 75%,#b46bff 100%)' }
  ];
  D.BG_BY_ID = {};
  D.BACKGROUNDS.forEach(function (b) { D.BG_BY_ID[b.id] = b; });

  D.TITLES = [
    { id: 't_rookie', n: B('Komandan Baru', 'Rookie Commander'), free: true },
    { id: 't_veteran', n: B('Komandan Veteran', 'Veteran Commander'), lv: 15 },
    { id: 't_elite', n: B('Komandan Elit', 'Elite Commander'), lv: 30 },
    { id: 't_legend', n: B('Legenda Benteng', 'Fortress Legend'), lv: 60 },
    { id: 't_slayer', n: B('Legion Penghancur', 'Destroyer Legion'), ach: 'c4' },
    { id: 't_archivist', n: B('Sang Arkais', 'The Archetype'), ach: 'h4' },
    { id: 't_collector', n: B('Kolektor Sempurna', 'Perfect Collector'), ach: 'h10' },
    { id: 't_architect', n: B('Arsitek Agung', 'Grand Architect'), ach: 'f5' },
    { id: 't_saviour', n: B('Penyelamat Dunia', 'Saviour of the World'), ach: 'b8' },
    { id: 't_marshal', n: B('Panglima Agung', 'Grand Marshal'), ach: 'p4' },
    { id: 't_wave100', n: B('Penakluk Seratus', 'Conqueror of Hundred Waves'), ach: 'p7' }
  ];
  D.TITLE_BY_ID = {};
  D.TITLES.forEach(function (t) { D.TITLE_BY_ID[t.id] = t; });

  /* is a customization item unlocked for this state? */
  D.cosUnlocked = function (item, state) {
    if (item.free) return true;
    if (item.lv) return LX.Stats.playerLevel(state.player.exp).level >= item.lv;
    if (item.achs) {
      for (var i = 0; i < item.achs.length; i++) if (state.ach[item.achs[i]] && state.ach[item.achs[i]].c) return true;
      return false;
    }
    if (item.ach) return !!(state.ach[item.ach] && state.ach[item.ach].c);
    return false;
  };

  /* gacha configuration */
  D.GACHA = {
    rates: [45, 28, 15, 8, 3.5, 0.5],
    pityEpic: 10, pityLegend: 100, historyMax: 200,
    banners: [
      { id: 'standard', n: B('Panggilan Takdir', 'Call of Fate'), d: B('Seluruh 54 hero dengan peluang standar.', 'All 54 heroes at standard rates.') },
      { id: 'featured', n: B('Panggilan Bintang', 'Stellar Call'), d: B('Hero unggulan mendapat 50% bagian pada rarity-nya (berganti setiap hari).', 'The featured hero takes a 50% share of its rarity (changes daily).') }
    ],
    featuredPool: D.HEROES.filter(function (h) { return h.rar >= 4; }).map(function (h) { return h.id; })
  };
})(typeof window !== 'undefined' ? window : globalThis);
