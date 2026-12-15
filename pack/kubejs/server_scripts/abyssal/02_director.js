// priority: 60
// Abyssal Covenant — World Director (CONTRACT v2.0.0)
// Handles: World Init & Sites (§13), Multiplayer Shards & Opening (§11.1, §16), Strict PvP Block,
// Act Milestones (§4), Machine Heat & Dawn Bell (§7), Enhanced Celestials Sync (§14),
// 9 Spirit Passives (§8), World Tier Reactions (§9), Seven Threads (§14), Stress/Dread Model (§3.2).

(function () {
  var A = global.Abyssal;
  var CFG = global.AbyssalCfg;

  // Initialize server persistent state on first world load
  function initServerState(server) {
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_cycle')) pdata.putInt('abyssal_cycle', 8);
    if (!pdata.contains('abyssal_act')) pdata.putInt('abyssal_act', 1);
    if (!pdata.contains('abyssal_bosses_slain')) pdata.putInt('abyssal_bosses_slain', 0);
    if (!pdata.contains('abyssal_lexicon_found')) pdata.putByte('abyssal_lexicon_found', 0);
    if (!pdata.contains('abyssal_ledger_read')) pdata.putByte('abyssal_ledger_read', 0);
    if (!pdata.contains('abyssal_heat')) pdata.putInt('abyssal_heat', 0);
    if (!pdata.contains('abyssal_bell_warned')) pdata.putInt('abyssal_bell_warned', 0);
    if (!pdata.contains('abyssal_choice_hollow_heart')) pdata.putString('abyssal_choice_hollow_heart', '');
    if (!pdata.contains('abyssal_hollow_progress')) {
      pdata.put('abyssal_hollow_progress', { purge: 0, cure: 0, harvest: 0 });
    }
    if (!pdata.contains('abyssal_all_strings_cut')) pdata.putByte('abyssal_all_strings_cut', 0);
    if (!pdata.contains('abyssal_core_broken')) pdata.putByte('abyssal_core_broken', 0);
    if (!pdata.contains('abyssal_ending')) pdata.putString('abyssal_ending', '');

    for (var i = 0; i < CFG.VESSEL_IDS.length; i++) {
      A.getVesselState(server, CFG.VESSEL_IDS[i]);
    }
    A.getSpiritsArray(server);
  }

  function initPlayerDefaults(server, player) {
    var pdata = player.persistentData;
    if (!pdata.contains('abyssal_demon')) pdata.putInt('abyssal_demon', 0);
    if (!pdata.contains('abyssal_dread')) pdata.putInt('abyssal_dread', 0);
    if (!pdata.contains('abyssal_kneel')) pdata.putString('abyssal_kneel', '');
    if (!pdata.contains('abyssal_fragments_read')) pdata.putInt('abyssal_fragments_read', 0);
    if (!pdata.contains('abyssal_last_whisper_tick')) pdata.putLong('abyssal_last_whisper_tick', 0);

    for (var i = 0; i < CFG.VESSEL_IDS.length; i++) {
      var bKey = 'abyssal_bond_' + CFG.VESSEL_IDS[i];
      if (!pdata.contains(bKey)) pdata.putInt(bKey, 0);
    }

    // Assign shard slot 0..7 for multiplayer (§16)
    if (!pdata.contains('abyssal_shard_slot')) {
      var nextSlot = A.getInt(server.persistentData, 'abyssal_shard_count', 0);
      var assigned = Math.min(7, nextSlot);
      pdata.putInt('abyssal_shard_slot', assigned);
      server.persistentData.putInt('abyssal_shard_count', Math.min(8, nextSlot + 1));
    }

    A.recordPlayerTier(server, player, A.getDemonTier(player));
    A.syncPlayerActStages(player, A.getAct(server));
    A.syncPlayerSpiritStages(server, player);
  }

  // Build minimal canonical Crypt & Core site anchors around world spawn (§13)
  function ensureSitesInitialized(server, anchorPlayer) {
    if (A.getSite(server, 'crypt')) return;
    var level = server.overworld();
    var sx = anchorPlayer ? Math.floor(anchorPlayer.x) : 0;
    var sz = anchorPlayer ? Math.floor(anchorPlayer.z) : 0;
    var sy = anchorPlayer ? Math.floor(anchorPlayer.y) : 70;

    // Crypt on surface at anchor; Core directly beneath Crypt in Deep Dark layer (y = -48)
    A.setSite(server, 'crypt', sx, sy, sz, 'minecraft:overworld');
    A.setSite(server, 'core', sx, -48, sz, 'minecraft:overworld');
    // Village ~200 blocks east, Dock ~360 blocks south, Ines Hut ~360 blocks north
    A.setSite(server, 'village', sx + 200, sy, sz, 'minecraft:overworld');
    A.setSite(server, 'dock', sx + 200, 64, sz + 240, 'minecraft:overworld');
    A.setSite(server, 'ines_hut', sx + 200, sy + 8, sz - 240, 'minecraft:overworld');

    // 7 God Shrines (§5 & §13)
    A.setSite(server, 'shrine_malyth', sx, sy, sz - 6, 'minecraft:overworld');
    A.setSite(server, 'shrine_aureth', sx + 204, sy, sz - 8, 'minecraft:overworld');
    A.setSite(server, 'shrine_veyra', sx + 192, sy, sz + 8, 'minecraft:overworld');
    A.setSite(server, 'shrine_sereth', sx + 208, sy, sz + 8, 'minecraft:overworld');
    A.setSite(server, 'shrine_kaelen', sx + 228, sy, sz + 18, 'minecraft:overworld');
    A.setSite(server, 'shrine_thalor', sx + 200, 65, sz + 244, 'minecraft:overworld');
    A.setSite(server, 'shrine_nyxar', sx + 200, sy + 8, sz - 244, 'minecraft:overworld');

    // Place Crypt key blocks safely on loaded chunks around anchor
    try {
      level.getBlock(sx, sy - 1, sz).set('abyssal:coffin_new');
      // 7 Moon-phase coffins arranged in circle in exact phase order 0,1,2,3,5,6,7
      var coffinRing = [
        { dx: 0, dz: -4, id: 'abyssal:coffin_full' },
        { dx: 3, dz: -3, id: 'abyssal:coffin_waning_gibbous' },
        { dx: 4, dz: 0, id: 'abyssal:coffin_third_quarter' },
        { dx: 3, dz: 3, id: 'abyssal:coffin_waning_crescent' },
        { dx: -3, dz: 3, id: 'abyssal:coffin_waxing_crescent' },
        { dx: -4, dz: 0, id: 'abyssal:coffin_first_quarter' },
        { dx: -3, dz: -3, id: 'abyssal:coffin_waxing_gibbous' }
      ];
      for (var c = 0; c < coffinRing.length; c++) {
        level.getBlock(sx + coffinRing[c].dx, sy - 1, sz + coffinRing[c].dz).set(coffinRing[c].id);
      }
      // Tally wall, Memory Vial Chest, Relic Chest
      var cycleCount = Math.min(15, Math.max(7, A.getCycle(server) - 1));
      level.getBlock(sx - 4, sy, sz - 4).set('abyssal:tally_wall', { count: String(cycleCount) });
      level.getBlock(sx + 4, sy, sz - 4).set('abyssal:memory_vial_chest');
      level.getBlock(sx, sy, sz + 4).set('abyssal:relic_chest');

      // Crypt entrance seal blocks (6 god seals around antechamber gate)
      var sealOffsets = [
        { dx: -3, dy: 1, dz: -5, id: 'abyssal:seal_aureth' },
        { dx: -2, dy: 1, dz: -5, id: 'abyssal:seal_thalor' },
        { dx: -1, dy: 1, dz: -5, id: 'abyssal:seal_veyra' },
        { dx: 1, dy: 1, dz: -5, id: 'abyssal:seal_nyxar' },
        { dx: 2, dy: 1, dz: -5, id: 'abyssal:seal_kaelen' },
        { dx: 3, dy: 1, dz: -5, id: 'abyssal:seal_sereth' }
      ];
      for (var s = 0; s < sealOffsets.length; s++) {
        level.getBlock(sx + sealOffsets[s].dx, sy + sealOffsets[s].dy, sz + sealOffsets[s].dz)
          .set(sealOffsets[s].id, { broken: 'false' });
      }
      // Malyth shrine pair in antechamber
      level.getBlock(sx, sy, sz - 6).set('minecraft:chiseled_deepslate');
      level.getBlock(sx, sy + 1, sz - 6).set('minecraft:soul_lantern');

      // Core room blocks directly below Crypt (y = -48)
      level.getBlock(sx, -48, sz).set('abyssal:machine_core');
      level.getBlock(sx + 2, -48, sz).set('abyssal:ledger_table');
      level.getBlock(sx - 2, -48, sz).set('abyssal:eighth_axle');
    } catch (e) {
      console.warn('[Abyssal] Crypt/Core anchor placement note: ' + e);
    }
  }

  // Seal or unseal the Crypt door (CONTRACT v2 §4, §12.4)
  function setCryptDoorSealed(server, sealed) {
    var crypt = A.getSite(server, 'crypt');
    if (!crypt) return;
    var level = server.overworld();
    try {
      var blockId = sealed ? 'abyssal:seal_door' : 'minecraft:air';
      level.getBlock(crypt.x, crypt.y, crypt.z - 5).set(blockId);
      level.getBlock(crypt.x, crypt.y + 1, crypt.z - 5).set(blockId);
    } catch (e) {}
  }

  var SEAL_BLOCK_MAP = {
    aureth: 'abyssal:seal_aureth',
    thalor: 'abyssal:seal_thalor',
    veyra: 'abyssal:seal_veyra',
    nyxar: 'abyssal:seal_nyxar',
    kaelen: 'abyssal:seal_kaelen',
    sereth: 'abyssal:seal_sereth'
  };

  function updateCryptSealBlock(server, godId, broken) {
    var crypt = A.getSite(server, 'crypt');
    if (!crypt) return;
    var idx = CFG.SEAL_GOD_IDS.indexOf(godId);
    var blockId = SEAL_BLOCK_MAP[godId];
    if (idx === -1 || !blockId) return;
    var offsets = [-3, -2, -1, 1, 2, 3];
    var level = server.overworld();
    try {
      level.getBlock(crypt.x + offsets[idx], crypt.y + 1, crypt.z - 5)
        .set(blockId, { broken: broken ? 'true' : 'false' });
    } catch (e) {}
  }

  function updateTallyWall(server, cycleNum) {
    var crypt = A.getSite(server, 'crypt');
    if (!crypt) return;
    var count = Math.min(15, Math.max(7, cycleNum - 1));
    try {
      server.overworld().getBlock(crypt.x - 4, crypt.y, crypt.z - 4)
        .set('abyssal:tally_wall', { count: String(count) });
    } catch (e) {}
  }

  // --- Act Transitions (§4) ---
  function setAct(server, newAct) {
    var clamped = A.clamp(newAct, 1, 4);
    var prev = A.getAct(server);
    if (clamped <= prev) return;
    server.persistentData.putInt('abyssal_act', clamped);

    var players = server.players;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      A.syncPlayerActStages(p, clamped);
      p.tell(Text.of('§3§l[' + (CFG.ACT_NAMES_VI[clamped] || ('Hồi ' + clamped)) + ']'));
      A.playSoundForPlayer(p, 'abyssal:covenant_seal', 0.9, 0.9, 0);
    }

    var vd = CFG.vesselDialogue || {};
    var nd = CFG.npcDialogue || {};

    if (clamped === 2) {
      // Hollis sends player out; Oda & Ines appear; Hollow Heart starts
      var sendoff = (nd.hollis && nd.hollis.act2_sendoff) ||
        'Ngươi đã hoàn thành ba cuộc thánh chiến đầu. Biển của Oda và vùng tuyết của Ines đang chờ ngoài kia.';
      for (var j = 0; j < players.length; j++) {
        players[j].tell(Text.of('§6[Cha Sở Hollis] §f"' + sendoff + '"'));
        players[j].tell(Text.of('§7[Làng Đầu Tiên] §oDịch Rỗng Tim vừa bùng phát ở cuối làng. Năm người dân đang ho ra bụi sculk...'));
      }
      if (global.AbyssalVessels) {
        global.AbyssalVessels.spawnHollowHeartInfected(server);
      }
    } else if (clamped === 3) {
      // True Lexicon found; Wren gives Brass Compass Blueprint
      var bpLine = (vd.wren && vd.wren.act3_blueprint) ||
        'Cầm lấy. Bản vẽ la bàn. Đồng thau đúc cùng lò với trục quay thì kim luôn chỉ về lõi.';
      for (var k = 0; k < players.length; k++) {
        players[k].tell(Text.of('§e[Wren] §f"' + bpLine + '"'));
        players[k].give(Item.of('abyssal:brass_compass_blueprint', 1));
      }
    } else if (clamped === 4) {
      // Sereth demands debt if Rosa is still alive
      if (A.getVesselState(server, 'rosa').true_dead === 0) {
        var demand = (vd.sereth_demand && vd.sereth_demand.line) ||
          'Người thương của ngươi đang đeo nhẫn của ta. Ngồi vào ghế thứ tám, và nó sống trọn đời trong bếp lửa ấy.';
        for (var m = 0; m < players.length; m++) {
          players[m].tell(Text.of('§4[Đền Sereth] §f"' + demand + '"'));
        }
      }
    }
  }

  // --- Opening Scene (§11.1 & §16) ---
  function playOpeningForPlayer(server, player) {
    var slot = A.getInt(player.persistentData, 'abyssal_shard_slot', 0);
    var cycle = A.getCycle(server);
    var vd = CFG.vesselDialogue || {};
    var elin = vd.elin || {};

    player.potionEffects.add('minecraft:blindness', 80, 0, false, false);
    A.playSoundForPlayer(player, 'abyssal:bell_opening', 1.0, 1.0, 0);

    // Ensure player holds Hollow-Circle Brass Tag
    if (!player.inventory.contains(Item.of('abyssal:vessel_zero_tag'))) {
      player.give(Item.of('abyssal:vessel_zero_tag', 1));
    }

    if (slot === 0) {
      var openLine = cycle >= 9
        ? (elin.cycle9_opening || 'Ngươi... tỉnh rồi à? Ta là Elin. Ta... trông hầm mộ này cho Giáo Hội.')
        : (elin.crypt_opening || 'Ngươi... tỉnh rồi à? Ta là Elin. Ta trông hầm mộ này cho Giáo Hội.');
      var urgentLine = elin.crypt_urgent || 'Kẻ từ mộ lên mà không vào làng trước khi chuông tối điểm thì bị coi là quỷ. Đi với ta.';
      var tallyLine = elin.crypt_tally_glance || 'Đừng nhìn tường. Chỉ là vết của người trông mộ trước. Đi thôi.';

      server.scheduleInTicks(50, function () {
        if (!player.isAlive()) return;
        player.tell(Text.of('§b[Elin] §f"' + openLine + '"'));
      });
      server.scheduleInTicks(110, function () {
        if (!player.isAlive()) return;
        player.tell(Text.of('§b[Elin] §f"' + urgentLine + '"'));
      });
      server.scheduleInTicks(170, function () {
        if (!player.isAlive()) return;
        player.tell(Text.of('§b[Elin] §f"' + tallyLine + '"'));
      });
    } else {
      // Late shard player (slots 1..7)
      var crypt = A.getSite(server, 'crypt');
      if (crypt) {
        var angle = (slot * Math.PI * 2) / 7;
        player.teleportTo(
          crypt.x + Math.round(Math.cos(angle) * 2),
          crypt.y,
          crypt.z + Math.round(Math.sin(angle) * 2)
        );
      }
      if (!A.isLedgerRead(server)) {
        var lateLine = elin.late_shard || '...thêm một người nữa à?';
        server.scheduleInTicks(50, function () {
          if (player.isAlive()) {
            player.tell(Text.of('§b[Elin] §f"' + lateLine + '"'));
          }
        });
      }
    }
  }

  // --- Dawn Cycle Tick: Heat +3, Bell Warnings, Vessel Respawns, Enhanced Celestials ---
  function onMinecraftDawn(server, worldDay) {
    // Respawn any non-true-dead vessels marked respawn_at_dawn (§6.2)
    for (var i = 0; i < CFG.VESSEL_IDS.length; i++) {
      var vid = CFG.VESSEL_IDS[i];
      var vs = A.getVesselState(server, vid);
      if (vs.respawn_at_dawn === 1 && vs.true_dead === 0) {
        A.updateVesselState(server, vid, { alive: 1, respawn_at_dawn: 0 });
        if (global.AbyssalVessels) {
          global.AbyssalVessels.onVesselDawnRespawn(server, vid);
        }
      }
    }

    // Heat rises +3/day after Ledger read (§7)
    if (A.isLedgerRead(server) && !A.isWorldLockedAfterEnding(server)) {
      var newHeat = A.addHeat(server, 3);
      if (newHeat < 100) {
        var tolls = 0;
        var warnTier = 0;
        if (newHeat >= 90) { tolls = 3; warnTier = 3; }
        else if (newHeat >= 75) { tolls = 2; warnTier = 2; }
        else if (newHeat >= 50) { tolls = 1; warnTier = 1; }

        if (tolls > 0) {
          server.persistentData.putInt('abyssal_bell_warned', Math.max(A.getInt(server.persistentData, 'abyssal_bell_warned', 0), warnTier));
          for (var t = 0; t < tolls; t++) {
            (function (idx) {
              server.scheduleInTicks(idx * 35, function () {
                A.playSoundForAll(server, 'abyssal:bell_heat_toll', 0.9, 0.9 - idx * 0.04);
              });
            })(t);
          }
          var players = server.players;
          for (var p = 0; p < players.length; p++) {
            players[p].displayClientMessage(
              Text.of('§c§oChuông làng điểm ' + tolls + ' tiếng lúc bình minh... (Nhiệt Cỗ Máy: ' + newHeat + '%)'),
              true
            );
          }
        }
      }
    }
  }

  // Enhanced Celestials night sync (§7 & §14): red moon ONLY when Heat >= 50 AND moonPhase != 4
  function syncNightLunarEvent(server) {
    if (!Platform.isLoaded('enhancedcelestials')) return;
    var level = server.overworld();
    var moonPhase = level.moonPhase;
    var heat = A.getHeat(server);
    var shouldOverheat = heat >= 50 && moonPhase !== 4 && !A.isWorldLockedAfterEnding(server);
    try {
      if (shouldOverheat) {
        server.runCommandSilent('enhancedcelestials setLunarEvent enhancedcelestials:blood_moon');
      } else {
        server.runCommandSilent('enhancedcelestials setLunarEvent enhancedcelestials:default');
      }
    } catch (e) {}
  }

  // --- 9 Spirits Passive Powers (§8) & Seven Threads (§14) ---
  function applySpiritPassivesAndThreads(server, player, tick) {
    if (player.isSpectator()) return;
    var level = player.level;
    var isNight = level.isNight();

    // 1. Uun: Night Vision when light <= 4
    if (player.stages.has('abyssal_spirit_uun')) {
      var light = 15;
      try { light = player.block.light; } catch (e) {}
      if (light <= 4) {
        player.potionEffects.add('minecraft:night_vision', 260, 0, false, false);
      }
    }

    // 3. Tiir: Immune to Darkness
    if (player.stages.has('abyssal_spirit_tiir')) {
      if (player.hasEffect('minecraft:darkness')) {
        player.removeEffect('minecraft:darkness');
      }
    }

    // 4. Wyth: Nighttime hostile mobs within 16 blocks get Glowing
    if (isNight && player.stages.has('abyssal_spirit_wyth')) {
      var box = AABB.of(player.x - 16, player.y - 8, player.z - 16, player.x + 16, player.y + 8, player.z + 8);
      var nearby = level.getEntitiesWithin(box);
      for (var i = 0; i < nearby.length; i++) {
        var mob = nearby[i];
        if (mob && mob.isLiving() && mob.isMonster()) {
          mob.potionEffects.add('minecraft:glowing', 60, 0, false, false);
        }
      }
    }

    // 5. Oru: Nighttime Strength I
    if (isNight && player.stages.has('abyssal_spirit_oru')) {
      player.potionEffects.add('minecraft:strength', 120, 0, false, false);
    }

    // 8. Imre OR (ledger_read && dread >= 60): Render Seven Threads (§14)
    var showThreads = A.isLedgerRead(server) && !A.isCoreBroken(server) &&
      (player.stages.has('abyssal_spirit_imre') || A.getDread(player) >= 60);
    if (showThreads) {
      for (var v = 0; v < CFG.VESSEL_IDS.length; v++) {
        var vid = CFG.VESSEL_IDS[v];
        var vs = A.getVesselState(server, vid);
        if (vs.true_dead === 1 || vs.alive === 0) continue;
        var site = A.getSite(server, CFG.VESSELS[vid].siteKey);
        if (!site) continue;
        var dx = site.x - player.x;
        var dz = site.z - player.z;
        var dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 0.5) continue;
        var ux = dx / dist;
        var uz = dz / dist;
        for (var step = 1; step <= 4; step++) {
          var px = player.x + ux * (step * 1.1);
          var py = player.y + 1.15 + (step * 0.05);
          var pz = player.z + uz * (step * 1.1);
          server.runCommandSilent(
            'particle minecraft:end_rod ' + px.toFixed(2) + ' ' + py.toFixed(2) + ' ' + pz.toFixed(2) + ' 0 0 0 0 1 force ' + player.username
          );
        }
      }
    }
  }

  // --- Stress / Dread Model (§3.2) & Environmental Vessel Effects (§5) ---
  function evaluatePlayerStress(server, player, act, intensity) {
    if (A.isCoreBroken(server)) {
      if (A.getDread(player) > 0) A.addDread(player, -10);
      return;
    }

    var pdata = player.persistentData;
    var level = player.level;
    var tick = server.tickCount;

    var light = 15;
    try { light = player.block.light; } catch (e) {}
    var biomeId = '';
    try { biomeId = String(player.block.biomeId); } catch (e) {}

    var delta = 0;
    var isNight = level.isNight();
    var isUnderground = player.y < 45;
    var isDeepDark = biomeId.indexOf('deep_dark') !== -1 || biomeId.indexOf('sculk') !== -1;

    if (light <= 4) delta += 2;
    if (isUnderground && light <= 7) delta += 1;
    if (isDeepDark) delta += 2;
    if (player.health < player.maxHealth * 0.45) delta += 2;

    if (isNight) {
      var otherNear = false;
      var players = server.players;
      for (var i = 0; i < players.length; i++) {
        var other = players[i];
        if (other !== player && other.level === level && other.distanceToEntity(player) <= 32) {
          otherNear = true;
          break;
        }
      }
      if (!otherNear) delta += 1;
    }

    if (light >= 11 && !isNight && !isUnderground) delta -= 3;
    else if (light >= 11) delta -= 1;

    var muteUntil = A.getInt(pdata, 'abyssal_mute_oil_until', 0);
    if (delta > 0 && tick < muteUntil) {
      delta = Math.max(0, Math.floor(delta * 0.5));
    }

    var mult = intensity === 'low' ? 0.5 : (intensity === 'nightmare' ? 1.6 : 1.0);
    if (delta > 0) {
      delta = Math.max(1, Math.round(delta * mult + (act >= 3 ? 1 : 0)));
    }

    var newDread = A.addDread(player, delta);
    if (newDread >= 60 && tick % 200 === 0 && A.getVesselState(server, 'yara').true_dead === 0) {
      A.playSoundForPlayer(player, 'abyssal:dread_heartbeat', 0.55 + (newDread - 60) * 0.01, 0.95, 0);
    }

    // Demon Tier >= 2 night villager reaction (§9)
    var tier = A.getDemonTier(player);
    if (tier >= 2 && isNight && !A.isCoreBroken(server)) {
      var vbox = AABB.of(player.x - 10, player.y - 3, player.z - 10, player.x + 10, player.y + 3, player.z + 10);
      var ents = level.getEntitiesWithin(vbox);
      for (var j = 0; j < ents.length; j++) {
        var ent = ents[j];
        var etype = String(ent.type);
        if (etype.indexOf('villager') !== -1 && etype.indexOf('zombie') === -1) {
          // Gently push villager indoors / away
          var vx = ent.x - player.x;
          var vz = ent.z - player.z;
          var vd = Math.max(0.5, Math.sqrt(vx * vx + vz * vz));
          ent.setMotion((vx / vd) * 0.25, 0.05, (vz / vd) * 0.25);
        }
      }
    }

    // Lucia true_dead environmental effect (§5): false sun dims (gray sky/twilight atmosphere)
    if (A.getVesselState(server, 'lucia').true_dead === 1 && !A.isCoreBroken(server) && !isNight) {
      // Subtle gray gloom reminder when outdoors under the weakened false sun
      if (tick % 600 === 0 && light >= 12) {
        player.displayClientMessage(Text.of('§7§oMặt trời giả xám nhạt... giữa ban ngày vẫn thấy những đốm sao mờ.'), true);
      }
    }
  }

  // --- Events ---
  ServerEvents.loaded(function (event) {
    initServerState(event.server);
  });

  PlayerEvents.loggedIn(function (event) {
    var player = event.player;
    var server = event.server;
    if (!server) return;
    initServerState(server);
    initPlayerDefaults(server, player);
    ensureSitesInitialized(server, player);

    if (!player.persistentData.contains('abyssal_opened_cycle') ||
        player.persistentData.getInt('abyssal_opened_cycle') !== A.getCycle(server)) {
      player.persistentData.putInt('abyssal_opened_cycle', A.getCycle(server));
      playOpeningForPlayer(server, player);
    }
  });

  // Strict PvP Block (§16) + Zhaal Spirit Save (§8)
  EntityEvents.hurt(function (event) {
    var entity = event.entity;
    if (!entity || !entity.isPlayer()) return;

    // 1. Absolute PvP block (New Moon cannot swallow New Moon)
    if (event.source && event.source.player && event.source.player !== entity) {
      event.cancel();
      return;
    }

    // 2. Zhaal keeps player from true death after all 7 strings are cut (§8)
    if (entity.server && A.isAllStringsCut(entity.server) && entity.stages.has('abyssal_spirit_zhaal')) {
      if (entity.health - event.damage <= 0.5) {
        event.cancel();
        entity.health = Math.max(4, entity.maxHealth * 0.35);
        entity.potionEffects.add('minecraft:regeneration', 100, 1, false, false);
        entity.potionEffects.add('minecraft:resistance', 60, 2, false, false);
        A.playSoundForPlayer(entity, 'abyssal:spirit_wake', 0.9, 0.85, 0);
        entity.tell(Text.of('§3[Zhaal, Kẻ Đóng Tháng] §o"Chưa phải lúc ngã xuống. Đi tắt mặt trăng giả đi."'));
      }
    }
  });

  // Player death after all strings cut when awake spirits < 9 triggers bell (§7)
  EntityEvents.death(function (event) {
    if (!event.entity || !event.entity.isPlayer()) return;
    var p = event.entity;
    var server = p.server;
    if (!server) return;
    A.addDread(p, 12);

    if (A.isAllStringsCut(server) && !A.isWorldLockedAfterEnding(server)) {
      if (A.countAwakeSpirits(server) < 9 && global.AbyssalEndings) {
        A.playSoundForAll(server, 'abyssal:bell_reset', 1.0, 0.9);
        global.AbyssalEndings.evaluateBellEndings(server);
      }
    }
  });

  // Main Throttled Director Loop
  ServerEvents.tick(function (event) {
    var server = event.server;
    var tick = server.tickCount;

    // Every 40 ticks: Dawn/Dusk detection & Spirit passives
    if (tick % 40 === 0) {
      var overworld = server.overworld();
      var dayTime = Number(overworld.dayTime);
      var worldDay = Math.floor(dayTime / 24000);
      var timeOfDay = dayTime % 24000;

      // Dawn crossing (0..600)
      var lastDawnDay = A.getInt(server.persistentData, 'abyssal_last_dawn_day', -1);
      if (timeOfDay < 600 && worldDay > lastDawnDay) {
        server.persistentData.putInt('abyssal_last_dawn_day', worldDay);
        onMinecraftDawn(server, worldDay);
      }

      // Dusk crossing (12500..13500) -> Enhanced Celestials sync + Lucia hunter roll
      var lastDuskDay = A.getInt(server.persistentData, 'abyssal_last_dusk_day', -1);
      if (timeOfDay >= 12500 && timeOfDay < 13500 && worldDay > lastDuskDay) {
        server.persistentData.putInt('abyssal_last_dusk_day', worldDay);
        syncNightLunarEvent(server);
        if (global.AbyssalVessels) {
          global.AbyssalVessels.onNightfall(server, worldDay);
        }
      }

      // Apply Spirit passives & threads
      var players = server.players;
      for (var i = 0; i < players.length; i++) {
        applySpiritPassivesAndThreads(server, players[i], tick);
      }
    }

    // Every 100 ticks: Stress/Dread & Village gate proximity check
    if (tick % 100 === 0) {
      var act = A.getAct(server);
      var intensity = A.getIntensity(server);
      var plist = server.players;
      for (var j = 0; j < plist.length; j++) {
        evaluatePlayerStress(server, plist[j], act, intensity);
      }
    }
  });

  // Mob Attribute Scaling by Act (without effective_day)
  EntityEvents.spawned(function (event) {
    var entity = event.entity;
    if (!entity || !entity.isLiving() || entity.isPlayer() || !entity.isMonster()) return;
    var entType = String(entity.type);
    if (CFG.BOSSES[entType]) return;
    if (entity.persistentData.contains('abyssal_scaled')) return;
    entity.persistentData.putInt('abyssal_scaled', 1);

    var server = event.server;
    if (!server) return;
    var act = A.getAct(server);
    var intensity = A.getIntensity(server);

    var hpBonus = act === 2 ? 0.12 : (act === 3 ? 0.25 : (act >= 4 ? 0.38 : 0));
    var dmgBonus = act === 2 ? 0.08 : (act === 3 ? 0.16 : (act >= 4 ? 0.24 : 0));

    if (intensity === 'low') { hpBonus *= 0.5; dmgBonus *= 0.5; }
    else if (intensity === 'nightmare') { hpBonus *= 1.5; dmgBonus *= 1.4; }

    if (hpBonus > 0.01) {
      try {
        entity.modifyAttribute('minecraft:generic.max_health', 'abyssal_director_hp', hpBonus, 'multiply_total');
        entity.health = entity.maxHealth;
      } catch (e) {}
    }
    if (dmgBonus > 0.01) {
      try {
        entity.modifyAttribute('minecraft:generic.attack_damage', 'abyssal_director_dmg', dmgBonus, 'multiply_total');
      } catch (e) {}
    }
  });

  global.AbyssalWorld = {
    initServerState: initServerState,
    ensureSitesInitialized: ensureSitesInitialized,
    setCryptDoorSealed: setCryptDoorSealed,
    updateCryptSealBlock: updateCryptSealBlock,
    updateTallyWall: updateTallyWall,
    setAct: setAct,
    playOpeningForPlayer: playOpeningForPlayer,
    syncNightLunarEvent: syncNightLunarEvent
  };
})();
