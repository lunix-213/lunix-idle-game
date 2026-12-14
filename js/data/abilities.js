/* Roguelite run abilities: 44 abilities in 4 rarities + 10 evolutions.
   eff: key -> per-level values (index 0 = level 1). Descriptions use {key} placeholders.
   tags: 'ranged' / 'melee' restrict the offer to teams with that attack style. */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var D = LX.D = LX.D || {};
  var B = function (id, en) { return { id: id, en: en }; };

  D.AB_RARITY = [
    { name: B('Umum', 'Common'), color: '#9fd0ff' },
    { name: B('Langka', 'Rare'), color: '#b36bff' },
    { name: B('Epik', 'Epic'), color: '#ffb545' },
    { name: B('Legendaris', 'Legendary'), color: '#ff4d6d' }
  ];

  D.ABILITIES = [
    /* ---- common ---- */
    { id: 'might', n: B('Kekuatan', 'Might'), d: B('ATK seluruh tim +{atk}%.', 'Team ATK +{atk}%.'), icon: 'sword', rar: 1, max: 5, eff: { atk: [10, 20, 30, 40, 50] } },
    { id: 'vitality', n: B('Vitalitas', 'Vitality'), d: B('HP seluruh tim +{hp}%.', 'Team Max HP +{hp}%.'), icon: 'heart', rar: 1, max: 5, eff: { hp: [12, 24, 36, 48, 60] } },
    { id: 'ironhide', n: B('Kulit Baja', 'Iron Hide'), d: B('DEF seluruh tim +{def}%.', 'Team DEF +{def}%.'), icon: 'shield', rar: 1, max: 5, eff: { def: [15, 30, 45, 60, 75] } },
    { id: 'haste', n: B('Kecepatan Serang', 'Attack Speed'), d: B('Attack Speed tim +{aspd}%.', 'Team Attack Speed +{aspd}%.'), icon: 'wind', rar: 1, max: 5, eff: { aspd: [8, 16, 24, 32, 40] } },
    { id: 'focus', n: B('Fokus', 'Focus'), d: B('CRIT Rate +{crit}%.', 'CRIT Rate +{crit}%.'), icon: 'target', rar: 1, max: 5, eff: { crit: [4, 8, 12, 16, 20] } },
    { id: 'savagery', n: B('Kebrutalan', 'Savagery'), d: B('CRIT DMG +{critDmg}%.', 'CRIT DMG +{critDmg}%.'), icon: 'fist', rar: 1, max: 5, eff: { critDmg: [20, 40, 60, 80, 100] } },
    { id: 'swift', n: B('Langkah Cepat', 'Swift Step'), d: B('SPD +{spd}%.', 'SPD +{spd}%.'), icon: 'boot', rar: 1, max: 3, eff: { spd: [10, 20, 30] } },
    { id: 'reach', n: B('Jangkauan Panjang', 'Long Reach'), d: B('Jangkauan serangan +{range}%.', 'Attack range +{range}%.'), icon: 'bow', rar: 1, max: 3, eff: { range: [10, 20, 30] } },
    { id: 'insight', n: B('Wawasan', 'Insight'), d: B('Cooldown skill -{cdr}%.', 'Skill cooldown -{cdr}%.'), icon: 'book', rar: 1, max: 3, eff: { cdr: [8, 16, 24] } },
    { id: 'greed', n: B('Keserakahan', 'Greed'), d: B('Gold dari musuh +{gold}%.', 'Gold from enemies +{gold}%.'), icon: 'coin', rar: 1, max: 3, eff: { gold: [20, 40, 60] } },
    { id: 'wisdom', n: B('Kebijaksanaan', 'Wisdom'), d: B('EXP dari musuh +{exp}%.', 'EXP from enemies +{exp}%.'), icon: 'star', rar: 1, max: 3, eff: { exp: [20, 40, 60] } },
    /* ---- rare ---- */
    { id: 'lifesteal', n: B('Lifesteal', 'Lifesteal'), d: B('Seluruh tim menyerap {lifesteal}% damage sebagai HP.', 'The whole team lifesteals {lifesteal}% of damage dealt.'), icon: 'drop', rar: 2, max: 3, eff: { lifesteal: [4, 7, 10] } },
    { id: 'regen', n: B('Regenerasi HP', 'HP Regeneration'), d: B('Pulihkan {regen}% HP Maks per detik.', 'Regenerate {regen}% Max HP per second.'), icon: 'cross', rar: 2, max: 3, eff: { regen: [1, 1.5, 2] } },
    { id: 'doubleProj', n: B('Proyektil Ganda', 'Double Projectile'), d: B('Hero jarak jauh menembak +{extraProj} proyektil (50% damage).', 'Ranged heroes fire +{extraProj} projectiles (50% damage).'), icon: 'gem', rar: 2, max: 3, tags: 'ranged', eff: { extraProj: [1, 2, 3] } },
    { id: 'chainLight', n: B('Petir Berantai', 'Chain Lightning'), d: B('{chain}% peluang serangan menyambar {chainJumps} musuh lain ({chainPct}% damage).', '{chain}% chance for attacks to arc to {chainJumps} other enemies ({chainPct}% damage).'), icon: 'bolt', rar: 2, max: 3, eff: { chain: [12, 18, 24], chainPct: [60, 70, 80], chainJumps: [3, 3, 4] } },
    { id: 'flameExpl', n: B('Ledakan Api', 'Flame Explosion'), d: B('{explode}% peluang serangan meledak ({explodePct}% damage area).', '{explode}% chance for attacks to explode ({explodePct}% area damage).'), icon: 'flame', rar: 2, max: 3, eff: { explode: [10, 15, 20], explodePct: [70, 85, 100] } },
    { id: 'iceNova', n: B('Nova Es', 'Ice Nova'), d: B('Setiap {novaEvery} d: ledakan es {novaPct}% damage, melambatkan musuh {novaSlow}% selama 2 d.', 'Every {novaEvery}s: ice blast for {novaPct}% damage, slowing enemies {novaSlow}% for 2s.'), icon: 'snow', rar: 2, max: 3, eff: { novaEvery: [5, 4, 3], novaPct: [60, 80, 100], novaSlow: [30, 35, 40] } },
    { id: 'shadowClone', n: B('Klon Bayangan', 'Shadow Clone'), d: B('Setiap {cloneEvery} d muncul klon yang bertarung selama {cloneTtl} d.', 'Every {cloneEvery}s a clone appears and fights for {cloneTtl}s.'), icon: 'ghost', rar: 2, max: 3, eff: { cloneEvery: [12, 10, 8], cloneTtl: [8, 9, 10] } },
    { id: 'familiar', n: B('Panggil Akrab', 'Summon Familiar'), d: B('Akrab maksimal {familiarMax} melindungi barisan (umur {familiarTtl} d).', 'Up to {familiarMax} familiars guard the line (lifetime {familiarTtl}s).'), icon: 'moon', rar: 2, max: 3, eff: { familiarMax: [1, 2, 3], familiarTtl: [12, 12, 12] } },
    { id: 'holyProt', n: B('Perlindungan Suci', 'Holy Protection'), d: B('Setiap 8 d: perisai {holyPct}% HP Maks untuk seluruh tim.', 'Every 8s: a {holyPct}% Max HP shield covers the whole team.'), icon: 'sun', rar: 2, max: 3, eff: { holyEvery: [8, 8, 8], holyPct: [10, 15, 20] } },
    { id: 'berserkM', n: B('Mode Buas', 'Berserk Mode'), d: B('Di bawah 40% HP: ATK +{berserkAtk}%, Attack Speed +{berserkAspd}%.', 'Below 40% HP: ATK +{berserkAtk}%, Attack Speed +{berserkAspd}%.'), icon: 'fist', rar: 2, max: 3, eff: { berserkAtk: [20, 35, 50], berserkAspd: [15, 25, 35] } },
    { id: 'pierce', n: B('Tembusan', 'Piercing Shot'), d: B('Proyektil menembus +{pierce} musuh tambahan.', 'Projectiles pierce {pierce} extra enemies.'), icon: 'arrow', rar: 2, max: 2, tags: 'ranged', eff: { pierce: [1, 2] } },
    { id: 'twin', n: B('Pukulan Kembar', 'Twin Strike'), d: B('{twin}% peluang hero jarak dekat menyerang dua kali.', '{twin}% chance for melee heroes to strike twice.'), icon: 'dagger', rar: 2, max: 3, tags: 'melee', eff: { twin: [15, 22, 30] } },
    { id: 'thorns', n: B('Duri', 'Thorns'), d: B('Memantulkan {thorns}% damage masuk ke penyerang.', 'Reflects {thorns}% of incoming damage to attackers.'), icon: 'ring', rar: 2, max: 3, eff: { thorns: [20, 30, 40] } },
    { id: 'executioner', n: B('Algojo', 'Executioner'), d: B('+{execute}% damage terhadap musuh di bawah 30% HP.', '+{execute}% damage to enemies under 30% HP.'), icon: 'skull', rar: 2, max: 3, eff: { execute: [25, 40, 55] } },
    { id: 'adrenaline', n: B('Adrenalin', 'Adrenaline'), d: B('Setiap kill: Attack Speed +{adrenaline}% (maks {adrenalineMax} tumpuk, 4 d).', 'On kill: Attack Speed +{adrenaline}% (max {adrenalineMax} stacks, 4s).'), icon: 'bolt', rar: 2, max: 3, eff: { adrenaline: [3, 4, 5], adrenalineMax: [10, 10, 12] } },
    { id: 'frostbite', n: B('Frostbite', 'Frostbite'), d: B('Serangan memperlambat target {frostbite}%.', 'Attacks slow their target by {frostbite}%.'), icon: 'snow', rar: 2, max: 2, eff: { frostbite: [12, 20] } },
    { id: 'venom', n: B('Racun', 'Venom'), d: B('Serangan meracuni: {venom}% damage selama 3 d.', 'Attacks poison for {venom}% damage over 3s.'), icon: 'drop', rar: 2, max: 3, eff: { venom: [30, 45, 60], venomDur: [3, 3, 3] } },
    { id: 'overcharge', n: B('Overcharge', 'Overcharge'), d: B('Damage skill +{skillPow}%.', 'Skill damage +{skillPow}%.'), icon: 'atom', rar: 2, max: 3, eff: { skillPow: [25, 40, 55] } },
    { id: 'bulwark', n: B('Benteng Diri', 'Bulwark'), d: B('Reduksi damage diterima {dmgRed}%.', 'Incoming damage reduced by {dmgRed}%.'), icon: 'tower', rar: 2, max: 3, eff: { dmgRed: [8, 14, 20] } },
    /* ---- epic ---- */
    { id: 'meteor', n: B('Meteor', 'Meteor Strike'), d: B('Setiap {meteorEvery} d: {meteorCount} meteor ({meteorPct}% damage area).', 'Every {meteorEvery}s: {meteorCount} meteors ({meteorPct}% area damage).'), icon: 'meteor', rar: 3, max: 3, eff: { meteorEvery: [7, 6, 5], meteorPct: [150, 170, 190], meteorCount: [1, 2, 3] } },
    { id: 'bladestorm', n: B('Badai Bilah', 'Bladestorm'), d: B('Setiap 6 d hero jarak dekat menebas area {bladestormPct}% damage.', 'Every 6s melee heroes whirl for {bladestormPct}% area damage.'), icon: 'tornado', rar: 3, max: 3, tags: 'melee', eff: { bladestormPct: [100, 140, 180] } },
    { id: 'storm', n: B('Badai Petir', 'Lightning Storm'), d: B('Setiap 8 d: petir menyambar {stormCount} musuh ({stormPct}% damage).', 'Every 8s: lightning strikes {stormCount} enemies ({stormPct}% damage).'), icon: 'storm', rar: 3, max: 3, eff: { stormPct: [120, 150, 180], stormCount: [6, 7, 8] } },
    { id: 'rally', n: B('Seruan Perang', 'Rally'), d: B('Di awal setiap gelombang: ATK tim +{rally}% selama 10 d.', 'At the start of each wave: team ATK +{rally}% for 10s.'), icon: 'crown', rar: 3, max: 3, eff: { rally: [20, 30, 40] } },
    { id: 'fortressOv', n: B('Overdrive Benteng', 'Fortress Overdrive'), d: B('Damage menara benteng +{towerDmg}%.', 'Fortress tower damage +{towerDmg}%.'), icon: 'tower', rar: 3, max: 3, eff: { towerDmg: [40, 60, 80] } },
    { id: 'secondWind', n: B('Nyawa Kedua', 'Second Wind'), d: B('Setiap gelombang, {secondWind}x hero selamat dari serangan maut dengan 30% HP.', 'Each wave, heroes survive a lethal blow {secondWind}x with 30% HP.'), icon: 'phoenix', rar: 3, max: 3, eff: { secondWind: [1, 2, 3] } },
    { id: 'warcry', n: B('Teriakan Perang', 'War Cry'), d: B('Setiap kill: ATK tim +{warcry}% (maks {warcryMax} tumpuk, 5 d).', 'On kill: team ATK +{warcry}% (max {warcryMax} stacks, 5s).'), icon: 'flag', rar: 3, max: 3, eff: { warcry: [2, 2.5, 3], warcryMax: [15, 15, 20] } },
    { id: 'timewarp', n: B('Lengkutan Waktu', 'Time Warp'), d: B('{timewarp}% peluang menyerang mengreset cooldown skill.', '{timewarp}% chance for an attack to reset skill cooldowns.'), icon: 'clock', rar: 3, max: 2, eff: { timewarp: [5, 10] } },
    { id: 'echo', n: B('Gema', 'Echo'), d: B('Skill dilempar ulang sekali dengan 60% efek.', 'Skills cast a second time at 60% effect.'), icon: 'echo', rar: 3, max: 1, eff: { echo: [1] } },
    { id: 'starfall', n: B('Jatuh Bintang', 'Starfall'), d: B('Setiap 10 d: {starfallCount} bintang jatuh ({starfallPct}% damage).', 'Every 10s: {starfallCount} stars fall ({starfallPct}% damage).'), icon: 'star', rar: 3, max: 3, eff: { starfallPct: [130, 160, 190], starfallCount: [5, 6, 7] } },
    /* ---- legendary ---- */
    { id: 'dragonWrath', n: B('Amarah Naga', "Dragon's Wrath"), d: B('Setiap 15 d: napas naga melanda seluruh medan ({dragonPct}% damage).', 'Every 15s: dragon breath sweeps the whole field ({dragonPct}% damage).'), icon: 'wing', rar: 4, max: 1, eff: { dragonPct: [250] } },
    { id: 'apocalypse', n: B('Kiamat', 'Apocalypse'), d: B('Setiap 20 d: {apocPct}% damage ke semua musuh.', 'Every 20s: {apocPct}% damage to every enemy.'), icon: 'void', rar: 4, max: 1, eff: { apocPct: [400] } },
    { id: 'immortal', n: B('Keabadian', 'Immortality'), d: B('Regen 3%/d dan reduksi damage 15%.', 'Regenerate 3% HP/s and take 15% less damage.'), icon: 'cross', rar: 4, max: 1, eff: { regen: [3], dmgRed: [15] } },
    { id: 'infinity', n: B('Ketakterhinggaan', 'Infinity'), d: B('ATK +25% dan Attack Speed +25%.', 'ATK +25% and Attack Speed +25%.'), icon: 'atom', rar: 4, max: 1, eff: { atk: [25], aspd: [25] } },
    /* hidden: granted when every other ability is already maxed (value = 2% per level, unlimited) */
    { id: 'overflow', hidden: true, n: B('Limpahan Kekuatan', 'Overflowing Power'), d: B('ATK & HP +2% per tumpuk (tanpa batas).', 'ATK & HP +2% per stack (unbounded).'), icon: 'star', rar: 1, max: 9999, eff: { atk: [2], hp: [2] } },
    /* ---- evolutions (require a combination; replace the components) ---- */
    { id: 'stormBarrage', evo: true, n: B('Barisan Badai', 'Storm Barrage'), d: B('Proyektil +3 dan setiap proyektil menyambar 2 musuh lain ({chainPct}% damage).', '+3 projectiles and every projectile arcs to 2 other enemies ({chainPct}% damage).'), icon: 'storm', rar: 4, max: 3,
      requires: { doubleProj: 2, chainLight: 1 }, eff: { extraProj: [3, 4, 5], chain: [100, 100, 100], chainPct: [80, 100, 120], chainJumps: [2, 2, 3] } },
    { id: 'thermalShock', evo: true, n: B('Guncangan Termal', 'Thermal Shock'), d: B('{explode}% peluang ledakan {explodePct}% damage yang membekukan musuh {freezeDur} d.', '{explode}% chance for an explosion dealing {explodePct}% damage that freezes enemies for {freezeDur}s.'), icon: 'flame', rar: 4, max: 3,
      requires: { flameExpl: 2, iceNova: 1 }, eff: { explode: [25, 30, 35], explodePct: [150, 180, 210], freezeDur: [1.5, 1.5, 2] } },
    { id: 'vampiric', evo: true, n: B('Vitalitas Vampir', 'Vampiric Vitality'), d: B('Lifesteal {lifesteal}% dan regen {regen}% HP/d.', 'Lifesteal {lifesteal}% and regenerate {regen}% HP/s.'), icon: 'drop', rar: 4, max: 3,
      requires: { lifesteal: 2, regen: 1 }, eff: { lifesteal: [12, 15, 18], regen: [3, 4, 5] } },
    { id: 'legionNight', evo: true, n: B('Legiun Malam', 'Legion of Night'), d: B('Klon tiap {cloneEvery} d (umur {cloneTtl} d) memperoleh Mode Buas; ATK tim +{atk}%.', 'Clones every {cloneEvery}s (lifetime {cloneTtl}s) gain Berserk Mode; team ATK +{atk}%.'), icon: 'ghost', rar: 4, max: 3,
      requires: { shadowClone: 2, berserkM: 1 }, eff: { cloneEvery: [6, 5, 4], cloneTtl: [10, 11, 12], cloneBerserk: [1], atk: [15, 20, 25] } },
    { id: 'reaper', evo: true, n: B('Presisi Algojo', "Reaper's Precision"), d: B('CRIT Rate +{crit}%, CRIT DMG +{critDmg}%; setiap krit memulihkan tim {critHeal}% HP Maks.', 'CRIT Rate +{crit}%, CRIT DMG +{critDmg}%; every crit heals the team for {critHeal}% Max HP.'), icon: 'skull', rar: 4, max: 3,
      requires: { focus: 2, savagery: 2 }, eff: { crit: [15, 20, 25], critDmg: [80, 110, 140], critHeal: [2, 3, 4] } },
    { id: 'armageddon', evo: true, n: B('Armageddon', 'Armageddon'), d: B('Setiap {meteorEvery} d: {meteorCount} meteor ({meteorPct}% damage) yang meninggalkan api 3 d.', 'Every {meteorEvery}s: {meteorCount} meteors ({meteorPct}% damage) that leave burning ground for 3s.'), icon: 'meteor', rar: 4, max: 3,
      requires: { meteor: 2, flameExpl: 1 }, eff: { meteorEvery: [4, 3.5, 3], meteorPct: [300, 350, 400], meteorCount: [3, 4, 5], meteorBurn: [60, 80, 100] } },
    { id: 'guardianSpirit', evo: true, n: B('Roh Penjaga', 'Guardian Spirit'), d: B('Akrab maksimal {familiarMax} (umur {familiarTtl} d); setiap 6 d perisai tim {holyPct}% HP Maks.', 'Up to {familiarMax} familiars (lifetime {familiarTtl}s); every 6s the team gains a {holyPct}% Max HP shield.'), icon: 'sun', rar: 4, max: 3,
      requires: { familiar: 2, holyProt: 1 }, eff: { familiarMax: [2, 3, 4], familiarTtl: [18, 20, 24], holyEvery: [6, 6, 6], holyPct: [15, 20, 25] } },
    { id: 'bloodFrenzy', evo: true, n: B('Gila Darah', 'Blood Frenzy'), d: B('Attack Speed +{aspd}%; di bawah 50% HP: lifesteal {bloodLifesteal}% dan Attack Speed +{bloodAspd}%.', 'Attack Speed +{aspd}%; below 50% HP: lifesteal {bloodLifesteal}% and Attack Speed +{bloodAspd}%.'), icon: 'fist', rar: 4, max: 3,
      requires: { berserkM: 2, haste: 2 }, eff: { aspd: [25, 30, 35], bloodLifesteal: [15, 18, 20], bloodAspd: [40, 50, 60] } },
    { id: 'titanHold', evo: true, n: B('Cengkeraman Titan', "Titan's Hold"), d: B('DEF +{def}%, reduksi damage {dmgRed}%, pantulan {thorns}% damage.', 'DEF +{def}%, damage reduction {dmgRed}%, reflect {thorns}% damage.'), icon: 'shield', rar: 4, max: 3,
      requires: { bulwark: 2, ironhide: 2 }, eff: { def: [60, 80, 100], dmgRed: [15, 20, 25], thorns: [25, 30, 35] } },
    { id: 'overclock', evo: true, n: B('Overclock', 'Overclock'), d: B('Damage menara +{towerDmg}% dan Attack Speed menara +{towerAspd}%.', 'Tower damage +{towerDmg}% and tower Attack Speed +{towerAspd}%.'), icon: 'gear', rar: 4, max: 3,
      requires: { fortressOv: 2, timewarp: 1 }, eff: { towerDmg: [80, 110, 140], towerAspd: [30, 40, 50] } }
  ];
  D.AB_BY_ID = {};
  D.ABILITIES.forEach(function (a) { D.AB_BY_ID[a.id] = a; });
  D.EVOLUTIONS = D.ABILITIES.filter(function (a) { return a.evo; });
  D.AB_BASE = D.ABILITIES.filter(function (a) { return !a.evo && !a.hidden; });

  /* description with the placeholders resolved for a given level */
  D.abDesc = function (a, lv) {
    var s = LX.L(a.d), k;
    for (k in a.eff) {
      var v = a.eff[k][Math.min(lv, a.eff[k].length) - 1];
      s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), (Math.round(v * 10) / 10).toString());
    }
    return s;
  };
  D.abValue = function (a, key, lv) { var arr = a.eff[key]; return arr ? arr[Math.min(lv, arr.length) - 1] : 0; };
})(typeof window !== 'undefined' ? window : globalThis);
