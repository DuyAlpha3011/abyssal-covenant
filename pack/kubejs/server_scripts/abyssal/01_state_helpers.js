// priority: 90
// Abyssal Covenant — Shared CONTRACT v2 State, Spirit, Sound, Book & Vaelith Helpers

(function () {
  var CFG = global.AbyssalCfg;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, Math.round(val)));
  }

  function sanitizeVaelith(str) {
    if (!str) return '';
    return String(str).toLowerCase().replace(/[^a-z'\- ]+/g, '');
  }

  function nameCut(player) {
    var raw = player ? String(player.username) : 'Kẻ';
    return raw.length > 1 ? raw.substring(0, raw.length - 1) : raw;
  }

  function formatPlaceholders(str, vars) {
    if (!str) return '';
    var out = String(str);
    if (!vars) return out;
    var keys = Object.keys(vars);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      out = out.split('{' + k + '}').join(String(vars[k]));
    }
    return out;
  }

  function getInt(compound, key, defVal) {
    if (!compound || !compound.contains(key)) return defVal;
    return compound.getInt(key);
  }

  function setInt(compound, key, val, min, max) {
    var v = clamp(val, min, max);
    compound.putInt(key, v);
    return v;
  }

  function addInt(compound, key, delta, min, max, defVal) {
    var cur = getInt(compound, key, defVal || 0);
    return setInt(compound, key, cur + delta, min, max);
  }

  function getByte(compound, key, defVal) {
    if (!compound || !compound.contains(key)) return defVal ? 1 : 0;
    return compound.getByte(key) ? 1 : 0;
  }

  function setByte(compound, key, val) {
    compound.putByte(key, val ? 1 : 0);
    return val ? 1 : 0;
  }

  function getString(compound, key, defVal) {
    if (!compound || !compound.contains(key)) return defVal || '';
    return String(compound.getString(key));
  }

  function getLong(compound, key, defVal) {
    if (!compound || !compound.contains(key)) return defVal || 0;
    return Number(compound.getLong(key));
  }

  // --- Server State Helpers (CONTRACT v2 §3.1) ---
  function getCycle(server) {
    return Math.max(8, getInt(server.persistentData, 'abyssal_cycle', 8));
  }

  function getAct(server) {
    return clamp(getInt(server.persistentData, 'abyssal_act', 1), 1, 4);
  }

  function getHeat(server) {
    return clamp(getInt(server.persistentData, 'abyssal_heat', 0), 0, 100);
  }

  function isLedgerRead(server) {
    return getByte(server.persistentData, 'abyssal_ledger_read', 0) === 1;
  }

  function isLexiconFound(server) {
    return getByte(server.persistentData, 'abyssal_lexicon_found', 0) === 1;
  }

  function isCoreBroken(server) {
    return getByte(server.persistentData, 'abyssal_core_broken', 0) === 1;
  }

  function isAllStringsCut(server) {
    return getByte(server.persistentData, 'abyssal_all_strings_cut', 0) === 1;
  }

  function getEnding(server) {
    return getString(server.persistentData, 'abyssal_ending', '');
  }

  function isWorldLockedAfterEnding(server) {
    var end = getEnding(server);
    return isCoreBroken(server) || end === 'eighth_seat' || end === 'name';
  }

  function getIntensity(server) {
    var val = getString(server.persistentData, 'abyssal_intensity', 'normal');
    if (val === 'low' || val === 'nightmare') return val;
    return 'normal';
  }

  function ensureVesselCompound(server, vesselId) {
    var key = 'abyssal_vessel_' + vesselId;
    var pdata = server.persistentData;
    if (!pdata.contains(key)) {
      pdata.put(key, {});
      var c = pdata.getCompound(key);
      c.putByte('alive', 1);
      c.putByte('true_dead', 0);
      c.putString('killer', '');
      c.putByte('respawn_at_dawn', 0);
      c.putByte('met', 0);
      pdata.put(key, c);
    }
    return pdata.getCompound(key);
  }

  function getVesselState(server, vesselId) {
    var c = ensureVesselCompound(server, vesselId);
    return {
      alive: c.getByte('alive') ? 1 : 0,
      true_dead: c.getByte('true_dead') ? 1 : 0,
      killer: String(c.getString('killer') || ''),
      respawn_at_dawn: c.getByte('respawn_at_dawn') ? 1 : 0,
      met: c.getByte('met') ? 1 : 0
    };
  }

  function updateVesselState(server, vesselId, patch) {
    var key = 'abyssal_vessel_' + vesselId;
    var c = ensureVesselCompound(server, vesselId);
    if (patch.alive !== undefined) c.putByte('alive', patch.alive ? 1 : 0);
    if (patch.true_dead !== undefined) c.putByte('true_dead', patch.true_dead ? 1 : 0);
    if (patch.killer !== undefined) c.putString('killer', String(patch.killer));
    if (patch.respawn_at_dawn !== undefined) c.putByte('respawn_at_dawn', patch.respawn_at_dawn ? 1 : 0);
    if (patch.met !== undefined) c.putByte('met', patch.met ? 1 : 0);
    server.persistentData.put(key, c);
  }

  function countNonElinTrueDead(server) {
    var count = 0;
    for (var i = 0; i < CFG.NON_ELIN_VESSEL_IDS.length; i++) {
      if (getVesselState(server, CFG.NON_ELIN_VESSEL_IDS[i]).true_dead === 1) count++;
    }
    return count;
  }

  function countAllTrueDead(server) {
    var count = 0;
    for (var i = 0; i < CFG.VESSEL_IDS.length; i++) {
      if (getVesselState(server, CFG.VESSEL_IDS[i]).true_dead === 1) count++;
    }
    return count;
  }

  // --- Site Coordinates Helpers (`abyssal_sites`) ---
  function getSite(server, siteKey) {
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_sites')) return null;
    var sites = pdata.getCompound('abyssal_sites');
    if (!sites.contains(siteKey)) return null;
    var sc = sites.getCompound(siteKey);
    return {
      x: sc.getInt('x'),
      y: sc.getInt('y'),
      z: sc.getInt('z'),
      dim: String(sc.getString('dim') || 'minecraft:overworld')
    };
  }

  function setSite(server, siteKey, x, y, z, dim) {
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_sites')) {
      pdata.put('abyssal_sites', {});
    }
    var sites = pdata.getCompound('abyssal_sites');
    sites.put(siteKey, {});
    var sc = sites.getCompound(siteKey);
    sc.putInt('x', Math.floor(x));
    sc.putInt('y', Math.floor(y));
    sc.putInt('z', Math.floor(z));
    sc.putString('dim', dim || 'minecraft:overworld');
    sites.put(siteKey, sc);
    pdata.put('abyssal_sites', sites);
  }

  // --- Stage & Advancement Helpers (CONTRACT v2 §3.3) ---
  function grantStageAndAdv(player, stageName, advId) {
    if (!player) return;
    if (!player.stages.has(stageName)) {
      player.stages.add(stageName);
    }
    if (advId && player.server) {
      player.server.runCommandSilent('advancement grant ' + player.username + ' only abyssal:' + advId);
    }
  }

  function revokeStage(player, stageName) {
    if (player && player.stages.has(stageName)) {
      player.stages.remove(stageName);
    }
  }

  function syncPlayerActStages(player, act) {
    for (var a = 1; a <= 4; a++) {
      var st = 'abyssal_act_' + a;
      if (a <= act) {
        grantStageAndAdv(player, st, 'act_' + a);
      } else {
        revokeStage(player, st);
      }
    }
  }

  // --- Audio Helpers ---
  function playSoundForPlayer(player, soundId, volume, pitch, offsetBack) {
    if (!player || !player.server) return;
    var v = volume !== undefined ? volume : 0.8;
    var p = pitch !== undefined ? pitch : 1.0;
    if (offsetBack && offsetBack > 0) {
      var yawRad = (player.yRot * Math.PI) / 180.0;
      var bx = player.x + Math.sin(yawRad) * offsetBack;
      var bz = player.z - Math.cos(yawRad) * offsetBack;
      var by = player.y + 1.4;
      player.server.runCommandSilent(
        'playsound ' + soundId + ' master ' + player.username + ' ' +
        bx.toFixed(2) + ' ' + by.toFixed(2) + ' ' + bz.toFixed(2) + ' ' + v + ' ' + p
      );
    } else {
      player.server.runCommandSilent(
        'playsound ' + soundId + ' master ' + player.username + ' ' +
        player.x.toFixed(2) + ' ' + (player.y + 1.0).toFixed(2) + ' ' + player.z.toFixed(2) + ' ' + v + ' ' + p
      );
    }
  }

  function playSoundForAll(server, soundId, volume, pitch) {
    var players = server.players;
    for (var i = 0; i < players.length; i++) {
      playSoundForPlayer(players[i], soundId, volume, pitch, 0);
    }
  }

  // --- Player Stats: Demon Score (0..90), Dread (0..100), Bond (0..100) ---
  function getDemonScore(player) {
    return clamp(getInt(player.persistentData, 'abyssal_demon', 0), 0, 90);
  }

  function getDemonTier(player) {
    return Math.floor(getDemonScore(player) / 10);
  }

  function getDread(player) {
    return clamp(getInt(player.persistentData, 'abyssal_dread', 0), 0, 100);
  }

  function addDread(player, delta) {
    return addInt(player.persistentData, 'abyssal_dread', delta, 0, 100, 0);
  }

  function getBond(player, vesselId) {
    return clamp(getInt(player.persistentData, 'abyssal_bond_' + vesselId, 0), 0, 100);
  }

  function addBond(player, vesselId, delta) {
    if (!CFG.VESSELS[vesselId]) return 0;
    var val = addInt(player.persistentData, 'abyssal_bond_' + vesselId, delta, 0, 100, 0);
    // Keep server-side bond cache for offline players (used by forty_one_days beloved calc)
    if (player.server) {
      var pdata = player.server.persistentData;
      if (!pdata.contains('abyssal_bond_cache')) pdata.put('abyssal_bond_cache', {});
      var cache = pdata.getCompound('abyssal_bond_cache');
      var key = String(player.uuid) + '_' + vesselId;
      cache.putInt(key, val);
      pdata.put('abyssal_bond_cache', cache);
    }
    return val;
  }

  function getBelovedVesselId(server) {
    var totals = {};
    for (var i = 0; i < CFG.VESSEL_IDS.length; i++) {
      totals[CFG.VESSEL_IDS[i]] = 0;
    }
    var pdata = server.persistentData;
    if (pdata.contains('abyssal_bond_cache')) {
      var cache = pdata.getCompound('abyssal_bond_cache');
      var keys = cache.allKeys;
      var it = keys.iterator();
      while (it.hasNext()) {
        var k = String(it.next());
        for (var v = 0; v < CFG.VESSEL_IDS.length; v++) {
          var vid = CFG.VESSEL_IDS[v];
          var suffix = '_' + vid;
          if (k.length >= suffix.length && k.slice(k.length - suffix.length) === suffix) {
            totals[vid] += cache.getInt(k);
          }
        }
      }
    }
    var bestId = 'rosa';
    var bestScore = -1;
    for (var j = 0; j < CFG.VESSEL_IDS.length; j++) {
      var id = CFG.VESSEL_IDS[j];
      if (totals[id] > bestScore) {
        bestScore = totals[id];
        bestId = id;
      }
    }
    return bestId;
  }

  // --- 9 New Moon Spirits (`abyssal_spirits` list of 9 compounds: {id, awake, holder}) ---
  function ensureSpiritsList(server) {
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_spirits')) {
      var list = [];
      for (var i = 0; i < CFG.SPIRITS.length; i++) {
        list.push({ id: CFG.SPIRITS[i].id, awake: 0, holder: '' });
      }
      pdata.put('abyssal_spirits', list);
    }
    return pdata.getList('abyssal_spirits', 10); // 10 = CompoundTag
  }

  function getSpiritsArray(server) {
    var list = ensureSpiritsList(server);
    var out = [];
    for (var i = 0; i < CFG.SPIRITS.length; i++) {
      if (i < list.size()) {
        var c = list.getCompound(i);
        out.push({
          id: String(c.getString('id') || CFG.SPIRITS[i].id),
          awake: c.getByte('awake') ? 1 : 0,
          holder: String(c.getString('holder') || '')
        });
      } else {
        out.push({ id: CFG.SPIRITS[i].id, awake: 0, holder: '' });
      }
    }
    return out;
  }

  function saveSpiritsArray(server, arr) {
    var out = [];
    for (var i = 0; i < CFG.SPIRITS.length; i++) {
      var item = arr[i] || { id: CFG.SPIRITS[i].id, awake: 0, holder: '' };
      out.push({
        id: String(item.id),
        awake: item.awake ? 1 : 0,
        holder: String(item.holder || '')
      });
    }
    server.persistentData.put('abyssal_spirits', out);
  }

  function countAwakeSpirits(server) {
    var arr = getSpiritsArray(server);
    var n = 0;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].awake) n++;
    }
    return n;
  }

  function isSpiritAwake(server, spiritId) {
    var arr = getSpiritsArray(server);
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === spiritId) return arr[i].awake === 1;
    }
    return false;
  }

  function syncPlayerSpiritStages(server, player) {
    var arr = getSpiritsArray(server);
    var uuid = String(player.uuid);
    for (var i = 0; i < arr.length; i++) {
      var st = 'abyssal_spirit_' + arr[i].id;
      if (arr[i].awake && arr[i].holder === uuid) {
        grantStageAndAdv(player, st, 'spirit_' + arr[i].id);
      } else {
        revokeStage(player, st);
      }
    }
  }

  function recordPlayerTier(server, player, tier) {
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_player_tiers')) {
      pdata.put('abyssal_player_tiers', {});
    }
    var tiers = pdata.getCompound('abyssal_player_tiers');
    tiers.putInt(String(player.uuid), tier);
    pdata.put('abyssal_player_tiers', tiers);
  }

  function getTotalServerTiers(server) {
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_player_tiers')) return 0;
    var tiers = pdata.getCompound('abyssal_player_tiers');
    var sum = 0;
    var it = tiers.allKeys.iterator();
    while (it.hasNext()) {
      sum += tiers.getInt(String(it.next()));
    }
    return sum;
  }

  function allPlayersTierAtMost(server, maxTier) {
    var pdata = server.persistentData;
    if (!pdata.contains('abyssal_player_tiers')) return true;
    var tiers = pdata.getCompound('abyssal_player_tiers');
    var it = tiers.allKeys.iterator();
    while (it.hasNext()) {
      if (tiers.getInt(String(it.next())) > maxTier) return false;
    }
    return true;
  }

  function recomputeSpirits(server, triggeringPlayer) {
    var targetAwake = Math.min(9, getTotalServerTiers(server));
    var arr = getSpiritsArray(server);
    var curAwake = 0;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].awake) curAwake++;
    }
    if (curAwake === targetAwake) return;

    var wakeMap = (CFG.vesselDialogue && CFG.vesselDialogue.spirits_wake) || {};
    var changed = false;

    // Wake spirits in order (index 0..8)
    while (curAwake < targetAwake && curAwake < 9) {
      var idx = curAwake;
      var spDef = CFG.SPIRITS[idx];
      arr[idx].awake = 1;
      arr[idx].holder = triggeringPlayer ? String(triggeringPlayer.uuid) : '';
      curAwake++;
      changed = true;

      if (triggeringPlayer) {
        grantStageAndAdv(triggeringPlayer, 'abyssal_spirit_' + spDef.id, 'spirit_' + spDef.id);
        playSoundForPlayer(triggeringPlayer, 'abyssal:spirit_wake', 0.95, 0.95, 0);
        var wakeLine = wakeMap[spDef.id] || spDef.wakeDefault;
        triggeringPlayer.tell(Text.of([
          Text.of(spDef.id).font('abyssal:vaelith').color('dark_aqua'),
          Text.of(' §3[' + spDef.nameVi + '] §f"' + wakeLine + '"')
        ]));
        triggeringPlayer.tell(Text.of('§8§oMột hơi lạnh cổ xưa khẽ hòa vào nhịp thở của ngươi... (' + curAwake + '/9 Tinh Linh thức tỉnh)'));
      }
    }

    // Put last-awakened spirits back to sleep first
    while (curAwake > targetAwake && curAwake > 0) {
      var sleepIdx = curAwake - 1;
      var sleepDef = CFG.SPIRITS[sleepIdx];
      var prevHolder = arr[sleepIdx].holder;
      arr[sleepIdx].awake = 0;
      arr[sleepIdx].holder = '';
      curAwake--;
      changed = true;

      var players = server.players;
      for (var p = 0; p < players.length; p++) {
        if (String(players[p].uuid) === prevHolder) {
          revokeStage(players[p], 'abyssal_spirit_' + sleepDef.id);
          players[p].tell(Text.of('§8[' + sleepDef.nameVi + '] §o"...Ngươi đang ru ta ngủ lại..."'));
        }
      }
    }

    if (changed) {
      saveSpiritsArray(server, arr);
    }
  }

  function setDemonScore(player, value) {
    var prevTier = getDemonTier(player);
    var v = setInt(player.persistentData, 'abyssal_demon', value, 0, 90);
    var newTier = Math.floor(v / 10);
    if (player.server) {
      recordPlayerTier(player.server, player, newTier);
      if (newTier !== prevTier) {
        recomputeSpirits(player.server, player);
      }
    }
    return v;
  }

  function addDemonScore(player, delta) {
    return setDemonScore(player, getDemonScore(player) + delta);
  }

  // --- Machine Heat (CONTRACT v2 §7) ---
  function addHeat(server, delta) {
    if (!isLedgerRead(server) || isWorldLockedAfterEnding(server)) return getHeat(server);
    var prev = getHeat(server);
    var next = setInt(server.persistentData, 'abyssal_heat', prev + delta, 0, 100);
    if (next >= 70 && getAct(server) < 4 && global.AbyssalWorld) {
      global.AbyssalWorld.setAct(server, 4);
    }
    if (next >= 100 && prev < 100 && global.AbyssalEndings) {
      playSoundForAll(server, 'abyssal:bell_reset', 1.0, 0.9);
      global.AbyssalEndings.evaluateBellEndings(server);
    }
    return next;
  }

  // --- Vaelith Whispers, Fragment Books, Ledger Book ---
  function sendVaelithWhisper(player, textVi, vaelithText, color) {
    var c = color || 'gray';
    var vClean = sanitizeVaelith(vaelithText);
    var formattedVi = textVi ? formatPlaceholders(textVi, { name_cut: nameCut(player) }) : '';
    if (vClean.length > 0 && formattedVi) {
      var msg = Text.of([
        Text.of(vClean).font('abyssal:vaelith').color('dark_aqua'),
        Text.of('\n§o' + formattedVi).color(c)
      ]);
      player.tell(msg);
    } else if (vClean.length > 0) {
      player.tell(Text.of(vClean).font('abyssal:vaelith').color('dark_aqua'));
    } else if (formattedVi) {
      player.tell(Text.of('§o' + formattedVi).color(c));
    }
  }

  function partialTranslate(fullVi, tier) {
    if (!fullVi) return '';
    if (tier >= 6) return fullVi;
    var words = String(fullVi).split(' ');
    if (tier >= 2) {
      var half = Math.max(2, Math.ceil(words.length * 0.5));
      return words.slice(0, half).join(' ') + '...';
    }
    if (tier >= 1) {
      var few = Math.min(words.length, 3);
      return words.slice(0, few).join(' ') + '...';
    }
    return '';
  }

  function buildFragmentBook(frag, hasLexicon) {
    var pages = [];
    var fragPages = frag.pages || [];
    for (var i = 0; i < fragPages.length; i++) {
      var pg = fragPages[i];
      var parts = [];
      var vaelStr = pg.vaelith || pg.vaelith_line;
      if (vaelStr) {
        parts.push({ text: sanitizeVaelith(vaelStr) + '\n', font: 'abyssal:vaelith', color: 'dark_aqua' });
        if (!hasLexicon && pg.vaelith_surface_gloss) {
          parts.push({ text: '(' + pg.vaelith_surface_gloss + ')\n\n', font: 'minecraft:default', color: 'dark_gray', italic: true });
        } else {
          parts.push({ text: '\n', font: 'minecraft:default' });
        }
      }
      if (pg.text_vi) {
        parts.push({ text: pg.text_vi, font: 'minecraft:default', color: 'black' });
      }
      var trueMean = pg.vaelith_true_meaning || pg.true_translation_after_lexicon;
      if (hasLexicon && trueMean) {
        parts.push({ text: '\n\n[Nghĩa Gốc]\n' + trueMean, font: 'minecraft:default', color: 'dark_red', italic: true });
      }
      if (parts.length === 0) {
        parts.push({ text: '...', color: 'black' });
      }
      pages.push(JSON.stringify(parts));
    }
    if (pages.length === 0) {
      pages.push(JSON.stringify([{ text: '(Trang giấy cháy sém)', color: 'dark_gray' }]));
    }
    return Item.of('minecraft:written_book', {
      title: String(frag.title || frag.id).substring(0, 32),
      author: String(frag.author || 'Vô Danh').substring(0, 32),
      resolved: 1,
      abyssal_frag_id: frag.id,
      pages: pages
    });
  }

  function giveFragmentToPlayer(player, fragId) {
    var allFrags = (CFG.fragments && CFG.fragments.fragments) || [];
    var frag = null;
    for (var i = 0; i < allFrags.length; i++) {
      if (allFrags[i].id === fragId) {
        frag = allFrags[i];
        break;
      }
    }
    if (!frag) return false;
    var hasLexicon = player.stages.has('abyssal_lexicon_unlocked');
    var book = buildFragmentBook(frag, hasLexicon);
    player.give(book);

    var pdata = player.persistentData;
    if (!pdata.contains('abyssal_seen_frags')) {
      pdata.put('abyssal_seen_frags', {});
    }
    var seen = pdata.getCompound('abyssal_seen_frags');
    if (!seen.contains(fragId)) {
      seen.putInt(fragId, 1);
      pdata.put('abyssal_seen_frags', seen);
      addInt(pdata, 'abyssal_fragments_read', 1, 0, 999, 0);
    }
    playSoundForPlayer(player, 'abyssal:vaelith_chant_short', 0.65, 1.0, 0);
    return true;
  }

  function buildLedgerBook(server, player, endingIdOptional) {
    var ld = CFG.ledger || {};
    var pages = [];
    var cycle = getCycle(server);
    var overworld = server.overworld();
    var worldDay = Math.floor(overworld.dayTime / 24000) + 1;
    var phaseIdx = (cycle - 1) % 8;
    var phaseVi = CFG.MOON_PHASES_VI[phaseIdx] || 'Gần tròn';
    var godId = CFG.PHASE_TO_GOD[phaseIdx];
    var godVi = godId && CFG.GODS[godId] ? CFG.GODS[godId].nameVi : 'Không ai';
    var baitId = godId && CFG.GODS[godId] ? CFG.GODS[godId].vesselId : null;
    var baitVi = baitId && CFG.VESSELS[baitId] ? CFG.VESSELS[baitId].nameVi : 'Không có';
    var belovedId = getBelovedVesselId(server);
    var belovedVi = CFG.VESSELS[belovedId] ? CFG.VESSELS[belovedId].nameVi : 'Rosa';

    var shardCount = Math.max(1, getInt(server.persistentData, 'abyssal_shard_count', 1));
    var vars = {
      cycle: cycle,
      n: shardCount,
      beloved: belovedVi,
      day: worldDay,
      phase_vi: phaseVi,
      god_vi: godVi,
      bait: baitVi
    };

    // If ending page requested, show ending page FIRST
    if (endingIdOptional && ld.ending_pages && ld.ending_pages[endingIdOptional]) {
      var ep = ld.ending_pages[endingIdOptional];
      var epText = formatPlaceholders(ep.page_vi || '', vars);
      var epParts = [{ text: epText, color: 'black' }];
      if (ep.closing_slip_vi) {
        epParts.push({ text: '\n\n' + ep.closing_slip_vi, color: 'dark_red', italic: true });
      }
      pages.push(JSON.stringify(epParts));
    }

    // Cover page
    pages.push(JSON.stringify([
      { text: (ld.title_vi || 'Sổ Chu Kỳ') + '\n\n', bold: true, color: 'dark_gray' },
      { text: ld.cover_vi || 'Sổ ghi việc bảo trì Vael-Khor.', color: 'black' }
    ]));

    // 7 past cycles + any archived rows from previous plays
    var past = ld.past_cycles || [];
    for (var i = 0; i < past.length; i++) {
      var row = past[i];
      var parts = [{ text: row.row_vi || '', color: 'black' }];
      if (row.slip_vi) {
        parts.push({ text: '\n\n' + row.slip_vi, color: 'dark_gray', italic: true });
      }
      pages.push(JSON.stringify(parts));
    }

    // Current cycle page
    var cur = ld.current_cycle || {};
    var curLines = [];
    if (cur.header) {
      var hdr = cur.header[String(cycle)] || cur.header['default'] || '';
      curLines.push(formatPlaceholders(hdr, vars));
    }
    if (cur.shards) {
      curLines.push(formatPlaceholders(shardCount <= 1 ? cur.shards.solo : cur.shards.multi, vars));
    }
    if (cur.awake) curLines.push(cur.awake);
    var kneel = player ? getString(player.persistentData, 'abyssal_kneel', '') : '';
    if (kneel && cur.kneel && cur.kneel[kneel]) curLines.push(cur.kneel[kneel]);
    var hh = getString(server.persistentData, 'abyssal_choice_hollow_heart', '');
    if (hh && cur.hollow_heart && cur.hollow_heart[hh]) curLines.push(cur.hollow_heart[hh]);
    if (isLexiconFound(server) && cur.lexicon) curLines.push(cur.lexicon);
    if (cur.ledger) curLines.push(cur.ledger);
    pages.push(JSON.stringify([{ text: curLines.join('\n\n'), color: 'black' }]));

    // Prophecy page (already written in dry ink)
    var proph = ld.prophecy || [];
    if (proph.length > 0) {
      var pParts = [{ text: proph.join('\n'), color: 'black' }];
      if (ld.prophecy_slip_vi) {
        pParts.push({ text: '\n\n' + ld.prophecy_slip_vi, color: 'dark_red', italic: true });
      }
      pages.push(JSON.stringify(pParts));
    }

    return Item.of('minecraft:written_book', {
      title: String(ld.title_vi || 'Sổ Chu Kỳ').substring(0, 32),
      author: 'Người Trông Mộ',
      resolved: 1,
      abyssal_ledger_book: 1,
      pages: pages
    });
  }

  global.Abyssal = {
    clamp: clamp,
    sanitizeVaelith: sanitizeVaelith,
    nameCut: nameCut,
    formatPlaceholders: formatPlaceholders,
    getInt: getInt,
    setInt: setInt,
    addInt: addInt,
    getByte: getByte,
    setByte: setByte,
    getString: getString,
    getLong: getLong,
    getCycle: getCycle,
    getAct: getAct,
    getHeat: getHeat,
    addHeat: addHeat,
    isLedgerRead: isLedgerRead,
    isLexiconFound: isLexiconFound,
    isCoreBroken: isCoreBroken,
    isAllStringsCut: isAllStringsCut,
    getEnding: getEnding,
    isWorldLockedAfterEnding: isWorldLockedAfterEnding,
    getIntensity: getIntensity,
    getVesselState: getVesselState,
    updateVesselState: updateVesselState,
    countNonElinTrueDead: countNonElinTrueDead,
    countAllTrueDead: countAllTrueDead,
    getSite: getSite,
    setSite: setSite,
    grantStageAndAdv: grantStageAndAdv,
    revokeStage: revokeStage,
    syncPlayerActStages: syncPlayerActStages,
    playSoundForPlayer: playSoundForPlayer,
    playSoundForAll: playSoundForAll,
    getDemonScore: getDemonScore,
    getDemonTier: getDemonTier,
    setDemonScore: setDemonScore,
    addDemonScore: addDemonScore,
    recordPlayerTier: recordPlayerTier,
    getTotalServerTiers: getTotalServerTiers,
    allPlayersTierAtMost: allPlayersTierAtMost,
    getDread: getDread,
    addDread: addDread,
    getBond: getBond,
    addBond: addBond,
    getBelovedVesselId: getBelovedVesselId,
    getSpiritsArray: getSpiritsArray,
    saveSpiritsArray: saveSpiritsArray,
    countAwakeSpirits: countAwakeSpirits,
    isSpiritAwake: isSpiritAwake,
    syncPlayerSpiritStages: syncPlayerSpiritStages,
    recomputeSpirits: recomputeSpirits,
    sendVaelithWhisper: sendVaelithWhisper,
    partialTranslate: partialTranslate,
    buildFragmentBook: buildFragmentBook,
    giveFragmentToPlayer: giveFragmentToPlayer,
    buildLedgerBook: buildLedgerBook
  };
})();
