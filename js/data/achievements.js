/* Achievements: 7 categories. metric = key in D.METRIC (function of state), goal = target value. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var D = LX.D = LX.D || {};
  var B = function (id, en) { return { id: id, en: en }; };

  D.ACH_CATS = [
    { id: 'combat', name: B('Pencapaian Pertempuran', 'Combat Achievements'), icon: 'sword' },
    { id: 'collection', name: B('Koleksi Hero', 'Hero Collection'), icon: 'gem' },
    { id: 'fortress', name: B('Pembangunan Benteng', 'Fortress Development'), icon: 'tower' },
    { id: 'boss', name: B('Pembunuh Bos', 'Boss Slayer'), icon: 'skull' },
    { id: 'progression', name: B('Progresi', 'Progression'), icon: 'star' },
    { id: 'exploration', name: B('Eksplorasi', 'Exploration'), icon: 'compass' },
    { id: 'hidden', name: B('Pencapaian Tersembunyi', 'Hidden Achievements'), icon: 'eye' }
  ];

  /* metric functions receive the whole save state */
  D.METRIC = {
    kills: function (s) { return s.stats.kills; },
    crits: function (s) { return s.stats.crits; },
    waves: function (s) { return s.stats.waves; },
    bestRun: function (s) { return s.stats.bestRun; },
    bosses: function (s) { return s.stats.bosses; },
    boss: function (s, id) { return (s.bestiary[id] || {}).kills || 0; },
    heroes: function (s) { return Object.keys(s.heroes).length; },
    archetypes: function (s) { var seen = {}; Object.keys(s.heroes).forEach(function (h) { seen[D.HERO_BY_ID[h].arch] = 1; }); return Object.keys(seen).length; },
    topRarity: function (s) { var m = 0; Object.keys(s.heroes).forEach(function (h) { m = Math.max(m, D.HERO_BY_ID[h].rar); }); return m; },
    stars: function (s) { var m = 0; Object.keys(s.heroes).forEach(function (h) { m = Math.max(m, s.heroes[h].star); }); return m; },
    asc: function (s) { var m = 0; Object.keys(s.heroes).forEach(function (h) { m = Math.max(m, s.heroes[h].asc); }); return m; },
    affinity: function (s) { var m = 0; Object.keys(s.heroes).forEach(function (h) { m = Math.max(m, s.heroes[h].aff); }); return m; },
    upgrades: function (s) { return s.stats.facUpgrades; },
    castle: function (s) { return s.fortress.castle; },
    research: function (s) { var t = 0; Object.keys(s.fortress.techs).forEach(function (k) { t += s.fortress.techs[k]; }); return t; },
    playerLv: function (s) { return LX.Stats.playerLevel(s.player.exp).level; },
    wave: function (s) { return s.run.highestWave; },
    tower: function (s) { return s.tower.highest; },
    enhanced: function (s) { return s.stats.enhMax; },
    pulls: function (s) { return s.stats.pulls; },
    explorations: function (s) { return s.stats.explorations; },
    deaths: function (s) { return s.stats.defeats; },
    gold: function (s) { return s.stats.goldEarned; },
    ticketsSpent: function (s) { return s.stats.ticketsSpent; },
    offlineHours: function (s) { return s.stats.offlineBest / 3600; },
    playHours: function (s) { return s.stats.playtime / 3600; },
    lowWall: function (s) { return s.stats.lowWallWins; },
    bossWins: function (s) { return s.stats.bossWins; },
    mythic: function (s) { return s.stats.mythics; },
    evolutions: function (s) { return s.stats.evolutions; }
  };

  var T = function (n) { return { tickets: n }; };
  D.ACHIEVEMENTS = [
    /* combat */
    { id: 'c1', cat: 'combat', n: B('Pembantaian Pertama', 'First Blood'), d: B('Kalahkan 10 monster.', 'Defeat 10 monsters.'), m: 'kills', g: 10, pts: 5, r: T(10) },
    { id: 'c2', cat: 'combat', n: B('Pemburu', 'Hunter'), d: B('Kalahkan 1.000 monster.', 'Defeat 1,000 monsters.'), m: 'kills', g: 1000, pts: 10, r: T(50) },
    { id: 'c3', cat: 'combat', n: B('Penjaga Umat', 'Guardian of Mankind'), d: B('Kalahkan 10.000 monster.', 'Defeat 10,000 monsters.'), m: 'kills', g: 10000, pts: 20, r: { tickets: 200, avatar: 'av_lion' } },
    { id: 'c4', cat: 'combat', n: B('Legion Penghancur', 'Destroyer Legion'), d: B('Kalahkan 100.000 monster.', 'Defeat 100,000 monsters.'), m: 'kills', g: 100000, pts: 50, r: { tickets: 1000, title: 't_slayer' } },
    { id: 'c5', cat: 'combat', n: B('Krit Beruntun', 'Critical Cascade'), d: B('Lakukan 500 serangan krit.', 'Land 500 critical hits.'), m: 'crits', g: 500, pts: 10, r: T(30) },
    { id: 'c6', cat: 'combat', n: B('Penjelajah Gelombang', 'Wave Voyager'), d: B('Selesaikan 100 gelombang.', 'Clear 100 waves.'), m: 'waves', g: 100, pts: 15, r: T(50) },
    { id: 'c7', cat: 'combat', n: B('Tak Terbantahkan', 'Unstoppable'), d: B('Selesaikan 25 gelombang dalam satu run.', 'Clear 25 waves in a single run.'), m: 'bestRun', g: 25, pts: 15, r: T(75) },
    { id: 'c8', cat: 'combat', n: B('Pemburu Tenaga', 'Stormcaller'), d: B('Evolusikan 5 ability dalam satu permainan.', 'Evolve abilities 5 times.'), m: 'evolutions', g: 5, pts: 20, r: { tickets: 100, border: 'b_aurora' } },
    /* collection */
    { id: 'h1', cat: 'collection', n: B('Rekrut Pertama', 'First Recruit'), d: B('Miliki 2 hero.', 'Own 2 heroes.'), m: 'heroes', g: 2, pts: 5, r: T(20) },
    { id: 'h2', cat: 'collection', n: B('Tim Lengkap', 'Full Team'), d: B('Miliki 10 hero.', 'Own 10 heroes.'), m: 'heroes', g: 10, pts: 10, r: T(50) },
    { id: 'h3', cat: 'collection', n: B('Kolektor', 'Collector'), d: B('Miliki 25 hero.', 'Own 25 heroes.'), m: 'heroes', g: 25, pts: 20, r: { tickets: 100, border: 'b_violet' } },
    { id: 'h4', cat: 'collection', n: B('Arkais', 'Archetypes'), d: B('Miliki minimal 1 hero dari setiap arketipe (18).', 'Own at least one hero of every archetype (18).'), m: 'archetypes', g: 18, pts: 25, r: { tickets: 150, title: 't_archivist' } },
    { id: 'h5', cat: 'collection', n: B('Sang Legendaris', 'The Legendary'), d: B('Dapatkan hero rarity Legendary.', 'Obtain a Legendary hero.'), m: 'topRarity', g: 4, pts: 15, r: T(100) },
    { id: 'h6', cat: 'collection', n: B('Mitologi', 'Mythology'), d: B('Dapatkan hero rarity Mythic.', 'Obtain a Mythic hero.'), m: 'topRarity', g: 5, pts: 30, r: { tickets: 300, border: 'b_gold' } },
    { id: 'h7', cat: 'collection', n: B('Bintang Naik', 'Rising Star'), d: B('Naikkan seorang hero ke bintang 3.', 'Raise a hero to 3 stars.'), m: 'stars', g: 3, pts: 10, r: T(60) },
    { id: 'h8', cat: 'collection', n: B('Naik Pangkat', 'Ascension'), d: B('Naikkan seorang hero ke Ascension tingkat 3.', 'Raise a hero to Ascension tier 3.'), m: 'asc', g: 3, pts: 20, r: T(80) },
    { id: 'h9', cat: 'collection', n: B('Sahabat Sejati', 'True Friend'), d: B('Capai Affinity level 10 dengan seorang hero.', 'Reach Affinity level 10 with a hero.'), m: 'affinity', g: 10, pts: 25, r: { tickets: 100, background: 'p_radiant' } },
    { id: 'h10', cat: 'collection', n: B('Koleksi Sempurna', 'Perfect Collection'), d: B('Miliki seluruh 54 hero.', 'Own all 54 heroes.'), m: 'heroes', g: D.HEROES.length, pts: 100, r: { tickets: 1000, title: 't_collector', border: 'b_void' } },
    /* fortress */
    { id: 'f1', cat: 'fortress', n: B('Pembangun', 'Builder'), d: B('Tingkatkan fasilitas 1 kali.', 'Upgrade a facility once.'), m: 'upgrades', g: 1, pts: 5, r: { tickets: 10, gold: 1000 } },
    { id: 'f2', cat: 'fortress', n: B('Arsitek', 'Architect'), d: B('Tingkatkan fasilitas 20 kali.', 'Upgrade facilities 20 times.'), m: 'upgrades', g: 20, pts: 15, r: T(50) },
    { id: 'f3', cat: 'fortress', n: B('Insinyur', 'Engineer'), d: B('Tingkatkan fasilitas 60 kali.', 'Upgrade facilities 60 times.'), m: 'upgrades', g: 60, pts: 30, r: T(120) },
    { id: 'f4', cat: 'fortress', n: B('Kastil Tinggi', 'High Castle'), d: B('Capai Kastil Utama level 10.', 'Reach Main Castle level 10.'), m: 'castle', g: 10, pts: 20, r: { tickets: 80, background: 'p_gale' } },
    { id: 'f5', cat: 'fortress', n: B('Kastil Agung', 'Grand Castle'), d: B('Capai Kastil Utama level 25.', 'Reach Main Castle level 25.'), m: 'castle', g: 25, pts: 40, r: { tickets: 200, title: 't_architect' } },
    { id: 'f6', cat: 'fortress', n: B('Peneliti', 'Researcher'), d: B('Selesaikan 5 level riset.', 'Complete 5 research levels.'), m: 'research', g: 5, pts: 15, r: T(60) },
    { id: 'f7', cat: 'fortress', n: B('Menguasai Riset', 'Research Master'), d: B('Selesaikan 30 level riset.', 'Complete 30 research levels.'), m: 'research', g: 30, pts: 35, r: { tickets: 150, border: 'b_platinum' } },
    /* boss */
    { id: 'b1', cat: 'boss', n: B('Pembunuh Bos Pertama', 'First Boss Slayer'), d: B('Kalahkan 1 bos.', 'Defeat a boss.'), m: 'bosses', g: 1, pts: 10, r: { tickets: 30, bossCore: 1 } },
    { id: 'b2', cat: 'boss', n: B('Pemburu Bos', 'Boss Hunter'), d: B('Kalahkan 10 bos.', 'Defeat 10 bosses.'), m: 'bosses', g: 10, pts: 20, r: T(80) },
    { id: 'b3', cat: 'boss', n: B('Penakluk', 'Conqueror'), d: B('Kalahkan 50 bos.', 'Defeat 50 bosses.'), m: 'bosses', g: 50, pts: 40, r: { tickets: 200, avatar: 'av_dragon' } },
    { id: 'b4', cat: 'boss', n: B('Raja Goblin Tumbang', 'The King Falls'), d: B('Kalahkan Raja Goblin.', 'Defeat the Goblin King.'), m: 'boss', a: 'goblin_king', g: 1, pts: 10, r: T(40) },
    { id: 'b5', cat: 'boss', n: B('Api Neraka Padam', 'Hellfire Extinguished'), d: B('Kalahkan Raja Iblis.', 'Defeat the Demon Lord.'), m: 'boss', a: 'demon_lord', g: 1, pts: 15, r: T(80) },
    { id: 'b6', cat: 'boss', n: B('Penjelajah Jurang', 'Rift Delver'), d: B('Kalahkan Naga Abis.', 'Defeat the Abyss Dragon.'), m: 'boss', a: 'abyss_dragon', g: 1, pts: 20, r: T(150) },
    { id: 'b7', cat: 'boss', n: B('Pembunuh Naga Kuno', 'Ancient Dragonslayer'), d: B('Kalahkan Naga Kuno.', 'Defeat the Ancient Dragon.'), m: 'boss', a: 'ancient_dragon', g: 1, pts: 30, r: { tickets: 250, avatar: 'av_phoenix' } },
    { id: 'b8', cat: 'boss', n: B('Penyelamat Dunia', 'Saviour of the World'), d: B('Kalahkan Perusak Dunia.', 'Defeat the World Destroyer.'), m: 'boss', a: 'world_destroyer', g: 1, pts: 60, r: { tickets: 500, title: 't_saviour' } },
    { id: 'b9', cat: 'boss', n: B('Tantangan Bos', 'Boss Challenger'), d: B('Menangkan 1 Tantangan Bos.', 'Win a Boss Challenge.'), m: 'bossWins', g: 1, pts: 10, r: T(50) },
    { id: 'b10', cat: 'boss', n: B('Legenda Tantangan', 'Challenge Legend'), d: B('Menangkan 25 Tantangan Bos.', 'Win 25 Boss Challenges.'), m: 'bossWins', g: 25, pts: 30, r: { tickets: 150, background: 'p_ember' } },
    /* progression */
    { id: 'p1', cat: 'progression', n: B('Komandan Muda', 'Young Commander'), d: B('Capai Level Pemain 5.', 'Reach Player Level 5.'), m: 'playerLv', g: 5, pts: 5, r: T(20) },
    { id: 'p2', cat: 'progression', n: B('Komandan Andal', 'Seasoned Commander'), d: B('Capai Level Pemain 10.', 'Reach Player Level 10.'), m: 'playerLv', g: 10, pts: 10, r: { tickets: 50, avatar: 'av_crown' } },
    { id: 'p3', cat: 'progression', n: B('Komandan Senior', 'Senior Commander'), d: B('Capai Level Pemain 25.', 'Reach Player Level 25.'), m: 'playerLv', g: 25, pts: 20, r: { tickets: 150, border: 'b_crimson' } },
    { id: 'p4', cat: 'progression', n: B('Panglima Agung', 'Grand Marshal'), d: B('Capai Level Pemain 50.', 'Reach Player Level 50.'), m: 'playerLv', g: 50, pts: 40, r: { tickets: 400, title: 't_marshal' } },
    { id: 'p5', cat: 'progression', n: B('Gelombang 10', 'Wave 10'), d: B('Capai gelombang 10.', 'Reach wave 10.'), m: 'wave', g: 10, pts: 5, r: T(20) },
    { id: 'p6', cat: 'progression', n: B('Gelombang 50', 'Wave 50'), d: B('Capai gelombang 50.', 'Reach wave 50.'), m: 'wave', g: 50, pts: 15, r: { tickets: 100, background: 'p_ember' } },
    { id: 'p7', cat: 'progression', n: B('Gelombang 100', 'Wave 100'), d: B('Capai gelombang 100.', 'Reach wave 100.'), m: 'wave', g: 100, pts: 30, r: { tickets: 500, title: 't_wave100' } },
    { id: 'p8', cat: 'progression', n: B('Gelombang 250', 'Wave 250'), d: B('Capai gelombang 250.', 'Reach wave 250.'), m: 'wave', g: 250, pts: 60, r: { tickets: 1500, background: 'p_void' } },
    { id: 'p9', cat: 'progression', n: B('Menara 10', 'Tower 10'), d: B('Selesaikan lantai 10 Menara Tanpa Akhir.', 'Clear floor 10 of the Endless Tower.'), m: 'tower', g: 10, pts: 10, r: T(60) },
    { id: 'p10', cat: 'progression', n: B('Menara 50', 'Tower 50'), d: B('Selesaikan lantai 50 Menara Tanpa Akhir.', 'Clear floor 50 of the Endless Tower.'), m: 'tower', g: 50, pts: 30, r: { tickets: 300, background: 'p_void' } },
    { id: 'p11', cat: 'progression', n: B('Perisai Sempurna', 'Master Smithing'), d: B('Enhance equipment sampai +10.', 'Enhance equipment to +10.'), m: 'enhanced', g: 10, pts: 15, r: T(80) },
    { id: 'p12', cat: 'progression', n: B('Pemilik Magis', 'Arcane Owner'), d: B('Lakukan 100 pull gacha.', 'Perform 100 gacha pulls.'), m: 'pulls', g: 100, pts: 10, r: T(100) },
    { id: 'p13', cat: 'progression', n: B('Ritual Pemanggilan', 'Grand Summoning'), d: B('Lakukan 1.000 pull gacha.', 'Perform 1,000 gacha pulls.'), m: 'pulls', g: 1000, pts: 30, r: T(400) },
    /* exploration */
    { id: 'e1', cat: 'exploration', n: B('Petualang', 'Adventurer'), d: B('Selesaikan 1 eksplorasi.', 'Complete an exploration.'), m: 'explorations', g: 1, pts: 5, r: T(20) },
    { id: 'e2', cat: 'exploration', n: B('Penjelajah', 'Explorer'), d: B('Selesaikan 10 eksplorasi.', 'Complete 10 explorations.'), m: 'explorations', g: 10, pts: 10, r: T(60) },
    { id: 'e3', cat: 'exploration', n: B('Penjelajah Sejati', 'True Explorer'), d: B('Selesaikan 50 eksplorasi.', 'Complete 50 explorations.'), m: 'explorations', g: 50, pts: 25, r: { tickets: 150, avatar: 'av_wolf' } },
    { id: 'e4', cat: 'exploration', n: B('Hutan Membara', 'Burning Woods'), d: B('Capai gelombang 26 (zona Hutan Bara).', 'Reach wave 26 (Ember Woods zone).'), m: 'wave', g: 26, pts: 10, r: T(30) },
    { id: 'e5', cat: 'exploration', n: B('Puncak Beku', 'Frozen Peak'), d: B('Capai gelombang 76 (zona Puncak Frostveil).', 'Reach wave 76 (Frostveil Peaks zone).'), m: 'wave', g: 76, pts: 20, r: { tickets: 100, background: 'p_tide' } },
    { id: 'e6', cat: 'exploration', n: B('Gerbang Abis', 'Abyss Gate'), d: B('Capai gelombang 101 (zona Rift Abis).', 'Reach wave 101 (Abyssal Rift zone).'), m: 'wave', g: 101, pts: 30, r: { tickets: 200, avatar: 'av_skull' } },
    { id: 'e7', cat: 'exploration', n: B('Tanah Naga', 'Dragon Land'), d: B('Capai gelombang 151 (zona Kaldera Naga).', 'Reach wave 151 (Dragon Caldera zone).'), m: 'wave', g: 151, pts: 40, r: { tickets: 400, background: 'p_ember' } },
    /* hidden */
    { id: 'x1', cat: 'hidden', n: B('Mati-Suria', 'Die Another Day'), d: B('Kalahkan benteng 10 kali.', 'Lose the fortress 10 times.'), m: 'deaths', g: 10, pts: 10, r: T(50), hidden: true },
    { id: 'x2', cat: 'hidden', n: B('Midas', 'Midas'), d: B('Hasilkan total 1.000.000 gold.', 'Earn 1,000,000 gold in total.'), m: 'gold', g: 1000000, pts: 15, r: T(100), hidden: true },
    { id: 'x3', cat: 'hidden', n: B('Pemboros Tiket', 'Ticket Spender'), d: B('Gunakan 9.000 tiket gacha.', 'Spend 9,000 gacha tickets.'), m: 'ticketsSpent', g: 9000, pts: 20, r: { tickets: 300, border: 'b_silver' }, hidden: true },
    { id: 'x4', cat: 'hidden', n: B('Tidur Nyenyak', 'Beauty Sleep'), d: B('Klaim reward offline minimal 8 jam.', 'Claim an offline reward of at least 8 hours.'), m: 'offlineHours', g: 8, pts: 15, r: T(80), hidden: true },
    { id: 'x5', cat: 'hidden', n: B('Selamat dari Maut', 'Against All Odds'), d: B('Menangkan gelombang dengan HP benteng di bawah 5%.', 'Win a wave with the fortress below 5% HP.'), m: 'lowWall', g: 1, pts: 15, r: T(100), hidden: true },
    { id: 'x6', cat: 'hidden', n: B('Beruntung', 'Lucky One'), d: B('Dapatkan hero Mythic dari gacha.', 'Pull a Mythic hero from the gacha.'), m: 'mythic', g: 1, pts: 20, r: { tickets: 200, avatar: 'av_moon' }, hidden: true },
    { id: 'x7', cat: 'hidden', n: B('Penghuni Benteng', 'Castle Dweller'), d: B('Bermain selama 10 jam.', 'Play for 10 hours.'), m: 'playHours', g: 10, pts: 20, r: { tickets: 150, avatar: 'av_lotus' }, hidden: true }
  ];
  D.ACH_BY_ID = {};
  D.ACHIEVEMENTS.forEach(function (a) { D.ACH_BY_ID[a.id] = a; });
})(typeof window !== 'undefined' ? window : globalThis);
