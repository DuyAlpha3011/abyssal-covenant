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

  function getManifest(templateName) {
    var sm = CFG.structureManifests && CFG.structureManifests.templates;
    if (!sm || !sm[templateName]) return null;
    var m = sm[templateName];
    if (m.has_nbt === false) return null;
    return m;
  }

  function findSurfaceGroundY(level, x, z, fallbackY) {
    try {
      for (var y = 148; y >= 50; y--) {
        var bid = String(level.getBlock(x, y, z).id);
        if (bid !== 'minecraft:air' && bid !== 'minecraft:cave_air' &&
            bid.indexOf('leaves') === -1 && bid.indexOf('_log') === -1 &&
            bid.indexOf('_wood') === -1 && bid.indexOf('grass') === -1 &&
            bid.indexOf('flower') === -1 && bid.indexOf('fern') === -1 &&
            bid.indexOf('vine') === -1 && bid.indexOf('sapling') === -1 &&
            bid.indexOf('bush') === -1 && bid !== 'minecraft:snow' &&
            bid !== 'minecraft:moss_carpet' && bid !== 'minecraft:azalea') {
          return y + 1;
        }
      }
    } catch (e) {}
    return fallbackY || 70;
  }

  function isColumnWaterSurface(level, x, z) {
    try {
      for (var y = 80; y >= 55; y--) {
        var bid = String(level.getBlock(x, y, z).id);
        if (bid === 'minecraft:air' || bid === 'minecraft:cave_air' || bid === 'minecraft:snow') continue;
        return bid === 'minecraft:water' || bid === 'minecraft:ice' || bid === 'minecraft:frosted_ice';
      }
    } catch (e) {}
    return false;
  }

  function isSnowyBiomeId(bid) {
    if (!bid) return false;
    var s = String(bid).toLowerCase();
    return s.indexOf('snow') !== -1 || s.indexOf('frozen') !== -1 || s.indexOf('ice') !== -1 ||
           s.indexOf('grove') !== -1 || s.indexOf('frost') !== -1 || s.indexOf('tundra') !== -1 ||
           s.indexOf('glacier') !== -1 || s === 'minecraft:jagged_peaks';
  }

  function isOceanOrCoastBiomeId(bid) {
    if (!bid) return false;
    var s = String(bid).toLowerCase();
    return s.indexOf('ocean') !== -1 || s.indexOf('beach') !== -1 || s.indexOf('shore') !== -1 || s.indexOf('coast') !== -1;
  }

  // Fast zero-chunk-gen biome search using Minecraft's native ServerLevel.findClosestBiome3d + noise-biome spiral fallback
  function findBiomeNear(level, ox, oz, matcherFn, maxRadius) {
    var rad = maxRadius || 1600;
    try {
      var $BlockPos = Java.loadClass('net.minecraft.core.BlockPos');
      if (typeof level.findClosestBiome3d === 'function') {
        var pair = level.findClosestBiome3d(function (holder) {
          try {
            var opt = holder.unwrapKey();
            if (opt && opt.isPresent()) {
              return !!matcherFn(String(opt.get().location()));
            }
          } catch (e1) {}
          return false;
        }, new $BlockPos(Math.floor(ox), 64, Math.floor(oz)), rad, 32, 64);
        if (pair && typeof pair.getFirst === 'function') {
          var pos = pair.getFirst();
          return { x: pos.getX(), y: pos.getY(), z: pos.getZ() };
        }
      }
    } catch (e) {}

    // Fallback: uncached noise biome spiral (zero chunk generation!)
    try {
      if (typeof level.getUncachedNoiseBiome === 'function') {
        for (var r = 128; r <= rad; r += 64) {
          for (var a = 0; a < 16; a++) {
            var ang = (a * Math.PI * 2) / 16;
            var tx = Math.floor(ox + Math.cos(ang) * r);
            var tz = Math.floor(oz + Math.sin(ang) * r);
            var holder = level.getUncachedNoiseBiome(Math.floor(tx / 4), 16, Math.floor(tz / 4));
            if (holder) {
              var opt2 = holder.unwrapKey();
              if (opt2 && opt2.isPresent() && matcherFn(String(opt2.get().location()))) {
                return { x: tx, y: 64, z: tz };
              }
            }
          }
        }
      }
    } catch (e2) {}
    return null;
  }

  // Pick the flattest dry natural ground candidate within a search window (lowest surface Y variance!)
  // When preferHighInland=true (for starting_crypt), strongly prefers dry inland terrain >= y=72 so the subterranean Crypt stays above sea level!
  function findFlattestDryGround(level, baseX, baseZ, radius, step, preferHighInland) {
    var bestX = Math.floor(baseX);
    var bestZ = Math.floor(baseZ);
    var bestY = Math.max(64, findSurfaceGroundY(level, bestX, bestZ, 72));
    var bestScore = 999999;
    var r = radius || 36;
    var st = step || 12;
    for (var dx = -r; dx <= r; dx += st) {
      for (var dz = -r; dz <= r; dz += st) {
        var cx = Math.floor(baseX + dx);
        var cz = Math.floor(baseZ + dz);
        if (isColumnWaterSurface(level, cx, cz)) continue;
        var y0 = findSurfaceGroundY(level, cx, cz, 70);
        if (y0 < 63 || y0 > 118) continue;
        var y1 = findSurfaceGroundY(level, cx + 10, cz, y0);
        var y2 = findSurfaceGroundY(level, cx - 10, cz, y0);
        var y3 = findSurfaceGroundY(level, cx, cz + 10, y0);
        var y4 = findSurfaceGroundY(level, cx, cz - 10, y0);
        var spread = Math.max(y0, y1, y2, y3, y4) - Math.min(y0, y1, y2, y3, y4);
        var waterPenalty = (isColumnWaterSurface(level, cx + 10, cz) || isColumnWaterSurface(level, cx - 10, cz) ||
                            isColumnWaterSurface(level, cx, cz + 10) || isColumnWaterSurface(level, cx, cz - 10)) ? 80 : 0;
        var highPenalty = 0;
        if (preferHighInland) {
          if (y0 < 72) highPenalty += (72 - y0) * 14 + 40;
          try {
            var bId = String(level.getBlock(cx, y0, cz).biomeId).toLowerCase();
            if (bId.indexOf('ocean') !== -1 || bId.indexOf('river') !== -1 || bId.indexOf('beach') !== -1 || bId.indexOf('swamp') !== -1) {
              highPenalty += 150;
            }
          } catch (eB) {}
        }
        var score = spread * 10 + waterPenalty + highPenalty + Math.abs(dx) * 0.05 + Math.abs(dz) * 0.05;
        if (score < bestScore) {
          bestScore = score;
          bestX = cx;
          bestZ = cz;
          bestY = y0;
        }
      }
    }
    return { x: bestX, y: Math.max(64, bestY), z: bestZ };
  }

  function isFluidOrAquaticBlock(bid) {
    return bid === 'minecraft:water' || bid === 'minecraft:flowing_water' ||
           bid === 'minecraft:lava' || bid === 'minecraft:flowing_lava' ||
           bid === 'minecraft:kelp' || bid === 'minecraft:kelp_plant' ||
           bid === 'minecraft:seagrass' || bid === 'minecraft:tall_seagrass' ||
           bid === 'minecraft:bubble_column';
  }

  // PRE-PLACEMENT: Build a 1-block solid deepslate_bricks waterproof cofferdam shell around subterranean volume
  // and clear ALL water/lava/kelp/seagrass inside so /place template NEVER waterlogs stairs/slabs/coffins!
  function sealSubterraneanWaterproof(level, ox, oy, oz, sx, subH, sz) {
    try {
      for (var x = ox - 1; x <= ox + sx; x++) {
        for (var z = oz - 1; z <= oz + sz; z++) {
          var isOuterX = (x === ox - 1 || x === ox + sx);
          var isOuterZ = (z === oz - 1 || z === oz + sz);
          for (var y = oy - 1; y <= oy + subH; y++) {
            var isFloor = (y === oy - 1);
            var blk = level.getBlock(x, y, z);
            var bid = String(blk.id);
            if (bid.indexOf('abyssal:') === 0) continue;
            if (isOuterX || isOuterZ || isFloor) {
              // Seal outer cofferdam walls & base against surrounding aquifers/rivers/caves
              if (isFluidOrAquaticBlock(bid) || bid === 'minecraft:air' || bid === 'minecraft:cave_air' ||
                  bid === 'minecraft:sand' || bid === 'minecraft:gravel') {
                blk.set('minecraft:deepslate_bricks');
              }
            } else if (isFluidOrAquaticBlock(bid)) {
              // Clear all fluids inside the subterranean volume before template placement
              blk.set('minecraft:air');
            }
          }
        }
      }
    } catch (e) {}
  }

  // POST-PLACEMENT: Sweep subterranean interior to remove any lingering water AND clear waterlogged=true -> false!
  function drainSubterraneanInterior(level, ox, oy, oz, sx, subH, sz) {
    try {
      for (var x = ox; x < ox + sx; x++) {
        for (var z = oz; z < oz + sz; z++) {
          for (var y = oy; y <= oy + subH; y++) {
            var blk = level.getBlock(x, y, z);
            var bid = String(blk.id);
            if (isFluidOrAquaticBlock(bid)) {
              blk.set('minecraft:air');
              continue;
            }
            var props = blk.properties;
            if (props && String(props.waterlogged) === 'true') {
              blk.set(bid, Object.assign({}, props, { waterlogged: 'false' }));
            }
          }
        }
      }
    } catch (e) {}
  }

  // Terrace a building's exact pad + 3-block courtyard AND grade a smooth natural 1-block/step slope outward
  // so hillsides NEVER bury buildings (fixes Wren's Workshop & Rosa's Bakery half-buried in snowy hills!)
  function terraceBuildingPad(level, ox, solidGroundY, oz, sx, sz, margin, isSnowy) {
    var pad = (margin !== undefined) ? margin : 3;
    var blend = 6;
    var topTurf = isSnowy ? 'minecraft:snow_block' : 'minecraft:grass_block';
    try {
      for (var x = ox - pad - blend; x < ox + sx + pad + blend; x++) {
        for (var z = oz - pad - blend; z < oz + sz + pad + blend; z++) {
          var distX = 0;
          if (x < ox - pad) distX = (ox - pad) - x;
          else if (x >= ox + sx + pad) distX = x - (ox + sx + pad - 1);
          var distZ = 0;
          if (z < oz - pad) distZ = (oz - pad) - z;
          else if (z >= oz + sz + pad) distZ = z - (oz + sz + pad - 1);
          var ring = Math.max(distX, distZ);

          if (ring === 0) {
            // Inner pad + courtyard: clear everything above solidGroundY up to +26, solidify ground below
            for (var cy = solidGroundY + 1; cy <= solidGroundY + 26; cy++) {
              var b = level.getBlock(x, cy, z);
              var bid = String(b.id);
              if (bid !== 'minecraft:air' && bid !== 'minecraft:cave_air' && bid.indexOf('abyssal:') !== 0) {
                b.set('minecraft:air');
              }
            }
            var gBlk = level.getBlock(x, solidGroundY, z);
            var gId = String(gBlk.id);
            if (gId === 'minecraft:air' || gId === 'minecraft:cave_air' || gId === 'minecraft:water' ||
                gId.indexOf('leaves') !== -1 || gId.indexOf('_log') !== -1 || gId.indexOf('grass') !== -1 ||
                gId === 'minecraft:snow') {
              gBlk.set(topTurf);
            }
            for (var depth = 1; depth <= 6; depth++) {
              var db = level.getBlock(x, solidGroundY - depth, z);
              var dbid = String(db.id);
              if (dbid === 'minecraft:air' || dbid === 'minecraft:cave_air' || dbid === 'minecraft:water' ||
                  dbid.indexOf('grass') !== -1 || dbid.indexOf('leaves') !== -1) {
                db.set(depth <= 2 ? 'minecraft:dirt' : 'minecraft:stone');
              } else {
                break;
              }
            }
          } else {
            // Outer natural graded slope ring (max +1 block/step rise or -1 block/step fall)
            var maxAllowed = solidGroundY + ring;
            var minAllowed = solidGroundY - ring;
            var surf = findSurfaceGroundY(level, x, z, solidGroundY + 1) - 1;
            if (surf > maxAllowed) {
              for (var sy = maxAllowed + 1; sy <= surf + 12; sy++) {
                var sb = level.getBlock(x, sy, z);
                var sbid = String(sb.id);
                if (sbid !== 'minecraft:air' && sbid !== 'minecraft:cave_air' && sbid.indexOf('abyssal:') !== 0) {
                  sb.set('minecraft:air');
                }
              }
              level.getBlock(x, maxAllowed, z).set(topTurf);
              if (isSnowy) level.getBlock(x, maxAllowed + 1, z).set('minecraft:snow');
            } else if (surf < minAllowed) {
              level.getBlock(x, minAllowed, z).set(topTurf);
              for (var fy = minAllowed - 1; fy >= Math.max(50, surf); fy--) {
                var fb = level.getBlock(x, fy, z);
                var fbid = String(fb.id);
                if (fbid === 'minecraft:air' || fbid === 'minecraft:cave_air' || fbid === 'minecraft:water') {
                  fb.set(fy >= minAllowed - 2 ? 'minecraft:dirt' : 'minecraft:stone');
                } else {
                  break;
                }
              }
            }
          }
        }
      }
    } catch (e) {}
  }

  // Ensure Oda Harbor's galleon sits flush on real water (y=62) and pier/lighthouse pilings reach solid seafloor!
  function stabilizeHarborWaterAndPilings(level, ox, oy, oz, sx, sz) {
    try {
      // Fill solid pilings beneath any stone/wood foundation blocks at y = oy down to seafloor
      for (var x = ox; x < ox + sx; x++) {
        for (var z = oz; z < oz + sz; z++) {
          var baseId = String(level.getBlock(x, oy, z).id);
          if (baseId !== 'minecraft:air' && baseId !== 'minecraft:water' && baseId !== 'minecraft:cave_air') {
            for (var d = 1; d <= 16; d++) {
              var ub = level.getBlock(x, oy - d, z);
              var ubid = String(ub.id);
              if (ubid === 'minecraft:air' || ubid === 'minecraft:cave_air' || ubid === 'minecraft:water') {
                ub.set(d <= 3 ? 'minecraft:mossy_cobblestone' : 'minecraft:cobblestone');
              } else {
                break;
              }
            }
          }
        }
      }
    } catch (e) {}
  }

  // Clear encroaching forest logs/leaves/vines/foliage around surface architecture forecourts & roofs
  function clearSurfaceForest(level, ox, oy, oz, sx, sy, sz, margin) {
    var pad = (margin !== undefined) ? margin : 4;
    try {
      for (var x = ox - pad; x <= ox + sx + pad; x++) {
        for (var z = oz - pad; z <= oz + sz + pad; z++) {
          for (var y = oy; y <= oy + sy + 12; y++) {
            var blk = level.getBlock(x, y, z);
            var bid = String(blk.id);
            if (bid === 'minecraft:air' || bid === 'minecraft:cave_air' || bid.indexOf('abyssal:') === 0) continue;
            var isTreeBlock = false;
            try {
              isTreeBlock = blk.hasTag('minecraft:logs') || blk.hasTag('minecraft:leaves');
            } catch (eTag) {}
            if (isTreeBlock || bid.indexOf('leaves') !== -1 || bid.indexOf('_log') !== -1 ||
                bid.indexOf('_wood') !== -1 || bid.indexOf('vine') !== -1 ||
                bid.indexOf('tall_grass') !== -1 || bid.indexOf('fern') !== -1 ||
                bid.indexOf('sapling') !== -1 || bid.indexOf('bush') !== -1 ||
                bid.indexOf('azalea') !== -1 || bid.indexOf('bee_nest') !== -1 ||
                bid.indexOf('mushroom_block') !== -1 || bid === 'minecraft:grass' ||
                bid === 'minecraft:moss_carpet') {
              blk.set('minecraft:air');
            }
          }
        }
      }
    } catch (e) {}
  }

  // Extend mossy stone/deepslate foundation down to solid ground so buildings never float on slopes
  function fillFoundationSkirt(level, ox, oy, oz, sx, sz) {
    try {
      for (var x = ox; x < ox + sx; x++) {
        for (var z = oz; z < oz + sz; z++) {
          for (var depth = 1; depth <= 10; depth++) {
            var blk = level.getBlock(x, oy - depth, z);
            var bid = String(blk.id);
            if (bid === 'minecraft:air' || bid === 'minecraft:cave_air' ||
                bid === 'minecraft:water' || bid.indexOf('grass') !== -1 ||
                bid.indexOf('leaves') !== -1 || bid.indexOf('flower') !== -1) {
              blk.set(depth <= 2 ? 'minecraft:mossy_stone_bricks' : 'minecraft:deepslate_bricks');
            } else {
              break;
            }
          }
        }
      }
    } catch (e) {}
  }

  // Place a real Minecraft 1.20.1 .nbt Structure Template from `pack/kubejs/data/abyssal/structures/<name>.nbt`
  function placeAbyssalTemplate(server, level, templateName, ox, oy, oz, rotationName, opts) {
    var dim = String(level.dimension);
    var rot = rotationName || 'none';
    var m = getManifest(templateName);
    var sx = (m && m.size && m.size[0]) || (opts && opts.sx) || 16;
    var sy = (m && m.size && m.size[1]) || (opts && opts.sy) || 12;
    var sz = (m && m.size && m.size[2]) || (opts && opts.sz) || 16;

    if (opts && opts.clearForest) {
      var clearBaseY = (opts.clearFromY !== undefined) ? opts.clearFromY : oy;
      clearSurfaceForest(level, ox, clearBaseY, oz, sx, Math.max(8, oy + sy - clearBaseY), sz, opts.margin || 4);
    }
    if (opts && opts.groundFoundation) {
      var skirtY = (opts.foundationY !== undefined) ? opts.foundationY : oy;
      fillFoundationSkirt(level, ox, skirtY, oz, sx, sz);
    }

    var cmd = 'execute in ' + dim + ' run place template abyssal:' + templateName + ' ' +
      Math.floor(ox) + ' ' + Math.floor(oy) + ' ' + Math.floor(oz) + ' ' + rot;
    try {
      server.runCommandSilent(cmd);
    } catch (e) {
      console.warn('[Abyssal] place template failed for ' + templateName + ': ' + e);
      return null;
    }

    // Bind every manifest anchor into `abyssal_sites` as `anchor_<key>`!
    var worldAnchors = {};
    if (m && m.anchors) {
      var keys = Object.keys(m.anchors);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var rel = m.anchors[k];
        if (!rel) continue;
        var ax = Math.floor(ox + (Array.isArray(rel) ? rel[0] : (rel.x || 0)));
        var ay = Math.floor(oy + (Array.isArray(rel) ? rel[1] : (rel.y || 0)));
        var az = Math.floor(oz + (Array.isArray(rel) ? rel[2] : (rel.z || 0)));
        worldAnchors[k] = { x: ax, y: ay, z: az, dim: dim };
        A.setSite(server, 'anchor_' + templateName + '_' + k, ax, ay, az, dim);
        A.setSite(server, 'anchor_' + k, ax, ay, az, dim);
      }
    }
    return worldAnchors;
  }

  // Builder-Grade Crypt-to-Village Road:
  // - Force-loads every chunk along the corridor in try/finally so 100% of blocks commit to disk!
  // - Welcoming stone-and-timber lantern signpost archway right outside the Mausoleum door (`p = 2`)
  // - Surface-first terrain following over gentle hills & desert dunes (up to +-1 Y per block w/ slab steps)
  // - REAL GOTHIC ARCHED MOUNTAIN TUNNELS ONLY for steep mountains (`surfY - roadY >= 10`), placing solid vault roof BEFORE carving air!
  // - REAL ARCHED TIMBER & STONE BRIDGES with stone support pillars down to seabed/ground over water or gullies!
  function buildGuidedLanternRoad(server, level, x0, z0, x1, z1, forceRebuild) {
    if (!forceRebuild && isSiteBuilt(server, 'crypt_village_road')) return;
    var minX = Math.floor(Math.min(x0, x1)) - 16;
    var maxX = Math.floor(Math.max(x0, x1)) + 16;
    var minZ = Math.floor(Math.min(z0, z1)) - 16;
    var maxZ = Math.floor(Math.max(z0, z1)) + 16;
    var dim = String(level.dimension);

    // Force-load the exact corridor chunks so road blocks, tunnels, bridges & lanterns NEVER vanish on unloaded chunks!
    try {
      server.runCommandSilent('execute in ' + dim + ' run forceload add ' + minX + ' ' + minZ + ' ' + maxX + ' ' + maxZ);
      var cMinX = Math.floor(minX / 16);
      var cMaxX = Math.floor(maxX / 16);
      var cMinZ = Math.floor(minZ / 16);
      var cMaxZ = Math.floor(maxZ / 16);
      for (var cxL = cMinX; cxL <= cMaxX; cxL++) {
        for (var czL = cMinZ; czL <= cMaxZ; czL++) {
          try { level.getChunk(cxL, czL); } catch (eC) {}
        }
      }
    } catch (eFL) {}

    try {
      var dx = x1 - x0;
      var dz = z1 - z0;
      var steps = Math.max(1, Math.round(Math.sqrt(dx * dx + dz * dz)));
      var perpX = -dz / steps;
      var perpZ = dx / steps;

      // 1. Sample raw surface elevation + water flags along route
      var rxs = [];
      var rzs = [];
      var surfYs = [];
      var overWaters = [];
      for (var s = 0; s <= steps; s++) {
        var t = s / steps;
        var rx = Math.round(x0 + dx * t);
        var rz = Math.round(z0 + dz * t);
        rxs.push(rx);
        rzs.push(rz);
        var water = isColumnWaterSurface(level, rx, rz);
        overWaters.push(water);
        var sy = water ? 64 : findSurfaceGroundY(level, rx, rz, 70);
        surfYs.push(sy);
      }

      // 2. Surface-first smooth elevation profile (hugs 6-8 block hills & desert dunes visibly; tunnels ONLY under true >=10-block mountains!)
      var roadYs = [];
      var startY = surfYs[0];
      var endY = surfYs[steps];
      var mountainCap = Math.max(startY, endY) + 14;
      for (var i = 0; i <= steps; i++) {
        var sum = 0, cnt = 0;
        for (var k = Math.max(0, i - 2); k <= Math.min(steps, i + 2); k++) {
          sum += Math.min(surfYs[k], mountainCap);
          cnt++;
        }
        var targetY = Math.round(sum / cnt);
        if (overWaters[i] && targetY < 65) targetY = 65;
        roadYs.push(targetY);
      }
      roadYs[0] = startY;
      roadYs[steps] = endY;
      // Smooth walkable grade: max +-1 Y per block (climbs smoothly over hills/dunes with slabs!)
      for (var g = 1; g < steps; g++) {
        var diff = roadYs[g] - roadYs[g - 1];
        if (diff > 1) roadYs[g] = roadYs[g - 1] + 1;
        else if (diff < -1) roadYs[g] = roadYs[g - 1] - 1;
        if (overWaters[g] && roadYs[g] < 65) roadYs[g] = 65;
      }

      // 3. Classify each step: 'tunnel' ONLY for true steep mountain (>=10 blocks overhead), 'bridge' (water or gully >=3 below), 'surface'
      var modes = [];
      for (var m = 0; m <= steps; m++) {
        if (m < 4 || m > steps - 4) {
          modes.push('surface');
        } else if (!overWaters[m] && (surfYs[m] - roadYs[m]) >= 10) {
          modes.push('tunnel');
        } else if (overWaters[m] || (roadYs[m] - surfYs[m]) >= 3) {
          modes.push('bridge');
        } else {
          modes.push('surface');
        }
      }

      function pickWeatheredRoad() {
        var r = Math.random();
        if (r < 0.44) return 'minecraft:cobblestone';
        if (r < 0.74) return 'minecraft:mossy_cobblestone';
        if (r < 0.90) return 'minecraft:gravel';
        return 'minecraft:coarse_dirt';
      }

      function setSafe(bx, by, bz, blockId, props) {
        var blk = level.getBlock(bx, by, bz);
        if (String(blk.id).indexOf('abyssal:') === 0) return;
        if (props) blk.set(blockId, props);
        else blk.set(blockId);
      }

      // 4. Construct each cross-section
      for (var p = 0; p <= steps; p++) {
        var cx = rxs[p];
        var cz = rzs[p];
        var ry = roadYs[p];
        var mode = modes[p];
        var prevMode = p > 0 ? modes[p - 1] : 'surface';
        var nextMode = p < steps ? modes[p + 1] : 'surface';
        var isPortal = (mode === 'tunnel') && (prevMode !== 'tunnel' || nextMode !== 'tunnel');
        var isRib = (mode === 'tunnel') && (isPortal || (p % 4 === 0));

        if (mode === 'tunnel') {
          // REAL GOTHIC ARCHED MOUNTAIN TUNNEL (5w interior w=-2..+2, walls at w=+-3, vault cap at dy=4 — peak untouched!)
          for (var tw = -3; tw <= 3; tw++) {
            var tx = Math.round(cx + perpX * tw);
            var tz = Math.round(cz + perpZ * tw);
            var absW = Math.abs(tw);

            if (absW === 3) {
              // Solid stone-brick masonry tunnel walls
              for (var wy = -1; wy <= 4; wy++) {
                setSafe(tx, ry + wy, tz, (wy === 0 || isRib) ? 'minecraft:deepslate_bricks' : 'minecraft:stone_bricks');
              }
            } else {
              // CRITICAL: Place solid arched vault ceiling cap FIRST (dy=4) BEFORE carving air underneath so sand/gravel NEVER collapses!
              setSafe(tx, ry + 4, tz, isRib ? 'minecraft:deepslate_bricks' : 'minecraft:stone_bricks');
              // Tunnel floor + solid sub-base
              setSafe(tx, ry - 2, tz, 'minecraft:deepslate_bricks');
              setSafe(tx, ry - 1, tz, absW === 2 ? 'minecraft:polished_deepslate' : pickWeatheredRoad());

              // Carve vaulted interior (dy=0..3 center, dy=0..2 edges with arched ceiling)
              for (var ty = 0; ty <= 3; ty++) {
                if (absW === 2 && ty === 3) {
                  setSafe(tx, ry + ty, tz, isRib ? 'minecraft:deepslate_bricks' : 'minecraft:deepslate_brick_slab', isRib ? null : { type: 'top' });
                } else if (absW === 2 && isRib && ty <= 2) {
                  setSafe(tx, ry + ty, tz, isPortal ? 'minecraft:polished_deepslate' : 'minecraft:spruce_log');
                } else if (ty === 3 && isPortal) {
                  setSafe(tx, ry + ty, tz, absW === 0 ? 'minecraft:deepslate_brick_slab' : 'minecraft:deepslate_bricks', absW === 0 ? { type: 'top' } : null);
                } else {
                  setSafe(tx, ry + ty, tz, 'minecraft:air');
                }
              }
            }
          }
          // Warm hanging lantern inside every tunnel rib!
          if (isRib && !isPortal) {
            setSafe(cx, ry + 3, cz, 'minecraft:lantern', { hanging: 'true' });
          }
        } else if (mode === 'bridge') {
          // REAL ARCHED TIMBER & STONE BRIDGE with railings, lanterns & stone piers down to seabed/ground!
          var isPier = (p % 6 === 0);
          for (var bw = -2; bw <= 2; bw++) {
            var bx = Math.round(cx + perpX * bw);
            var bz = Math.round(cz + perpZ * bw);
            var absB = Math.abs(bw);

            // Clear air above deck
            for (var bAir = 0; bAir <= 4; bAir++) {
              setSafe(bx, ry + bAir, bz, 'minecraft:air');
            }

            if (absB === 2) {
              // Stone edge curb + spruce fence railing + periodic lantern posts & support pillars
              setSafe(bx, ry - 1, bz, 'minecraft:stone_bricks');
              if (isPier) {
                setSafe(bx, ry, bz, 'minecraft:cobblestone_wall');
                setSafe(bx, ry + 1, bz, 'minecraft:spruce_fence');
                setSafe(bx, ry + 2, bz, 'minecraft:lantern');
                // Support pillar straight down to solid ground/seabed
                for (var pd = 2; pd <= 24; pd++) {
                  var pb = level.getBlock(bx, ry - pd, bz);
                  var pbid = String(pb.id);
                  if (pbid === 'minecraft:air' || pbid === 'minecraft:cave_air' ||
                      pbid === 'minecraft:water' || pbid === 'minecraft:ice' ||
                      pbid.indexOf('kelp') !== -1 || pbid.indexOf('seagrass') !== -1) {
                    pb.set(pd % 3 === 0 ? 'minecraft:mossy_stone_bricks' : 'minecraft:stone_bricks');
                  } else {
                    break;
                  }
                }
              } else {
                setSafe(bx, ry, bz, 'minecraft:spruce_fence');
              }
            } else {
              // Timber deck with stone-brick border
              setSafe(bx, ry - 1, bz, absB === 0 ? 'minecraft:spruce_planks' : 'minecraft:cobblestone');
              if (isPier) {
                setSafe(bx, ry - 2, bz, 'minecraft:stone_bricks');
              }
            }
          }
        } else {
          // ORGANIC SURFACE ROAD with smooth slab step transitions & alternating warm lantern posts!
          var steppedUp = (p > 0 && ry > roadYs[p - 1]);
          for (var sw = -1; sw <= 1; sw++) {
            var sx = Math.round(cx + perpX * sw);
            var sz = Math.round(cz + perpZ * sw);
            setSafe(sx, ry - 1, sz, pickWeatheredRoad());
            // Fill small 1-2 block dip under surface road so it never floats on slopes
            for (var sd = 2; sd <= 4; sd++) {
              var sdb = level.getBlock(sx, ry - sd, sz);
              var sdbId = String(sdb.id);
              if (sdbId === 'minecraft:air' || sdbId === 'minecraft:cave_air' || sdbId === 'minecraft:water') {
                sdb.set('minecraft:cobblestone');
              } else {
                break;
              }
            }
            for (var sh = 0; sh <= 5; sh++) {
              var ab = level.getBlock(sx, ry + sh, sz);
              var aid = String(ab.id);
              if (aid !== 'minecraft:air' && aid.indexOf('abyssal:') !== 0) {
                ab.set('minecraft:air');
              }
            }
            // Place smooth cobble slab on 1-block climb transitions
            if (steppedUp && p > 1) {
              var prevX = Math.round(rxs[p - 1] + perpX * sw);
              var prevZ = Math.round(rzs[p - 1] + perpZ * sw);
              if (prevX !== sx || prevZ !== sz) {
                setSafe(prevX, ry - 1, prevZ, 'minecraft:cobblestone_slab', { type: 'bottom' });
              }
            }
          }
          // Welcoming Gothic Stone-and-Timber Lantern Signpost Archway right at Mausoleum forecourt start (p === 2)!
          if (p === 2 && steps >= 10) {
            for (var aw = -2; aw <= 2; aw++) {
              var ax = Math.round(cx + perpX * aw);
              var az = Math.round(cz + perpZ * aw);
              if (Math.abs(aw) === 2) {
                setSafe(ax, ry - 1, az, 'minecraft:mossy_stone_bricks');
                setSafe(ax, ry, az, 'minecraft:stone_bricks');
                setSafe(ax, ry + 1, az, 'minecraft:spruce_log');
                setSafe(ax, ry + 2, az, 'minecraft:spruce_log');
                setSafe(ax, ry + 3, az, 'minecraft:spruce_log');
                setSafe(ax, ry + 4, az, 'minecraft:stone_brick_slab', { type: 'bottom' });
              } else {
                setSafe(ax, ry + 4, az, 'minecraft:spruce_slab', { type: 'top' });
                if (Math.abs(aw) === 1) {
                  setSafe(ax, ry + 3, az, 'minecraft:lantern', { hanging: 'true' });
                }
              }
            }
          }

          // Warm Gothic Lantern Post every 10 blocks (alternating left/right of surface road)
          if (p > 5 && p < steps - 4 && p % 10 === 0) {
            var side = ((p / 10) % 2 === 0) ? 2 : -2;
            var lx = Math.round(cx + perpX * side);
            var lz = Math.round(cz + perpZ * side);
            setSafe(lx, ry - 1, lz, 'minecraft:mossy_stone_bricks');
            setSafe(lx, ry, lz, 'minecraft:cobblestone_wall');
            setSafe(lx, ry + 1, lz, 'minecraft:spruce_fence');
            setSafe(lx, ry + 2, lz, 'minecraft:spruce_fence');
            setSafe(lx, ry + 3, lz, 'minecraft:spruce_fence');
            var armX = Math.round(lx - perpX * (side > 0 ? 1 : -1));
            var armZ = Math.round(lz - perpZ * (side > 0 ? 1 : -1));
            setSafe(armX, ry + 3, armZ, 'minecraft:spruce_fence');
            setSafe(armX, ry + 2, armZ, 'minecraft:lantern', { hanging: 'true' });
          }
        }
      }
      markSiteBuilt(server, 'crypt_village_road');
    } catch (e) {
      console.warn('[Abyssal] buildGuidedLanternRoad error: ' + e);
    } finally {
      try {
        server.runCommandSilent('execute in ' + dim + ' run forceload remove ' + minX + ' ' + minZ + ' ' + maxX + ' ' + maxZ);
      } catch (eU) {}
    }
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
      var rawX = anchorPlayer ? Math.floor(anchorPlayer.x) : 0;
      var rawZ = anchorPlayer ? Math.floor(anchorPlayer.z) : 0;
      // Pick flattest dry inland ground >= y=72 near spawn so subterranean Crypt naturally sits above sea level (y=62)!
      var cryptFlat = findFlattestDryGround(level, rawX, rawZ, 36, 12, true);
      var sx = cryptFlat.x;
      var sy = cryptFlat.y;
      var sz = cryptFlat.z;

      // Scenic walkable distance (75-110 blocks SE of Mausoleum) so warm lantern posts visibly lead straight to Chapel spire!
      var villageFlat = findFlattestDryGround(level, sx + 78, sz + 42, 24, 8, false);
      var vx = villageFlat.x;
      var vy = villageFlat.y;
      var vz = villageFlat.z;

      // Biome-accurate Oda Harbor (real ocean/beach/coast!) & Ines Sanctuary (real snowy/frozen biome!)
      var oceanPos = findBiomeNear(level, vx, vz + 220, isOceanOrCoastBiomeId, 1600);
      var dxDock = oceanPos ? oceanPos.x : (vx);
      var dzDock = oceanPos ? oceanPos.z : (vz + 220);

      var snowPos = findBiomeNear(level, vx, vz - 200, isSnowyBiomeId, 1600);
      var ixSnow = snowPos ? snowPos.x : (vx);
      var izSnow = snowPos ? snowPos.z : (vz - 200);

      A.setSite(server, 'crypt', sx, sy, sz, 'minecraft:overworld');
      A.setSite(server, 'core', sx, -48, sz, 'minecraft:overworld');
      A.setSite(server, 'village', vx, vy, vz, 'minecraft:overworld');
      A.setSite(server, 'dock', dxDock, 63, dzDock, 'minecraft:overworld');
      A.setSite(server, 'ines_hut', ixSnow, 74, izSnow, 'minecraft:overworld');

      A.setSite(server, 'shrine_malyth', sx - 3, sy, sz - 10, 'minecraft:overworld');
      A.setSite(server, 'shrine_aureth', vx, vy, vz - 25, 'minecraft:overworld');
      A.setSite(server, 'shrine_veyra', vx - 20, vy, vz, 'minecraft:overworld');
      A.setSite(server, 'shrine_sereth', vx + 18, vy, vz, 'minecraft:overworld');
      A.setSite(server, 'shrine_kaelen', vx + 23, vy, vz + 23, 'minecraft:overworld');
      A.setSite(server, 'shrine_thalor', dxDock, 64, dzDock, 'minecraft:overworld');
      A.setSite(server, 'shrine_nyxar', ixSnow, 74, izSnow, 'minecraft:overworld');
      existingCrypt = A.getSite(server, 'crypt');
    }

    if (!isSiteBuilt(server, 'crypt')) {
      var cryptM = getManifest('starting_crypt');
      if (cryptM) {
        var groundOff = (cryptM.ground_y !== undefined) ? cryptM.ground_y : 10;
        var cSx = (cryptM.size && cryptM.size[0]) || 29;
        var cSz = (cryptM.size && cryptM.size[2]) || 36;
        var ox = existingCrypt.x - Math.floor(cSx / 2);
        var oz = existingCrypt.z - Math.floor(cSz / 2);
        var oy = existingCrypt.y - groundOff;
        // 100% waterproof guarantee strictly BELOW ground (`groundOff - 2`) so cofferdam NEVER protrudes above Mausoleum yard!
        sealSubterraneanWaterproof(level, ox, oy, oz, cSx, Math.max(1, groundOff - 2), cSz);
        var anchors = placeAbyssalTemplate(server, level, 'starting_crypt', ox, oy, oz, 'none', {
          clearForest: true,
          clearFromY: existingCrypt.y,
          margin: 6
        });
        // Sweep subterranean interior AFTER placing template to strip any water & waterlogged=true -> false!
        drainSubterraneanInterior(level, ox, oy, oz, cSx, Math.max(1, groundOff - 1), cSz);
        // Clear any encroaching desert sand/snow/dirt above the Mausoleum South forecourt around road_start!
        if (anchors && anchors.road_start) {
          for (var fx = anchors.road_start.x - 4; fx <= anchors.road_start.x + 4; fx++) {
            for (var fz = anchors.road_start.z - 2; fz <= anchors.road_start.z + 3; fz++) {
              for (var fy = anchors.road_start.y; fy <= anchors.road_start.y + 8; fy++) {
                var fblk = level.getBlock(fx, fy, fz);
                var fbid = String(fblk.id);
                if (fbid === 'minecraft:sand' || fbid === 'minecraft:red_sand' || fbid === 'minecraft:snow' ||
                    fbid === 'minecraft:snow_block' || fbid === 'minecraft:gravel' || fbid === 'minecraft:dirt' ||
                    fbid === 'minecraft:grass_block') {
                  fblk.set('minecraft:air');
                }
              }
            }
          }
        }
        if (anchors && anchors.coffin_new) {
          A.setSite(server, 'crypt', anchors.coffin_new.x, anchors.coffin_new.y, anchors.coffin_new.z, 'minecraft:overworld');
        }
        if (anchors && anchors.shrine_malyth) {
          A.setSite(server, 'shrine_malyth', anchors.shrine_malyth.x, anchors.shrine_malyth.y, anchors.shrine_malyth.z, 'minecraft:overworld');
        }
        // Sync seal_door (open in Act I-II so player can exit Crypt; sealed in Act III until 6 seals break) and tally_wall
        setCryptDoorSealed(server, A.isLedgerRead(server) && A.countNonElinTrueDead(server) < 6);
        updateTallyWall(server, A.getCycle(server));
        markSiteBuilt(server, 'crypt');
      } else {
        buildCryptChamber(server, level, existingCrypt.x, existingCrypt.y, existingCrypt.z);
      }
    }
    var core = A.getSite(server, 'core');
    if (core && !isSiteBuilt(server, 'core')) {
      var coreM = getManifest('core_sanctum');
      if (coreM) {
        var cGround = (coreM.ground_y !== undefined) ? coreM.ground_y : 3;
        var coreSx = (coreM.size && coreM.size[0]) || 29;
        var coreSy = (coreM.size && coreM.size[1]) || 19;
        var coreSz = (coreM.size && coreM.size[2]) || 29;
        var cox = core.x - Math.floor(coreSx / 2);
        var coy = core.y - cGround;
        var coz = core.z - Math.floor(coreSz / 2);
        sealSubterraneanWaterproof(level, cox, coy, coz, coreSx, coreSy - 1, coreSz);
        var cAnchors = placeAbyssalTemplate(server, level, 'core_sanctum', cox, coy, coz, 'none', {});
        drainSubterraneanInterior(level, cox, coy, coz, coreSx, coreSy - 1, coreSz);
        if (cAnchors && cAnchors.machine_core) {
          A.setSite(server, 'core', cAnchors.machine_core.x, cAnchors.machine_core.y, cAnchors.machine_core.z, 'minecraft:overworld');
        }
        markSiteBuilt(server, 'core');
      } else {
        buildCoreChamber(server, level, core.x, core.y, core.z);
      }
    }

    // Build guided mossy-cobblestone + lantern road from Mausoleum front courtyard straight to Village Square South Plaza!
    var roadStart = A.getSite(server, 'anchor_starting_crypt_road_start') || A.getSite(server, 'crypt');
    var vSite = A.getSite(server, 'village');
    if (roadStart && vSite && !isSiteBuilt(server, 'crypt_village_road')) {
      buildGuidedLanternRoad(server, level, roadStart.x, roadStart.z + 1, vSite.x, vSite.z + 10);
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
        var chapM = getManifest('village_chapel');
        if (chapM) {
          var vy = findSurfaceGroundY(ow, village.x, village.z, village.y);
          A.setSite(server, 'village', village.x, vy, village.z, 'minecraft:overworld');
          var villageSnowy = false;
          try { villageSnowy = isSnowyBiomeId(String(ow.getBlock(village.x, vy, village.z).biomeId)); } catch (eB) {}

          // 1. Terrace the entire Village Square & building footprints + 3-block courtyards + smooth 1-block/step natural slope outward
          //    (ZERO buried Wren Workshop [21x22x19] or Rosa Bakery [19x22x19] in adjacent snow/dirt hills!)
          terraceBuildingPad(ow, village.x - 32, vy - 1, village.z - 31, 64, 52, 3, villageSnowy);

          // 2. Sweep ENTIRE Village Square & Chapel/Bakery/Workshop/Kaelen footprint ONCE upfront for overhanging trees/leaves
          clearSurfaceForest(ow, village.x - 38, vy - 2, village.z - 38, 78, 30, 74, 0);

          // 3. Pave clean weathered village plaza linking Chapel, Well, Rosa Bakery & Wren Workshop
          for (var sx = -9; sx <= 9; sx++) {
            for (var sz = -8; sz <= 10; sz++) {
              ow.getBlock(village.x + sx, vy - 1, village.z + sz).set(Math.random() < 0.35 ? 'minecraft:mossy_cobblestone' : 'minecraft:cobblestone');
              ow.getBlock(village.x + sx, vy - 2, village.z + sz).set('minecraft:stone_bricks');
              for (var sy = 0; sy <= 14; sy++) {
                var sb = ow.getBlock(village.x + sx, vy + sy, village.z + sz);
                var sid = String(sb.id);
                if (sid !== 'minecraft:air' && sid.indexOf('abyssal:') !== 0) sb.set('minecraft:air');
              }
            }
          }

          // 1. Gothic Chapel & Bell Tower (North of square, ground_y=3 is solid ground -> flush with plaza vy-1)
          var cGy = (chapM.ground_y !== undefined) ? chapM.ground_y : 3;
          var chapAnc = placeAbyssalTemplate(server, ow, 'village_chapel', village.x - 8, (vy - 1) - cGy, village.z - 31, 'none', { clearForest: false, groundFoundation: true, foundationY: (vy - 1) - cGy });
          if (chapAnc && chapAnc.shrine_aureth) A.setSite(server, 'shrine_aureth', chapAnc.shrine_aureth.x, chapAnc.shrine_aureth.y, chapAnc.shrine_aureth.z, 'minecraft:overworld');

          // 2. Ornate 7-Layer Village Well (Center of square, ground_y=37 is solid ground -> flush with plaza vy-1)
          var wellM = getManifest('village_well');
          if (wellM) {
            var wGy = (wellM.ground_y !== undefined) ? wellM.ground_y : 37;
            placeAbyssalTemplate(server, ow, 'village_well', village.x - 5, (vy - 1) - wGy, village.z - 5, 'none', { clearForest: false });
          }

          // 3. Rosa's Bakery Cottage (East of square, ground_y=3 is solid ground -> flush with plaza vy-1)
          var rosaM = getManifest('rosa_bakery');
          if (rosaM) {
            var rGy = (rosaM.ground_y !== undefined) ? rosaM.ground_y : 3;
            var rAnc = placeAbyssalTemplate(server, ow, 'rosa_bakery', village.x + 10, (vy - 1) - rGy, village.z - 8, 'none', { clearForest: false, groundFoundation: true, foundationY: (vy - 1) - rGy });
            if (rAnc && rAnc.shrine_sereth) A.setSite(server, 'shrine_sereth', rAnc.shrine_sereth.x, rAnc.shrine_sereth.y, rAnc.shrine_sereth.z, 'minecraft:overworld');
          }

          // 4. Wren's Copper Clockwork Workshop (21x22x19 West of square, ground_y=3 -> flush with plaza vy-1, clean gap from plaza)
          var wrenM = getManifest('wren_workshop');
          if (wrenM) {
            var wrGy = (wrenM.ground_y !== undefined) ? wrenM.ground_y : 3;
            var wrAnc = placeAbyssalTemplate(server, ow, 'wren_workshop', village.x - 31, (vy - 1) - wrGy, village.z - 8, 'none', { clearForest: false, groundFoundation: true, foundationY: (vy - 1) - wrGy });
            if (wrAnc && wrAnc.shrine_veyra) A.setSite(server, 'shrine_veyra', wrAnc.shrine_veyra.x, wrAnc.shrine_veyra.y, wrAnc.shrine_veyra.z, 'minecraft:overworld');
          }

          // 5. Kaelen Hidden Overgrown Shrine Grove (SE Village outskirts, terraced cleanly to ky-1)
          var kaeM = getManifest('kaelen_shrine');
          if (kaeM) {
            var kGy = (kaeM.ground_y !== undefined) ? kaeM.ground_y : 3;
            var ky = Math.max(vy - 2, Math.min(vy + 2, findSurfaceGroundY(ow, village.x + 23, village.z + 23, vy)));
            terraceBuildingPad(ow, village.x + 16, ky - 1, village.z + 16, 15, 15, 2, villageSnowy);
            var kAnc = placeAbyssalTemplate(server, ow, 'kaelen_shrine', village.x + 16, (ky - 1) - kGy, village.z + 16, 'none', { clearForest: false, groundFoundation: true, foundationY: (ky - 1) - kGy });
            if (kAnc && kAnc.shrine_kaelen) A.setSite(server, 'shrine_kaelen', kAnc.shrine_kaelen.x, kAnc.shrine_kaelen.y, kAnc.shrine_kaelen.z, 'minecraft:overworld');
          }
          markSiteBuilt(server, 'village');
          // Re-run road AFTER Village & all terraceBuildingPad calls finish so nothing overwrites the Village plaza connection!
          var rStart2 = A.getSite(server, 'anchor_starting_crypt_road_start') || A.getSite(server, 'crypt');
          if (rStart2) {
            buildGuidedLanternRoad(server, ow, rStart2.x, rStart2.z + 1, village.x, village.z + 10, true);
          }
        } else {
          buildVillageOutpost(server, ow, village.x, village.y, village.z);
        }
      }

      // Build Oda Harbor & Ines Sanctuary whenever a player approaches (so exploration & /abyssal tp_site always show them!)
      var dock = A.getSite(server, 'dock');
      if (dock && !isSiteBuilt(server, 'dock') &&
          Math.abs(p.x - dock.x) <= 96 && Math.abs(p.z - dock.z) <= 96) {
        var odaM = getManifest('oda_harbor');
        if (odaM) {
          var oOff = (odaM.water_y !== undefined) ? odaM.water_y : 5;
          var oOx = dock.x - 19;
          var oOy = 62 - oOff; // Sea level y=62 aligned flush with water_y=5!
          var oOz = dock.z - 17;
          var oAnc = placeAbyssalTemplate(server, ow, 'oda_harbor', oOx, oOy, oOz, 'none', { clearForest: true, clearFromY: 63, margin: 4 });
          stabilizeHarborWaterAndPilings(ow, oOx, oOy, oOz, (odaM.size && odaM.size[0]) || 39, (odaM.size && odaM.size[2]) || 35);
          if (oAnc && oAnc.shrine_thalor) A.setSite(server, 'shrine_thalor', oAnc.shrine_thalor.x, oAnc.shrine_thalor.y, oAnc.shrine_thalor.z, 'minecraft:overworld');
          if (oAnc && oAnc.ship_deck) A.setSite(server, 'dock', oAnc.ship_deck.x, oAnc.ship_deck.y, oAnc.ship_deck.z, 'minecraft:overworld');
          markSiteBuilt(server, 'dock');
        } else {
          buildOdaDock(server, ow, dock.x, dock.y, dock.z);
        }
      }

      var hut = A.getSite(server, 'ines_hut');
      if (hut && !isSiteBuilt(server, 'ines_hut') &&
          Math.abs(p.x - hut.x) <= 96 && Math.abs(p.z - hut.z) <= 96) {
        var inesM = getManifest('ines_sanctuary');
        if (inesM) {
          var iy = findSurfaceGroundY(ow, hut.x, hut.z, hut.y);
          var iGy = (inesM.ground_y !== undefined) ? inesM.ground_y : 4;
          A.setSite(server, 'ines_hut', hut.x, iy, hut.z, 'minecraft:overworld');
          terraceBuildingPad(ow, hut.x - 15, iy - 1, hut.z - 12, 31, 25, 3, true);
          clearSurfaceForest(ow, hut.x - 18, iy - 1, hut.z - 15, 37, 26, 31, 0);
          var iAnc = placeAbyssalTemplate(server, ow, 'ines_sanctuary', hut.x - 15, (iy - 1) - iGy, hut.z - 12, 'none', { clearForest: false, groundFoundation: true, foundationY: (iy - 1) - iGy });
          if (iAnc && iAnc.shrine_nyxar) A.setSite(server, 'shrine_nyxar', iAnc.shrine_nyxar.x, iAnc.shrine_nyxar.y, iAnc.shrine_nyxar.z, 'minecraft:overworld');
          markSiteBuilt(server, 'ines_hut');
        } else {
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
        } else if (e.customName && (String(e.type).indexOf('easy_npc:') === 0 || String(e.type).indexOf('mca:') === 0)) {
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

  // Seal or unseal the Crypt door (uses manifest anchor if .nbt placed, else procedural fallback)
  function setCryptDoorSealed(server, sealed) {
    var level = server.overworld();
    var doorAnchor = A.getSite(server, 'anchor_starting_crypt_seal_door') || A.getSite(server, 'anchor_seal_door');
    var crypt = A.getSite(server, 'crypt');
    if (!doorAnchor && !crypt) return;
    var bx = doorAnchor ? doorAnchor.x : crypt.x;
    var by = doorAnchor ? doorAnchor.y : crypt.y;
    var bz = doorAnchor ? doorAnchor.z : (crypt.z - 7);
    try {
      var blockId = sealed ? 'abyssal:seal_door' : 'minecraft:air';
      for (var dx = -1; dx <= 1; dx++) {
        for (var dy = 0; dy <= 3; dy++) {
          level.getBlock(bx + dx, by + dy, bz).set(blockId);
        }
      }
    } catch (e) {}
  }

  function updateCryptSealBlock(server, godId, broken) {
    var blockId = SEAL_BLOCK_MAP[godId];
    if (!blockId) return;
    var level = server.overworld();
    var sealAnchor = A.getSite(server, 'anchor_starting_crypt_seal_' + godId) || A.getSite(server, 'anchor_seal_' + godId);
    if (sealAnchor) {
      try {
        level.getBlock(sealAnchor.x, sealAnchor.y, sealAnchor.z).set(blockId, { broken: broken ? 'true' : 'false' });
      } catch (e) {}
      return;
    }
    var crypt = A.getSite(server, 'crypt');
    if (!crypt) return;
    var idx = CFG.SEAL_GOD_IDS.indexOf(godId);
    if (idx === -1) return;
    var coords = [
      { dx: -3, dy: 3 }, { dx: -3, dy: 2 }, { dx: -3, dy: 1 },
      { dx: 3,  dy: 3 }, { dx: 3,  dy: 2 }, { dx: 3,  dy: 1 }
    ];
    try {
      level.getBlock(crypt.x + coords[idx].dx, crypt.y + coords[idx].dy, crypt.z - 7)
        .set(blockId, { broken: broken ? 'true' : 'false' });
    } catch (e) {}
  }

  function updateTallyWall(server, cycleNum) {
    var count = Math.min(15, Math.max(7, cycleNum - 1));
    var level = server.overworld();
    var tallyAnchor = A.getSite(server, 'anchor_starting_crypt_tally_wall') || A.getSite(server, 'anchor_tally_wall');
    if (tallyAnchor) {
      try {
        level.getBlock(tallyAnchor.x, tallyAnchor.y, tallyAnchor.z).set('abyssal:tally_wall', { count: String(count) });
      } catch (e) {}
      return;
    }
    var crypt = A.getSite(server, 'crypt');
    if (!crypt) return;
    try {
      level.getBlock(crypt.x + 8, crypt.y + 2, crypt.z).set('abyssal:tally_wall', { count: String(count) });
      level.getBlock(crypt.x + 8, crypt.y + 2, crypt.z - 1).set('abyssal:tally_wall', { count: String(count) });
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

    var spawnAnchor = A.getSite(server, 'anchor_starting_crypt_spawn') || A.getSite(server, 'anchor_spawn');
    var crypt = A.getSite(server, 'crypt');
    if (slot === 0 && spawnAnchor) {
      player.teleportTo(spawnAnchor.x + 0.5, spawnAnchor.y, spawnAnchor.z + 0.5);
    } else if (slot >= 1 && A.getSite(server, 'anchor_clone_' + slot)) {
      var ca = A.getSite(server, 'anchor_clone_' + slot);
      player.teleportTo(ca.x + 0.5, ca.y, ca.z + 0.5);
    } else if (crypt) {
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
      var doorAnc = A.getSite(server, 'anchor_starting_crypt_seal_door');
      var crypt = A.getSite(server, 'crypt');
      if (doorAnc && String(player.level.dimension) === doorAnc.dim) {
        if (Math.abs(player.x - doorAnc.x) <= 13 && Math.abs(player.y - doorAnc.y) <= 6 &&
            player.z < doorAnc.z && player.z >= doorAnc.z - 16) {
          player.teleportTo(doorAnc.x + 0.5, doorAnc.y, doorAnc.z + 2.5);
          A.playSoundForPlayer(player, 'abyssal:seal_crack', 0.85, 0.75, 0);
          player.displayClientMessage(Text.of('§cSáu ấn niêm phong vẫn khóa chặt Hầm Mộ (' + A.countNonElinTrueDead(server) + '/6 đã vỡ).'), true);
        }
      } else if (crypt && String(player.level.dimension) === crypt.dim) {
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
    // Newbie-friendly early grace period (Days 1-3): 50% slower passive dread gain!
    var worldDay = Math.floor(Number(server.overworld().dayTime) / 24000);
    if (worldDay < 3) {
      mult *= 0.5;
    }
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

  function rebuildCryptVillageRoad(server) {
    var ow = server.overworld();
    var roadStart = A.getSite(server, 'anchor_starting_crypt_road_start') || A.getSite(server, 'crypt');
    var vSite = A.getSite(server, 'village');
    if (!roadStart || !vSite) return false;
    buildGuidedLanternRoad(server, ow, roadStart.x, roadStart.z + 1, vSite.x, vSite.z + 10, true);
    return true;
  }

  global.AbyssalWorld = {
    initServerState: initServerState,
    ensureSitesInitialized: ensureSitesInitialized,
    getManifest: getManifest,
    placeAbyssalTemplate: placeAbyssalTemplate,
    sealSubterraneanWaterproof: sealSubterraneanWaterproof,
    drainSubterraneanInterior: drainSubterraneanInterior,
    buildGuidedLanternRoad: buildGuidedLanternRoad,
    rebuildCryptVillageRoad: rebuildCryptVillageRoad,
    setCryptDoorSealed: setCryptDoorSealed,
    updateCryptSealBlock: updateCryptSealBlock,
    updateTallyWall: updateTallyWall,
    setAct: setAct,
    playOpeningForPlayer: playOpeningForPlayer,
    syncNightLunarEvent: syncNightLunarEvent,
    runNpcDeduplicationSweep: runNpcDeduplicationSweep
  };
})();
