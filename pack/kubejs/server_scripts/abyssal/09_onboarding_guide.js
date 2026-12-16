// priority: 30
// Abyssal Covenant — New-Player Onboarding, Starter Survival Kit, Wayfinder Compass & Actionbar Guide
// Makes the first 15 minutes crystal-clear in Vietnamese without spoiling CANON v3 twists!

(function () {
  var A = global.Abyssal;
  var CFG = global.AbyssalCfg;

  var ARROWS = ['⬇', '↙', '⬅', '↖', '⬆', '↗', '➡', '↘'];
  var COMPASS_VI = ['Nam', 'Tây-Nam', 'Tây', 'Tây-Bắc', 'Bắc', 'Đông-Bắc', 'Đông', 'Đông-Nam'];

  function createWayfinderCompass() {
    return Item.of('minecraft:compass', {
      abyssal_wayfinder: 1,
      HideFlags: 1,
      Enchantments: [{ id: 'minecraft:unbreaking', lvl: 1 }],
      display: {
        Name: JSON.stringify({ text: 'La Bàn Dẫn Đường', color: 'gold', italic: false }),
        Lore: [
          JSON.stringify({ text: 'Chuột phải khi cần định hướng mục tiêu tiếp theo', color: 'yellow', italic: false }),
          JSON.stringify({ text: 'và phóng vệt sáng chỉ đường (chỉ hiện khi bạn bấm).', color: 'gray', italic: false })
        ]
      }
    });
  }

  function isWayfinderItem(item) {
    if (!item || item.empty) return false;
    return String(item.id) === 'minecraft:compass' && item.nbt && item.nbt.contains('abyssal_wayfinder');
  }

  function giveStarterSurvivalKit(player) {
    if (player.persistentData.contains('abyssal_starter_kit_v1')) return;
    player.persistentData.putByte('abyssal_starter_kit_v1', 1);
    player.persistentData.putByte('abyssal_guide_enabled', 1);

    // Core survival gear so new players aren't punched to death in minute 1
    player.give(Item.of('minecraft:stone_sword', 1));
    player.give(Item.of('minecraft:stone_pickaxe', 1));
    player.give(Item.of('minecraft:stone_axe', 1));
    player.give(Item.of('minecraft:bread', 12));
    player.give(Item.of('minecraft:torch', 16));
    player.give(Item.of('minecraft:leather_chestplate', 1));
    player.give(Item.of('minecraft:leather_boots', 1));

    // Wayfinder Compass
    player.give(createWayfinderCompass());

    // FTB Quests Book (if loaded & not already in inventory)
    if (Platform.isLoaded('ftbquests') && !player.inventory.contains(Item.of('ftbquests:book'))) {
      player.give(Item.of('ftbquests:book', 1));
    }

    // Patchouli Covenant Codex (if loaded)
    if (Platform.isLoaded('patchouli')) {
      try {
        player.give(Item.of('patchouli:guide_book', { 'patchouli:book': 'abyssal:covenant_codex' }));
      } catch (e) {}
    }

    // Minimalist 2-line atmospheric welcome (Dark Souls / Elden Ring diegetic tone!)
    var server = player.server;
    if (server) {
      server.scheduleInTicks(210, function () {
        if (!player.isAlive()) return;
        player.tell(Text.of('§7§oÁnh nến trong hầm mộ khẽ lay. Chiếc §6La Bàn Dẫn Đường §7§otrong tay vẫn âm ỉ hướng về ánh đèn ngoài kia...'));
        player.tell(Text.of('§8§o(Chạm la bàn hoặc gõ /abyssal guide khi lạc lối giữa sương mù.)'));
      });
    }
  }

  function hasIronOrShield(player) {
    var inv = player.inventory;
    for (var i = 0; i < inv.slots; i++) {
      var st = inv.getStackInSlot(i);
      if (!st || st.empty) continue;
      var id = String(st.id);
      if (id === 'minecraft:shield' || id.indexOf('iron_chestplate') !== -1 ||
          id.indexOf('iron_sword') !== -1 || id.indexOf('diamond_') !== -1) {
        return true;
      }
    }
    return false;
  }

  function calcDirectionInfo(px, pz, tx, tz) {
    var dx = tx - px;
    var dz = tz - pz;
    var dist = Math.round(Math.sqrt(dx * dx + dz * dz));
    // angle 0 = South (+Z), 90 = West (-X), 180 = North (-Z), 270 = East (+X)
    var angleDeg = (Math.atan2(-dx, dz) * 180.0) / Math.PI;
    if (angleDeg < 0) angleDeg += 360.0;
    var octant = Math.floor(((angleDeg + 22.5) % 360.0) / 45.0);
    return {
      dist: dist,
      dirVi: COMPASS_VI[octant] || 'Bắc',
      arrow: ARROWS[octant] || '⬆',
      dx: dx,
      dz: dz
    };
  }

  // Compute the player's 1 clear, spoiler-free next objective step
  function getCurrentObjective(server, player) {
    var pdata = player.persistentData;
    var act = A.getAct(server);
    var crypt = A.getSite(server, 'crypt');
    var village = A.getSite(server, 'village');
    var core = A.getSite(server, 'core');
    var dock = A.getSite(server, 'dock');
    var hut = A.getSite(server, 'ines_hut');

    var metElin = A.getByte(pdata, 'abyssal_ob_met_elin', 0) === 1 || A.getVesselState(server, 'elin').met === 1;
    var metVillage = A.getByte(pdata, 'abyssal_ob_village', 0) === 1 || A.getString(pdata, 'abyssal_kneel', '') !== '';
    var metRosaWren = A.getByte(pdata, 'abyssal_ob_rosa_wren', 0) === 1 ||
                      (A.getVesselState(server, 'rosa').met === 1 && A.getVesselState(server, 'wren').met === 1);
    var gearedUp = A.getByte(pdata, 'abyssal_ob_geared', 0) === 1;
    if (!gearedUp && hasIronOrShield(player)) {
      pdata.putByte('abyssal_ob_geared', 1);
      gearedUp = true;
    }

    // Diegetic, respectful directional cues — zero numbered baby-steps!
    if (!metElin && crypt) {
      var elinPos = A.getSite(server, 'anchor_starting_crypt_elin') || A.getSite(server, 'anchor_elin') ||
        { x: crypt.x + 2, y: crypt.y, z: crypt.z - 2, dim: crypt.dim };
      return {
        step: 1,
        label: 'Hơi lạnh từ phía Mộ cổ vẫn níu sau lưng. Người đứng cạnh quan tài giữa dường như còn điều muốn nói.',
        siteName: 'Lăng Mộ Khởi Đầu',
        target: elinPos
      };
    }

    if (!metVillage && village) {
      var hollisPos = A.getSite(server, 'anchor_hollis') || village;
      var d2 = calcDirectionInfo(player.x, player.z, hollisPos.x, hollisPos.z);
      return {
        step: 2,
        label: 'Kim đồng rung nhẹ, kéo về phía tiếng chuông nhà thờ và ánh đèn phương ' + d2.dirVi + ' (~' + d2.dist + 'm ' + d2.arrow + ').',
        siteName: 'Làng Xám',
        target: hollisPos
      };
    }

    if (!metRosaWren && village) {
      var needRosa = A.getVesselState(server, 'rosa').met === 0;
      var rosaAnc = A.getSite(server, 'anchor_rosa');
      var wrenAnc = A.getSite(server, 'anchor_wren');
      var targetShop = needRosa
        ? { x: rosaAnc ? rosaAnc.x : village.x + 12, y: rosaAnc ? rosaAnc.y : village.y, z: rosaAnc ? rosaAnc.z : village.z + 6, dim: village.dim, name: 'mùi bánh nướng ấm phía Đông quảng trường' }
        : { x: wrenAnc ? wrenAnc.x : village.x - 12, y: wrenAnc ? wrenAnc.y : village.y, z: wrenAnc ? wrenAnc.z : village.z + 8, dim: village.dim, name: 'tiếng búa đồng gõ nhịp phía Tây quảng trường' };
      var d3 = calcDirectionInfo(player.x, player.z, targetShop.x, targetShop.z);
      return {
        step: 3,
        label: 'Mũi kim xoay về phía ' + targetShop.name + ' (~' + d3.dist + 'm ' + d3.arrow + ').',
        siteName: 'Làng Xám',
        target: targetShop
      };
    }

    if (!gearedUp && act === 1) {
      return {
        step: 4,
        label: 'Sương đêm ngoài rìa làng rất sắc — thép rèn và một chốn ngả lưng sẽ giữ ngươi sống qua những đêm đầu.',
        siteName: 'Làng Xám',
        target: village
      };
    }

    if (act === 1) {
      var slain = A.getInt(server.persistentData, 'abyssal_bosses_slain', 0);
      return {
        step: 5,
        label: 'Ba bóng lớn đầu tiên vẫn khuấy động biên giới (' + slain + '/3 đã ngã). Ánh mắt nhà thờ đang chờ hồi âm.',
        siteName: 'Làng Xám',
        target: village
      };
    }

    if (act === 2) {
      var odaMet = A.getVesselState(server, 'oda').met === 1;
      var inesMet = A.getVesselState(server, 'ines').met === 1;
      if (!odaMet && dock) {
        var doInfo = calcDirectionInfo(player.x, player.z, dock.x, dock.z);
        return {
          step: 6,
          label: 'Mùi muối biển và tiếng sóng vỗ mạn tàu vọng về từ phương ' + doInfo.dirVi + ' (~' + doInfo.dist + 'm ' + doInfo.arrow + ').',
          siteName: 'Bến Tàu Cảng Oda',
          target: dock
        };
      }
      if (!inesMet && hut) {
        var diInfo = calcDirectionInfo(player.x, player.z, hut.x, hut.z);
        return {
          step: 6,
          label: 'Làn gió băng từ miền tuyết trắng kéo mũi kim về phương ' + diInfo.dirVi + ' (~' + diInfo.dist + 'm ' + diInfo.arrow + ').',
          siteName: 'Nhà Gỗ Vùng Tuyết',
          target: hut
        };
      }
      return {
        step: 6,
        label: 'Bóng của vị vua tử vong vẫn giấu thứ giải mã những nét khắc cổ. Hãy lắng nghe lời đồn ngoài biên giới.',
        siteName: 'Làng Xám',
        target: village
      };
    }

    if (act === 3) {
      if (!A.isLedgerRead(server) && core) {
        var dc = calcDirectionInfo(player.x, player.z, core.x, core.z);
        return {
          step: 7,
          label: 'Nhịp bánh răng khổng lồ rung lên từ sâu dưới lòng đất phương ' + dc.dirVi + ' (~' + dc.dist + 'm ' + dc.arrow + ' · tầng sâu Y=' + core.y + ').',
          siteName: 'Phòng Lõi Cỗ Máy',
          target: core
        };
      }
      var sealsBroken = A.countNonElinTrueDead(server);
      return {
        step: 8,
        label: 'Sổ Chu Kỳ đã lật mở. Hơi nóng dưới đất đang dâng (' + A.getHeat(server) + '%); ' + sealsBroken + '/6 dấu ấn trên cửa Mộ đã rạn.',
        siteName: 'Lăng Mộ Khởi Đầu',
        target: crypt
      };
    }

    if (A.isCoreBroken(server)) {
      return {
        step: 10,
        label: 'Bầu trời thật đã mở ra — không còn sợi chỉ nào kéo mũi kim nữa.',
        siteName: 'Lăng Mộ Khởi Đầu',
        target: crypt
      };
    }
    var tgt4 = A.isAllStringsCut(server) ? core : crypt;
    var d4 = tgt4 ? calcDirectionInfo(player.x, player.z, tgt4.x, tgt4.z) : { dist: 0, arrow: '⬇', dirVi: 'dưới chân' };
    return {
      step: 9,
      label: A.isAllStringsCut(server)
        ? ('Cả bảy pha trăng đều đã tắt. Lõi Cỗ Máy dưới lòng đất đang chờ nhịp đập cuối (~' + d4.dist + 'm ' + d4.arrow + ').')
        : ('Sáu dấu ấn đã vỡ — Mộ cổ đang chờ một Đêm Trăng Non (~' + d4.dist + 'm ' + d4.arrow + ').'),
      siteName: A.isAllStringsCut(server) ? 'Lõi Cỗ Máy' : 'Lăng Mộ Khởi Đầu',
      target: tgt4
    };
  }

  // Spawn a 4-second trail of glowing golden/soul guide particles pointing toward target
  function emitWayfinderTrail(server, player, target) {
    if (!target) return;
    var pDim = String(player.level.dimension);
    if (target.dim && target.dim !== pDim) return;

    for (var burst = 0; burst < 8; burst++) {
      (function (b) {
        server.scheduleInTicks(b * 10, function () {
          if (!player.isAlive()) return;
          var dx = target.x - player.x;
          var dz = target.z - player.z;
          var len = Math.max(0.5, Math.sqrt(dx * dx + dz * dz));
          var ux = dx / len;
          var uz = dz / len;
          for (var s = 1; s <= 6; s++) {
            var px = player.x + ux * (s * 1.4);
            var py = player.y + 1.15 + Math.sin((s + b) * 0.5) * 0.15;
            var pz = player.z + uz * (s * 1.4);
            var part = (s % 2 === 0) ? 'minecraft:end_rod' : 'minecraft:flame';
            server.runCommandSilent(
              'execute in ' + pDim + ' run particle ' + part + ' ' +
              px.toFixed(2) + ' ' + py.toFixed(2) + ' ' + pz.toFixed(2) + ' 0 0 0 0 1 force ' + player.username
            );
          }
        });
      })(burst);
    }
  }

  // --- Events ---
  PlayerEvents.loggedIn(function (event) {
    var player = event.player;
    if (!player) return;
    giveStarterSurvivalKit(player);
  });

  function showOnDemandGuide(server, player, withTrail) {
    var obj = getCurrentObjective(server, player);
    player.tell(Text.of('§6§o' + obj.label));
    if (obj.target && withTrail) {
      emitWayfinderTrail(server, player, obj.target);
    }
  }

  // Wayfinder Compass Right-Click UX (On-demand ONLY)
  ItemEvents.rightClicked(function (event) {
    var player = event.player;
    if (!player || player.level.isClientSide()) return;
    if (String(event.hand) !== 'MAIN_HAND') return;
    if (!isWayfinderItem(event.item)) return;

    var server = player.server;
    if (!server) return;
    showOnDemandGuide(server, player, true);
    A.playSoundForPlayer(player, 'abyssal:vaelith_chant_short', 0.55, 1.25, 0);
    event.cancel();
  });

  // Track Village proximity & bed placement silently (ZERO persistent actionbar HUD clutter!)
  BlockEvents.placed(function (event) {
    var p = event.player;
    if (!p || p.level.isClientSide()) return;
    if (event.block.hasTag('minecraft:beds')) {
      p.persistentData.putByte('abyssal_ob_bed', 1);
    }
  });

  ServerEvents.tick(function (event) {
    var server = event.server;
    if (server.tickCount % 100 !== 0) return;

    var village = A.getSite(server, 'village');
    if (!village) return;
    var players = server.players;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (p.isSpectator()) continue;
      if (A.getByte(p.persistentData, 'abyssal_ob_village', 0) === 0 &&
          String(p.level.dimension) === village.dim) {
        if (Math.abs(p.x - village.x) <= 36 && Math.abs(p.z - village.z) <= 36) {
          p.persistentData.putByte('abyssal_ob_village', 1);
        }
      }
    }
  });

  global.AbyssalOnboarding = {
    createWayfinderCompass: createWayfinderCompass,
    getCurrentObjective: getCurrentObjective,
    showOnDemandGuide: showOnDemandGuide
  };
})();
