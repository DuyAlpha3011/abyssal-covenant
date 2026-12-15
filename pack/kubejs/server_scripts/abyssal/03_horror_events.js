// priority: 40
// Abyssal Covenant — Horror Events Engine (16 non-destructive psychological horror events)

(function () {
  const A = global.Abyssal;
  const CFG = global.AbyssalCfg;

  // Safe restore queue for temporary torch flickering
  if (!global.AbyssalPendingRestores) {
    global.AbyssalPendingRestores = [];
  }

  function restoreAllPendingBlocks(server) {
    const queue = global.AbyssalPendingRestores;
    if (!queue || queue.length === 0) return;
    while (queue.length > 0) {
      const entry = queue.pop();
      try {
        const level = server.getLevel(entry.dim);
        if (level) {
          const blk = level.getBlock(entry.x, entry.y, entry.z);
          if (blk && String(blk.id) === 'minecraft:air') {
            blk.set(entry.id, entry.props || {});
          }
        }
      } catch (e) {}
    }
  }

  ServerEvents.unloaded(event => {
    restoreAllPendingBlocks(event.server);
  });

  function pickWhisper(act, dread) {
    const list = (CFG.whispers && CFG.whispers.whispers) || [];
    const candidates = [];
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      if ((w.act || 1) <= act && (w.min_dread || 0) <= dread) {
        candidates.push(w);
      }
    }
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function spawnBedsideNote(player, act) {
    const lines = [
      'Đừng ngủ quay lưng lại phía cửa sổ.',
      'Chúng tôi đã đếm nhịp thở của ngươi. Còn thiếu một nhịp.',
      'Tên của ngươi không có trong sổ sách của ngôi làng này.',
      'Bánh răng bên dưới đang chờ ngươi thức dậy.'
    ];
    const line = lines[Math.floor(Math.random() * lines.length)];
    const book = Item.of('minecraft:written_book', {
      title: 'Mảnh Giấy Bên Gối',
      author: '???',
      resolved: 1,
      pages: [
        JSON.stringify([
          { text: 'vael-zero dhal\n\n', font: 'abyssal:vaelith', color: 'dark_red' },
          { text: line + '\n\n(Hồi ' + act + ')', color: 'black' }
        ])
      ]
    });
    player.give(book);
  }

  // 16 distinct horror event handlers
  const HORROR_EVENTS = {
    whisper_vaelith: (server, player, act, dread) => {
      const w = pickWhisper(act, dread);
      const vael = w ? w.vaelith : 'na-vael kal';
      A.sendVaelithWhisper(player, null, vael, 'dark_aqua');
      A.playSoundForPlayer(player, 'abyssal:whisper_act' + act, 0.75, 0.95, 2.5);
      return true;
    },

    whisper_vi: (server, player, act, dread) => {
      const w = pickWhisper(act, dread);
      const vi = w ? (w.text_vi || w.vi) : 'Có thứ gì đó vừa đi ngang qua sau lưng ngươi.';
      const vael = w ? w.vaelith : 'dhal-or crel';
      A.sendVaelithWhisper(player, vi, vael, 'gray');
      A.playSoundForPlayer(player, 'abyssal:whisper_act' + act, 0.85, 0.9, 2.5);
      return true;
    },

    footsteps_behind: (server, player) => {
      for (let step = 0; step < 4; step++) {
        server.scheduleInTicks(step * 10, () => {
          if (player.isAlive()) {
            A.playSoundForPlayer(player, 'abyssal:ambient_footstep', 0.55 + step * 0.1, 0.9, 3.5 - step * 0.7);
          }
        });
      }
      return true;
    },

    breathing_behind: (server, player, act) => {
      A.playSoundForPlayer(player, 'abyssal:ambient_breathing', 0.95, 0.85, 1.2);
      player.potionEffects.add('minecraft:slowness', 30, 0, false, false);
      A.addDread(player, 4);
      return true;
    },

    door_toggle: (server, player) => {
      const level = player.level;
      const px = Math.floor(player.x);
      const py = Math.floor(player.y);
      const pz = Math.floor(player.z);
      for (let attempt = 0; attempt < 24; attempt++) {
        const dx = Math.floor(Math.random() * 19) - 9;
        const dy = Math.floor(Math.random() * 5) - 2;
        const dz = Math.floor(Math.random() * 19) - 9;
        if (Math.abs(dx) < 3 && Math.abs(dz) < 3) continue;
        const blk = level.getBlock(px + dx, py + dy, pz + dz);
        const bid = String(blk.id);
        if ((bid.indexOf('_door') !== -1 || bid.indexOf('_trapdoor') !== -1) && bid.indexOf('iron') === -1) {
          const props = blk.properties;
          const isOpen = String(props.open) === 'true';
          blk.set(bid, Object.assign({}, props, { open: isOpen ? 'false' : 'true' }));
          A.playSoundForPlayer(player, 'minecraft:block.wooden_door.open', 0.5, 0.65, 0);
          return true;
        }
      }
      return false;
    },

    torch_flicker: (server, player) => {
      const level = player.level;
      const dim = String(level.dimension);
      const px = Math.floor(player.x);
      const py = Math.floor(player.y);
      const pz = Math.floor(player.z);
      for (let attempt = 0; attempt < 24; attempt++) {
        const dx = Math.floor(Math.random() * 17) - 8;
        const dy = Math.floor(Math.random() * 5) - 2;
        const dz = Math.floor(Math.random() * 17) - 8;
        const tx = px + dx, ty = py + dy, tz = pz + dz;
        const blk = level.getBlock(tx, ty, tz);
        const bid = String(blk.id);
        if (bid === 'minecraft:torch' || bid === 'minecraft:wall_torch') {
          const savedProps = Object.assign({}, blk.properties);
          blk.set('minecraft:air');
          A.playSoundForPlayer(player, 'minecraft:block.fire.extinguish', 0.4, 1.3, 0);
          global.AbyssalPendingRestores.push({ dim: dim, x: tx, y: ty, z: tz, id: bid, props: savedProps });
          server.scheduleInTicks(35 + Math.floor(Math.random() * 25), () => {
            try {
              const lvl = server.getLevel(dim);
              if (lvl) {
                const target = lvl.getBlock(tx, ty, tz);
                if (target && String(target.id) === 'minecraft:air') {
                  target.set(bid, savedProps);
                }
              }
            } catch (e) {}
            const q = global.AbyssalPendingRestores;
            for (let k = q.length - 1; k >= 0; k--) {
              if (q[k].x === tx && q[k].y === ty && q[k].z === tz && q[k].dim === dim) {
                q.splice(k, 1);
              }
            }
          });
          return true;
        }
      }
      return false;
    },

    name_spoken: (server, player, act) => {
      A.sendVaelithWhisper(
        player,
        player.username + '... ngươi nghĩ mình có thể trốn khỏi bản khế ước sao?',
        'na-vael ' + A.sanitizeVaelith(player.username),
        'dark_red'
      );
      A.playSoundForPlayer(player, 'abyssal:whisper_act' + act, 0.9, 0.85, 2.0);
      return true;
    },

    fake_player_join: (server, player) => {
      const ghosts = ['Vessel_0', 'Kẻ_Quan_Sát', 'Vael_Khor'];
      const g = ghosts[Math.floor(Math.random() * ghosts.length)];
      player.tell(Text.of('§e' + g + ' joined the game'));
      server.scheduleInTicks(90, () => {
        if (player.isAlive()) {
          player.tell(Text.of('§7<' + g + '> Đừng quay lại.'));
          A.playSoundForPlayer(player, 'abyssal:dread_sting', 0.55, 1.0, 2.5);
        }
      });
      return true;
    },

    object_shift: (server, player) => {
      const level = player.level;
      const box = AABB.of(player.x - 8, player.y - 4, player.z - 8, player.x + 8, player.y + 4, player.z + 8);
      const entities = level.getEntitiesWithin(box);
      for (let i = 0; i < entities.length; i++) {
        const ent = entities[i];
        const etype = String(ent.type);
        if (etype === 'minecraft:item' || etype === 'minecraft:armor_stand') {
          ent.setPosition(ent.x + (Math.random() - 0.5) * 0.6, ent.y, ent.z + (Math.random() - 0.5) * 0.6);
          A.playSoundForPlayer(player, 'minecraft:block.wood.step', 0.4, 0.6, 0);
          return true;
        }
      }
      return false;
    },

    sleep_interruption: (server, player, act) => {
      if (!player.level.isNight()) return false;
      A.playSoundForPlayer(player, 'abyssal:dread_sting', 0.8, 0.85, 1.5);
      spawnBedsideNote(player, act);
      player.tell(Text.of('§5Có tiếng giấy sột soạt ngay cạnh chỗ ngươi vừa nằm xuống...'));
      A.addDread(player, 6);
      return true;
    },

    echo_silhouette: (server, player) => {
      const level = player.level;
      const yawRad = (player.yRot * Math.PI) / 180.0;
      const sx = player.x - Math.sin(yawRad) * 9;
      const sz = player.z + Math.cos(yawRad) * 9;
      const sy = Math.floor(player.y);
      const stand = level.createEntity('minecraft:armor_stand');
      if (!stand) return false;
      stand.setPosition(sx, sy, sz);
      stand.customName = Text.of('§8Dư Ảnh');
      stand.customNameVisible = true;
      stand.noGravity = true;
      stand.invulnerable = true;
      stand.spawn();
      A.playSoundForPlayer(player, 'abyssal:dread_sting', 0.65, 0.8, 0);
      server.scheduleInTicks(50, () => {
        try {
          if (stand && stand.isAlive()) {
            server.runCommandSilent('particle minecraft:large_smoke ' + sx.toFixed(1) + ' ' + (sy + 1) + ' ' + sz.toFixed(1) + ' 0.3 0.6 0.3 0.02 12');
            stand.discard();
          }
        } catch (e) {}
      });
      return true;
    },

    darkness_pulse: (server, player) => {
      player.potionEffects.add('minecraft:darkness', 90, 0, false, false);
      A.playSoundForPlayer(player, 'abyssal:dread_sting', 0.85, 0.75, 0);
      A.addDread(player, 5);
      return true;
    },

    engine_echo: (server, player) => {
      A.playSoundForPlayer(player, 'abyssal:engine_tick', 0.75, 0.85, 0);
      server.scheduleInTicks(25, () => {
        if (player.isAlive()) {
          A.playSoundForPlayer(player, 'abyssal:distant_bell', 0.65, 0.85, 6.0);
        }
      });
      player.displayClientMessage(Text.of('§3§oTừ sâu dưới lòng đất, một bánh răng khổng lồ khẽ nhích...'), true);
      return true;
    },

    cave_echo_mine: (server, player) => {
      if (player.y >= 48) return false;
      for (let i = 0; i < 3; i++) {
        server.scheduleInTicks(i * 14, () => {
          if (player.isAlive()) {
            A.playSoundForPlayer(player, 'minecraft:block.stone.break', 0.4, 0.8, 7.0);
          }
        });
      }
      return true;
    },

    villager_chill: (server, player) => {
      const level = player.level;
      const box = AABB.of(player.x - 10, player.y - 3, player.z - 10, player.x + 10, player.y + 3, player.z + 10);
      const ents = level.getEntitiesWithin(box);
      for (let i = 0; i < ents.length; i++) {
        const e = ents[i];
        const t = String(e.type);
        if (t.indexOf('villager') !== -1) {
          const lines = [
            '§7[Dân làng] §o"...Sao mắt bạn hôm nay trống rỗng thế?"',
            '§7[Dân làng] §o"...Bạn có nghe thấy tiếng đếm dưới nền nhà không?"',
            '§7[Dân làng] §o"...Đừng nhắc tên bảy vị thần lúc nửa đêm."'
          ];
          player.tell(Text.of(lines[Math.floor(Math.random() * lines.length)]));
          return true;
        }
      }
      return false;
    },

    item_omen: (server, player) => {
      A.playSoundForPlayer(player, 'abyssal:vaelith_chant_short', 0.6, 0.9, 0);
      player.displayClientMessage(Text.of('vael-zero qor-mir').font('abyssal:vaelith').color('dark_aqua'), true);
      return true;
    }
  };

  const EVENT_KEYS = Object.keys(HORROR_EVENTS);

  function triggerRandomHorror(server, player, forcedName) {
    const act = A.getCurrentAct(server);
    const dread = A.getDread(player);
    if (forcedName && HORROR_EVENTS[forcedName]) {
      return HORROR_EVENTS[forcedName](server, player, act, dread);
    }

    // Weight pool by Act / Dread / Location
    const pool = ['whisper_vaelith', 'footsteps_behind', 'torch_flicker', 'door_toggle', 'item_omen', 'cave_echo_mine', 'villager_chill', 'object_shift'];
    if (act >= 2 || dread >= 25) {
      pool.push('whisper_vi', 'breathing_behind', 'name_spoken', 'darkness_pulse', 'engine_echo');
    }
    if (act >= 2 && dread >= 40) {
      pool.push('echo_silhouette', 'sleep_interruption');
    }
    if (act >= 2 && dread >= 55) {
      pool.push('fake_player_join');
    }

    // Try up to 3 picks in case contextual check returns false (e.g., no doors nearby)
    for (let t = 0; t < 3; t++) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (HORROR_EVENTS[pick](server, player, act, dread)) {
        return pick;
      }
    }
    HORROR_EVENTS.whisper_vaelith(server, player, act, dread);
    return 'whisper_vaelith';
  }

  // Expose for /abyssal trigger_horror command
  global.AbyssalHorror = {
    keys: EVENT_KEYS,
    trigger: triggerRandomHorror
  };

  // Throttled Horror Loop (every 80 ticks)
  ServerEvents.tick(event => {
    const server = event.server;
    const tick = server.tickCount;
    if (tick % 80 !== 0) return;

    const intensity = A.getIntensity(server);
    const baseCooldown = intensity === 'low' ? 2400 : (intensity === 'nightmare' ? 700 : 1400);
    const players = server.players;

    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (p.isCreative() || p.isSpectator()) continue;
      const pdata = p.persistentData;
      const last = A.getInt(pdata, 'abyssal_last_horror_tick', 0);
      const dread = A.getDread(p);
      const muteActive = tick < A.getInt(pdata, 'abyssal_mute_oil_until', 0);
      const effectiveCd = Math.max(400, (baseCooldown - dread * 6) * (muteActive ? 2 : 1));

      if (tick - last < effectiveCd) continue;

      let light = 15;
      try { light = p.block.light; } catch (e) {}
      const eerie = light <= 7 || p.level.isNight() || p.y < 48 || dread >= 35;
      const chance = eerie ? 0.35 + dread * 0.004 : 0.08;
      if (Math.random() < chance) {
        pdata.putInt('abyssal_last_horror_tick', tick);
        triggerRandomHorror(server, p, null);
      }
    }
  });

  // Bed interaction sleep interruption at high dread
  BlockEvents.rightClicked(event => {
    const player = event.player;
    if (!player || player.level.isClientSide()) return;
    if (!event.block.hasTag('minecraft:beds')) return;
    const dread = A.getDread(player);
    if (dread >= 50 && player.level.isNight() && Math.random() < 0.45) {
      event.cancel();
      HORROR_EVENTS.sleep_interruption(player.server, player, A.getCurrentAct(player.server));
    }
  });
})();
