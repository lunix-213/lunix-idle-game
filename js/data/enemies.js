/* Enemies and bosses. Multipliers are relative to the wave-scaled base stats.
   traits: split | poison | steal | charge | ghost | ranged | slam | enrage | hex | drain | fly */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var D = LX.D = LX.D || {};
  var B = function (id, en) { return { id: id, en: en }; };

  D.ENEMIES = [
    { id: 'slime', name: B('Slime Beracun', 'Toxic Slime'), min: 1, hp: 0.8, atk: 0.7, def: 0.3, spd: 0.7, gold: 1.0, exp: 1.0, size: 0.7, elem: 'nature',
      traits: { split: { count: 2, mult: 0.45 } },
      desc: B('Membelah menjadi dua slime kecil saat mati.', 'Splits into two small slimes on death.') },
    { id: 'goblin', name: B('Goblin Penyembelih', 'Goblin Cutthroat'), min: 1, hp: 0.9, atk: 1.0, def: 0.5, spd: 1.15, gold: 1.1, exp: 1.0, size: 0.85, elem: 'neutral',
      traits: {},
      desc: B('Cepat, lemah, dan selalu datang berkelompok.', 'Fast, weak and always in groups.') },
    { id: 'skeleton', name: B('Prajurit Kerangka', 'Skeleton Warrior'), min: 2, hp: 1.1, atk: 1.0, def: 1.0, spd: 0.9, gold: 1.2, exp: 1.1, size: 1.0, elem: 'dark',
      traits: {},
      desc: B('Tulang bangkit dengan pedang berkarat.', 'Risen bones with a rusted sword.') },
    { id: 'zombie', name: B('Zombie Wabah', 'Plague Zombie'), min: 3, hp: 1.6, atk: 0.9, def: 0.6, spd: 0.55, gold: 1.3, exp: 1.2, size: 1.0, elem: 'dark',
      traits: { poison: { pct: 20, dur: 3 } },
      desc: B('Cocoknya meracuni hero selama 3 detik.', 'Its claws poison heroes for 3 seconds.') },
    { id: 'bandit', name: B('Perampok', 'Bandit Raider'), min: 4, hp: 1.0, atk: 1.1, def: 0.6, spd: 1.2, gold: 1.8, exp: 1.1, size: 1.0, elem: 'neutral',
      traits: { steal: { pct: 0.01 } },
      desc: B('Mencuri gold setiap kali menghantam benteng.', 'Steals gold whenever it hits the fortress.') },
    { id: 'orc', name: B('Brute Orc', 'Orc Brute'), min: 6, hp: 1.9, atk: 1.4, def: 0.9, spd: 0.75, gold: 1.6, exp: 1.4, size: 1.25, elem: 'fire',
      traits: {},
      desc: B('Hantaman berat dengan HP tebal.', 'Heavy blows and thick HP.') },
    { id: 'werewolf', name: B('Werewolf Pemburu', 'Werewolf Stalker'), min: 9, hp: 1.0, atk: 1.2, def: 0.4, spd: 1.6, gold: 1.5, exp: 1.4, size: 1.05, elem: 'nature',
      traits: { charge: { every: 4, dist: 6 } },
      desc: B('Melompat cepat ke depan setiap 4 detik.', 'Lunges forward every 4 seconds.') },
    { id: 'ghost', name: B('Hantu Menangis', 'Wailing Ghost'), min: 11, hp: 0.9, atk: 1.0, def: 0, spd: 0.9, gold: 1.4, exp: 1.4, size: 1.1, elem: 'dark',
      traits: { ghost: { resist: 0.5 } },
      desc: B('Melewati hero, tahan 50% terhadap damage fisik.', 'Passes through heroes; resists 50% of physical damage.') },
    { id: 'dark_knight', name: B('Ksatria Terjatuh', 'Fallen Knight'), min: 13, hp: 2.2, atk: 1.2, def: 2.2, spd: 0.8, gold: 2.0, exp: 1.6, size: 1.15, elem: 'dark',
      traits: {},
      desc: B('Zirah gelap yang menahan serangan lemah.', 'Dark armor that shrugs off weak hits.') },
    { id: 'demon', name: B('Iblis Kecil', 'Hellspawn Imp'), min: 16, hp: 0.8, atk: 1.2, def: 0.5, spd: 1.0, gold: 1.5, exp: 1.5, size: 0.8, elem: 'fire',
      traits: { ranged: { range: 14, cd: 2.0 } },
      desc: B('Melempar bola api dari kejauhan.', 'Throws fireballs from a distance.') },
    { id: 'wraith', name: B('Wajib Kengerian', 'Dread Wraith'), min: 19, hp: 1.2, atk: 1.3, def: 0.3, spd: 0.9, gold: 1.8, exp: 1.7, size: 1.15, elem: 'dark',
      traits: { ranged: { range: 16, cd: 2.5 }, drain: 0.5, hex: { pct: 15, dur: 3 } },
      desc: B('Menyerap HP hero dan melemahkan serangan mereka.', 'Drains hero HP and weakens their attacks.') },
    { id: 'giant', name: B('Raksasa Bukit', 'Hill Giant'), min: 23, hp: 3.2, atk: 1.6, def: 1.4, spd: 0.5, gold: 2.8, exp: 2.2, size: 1.7, elem: 'neutral',
      traits: { slam: { every: 5, pct: 80 } },
      desc: B('Hantaman tanah menyakitkan seluruh barisan depan.', 'Ground slams hurt the whole front line.') },
    { id: 'mutant', name: B('Mutant Aberran', 'Aberrant Mutant'), min: 27, hp: 2.4, atk: 1.1, def: 1.0, spd: 0.85, gold: 2.2, exp: 2.0, size: 1.3, elem: 'nature',
      traits: { enrage: { perHit: 3, max: 60 } },
      desc: B('Makin sering dipukul, makin kuat.', 'The more it is hit, the stronger it gets.') },
    { id: 'abyssal', name: B('Horor Abis', 'Abyssal Horror'), min: 32, hp: 2.6, atk: 1.4, def: 1.2, spd: 0.6, gold: 2.6, exp: 2.3, size: 1.3, elem: 'dark',
      traits: { ranged: { range: 20, cd: 3.0 }, hex: { pct: 25, dur: 4 } },
      desc: B('Bol kosong yang mengutuk para hero.', 'Void bolts that curse heroes.') },
    { id: 'dragon', name: B('Anak Naga', 'Dragon Whelp'), min: 38, hp: 1.8, atk: 1.5, def: 1.0, spd: 1.1, gold: 3.0, exp: 2.5, size: 1.2, elem: 'fire',
      traits: { fly: true, ranged: { range: 18, cd: 2.2 } },
      desc: B('Terbang: tidak bisa dijangkau serangan jarak dekat.', 'Flying: out of reach of melee attacks.') }
  ];

  /* Bosses: index in this list = order of appearance (every 20 waves, then cycling with scaling) */
  D.BOSSES = [
    { id: 'goblin_king', name: B('Raja Goblin', 'Goblin King'), hp: 130, atk: 1.7, def: 1.5, spd: 0.6, gold: 25, exp: 20, size: 2.2, elem: 'neutral', cores: 1,
      phases: [
        { above: 0.7, specials: [{ type: 'summon', unit: 'goblin', count: 3, every: 6 }] },
        { above: 0.35, specials: [{ type: 'summon', unit: 'goblin', count: 3, every: 6 }, { type: 'slam', pct: 80, every: 7 }] },
        { above: 0, specials: [{ type: 'frenzy', atk: 40, aspd: 40, once: true }, { type: 'slam', pct: 110, every: 6 }] }
      ],
      desc: B('Memanggil pengikut dan menghantam tanah saat terpojok.', 'Summons minions and slams the ground when cornered.') },
    { id: 'ancient_lich', name: B('Lich Kuno', 'Ancient Lich'), hp: 150, atk: 1.9, def: 1.3, spd: 0.5, gold: 30, exp: 24, size: 2.3, elem: 'dark', cores: 1,
      traits: { ranged: { range: 24, cd: 2.6 } },
      phases: [
        { above: 0.7, specials: [{ type: 'summon', unit: 'skeleton', count: 3, every: 8 }] },
        { above: 0.35, specials: [{ type: 'summon', unit: 'skeleton', count: 3, every: 8 }, { type: 'nova', pct: 100, every: 9 }] },
        { above: 0, specials: [{ type: 'curse', pct: 30, once: true }, { type: 'nova', pct: 140, every: 7 }] }
      ],
      desc: B('Membangkitkan kerangka dan melepaskan nova kematian.', 'Raises skeletons and unleashes death novas.') },
    { id: 'demon_lord', name: B('Raja Iblis', 'Demon Lord'), hp: 170, atk: 2.0, def: 1.4, spd: 0.65, gold: 36, exp: 28, size: 2.6, elem: 'fire', cores: 2,
      phases: [
        { above: 0.7, specials: [{ type: 'rain', count: 4, pct: 60, dur: 3, every: 7 }] },
        { above: 0.35, specials: [{ type: 'rain', count: 6, pct: 80, dur: 3, every: 6 }, { type: 'summon', unit: 'demon', count: 2, every: 9 }] },
        { above: 0, specials: [{ type: 'frenzy', atk: 50, aspd: 50, once: true }, { type: 'rain', count: 8, pct: 100, dur: 3, every: 5 }] }
      ],
      desc: B('Hujan api neraka dan amaran akhir yang mematikan.', 'Hellfire rain and a deadly final wrath.') },
    { id: 'colossal_titan', name: B('Titan Kolosal', 'Colossal Titan'), hp: 200, atk: 2.2, def: 2.0, spd: 0.4, gold: 44, exp: 34, size: 3.2, elem: 'neutral', cores: 2,
      phases: [
        { above: 0.7, specials: [{ type: 'stomp', pct: 60, every: 8 }] },
        { above: 0.35, specials: [{ type: 'stomp', pct: 80, every: 7 }, { type: 'shield', pct: 15, every: 10 }] },
        { above: 0, specials: [{ type: 'stomp', pct: 110, every: 5 }] }
      ],
      desc: B('Injakannya menghantam semua hero dan kulit batunya mengeras.', 'Its stomp hits every hero and its stone skin hardens.') },
    { id: 'abyss_dragon', name: B('Naga Abis', 'Abyss Dragon'), hp: 220, atk: 2.1, def: 1.5, spd: 0.6, gold: 40, exp: 32, size: 2.6, elem: 'dark', cores: 2,
      traits: { meleeResist: 0.2 },
      phases: [
        { above: 0.7, specials: [{ type: 'breath', pct: 90, count: 3, healBan: 50, every: 7 }] },
        { above: 0.35, specials: [{ type: 'breath', pct: 120, count: 3, healBan: 50, every: 6 }, { type: 'summon', unit: 'wraith', count: 2, every: 10 }] },
        { above: 0, specials: [{ type: 'frenzy', atk: 30, aspd: 60, once: true }, { type: 'breath', pct: 160, count: 4, healBan: 60, every: 4 }] }
      ],
      desc: B('Napas kosong yang menutup penyembuhan dan merobek barisan.', 'Void breath that seals healing and shreds the line.') },
    { id: 'ancient_dragon', name: B('Naga Kuno', 'Ancient Dragon'), hp: 250, atk: 2.3, def: 1.8, spd: 0.55, gold: 50, exp: 38, size: 2.8, elem: 'fire', cores: 3,
      phases: [
        { above: 0.7, specials: [{ type: 'rain', count: 5, pct: 70, dur: 3, every: 7 }] },
        { above: 0.35, specials: [{ type: 'rain', count: 6, pct: 90, dur: 3, every: 6 }, { type: 'slam', pct: 100, every: 8 }] },
        { above: 0, specials: [{ type: 'nova', pct: 150, every: 10 }, { type: 'rain', count: 8, pct: 110, dur: 3, every: 5 }] }
      ],
      desc: B('Naga emas dengan amarah kuno yang membakar langit.', 'A golden dragon whose ancient wrath sets the sky alight.') },
    { id: 'world_destroyer', name: B('Perusak Dunia', 'World Destroyer'), hp: 300, atk: 2.6, def: 2.4, spd: 0.5, gold: 70, exp: 50, size: 3.2, elem: 'dark', cores: 5,
      phases: [
        { above: 0.7, specials: [{ type: 'wallcrush', pct: 120, wall: 8, every: 9 }] },
        { above: 0.35, specials: [{ type: 'wallcrush', pct: 140, wall: 10, every: 8 }, { type: 'summon', unit: 'abyssal', count: 2, every: 11 }] },
        { above: 0, specials: [{ type: 'frenzy', atk: 60, aspd: 50, once: true }, { type: 'nova', pct: 170, every: 7 }] }
      ],
      desc: B('Bilah yang membelah dunia dan menghancurkan benteng.', 'A blade that splits the world and crushes the fortress.') }
  ];
  D.ENEMY_BY_ID = {};
  D.ENEMIES.forEach(function (e) { D.ENEMY_BY_ID[e.id] = e; });
  D.BOSSES.forEach(function (b) { D.ENEMY_BY_ID[b.id] = b; b.isBoss = true; });
  D.ENEMIES.forEach(function (e) { e.isBoss = false; });
  D.bossForWave = function (n) { var i = Math.floor(n / D.BAL.ENEMY.bossEvery) - 1; return D.BOSSES[((i % D.BOSSES.length) + D.BOSSES.length) % D.BOSSES.length]; };
  D.bossRank = function (n) { return Math.floor(n / D.BAL.ENEMY.bossEvery) - 1; }; // 0 first cycle, 1 second...
})(typeof window !== 'undefined' ? window : globalThis);
