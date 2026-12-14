/* Fortress facilities (13) and research technologies. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var D = LX.D = LX.D || {};
  var B = function (id, en) { return { id: id, en: en }; };
  var r0 = function (x) { return Math.round(x); };

  /* lv = current level. cost(lv) = cost of going to lv+1. eff(lv) returns the effect values. */
  D.FACILITIES = [
    { id: 'castle', name: B('Kastil Utama', 'Main Castle'), icon: 'tower', base: 400, growth: 1.35, req: 0, plv: 1,
      desc: B('Jantung benteng: ATK & HP semua hero +5% per level dan membatasi level fasilitas lain (maks. 3x level kastil).', 'Heart of the fortress: +5% ATK & HP for all heroes per level and caps other facilities (max 3x castle level).'),
      eff: function (lv) { return { atk: 5 * lv, hp: 5 * lv, cap: 3 * lv }; },
      text: function (e, lang) { return lang === 'en' ? 'ATK +' + e.atk + '%, HP +' + e.hp + '% | facility cap ' + e.cap : 'ATK +' + e.atk + '%, HP +' + e.hp + '% | batas fasilitas ' + e.cap; } },
    { id: 'wall', name: B('Tembok Pertahanan', 'Defensive Wall'), icon: 'wall', base: 150, growth: 1.32, req: 0, plv: 1,
      desc: B('HP benteng +35% per level dan regenerasi tembok.', 'Fortress HP +35% per level plus wall regeneration.'),
      eff: function (lv) { return { hp: 35 * lv, regen: 0.1 * lv }; },
      text: function (e, lang) { return lang === 'en' ? 'Fortress HP +' + e.hp + '%, regen ' + e.regen.toFixed(1) + '%/s' : 'HP benteng +' + e.hp + '%, regen ' + e.regen.toFixed(1) + '%/d'; } },
    { id: 'watchtower', name: B('Menara Pengawas', 'Watchtower'), icon: 'eye', base: 200, growth: 1.30, req: 2, plv: 2,
      desc: B('Mengawasi medan: gold +4% dan EXP +4% per level, serta pratonton komposisi musuh.', 'Watches the field: +4% gold and +4% EXP per level, plus enemy wave preview.'),
      eff: function (lv) { return { gold: 4 * lv, exp: 4 * lv }; },
      text: function (e, lang) { return lang === 'en' ? 'Gold +' + e.gold + '%, EXP +' + e.exp + '%' : 'Gold +' + e.gold + '%, EXP +' + e.exp + '%'; } },
    { id: 'archer', name: B('Menara Panah', 'Archer Tower'), icon: 'bow', base: 250, growth: 1.33, req: 2, plv: 2,
      desc: B('Panah otomatis setiap 1,1 d: damage sebesar persentase HP Maks musuh (1% +0,26%/akar level). Bos & elite tahan 70%.', 'Auto arrow every 1.1s dealing a share of enemy Max HP (1% +0.26% per square level). Bosses & elites resist 70%.'),
      eff: function (lv) { return { pct: 1 + 0.26 * Math.sqrt(lv), cd: 1.1 }; },
      text: function (e, lang) { return lang === 'en' ? e.pct.toFixed(1) + '% Max HP per arrow / ' + e.cd + 's' : e.pct.toFixed(1) + '% HP Maks per panah / ' + e.cd + ' d'; } },
    { id: 'magic', name: B('Menara Sihir', 'Magic Tower'), icon: 'orb', base: 600, growth: 1.34, req: 3, plv: 2,
      desc: B('Bola sihir area setiap 1,8 d ke maks. 4 musuh: persentase HP Maks (1,5% +0,13%/akar level).', 'Splash magic bolt every 1.8s hitting up to 4 enemies for a share of Max HP (1.5% +0.13% per square level).'),
      eff: function (lv) { return { pct: 1.5 + 0.13 * Math.sqrt(lv), cd: 1.8, count: 4 }; },
      text: function (e, lang) { return lang === 'en' ? e.pct.toFixed(1) + '% Max HP splash x' + e.count + ' / ' + e.cd + 's' : e.pct.toFixed(1) + '% HP Maks area x' + e.count + ' / ' + e.cd + ' d'; } },
    { id: 'cannon', name: B('Menara Meriam', 'Cannon Tower'), icon: 'bomb', base: 1500, growth: 1.38, req: 5, plv: 3,
      desc: B('Ledakan meriam setiap 4 d: damage area sebesar persentase HP Maks (5% +1,3%/akar level) dan mendorong musuh.', 'Cannon blast every 4s dealing a share of Max HP in a radius (5% +1.3% per square level) plus knockback.'),
      eff: function (lv) { return { pct: 5 + 1.3 * Math.sqrt(lv), cd: 4, radius: 4.5 }; },
      text: function (e, lang) { return lang === 'en' ? e.pct.toFixed(0) + '% Max HP AoE r' + e.radius + ' / ' + e.cd + 's' : e.pct.toFixed(0) + '% HP Maks area r' + e.radius + ' / ' + e.cd + ' d'; } },
    { id: 'healing', name: B('Pos Penyembuhan', 'Healing Station'), icon: 'heart', base: 300, growth: 1.33, req: 2, plv: 2,
      desc: B('Memulihkan HP hero 0,4%/d per level dan menghidupkan kembali hero yang tumbang.', 'Heals heroes 0.4%/s per level and revives downed heroes.'),
      eff: function (lv) { return { regen: 0.4 * lv, revive: Math.max(8, 20 - lv) }; },
      text: function (e, lang) { return lang === 'en' ? 'Heal ' + e.regen.toFixed(1) + '%/s, revive in ' + e.revive + 's' : 'Pulih ' + e.regen.toFixed(1) + '%/d, hidup lagi dalam ' + e.revive + ' d'; } },
    { id: 'barracks', name: B('Barak', 'Barracks'), icon: 'flag', base: 300, growth: 1.6, req: 0, plv: 1,
      desc: B('Menambah 1 slot hero aktif per level (maks. 5); setelahnya HP tim +2% per level.', 'Adds 1 active hero slot per level (max 5); afterwards +2% team HP per level.'),
      eff: function (lv) { return { slots: Math.min(5, 1 + lv), hp: Math.max(0, lv - 4) * 2 }; },
      text: function (e, lang) { return (lang === 'en' ? 'Slots ' + e.slots : 'Slot ' + e.slots) + (e.hp ? ', HP +' + e.hp + '%' : ''); } },
    { id: 'training', name: B('Lapangan Latihan', 'Training Ground'), icon: 'sword', base: 350, growth: 1.34, req: 2, plv: 2,
      desc: B('Pelatihan hero: EXP +5% per level.', 'Hero training: +5% EXP per level.'),
      eff: function (lv) { return { exp: 5 * lv }; },
      text: function (e, lang) { return 'EXP +' + e.exp + '%'; } },
    { id: 'lab', name: B('Laboratorium Riset', 'Research Laboratory'), icon: 'flask', base: 600, growth: 1.4, req: 6, plv: 8,
      desc: B('Menghasilkan 2 + level poin riset per menit untuk teknologi baru.', 'Generates 2 + level research points per minute for new technologies.'),
      eff: function (lv) { return { rate: 2 + lv }; },
      text: function (e, lang) { return (lang === 'en' ? '' : '') + e.rate + ' ' + (lang === 'en' ? 'points/min' : 'poin/menit'); } },
    { id: 'storage', name: B('Gudang Sumber Daya', 'Resource Storage'), icon: 'chest', base: 250, growth: 1.3, req: 2, plv: 2,
      desc: B('Batas waktu reward offline +2 jam per level dan efisiensi offline +1% per level.', 'Offline reward cap +2 hours per level and offline efficiency +1% per level.'),
      eff: function (lv) { return { cap: 2 + 2 * lv, eff: 1 * lv }; },
      text: function (e, lang) { return lang === 'en' ? 'Offline cap ' + e.cap + 'h, efficiency +' + e.eff + '%' : 'Batas offline ' + e.cap + ' jam, efisiensi +' + e.eff + '%'; } },
    { id: 'blacksmith', name: B('Pandai Besi', 'Blacksmith'), icon: 'anvil', base: 800, growth: 1.36, req: 4, plv: 3,
      desc: B('Biaya enhancement -2% per level dan membuka penempaan equipment (level item 6x level).', 'Enhancement cost -2% per level and unlocks equipment forging (item level 6x level).'),
      eff: function (lv) { return { cost: Math.min(40, 2 * lv), ilvl: 6 * lv }; },
      text: function (e, lang) { return lang === 'en' ? 'Enhance cost -' + e.cost + '%, forge lv ' + e.ilvl : 'Biaya enhancement -' + e.cost + '%, tempa lv ' + e.ilvl; } },
    { id: 'residence', name: B('Kesatriaan Hero', 'Hero Residence'), icon: 'home', base: 500, growth: 1.35, req: 3, plv: 3,
      desc: B('Morale: ATK & HP semua hero +1% per level; efek hadiah affinity +10% per level.', 'Morale: +1% ATK & HP for all heroes per level; affinity gift effect +10% per level.'),
      eff: function (lv) { return { stat: 1 * lv, gift: 10 * lv }; },
      text: function (e, lang) { return lang === 'en' ? 'ATK/HP +' + e.stat + '%, gifts +' + e.gift + '%' : 'ATK/HP +' + e.stat + '%, hadiah +' + e.gift + '%'; } }
  ];
  D.FAC_BY_ID = {};
  D.FACILITIES.forEach(function (f) { D.FAC_BY_ID[f.id] = f; });
  D.facCost = function (f, lv) { return Math.floor(f.base * Math.pow(f.growth, lv)); };
  D.facMaxFor = function (f, castleLv) { return f.id === 'castle' ? Infinity : castleLv * 3; };

  D.TECHS = [
    { id: 'sharpness', n: B('Ketajaman', 'Sharpness'), d: B('ATK semua hero +3% per level.', 'All heroes ATK +3% per level.'), stat: 'atk', per: 3, icon: 'sword' },
    { id: 'fortitude', n: B('Ketangguhan', 'Fortitude'), d: B('HP semua hero +3% per level.', 'All heroes HP +3% per level.'), stat: 'hp', per: 3, icon: 'heart' },
    { id: 'metallurgy', n: B('Metalurgi', 'Metallurgy'), d: B('DEF semua hero +4% per level.', 'All heroes DEF +4% per level.'), stat: 'def', per: 4, icon: 'shield' },
    { id: 'logistics', n: B('Logistik', 'Logistics'), d: B('Gold dari musuh +4% per level.', 'Gold from enemies +4% per level.'), stat: 'gold', per: 4, icon: 'coin' },
    { id: 'tactics', n: B('Taktik', 'Tactics'), d: B('EXP dari musuh +4% per level.', 'EXP from enemies +4% per level.'), stat: 'exp', per: 4, icon: 'star' },
    { id: 'ballistics', n: B('Balistik', 'Ballistics'), d: B('Damage menara +8% per level.', 'Tower damage +8% per level.'), stat: 'tower', per: 8, icon: 'bomb' },
    { id: 'medicine', n: B('Pengobatan', 'Medicine'), d: B('Efek penyembuhan +5% per level.', 'Healing effects +5% per level.'), stat: 'heal', per: 5, icon: 'cross' },
    { id: 'luck', n: B('Keberuntungan', 'Fortune'), d: B('Peluang Legendary/Mythic di Gacha +0,1% per level.', 'Gacha Legendary/Mythic rate +0.1% per level.'), stat: 'luck', per: 0.1, icon: 'clover' },
    { id: 'preservation', n: B('Preservasi', 'Preservation'), d: B('Efisiensi reward offline +3% per level.', 'Offline reward efficiency +3% per level.'), stat: 'offl', per: 3, icon: 'moon' },
    { id: 'summoning', n: B('Pemanggilan', 'Summoning'), d: B('Statistik panggilan +6% per level.', 'Summoned unit stats +6% per level.'), stat: 'summ', per: 6, icon: 'ghost' },
    { id: 'zeal', n: B('Semangat', 'Zeal'), d: B('Attack Speed semua hero +1,5% per level.', 'All heroes Attack Speed +1.5% per level.'), stat: 'aspd', per: 1.5, icon: 'wind' },
    { id: 'treasure', n: B('Perburuan Harta', 'Treasure Hunt'), d: B('Peluang drop equipment +5% per level.', 'Equipment drop chance +5% per level.'), stat: 'drop', per: 5, icon: 'chest' }
  ];
  D.TECH_MAX = 5;
  D.techCost = function (lv) { return 40 + lv * 30; };
  D.techSum = function (state, stat) { var t = state.fortress.techs || {}, s = 0; D.TECHS.forEach(function (x) { if (x.stat === stat) s += (t[x.id] || 0) * x.per; }); return s; };
})(typeof window !== 'undefined' ? window : globalThis);
