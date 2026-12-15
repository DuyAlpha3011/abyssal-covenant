// priority: 50
// Abyssal Covenant — Director (Adaptive Effective Day, Stress/Dread Model, Intensity & Mob Scaling)

(function () {
  const A = global.Abyssal;
  const CFG = global.AbyssalCfg;

  function initPlayerDefaults(player) {
    const pdata = player.persistentData;
    if (!pdata.contains('abyssal_karma')) pdata.putInt('abyssal_karma', 0);
    if (!pdata.contains('abyssal_corruption')) pdata.putInt('abyssal_corruption', 0);
    if (!pdata.contains('abyssal_dread')) pdata.putInt('abyssal_dread', 0);
    if (!pdata.contains('abyssal_fragments_read')) pdata.putInt('abyssal_fragments_read', 0);
    for (let i = 0; i < CFG.GOD_IDS.length; i++) {
      const key = 'abyssal_favor_' + CFG.GOD_IDS[i];
      if (!pdata.contains(key)) pdata.putInt(key, 0);
    }
  }

  function syncPlayerActStages(player, currentAct) {
    for (let a = 1; a <= 4; a++) {
      const stage = 'abyssal_act_' + a;
      if (a <= currentAct) {
        A.grantStageAndAdv(player, stage, 'act_' + a);
      }
    }
  }

  function computeStoryProgressCap(server) {
    const forcedCap = A.getServerFlag(server, 'abyssal_force_cap');
    if (forcedCap > 0) return forcedCap;

    const demonsSlain = A.getServerFlag(server, 'demons_slain_count');
    let hasOath = false;
    let hasVillageChoice = false;
    let hasLexicon = false;
    let hasEngineChoice = false;
    let maxFrags = 0;

    const players = server.players;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      const frags = A.getInt(p.persistentData, 'abyssal_fragments_read', 0);
      if (frags > maxFrags) maxFrags = frags;
      if (p.stages.has('abyssal_lexicon_unlocked')) hasLexicon = true;
      for (const opt of CFG.CHOICES.covenant_oath) {
        if (p.stages.has('abyssal_choice_covenant_oath_' + opt)) hasOath = true;
      }
      for (const opt of CFG.CHOICES.hollow_village) {
        if (p.stages.has('abyssal_choice_hollow_village_' + opt)) hasVillageChoice = true;
      }
      for (const opt of CFG.CHOICES.architect_engine) {
        if (p.stages.has('abyssal_choice_architect_engine_' + opt)) hasEngineChoice = true;
      }
    }

    if (demonsSlain >= 5 || hasEngineChoice) return 999; // Act IV unlocked
    if (demonsSlain >= 3 || hasVillageChoice || hasLexicon) return 43; // +2 slack = 45 (Act III cap)
    if (demonsSlain >= 1 || hasOath || maxFrags >= 3) return 23; // +2 slack = 25 (Act II cap)
    return 8; // +2 slack = 10 (Act I cap)
  }

  function updateEffectiveDay(server) {
    const overworld = server.overworld();
    const worldDay = Math.floor(overworld.dayTime / 24000) + 1;
    const dayOffset = A.getInt(server.persistentData, 'abyssal_day_offset', 0);
    const cap = computeStoryProgressCap(server);
    const slack = 2;
    const effectiveDay = Math.max(1, Math.min(worldDay + dayOffset, cap + slack));

    const prevAct = A.getInt(server.persistentData, 'abyssal_current_act', 1);
    const newAct = A.getActForDay(effectiveDay);

    server.persistentData.putInt('abyssal_effective_day', effectiveDay);
    server.persistentData.putInt('abyssal_current_act', newAct);

    const players = server.players;
    for (let i = 0; i < players.length; i++) {
      syncPlayerActStages(players[i], newAct);
    }

    if (newAct > prevAct) {
      const actInfo = CFG.ACT_THRESHOLDS[newAct - 1];
      for (let i = 0; i < players.length; i++) {
        const p = players[i];
        p.tell(Text.of('§3§l[' + actInfo.nameVi + '] §7Bánh răng của Vực Thẳm vừa chuyển sang một chu kỳ mới...'));
        A.playSoundForPlayer(p, 'abyssal:covenant_seal', 0.85, 0.85, 0);
      }
    }
  }

  function evaluatePlayerStress(server, player, act, intensity) {
    const pdata = player.persistentData;
    const level = player.level;
    const tick = server.tickCount;

    let light = 15;
    try {
      light = player.block.light;
    } catch (e) {}

    let biomeId = '';
    try {
      biomeId = String(player.block.biomeId);
    } catch (e) {}

    let delta = 0;
    const isNight = level.isNight();
    const isUnderground = player.y < 45;
    const isDeepDark = biomeId.indexOf('deep_dark') !== -1 || biomeId.indexOf('sculk') !== -1;

    if (light <= 4) delta += 2;
    if (isUnderground && light <= 7) delta += 1;
    if (isDeepDark) delta += 2;
    if (player.health < player.maxHealth * 0.45) delta += 2;

    const lastDeath = A.getInt(pdata, 'abyssal_last_death_tick', -99999);
    if (tick - lastDeath < 6000) delta += 1;

    // Alone at night check (lightweight player list distance check)
    if (isNight) {
      let otherNear = false;
      const players = server.players;
      for (let i = 0; i < players.length; i++) {
        const other = players[i];
        if (other !== player && other.level === level && other.distanceToEntity(player) <= 32) {
          otherNear = true;
          break;
        }
      }
      if (!otherNear) delta += 1;
    }

    // Gear score check underground
    let armorPieces = 0;
    if (!player.headArmorItem.empty) armorPieces++;
    if (!player.chestArmorItem.empty) armorPieces++;
    if (!player.legsArmorItem.empty) armorPieces++;
    if (!player.feetArmorItem.empty) armorPieces++;
    if (isUnderground && armorPieces <= 1) delta += 1;

    // Calming conditions
    if (light >= 11 && !isNight && !isUnderground) {
      delta -= 3;
    } else if (light >= 11) {
      delta -= 1;
    }

    // Muted lantern oil buff halves dread gain
    const muteUntil = A.getInt(pdata, 'abyssal_mute_oil_until', 0);
    if (delta > 0 && tick < muteUntil) {
      delta = Math.max(0, Math.floor(delta * 0.5));
    }

    // Scale by intensity and act
    const mult = intensity === 'low' ? 0.5 : (intensity === 'nightmare' ? 1.6 : 1.0);
    if (delta > 0) {
      delta = Math.max(1, Math.round(delta * mult + (act >= 3 ? 1 : 0)));
    }

    const newDread = A.addDread(player, delta);

    // Heartbeat audio when dread >= 60 (every 200 ticks)
    if (newDread >= 60 && tick % 200 === 0) {
      A.playSoundForPlayer(player, 'abyssal:dread_heartbeat', 0.55 + (newDread - 60) * 0.01, 0.95, 0);
    }
  }

  PlayerEvents.loggedIn(event => {
    const player = event.player;
    initPlayerDefaults(player);
    if (event.server) {
      if (!event.server.persistentData.contains('abyssal_effective_day')) {
        updateEffectiveDay(event.server);
      }
      const act = A.getCurrentAct(event.server);
      syncPlayerActStages(player, act);
    }
  });

  EntityEvents.death(event => {
    if (!event.entity.isPlayer()) return;
    const p = event.entity;
    if (p.server) {
      p.persistentData.putInt('abyssal_last_death_tick', p.server.tickCount);
      A.addDread(p, 12);
    }
  });

  ServerEvents.tick(event => {
    const server = event.server;
    const tick = server.tickCount;

    if (tick % 200 === 0) {
      updateEffectiveDay(server);
    }

    if (tick % 100 === 0) {
      const act = A.getCurrentAct(server);
      const intensity = A.getIntensity(server);
      const players = server.players;
      for (let i = 0; i < players.length; i++) {
        evaluatePlayerStress(server, players[i], act, intensity);
      }
    }
  });

  // Director Mob Attribute Scaling on Spawn
  EntityEvents.spawned(event => {
    const entity = event.entity;
    if (!entity || !entity.isLiving() || entity.isPlayer()) return;
    if (!entity.isMonster()) return;
    const entType = String(entity.type);
    if (CFG.BOSSES[entType]) return; // Bosses keep dedicated scaling
    if (entity.persistentData.contains('abyssal_scaled')) return;
    entity.persistentData.putInt('abyssal_scaled', 1);

    const server = event.server;
    if (!server) return;
    const act = A.getCurrentAct(server);
    const intensity = A.getIntensity(server);

    let hpBonus = 0;
    let dmgBonus = 0;
    if (act === 2) { hpBonus = 0.12; dmgBonus = 0.08; }
    else if (act === 3) { hpBonus = 0.25; dmgBonus = 0.16; }
    else if (act >= 4) { hpBonus = 0.40; dmgBonus = 0.25; }

    if (intensity === 'low') {
      hpBonus *= 0.5;
      dmgBonus *= 0.5;
    } else if (intensity === 'nightmare') {
      hpBonus *= 1.6;
      dmgBonus *= 1.5;
    }

    // Nearest player dread check
    const nearest = entity.level.getNearestPlayer(entity, 48);
    if (nearest && A.getDread(nearest) >= 60) {
      hpBonus += 0.10;
      dmgBonus += 0.10;
    }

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
})();
