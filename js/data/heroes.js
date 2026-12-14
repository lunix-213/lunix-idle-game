/* Hero roster: 54 heroes over 18 archetypes and 6 rarities.
   sk = active skill (type + params, pow in % of ATK, cd in seconds)
   pa = passive (type + v in percent points) */
(function (root) {
  'use strict';
  var LX = root.LX = root.LX || {};
  var D = LX.D = LX.D || {};
  var B = function (id, en) { return { id: id, en: en }; };
  var h = function (o) { return o; };

  D.HEROES = [
    /* ---------------- MYTHIC ---------------- */
    h({ id: 'seraphina', name: 'Seraphina Luciel', title: B('Santa Fajar', 'Saint of the Dawn'), arch: 'priest', elem: 'light', rar: 5,
      sk: { n: B('Suaka Suci', 'Holy Sanctuary'), t: 'sanctuary', pct: 150, regen: 4, dur: 6, cd: 14 },
      pa: { n: B('Berkah Fajar', 'Dawn Blessing'), t: 'auraAll', hp: 10, atk: 5 },
      bio: B('Santa fajar yang sinarnya menembus kabut apokaliptik.', 'The saint of dawn whose light pierces the apocalyptic mist.') }),
    h({ id: 'astrid', name: 'Astrid Valefar', title: B('Penjaga Sumpah Kirmizi', 'Crimson Oathkeeper'), arch: 'dark_knight', elem: 'dark', rar: 5,
      sk: { n: B('Tebasan Sumpah', 'Oathcleaver'), t: 'cleave', pow: 360, radius: 7, cd: 9 },
      pa: { n: B('Sumpah Darah', 'Blood Oath'), t: 'lifesteal', v: 12 },
      bio: B('Ksatria terakhir sumpah kirmizi; pedangnya menolak jatuh.', 'The last knight of the crimson oath; her blade refuses to fall.') }),
    h({ id: 'ignis', name: 'Ignis Vulkana', title: B('Ratu Bara', 'Ember Empress'), arch: 'elementalist', elem: 'fire', rar: 5,
      sk: { n: B('Hujan Meteor', 'Meteor Rain'), t: 'rain', pow: 180, count: 8, radius: 4, cd: 12 },
      pa: { n: B('Mahkota Bara', 'Crown of Embers'), t: 'burnOnHit', v: 25, dur: 4 },
      bio: B('Ratu bara yang lahir dari inti gunung berapi.', 'The ember empress born from the core of a volcano.') }),
    /* ---------------- LEGENDARY ---------------- */
    h({ id: 'luna', name: 'Luna Aurelia', title: B('Penjaga Gerbang Bintang', 'Star Gate Keeper'), arch: 'summoner', elem: 'light', rar: 4,
      sk: { n: B('Panggilan Bintang', 'Star Call'), t: 'summon', unit: 'star_spirit', count: 2, ttl: 14, cd: 13 },
      pa: { n: B('Cahaya Pendamping', 'Kindred Light'), t: 'aura', stat: 'aspd', v: 8 },
      bio: B("Penjaga gerbang bintang yang menjawab panggilan 'Lunix'.", "The star gate keeper who answers the call of 'Lunix'.") }),
    h({ id: 'kaelith', name: 'Kaelith Nightbane', title: B('Jarum Malam', 'Night Needle'), arch: 'assassin', elem: 'dark', rar: 4,
      sk: { n: B('Tikaman Bayangan', 'Shadow Stab'), t: 'execute', pow: 300, thresh: 0.35, bonus: 100, cd: 8 },
      pa: { n: B('Mata Suram', 'Grim Gaze'), t: 'critDmg', v: 50 },
      bio: B('Bilah bayangan yang kini menjual jasanya untuk umat manusia.', 'A shadow blade who now sells his craft to humanity.') }),
    h({ id: 'valeria', name: 'Valeria Eisenhart', title: B('Tembok Frost', 'Frost Bulwark'), arch: 'knight', elem: 'water', rar: 4,
      sk: { n: B('Benteng Es', 'Ice Bastion'), t: 'shield', pct: 25, dur: 5, cd: 12 },
      pa: { n: B('Duri Perisai', 'Shield Thorns'), t: 'thorns', v: 15 },
      bio: B('Kapten penjaga istana yang membawa perisai es ketika kerajaannya runtuh.', 'A palace guard captain bearing an ice shield since her kingdom fell.') }),
    h({ id: 'raiga', name: 'Raiga Tetsu', title: B('Tombak Badai', 'Storm Lance'), arch: 'spearman', elem: 'thunder', rar: 4,
      sk: { n: B('Tusukan Badai', 'Storm Thrust'), t: 'beam', pow: 210, cd: 8 },
      pa: { n: B('Guntur', 'Rumbling Thunder'), t: 'stunOnHit', v: 15, dur: 0.8 },
      bio: B('Penombak badai dari keluarga petir.', 'A storm lancer of the thunder clan.') }),
    h({ id: 'morwenna', name: 'Morwenna Ashvale', title: B('Pembisik Kubur', 'Grave Whisperer'), arch: 'necromancer', elem: 'dark', rar: 4,
      sk: { n: B('Angkat Kerangka', 'Raise Skeletons'), t: 'summon', unit: 'skeleton', count: 2, ttl: 12, cd: 11 },
      pa: { n: B('Kekuatan Panggilan', 'Summon Might'), t: 'summonPower', v: 30 },
      bio: B('Pembisik kubur yang membangkitkan tulang demi orang hidup.', 'A grave whisperer who raises bones for the living.') }),
    h({ id: 'elowen', name: 'Elowen Sylvara', title: B('Pelari Angin Pengadilan Sylvan', 'Sylvan Windrunner'), arch: 'archer', elem: 'nature', rar: 4,
      sk: { n: B('Hujan Panah', 'Arrow Rain'), t: 'volley', pow: 130, count: 7, cd: 9 },
      pa: { n: B('Mata Elang', 'Hawkeye'), t: 'pierceShot', v: 2 },
      bio: B('Pemanah tertua pengadilan sylvan; matanya tidak pernah meleset.', 'The eldest archer of the sylvan court; her aim never falters.') }),
    h({ id: 'aurelius', name: 'Aurelius Dawnblade', title: B('Ksatria Fajar', 'Knight of Dawn'), arch: 'paladin', elem: 'light', rar: 4,
      sk: { n: B('Rahmat Fajar', 'Dawn Grace'), t: 'healAll', pct: 120, cd: 11 },
      pa: { n: B('Panji Kemenangan', 'Banner of Victory'), t: 'aura', stat: 'atk', v: 8 },
      bio: B('Paladin cahaya yang memimpin sisa pasukan menuju fajar.', 'A paladin of light leading the remnant toward dawn.') }),
    /* ---------------- EPIC ---------------- */
    h({ id: 'akane', name: 'Akane Hozuki', title: B('Bilah Bunga Api', 'Blade of the Fire Blossom'), arch: 'swordsman', elem: 'fire', rar: 3,
      sk: { n: B('Tiga Tebasan Api', 'Triple Flame Slash'), t: 'dash', pow: 150, hits: 3, cd: 8 },
      pa: { n: B('Bunga Api', 'Fire Blossom'), t: 'burnOnHit', v: 20, dur: 3 },
      bio: B('Samurai kuil yang membawa pedang pusaka keluarganya.', 'A shrine samurai carrying her family\'s heirloom blade.') }),
    h({ id: 'gareth', name: 'Gareth Stonewall', title: B('Tembok Hidup', 'Living Wall'), arch: 'knight', elem: 'nature', rar: 3,
      sk: { n: B('Perisai Gempa', 'Quake Guard'), t: 'stun', pow: 120, radius: 5, dur: 1.5, cd: 11 },
      pa: { n: B('Benteng Daging', 'Flesh Bastion'), t: 'block', v: 22 },
      bio: B('Prajurit veteran yang tidak pernah mundur selangkah pun dari gerbang.', 'A veteran who has never taken a step back from the gate.') }),
    h({ id: 'mira', name: 'Mira Suncaller', title: B('Palu Fajar', 'Hammer of Dawn'), arch: 'paladin', elem: 'fire', rar: 3,
      sk: { n: B('Pukulan Surya', 'Sun Strike'), t: 'stun', pow: 180, radius: 4, dur: 1.2, cd: 10 },
      pa: { n: B('Keriangan Suci', 'Holy Cheer'), t: 'healOnCrit', v: 3 },
      bio: B('Biarawati muda yang menganggap setiap pertarungan sebagai pesta.', 'A young cleric who treats every fight like a festival.') }),
    h({ id: 'grom', name: 'Grom Bloodfang', title: B('Amarah Utara', 'Rage of the North'), arch: 'berserker', elem: 'fire', rar: 3,
      sk: { n: B('Badai Kapak', 'Axe Storm'), t: 'cleave', pow: 300, radius: 6, cd: 9 },
      pa: { n: B('Darah Panas', 'Hot Blood'), t: 'enrage', v: 3 },
      bio: B('Berasal dari tanah utara, ia tertawa saat badai mendekat.', 'From the northlands, he laughs as the storm closes in.') }),
    h({ id: 'suzu', name: 'Suzu Kagemori', title: B('Jarum Senyap', 'Silent Needle'), arch: 'assassin', elem: 'nature', rar: 3,
      sk: { n: B('Racun Jarum', 'Poison Needle'), t: 'dot', pow: 160, dur: 5, cd: 8 },
      pa: { n: B('Langkah Bayangan', 'Shadow Step'), t: 'dodge', v: 15 },
      bio: B('Kunoichi hutan bambu yang bergerak tanpa suara.', 'A bamboo-grove kunoichi who moves without sound.') }),
    h({ id: 'reina', name: 'Reina Bolt', title: B('Pistolera Rel', 'Gunslinger of the Rails'), arch: 'gunner', elem: 'thunder', rar: 3,
      sk: { n: B('Tembakan Cepat', 'Rapid Fire'), t: 'burstFire', pow: 110, count: 6, cd: 9 },
      pa: { n: B('Dua Laras', 'Twin Barrels'), t: 'multishot', v: 20 },
      bio: B('Pistolera rel kereta yang mengejar hadiah dan petir.', 'A rail gunslinger chasing bounties and thunder.') }),
    h({ id: 'celestine', name: 'Celestine Vael', title: B('Keajaiban Arcane', 'Arcane Prodigy'), arch: 'mage', elem: 'thunder', rar: 3,
      sk: { n: B('Rantai Kilat', 'Chain Lightning'), t: 'chain', pow: 220, jumps: 4, cd: 9 },
      pa: { n: B('Buku Sihir Hidup', 'Living Grimoire'), t: 'skillPow', v: 15 },
      bio: B('Prodigy akademi sihir yang lulus sebelum usia sepuluh tahun.', 'An arcane academy prodigy who graduated before turning ten.') }),
    h({ id: 'yuki', name: 'Yuki Fubuki', title: B('Penenun Es', 'Frostweaver'), arch: 'elementalist', elem: 'water', rar: 3,
      sk: { n: B('Nova Es', 'Ice Nova'), t: 'nova', pow: 220, radius: 9, slow: 40, dur: 3, cd: 10 },
      pa: { n: B('Gigitan Beku', 'Frostbite'), t: 'frostbite', v: 15 },
      bio: B('Elementalis es yang menari di tengah badai salju.', 'An ice elementalist dancing in the heart of a blizzard.') }),
    h({ id: 'vesper', name: 'Vesper Malachai', title: B('Lonceng Kesyirikan', 'Bell of Heresy'), arch: 'priest', elem: 'dark', rar: 3,
      sk: { n: B('Kutukan Lonceng', 'Bell Curse'), t: 'curse', pow: 100, pct: 25, dur: 6, cd: 12 },
      pa: { n: B('Api Kelam', 'Umbral Flame'), t: 'magicPen', v: 15 },
      bio: B('Pendeta kesyirikan yang membunyikan lonceng untuk yang terlupakan.', 'A heretic priest ringing the bell for the forgotten.') }),
    h({ id: 'varg', name: 'Varg Duskblade', title: B('Pengkhianat Takhta', 'Oathbreaker'), arch: 'dark_knight', elem: 'dark', rar: 3,
      sk: { n: B('Hantaman Pengkhianat', 'Oathbreaker Slam'), t: 'stun', pow: 180, radius: 5, dur: 1.2, cd: 10 },
      pa: { n: B('Luka Lama', 'Old Wound'), t: 'atkPct', v: 12 },
      bio: B('Pengkhianat takhta yang mencari penebusan di garis depan.', 'A throne oathbreaker seeking redemption on the front line.') }),
    h({ id: 'mirella', name: 'Mirella Wavecrest', title: B('Penombak Ombak', 'Tide Piercer'), arch: 'spearman', elem: 'water', rar: 3,
      sk: { n: B('Siklus Ombak', 'Wave Cycle'), t: 'cleave', pow: 240, radius: 5, cd: 9 },
      pa: { n: B('Pasang Surut', 'Ebb and Flow'), t: 'hpRegen', v: 0.6 },
      bio: B('Penombak ombak dari kerajaan pulau yang tenggelam.', 'A wave piercer from a sunken island kingdom.') }),
    h({ id: 'rin', name: 'Rin Hayate', title: B('Tari Guntur', 'Thunder Dance'), arch: 'dual_blade', elem: 'thunder', rar: 3,
      sk: { n: B('Lima Tebasan Guntur', 'Five Thunder Cuts'), t: 'dash', pow: 110, hits: 5, cd: 8 },
      pa: { n: B('Angin Cepat', 'Swift Wind'), t: 'aspd', v: 15 },
      bio: B('Pemain dua pedang tercepat di akademi kota tinggi.', 'The fastest twin-blade in the high city academy.') }),
    h({ id: 'cordelia', name: 'Cordelia Vex', title: B('Ratu Gudang Senjata', 'Arsenal Queen'), arch: 'mechanic', elem: 'thunder', rar: 3,
      sk: { n: B('Menara Otomatis', 'Auto Turret'), t: 'turret', ttl: 12, pow: 80, cd: 14 },
      pa: { n: B('Jejak Presisi', 'Precision Touch'), t: 'critDmg', v: 25 },
      bio: B('Insinyur kepala bengkel benteng.', 'The head engineer of the fortress workshop.') }),
    h({ id: 'ivy', name: 'Ivy Runeweaver', title: B('Pemahat Rune', 'Rune Carver'), arch: 'artificer', elem: 'light', rar: 3,
      sk: { n: B('Rune Karunia', 'Grace Rune'), t: 'buffAtk', pct: 25, dur: 6, cd: 12 },
      pa: { n: B('Sirkuit Sihir', 'Magic Circuit'), t: 'cdr', v: 10 },
      bio: B('Pemahat rune yang menuliskan sihir ke dalam logam.', 'A rune carver who writes magic into metal.') }),
    h({ id: 'liora', name: 'Liora Springborn', title: B('Rindang Penyembuh', 'Healing Grove'), arch: 'healer', elem: 'nature', rar: 3,
      sk: { n: B('Getaran Semangat', 'Spirit Bloom'), t: 'heal', pct: 160, count: 3, regen: 2, dur: 4, cd: 9 },
      pa: { n: B('Getaran Penyembuh', 'Healing Pulse'), t: 'auraRegen', v: 0.5 },
      bio: B('Ahli herbal hutan yang menyembuhkan luka dengan daun dan doa.', 'A forest herbalist healing wounds with leaves and prayer.') }),
    /* ---------------- RARE ---------------- */
    h({ id: 'kai', name: 'Kai Ragnval', title: B('Bilah Fajar Terakhir', 'Blade of the Last Dawn'), arch: 'swordsman', elem: 'neutral', rar: 2,
      sk: { n: B('Gunting Angin', 'Wind Cutter'), t: 'cleave', pow: 180, radius: 5, cd: 9 },
      pa: { n: B('Semangat Fajar', 'Dawn Spirit'), t: 'atkPct', v: 10 },
      bio: B('Pendekar muda yang tersisa dari pasukan penjaga perbatasan.', 'A young swordsman, last of the border guard.') }),
    h({ id: 'oswald', name: 'Oswald Faithbearer', title: B('Palu Keimanan', 'Hammer of Faith'), arch: 'paladin', elem: 'light', rar: 2,
      sk: { n: B('Perisai Iman', 'Faith Shield'), t: 'shield', pct: 15, dur: 5, cd: 12 },
      pa: { n: B('Helm Baja', 'Steel Helm'), t: 'defPct', v: 20 },
      bio: B('Templar yang menjaga sumpah sunyi di balik helm silvernya.', 'A templar keeping a silent vow behind his silver helm.') }),
    h({ id: 'robin', name: 'Robin Hollis', title: B('Mata Badai', 'Storm Eye'), arch: 'archer', elem: 'thunder', rar: 2,
      sk: { n: B('Panah Petir', 'Thunder Arrow'), t: 'chain', pow: 150, jumps: 3, cd: 9 },
      pa: { n: B('Tangan Cepat', 'Quick Hands'), t: 'aspd', v: 12 },
      bio: B('Pengembara penanya yang mencatat setiap badai yang ia lihat.', 'A curious wanderer who journals every storm he sees.') }),
    h({ id: 'marlow', name: 'Marlow Gritt', title: B('Peluru Terakhir', 'Last Bullet'), arch: 'gunner', elem: 'neutral', rar: 2,
      sk: { n: B('Tembakan Jitu', 'Deadeye Shot'), t: 'snipe', pow: 400, cd: 10 },
      pa: { n: B('Mata Tunggal', 'Lone Eye'), t: 'critDmg', v: 30 },
      bio: B('Veteran musket yang kehilangan sebelah matanya pada pengepungan pertama.', 'A musket veteran who lost an eye in the first siege.') }),
    h({ id: 'nyx', name: 'Nyx Umbra', title: B('Penenun Bayangan', 'Shadow Weaver'), arch: 'mage', elem: 'dark', rar: 2,
      sk: { n: B('Kutukan Bayangan', 'Shadow Curse'), t: 'debuffDef', pow: 120, pct: 25, dur: 6, radius: 8, cd: 10 },
      pa: { n: B('Tirai Kelam', 'Dark Veil'), t: 'magicPen', v: 10 },
      bio: B('Penyihir yang menenun bayangan menjadi kutukan.', 'A weaver of shadows into curses.') }),
    h({ id: 'isaac', name: 'Isaac Mortis', title: B('Penjaga Kubur', 'Gravekeeper'), arch: 'necromancer', elem: 'dark', rar: 2,
      sk: { n: B('Busuk Kubur', 'Grave Rot'), t: 'dot', pow: 150, dur: 5, cd: 9 },
      pa: { n: B('Getah Kematian', 'Death Sap'), t: 'lifesteal', v: 6 },
      bio: B('Penggali kubur yang mendengar mayat berbicara.', 'A gravedigger who hears the dead speak.') }),
    h({ id: 'barnaby', name: 'Barnaby Fizzle', title: B('Sahabat Binatang', 'Beast Friend'), arch: 'summoner', elem: 'nature', rar: 2,
      sk: { n: B('Panggil Rubah', 'Fox Call'), t: 'summon', unit: 'fox', count: 1, ttl: 15, cd: 12 },
      pa: { n: B('Sarang Hangat', 'Warm Burrow'), t: 'auraRegen', v: 0.3 },
      bio: B('Penjinak binatang dengan rubah roh setianya.', 'A beast tamer with his loyal spirit fox.') }),
    h({ id: 'anne', name: 'Anne Willow', title: B('Medis Lapangan', 'Field Medic'), arch: 'healer', elem: 'light', rar: 2,
      sk: { n: B('Perban Lapangan', 'Field Bandage'), t: 'healAll', pct: 100, cd: 10 },
      pa: { n: B('Tangan Lembut', 'Gentle Hands'), t: 'healPow', v: 20 },
      bio: B('Medis lapangan yang berlari ke arah jeritan pertama.', 'A field medic who runs toward the first scream.') }),
    h({ id: 'ansel', name: 'Ansel Greyhall', title: B('Pemegang Lentera', 'Lantern Keeper'), arch: 'priest', elem: 'light', rar: 2,
      sk: { n: B('Lentera Kebangkitan', 'Lantern of Revival'), t: 'revive', pct: 40, cd: 20 },
      pa: { n: B('Doa Sunyi', 'Quiet Prayer'), t: 'cdr', v: 10 },
      bio: B('Pemegang lentera yang percaya setiap jiwa layak terbangun.', 'A lantern keeper who believes every soul deserves waking.') }),
    h({ id: 'sable', name: 'Sable Wren', title: B('Saber Tanpa Wajah', 'Faceless Saber'), arch: 'dark_knight', elem: 'dark', rar: 2,
      sk: { n: B('Tebas Sable', 'Sable Slash'), t: 'strike', pow: 260, cd: 8 },
      pa: { n: B('Zirah Gelap', 'Umbral Mail'), t: 'block', v: 15 },
      bio: B('Ksatria gelap yang tidak pernah menunjukkan wajahnya.', 'A dark knight who never shows her face.') }),
    h({ id: 'gale', name: 'Gale Stormwind', title: B('Peramu Badai', 'Storm Brewer'), arch: 'elementalist', elem: 'thunder', rar: 2,
      sk: { n: B('Dorongan Angin', 'Gale Push'), t: 'knockback', pow: 120, dist: 9, cd: 10 },
      pa: { n: B('Langkah Ringan', 'Feather Step'), t: 'aspd', v: 10 },
      bio: B('Peramu badai angin dari pegunungan.', 'A windstorm brewer from the high ranges.') }),
    h({ id: 'brunnhilde', name: 'Brunnhilde Axeborne', title: B('Amarah Gunung', 'Mountain Fury'), arch: 'berserker', elem: 'fire', rar: 2,
      sk: { n: B('Putaran Kapak', 'Axe Spin'), t: 'cleave', pow: 220, radius: 5, cd: 9 },
      pa: { n: B('Haus Darah', 'Bloodthirst'), t: 'lifesteal', v: 5 },
      bio: B('Pendekar kapak dari klan gunung yang mengejar pertarungan terbesar.', 'A mountain clan axe-woman chasing her greatest fight.') }),
    h({ id: 'kyosuke', name: 'Kyosuke Yagyu', title: B('Ronin Malam', 'Night Ronin'), arch: 'dual_blade', elem: 'dark', rar: 2,
      sk: { n: B('Iai Noir', 'Iai Noir'), t: 'dash', pow: 140, hits: 3, cd: 8 },
      pa: { n: B('Mata Bermata Dua', 'Twin-Edged Eye'), t: 'crit', v: 10 },
      bio: B('Ronin malam yang berjalan di sungai bayangan.', 'A ronin of the night walking the shadow river.') }),
    h({ id: 'tobias', name: 'Tobias Spanner', title: B('Meriam Uap', 'Steam Cannon'), arch: 'mechanic', elem: 'fire', rar: 2,
      sk: { n: B('Tabakan Uap', 'Steam Volley'), t: 'bomb', pow: 160, count: 3, radius: 3, cd: 9 },
      pa: { n: B('Serpihan', 'Shrapnel'), t: 'splash', v: 30 },
      bio: B('Penemu meriam uap yang senang sekali meledakkan barang.', 'A steam cannon inventor who loves blowing things up.') }),
    h({ id: 'nia', name: 'Nia Emberly', title: B('Penempa Jimat', 'Charm Smith'), arch: 'artificer', elem: 'fire', rar: 2,
      sk: { n: B('Jimat Api', 'Fire Charm'), t: 'buffAspd', pct: 20, dur: 5, cd: 12 },
      pa: { n: B('Nyala Semangat', 'Spirit Flame'), t: 'aura', stat: 'atk', v: 5 },
      bio: B('Penempa jimat yang menanam api ke dalam logam.', 'A charm smith who plants fire into metal.') }),
    /* ---------------- UNCOMMON ---------------- */
    h({ id: 'roland', name: 'Roland Pence', title: B('Squire Gerbang', 'Squire of the Gate'), arch: 'knight', elem: 'neutral', rar: 1,
      sk: { n: B('Serangan Squire', 'Squire Strike'), t: 'strike', pow: 150, cd: 8 },
      pa: { n: B('Tubuh Latih', 'Drilled Body'), t: 'hpPct', v: 15 },
      bio: B('Squire yang berani bermimpi menjadi ksatria sejati.', 'A squire brave enough to dream of true knighthood.') }),
    h({ id: 'ragna', name: 'Ragna Kol', title: B('Pemburu Badai', 'Stormhowler'), arch: 'berserker', elem: 'thunder', rar: 1,
      sk: { n: B('Pukulan Guntur', 'Thunder Blow'), t: 'strike', pow: 280, cd: 8 },
      pa: { n: B('Kulit Baja', 'Iron Skin'), t: 'defPct', v: 15 },
      bio: B('Pemburu badai dengan palu yang tak pernah kering dari hujan.', 'A storm hunter whose hammer never dries of rain.') }),
    h({ id: 'talia', name: 'Talia Quickfinger', title: B('Panah Bara', 'Ember Arrow'), arch: 'archer', elem: 'fire', rar: 1,
      sk: { n: B('Panah Bara', 'Ember Arrow'), t: 'dot', pow: 170, dur: 4, cd: 8 },
      pa: { n: B('Bidikan Cepat', 'Snap Aim'), t: 'crit', v: 8 },
      bio: B('Pemanah muda dari desa pembuat arang.', 'A young archer from a charcoal-making village.') }),
    h({ id: 'wren', name: 'Wren Emberlane', title: B('Murid Api', 'Fire Apprentice'), arch: 'mage', elem: 'fire', rar: 1,
      sk: { n: B('Bola Api', 'Fireball'), t: 'bomb', pow: 230, count: 1, radius: 4, cd: 8 },
      pa: { n: B('Jubah Besar', 'Oversized Robe'), t: 'hpPct', v: 8 },
      bio: B('Murid pyromancer yang jubahnya masih terlalu besar.', 'A pyromancer apprentice whose robe is still too big.') }),
    h({ id: 'lilith', name: 'Lilith Vane', title: B('Lilin Hantu', 'Ghost Candle'), arch: 'necromancer', elem: 'dark', rar: 1,
      sk: { n: B('Hisap Nyawa', 'Life Siphon'), t: 'drain', pow: 200, ratio: 40, cd: 9 },
      pa: { n: B('Lilin Abadi', 'Everburning Candle'), t: 'cdr', v: 8 },
      bio: B('Nekromancer muda yang bermain dengan api lilin hantu.', 'A young necromancer playing with ghost-candle flames.') }),
    h({ id: 'cole', name: 'Cole Hollow', title: B('Pemanggil Kosong', 'Hollow Caller'), arch: 'summoner', elem: 'dark', rar: 1,
      sk: { n: B('Bayangan Kosong', 'Hollow Shade'), t: 'summon', unit: 'shade', count: 1, ttl: 12, cd: 12 },
      pa: { n: B('Selubung Kabut', 'Mist Shroud'), t: 'dodge', v: 10 },
      bio: B('Pemanggil dari jurang kosong yang berjalan di tepi mimpi.', 'A caller from the hollow rift who walks the edge of dreams.') }),
    h({ id: 'gunnar', name: 'Gunnar Pike', title: B('Tombak Setia', 'Steadfast Pike'), arch: 'spearman', elem: 'neutral', rar: 1,
      sk: { n: B('Tusukan Lurus', 'Straight Thrust'), t: 'strike', pow: 230, cd: 8 },
      pa: { n: B('Ketahanan', 'Endurance'), t: 'hpPct', v: 12 },
      bio: B('Prajurit tombak yang setia meski tidak menonjol.', 'A steadfast, unremarkable spearman.') }),
    h({ id: 'sora', name: 'Sora Amatsuki', title: B('Penduel Senyum', 'Smiling Duelist'), arch: 'dual_blade', elem: 'light', rar: 1,
      sk: { n: B('Tebas Kembar', 'Twin Slash'), t: 'dash', pow: 170, hits: 2, cd: 8 },
      pa: { n: B('Piruet', 'Pirouette'), t: 'dodge', v: 12 },
      bio: B('Pendekar muda yang tersenyum di setiap pertarungan.', 'A cheerful duelist smiling through every fight.') }),
    h({ id: 'edwin', name: 'Edwin Cogsworth', title: B('Sarjana Persneling', 'Clockwork Sage'), arch: 'artificer', elem: 'nature', rar: 1,
      sk: { n: B('Persneling Waktu', 'Time Gear'), t: 'debuffDef', pow: 100, pct: 20, dur: 5, radius: 6, cd: 10 },
      pa: { n: B('Pelan Tapi Pasti', 'Slow and Steady'), t: 'cdr', v: 8 },
      bio: B('Sarjana persneling yang lebih percaya pada roda gigi daripada takdir.', 'A clockwork sage who trusts gears more than fate.') }),
    /* ---------------- COMMON ---------------- */
    h({ id: 'bran', name: 'Bran Ironwill', title: B('Pemain Pedang Bayaran', 'Sellword Blade'), arch: 'swordsman', elem: 'neutral', rar: 0,
      sk: { n: B('Tebakan Bayaran', 'Paycheck Slash'), t: 'strike', pow: 250, cd: 8 },
      pa: { n: B('Mata Duitan', 'Coin Eye'), t: 'goldFind', v: 10 },
      bio: B('Pemain pedang bayaran yang lebih suka hitungan koin daripada ketenaran.', 'A sellword who counts coins, not glory.') }),
    h({ id: 'rat', name: 'Rat', title: B('Pelarian Gorong-gorong', 'Gutter Runner'), arch: 'assassin', elem: 'dark', rar: 0,
      sk: { n: B('Sabetan Cepat', 'Quick Slash'), t: 'strike', pow: 220, cd: 7 },
      pa: { n: B('Mulai Dapat', 'Quick Fingers'), t: 'goldFind', v: 15 },
      bio: B('Pencopet gang bawah kota yang tahu jalan pintas ke mana pun.', 'An undercity cutpurse who knows every shortcut.') }),
    h({ id: 'pip', name: 'Pip Tinwhistle', title: B('Pistol Rongsok', 'Scrap Pistol'), arch: 'gunner', elem: 'fire', rar: 0,
      sk: { n: B('Botol Api', 'Fire Flask'), t: 'bomb', pow: 200, count: 1, radius: 3, cd: 8 },
      pa: { n: B('Pemicu Rusak', 'Hair Trigger'), t: 'aspd', v: 8 },
      bio: B('Penemu cilik yang merakit pistol dari potongan besi.', 'A tinker kid who assembled a pistol from scraps.') }),
    h({ id: 'aldous', name: 'Aldous Quill', title: B('Juru Tulis Sihir', 'Magic Scribe'), arch: 'mage', elem: 'neutral', rar: 0,
      sk: { n: B('Sinar Rune', 'Rune Ray'), t: 'beam', pow: 140, cd: 8 },
      pa: { n: B('Tinta Cepat', 'Quick Ink'), t: 'cdr', v: 10 },
      bio: B('Juru tulis sihir yang menemukan mantra dalam tinta.', 'A magic scribe who found spells in ink.') }),
    h({ id: 'gadge', name: 'Gadge', title: B('Anak Bengkel', 'Workshop Kid'), arch: 'mechanic', elem: 'neutral', rar: 0,
      sk: { n: B('Kaleng Meledak', 'Can Bomb'), t: 'bomb', pow: 180, count: 1, radius: 3, cd: 8 },
      pa: { n: B('Kunci Pas Kepercayaan', 'Trusted Wrench'), t: 'goldFind', v: 12 },
      bio: B('Anak bengkel dengan kunci pas sebesar dirinya.', 'A workshop kid with a wrench as big as herself.') })
  ];
  D.HERO_BY_ID = {};
  D.HEROES.forEach(function (hro) { D.HERO_BY_ID[hro.id] = hro; });
  D.STARTER_HERO = 'kai';

  /* summoned creatures (stats are % of the summoner's ATK / HP) */
  D.SUMMONS = {
    skeleton:  { name: B('Kerangka', 'Skeleton'),    hp: 250, atk: 60, aspd: 1.0, range: 3.4, type: 'melee',  dmg: 'phys',  elem: 'dark' },
    star_spirit: { name: B('Roh Bintang', 'Star Spirit'), hp: 300, atk: 70, aspd: 0.9, range: 20, type: 'ranged', dmg: 'magic', elem: 'light' },
    fox:       { name: B('Rubah Roh', 'Spirit Fox'), hp: 350, atk: 65, aspd: 1.5, range: 3.4, type: 'melee',  dmg: 'phys',  elem: 'nature' },
    shade:     { name: B('Bayangan', 'Shade'),      hp: 300, atk: 75, aspd: 0.9, range: 18, type: 'ranged', dmg: 'magic', elem: 'dark' },
    familiar:  { name: B('Akrab', 'Familiar'),       hp: 200, atk: 50, aspd: 1.2, range: 14, type: 'ranged', dmg: 'magic', elem: 'neutral' },
    clone:     { name: B('Klon Bayangan', 'Shadow Clone'), hp: 200, atk: 50, aspd: 1.2, range: 3.4, type: 'melee', dmg: 'phys', elem: 'dark' }
  };

  /* bonds: both heroes deployed -> bonus; used by the team screen */
  D.BONDS = [
    { a: 'kai', b: 'akane', name: B('Sahabat Seperjuangan', 'Brothers in Arms') },
    { a: 'seraphina', b: 'aurelius', name: B('Fajar Suci', 'Holy Dawn') },
    { a: 'luna', b: 'kaelith', name: B('Cahaya & Bayangan', 'Light and Shadow') },
    { a: 'valeria', b: 'gareth', name: B('Tembok & Tembok', 'Wall to Wall') },
    { a: 'raiga', b: 'rin', name: B('Badai Ganda', 'Twin Storms') },
    { a: 'morwenna', b: 'isaac', name: B('Penjaga Kubur', 'Gravekeepers') },
    { a: 'elowen', b: 'liora', name: B('Hutan Bernyawa', 'Living Forest') },
    { a: 'reina', b: 'cordelia', name: B('Mesin & Peluru', 'Guns and Gears') },
    { a: 'ignis', b: 'yuki', name: B('Api & Es', 'Fire and Ice') },
    { a: 'astrid', b: 'varg', name: B('Sumpah yang Patah', 'Broken Oaths') },
    { a: 'celestine', b: 'aldous', name: B('Halaman Sihir', 'Magic Pages') },
    { a: 'suzu', b: 'kyosuke', name: B('Senyap Malam', 'Silent Night') },
    { a: 'grom', b: 'brunnhilde', name: B('Amarah Utara', 'Northern Fury') },
    { a: 'mira', b: 'anne', name: B('Tangan Penyembuh', 'Healing Hands') },
    { a: 'tobias', b: 'nia', name: B('Bengkel Panas', 'Hot Workshop') },
    { a: 'lilith', b: 'cole', name: B('Pemanggil Kosong', 'Hollow Callers') },
    { a: 'roland', b: 'gunnar', name: B('Barisan Depan', 'Front Rank') },
    { a: 'talia', b: 'wren', name: B('Percikan Kecil', 'Little Sparks') }
  ];

  /* ---- generated descriptions ---- */
  function P(x) { return Math.round(x); }
  D.skillDesc = function (sk, lv) {
    var lang = LX.I18N.lang, m = 1 + D.BAL.HERO.skillGrowth * ((lv || 1) - 1);
    var p = P(sk.pow * m), pct = P((sk.pct || 0) * m), r = sk.radius || 0, d = (sk.dur || 0), n = sk.count || sk.hits || sk.jumps || 1;
    var su = sk.unit && D.SUMMONS[sk.unit], summonName = su ? LX.L(su.name) : '';
    var S = {
      strike:    [p + '% ATK: serangan tunggal.', p + '% ATK: a single blow.'],
      cleave:    ['Tebasan area ' + r + ' m: ' + p + '% ATK.', 'Area slash ' + r + ' m: ' + p + '% ATK.'],
      dash:      [n + ' tebasan kilat, ' + p + '% ATK per tebasan.', n + ' lightning cuts, ' + p + '% ATK each.'],
      volley:    [n + ' proyektil ke musuh berbeda: ' + p + '% ATK.', n + ' projectiles at different enemies: ' + p + '% ATK.'],
      burstFire: [n + ' tembakan cepat ke satu target: ' + p + '% ATK.', n + ' rapid shots at one target: ' + p + '% ATK.'],
      beam:      ['Tusukan menembus semua musuh di garis lurus: ' + p + '% ATK.', 'A thrust piercing every enemy in a line: ' + p + '% ATK.'],
      chain:     ['Petir melompat ke ' + n + ' musuh: ' + p + '% ATK.', 'Lightning leaps to ' + n + ' enemies: ' + p + '% ATK.'],
      meteor:    ['Meteor kejut di kerumunan musuh: ' + p + '% ATK area.', 'Meteor strike on the densest pack: ' + p + '% ATK area.'],
      rain:      [n + ' meteor jatuh ke medan: ' + p + '% ATK per ledakan.', n + ' meteors rain on the field: ' + p + '% ATK each.'],
      bomb:      [n + ' bom lempar: ' + p + '% ATK area ' + r + ' m.', n + ' thrown bombs: ' + p + '% ATK in ' + r + ' m.'],
      nova:      ['Ledakan es area ' + r + ' m: ' + p + '% ATK, melambatkan ' + sk.slow + '% selama ' + d + ' d.', 'Ice blast ' + r + ' m: ' + p + '% ATK, slows ' + sk.slow + '% for ' + d + 's.'],
      stun:      ['Hantaman area ' + r + ' m: ' + p + '% ATK, melumpuhkan ' + d + ' d.', 'Slam ' + r + ' m: ' + p + '% ATK, stuns for ' + d + 's.'],
      dot:       [p + '% ATK + racun/api selama ' + d + ' d.', p + '% ATK plus poison/burn over ' + d + 's.'],
      drain:     [p + '% ATK, memulihkan ' + sk.ratio + '% damage sebagai HP.', p + '% ATK, healing for ' + sk.ratio + '% of damage.'],
      execute:   [p + '% ATK, +' + sk.bonus + '% terhadap musuh di bawah ' + P(sk.thresh * 100) + '% HP.', p + '% ATK, +' + sk.bonus + '% against enemies under ' + P(sk.thresh * 100) + '% HP.'],
      snipe:     ['Tembakan presisi ke musuh ber-HP tertinggi: ' + p + '% ATK.', 'Precision shot at the highest-HP enemy: ' + p + '% ATK.'],
      heal:      ['Memulihkan ' + n + ' sekutu terluka: ' + pct + '% ATK' + (sk.regen ? ' + regen ' + sk.regen + '% selama ' + d + ' d' : '') + '.', 'Heals the ' + n + ' most hurt allies for ' + pct + '% ATK' + (sk.regen ? ' + ' + sk.regen + '% regen for ' + d + 's' : '') + '.'],
      healAll:   ['Memulihkan seluruh tim: ' + pct + '% ATK.', 'Heals the whole team for ' + pct + '% ATK.'],
      sanctuary: ['Memulihkan seluruh tim ' + pct + '% ATK + regen ' + sk.regen + '%/d selama ' + d + ' d.', 'Heals the whole team ' + pct + '% ATK + ' + sk.regen + '%/s regen for ' + d + 's.'],
      shield:    ['Perisai tim ' + pct + '% HP Maks selama ' + d + ' d.', 'Team shield of ' + pct + '% Max HP for ' + d + 's.'],
      buffAtk:   ['ATK seluruh tim +' + pct + '% selama ' + d + ' d.', 'Team ATK +' + pct + '% for ' + d + 's.'],
      buffAspd:  ['Attack Speed tim +' + pct + '% selama ' + d + ' d.', 'Team Attack Speed +' + pct + '% for ' + d + 's.'],
      debuffDef: ['DEF musuh di area -' + pct + '% selama ' + d + ' d. (' + p + '% ATK)', 'Enemy DEF in the area -' + pct + '% for ' + d + 's. (' + p + '% ATK)'],
      curse:     ['ATK musuh -' + pct + '% selama ' + d + ' d. (' + p + '% ATK)', 'Enemy ATK -' + pct + '% for ' + d + 's. (' + p + '% ATK)'],
      revive:    ['Menghidupkan kembali 1 sekutu yang tumbang dengan ' + pct + '% HP.', 'Revives one fallen ally with ' + pct + '% HP.'],
      summon:    ['Memanggil ' + n + ' ' + summonName + ' selama ' + sk.ttl + ' d.', 'Summons ' + n + ' ' + summonName + ' for ' + sk.ttl + 's.'],
      turret:    ['Memasang menara otomatis selama ' + sk.ttl + ' d (' + p + '% ATK).', 'Deploys an auto turret for ' + sk.ttl + 's (' + p + '% ATK).'],
      knockback: ['Mendorong musuh menjauh dari benteng ' + sk.dist + ' m (' + p + '% ATK).', 'Pushes enemies ' + sk.dist + ' m away from the fortress (' + p + '% ATK).']
    };
    var e = S[sk.t] || [p + '% ATK', p + '% ATK'];
    return lang === 'en' ? e[1] : e[0];
  };
  D.passiveDesc = function (pa, lv) {
    var p = pa.v, e;
    switch (pa.t) {
      case 'atkPct': e = ['ATK +' + p + '%.', 'ATK +' + p + '%.']; break;
      case 'hpPct': e = ['HP +' + p + '%.', 'HP +' + p + '%.']; break;
      case 'defPct': e = ['DEF +' + p + '%.', 'DEF +' + p + '%.']; break;
      case 'crit': e = ['CRIT Rate +' + p + '%.', 'CRIT Rate +' + p + '%.']; break;
      case 'critDmg': e = ['CRIT DMG +' + p + '%.', 'CRIT DMG +' + p + '%.']; break;
      case 'aspd': e = ['Attack Speed +' + p + '%.', 'Attack Speed +' + p + '%.']; break;
      case 'cdr': e = ['Cooldown skill -' + p + '%.', 'Skill cooldown -' + p + '%.']; break;
      case 'skillPow': e = ['Damage skill +' + p + '%.', 'Skill damage +' + p + '%.']; break;
      case 'lifesteal': e = ['Menyerap ' + p + '% damage sebagai HP.', 'Lifesteals ' + p + '% of damage dealt.']; break;
      case 'thorns': e = ['Memantulkan ' + p + '% damage masuk ke penyerang.', 'Reflects ' + p + '% of incoming damage.']; break;
      case 'block': e = [p + '% peluang mengurangi damage masuk 30%.', p + '% chance to reduce incoming damage by 30%.']; break;
      case 'dodge': e = [p + '% peluang menghindari serangan.', p + '% chance to dodge attacks.']; break;
      case 'goldFind': e = ['Perolehan gold +' + p + '%.', 'Gold gain +' + p + '%.']; break;
      case 'hpRegen': e = ['Regen ' + p + '% HP Maks per detik.', 'Regenerates ' + p + '% Max HP per second.']; break;
      case 'burnOnHit': e = [p + '% peluang membakar target selama ' + (pa.dur || 3) + ' d.', p + '% chance to burn the target for ' + (pa.dur || 3) + 's.']; break;
      case 'frostbite': e = ['Serangan memperlambat target ' + p + '%.', 'Attacks slow the target by ' + p + '%.']; break;
      case 'stunOnHit': e = [p + '% peluang melumpuhkan target ' + (pa.dur || 0.8) + ' d.', p + '% chance to stun the target for ' + (pa.dur || 0.8) + 's.']; break;
      case 'pierceShot': e = ['Proyektil menembus ' + p + ' musuh tambahan.', 'Projectiles pierce ' + p + ' extra enemies.']; break;
      case 'multishot': e = [p + '% peluang menembak dua kali.', p + '% chance to fire twice.']; break;
      case 'splash': e = ['Serangan mengenai sekitar target ' + p + '% damage.', 'Attacks splash for ' + p + '% damage.']; break;
      case 'magicPen': e = ['Mengabaikan ' + p + '% DEF musuh.', 'Ignores ' + p + '% of enemy DEF.']; break;
      case 'summonPower': e = ['Statistik panggilan +' + p + '%.', 'Summoned unit stats +' + p + '%.']; break;
      case 'aura': e = ['Aura tim: ' + LX.D.statName(pa.stat) + ' +' + p + '% saat diturunkan.', 'Team aura: ' + LX.D.statName(pa.stat) + ' +' + p + '% while deployed.']; break;
      case 'auraRegen': e = ['Aura tim: regen ' + p + '% HP Maks per detik.', 'Team aura: regenerates ' + p + '% Max HP per second.']; break;
      case 'healPow': e = ['Efek penyembuhan +' + p + '%.', 'Healing effects +' + p + '%.']; break;
      case 'healOnCrit': e = ['Saat krit: pulihkan tim ' + p + '% HP Maks.', 'On crit: heals the team for ' + p + '% Max HP.']; break;
      case 'auraAll': e = ['Aura tim: HP +' + pa.hp + '%, ATK +' + pa.atk + '% saat diturunkan.', 'Team aura: HP +' + pa.hp + '%, ATK +' + pa.atk + '% while deployed.']; break;
      case 'enrage': e = ['ATK +' + p + '% setiap 10% HP yang hilang.', 'ATK +' + p + '% for every 10% HP lost.']; break;
      default: e = ['', ''];
    }
    return LX.I18N.lang === 'en' ? e[1] : e[0];
  };
})(typeof window !== 'undefined' ? window : globalThis);
