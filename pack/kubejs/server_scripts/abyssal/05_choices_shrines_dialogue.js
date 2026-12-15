// priority: 40
// Abyssal Covenant — Choices, Endings, 7 God Shrines & MCA Villager Reactions

(function () {
  const A = global.Abyssal;
  const CFG = global.AbyssalCfg;

  // Choice application (idempotent per choiceId)
  function applyChoice(player, choiceId, option) {
    const validOpts = CFG.CHOICES[choiceId];
    if (!validOpts || validOpts.indexOf(option) === -1) {
      return { ok: false, reason: 'Lựa chọn không hợp lệ: ' + choiceId + ' / ' + option };
    }

    // Check if any option for this choiceId is already set
    for (let i = 0; i < validOpts.length; i++) {
      const existingStage = 'abyssal_choice_' + choiceId + '_' + validOpts[i];
      if (player.stages.has(existingStage)) {
        return { ok: false, reason: 'Ngươi đã khóa lựa chọn cho "' + choiceId + '" rồi (' + validOpts[i] + ').' };
      }
    }

    if (choiceId === 'beloved_fate' && option === 'bind' && !player.stages.has('abyssal_lexicon_unlocked')) {
      return { ok: false, reason: 'Cần mở khóa Chân Tự Điển Vaelith trước khi khâu linh hồn ngoài vòng Cỗ Máy.' };
    }

    const stageName = 'abyssal_choice_' + choiceId + '_' + option;
    const advId = 'choice_' + choiceId + '_' + option;
    A.grantStageAndAdv(player, stageName, advId);
    A.playSoundForPlayer(player, 'abyssal:covenant_seal', 0.95, 0.9, 0);

    const server = player.server;
    if (choiceId === 'covenant_oath') {
      if (option === 'sworn') {
        for (const gid of CFG.GOD_IDS) A.addFavor(player, gid, 15);
        A.addKarma(player, 10);
        player.potionEffects.add('minecraft:absorption', 1200, 0, false, false);
        player.tell(Text.of('§6[Giao Ước] §fNgươi đã đọc lời thề trung thành trước Thất Thần.'));
      } else if (option === 'skeptic') {
        player.tell(Text.of('§7[Giao Ước] §fNgươi giữ im lặng, quan sát từng vết nứt của thế giới.'));
      } else if (option === 'profane') {
        A.addFavor(player, 'aureth', -25);
        A.addFavor(player, 'sereth', -25);
        A.addCorruption(player, 20);
        A.addDread(player, 15);
        player.tell(Text.of('§4[Giao Ước] §fNgươi nhổ vào ấn ký cổ. Tiếng thì thầm lập tức trỗi dậy.'));
      }
    } else if (choiceId === 'hollow_village') {
      if (option === 'purge') {
        A.addKarma(player, -30);
        A.addFavor(player, 'aureth', 20);
        A.setServerFlag(server, 'village_purged', 1);
        player.tell(Text.of('§c[Ngôi Làng Rỗng] §fNgọn lửa trắng quét sạch ngôi làng. Sự im lặng đáng sợ bao trùm.'));
      } else if (option === 'shelter') {
        A.addKarma(player, 30);
        A.addDread(player, -10);
        player.tell(Text.of('§a[Ngôi Làng Rỗng] §fNgươi che chở những người sống sót và tìm thuốc giải Sculk.'));
      } else if (option === 'harvest') {
        A.addKarma(player, -40);
        A.addCorruption(player, 25);
        A.addFavor(player, 'veyra', 20);
        player.give(Item.of('abyssal:ash_cog_offering', 2));
        player.tell(Text.of('§5[Ngôi Làng Rỗng] §fTro tàn của họ được nén thành nhiên liệu cho lò rèn Veyra.'));
      }
    } else if (choiceId === 'true_lexicon') {
      if (option === 'burn') {
        A.addFavor(player, 'aureth', 25);
        A.addFavor(player, 'malyth', 25);
        player.tell(Text.of('§6[Chân Tự Điển] §fNgươi thiêu hủy bản dịch thật. Ngôn ngữ Vaelith tiếp tục ẩn mình.'));
      } else if (option === 'publish') {
        A.grantStageAndAdv(player, 'abyssal_lexicon_unlocked', 'lexicon_unlocked');
        A.addKarma(player, 20);
        A.addFavor(player, 'malyth', -40);
        A.addFavor(player, 'sereth', -40);
        A.setServerFlag(server, 'lexicon_published', 1);
        A.playSoundForPlayer(player, 'abyssal:lexicon_unlock', 0.9, 1.0, 0);
        player.tell(Text.of('§b[Chân Tự Điển] §fSự thật về Vaelith lan khắp thế gian. Thất Thần không thể che giấu nữa!'));
      } else if (option === 'hoard') {
        A.grantStageAndAdv(player, 'abyssal_lexicon_unlocked', 'lexicon_unlocked');
        A.addFavor(player, 'kaelen', 15);
        A.addKarma(player, -10);
        A.playSoundForPlayer(player, 'abyssal:lexicon_unlock', 0.85, 1.0, 0);
        player.tell(Text.of('§5[Chân Tự Điển] §fNgươi giữ riêng bí mật từ điển cổ cho ván cờ của riêng mình.'));
      }
    } else if (choiceId === 'architect_engine') {
      if (option === 'fuel') {
        A.addFavor(player, 'veyra', 30);
        A.addInt(server.persistentData, 'abyssal_day_offset', 2, -30, 120, 0);
        player.tell(Text.of('§6[Cỗ Máy Thực Tại] §fBánh răng khổng lồ quay nhanh hơn trong tiếng rên siết.'));
      } else if (option === 'sabotage') {
        A.addFavor(player, 'veyra', -50);
        A.addFavor(player, 'aureth', -50);
        A.setServerFlag(server, 'engine_overloaded', 1);
        A.playSoundForPlayer(player, 'abyssal:engine_overload', 1.0, 0.9, 0);
        player.tell(Text.of('§b[Cỗ Máy Thực Tại] §fTrục chính của Cỗ Máy rạn vỡ! Bầu trời sắp rung chuyển.'));
      } else if (option === 'hijack') {
        A.addCorruption(player, 25);
        A.setServerFlag(server, 'engine_hijacked', 1);
        A.playSoundForPlayer(player, 'abyssal:engine_overload', 1.0, 1.1, 0);
        player.tell(Text.of('§5[Cỗ Máy Thực Tại] §fNgươi đã cấy dấu ấn của chính mình vào lõi Kiến Tạo Sư.'));
      }
    } else if (choiceId === 'beloved_fate') {
      if (option === 'protect') {
        A.addKarma(player, 25);
        player.potionEffects.add('minecraft:weakness', 1200, 0, false, false);
        player.tell(Text.of('§a[Định Mệnh Người Thương] §fNgươi tự nhận lời nguyền thay cho người mình trân quý.'));
      } else if (option === 'sacrifice') {
        A.addKarma(player, -60);
        A.addCorruption(player, 35);
        A.addFavor(player, 'sereth', 30);
        A.addFavor(player, 'nyxar', 30);
        player.tell(Text.of('§4[Định Mệnh Người Thương] §fLò sưởi tắt ngấm. Sereth và Nyxar ghi nhận món tế phẩm đắt giá.'));
      } else if (option === 'bind') {
        A.addKarma(player, 20);
        A.setServerFlag(server, 'beloved_bound', 1);
        player.tell(Text.of('§d[Định Mệnh Người Thương] §fHai linh hồn được khâu ngoài vòng tái khởi động của Cỗ Máy.'));
      }
    } else if (choiceId === 'orobas_verdict') {
      if (option === 'seal') {
        player.tell(Text.of('§6[Phán Quyết Orobas] §fNgươi chọn khóa chặt Bảy Mươi Hai Ác Quỷ thêm một kỷ nguyên.'));
      } else if (option === 'unmake') {
        A.grantStageAndAdv(player, 'abyssal_boss_orobas_spared', 'boss_orobas_spared');
        player.tell(Text.of('§b[Phán Quyết Orobas] §fChiếc Chìa Khóa Giải Ấn rung lên — Orobas hạ cánh, chờ Giao Ước tan vỡ.'));
      } else if (option === 'ascend') {
        A.grantStageAndAdv(player, 'abyssal_boss_orobas_spared', 'boss_orobas_spared');
        player.tell(Text.of('§5[Phán Quyết Orobas] §fNgươi bước lên ngai thứ tám của Kiến Tạo Sư.'));
      }
      evaluateEndings(player);
    }

    return { ok: true };
  }

  function evaluateEndings(player) {
    if (!player.stages.has('abyssal_act_4')) {
      return null;
    }
    const karma = A.getKarma(player);
    const corr = A.getCorruption(player);
    const dread = A.getDread(player);

    let endingId = null;
    let titleVi = '';

    // Order prioritizes specific secret/liberation/hearth paths before fallback warden
    if (
      player.stages.has('abyssal_lexicon_unlocked') &&
      player.stages.has('abyssal_choice_true_lexicon_publish') &&
      player.stages.has('abyssal_choice_architect_engine_sabotage') &&
      player.stages.has('abyssal_choice_orobas_verdict_unmake') &&
      karma >= 0
    ) {
      endingId = 'unbinding_dawn';
      titleVi = 'Kết Cục II: Bình Minh Gỡ Ấn';
    } else if (
      player.stages.has('abyssal_choice_architect_engine_hijack') &&
      player.stages.has('abyssal_choice_orobas_verdict_ascend')
    ) {
      endingId = 'eighth_architect';
      titleVi = 'Kết Cục III: Kiến Tạo Sư Thứ Tám';
    } else if (
      (player.stages.has('abyssal_choice_covenant_oath_profane') || player.stages.has('abyssal_choice_beloved_fate_sacrifice')) &&
      corr >= 80 && dread >= 65
    ) {
      endingId = 'hollow_symphony';
      titleVi = 'Kết Cục IV: Giao Hưởng Rỗng';
    } else if (
      player.stages.has('abyssal_choice_hollow_village_shelter') &&
      (player.stages.has('abyssal_choice_beloved_fate_protect') || player.stages.has('abyssal_choice_beloved_fate_bind')) &&
      karma >= 40 && corr < 40
    ) {
      endingId = 'silent_hearth';
      titleVi = 'Kết Cục V: Ngọn Lửa Tĩnh Lặng';
    } else if (
      player.stages.has('abyssal_choice_orobas_verdict_seal') &&
      (player.stages.has('abyssal_choice_architect_engine_fuel') || player.stages.has('abyssal_choice_covenant_oath_sworn')) &&
      karma >= 10 && corr < 50
    ) {
      endingId = 'covenant_warden';
      titleVi = 'Kết Cục I: Người Canh Gác Giao Ước';
    }

    if (endingId) {
      A.grantStageAndAdv(player, 'abyssal_ending_' + endingId, 'ending_' + endingId);
      A.playSoundForPlayer(player, 'abyssal:ending_requiem', 1.0, 1.0, 0);
      player.tell(Text.of('§6§l===================================='));
      player.tell(Text.of('§e§l' + titleVi));
      player.tell(Text.of('§7Số phận của Vật Chứa Số 0 đã được khắc lên Giao Ước Vực Thẳm.'));
      player.tell(Text.of('§6§l===================================='));
      return endingId;
    }
    return null;
  }

  function sendChoicePrompt(player, choiceId, promptVi, optionsInfo) {
    player.tell(Text.of('§3§l[Quyết Định Giao Ước] §f' + promptVi));
    for (let i = 0; i < optionsInfo.length; i++) {
      const opt = optionsInfo[i];
      player.tell(
        Text.of('  ▶ [' + opt.label + '] ')
          .color(opt.color || 'aqua')
          .clickRunCommand('/abyssal choose ' + choiceId + ' ' + opt.opt)
          .hover(Text.of(opt.desc))
      );
    }
  }

  global.AbyssalChoices = {
    applyChoice: applyChoice,
    evaluateEndings: evaluateEndings,
    sendChoicePrompt: sendChoicePrompt
  };

  // Shrine Detection & Interaction on Block Right-Click
  function matchShrineGod(block) {
    const bid = String(block.id);
    const godIds = CFG.GOD_IDS;
    for (let i = 0; i < godIds.length; i++) {
      const gid = godIds[i];
      const g = CFG.GODS[gid];
      if (g.blocks.indexOf(bid) !== -1) {
        // Check adjacent block within 1 block to avoid accidental trigger on random gold/stone
        const pos = block;
        const level = block.level;
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -1; dz <= 1; dz++) {
              if (dx === 0 && dy === 0 && dz === 0) continue;
              const nb = level.getBlock(pos.x + dx, pos.y + dy, pos.z + dz);
              const nbid = String(nb.id);
              if (nbid !== bid && g.blocks.indexOf(nbid) !== -1) {
                return g;
              }
            }
          }
        }
      }
    }
    return null;
  }

  function getGodDialogue(godId, mode, favor, hasLexicon) {
    const gods = (CFG.npcDialogue && CFG.npcDialogue.gods) || {};
    const entry = gods[godId] || {};
    if (mode === 'reject') {
      return entry.reject_line || entry.reject || 'Điện thờ quay lưng lại với ngươi.';
    }
    if (mode === 'accept') {
      if (entry.accept_lines) {
        if (favor < -10) return entry.accept_lines.hostile || entry.accept_lines.neutral;
        if (favor >= 30) return entry.accept_lines.devoted || entry.accept_lines.neutral;
        return entry.accept_lines.neutral;
      }
      return entry.accept || 'Lễ vật đã được tiếp nhận.';
    }
    if (hasLexicon && Array.isArray(entry.post_lexicon_lines) && entry.post_lexicon_lines.length > 0) {
      return entry.post_lexicon_lines[Math.floor(Math.random() * entry.post_lexicon_lines.length)];
    }
    if (entry.accept_lines) return entry.accept_lines.neutral || '...';
    return entry.greeting_early || '...';
  }

  BlockEvents.rightClicked(event => {
    const player = event.player;
    if (!player || player.level.isClientSide()) return;
    if (String(event.hand) !== 'MAIN_HAND') return;

    const held = player.mainHandItem;
    const heldId = held.empty ? '' : String(held.id);

    // Quick check: only run shrine neighbor scan if holding an offering OR empty hand + sneaking
    const isOffering = heldId.indexOf('abyssal:') === 0;
    if (!isOffering && !player.crouching) return;

    const god = matchShrineGod(event.block);
    if (!god) return;

    const hasLexicon = player.stages.has('abyssal_lexicon_unlocked');
    const favor = A.getFavor(player, god.id);

    if (heldId === god.offering) {
      if (favor < -30) {
        A.playSoundForPlayer(player, 'abyssal:shrine_reject', 0.9, 0.85, 0);
        player.tell(Text.of('§c[' + god.nameVi + '] §f' + getGodDialogue(god.id, 'reject', favor, hasLexicon)));
      } else {
        held.count -= 1;
        const newFavor = A.addFavor(player, god.id, 15);
        A.addDread(player, -10);
        player.potionEffects.add(god.effect, 2400, 0, false, false);
        A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.9, 1.0, 0);
        player.tell(Text.of('§6[' + god.nameVi + '] §f' + getGodDialogue(god.id, 'accept', newFavor, hasLexicon)));
      }
      event.cancel();
    } else if (held.empty && player.crouching) {
      player.tell(Text.of('§3[' + god.nameVi + '] §o"' + getGodDialogue(god.id, 'greet', favor, hasLexicon) + '"'));
      player.tell(Text.of(god.vaelith).font('abyssal:vaelith').color(god.color));
      A.addDread(player, -3);
      event.cancel();
    }
  });

  // MCA Reborn / Villager Interactions & Peaceful Boss Sparing (Stolas / Vassago)
  ItemEvents.entityInteracted(event => {
    const player = event.player;
    const target = event.target;
    if (!player || !target || player.level.isClientSide()) return;
    if (String(event.hand) !== 'MAIN_HAND') return;
    const targetType = String(target.type);
    const item = event.item;
    const itemId = (item && !item.empty) ? String(item.id) : '';

    // Peaceful ritual to spare Stolas (Dead King) or Vassago (Frostmaw)
    if (targetType === 'irons_spellbooks:dead_king' && (itemId === 'abyssal:true_lexicon' || itemId === 'abyssal:memory_vial' || itemId === 'abyssal:dream_incense')) {
      if (!player.stages.has('abyssal_boss_stolas_spared')) {
        if (itemId !== 'abyssal:true_lexicon') item.count -= 1;
        A.grantStageAndAdv(player, 'abyssal_boss_stolas_spared', 'boss_stolas_spared');
        A.addKarma(player, 15);
        A.playSoundForPlayer(player, 'abyssal:lexicon_unlock', 0.9, 1.0, 0);
        player.tell(Text.of('§b[Stolas — Thân Vương #36] §f"Ngươi chọn lắng nghe thay vì chém giết. Hãy mang tri thức Vaelith thật đi."'));
        player.give(Item.of('abyssal:true_lexicon', 1));
        target.discard();
      }
      event.cancel();
      return;
    }

    if (targetType === 'mowziesmobs:frostmaw' && (itemId === 'abyssal:frost_marrow_offering' || itemId === 'abyssal:hearth_charm' || itemId === 'abyssal:dream_incense')) {
      if (!player.stages.has('abyssal_boss_vassago_spared')) {
        item.count -= 1;
        A.grantStageAndAdv(player, 'abyssal_boss_vassago_spared', 'boss_vassago_spared');
        A.addKarma(player, 12);
        A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.9, 0.95, 0);
        player.tell(Text.of('§9[Vassago — Thân Vương #3] §f"Tiếng gào băng giá lắng xuống... cảm ơn vì đã không đánh thức nỗi đau trong ta."'));
        target.discard();
      }
      event.cancel();
      return;
    }

    if (targetType.indexOf('villager') === -1 || targetType.indexOf('zombie') !== -1) return;
    if (!item || item.empty) {
      if (player.crouching && CFG.npcDialogue && CFG.npcDialogue.villager_archetypes) {
        const archetypes = Object.keys(CFG.npcDialogue.villager_archetypes);
        const hash = Math.abs(String(target.uuid).charCodeAt(0) + String(target.uuid).charCodeAt(1));
        const archKey = archetypes[hash % archetypes.length];
        const arch = CFG.npcDialogue.villager_archetypes[archKey];
        const act = A.getCurrentAct(player.server);
        const dread = A.getDread(player);
        const lineKey = (act <= 2 ? 'act_1_2_' : 'act_3_4_') + (dread >= 40 ? 'high_dread' : 'low_dread');
        const line = arch[lineKey] || arch.act_1_2_low_dread;
        player.tell(Text.of('§e[' + arch.name_vi + '] §o"' + line + '"'));
        event.cancel();
      }
      return;
    }

    if (itemId === 'abyssal:hearth_charm') {
      item.count -= 1;
      A.addDread(player, -15);
      A.addKarma(player, 3);
      A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.7, 1.2, 0);
      player.tell(Text.of('§e[Dân làng] §f"Cảm ơn bạn... hơi ấm của chiếc bùa giúp tôi bớt nghe thấy tiếng gõ."'));
      event.cancel();
    } else if (itemId === 'abyssal:sculk_antidote') {
      item.count -= 1;
      A.addKarma(player, 8);
      A.addCorruption(player, -5);
      A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.8, 1.0, 0);
      player.tell(Text.of('§a[Dân làng] §f"Lớp tro xám trong hơi thở tan biến rồi... bạn thật sự không bỏ rơi chúng tôi."'));
      if (!player.stages.has('abyssal_choice_hollow_village_shelter') &&
          !player.stages.has('abyssal_choice_hollow_village_purge') &&
          !player.stages.has('abyssal_choice_hollow_village_harvest')) {
        sendChoicePrompt(player, 'hollow_village', 'Bạn đã tìm ra cách chữa bệnh rỗng cho dân làng. Bạn chọn thế nào?', [
          { opt: 'shelter', label: 'Che Chở & Chữa Trị', color: 'green', desc: '+30 Karma, -10 Dread' },
          { opt: 'purge', label: 'Thanh Tẩy Bằng Lửa', color: 'red', desc: '-30 Karma, +20 Favor Aureth' },
          { opt: 'harvest', label: 'Thu Hoạch Nhiên Liệu', color: 'dark_purple', desc: '-40 Karma, +25 Corruption, +20 Favor Veyra' }
        ]);
      }
      event.cancel();
    } else if (itemId === 'abyssal:oath_ring') {
      const spouseName = target.customName ? String(target.customName.string) : 'Người Thương';
      if (!item.nbt) {
        item.nbt = { abyssal_bound_name: spouseName };
      } else {
        item.nbt.putString('abyssal_bound_name', spouseName);
      }
      A.addKarma(player, 10);
      A.addDread(player, -20);
      A.playSoundForPlayer(player, 'abyssal:covenant_seal', 0.8, 1.15, 0);
      player.tell(Text.of('§d[Nhẫn Giao Ước] §fLời thề đã gắn kết ngươi và §e' + spouseName + '§f ngoài vòng lãng quên.'));
      if (!player.stages.has('abyssal_choice_beloved_fate_protect') &&
          !player.stages.has('abyssal_choice_beloved_fate_sacrifice') &&
          !player.stages.has('abyssal_choice_beloved_fate_bind') &&
          A.getCurrentAct(player.server) >= 3) {
        sendChoicePrompt(player, 'beloved_fate', 'Cỗ Máy Thực Tại đang nhắm vào ký ức của người thương. Ngươi chọn?', [
          { opt: 'protect', label: 'Gánh Nguyền Thay', color: 'green', desc: '+25 Karma, tự nhận lời nguyền tạm' },
          { opt: 'bind', label: 'Khâu Ngoài Chu Kỳ', color: 'light_purple', desc: '+20 Karma (cần Chân Tự Điển)' },
          { opt: 'sacrifice', label: 'Hiến Tế Cho Giao Ước', color: 'dark_red', desc: '-60 Karma, +35 Corruption' }
        ]);
      }
      event.cancel();
    }
  });
})();
