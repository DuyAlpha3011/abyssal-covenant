// priority: 100
// Abyssal Covenant — Shared Canonical Configuration & Lore Data Loader (CONTRACT v1.0.0)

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

  const GODS = {
    veyra: {
      id: 'veyra',
      vaelith: 'veyra-khor',
      nameVi: 'Veyra — Nữ Thần Tro Tàn & Lò Rèn',
      offering: 'abyssal:ash_cog_offering',
      blocks: ['create:brass_block', 'minecraft:soul_campfire', 'create:cogwheel'],
      effect: 'minecraft:haste',
      color: 'gold'
    },
    malyth: {
      id: 'malyth',
      vaelith: 'malyth-vael',
      nameVi: 'Malyth — Thần Ký Ức & Bóng Tối Lặng',
      offering: 'abyssal:memory_vial',
      blocks: ['minecraft:chiseled_deepslate', 'minecraft:soul_lantern'],
      effect: 'minecraft:night_vision',
      color: 'dark_aqua'
    },
    sereth: {
      id: 'sereth',
      vaelith: 'sereth-nai',
      nameVi: 'Sereth — Thần Giao Ước & Huyết Thệ',
      offering: 'abyssal:blood_seal_wax',
      blocks: ['minecraft:gilded_blackstone', 'minecraft:bell'],
      effect: 'minecraft:absorption',
      color: 'dark_red'
    },
    thalor: {
      id: 'thalor',
      vaelith: 'thalor-zul',
      nameVi: 'Thalor — Thần Biển Sâu & Thủy Triều Câm',
      offering: 'abyssal:abyssal_pearl_offering',
      blocks: ['minecraft:dark_prismarine', 'minecraft:sea_lantern'],
      effect: 'minecraft:water_breathing',
      color: 'aqua'
    },
    aureth: {
      id: 'aureth',
      vaelith: 'aureth-sol',
      nameVi: 'Aureth — Thần Ánh Sáng Mù',
      offering: 'abyssal:solar_cinder',
      blocks: ['minecraft:gold_block', 'minecraft:glowstone'],
      effect: 'minecraft:strength',
      color: 'yellow'
    },
    nyxar: {
      id: 'nyxar',
      vaelith: 'nyxar-oth',
      nameVi: 'Nyxar — Thần Cơn Đói & Băng Giá',
      offering: 'abyssal:frost_marrow_offering',
      blocks: ['minecraft:packed_ice', 'minecraft:bone_block'],
      effect: 'minecraft:resistance',
      color: 'blue'
    },
    kaelen: {
      id: 'kaelen',
      vaelith: 'kaelen-mir',
      nameVi: 'Kaelen — Thần Giấc Mơ & Mạng Che',
      offering: 'abyssal:dream_incense',
      blocks: ['minecraft:crying_obsidian', 'minecraft:amethyst_block'],
      effect: 'minecraft:luck',
      color: 'light_purple'
    }
  };

  const BOSSES = {
    'cataclysm:ignis': { key: 'bael', name: 'Bael', rank: 'Vua #1', act: 3, sound: 'abyssal:boss_awaken_fire', dayBoost: 3, shards: 2 },
    'cataclysm:netherite_monstrosity': { key: 'belial', name: 'Belial', rank: 'Vua #68', act: 3, sound: 'abyssal:boss_awaken_fire', dayBoost: 3, shards: 2 },
    'cataclysm:the_harbinger': { key: 'malphas', name: 'Malphas', rank: 'Chủ Tịch #39', act: 3, sound: 'abyssal:engine_overload', dayBoost: 2, shards: 2 },
    'cataclysm:the_leviathan': { key: 'forneus', name: 'Forneus', rank: 'Hầu Tước #30', act: 3, sound: 'abyssal:boss_awaken_tide', dayBoost: 3, shards: 2 },
    'cataclysm:ancient_remnant': { key: 'asmoday', name: 'Asmoday', rank: 'Vua #32', act: 3, sound: 'abyssal:boss_awaken_fire', dayBoost: 3, shards: 2 },
    'cataclysm:ender_guardian': { key: 'paimon', name: 'Paimon', rank: 'Vua #9', act: 4, sound: 'abyssal:boss_awaken_void', dayBoost: 3, shards: 2 },
    'cataclysm:maledictus': { key: 'amon', name: 'Amon', rank: 'Hầu Tước #7', act: 3, sound: 'abyssal:boss_awaken_frost', dayBoost: 3, shards: 2 },
    'cataclysm:scylla': { key: 'sitri', name: 'Sitri', rank: 'Thân Vương #12', act: 3, sound: 'abyssal:boss_awaken_tide', dayBoost: 2, shards: 2 },
    'mowziesmobs:ferrous_wroughtnaut': { key: 'buer', name: 'Buer', rank: 'Chủ Tịch #10', act: 2, sound: 'abyssal:engine_tick', dayBoost: 2, shards: 1 },
    'mowziesmobs:frostmaw': { key: 'vassago', name: 'Vassago', rank: 'Thân Vương #3', act: 2, sound: 'abyssal:boss_awaken_frost', dayBoost: 2, shards: 1 },
    'mowziesmobs:umvuthi': { key: 'phenex', name: 'Phenex', rank: 'Hầu Tước #37', act: 2, sound: 'abyssal:boss_awaken_fire', dayBoost: 2, shards: 1 },
    'aquamirae:captain_cornelia': { key: 'vepar', name: 'Vepar', rank: 'Công Tước #42', act: 2, sound: 'abyssal:boss_awaken_tide', dayBoost: 2, shards: 1 },
    'irons_spellbooks:dead_king': { key: 'stolas', name: 'Stolas', rank: 'Thân Vương #36', act: 3, sound: 'abyssal:boss_awaken_void', dayBoost: 2, shards: 2 },
    'deeperdarker:stalker': { key: 'andras', name: 'Andras', rank: 'Hầu Tước #63', act: 3, sound: 'abyssal:boss_awaken_void', dayBoost: 2, shards: 2 },
    'alexscaves:forsaken': { key: 'bifrons', name: 'Bifrons', rank: 'Bá Tước #46', act: 3, sound: 'abyssal:boss_awaken_void', dayBoost: 2, shards: 2 },
    'alexscaves:hullbreaker': { key: 'focalor', name: 'Focalor', rank: 'Công Tước #41', act: 3, sound: 'abyssal:boss_awaken_tide', dayBoost: 2, shards: 2 },
    'born_in_chaos_v1:lord_pumpkinhead': { key: 'gremory', name: 'Gremory', rank: 'Công Tước #56', act: 2, sound: 'abyssal:boss_awaken_fire', dayBoost: 2, shards: 1 },
    'minecraft:warden': { key: 'furcas', name: 'Furcas', rank: 'Hiệp Sĩ #50', act: 2, sound: 'abyssal:dread_sting', dayBoost: 2, shards: 1 },
    'minecraft:wither': { key: 'astaroth', name: 'Astaroth', rank: 'Công Tước #29', act: 2, sound: 'abyssal:boss_awaken_fire', dayBoost: 2, shards: 1 },
    'minecraft:ender_dragon': { key: 'orobas', name: 'Orobas', rank: 'Thân Vương #55', act: 4, sound: 'abyssal:boss_awaken_void', dayBoost: 3, shards: 2 },
    'minecraft:elder_guardian': { key: 'dantalion', name: 'Dantalion', rank: 'Công Tước #71', act: 2, sound: 'abyssal:boss_awaken_tide', dayBoost: 2, shards: 1 }
  };

  const CHOICES = {
    covenant_oath: ['sworn', 'skeptic', 'profane'],
    hollow_village: ['purge', 'shelter', 'harvest'],
    true_lexicon: ['burn', 'publish', 'hoard'],
    architect_engine: ['fuel', 'sabotage', 'hijack'],
    beloved_fate: ['protect', 'sacrifice', 'bind'],
    orobas_verdict: ['seal', 'unmake', 'ascend']
  };

  global.AbyssalCfg = {
    GODS: GODS,
    GOD_IDS: Object.keys(GODS),
    BOSSES: BOSSES,
    CHOICES: CHOICES,
    ACT_THRESHOLDS: [
      { act: 1, minDay: 1, nameVi: 'Hồi I: Lời Thì Thầm' },
      { act: 2, minDay: 11, nameVi: 'Hồi II: Vết Nứt' },
      { act: 3, minDay: 26, nameVi: 'Hồi III: Thủy Triều Câm' },
      { act: 4, minDay: 46, nameVi: 'Hồi IV: Requiem' }
    ],
    reloadData: function () {
      this.fragments = loadJson('kubejs/abyssal_data/fragments.json', { fragments: [] });
      this.whispers = loadJson('kubejs/abyssal_data/whispers.json', { whispers: [] });
      this.bossLines = loadJson('kubejs/abyssal_data/boss_lines.json', { bosses: {} });
      this.npcDialogue = loadJson('kubejs/abyssal_data/npc_dialogue.json', { gods: {} });
      this.monsterLines = loadJson('kubejs/abyssal_data/monster_lines.json', { temperaments: {} });
    }
  };

  global.AbyssalCfg.reloadData();
})();
