// priority: 20
// Abyssal Covenant — /abyssal Command Tree

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event;
  const A = global.Abyssal;
  const CFG = global.AbyssalCfg;

  event.register(
    Commands.literal('abyssal')
      .then(
        Commands.literal('status')
          .executes(ctx => {
            const player = ctx.source.playerOrException;
            const server = ctx.source.server;
            const act = A.getCurrentAct(server);
            const day = A.getEffectiveDay(server);
            const intensity = A.getIntensity(server);
            player.tell(Text.of('§6§l[Abyssal Covenant — Trạng Thái]'));
            player.tell(Text.of('§7Hồi: §e' + act + ' §7| Ngày Hiệu Lực: §e' + day + ' §7| Cường Độ: §b' + intensity));
            player.tell(Text.of('§7Karma: §a' + A.getKarma(player) + ' §7| Tha Hóa: §5' + A.getCorruption(player) + '% §7| Kinh Hoàng: §c' + A.getDread(player) + '%'));
            player.tell(Text.of('§7Mảnh Lore Đã Đọc: §b' + A.getInt(player.persistentData, 'abyssal_fragments_read', 0)));
            return 1;
          })
      )
      .then(
        Commands.literal('intensity')
          .then(
            Commands.argument('level', Arguments.STRING.create(event))
              .suggests((ctx, builder) => {
                builder.suggest('low');
                builder.suggest('normal');
                builder.suggest('nightmare');
                return builder.buildFuture();
              })
              .executes(ctx => {
                const lvl = String(Arguments.STRING.getResult(ctx, 'level')).toLowerCase();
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
        Commands.literal('choose')
          .then(
            Commands.argument('choiceId', Arguments.STRING.create(event))
              .then(
                Commands.argument('option', Arguments.STRING.create(event))
                  .executes(ctx => {
                    const player = ctx.source.playerOrException;
                    const cid = String(Arguments.STRING.getResult(ctx, 'choiceId'));
                    const opt = String(Arguments.STRING.getResult(ctx, 'option'));
                    const res = global.AbyssalChoices.applyChoice(player, cid, opt);
                    if (!res.ok) {
                      ctx.source.sendFailure(Text.of('§c' + res.reason));
                      return 0;
                    }
                    return 1;
                  })
                  .then(
                    Commands.argument('target', Arguments.PLAYER.create(event))
                      .requires(s => s.hasPermission(2))
                      .executes(ctx => {
                        const target = Arguments.PLAYER.getResult(ctx, 'target');
                        const cid = String(Arguments.STRING.getResult(ctx, 'choiceId'));
                        const opt = String(Arguments.STRING.getResult(ctx, 'option'));
                        const res = global.AbyssalChoices.applyChoice(target, cid, opt);
                        if (!res.ok) {
                          ctx.source.sendFailure(Text.of('§c' + res.reason));
                          return 0;
                        }
                        return 1;
                      })
                  )
              )
          )
      )
      .then(
        Commands.literal('grant_fragment')
          .requires(s => s.hasPermission(2))
          .then(
            Commands.argument('target', Arguments.PLAYER.create(event))
              .then(
                Commands.argument('fragId', Arguments.STRING.create(event))
                  .executes(ctx => {
                    const target = Arguments.PLAYER.getResult(ctx, 'target');
                    const fragId = String(Arguments.STRING.getResult(ctx, 'fragId'));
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
        Commands.literal('set_day')
          .requires(s => s.hasPermission(2))
          .then(
            Commands.argument('day', Arguments.INTEGER.create(event))
              .executes(ctx => {
                const targetDay = Math.max(1, Arguments.INTEGER.getResult(ctx, 'day'));
                const server = ctx.source.server;
                const worldDay = Math.floor(server.overworld().dayTime / 24000) + 1;
                server.persistentData.putInt('abyssal_day_offset', targetDay - worldDay);
                A.setServerFlag(server, 'abyssal_force_cap', targetDay);
                server.persistentData.putInt('abyssal_effective_day', targetDay);
                const newAct = A.getActForDay(targetDay);
                server.persistentData.putInt('abyssal_current_act', newAct);
                for (const p of server.players) {
                  for (let a = 1; a <= newAct; a++) {
                    A.grantStageAndAdv(p, 'abyssal_act_' + a, 'act_' + a);
                  }
                }
                ctx.source.sendSuccess(Text.of('§3[Abyssal] §fĐã đặt Ngày Hiệu Lực = §e' + targetDay + ' §f(Hồi ' + newAct + ')'), true);
                return 1;
              })
          )
      )
      .then(
        Commands.literal('trigger_horror')
          .requires(s => s.hasPermission(2))
          .executes(ctx => {
            const p = ctx.source.playerOrException;
            const kind = global.AbyssalHorror.trigger(ctx.source.server, p, null);
            ctx.source.sendSuccess(Text.of('§5[Abyssal] §fĐã kích hoạt sự kiện kinh dị: §e' + kind), false);
            return 1;
          })
          .then(
            Commands.argument('eventName', Arguments.STRING.create(event))
              .suggests((ctx, builder) => {
                for (const k of global.AbyssalHorror.keys) builder.suggest(k);
                return builder.buildFuture();
              })
              .executes(ctx => {
                const p = ctx.source.playerOrException;
                const name = String(Arguments.STRING.getResult(ctx, 'eventName'));
                const res = global.AbyssalHorror.trigger(ctx.source.server, p, name);
                ctx.source.sendSuccess(Text.of('§5[Abyssal] §fTrigger ' + name + ': ' + res), false);
                return 1;
              })
          )
      )
      .then(
        Commands.literal('check_ending')
          .executes(ctx => {
            const p = ctx.source.playerOrException;
            const endId = global.AbyssalChoices.evaluateEndings(p);
            if (!endId) {
              p.tell(Text.of('§7Chưa đủ điều kiện mở khóa kết cục (cần Hồi IV và phán quyết Orobas).'));
              return 0;
            }
            return 1;
          })
      )
  );
});
