#!/usr/bin/env node
/**
 * Abyssal Covenant repository linter.
 *
 * Checks:
 * 1. Every .json (and .mcmeta) under R/pack and R/design is valid UTF-8 without BOM and valid JSON.
 * 2. Every .snbt under R/pack/config/ftbquests has no BOM and balanced braces, brackets, and quotes.
 * 3. Cross-references against R/design/CONTRACT.md:
 *    - Every abyssal:<id> referenced in kubejs, ftbquests, and patchouli exists in CONTRACT.md.
 *    - Every abyssal item/block has a texture PNG and lang entries (en_us.json, vi_vn.json).
 *    - Every abyssal sound referenced exists in CONTRACT.md, sounds.json, and has .ogg files.
 *    - Every stage required by FTB Quests tasks is granted somewhere in kubejs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function parseArgs(argv) {
  let root = path.resolve(__dirname, '..', '..');
  let warnOnly = false;
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--root' && argv[i + 1]) {
      root = path.resolve(argv[++i]);
    } else if (argv[i] === '--warn-only') {
      warnOnly = true;
    }
  }
  return { root, warnOnly };
}

function walkFiles(dir, predicate, results = []) {
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, predicate, results);
    } else if (entry.isFile() && predicate(fullPath, entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function detectBom(buf) {
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return 'UTF-8 BOM';
  }
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return 'UTF-16 LE BOM';
  }
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    return 'UTF-16 BE BOM';
  }
  return null;
}

function readUtf8NoBom(filePath) {
  const buf = fs.readFileSync(filePath);
  const bom = detectBom(buf);
  return {
    bom,
    text: buf.toString('utf8'),
  };
}

function rel(root, p) {
  return path.relative(root, p).replace(/\\/g, '/');
}

function checkJsonFiles(root, errors) {
  const targets = [path.join(root, 'pack'), path.join(root, 'design')];
  let count = 0;
  for (const dir of targets) {
    const files = walkFiles(dir, (_full, name) => {
      const lower = name.toLowerCase();
      return lower.endsWith('.json') || lower.endsWith('.mcmeta');
    });
    for (const file of files) {
      count++;
      const { bom, text } = readUtf8NoBom(file);
      if (bom) {
        errors.push({ category: 'encoding', file: rel(root, file), message: `File has ${bom}; must be UTF-8 without BOM` });
      }
      const cleanText = bom === 'UTF-8 BOM' ? text.slice(1) : text;
      try {
        JSON.parse(cleanText);
      } catch (err) {
        errors.push({ category: 'json', file: rel(root, file), message: `Invalid JSON: ${err.message}` });
      }
    }
  }
  return count;
}

function validateSnbtBalance(text) {
  const issues = [];
  const stack = [];
  let inString = null;
  let stringStartLine = 0;
  let escaped = false;
  let line = 1;
  let col = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\n') {
      if (inString) {
        issues.push(`Unterminated string literal (${inString}) started at line ${stringStartLine}`);
        inString = null;
        escaped = false;
      }
      line++;
      col = 0;
      continue;
    }
    col++;

    if (inString) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (ch === inString) {
        inString = null;
      }
      continue;
    }

    if (ch === '#' || (ch === '/' && text[i + 1] === '/')) {
      while (i + 1 < text.length && text[i + 1] !== '\n') {
        i++;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      inString = ch;
      stringStartLine = line;
      continue;
    }

    if (ch === '{' || ch === '[') {
      stack.push({ char: ch, line, col });
    } else if (ch === '}' || ch === ']') {
      const expected = ch === '}' ? '{' : '[';
      if (stack.length === 0) {
        issues.push(`Unexpected '${ch}' at line ${line}:${col} with no matching '${expected}'`);
      } else {
        const top = stack[stack.length - 1];
        if (top.char !== expected) {
          issues.push(`Mismatched '${ch}' at line ${line}:${col}; expected closing for '${top.char}' opened at line ${top.line}:${top.col}`);
        } else {
          stack.pop();
        }
      }
    }
  }

  if (inString) {
    issues.push(`Unterminated string literal (${inString}) started at line ${stringStartLine} at EOF`);
  }
  for (const unclosed of stack) {
    issues.push(`Unclosed '${unclosed.char}' opened at line ${unclosed.line}:${unclosed.col}`);
  }
  return issues;
}

function checkSnbtFiles(root, errors) {
  const ftbDir = path.join(root, 'pack', 'config', 'ftbquests');
  const files = walkFiles(ftbDir, (_full, name) => name.toLowerCase().endsWith('.snbt'));
  for (const file of files) {
    const { bom, text } = readUtf8NoBom(file);
    if (bom) {
      errors.push({ category: 'encoding', file: rel(root, file), message: `SNBT file has ${bom}; must be UTF-8 without BOM` });
    }
    const cleanText = bom === 'UTF-8 BOM' ? text.slice(1) : text;
    const issues = validateSnbtBalance(cleanText);
    for (const issue of issues) {
      errors.push({ category: 'snbt', file: rel(root, file), message: issue });
    }
  }
  return files;
}

/**
 * Parses R/design/CONTRACT.md cleanly by section.
 */
