// priority: 40
// Abyssal Covenant — CONTRACT v2 Custom Item Actions, Create & Fallback Recipes, LootJS & Enhanced Celestials Data

(function () {
  var A = global.Abyssal;
  var CFG = global.AbyssalCfg;

  // Disable random Enhanced Celestials lunar events so ONLY our Heat >= 50 dusk controller triggers red moon (§14)
  if (Platform.isLoaded('enhancedcelestials')) {
    ServerEvents.highPriorityData(function (event) {
      event.addJson('minecraft:enhancedcelestials/lunar/dimension_settings/overworld.json', {
        day_length: 24000,
        default: 'enhancedcelestials:default',
        max_days_between_all_events: 999999,
        min_days_between_all_events: 999999,
        requires_clear_skies: true,
        tracked_past_events_max_count: 100,
        year_length_in_days: 100
      });
    });
  }

  function pickUnreadFragmentForAct(player, currentAct) {
    var allFrags = (CFG.fragments && CFG.fragments.fragments) || [];
    if (allFrags.length === 0) return null;
    var pdata = player.persistentData;
    var seen = pdata.contains('abyssal_seen_frags') ? pdata.getCompound('abyssal_seen_frags') : null;

    var unreadInAct = [];
    var anyInAct = [];
    for (var i = 0; i < allFrags.length; i++) {
      var f = allFrags[i];
      if ((f.act || 1) <= currentAct) {
        anyInAct.push(f);
        if (!seen || !seen.contains(f.id)) {
          unreadInAct.push(f);
        }
      }
    }
    var pool = unreadInAct.length > 0 ? unreadInAct : anyInAct;
    if (pool.length === 0) return allFrags[0];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // Prevent players from ever keeping `abyssal:boss_core` display item in inventory (§12.3)
  PlayerEvents.inventoryChanged('abyssal:boss_core', function (event) {
    var p = event.player;
    if (!p || p.isCreative()) return;
    p.inventory.clear('abyssal:boss_core');
  });

  // Right-click handlers for CONTRACT v2 items
  ItemEvents.rightClicked(function (event) {
    var player = event.player;
    if (!player || player.level.isClientSide()) return;
    if (String(event.hand) !== 'MAIN_HAND') return;

    var item = event.item;
    if (!item || item.empty) return;
    var id = String(item.id);
    var server = player.server;
    var act = A.getAct(server);

    // 1. Lore Tablet Fragment
    if (id === 'abyssal:lore_tablet_fragment') {
      var frag = pickUnreadFragmentForAct(player, act);
      if (frag) {
        item.count -= 1;
        A.giveFragmentToPlayer(player, frag.id);
        player.tell(Text.of('§3[Mảnh Bia Cổ] §fNgươi giải mã được: §e' + frag.title));
      } else {
        player.tell(Text.of('§7Mảnh đá này mờ nhạt, chưa thể đọc được lúc này.'));
      }
      event.cancel();
      return;
    }

    // 2. Old Almanac (§12.3 & §18)
    if (id === 'abyssal:old_almanac') {
      if (!A.giveFragmentToPlayer(player, 'old_almanac')) {
        player.tell(Text.of('§e[Lịch Nông Cũ] §f"Một tháng trăng dài bảy mươi hai đêm: tám pha, mỗi pha chín đêm." §7(Nhưng ngoài kia trăng đổi pha mỗi đêm...)'));
      }
      event.cancel();
      return;
    }

    // 3. Covenant Codex (Church status book — NO old chat choice buttons!)
    if (id === 'abyssal:covenant_codex') {
      var cycle = A.getCycle(server);
      var phase = server.overworld().moonPhase;
      var phaseVi = CFG.MOON_PHASES_VI[phase] || String(phase);
      var demon = A.getDemonScore(player);
      var tier = A.getDemonTier(player);
      var dread = A.getDread(player);
      var awake = A.countAwakeSpirits(server);
      var bosses = A.getInt(server.persistentData, 'abyssal_bosses_slain', 0);
      var frags = A.getInt(player.persistentData, 'abyssal_fragments_read', 0);

      player.tell(Text.of('§6§l=== Kinh Thư Giáo Hội ==='));
      player.tell(Text.of('§7Chu Kỳ: §e' + cycle + ' §7| Hồi: §e' + act + ' §7| Pha Trăng: §b' + phaseVi + ' (' + phase + ')'));
      player.tell(Text.of('§7Điểm Ác Quỷ: §5' + demon + '/90 (Bậc ' + tier + ') §7| Tinh Linh: §3' + awake + '/9'));
      player.tell(Text.of('§7Kinh Hoàng: §c' + dread + '% §7| Boss Đã Hạ: §e' + bosses + '/21 §7| Mảnh Lore: §b' + frags));
      if (A.isLedgerRead(server)) {
        player.tell(Text.of('§cNhiệt Cỗ Máy: §e' + A.getHeat(server) + '% §7| Vật Chứa Đã Cắt Dây: §c' + A.countAllTrueDead(server) + '/7'));
      }
      event.cancel();
      return;
    }

    // 4. True Lexicon (§4, §9, §12.1): unlocks Vaelith true meaning, +5 Demon Score first time per player, Act II -> III
    if (id === 'abyssal:true_lexicon') {
      A.grantStageAndAdv(player, 'abyssal_lexicon_unlocked', 'lexicon_unlocked');
      A.setByte(server.persistentData, 'abyssal_lexicon_found', 1);
      A.playSoundForPlayer(player, 'abyssal:lexicon_unlock', 0.95, 1.0, 0);

      if (!player.persistentData.contains('abyssal_lexicon_scored')) {
        player.persistentData.putByte('abyssal_lexicon_scored', 1);
        A.addDemonScore(player, 5);
        player.tell(Text.of('§b[Từ Điển Thật Vaelith] §fNghĩa gốc của tiếng Vaelith vừa mở ra trước mắt ngươi §7(+5 Điểm Ác Quỷ). §fVòng tròn rỗng trên thẻ đồng không phải số 0 — đó là ký hiệu Đêm Trăng Non.'));
      } else {
        player.tell(Text.of('§b[Từ Điển Thật Vaelith] §fMọi ký tự Vaelith cổ giờ đây hiện rõ nghĩa thật.'));
      }

      if (act < 3 && global.AbyssalWorld) {
        global.AbyssalWorld.setAct(server, 3);
      }
      event.cancel();
      return;
    }

    // 5. Cycle 5 Note (§12.3): Vaelith runes before lexicon; readable Vietnamese after `abyssal_lexicon_unlocked`
    if (id === 'abyssal:cycle5_note') {
      var lastNoteTick = A.getInt(player.persistentData, 'abyssal_last_note_tick', -100);
      if (server.tickCount - lastNoteTick < 15) {
        event.cancel();
        return;
      }
      player.persistentData.putInt('abyssal_last_note_tick', server.tickCount);
      if (player.stages.has('abyssal_lexicon_unlocked')) {
        var noteBook = Item.of('minecraft:written_book', {
          title: 'Ghi Chú Chu Kỳ 5',
          author: 'Chính Ngươi (Chu Kỳ 5)',
          resolved: 1,
          pages: [
            JSON.stringify([
              { text: 'par ael, na-par ael\n\n', font: 'abyssal:vaelith', color: 'dark_aqua' },
              { text: '"Giết nàng không phải là giết nàng. Là thả nàng. Bảy mảnh, một đêm trăng non."\n\n', color: 'dark_red', bold: true },
              { text: '(Nét chữ giống hệt nét tay của ngươi, viết vội trước khi bị xóa ở chu kỳ 5.)', color: 'dark_gray', italic: true }
            ])
          ]
        });
        player.give(noteBook);
        player.tell(Text.of('§b§oNhững nét chữ cổ bỗng hiện rõ nghĩa — giống hệt nét tay của chính ngươi từ chu kỳ thứ năm.'));
      } else {
        player.tell(Text.of('par ael na-par ael sep wyr cael-oth').font('abyssal:vaelith').color('dark_aqua'));
        player.tell(Text.of('§7§oNhững nét khắc cổ trượt qua mắt mà chẳng chịu lộ nghĩa. Phải có một bản giải nghĩa cổ ngữ đâu đó ngoài kia...'));
      }
      event.cancel();
      return;
    }

    // 6. Brass Compass Blueprint (§12.3)
    if (id === 'abyssal:brass_compass_blueprint') {
      player.tell(Text.of('§6[Bản Vẽ La Bàn Đồng] §fChế tạo §eLa Bàn Đồng §fbằng §6Create Mechanical Crafting (3x3)§f: Bản Vẽ ở giữa, Đồng Thau (Brass Ingot) bốn góc, Mảnh Vọng Âm (Echo Shard) và La Bàn xung quanh.'));
      event.cancel();
      return;
    }

    // 7. Brass Compass (§12.3): points toward `abyssal_sites.core`
    if (id === 'abyssal:brass_compass') {
      var core = A.getSite(server, 'core');
      if (!core) {
        player.displayClientMessage(Text.of('§7Kim đồng thau quay cuồng, chưa bắt được nhịp lõi...'), true);
      } else {
        var dx = core.x - player.x;
        var dz = core.z - player.z;
        var dist = Math.round(Math.sqrt(dx * dx + dz * dz));
        var dirVi = '';
        if (Math.abs(dz) > Math.abs(dx) * 0.4) dirVi += (dz < 0 ? 'Bắc' : 'Nam');
        if (Math.abs(dx) > Math.abs(dz) * 0.4) dirVi += (dirVi ? '-' : '') + (dx > 0 ? 'Đông' : 'Tây');
        if (!dirVi) dirVi = 'Ngay dưới chân';
        player.displayClientMessage(
          Text.of('§6[La Bàn Đồng] §eLõi Cỗ Máy: §f' + dirVi + ' §7(~' + dist + ' khối, độ cao Y=' + core.y + ')'),
          true
        );
        // Subtle directional spark
        var len = Math.max(0.5, Math.sqrt(dx * dx + dz * dz));
        for (var s = 1; s <= 3; s++) {
          var px = player.x + (dx / len) * (s * 1.3);
          var pz = player.z + (dz / len) * (s * 1.3);
          server.runCommandSilent('particle minecraft:flame ' + px.toFixed(2) + ' ' + (player.y + 1.2).toFixed(2) + ' ' + pz.toFixed(2) + ' 0 0 0 0 1 force ' + player.username);
        }
        A.playSoundForPlayer(player, 'abyssal:engine_tick', 0.5, 1.2, 0);
      }
      event.cancel();
      return;
    }

    // 8. Ines Mercy Cup (§11.5 & §15): Shift + Right-Click confirmation -> `mercy` ending
    if (id === 'abyssal:ines_mercy_cup') {
      if (A.isWorldLockedAfterEnding(server)) {
        event.cancel();
        return;
      }
      if (!player.isCrouching()) {
        player.tell(Text.of('§e§oMặt nước trong chén phẳng lặng như giấc ngủ không tỉnh dậy. Nếu ngươi thực sự muốn uống cạn, hãy cúi mình §6[Shift]§e§o rồi nhấp môi.'));
        event.cancel();
        return;
      }
      item.count -= 1;
      var drinkLine = (CFG.vesselDialogue && CFG.vesselDialogue.ines && CFG.vesselDialogue.ines.cup_drink) ||
        'Ngủ ngon. Ta sẽ rửa chén.';
      player.tell(Text.of('§9[Ines] §f"' + drinkLine + '"'));
      player.tell(Text.of('§8§oMi mắt nặng dần. Chuông làng ngoài kia chìm vào im lặng...'));
      player.potionEffects.add('minecraft:blindness', 120, 0, false, false);
      if (global.AbyssalEndings) {
        global.AbyssalEndings.triggerEnding(server, 'mercy', player);
      }
      event.cancel();
      return;
    }

    // 9. Hearth Charm
    if (id === 'abyssal:hearth_charm') {
      item.count -= 1;
      A.addDread(player, -25);
      player.potionEffects.add('minecraft:regeneration', 160, 0, false, false);
      A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.75, 1.2, 0);
      player.tell(Text.of('§e[Bùa Lò Sưởi] §fHơi ấm quen thuộc xua tan nỗi kinh hoàng (-25 Kinh Hoàng).'));
      event.cancel();
      return;
    }

    // 10. Muted Lantern Oil
    if (id === 'abyssal:lantern_oil_mute') {
      item.count -= 1;
      player.persistentData.putInt('abyssal_mute_oil_until', server.tickCount + 6000);
      A.playSoundForPlayer(player, 'minecraft:item.bottle.empty', 0.7, 0.9, 0);
      player.tell(Text.of('§3[Dầu Đèn Tĩnh Mịch] §fNgọn lửa lặng đi trong 5 phút — tiếng thì thầm giảm một nửa.'));
      event.cancel();
      return;
    }

    // 11. Sculk Antidote (self use; curing Hollow Heart villager is handled in 05_choices_shrines_dialogue.js)
    if (id === 'abyssal:sculk_antidote') {
      item.count -= 1;
      player.removeEffect('minecraft:darkness');
      player.removeEffect('minecraft:poison');
      player.removeEffect('minecraft:wither');
      player.removeEffect('minecraft:weakness');
      A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.75, 1.0, 0);
      player.tell(Text.of('§a[Thuốc Giải Rỗng Tim] §fHơi thở trở lại sạch sẽ.'));
      event.cancel();
      return;
    }
  });

  // --- CONTRACT v2 Recipes (ZERO v1.1 removed items!) ---
  ServerEvents.recipes(function (event) {
    var hasCreate = Platform.isLoaded('create');

    if (hasCreate) {
      // Brass Compass via Create Mechanical Crafting (CONTRACT v2 §12.3 & Q-9)
      event.custom({
        type: 'create:mechanical_crafting',
        pattern: ['BEB', 'BCB', 'BPB'],
        key: {
          B: { item: 'create:brass_ingot' },
          E: { item: 'minecraft:echo_shard' },
          C: { item: 'minecraft:compass' },
          P: { item: 'abyssal:brass_compass_blueprint' }
        },
        result: { item: 'abyssal:brass_compass' }
      }).id('abyssal:create_mech_brass_compass');

      // Hollow-Heart Antidote via Create Heated Mixing (Q-9)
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

      // Veyra Ash Cog Offering via Create Deploying (Q-9)
      event.custom({
        type: 'create:deploying',
        ingredients: [
          { item: 'create:cogwheel' },
          { item: 'minecraft:charcoal' }
        ],
        results: [{ item: 'abyssal:ash_cog_offering' }]
      }).id('abyssal:create_deploying_ash_cog');

      // Malyth Memory Vial via Create Heated Mixing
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
    } else {
      event.shaped('abyssal:brass_compass', ['GEG', 'GCG', 'GPG'], {
        G: 'minecraft:gold_ingot',
        E: 'minecraft:echo_shard',
        C: 'minecraft:compass',
        P: 'abyssal:brass_compass_blueprint'
      }).id('abyssal:fallback_brass_compass');
      event.shapeless('abyssal:sculk_antidote', ['minecraft:sculk', 'minecraft:golden_apple', 'minecraft:glass_bottle']).id('abyssal:fallback_sculk_antidote');
      event.shapeless('abyssal:ash_cog_offering', ['minecraft:iron_ingot', 'minecraft:charcoal']).id('abyssal:fallback_ash_cog');
      event.shapeless('abyssal:memory_vial', ['minecraft:echo_shard', 'minecraft:glass_bottle']).id('abyssal:fallback_memory_vial');
    }

    // Standard crafting recipes for kept offerings & utility items
    event.shapeless('abyssal:covenant_codex', ['minecraft:book', 'minecraft:copper_ingot', 'minecraft:torch']).id('abyssal:covenant_codex');
    event.shapeless('abyssal:blood_seal_wax', ['minecraft:honeycomb', 'minecraft:redstone', 'minecraft:nether_wart']).id('abyssal:blood_seal_wax');
    event.shapeless('abyssal:abyssal_pearl_offering', ['minecraft:ender_pearl', 'minecraft:prismarine_crystals']).id('abyssal:abyssal_pearl_offering');
    event.shapeless('abyssal:solar_cinder', ['minecraft:blaze_powder', 'minecraft:gold_nugget', 'minecraft:glowstone_dust']).id('abyssal:solar_cinder');
    event.shapeless('abyssal:frost_marrow_offering', ['minecraft:packed_ice', 'minecraft:bone']).id('abyssal:frost_marrow_offering');
    event.shapeless('abyssal:dream_incense', ['minecraft:amethyst_shard', 'minecraft:poppy', 'minecraft:charcoal']).id('abyssal:dream_incense');
    event.shaped('abyssal:hearth_charm', [' C ', 'CLC', ' W '], { C: 'minecraft:copper_ingot', L: 'minecraft:lantern', W: 'minecraft:oak_planks' }).id('abyssal:hearth_charm');
    event.shapeless('abyssal:lantern_oil_mute', ['minecraft:glass_bottle', 'minecraft:glow_ink_sac', 'minecraft:charcoal']).id('abyssal:lantern_oil_mute');
  });

  // --- LootJS Injection (only v2 items!) ---
  if (typeof LootJS !== 'undefined') {
    LootJS.modifiers(function (event) {
      event
        .addLootTypeModifier(LootType.CHEST)
        .randomChance(0.24)
        .addLoot('abyssal:lore_tablet_fragment');

      event
        .addLootTypeModifier(LootType.CHEST)
        .randomChance(0.06)
        .addLoot('abyssal:old_almanac');
    });
  }
})();
