// priority: 100
// Abyssal Covenant — Startup Registry (CONTRACT v1.0.0)
// Registers all 27 custom items and 18 sound events in namespace `abyssal`.

const ABYSSAL_ITEMS = [
  // 9.1 Lore & Story Items
  { id: 'abyssal:lore_tablet_fragment', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:covenant_codex', stack: 1, rarity: 'rare', glow: true },
  { id: 'abyssal:true_lexicon', stack: 1, rarity: 'epic', glow: true },
  { id: 'abyssal:vessel_zero_tag', stack: 1, rarity: 'rare', glow: false },
  { id: 'abyssal:ash_memory_scroll', stack: 16, rarity: 'uncommon', glow: false },

  // 9.2 Keys & Progression Relics
  { id: 'abyssal:sculk_ward_key', stack: 16, rarity: 'rare', glow: false },
  { id: 'abyssal:brass_resonance_key', stack: 16, rarity: 'rare', glow: false },
  { id: 'abyssal:abyssal_seal_shard', stack: 64, rarity: 'rare', glow: true },
  { id: 'abyssal:unbinding_key', stack: 1, rarity: 'epic', glow: true },
  { id: 'abyssal:architect_signet', stack: 1, rarity: 'epic', glow: true },

  // 9.3 God Shrine Offerings
  { id: 'abyssal:ash_cog_offering', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:memory_vial', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:blood_seal_wax', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:abyssal_pearl_offering', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:solar_cinder', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:frost_marrow_offering', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:dream_incense', stack: 16, rarity: 'uncommon', glow: false },

  // 9.4 Boss Summon & Ritual Items
  { id: 'abyssal:goetia_sigil_blank', stack: 16, rarity: 'common', glow: false },
  { id: 'abyssal:sigil_of_bael', stack: 1, rarity: 'epic', glow: true },
  { id: 'abyssal:sigil_of_malphas', stack: 1, rarity: 'epic', glow: true },
  { id: 'abyssal:sigil_of_stolas', stack: 1, rarity: 'epic', glow: true },
  { id: 'abyssal:sigil_of_andras', stack: 1, rarity: 'epic', glow: true },
  { id: 'abyssal:sigil_of_orobas', stack: 1, rarity: 'epic', glow: true },

  // 9.5 Horror / Survival / MCA Utility Items
  { id: 'abyssal:hearth_charm', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:sculk_antidote', stack: 16, rarity: 'uncommon', glow: false },
  { id: 'abyssal:oath_ring', stack: 1, rarity: 'rare', glow: true },
  { id: 'abyssal:lantern_oil_mute', stack: 16, rarity: 'uncommon', glow: false }
];

const ABYSSAL_SOUNDS = [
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
  'abyssal:distant_bell'
];

StartupEvents.registry('item', event => {
  for (const def of ABYSSAL_ITEMS) {
    const builder = event.create(def.id).maxStackSize(def.stack).rarity(def.rarity);
    if (def.glow) {
      builder.glow(true);
    }
  }
});

StartupEvents.registry('sound_event', event => {
  for (const soundId of ABYSSAL_SOUNDS) {
    event.create(soundId);
  }
});
