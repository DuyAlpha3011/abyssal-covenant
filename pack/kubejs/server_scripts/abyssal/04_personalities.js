// priority: 50
// Abyssal Covenant — 6 Monster Temperaments + 21 Bosses + Boss Core Orb + Paimon/Orobas/Stolas (CONTRACT v2.0.0)

(function () {
  var A = global.Abyssal;
  var CFG = global.AbyssalCfg;

  var TEMPERAMENTS = ['cowardly', 'vengeful', 'curious_stalker', 'mournful', 'zealot', 'silent_predator'];

  var TYPE_TEMPERAMENT_MAP = {
    'minecraft:zombie_villager': 'cowardly',
    'minecraft:skeleton': 'cowardly',
    'minecraft:creeper': 'cowardly',
    'minecraft:wither_skeleton': 'vengeful',
    'minecraft:pillager': 'vengeful',
    'minecraft:piglin_brute': 'vengeful',
    'minecraft:enderman': 'curious_stalker',
    'minecraft:spider': 'curious_stalker',
    'minecraft:cave_spider': 'curious_stalker',
    'born_in_chaos_v1:nightmare_stalker': 'curious_stalker',
    'minecraft:drowned': 'mournful',
    'minecraft:stray': 'mournful',
    'minecraft:husk': 'mournful',
    'aquamirae:tortured_soul': 'mournful',
    'minecraft:blaze': 'zealot',
    'minecraft:evoker': 'zealot',
    'minecraft:vindicator': 'zealot',
    'born_in_chaos_v1:missioner': 'zealot',
    'deeperdarker:shattered': 'silent_predator'
  };

  // Active floating Boss Core orbs (§10.2)
  // Entry: { id, dim, x, y, z, demonKey, godId, name, state:'hover'|'returning', ticks:0, shiftHolderUuid:'', shiftTicks:0, displayUuid:'' }
  if (!global.AbyssalBossCores) {
    global.AbyssalBossCores = [];
  }

  function pickTemperament(entType) {
    if (TYPE_TEMPERAMENT_MAP[entType] && Math.random() < 0.75) {
      return TYPE_TEMPERAMENT_MAP[entType];
    }
    return TEMPERAMENTS[Math.floor(Math.random() * TEMPERAMENTS.length)];
  }

  function pickMonsterLine(tempKey, act) {
    var tdata = CFG.monsterLines && CFG.monsterLines.temperaments && CFG.monsterLines.temperaments[tempKey];
    if (!tdata) return null;
    if (Array.isArray(tdata)) {
      return tdata[Math.floor(Math.random() * tdata.length)];
    }
    var pool = act >= 3 ? (tdata.act_3_4_lines || tdata.act_1_2_lines) : (tdata.act_1_2_lines || tdata.act_3_4_lines);
    if (!pool || pool.length === 0) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function findBossLineEntry(demonKey) {
    var bosses = CFG.bossLines && CFG.bossLines.bosses;
    if (!bosses) return {};
    if (Array.isArray(bosses)) {
      for (var i = 0; i < bosses.length; i++) {
        if (bosses[i].demonKey === demonKey || bosses[i].key === demonKey) return bosses[i];
      }
      return {};
    }
    return bosses[demonKey] || {};
  }

  function extractBossLine(entry, phase) {
    if (!entry) return null;
    var val = entry[phase];
    if (val) {
      if (typeof val === 'string') return { vi: val, vaelith: '' };
      return { vi: val.text_vi || val.vi || '', vaelith: val.vaelith || '' };
    }
    var vi = entry[phase + '_vi'] || '';
    var vael = entry[phase + '_vaelith'] || '';
    return { vi: vi, vaelith: vael };
  }

  function broadcastBossLine(entity, bossDef, phase) {
    var entry = findBossLineEntry(bossDef.key);
    var line = extractBossLine(entry, phase);
    if (!line || (!line.vi && !line.vaelith)) return;
    var players = entity.level.players;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (p.distanceToEntity(entity) <= 64) {
        if (line.vi) {
          p.tell(Text.of('§4[' + bossDef.name + '] §f' + line.vi));
        }
        if (line.vaelith) {
          p.tell(Text.of(A.sanitizeVaelith(line.vaelith)).font('abyssal:vaelith').color('dark_aqua'));
        }
      }
    }
  }

  function tellBossCoreLine(player, bossDef, phase) {
    var entry = findBossLineEntry(bossDef.key);
    var line = extractBossLine(entry, phase);
    if (line && line.vi) {
      player.tell(Text.of('§3[' + bossDef.name + '] §o' + line.vi));
    }
  }

  // --- Boss Core Orb Spawning & Lifecycle (§10.2) ---
  function spawnBossCoreOrb(server, level, x, y, z, bossDef) {
    if (A.isCoreBroken(server)) return;
    var dim = String(level.dimension);
    var dispUuid = '';
    try {
      var disp = level.createEntity('minecraft:item_display');
      if (disp) {
        disp.setPosition(x, y + 1.2, z);
        disp.mergeNbt({
          item: { id: 'abyssal:boss_core', Count: 1 },
          Glowing: 1,
          billboard: 'center',
          CustomName: JSON.stringify({ text: 'Lõi Tinh Linh: ' + bossDef.name, color: 'aqua' }),
          CustomNameVisible: 1
        });
        disp.spawn();
        dispUuid = String(disp.uuid);
      }
    } catch (e) {}

    global.AbyssalBossCores.push({
      dim: dim,
      x: x,
      y: y + 1.2,
      z: z,
      demonKey: bossDef.key,
      godId: bossDef.godId,
      name: bossDef.name,
      state: 'hover',
      ticks: 0,
      shiftHolderUuid: '',
      shiftTicks: 0,
      displayUuid: dispUuid
    });

    var players = level.players;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (Math.abs(p.x - x) <= 48 && Math.abs(p.z - z) <= 48) {
        p.tell(Text.of('§b[Lõi Tinh Linh] §fLõi của §e' + bossDef.name + ' §fđang lơ lửng (20s): chạm để giữ (+8 Ác Quỷ), hoặc giữ Shift 2s / bỏ qua để lõi bay về đền (-2 Ác Quỷ).'));
      }
    }
  }

  function removeOrbDisplay(server, orb) {
    if (!orb.displayUuid) return;
    try {
      var lvl = server.getLevel(orb.dim);
      if (!lvl) return;
      var box = AABB.of(orb.x - 4, orb.y - 4, orb.z - 4, orb.x + 4, orb.y + 4, orb.z + 4);
      var ents = lvl.getEntitiesWithin(box);
      for (var i = 0; i < ents.length; i++) {
        if (String(ents[i].uuid) === orb.displayUuid) {
          ents[i].discard();
          break;
        }
      }
    } catch (e) {}
  }

  function moveOrbDisplay(server, orb) {
    if (!orb.displayUuid) return;
    try {
      var lvl = server.getLevel(orb.dim);
      if (!lvl) return;
      var box = AABB.of(orb.x - 6, orb.y - 6, orb.z - 6, orb.x + 6, orb.y + 6, orb.z + 6);
      var ents = lvl.getEntitiesWithin(box);
      for (var i = 0; i < ents.length; i++) {
        if (String(ents[i].uuid) === orb.displayUuid) {
          ents[i].setPosition(orb.x, orb.y, orb.z);
          break;
        }
      }
    } catch (e) {}
  }

  function resolveOrbTaken(server, orb, player) {
    removeOrbDisplay(server, orb);
    player.persistentData.putString('abyssal_core_' + orb.demonKey, 'taken');
    A.addDemonScore(player, 8);
    if (A.isLedgerRead(server)) {
      A.addHeat(server, 5);
    }
    A.playSoundForPlayer(player, 'abyssal:covenant_seal', 0.95, 0.85, 0);
    tellBossCoreLine(player, { key: orb.demonKey, name: orb.name }, 'core_taken');
    player.tell(Text.of('§5[Lõi Tinh Linh] §fNgươi đã giữ lại lõi của §e' + orb.name + ' §7(+8 Điểm Ác Quỷ).'));

    // Orobas special rule (§10.3): taking Orobas core immediately grants Sky Memory
    if (orb.demonKey === 'orobas') {
      if (!player.inventory.contains(Item.of('abyssal:sky_memory'))) {
        player.give(Item.of('abyssal:sky_memory', 1));
        player.tell(Text.of('§b[Ký Ức Bầu Trời] §fKý ức về bầu trời thật đã chảy vào bàn tay ngươi.'));
      }
    }
  }

  function resolveOrbReturned(server, orb, nearestPlayer) {
    removeOrbDisplay(server, orb);
    if (nearestPlayer) {
      nearestPlayer.persistentData.putString('abyssal_core_' + orb.demonKey, 'returned');
      A.addDemonScore(nearestPlayer, -2);
      A.playSoundForPlayer(nearestPlayer, 'abyssal:shrine_accept', 0.9, 1.0, 0);
      tellBossCoreLine(nearestPlayer, { key: orb.demonKey, name: orb.name }, 'core_returned');
      nearestPlayer.tell(Text.of('§e[Lõi Tinh Linh] §fLõi của §e' + orb.name + ' §fđã bay về đền thờ §6' + orb.godId + ' §7(-2 Điểm Ác Quỷ, -5 Nhiệt).'));
    }
    if (A.isLedgerRead(server)) {
      A.addHeat(server, -5);
    }
  }

  function tickBossCores(server) {
    var cores = global.AbyssalBossCores;
    if (!cores || cores.length === 0) return;

    for (var i = cores.length - 1; i >= 0; i--) {
      var orb = cores[i];
      var lvl = server.getLevel(orb.dim);
      if (!lvl) {
        cores.splice(i, 1);
        continue;
      }

      orb.ticks += 5;

      // Particle trail
      server.runCommandSilent(
        'particle minecraft:soul_fire_flame ' + orb.x.toFixed(2) + ' ' + orb.y.toFixed(2) + ' ' + orb.z.toFixed(2) + ' 0.15 0.15 0.15 0.01 4'
      );

      // Check players nearby for pickup (touch within 1.8 blocks) or Shift-release (within 3 blocks for 2s = 40 ticks)
      var players = lvl.players;
      var taker = null;
      var nearest = null;
      var nearestDist = 999;
      var shifter = null;

      for (var p = 0; p < players.length; p++) {
        var pl = players[p];
        if (pl.isSpectator()) continue;
        var dx = pl.x - orb.x;
        var dy = (pl.y + 0.9) - orb.y;
        var dz = pl.z - orb.z;
        var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearest = pl;
        }
        if (dist <= 1.8 && !pl.crouching) {
          taker = pl;
          break;
        }
        if (orb.state === 'hover' && dist <= 3.2 && pl.crouching) {
          shifter = pl;
        }
      }

      if (taker) {
        resolveOrbTaken(server, orb, taker);
        cores.splice(i, 1);
        continue;
      }

      if (orb.state === 'hover') {
        if (shifter) {
          var su = String(shifter.uuid);
          if (orb.shiftHolderUuid === su) {
            orb.shiftTicks += 5;
          } else {
            orb.shiftHolderUuid = su;
            orb.shiftTicks = 5;
          }
          if (orb.shiftTicks >= 40) {
            orb.state = 'returning';
            orb.ticks = 0;
            shifter.displayClientMessage(Text.of('§eLõi đang bay chậm về phía đền thờ...'), true);
          }
        } else {
          orb.shiftTicks = 0;
        }

        // After 20 seconds (400 ticks) untouched -> return to shrine
        if (orb.ticks >= 400) {
          orb.state = 'returning';
          orb.ticks = 0;
        }
      } else if (orb.state === 'returning') {
        // Glide slowly toward owning god's shrine for 15 seconds (300 ticks)
        var shrineSite = A.getSite(server, 'shrine_' + orb.godId);
        var tx = shrineSite ? shrineSite.x : orb.x;
        var ty = shrineSite ? (shrineSite.y + 4) : (orb.y + 12);
        var tz = shrineSite ? shrineSite.z : orb.z;
        var vx = tx - orb.x;
        var vy = ty - orb.y;
        var vz = tz - orb.z;
        var len = Math.max(0.1, Math.sqrt(vx * vx + vy * vy + vz * vz));
        var speed = 0.65;
        orb.x += (vx / len) * speed;
        orb.y += Math.max(0.08, (vy / len) * speed * 0.5);
        orb.z += (vz / len) * speed;
        moveOrbDisplay(server, orb);

        if (orb.ticks >= 300) {
          resolveOrbReturned(server, orb, nearest);
          cores.splice(i, 1);
        }
      }
    }
  }

  // --- Assign Temperament on Monster Spawn ---
  EntityEvents.spawned(function (event) {
    var entity = event.entity;
    if (!entity || !entity.isLiving() || entity.isPlayer() || !entity.isMonster()) return;
    var entType = String(entity.type);
    if (CFG.BOSSES[entType]) return;
    if (!entity.persistentData.contains('abyssal_temperament')) {
      entity.persistentData.putString('abyssal_temperament', pickTemperament(entType));
    }
  });

  // --- Vosk Spirit Peace (§8): cowardly mobs do NOT harm holder of Vosk ---
  EntityEvents.hurt(function (event) {
    var target = event.entity;
    var attacker = event.source && event.source.actual;
    if (target && target.isPlayer() && attacker && attacker.isLiving() && !attacker.isPlayer()) {
      if (target.stages.has('abyssal_spirit_vosk')) {
        if (attacker.persistentData.contains('abyssal_temperament') &&
            String(attacker.persistentData.getString('abyssal_temperament')) === 'cowardly') {
          event.cancel();
          return;
        }
      }
    }
  });

  // --- Throttled Tick: Boss Cores (every 5 ticks), Temperaments + Paimon/Orobas peaceful checks (every 60 ticks) ---
  ServerEvents.tick(function (event) {
    var server = event.server;
    var tick = server.tickCount;

    if (tick % 5 === 0) {
      tickBossCores(server);
    }

    if (tick % 60 !== 0) return;
    var act = A.getAct(server);
    var players = server.players;

    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (p.isSpectator()) continue;
      var box = AABB.of(p.x - 24, p.y - 12, p.z - 24, p.x + 24, p.y + 12, p.z + 24);
      var nearby = p.level.getEntitiesWithin(box);
      var processed = 0;

      for (var j = 0; j < nearby.length; j++) {
        var mob = nearby[j];
        if (!mob || !mob.isLiving() || mob.isPlayer()) continue;
        var mtype = String(mob.type);

        // Paimon peaceful passage check (§10.3)
        if (mtype === 'cataclysm:ender_guardian') {
          var paimonProvoked = mob.persistentData.contains('abyssal_paimon_provoked');
          if (!paimonProvoked && p.stages.has('abyssal_ledger_seen') && A.getDemonTier(p) >= 7) {
            try { mob.setTarget(null); } catch (e) {}
            mob.potionEffects.add('minecraft:slowness', 80, 10, false, false);
            if (!mob.persistentData.contains('abyssal_paimon_yielded')) {
              mob.persistentData.putInt('abyssal_paimon_yielded', 1);
              var paiEntry = findBossLineEntry('paimon');
              var paiPeace = extractBossLine(paiEntry, 'peaceful') || extractBossLine(paiEntry, 'intro');
              var paiText = (paiPeace && paiPeace.vi) ? paiPeace.vi : 'Ngươi mang đủ bóng tối của Nhà Trăng Non và đã đọc Sổ. Đường tới Orobas mở sẵn.';
              p.tell(Text.of('§d[Paimon] §f"' + paiText + '"'));
              A.playSoundForPlayer(p, 'abyssal:shrine_accept', 0.9, 0.85, 0);
            }
          }
          continue;
        }

        // Orobas peaceful Sky Memory handover (§10.3) when 6 non-Elin vessels are true_dead
        if (mtype === 'minecraft:ender_dragon') {
          if (A.countNonElinTrueDead(server) >= 6 && !mob.persistentData.contains('abyssal_orobas_gifted')) {
            mob.persistentData.putInt('abyssal_orobas_gifted', 1);
            try { mob.setTarget(null); } catch (e) {}
            var oroEntry = findBossLineEntry('orobas');
            var oroPeace = extractBossLine(oroEntry, 'peaceful');
            var oroText = (oroPeace && oroPeace.vi) ? oroPeace.vi : 'Sáu sợi đã đứt. Vậy là đúng lúc. Cầm lấy ký ức bầu trời thật.';
            p.tell(Text.of('§b[Orobas] §f"' + oroText + '"'));
            if (!p.inventory.contains(Item.of('abyssal:sky_memory'))) {
              p.give(Item.of('abyssal:sky_memory', 1));
            }
            A.playSoundForPlayer(p, 'abyssal:lexicon_unlock', 0.95, 0.9, 0);
          }
          continue;
        }

        if (!mob.isMonster() || processed >= 8) continue;
        if (!mob.persistentData.contains('abyssal_temperament')) continue;
        processed++;

        var temp = String(mob.persistentData.getString('abyssal_temperament'));
        if (temp === 'cowardly' && p.stages.has('abyssal_spirit_vosk')) {
          try { mob.setTarget(null); } catch (e) {}
          continue;
        }

        var hpRatio = mob.health / Math.max(1, mob.maxHealth);
        // Subtle AI behavior ONLY — zero proximity chat spam!
        if (temp === 'cowardly' && hpRatio < 0.35) {
          mob.potionEffects.add('minecraft:speed', 45, 1, false, false);
          var fx = mob.x - p.x;
          var fz = mob.z - p.z;
          var fd = Math.max(0.5, Math.sqrt(fx * fx + fz * fz));
          mob.setMotion((fx / fd) * 0.35, 0.1, (fz / fd) * 0.35);
        } else if (temp === 'vengeful' && hpRatio < 0.5) {
          mob.potionEffects.add('minecraft:strength', 65, 0, false, false);
        }
      }
    }
  });

  // --- Hurt Hooks: Boss Intro / Plea (Tier 6 / Lhen) / Taunt + Paimon Provoke ---
  EntityEvents.hurt(function (event) {
    var entity = event.entity;
    if (!entity || !entity.isLiving()) return;
    var entType = String(entity.type);
    var bossDef = CFG.BOSSES[entType];
    var server = entity.server;

    if (bossDef && server) {
      if (bossDef.key === 'paimon' && event.source && event.source.player) {
        entity.persistentData.putInt('abyssal_paimon_provoked', 1);
      }

      if (!entity.persistentData.contains('abyssal_intro_shown')) {
        entity.persistentData.putInt('abyssal_intro_shown', 1);
        // If Lhen is awake anywhere on server, boss speaks intro + plea before combat (§8, §9)
        if (A.isSpiritAwake(server, 'lhen')) {
          broadcastBossLine(entity, bossDef, 'intro');
          broadcastBossLine(entity, bossDef, 'plea');
        }
        var players = entity.level.players;
        for (var i = 0; i < players.length; i++) {
          if (players[i].distanceToEntity(entity) <= 64) {
            A.playSoundForPlayer(players[i], bossDef.sound, 1.0, 0.95, 0);
          }
        }
      } else if (!entity.persistentData.contains('abyssal_phase2_shown') && entity.health <= entity.maxHealth * 0.55) {
        entity.persistentData.putInt('abyssal_phase2_shown', 1);
        broadcastBossLine(entity, bossDef, 'taunt');
      }
      return;
    }

    if (!server) return;
    if (!entity.persistentData.contains('abyssal_temperament')) return;
    var temp = String(entity.persistentData.getString('abyssal_temperament'));
    var attacker = event.source && event.source.player;
    if (!attacker) return;

    var tick = server.tickCount;
    var lastPlayerEcho = A.getLong(attacker.persistentData, 'abyssal_last_whisper_tick', -999999);
    if (tick - lastPlayerEcho >= 12000 && Math.random() < 0.12) {
      var biome = '';
      try { biome = String(attacker.block.biomeId).toLowerCase(); } catch (eB) {}
      var line = pickMonsterLine(temp, A.getAct(server));
      if (line) {
        var lowLine = line.toLowerCase();
        var biomeMismatch = (lowLine.indexOf('cát') !== -1 && biome.indexOf('desert') === -1 && biome.indexOf('badlands') === -1) ||
                            (lowLine.indexOf('tuyết') !== -1 && biome.indexOf('snow') === -1 && biome.indexOf('frozen') === -1) ||
                            (lowLine.indexOf('biển') !== -1 && biome.indexOf('ocean') === -1 && biome.indexOf('beach') === -1);
        if (!biomeMismatch) {
          attacker.persistentData.putLong('abyssal_last_whisper_tick', tick);
          attacker.tell(Text.of('§7[Tiếng vọng] §o"' + line + '"'));
          A.playSoundForPlayer(attacker, 'abyssal:whisper_act' + A.getAct(server), 0.6, 0.9, 1.5);
        }
      }
    }
    if (temp === 'mournful') attacker.potionEffects.add('minecraft:slowness', 40, 0, false, false);
    else if (temp === 'zealot') entity.potionEffects.add('minecraft:resistance', 50, 0, false, false);
  });

  // --- Boss Death: First-Only Check (Elder Guardian / Warden), Bosses Slain Count, Stolas Lexicon, Boss Core Orb ---
  EntityEvents.death(function (event) {
    var entity = event.entity;
    if (!entity || !entity.isLiving()) return;
    var entType = String(entity.type);
    var bossDef = CFG.BOSSES[entType];
    var server = entity.server;
    if (!bossDef || !server) return;

    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_boss_slain_map')) {
      pdata.put('abyssal_boss_slain_map', {});
    }
    var slainMap = pdata.getCompound('abyssal_boss_slain_map');
    var alreadySlain = slainMap.contains(bossDef.key);

    // Elder Guardian & Warden: only FIRST kill counts as boss (§10.1)
    if (bossDef.firstOnly && alreadySlain) {
      return;
    }

    broadcastBossLine(entity, bossDef, 'death');

    if (!alreadySlain) {
      slainMap.putByte(bossDef.key, 1);
      pdata.put('abyssal_boss_slain_map', slainMap);
      var total = A.addInt(pdata, 'abyssal_bosses_slain', 1, 0, 21, 0);
      // Act I -> II at 3 distinct bosses slain (§4)
      if (total >= 3 && A.getAct(server) < 2 && global.AbyssalWorld) {
        global.AbyssalWorld.setAct(server, 2);
      }
    }

    // Stolas drops True Lexicon & unlocks Act III (§4, §10.1)
    if (bossDef.key === 'stolas') {
      try {
        entity.block.popItem(Item.of('abyssal:true_lexicon', 1));
      } catch (e) {}
      if (!A.isLexiconFound(server)) {
        A.setByte(pdata, 'abyssal_lexicon_found', 1);
        if (A.getAct(server) < 3 && global.AbyssalWorld) {
          global.AbyssalWorld.setAct(server, 3);
        }
      }
    }

    // Grant stage & mirror advancement to nearby players
    var players = entity.level.players;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (p.distanceToEntity(entity) <= 64) {
        A.grantStageAndAdv(p, 'abyssal_boss_' + bossDef.key + '_slain', 'boss_' + bossDef.key + '_slain');
        A.playSoundForPlayer(p, 'abyssal:covenant_seal', 0.9, 0.9, 0);
      }
    }

    // Spawn floating Boss Core orb (§10.2) unless core is already broken
    if (!A.isCoreBroken(server)) {
      spawnBossCoreOrb(server, entity.level, entity.x, entity.y, entity.z, bossDef);
    }
  });
})();
