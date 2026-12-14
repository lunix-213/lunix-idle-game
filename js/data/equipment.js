/* Equipment: slots, stat tables, sets and the item generator rules. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var D = LX.D = LX.D || {};
  var B = function (id, en) { return { id: id, en: en }; };

  D.SLOTS = {
    weapon:    { name: B('Senjata', 'Weapon'),    noun: B('Pedang', 'Blade'),   main: ['atkPct'], icon: 'sword' },
    armor:     { name: B('Zirah', 'Armor'),      noun: B('Zirah', 'Mail'),     main: ['hpPct'],  icon: 'shield' },
    accessory: { name: B('Aksesoris', 'Accessory'), noun: B('Liontin', 'Charm'), main: ['crit', 'critDmg', 'aspd'], icon: 'gem' }
  };
  D.SLOT_ORDER = ['weapon', 'armor', 'accessory'];

  /* main stat: value at item level 1 before rarity multiplier, growth per item level */
  D.MAIN = {
    atkPct:   { base: 12, growth: 0.06 },
    hpPct:    { base: 15, growth: 0.06 },
    crit:     { base: 6,  growth: 0.03, max: 40 },
    critDmg:  { base: 14, growth: 0.06, max: 150 },
    aspd:     { base: 5,  growth: 0.025, max: 30 }
  };
  /* sub stats: [min,max] at item level 1, growth per item level, hard cap (same unit) */
  D.SUBS = {
    atkPct:   { r: [3, 6],   g: 0.12, cap: 60,   pct: true },
    hpPct:    { r: [4, 8],   g: 0.16, cap: 120,  pct: true },
    defPct:   { r: [4, 8],   g: 0.16, cap: 120,  pct: true },
    spd:      { r: [3, 6],   g: 0.10, cap: 80 },
    crit:     { r: [2, 4],   g: 0.04, cap: 25,   pct: true },
    critDmg:  { r: [4, 8],   g: 0.16, cap: 90,   pct: true },
    aspd:     { r: [2, 4],   g: 0.05, cap: 25,   pct: true },
    lifesteal:{ r: [1, 2],   g: 0.02, cap: 8,    pct: true },
    elemDmg:  { r: [3, 6],   g: 0.12, cap: 60,   pct: true }
  };
  D.SUB_KEYS = Object.keys(D.SUBS);
  D.RAR_MULT = [0.7, 0.85, 1.0, 1.2, 1.4, 1.65];
  D.RAR_PREFIX = [B('Usang', 'Worn'), B('Kokoh', 'Sturdy'), B('Langka', 'Rare'), B('Epik', 'Epic'), B('Legendaris', 'Legendary'), B('Mythic', 'Mythic')];
  D.ENH_MAX = 15;
  D.ENH_BONUS = 0.06;          // +6% of the main stat per enhancement level

  D.SETS = [
    { id: 'ember',   name: B('Bara', 'Ember'),        two: { atkPct: 10 },            three: { critDmg: 25 },           color: '#ff7a4a' },
    { id: 'tide',    name: B('Pasang', 'Tide'),       two: { hpPct: 12 },             three: { regen: 1 },              color: '#4ab8ff' },
    { id: 'gale',    name: B('Angin', 'Gale'),        two: { aspd: 8 },               three: { spd: 20, dodge: 8 },     color: '#8fe0c0' },
    { id: 'bastion', name: B('Benteng', 'Bastion'),   two: { defPct: 20 },            three: { dmgRed: 10 },            color: '#c9a45c' },
    { id: 'shadow',  name: B('Bayangan', 'Shadow'),   two: { crit: 8 },               three: { critDmg: 35 },           color: '#9b6bff' },
    { id: 'radiant', name: B('Cahaya', 'Radiant'),    two: { healPow: 15 },           three: { skillPow: 12, hpPct: 10 }, color: '#fff2b0' },
    { id: 'storm',   name: B('Badai', 'Storm'),       two: { skillPow: 12 },          three: { cdr: 10 },               color: '#ffe14a' },
    { id: 'void',    name: B('Kosong', 'Void'),       two: { lifesteal: 4 },          three: { atkPct: 15, elemDmg: 15 }, color: '#d64dff' }
  ];
  D.SET_BY_ID = {};
  D.SETS.forEach(function (s) { D.SET_BY_ID[s.id] = s; });

  D.equipName = function (it) {
    var lang = LX.I18N.lang, slot = D.SLOTS[it.slot], set = D.SET_BY_ID[it.set] || (it.set && D.SET_BY_ID[it.set.id]), setN = set ? LX.L(set.name) : '';
    return lang === 'en' ? LX.L(D.RAR_PREFIX[it.rar]) + ' ' + LX.L(slot.noun) + (setN ? ' of ' + setN : '')
                         : LX.L(slot.noun) + ' ' + LX.L(D.RAR_PREFIX[it.rar]) + (setN ? ' ' + setN : '');
  };
})(typeof window !== 'undefined' ? window : globalThis);
