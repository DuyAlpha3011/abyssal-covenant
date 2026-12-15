// priority: 35
// Abyssal Covenant — Phòng Chiến Lợi Phẩm Giả (False Treasure Room — 7:3 Mimic Vault)
// Built directly from voxel architectural blueprint `false_treasure_room_mimic_vault`:
// - 13x7x21 dark-gothic vaulted colonnade with gilded-blackstone inlaid floor runway,
//   stepped stone archway + twin iron-bar gate panels, recessed iron-bar soul-flame niches,
//   ribbed deepslate-brick vaulted ceiling with chains, alternating warm & soul lanterns, cobwebs,
//   and 10 identical wooden chests (5 left, 5 right) on raised stepped pedestals (exact 7 fake : 3 real).
// - Trigger A (open REAL chest): all 7 Mimics stay frozen for exact 36.88s (738 ticks) with eerie creak cues;
//   opening 2nd/3rd real chest does NOT reset timer; at 0 ticks all remaining Mimics awaken & attack.
// - Trigger B (open OR break/explode FAKE chest): cancels active timer, plays `abyssal:mimic_ambush`,
//   awakens ALL remaining Mimics at once, applies Darkness 8s + Blindness 2s + Nausea 7s + Slowness II 6s + 5.5 dmg + 15 Dread.

