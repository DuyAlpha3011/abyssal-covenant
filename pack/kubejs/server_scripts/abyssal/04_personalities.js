// priority: 40
// Abyssal Covenant — Monster Temperaments & Ars Goetia Boss Personalities

(function () {
  const A = global.Abyssal;
  const CFG = global.AbyssalCfg;

  const TEMPERAMENTS = ['cowardly', 'vengeful', 'curious_stalker', 'mournful', 'zealot', 'silent_predator'];

  const TYPE_TEMPERAMENT_MAP = {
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

  function pickTemperament(entType) {
    if (TYPE_TEMPERAMENT_MAP[entType] && Math.random() < 0.75) {
      return TYPE_TEMPERAMENT_MAP[entType];
    }
    return TEMPERAMENTS[Math.floor(Math.random() * TEMPERAMENTS.length)];
  }

  function pickMonsterLine(tempKey, act) {
    const tdata = CFG.monsterLines && CFG.monsterLines.temperaments && CFG.monsterLines.temperaments[tempKey];
    if (!tdata) return null;
    const pool = act >= 3 ? (tdata.act_3_4_lines || tdata.act_1_2_lines) : (tdata.act_1_2_lines || tdata.act_3_4_lines);
    if (!pool || pool.length === 0) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function findBossLineEntry(demonKey) {
    const bosses = CFG.bossLines && CFG.bossLines.bosses;
    if (!bosses) return {};
    if (Array.isArray(bosses)) {
      for (let i = 0; i < bosses.length; i++) {
        if (bosses[i].demonKey === demonKey) return bosses[i];
      }
      return {};
    }
    return bosses[demonKey] || {};
  }

  function extractBossLine(entry, phase, hasLexicon) {
    if (!entry) return null;
    if (phase === 'taunt') {
      if (hasLexicon && entry.post_lexicon_vi) {
        return { vi: entry.post_lexicon_vi, vaelith: '' };
      }
      if (Array.isArray(entry.taunts) && entry.taunts.length > 0) {
        const t = entry.taunts[Math.floor(Math.random() * entry.taunts.length)];
        return { vi: t.text_vi || t.vi || '', vaelith: t.vaelith || '' };
      }
    }
    const vi = entry[phase + '_vi'] ||
      (entry[phase] && (entry[phase].text_vi || entry[phase].vi)) || '';
    const vael = entry[phase + '_vaelith'] ||
      (entry[phase] && entry[phase].vaelith) || '';
    return { vi: vi, vaelith: vael };
  }

  function broadcastBossLine(entity, bossDef, phase) {
    const entry = findBossLineEntry(bossDef.key);
    const players = entity.level.players;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (p.distanceToEntity(entity) <= 64) {
        const line = extractBossLine(entry, phase, p.stages.has('abyssal_lexicon_unlocked'));
        if (!line) continue;
        if (line.vi) {
          p.tell(Text.of('§4[' + bossDef.name + ' — ' + bossDef.rank + '] §f' + line.vi));
        }
        if (line.vaelith) {
          p.tell(Text.of(A.sanitizeVaelith(line.vaelith)).font('abyssal:vaelith').color('dark_aqua'));
        }
      }
    }
  }

  // Assign temperament on monster spawn
  EntityEvents.spawned(event => {
    const entity = event.entity;
    if (!entity || !entity.isLiving() || entity.isPlayer() || !entity.isMonster()) return;
    const entType = String(entity.type);
    if (CFG.BOSSES[entType]) return;
    if (!entity.persistentData.contains('abyssal_temperament')) {
      entity.persistentData.putString('abyssal_temperament', pickTemperament(entType));
    }
  });

  // Throttled temperament behavior (every 60 ticks, max 8 mobs per player)
  ServerEvents.tick(event => {
    const server = event.server;
    const tick = server.tickCount;
    if (tick % 60 !== 0) return;

    const act = A.getCurrentAct(server);
    const players = server.players;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (p.isSpectator()) continue;
      const box = AABB.of(p.x - 18, p.y - 8, p.z - 18, p.x + 18, p.y + 8, p.z + 18);
      const nearby = p.level.getEntitiesWithin(box);
      let processed = 0;
      for (let j = 0; j < nearby.length && processed < 8; j++) {
        const mob = nearby[j];
        if (!mob || !mob.isLiving() || !mob.isMonster()) continue;
        if (!mob.persistentData.contains('abyssal_temperament')) continue;
        processed++;

        const temp = mob.persistentData.getString('abyssal_temperament');
        const hpRatio = mob.health / Math.max(1, mob.maxHealth);
        const lastSpeak = A.getInt(mob.persistentData, 'abyssal_last_speak', -9999);
        const canSpeak = (tick - lastSpeak) > 360;

        if (temp === 'cowardly' && hpRatio < 0.35) {
          mob.potionEffects.add('minecraft:speed', 45, 1, false, false);
          if (canSpeak && Math.random() < 0.45) {
            mob.persistentData.putInt('abyssal_last_speak', tick);
            const line = pickMonsterLine('cowardly', act);
            if (line) p.tell(Text.of('§7[Sinh vật hoảng loạn] §o"' + line + '"'));
          }
        } else if (temp === 'vengeful' && hpRatio < 0.5) {
          mob.potionEffects.add('minecraft:strength', 65, 0, false, false);
          if (canSpeak && Math.random() < 0.35) {
            mob.persistentData.putInt('abyssal_last_speak', tick);
            const line = pickMonsterLine('vengeful', act);
            if (line) p.tell(Text.of('§c[Sinh vật phẫn nộ] §o"' + line + '"'));
          }
        } else if ((temp === 'curious_stalker' || temp === 'silent_predator') && canSpeak && Math.random() < 0.12) {
          mob.persistentData.putInt('abyssal_last_speak', tick);
          const line = pickMonsterLine(temp, act);
          if (line) p.tell(Text.of('§8[...] §o"' + line + '"'));
        }
      }
    }
  });

  // Hurt hooks: boss intro/phase 2 + mournful/zealot monster reactions
  EntityEvents.hurt(event => {
    const entity = event.entity;
    if (!entity || !entity.isLiving()) return;
    const entType = String(entity.type);
    const bossDef = CFG.BOSSES[entType];

    if (bossDef) {
      if (!entity.persistentData.contains('abyssal_intro_shown')) {
        entity.persistentData.putInt('abyssal_intro_shown', 1);
        broadcastBossLine(entity, bossDef, 'intro');
        const players = entity.level.players;
        for (let i = 0; i < players.length; i++) {
          if (players[i].distanceToEntity(entity) <= 64) {
            A.playSoundForPlayer(players[i], bossDef.sound, 1.0, 0.95, 0);
          }
        }
      } else if (!entity.persistentData.contains('abyssal_phase2_shown') && entity.health <= entity.maxHealth * 0.55) {
        entity.persistentData.putInt('abyssal_phase2_shown', 1);
        broadcastBossLine(entity, bossDef, 'taunt');
        // Dantalion reads player's past choices
        if (bossDef.key === 'dantalion' && event.source && event.source.player) {
          const attacker = event.source.player;
          if (attacker.stages.has('abyssal_choice_covenant_oath_profane')) {
            attacker.tell(Text.of('§5[Dantalion] §o"Ta thấy dấu ấn phỉ báng trong tim ngươi..."'));
          } else if (A.getKarma(attacker) < -20) {
            attacker.tell(Text.of('§5[Dantalion] §o"Máu trên tay ngươi nặng hơn cả vương miện của ta."'));
          }
        }
      }
      return;
    }

    // Non-boss personality reaction on hurt
    const server = entity.server;
    if (!server) return;
    const temp = entity.persistentData.contains('abyssal_temperament')
      ? entity.persistentData.getString('abyssal_temperament')
      : '';
    if (!temp) return;

    const attacker = event.source && event.source.player;
    if (!attacker) return;
    const tick = server.tickCount;
    const lastSpeak = A.getInt(entity.persistentData, 'abyssal_last_speak', -9999);
    if (tick - lastSpeak > 240 && Math.random() < 0.25) {
      entity.persistentData.putInt('abyssal_last_speak', tick);
      const line = pickMonsterLine(temp, A.getCurrentAct(server));
      if (line) {
        attacker.tell(Text.of('§7[Tiếng vọng] §o"' + line + '"'));
      }
      if (temp === 'mournful') {
        attacker.potionEffects.add('minecraft:slowness', 40, 0, false, false);
      } else if (temp === 'zealot') {
        entity.potionEffects.add('minecraft:resistance', 50, 0, false, false);
      }
    }
  });

  // Boss death: stages, advancements, seal shards, day pacing boost
  EntityEvents.death(event => {
    const entity = event.entity;
    if (!entity || !entity.isLiving()) return;
    const entType = String(entity.type);
    const bossDef = CFG.BOSSES[entType];
    const server = entity.server;
    if (!bossDef || !server) return;

    broadcastBossLine(entity, bossDef, 'death');

    // Drop seal shards & story relics at boss position
    try {
      entity.block.popItem(Item.of('abyssal:abyssal_seal_shard', bossDef.shards || 1));
      if (bossDef.key === 'malphas') {
        entity.block.popItem(Item.of('abyssal:vessel_zero_tag', 1));
      } else if (bossDef.key === 'stolas') {
        entity.block.popItem(Item.of('abyssal:true_lexicon', 1));
      } else if (bossDef.key === 'bael' || bossDef.key === 'belial') {
        entity.block.popItem(Item.of('abyssal:ash_memory_scroll', 1));
      }
    } catch (e) {}

    // Advance effective day offset & demon slain count
    A.addInt(server.persistentData, 'abyssal_day_offset', bossDef.dayBoost || 2, -30, 120, 0);
    A.incServerFlag(server, 'demons_slain_count', 1);

    const players = entity.level.players;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (p.distanceToEntity(entity) <= 64) {
        A.grantStageAndAdv(p, 'abyssal_boss_' + bossDef.key + '_slain', 'boss_' + bossDef.key + '_slain');
        A.playSoundForPlayer(p, 'abyssal:covenant_seal', 0.9, 0.9, 0);
      }
    }
  });
})();
