// priority: 50
// Abyssal Covenant — Psychological Horror Events Engine (CONTRACT v2.0.0)
// 16 non-destructive horror events; respects Yara death (no dreams/whispers),
// Wren death (no underground gear sound), Core broken (silence), and Spirit translation tiers.

(function () {
  var A = global.Abyssal;
  var CFG = global.AbyssalCfg;

  if (!global.AbyssalPendingRestores) {
    global.AbyssalPendingRestores = [];
  }

  function restoreAllPendingBlocks(server) {
    var queue = global.AbyssalPendingRestores;
    if (!queue || queue.length === 0) return;
    while (queue.length > 0) {
      var entry = queue.pop();
      try {
        var level = server.getLevel(entry.dim);
        if (level) {
          var blk = level.getBlock(entry.x, entry.y, entry.z);
          if (blk && String(blk.id) === 'minecraft:air') {
            blk.set(entry.id, entry.props || {});
          }
        }
      } catch (e) {}
    }
  }

  ServerEvents.unloaded(function (event) {
    restoreAllPendingBlocks(event.server);
  });

  // Minimum 10-minute (12000 ticks) global whisper cooldown per player — ZERO chat spam!
  var WHISPER_COOLDOWN_TICKS = 12000;

  function getHeardWhisperMap(player) {
    var pdata = player.persistentData;
    if (!pdata.contains('abyssal_heard_whispers_json')) return {};
    try {
      var parsed = JSON.parse(String(pdata.getString('abyssal_heard_whispers_json')));
      if (parsed && typeof parsed === 'object') return parsed;
    } catch (e) {}
    return {};
  }

  function markWhisperHeard(player, id) {
    if (!id) return;
    var map = getHeardWhisperMap(player);
    map[id] = 1;
    player.persistentData.putString('abyssal_heard_whispers_json', JSON.stringify(map));
  }

  function isNearSite(server, player, siteKey, dist) {
    var site = A.getSite(server, siteKey);
    if (!site || String(player.level.dimension) !== site.dim) return false;
    var dx = player.x - site.x;
    var dz = player.z - site.z;
    return (dx * dx + dz * dz) <= dist * dist;
  }

  // Classify player's current dark-fantasy context so whispers NEVER clash with biome/location
  function detectPlayerWhisperContexts(server, player, dread) {
    var ctx = {};
    var biome = '';
    try { biome = String(player.block.biomeId).toLowerCase(); } catch (e) {}
    var light = 15;
    try { light = player.block.light; } catch (e) {}
    var isNewMoonNight = player.level.isNight() && server.overworld().moonPhase === 4;

    if (isNearSite(server, player, 'crypt', 36) || isNewMoonNight) ctx.crypt = true;
    if ((player.y <= 0 && light <= 3) || isNearSite(server, player, 'core', 44)) ctx.deep = true;
    if (biome.indexOf('ocean') !== -1 || biome.indexOf('beach') !== -1 || biome.indexOf('shore') !== -1 ||
        isNearSite(server, player, 'dock', 52)) {
      ctx.sea = true;
    }
    if (biome.indexOf('snow') !== -1 || biome.indexOf('frozen') !== -1 || biome.indexOf('ice') !== -1 ||
        biome.indexOf('grove') !== -1 || isNearSite(server, player, 'ines_hut', 52)) {
      ctx.snow = true;
    }
    if (biome.indexOf('desert') !== -1 || biome.indexOf('badlands') !== -1 ||
        isNearSite(server, player, 'village', 52)) {
      ctx.village_chapel = true;
    }
    if (player.health <= 6.0 || (dread >= 65 && light <= 4)) {
      ctx.crisis = true;
    }
    return ctx;
  }

  // Match whisper text strictly to its biome/location theme (never snow whisper in desert, never sand whisper in snow!)
  function murmurMatchesContext(w, ctx) {
    var txt = String(w.text_vi || w.vi || '').toLowerCase();
    if (txt.indexOf('tuyết') !== -1 || txt.indexOf('băng') !== -1 || txt.indexOf('lạnh') !== -1) {
      return !!ctx.snow;
    }
    if (txt.indexOf('sóng') !== -1 || txt.indexOf('biển') !== -1 || txt.indexOf('muối') !== -1) {
      return !!ctx.sea;
    }
    if (txt.indexOf('cát') !== -1 || txt.indexOf('chuông') !== -1 || txt.indexOf('bánh mì') !== -1 || txt.indexOf('giếng') !== -1) {
      return !!ctx.village_chapel;
    }
    if (txt.indexOf('cuốc') !== -1 || txt.indexOf('vách đá') !== -1 || txt.indexOf('hầm sâu') !== -1 ||
        txt.indexOf('trong hang') !== -1 || txt.indexOf('bánh răng') !== -1 || txt.indexOf('lòng núi') !== -1) {
      return !!ctx.deep;
    }
    if (txt.indexOf('trăng') !== -1 || txt.indexOf('vòng tròn') !== -1 || txt.indexOf('sợi chỉ') !== -1 ||
        txt.indexOf('ngòi bút') !== -1 || txt.indexOf('tên ngươi') !== -1) {
      return !!(ctx.crypt || ctx.deep || ctx.crisis);
    }
    return !!(ctx.crypt || ctx.deep || ctx.crisis || ctx.milestone);
  }

  function pickContextualMurmur(player, act, dread, ctx) {
    var list = (CFG.whispers && (CFG.whispers.murmurs || CFG.whispers.whispers)) || [];
    var heard = getHeardWhisperMap(player);
    var candidates = [];
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      var wid = String(w.id || ('m_' + i));
      if (heard[wid]) continue; // Never repeat an already-heard whisper!
      if ((w.act || 1) <= act && (w.min_dread || 0) <= dread && murmurMatchesContext(w, ctx)) {
        candidates.push({ id: wid, entry: w });
      }
    }
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function pickContextualVoice(player, act) {
    var list = (CFG.whispers && CFG.whispers.voices) || [];
    var heard = getHeardWhisperMap(player);
    var candidates = [];
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      var vid = String(v.id || ('v_' + i));
      if (heard[vid]) continue; // Never repeat an already-heard voice!
      if ((v.act || 1) <= act) candidates.push({ id: vid, entry: v });
    }
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function canPlayerHearWhisper(server, player, bypassCooldown) {
    if (!player || !player.isAlive() || player.isCreative() || player.isSpectator()) return false;
    if (A.isCoreBroken(server)) return false;
    if (A.getVesselState(server, 'yara').true_dead === 1) return false;
    if (!bypassCooldown) {
      var last = A.getLong(player.persistentData, 'abyssal_last_whisper_tick', -999999);
      if (server.tickCount - last < WHISPER_COOLDOWN_TICKS) return false;
    }
    return true;
  }

  function getPlayerTranslationLevel(player) {
    if (player.stages.has('abyssal_spirit_lhen')) return 6;
    if (player.stages.has('abyssal_spirit_sael')) return 2;
    if (player.stages.has('abyssal_spirit_uun')) return 1;
    return 0;
  }

  function spawnBedsideNote(player, act) {
    var lines = [
      'Đừng ngủ quay lưng lại phía cửa sổ.',
      'Chúng tôi đã đếm nhịp thở của ngươi. Còn thiếu một nhịp.',
      'Trên tường hầm mộ có bảy nhóm vạch. Đừng đếm nhóm thứ tám.',
      'Chuông làng tự rung khi ngươi đi qua.'
    ];
    var line = lines[Math.floor(Math.random() * lines.length)];
    var book = Item.of('minecraft:written_book', {
      title: 'Mảnh Giấy Bên Gối',
      author: '???',
      resolved: 1,
      pages: [
        JSON.stringify([
          { text: 'vael-oth na-ael\n\n', font: 'abyssal:vaelith', color: 'dark_red' },
          { text: line + '\n\n(Hồi ' + act + ')', color: 'black' }
        ])
      ]
    });
    player.give(book);
  }

  var HORROR_EVENTS = {
    whisper_vaelith: function (server, player, act, dread, bypassCd) {
      if (!canPlayerHearWhisper(server, player, bypassCd)) return false;
      var picked = pickContextualVoice(player, act);
      if (!picked) return false;
      var v = picked.entry;
      var vael = v ? v.vaelith : 'rel zero, rel';
      var transLvl = getPlayerTranslationLevel(player);
      var translated = (v && v.true_vi && transLvl > 0) ? A.partialTranslate(v.true_vi, transLvl) : null;
      markWhisperHeard(player, picked.id);
      A.sendVaelithWhisper(player, translated, vael, 'dark_aqua');
      A.playSoundForPlayer(player, 'abyssal:whisper_act' + act, 0.72, 0.95, 2.5);
      player.persistentData.putLong('abyssal_last_whisper_tick', server.tickCount);
      return true;
    },

    whisper_vi: function (server, player, act, dread, bypassCd, extraCtx) {
      if (!canPlayerHearWhisper(server, player, bypassCd)) return false;
      var ctx = detectPlayerWhisperContexts(server, player, dread);
      if (extraCtx) ctx[extraCtx] = true;
      if (Object.keys(ctx).length === 0) return false;
      var picked = pickContextualMurmur(player, act, dread, ctx);
      if (!picked) return false;
      var vi = picked.entry.text_vi || picked.entry.vi;
      markWhisperHeard(player, picked.id);
      A.sendVaelithWhisper(player, vi, null, 'gray');
      A.playSoundForPlayer(player, 'abyssal:whisper_act' + act, 0.8, 0.9, 2.5);
      player.persistentData.putLong('abyssal_last_whisper_tick', server.tickCount);
      return true;
    },

    footsteps_behind: function (server, player) {
      for (var step = 0; step < 4; step++) {
        (function (s) {
          server.scheduleInTicks(s * 10, function () {
            if (player.isAlive()) {
              A.playSoundForPlayer(player, 'abyssal:ambient_footstep', 0.55 + s * 0.1, 0.9, 3.5 - s * 0.7);
            }
          });
        })(step);
      }
      return true;
    },

    breathing_behind: function (server, player) {
      A.playSoundForPlayer(player, 'abyssal:ambient_breathing', 0.95, 0.85, 1.2);
      player.potionEffects.add('minecraft:slowness', 30, 0, false, false);
      A.addDread(player, 4);
      return true;
    },

    door_toggle: function (server, player) {
      var level = player.level;
      var px = Math.floor(player.x);
      var py = Math.floor(player.y);
      var pz = Math.floor(player.z);
      for (var attempt = 0; attempt < 24; attempt++) {
        var dx = Math.floor(Math.random() * 19) - 9;
        var dy = Math.floor(Math.random() * 5) - 2;
        var dz = Math.floor(Math.random() * 19) - 9;
        if (Math.abs(dx) < 3 && Math.abs(dz) < 3) continue;
        var blk = level.getBlock(px + dx, py + dy, pz + dz);
        var bid = String(blk.id);
        if ((bid.indexOf('_door') !== -1 || bid.indexOf('_trapdoor') !== -1) && bid.indexOf('iron') === -1 && bid.indexOf('seal_door') === -1) {
          var props = blk.properties;
          var isOpen = String(props.open) === 'true';
          blk.set(bid, Object.assign({}, props, { open: isOpen ? 'false' : 'true' }));
          A.playSoundForPlayer(player, 'minecraft:block.wooden_door.open', 0.5, 0.65, 0);
          return true;
        }
      }
      return false;
    },

    torch_flicker: function (server, player) {
      var level = player.level;
      var dim = String(level.dimension);
      var px = Math.floor(player.x);
      var py = Math.floor(player.y);
      var pz = Math.floor(player.z);
      for (var attempt = 0; attempt < 24; attempt++) {
        var dx = Math.floor(Math.random() * 17) - 8;
        var dy = Math.floor(Math.random() * 5) - 2;
        var dz = Math.floor(Math.random() * 17) - 8;
        var tx = px + dx, ty = py + dy, tz = pz + dz;
        var blk = level.getBlock(tx, ty, tz);
        var bid = String(blk.id);
        if (bid === 'minecraft:torch' || bid === 'minecraft:wall_torch') {
          var savedProps = Object.assign({}, blk.properties);
          blk.set('minecraft:air');
          A.playSoundForPlayer(player, 'minecraft:block.fire.extinguish', 0.4, 1.3, 0);
          global.AbyssalPendingRestores.push({ dim: dim, x: tx, y: ty, z: tz, id: bid, props: savedProps });
          (function (d, x, y, z, b, p) {
            server.scheduleInTicks(35 + Math.floor(Math.random() * 25), function () {
              try {
                var lvl = server.getLevel(d);
                if (lvl) {
                  var target = lvl.getBlock(x, y, z);
                  if (target && String(target.id) === 'minecraft:air') {
                    target.set(b, p);
                  }
                }
              } catch (e) {}
              var q = global.AbyssalPendingRestores;
              for (var k = q.length - 1; k >= 0; k--) {
                if (q[k].x === x && q[k].y === y && q[k].z === z && q[k].dim === d) {
                  q.splice(k, 1);
                }
              }
            });
          })(dim, tx, ty, tz, bid, savedProps);
          return true;
        }
      }
      return false;
    },

    name_spoken: function (server, player, act) {
      if (A.getVesselState(server, 'yara').true_dead === 1) return false;
      // Never says full player name — uses {name_cut} (CONTRACT v2 §18)
      A.sendVaelithWhisper(
        player,
        '{name_cut}... cổ họng ngươi vẫn còn khóa phải không?',
        'kal zero, urn',
        'dark_red'
      );
      A.playSoundForPlayer(player, 'abyssal:whisper_act' + act, 0.9, 0.85, 2.0);
      return true;
    },

    fake_player_join: function (server, player) {
      var ghosts = ['Mảnh_Thứ_Năm', 'Người_Trông_Mộ', 'Vael_Khor'];
      var g = ghosts[Math.floor(Math.random() * ghosts.length)];
      player.tell(Text.of('§e' + g + ' joined the game'));
      server.scheduleInTicks(90, function () {
        if (player.isAlive()) {
          player.tell(Text.of('§7<' + g + '> Đừng ngồi vào ghế thứ tám.'));
          A.playSoundForPlayer(player, 'abyssal:dread_sting', 0.55, 1.0, 2.5);
        }
      });
      return true;
    },

    object_shift: function (server, player) {
      var level = player.level;
      var box = AABB.of(player.x - 8, player.y - 4, player.z - 8, player.x + 8, player.y + 4, player.z + 8);
      var entities = level.getEntitiesWithin(box);
      for (var i = 0; i < entities.length; i++) {
        var ent = entities[i];
        var etype = String(ent.type);
        if (etype === 'minecraft:item' || etype === 'minecraft:armor_stand') {
          ent.setPosition(ent.x + (Math.random() - 0.5) * 0.6, ent.y, ent.z + (Math.random() - 0.5) * 0.6);
          A.playSoundForPlayer(player, 'minecraft:block.wood.step', 0.4, 0.6, 0);
          return true;
        }
      }
      return false;
    },

    sleep_interruption: function (server, player, act) {
      if (A.getVesselState(server, 'yara').true_dead === 1) return false;
      if (!player.level.isNight()) return false;
      A.playSoundForPlayer(player, 'abyssal:dread_sting', 0.8, 0.85, 1.5);
      spawnBedsideNote(player, act);
      player.tell(Text.of('§5Có tiếng giấy sột soạt ngay cạnh chỗ ngươi vừa nằm xuống...'));
      A.addDread(player, 6);
      return true;
    },

    echo_silhouette: function (server, player) {
      var level = player.level;
      var yawRad = (player.yRot * Math.PI) / 180.0;
      var sx = player.x - Math.sin(yawRad) * 9;
      var sz = player.z + Math.cos(yawRad) * 9;
      var sy = Math.floor(player.y);
      var stand = level.createEntity('minecraft:armor_stand');
      if (!stand) return false;
      stand.setPosition(sx, sy, sz);
      stand.customName = Text.of('§8Dư Ảnh Chu Kỳ Cũ');
      stand.customNameVisible = true;
      stand.noGravity = true;
      stand.invulnerable = true;
      stand.spawn();
      A.playSoundForPlayer(player, 'abyssal:dread_sting', 0.65, 0.8, 0);
      server.scheduleInTicks(50, function () {
        try {
          if (stand && stand.isAlive()) {
            server.runCommandSilent('particle minecraft:large_smoke ' + sx.toFixed(1) + ' ' + (sy + 1) + ' ' + sz.toFixed(1) + ' 0.3 0.6 0.3 0.02 12');
            stand.discard();
          }
        } catch (e) {}
      });
      return true;
    },

    darkness_pulse: function (server, player) {
      if (player.stages.has('abyssal_spirit_tiir')) return false;
      player.potionEffects.add('minecraft:darkness', 90, 0, false, false);
      A.playSoundForPlayer(player, 'abyssal:dread_sting', 0.85, 0.75, 0);
      A.addDread(player, 5);
      return true;
    },

    engine_echo: function (server, player) {
      // Silenced forever once Wren is true_dead (CONTRACT v2 §5)
      if (A.getVesselState(server, 'wren').true_dead === 1) return false;
      A.playSoundForPlayer(player, 'abyssal:engine_tick', 0.75, 0.85, 0);
      server.scheduleInTicks(25, function () {
        if (player.isAlive()) {
          A.playSoundForPlayer(player, 'abyssal:distant_bell', 0.65, 0.85, 6.0);
        }
      });
      player.displayClientMessage(Text.of('§3§oTừ sâu dưới lòng đất, bánh răng khổng lồ khẽ nhích một nấc...'), true);
      return true;
    },

    cave_echo_mine: function (server, player) {
      if (player.y >= 48) return false;
      for (var i = 0; i < 3; i++) {
        server.scheduleInTicks(i * 14, function () {
          if (player.isAlive()) {
            A.playSoundForPlayer(player, 'minecraft:block.stone.break', 0.4, 0.8, 7.0);
          }
        });
      }
      return true;
    },

    villager_chill: function (server, player) {
      var level = player.level;
      var box = AABB.of(player.x - 10, player.y - 3, player.z - 10, player.x + 10, player.y + 3, player.z + 10);
      var ents = level.getEntitiesWithin(box);
      for (var i = 0; i < ents.length; i++) {
        var e = ents[i];
        var t = String(e.type);
        if (t.indexOf('villager') !== -1) {
          var lines = [
            '§7[Dân làng] §o"...Sao mắt anh hôm nay nhìn giống người trong giếng thế?"',
            '§7[Dân làng] §o"...Ngủ đi con, đừng đếm tiếng chuông đêm..."',
            '§7[Dân làng] §o"...Bảy lần chuông là bảy lần đổi tên..."'
          ];
          player.tell(Text.of(lines[Math.floor(Math.random() * lines.length)]));
          return true;
        }
      }
      return false;
    },

    item_omen: function (server, player) {
      if (A.getVesselState(server, 'yara').true_dead === 1) return false;
      A.playSoundForPlayer(player, 'abyssal:vaelith_chant_short', 0.6, 0.9, 0);
      player.displayClientMessage(Text.of('cael-oth na-ael').font('abyssal:vaelith').color('dark_aqua'), true);
      return true;
    }
  };

  var EVENT_KEYS = Object.keys(HORROR_EVENTS);

  function triggerContextualWhisper(server, player, contextTag) {
    if (!canPlayerHearWhisper(server, player, false)) return false;
    var act = A.getAct(server);
    var dread = A.getDread(player);
    if (contextTag === 'deep' || contextTag === 'crypt') {
      if (Math.random() < 0.45 && HORROR_EVENTS.whisper_vaelith(server, player, act, dread, false)) return true;
    }
    return HORROR_EVENTS.whisper_vi(server, player, act, dread, false, contextTag || 'milestone');
  }

  function triggerRandomHorror(server, player, forcedName) {
    if (A.isCoreBroken(server)) return 'silenced';
    var act = A.getAct(server);
    var dread = A.getDread(player);
    if (forcedName && HORROR_EVENTS[forcedName]) {
      return HORROR_EVENTS[forcedName](server, player, act, dread, true) ? forcedName : 'skipped';
    }

    // Physical/ambient non-chat horror cues ONLY — whispers are strictly context-triggered with >=10m cooldown!
    var pool = ['footsteps_behind', 'torch_flicker', 'door_toggle', 'cave_echo_mine', 'object_shift'];
    if (act >= 2 || dread >= 35) {
      pool.push('breathing_behind', 'darkness_pulse', 'engine_echo');
    }
    if (act >= 2 && dread >= 50) {
      pool.push('echo_silhouette');
    }

    for (var t = 0; t < 3; t++) {
      var pick = pool[Math.floor(Math.random() * pool.length)];
      if (HORROR_EVENTS[pick](server, player, act, dread, false)) {
        return pick;
      }
    }
    return 'none';
  }

  global.AbyssalHorror = {
    keys: EVENT_KEYS,
    trigger: triggerRandomHorror,
    triggerContextualWhisper: triggerContextualWhisper
  };

  ServerEvents.tick(function (event) {
    var server = event.server;
    var tick = server.tickCount;
    if (tick % 100 !== 0) return;
    if (A.isCoreBroken(server)) return;

    var intensity = A.getIntensity(server);
    var baseCooldown = intensity === 'low' ? 3600 : (intensity === 'nightmare' ? 1200 : 2200);
    var act = A.getAct(server);
    var players = server.players;

    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (p.isCreative() || p.isSpectator()) continue;
      var pdata = p.persistentData;
      var dread = A.getDread(p);

      // 1. Strictly context-triggered, biome-matched, non-repeating whisper (minimum 10-minute cooldown!)
      if (canPlayerHearWhisper(server, p, false)) {
        var ctx = detectPlayerWhisperContexts(server, p, dread);
        var hasStrongContext = !!(ctx.crypt || ctx.deep || ctx.crisis ||
          ((ctx.sea || ctx.snow || ctx.village_chapel) && (p.level.isNight() || dread >= 30)));
        if (hasStrongContext && Math.random() < 0.12) {
          if ((ctx.deep || ctx.crypt) && Math.random() < 0.4) {
            HORROR_EVENTS.whisper_vaelith(server, p, act, dread, false);
          } else {
            HORROR_EVENTS.whisper_vi(server, p, act, dread, false, null);
          }
        }
      }

      // 2. Subtle ambient/audio horror events (no chat spam!)
      var last = A.getInt(pdata, 'abyssal_last_horror_tick', 0);
      var muteActive = tick < A.getInt(pdata, 'abyssal_mute_oil_until', 0);
      var effectiveCd = Math.max(800, (baseCooldown - dread * 6) * (muteActive ? 2 : 1));
      if (tick - last < effectiveCd) continue;

      var light = 15;
      try { light = p.block.light; } catch (e) {}
      var eerie = light <= 5 || p.level.isNight() || p.y < 32 || dread >= 45;
      if (eerie && Math.random() < 0.22) {
        pdata.putInt('abyssal_last_horror_tick', tick);
        triggerRandomHorror(server, p, null);
      }
    }
  });

  // Sleep interruption at high dread (disabled once Yara is true_dead, and skipped on Oda's ship bed!)
  BlockEvents.rightClicked(function (event) {
    var player = event.player;
    if (!player || player.level.isClientSide()) return;
    if (!event.block.hasTag('minecraft:beds')) return;
    var server = player.server;
    if (!server || A.isCoreBroken(server) || A.getVesselState(server, 'yara').true_dead === 1) return;

    // Do not interrupt Oda's ship bed (ending `sea` handled in 05_choices_shrines_dialogue.js)
    var dock = A.getSite(server, 'dock');
    if (dock && Math.abs(event.block.x - dock.x) <= 24 && Math.abs(event.block.z - dock.z) <= 24) {
      return;
    }

    var dread = A.getDread(player);
    if (dread >= 50 && player.level.isNight() && Math.random() < 0.40) {
      event.cancel();
      HORROR_EVENTS.sleep_interruption(server, player, A.getAct(server));
    }
  });
})();