function parseContract(contractPath) {
  const info = {
    exists: false,
    items: new Set(),
    blocks: new Set(),
    sounds: new Set(),
    fonts: new Set(['abyssal:vaelith']),
    allIds: new Set(['abyssal:vaelith']),
    stages: new Set(),
  };
  if (!fs.existsSync(contractPath)) return info;
  info.exists = true;
  const text = fs.readFileSync(contractPath, 'utf8');
  const lines = text.split(/\r?\n/);

  let topSection = 'general';
  let subSection = 'general';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (/^##\s+/.test(line)) {
      const h = line.toLowerCase();
      if (h.includes('custom item registry')) topSection = 'items';
      else if (h.includes('sound event registry')) topSection = 'sounds';
      else if (h.includes('custom block')) topSection = 'blocks';
      else if (h.includes('endings')) topSection = 'endings';
      else if (h.includes('choices')) topSection = 'choices';
      else if (h.includes('state keys')) topSection = 'stages';
      else if (h.includes('acts,')) topSection = 'acts';
      else topSection = 'general';
      subSection = 'general';
      continue;
    }
    if (/^###\s+/.test(line)) {
      subSection = line.toLowerCase();
      continue;
    }

    // Parse table rows in Custom Item Registry (## 9)
    if (topSection === 'items' && line.startsWith('|')) {
      const m = line.match(/^\|\s*`(abyssal:[a-z0-9_]+)`\s*\|/);
      if (m) {
        const fullId = m[1];
        if (subSection.includes('block')) {
          info.blocks.add(fullId);
        } else {
          info.items.add(fullId);
        }
        info.allIds.add(fullId);
      }
    }

    // Parse table rows in Custom Block Registry if ever added
    if (topSection === 'blocks' && line.startsWith('|')) {
      const m = line.match(/^\|\s*`(abyssal:[a-z0-9_]+)`\s*\|/);
      if (m) {
        info.blocks.add(m[1]);
        info.allIds.add(m[1]);
      }
    }

    // Parse table rows in Sound Event Registry (## 10)
    if (topSection === 'sounds' && line.startsWith('|')) {
      const m = line.match(/^\|\s*`(abyssal:[a-z0-9_]+)`\s*\|/);
      if (m) {
        info.sounds.add(m[1]);
        info.allIds.add(m[1]);
      }
    }

    // Also record any stage identifiers mentioned in CONTRACT
    const stageMatches = line.matchAll(/\b(abyssal_(?:act|choice|ending|boss|lexicon)[a-z0-9_]*)\b/g);
    for (const m of stageMatches) {
      info.stages.add(m[1]);
    }
  }

  return info;
}

function loadJsonSafe(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    const { bom, text } = readUtf8NoBom(filePath);
    const clean = bom === 'UTF-8 BOM' ? text.slice(1) : text;
    return JSON.parse(clean);
  } catch {
    return null;
  }
}

function discoverPatchouliBookIds(patchouliDataDir) {
  const ids = new Set();
  if (!fs.existsSync(patchouliDataDir)) return ids;
  for (const entry of fs.readdirSync(patchouliDataDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      ids.add(`abyssal:${entry.name}`);
    }
  }
  return ids;
}

