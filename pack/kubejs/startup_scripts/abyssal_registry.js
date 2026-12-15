// priority: 100
// Abyssal Covenant — Startup Registry (CONTRACT v2.0.0 — CANON v3 "Tám Pha Trăng")
// Registers all 23 custom items, 22 custom blocks, and 30 sound events in namespace `abyssal`.

var $IntegerProperty = Java.loadClass('net.minecraft.world.level.block.state.properties.IntegerProperty');
var $BooleanProperty = Java.loadClass('net.minecraft.world.level.block.state.properties.BooleanProperty');

var ABYSSAL_PROP_TALLY_COUNT = $IntegerProperty.create('count', 7, 15);
var ABYSSAL_PROP_SEAL_BROKEN = $BooleanProperty.create('broken');

// Expose properties on global for server scripts
global.ABYSSAL_PROP_TALLY_COUNT = ABYSSAL_PROP_TALLY_COUNT;
global.ABYSSAL_PROP_SEAL_BROKEN = ABYSSAL_PROP_SEAL_BROKEN;

var ABYSSAL_ITEMS = [
  // 12.1 Kept Lore & Story Items (4)
  { id: 'abyssal:lore_tablet_fragment', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:covenant_codex', stack: 1, rarity: 'rare', glow: true },
  { id: 'abyssal:true_lexicon', stack: 1, rarity: 'epic', glow: true },
  { id: 'abyssal:vessel_zero_tag', stack: 1, rarity: 'rare', glow: false },

  // 12.1 Kept 7 God Shrine Offerings (7)
  { id: 'abyssal:ash_cog_offering', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:memory_vial', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:blood_seal_wax', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:abyssal_pearl_offering', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:solar_cinder', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:frost_marrow_offering', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:dream_incense', stack: 16, rarity: 'uncommon', glow: false },

  // 12.1 Kept Utility Items (3)
  { id: 'abyssal:hearth_charm', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:sculk_antidote', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:lantern_oil_mute', stack: 16, rarity: 'uncommon', glow: false },

  // 12.3 Added v2 Items (9)
  { id: 'abyssal:cycle5_note', stack: 1, rarity: 'rare', glow: true },
  { id: 'abyssal:old_almanac', stack: 1, rarity: 'uncommon', glow: false },
  { id: 'abyssal:brass_compass_blueprint', stack: 1, rarity: 'rare', glow: false },
  { id: 'abyssal:brass_compass', stack: 1, rarity: 'epic', glow: true },
  { id: 'abyssal:ines_mercy_cup', stack: 1, rarity: 'rare', glow: false },
  { id: 'abyssal:ines_frost_needle', stack: 1, rarity: 'rare', glow: false },
  { id: 'abyssal:core_extractor', stack: 1, rarity: 'rare', glow: false },
  { id: 'abyssal:sky_memory', stack: 1, rarity: 'epic', glow: true },
  { id: 'abyssal:boss_core', stack: 1, rarity: 'epic', glow: true }
];

var ABYSSAL_COFFIN_IDS = [
  'abyssal:coffin_full',
  'abyssal:coffin_waning_gibbous',
  'abyssal:coffin_third_quarter',
  'abyssal:coffin_waning_crescent',
  'abyssal:coffin_waxing_crescent',
  'abyssal:coffin_first_quarter',
  'abyssal:coffin_waxing_gibbous'
];

var ABYSSAL_SEAL_IDS = [
  'abyssal:seal_aureth',
  'abyssal:seal_thalor',
  'abyssal:seal_veyra',
  'abyssal:seal_nyxar',
  'abyssal:seal_kaelen',
  'abyssal:seal_sereth'
];

var ABYSSAL_SOUNDS = [
  // 12.6 Kept from v1.1 (21)
  'abyssal:whisper_act1',
  'abyssal:whisper_act2',
  'abyssal:whisper_act3',
  'abyssal:whisper_act4',
  'abyssal:dread_heartbeat',
  'abyssal:dread_sting',
  'abyssal:vaelith_chant_short',
  'abyssal:shrine_accept',
  'abyssal:shrine_reject',
  'abyssal:covenant_seal',
  'abyssal:engine_tick',
  'abyssal:engine_overload',
  'abyssal:boss_awaken_fire',
  'abyssal:boss_awaken_void',
  'abyssal:boss_awaken_tide',
  'abyssal:boss_awaken_frost',
  'abyssal:lexicon_unlock',
  'abyssal:ending_requiem',
  'abyssal:ambient_footstep',
  'abyssal:ambient_breathing',
  'abyssal:distant_bell',

  // 12.6 Added in v2.0 (9)
  'abyssal:bell_opening',
  'abyssal:bell_self_toll',
  'abyssal:bell_heat_toll',
  'abyssal:bell_reset',
  'abyssal:string_snap',
  'abyssal:seal_crack',
  'abyssal:spirit_wake',
  'abyssal:memory_flood',
  'abyssal:true_moon_rise',

  // False Treasure Room (7:3 Mimic Vault) (2)
  'abyssal:mimic_creak',
  'abyssal:mimic_ambush'
];

StartupEvents.registry('item', function (event) {
  for (var i = 0; i < ABYSSAL_ITEMS.length; i++) {
    var def = ABYSSAL_ITEMS[i];
    var builder = event.create(def.id).maxStackSize(def.stack).rarity(def.rarity);
    if (def.glow) {
      builder.glow(true);
    }
  }
});

StartupEvents.registry('block', function (event) {
  // 7 Moon-Phase Coffins
  for (var i = 0; i < ABYSSAL_COFFIN_IDS.length; i++) {
    event.create(ABYSSAL_COFFIN_IDS[i])
      .stoneSoundType()
      .unbreakable()
      .resistance(3600000);
  }

  // Central New Moon Coffin
  event.create('abyssal:coffin_new')
    .stoneSoundType()
    .unbreakable()
    .resistance(3600000);

  // Tally Wall (property count = 7..15, default 7)
  event.create('abyssal:tally_wall')
    .stoneSoundType()
    .unbreakable()
    .resistance(3600000)
    .property(ABYSSAL_PROP_TALLY_COUNT)
    .defaultState(function (state) {
      state.set(ABYSSAL_PROP_TALLY_COUNT, 7);
    });

  // Crypt Seal Door
  event.create('abyssal:seal_door')
    .stoneSoundType()
    .unbreakable()
    .resistance(3600000);

  // 6 God Seals (property broken = false|true, default false)
  for (var j = 0; j < ABYSSAL_SEAL_IDS.length; j++) {
    event.create(ABYSSAL_SEAL_IDS[j])
      .stoneSoundType()
      .unbreakable()
      .resistance(3600000)
      .lightLevel(0.45)
      .property(ABYSSAL_PROP_SEAL_BROKEN)
      .defaultState(function (state) {
        state.set(ABYSSAL_PROP_SEAL_BROKEN, false);
      });
  }

  // Wren's Heart Lever
  event.create('abyssal:heart_lever')
    .stoneSoundType()
    .hardness(3.0)
    .resistance(1200)
    .notSolid();

  // Ledger Table (Ancient City core room)
  event.create('abyssal:ledger_table')
    .stoneSoundType()
    .unbreakable()
    .resistance(3600000)
    .lightLevel(0.25);

  // Eighth Axle (empty slot; gives cycle5_note, sit 10s -> eighth_seat)
  event.create('abyssal:eighth_axle')
    .stoneSoundType()
    .unbreakable()
    .resistance(3600000)
    .lightLevel(0.35);

  // Machine Core (center of 8 axles; broken in ending `name`)
  event.create('abyssal:machine_core')
    .glassSoundType()
    .unbreakable()
    .resistance(3600000)
    .lightLevel(0.85);

  // Elin's Memory Vial Chest
  event.create('abyssal:memory_vial_chest')
    .woodSoundType()
    .unbreakable()
    .resistance(3600000)
    .lightLevel(0.2);

  // Relic Chest (holds previous cycle inventory)
  event.create('abyssal:relic_chest')
    .woodSoundType()
    .unbreakable()
    .resistance(3600000);
});

StartupEvents.registry('sound_event', function (event) {
  for (var i = 0; i < ABYSSAL_SOUNDS.length; i++) {
    event.create(ABYSSAL_SOUNDS[i]);
  }
});
