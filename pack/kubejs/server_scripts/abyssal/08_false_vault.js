// priority: 35
// Abyssal Covenant — Phòng Chiến Lợi Phẩm Giả (False Treasure Room — 7:3 Mimic Vault)
// Spec:
// - 10 chests in an underground stone-brick dungeon vault: guaranteed 7 fake (Mimics) : 3 real (medium-rarity loot), randomized per vault.
// - Trigger A (open REAL chest): all Mimics remain frozen for 36.88s (738 ticks) with eerie creak cues; opening 2nd/3rd real chest does NOT reset timer; after 738 ticks all remaining Mimics awaken & attack.
// - Trigger B (open OR break/destroy FAKE chest): cancels active timer, hits player with Darkness 8s + Blindness 2s + Nausea 7s + Slowness II 6s + 5.5 dmg + 15 Dread, plays `abyssal:mimic_ambush`, and awakens ALL remaining Mimics at once.
// - Natural underground region-spaced generation + `/abyssal spawn_false_vault [debug]` instant test command.

(function () {
  var A = global.Abyssal;

  var FROZEN_TICKS = 738; // 36.88 seconds * 20 ticks/s = 737.6 -> 738 ticks
  var VAULT_REGION_SIZE = 256;
  var VAULT_HALF_W = 5; // 11x6x11 room (-5..+5)
  var VAULT_HEIGHT = 6;

  // Balance parameters for Vault Mimics (7 vs 1..8 players)
  var MIMIC_HP = 30.0;
  var MIMIC_DMG = 5.5;
  var MIMIC_ARMOR = 4.0;
  var MIMIC_SPEED = 0.29;
  var MIMIC_KB_RES = 0.35;

  // Trap curse balance on opening/breaking a fake chest
  var TRAP_DAMAGE = 5.5;          // 2.75 hearts
  var TRAP_DARKNESS_TICKS = 160;  // 8.0s
  var TRAP_BLINDNESS_TICKS = 40;  // 2.0s shock
  var TRAP_NAUSEA_TICKS = 140;    // 7.0s
  var TRAP_SLOWNESS_TICKS = 120;  // 6.0s Slowness II (amp 1)
  var TRAP_DREAD_GAIN = 15;

  // 10 symmetrical chest pedestal slots relative to vault center (cx, cy, cz)
  // Doorway opens on North (dz = -5) by default; rotated by facing when spawned via command
  var BASE_CHEST_SLOTS = [
    { dx: -4, dz: -2, facing: 'east' },
    { dx: -4, dz: 0,  facing: 'east' },
    { dx: -4, dz: 2,  facing: 'east' },
    { dx: 4,  dz: -2, facing: 'west' },
    { dx: 4,  dz: 0,  facing: 'west' },
    { dx: 4,  dz: 2,  facing: 'west' },
    { dx: -2, dz: 4,  facing: 'north' },
    { dx: 2,  dz: 4,  facing: 'north' },
    { dx: -2, dz: 1,  facing: 'north' },
    { dx: 2,  dz: 1,  facing: 'north' }
  ];

  // Runtime active vault registry (also persisted in server.persistentData['abyssal_false_vaults'])
  // Vault object: { id, dim, cx, cy, cz, state:'idle'|'countdown'|'awakened', ticksLeft, triggerPlayerName, chests:[{x,y,z,type:'real'|'fake',active:1}] }
  if (!global.AbyssalFalseVaults) {
    global.AbyssalFalseVaults = [];
  }

  function posKey(dim, x, y, z) {
    return dim + '|' + x + ',' + y + ',' + z;
  }

  function shuffleIndices(n) {
    var arr = [];
    for (var i = 0; i < n; i++) arr.push(i);
    for (var j = n - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var tmp = arr[j];
      arr[j] = arr[k];
      arr[k] = tmp;
    }
    return arr;
  }

  function saveVaultsToServer(server) {
    var out = [];
    var list = global.AbyssalFalseVaults;
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      var chestsOut = [];
      for (var c = 0; c < v.chests.length; c++) {
        var ch = v.chests[c];
        chestsOut.push({
          x: ch.x,
          y: ch.y,
          z: ch.z,
          type: ch.type,
          active: ch.active ? 1 : 0
        });
      }
      out.push({
        id: v.id,
        dim: v.dim,
        cx: v.cx,
        cy: v.cy,
        cz: v.cz,
        state: v.state,
        ticksLeft: v.ticksLeft || 0,
        triggerPlayerName: v.triggerPlayerName || '',
        chests: chestsOut
      });
    }
    server.persistentData.put('abyssal_false_vaults', out);
  }

  function loadVaultsFromServer(server) {
    global.AbyssalFalseVaults = [];
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_false_vaults')) return;
    var list = pdata.getList('abyssal_false_vaults', 10);
    for (var i = 0; i < list.size(); i++) {
      var vc = list.getCompound(i);
      var chests = [];
      var clist = vc.getList('chests', 10);
      for (var c = 0; c < clist.size(); c++) {
        var cc = clist.getCompound(c);
        chests.push({
          x: cc.getInt('x'),
          y: cc.getInt('y'),
          z: cc.getInt('z'),
          type: String(cc.getString('type')),
          active: cc.getInt('active') ? 1 : 0
        });
      }
      global.AbyssalFalseVaults.push({
        id: String(vc.getString('id')),
        dim: String(vc.getString('dim')),
        cx: vc.getInt('cx'),
        cy: vc.getInt('cy'),
        cz: vc.getInt('cz'),
        state: String(vc.getString('state')),
        ticksLeft: vc.getInt('ticksLeft'),
        triggerPlayerName: String(vc.getString('triggerPlayerName')),
        chests: chests
      });
    }
  }

  function findChestRecord(dim, x, y, z) {
    var list = global.AbyssalFalseVaults;
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      if (v.dim !== dim) continue;
      if (Math.abs(v.cx - x) > 8 || Math.abs(v.cy - y) > 6 || Math.abs(v.cz - z) > 8) continue;
      for (var c = 0; c < v.chests.length; c++) {
        var ch = v.chests[c];
        if (ch.x === x && ch.y === y && ch.z === z) {
          return { vault: v, chest: ch };
        }
      }
    }
    return null;
  }

  // --- Medium-Rarity Loot Generator for the 3 REAL Chests ---
  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function populateRealChest(block) {
    var inv = block.inventory;
    if (!inv) return;
    inv.clear();

    var hasCreate = Platform.isLoaded('create');
    var items = [];

    // Guaranteed core mid-tier metals & valuables (2-3 stacks)
    items.push(Item.of('minecraft:iron_ingot', randInt(4, 9)));
    items.push(Item.of('minecraft:gold_ingot', randInt(3, 6)));
    if (Math.random() < 0.75) {
      items.push(Item.of('minecraft:emerald', randInt(2, 5)));
    } else {
      items.push(Item.of('minecraft:amethyst_shard', randInt(4, 7)));
    }

    // Create mid-tier alloys (if Create is loaded)
    if (hasCreate) {
      if (Math.random() < 0.65) {
        items.push(Item.of('create:brass_ingot', randInt(2, 4)));
      }
      if (Math.random() < 0.70) {
        items.push(Item.of('create:andesite_alloy', randInt(4, 8)));
      }
    }

    // XP bottles & consumables
    items.push(Item.of('minecraft:experience_bottle', randInt(3, 6)));
    if (Math.random() < 0.35) {
      items.push(Item.of('minecraft:golden_apple', 1));
    }
    if (Math.random() < 0.25) {
      items.push(Item.of('minecraft:diamond', randInt(1, 2)));
    }

    // Mid-tier Enchanted Book (45% chance — valuable, never OP level V)
    if (Math.random() < 0.45) {
      var enchPool = [
        { id: 'minecraft:sharpness', lvl: randInt(2, 3) },
        { id: 'minecraft:protection', lvl: randInt(2, 3) },
        { id: 'minecraft:unbreaking', lvl: 2 },
        { id: 'minecraft:efficiency', lvl: 3 },
        { id: 'minecraft:feather_falling', lvl: randInt(2, 3) },
        { id: 'minecraft:looting', lvl: 2 }
      ];
      var ep = enchPool[Math.floor(Math.random() * enchPool.length)];
      items.push(Item.of('minecraft:enchanted_book', {
        StoredEnchantments: [{ id: ep.id, lvl: ep.lvl }]
      }));
    }

    // Utility potion (35% chance)
    if (Math.random() < 0.35) {
      var pots = ['minecraft:strong_healing', 'minecraft:swiftness', 'minecraft:fire_resistance', 'minecraft:regeneration'];
      var potId = pots[Math.floor(Math.random() * pots.length)];
      items.push(Item.of('minecraft:potion', { Potion: potId }));
    }

    // Abyssal Covenant flavor supplies
    if (Math.random() < 0.30) {
      items.push(Item.of('abyssal:lore_tablet_fragment', 1));
    }
    if (Math.random() < 0.25) {
      items.push(Item.of('abyssal:hearth_charm', 1));
    }

    // Scatter randomly into chest slots (0..26)
    var slotOrder = shuffleIndices(27);
    for (var i = 0; i < items.length && i < slotOrder.length; i++) {
      try {
        inv.setStackInSlot(slotOrder[i], items[i]);
      } catch (e) {
        try { inv.insertItem(items[i], false); } catch (e2) {}
      }
    }
  }

  // --- Structure Builder: 11x6x11 Dark Stone-Brick Vault with Guaranteed 7:3 Ratio ---
  function pickWallBlock() {
    var r = Math.random();
    if (r < 0.50) return 'minecraft:deepslate_bricks';
    if (r < 0.72) return 'minecraft:cracked_deepslate_bricks';
    if (r < 0.88) return 'minecraft:stone_bricks';
    return 'minecraft:mossy_stone_bricks';
  }

  function pickFloorBlock() {
    var r = Math.random();
    if (r < 0.55) return 'minecraft:deepslate_tiles';
    if (r < 0.80) return 'minecraft:cracked_deepslate_tiles';
    return 'minecraft:polished_deepslate';
  }

  function rotateOffset(dx, dz, facingDir, rotSteps) {
    // rotSteps: 0=North doorway, 1=East doorway, 2=South doorway, 3=West doorway
    var dirs = ['north', 'east', 'south', 'west'];
    var nx = dx, nz = dz;
    for (var r = 0; r < rotSteps; r++) {
      var tmp = nx;
      nx = -nz;
      nz = tmp;
    }
    var idx = dirs.indexOf(facingDir);
    var nf = idx >= 0 ? dirs[(idx + rotSteps) % 4] : 'north';
    return { dx: nx, dz: nz, facing: nf };
  }

  function buildFalseVault(server, level, cx, cy, cz, rotSteps) {
    var rot = (rotSteps || 0) % 4;
    var dim = String(level.dimension);

    // 1. Carve & build 11x6x11 chamber (y: cy-1 floor, cy..cy+3 interior, cy+4 ceiling)
    for (var dx = -VAULT_HALF_W; dx <= VAULT_HALF_W; dx++) {
      for (var dz = -VAULT_HALF_W; dz <= VAULT_HALF_W; dz++) {
        var rPos = rotateOffset(dx, dz, 'north', rot);
        var wx = cx + rPos.dx;
        var wz = cz + rPos.dz;
        var isEdgeX = Math.abs(dx) === VAULT_HALF_W;
        var isEdgeZ = Math.abs(dz) === VAULT_HALF_W;
        var isDoorway = (dz === -VAULT_HALF_W && Math.abs(dx) <= 1);

        // Floor & Ceiling
        var floorId = (dx === 0 && dz === 0) ? 'minecraft:chiseled_deepslate' : pickFloorBlock();
        level.getBlock(wx, cy - 1, wz).set(floorId);
        level.getBlock(wx, cy + VAULT_HEIGHT - 2, wz).set('minecraft:deepslate_bricks');

        for (var dy = 0; dy <= VAULT_HEIGHT - 3; dy++) {
          var wy = cy + dy;
          if (isDoorway && dy <= 2) {
            level.getBlock(wx, wy, wz).set('minecraft:air');
          } else if (isEdgeX || isEdgeZ) {
            if ((Math.abs(dx) === VAULT_HALF_W && Math.abs(dz) === VAULT_HALF_W) ||
                (dz === -VAULT_HALF_W && Math.abs(dx) === 2)) {
              level.getBlock(wx, wy, wz).set('minecraft:polished_deepslate');
            } else {
              level.getBlock(wx, wy, wz).set(pickWallBlock());
            }
          } else {
            level.getBlock(wx, wy, wz).set('minecraft:air');
          }
        }
      }
    }

    // 2. Atmospheric dim lighting & chains (soul lanterns at corners + archway)
    var lanternSpots = [
      { dx: -4, dy: 3, dz: -4 },
      { dx: 4,  dy: 3, dz: -4 },
      { dx: -4, dy: 3, dz: 4 },
      { dx: 4,  dy: 3, dz: 4 },
      { dx: -2, dy: 2, dz: -6 },
      { dx: 2,  dy: 2, dz: -6 }
    ];
    for (var l = 0; l < lanternSpots.length; l++) {
      var lp = lanternSpots[l];
      var rl = rotateOffset(lp.dx, lp.dz, 'north', rot);
      try {
        level.getBlock(cx + rl.dx, cy + lp.dy, cz + rl.dz).set('minecraft:soul_lantern', { hanging: lp.dy === 3 ? 'true' : 'false' });
      } catch (e) {}
    }

    // Short 2-block stone entry threshold outside doorway
    for (var ex = -1; ex <= 1; ex++) {
      for (var ez = -7; ez <= -6; ez++) {
        var re = rotateOffset(ex, ez, 'north', rot);
        level.getBlock(cx + re.dx, cy - 1, cz + re.dz).set('minecraft:deepslate_tiles');
        level.getBlock(cx + re.dx, cy, cz + re.dz).set('minecraft:air');
        level.getBlock(cx + re.dx, cy + 1, cz + re.dz).set('minecraft:air');
        level.getBlock(cx + re.dx, cy + 2, cz + re.dz).set('minecraft:air');
      }
    }

    // 3. Assign guaranteed 3 REAL : 7 FAKE chests in randomized positions
    var order = shuffleIndices(BASE_CHEST_SLOTS.length);
    var realSet = {};
    realSet[order[0]] = true;
    realSet[order[1]] = true;
    realSet[order[2]] = true;

    var chestRecords = [];
    for (var i = 0; i < BASE_CHEST_SLOTS.length; i++) {
      var slot = BASE_CHEST_SLOTS[i];
      var rSlot = rotateOffset(slot.dx, slot.dz, slot.facing, rot);
      var bx = cx + rSlot.dx;
      var by = cy;
      var bz = cz + rSlot.dz;
      var blk = level.getBlock(bx, by, bz);
      blk.set('minecraft:chest', { facing: rSlot.facing, type: 'single' });

      var isReal = !!realSet[i];
      if (isReal) {
        populateRealChest(blk);
      } else {
        // Fake chest starts completely empty and indistinguishable from real chests
        if (blk.inventory) blk.inventory.clear();
      }

      chestRecords.push({
        x: bx,
        y: by,
        z: bz,
        type: isReal ? 'real' : 'fake',
        active: 1
      });
    }

    var vaultObj = {
      id: 'fv_' + cx + '_' + cy + '_' + cz + '_' + server.tickCount,
      dim: dim,
      cx: cx,
      cy: cy,
      cz: cz,
      state: 'idle',
      ticksLeft: 0,
      triggerPlayerName: '',
      chests: chestRecords
    };
    global.AbyssalFalseVaults.push(vaultObj);
    saveVaultsToServer(server);
    return vaultObj;
  }

  // --- Spawn & Tune Awakened Vault Mimic Entity ---
  function spawnAwakenedMimic(server, level, x, y, z, targetPlayer) {
    var ent = null;
    var usedArtifacts = false;
    try {
      if (Platform.isLoaded('artifacts')) {
        ent = level.createEntity('artifacts:mimic');
        if (ent) usedArtifacts = true;
      }
    } catch (e) {}

    if (!ent) {
      ent = level.createEntity('minecraft:vindicator');
    }
    if (!ent) return null;

    ent.setPosition(x + 0.5, y + 0.1, z + 0.5);
    ent.customName = Text.of('§4Rương Quái Giả');
    ent.customNameVisible = true;
    ent.persistentData.putByte('abyssal_vault_mimic', 1);

    try {
      // Clear default Artifacts mimic loot table (so 7 mimics don't drop 7 OP relics!) and wake dormant state
      ent.mergeNbt({
        DeathLootTable: 'minecraft:empty',
        dormant: 0,
        Dormant: 0,
        PersistenceRequired: 0
      });
    } catch (e) {}

    try {
      if (usedArtifacts && typeof ent.setDormant === 'function') {
        ent.setDormant(false);
      }
    } catch (e) {}

    // Explicitly balance stats for a 7-Mimic ambush encounter
    try {
      ent.setAttributeBaseValue('minecraft:generic.max_health', MIMIC_HP);
      ent.health = MIMIC_HP;
    } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.attack_damage', MIMIC_DMG); } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.armor', MIMIC_ARMOR); } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.movement_speed', MIMIC_SPEED); } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.knockback_resistance', MIMIC_KB_RES); } catch (e) {}

    // Fire resistance & brief spawn protection from suffocation
    ent.potionEffects.add('minecraft:fire_resistance', 6000, 0, false, false);

    ent.spawn();

    if (targetPlayer && targetPlayer.isAlive()) {
      try { ent.setTarget(targetPlayer); } catch (e) {}
    }

    // Burst particles when chest transforms into Mimic (dimension-safe)
    var pDim = String(level.dimension);
    server.runCommandSilent(
      'execute in ' + pDim + ' run particle minecraft:poof ' + (x + 0.5) + ' ' + (y + 0.6) + ' ' + (z + 0.5) + ' 0.35 0.35 0.35 0.05 14'
    );
    server.runCommandSilent(
      'execute in ' + pDim + ' run particle minecraft:block minecraft:dark_oak_planks ' + (x + 0.5) + ' ' + (y + 0.5) + ' ' + (z + 0.5) + ' 0.3 0.3 0.3 0.12 18'
    );

    return ent;
  }

  // --- Awaken ALL Remaining Fake Chests in a Vault ---
  function awakenAllVaultMimics(server, vault, triggerPlayer, isFakeTrap) {
    if (vault.state === 'awakened') return;
    vault.state = 'awakened';
    vault.ticksLeft = 0;

    var level = server.getLevel(vault.dim);
    if (!level) {
      saveVaultsToServer(server);
      return;
    }

    // Pick target player if not provided (e.g., 36.88s timer expired)
    var target = triggerPlayer;
    if (!target || !target.isAlive()) {
      var players = level.players;
      var bestDist = 48;
      for (var p = 0; p < players.length; p++) {
        var pl = players[p];
        if (pl.isSpectator() || pl.isCreative()) continue;
        var d = Math.sqrt(Math.pow(pl.x - vault.cx, 2) + Math.pow(pl.z - vault.cz, 2));
        if (d < bestDist) {
          bestDist = d;
          target = pl;
        }
      }
    }

    // Sound & room-wide ambush notification
    var plist = level.players;
    for (var i = 0; i < plist.length; i++) {
      var pp = plist[i];
      var dist = Math.sqrt(Math.pow(pp.x - vault.cx, 2) + Math.pow(pp.z - vault.cz, 2));
      if (dist <= 28) {
        A.playSoundForPlayer(pp, 'abyssal:mimic_ambush', 1.0, 0.92, 0);
        if (isFakeTrap) {
          pp.tell(Text.of('§4§l[Rương Quái Giả] §cBẫy đã sập! Cả bảy chiếc rương giả trong phòng đồng loạt bật hàm lao tới!'));
        } else {
          pp.tell(Text.of('§4§l[Rương Quái Giả] §cHết thời gian bất động! Những chiếc rương quanh phòng đồng loạt thức dậy!'));
        }
      }
    }

    // Apply balanced Trigger B trap curse & damage to opener (or nearest TNT intruder within 16 blocks) + lighter splash to close teammates
    var cursed = triggerPlayer;
    if (!cursed && target && Math.sqrt(Math.pow(target.x - vault.cx, 2) + Math.pow(target.z - vault.cz, 2)) <= 16.0) {
      cursed = target;
    }
    if (isFakeTrap && cursed && !cursed.isCreative() && !cursed.isSpectator()) {
      cursed.potionEffects.add('minecraft:darkness', TRAP_DARKNESS_TICKS, 0, false, true);
      cursed.potionEffects.add('minecraft:blindness', TRAP_BLINDNESS_TICKS, 0, false, false);
      cursed.potionEffects.add('minecraft:nausea', TRAP_NAUSEA_TICKS, 0, false, true);
      cursed.potionEffects.add('minecraft:slowness', TRAP_SLOWNESS_TICKS, 1, false, true);
      A.addDread(cursed, TRAP_DREAD_GAIN);
      try {
        cursed.attack(TRAP_DAMAGE);
      } catch (e) {}

      // Co-op fairness: nearby room intruders (within 6.5 blocks) feel lighter shockwave
      for (var m = 0; m < plist.length; m++) {
        var mate = plist[m];
        if (mate === cursed || mate.isCreative() || mate.isSpectator()) continue;
        if (mate.distanceToEntity(cursed) <= 6.5) {
          mate.potionEffects.add('minecraft:darkness', 80, 0, false, true);
          mate.potionEffects.add('minecraft:slowness', 60, 0, false, true);
          A.addDread(mate, 8);
        }
      }
    }

    // Transform every remaining fake chest into an awakened Mimic
    for (var c = 0; c < vault.chests.length; c++) {
      var ch = vault.chests[c];
      if (ch.type !== 'fake' || !ch.active) continue;
      ch.active = 0;
      try {
        var blk = level.getBlock(ch.x, ch.y, ch.z);
        if (String(blk.id) === 'minecraft:chest') {
          if (blk.inventory) blk.inventory.clear();
          blk.set('minecraft:air');
        }
      } catch (e) {}
      spawnAwakenedMimic(server, level, ch.x, ch.y, ch.z, target);
    }

    saveVaultsToServer(server);
  }

  // --- Trigger A: Real Chest Opened -> Start 36.88s (738 ticks) Frozen Countdown (No Reset on 2nd/3rd!) ---
  function onRealChestOpened(server, vault, player) {
    if (vault.state !== 'idle') {
      // Do NOT reset timer if already counting down (greed is dangerous!)
      return;
    }
    vault.state = 'countdown';
    vault.ticksLeft = FROZEN_TICKS;
    vault.triggerPlayerName = String(player.username);
    saveVaultsToServer(server);

    A.playSoundForPlayer(player, 'abyssal:mimic_creak', 0.85, 0.9, 0);
    player.displayClientMessage(Text.of('§7§oNắp những chiếc rương quanh phòng khẽ cọt kẹt... rồi im bặt.'), true);

    var level = server.getLevel(vault.dim);
    if (level) {
      for (var c = 0; c < vault.chests.length; c++) {
        var ch = vault.chests[c];
        if (ch.type === 'fake' && ch.active) {
          server.runCommandSilent(
            'execute in ' + vault.dim + ' run particle minecraft:ash ' + (ch.x + 0.5) + ' ' + (ch.y + 0.9) + ' ' + (ch.z + 0.5) + ' 0.25 0.1 0.25 0.01 6'
          );
        }
      }
    }
  }

  // --- Balanced Vault Mimic Death Salvage Drops ---
  EntityEvents.death(function (event) {
    var ent = event.entity;
    if (!ent || !ent.persistentData || !ent.persistentData.contains('abyssal_vault_mimic')) return;
    try {
      ent.block.popItem(Item.of('minecraft:dark_oak_planks', randInt(1, 3)));
      var roll = Math.random();
      if (roll < 0.45) {
        ent.block.popItem(Item.of('minecraft:iron_ingot', randInt(1, 2)));
      } else if (roll < 0.75) {
        ent.block.popItem(Item.of('minecraft:gold_ingot', randInt(1, 2)));
      } else {
        ent.block.popItem(Item.of('minecraft:emerald', 1));
      }
      if (Math.random() < 0.25) {
        ent.block.popItem(Item.of('minecraft:experience_bottle', 1));
      }
      if (Math.random() < 0.12) {
        ent.block.popItem(Item.of('abyssal:lore_tablet_fragment', 1));
      }
    } catch (e) {}
  });

  // --- Chest Interaction & Anti-Cheese Break Hooks ---
  BlockEvents.rightClicked(function (event) {
    var player = event.player;
    if (!player || player.level.isClientSide()) return;
    if (String(event.hand) !== 'MAIN_HAND') return;
    if (String(event.block.id) !== 'minecraft:chest') return;

    var rec = findChestRecord(String(player.level.dimension), event.block.x, event.block.y, event.block.z);
    if (!rec) return;

    if (rec.chest.type === 'fake' && rec.chest.active) {
      // Trigger B: Fake chest opened -> cancel GUI, curse + instant room-wide ambush!
      event.cancel();
      awakenAllVaultMimics(player.server, rec.vault, player, true);
    } else if (rec.chest.type === 'real') {
      // Trigger A: Real chest opened -> allow looting, start 36.88s frozen timer if idle
      onRealChestOpened(player.server, rec.vault, player);
    }
  });

  BlockEvents.broken(function (event) {
    var player = event.player;
    if (!player || player.level.isClientSide()) return;
    if (String(event.block.id) !== 'minecraft:chest') return;

    var rec = findChestRecord(String(player.level.dimension), event.block.x, event.block.y, event.block.z);
    if (!rec) return;

    if (rec.chest.type === 'fake' && rec.chest.active) {
      // Anti-cheese: breaking a fake chest triggers full ambush immediately!
      event.cancel();
      awakenAllVaultMimics(player.server, rec.vault, player, true);
    } else if (rec.chest.type === 'real') {
      // Breaking a real chest to grab loot still counts as opening it
      onRealChestOpened(player.server, rec.vault, player);
    }
  });

  // --- Natural Underground Dungeon Vault Spawner (Non-Spammy 256x256 Region Grid) ---
  function isAreaSafeForNaturalVault(level, cx, cy, cz) {
    // Avoid overwriting player bases (chests, beds, furnaces, crafting tables, Abyssal blocks)
    for (var dx = -VAULT_HALF_W; dx <= VAULT_HALF_W; dx += 2) {
      for (var dz = -VAULT_HALF_W; dz <= VAULT_HALF_W; dz += 2) {
        for (var dy = -1; dy <= 4; dy += 2) {
          var bid = String(level.getBlock(cx + dx, cy + dy, cz + dz).id);
          if (bid.indexOf('abyssal:') === 0 || bid.indexOf('bed') !== -1 ||
              bid.indexOf('furnace') !== -1 || bid === 'minecraft:crafting_table' ||
              bid === 'minecraft:chest' || bid === 'minecraft:spawner' ||
              bid === 'minecraft:water' || bid === 'minecraft:lava') {
            return false;
          }
        }
      }
    }
    return true;
  }

  function trySpawnNaturalUndergroundVault(server, player) {
    if (String(player.level.dimension) !== 'minecraft:overworld') return;
    if (player.y > 32 || player.y < -44) return;
    if (player.isSpectator()) return;

    var rx = Math.floor(player.x / VAULT_REGION_SIZE);
    var rz = Math.floor(player.z / VAULT_REGION_SIZE);
    var regKey = rx + '_' + rz;

    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_vault_regions')) {
      pdata.put('abyssal_vault_regions', {});
    }
    var regions = pdata.getCompound('abyssal_vault_regions');
    if (regions.contains(regKey)) return;

    // Mark region rolled so we never spam-check the same region
    regions.putByte(regKey, 1);
    pdata.put('abyssal_vault_regions', regions);

    // 35% chance per underground 256x256 region
    if (Math.random() > 0.35) return;

    // Keep distance from Crypt/Core anchor
    var crypt = A.getSite(server, 'crypt');
    if (crypt && Math.abs(player.x - crypt.x) < 64 && Math.abs(player.z - crypt.z) < 64) return;

    // Place 18-24 blocks ahead of player
    var yawRad = (player.yRot * Math.PI) / 180.0;
    var dist = 20;
    var cx = Math.floor(player.x - Math.sin(yawRad) * dist);
    var cz = Math.floor(player.z + Math.cos(yawRad) * dist);
    var cy = Math.max(-42, Math.min(26, Math.floor(player.y)));

    if (!isAreaSafeForNaturalVault(player.level, cx, cy, cz)) return;

    // Orient doorway back toward player
    var dx = player.x - cx;
    var dz = player.z - cz;
    var rot = 0; // North (-Z)
    if (Math.abs(dx) > Math.abs(dz)) {
      rot = dx > 0 ? 1 : 3; // East or West
    } else {
      rot = dz > 0 ? 2 : 0; // South or North
    }

    buildFalseVault(server, player.level, cx, cy, cz, rot);
  }

  // --- Server Load & Tick Loop ---
  ServerEvents.loaded(function (event) {
    loadVaultsFromServer(event.server);
  });

  ServerEvents.tick(function (event) {
    var server = event.server;
    var tick = server.tickCount;

    // 1. Tick active countdown vaults every 2 ticks for tight 36.88s (738t) timing
    if (tick % 2 === 0) {
      var list = global.AbyssalFalseVaults;
      var dirty = false;

      for (var i = 0; i < list.length; i++) {
        var v = list[i];
        if (v.state === 'awakened') continue;

        var lvl = server.getLevel(v.dim);
        if (!lvl) continue;

        // Explosion/TNT anti-cheese check (every 20 ticks) ONLY when a player is within 32 blocks (avoids unloaded chunk loads & void_air false triggers!)
        if (tick % 20 === 0) {
          var playerNear = false;
          var nearPlayers = lvl.players;
          for (var np = 0; np < nearPlayers.length; np++) {
            var npl = nearPlayers[np];
            if (Math.abs(npl.x - v.cx) <= 32 && Math.abs(npl.z - v.cz) <= 32) {
              playerNear = true;
              break;
            }
          }
          if (playerNear) {
            var brokenFake = false;
            for (var c = 0; c < v.chests.length; c++) {
              var ch = v.chests[c];
              if (ch.type === 'fake' && ch.active) {
                try {
                  if (String(lvl.getBlock(ch.x, ch.y, ch.z).id) !== 'minecraft:chest') {
                    brokenFake = true;
                    break;
                  }
                } catch (e) {}
              }
            }
            if (brokenFake) {
              awakenAllVaultMimics(server, v, null, true);
              continue;
            }
          }
        }

        if (v.state !== 'countdown') continue;

        var prevTicks = v.ticksLeft;
        v.ticksLeft = Math.max(0, v.ticksLeft - 2);
        dirty = true;

        // Atmospheric horror cues during the 36.88s (738t) frozen window
        if ((prevTicks > 360 && v.ticksLeft <= 360) ||
            (prevTicks > 200 && v.ticksLeft <= 200) ||
            (prevTicks > 60 && v.ticksLeft <= 60)) {
          var isLate = v.ticksLeft <= 60;
          var isTen = v.ticksLeft <= 200 && !isLate;
          var pitch = isLate ? 0.70 : (isTen ? 0.78 : 0.88);
          var msg = isLate
            ? '§4§oChúng đang mở nắp...'
            : (isTen ? '§c§oTiếng khóa sắt kêu lách tách sau lưng ngươi...' : '§7§oCó tiếng gỗ khẽ rên rỉ trong bóng tối...');

          var plist = lvl.players;
          for (var p = 0; p < plist.length; p++) {
            var pl = plist[p];
            if (Math.abs(pl.x - v.cx) <= 22 && Math.abs(pl.z - v.cz) <= 22) {
              A.playSoundForPlayer(pl, 'abyssal:mimic_creak', isLate ? 0.95 : 0.75, pitch, 0);
              pl.displayClientMessage(Text.of(msg), true);
            }
          }
          for (var k = 0; k < v.chests.length; k++) {
            var fc = v.chests[k];
            if (fc.type === 'fake' && fc.active) {
              server.runCommandSilent(
                'execute in ' + v.dim + ' run particle minecraft:smoke ' + (fc.x + 0.5) + ' ' + (fc.y + 0.95) + ' ' + (fc.z + 0.5) + ' 0.2 0.1 0.2 0.01 ' + (isLate ? 8 : 4)
              );
            }
          }
        }

        // Exact 36.88s (738 ticks) expiration -> awaken all remaining Mimics!
        if (v.ticksLeft <= 0) {
          awakenAllVaultMimics(server, v, null, false);
          dirty = false;
        }
      }

      if (dirty && tick % 40 === 0) {
        saveVaultsToServer(server);
      }
    }

    // 2. Natural underground exploration check every 200 ticks (10s)
    if (tick % 200 === 0) {
      var players = server.players;
      for (var pi = 0; pi < players.length; pi++) {
        trySpawnNaturalUndergroundVault(server, players[pi]);
      }
    }
  });

  // Expose helper for `/abyssal spawn_false_vault` command
  global.AbyssalFalseVault = {
    spawnNearPlayer: function (server, player, showDebug) {
      var yawRad = (player.yRot * Math.PI) / 180.0;
      var lookX = -Math.sin(yawRad);
      var lookZ = Math.cos(yawRad);

      // Snap direction to nearest cardinal so the doorway faces the player cleanly
      var cx, cz, rot;
      if (Math.abs(lookX) >= Math.abs(lookZ)) {
        if (lookX >= 0) {
          cx = Math.floor(player.x) + 8;
          cz = Math.floor(player.z);
          rot = 3; // Doorway faces West (toward player)
        } else {
          cx = Math.floor(player.x) - 8;
          cz = Math.floor(player.z);
          rot = 1; // Doorway faces East (toward player)
        }
      } else {
        if (lookZ >= 0) {
          cx = Math.floor(player.x);
          cz = Math.floor(player.z) + 8;
          rot = 0; // Doorway faces North (toward player)
        } else {
          cx = Math.floor(player.x);
          cz = Math.floor(player.z) - 8;
          rot = 2; // Doorway faces South (toward player)
        }
      }
      var cy = Math.floor(player.y);
      var vault = buildFalseVault(server, player.level, cx, cy, cz, rot);

      player.tell(Text.of('§6§l[Phòng Chiến Lợi Phẩm Giả] §fĐã dựng hầm rương tại §e(' + cx + ', ' + cy + ', ' + cz + ') §7— 10 rương (tỷ lệ 7 giả : 3 thật, vị trí ngẫu nhiên).'));
      if (showDebug) {
        var realCoords = [];
        for (var i = 0; i < vault.chests.length; i++) {
          if (vault.chests[i].type === 'real') {
            realCoords.push('(' + vault.chests[i].x + ',' + vault.chests[i].y + ',' + vault.chests[i].z + ')');
          }
        }
        player.tell(Text.of('§a[DEBUG] 3 rương THẬT: §f' + realCoords.join(' · ')));
      }
      return vault;
    }
  };
})();
