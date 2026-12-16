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

  // Mimic Combat Balance (Predatory Vault & Wild Mimics)
  var MIMIC_HP = 30.0;
  var WILD_MIMIC_HP = 32.0;
  var MIMIC_DMG = 5.5;
  var MIMIC_ARMOR = 4.0;
  var MIMIC_SPEED = 0.38;
  var MIMIC_KB_RES = 0.35;

  if (!global.AbyssalCheckedWildChests) {
    global.AbyssalCheckedWildChests = {};
  }
  if (!global.AbyssalTempCobwebs) {
    global.AbyssalTempCobwebs = [];
  }

  function clearAllTempCobwebs(server) {
    var list = global.AbyssalTempCobwebs;
    if (!list) return;
    while (list.length > 0) {
      var cw = list.pop();
      try {
        var lvl = server.getLevel(cw.dim);
        if (lvl && String(lvl.getBlock(cw.x, cw.y, cw.z).id) === 'minecraft:cobweb') {
          lvl.getBlock(cw.x, cw.y, cw.z).set('minecraft:air');
        }
      } catch (e) {}
    }
  }

  ServerEvents.unloaded(function (event) {
    clearAllTempCobwebs(event.server);
  });

  // Cursed Chest Trap Eruption: spews 2 arcing splash hazard potions + 1-2 temporary cobwebs (auto-cleared after 12s!) + witch particles
  // Called ONLY for the single triggered fake chest (or a Wild Mimic chest) — NEVER all 7 vault chests at once!
  function eruptCursedChestTraps(server, level, x, y, z, targetPlayer) {
    var dim = String(level.dimension);

    // 1. Toxic / witch particle burst
    try {
      server.runCommandSilent(
        'execute in ' + dim + ' run particle minecraft:witch ' + (x + 0.5) + ' ' + (y + 0.7) + ' ' + (z + 0.5) + ' 0.45 0.35 0.45 0.08 22'
      );
      server.runCommandSilent(
        'execute in ' + dim + ' run particle minecraft:smoke ' + (x + 0.5) + ' ' + (y + 0.6) + ' ' + (z + 0.5) + ' 0.35 0.25 0.35 0.04 14'
      );
    } catch (eP) {}

    // 2. Spew 2 arcing thrown splash hazard potions (poison + slowness or weakness) out of the shattered chest
    var secondPot = Math.random() < 0.5 ? 'minecraft:slowness' : 'minecraft:weakness';
    var volley = ['minecraft:poison', secondPot];
    for (var pi = 0; pi < volley.length; pi++) {
      try {
        var potEnt = level.createEntity('minecraft:potion');
        if (potEnt) {
          potEnt.setPosition(x + 0.5, y + 0.85, z + 0.5);
          potEnt.mergeNbt({
            Item: { id: 'minecraft:splash_potion', Count: 1, tag: { Potion: volley[pi] } }
          });
          var ang = (pi === 0 ? 0.6 : -0.6) + (Math.random() - 0.5) * 0.5;
          var vx = Math.cos(ang) * 0.22;
          var vz = Math.sin(ang) * 0.22;
          if (targetPlayer && targetPlayer.isAlive()) {
            var dx = targetPlayer.x - (x + 0.5);
            var dz = targetPlayer.z - (z + 0.5);
            var dLen = Math.max(0.5, Math.sqrt(dx * dx + dz * dz));
            vx = (dx / dLen) * 0.24 + (pi === 0 ? -0.09 : 0.09);
            vz = (dz / dLen) * 0.24 + (pi === 0 ? 0.09 : -0.09);
          }
          potEnt.setMotion(vx, 0.34 + pi * 0.06, vz);
          potEnt.spawn();
        }
      } catch (ePot) {}
    }

    // 3. Scatter 1-2 temporary cobweb snare traps near the shattered chest (auto-cleared after 240t = 12s!)
    var webCount = 1 + Math.floor(Math.random() * 2); // 1 or 2
    var offsets = shuffleIndices(8);
    var ring = [
      [-1, 0], [1, 0], [0, -1], [0, 1],
      [-1, -1], [1, -1], [-1, 1], [1, 1]
    ];
    var placedWebs = 0;
    for (var wi = 0; wi < offsets.length && placedWebs < webCount; wi++) {
      var off = ring[offsets[wi]];
      var wx = x + off[0];
      var wz = z + off[1];
      var wy = y;
      try {
        // Drop to floor level if chest was on a 1-block pedestal
        if (String(level.getBlock(wx, wy, wz).id) === 'minecraft:air' &&
            String(level.getBlock(wx, wy - 1, wz).id) === 'minecraft:air') {
          wy = y - 1;
        }
        var targetBlk = level.getBlock(wx, wy, wz);
        var belowId = String(level.getBlock(wx, wy - 1, wz).id);
        if (String(targetBlk.id) === 'minecraft:air' && belowId !== 'minecraft:air' && belowId !== 'minecraft:water') {
          targetBlk.set('minecraft:cobweb');
          placedWebs++;
          var rec = { dim: dim, x: wx, y: wy, z: wz };
          global.AbyssalTempCobwebs.push(rec);
          (function (d, rx, ry, rz) {
            server.scheduleInTicks(240, function () {
              try {
                var lvl2 = server.getLevel(d);
                if (lvl2 && String(lvl2.getBlock(rx, ry, rz).id) === 'minecraft:cobweb') {
                  lvl2.getBlock(rx, ry, rz).set('minecraft:air');
                }
              } catch (eC) {}
              var q = global.AbyssalTempCobwebs;
              for (var qi = q.length - 1; qi >= 0; qi--) {
                if (q[qi].dim === d && q[qi].x === rx && q[qi].y === ry && q[qi].z === rz) {
                  q.splice(qi, 1);
                }
              }
            });
          })(dim, wx, wy, wz);
        }
      } catch (eW) {}
    }
  }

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
    // Store as JSON string — 100% immune to Rhino nested-array ListTag CompoundTag.put() exceptions!
    server.persistentData.putString('abyssal_false_vaults_json', JSON.stringify(out));
  }

  function loadVaultsFromServer(server) {
    global.AbyssalFalseVaults = [];
    var pdata = server.persistentData;
    if (pdata.contains('abyssal_false_vaults_json')) {
      try {
        var raw = String(pdata.getString('abyssal_false_vaults_json'));
        if (raw && raw.length > 1) {
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            global.AbyssalFalseVaults = parsed;
            return;
          }
        }
      } catch (e) {
        console.warn('[Abyssal] Failed parsing abyssal_false_vaults_json: ' + e);
      }
    }
    // Backwards-compatible fallback for older saves
    if (!pdata.contains('abyssal_false_vaults')) return;
    try {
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
    } catch (e2) {}
  }

  function findChestRecord(dim, x, y, z) {
    var list = global.AbyssalFalseVaults;
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      if (v.dim !== dim) continue;
      if (Math.abs(v.cx - x) > 20 || Math.abs(v.cy - y) > 12 || Math.abs(v.cz - z) > 20) continue;
      for (var c = 0; c < v.chests.length; c++) {
        var ch = v.chests[c];
        if (ch.x === x && ch.y === y && ch.z === z) {
          return { vault: v, chest: ch };
        }
      }
    }
    return null;
  }

  function clearChestInventory(level, x, y, z) {
    try {
      var blk = level.getBlock(x, y, z);
      var inv = blk.inventory;
      if (inv) {
        try { inv.clear(); return; } catch (e1) {}
      }
      var be = blk.entity;
      if (be && typeof be.clearContent === 'function') {
        be.clearContent();
      }
    } catch (e) {}
  }

  function safeItem(id, count, nbtObj) {
    try {
      if (nbtObj) return Item.of(id, count || 1, nbtObj);
      return Item.of(id, count || 1);
    } catch (e) {
      return null;
    }
  }

  // --- Medium-Rarity Loot for the 3 REAL Chests (returns exact stack count placed) ---
  function populateRealChest(level, x, y, z) {
    var block = level.getBlock(x, y, z);
    var inv = null;
    try { inv = block.inventory; } catch (e) {}
    var be = null;
    try { be = block.entity; } catch (e) {}
    if (!inv && !be) return 0;

    clearChestInventory(level, x, y, z);

    var hasCreate = Platform.isLoaded('create');
    var items = [];
    function pushItem(st) { if (st && !st.empty) items.push(st); }

    pushItem(safeItem('minecraft:iron_ingot', randInt(4, 9)));
    pushItem(safeItem('minecraft:gold_ingot', randInt(3, 6)));
    if (Math.random() < 0.75) pushItem(safeItem('minecraft:emerald', randInt(2, 5)));
    else pushItem(safeItem('minecraft:amethyst_shard', randInt(4, 7)));

    if (hasCreate) {
      if (Math.random() < 0.65) pushItem(safeItem('create:brass_ingot', randInt(2, 4)));
      if (Math.random() < 0.70) pushItem(safeItem('create:andesite_alloy', randInt(4, 8)));
    }

    pushItem(safeItem('minecraft:experience_bottle', randInt(3, 6)));
    if (Math.random() < 0.35) pushItem(safeItem('minecraft:golden_apple', 1));
    if (Math.random() < 0.25) pushItem(safeItem('minecraft:diamond', randInt(1, 2)));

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
      pushItem(safeItem('minecraft:enchanted_book', 1, { StoredEnchantments: [{ id: ep.id, lvl: ep.lvl }] }));
    }

    if (Math.random() < 0.35) {
      var pots = ['minecraft:strong_healing', 'minecraft:swiftness', 'minecraft:fire_resistance', 'minecraft:regeneration'];
      pushItem(safeItem('minecraft:potion', 1, { Potion: pots[Math.floor(Math.random() * pots.length)] }));
    }

    if (Math.random() < 0.30) pushItem(safeItem('abyssal:lore_tablet_fragment', 1));
    if (Math.random() < 0.25) pushItem(safeItem('abyssal:hearth_charm', 1));

    var slotOrder = shuffleIndices(27);
    var placed = 0;
    for (var i = 0; i < items.length && i < slotOrder.length; i++) {
      var done = false;
      if (inv) {
        try {
          inv.setStackInSlot(slotOrder[i], items[i]);
          done = true;
        } catch (e1) {
          try {
            inv.insertItem(slotOrder[i], items[i], false);
            done = true;
          } catch (e2) {}
        }
      }
      if (!done && be && typeof be.setItem === 'function') {
        try {
          be.setItem(slotOrder[i], items[i]);
          done = true;
        } catch (e3) {}
      }
      if (done) placed++;
    }
    try { if (be && typeof be.setChanged === 'function') be.setChanged(); } catch (e4) {}
    return placed;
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

  // --- Blueprint-Faithful Gothic Colonnade Vault Builder (.nbt Template preferred, procedural fallback) ---
  function buildFalseVault(server, level, cx, cy, cz, rotSteps) {
    var rot = (rotSteps || 0) % 4;
    var dim = String(level.dimension);

    // Try placing real Minecraft .nbt Structure Template `abyssal:false_vault` if available!
    var fvManifest = global.AbyssalWorld && global.AbyssalWorld.getManifest('false_vault');
    if (fvManifest && fvManifest.anchors) {
      var sx = (fvManifest.size && fvManifest.size[0]) || 21;
      var sy = (fvManifest.size && fvManifest.size[1]) || 12;
      var sz = (fvManifest.size && fvManifest.size[2]) || 29;
      var gOff = (fvManifest.ground_y !== undefined) ? fvManifest.ground_y : 1;
      var ox = cx - Math.floor(sx / 2);
      var oy = (cy - 1) - gOff;
      var oz = cz - Math.floor(sz / 2);
      if (typeof global.AbyssalWorld.sealSubterraneanWaterproof === 'function') {
        global.AbyssalWorld.sealSubterraneanWaterproof(level, ox, oy, oz, sx, sy - 1, sz);
      }
      var anchors = global.AbyssalWorld.placeAbyssalTemplate(server, level, 'false_vault', ox, oy, oz, 'none', {});
      if (typeof global.AbyssalWorld.drainSubterraneanInterior === 'function') {
        global.AbyssalWorld.drainSubterraneanInterior(level, ox, oy, oz, sx, sy - 1, sz);
      }
      if (anchors) {
        var chestKeys = [];
        var oneBased = !anchors['chest_0'] && !!anchors['chest_1'];
        for (var ci = 0; ci < 10; ci++) {
          var key = 'chest_' + (oneBased ? (ci + 1) : ci);
          if (anchors[key]) chestKeys.push(anchors[key]);
        }
        if (chestKeys.length === 10) {
          var tOrder = shuffleIndices(10);
          var tRealSet = {};
          tRealSet[tOrder[0]] = true;
          tRealSet[tOrder[1]] = true;
          tRealSet[tOrder[2]] = true;
          var tChests = [];
          var tTotalStacks = 0;
          for (var ti = 0; ti < 10; ti++) {
            var pos = chestKeys[ti];
            var tBlk = level.getBlock(pos.x, pos.y, pos.z);
            if (String(tBlk.id) !== 'minecraft:chest') {
              tBlk.set('minecraft:chest', { facing: ti < 5 ? 'east' : 'west', type: 'single' });
            }
            var isR = !!tRealSet[ti];
            if (isR) tTotalStacks += populateRealChest(level, pos.x, pos.y, pos.z);
            else clearChestInventory(level, pos.x, pos.y, pos.z);
            tChests.push({ x: pos.x, y: pos.y, z: pos.z, type: isR ? 'real' : 'fake', active: 1 });
          }
          var tVault = {
            id: 'fv_' + cx + '_' + cy + '_' + cz + '_' + server.tickCount,
            dim: dim,
            cx: cx,
            cy: cy,
            cz: cz,
            state: 'idle',
            ticksLeft: 0,
            triggerPlayerName: '',
            usedTemplate: true,
            totalRealStacks: tTotalStacks,
            chests: tChests
          };
          global.AbyssalFalseVaults.push(tVault);
          saveVaultsToServer(server);
          return tVault;
        }
      }
    }

    // Procedural Gothic Colonnade Fallback (used if .nbt template not yet generated)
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
    var fTotalStacks = 0;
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
      if (isReal) fTotalStacks += populateRealChest(level, bx, by, bz);
      else clearChestInventory(level, bx, by, bz);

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
      usedTemplate: false,
      totalRealStacks: fTotalStacks,
      chests: chestRecords
    };
    global.AbyssalFalseVaults.push(vaultObj);
    saveVaultsToServer(server);
    return vaultObj;
  }

  // Force-delete a fake/wild chest block completely (so ZERO chest ever stays behind under the Mimic!)
  function destroyMimicChestBlock(server, level, x, y, z) {
    var pDim = String(level.dimension);
    clearChestInventory(level, x, y, z);
    try {
      level.getBlock(x, y, z).set('minecraft:air');
    } catch (e1) {}
    try {
      server.runCommandSilent('execute in ' + pDim + ' run setblock ' + x + ' ' + y + ' ' + z + ' minecraft:air replace');
    } catch (e2) {}
    // 1-tick confirmation sweep in case a cancelled right-click resynced the blockstate
    server.scheduleInTicks(1, function () {
      try {
        var lvl2 = server.getLevel(pDim);
        if (lvl2) {
          var b2 = lvl2.getBlock(x, y, z);
          var id2 = String(b2.id);
          if (id2 === 'minecraft:chest' || id2 === 'minecraft:trapped_chest') {
            clearChestInventory(lvl2, x, y, z);
            b2.set('minecraft:air');
            server.runCommandSilent('execute in ' + pDim + ' run setblock ' + x + ' ' + y + ' ' + z + ' minecraft:air replace');
          }
        }
      } catch (e3) {}
    });
  }

  function launchMimicLunge(ent, targetPlayer, hPower, vPower) {
    if (!ent || !targetPlayer || !targetPlayer.isAlive()) return;
    try {
      var dx = targetPlayer.x - ent.x;
      var dz = targetPlayer.z - ent.z;
      var len = Math.max(0.25, Math.sqrt(dx * dx + dz * dz));
      var nx = dx / len;
      var nz = dz / len;
      ent.setMotion(nx * hPower, vPower, nz * hPower);
      try { ent.hurtMarked = true; } catch (eH) {}
    } catch (e) {}
  }

  // --- Spawn & Tune Awakened Vault / Wild Mimic Entity (Terrifying Predator, Zero Arcade Nametags!) ---
  function spawnAwakenedMimic(server, level, x, y, z, targetPlayer, opts) {
    var isTriggerFaceLunge = !!(opts && opts.faceLunge);
    var isWild = !!(opts && opts.wild);
    var hp = isWild ? WILD_MIMIC_HP : MIMIC_HP;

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
        CustomNameVisible: 0,
        dormant: 0,
        Dormant: 0,
        PersistenceRequired: 0
      });
    } catch (e) {}

    // Hide floating red arcade nametags for pure Dark Fantasy horror immersion!
    ent.customNameVisible = false;

    try {
      if (usedArtifacts && typeof ent.setDormant === 'function') ent.setDormant(false);
    } catch (e) {}

    try {
      ent.setAttributeBaseValue('minecraft:generic.max_health', hp);
      ent.health = hp;
    } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.attack_damage', MIMIC_DMG); } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.armor', MIMIC_ARMOR); } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.movement_speed', MIMIC_SPEED); } catch (e) {}
    try { ent.setAttributeBaseValue('minecraft:generic.knockback_resistance', MIMIC_KB_RES); } catch (e) {}

    ent.potionEffects.add('minecraft:fire_resistance', 6000, 0, false, false);
    ent.potionEffects.add('minecraft:speed', isTriggerFaceLunge ? 100 : 600, isTriggerFaceLunge ? 1 : 0, false, false);
    ent.spawn();
    ent.persistentData.putByte('abyssal_vault_mimic', 1);
    if (isWild) ent.persistentData.putByte('abyssal_wild_mimic', 1);
    ent.persistentData.putInt('abyssal_last_leap', server.tickCount);

    if (targetPlayer && targetPlayer.isAlive()) {
      try { ent.setTarget(targetPlayer); } catch (e) {}
      // Instant face-lunge on trigger/wild Mimic, or leap straight off pedestals for vault mates!
      launchMimicLunge(ent, targetPlayer, isTriggerFaceLunge ? 0.72 : 0.48, isTriggerFaceLunge ? 0.40 : 0.35);
    }

    var pDim = String(level.dimension);
    server.runCommandSilent(
      'execute in ' + pDim + ' run particle minecraft:poof ' + (x + 0.5) + ' ' + (y + 0.6) + ' ' + (z + 0.5) + ' 0.35 0.35 0.35 0.05 16'
    );
    server.runCommandSilent(
      'execute in ' + pDim + ' run particle minecraft:block minecraft:dark_oak_planks ' + (x + 0.5) + ' ' + (y + 0.5) + ' ' + (z + 0.5) + ' 0.35 0.35 0.35 0.14 24'
    );

    return ent;
  }

  function awakenAllVaultMimics(server, vault, triggerPlayer, isFakeTrap, triggerPos) {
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
          pp.tell(Text.of('§4§oTiếng gỗ gãy răng rắc vang khắp đại sảnh — những chiếc rương quanh phòng đồng loạt bật hàm lao xuống!'));
        } else {
          pp.tell(Text.of('§4§oSự im lặng vỡ vụn — bảy chiếc rương trong bóng tối đồng loạt bật nắp lao tới!'));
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
      // Force-delete the fake chest block FIRST so ZERO duplicate chest ever remains on fake pedestals!
      destroyMimicChestBlock(server, level, ch.x, ch.y, ch.z);
      var isFaceTarget = !!(triggerPos && triggerPos.x === ch.x && triggerPos.y === ch.y && triggerPos.z === ch.z);
      if (isFaceTarget && isFakeTrap) {
        // ONLY the single triggered fake chest erupts the splash potion + temporary cobweb snare volley!
        eruptCursedChestTraps(server, level, ch.x, ch.y, ch.z, target);
      }
      spawnAwakenedMimic(server, level, ch.x, ch.y, ch.z, target, { faceLunge: isFaceTarget, wild: false });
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

  // --- Worldwide Wild Mimic Check: ONLY unopened natural dungeon/worldgen LootTable chests (NEVER player chests!) ---
  function isUnopenedNaturalLootChest(block) {
    var bid = String(block.id);
    if (bid !== 'minecraft:chest' && bid !== 'minecraft:trapped_chest') return false;
    try {
      var be = block.entity;
      if (be && typeof be.saveWithFullMetadata === 'function') {
        var fullTag = be.saveWithFullMetadata();
        if (fullTag && fullTag.contains('LootTable')) return true;
      }
    } catch (e1) {}
    try {
      var ed = block.entityData;
      if (ed && ed.contains('LootTable')) return true;
    } catch (e2) {}
    return false;
  }

  function tryTriggerWildLootMimic(server, player, block) {
    if (!player || player.isCreative() || player.isSpectator()) return false;
    // Skip Days 0-1 newbie grace period
    var worldDay = Math.floor(Number(server.overworld().dayTime) / 24000);
    if (worldDay < 2) return false;
    if (!isUnopenedNaturalLootChest(block)) return false;

    var dim = String(player.level.dimension);
    var key = dim + '|' + block.x + ',' + block.y + ',' + block.z;
    if (global.AbyssalCheckedWildChests[key]) return false;
    global.AbyssalCheckedWildChests[key] = 1;

    // Protect our own story crypt chests if they ever sit nearby
    var crypt = A.getSite(server, 'crypt');
    if (crypt && dim === crypt.dim && Math.abs(block.x - crypt.x) <= 22 && Math.abs(block.z - crypt.z) <= 22) {
      return false;
    }

    // 14% chance globally; 18% deep underground (y < 16) or outside Overworld (Nether / Otherside)
    var chance = (block.y < 16 || dim !== 'minecraft:overworld') ? 0.18 : 0.14;
    if (Math.random() >= chance) return false;

    destroyMimicChestBlock(server, player.level, block.x, block.y, block.z);
    eruptCursedChestTraps(server, player.level, block.x, block.y, block.z, player);
    A.playSoundForPlayer(player, 'abyssal:mimic_ambush', 1.0, 0.95, 0);
    player.tell(Text.of('§4§oChiếc rương bỗng bật hàm gãy răng rắc, phun đầy độc dược rồi lao thẳng vào mặt ngươi!'));
    player.potionEffects.add('minecraft:darkness', 100, 0, false, true);
    player.potionEffects.add('minecraft:nausea', 80, 0, false, true);
    player.potionEffects.add('minecraft:slowness', 80, 0, false, true);
    A.addDread(player, 12);
    try { player.attack(4.0); } catch (eAtk) {}
    spawnAwakenedMimic(server, player.level, block.x, block.y, block.z, player, { faceLunge: true, wild: true });
    return true;
  }

  EntityEvents.death(function (event) {
    var ent = event.entity;
    if (!ent || !ent.persistentData || !ent.persistentData.contains('abyssal_vault_mimic')) return;
    var isWild = ent.persistentData.contains('abyssal_wild_mimic');

    function dropSafe(st) {
      if (!st || st.empty) return;
      try { ent.block.popItem(st); } catch (eD) {}
    }

    // 1. Cursed Belly Alchemical & Trap Drops (5-8 distinct items — feels like cracking open a monster chest!)
    var splashPots = ['minecraft:poison', 'minecraft:slowness', 'minecraft:weakness'];
    var pOrder = shuffleIndices(splashPots.length);
    dropSafe(safeItem('minecraft:splash_potion', 1, { Potion: splashPots[pOrder[0]] }));
    if (Math.random() < 0.65) {
      dropSafe(safeItem('minecraft:splash_potion', 1, { Potion: splashPots[pOrder[1]] }));
    }
    if (Math.random() < 0.25) {
      var lingPot = Math.random() < 0.5 ? 'minecraft:poison' : 'minecraft:harming';
      dropSafe(safeItem('minecraft:lingering_potion', 1, { Potion: lingPot }));
    }

    // Dangerous belly ingredients & traps (pick 3 distinct from pool)
    var stewEffects = [
      { EffectId: 19, EffectDuration: 160 }, // Poison
      { EffectId: 15, EffectDuration: 120 }, // Blindness
      { EffectId: 18, EffectDuration: 160 }  // Weakness
    ];
    var chosenStew = stewEffects[Math.floor(Math.random() * stewEffects.length)];
    var bellyPool = [
      safeItem('minecraft:suspicious_stew', 1, { Effects: [chosenStew] }),
      safeItem('minecraft:spider_eye', randInt(1, 3)),
      safeItem('minecraft:fermented_spider_eye', randInt(1, 2)),
      safeItem('minecraft:pufferfish', randInt(1, 2)),
      safeItem('minecraft:poisonous_potato', randInt(1, 3)),
      safeItem('minecraft:cobweb', randInt(2, 4)),
      safeItem('minecraft:fire_charge', randInt(1, 3)),
      safeItem('minecraft:gunpowder', randInt(2, 5)),
      safeItem('minecraft:magma_cream', randInt(1, 2))
    ];
    var bOrder = shuffleIndices(bellyPool.length);
    for (var bi = 0; bi < 3 && bi < bOrder.length; bi++) {
      dropSafe(bellyPool[bOrder[bi]]);
    }
    if (Math.random() < 0.15) {
      dropSafe(safeItem('minecraft:wither_rose', 1));
    }

    // 2. Vault & Dungeon Salvage
    dropSafe(safeItem('minecraft:dark_oak_planks', randInt(1, 3)));
    var roll = Math.random();
    if (roll < 0.45) dropSafe(safeItem('minecraft:iron_ingot', randInt(isWild ? 2 : 1, isWild ? 4 : 2)));
    else if (roll < 0.75) dropSafe(safeItem('minecraft:gold_ingot', randInt(isWild ? 2 : 1, isWild ? 4 : 2)));
    else dropSafe(safeItem('minecraft:emerald', randInt(1, isWild ? 3 : 1)));
    if (isWild || Math.random() < 0.40) dropSafe(safeItem('minecraft:experience_bottle', randInt(1, isWild ? 3 : 2)));
    if (isWild && Math.random() < 0.25) dropSafe(safeItem('minecraft:diamond', 1));
    if (Math.random() < 0.14) dropSafe(safeItem('abyssal:lore_tablet_fragment', 1));
  });

  BlockEvents.rightClicked(function (event) {
    var player = event.player;
    if (!player || player.level.isClientSide()) return;
    if (String(event.hand) !== 'MAIN_HAND') return;
    var bid = String(event.block.id);
    if (bid !== 'minecraft:chest' && bid !== 'minecraft:trapped_chest') return;

    var rec = findChestRecord(String(player.level.dimension), event.block.x, event.block.y, event.block.z);
    if (rec) {
      if (rec.chest.type === 'fake' && rec.chest.active) {
        event.cancel();
        awakenAllVaultMimics(player.server, rec.vault, player, true, { x: event.block.x, y: event.block.y, z: event.block.z });
      } else if (rec.chest.type === 'real') {
        onRealChestOpened(player.server, rec.vault, player);
      }
      return;
    }

    if (tryTriggerWildLootMimic(player.server, player, event.block)) {
      event.cancel();
    }
  });

  BlockEvents.broken(function (event) {
    var player = event.player;
    if (!player || player.level.isClientSide()) return;
    var bid = String(event.block.id);
    if (bid !== 'minecraft:chest' && bid !== 'minecraft:trapped_chest') return;

    var rec = findChestRecord(String(player.level.dimension), event.block.x, event.block.y, event.block.z);
    if (rec) {
      if (rec.chest.type === 'fake' && rec.chest.active) {
        event.cancel();
        awakenAllVaultMimics(player.server, rec.vault, player, true, { x: event.block.x, y: event.block.y, z: event.block.z });
      } else if (rec.chest.type === 'real') {
        onRealChestOpened(player.server, rec.vault, player);
      }
      return;
    }

    if (tryTriggerWildLootMimic(player.server, player, event.block)) {
      event.cancel();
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

    // Predatory anti-stuck Leap AI (every 20t for active Mimics within 18 blocks of a survival player!)
    if (tick % 20 === 0) {
      var mPlayers = server.players;
      for (var mp = 0; mp < mPlayers.length; mp++) {
        var mpl = mPlayers[mp];
        if (mpl.isSpectator() || mpl.isCreative() || !mpl.isAlive()) continue;
        var mbox = AABB.of(mpl.x - 18, mpl.y - 8, mpl.z - 18, mpl.x + 18, mpl.y + 8, mpl.z + 18);
        var ments = mpl.level.getEntitiesWithin(mbox);
        for (var me = 0; me < ments.length; me++) {
          var mim = ments[me];
          if (!mim || !mim.isAlive() || !mim.persistentData || !mim.persistentData.contains('abyssal_vault_mimic')) continue;
          var lastLeap = A.getInt(mim.persistentData, 'abyssal_last_leap', -100);
          var mDist = mim.distanceToEntity(mpl);
          if (mDist >= 2.5 && mDist <= 14.5 && (tick - lastLeap >= 50)) {
            mim.persistentData.putInt('abyssal_last_leap', tick);
            try { mim.setTarget(mpl); } catch (eT) {}
            launchMimicLunge(mim, mpl, 0.58, 0.38);
            A.playSoundForPlayer(mpl, 'abyssal:mimic_creak', 0.45, 1.15, 0);
          }
        }
      }
    }

    if (tick % 200 === 0) {
      var players = server.players;
      for (var pi = 0; pi < players.length; pi++) {
        trySpawnNaturalUndergroundVault(server, players[pi]);
      }
    }
  });

  function spawnFalseVaultAt(server, level, cx, cy, cz, rot) {
    var vault = buildFalseVault(server, level, cx, cy, cz, rot || 0);
    var chestBlocksFound = 0;
    var realCount = 0;
    var fakeCount = 0;
    var verifiedStacks = 0;
    for (var i = 0; i < vault.chests.length; i++) {
      var ch = vault.chests[i];
      var b = level.getBlock(ch.x, ch.y, ch.z);
      if (String(b.id) === 'minecraft:chest') chestBlocksFound++;
      if (ch.type === 'real') {
        realCount++;
        try {
          var inv = b.inventory;
          if (inv && typeof inv.countNonEmpty === 'function') {
            verifiedStacks += inv.countNonEmpty();
          }
        } catch (e) {}
      } else {
        fakeCount++;
      }
    }
    return {
      vault: vault,
      totalChests: chestBlocksFound,
      realChests: realCount,
      fakeChests: fakeCount,
      totalRealStacks: verifiedStacks || vault.totalRealStacks || 0,
      usedTemplate: !!vault.usedTemplate
    };
  }

  global.AbyssalFalseVault = {
    spawnAt: spawnFalseVaultAt,
    spawnNearPlayer: function (server, player, showDebug) {
      var fvM = global.AbyssalWorld && global.AbyssalWorld.getManifest('false_vault');
      var cy = Math.floor(player.y);
      var cx, cz, rot;
      if (fvM) {
        // Place South-facing entrance (z=27 of 21x12x29 template) 2 blocks North of the player!
        var sz = (fvM.size && fvM.size[2]) || 29;
        cx = Math.floor(player.x);
        cz = Math.floor(player.z) - Math.floor(sz / 2) - 2;
        rot = 0;
      } else {
        var yawRad = (player.yRot * Math.PI) / 180.0;
        var lookX = -Math.sin(yawRad);
        var lookZ = Math.cos(yawRad);
        if (Math.abs(lookX) >= Math.abs(lookZ)) {
          if (lookX >= 0) { cx = Math.floor(player.x) + 13; cz = Math.floor(player.z); rot = 3; }
          else { cx = Math.floor(player.x) - 13; cz = Math.floor(player.z); rot = 1; }
        } else {
          if (lookZ >= 0) { cx = Math.floor(player.x); cz = Math.floor(player.z) + 13; rot = 0; }
          else { cx = Math.floor(player.x); cz = Math.floor(player.z) - 13; rot = 2; }
        }
      }
      var res = spawnFalseVaultAt(server, player.level, cx, cy, cz, rot);
      var vault = res.vault;
      var dimsLabel = res.usedTemplate ? '21×12×29 .nbt' : '13×7×21';
      player.tell(Text.of('§6§l[Phòng Chiến Lợi Phẩm Giả] §fĐã dựng đại sảnh hầm rương gothic (' + dimsLabel + ') tại §e(' + cx + ', ' + cy + ', ' + cz + ') §7— ' + res.totalChests + ' rương (' + res.realChests + ' thật / ' + res.fakeChests + ' giả).'));
      if (showDebug) {
        var realCoords = [];
        for (var i = 0; i < vault.chests.length; i++) {
          if (vault.chests[i].type === 'real') {
            realCoords.push('(' + vault.chests[i].x + ',' + vault.chests[i].y + ',' + vault.chests[i].z + ')');
          }
        }
        player.tell(Text.of('§a[DEBUG] 3 rương THẬT (' + res.totalRealStacks + ' stack đồ): §f' + realCoords.join(' · ')));
      }
      return vault;
    }
  };
})();
