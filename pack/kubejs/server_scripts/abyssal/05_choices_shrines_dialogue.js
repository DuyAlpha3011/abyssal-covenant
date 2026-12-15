// priority: 45
// Abyssal Covenant — Singleton Easy NPC Manager (7 Vessels, Hollis, 7 Sleepers),
// Action-Based Scenes, Oda 300 HP Duel, 7 Shrines, 8 Endings & Cycle 9+ (CONTRACT v2.0.0)

(function () {
  var A = global.Abyssal;
  var CFG = global.AbyssalCfg;

  if (!global.AbyssalKneelSessions) global.AbyssalKneelSessions = {};
  if (!global.AbyssalAxleSessions) global.AbyssalAxleSessions = {};

  // =========================================================================
  // 1. STRICT SINGLETON EASY NPC MANAGER (ZERO DUPLICATES, DISTINCT POSTS)
  // =========================================================================
  function getSingletonPost(server, singletonId) {
    var crypt = A.getSite(server, 'crypt');
    var village = A.getSite(server, 'village');
    var dock = A.getSite(server, 'dock');
    var hut = A.getSite(server, 'ines_hut');

    if (singletonId === 'vessel_elin' && crypt) {
      return { x: crypt.x + 2.5, y: crypt.y, z: crypt.z - 4.5, dim: crypt.dim };
    }
    if (singletonId.indexOf('clone_') === 0 && crypt) {
      // Exact 7 recessed iron-barred sleeper alcoves along West wall (dz = -6, -4, -2, 0, 2, 4, 6) — NEVER stacked!
      var slot = parseInt(singletonId.replace('clone_', ''), 10) || 1;
      var alcoveZs = [-6, -4, -2, 0, 2, 4, 6];
      var az = alcoveZs[Math.max(0, Math.min(6, slot - 1))];
      return {
        x: crypt.x - 7.5,
        y: crypt.y + 0.5,
        z: crypt.z + az + 0.5,
        dim: crypt.dim
      };
    }
    if (singletonId === 'npc_hollis' && village) {
      return { x: village.x + 0.5, y: village.y, z: village.z - 9.5, dim: village.dim };
    }
    if (singletonId === 'vessel_lucia' && village) {
      return { x: village.x - 2.5, y: village.y, z: village.z - 4.5, dim: village.dim };
    }
    if (singletonId === 'vessel_rosa' && village) {
      return { x: village.x + 9.5, y: village.y, z: village.z + 5.5, dim: village.dim };
    }
    if (singletonId === 'vessel_wren' && village) {
      return { x: village.x - 9.5, y: village.y, z: village.z + 9.5, dim: village.dim };
    }
    if (singletonId === 'vessel_yara' && village) {
      return { x: village.x + 21.5, y: village.y, z: village.z + 13.5, dim: village.dim };
    }
    if (singletonId === 'vessel_oda' && dock) {
      return { x: dock.x - 0.5, y: dock.y + 1, z: dock.z + 0.5, dim: dock.dim };
    }
    if (singletonId === 'vessel_ines' && hut) {
      return { x: hut.x + 0.5, y: hut.y, z: hut.z + 0.5, dim: hut.dim };
    }
    return null;
  }

  var $UUID = Java.loadClass('java.util.UUID');

  function inferSingletonIdFromName(entity) {
    if (!entity || !entity.customName) return '';
    var etype = String(entity.type);
    if (etype.indexOf('easy_npc:') !== 0 && etype !== 'minecraft:vindicator') return '';
    var raw = String(entity.customName.string).replace(/§./g, '').trim().toLowerCase();
    if (raw === 'cha sở hollis' || raw === 'hollis') return 'npc_hollis';
    if (raw === 'thuyền trưởng oda') return 'oda_duel';
    for (var i = 0; i < CFG.VESSEL_IDS.length; i++) {
      if (raw === CFG.VESSEL_IDS[i]) return 'vessel_' + CFG.VESSEL_IDS[i];
    }
    if (raw.indexOf('mảnh ngủ #') === 0) {
      var num = parseInt(raw.replace('mảnh ngủ #', ''), 10);
      if (num >= 1 && num <= 7) return 'clone_' + num;
    }
    return '';
  }

  function findExistingSingleton(level, cx, cy, cz, singletonId, radius) {
    var r = radius || 72;
    var box = AABB.of(cx - r, cy - 32, cz - r, cx + r, cy + 32, cz + r);
    var ents = level.getEntitiesWithin(box);
    var found = [];
    for (var i = 0; i < ents.length; i++) {
      var e = ents[i];
      if (!e || !e.isAlive() || e.isPlayer()) continue;
      var matched = false;
      if (e.persistentData && e.persistentData.contains('abyssal_singleton_id') &&
          String(e.persistentData.getString('abyssal_singleton_id')) === singletonId) {
        matched = true;
      } else if (inferSingletonIdFromName(e) === singletonId) {
        matched = true;
        // Re-tag ForgeData if missing
        try { e.persistentData.putString('abyssal_singleton_id', singletonId); } catch (err) {}
      }
      if (matched) found.push(e);
    }
    if (found.length > 1) {
      for (var d = 1; d < found.length; d++) {
        try { found[d].discard(); } catch (err) {}
      }
    }
    return found.length > 0 ? found[0] : null;
  }

  function isPersistedSingletonAlive(server, level, singletonId) {
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_npc_uuids')) return false;
    var map = pdata.getCompound('abyssal_npc_uuids');
    if (!map.contains(singletonId)) return false;
    var savedUuid = String(map.getString(singletonId));
    if (!savedUuid) return false;
    try {
      var existing = level.getEntity($UUID.fromString(savedUuid));
      if (existing && existing.isAlive()) {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function discardSingletonAround(server, singletonId, siteKey) {
    var site = A.getSite(server, siteKey);
    if (!site) return;
    var level = server.getLevel(site.dim);
    if (!level) return;
    var box = AABB.of(site.x - 64, site.y - 24, site.z - 64, site.x + 64, site.y + 24, site.z + 64);
    var ents = level.getEntitiesWithin(box);
    for (var i = 0; i < ents.length; i++) {
      var e = ents[i];
      if (e && e.persistentData && e.persistentData.contains('abyssal_singleton_id') &&
          String(e.persistentData.getString('abyssal_singleton_id')) === singletonId) {
        try { e.discard(); } catch (err) {}
      }
    }
  }

  function spawnEasyNpcSingleton(server, level, post, opts) {
    // Hard guard 1: persisted UUID alive anywhere in loaded dimension (even >72 blocks away!)
    if (isPersistedSingletonAlive(server, level, opts.singletonId)) {
      return null;
    }
    // Hard guard 2: spatial scan + exact name fallback
    if (findExistingSingleton(level, post.x, post.y, post.z, opts.singletonId, 72)) {
      return null;
    }

    var ent = null;
    var hasEasyNpc = Platform.isLoaded('easy_npc');
    if (hasEasyNpc) {
      try {
        ent = level.createEntity(opts.slim ? 'easy_npc:humanoid_slim' : 'easy_npc:humanoid');
      } catch (e) {}
    }
    if (!ent) {
      ent = level.createEntity('minecraft:villager');
    }
    if (!ent) return null;

    ent.setPosition(post.x, post.y, post.z);

    // Apply Easy NPC NBT BEFORE setting ForgeData & spawning (so Entity.load() NEVER wipes ForgeData!)
    if (hasEasyNpc) {
      var nbtPatch = {
        PersistenceRequired: 1,
        CanPickUpLoot: 0,
        CustomNameVisible: 1,
        EasyNPCVersion: 3
      };
      if (opts.slim) nbtPatch.VariantType = 'ALEX';
      if (opts.skinTexture) {
        nbtPatch.SkinData = {
          Type: 'RESOURCE_LOCATION',
          Texture: opts.skinTexture,
          Name: opts.skinTexture
        };
      } else if (opts.playerSkinName) {
        nbtPatch.SkinData = {
          Type: 'PLAYER_SKIN',
          Name: opts.playerSkinName
        };
      }
      if (opts.sleeping) {
        nbtPatch.NoAI = 1;
        nbtPatch.Invulnerable = 1;
      }
      try { ent.mergeNbt(nbtPatch); } catch (e) {}
    } else {
      try { ent.mergeNbt({ PersistenceRequired: 1, NoAI: opts.sleeping ? 1 : 0 }); } catch (e) {}
    }

    ent.customName = Text.of(opts.displayName);
    ent.customNameVisible = true;

    if (opts.maxHp && opts.maxHp > 20) {
      try {
        ent.setAttributeBaseValue('minecraft:generic.max_health', opts.maxHp);
        ent.health = opts.maxHp;
      } catch (e) {}
    }

    ent.spawn();

    // Stamp ForgeData AFTER mergeNbt() AND AFTER spawn() so Easy NPC load() can NEVER erase it!
    ent.persistentData.putString('abyssal_singleton_id', opts.singletonId);
    if (opts.vesselId) ent.persistentData.putString('abyssal_vessel_id', opts.vesselId);
    if (opts.npcId) ent.persistentData.putString('abyssal_npc_id', opts.npcId);
    if (opts.cloneSlot) ent.persistentData.putInt('abyssal_sleeper_slot', opts.cloneSlot);

    // Persist UUID for world-wide singleton lookup
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_npc_uuids')) pdata.put('abyssal_npc_uuids', {});
    var map = pdata.getCompound('abyssal_npc_uuids');
    map.putString(opts.singletonId, String(ent.uuid));
    pdata.put('abyssal_npc_uuids', map);

    return ent;
  }

  // Called when a player is near Crypt / Village / Dock / Ines Hut to ensure EXACT 1 singleton of each NPC
  function ensureNearbyCanonicalNpcs(server) {
    var ow = server.overworld();
    var players = server.players;
    if (players.length === 0) return;

    var act = A.getAct(server);
    var isNight = ow.isNight();
    var claimedShards = A.getInt(server.persistentData, 'abyssal_shard_count', 1);
    var firstPlayerName = A.getString(server.persistentData, 'abyssal_first_player_name', String(players[0].username));

    function anyPlayerNear(post, dist) {
      if (!post) return false;
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        if (String(p.level.dimension) !== post.dim) continue;
        if (Math.abs(p.x - post.x) <= dist && Math.abs(p.z - post.z) <= dist) return true;
      }
      return false;
    }

    // 1. Crypt: Elin + 7 Sleeping Clones (for unclaimed multiplayer slots 1..7)
    var elinPost = getSingletonPost(server, 'vessel_elin');
    if (anyPlayerNear(elinPost, 56)) {
      var elinState = A.getVesselState(server, 'elin');
      if (elinState.alive === 1 && elinState.true_dead === 0) {
        spawnEasyNpcSingleton(server, ow, elinPost, {
          singletonId: 'vessel_elin',
          vesselId: 'elin',
          displayName: '§bElin',
          slim: true,
          skinTexture: 'abyssal:textures/entity/vessels/elin.png',
          maxHp: 20
        });
      }
      for (var slot = 1; slot <= 7; slot++) {
        if (slot < claimedShards) continue; // Slot already claimed by a co-op player
        var cPost = getSingletonPost(server, 'clone_' + slot);
        if (cPost) {
          spawnEasyNpcSingleton(server, ow, cPost, {
            singletonId: 'clone_' + slot,
            cloneSlot: slot,
            displayName: '§8Mảnh Ngủ #' + slot,
            slim: false,
            playerSkinName: firstPlayerName,
            sleeping: true
          });
        }
      }
    }

    // 2. Village: Hollis, Lucia, Rosa, Wren, and Yara (night-only!)
    var hollisPost = getSingletonPost(server, 'npc_hollis');
    if (anyPlayerNear(hollisPost, 64)) {
      spawnEasyNpcSingleton(server, ow, hollisPost, {
        singletonId: 'npc_hollis',
        npcId: 'hollis',
        displayName: '§6Cha Sở Hollis',
        slim: false
      });

      var villageVessels = ['lucia', 'rosa', 'wren'];
      for (var v = 0; v < villageVessels.length; v++) {
        var vid = villageVessels[v];
        var vst = A.getVesselState(server, vid);
        if (vst.alive === 1 && vst.true_dead === 0) {
          var vPost = getSingletonPost(server, 'vessel_' + vid);
          if (vPost) {
            spawnEasyNpcSingleton(server, ow, vPost, {
              singletonId: 'vessel_' + vid,
              vesselId: vid,
              displayName: '§e' + CFG.VESSELS[vid].nameVi,
              slim: true,
              skinTexture: 'abyssal:textures/entity/vessels/' + vid + '.png',
              maxHp: CFG.VESSELS[vid].maxHp
            });
          }
        }
      }

      // Yara appears at Village edge ONLY at night (§6.1)
      var yaraState = A.getVesselState(server, 'yara');
      var yaraPost = getSingletonPost(server, 'vessel_yara');
      if (isNight && yaraState.alive === 1 && yaraState.true_dead === 0 && yaraPost) {
        spawnEasyNpcSingleton(server, ow, yaraPost, {
          singletonId: 'vessel_yara',
          vesselId: 'yara',
          displayName: '§dYara',
          slim: true,
          skinTexture: 'abyssal:textures/entity/vessels/yara.png',
          maxHp: 20
        });
      }
    }

    // 3. Act II+ Sites: Oda (Dock) & Ines (Snowy Cabin)
    if (act >= 2) {
      var odaState = A.getVesselState(server, 'oda');
      var odaPost = getSingletonPost(server, 'vessel_oda');
      if (odaState.alive === 1 && odaState.true_dead === 0 && anyPlayerNear(odaPost, 64)) {
        // Don't spawn calm Oda while Oda duel fighter is already active
        if (!findExistingSingleton(ow, odaPost.x, odaPost.y, odaPost.z, 'oda_duel', 64)) {
          spawnEasyNpcSingleton(server, ow, odaPost, {
            singletonId: 'vessel_oda',
            vesselId: 'oda',
            displayName: '§bOda',
            slim: true,
            skinTexture: 'abyssal:textures/entity/vessels/oda.png',
            maxHp: 300
          });
        }
      }

      var inesState = A.getVesselState(server, 'ines');
      var inesPost = getSingletonPost(server, 'vessel_ines');
      if (inesState.alive === 1 && inesState.true_dead === 0 && anyPlayerNear(inesPost, 64)) {
        spawnEasyNpcSingleton(server, ow, inesPost, {
          singletonId: 'vessel_ines',
          vesselId: 'ines',
          displayName: '§9Ines',
          slim: true,
          skinTexture: 'abyssal:textures/entity/vessels/ines.png',
          maxHp: 40
        });
      }
    }
  }

  function removeSleeperClone(server, slot) {
    discardSingletonAround(server, 'clone_' + slot, 'crypt');
  }

  function onDawnCleanup(server) {
    // Yara disappears at dawn (§6.1)
    discardSingletonAround(server, 'vessel_yara', 'village');

    // Clean up any lingering Lucia nightly hunter at dawn
    var players = server.players;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      var box = AABB.of(p.x - 64, p.y - 24, p.z - 64, p.x + 64, p.y + 24, p.z + 64);
      var ents = p.level.getEntitiesWithin(box);
      for (var j = 0; j < ents.length; j++) {
        var e = ents[j];
        if (e && e.persistentData && e.persistentData.contains('abyssal_singleton_id') &&
            String(e.persistentData.getString('abyssal_singleton_id')) === 'lucia_hunter') {
          try { e.discard(); } catch (err) {}
        }
      }
    }
  }

  // --- Helpers ---
  function getVesselIdFromEntity(entity) {
    if (!entity) return null;
    try {
      if (entity.persistentData && entity.persistentData.contains('abyssal_vessel_id')) {
        var vid = String(entity.persistentData.getString('abyssal_vessel_id')).toLowerCase();
        if (CFG.VESSELS[vid]) return vid;
      }
    } catch (e) {}
    return null;
  }

  function isHollisEntity(entity) {
    if (!entity) return false;
    try {
      if (entity.persistentData && entity.persistentData.contains('abyssal_npc_id') &&
          String(entity.persistentData.getString('abyssal_npc_id')) === 'hollis') return true;
    } catch (e) {}
    return false;
  }

  function getVesselLine(vesselId, key, fallback) {
    var vd = CFG.vesselDialogue && CFG.vesselDialogue[vesselId];
    if (!vd) return fallback || '...';
    var val = vd[key];
    if (Array.isArray(val) && val.length > 0) {
      return val[Math.floor(Math.random() * val.length)];
    }
    return val || fallback || '...';
  }

  function tellVessel(player, vesselId, line) {
    var v = CFG.VESSELS[vesselId];
    var label = v ? v.nameVi : vesselId;
    var formatted = A.formatPlaceholders(line, { name_cut: A.nameCut(player) });
    player.tell(Text.of('§e[' + label + '] §f"' + formatted + '"'));
  }

  // --- Environmental Consequences of Each Vessel's True Death (§5) ---
  function applyVesselTrueDeathWorldEffects(server, vesselId) {
    var level = server.overworld();
    var players = server.players;

    if (vesselId === 'lucia') {
      for (var i = 0; i < players.length; i++) {
        players[i].tell(Text.of('§7[Aureth] §oMặt trời giả mờ xám lại. Giữa ban ngày, những đốm sao lạnh lẽo bắt đầu hiện ra.'));
      }
    } else if (vesselId === 'oda') {
      try {
        server.runCommandSilent('gamerule doWeatherCycle false');
        server.runCommandSilent('weather clear 999999');
      } catch (e) {}
      for (var j = 0; j < players.length; j++) {
        players[j].tell(Text.of('§b[Thalor] §oCơn bão ngoài khơi tan biến hoàn toàn. Mặt biển phẳng lặng như gương chết.'));
      }
    } else if (vesselId === 'wren') {
      for (var k = 0; k < players.length; k++) {
        players[k].tell(Text.of('§6[Veyra] §oTiếng bánh răng nghiến dưới lòng đất bỗng im bặt.'));
      }
    } else if (vesselId === 'ines') {
      var hut = A.getSite(server, 'ines_hut');
      if (hut) {
        try {
          server.runCommandSilent(
            'fillbiome ' + (hut.x - 24) + ' ' + (hut.y - 8) + ' ' + (hut.z - 24) + ' ' +
            (hut.x + 24) + ' ' + (hut.y + 24) + ' ' + (hut.z + 24) + ' minecraft:plains'
          );
        } catch (e) {}
      }
      for (var m = 0; m < players.length; m++) {
        players[m].tell(Text.of('§9[Nyxar] §oTuyết quanh căn nhà gỗ ngừng rơi hẳn.'));
      }
    } else if (vesselId === 'yara') {
      for (var n = 0; n < players.length; n++) {
        players[n].tell(Text.of('§d[Kaelen] §oMọi tiếng thì thầm trong đầu tắt ngấm. Đêm nay không còn giấc mơ nào nữa.'));
      }
    } else if (vesselId === 'rosa') {
      for (var r = 0; r < players.length; r++) {
        players[r].tell(Text.of('§4[Sereth] §oKhắp ngôi làng, từng chiếc nhẫn cưới đồng loạt nứt đôi.'));
      }
    } else if (vesselId === 'elin') {
      A.playSoundForAll(server, 'abyssal:memory_flood', 1.0, 1.0);
      var crypt = A.getSite(server, 'crypt');
      if (crypt) {
        try { level.getBlock(crypt.x + 7, crypt.y + 1, crypt.z - 2).set('minecraft:air'); } catch (e) {}
      }
      for (var e = 0; e < players.length; e++) {
        players[e].tell(Text.of('§3[Malyth] §fRương lọ ký ức vỡ tan! Bảy kiếp ùa về cùng một lúc — cả bảy khuôn mặt chỉ là một người: §b§lAel§f. Khóa trong cổ họng ngươi vừa vỡ.'));
      }
    }
  }

  // --- Execute True Death of a Vessel (§6.2) ---
  function executeVesselTrueDeath(server, vesselId, killer, entityOptional) {
    var vs = A.getVesselState(server, vesselId);
    if (vs.true_dead === 1) return false;

    if (vesselId === 'elin') {
      var ow = server.overworld();
      var phase = ow.moonPhase;
      var tod = Number(ow.dayTime) % 24000;
      var isNewMoonNight = (phase === 4) && (tod >= 13000 && tod <= 23000);
      if (!isNewMoonNight || A.countNonElinTrueDead(server) < 6) {
        A.updateVesselState(server, 'elin', { alive: 0, respawn_at_dawn: 1 });
        if (entityOptional) {
          try { entityOptional.discard(); } catch (e) {}
        }
        if (killer) {
          tellVessel(killer, 'elin', getVesselLine('elin', 'dawn_return_remembers', 'Ngươi giết ta không đúng đêm. Ta vẫn nhớ.'));
          A.addBond(killer, 'elin', -10);
        }
        return false;
      }
    }

    A.updateVesselState(server, vesselId, {
      alive: 0,
      true_dead: 1,
      respawn_at_dawn: 0,
      killer: killer ? String(killer.uuid) : ''
    });

    if (killer) {
      tellVessel(killer, vesselId, getVesselLine(vesselId, 'death_last', '...'));
      A.addDemonScore(killer, 5);
    }

    A.playSoundForAll(server, 'abyssal:string_snap', 1.0, 0.95);
    var vDef = CFG.VESSELS[vesselId];
    if (vDef && CFG.GODS[vDef.godId] && CFG.GODS[vDef.godId].hasSeal) {
      server.scheduleInTicks(18, function () {
        A.playSoundForAll(server, 'abyssal:seal_crack', 1.0, 0.9);
      });
      if (global.AbyssalWorld) {
        global.AbyssalWorld.updateCryptSealBlock(server, vDef.godId, true);
      }
    }

    A.addHeat(server, 5);
    applyVesselTrueDeathWorldEffects(server, vesselId);

    if (A.countNonElinTrueDead(server) >= 6) {
      if (global.AbyssalWorld) {
        global.AbyssalWorld.setCryptDoorSealed(server, false);
        if (A.getAct(server) < 4) {
          global.AbyssalWorld.setAct(server, 4);
        }
      }
      var players = server.players;
      for (var i = 0; i < players.length; i++) {
        players[i].tell(Text.of('§3§l[Hầm Mộ] §fSáu ấn niêm phong đã vỡ tan! Cửa Hầm Mộ sụp xuống — Elin đang chờ ở bên trong vào Đêm Trăng Non.'));
      }
    }

    if (A.countAllTrueDead(server) >= 7) {
      A.setByte(server.persistentData, 'abyssal_all_strings_cut', 1);
      var plist = server.players;
      for (var j = 0; j < plist.length; j++) {
        plist[j].tell(Text.of('§b§l[Bảy Sợi Chỉ Đã Đứt] §fTất cả bảy pha trăng đều đã tối. Hãy xuống Lõi Cỗ Máy cùng Ký Ức Bầu Trời và đủ 9 Tinh Linh trước khi chuông điểm!'));
      }
    }

    if (entityOptional) {
      try { entityOptional.discard(); } catch (e) {}
    }
    return true;
  }

  // --- Oda 300 HP Hostile Ship-Deck Duel (§6.2) ---
  function startOdaBossDuel(server, calmEntity, attacker) {
    var dock = A.getSite(server, 'dock');
    var level = calmEntity.level;
    var ox = calmEntity.x, oy = calmEntity.y, oz = calmEntity.z;
    try { calmEntity.discard(); } catch (e) {}

    var duelist = level.createEntity('minecraft:vindicator');
    if (!duelist) return;
    duelist.setPosition(ox, oy, oz);
    try {
      duelist.mergeNbt({ PersistenceRequired: 1, DeathLootTable: 'minecraft:empty' });
      duelist.setAttributeBaseValue('minecraft:generic.max_health', 300.0);
      duelist.health = 300.0;
      duelist.setAttributeBaseValue('minecraft:generic.attack_damage', 7.5);
      duelist.setAttributeBaseValue('minecraft:generic.armor', 6.0);
    } catch (e) {}
    duelist.customName = Text.of('§b§lThuyền Trưởng Oda');
    duelist.customNameVisible = true;
    duelist.spawn();
    duelist.persistentData.putString('abyssal_singleton_id', 'oda_duel');
    duelist.persistentData.putString('abyssal_vessel_id', 'oda');
    duelist.persistentData.putByte('abyssal_oda_duel', 1);
    if (attacker) {
      try { duelist.setTarget(attacker); } catch (e) {}
      tellVessel(attacker, 'oda', getVesselLine('oda', 'duel_start', 'Tốt! Đừng nương tay. Tôi không nương đâu.'));
      A.playSoundForPlayer(attacker, 'abyssal:boss_awaken_tide', 0.95, 1.0, 0);
    }
  }

  function onPlayerDiedCheckOdaDuel(server, deadPlayer) {
    var dock = A.getSite(server, 'dock');
    if (!dock) return;
    var ow = server.overworld();
    var duelist = findExistingSingleton(ow, dock.x, dock.y, dock.z, 'oda_duel', 64);
    if (duelist) {
      try { duelist.discard(); } catch (e) {}
      tellVessel(deadPlayer, 'oda', getVesselLine('oda', 'duel_reset', 'Cậu ngã rồi. Đứng dậy, lau mặt, quay lại. Tôi chờ trên boong.'));
    }
  }

  // --- Non-Vanilla Death Interception for All 7 Vessels (§6.1 & §6.2) ---
  EntityEvents.hurt(function (event) {
    var entity = event.entity;
    if (!entity || entity.isPlayer()) return;
    var vid = getVesselIdFromEntity(entity);
    if (!vid) return;

    var server = entity.server;
    if (!server) return;
    var attacker = event.source && event.source.player;
    var ledgerRead = A.isLedgerRead(server);

    // Wren: cannot be killed by weapons after ledger read; must pull Heart Lever (§6.2)
    if (vid === 'wren' && ledgerRead && attacker) {
      event.cancel();
      tellVessel(attacker, 'wren', getVesselLine('wren', 'lever', 'Kéo đi. Tôi muốn nghe nó dừng một lần.'));
      var lx = Math.floor(entity.x) + 1;
      var ly = Math.floor(entity.y);
      var lz = Math.floor(entity.z);
      try {
        if (String(entity.level.getBlock(lx, ly, lz).id) === 'minecraft:air') {
          entity.level.getBlock(lx, ly, lz).set('abyssal:heart_lever');
        }
      } catch (e) {}
      return;
    }

    // Ines: hitting with weapons makes her step back and say "Không phải thế." (§6.2)
    if (vid === 'ines' && ledgerRead && attacker) {
      event.cancel();
      tellVessel(attacker, 'ines', getVesselLine('ines', 'weapon_refuse', 'Không phải thế.'));
      var dx = entity.x - attacker.x;
      var dz = entity.z - attacker.z;
      var dist = Math.max(0.5, Math.sqrt(dx * dx + dz * dz));
      entity.setMotion((dx / dist) * 0.45, 0.15, (dz / dist) * 0.45);
      return;
    }

    // Oda: hitting calm Oda after ledger read launches 300 HP duel (§6.2)
    if (vid === 'oda' && ledgerRead && attacker &&
        !(entity.persistentData && entity.persistentData.contains('abyssal_oda_duel'))) {
      event.cancel();
      startOdaBossDuel(server, entity, attacker);
      return;
    }

    // Lucia village-gate count: attacking Lucia or villager -> `draw` (§11.1)
    if (attacker && global.AbyssalKneelSessions[String(attacker.uuid)]) {
      var ks = global.AbyssalKneelSessions[String(attacker.uuid)];
      if (!ks.done) {
        ks.done = true;
        delete global.AbyssalKneelSessions[String(attacker.uuid)];
        attacker.persistentData.putString('abyssal_kneel', 'draw');
        A.addDemonScore(attacker, 6);
        tellVessel(attacker, 'lucia', getVesselLine('lucia', 'draw', 'Vậy là ngươi chọn bóng tối ngay từ ngày đầu.'));
      }
    }

    // Intercept lethal damage (7 Vessels NEVER die vanilla)
    if (entity.health - event.damage <= 0.5) {
      event.cancel();
      if (attacker && ledgerRead) {
        executeVesselTrueDeath(server, vid, attacker, entity);
      } else {
        A.updateVesselState(server, vid, { alive: 0, respawn_at_dawn: 1 });
        if (attacker) {
          A.addBond(attacker, vid, -10);
          tellVessel(attacker, vid, getVesselLine(vid, 'harm', '...'));
        }
        try { entity.discard(); } catch (e) {}
      }
      return;
    }

    if (attacker && !ledgerRead) {
      A.addBond(attacker, vid, -10);
      tellVessel(attacker, vid, getVesselLine(vid, 'harm', '...'));
    }
  });

  // --- Lucia Nightly Hunter Check (§6.2 & §9, Demon Tier >= 5, STRICT SINGLETON!) ---
  function onNightfall(server) {
    if (A.isCoreBroken(server)) return;
    if (A.getVesselState(server, 'lucia').true_dead === 1) return;

    var players = server.players;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (p.isCreative() || p.isSpectator()) continue;
      if (A.getDemonTier(p) >= 5 && Math.random() < 0.25) {
        // Strict singleton check: never stack >1 Lucia Hunter
        if (findExistingSingleton(p.level, p.x, p.y, p.z, 'lucia_hunter', 96)) continue;

        tellVessel(p, 'lucia', getVesselLine('lucia', 'hunt_start', 'Ta không thấy ngươi. Nhưng bóng tối trong ngươi ồn ào lắm. Ra đây.'));
        A.playSoundForPlayer(p, 'abyssal:dread_sting', 0.95, 0.85, 0);
        try {
          var hunter = p.level.createEntity('minecraft:vindicator');
          if (hunter) {
            var angle = Math.random() * Math.PI * 2;
            hunter.setPosition(p.x + Math.cos(angle) * 16, p.y + 1, p.z + Math.sin(angle) * 16);
            hunter.mergeNbt({ DeathLootTable: 'minecraft:empty' });
            hunter.customName = Text.of('§eLucia');
            hunter.customNameVisible = true;
            hunter.setAttributeBaseValue('minecraft:generic.max_health', 250.0);
            hunter.health = 250.0;
            hunter.spawn();
            hunter.persistentData.putString('abyssal_singleton_id', 'lucia_hunter');
            hunter.persistentData.putString('abyssal_vessel_id', 'lucia');
            hunter.persistentData.putInt('abyssal_lucia_hunter', 1);
          }
        } catch (e) {}
        break; // Max 1 hunter per night across server
      }
    }
  }

  // --- Hollow Heart Plague (§11.2, Act II, STRICT ONE-TIME SPAWN GUARD!) ---
  function spawnHollowHeartInfected(server) {
    if (A.getString(server.persistentData, 'abyssal_choice_hollow_heart', '') !== '') return;
    if (A.getByte(server.persistentData, 'abyssal_hollow_infected_spawned', 0) === 1) return;
    var village = A.getSite(server, 'village');
    if (!village) return;
    A.setByte(server.persistentData, 'abyssal_hollow_infected_spawned', 1);

    var level = server.overworld();
    try {
      for (var i = 0; i < 5; i++) {
        var v = level.createEntity('minecraft:villager');
        if (v) {
          v.setPosition(village.x + (i - 2) * 3.5, village.y + 1, village.z + 6.5);
          v.customName = Text.of('§3Dân Làng Nhiễm Rỗng Tim');
          v.customNameVisible = true;
          v.persistentData.putByte('abyssal_hollow_infected', 1);
          v.potionEffects.add('minecraft:weakness', 999999, 0, false, true);
          v.spawn();
        }
      }
    } catch (e) {}
  }

  function recordHollowHeartAction(server, player, mode) {
    var existing = A.getString(server.persistentData, 'abyssal_choice_hollow_heart', '');
    if (existing !== '') return;

    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_hollow_progress')) {
      pdata.put('abyssal_hollow_progress', { purge: 0, cure: 0, harvest: 0 });
    }
    var prog = pdata.getCompound('abyssal_hollow_progress');
    var count = (prog.contains(mode) ? prog.getInt(mode) : 0) + 1;
    prog.putInt(mode, count);
    pdata.put('abyssal_hollow_progress', prog);

    if (mode === 'purge' && !player.persistentData.contains('abyssal_hh_purge_scored')) {
      player.persistentData.putByte('abyssal_hh_purge_scored', 1);
      A.addDemonScore(player, -5);
    } else if (mode === 'harvest' && !player.persistentData.contains('abyssal_hh_harvest_scored')) {
      player.persistentData.putByte('abyssal_hh_harvest_scored', 1);
      A.addDemonScore(player, 10);
    }

    player.tell(Text.of('§3[Dịch Rỗng Tim] §7Tiến độ hướng "' + mode + '": §e' + count + '/3'));

    if (count >= 3) {
      pdata.putString('abyssal_choice_hollow_heart', mode);
      A.playSoundForAll(server, 'abyssal:covenant_seal', 0.95, 0.9);

      var players = server.players;
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        if (mode === 'cure') {
          A.addBond(p, 'rosa', 15);
          A.addBond(p, 'wren', 15);
          tellVessel(p, 'rosa', getVesselLine('rosa', 'hollow_cure', 'Anh cứu được họ rồi. Em biết mà.'));
        } else if (mode === 'purge') {
          A.addBond(p, 'rosa', -20);
          A.addBond(p, 'wren', -20);
          A.addBond(p, 'lucia', 10);
          tellVessel(p, 'rosa', getVesselLine('rosa', 'hollow_purge', 'Họ là hàng xóm của em.'));
        } else if (mode === 'harvest') {
          for (var v = 0; v < CFG.VESSEL_IDS.length; v++) {
            if (CFG.VESSEL_IDS[v] !== 'ines') A.addBond(p, CFG.VESSEL_IDS[v], -10);
          }
          tellVessel(p, 'ines', getVesselLine('ines', 'hollow_harvest', 'Ngươi cũng làm giống ta. Chỉ là không nhẹ tay.'));
        }
      }
    }
  }

  EntityEvents.death(function (event) {
    var ent = event.entity;
    if (!ent || !ent.persistentData || !ent.persistentData.contains('abyssal_hollow_infected')) return;
    var killer = event.source && event.source.player;
    if (killer && ent.server) {
      recordHollowHeartAction(ent.server, killer, 'purge');
    }
  });

  // --- Lucia Village Gate Count (1..10, §11.1) ---
  function startLuciaCount(server, player) {
    var uuid = String(player.uuid);
    if (global.AbyssalKneelSessions[uuid]) return;
    if (A.getString(player.persistentData, 'abyssal_kneel', '') !== '') return;

    A.playSoundForPlayer(player, 'abyssal:bell_self_toll', 1.0, 0.9, 0);
    tellVessel(player, 'lucia', getVesselLine('lucia', 'count_intro', 'Kẻ từ mộ lên. Quỳ xuống trước ánh sáng. Ta đếm tới mười.'));

    global.AbyssalKneelSessions[uuid] = {
      player: player,
      step: 0,
      shiftTicks: 0,
      originX: player.x,
      originY: player.y,
      originZ: player.z,
      done: false
    };
  }

  // --- Entity Interactions: 7 Vessels, Hollis, Hollow Heart Infected Villagers ---
  ItemEvents.entityInteracted(function (event) {
    var player = event.player;
    var target = event.target;
    if (!player || !target || player.level.isClientSide()) return;
    if (String(event.hand) !== 'MAIN_HAND') return;
    var server = player.server;
    if (!server) return;

    var item = event.item;
    var itemId = (item && !item.empty) ? String(item.id) : '';

    // 1. Hollow Heart infected villager interactions (§11.2)
    if (target.persistentData && target.persistentData.contains('abyssal_hollow_infected')) {
      if (itemId === 'abyssal:sculk_antidote') {
        item.count -= 1;
        target.removeEffect('minecraft:weakness');
        target.persistentData.remove('abyssal_hollow_infected');
        target.customName = Text.of('§aDân Làng Đã Khỏi Bệnh');
        A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.85, 1.1, 0);
        recordHollowHeartAction(server, player, 'cure');
        event.cancel();
        return;
      }
      if (itemId === 'abyssal:core_extractor') {
        A.playSoundForPlayer(player, 'abyssal:dread_sting', 0.9, 0.8, 0);
        target.persistentData.remove('abyssal_hollow_infected');
        target.kill();
        recordHollowHeartAction(server, player, 'harvest');
        event.cancel();
        return;
      }
    }

    // 2. Cha Sở Hollis (§12.5, using real v2 npc_dialogue.json daily + crusade + confession)
    if (isHollisEntity(target)) {
      var nd = (CFG.npcDialogue && CFG.npcDialogue.hollis) || {};
      var actNum = A.getAct(server);
      if (A.getVesselState(server, 'rosa').true_dead === 1 && nd.after_true_dead_rosa) {
        player.tell(Text.of('§6[Cha Sở Hollis] §f"' + nd.after_true_dead_rosa + '"'));
      } else if (A.getDemonTier(player) >= 7) {
        player.tell(Text.of('§c[Cha Sở Hollis] §f"' + (nd.exile || 'Đủ rồi. Làng này không chứa thứ đang sống trong ngực con.') + '"'));
      } else if (player.stages.has('abyssal_lexicon_unlocked')) {
        if (!player.persistentData.contains('abyssal_hollis_confessed')) {
          player.persistentData.putByte('abyssal_hollis_confessed', 1);
          player.tell(Text.of('§6[Cha Sở Hollis] §f"' + (nd.confession || 'Con đọc được chữ gốc rồi...') + '"'));
          A.giveFragmentToPlayer(player, 'frag_050');
        } else {
          player.tell(Text.of('§6[Cha Sở Hollis] §f"' + (nd.after_confession || 'Ta vẫn rung chuông mỗi sáng.') + '"'));
        }
      } else if (actNum >= 2) {
        var dailyArr = (nd.daily && nd.daily[String(actNum)]) || [];
        var pick = dailyArr.length > 0 ? dailyArr[Math.floor(Math.random() * dailyArr.length)] : (nd.after_crusades || 'Đi đi.');
        player.tell(Text.of('§6[Cha Sở Hollis] §f"' + pick + '"'));
      } else {
        var slainCount = A.getInt(server.persistentData, 'abyssal_bosses_slain', 0);
        var line = slainCount === 0 ? (nd.intro || nd.crusade_1)
          : (slainCount === 1 ? nd.crusade_2 : nd.crusade_3);
        player.tell(Text.of('§6[Cha Sở Hollis] §f"' + (line || 'Việc của con là thánh chiến.') + '"'));
        if (!player.inventory.contains(Item.of('abyssal:covenant_codex'))) {
          player.give(Item.of('abyssal:covenant_codex', 1));
        }
      }
      event.cancel();
      return;
    }

    // 3. Seven Vessels (§6 & §11)
    var vid = getVesselIdFromEntity(target);
    if (vid) {
      var vDef = CFG.VESSELS[vid];
      A.updateVesselState(server, vid, { met: 1 });
      var ledgerRead = A.isLedgerRead(server);
      var worldDay = Math.floor(server.overworld().dayTime / 24000);

      // Ines Frost Needle execution (§6.2)
      if (vid === 'ines' && itemId === 'abyssal:ines_frost_needle' && ledgerRead) {
        item.count -= 1;
        executeVesselTrueDeath(server, 'ines', player, target);
        event.cancel();
        return;
      }

      // Yara Riddle #2: show Hollow-Circle Brass Tag (§11.4)
      if (vid === 'yara' && itemId === 'abyssal:vessel_zero_tag' && ledgerRead) {
        var rStep = A.getInt(player.persistentData, 'abyssal_yara_riddle', 0);
        if (rStep <= 2) {
          player.persistentData.putInt('abyssal_yara_riddle', 2);
          tellVessel(player, 'yara', getVesselLine('yara', 'riddle_2_answer', 'Cái vòng rỗng. Trả ngươi này.'));
          tellVessel(player, 'yara', getVesselLine('yara', 'truth_2', '...'));
          tellVessel(player, 'yara', getVesselLine('yara', 'riddle_3', 'Cái gì phải tối hết thì mới được sáng?'));
          tellVessel(player, 'yara', getVesselLine('yara', 'riddle_3_answer', 'Trả lời bằng tay ngươi.'));
          event.cancel();
          return;
        }
      }

      // Favorite Gift Check (1/day per vessel, +5 bond, §6.3)
      var isFavGift = false;
      if (item && !item.empty) {
        if (vDef.giftItem && itemId === vDef.giftItem) isFavGift = true;
        if (vDef.giftTag && item.hasTag(vDef.giftTag)) isFavGift = true;
      }
      if (isFavGift) {
        var gKey = 'abyssal_gift_day_' + vid;
        var lastGiftDay = A.getLong(player.persistentData, gKey, -1);
        if (lastGiftDay < worldDay) {
          item.count -= 1;
          player.persistentData.putLong(gKey, worldDay);
          var newBond = A.addBond(player, vid, 5);
          tellVessel(player, vid, getVesselLine(vid, 'gift', 'Cảm ơn.'));
          player.displayClientMessage(Text.of('§dThân thiết với ' + vDef.nameVi + ': ' + newBond + '/100 (+5)'), true);
          A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.7, 1.15, 0);
          event.cancel();
          return;
        }
      }

      var act = A.getAct(server);
      if (vid === 'ines' && ledgerRead) {
        tellVessel(player, 'ines', getVesselLine('ines', 'needle_give', 'Đây là kim của ta. Nếu ngươi phải làm, hãy làm bằng nó.'));
        if (!player.inventory.contains(Item.of('abyssal:ines_frost_needle'))) {
          player.give(Item.of('abyssal:ines_frost_needle', 1));
        }
      } else if (vid === 'ines' && act >= 2) {
        tellVessel(player, 'ines', getVesselLine('ines', 'cup_offer', 'Uống đi, lần này ngươi sẽ không phải biết.'));
        if (!player.inventory.contains(Item.of('abyssal:ines_mercy_cup'))) {
          player.give(Item.of('abyssal:ines_mercy_cup', 1));
        }
      } else if (vid === 'wren' && ledgerRead) {
        tellVessel(player, 'wren', getVesselLine('wren', 'ledger', 'Tôi đoán ra từ lâu rồi.'));
        tellVessel(player, 'wren', getVesselLine('wren', 'lever', 'Kéo đi. Tôi muốn nghe nó dừng một lần.'));
        var hx = Math.floor(target.x) + 1;
        var hy = Math.floor(target.y);
        var hz = Math.floor(target.z);
        try {
          if (String(target.level.getBlock(hx, hy, hz).id) === 'minecraft:air') {
            target.level.getBlock(hx, hy, hz).set('abyssal:heart_lever');
          }
        } catch (e) {}
      } else if (vid === 'oda' && ledgerRead) {
        tellVessel(player, 'oda', getVesselLine('oda', 'duel_offer', 'Đừng giết tôi trên cát. Làm trên boong. Rút kiếm đi.'));
      } else if (vid === 'oda' && act >= 2 && act <= 3 && A.getBond(player, 'oda') >= 60 && !ledgerRead) {
        player.persistentData.putByte('abyssal_oda_invited', 1);
        tellVessel(player, 'oda', getVesselLine('oda', 'invite', 'Đi với tôi. Biển không có đền. Cứ ngủ ở khoang dưới.'));
      } else if (vid === 'yara' && ledgerRead) {
        var phase = server.overworld().moonPhase;
        var yr = A.getInt(player.persistentData, 'abyssal_yara_riddle', 0);
        if (yr === 0 && phase === 4) {
          player.persistentData.putInt('abyssal_yara_riddle', 1);
          tellVessel(player, 'yara', getVesselLine('yara', 'riddle_1_answer', 'Đúng đêm rồi đấy.'));
          tellVessel(player, 'yara', getVesselLine('yara', 'truth_1', '...'));
          tellVessel(player, 'yara', getVesselLine('yara', 'riddle_2', 'Thứ gì ngươi mang theo từ lúc mở mắt mà chưa bao giờ là của ngươi?'));
        } else if (yr === 0) {
          tellVessel(player, 'yara', getVesselLine('yara', 'riddle_1', 'Ta có tám khuôn mặt... Đêm nào ta không có mặt?'));
        } else if (yr === 1) {
          tellVessel(player, 'yara', getVesselLine('yara', 'riddle_2', 'Thứ gì ngươi mang theo từ lúc mở mắt mà chưa bao giờ là của ngươi?'));
        } else {
          tellVessel(player, 'yara', getVesselLine('yara', 'riddle_3', 'Cái gì phải tối hết thì mới được sáng?'));
          tellVessel(player, 'yara', getVesselLine('yara', 'riddle_3_answer', 'Trả lời bằng tay ngươi.'));
        }
      } else if (vid === 'rosa' && A.getDemonTier(player) >= 7) {
        tellVessel(player, 'rosa', getVesselLine('rosa', 'exiled', 'Họ đóng cửa với anh hết rồi. Nhà em thì không. Đèn em để sáng đấy.'));
      } else if (vid === 'elin' && A.countNonElinTrueDead(server) >= 6) {
        var finLines = (CFG.vesselDialogue && CFG.vesselDialogue.elin && CFG.vesselDialogue.elin.final) || [];
        for (var f = 0; f < finLines.length; f++) {
          tellVessel(player, 'elin', finLines[f]);
        }
      } else if (ledgerRead) {
        tellVessel(player, vid, getVesselLine(vid, 'ledger', getVesselLine(vid, 'daily', '...')));
      } else if (act >= 3 && CFG.vesselDialogue && CFG.vesselDialogue[vid] && CFG.vesselDialogue[vid].act3) {
        tellVessel(player, vid, getVesselLine(vid, 'act3', '...'));
      } else if (act >= 2 && CFG.vesselDialogue && CFG.vesselDialogue[vid] && CFG.vesselDialogue[vid].act2) {
        tellVessel(player, vid, getVesselLine(vid, 'act2', '...'));
      } else {
        tellVessel(player, vid, getVesselLine(vid, 'daily', '...'));
      }
      event.cancel();
      return;
    }

    // 4. Demon Tier >= 7 Village Exile (§9)
    var targetType = String(target.type);
    if ((targetType === 'minecraft:villager' || targetType.indexOf('mca:') === 0) &&
        !(target.persistentData && target.persistentData.contains('abyssal_singleton_id'))) {
      if (A.getDemonTier(player) >= 7 && !A.isCoreBroken(server)) {
        player.tell(Text.of('§c[Dân Làng] §o"Tránh xa ra! Cha Sở Hollis đã đuổi ngươi khỏi làng rồi!"'));
        event.cancel();
        return;
      }
      if (itemId === 'abyssal:hearth_charm') {
        item.count -= 1;
        A.addDread(player, -15);
        A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.7, 1.2, 0);
        player.tell(Text.of('§e[Dân Làng] §f"Cảm ơn... hơi ấm của chiếc bùa giúp tôi đỡ nghe thấy tiếng chuông đêm."'));
        event.cancel();
      }
    }
  });

  // --- Block Right-Click Handlers: Shrines, Heart Lever, Ledger Table, Eighth Axle, Machine Core, Oda Bed ---
  function matchShrineGod(block) {
    var bid = String(block.id);
    var godIds = CFG.GOD_IDS;
    for (var i = 0; i < godIds.length; i++) {
      var g = CFG.GODS[godIds[i]];
      if (g.blocks.indexOf(bid) !== -1) {
        var level = block.level;
        for (var dx = -1; dx <= 1; dx++) {
          for (var dy = -1; dy <= 1; dy++) {
            for (var dz = -1; dz <= 1; dz++) {
              if (dx === 0 && dy === 0 && dz === 0) continue;
              var nb = level.getBlock(block.x + dx, block.y + dy, block.z + dz);
              var nbid = String(nb.id);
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

  BlockEvents.rightClicked(function (event) {
    var player = event.player;
    if (!player || player.level.isClientSide()) return;
    if (String(event.hand) !== 'MAIN_HAND') return;
    var server = player.server;
    if (!server) return;

    var bid = String(event.block.id);
    var held = player.mainHandItem;
    var heldId = held.empty ? '' : String(held.id);

    if (bid === 'abyssal:heart_lever') {
      if (A.isLedgerRead(server) && A.getVesselState(server, 'wren').true_dead === 0) {
        event.block.set('minecraft:air');
        executeVesselTrueDeath(server, 'wren', player, null);
      } else {
        player.tell(Text.of('§7Cần gạt bằng đồng thau lạnh ngắt, chưa thể kéo lúc này.'));
      }
      event.cancel();
      return;
    }

    if (bid === 'abyssal:ledger_table') {
      var wasRead = A.isLedgerRead(server);
      A.setByte(server.persistentData, 'abyssal_ledger_read', 1);
      A.grantStageAndAdv(player, 'abyssal_ledger_seen', 'ledger_seen');
      player.give(A.buildLedgerBook(server, player, null));
      A.playSoundForPlayer(player, 'abyssal:covenant_seal', 0.9, 0.85, 0);

      if (!wasRead) {
        if (global.AbyssalWorld) {
          global.AbyssalWorld.setCryptDoorSealed(server, true);
        }
        var players = server.players;
        for (var i = 0; i < players.length; i++) {
          players[i].tell(Text.of('§3§l[Sổ Chu Kỳ Đã Mở] §fTrăng Non trong ngươi thức dậy! Elin đã rút về Hầm Mộ và đóng Cửa Ấn. Nhiệt Cỗ Máy bắt đầu tăng; từ đây, cái chết dưới tay ngươi là thật.'));
        }
      }
      event.cancel();
      return;
    }

    if (bid === 'abyssal:eighth_axle') {
      if (!player.persistentData.contains('abyssal_axle_note_taken')) {
        player.persistentData.putByte('abyssal_axle_note_taken', 1);
        player.give(Item.of('abyssal:cycle5_note', 1));
        A.playSoundForPlayer(player, 'abyssal:vaelith_chant_short', 0.8, 0.9, 0);
        player.tell(Text.of('§3[Ổ Trục Thứ Tám] §fGiấu trong khe trục trống là một mảnh giấy nhàu nát: §eGhi Chú Chu Kỳ 5§f.'));
        event.cancel();
        return;
      }

      if (!A.isLedgerRead(server)) {
        player.tell(Text.of('§7Ổ trục thứ tám trống không, lạnh lẽo. Hãy đọc Sổ Chu Kỳ trước.'));
        event.cancel();
        return;
      }

      if (A.isWorldLockedAfterEnding(server)) {
        event.cancel();
        return;
      }

      var uuid = String(player.uuid);
      player.teleportTo(event.block.x + 0.5, event.block.y + 1.0, event.block.z + 0.5);
      global.AbyssalAxleSessions[uuid] = {
        player: player,
        ticks: 0,
        ax: event.block.x + 0.5,
        ay: event.block.y + 1.0,
        az: event.block.z + 0.5
      };
      player.tell(Text.of('§6[Ổ Trục Thứ Tám] §fNgươi ngồi vào ghế trống. Bánh răng bắt đầu quay nhanh dần... (Đứng yên 10 giây để chốt, bước ra ngoài để hủy).'));
      A.playSoundForPlayer(player, 'abyssal:engine_tick', 0.9, 0.9, 0);
      event.cancel();
      return;
    }

    if (bid === 'abyssal:machine_core') {
      if (A.isCoreBroken(server)) {
        event.cancel();
        return;
      }
      var allCut = A.isAllStringsCut(server);
      var awake = A.countAwakeSpirits(server);
      var hasSky = player.inventory.contains(Item.of('abyssal:sky_memory'));
      if (allCut && awake >= 9 && hasSky) {
        triggerTrueEndingName(server, player, event.block);
      } else {
        var missing = [];
        if (!allCut) missing.push('chưa cắt đủ 7 sợi dây (' + A.countAllTrueDead(server) + '/7)');
        if (awake < 9) missing.push('chưa đủ 9 Tinh Linh Trăng Non (' + awake + '/9)');
        if (!hasSky) missing.push('thiếu Ký Ức Bầu Trời từ Orobas');
        player.tell(Text.of('§c[Lõi Cỗ Máy] §7Lõi chưa thể vỡ: ' + missing.join(' · ') + '.'));
      }
      event.cancel();
      return;
    }

    if (event.block.hasTag('minecraft:beds')) {
      var dock = A.getSite(server, 'dock');
      if (dock && Math.abs(event.block.x - dock.x) <= 24 && Math.abs(event.block.z - dock.z) <= 24) {
        if (A.getByte(player.persistentData, 'abyssal_oda_invited', 0) === 1 && !A.isWorldLockedAfterEnding(server)) {
          event.cancel();
          triggerEnding(server, 'sea', player);
          return;
        }
      }
    }

    var isAbyssalItem = heldId.indexOf('abyssal:') === 0;
    if (!isAbyssalItem && !player.crouching) return;
    var god = matchShrineGod(event.block);
    if (!god) return;

    var ndGod = (CFG.npcDialogue && CFG.npcDialogue.gods && CFG.npcDialogue.gods[god.id]) || {};
    var isDark = A.isCoreBroken(server) || A.getVesselState(server, god.vesselId).true_dead === 1;

    if (isDark) {
      player.tell(Text.of('§8[Đền ' + god.nameVi + '] §o' + (ndGod.dark || 'Điện thờ tắt hẳn, lạnh ngắt.')));
      event.cancel();
      return;
    }

    if (god.id === 'veyra' && held.empty && player.crouching && A.getAct(server) >= 2 &&
        A.getString(server.persistentData, 'abyssal_choice_hollow_heart', '') === '') {
      if (!player.inventory.contains(Item.of('abyssal:core_extractor'))) {
        player.give(Item.of('abyssal:core_extractor', 1));
        player.tell(Text.of('§6[Đền Veyra] §fNgươi lấy §eDụng Cụ Rút Lõi §ftừ bệ lò rèn.'));
        A.playSoundForPlayer(player, 'abyssal:engine_tick', 0.85, 0.95, 0);
        event.cancel();
        return;
      }
    }

    if (heldId === god.offering) {
      var tier = A.getDemonTier(player);
      var isEighthSeat = A.getEnding(server) === 'eighth_seat';
      if (tier >= 4 && !isEighthSeat) {
        A.playSoundForPlayer(player, 'abyssal:shrine_reject', 0.95, 0.85, 0);
        player.tell(Text.of('§c[Đền ' + god.nameVi + '] §f' + (ndGod.reject || 'Điện thờ từ chối lễ vật của kẻ mang quá nhiều bóng tối.')));
        event.cancel();
        return;
      }

      var offerKey = 'abyssal_offer_day_' + god.id;
      var worldDay = Math.floor(server.overworld().dayTime / 24000);
      if (A.getLong(player.persistentData, offerKey, -1) >= worldDay) {
        player.tell(Text.of('§7[Đền ' + god.nameVi + '] Hôm nay ngươi đã dâng lễ tại đền này rồi.'));
        event.cancel();
        return;
      }

      held.count -= 1;
      player.persistentData.putLong(offerKey, worldDay);
      A.addDemonScore(player, -3);
      A.addDread(player, -10);
      player.potionEffects.add(god.effect, 2400, 0, false, false);
      A.playSoundForPlayer(player, 'abyssal:shrine_accept', 0.9, 1.0, 0);
      player.tell(Text.of('§6[Đền ' + god.nameVi + '] §f' + (ndGod.accept || 'Lễ vật đã được tiếp nhận.') + ' §7(-3 Điểm Ác Quỷ)'));
      event.cancel();
    } else if (held.empty && player.crouching) {
      var curAct = A.getAct(server);
      var shrineMsg = (curAct >= 4 && ndGod.act4) ? ndGod.act4
        : ((curAct >= 3 && ndGod.act3) ? ndGod.act3 : (ndGod.greeting || ndGod.accept || '...'));
      player.tell(Text.of('§3[Đền ' + god.nameVi + '] §o"' + shrineMsg + '"'));
      player.tell(Text.of(god.vaelith).font('abyssal:vaelith').color(god.color));
      event.cancel();
    }
  });

  // --- Endings Engine (§15) ---
  function evaluateBellEndings(server) {
    if (A.isWorldLockedAfterEnding(server)) return null;
    var endingId = 'forty_one_days';
    if (A.countAllTrueDead(server) >= 1) endingId = 'six_strings';
    else if (A.countAwakeSpirits(server) >= 9) endingId = 'hollow_symphony';
    else if (A.allPlayersTierAtMost(server, 2)) endingId = 'warden';
    return triggerEnding(server, endingId, null);
  }

  function triggerTrueEndingName(server, actorPlayer, coreBlock) {
    var vd = (CFG.vesselDialogue && CFG.vesselDialogue.true_ending) || {};
    var players = server.players;

    if (coreBlock) {
      try { coreBlock.set('minecraft:air'); } catch (e) {}
    }
    A.setByte(server.persistentData, 'abyssal_core_broken', 1);
    server.persistentData.putString('abyssal_ending', 'name');

    for (var i = 0; i < players.length; i++) {
      A.grantStageAndAdv(players[i], 'abyssal_ending_name', 'ending_name');
      players[i].tell(Text.of('§b§l' + (vd.core_break || 'Tám trục dừng cùng lúc.')));
    }

    server.scheduleInTicks(40, function () {
      try {
        server.runCommandSilent('time set midnight');
        server.runCommandSilent('gamerule doDaylightCycle false');
        if (Platform.isLoaded('enhancedcelestials')) {
          server.runCommandSilent('enhancedcelestials setLunarEvent enhancedcelestials:default');
        }
      } catch (e) {}
      var plist = server.players;
      for (var p = 0; p < plist.length; p++) {
        plist[p].tell(Text.of('§7Mặt trời giả tắt lịm trên bầu trời.'));
      }
    });

    server.scheduleInTicks(80, function () {
      A.playSoundForAll(server, 'abyssal:true_moon_rise', 1.0, 1.0);
      var plist = server.players;
      for (var p = 0; p < plist.length; p++) {
        plist[p].tell(Text.of('§f§l' + (vd.moon_rise || 'Trên trời không còn bánh răng nào quay.')));
      }
    });

    var playerNames = [];
    for (var n = 0; n < players.length; n++) playerNames.push(String(players[n].username));
    for (var idx = 0; idx < playerNames.length; idx++) {
      (function (uname, delay) {
        server.scheduleInTicks(delay, function () {
          var plist = server.players;
          for (var p = 0; p < plist.length; p++) {
            plist[p].tell(Text.of('<' + uname + '> ' + uname));
          }
        });
      })(playerNames[idx], 130 + idx * 40);
    }

    var endDelay = 130 + Math.max(1, playerNames.length) * 40 + 30;
    server.scheduleInTicks(endDelay, function () {
      var closing = vd.after_name ||
        'Đó là cái tên Ael đặt cho ngươi, ở Nhà Trăng Non, trước khi có mặt trời giả. Không còn ai nghe nữa, ngoài nàng.';
      var plist = server.players;
      for (var p = 0; p < plist.length; p++) {
        plist[p].tell(Text.of('§3§o' + closing));
      }
    });

    return 'name';
  }

  function triggerEnding(server, endingId, actorPlayer) {
    var def = CFG.ENDINGS[endingId];
    if (!def) return null;
    if (endingId === 'name') return triggerTrueEndingName(server, actorPlayer, null);

    server.persistentData.putString('abyssal_ending', endingId);
    A.playSoundForAll(server, 'abyssal:ending_requiem', 1.0, 1.0);

    var players = server.players;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      A.grantStageAndAdv(p, 'abyssal_ending_' + endingId, 'ending_' + endingId);
      p.tell(Text.of('§6§l===================================='));
      p.tell(Text.of('§e§lKẾT CỤC: ' + def.nameVi));
      p.tell(Text.of('§6§l===================================='));
      p.give(A.buildLedgerBook(server, p, endingId));
    }

    if (def.resetsCycle) {
      for (var j = 0; j < players.length; j++) {
        players[j].tell(Text.of('§7§oChuông khép chu kỳ đang điểm... Chu kỳ mới sẽ bắt đầu sau 10 giây.'));
      }
      server.scheduleInTicks(200, function () {
        advanceToNewCycle(server);
      });
    } else if (endingId === 'eighth_seat') {
      server.persistentData.putInt('abyssal_heat', 0);
      var elinLine = getVesselLine('elin', 'after_eighth_seat', 'Cảm ơn ngươi. Giờ thì ta không phải đếm nữa.');
      for (var k = 0; k < players.length; k++) {
        players[k].tell(Text.of('§b[Elin] §f"' + elinLine + '"'));
      }
    }

    return endingId;
  }

  // --- New Cycle NG+ Transition (Cycle 9+, §17) ---
  function advanceToNewCycle(server) {
    var pdata = server.persistentData;
    var nextCycle = A.getCycle(server) + 1;
    var crypt = A.getSite(server, 'crypt');
    var overworld = server.overworld();
    var players = server.players;

    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (crypt) {
        try {
          var cx = crypt.x + ((i % 4) - 1);
          var cz = crypt.z + 5;
          overworld.getBlock(cx, crypt.y, cz).set('minecraft:chest');
          var chestInv = overworld.getBlock(cx, crypt.y, cz).inventory;
          if (chestInv) {
            var pInv = p.inventory;
            for (var slot = 0; slot < pInv.slots; slot++) {
              var st = pInv.getStackInSlot(slot);
              if (!st || st.empty) continue;
              var stId = String(st.id);
              if (CFG.STORY_RESET_ITEMS.indexOf(stId) !== -1) continue;
              if (st.nbt && st.nbt.contains('abyssal_ledger_book')) continue;
              chestInv.insertItem(st.copy(), false);
            }
          }
        } catch (e) {}
      }
      p.inventory.clear();
      p.persistentData.putInt('abyssal_demon', 0);
      p.persistentData.putInt('abyssal_dread', 0);
      p.persistentData.putString('abyssal_kneel', '');
      p.persistentData.putByte('abyssal_oda_invited', 0);
      p.persistentData.putInt('abyssal_yara_riddle', 0);
      p.persistentData.remove('abyssal_axle_note_taken');
      p.persistentData.remove('abyssal_lexicon_scored');
      p.persistentData.remove('abyssal_hh_purge_scored');
      p.persistentData.remove('abyssal_hh_harvest_scored');
      for (var v = 0; v < CFG.VESSEL_IDS.length; v++) {
        p.persistentData.putInt('abyssal_bond_' + CFG.VESSEL_IDS[v], 0);
      }
      A.revokeStage(p, 'abyssal_ledger_seen');
      A.revokeStage(p, 'abyssal_lexicon_unlocked');
      A.recordPlayerTier(server, p, 0);
    }

    pdata.putInt('abyssal_cycle', nextCycle);
    pdata.putInt('abyssal_act', 1);
    pdata.putInt('abyssal_bosses_slain', 0);
    pdata.put('abyssal_boss_slain_map', {});
    pdata.putByte('abyssal_lexicon_found', 0);
    pdata.putByte('abyssal_ledger_read', 0);
    pdata.putInt('abyssal_heat', 0);
    pdata.putInt('abyssal_bell_warned', 0);
    pdata.putString('abyssal_choice_hollow_heart', '');
    pdata.putByte('abyssal_hollow_infected_spawned', 0);
    pdata.put('abyssal_hollow_progress', { purge: 0, cure: 0, harvest: 0 });
    pdata.putByte('abyssal_all_strings_cut', 0);
    pdata.putByte('abyssal_core_broken', 0);
    pdata.putString('abyssal_ending', '');
    pdata.put('abyssal_bond_cache', {});
    pdata.put('abyssal_player_tiers', {});

    var asleep = [];
    for (var sp = 0; sp < CFG.SPIRITS.length; sp++) {
      asleep.push({ id: CFG.SPIRITS[sp].id, awake: 0, holder: '' });
    }
    A.saveSpiritsArray(server, asleep);

    for (var vi = 0; vi < CFG.VESSEL_IDS.length; vi++) {
      A.updateVesselState(server, CFG.VESSEL_IDS[vi], {
        alive: 1,
        true_dead: 0,
        killer: '',
        respawn_at_dawn: 0,
        met: 0
      });
    }
    if (global.AbyssalWorld) {
      global.AbyssalWorld.updateTallyWall(server, nextCycle);
      global.AbyssalWorld.setCryptDoorSealed(server, false);
      for (var sg = 0; sg < CFG.SEAL_GOD_IDS.length; sg++) {
        global.AbyssalWorld.updateCryptSealBlock(server, CFG.SEAL_GOD_IDS[sg], false);
      }
    }

    try {
      server.runCommandSilent('gamerule doWeatherCycle true');
      server.runCommandSilent('gamerule doDaylightCycle true');
    } catch (e) {}

    var phaseIdx = (nextCycle - 1) % 8;
    var buildGodId = CFG.PHASE_TO_GOD[phaseIdx];
    var buildGodName = buildGodId && CFG.GODS[buildGodId] ? CFG.GODS[buildGodId].nameVi : 'Không ai';

    for (var pi = 0; pi < players.length; pi++) {
      var pl = players[pi];
      A.syncPlayerActStages(pl, 1);
      A.syncPlayerSpiritStages(server, pl);
      pl.persistentData.putInt('abyssal_opened_cycle', nextCycle);
      if (global.AbyssalWorld) {
        global.AbyssalWorld.playOpeningForPlayer(server, pl);
      }
      pl.tell(Text.of('§3§l[Chu Kỳ ' + nextCycle + '] §7Pha ' + CFG.MOON_PHASES_VI[phaseIdx] + ' — Thần dựng: §e' + buildGodName + '§7. Di vật chu kỳ cũ nằm trong rương ở Hầm Mộ.'));
    }

    server.scheduleInTicks(30, function () {
      ensureNearbyCanonicalNpcs(server);
    });
  }

  // --- Periodic Tick for Lucia Count, Eighth Axle 10s Sit, Village Gate & Proximity Bond ---
  ServerEvents.tick(function (event) {
    var server = event.server;
    var tick = server.tickCount;

    if (tick % 20 === 0) {
      var kKeys = Object.keys(global.AbyssalKneelSessions);
      var countWords = (CFG.vesselDialogue && CFG.vesselDialogue.lucia && CFG.vesselDialogue.lucia.count) ||
        ['Một.', 'Hai.', 'Ba.', 'Bốn.', 'Năm.', 'Sáu.', 'Bảy.', 'Tám.', 'Chín.', 'Mười.'];
      for (var i = 0; i < kKeys.length; i++) {
        var ku = kKeys[i];
        var ks = global.AbyssalKneelSessions[ku];
        if (!ks || ks.done || !ks.player || !ks.player.isAlive()) {
          delete global.AbyssalKneelSessions[ku];
          continue;
        }
        var p = ks.player;
        var dist = Math.sqrt(Math.pow(p.x - ks.originX, 2) + Math.pow(p.z - ks.originZ, 2));
        if (p.crouching && dist <= 6.5) {
          ks.shiftTicks += 20;
          if (ks.shiftTicks >= 60) {
            ks.done = true;
            delete global.AbyssalKneelSessions[ku];
            p.persistentData.putString('abyssal_kneel', 'kneel');
            A.addDemonScore(p, -3);
            tellVessel(p, 'lucia', getVesselLine('lucia', 'kneel', 'Tốt. Ánh sáng nhớ những ai biết cúi đầu.'));
            continue;
          }
        } else {
          ks.shiftTicks = 0;
        }

        if (ks.step < countWords.length) {
          tellVessel(p, 'lucia', countWords[ks.step]);
          ks.step++;
        } else {
          ks.done = true;
          delete global.AbyssalKneelSessions[ku];
          p.persistentData.putString('abyssal_kneel', 'stand');
          A.addDemonScore(p, 3);
          tellVessel(p, 'lucia', getVesselLine('lucia', 'stand', 'Ngươi không quỳ. Ta sẽ nhớ.'));
        }
      }

      var aKeys = Object.keys(global.AbyssalAxleSessions);
      for (var j = 0; j < aKeys.length; j++) {
        var au = aKeys[j];
        var as = global.AbyssalAxleSessions[au];
        if (!as || !as.player || !as.player.isAlive()) {
          delete global.AbyssalAxleSessions[au];
          continue;
        }
        var ap = as.player;
        var adist = Math.sqrt(Math.pow(ap.x - as.ax, 2) + Math.pow(ap.z - as.az, 2));
        if (adist > 1.8) {
          ap.tell(Text.of('§7Ngươi rời khỏi Ổ Trục Thứ Tám. Bánh răng chậm lại.'));
          delete global.AbyssalAxleSessions[au];
          continue;
        }
        as.ticks += 20;
        var sec = Math.floor(as.ticks / 20);
        A.playSoundForPlayer(ap, 'abyssal:engine_tick', 0.85, 0.8 + sec * 0.08, 0);
        ap.displayClientMessage(Text.of('§6Ổ Trục Thứ Tám đang khóa khớp... (' + sec + '/10s)'), true);
        if (as.ticks >= 200) {
          delete global.AbyssalAxleSessions[au];
          A.playSoundForAll(server, 'abyssal:engine_overload', 1.0, 1.0);
          triggerEnding(server, 'eighth_seat', ap);
        }
      }
    }

    if (tick % 100 === 0) {
      var village = A.getSite(server, 'village');
      var worldDay = Math.floor(server.overworld().dayTime / 24000);
      var players = server.players;

      for (var pi = 0; pi < players.length; pi++) {
        var pl = players[pi];
        if (pl.isSpectator()) continue;

        if (village && A.getString(pl.persistentData, 'abyssal_kneel', '') === '') {
          var vdx = pl.x - village.x;
          var vdz = pl.z - village.z;
          if (vdx * vdx + vdz * vdz <= 32 * 32) {
            startLuciaCount(server, pl);
          }
        }

        var box = AABB.of(pl.x - 16, pl.y - 6, pl.z - 16, pl.x + 16, pl.y + 6, pl.z + 16);
        var ents = pl.level.getEntitiesWithin(box);
        for (var e = 0; e < ents.length; e++) {
          var vId = getVesselIdFromEntity(ents[e]);
          if (!vId) continue;
          var pKey = 'abyssal_prox_' + vId;
          var dKey = 'abyssal_prox_day_' + vId;
          if (A.getLong(pl.persistentData, dKey, -1) >= worldDay) continue;
          var acc = A.getInt(pl.persistentData, pKey, 0) + 100;
          if (acc >= 6000) {
            pl.persistentData.putInt(pKey, 0);
            pl.persistentData.putLong(dKey, worldDay);
            A.addBond(pl, vId, 1);
          } else {
            pl.persistentData.putInt(pKey, acc);
          }
        }
      }
    }
  });

  function onVesselDawnRespawn(server, vesselId) {
    // Actually respawn the singleton Vessel entity at her home post (§6.2)
    ensureNearbyCanonicalNpcs(server);
    var players = server.players;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (A.getVesselState(server, vesselId).met === 1) {
        p.displayClientMessage(Text.of('§7Bình minh lên... ' + CFG.VESSELS[vesselId].nameVi + ' lại đang ở chỗ quen thuộc.'), true);
      }
    }
  }

  global.AbyssalVessels = {
    ensureNearbyCanonicalNpcs: ensureNearbyCanonicalNpcs,
    removeSleeperClone: removeSleeperClone,
    onDawnCleanup: onDawnCleanup,
    onPlayerDiedCheckOdaDuel: onPlayerDiedCheckOdaDuel,
    executeVesselTrueDeath: executeVesselTrueDeath,
    onNightfall: onNightfall,
    onVesselDawnRespawn: onVesselDawnRespawn,
    spawnHollowHeartInfected: spawnHollowHeartInfected
  };

  global.AbyssalEndings = {
    evaluateBellEndings: evaluateBellEndings,
    triggerEnding: triggerEnding,
    advanceToNewCycle: advanceToNewCycle
  };
})();
