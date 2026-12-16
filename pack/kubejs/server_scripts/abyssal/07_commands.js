// priority: 20
// Abyssal Covenant — /abyssal Command Tree (CONTRACT v2.0.0)
// Note: `/abyssal choose` is REMOVED per CONTRACT v2 §3.4 (all choices are action-based).

ServerEvents.commandRegistry(function (event) {
  var Commands = event.commands;
  var Arguments = event.arguments;
  var A = global.Abyssal;
  var CFG = global.AbyssalCfg;

  event.register(
    Commands.literal('abyssal')
      .then(
        Commands.literal('status')
          .executes(function (ctx) {
            var player = ctx.source.playerOrException;
            var server = ctx.source.server;
            var cycle = A.getCycle(server);
            var act = A.getAct(server);
            var phase = server.overworld().moonPhase;
            var phaseVi = CFG.MOON_PHASES_VI[phase] || String(phase);
            var heat = A.getHeat(server);
            var awake = A.countAwakeSpirits(server);
            var demon = A.getDemonScore(player);
            var tier = A.getDemonTier(player);
            var dread = A.getDread(player);
            var bosses = A.getInt(server.persistentData, 'abyssal_bosses_slain', 0);
            var kneel = A.getString(player.persistentData, 'abyssal_kneel', 'chưa');
            var hh = A.getString(server.persistentData, 'abyssal_choice_hollow_heart', 'chưa');

            player.tell(Text.of('§6§l[Abyssal Covenant v2 — Trạng Thái]'));
            player.tell(Text.of('§7Chu Kỳ: §e' + cycle + ' §7| Hồi: §e' + act + ' §7| Pha Trăng: §b' + phaseVi + ' (' + phase + ') §7| Cường Độ: §b' + A.getIntensity(server)));
            player.tell(Text.of('§7Điểm Ác Quỷ: §5' + demon + '/90 (Bậc ' + tier + ') §7| Tinh Linh: §3' + awake + '/9 §7| Kinh Hoàng: §c' + dread + '%'));
            player.tell(Text.of('§7Nhiệt Cỗ Máy: §c' + heat + '% §7| Sổ Đã Đọc: §e' + (A.isLedgerRead(server) ? 'Rồi' : 'Chưa') + ' §7| Boss: §e' + bosses + '/21'));
            player.tell(Text.of('§7Cắt Dây: §c' + A.countAllTrueDead(server) + '/7 §7| Quỳ: §e' + kneel + ' §7| Rỗng Tim: §e' + hh));
            return 1;
          })
      )
      .then(
        Commands.literal('intensity')
          .then(
            Commands.argument('level', Arguments.STRING.create(event))
              .suggests(function (ctx, builder) {
                builder.suggest('low');
                builder.suggest('normal');
                builder.suggest('nightmare');
                return builder.buildFuture();
              })
              .executes(function (ctx) {
                var lvl = String(Arguments.STRING.getResult(ctx, 'level')).toLowerCase();
                if (lvl !== 'low' && lvl !== 'normal' && lvl !== 'nightmare') {
                  ctx.source.sendFailure(Text.of('§cGiá trị hợp lệ: low | normal | nightmare'));
                  return 0;
                }
                ctx.source.server.persistentData.putString('abyssal_intensity', lvl);
                ctx.source.sendSuccess(Text.of('§3[Abyssal] §fĐã đặt cường độ kinh dị thành: §e' + lvl), true);
                return 1;
              })
          )
      )
      .then(
        Commands.literal('add_bond')
          .requires(function (s) { return s.hasPermission(2); })
          .then(
            Commands.argument('target', Arguments.PLAYER.create(event))
              .then(
                Commands.argument('vesselId', Arguments.STRING.create(event))
                  .suggests(function (ctx, builder) {
                    for (var i = 0; i < CFG.VESSEL_IDS.length; i++) builder.suggest(CFG.VESSEL_IDS[i]);
                    return builder.buildFuture();
                  })
                  .then(
                    Commands.argument('delta', Arguments.INTEGER.create(event))
                      .executes(function (ctx) {
                        var target = Arguments.PLAYER.getResult(ctx, 'target');
                        var vid = String(Arguments.STRING.getResult(ctx, 'vesselId')).toLowerCase();
                        var delta = Arguments.INTEGER.getResult(ctx, 'delta');
                        if (!CFG.VESSELS[vid]) {
                          ctx.source.sendFailure(Text.of('§cKhông có Vật Chứa: ' + vid));
                          return 0;
                        }
                        var val = A.addBond(target, vid, delta);
                        ctx.source.sendSuccess(Text.of('§d[Abyssal] §fThân thiết ' + target.username + ' ↔ ' + CFG.VESSELS[vid].nameVi + ' = §e' + val + '/100'), false);
                        return 1;
                      })
                  )
              )
          )
      )
      .then(
        Commands.literal('grant_fragment')
          .requires(function (s) { return s.hasPermission(2); })
          .then(
            Commands.argument('target', Arguments.PLAYER.create(event))
              .then(
                Commands.argument('fragId', Arguments.STRING.create(event))
                  .executes(function (ctx) {
                    var target = Arguments.PLAYER.getResult(ctx, 'target');
                    var fragId = String(Arguments.STRING.getResult(ctx, 'fragId'));
                    if (A.giveFragmentToPlayer(target, fragId)) {
                      ctx.source.sendSuccess(Text.of('§aĐã trao mảnh lore ' + fragId + ' cho ' + target.username), false);
                      return 1;
                    }
                    ctx.source.sendFailure(Text.of('§cKhông tìm thấy mảnh lore: ' + fragId));
                    return 0;
                  })
              )
          )
      )
      .then(
        Commands.literal('set_act')
          .requires(function (s) { return s.hasPermission(2); })
          .then(
            Commands.argument('act', Arguments.INTEGER.create(event))
              .executes(function (ctx) {
                var act = A.clamp(Arguments.INTEGER.getResult(ctx, 'act'), 1, 4);
                var server = ctx.source.server;
                server.persistentData.putInt('abyssal_act', act);
                var players = server.players;
                for (var i = 0; i < players.length; i++) {
                  A.syncPlayerActStages(players[i], act);
                }
                ctx.source.sendSuccess(Text.of('§3[Abyssal] §fĐã đặt Hồi = §e' + act), true);
                return 1;
              })
          )
      )
      .then(
        Commands.literal('set_demon')
          .requires(function (s) { return s.hasPermission(2); })
          .then(
            Commands.argument('target', Arguments.PLAYER.create(event))
              .then(
                Commands.argument('score', Arguments.INTEGER.create(event))
                  .executes(function (ctx) {
                    var target = Arguments.PLAYER.getResult(ctx, 'target');
                    var score = Arguments.INTEGER.getResult(ctx, 'score');
                    var v = A.setDemonScore(target, score);
                    ctx.source.sendSuccess(Text.of('§5[Abyssal] §fĐiểm Ác Quỷ của ' + target.username + ' = §e' + v + ' (Bậc ' + Math.floor(v / 10) + ')'), true);
                    return 1;
                  })
              )
          )
      )
      .then(
        Commands.literal('set_heat')
          .requires(function (s) { return s.hasPermission(2); })
          .then(
            Commands.argument('heat', Arguments.INTEGER.create(event))
              .executes(function (ctx) {
                var val = A.clamp(Arguments.INTEGER.getResult(ctx, 'heat'), 0, 100);
                ctx.source.server.persistentData.putInt('abyssal_heat', val);
                ctx.source.sendSuccess(Text.of('§c[Abyssal] §fNhiệt Cỗ Máy = §e' + val + '%'), true);
                return 1;
              })
          )
      )
      .then(
        Commands.literal('set_vessel')
          .requires(function (s) { return s.hasPermission(2); })
          .then(
            Commands.argument('vesselId', Arguments.STRING.create(event))
              .suggests(function (ctx, builder) {
                for (var i = 0; i < CFG.VESSEL_IDS.length; i++) builder.suggest(CFG.VESSEL_IDS[i]);
                return builder.buildFuture();
              })
              .then(
                Commands.argument('state', Arguments.STRING.create(event))
                  .suggests(function (ctx, builder) {
                    builder.suggest('alive');
                    builder.suggest('true_dead');
                    builder.suggest('reset');
                    return builder.buildFuture();
                  })
                  .executes(function (ctx) {
                    var vid = String(Arguments.STRING.getResult(ctx, 'vesselId')).toLowerCase();
                    var st = String(Arguments.STRING.getResult(ctx, 'state')).toLowerCase();
                    if (!CFG.VESSELS[vid]) {
                      ctx.source.sendFailure(Text.of('§cKhông có Vật Chứa: ' + vid));
                      return 0;
                    }
                    var server = ctx.source.server;
                    if (st === 'true_dead') {
                      A.setByte(server.persistentData, 'abyssal_ledger_read', 1);
                      var p = null;
                      try { p = ctx.source.playerOrException; } catch (e) {}
                      global.AbyssalVessels.executeVesselTrueDeath(server, vid, p, null);
                    } else {
                      A.updateVesselState(server, vid, { alive: 1, true_dead: 0, respawn_at_dawn: 0, killer: '' });
                    }
                    ctx.source.sendSuccess(Text.of('§3[Abyssal] §fVật Chứa ' + vid + ' -> ' + st), true);
                    return 1;
                  })
              )
          )
      )
      .then(
        Commands.literal('trigger_horror')
          .requires(function (s) { return s.hasPermission(2); })
          .executes(function (ctx) {
            var p = ctx.source.playerOrException;
            var kind = global.AbyssalHorror.trigger(ctx.source.server, p, null);
            ctx.source.sendSuccess(Text.of('§5[Abyssal] §fĐã kích hoạt sự kiện kinh dị: §e' + kind), false);
            return 1;
          })
          .then(
            Commands.argument('eventName', Arguments.STRING.create(event))
              .suggests(function (ctx, builder) {
                for (var i = 0; i < global.AbyssalHorror.keys.length; i++) builder.suggest(global.AbyssalHorror.keys[i]);
                return builder.buildFuture();
              })
              .executes(function (ctx) {
                var p = ctx.source.playerOrException;
                var name = String(Arguments.STRING.getResult(ctx, 'eventName'));
                var res = global.AbyssalHorror.trigger(ctx.source.server, p, name);
                ctx.source.sendSuccess(Text.of('§5[Abyssal] §fTrigger ' + name + ': ' + res), false);
                return 1;
              })
          )
      )
      .then(
        Commands.literal('trigger_ending')
          .requires(function (s) { return s.hasPermission(2); })
          .then(
            Commands.argument('endingId', Arguments.STRING.create(event))
              .suggests(function (ctx, builder) {
                var keys = Object.keys(CFG.ENDINGS);
                for (var i = 0; i < keys.length; i++) builder.suggest(keys[i]);
                return builder.buildFuture();
              })
              .executes(function (ctx) {
                var eid = String(Arguments.STRING.getResult(ctx, 'endingId')).toLowerCase();
                if (!CFG.ENDINGS[eid]) {
                  ctx.source.sendFailure(Text.of('§cKết cục không hợp lệ: ' + eid));
                  return 0;
                }
                var p = null;
                try { p = ctx.source.playerOrException; } catch (e) {}
                global.AbyssalEndings.triggerEnding(ctx.source.server, eid, p);
                return 1;
              })
          )
      )
      .then(
        Commands.literal('next_cycle')
          .requires(function (s) { return s.hasPermission(2); })
          .executes(function (ctx) {
            global.AbyssalEndings.advanceToNewCycle(ctx.source.server);
            ctx.source.sendSuccess(Text.of('§3[Abyssal] §fĐã chuyển sang Chu Kỳ ' + A.getCycle(ctx.source.server)), true);
            return 1;
          })
      )
      .then(
        Commands.literal('spawn_false_vault')
          .requires(function (s) { return s.hasPermission(2); })
          .executes(function (ctx) {
            var p = ctx.source.playerOrException;
            global.AbyssalFalseVault.spawnNearPlayer(ctx.source.server, p, false);
            return 1;
          })
          .then(
            Commands.literal('debug')
              .executes(function (ctx) {
                var p = ctx.source.playerOrException;
                global.AbyssalFalseVault.spawnNearPlayer(ctx.source.server, p, true);
                return 1;
              })
          )
      )
      .then(
        Commands.literal('test_false_vault_at')
          .requires(function (s) { return s.hasPermission(2); })
          .then(
            Commands.argument('x', Arguments.INTEGER.create(event))
              .then(
                Commands.argument('y', Arguments.INTEGER.create(event))
                  .then(
                    Commands.argument('z', Arguments.INTEGER.create(event))
                      .executes(function (ctx) {
                        var server = ctx.source.server;
                        var x = Arguments.INTEGER.getResult(ctx, 'x');
                        var y = Arguments.INTEGER.getResult(ctx, 'y');
                        var z = Arguments.INTEGER.getResult(ctx, 'z');
                        var res = global.AbyssalFalseVault.spawnAt(server, server.overworld(), x, y, z, 0);
                        var line = '[Abyssal] test_false_vault_at OK: ' + res.totalChests + ' chests (' +
                          res.realChests + ' real with ' + res.totalRealStacks + ' total stacks, ' + res.fakeChests + ' fake)';
                        console.info(line);
                        ctx.source.sendSuccess(Text.of('§a' + line), true);
                        return 1;
                      })
                  )
              )
          )
      )
      .then(
        Commands.literal('cleanup_npcs')
          .requires(function (s) { return s.hasPermission(2); })
          .executes(function (ctx) {
            var server = ctx.source.server;
            var res = global.AbyssalWorld.runNpcDeduplicationSweep(server);
            var healedVessels = 0;
            if (global.AbyssalVessels) {
              if (typeof global.AbyssalVessels.refreshLoadedVessels === 'function') {
                healedVessels = global.AbyssalVessels.refreshLoadedVessels(server);
              }
              global.AbyssalVessels.ensureNearbyCanonicalNpcs(server);
            }
            ctx.source.sendSuccess(Text.of('§3[Abyssal] §fĐã dọn §e' + res.singletons + ' §fNPC trùng + §e' + res.crowds + ' §fNPC dồn đống trong ngục, làm mới ngoại hình §e' + healedVessels + ' §fBình Chứa và đồng bộ lại 1 bản duy nhất cho mỗi nhân vật.'), true);
            return 1;
          })
      )
      .then(
        Commands.literal('rebuild_road')
          .requires(function (s) { return s.hasPermission(2); })
          .executes(function (ctx) {
            var ok = global.AbyssalWorld && global.AbyssalWorld.rebuildCryptVillageRoad(ctx.source.server);
            if (ok) {
              ctx.source.sendSuccess(Text.of('§6[Abyssal] §fĐã dựng lại toàn bộ tuyến đường đèn lồng nối Lăng Mộ → Làng Xám.'), true);
              return 1;
            }
            ctx.source.sendFailure(Text.of('§cChưa có tọa độ Lăng Mộ hoặc Làng Xám để dựng đường.'));
            return 0;
          })
      )
      .then(
        Commands.literal('guide')
          .executes(function (ctx) {
            var p = ctx.source.playerOrException;
            if (global.AbyssalOnboarding) {
              global.AbyssalOnboarding.showOnDemandGuide(ctx.source.server, p, true);
            }
            return 1;
          })
      )
      .then(
        Commands.literal('give_wayfinder')
          .executes(function (ctx) {
            var p = ctx.source.playerOrException;
            if (global.AbyssalOnboarding) {
              p.give(global.AbyssalOnboarding.createWayfinderCompass());
              p.tell(Text.of('§6[La Bàn Dẫn Đường] §fĐã nhận lại La Bàn Dẫn Đường — bấm chuột phải để xem mục tiêu tiếp theo!'));
            }
            return 1;
          })
      )
      .then(
        Commands.literal('tp_site')
          .requires(function (s) { return s.hasPermission(2); })
          .then(
            Commands.argument('site', Arguments.STRING.create(event))
              .suggests(function (ctx, builder) {
                builder.suggest('crypt');
                builder.suggest('core');
                builder.suggest('village');
                builder.suggest('dock');
                builder.suggest('ines_hut');
                return builder.buildFuture();
              })
              .executes(function (ctx) {
                var p = ctx.source.playerOrException;
                var key = String(Arguments.STRING.getResult(ctx, 'site')).toLowerCase();
                var site = A.getSite(ctx.source.server, key);
                if (!site) {
                  ctx.source.sendFailure(Text.of('§cKhông có địa điểm: ' + key));
                  return 0;
                }
                p.teleportTo(site.x + 0.5, site.y + 1, site.z + 0.5);
                ctx.source.sendSuccess(Text.of('§3[Abyssal] §fĐã dịch chuyển tới §e' + key + ' §7(' + site.x + ', ' + site.y + ', ' + site.z + ')'), false);
                return 1;
              })
          )
      )
  );
});
