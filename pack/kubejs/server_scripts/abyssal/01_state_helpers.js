// priority: 90
// Abyssal Covenant — Shared State, Stage, Sound, Book & Vaelith Helpers

(function () {
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, Math.round(val)));
  }

  function sanitizeVaelith(str) {
    if (!str) return '';
    return String(str).toLowerCase().replace(/[^a-z'\- ]+/g, '');
  }

  function getInt(compound, key, defVal) {
    if (!compound || !compound.contains(key)) return defVal;
    return compound.getInt(key);
  }

  function setInt(compound, key, val, min, max) {
    const v = clamp(val, min, max);
    compound.putInt(key, v);
    return v;
  }

  function addInt(compound, key, delta, min, max, defVal) {
    const cur = getInt(compound, key, defVal || 0);
    return setInt(compound, key, cur + delta, min, max);
  }

  function getServerFlag(server, flagName) {
    const pdata = server.persistentData;
    if (!pdata.contains('abyssal_flags')) return 0;
    const flags = pdata.getCompound('abyssal_flags');
    return flags.contains(flagName) ? flags.getInt(flagName) : 0;
  }

  function setServerFlag(server, flagName, val) {
    const pdata = server.persistentData;
    if (!pdata.contains('abyssal_flags')) {
      pdata.put('abyssal_flags', {});
    }
    const flags = pdata.getCompound('abyssal_flags');
    flags.putInt(flagName, val);
    pdata.put('abyssal_flags', flags);
  }

  function incServerFlag(server, flagName, delta) {
    const cur = getServerFlag(server, flagName);
    setServerFlag(server, flagName, cur + (delta || 1));
    return cur + (delta || 1);
  }

  function grantStageAndAdv(player, stageName, advId) {
    if (!player.stages.has(stageName)) {
      player.stages.add(stageName);
    }
    if (advId && player.server) {
      player.server.runCommandSilent('advancement grant ' + player.username + ' only abyssal:' + advId);
    }
  }

  function revokeStage(player, stageName) {
    if (player.stages.has(stageName)) {
      player.stages.remove(stageName);
    }
  }

  function playSoundForPlayer(player, soundId, volume, pitch, offsetBack) {
    if (!player || !player.server) return;
    const v = volume !== undefined ? volume : 0.8;
    const p = pitch !== undefined ? pitch : 1.0;
    if (offsetBack && offsetBack > 0) {
      const yawRad = (player.yRot * Math.PI) / 180.0;
      const bx = player.x + Math.sin(yawRad) * offsetBack;
      const bz = player.z - Math.cos(yawRad) * offsetBack;
      const by = player.y + 1.4;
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

  function getActForDay(day) {
    if (day >= 46) return 4;
    if (day >= 26) return 3;
    if (day >= 11) return 2;
    return 1;
  }

  function getIntensity(server) {
    const pdata = server.persistentData;
    if (!pdata.contains('abyssal_intensity')) return 'normal';
    const val = pdata.getString('abyssal_intensity');
    if (val === 'low' || val === 'nightmare') return val;
    return 'normal';
  }

  function sendVaelithWhisper(player, textVi, vaelithText, color) {
    const c = color || 'gray';
    const vClean = sanitizeVaelith(vaelithText);
    if (vClean.length > 0 && textVi) {
      const msg = Text.of([
        Text.of(vClean).font('abyssal:vaelith').color('dark_aqua'),
        Text.of('\n§o' + textVi).color(c)
      ]);
      player.tell(msg);
    } else if (vClean.length > 0) {
      player.tell(Text.of(vClean).font('abyssal:vaelith').color('dark_aqua'));
    } else if (textVi) {
      player.tell(Text.of('§o' + textVi).color(c));
    }
  }

  function buildFragmentBook(frag, hasLexicon) {
    const pages = [];
    const fragPages = frag.pages || [];
    for (let i = 0; i < fragPages.length; i++) {
      const pg = fragPages[i];
      const parts = [];
      const vaelStr = pg.vaelith || pg.vaelith_line;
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
      const trueMean = pg.vaelith_true_meaning || pg.true_translation_after_lexicon;
      if (hasLexicon && trueMean) {
        parts.push({ text: '\n\n[Chân Tự Điển]\n' + trueMean, font: 'minecraft:default', color: 'dark_red', italic: true });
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
    const allFrags = (global.AbyssalCfg.fragments && global.AbyssalCfg.fragments.fragments) || [];
    let frag = null;
    for (let i = 0; i < allFrags.length; i++) {
      if (allFrags[i].id === fragId) {
        frag = allFrags[i];
        break;
      }
    }
    if (!frag) return false;
    const hasLexicon = player.stages.has('abyssal_lexicon_unlocked');
    const book = buildFragmentBook(frag, hasLexicon);
    player.give(book);

    // Track distinct fragments read/collected
    const pdata = player.persistentData;
    if (!pdata.contains('abyssal_seen_frags')) {
      pdata.put('abyssal_seen_frags', {});
    }
    const seen = pdata.getCompound('abyssal_seen_frags');
    if (!seen.contains(fragId)) {
      seen.putInt(fragId, 1);
      pdata.put('abyssal_seen_frags', seen);
      addInt(pdata, 'abyssal_fragments_read', 1, 0, 999, 0);
    }
    playSoundForPlayer(player, 'abyssal:vaelith_chant_short', 0.65, 1.0, 0);
    return true;
  }

  global.Abyssal = {
    clamp: clamp,
    sanitizeVaelith: sanitizeVaelith,
    getInt: getInt,
    setInt: setInt,
    addInt: addInt,
    getKarma: p => getInt(p.persistentData, 'abyssal_karma', 0),
    addKarma: (p, d) => addInt(p.persistentData, 'abyssal_karma', d, -100, 100, 0),
    getCorruption: p => getInt(p.persistentData, 'abyssal_corruption', 0),
    addCorruption: (p, d) => addInt(p.persistentData, 'abyssal_corruption', d, 0, 100, 0),
    getDread: p => getInt(p.persistentData, 'abyssal_dread', 0),
    addDread: (p, d) => addInt(p.persistentData, 'abyssal_dread', d, 0, 100, 0),
    getFavor: (p, godId) => getInt(p.persistentData, 'abyssal_favor_' + godId, 0),
    addFavor: (p, godId, d) => addInt(p.persistentData, 'abyssal_favor_' + godId, d, -100, 100, 0),
    getServerFlag: getServerFlag,
    setServerFlag: setServerFlag,
    incServerFlag: incServerFlag,
    grantStageAndAdv: grantStageAndAdv,
    revokeStage: revokeStage,
    playSoundForPlayer: playSoundForPlayer,
    getEffectiveDay: s => Math.max(1, getInt(s.persistentData, 'abyssal_effective_day', 1)),
    getCurrentAct: s => getInt(s.persistentData, 'abyssal_current_act', 1),
    getActForDay: getActForDay,
    getIntensity: getIntensity,
    sendVaelithWhisper: sendVaelithWhisper,
    buildFragmentBook: buildFragmentBook,
    giveFragmentToPlayer: giveFragmentToPlayer
  };
})();
