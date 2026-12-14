/* Missions (daily / weekly), login rewards, exploration maps, zones, Endless Tower and Boss Challenge rules. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var D = LX.D = LX.D || {};
  var B = function (id, en) { return { id: id, en: en }; };

  /* key = progress counter name (Game.mTrack(key, n)); goldW = reward gold as a multiple of the current wave gold */
  D.DAILY = [
    { id: 'd1', n: B('Pemburu Harian', 'Daily Hunter'), d: B('Kalahkan 300 monster.', 'Defeat 300 monsters.'), key: 'kill', g: 300, r: { tickets: 20 } },
    { id: 'd2', n: B('Penjaga Gelombang', 'Wave Keeper'), d: B('Selesaikan 15 gelombang.', 'Clear 15 waves.'), key: 'wave', g: 15, r: { goldW: 40 } },
    { id: 'd3', n: B('Pemanggil Setia', 'Loyal Caller'), d: B('Lakukan 10 pull gacha.', 'Perform 10 gacha pulls.'), key: 'pull', g: 10, r: { tickets: 15 } },
    { id: 'd4', n: B('Pembangun Harian', 'Daily Builder'), d: B('Lakukan 3 peningkatan (fasilitas / level hero / enhancement).', 'Perform 3 upgrades (facility / hero level / enhancement).'), key: 'upgrade', g: 3, r: { stones: 5 } },
    { id: 'd5', n: B('Penakluk Bos', 'Boss Tamer'), d: B('Kalahkan 1 bos.', 'Defeat a boss.'), key: 'boss', g: 1, r: { crystals: 3 } },
    { id: 'd6', n: B('Pengirim Eksplorasi', 'Expeditioner'), d: B('Selesaikan 1 eksplorasi.', 'Complete 1 exploration.'), key: 'explore', g: 1, r: { tomes: 2 } },
    { id: 'd7', n: B('Pandai Besi Harian', 'Daily Smith'), d: B('Enhance equipment 3 kali.', 'Enhance equipment 3 times.'), key: 'enhance', g: 3, r: { stones: 10 } }
  ];
  D.WEEKLY = [
    { id: 'w1', n: B('Pemburu Mingguan', 'Weekly Hunter'), d: B('Kalahkan 5.000 monster.', 'Defeat 5,000 monsters.'), key: 'kill', g: 5000, r: { tickets: 150 } },
    { id: 'w2', n: B('Penjelajah Gelombang', 'Wave Voyager'), d: B('Selesaikan 150 gelombang.', 'Clear 150 waves.'), key: 'wave', g: 150, r: { tickets: 50, crystals: 10 } },
    { id: 'w3', n: B('Pembunuh Bos Mingguan', 'Weekly Boss Slayer'), d: B('Kalahkan 15 bos.', 'Defeat 15 bosses.'), key: 'boss', g: 15, r: { tickets: 80 } },
    { id: 'w4', n: B('Ritual Pemanggil', 'Grand Caller'), d: B('Lakukan 50 pull gacha.', 'Perform 50 gacha pulls.'), key: 'pull', g: 50, r: { tickets: 100 } },
    { id: 'w5', n: B('Sang Pandai Besi', 'Master Smith'), d: B('Enhance equipment 15 kali.', 'Enhance equipment 15 times.'), key: 'enhance', g: 15, r: { stones: 40 } },
    { id: 'w6', n: B('Arsitek Mingguan', 'Weekly Architect'), d: B('Lakukan 25 peningkatan.', 'Perform 25 upgrades.'), key: 'upgrade', g: 25, r: { tomes: 5, crystals: 5 } }
  ];

  /* 7-day login cycle */
  D.LOGIN = [
    { goldW: 20 }, { tickets: 10 }, { stones: 20 }, { tickets: 25 }, { crystals: 5 }, { tickets: 50 }, { tickets: 100, cores: 2 }
  ];

  /* battle zones by wave */
  D.ZONES = [
    { id: 'borderlands', name: B('Dataran Perbatasan', 'Verdant Borderlands'), min: 1 },
    { id: 'ember_woods', name: B('Hutan Bara', 'Ember Woods'), min: 26 },
    { id: 'miasma_marsh', name: B('Rawa Miasma', 'Miasma Marsh'), min: 51 },
    { id: 'frostveil', name: B('Puncak Frostveil', 'Frostveil Peaks'), min: 76 },
    { id: 'abyss_rift', name: B('Rift Abis', 'Abyssal Rift'), min: 101 },
    { id: 'dragon_caldera', name: B('Kaldera Naga', 'Dragon Caldera'), min: 151 }
  ];
  D.zoneForWave = function (w) {
    var z = D.ZONES[0];
    for (var i = 0; i < D.ZONES.length; i++) if (w >= D.ZONES[i].min) z = D.ZONES[i];
    return z;
  };

  /* exploration: plv = required player level; loot rolls at claim time */
  D.EXPLORATIONS = [
    { id: 'border_forest', n: B('Hutan Perbatasan', 'Border Forest'), d: B('Hutan tepi benteng yang masih relatif aman.', 'The woods by the fortress, still relatively safe.'), plv: 1, dur: 300,
      loot: { goldW: 30, exp: 25, stones: [1, 3], gifts: [1, 1], equip: 0 } },
    { id: 'ruined_city', n: B('Kota Runtuh', 'Ruined City'), d: B('Ibukota lama yang kini dipenuhi monster.', 'The old capital, now crawling with monsters.'), plv: 5, dur: 1800,
      loot: { goldW: 160, exp: 120, stones: [3, 8], crystals: [1, 2], gifts: [1, 2], equip: 0.15 } },
    { id: 'frozen_peak', n: B('Puncak Beku', 'Frozen Peak'), d: B('Pegunungan es tempat reruntuhan kuil cahaya.', 'Icy mountains hiding the ruins of a temple of light.'), plv: 12, dur: 7200,
      loot: { goldW: 500, exp: 400, tomes: [1, 2], crystals: [2, 4], gifts: [2, 3], equip: 0.3 } },
    { id: 'abyss_rift', n: B('Jurang Abis', 'Abyss Gorge'), d: B('Rift terbuka yang mengeluarkan artefak dan bahaya.', 'An open rift that leaks artifacts and dangers alike.'), plv: 20, dur: 28800,
      loot: { goldW: 1600, exp: 1200, tickets: [20, 40], crystals: [2, 5], tomes: [1, 3], cores: [1, 1], gifts: [3, 4], equip: 0.45 } }
  ];
  D.EXPLORE_SLOTS = 2;

  /* Endless Tower: floor n -> wave-equivalent difficulty = n * mult; guards cycle */
  D.TOWER = {
    mult: 2.4,
    guards: 3,
    modifiers: [
      { id: 0, n: B('Amarah Musuh', 'Enemy Fury'), d: B('ATK musuh +30%.', 'Enemy ATK +30%.'), atk: 0.3 },
      { id: 1, n: B('Biji Darah', 'Vital Bloom'), d: B('HP musuh +50%.', 'Enemy HP +50%.'), hp: 0.5 },
      { id: 2, n: B('Kaki Cepat', 'Swift Feet'), d: B('Kecepatan musuh +30%.', 'Enemy speed +30%.'), spd: 0.3 },
      { id: 3, n: B('Zirah Baja', 'Iron Plating'), d: B('DEF musuh +50%.', 'Enemy DEF +50%.'), def: 0.5 },
      { id: 4, n: B('Kutukan Sembuh', 'Healing Curse'), d: B('Penyembuhan hero -40%.', 'Hero healing -40%.'), heal: -0.4 },
      { id: 5, n: B('Tanpa Modifikasi', 'Unmodified'), d: B('Lantai penuh. Tidak ada modifikasi.', 'Full floor. No modifiers.'), none: true }
    ],
    floorWave: function (n) { return Math.max(1, Math.round(n * D.TOWER.mult)); },
    reward: function (n) {
      var r = { tickets: 5 + n, stones: n };
      if (n % 5 === 0) r.crystals = 2 + Math.floor(n / 10);
      if (n % 10 === 0) r.cores = 1 + Math.floor(n / 20);
      return r;
    }
  };

  /* Boss Challenge */
  D.BOSS_CH = {
    attemptsPerDay: 5,
    tierScale: 1.32,           // difficulty multiplier per tier
    baseWave: 20,              // tier 1 difficulty is equivalent to wave 20
    reward: function (tier, def) {
      return { cores: (def.cores || 1) + Math.floor(tier / 2), tickets: 20 + 10 * tier, goldW: 60 * tier, stones: 5 * tier, equip: true };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