(function () {
  var A = global.Abyssal;

  var FROZEN_TICKS = 738; // 36.88s * 20 = 737.6 -> 738 ticks
  var VAULT_REGION_SIZE = 256;
  var VAULT_HALF_X = 6;   // 13 wide (-6..+6)
  var VAULT_HALF_Z = 10;  // 21 deep (-10..+10)
  var VAULT_HEIGHT = 7;   // 7 tall (cy..cy+6)

  // Mimic Combat Balance (7 vs 1..8 players)
  var MIMIC_HP = 30.0;
  var MIMIC_DMG = 5.5;
  var MIMIC_ARMOR = 4.0;
  var MIMIC_SPEED = 0.29;
  var MIMIC_KB_RES = 0.35;

  // Trigger B Trap Curse Balance
  var TRAP_DAMAGE = 5.5;          // 2.75 hearts
  var TRAP_DARKNESS_TICKS = 160;  // 8.0s
  var TRAP_BLINDNESS_TICKS = 40;  // 2.0s shock
  var TRAP_NAUSEA_TICKS = 140;    // 7.0s
  var TRAP_SLOWNESS_TICKS = 120;  // 6.0s Slowness II (amp 1)
  var TRAP_DREAD_GAIN = 15;

  // Blueprint layout: 10 chests in twin colonnade (5 left facing east, 5 right facing west)
  var BASE_CHEST_SLOTS = [
    { dx: -3, dz: -6, facing: 'east' },
    { dx: -3, dz: -3, facing: 'east' },
    { dx: -3, dz: 0,  facing: 'east' },
    { dx: -3, dz: 3,  facing: 'east' },
    { dx: -3, dz: 6,  facing: 'east' },
    { dx: 3,  dz: -6, facing: 'west' },
    { dx: 3,  dz: -3, facing: 'west' },
    { dx: 3,  dz: 0,  facing: 'west' },
    { dx: 3,  dz: 3,  facing: 'west' },
    { dx: 3,  dz: 6,  facing: 'west' }
  ];

  if (!global.AbyssalFalseVaults) {
    global.AbyssalFalseVaults = [];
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

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function saveVaultsToServer(server) {
    var out = [];
    var list = global.AbyssalFalseVaults;
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      var chestsOut = [];
      for (var c = 0; c < v.chests.length; c++) {
        var ch = v.chests[c];
        chestsOut.push({ x: ch.x, y: ch.y, z: ch.z, type: ch.type, active: ch.active ? 1 : 0 });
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
      if (Math.abs(v.cx - x) > 13 || Math.abs(v.cy - y) > 7 || Math.abs(v.cz - z) > 13) continue;
      for (var c = 0; c < v.chests.length; c++) {
        var ch = v.chests[c];
        if (ch.x === x && ch.y === y && ch.z === z) {
          return { vault: v, chest: ch };
        }
      }
    }
    return null;
  }

  // --- Medium-Rarity Loot for the 3 REAL Chests ---
  function populateRealChest(block) {
    var inv = block.inventory;
    if (!inv) return;
    inv.clear();

    var hasCreate = Platform.isLoaded('create');
    var items = [];

    items.push(Item.of('minecraft:iron_ingot', randInt(4, 9)));
    items.push(Item.of('minecraft:gold_ingot', randInt(3, 6)));
    if (Math.random() < 0.75) items.push(Item.of('minecraft:emerald', randInt(2, 5)));
    else items.push(Item.of('minecraft:amethyst_shard', randInt(4, 7)));

    if (hasCreate) {
      if (Math.random() < 0.65) items.push(Item.of('create:brass_ingot', randInt(2, 4)));
      if (Math.random() < 0.70) items.push(Item.of('create:andesite_alloy', randInt(4, 8)));
    }

    items.push(Item.of('minecraft:experience_bottle', randInt(3, 6)));
    if (Math.random() < 0.35) items.push(Item.of('minecraft:golden_apple', 1));
    if (Math.random() < 0.25) items.push(Item.of('minecraft:diamond', randInt(1, 2)));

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
      items.push(Item.of('minecraft:enchanted_book', { StoredEnchantments: [{ id: ep.id, lvl: ep.lvl }] }));
    }

    if (Math.random() < 0.35) {
      var pots = ['minecraft:strong_healing', 'minecraft:swiftness', 'minecraft:fire_resistance', 'minecraft:regeneration'];
      items.push(Item.of('minecraft:potion', { Potion: pots[Math.floor(Math.random() * pots.length)] }));
    }

    if (Math.random() < 0.30) items.push(Item.of('abyssal:lore_tablet_fragment', 1));
    if (Math.random() < 0.25) items.push(Item.of('abyssal:hearth_charm', 1));

    var slotOrder = shuffleIndices(27);
    for (var i = 0; i < items.length && i < slotOrder.length; i++) {
      try { inv.setStackInSlot(slotOrder[i], items[i]); }
      catch (e) { try { inv.insertItem(items[i], false); } catch (e2) {} }
    }
  }

  function pickWallBlock() {
    var r = Math.random();
    if (r < 0.48) return 'minecraft:deepslate_bricks';
    if (r < 0.74) return 'minecraft:cracked_deepslate_bricks';
    if (r < 0.88) return 'minecraft:stone_bricks';
    return 'minecraft:mossy_stone_bricks';
  }

  function pickFloorBlock() {
    var r = Math.random();
    if (r < 0.55) return 'minecraft:deepslate_tiles';
    if (r < 0.82) return 'minecraft:cracked_deepslate_tiles';
    return 'minecraft:mossy_stone_bricks';
  }

  function rotateOffset(dx, dz, facingDir, rotSteps) {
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

  function setRot(level, cx, cy, cz, dx, dy, dz, rot, blockId, props) {
    var rPos = rotateOffset(dx, dz, 'north', rot);
    var blk = level.getBlock(cx + rPos.dx, cy + dy, cz + rPos.dz);
    if (props) blk.set(blockId, props);
    else blk.set(blockId);
  }

  // --- Blueprint-Faithful Gothic Colonnade Vault Builder (13x7x21) ---
  function buildFalseVault(server, level, cx, cy, cz, rotSteps) {
    var rot = (rotSteps || 0) % 4;
    var dim = String(level.dimension);

    // 1. Main Shell: gilded-blackstone inlaid runway, ribbed vaulted ceiling, layered walls
    for (var dx = -VAULT_HALF_X; dx <= VAULT_HALF_X; dx++) {
      for (var dz = -VAULT_HALF_Z; dz <= VAULT_HALF_Z; dz++) {
        var isEdgeX = Math.abs(dx) === VAULT_HALF_X;
        var isEdgeZ = Math.abs(dz) === VAULT_HALF_Z;
        var isDoorway = (dz === -VAULT_HALF_Z && Math.abs(dx) <= 2);
        var isRibZ = (dz === -7 || dz === -4 || dz === -1 || dz === 2 || dz === 5 || dz === 8);

        // Floor: gilded blackstone & chiseled deepslate inlaid central runway (-1..+1)
        var floorId;
        if (dx === 0 && (dz % 2 === 0)) floorId = 'minecraft:chiseled_deepslate';
        else if (dx === 0) floorId = 'minecraft:polished_deepslate';
        else if (Math.abs(dx) === 1 && (dz % 2 !== 0)) floorId = 'minecraft:gilded_blackstone';
        else if (Math.abs(dx) === 1) floorId = 'minecraft:polished_blackstone_bricks';
        else floorId = pickFloorBlock();

        setRot(level, cx, cy, cz, dx, -1, dz, rot, floorId);
        setRot(level, cx, cy, cz, dx, -2, dz, rot, 'minecraft:deepslate_bricks');

        // Outer roof cap
        setRot(level, cx, cy, cz, dx, VAULT_HEIGHT, dz, rot, 'minecraft:deepslate_bricks');

        for (var dy = 0; dy <= VAULT_HEIGHT - 1; dy++) {
          if (isDoorway && dy <= 4) {
            setRot(level, cx, cy, cz, dx, dy, dz, rot, dy === 4 && Math.abs(dx) === 2 ? 'minecraft:deepslate_brick_slab' : 'minecraft:air', dy === 4 && Math.abs(dx) === 2 ? { type: 'top' } : null);
          } else if (isEdgeX || isEdgeZ) {
            if (isEdgeZ && dz === VAULT_HALF_Z && dy >= 1 && dy <= 2 && Math.abs(dx) === 2) {
              // Twin back-wall iron-bar grate alcoves (blueprint detail)
              setRot(level, cx, cy, cz, dx, dy, dz, rot, 'minecraft:iron_bars');
            } else if (isEdgeX && isRibZ && dy <= 4) {
              // Ribbed side pilasters with dark-oak corbel cap
              setRot(level, cx, cy, cz, dx, dy, dz, rot, dy === 4 ? 'minecraft:dark_oak_planks' : 'minecraft:polished_deepslate');
            } else {
              setRot(level, cx, cy, cz, dx, dy, dz, rot, pickWallBlock());
            }
          } else if (dy === VAULT_HEIGHT - 1) {
            // Barrel-vaulted ceiling ribs
            if (Math.abs(dx) >= 4 || isRibZ) {
              setRot(level, cx, cy, cz, dx, dy, dz, rot, 'minecraft:deepslate_bricks');
            } else {
              setRot(level, cx, cy, cz, dx, dy, dz, rot, 'minecraft:deepslate_brick_slab', { type: 'top' });
            }
          } else if (dy === VAULT_HEIGHT - 2 && Math.abs(dx) === 5) {
            // Stepped ceiling haunches along outer walls
            setRot(level, cx, cy, cz, dx, dy, dz, rot, 'minecraft:deepslate_brick_slab', { type: 'top' });
          } else {
            setRot(level, cx, cy, cz, dx, dy, dz, rot, 'minecraft:air');
          }
        }
      }
    }

    // 2. Twin Entrance Iron-Bar Gate Panels (dx = +-3, dz = -9, dy = 0..4 — iconic foreground frame!)
    for (var gy = 0; gy <= 4; gy++) {
      setRot(level, cx, cy, cz, -3, gy, -9, rot, 'minecraft:iron_bars');
      setRot(level, cx, cy, cz, 3, gy, -9, rot, 'minecraft:iron_bars');
      setRot(level, cx, cy, cz, -4, gy, -9, rot, gy === 4 ? 'minecraft:polished_deepslate' : 'minecraft:iron_bars');
      setRot(level, cx, cy, cz, 4, gy, -9, rot, gy === 4 ? 'minecraft:polished_deepslate' : 'minecraft:iron_bars');
    }

    // 3. Recessed Side Wall Soul-Flame Grated Niches (blueprint glowing blue soul fire behind iron bars!)
    var nicheZs = [-6, 0, 6];
    for (var ni = 0; ni < nicheZs.length; ni++) {
      var nz = nicheZs[ni];
      for (var side = -1; side <= 1; side += 2) {
        setRot(level, cx, cy, cz, side * 5, 1, nz, rot, 'minecraft:iron_bars');
        setRot(level, cx, cy, cz, side * 5, 2, nz, rot, 'minecraft:iron_bars');
        setRot(level, cx, cy, cz, side * 6, 1, nz, rot, 'minecraft:soul_campfire');
        setRot(level, cx, cy, cz, side * 6, 2, nz, rot, 'minecraft:air');
      }
    }

    // 4. Alternating Hanging Warm Lanterns & Blue Soul Lanterns on Chains + Cobwebs (blueprint signature!)
    var lanternZs = [-6, -2, 2, 6];
    for (var li = 0; li < lanternZs.length; li++) {
      var lz = lanternZs[li];
      var isWarmLeft = (li % 2 === 0);
      setRot(level, cx, cy, cz, -2, 5, lz, rot, 'minecraft:chain');
      setRot(level, cx, cy, cz, -2, 4, lz, rot, isWarmLeft ? 'minecraft:lantern' : 'minecraft:soul_lantern', { hanging: 'true' });
      setRot(level, cx, cy, cz, 2, 5, lz, rot, 'minecraft:chain');
      setRot(level, cx, cy, cz, 2, 4, lz, rot, isWarmLeft ? 'minecraft:soul_lantern' : 'minecraft:lantern', { hanging: 'true' });
    }

    // Cobwebs draped in high vaulted corners
    var webs = [[-4, 4, -8], [4, 4, -8], [-4, 4, -2], [4, 4, 2], [-4, 4, 7], [4, 4, 7]];
    for (var wi = 0; wi < webs.length; wi++) {
      setRot(level, cx, cy, cz, webs[wi][0], webs[wi][1], webs[wi][2], rot, 'minecraft:cobweb');
    }

    // Short stepped stone threshold outside North archway
    for (var ex = -2; ex <= 2; ex++) {
      for (var ez = -12; ez <= -11; ez++) {
        setRot(level, cx, cy, cz, ex, -1, ez, rot, 'minecraft:deepslate_tiles');
        for (var edy = 0; edy <= 3; edy++) {
          setRot(level, cx, cy, cz, ex, edy, ez, rot, 'minecraft:air');
        }
      }
    }

    // 5. Assign guaranteed 3 REAL : 7 FAKE chests on 10 identical stepped stone pedestals!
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
      var by = cy + 1;
      var bz = cz + rSlot.dz;

      // Stepped pedestal base (center polished deepslate + flanking deepslate slabs along Z)
      setRot(level, cx, cy, cz, slot.dx, 0, slot.dz, rot, 'minecraft:polished_deepslate');
      setRot(level, cx, cy, cz, slot.dx, 0, slot.dz - 1, rot, 'minecraft:deepslate_brick_slab', { type: 'bottom' });
      setRot(level, cx, cy, cz, slot.dx, 0, slot.dz + 1, rot, 'minecraft:deepslate_brick_slab', { type: 'bottom' });
      var innerX = slot.dx < 0 ? slot.dx + 1 : slot.dx - 1;
      setRot(level, cx, cy, cz, innerX, 0, slot.dz, rot, 'minecraft:deepslate_brick_slab', { type: 'bottom' });

      var blk = level.getBlock(bx, by, bz);
      blk.set('minecraft:chest', { facing: rSlot.facing, type: 'single' });

      var isReal = !!realSet[i];
      if (isReal) populateRealChest(blk);
      else if (blk.inventory) blk.inventory.clear();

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

    if (!ent) ent = level.createEntity('minecraft:vindicator');
    if (!ent) return null;

    ent.setPosition(x + 0.5, y + 0.1, z + 0.5);

    try {
      ent.mergeNbt({
        DeathLootTable: 'minecraft:empty',
        dormant: 0,
        Dormant: 0,
        PersistenceRequired: 0
      });
    } catch (e) {}

    ent.customName = Text.of('§4Rương Quái Giả');
    ent.customNameVisible = true;

    try {
      if (usedArtifacts && typeof ent.setDormant === 'function') ent.setDormant(false);
    } catch (e) {}

    try {
      ent.setAttributeBaseValue('minecraft:generic.max_health', MIMIC_HP);
      ent.health = MIMIC_HP;
    } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.attack_damage', MIMIC_DMG); } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.armor', MIMIC_ARMOR); } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.movement_speed', MIMIC_SPEED); } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.knockback_resistance', MIMIC_KB_RES); } catch (e) {}

    ent.potionEffects.add('minecraft:fire_resistance', 6000, 0, false, false);
    ent.spawn();
    ent.persistentData.putByte('abyssal_vault_mimic', 1);

    if (targetPlayer && targetPlayer.isAlive()) {
      try { ent.setTarget(targetPlayer); } catch (e) {}
    }

    var pDim = String(level.dimension);
    server.runCommandSilent(
      'execute in ' + pDim + ' run particle minecraft:poof ' + (x + 0.5) + ' ' + (y + 0.6) + ' ' + (z + 0.5) + ' 0.35 0.35 0.35 0.05 14'
    );
    server.runCommandSilent(
      'execute in ' + pDim + ' run particle minecraft:block minecraft:dark_oak_planks ' + (x + 0.5) + ' ' + (y + 0.5) + ' ' + (z + 0.5) + ' 0.3 0.3 0.3 0.12 18'
    );

    return ent;
  }

  function awakenAllVaultMimics(server, vault, triggerPlayer, isFakeTrap) {
    if (vault.state === 'awakened') return;
    vault.state = 'awakened';
    vault.ticksLeft = 0;

    var level = server.getLevel(vault.dim);
    if (!level) {
      saveVaultsToServer(server);
      return;
    }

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

    var plist = level.players;
    for (var i = 0; i < plist.length; i++) {
      var pp = plist[i];
      var dist = Math.sqrt(Math.pow(pp.x - vault.cx, 2) + Math.pow(pp.z - vault.cz, 2));
      if (dist <= 32) {
        A.playSoundForPlayer(pp, 'abyssal:mimic_ambush', 1.0, 0.92, 0);
        if (isFakeTrap) {
          pp.tell(Text.of('§4§l[Rương Quái Giả] §cBẫy đã sập! Cả bảy chiếc rương giả trong phòng đồng loạt bật hàm lao tới!'));
        } else {
          pp.tell(Text.of('§4§l[Rương Quái Giả] §cHết thời gian bất động! Những chiếc rương quanh phòng đồng loạt thức dậy!'));
        }
      }
    }

    var cursed = triggerPlayer;
    if (!cursed && target && Math.sqrt(Math.pow(target.x - vault.cx, 2) + Math.pow(target.z - vault.cz, 2)) <= 18.0) {
      cursed = target;
    }
    if (isFakeTrap && cursed && !cursed.isCreative() && !cursed.isSpectator()) {
      cursed.potionEffects.add('minecraft:darkness', TRAP_DARKNESS_TICKS, 0, false, true);
      cursed.potionEffects.add('minecraft:blindness', TRAP_BLINDNESS_TICKS, 0, false, false);
      cursed.potionEffects.add('minecraft:nausea', TRAP_NAUSEA_TICKS, 0, false, true);
      cursed.potionEffects.add('minecraft:slowness', TRAP_SLOWNESS_TICKS, 1, false, true);
      A.addDread(cursed, TRAP_DREAD_GAIN);
      try { cursed.attack(TRAP_DAMAGE); } catch (e) {}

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

  function onRealChestOpened(server, vault, player) {
    if (vault.state !== 'idle') return;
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

  EntityEvents.death(function (event) {
    var ent = event.entity;
    if (!ent || !ent.persistentData || !ent.persistentData.contains('abyssal_vault_mimic')) return;
    try {
      ent.block.popItem(Item.of('minecraft:dark_oak_planks', randInt(1, 3)));
      var roll = Math.random();
      if (roll < 0.45) ent.block.popItem(Item.of('minecraft:iron_ingot', randInt(1, 2)));
      else if (roll < 0.75) ent.block.popItem(Item.of('minecraft:gold_ingot', randInt(1, 2)));
      else ent.block.popItem(Item.of('minecraft:emerald', 1));
      if (Math.random() < 0.25) ent.block.popItem(Item.of('minecraft:experience_bottle', 1));
      if (Math.random() < 0.12) ent.block.popItem(Item.of('abyssal:lore_tablet_fragment', 1));
    } catch (e) {}
  });

  BlockEvents.rightClicked(function (event) {
    var player = event.player;
    if (!player || player.level.isClientSide()) return;
    if (String(event.hand) !== 'MAIN_HAND') return;
    if (String(event.block.id) !== 'minecraft:chest') return;

    var rec = findChestRecord(String(player.level.dimension), event.block.x, event.block.y, event.block.z);
    if (!rec) return;

    if (rec.chest.type === 'fake' && rec.chest.active) {
      event.cancel();
      awakenAllVaultMimics(player.server, rec.vault, player, true);
    } else if (rec.chest.type === 'real') {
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
      event.cancel();
      awakenAllVaultMimics(player.server, rec.vault, player, true);
    } else if (rec.chest.type === 'real') {
      onRealChestOpened(player.server, rec.vault, player);
    }
  });

  function isAreaSafeForNaturalVault(level, cx, cy, cz) {
    for (var dx = -VAULT_HALF_X; dx <= VAULT_HALF_X; dx += 3) {
      for (var dz = -VAULT_HALF_Z; dz <= VAULT_HALF_Z; dz += 3) {
        for (var dy = -1; dy <= VAULT_HEIGHT - 1; dy += 2) {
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
    if (!pdata.contains('abyssal_vault_regions')) pdata.put('abyssal_vault_regions', {});
    var regions = pdata.getCompound('abyssal_vault_regions');
    if (regions.contains(regKey)) return;

    regions.putByte(regKey, 1);
    pdata.put('abyssal_vault_regions', regions);

    if (Math.random() > 0.35) return;

    var crypt = A.getSite(server, 'crypt');
    if (crypt && Math.abs(player.x - crypt.x) < 64 && Math.abs(player.z - crypt.z) < 64) return;

    var yawRad = (player.yRot * Math.PI) / 180.0;
    var cx = Math.floor(player.x - Math.sin(yawRad) * 24);
    var cz = Math.floor(player.z + Math.cos(yawRad) * 24);
    var cy = Math.max(-42, Math.min(24, Math.floor(player.y)));

    if (!isAreaSafeForNaturalVault(player.level, cx, cy, cz)) return;

    var dx = player.x - cx;
    var dz = player.z - cz;
    var rot = 0;
    if (Math.abs(dx) > Math.abs(dz)) rot = dx > 0 ? 1 : 3;
    else rot = dz > 0 ? 2 : 0;

    buildFalseVault(server, player.level, cx, cy, cz, rot);
  }

  ServerEvents.loaded(function (event) {
    loadVaultsFromServer(event.server);
  });

  ServerEvents.tick(function (event) {
    var server = event.server;
    var tick = server.tickCount;

    if (tick % 2 === 0) {
      var list = global.AbyssalFalseVaults;
      var dirty = false;

      for (var i = 0; i < list.length; i++) {
        var v = list[i];
        if (v.state === 'awakened') continue;

        var lvl = server.getLevel(v.dim);
        if (!lvl) continue;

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
            if (Math.abs(pl.x - v.cx) <= 26 && Math.abs(pl.z - v.cz) <= 26) {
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

        if (v.ticksLeft <= 0) {
          awakenAllVaultMimics(server, v, null, false);
          dirty = false;
        }
      }

      if (dirty && tick % 40 === 0) saveVaultsToServer(server);
    }

    if (tick % 200 === 0) {
      var players = server.players;
      for (var pi = 0; pi < players.length; pi++) {
        trySpawnNaturalUndergroundVault(server, players[pi]);
      }
    }
  });

  global.AbyssalFalseVault = {
    spawnNearPlayer: function (server, player, showDebug) {
      var yawRad = (player.yRot * Math.PI) / 180.0;
      var lookX = -Math.sin(yawRad);
      var lookZ = Math.cos(yawRad);

      var cx, cz, rot;
      if (Math.abs(lookX) >= Math.abs(lookZ)) {
        if (lookX >= 0) { cx = Math.floor(player.x) + 13; cz = Math.floor(player.z); rot = 3; }
        else { cx = Math.floor(player.x) - 13; cz = Math.floor(player.z); rot = 1; }
      } else {
        if (lookZ >= 0) { cx = Math.floor(player.x); cz = Math.floor(player.z) + 13; rot = 0; }
        else { cx = Math.floor(player.x); cz = Math.floor(player.z) - 13; rot = 2; }
      }
      var cy = Math.floor(player.y);
      var vault = buildFalseVault(server, player.level, cx, cy, cz, rot);

      player.tell(Text.of('§6§l[Phòng Chiến Lợi Phẩm Giả] §fĐã dựng đại sảnh hầm rương gothic (13×7×21) tại §e(' + cx + ', ' + cy + ', ' + cz + ') §7— 10 rương (5 trái, 5 phải · tỷ lệ 7 giả : 3 thật ngẫu nhiên).'));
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
