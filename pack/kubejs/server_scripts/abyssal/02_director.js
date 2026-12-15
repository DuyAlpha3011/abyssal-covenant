// priority: 60
// Abyssal Covenant — World Director, Gothic Site Builders & Anti-Stacking Sweeper (CONTRACT v2.0.0)
// Handles: World Init & Enclosed Gothic Crypt/Core/Village/Dock/Ines Builds (§13),
// Strict NPC Deduplication & Dungeon Crowd-Stack Purger, Multiplayer Shards & Opening (§11.1, §16),
// Strict PvP Block, Act Milestones (§4), Machine Heat & Dawn Bell (§7), Enhanced Celestials Sync (§14),
// 9 Spirit Passives (§8), World Tier Reactions (§9), Seven Threads (§14), Stress/Dread Model (§3.2).

(function () {
  var A = global.Abyssal;
  var CFG = global.AbyssalCfg;

  var SEAL_BLOCK_MAP = {
    aureth: 'abyssal:seal_aureth',
    thalor: 'abyssal:seal_thalor',
    veyra: 'abyssal:seal_veyra',
    nyxar: 'abyssal:seal_nyxar',
    kaelen: 'abyssal:seal_kaelen',
    sereth: 'abyssal:seal_sereth'
  };

  function pickStoneBrick() {
    var r = Math.random();
    if (r < 0.50) return 'minecraft:deepslate_bricks';
    if (r < 0.76) return 'minecraft:cracked_deepslate_bricks';
    if (r < 0.90) return 'minecraft:stone_bricks';
    return 'minecraft:mossy_stone_bricks';
  }

  function pickFloorTile() {
    var r = Math.random();
    if (r < 0.58) return 'minecraft:deepslate_tiles';
    if (r < 0.85) return 'minecraft:cracked_deepslate_tiles';
    return 'minecraft:polished_deepslate';
  }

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
    if (!pdata.contains('abyssal_built_sites')) pdata.put('abyssal_built_sites', {});

    for (var i = 0; i < CFG.VESSEL_IDS.length; i++) {
      A.getVesselState(server, CFG.VESSEL_IDS[i]);
    }
    A.getSpiritsArray(server);
  }

  function isSiteBuilt(server, key) {
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_built_sites')) return false;
    return pdata.getCompound('abyssal_built_sites').contains(key);
  }

  function markSiteBuilt(server, key) {
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_built_sites')) pdata.put('abyssal_built_sites', {});
    var c = pdata.getCompound('abyssal_built_sites');
    c.putByte(key, 1);
    pdata.put('abyssal_built_sites', c);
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
      if (assigned === 0 && !server.persistentData.contains('abyssal_first_player_name')) {
        server.persistentData.putString('abyssal_first_player_name', String(player.username));
      }
      // Remove sleeping clone for claimed multiplayer slot 1..7
      if (assigned >= 1 && global.AbyssalVessels) {
        global.AbyssalVessels.removeSleeperClone(server, assigned);
      }
    }

    A.recordPlayerTier(server, player, A.getDemonTier(player));
    A.syncPlayerActStages(player, A.getAct(server));
    A.syncPlayerSpiritStages(server, player);
  }

  // =========================================================================
  // 1. GOTHIC STARTING CRYPT BUILDER (Blueprint: gothic_crypt_eight_moon_phases)
  //    19x8x15 enclosed vaulted crypt: raised stepped central dais (coffin_new),
  //    exact semicircle of 7 moon-phase coffins, 7 recessed iron-barred sleeper
  //    alcoves with hanging chains & soul lanterns, tally_wall + twin plinth chests,
  //    grand seal_door arch flanked by 2 vertical columns of 3 glowing God Seals,
  //    and outer North antechamber with Malyth's stepped altar.
  // =========================================================================
  function buildCryptChamber(server, level, cx, cy, cz) {
    try {
      // Main Crypt hall: dx in [-9..9], dz in [-7..7], dy in [0..6]
      for (var dx = -9; dx <= 9; dx++) {
        for (var dz = -7; dz <= 7; dz++) {
          var isWallX = Math.abs(dx) === 9;
          var isWallZ = Math.abs(dz) === 7;
          var isNorthGate = (dz === -7 && Math.abs(dx) <= 1);
          var isRibX = (dx === -8 || dx === -5 || dx === -2 || dx === 2 || dx === 5 || dx === 8);

          // Floor & solid foundation
          var floorBlk = (Math.abs(dx) <= 2 && Math.abs(dz) <= 2) ? 'minecraft:polished_deepslate' : pickFloorTile();
          level.getBlock(cx + dx, cy - 1, cz + dz).set(floorBlk);
          level.getBlock(cx + dx, cy - 2, cz + dz).set('minecraft:deepslate_bricks');

          // Roof cap
          level.getBlock(cx + dx, cy + 7, cz + dz).set('minecraft:deepslate_bricks');

          for (var dy = 0; dy <= 6; dy++) {
            var bx = cx + dx, by = cy + dy, bz = cz + dz;
            if (isNorthGate && dy <= 3) {
              level.getBlock(bx, by, bz).set('minecraft:air');
            } else if (isWallX || isWallZ) {
              if ((Math.abs(dx) === 9 && Math.abs(dz) === 7) || (dz === -7 && Math.abs(dx) === 2)) {
                level.getBlock(bx, by, bz).set('minecraft:polished_deepslate');
              } else {
                level.getBlock(bx, by, bz).set(pickStoneBrick());
              }
            } else if (dy === 6) {
              // Ribbed gothic ceiling arches
              if (isRibX || Math.abs(dz) >= 6) {
                level.getBlock(bx, by, bz).set('minecraft:deepslate_bricks');
              } else {
                level.getBlock(bx, by, bz).set('minecraft:deepslate_brick_slab', { type: 'top' });
              }
            } else if (dy === 5 && (Math.abs(dx) >= 8 || Math.abs(dz) >= 6)) {
              level.getBlock(bx, by, bz).set('minecraft:deepslate_brick_slab', { type: 'top' });
            } else {
              level.getBlock(bx, by, bz).set('minecraft:air');
            }
          }
        }
      }

      // 7 Recessed Iron-Barred Sleeper Alcoves along West wall (dx = -8..-7, 7 distinct slots along dz = -6..+6, step 2)
      var alcoveZs = [-6, -4, -2, 0, 2, 4, 6];
      for (var ai = 0; ai < alcoveZs.length; ai++) {
        var az = alcoveZs[ai];
        // Dividing polished deepslate arch columns between alcoves
        if (ai < alcoveZs.length - 1) {
          for (var py = 0; py <= 4; py++) {
            level.getBlock(cx - 7, cy + py, cz + az + 1).set('minecraft:polished_deepslate');
          }
        }
        // Iron bar grate fronting upper alcove + hanging chain & blue soul lantern
        level.getBlock(cx - 7, cy + 3, cz + az).set('minecraft:iron_bars');
        level.getBlock(cx - 6, cy + 5, cz + az).set('minecraft:chain');
        level.getBlock(cx - 6, cy + 4, cz + az).set('minecraft:soul_lantern', { hanging: 'true' });
        // Stone sleeping bed slab at alcove floor
        level.getBlock(cx - 8, cy, cz + az).set('minecraft:deepslate_brick_slab', { type: 'bottom' });
      }

      // Raised Stepped Central Dais (5x5 -> 3x3) holding `coffin_new`
      for (var rx = -2; rx <= 2; rx++) {
        for (var rz = -2; rz <= 2; rz++) {
          var inner = Math.abs(rx) <= 1 && Math.abs(rz) <= 1;
          if (inner) {
            level.getBlock(cx + rx, cy, cz + rz).set('minecraft:polished_deepslate');
          } else {
            level.getBlock(cx + rx, cy, cz + rz).set('minecraft:deepslate_brick_slab', { type: 'bottom' });
          }
        }
      }
      level.getBlock(cx, cy + 1, cz).set('abyssal:coffin_new');

      // Exact Semicircle of 7 Moon-Phase Coffins (0,1,2,3,5,6,7) around dais
      var coffinRing = [
        { dx: -4, dz: -3, id: 'abyssal:coffin_full' },
        { dx: -4, dz: 1,  id: 'abyssal:coffin_waning_gibbous' },
        { dx: -3, dz: 4,  id: 'abyssal:coffin_third_quarter' },
        { dx: 0,  dz: 5,  id: 'abyssal:coffin_waning_crescent' },
        { dx: 3,  dz: 4,  id: 'abyssal:coffin_waxing_crescent' },
        { dx: 4,  dz: 1,  id: 'abyssal:coffin_first_quarter' },
        { dx: 4,  dz: -3, id: 'abyssal:coffin_waxing_gibbous' }
      ];
      for (var c = 0; c < coffinRing.length; c++) {
        level.getBlock(cx + coffinRing[c].dx, cy - 1, cz + coffinRing[c].dz).set('minecraft:polished_deepslate');
        level.getBlock(cx + coffinRing[c].dx, cy, cz + coffinRing[c].dz).set(coffinRing[c].id);
      }

      // East Wall Niche: weathered `tally_wall` + `memory_vial_chest` & `relic_chest` on stepped stone plinths
      var cycleCount = Math.min(15, Math.max(7, A.getCycle(server) - 1));
      level.getBlock(cx + 8, cy + 2, cz).set('abyssal:tally_wall', { count: String(cycleCount) });
      level.getBlock(cx + 8, cy + 2, cz - 1).set('abyssal:tally_wall', { count: String(cycleCount) });
      level.getBlock(cx + 7, cy, cz - 2).set('minecraft:polished_deepslate');
      level.getBlock(cx + 7, cy + 1, cz - 2).set('abyssal:memory_vial_chest');
      level.getBlock(cx + 7, cy, cz + 2).set('minecraft:polished_deepslate');
      level.getBlock(cx + 7, cy + 1, cz + 2).set('abyssal:relic_chest');
      level.getBlock(cx + 7, cy + 5, cz).set('minecraft:chain');
      level.getBlock(cx + 7, cy + 4, cz).set('minecraft:soul_lantern', { hanging: 'true' });

      // Grand Carved Seal Door Archway (z = cz - 7) flanked by 2 vertical columns of 3 glowing God Seals!
      var sealLayout = [
        { dx: -3, dy: 3, id: 'abyssal:seal_aureth' },
        { dx: -3, dy: 2, id: 'abyssal:seal_thalor' },
        { dx: -3, dy: 1, id: 'abyssal:seal_veyra' },
        { dx: 3,  dy: 3, id: 'abyssal:seal_nyxar' },
        { dx: 3,  dy: 2, id: 'abyssal:seal_kaelen' },
        { dx: 3,  dy: 1, id: 'abyssal:seal_sereth' }
      ];
      for (var s = 0; s < sealLayout.length; s++) {
        level.getBlock(cx + sealLayout[s].dx, cy + sealLayout[s].dy, cz - 7)
          .set(sealLayout[s].id, { broken: 'false' });
      }
      // Arch crown & hanging chandelier over central dais
      level.getBlock(cx, cy + 5, cz).set('minecraft:chain');
      level.getBlock(cx, cy + 4, cz).set('minecraft:soul_lantern', { hanging: 'true' });

      // Outer North Antechamber (z in [-13..-8], x in [-4..4]) with Malyth's Stepped Altar
      for (var ax = -4; ax <= 4; ax++) {
        for (var az = -13; az <= -8; az++) {
          var aWallX = Math.abs(ax) === 4;
          var aExit = (az === -13 && Math.abs(ax) <= 1);
          level.getBlock(cx + ax, cy - 1, cz + az).set(pickFloorTile());
          level.getBlock(cx + ax, cy - 2, cz + az).set('minecraft:deepslate_bricks');
          level.getBlock(cx + ax, cy + 5, cz + az).set('minecraft:deepslate_bricks');
          for (var ady = 0; ady <= 4; ady++) {
            if (aExit && ady <= 2) level.getBlock(cx + ax, cy + ady, cz + az).set('minecraft:air');
            else if (aWallX || az === -13) level.getBlock(cx + ax, cy + ady, cz + az).set(pickStoneBrick());
            else level.getBlock(cx + ax, cy + ady, cz + az).set('minecraft:air');
          }
        }
      }
      // Malyth Stepped Shrine Altar (East wall of antechamber)
      level.getBlock(cx + 3, cy, cz - 10).set('minecraft:chiseled_deepslate');
      level.getBlock(cx + 2, cy, cz - 10).set('minecraft:deepslate_brick_slab', { type: 'bottom' });
      level.getBlock(cx + 3, cy + 1, cz - 10).set('minecraft:soul_lantern');
      level.getBlock(cx + 3, cy + 4, cz - 10).set('minecraft:chain');
      level.getBlock(cx + 3, cy + 3, cz - 10).set('minecraft:soul_lantern', { hanging: 'true' });

      // Clear entry court outside Crypt archway (z = -14..-16)
      for (var ox = -2; ox <= 2; ox++) {
        for (var oz = -16; oz <= -14; oz++) {
          level.getBlock(cx + ox, cy - 1, cz + oz).set('minecraft:deepslate_tiles');
          for (var ody = 0; ody <= 3; ody++) level.getBlock(cx + ox, cy + ody, cz + oz).set('minecraft:air');
        }
      }
      level.getBlock(cx - 2, cy, cz - 14).set('minecraft:polished_deepslate');
      level.getBlock(cx - 2, cy + 1, cz - 14).set('minecraft:soul_lantern');
      level.getBlock(cx + 2, cy, cz - 14).set('minecraft:polished_deepslate');
      level.getBlock(cx + 2, cy + 1, cz - 14).set('minecraft:soul_lantern');

      markSiteBuilt(server, 'crypt');
    } catch (e) {
      console.warn('[Abyssal] buildCryptChamber error: ' + e);
    }
  }

  // =========================================================================
  // 2. DEEP DARK CORE SANCTUM BUILDER (Blueprint: eighth_axle_core_sanctum)
  //    19x11x19 domed copper-and-deepslate clockwork cathedral at y = -48:
  //    cut_copper + oxidized_cut_copper arching ribs, 4 hanging diamond copper gears
  //    & soul lanterns on chains, creeping sculk floor, central octagonal copper-rimmed
  //    sunken pit housing Machine Core, flanked by Ledger Table (left) & Eighth Axle (right).
  // =========================================================================
  function buildCoreChamber(server, level, cx, cy, cz) {
    try {
      for (var dx = -9; dx <= 9; dx++) {
        for (var dz = -9; dz <= 9; dz++) {
          var isEdge = Math.abs(dx) === 9 || Math.abs(dz) === 9;
          var dist = Math.max(Math.abs(dx), Math.abs(dz));
          var manh = Math.abs(dx) + Math.abs(dz);
          var isOctPit = (dist <= 3 && manh <= 5);
          var isOctRim = !isOctPit && (dist <= 4 && manh <= 6);
          var isWalkway = !isOctPit && !isOctRim && (dist <= 6 && manh <= 9);

          // Floor / sunken pit
          if (isOctPit) {
            level.getBlock(cx + dx, cy - 3, cz + dz).set('minecraft:deepslate_bricks');
            level.getBlock(cx + dx, cy - 2, cz + dz).set(Math.random() < 0.45 ? 'minecraft:sculk' : 'minecraft:deepslate_tiles');
            level.getBlock(cx + dx, cy - 1, cz + dz).set('minecraft:air');
          } else if (isOctRim) {
            level.getBlock(cx + dx, cy - 2, cz + dz).set('minecraft:deepslate_bricks');
            level.getBlock(cx + dx, cy - 1, cz + dz).set('minecraft:cut_copper');
          } else if (isWalkway) {
            level.getBlock(cx + dx, cy - 1, cz + dz).set(Math.random() < 0.12 ? 'minecraft:sculk' : 'minecraft:deepslate_tiles');
          } else {
            // Outer flooded-sculk floor ring
            level.getBlock(cx + dx, cy - 2, cz + dz).set('minecraft:deepslate_bricks');
            level.getBlock(cx + dx, cy - 1, cz + dz).set(Math.random() < 0.55 ? 'minecraft:sculk' : 'minecraft:cracked_deepslate_tiles');
          }

          // Vaulted ceiling cap
          level.getBlock(cx + dx, cy + 10, cz + dz).set('minecraft:deepslate_bricks');

          for (var dy = 0; dy <= 9; dy++) {
            if (isEdge) {
              var isPillarWall = (Math.abs(dx) === 9 && (dz === -5 || dz === 0 || dz === 5)) ||
                                 (Math.abs(dz) === 9 && (dx === -5 || dx === 0 || dx === 5));
              if (isPillarWall) {
                var stripe = (dy === 4 || dy === 8) ? 'minecraft:oxidized_cut_copper' : 'minecraft:cut_copper';
                level.getBlock(cx + dx, cy + dy, cz + dz).set(dy === 0 ? 'minecraft:sculk' : stripe);
              } else {
                level.getBlock(cx + dx, cy + dy, cz + dz).set(dy <= 1 && Math.random() < 0.35 ? 'minecraft:sculk' : pickStoneBrick());
              }
            } else if (dy === 9 && (Math.abs(dx) === 0 || Math.abs(dz) === 0 || Math.abs(dx) === Math.abs(dz))) {
              // Copper clockwork dome ribs overhead
              level.getBlock(cx + dx, cy + dy, cz + dz).set((Math.abs(dx) + Math.abs(dz)) % 3 === 0 ? 'minecraft:oxidized_cut_copper' : 'minecraft:cut_copper');
            } else {
              level.getBlock(cx + dx, cy + dy, cz + dz).set('minecraft:air');
            }
          }
        }
      }

      // 8 Tall Copper-Striped Interior Pillars + Sculk Bases + Arching Ribs
      var pillars = [[-6, -6], [6, -6], [-6, 6], [6, 6], [0, -7], [0, 7], [-7, 0], [7, 0]];
      for (var p = 0; p < pillars.length; p++) {
        var px = pillars[p][0], pz = pillars[p][1];
        for (var py = 0; py <= 8; py++) {
          var pBlk = py === 0 ? 'minecraft:sculk'
            : ((py === 4 || py === 8) ? 'minecraft:oxidized_cut_copper'
              : (py % 2 === 1 ? 'minecraft:cut_copper' : 'minecraft:polished_deepslate'));
          level.getBlock(cx + px, cy + py, cz + pz).set(pBlk);
        }
      }

      // 4 Hanging Diamond Copper Clockwork Gears + Soul Lanterns on Chains (blueprint highlight!)
      var gearSpots = [[-4, -4], [4, -4], [-4, 4], [4, 4]];
      for (var gi = 0; gi < gearSpots.length; gi++) {
        var gx = cx + gearSpots[gi][0];
        var gz = cz + gearSpots[gi][1];
        level.getBlock(gx, cy + 8, gz).set('minecraft:chain');
        level.getBlock(gx, cy + 7, gz).set('minecraft:cut_copper');
        level.getBlock(gx, cy + 6, gz).set('minecraft:oxidized_cut_copper');
        level.getBlock(gx, cy + 5, gz).set('minecraft:cut_copper');
        level.getBlock(gx + 1, cy + 6, gz).set('minecraft:cut_copper');
        level.getBlock(gx - 1, cy + 6, gz).set('minecraft:cut_copper');
        level.getBlock(gx, cy + 4, gz).set('minecraft:chain');
        level.getBlock(gx, cy + 3, gz).set('minecraft:soul_lantern', { hanging: 'true' });
      }

      // Central Containment Pedestal inside Octagonal Sunken Pit -> `abyssal:machine_core`
      level.getBlock(cx, cy - 1, cz).set('minecraft:polished_deepslate');
      level.getBlock(cx, cy, cz).set('abyssal:machine_core');
      level.getBlock(cx - 1, cy - 1, cz).set('minecraft:cut_copper');
      level.getBlock(cx + 1, cy - 1, cz).set('minecraft:cut_copper');
      level.getBlock(cx, cy - 1, cz - 1).set('minecraft:oxidized_cut_copper');
      level.getBlock(cx, cy - 1, cz + 1).set('minecraft:oxidized_cut_copper');
      level.getBlock(cx - 1, cy + 1, cz).set('minecraft:iron_bars');
      level.getBlock(cx + 1, cy + 1, cz).set('minecraft:iron_bars');
      level.getBlock(cx, cy + 2, cz).set('minecraft:cut_copper');

      // Left of Octagonal Rim: `abyssal:ledger_table` | Right of Octagonal Rim: `abyssal:eighth_axle`
      level.getBlock(cx - 5, cy, cz - 2).set('abyssal:ledger_table');
      level.getBlock(cx + 5, cy, cz - 2).set('abyssal:eighth_axle');

      // North entry doorway
      level.getBlock(cx, cy, cz - 9).set('minecraft:air');
      level.getBlock(cx, cy + 1, cz - 9).set('minecraft:air');
      level.getBlock(cx, cy + 2, cz - 9).set('minecraft:air');

      markSiteBuilt(server, 'core');
    } catch (e) {
      console.warn('[Abyssal] buildCoreChamber error: ' + e);
    }
  }

  // =========================================================================
  // 3. FIRST VILLAGE HUB (Blueprint: abyssal_covenant_landmarks_overview)
  //    Gothic Stone-and-Deepslate Chapel w/ Bell Tower + Aureth Shrine,
  //    Octagonal 7-Layer Village Well w/ Chain Canopy, Rosa Brick-Chimney Bakery + Sereth Shrine,
  //    Wren Oxidized-Copper Workshop + Veyra Shrine, and hidden Kaelen Shrine.
  // =========================================================================
  function buildVillageOutpost(server, level, vx, vy, vz) {
    try {
      var hasCreate = Platform.isLoaded('create');
      var groundY = vy;
      try {
        for (var scanY = 120; scanY >= 55; scanY--) {
          var id = String(level.getBlock(vx, scanY, vz).id);
          if (id !== 'minecraft:air' && id !== 'minecraft:cave_air' && id.indexOf('leaves') === -1 && id.indexOf('log') === -1) {
            groundY = scanY + 1;
            break;
          }
        }
      } catch (e) {}
      A.setSite(server, 'village', vx, groundY, vz, 'minecraft:overworld');

      // Paved Cobblestone Square (15x15)
      for (var px = -7; px <= 7; px++) {
        for (var pz = -7; pz <= 7; pz++) {
          level.getBlock(vx + px, groundY - 1, vz + pz).set(Math.random() < 0.35 ? 'minecraft:mossy_cobblestone' : 'minecraft:cobblestone');
          level.getBlock(vx + px, groundY - 2, vz + pz).set('minecraft:stone_bricks');
          for (var py = 0; py <= 6; py++) level.getBlock(vx + px, groundY + py, vz + pz).set('minecraft:air');
        }
      }

      // A. Gothic Chapel & Bell Tower (North: z = vz - 13 .. vz - 6, x = vx - 3 .. vx + 3)
      for (var cx = -3; cx <= 3; cx++) {
        for (var cz = -13; cz <= -6; cz++) {
          var cEdge = Math.abs(cx) === 3 || cz === -13 || cz === -6;
          var cDoor = (cz === -6 && cx === 0);
          level.getBlock(vx + cx, groundY - 1, vz + cz).set('minecraft:stone_bricks');
          for (var chy = 0; chy <= 5; chy++) {
            if (cDoor && chy <= 2) level.getBlock(vx + cx, groundY + chy, vz + cz).set('minecraft:air');
            else if (cEdge) level.getBlock(vx + cx, groundY + chy, vz + cz).set((Math.abs(cx) === 3 && (cz === -13 || cz === -6)) ? 'minecraft:polished_deepslate' : 'minecraft:stone_bricks');
            else level.getBlock(vx + cx, groundY + chy, vz + cz).set('minecraft:air');
          }
          // Pitched deepslate roof
          var roofH = 6 + (3 - Math.abs(cx));
          level.getBlock(vx + cx, groundY + roofH, vz + cz).set('minecraft:deepslate_tiles');
        }
      }
      // Bell Tower Spire above chapel entrance (vz - 7) with golden bell on chains
      for (var ty = 6; ty <= 11; ty++) {
        level.getBlock(vx - 1, groundY + ty, vz - 7).set(ty === 9 || ty === 10 ? 'minecraft:chain' : 'minecraft:stone_bricks');
        level.getBlock(vx + 1, groundY + ty, vz - 7).set(ty === 9 || ty === 10 ? 'minecraft:chain' : 'minecraft:stone_bricks');
        level.getBlock(vx, groundY + ty, vz - 8).set(ty === 9 || ty === 10 ? 'minecraft:air' : 'minecraft:stone_bricks');
      }
      level.getBlock(vx, groundY + 10, vz - 7).set('minecraft:bell', { attachment: 'ceiling' });
      level.getBlock(vx, groundY + 12, vz - 7).set('minecraft:deepslate_bricks');
      level.getBlock(vx, groundY + 13, vz - 7).set('minecraft:iron_bars');
      // Aureth Shrine inside Chapel
      level.getBlock(vx, groundY, vz - 12).set('minecraft:gold_block');
      level.getBlock(vx, groundY + 1, vz - 12).set('minecraft:glowstone');
      level.getBlock(vx - 1, groundY + 1, vz - 5).set('minecraft:lantern');
      level.getBlock(vx + 1, groundY + 1, vz - 5).set('minecraft:lantern');
      A.setSite(server, 'shrine_aureth', vx, groundY, vz - 12, 'minecraft:overworld');

      // B. 7-Layer Village Well w/ Hanging Chain Canopy (Center of Square: vx, vz + 1)
      var wx = vx, wz = vz + 1;
      for (var wy = groundY; wy >= groundY - 36; wy--) {
        var depth = groundY - wy;
        var isLayerRim = (depth % 5 === 0);
        for (var dx = -1; dx <= 1; dx++) {
          for (var dz = -1; dz <= 1; dz++) {
            var isCenter = (dx === 0 && dz === 0);
            if (wy === groundY - 36) {
              level.getBlock(wx + dx, wy, wz + dz).set(isCenter ? 'minecraft:bone_block' : 'minecraft:deepslate_bricks');
            } else if (isCenter) {
              level.getBlock(wx + dx, wy, wz + dz).set(depth >= 32 ? 'minecraft:water' : 'minecraft:air');
            } else {
              var rimBlk = isLayerRim ? 'minecraft:chiseled_stone_bricks'
                : (depth > 15 ? 'minecraft:cracked_deepslate_bricks' : 'minecraft:mossy_cobblestone');
              level.getBlock(wx + dx, wy, wz + dz).set(rimBlk);
            }
          }
        }
      }
      // Blueprint chain-supported dark-oak well canopy
      for (var cyw = 1; cyw <= 2; cyw++) {
        level.getBlock(wx - 1, groundY + cyw, wz - 1).set('minecraft:chain');
        level.getBlock(wx + 1, groundY + cyw, wz - 1).set('minecraft:chain');
        level.getBlock(wx - 1, groundY + cyw, wz + 1).set('minecraft:chain');
        level.getBlock(wx + 1, groundY + cyw, wz + 1).set('minecraft:chain');
      }
      for (var rx = -1; rx <= 1; rx++) {
        for (var rz = -1; rz <= 1; rz++) {
          level.getBlock(wx + rx, groundY + 3, wz + rz).set('minecraft:dark_oak_slab', { type: 'bottom' });
        }
      }
      level.getBlock(wx, groundY + 3, wz).set('minecraft:dark_oak_planks');

      // C. Rosa's Warm Bakery Cottage + Red-Brick Chimney + Sereth Shrine (East: vx + 10, vz + 5)
      var rsx = vx + 10, rsz = vz + 5;
      for (var bx = -3; bx <= 3; bx++) {
        for (var bz = -3; bz <= 3; bz++) {
          var bEdge = Math.abs(bx) === 3 || Math.abs(bz) === 3;
          var bDoor = (bx === -3 && bz === 0);
          level.getBlock(rsx + bx, groundY - 1, rsz + bz).set('minecraft:oak_planks');
          for (var by = 0; by <= 3; by++) {
            if (bDoor && by <= 1) level.getBlock(rsx + bx, groundY + by, rsz + bz).set('minecraft:air');
            else if (bEdge) level.getBlock(rsx + bx, groundY + by, rsz + bz).set((Math.abs(bx) === 3 && Math.abs(bz) === 3) ? 'minecraft:spruce_log' : 'minecraft:cobblestone');
            else level.getBlock(rsx + bx, groundY + by, rsz + bz).set('minecraft:air');
          }
          level.getBlock(rsx + bx, groundY + 4 + (3 - Math.abs(bz)) * 0, rsz + bz).set('minecraft:dark_oak_planks');
        }
      }
      // Brick chimney with smoking hearth + bakery smoker & barrels
      for (var chY = 0; chY <= 6; chY++) level.getBlock(rsx + 2, groundY + chY, rsz - 2).set('minecraft:bricks');
      level.getBlock(rsx + 2, groundY + 7, rsz - 2).set('minecraft:campfire');
      level.getBlock(rsx + 2, groundY, rsz).set('minecraft:smoker');
      level.getBlock(rsx - 4, groundY, rsz + 2).set('minecraft:barrel');
      level.getBlock(rsx - 4, groundY + 2, rsz - 1).set('minecraft:lantern', { hanging: 'true' });
      level.getBlock(rsx + 2, groundY, rsz + 2).set('minecraft:gilded_blackstone');
      level.getBlock(rsx + 2, groundY + 1, rsz + 2).set('minecraft:bell');
      A.setSite(server, 'shrine_sereth', rsx + 2, groundY, rsz + 2, 'minecraft:overworld');

      // D. Wren's Oxidized-Copper Clockwork Workshop + Veyra Shrine (West: vx - 10, vz + 9)
      var wrx = vx - 10, wrz = vz + 9;
      for (var fx = -3; fx <= 3; fx++) {
        for (var fz = -3; fz <= 3; fz++) {
          var wEdge = Math.abs(fx) === 3 || Math.abs(fz) === 3;
          var wDoor = (fx === 3 && fz === 0);
          level.getBlock(wrx + fx, groundY - 1, wrz + fz).set('minecraft:deepslate_tiles');
          for (var fy = 0; fy <= 3; fy++) {
            if (wDoor && fy <= 1) level.getBlock(wrx + fx, groundY + fy, wrz + fz).set('minecraft:air');
            else if (wEdge) level.getBlock(wrx + fx, groundY + fy, wrz + fz).set((Math.abs(fx) === 3 && Math.abs(fz) === 3) ? 'minecraft:spruce_log' : 'minecraft:stone_bricks');
            else level.getBlock(wrx + fx, groundY + fy, wrz + fz).set('minecraft:air');
          }
          // Signature oxidized copper roof!
          level.getBlock(wrx + fx, groundY + 4, wrz + fz).set('minecraft:oxidized_cut_copper');
        }
      }
      level.getBlock(wrx + 4, groundY, wrz - 1).set('minecraft:anvil');
      level.getBlock(wrx + 4, groundY, wrz + 1).set('minecraft:anvil');
      level.getBlock(wrx - 2, groundY, wrz).set(hasCreate ? 'create:brass_block' : 'minecraft:copper_block');
      level.getBlock(wrx - 2, groundY + 1, wrz).set('minecraft:soul_campfire');
      if (hasCreate) level.getBlock(wrx - 1, groundY, wrz).set('create:cogwheel');
      A.setSite(server, 'shrine_veyra', wrx - 2, groundY, wrz, 'minecraft:overworld');

      // E. Kaelen Hidden Amethyst Shrine (Outskirts: Yara night post)
      var kkx = vx + 22, kkz = vz + 14;
      level.getBlock(kkx, groundY - 1, kkz).set('minecraft:deepslate_tiles');
      level.getBlock(kkx, groundY, kkz).set('minecraft:crying_obsidian');
      level.getBlock(kkx, groundY + 1, kkz).set('minecraft:amethyst_block');
      A.setSite(server, 'shrine_kaelen', kkx, groundY, kkz, 'minecraft:overworld');

      markSiteBuilt(server, 'village');
    } catch (e) {
      console.warn('[Abyssal] buildVillageOutpost error: ' + e);
    }
  }

  // =========================================================================
  // 4. ODA'S DOCK, MOSSY TIDE SHRINE & SAILING SHIP (Blueprint: landmarks_overview)
  // =========================================================================
  function buildOdaDock(server, level, dx, dy, dz) {
    try {
      var y = dy;

      // A. Wooden Pier (z = dz - 6 .. dz - 3, x = dx - 4 .. dx + 2)
      for (var px = -4; px <= 2; px++) {
        for (var pz = -6; pz <= -3; pz++) {
          var isCornerPiling = (px === -4 || px === 2) && (pz === -6 || pz === -3);
          level.getBlock(dx + px, y, dz + pz).set('minecraft:spruce_planks');
          if (isCornerPiling) {
            for (var py = y - 4; py <= y + 1; py++) level.getBlock(dx + px, py, dz + pz).set('minecraft:spruce_log');
          }
          for (var h = (isCornerPiling ? 2 : 1); h <= 4; h++) {
            level.getBlock(dx + px, y + h, dz + pz).set('minecraft:air');
          }
        }
      }
      level.getBlock(dx - 3, y + 1, dz - 4).set('minecraft:barrel');

      // B. Mossy Stone Tide Shrine (Thalor) at pier head (dx - 6, dz - 5)
      for (var tx = -7; tx <= -5; tx++) {
        for (var tz = -6; tz <= -4; tz++) {
          var tEdge = (tx === -7 || tx === -5 || tz === -6 || tz === -4);
          level.getBlock(dx + tx, y, dz + tz).set('minecraft:mossy_stone_bricks');
          level.getBlock(dx + tx, y + 3, dz + tz).set('minecraft:mossy_stone_bricks');
          for (var th = 1; th <= 2; th++) {
            level.getBlock(dx + tx, y + th, dz + tz).set(tEdge ? 'minecraft:iron_bars' : 'minecraft:air');
          }
        }
      }
      level.getBlock(dx - 6, y + 1, dz - 5).set('minecraft:dark_prismarine');
      level.getBlock(dx - 6, y + 2, dz - 5).set('minecraft:sea_lantern');
      A.setSite(server, 'shrine_thalor', dx - 6, y + 1, dz - 5, 'minecraft:overworld');

      // C. Oda's Dark-Oak Sailing Ship (13 long x 5 wide hull, stern cabin w/ bed, 2 masts & tattered sails!)
      for (var sx = -6; sx <= 6; sx++) {
        var halfW = Math.abs(sx) >= 5 ? 1 : 2;
        for (var sz = -halfW; sz <= halfW; sz++) {
          var isHullRim = (Math.abs(sz) === halfW || Math.abs(sx) === 6);
          level.getBlock(dx + sx, y - 1, dz + sz).set('minecraft:dark_oak_planks');
          level.getBlock(dx + sx, y, dz + sz).set('minecraft:spruce_planks');
          level.getBlock(dx + sx, y + 1, dz + sz).set(isHullRim ? 'minecraft:dark_oak_fence' : 'minecraft:air');
          for (var sh = 2; sh <= 10; sh++) level.getBlock(dx + sx, y + sh, dz + sz).set('minecraft:air');
        }
      }
      // Raised Stern Captain's Cabin (sx = 3..6) containing Oda's red bed (required for `sea` ending §11.5!)
      for (var cx = 3; cx <= 6; cx++) {
        for (var cz = -2; cz <= 2; cz++) {
          var cabEdge = (cx === 6 || Math.abs(cz) === 2 || (cx === 3 && cz !== 0));
          level.getBlock(dx + cx, y + 4, dz + cz).set('minecraft:dark_oak_planks');
          for (var cyc = 1; cyc <= 3; cyc++) {
            if (cx === 3 && cz === 0 && cyc <= 2) level.getBlock(dx + cx, y + cyc, dz + cz).set('minecraft:air');
            else if (cabEdge) level.getBlock(dx + cx, y + cyc, dz + cz).set('minecraft:dark_oak_planks');
            else level.getBlock(dx + cx, y + cyc, dz + cz).set('minecraft:air');
          }
        }
      }
      level.getBlock(dx + 4, y + 1, dz).set('minecraft:red_bed', { part: 'foot', facing: 'east' });
      level.getBlock(dx + 5, y + 1, dz).set('minecraft:red_bed', { part: 'head', facing: 'east' });
      level.getBlock(dx + 3, y + 2, dz - 1).set('minecraft:lantern');
      level.getBlock(dx - 6, y + 2, dz).set('minecraft:lantern');

      // 2 Tall Masts with Chain Rigging & Tattered Pale Sails
      var mastXs = [-2, 1];
      for (var mi = 0; mi < mastXs.length; mi++) {
        var mx = mastXs[mi];
        var mHeight = mi === 0 ? 10 : 8;
        for (var my = 1; my <= mHeight; my++) {
          level.getBlock(dx + mx, y + my, dz).set('minecraft:spruce_log');
        }
        // Tattered wool sail crossbeam
        for (var szw = -2; szw <= 2; szw++) {
          level.getBlock(dx + mx, y + mHeight - 2, dz + szw).set('minecraft:spruce_fence');
          for (var syw = mHeight - 5; syw <= mHeight - 3; syw++) {
            if (Math.abs(szw) === 2 && syw === mHeight - 5) continue; // tattered corner!
            level.getBlock(dx + mx - 1, y + syw, dz + szw).set(Math.random() < 0.3 ? 'minecraft:light_gray_wool' : 'minecraft:white_wool');
          }
        }
      }

      markSiteBuilt(server, 'dock');
    } catch (e) {
      console.warn('[Abyssal] buildOdaDock error: ' + e);
    }
  }

  // =========================================================================
  // 5. INES'S SNOWY TIMBER CABIN (with Nyxar Shrine)
  // =========================================================================
  function buildInesCabin(server, level, ix, iy, iz) {
    try {
      var y = iy;
      try {
        for (var scanY = 120; scanY >= 55; scanY--) {
          var id = String(level.getBlock(ix, scanY, iz).id);
          if (id !== 'minecraft:air' && id !== 'minecraft:cave_air' && id.indexOf('leaves') === -1) {
            y = scanY + 1;
            break;
          }
        }
      } catch (e) {}
      A.setSite(server, 'ines_hut', ix, y, iz, 'minecraft:overworld');

      for (var x = -3; x <= 3; x++) {
        for (var z = -3; z <= 3; z++) {
          var edge = Math.abs(x) === 3 || Math.abs(z) === 3;
          var door = (z === -3 && x === 0);
          level.getBlock(ix + x, y - 1, iz + z).set('minecraft:spruce_planks');
          level.getBlock(ix + x, y + 4, iz + z).set('minecraft:spruce_planks');
          for (var h = 0; h <= 3; h++) {
            if (door && h <= 1) level.getBlock(ix + x, y + h, iz + z).set('minecraft:air');
            else if (edge) level.getBlock(ix + x, y + h, iz + z).set((Math.abs(x) === 3 && Math.abs(z) === 3) ? 'minecraft:spruce_log' : 'minecraft:spruce_planks');
            else level.getBlock(ix + x, y + h, iz + z).set('minecraft:air');
          }
        }
      }
      level.getBlock(ix + 2, y, iz + 2).set('minecraft:brewing_stand');
      level.getBlock(ix - 2, y, iz + 2).set('minecraft:furnace');
      level.getBlock(ix, y + 3, iz).set('minecraft:lantern', { hanging: 'true' });

      // Nyxar Shrine beside cabin
      level.getBlock(ix + 4, y, iz).set('minecraft:packed_ice');
      level.getBlock(ix + 4, y + 1, iz).set('minecraft:bone_block');
      A.setSite(server, 'shrine_nyxar', ix + 4, y, iz, 'minecraft:overworld');
      markSiteBuilt(server, 'ines_hut');
    } catch (e) {
      console.warn('[Abyssal] buildInesCabin error: ' + e);
    }
  }

  // Register site coordinates & immediately build Crypt + Core on first player join
  function ensureSitesInitialized(server, anchorPlayer) {
    var level = server.overworld();
    var existingCrypt = A.getSite(server, 'crypt');
    if (!existingCrypt) {
      var sx = anchorPlayer ? Math.floor(anchorPlayer.x) : 0;
      var sz = anchorPlayer ? Math.floor(anchorPlayer.z) : 0;
      var sy = anchorPlayer ? Math.floor(anchorPlayer.y) : 70;

      A.setSite(server, 'crypt', sx, sy, sz, 'minecraft:overworld');
      A.setSite(server, 'core', sx, -48, sz, 'minecraft:overworld');
      A.setSite(server, 'village', sx + 180, sy, sz, 'minecraft:overworld');
      A.setSite(server, 'dock', sx + 180, 64, sz + 220, 'minecraft:overworld');
      A.setSite(server, 'ines_hut', sx + 180, sy + 6, sz - 220, 'minecraft:overworld');

      A.setSite(server, 'shrine_malyth', sx - 3, sy, sz - 10, 'minecraft:overworld');
      A.setSite(server, 'shrine_aureth', sx + 180, sy, sz - 10, 'minecraft:overworld');
      A.setSite(server, 'shrine_veyra', sx + 168, sy, sz + 9, 'minecraft:overworld');
      A.setSite(server, 'shrine_sereth', sx + 192, sy, sz + 7, 'minecraft:overworld');
      A.setSite(server, 'shrine_kaelen', sx + 202, sy, sz + 14, 'minecraft:overworld');
      A.setSite(server, 'shrine_thalor', sx + 177, 65, sz + 222, 'minecraft:overworld');
      A.setSite(server, 'shrine_nyxar', sx + 184, sy + 6, sz - 220, 'minecraft:overworld');
      existingCrypt = A.getSite(server, 'crypt');
    }

    if (!isSiteBuilt(server, 'crypt')) {
      buildCryptChamber(server, level, existingCrypt.x, existingCrypt.y, existingCrypt.z);
    }
    var core = A.getSite(server, 'core');
    if (core && !isSiteBuilt(server, 'core')) {
      buildCoreChamber(server, level, core.x, core.y, core.z);
    }
  }

  // Lazy-build Village / Dock / Ines Cabin when any player approaches within 96 blocks (guaranteed loaded chunks!)
  function checkLazySiteBuilds(server) {
    var players = server.players;
    var ow = server.overworld();
    var act = A.getAct(server);

    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (String(p.level.dimension) !== 'minecraft:overworld') continue;

      var village = A.getSite(server, 'village');
      if (village && !isSiteBuilt(server, 'village') &&
          Math.abs(p.x - village.x) <= 96 && Math.abs(p.z - village.z) <= 96) {
        buildVillageOutpost(server, ow, village.x, village.y, village.z);
      }

      if (act >= 2) {
        var dock = A.getSite(server, 'dock');
        if (dock && !isSiteBuilt(server, 'dock') &&
            Math.abs(p.x - dock.x) <= 96 && Math.abs(p.z - dock.z) <= 96) {
          buildOdaDock(server, ow, dock.x, dock.y, dock.z);
        }

        var hut = A.getSite(server, 'ines_hut');
        if (hut && !isSiteBuilt(server, 'ines_hut') &&
            Math.abs(p.x - hut.x) <= 96 && Math.abs(p.z - hut.z) <= 96) {
          buildInesCabin(server, ow, hut.x, hut.y, hut.z);
        }
      }
    }
  }

  // =========================================================================
  // 6. CRITICAL: SINGLETON DEDUP & ~100 STACKED NPC CROWD-PURGER
  // =========================================================================
  function runNpcDeduplicationSweep(server) {
    var players = server.players;
    var seenSingletons = {};
    var purgedSingletons = 0;
    var purgedCrowds = 0;

    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      var box = AABB.of(p.x - 96, p.y - 48, p.z - 96, p.x + 96, p.y + 48, p.z + 96);
      var ents = p.level.getEntitiesWithin(box);
      var crowdBuckets = {};

      for (var j = 0; j < ents.length; j++) {
        var e = ents[j];
        if (!e || !e.isAlive() || e.isPlayer()) continue;
        var pd = e.persistentData;

        // 1. Strict Singleton Dedup for all Abyssal canonical NPCs (ForgeData + customName fallback for Easy NPC)
        var sKey = '';
        if (pd && pd.contains('abyssal_singleton_id')) {
          sKey = String(pd.getString('abyssal_singleton_id'));
        } else if (pd && pd.contains('abyssal_vessel_id')) {
          sKey = 'vessel_' + String(pd.getString('abyssal_vessel_id'));
        } else if (pd && pd.contains('abyssal_npc_id')) {
          sKey = 'npc_' + String(pd.getString('abyssal_npc_id'));
        } else if (e.customName && String(e.type).indexOf('easy_npc:') === 0) {
          var cname = String(e.customName.string).replace(/§./g, '').trim().toLowerCase();
          if (cname === 'cha sở hollis' || cname === 'hollis') sKey = 'npc_hollis';
          else if (cname.indexOf('mảnh ngủ #') === 0) sKey = 'clone_' + cname.replace('mảnh ngủ #', '');
          else if (CFG.VESSELS[cname]) sKey = 'vessel_' + cname;
        }

        if (sKey) {
          var eUuid = String(e.uuid);
          if (seenSingletons[sKey] && seenSingletons[sKey] !== eUuid) {
            try { e.discard(); purgedSingletons++; } catch (err) {}
          } else {
            seenSingletons[sKey] = eUuid;
          }
          continue;
        }

        // 2. Modded Dungeon/Crypt ~100-NPC Stack Purger:
        // Group non-singleton villagers / Easy NPCs / MCA villagers into 3x3x3 spatial buckets.
        // If >6 are stacked on the exact same spot, cull excess clones down to 3!
        var etype = String(e.type);
        var isCrowdSuspect = (etype === 'minecraft:villager' ||
                              etype.indexOf('mca:') === 0 ||
                              etype.indexOf('easy_npc:') === 0);
        if (!isCrowdSuspect) continue;
        if (pd && pd.contains('abyssal_hollow_infected')) continue;

        var bx = Math.floor(e.x / 3);
        var by = Math.floor(e.y / 3);
        var bz = Math.floor(e.z / 3);
        var bKey = String(p.level.dimension) + '|' + bx + ',' + by + ',' + bz;
        if (!crowdBuckets[bKey]) crowdBuckets[bKey] = [];
        crowdBuckets[bKey].push(e);
      }

      var bKeys = Object.keys(crowdBuckets);
      for (var k = 0; k < bKeys.length; k++) {
        var group = crowdBuckets[bKeys[k]];
        if (group.length > 6) {
          // Stacked pit/crypt detected! Keep first 3, purge excess stacked clones
          for (var m = 3; m < group.length; m++) {
            try {
              group[m].discard();
              purgedCrowds++;
            } catch (err) {}
          }
        }
      }
    }

    if (purgedSingletons > 0 || purgedCrowds > 0) {
      console.info('[Abyssal] NPC Dedup Sweep purged ' + purgedSingletons + ' duplicate singletons and ' + purgedCrowds + ' stacked dungeon/crypt NPCs.');
    }
    return { singletons: purgedSingletons, crowds: purgedCrowds };
  }

  // Seal or unseal the Crypt door (3-wide x 4-tall gate at z = cz - 7)
  function setCryptDoorSealed(server, sealed) {
    var crypt = A.getSite(server, 'crypt');
    if (!crypt) return;
    var level = server.overworld();
    try {
      var blockId = sealed ? 'abyssal:seal_door' : 'minecraft:air';
      for (var dx = -1; dx <= 1; dx++) {
        for (var dy = 0; dy <= 3; dy++) {
          level.getBlock(crypt.x + dx, crypt.y + dy, crypt.z - 7).set(blockId);
        }
      }
    } catch (e) {}
  }

  function updateCryptSealBlock(server, godId, broken) {
    var crypt = A.getSite(server, 'crypt');
    if (!crypt) return;
    var idx = CFG.SEAL_GOD_IDS.indexOf(godId);
    var blockId = SEAL_BLOCK_MAP[godId];
    if (idx === -1 || !blockId) return;
    // Matches the 2 vertical glowing seal columns flanking seal_door!
    var coords = [
      { dx: -3, dy: 3 }, { dx: -3, dy: 2 }, { dx: -3, dy: 1 },
      { dx: 3,  dy: 3 }, { dx: 3,  dy: 2 }, { dx: 3,  dy: 1 }
    ];
    var level = server.overworld();
    try {
      level.getBlock(crypt.x + coords[idx].dx, crypt.y + coords[idx].dy, crypt.z - 7)
        .set(blockId, { broken: broken ? 'true' : 'false' });
    } catch (e) {}
  }

  function updateTallyWall(server, cycleNum) {
    var crypt = A.getSite(server, 'crypt');
    if (!crypt) return;
    var count = Math.min(15, Math.max(7, cycleNum - 1));
    try {
      server.overworld().getBlock(crypt.x + 8, crypt.y + 2, crypt.z)
        .set('abyssal:tally_wall', { count: String(count) });
      server.overworld().getBlock(crypt.x + 8, crypt.y + 2, crypt.z - 1)
        .set('abyssal:tally_wall', { count: String(count) });
    } catch (e) {}
  }

  // Protect key Crypt/Core story blocks from non-creative breaking
  var PROTECTED_BLOCKS = {
    'abyssal:seal_door': true,
    'abyssal:seal_aureth': true,
    'abyssal:seal_thalor': true,
    'abyssal:seal_veyra': true,
    'abyssal:seal_nyxar': true,
    'abyssal:seal_kaelen': true,
    'abyssal:seal_sereth': true,
    'abyssal:coffin_new': true,
    'abyssal:coffin_full': true,
    'abyssal:coffin_waning_gibbous': true,
    'abyssal:coffin_third_quarter': true,
    'abyssal:coffin_waning_crescent': true,
    'abyssal:coffin_waxing_crescent': true,
    'abyssal:coffin_first_quarter': true,
    'abyssal:coffin_waxing_gibbous': true,
    'abyssal:tally_wall': true,
    'abyssal:ledger_table': true,
    'abyssal:eighth_axle': true,
    'abyssal:machine_core': true
  };

  BlockEvents.broken(function (event) {
    if (!event.player || event.player.isCreative()) return;
    if (PROTECTED_BLOCKS[String(event.block.id)]) {
      event.cancel();
    }
  });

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
      var sendoff = (nd.hollis && (nd.hollis.after_crusades || nd.hollis.crusade_3)) ||
        'Ngươi đã hoàn thành ba cuộc thánh chiến đầu. Biển của Oda và vùng tuyết của Ines đang chờ ngoài kia.';
      for (var j = 0; j < players.length; j++) {
        players[j].tell(Text.of('§6[Cha Sở Hollis] §f"' + sendoff + '"'));
        players[j].tell(Text.of('§7[Làng Đầu Tiên] §oDịch Rỗng Tim vừa bùng phát ở cuối làng. Năm người dân đang ho ra bụi sculk...'));
      }
      if (global.AbyssalVessels) {
        global.AbyssalVessels.spawnHollowHeartInfected(server);
      }
    } else if (clamped === 3) {
      var bpLine = (vd.wren && vd.wren.act3_blueprint) ||
        'Cầm lấy. Bản vẽ la bàn. Đồng thau đúc cùng lò với trục quay thì kim luôn chỉ về lõi.';
      for (var k = 0; k < players.length; k++) {
        players[k].tell(Text.of('§e[Wren] §f"' + bpLine + '"'));
        players[k].give(Item.of('abyssal:brass_compass_blueprint', 1));
      }
    } else if (clamped === 4) {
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

    var crypt = A.getSite(server, 'crypt');
    if (crypt) {
      if (slot === 0) {
        player.teleportTo(crypt.x + 0.5, crypt.y + 1.0, crypt.z - 2.5);
      } else {
        var alcoveZs = [-6, -4, -2, 0, 2, 4, 6];
        var az = alcoveZs[Math.max(0, Math.min(6, slot - 1))];
        player.teleportTo(crypt.x - 6.5, crypt.y, crypt.z + az + 0.5);
      }
    }

    player.potionEffects.add('minecraft:blindness', 80, 0, false, false);
    A.playSoundForPlayer(player, 'abyssal:bell_opening', 1.0, 1.0, 0);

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
        if (player.isAlive()) player.tell(Text.of('§b[Elin] §f"' + openLine + '"'));
      });
      server.scheduleInTicks(110, function () {
        if (player.isAlive()) player.tell(Text.of('§b[Elin] §f"' + urgentLine + '"'));
      });
      server.scheduleInTicks(170, function () {
        if (player.isAlive()) player.tell(Text.of('§b[Elin] §f"' + tallyLine + '"'));
      });
    } else if (!A.isLedgerRead(server)) {
      var lateLine = elin.late_shard || '...thêm một người nữa à?';
      server.scheduleInTicks(50, function () {
        if (player.isAlive()) player.tell(Text.of('§b[Elin] §f"' + lateLine + '"'));
      });
    }
  }

  // --- Dawn Cycle Tick: Heat +3, Bell Warnings, Vessel Respawns, Hunter/Yara Dawn Cleanup ---
  function onMinecraftDawn(server, worldDay) {
    if (global.AbyssalVessels) {
      global.AbyssalVessels.onDawnCleanup(server);
    }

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
  function applySpiritPassivesAndThreads(server, player) {
    if (player.isSpectator()) return;
    var level = player.level;
    var isNight = level.isNight();

    if (player.stages.has('abyssal_spirit_uun')) {
      var light = 15;
      try { light = player.block.light; } catch (e) {}
      if (light <= 4) {
        player.potionEffects.add('minecraft:night_vision', 260, 0, false, false);
      }
    }

    if (player.stages.has('abyssal_spirit_tiir') && player.hasEffect('minecraft:darkness')) {
      player.removeEffect('minecraft:darkness');
    }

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

    if (isNight && player.stages.has('abyssal_spirit_oru')) {
      player.potionEffects.add('minecraft:strength', 120, 0, false, false);
    }

    var showThreads = A.isLedgerRead(server) && !A.isCoreBroken(server) &&
      (player.stages.has('abyssal_spirit_imre') || A.getDread(player) >= 60);
    if (showThreads) {
      var pDim = String(level.dimension);
      for (var v = 0; v < CFG.VESSEL_IDS.length; v++) {
        var vid = CFG.VESSEL_IDS[v];
        var vs = A.getVesselState(server, vid);
        if (vs.true_dead === 1 || vs.alive === 0) continue;
        var site = A.getSite(server, CFG.VESSELS[vid].siteKey);
        if (!site || site.dim !== pDim) continue;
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
            'execute in ' + pDim + ' run particle minecraft:end_rod ' + px.toFixed(2) + ' ' + py.toFixed(2) + ' ' + pz.toFixed(2) + ' 0 0 0 0 1 force ' + player.username
          );
        }
      }
    }
  }

  // --- Stress / Dread Model & Crypt Seal Push-Back ---
  function evaluatePlayerStress(server, player, act, intensity) {
    // Crypt Seal Door anti-bypass guard (§4 & §12.4)
    if (!player.isCreative() && !player.isSpectator() && A.isLedgerRead(server) && A.countNonElinTrueDead(server) < 6) {
      var crypt = A.getSite(server, 'crypt');
      if (crypt && String(player.level.dimension) === crypt.dim) {
        if (Math.abs(player.x - crypt.x) <= 9 && Math.abs(player.y - crypt.y) <= 6 &&
            player.z >= crypt.z - 6 && player.z <= crypt.z + 7) {
          player.teleportTo(crypt.x + 0.5, crypt.y, crypt.z - 10.5);
          A.playSoundForPlayer(player, 'abyssal:seal_crack', 0.85, 0.75, 0);
          player.displayClientMessage(Text.of('§cSáu ấn niêm phong vẫn khóa chặt Hầm Mộ (' + A.countNonElinTrueDead(server) + '/6 đã vỡ).'), true);
        }
      }
    }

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

    var tier = A.getDemonTier(player);
    if (tier >= 2 && isNight && !A.isCoreBroken(server)) {
      var vbox = AABB.of(player.x - 10, player.y - 3, player.z - 10, player.x + 10, player.y + 3, player.z + 10);
      var ents = level.getEntitiesWithin(vbox);
      for (var j = 0; j < ents.length; j++) {
        var ent = ents[j];
        var etype = String(ent.type);
        if ((etype === 'minecraft:villager' || etype.indexOf('mca:') === 0) &&
            !(ent.persistentData && ent.persistentData.contains('abyssal_singleton_id'))) {
          var vx = ent.x - player.x;
          var vz = ent.z - player.z;
          var vd = Math.max(0.5, Math.sqrt(vx * vx + vz * vz));
          ent.setMotion((vx / vd) * 0.25, 0.05, (vz / vd) * 0.25);
        }
      }
    }

    if (A.getVesselState(server, 'lucia').true_dead === 1 && !A.isCoreBroken(server) && !isNight) {
      if (tick % 600 === 0 && light >= 12) {
        player.displayClientMessage(Text.of('§7§oMặt trời giả xám nhạt... giữa ban ngày vẫn thấy những đốm sao mờ.'), true);
      }
    }
  }

  // --- Events ---
  ServerEvents.loaded(function (event) {
    initServerState(event.server);
    event.server.scheduleInTicks(40, function () {
      runNpcDeduplicationSweep(event.server);
    });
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

    // Spawn canonical Crypt NPCs (Elin + 7 Sleepers) & sweep duplicates once chunks settle
    server.scheduleInTicks(30, function () {
      runNpcDeduplicationSweep(server);
      if (global.AbyssalVessels) {
        global.AbyssalVessels.ensureNearbyCanonicalNpcs(server);
      }
    });
  });

  // Strict PvP Block (§16) + Zhaal Spirit Save (§8)
  EntityEvents.hurt(function (event) {
    var entity = event.entity;
    if (!entity || !entity.isPlayer()) return;

    if (event.source && event.source.player && event.source.player !== entity) {
      event.cancel();
      return;
    }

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

  // Player death: Oda duel reset (§6.2) + all-strings-cut bell trigger (§7)
  EntityEvents.death(function (event) {
    if (!event.entity || !event.entity.isPlayer()) return;
    var p = event.entity;
    var server = p.server;
    if (!server) return;
    A.addDread(p, 12);

    if (global.AbyssalVessels) {
      global.AbyssalVessels.onPlayerDiedCheckOdaDuel(server, p);
    }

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

    if (tick % 40 === 0) {
      var overworld = server.overworld();
      var dayTime = Number(overworld.dayTime);
      var worldDay = Math.floor(dayTime / 24000);
      var timeOfDay = dayTime % 24000;

      var lastDawnDay = A.getInt(server.persistentData, 'abyssal_last_dawn_day', -1);
      if (timeOfDay < 600 && worldDay > lastDawnDay) {
        server.persistentData.putInt('abyssal_last_dawn_day', worldDay);
        onMinecraftDawn(server, worldDay);
      }

      var lastDuskDay = A.getInt(server.persistentData, 'abyssal_last_dusk_day', -1);
      if (timeOfDay >= 12500 && timeOfDay < 13500 && worldDay > lastDuskDay) {
        server.persistentData.putInt('abyssal_last_dusk_day', worldDay);
        syncNightLunarEvent(server);
        if (global.AbyssalVessels) {
          global.AbyssalVessels.onNightfall(server, worldDay);
        }
      }

      var players = server.players;
      for (var i = 0; i < players.length; i++) {
        applySpiritPassivesAndThreads(server, players[i]);
      }
    }

    if (tick % 100 === 0) {
      var act = A.getAct(server);
      var intensity = A.getIntensity(server);
      var plist = server.players;
      for (var j = 0; j < plist.length; j++) {
        evaluatePlayerStress(server, plist[j], act, intensity);
      }
      checkLazySiteBuilds(server);
      runNpcDeduplicationSweep(server);
      if (global.AbyssalVessels) {
        global.AbyssalVessels.ensureNearbyCanonicalNpcs(server);
      }
    }
  });

  // Mob Attribute Scaling by Act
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
    syncNightLunarEvent: syncNightLunarEvent,
    runNpcDeduplicationSweep: runNpcDeduplicationSweep
  };
})();