function discoverPatchouliCategories(patchouliAssetsDir) {
  const ids = new Set();
  if (!fs.existsSync(patchouliAssetsDir)) return ids;
  const files = walkFiles(patchouliAssetsDir, (full, name) => {
    const norm = full.replace(/\\/g, '/');
    return norm.includes('/categories/') && name.endsWith('.json');
  });
  for (const f of files) {
    const base = path.basename(f, '.json');
    ids.add(`abyssal:${base}`);
  }
  return ids;
}

function discoverAdvancements(kubejsDir) {
  const advDir = path.join(kubejsDir, 'data', 'abyssal', 'advancements');
  const ids = new Set();
  if (!fs.existsSync(advDir)) return { exists: false, ids };
  const files = walkFiles(advDir, (_f, n) => n.endsWith('.json'));
  for (const f of files) {
    const relPath = path.relative(advDir, f).replace(/\\/g, '/').replace(/\.json$/, '');
    ids.add(`abyssal:${relPath}`);
  }
  return { exists: true, ids };
}

function isCanonicalAdvancementSubId(sub) {
  return (
    /^act_[1-4]$/.test(sub) ||
    sub === 'lexicon_unlocked' ||
    /^boss_[a-z0-9_]+_(?:slain|spared)$/.test(sub) ||
    /^choice_[a-z0-9_]+$/.test(sub) ||
    /^ending_[a-z0-9_]+$/.test(sub)
  );
}

