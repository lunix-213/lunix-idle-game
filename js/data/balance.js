/* Balance + shared tables. Every tunable number lives here so the game can be
   re-balanced without touching system code. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var D = LX.D = LX.D || {};
  var B = function (id, en) { return { id: id, en: en }; };

  D.BAL = {
    /* --- heroes --- */
    HERO: {
      baseHp: 620, baseAtk: 32, baseDef: 12, baseSpd: 100, baseCrit: 0.05, baseCritDmg: 1.5,
      levelGrowth: 1.065,        // multiplicative stats per level (keeps scaling open-ended)
      starMult: 0.08,           // +8% stats per star above 1
      ascMult: 0.15,            // +15% stats per ascension tier
      weaponMult: 0.03,         // +3% ATK per weapon refinement level
      affinityMult: 0.015,      // +1.5% stats per affinity level (0-10)
      playerMult: 0.005,        // +0.5% per player level
      expBase: 12, expGrowth: 1.07,    // EXP needed for the next level
      levelCapBase: 30,                      // level cap = 30 x star x (1 + ascension); unlimited at 6 stars + ascension 6
      starShards: [1, 2, 3, 4, 5],            // shards for star -> star+1 (index = star-1), max star 6
      starGold: function (star) { return 400 * Math.pow(2, star - 1); },   // gold paid on top of the shards
      shardPerDupe: 1,
      dupeGold: [200, 400, 800, 1600, 3200, 6400],
      skillMax: 10, skillTomeCost: function (lv) { return lv; }, // tomes for the next skill level
      skillGrowth: 0.12,        // +12% effect per skill level
      weaponMax: 10, weaponCost: function (lv) { return 20 + lv * 15; }, // enhance stones
      ascCrystal: [10, 20, 40, 80, 150, 250, 400], // crystals for tier -> tier+1
      ascBossCore: [0, 0, 1, 2, 3, 5, 8],            // boss cores required
      ascMax: 6,
      talentPerAsc: 2, talentPerStar: 1, talentMaxLv: 5, talentRespecGold: 5000,
      affinityNeed: function (lv) { return 100 * (lv + 1); }, // points to go from lv -> lv+1
      affinityMax: 10,
      bondAtk: 0.08, bondHp: 0.08
    },
    /* --- enemies --- */
    ENEMY: {
      hpBase: 46, atkBase: 9, defBase: 2, spdBase: 6.5,
      hpGrowth: 1.082, atkGrowth: 1.062, defGrowth: 1.06,
      goldBase: 3, goldGrowth: 1.05, expBase: 4, expGrowth: 1.06,
      eliteHp: 7, eliteAtk: 1.35, eliteGold: 6, eliteExp: 5,
      bossHp: 34, bossAtk: 1.7, bossGold: 25, bossExp: 20,
      bossEvery: 20, eliteEvery: 5,
      waveCount: function (n) { return Math.min(8 + Math.floor(n * 1.4), 46); },
      waveInterval: function (n) { return Math.max(0.35, 1.0 - n * 0.004); },
      interWaveDelay: 3.2,
      zoneWaves: [1, 26, 51, 76, 101, 151]
    },
    /* --- damage --- */
    DEF_K: 2.0,                 // reduction = DEF / (DEF + ATK * K)
    ADV: 1.25, DISADV: 0.85,    // elemental multipliers
    BOSS_STUN_RESIST: 0.75,
    /* --- battle field (world units, 100 wide) --- */
    FIELD: { wallX: 96, spawnX: -5, frontX: [73, 77, 81], backX: [85, 88, 91, 94], meleeRange: 3.4, meleeReach: 1.7, rows: [0.42, 0.62, 0.82] },
    /* --- player --- */
    PLAYER: { expBase: 40, expGrowth: 1.22, expShare: 1, unlock: { fortress: 1, gacha: 1, equipment: 1, tower: 3, enhance: 4, exploration: 5, talents: 7, research: 8, boss: 10, ascension: 6 } },
    /* affinity gifts: points per gift (raised by the Hero Residence bonus) */
    GIFTS: { flower: 10, sweet: 30, charm: 80 },
    /* --- roguelite run --- */
    RUN: { expPerKill: 1, levelExp: function (lv) { return 6 + lv * 3; }, pickRarity: [62, 27, 9, 2], maxLevel: 999 },
    /* --- offline --- */
    OFFLINE: { minSeconds: 60, efficiency: 0.5, capChoices: [2, 8, 24, 72], maxItems: 50 },
    /* --- fortress --- */
    START: { gold: 500, heroExp: 200, tickets: 10000, stones: 20, crystals: 5, tomes: 3 },
    EQUIP_DROP: { base: 0.22, perWave: 0.0015, max: 0.6 }
  };

  /* rarities: index 0..5 */
  D.RARITY = [
    { id: 'common',    idn: 'Common',    en: 'Common',    color: '#9aa3b2', mult: 0.78, subs: 1, sell: 40 },
    { id: 'uncommon',  idn: 'Uncommon',  en: 'Uncommon',  color: '#4fd07a', mult: 0.88, subs: 2, sell: 120 },
    { id: 'rare',      idn: 'Rare',      en: 'Rare',      color: '#4aa8ff', mult: 1.00, subs: 2, sell: 400 },
    { id: 'epic',      idn: 'Epic',      en: 'Epic',      color: '#b36bff', mult: 1.14, subs: 3, sell: 1500 },
    { id: 'legendary', idn: 'Legendary', en: 'Legendary', color: '#ffb545', mult: 1.30, subs: 3, sell: 6000 },
    { id: 'mythic',    idn: 'Mythic',    en: 'Mythic',    color: '#ff4d6d', mult: 1.50, subs: 4, sell: 25000 }
  ];
  D.rarName = function (i) { return LX.L({ id: D.RARITY[i].idn, en: D.RARITY[i].en }); };

  /* elements and the advantage wheel: fire>nature>water>fire, thunder>dark>light>thunder */
  D.ELEM = {
    fire:    { strong: 'nature', weak: 'water',   color: '#ff6b4a', name: B('Api', 'Fire') },
    water:   { strong: 'fire',    weak: 'nature', color: '#4ab8ff', name: B('Air', 'Water') },
    nature:  { strong: 'water',   weak: 'fire',   color: '#5bd67a', name: B('Alam', 'Nature') },
    thunder: { strong: 'dark',    weak: 'light', color: '#ffe14a', name: B('Petir', 'Thunder') },
    light:   { strong: 'thunder', weak: 'dark',   color: '#fff2b0', name: B('Terang', 'Light') },
    dark:    { strong: 'light',   weak: 'thunder', color: '#b46bff', name: B('Gelap', 'Dark') },
    neutral: { strong: null,      weak: null,     color: '#d8dbe6', name: B('Netral', 'Neutral') }
  };
  D.elemMult = function (atkElem, defElem) {
    var e = D.ELEM[atkElem]; if (!e || !defElem) return 1;
    if (e.strong === defElem) return D.BAL.ADV;
    if (e.weak === defElem) return D.BAL.DISADV;
    return 1;
  };
  D.elemColor = function (id) { return (D.ELEM[id] || D.ELEM.neutral).color; };

  /* archetypes: base stat multipliers, attack style */
  D.ARCH = {
    swordsman:   { hp: 1.15, atk: 1.10, def: 1.10, spd: 105, crit: 0.07, critDmg: 1.50, aspd: 1.10, range: 3.4,  type: 'melee',  dmg: 'phys',  name: B('Pendekar Pedang', 'Swordsman'),  weapon: 'sword' },
    knight:      { hp: 1.70, atk: 0.75, def: 1.90, spd: 90,  crit: 0.03, critDmg: 1.50, aspd: 0.80, range: 3.4,  type: 'melee',  dmg: 'phys',  name: B('Ksatria', 'Knight'),           weapon: 'sword' },
    paladin:     { hp: 1.60, atk: 0.85, def: 1.60, spd: 95,  crit: 0.04, critDmg: 1.50, aspd: 0.85, range: 3.4,  type: 'melee',  dmg: 'phys',  name: B('Paladin', 'Paladin'),           weapon: 'hammer' },
    berserker:   { hp: 1.25, atk: 1.35, def: 0.80, spd: 110, crit: 0.10, critDmg: 1.55, aspd: 1.15, range: 3.6,  type: 'melee',  dmg: 'phys',  name: B('Pendekar Buas', 'Berserker'),    weapon: 'axe' },
    assassin:    { hp: 0.80, atk: 1.30, def: 0.70, spd: 140, crit: 0.18, critDmg: 1.70, aspd: 1.35, range: 3.4,  type: 'melee',  dmg: 'phys',  name: B('Pembunuh Bayangan', 'Assassin'), weapon: 'dagger' },
    archer:      { hp: 0.80, atk: 1.20, def: 0.60, spd: 115, crit: 0.10, critDmg: 1.55, aspd: 1.40, range: 34,   type: 'ranged', dmg: 'phys',  name: B('Pemanah', 'Archer'),            weapon: 'bow' },
    gunner:      { hp: 0.85, atk: 1.25, def: 0.65, spd: 110, crit: 0.08, critDmg: 1.55, aspd: 1.25, range: 36,   type: 'ranged', dmg: 'phys',  name: B('Penembak', 'Gunner'),           weapon: 'gun' },
    mage:        { hp: 0.70, atk: 1.55, def: 0.50, spd: 100, crit: 0.06, critDmg: 1.50, aspd: 0.90, range: 30,   type: 'ranged', dmg: 'magic', name: B('Penyihir', 'Mage'),              weapon: 'staff' },
    elementalist:{ hp: 0.65, atk: 1.65, def: 0.45, spd: 100, crit: 0.07, critDmg: 1.50, aspd: 0.85, range: 30,   type: 'ranged', dmg: 'magic', name: B('Elemenalis', 'Elementalist'),      weapon: 'orb' },
    necromancer: { hp: 0.75, atk: 1.00, def: 0.55, spd: 100, crit: 0.05, critDmg: 1.50, aspd: 0.90, range: 28,   type: 'ranged', dmg: 'magic', name: B('Penghidup Mayat', 'Necromancer'), weapon: 'scythe' },
    summoner:    { hp: 0.80, atk: 0.90, def: 0.60, spd: 100, crit: 0.05, critDmg: 1.50, aspd: 0.90, range: 28,   type: 'ranged', dmg: 'magic', name: B('Pemanggil', 'Summoner'),         weapon: 'horn' },
    healer:      { hp: 0.90, atk: 0.75, def: 0.70, spd: 105, crit: 0.05, critDmg: 1.50, aspd: 1.00, range: 26,   type: 'ranged', dmg: 'magic', name: B('Penyembuh', 'Healer'),           weapon: 'staff' },
    priest:      { hp: 0.85, atk: 0.80, def: 0.70, spd: 100, crit: 0.05, critDmg: 1.50, aspd: 0.90, range: 26,   type: 'ranged', dmg: 'magic', name: B('Pendeta', 'Priest'),             weapon: 'staff' },
    dark_knight: { hp: 1.50, atk: 1.15, def: 1.40, spd: 95,  crit: 0.08, critDmg: 1.55, aspd: 0.95, range: 3.6,  type: 'melee',  dmg: 'phys',  name: B('Ksatria Kegelapan', 'Dark Knight'), weapon: 'greatsword' },
    spearman:    { hp: 1.10, atk: 1.20, def: 1.00, spd: 115, crit: 0.09, critDmg: 1.50, aspd: 1.10, range: 5.2,  type: 'melee',  dmg: 'phys',  name: B('Pembelah Tombak', 'Spearman'), weapon: 'spear' },
    dual_blade:  { hp: 0.90, atk: 0.95, def: 0.80, spd: 125, crit: 0.12, critDmg: 1.55, aspd: 1.60, range: 3.4,  type: 'melee',  dmg: 'phys',  name: B('Dua Bilah', 'Dual Blade'),     weapon: 'dual' },
    mechanic:    { hp: 0.95, atk: 1.10, def: 0.80, spd: 105, crit: 0.07, critDmg: 1.50, aspd: 1.00, range: 24,   type: 'ranged', dmg: 'phys',  name: B('Mekanik', 'Mechanic'),          weapon: 'gear' },
    artificer:   { hp: 0.90, atk: 1.05, def: 0.75, spd: 105, crit: 0.07, critDmg: 1.50, aspd: 1.00, range: 24,   type: 'ranged', dmg: 'magic', name: B('Artifier', 'Artificer'),        weapon: 'rune' }
  };
  D.ARCH_ORDER = ['swordsman', 'knight', 'paladin', 'berserker', 'assassin', 'archer', 'gunner', 'mage', 'elementalist', 'necromancer', 'summoner', 'healer', 'priest', 'dark_knight', 'spearman', 'dual_blade', 'mechanic', 'artificer'];
  D.archName = function (id) { return LX.L(D.ARCH[id].name); };

  /* stat labels used by equipment, talents and the stat panel */
  D.STAT = {
    hp: B('HP', 'HP'), hpPct: B('% HP', '% HP'), atk: B('ATK', 'ATK'), atkPct: B('% ATK', '% ATK'), def: B('DEF', 'DEF'), defPct: B('% DEF', '% DEF'),
    spd: B('SPD', 'SPD'), crit: B('CRIT Rate', 'CRIT Rate'), critDmg: B('CRIT DMG', 'CRIT DMG'), aspd: B('Attack Speed', 'Attack Speed'),
    range: B('Jangkauan', 'Range'), lifesteal: B('Lifesteal', 'Lifesteal'), elemDmg: B('Damage Elemen', 'Element DMG'), cdr: B('Cooldown', 'Cooldown'),
    dmgRed: B('Reduksi Damage', 'Damage Reduction'), healPow: B('Kekuatan Heal', 'Healing Power'), goldFind: B('Perolehan Gold', 'Gold Find'), expGain: B('EXP', 'EXP')
  };
  D.statName = function (k) { return LX.L(D.STAT[k] || B(k, k)); };
})(typeof window !== 'undefined' ? window : globalThis);
