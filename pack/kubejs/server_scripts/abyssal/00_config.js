// priority: 100
// Abyssal Covenant — Shared Canonical Configuration & Lore Data Loader (CONTRACT v2.0.0)
// CANON v3 "Tám Pha Trăng"

(function () {
  function loadJson(relPath, fallback) {
    try {
      var loadedObj = JsonIO.read(relPath);
      if (loadedObj) return loadedObj;
    } catch (e) {
      console.warn('[Abyssal] Failed to load ' + relPath + ': ' + e);
    }
    return fallback;
  }

  var MOON_PHASES_VI = [
    'Trăng tròn',
    'Khuyết dần',
    'Hạ huyền',
    'Trăng tàn',
    'Trăng non',
    'Lưỡi liềm đầu',
    'Thượng huyền',
    'Gần tròn'
  ];

  // Phase order 0..7 (skipping 4 = New Moon / Player)
  var GODS = {
    aureth: {
      id: 'aureth',
      moonPhase: 0,
      vaelith: 'aureth-sol',
      nameVi: 'Aureth',
      vesselId: 'lucia',
      offering: 'abyssal:solar_cinder',
      blocks: ['minecraft:gold_block', 'minecraft:glowstone'],
      effect: 'minecraft:strength',
      color: 'yellow',
      hasSeal: true
    },
    thalor: {
      id: 'thalor',
      moonPhase: 1,
      vaelith: 'thalor-zul',
      nameVi: 'Thalor',
      vesselId: 'oda',
      offering: 'abyssal:abyssal_pearl_offering',
      blocks: ['minecraft:dark_prismarine', 'minecraft:sea_lantern'],
      effect: 'minecraft:water_breathing',
      color: 'aqua',
      hasSeal: true
    },
    veyra: {
      id: 'veyra',
      moonPhase: 2,
      vaelith: 'veyra-khor',
      nameVi: 'Veyra',
      vesselId: 'wren',
      offering: 'abyssal:ash_cog_offering',
      blocks: ['create:brass_block', 'minecraft:soul_campfire', 'create:cogwheel'],
      effect: 'minecraft:haste',
      color: 'gold',
      hasSeal: true
    },
    nyxar: {
      id: 'nyxar',
      moonPhase: 3,
      vaelith: 'nyxar-oth',
      nameVi: 'Nyxar',
      vesselId: 'ines',
      offering: 'abyssal:frost_marrow_offering',
      blocks: ['minecraft:packed_ice', 'minecraft:bone_block'],
      effect: 'minecraft:resistance',
      color: 'blue',
      hasSeal: true
    },
    kaelen: {
      id: 'kaelen',
      moonPhase: 5,
      vaelith: 'kaelen-mir',
      nameVi: 'Kaelen',
      vesselId: 'yara',
      offering: 'abyssal:dream_incense',
      blocks: ['minecraft:crying_obsidian', 'minecraft:amethyst_block'],
      effect: 'minecraft:luck',
      color: 'light_purple',
      hasSeal: true
    },
    sereth: {
      id: 'sereth',
      moonPhase: 6,
      vaelith: 'sereth-nai',
      nameVi: 'Sereth',
      vesselId: 'rosa',
      offering: 'abyssal:blood_seal_wax',
      blocks: ['minecraft:gilded_blackstone', 'minecraft:bell'],
      effect: 'minecraft:absorption',
      color: 'dark_red',
      hasSeal: true
    },
    malyth: {
      id: 'malyth',
      moonPhase: 7,
      vaelith: 'malyth-vael',
      nameVi: 'Malyth',
      vesselId: 'elin',
      offering: 'abyssal:memory_vial',
      blocks: ['minecraft:chiseled_deepslate', 'minecraft:soul_lantern'],
      effect: 'minecraft:night_vision',
      color: 'dark_aqua',
      hasSeal: false
    }
  };

  var SEAL_GOD_IDS = ['aureth', 'thalor', 'veyra', 'nyxar', 'kaelen', 'sereth'];

  // 7 Vessels (CONTRACT v2 §6)
  var VESSELS = {
    elin: {
      id: 'elin',
      nameVi: 'Elin',
      moonPhase: 7,
      godId: 'malyth',
      giftItem: 'minecraft:writable_book',
      giftTag: null,
      maxHp: 20,
      siteKey: 'crypt',
      minAct: 1,
      nightOnly: false
    },
    lucia: {
      id: 'lucia',
      nameVi: 'Lucia',
      moonPhase: 0,
      godId: 'aureth',
      giftItem: null,
      giftTag: 'minecraft:flowers',
      maxHp: 250,
      siteKey: 'village',
      minAct: 1,
      nightOnly: false
    },
    rosa: {
      id: 'rosa',
      nameVi: 'Rosa',
      moonPhase: 6,
      godId: 'sereth',
      giftItem: 'minecraft:sugar',
      giftTag: null,
      maxHp: 20,
      siteKey: 'village',
      minAct: 1,
      nightOnly: false
    },
    wren: {
      id: 'wren',
      nameVi: 'Wren',
      moonPhase: 2,
      godId: 'veyra',
      giftItem: 'create:brass_ingot',
      giftTag: null,
      maxHp: 40,
      siteKey: 'village',
      minAct: 1,
      nightOnly: false
    },
    yara: {
      id: 'yara',
      nameVi: 'Yara',
      moonPhase: 5,
      godId: 'kaelen',
      giftItem: 'minecraft:amethyst_shard',
      giftTag: null,
      maxHp: 20,
      siteKey: 'village',
      minAct: 1,
      nightOnly: true
    },
    oda: {
      id: 'oda',
      nameVi: 'Oda',
      moonPhase: 1,
      godId: 'thalor',
      giftItem: 'minecraft:cooked_cod',
      giftTag: null,
      maxHp: 300,
      siteKey: 'dock',
      minAct: 2,
      nightOnly: false
    },
    ines: {
      id: 'ines',
      nameVi: 'Ines',
      moonPhase: 3,
      godId: 'nyxar',
      giftItem: 'minecraft:glow_berries',
      giftTag: null,
      maxHp: 40,
      siteKey: 'ines_hut',
      minAct: 2,
      nightOnly: false
    }
  };

  var VESSEL_IDS = ['elin', 'lucia', 'rosa', 'wren', 'yara', 'oda', 'ines'];
  var NON_ELIN_VESSEL_IDS = ['lucia', 'rosa', 'wren', 'yara', 'oda', 'ines'];

  // 9 New Moon Spirits in exact CONTRACT v2 §8 order
  var SPIRITS = [
    { id: 'uun', night: 1, pillar: true, nameVi: 'Uun, Người Mở Mắt', wakeDefault: 'Lâu rồi mới có người nhìn lại phía này.' },
    { id: 'sael', night: 2, pillar: false, nameVi: 'Sael, Kẻ Nghe', wakeDefault: 'Chúng ta vẫn gọi ngươi đấy. Giờ thì ngươi nghe rồi.' },
    { id: 'tiir', night: 3, pillar: false, nameVi: 'Tiir, Bước Câm', wakeDefault: 'Đi nhẹ thôi. Sculk là người nhà ta.' },
    { id: 'wyth', night: 4, pillar: false, nameVi: 'Wyth, Kẻ Đếm', wakeDefault: 'Chúng nó đếm nhịp tim ngươi. Giờ ngươi đếm lại chúng nó.' },
    { id: 'oru', night: 5, pillar: true, nameVi: 'Oru, Đỉnh Đêm', wakeDefault: 'Giờ họ sẽ gọi ngươi là quỷ. Họ nói đúng.' },
    { id: 'lhen', night: 6, pillar: false, nameVi: 'Lhen, Kẻ Nói Thay', wakeDefault: 'Để ta dịch cho. Chúng nó không gào đâu, chúng nó đang van.' },
    { id: 'vosk', night: 7, pillar: false, nameVi: 'Vosk, Người Nhà', wakeDefault: 'Bảy mươi hai cái tên. Giờ có thêm tên ngươi.' },
    { id: 'imre', night: 8, pillar: false, nameVi: 'Imre, Sợi Chỉ', wakeDefault: 'Ngươi muốn thấy chúng không? Bảy sợi. Lúc nào cũng có.' },
    { id: 'zhaal', night: 9, pillar: true, nameVi: 'Zhaal, Kẻ Đóng Tháng', wakeDefault: 'Chín đêm đủ rồi. Đi tắt cái mặt trăng giả ấy đi.' }
  ];

  // 21 Bosses (CONTRACT v2 §10.1 — 7 gods x 3)
  var BOSSES = {
    'mowziesmobs:umvuthi': { key: 'phenex', name: 'Phenex', godId: 'aureth', role: 'dau', act: 1, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_fire' },
    'cataclysm:ancient_remnant': { key: 'asmoday', name: 'Asmoday', godId: 'aureth', role: 'dinh', act: 2, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_fire' },
    'minecraft:ender_dragon': { key: 'orobas', name: 'Orobas', godId: 'aureth', role: 'cuoi', act: 4, locked: true, firstOnly: false, sound: 'abyssal:boss_awaken_void' },

    'cataclysm:the_leviathan': { key: 'forneus', name: 'Forneus', godId: 'thalor', role: 'dau', act: 2, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_tide' },
    'aquamirae:captain_cornelia': { key: 'vepar', name: 'Vepar', godId: 'thalor', role: 'dinh', act: 2, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_tide' },
    'cataclysm:scylla': { key: 'sitri', name: 'Sitri', godId: 'thalor', role: 'cuoi', act: 2, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_tide' },

    'cataclysm:ignis': { key: 'bael', name: 'Bael', godId: 'veyra', role: 'dau', act: 3, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_fire' },
    'cataclysm:netherite_monstrosity': { key: 'belial', name: 'Belial', godId: 'veyra', role: 'dinh', act: 3, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_fire' },
    'cataclysm:the_harbinger': { key: 'malphas', name: 'Malphas', godId: 'veyra', role: 'cuoi', act: 3, locked: false, firstOnly: false, sound: 'abyssal:engine_overload' },

    'mowziesmobs:frostmaw': { key: 'vassago', name: 'Vassago', godId: 'nyxar', role: 'dau', act: 2, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_frost' },
    'minecraft:wither': { key: 'astaroth', name: 'Astaroth', godId: 'nyxar', role: 'dinh', act: 3, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_frost' },
    'alexscaves:hullbreaker': { key: 'focalor', name: 'Focalor', godId: 'nyxar', role: 'cuoi', act: 2, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_tide' },

    'irons_spellbooks:dead_king': { key: 'stolas', name: 'Stolas', godId: 'kaelen', role: 'dau', act: 2, locked: true, firstOnly: false, sound: 'abyssal:boss_awaken_void' },
    'minecraft:elder_guardian': { key: 'dantalion', name: 'Dantalion', godId: 'kaelen', role: 'dinh', act: 1, locked: false, firstOnly: true, sound: 'abyssal:boss_awaken_tide' },
    'cataclysm:ender_guardian': { key: 'paimon', name: 'Paimon', godId: 'kaelen', role: 'cuoi', act: 4, locked: true, firstOnly: false, sound: 'abyssal:boss_awaken_void' },

    'cataclysm:maledictus': { key: 'amon', name: 'Amon', godId: 'sereth', role: 'dau', act: 2, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_frost' },
    'born_in_chaos_v1:lord_pumpkinhead': { key: 'gremory', name: 'Gremory', godId: 'sereth', role: 'dinh', act: 1, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_fire' },
    'mowziesmobs:ferrous_wroughtnaut': { key: 'buer', name: 'Buer', godId: 'sereth', role: 'cuoi', act: 1, locked: false, firstOnly: false, sound: 'abyssal:engine_tick' },

    'minecraft:warden': { key: 'furcas', name: 'Furcas', godId: 'malyth', role: 'dau', act: 3, locked: false, firstOnly: true, sound: 'abyssal:dread_sting' },
    'deeperdarker:stalker': { key: 'andras', name: 'Andras', godId: 'malyth', role: 'dinh', act: 3, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_void' },
    'alexscaves:forsaken': { key: 'bifrons', name: 'Bifrons', godId: 'malyth', role: 'cuoi', act: 2, locked: false, firstOnly: false, sound: 'abyssal:boss_awaken_void' }
  };

  var ENDINGS = {
    mercy: { id: 'mercy', nameVi: 'Lòng Thương Xót', resetsCycle: true },
    sea: { id: 'sea', nameVi: 'Biển Nuốt', resetsCycle: true },
    eighth_seat: { id: 'eighth_seat', nameVi: 'Ghế Thứ Tám', resetsCycle: false },
    name: { id: 'name', nameVi: 'Tên', resetsCycle: false },
    six_strings: { id: 'six_strings', nameVi: 'Sáu Sợi Dây', resetsCycle: true },
    hollow_symphony: { id: 'hollow_symphony', nameVi: 'Giao Hưởng Rỗng', resetsCycle: true },
    warden: { id: 'warden', nameVi: 'Người Canh Gác', resetsCycle: true },
    forty_one_days: { id: 'forty_one_days', nameVi: 'Bốn Mươi Mốt Ngày', resetsCycle: true }
  };

  var ACT_NAMES_VI = {
    1: 'Hồi I: Thánh Chiến',
    2: 'Hồi II: Vết Nứt',
    3: 'Hồi III: Nhà Hát Rối',
    4: 'Hồi IV: Đêm Trăng Non'
  };

  // Cycle -> phase mapping: cycle 1 = phase 0 (Aureth), cycle 8 = phase 7 (Malyth), cycle 9 = phase 0 (Aureth)
  var PHASE_TO_GOD = {
    0: 'aureth',
    1: 'thalor',
    2: 'veyra',
    3: 'nyxar',
    4: null,
    5: 'kaelen',
    6: 'sereth',
    7: 'malyth'
  };

  var STORY_RESET_ITEMS = [
    'abyssal:true_lexicon',
    'abyssal:cycle5_note',
    'abyssal:brass_compass_blueprint',
    'abyssal:brass_compass',
    'abyssal:ines_mercy_cup',
    'abyssal:ines_frost_needle',
    'abyssal:core_extractor',
    'abyssal:sky_memory',
    'abyssal:vessel_zero_tag',
    'abyssal:boss_core'
  ];

  global.AbyssalCfg = {
    MOON_PHASES_VI: MOON_PHASES_VI,
    GODS: GODS,
    GOD_IDS: Object.keys(GODS),
    SEAL_GOD_IDS: SEAL_GOD_IDS,
    VESSELS: VESSELS,
    VESSEL_IDS: VESSEL_IDS,
    NON_ELIN_VESSEL_IDS: NON_ELIN_VESSEL_IDS,
    SPIRITS: SPIRITS,
    BOSSES: BOSSES,
    ENDINGS: ENDINGS,
    ACT_NAMES_VI: ACT_NAMES_VI,
    PHASE_TO_GOD: PHASE_TO_GOD,
    STORY_RESET_ITEMS: STORY_RESET_ITEMS,
    reloadData: function () {
      this.fragments = loadJson('kubejs/abyssal_data/fragments.json', { fragments: [] });
      this.whispers = loadJson('kubejs/abyssal_data/whispers.json', { murmurs: [], voices: [] });
      this.bossLines = loadJson('kubejs/abyssal_data/boss_lines.json', { bosses: {} });
      this.vesselDialogue = loadJson('kubejs/abyssal_data/vessel_dialogue.json', {});
      this.ledger = loadJson('kubejs/abyssal_data/ledger.json', {});
      this.npcDialogue = loadJson('kubejs/abyssal_data/npc_dialogue.json', { gods: {}, hollis: {} });
      this.monsterLines = loadJson('kubejs/abyssal_data/monster_lines.json', { temperaments: {} });
      this.structureManifests = loadJson('kubejs/abyssal_data/structure_manifests.json', { templates: {} });
    }
  };

  global.AbyssalCfg.reloadData();
})();