function checkCrossReferences(root, snbtFiles, contract, errors, warnings) {
  const packDir = path.join(root, 'pack');
  const kubejsDir = path.join(packDir, 'kubejs');
  const patchouliDataDir = path.join(kubejsDir, 'data', 'abyssal', 'patchouli_books');
  const patchouliAssetsDir = path.join(kubejsDir, 'assets', 'abyssal', 'patchouli_books');
  const patchouliBookIds = discoverPatchouliBookIds(patchouliDataDir);
  const patchouliCategoryIds = discoverPatchouliCategories(patchouliAssetsDir);
  const advancements = discoverAdvancements(kubejsDir);

  const soundsJsonPath = path.join(kubejsDir, 'assets', 'abyssal', 'sounds.json');
  const soundsJson = loadJsonSafe(soundsJsonPath);
  const enLang = loadJsonSafe(path.join(kubejsDir, 'assets', 'abyssal', 'lang', 'en_us.json'));
  const viLang = loadJsonSafe(path.join(kubejsDir, 'assets', 'abyssal', 'lang', 'vi_vn.json'));

  // 1. Verify sounds.json entries against CONTRACT and .ogg files
  if (soundsJson) {
    for (const [soundKey, def] of Object.entries(soundsJson)) {
      const soundId = `abyssal:${soundKey}`;
      if (contract.exists && contract.sounds.size > 0 && !contract.sounds.has(soundId)) {
        warnings.push({ category: 'contract', file: rel(root, soundsJsonPath), message: `Sound '${soundId}' in sounds.json is not listed in CONTRACT.md` });
      }
      const list = Array.isArray(def?.sounds) ? def.sounds : [];
      for (const entry of list) {
        const name = typeof entry === 'string' ? entry : entry?.name;
        if (!name || typeof name !== 'string') continue;
        const cleanName = name.replace(/^abyssal:/, '');
        const oggPath = path.join(kubejsDir, 'assets', 'abyssal', 'sounds', `${cleanName}.ogg`);
        if (!fs.existsSync(oggPath)) {
          errors.push({ category: 'sound-asset', file: rel(root, soundsJsonPath), message: `Missing audio file for '${soundKey}': ${rel(root, oggPath)}` });
        }
      }
    }
  }

  // 2. Verify every item/block/sound in CONTRACT has assets & lang (only enforce once assets/lang exist or items are referenced)
  const assetsExist = fs.existsSync(path.join(kubejsDir, 'assets', 'abyssal'));
  const langExists = enLang !== null || viLang !== null;
  if (contract.exists && (assetsExist || langExists)) {
    for (const fullId of contract.items) {
      const id = fullId.replace(/^abyssal:/, '');
      const texPath = path.join(kubejsDir, 'assets', 'abyssal', 'textures', 'item', `${id}.png`);
      if (assetsExist && !fs.existsSync(texPath)) {
        errors.push({ category: 'texture', file: 'pack/kubejs/assets/abyssal/textures/item', message: `Missing item texture for CONTRACT item '${fullId}': ${rel(root, texPath)}` });
      }
      const key = `item.abyssal.${id}`;
      if (enLang && !(key in enLang)) {
        errors.push({ category: 'lang', file: 'pack/kubejs/assets/abyssal/lang/en_us.json', message: `Missing en_us lang entry '${key}' for CONTRACT item '${fullId}'` });
      }
      if (viLang && !(key in viLang)) {
        errors.push({ category: 'lang', file: 'pack/kubejs/assets/abyssal/lang/vi_vn.json', message: `Missing vi_vn lang entry '${key}' for CONTRACT item '${fullId}'` });
      }
    }
    for (const fullId of contract.blocks) {
      const id = fullId.replace(/^abyssal:/, '');
      const texPath = path.join(kubejsDir, 'assets', 'abyssal', 'textures', 'block', `${id}.png`);
      const itemTexPath = path.join(kubejsDir, 'assets', 'abyssal', 'textures', 'item', `${id}.png`);
      if (assetsExist && !fs.existsSync(texPath) && !fs.existsSync(itemTexPath)) {
        errors.push({ category: 'texture', file: 'pack/kubejs/assets/abyssal/textures/block', message: `Missing block texture for CONTRACT block '${fullId}': ${rel(root, texPath)}` });
      }
      const key = `block.abyssal.${id}`;
      if (enLang && !(key in enLang)) {
        errors.push({ category: 'lang', file: 'pack/kubejs/assets/abyssal/lang/en_us.json', message: `Missing en_us lang entry '${key}' for CONTRACT block '${fullId}'` });
      }
      if (viLang && !(key in viLang)) {
        errors.push({ category: 'lang', file: 'pack/kubejs/assets/abyssal/lang/vi_vn.json', message: `Missing vi_vn lang entry '${key}' for CONTRACT block '${fullId}'` });
      }
    }
    if (soundsJson) {
      for (const fullId of contract.sounds) {
        const key = fullId.replace(/^abyssal:/, '');
        if (!(key in soundsJson)) {
          errors.push({ category: 'sound-def', file: 'pack/kubejs/assets/abyssal/sounds.json', message: `CONTRACT sound '${fullId}' missing from sounds.json` });
        }
      }
    }
  }

  // 3. Scan kubejs, ftbquests, and patchouli for abyssal:<id> references and stages
  const refFiles = [
    ...walkFiles(path.join(kubejsDir, 'startup_scripts'), (_f, n) => n.endsWith('.js')),
    ...walkFiles(path.join(kubejsDir, 'server_scripts'), (_f, n) => n.endsWith('.js')),
    ...walkFiles(path.join(kubejsDir, 'client_scripts'), (_f, n) => n.endsWith('.js')),
    ...snbtFiles,
    ...walkFiles(patchouliDataDir, (_f, n) => n.endsWith('.json')),
    ...walkFiles(patchouliAssetsDir, (_f, n) => n.endsWith('.json')),
  ];

  const referencedSounds = new Map(); // soundId -> Set<relFile>
  const grantedStages = new Set();
  const questRequiredStages = new Map(); // stage -> Set<relFile>

  for (const file of refFiles) {
    const r = rel(root, file);
    const text = fs.readFileSync(file, 'utf8');

    // Detect sound calls in scripts/commands (skip string-concat prefixes like 'abyssal:whisper_act' + act)
    for (const m of text.matchAll(/(?:playSound|playsound)\s*\(?\s*['"]abyssal:([a-z0-9_.-]+)['"](\s*\+)?/gi)) {
      if (m[2]) {
        if (m[1] === 'whisper_act') {
          for (let a = 1; a <= 4; a++) {
            const id = `abyssal:whisper_act${a}`;
            if (!referencedSounds.has(id)) referencedSounds.set(id, new Set());
            referencedSounds.get(id).add(r);
          }
        }
        continue;
      }
      const id = `abyssal:${m[1]}`;
      if (!referencedSounds.has(id)) referencedSounds.set(id, new Set());
      referencedSounds.get(id).add(r);
    }
    for (const m of text.matchAll(/playsound\s+abyssal:([a-z0-9_.-]+)/gi)) {
      const id = `abyssal:${m[1]}`;
      if (!referencedSounds.has(id)) referencedSounds.set(id, new Set());
      referencedSounds.get(id).add(r);
    }

    // Detect StartupEvents.registry('sound_event', ...) registrations
    for (const m of text.matchAll(/event\.create\s*\(\s*['"]abyssal:([a-z0-9_]+)['"]/g)) {
      if (text.includes('sound_event')) {
        const id = `abyssal:${m[1]}`;
        if (!referencedSounds.has(id)) referencedSounds.set(id, new Set());
        referencedSounds.get(id).add(r);
      }
    }

    // Scan quoted abyssal:<id> references
    for (const m of text.matchAll(/['"]abyssal:([a-z0-9_./-]+)['"](\s*\+)?/g)) {
      const sub = m[1];
      const fullId = `abyssal:${sub}`;
      const isConcatPrefix = Boolean(m[2]);

      if (isConcatPrefix) {
        // Expand known dynamic prefix 'abyssal:whisper_act' + act
        if (sub === 'whisper_act') {
          for (let a = 1; a <= 4; a++) {
            const sId = `abyssal:whisper_act${a}`;
            if (!referencedSounds.has(sId)) referencedSounds.set(sId, new Set());
            referencedSounds.get(sId).add(r);
          }
        }
        continue;
      }

      // Skip KubeJS recipe IDs: .id('abyssal:...')
      const prefixSlice = text.slice(Math.max(0, m.index - 8), m.index);
      if (/\.id\s*\(\s*$/.test(prefixSlice)) {
        continue;
      }

      // Skip paths (textures, advancement/loot_table/recipe/patchouli category/entry paths), fonts, and book IDs
      if (
        sub.includes('/') ||
        sub.endsWith('.png') ||
        sub.endsWith('.json') ||
        sub.endsWith('.ogg') ||
        contract.fonts.has(fullId) ||
        patchouliBookIds.has(fullId)
      ) {
        continue;
      }

      // Skip Patchouli internal book/category IDs when in patchouli_books
      if (r.includes('patchouli_books/') && (sub.endsWith('_book') || sub.endsWith('_codex') || patchouliCategoryIds.has(fullId))) {
        continue;
      }

      if (contract.sounds.has(fullId)) {
        if (!referencedSounds.has(fullId)) referencedSounds.set(fullId, new Set());
        referencedSounds.get(fullId).add(r);
        continue;
      }

      // Skip or verify advancement IDs (abyssal:act_1, abyssal:boss_*_slain, etc.)
      if (!contract.allIds.has(fullId) && (advancements.ids.has(fullId) || isCanonicalAdvancementSubId(sub))) {
        if (advancements.exists && !advancements.ids.has(fullId)) {
          errors.push({ category: 'advancement', file: r, message: `Referenced advancement '${fullId}' missing JSON under pack/kubejs/data/abyssal/advancements/` });
        }
        continue;
      }

      if (contract.exists && !contract.allIds.has(fullId)) {
        // Check if it's a valid sound in soundsJson before failing
        if (soundsJson && (sub in soundsJson)) {
          if (!referencedSounds.has(fullId)) referencedSounds.set(fullId, new Set());
          referencedSounds.get(fullId).add(r);
        } else {
          errors.push({ category: 'contract', file: r, message: `Referenced '${fullId}' does not exist in CONTRACT.md` });
        }
        continue;
      }

      // Verify texture & lang for any referenced CONTRACT item/block
      if (contract.items.has(fullId)) {
        const texPath = path.join(kubejsDir, 'assets', 'abyssal', 'textures', 'item', `${sub}.png`);
        if (!fs.existsSync(texPath)) {
          errors.push({ category: 'texture', file: r, message: `Referenced item '${fullId}' missing texture ${rel(root, texPath)}` });
        }
        const key = `item.abyssal.${sub}`;
        if (!enLang || !(key in enLang)) {
          errors.push({ category: 'lang', file: r, message: `Referenced item '${fullId}' missing en_us lang key '${key}'` });
        }
        if (!viLang || !(key in viLang)) {
          errors.push({ category: 'lang', file: r, message: `Referenced item '${fullId}' missing vi_vn lang key '${key}'` });
        }
      } else if (contract.blocks.has(fullId)) {
        const texPath = path.join(kubejsDir, 'assets', 'abyssal', 'textures', 'block', `${sub}.png`);
        const itemTexPath = path.join(kubejsDir, 'assets', 'abyssal', 'textures', 'item', `${sub}.png`);
        if (!fs.existsSync(texPath) && !fs.existsSync(itemTexPath)) {
          errors.push({ category: 'texture', file: r, message: `Referenced block '${fullId}' missing texture ${rel(root, texPath)}` });
        }
        const key = `block.abyssal.${sub}`;
        if (!enLang || !(key in enLang)) {
          errors.push({ category: 'lang', file: r, message: `Referenced block '${fullId}' missing en_us lang key '${key}'` });
        }
        if (!viLang || !(key in viLang)) {
          errors.push({ category: 'lang', file: r, message: `Referenced block '${fullId}' missing vi_vn lang key '${key}'` });
        }
      }
    }

    // Collect stages granted in KubeJS
    if (r.startsWith('pack/kubejs/')) {
      for (const m of text.matchAll(/(?:stages\.add|addGameStage|grantStageAndAdv\s*\([^,]+,|gamestage\s+add\s+\S+)\s*\(?\s*['"]([a-z0-9_]+)['"]?/gi)) {
        grantedStages.add(m[1]);
      }
      // Also recognize literal stage names in files that grant stages dynamically via helpers/maps
      if (/stages\.add|addGameStage|grantStageAndAdv|gamestage\s+add/i.test(text)) {
        for (const m of text.matchAll(/['"](abyssal_[a-z0-9_]+)['"]/g)) {
          grantedStages.add(m[1]);
        }
      }
      // Dynamic template patterns
      if (/abyssal_act_\$\{|['"]abyssal_act_['"]\s*\+/.test(text)) {
        for (let a = 1; a <= 4; a++) grantedStages.add(`abyssal_act_${a}`);
      }
      if (/abyssal_choice_\$\{|['"]abyssal_choice_['"]\s*\+/.test(text)) {
        for (const st of contract.stages) {
          if (st.startsWith('abyssal_choice_')) grantedStages.add(st);
        }
        // Also expand CHOICES table from 00_config.js if present
        const cfgPath = path.join(kubejsDir, 'server_scripts', 'abyssal', '00_config.js');
        if (fs.existsSync(cfgPath)) {
          const cfgText = fs.readFileSync(cfgPath, 'utf8');
          const choicesBlock = cfgText.match(/const\s+CHOICES\s*=\s*\{([\s\S]*?)\};/);
          if (choicesBlock) {
            for (const cm of choicesBlock[1].matchAll(/([a-z0-9_]+)\s*:\s*\[([^\]]+)\]/g)) {
              const cid = cm[1];
              for (const om of cm[2].matchAll(/['"]([a-z0-9_]+)['"]/g)) {
                grantedStages.add(`abyssal_choice_${cid}_${om[1]}`);
              }
            }
          }
        }
      }
      if (/['"]abyssal_boss_['"]\s*\+[^;]*\+\s*['"]_slain['"]/.test(text)) {
        const cfgPath = path.join(kubejsDir, 'server_scripts', 'abyssal', '00_config.js');
        if (fs.existsSync(cfgPath)) {
          const cfgText = fs.readFileSync(cfgPath, 'utf8');
          for (const bm of cfgText.matchAll(/\bkey\s*:\s*['"]([a-z0-9_]+)['"]/g)) {
            grantedStages.add(`abyssal_boss_${bm[1]}_slain`);
          }
        }
      }
      if (/['"]abyssal_boss_['"]\s*\+[^;]*\+\s*['"]_spared['"]/.test(text)) {
        const cfgPath = path.join(kubejsDir, 'server_scripts', 'abyssal', '00_config.js');
        if (fs.existsSync(cfgPath)) {
          const cfgText = fs.readFileSync(cfgPath, 'utf8');
          for (const bm of cfgText.matchAll(/\bkey\s*:\s*['"]([a-z0-9_]+)['"]/g)) {
            grantedStages.add(`abyssal_boss_${bm[1]}_spared`);
          }
        }
      }
      if (/abyssal_ending_\$\{|['"]abyssal_ending_['"]\s*\+/.test(text)) {
        for (const st of contract.stages) {
          if (st.startsWith('abyssal_ending_')) grantedStages.add(st);
        }
      }
    }

    // Collect stages required by FTB Quests (gamestage task objects)
    if (r.startsWith('pack/config/ftbquests/') && r.endsWith('.snbt')) {
      // Match blocks containing type: "gamestage" and stage: "..."
      const blocks = text.split(/\{/);
      for (const blk of blocks) {
        if (/type\s*:\s*['"]gamestage['"]/.test(blk)) {
          const sm = blk.match(/\bstage\s*:\s*['"]([a-z0-9_]+)['"]/);
          if (sm) {
            const st = sm[1];
            if (!questRequiredStages.has(st)) questRequiredStages.set(st, new Set());
            questRequiredStages.get(st).add(r);
          }
        }
      }
    }
  }

  for (const [soundId, filesSet] of referencedSounds.entries()) {
    const key = soundId.replace(/^abyssal:/, '');
    const filesStr = [...filesSet].join(', ');
    if (contract.exists && !contract.sounds.has(soundId)) {
      errors.push({ category: 'contract', file: filesStr, message: `Referenced sound '${soundId}' is not in CONTRACT.md` });
    }
    if (!soundsJson) {
      errors.push({ category: 'sound-def', file: filesStr, message: `Referenced sound '${soundId}' but pack/kubejs/assets/abyssal/sounds.json does not exist` });
    } else if (!(key in soundsJson)) {
      errors.push({ category: 'sound-def', file: filesStr, message: `Referenced sound '${soundId}' missing from sounds.json` });
    }
  }

  for (const [stage, filesSet] of questRequiredStages.entries()) {
    if (!grantedStages.has(stage)) {
      errors.push({
        category: 'stage',
        file: [...filesSet].join(', '),
        message: `Stage '${stage}' required by FTB Quests is never granted in kubejs`,
      });
    }
  }
}

function main() {
  const { root, warnOnly } = parseArgs(process.argv);
  const errors = [];
  const warnings = [];

  const jsonCount = checkJsonFiles(root, errors);
  const snbtFiles = checkSnbtFiles(root, errors);
  const contract = parseContract(path.join(root, 'design', 'CONTRACT.md'));

  if (!contract.exists) {
    warnings.push({ category: 'contract', file: 'design/CONTRACT.md', message: 'CONTRACT.md not found yet; skipping contract registry checks' });
  }

  checkCrossReferences(root, snbtFiles, contract, errors, warnings);

  console.log(`=== Abyssal Covenant Lint ===`);
  console.log(`Root: ${root}`);
  console.log(`JSON/mcmeta checked: ${jsonCount}`);
  console.log(`SNBT checked: ${snbtFiles.length}`);
  console.log(`CONTRACT loaded: ${contract.exists} (items=${contract.items.size}, blocks=${contract.blocks.size}, sounds=${contract.sounds.size}, all=${contract.allIds.size})`);
  console.log(`Warnings: ${warnings.length} | Errors: ${errors.length}`);

  if (warnings.length > 0) {
    console.log('\n--- Warnings ---');
    for (const w of warnings) {
      console.log(`[WARN][${w.category}] ${w.file}: ${w.message}`);
    }
  }

  if (errors.length > 0) {
    console.log('\n--- Errors ---');
    for (const e of errors) {
      console.log(`[ERR][${e.category}] ${e.file}: ${e.message}`);
    }
    process.exit(warnOnly ? 0 : 1);
  }

  console.log('\nPASS: All checks succeeded.');
  process.exit(0);
}

main();
