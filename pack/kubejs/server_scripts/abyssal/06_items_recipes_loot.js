// priority: 30
// Abyssal Covenant — Custom Item Actions, Create & Fallback Recipes, LootJS Fragment Injection

(function () {
  const A = global.Abyssal;
  const CFG = global.AbyssalCfg;

  // Map sigil items -> target boss entity ID & awaken sound
  const SIGIL_SUMMONS = {
    'abyssal:sigil_of_bael': { entity: 'cataclysm:ignis', name: 'Bael', sound: 'abyssal:boss_awaken_fire', minAct: 3 },
    'abyssal:sigil_of_malphas': { entity: 'cataclysm:the_harbinger', name: 'Malphas', sound: 'abyssal:engine_overload', minAct: 3 },
    'abyssal:sigil_of_stolas': { entity: 'irons_spellbooks:dead_king', name: 'Stolas', sound: 'abyssal:boss_awaken_void', minAct: 3 },
    'abyssal:sigil_of_andras': { entity: 'deeperdarker:stalker', name: 'Andras', sound: 'abyssal:boss_awaken_void', minAct: 3 }
  };

  function pickUnreadFragmentForAct(player, currentAct) {
    const allFrags = (CFG.fragments && CFG.fragments.fragments) || [];
    if (allFrags.length === 0) return null;
    const pdata = player.persistentData;
    const seen = pdata.contains('abyssal_seen_frags') ? pdata.getCompound('abyssal_seen_frags') : null;

    const unreadInAct = [];
    const anyInAct = [];
    for (let i = 0; i < allFrags.length; i++) {
      const f = allFrags[i];
      if ((f.act || 1) <= currentAct) {
        anyInAct.push(f);
        if (!seen || !seen.contains(f.id)) {
          unreadInAct.push(f);
        }
      }
    }
    const pool = unreadInAct.length > 0 ? unreadInAct : anyInAct;
    if (pool.length === 0) return allFrags[0];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // Right-click item handlers
  ItemEvents.rightClicked(event => {
    const player = event.player;
    if (!player || player.level.isClientSide()) return;
    if (String(event.hand) !== 'MAIN_HAND') return;

    const item = event.item;
    if (!item || item.empty) return;
    const id = String(item.id);
    const server = player.server;
    const act = A.getCurrentAct(server);

    if (id === 'abyssal:lore_tablet_fragment') {
      const frag = pickUnreadFragmentForAct(player, act);
      if (frag) {
        item.count -= 1;
        A.giveFragmentToPlayer(player, frag.id);
        player.tell(Text.of('§3[Mảnh Bia Cổ] §fNgươi giải mã được mảnh ký ức: §e' + frag.title));
      } else {
        player.tell(Text.of('§7Mảnh đá này mờ nhạt, chưa thể đọc được lúc này.'));
      }
      event.cancel();
      return;
    }

    if (id === 'abyssal:ash_memory_scroll') {
      item.count -= 1;
      const actFrags = ['frag_018', 'frag_026', 'frag_034', 'frag_040'];
      const pick = actFrags[Math.min(act - 1, actFrags.length - 1)];
      if (!A.giveFragmentToPlayer(player, pick)) {
        const f = pickUnreadFragmentForAct(player, act);
        if (f) A.giveFragmentToPlayer(player, f.id);
      }
      player.tell(Text.of('§7[Cuộn Tro Ký Ức] §fLớp tro rơi xuống, để lộ dòng thú tội cháy dở.'));
      event.cancel();
      return;
    }

    if (id === 'abyssal:covenant_codex') {
      const day = A.getEffectiveDay(server);
      const karma = A.getKarma(player);
      const corr = A.getCorruption(player);
      const dread = A.getDread(player);
      const frags = A.getInt(player.persistentData, 'abyssal_fragments_read', 0);
      player.tell(Text.of('§6§l=== Kinh Thư Giao Ước ==='));
      player.tell(Text.of('§7Hồi: §e' + act + ' §7| Ngày Hiệu Lực: §e' + day + ' §7| Mảnh Lore: §b' + frags));
      player.tell(Text.of('§7Karma: §a' + karma + ' §7| Tha Hóa: §5' + corr + '% §7| Kinh Hoàng: §c' + dread + '%'));

      // Offer Act I Covenant Oath if not yet chosen
      const hasOath = CFG.CHOICES.covenant_oath.some(o => player.stages.has('abyssal_choice_covenant_oath_' + o));
      if (!hasOath && global.AbyssalChoices) {
        global.AbyssalChoices.sendChoicePrompt(player, 'covenant_oath', 'Khi mở Kinh Thư lần đầu, ngươi tuyên thệ với Giao Ước như thế nào?', [
          { opt: 'sworn', label: 'Tuyên Thệ Trung Thành', color: 'gold', desc: '+15 Favor Thất Thần, +10 Karma' },
          { opt: 'skeptic', label: 'Giữ Thái Độ Hoài Nghi', color: 'gray', desc: 'Trung lập, tự tìm mảnh ghép thật' },
          { opt: 'profane', label: 'Phỉ Báng Giao Ước', color: 'dark_red', desc: '-25 Favor Aureth/Sereth, +20 Tha Hóa, +15 Kinh Hoàng' }
        ]);
      }
      event.cancel();
      return;
    }

    if (id === 'abyssal:true_lexicon') {
      A.grantStageAndAdv(player, 'abyssal_lexicon_unlocked', 'lexicon_unlocked');
      A.playSoundForPlayer(player, 'abyssal:lexicon_unlock', 0.9, 1.0, 0);
      const hasLexChoice = CFG.CHOICES.true_lexicon.some(o => player.stages.has('abyssal_choice_true_lexicon_' + o));
      if (!hasLexChoice && global.AbyssalChoices) {
        global.AbyssalChoices.sendChoicePrompt(player, 'true_lexicon', 'Chân Tự Điển hé lộ ý nghĩa thật của chữ Vaelith. Ngươi xử lý cuốn sách ra sao?', [
          { opt: 'publish', label: 'Công Bố Cho Nhân Gian', color: 'aqua', desc: 'Mở khóa sự thật toàn thế giới, +20 Karma, -40 Favor Malyth/Sereth' },
          { opt: 'hoard', label: 'Giữ Làm Bí Mật Riêng', color: 'light_purple', desc: '+15 Favor Kaelen, -10 Karma' },
          { opt: 'burn', label: 'Thiêu Hủy Để Giữ Yên Ổn', color: 'gold', desc: '+25 Favor Aureth/Malyth, khóa kết cục Giải Ấn' }
        ]);
      } else {
        player.tell(Text.of('§b[Chân Tự Điển] §fMọi ký tự Vaelith giờ đây không còn che giấu được ngươi nữa.'));
      }
      event.cancel();
      return;
    }

    if (id === 'abyssal:hearth_charm') {
      item.count -= 1;
      A.addDread(player, -25);
      player.potionEffects.add('minecraft:regeneration', 160, 0, false, false);
      A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.75, 1.2, 0);
      player.tell(Text.of('§e[Bùa Lò Sưởi] §fHơi ấm quen thuộc xua tan bóng tối trong tâm trí (-25 Kinh Hoàng).'));
      event.cancel();
      return;
    }

    if (id === 'abyssal:lantern_oil_mute') {
      item.count -= 1;
      player.persistentData.putInt('abyssal_mute_oil_until', server.tickCount + 6000);
      A.playSoundForPlayer(player, 'minecraft:item.bottle.empty', 0.7, 0.9, 0);
      player.tell(Text.of('§3[Dầu Đèn Tĩnh Mịch] §fNgọn lửa lặng đi trong 5 phút — tiếng thì thầm giảm một nửa.'));
      event.cancel();
      return;
    }

    if (id === 'abyssal:sculk_antidote') {
      item.count -= 1;
      A.addCorruption(player, -5);
      player.removeEffect('minecraft:darkness');
      player.removeEffect('minecraft:poison');
      player.removeEffect('minecraft:wither');
      A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.75, 1.0, 0);
      player.tell(Text.of('§a[Thuốc Giải Sculk] §fMáu trong huyết quản trở lại trong sạch (-5 Tha Hóa).'));
      event.cancel();
      return;
    }

    if (id === 'abyssal:unbinding_key' || id === 'abyssal:architect_signet') {
      const hasEngine = CFG.CHOICES.architect_engine.some(o => player.stages.has('abyssal_choice_architect_engine_' + o));
      if (!hasEngine && act >= 3 && global.AbyssalChoices) {
        global.AbyssalChoices.sendChoicePrompt(player, 'architect_engine', 'Cỗ Máy Thực Tại đang ở ngay trước ngưỡng. Ngươi định làm gì với lõi vận hành?', [
          { opt: 'fuel', label: 'Tiếp Nhiên Liệu Bảo Trì', color: 'gold', desc: '+30 Favor Veyra, tăng tốc chu kỳ' },
          { opt: 'sabotage', label: 'Phá Hủy Trục Chính', color: 'aqua', desc: '-50 Favor Veyra/Aureth, mở đường Giải Ấn' },
          { opt: 'hijack', label: 'Chiếm Quyền Kiến Tạo Sư', color: 'dark_purple', desc: '+25 Tha Hóa, mở đường Kiến Tạo Sư Thứ Tám' }
        ]);
        event.cancel();
        return;
      }
    }

    if (id === 'abyssal:sigil_of_orobas') {
      const hasVerdict = CFG.CHOICES.orobas_verdict.some(o => player.stages.has('abyssal_choice_orobas_verdict_' + o));
      if (!hasVerdict && act >= 4 && global.AbyssalChoices) {
        A.playSoundForPlayer(player, 'abyssal:boss_awaken_void', 0.9, 0.9, 0);
        global.AbyssalChoices.sendChoicePrompt(player, 'orobas_verdict', 'Orobas ngước nhìn ngươi từ đỉnh Hư Không. Phán quyết cuối cùng của ngươi là gì?', [
          { opt: 'seal', label: 'Niêm Phong Giao Ước', color: 'gold', desc: 'Giữ trật tự hiện tại' },
          { opt: 'unmake', label: 'Gỡ Ấn Vực Thẳm', color: 'aqua', desc: 'Phá vỡ Cỗ Máy Thực Tại' },
          { opt: 'ascend', label: 'Bước Lên Ngai Thứ Tám', color: 'dark_purple', desc: 'Trở thành Kiến Tạo Sư mới' }
        ]);
      } else {
        player.tell(Text.of('§5[Ấn Triệu Hồi Orobas] §7Ấn ký này chỉ thức tỉnh ở Hồi IV (Ngày Hiệu Lực 46+).'));
      }
      event.cancel();
      return;
    }

    const summonDef = SIGIL_SUMMONS[id];
    if (summonDef) {
      if (act < summonDef.minAct) {
        player.tell(Text.of('§7Ấn ký rung khẽ rồi tắt lịm. Cần đạt Hồi ' + summonDef.minAct + ' để đánh thức ' + summonDef.name + '.'));
        event.cancel();
        return;
      }
      const spawnX = Math.floor(player.x + 4);
      const spawnY = Math.floor(player.y + 1);
      const spawnZ = Math.floor(player.z + 4);
      const ent = player.level.createEntity(summonDef.entity);
      if (ent) {
        ent.setPosition(spawnX, spawnY, spawnZ);
        ent.spawn();
        item.count -= 1;
        A.playSoundForPlayer(player, summonDef.sound, 1.0, 0.9, 0);
        player.tell(Text.of('§4[Nghi Lễ Goetia] §fẤn ký rách toạc! §e' + summonDef.name + ' §fđã hiện hình gần ngươi!'));
      } else {
        player.tell(Text.of('§cKhông thể triệu hồi ' + summonDef.entity + ' tại đây.'));
      }
      event.cancel();
    }
  });

  // Recipes (Create integration via event.custom + crafting fallbacks)
  ServerEvents.recipes(event => {
    const hasCreate = Platform.isLoaded('create');

    if (hasCreate) {
      // Blank Goetia Sigil via Mechanical Press
      event.custom({
        type: 'create:pressing',
        ingredients: [{ item: 'minecraft:paper' }],
        results: [{ item: 'abyssal:goetia_sigil_blank' }]
      }).id('abyssal:create_pressing_sigil_blank');

      // Brass Resonance Key via Deploying
      event.custom({
        type: 'create:deploying',
        ingredients: [
          { item: 'create:brass_ingot' },
          { item: 'minecraft:echo_shard' }
        ],
        results: [{ item: 'abyssal:brass_resonance_key' }]
      }).id('abyssal:create_deploying_brass_key');

      // Ash Cog Offering via Deploying
      event.custom({
        type: 'create:deploying',
        ingredients: [
          { item: 'create:cogwheel' },
          { item: 'minecraft:charcoal' }
        ],
        results: [{ item: 'abyssal:ash_cog_offering' }]
      }).id('abyssal:create_deploying_ash_cog');

      // Memory Vial via Heated Mixing
      event.custom({
        type: 'create:mixing',
        heatRequirement: 'heated',
        ingredients: [
          { item: 'minecraft:echo_shard' },
          { item: 'minecraft:glass_bottle' },
          { fluid: 'minecraft:water', amount: 250 }
        ],
        results: [{ item: 'abyssal:memory_vial' }]
      }).id('abyssal:create_mixing_memory_vial');

      // Sculk Antidote via Heated Mixing
      event.custom({
        type: 'create:mixing',
        heatRequirement: 'heated',
        ingredients: [
          { item: 'minecraft:sculk' },
          { item: 'minecraft:golden_apple' },
          { item: 'minecraft:glass_bottle' }
        ],
        results: [{ item: 'abyssal:sculk_antidote' }]
      }).id('abyssal:create_mixing_sculk_antidote');

      // Unbinding Key & Architect Signet via Mechanical Crafting
      event.custom({
        type: 'create:mechanical_crafting',
        pattern: [' S ', 'SLS', ' S '],
        key: {
          S: { item: 'abyssal:abyssal_seal_shard' },
          L: { item: 'abyssal:true_lexicon' }
        },
        result: { item: 'abyssal:unbinding_key' }
      }).id('abyssal:create_mech_unbinding_key');

      event.custom({
        type: 'create:mechanical_crafting',
        pattern: [' B ', 'BVB', ' S '],
        key: {
          B: { item: 'create:brass_ingot' },
          V: { item: 'abyssal:vessel_zero_tag' },
          S: { item: 'abyssal:abyssal_seal_shard' }
        },
        result: { item: 'abyssal:architect_signet' }
      }).id('abyssal:create_mech_architect_signet');

      event.custom({
        type: 'create:deploying',
        ingredients: [
          { item: 'create:brass_ingot' },
          { item: 'abyssal:abyssal_seal_shard' }
        ],
        results: [{ item: 'abyssal:vessel_zero_tag' }]
      }).id('abyssal:create_deploying_vessel_zero_tag');
    } else {
      // Fallbacks if Create is not present
      event.shapeless('abyssal:goetia_sigil_blank', ['minecraft:paper', 'minecraft:copper_ingot']).id('abyssal:fallback_sigil_blank');
      event.shapeless('abyssal:brass_resonance_key', ['minecraft:gold_ingot', 'minecraft:echo_shard']).id('abyssal:fallback_brass_key');
      event.shapeless('abyssal:ash_cog_offering', ['minecraft:iron_ingot', 'minecraft:charcoal']).id('abyssal:fallback_ash_cog');
      event.shapeless('abyssal:memory_vial', ['minecraft:echo_shard', 'minecraft:glass_bottle']).id('abyssal:fallback_memory_vial');
      event.shapeless('abyssal:sculk_antidote', ['minecraft:sculk', 'minecraft:golden_apple', 'minecraft:glass_bottle']).id('abyssal:fallback_sculk_antidote');
      event.shaped('abyssal:unbinding_key', [' S ', 'SLS', ' S '], { S: 'abyssal:abyssal_seal_shard', L: 'abyssal:true_lexicon' }).id('abyssal:fallback_unbinding_key');
      event.shaped('abyssal:architect_signet', [' G ', 'GVG', ' S '], { G: 'minecraft:gold_ingot', V: 'abyssal:vessel_zero_tag', S: 'abyssal:abyssal_seal_shard' }).id('abyssal:fallback_architect_signet');
      event.shapeless('abyssal:vessel_zero_tag', ['minecraft:gold_ingot', 'abyssal:abyssal_seal_shard', 'minecraft:name_tag']).id('abyssal:fallback_vessel_zero_tag');
    }

    // Standard crafting recipes for story backups, offerings, charms, keys, and Goetia sigils
    event.shapeless('abyssal:covenant_codex', ['minecraft:book', 'minecraft:copper_ingot', 'minecraft:torch']).id('abyssal:covenant_codex');
    event.shapeless('abyssal:ash_memory_scroll', ['minecraft:paper', 'minecraft:charcoal', 'abyssal:lore_tablet_fragment']).id('abyssal:ash_memory_scroll');
    event.shaped('abyssal:true_lexicon', [' S ', 'KBF', ' S '], { S: 'abyssal:abyssal_seal_shard', K: 'abyssal:sculk_ward_key', B: 'minecraft:book', F: 'abyssal:lore_tablet_fragment' }).id('abyssal:true_lexicon');
    event.shaped('abyssal:sculk_ward_key', [' E ', 'EDE', ' C '], { E: 'minecraft:echo_shard', D: 'minecraft:deepslate', C: 'minecraft:copper_ingot' }).id('abyssal:sculk_ward_key');
    event.shapeless('abyssal:blood_seal_wax', ['minecraft:honeycomb', 'minecraft:redstone', 'minecraft:nether_wart']).id('abyssal:blood_seal_wax');
    event.shapeless('abyssal:abyssal_pearl_offering', ['minecraft:ender_pearl', 'minecraft:prismarine_crystals']).id('abyssal:abyssal_pearl_offering');
    event.shapeless('abyssal:solar_cinder', ['minecraft:blaze_powder', 'minecraft:gold_nugget', 'minecraft:glowstone_dust']).id('abyssal:solar_cinder');
    event.shapeless('abyssal:frost_marrow_offering', ['minecraft:packed_ice', 'minecraft:bone']).id('abyssal:frost_marrow_offering');
    event.shapeless('abyssal:dream_incense', ['minecraft:amethyst_shard', 'minecraft:poppy', 'minecraft:charcoal']).id('abyssal:dream_incense');

    event.shaped('abyssal:hearth_charm', [' C ', 'CLC', ' W '], { C: 'minecraft:copper_ingot', L: 'minecraft:lantern', W: 'minecraft:oak_planks' }).id('abyssal:hearth_charm');
    event.shaped('abyssal:oath_ring', [' G ', 'GNG', ' G '], { G: 'minecraft:gold_ingot', N: 'minecraft:amethyst_shard' }).id('abyssal:oath_ring');
    event.shapeless('abyssal:lantern_oil_mute', ['minecraft:glass_bottle', 'minecraft:glow_ink_sac', 'minecraft:charcoal']).id('abyssal:lantern_oil_mute');

    event.shaped('abyssal:sigil_of_bael', [' B ', 'SGS', ' B '], { B: 'minecraft:blaze_rod', S: 'abyssal:abyssal_seal_shard', G: 'abyssal:goetia_sigil_blank' }).id('abyssal:sigil_of_bael');
    event.shaped('abyssal:sigil_of_malphas', [' R ', 'SGS', ' R '], { R: 'minecraft:redstone_block', S: 'abyssal:abyssal_seal_shard', G: 'abyssal:goetia_sigil_blank' }).id('abyssal:sigil_of_malphas');
    event.shaped('abyssal:sigil_of_stolas', [' A ', 'SGS', ' A '], { A: 'minecraft:amethyst_shard', S: 'abyssal:abyssal_seal_shard', G: 'abyssal:goetia_sigil_blank' }).id('abyssal:sigil_of_stolas');
    event.shaped('abyssal:sigil_of_andras', [' E ', 'SGS', ' E '], { E: 'minecraft:echo_shard', S: 'abyssal:abyssal_seal_shard', G: 'abyssal:goetia_sigil_blank' }).id('abyssal:sigil_of_andras');
    event.shaped('abyssal:sigil_of_orobas', [' P ', 'SGS', ' P '], { P: 'minecraft:ender_eye', S: 'abyssal:abyssal_seal_shard', G: 'abyssal:goetia_sigil_blank' }).id('abyssal:sigil_of_orobas');
  });

  // LootJS chest fragment injection (act-gated when opened via lore_tablet_fragment)
  if (typeof LootJS !== 'undefined') {
    LootJS.modifiers(event => {
      event
        .addLootTypeModifier(LootType.CHEST)
        .randomChance(0.24)
        .addLoot('abyssal:lore_tablet_fragment');

      event
        .addLootTypeModifier(LootType.CHEST)
        .randomChance(0.10)
        .addLoot('abyssal:goetia_sigil_blank');

      event
        .addLootTypeModifier(LootType.CHEST)
        .randomChance(0.12)
        .addLoot('abyssal:ash_memory_scroll');

      event
        .addLootTableModifier('minecraft:chests/ancient_city')
        .randomChance(0.35)
        .addLoot('abyssal:vessel_zero_tag');
    });
  }
})();
