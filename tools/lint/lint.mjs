#!/usr/bin/env node
/**
 * Abyssal Covenant repository linter (CONTRACT v2.0.0 / CANON v3 "Tám Pha Trăng").
 *
 * Checks:
 * 1. Encoding & Syntax:
 *    - Every .json/.mcmeta under pack/ and design/ is valid UTF-8 without BOM and valid JSON.
 *    - Every .snbt under pack/config/ftbquests is UTF-8 without BOM with balanced braces/brackets/quotes.
 *    - Every .js under pack/kubejs is UTF-8 without BOM.
 * 2. CONTRACT v2.0.0 Registry & Cross-References (parsed dynamically from design/CONTRACT.md):
 *    - Kept (14) + Added (9) = 23 items, 22 blocks, 30 sounds (21 kept + 9 new), 21 bosses, 9 spirits, 8 endings.
 *    - Removed v1.1 items (13) and removed v1.1 state keys/stages must NOT be referenced in scripts, quests, or Patchouli.
 *    - Every CONTRACT item/block has texture/model assets and en_us + vi_vn lang keys; en_us/vi_vn key parity enforced.
 *    - Every CONTRACT sound exists in sounds.json with existing .ogg files.
 *    - Every abyssal:<id> referenced in kubejs, ftbquests, and patchouli is valid in CONTRACT v2.
 * 3. FTB Quests SNBT Integrity:
 *    - Unique 16-hex-char IDs, no dangling quest dependency references, no dependency cycles.
 *    - Required gamestage tasks are granted in kubejs; referenced abyssal: advancements exist.
 * 4. Patchouli Codex Integrity:
 *    - Valid categories, valid abyssal: advancement gates, valid referenced abyssal: textures.
 *    - Spoiler plates (hollow_circle_emblem.png, gear_vs_true_moon.png) must be advancement-gated.
 * 5. v1.1 Lore Leak Guard:
 *    - Flags obsolete v1.1 character names (Seraphina, Kaelith, Vaelen) in active pack/ scripts, lang, quests, Patchouli.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const V1_KEPT_SOUNDS = [
  'abyssal:whisper_act1',
  'abyssal:whisper_act2',
  'abyssal:whisper_act3',
  'abyssal:whisper_act4',
  'abyssal:dread_heartbeat',
  'abyssal:dread_sting',
  'abyssal:vaelith_chant_short',
  'abyssal:shrine_accept',
  'abyssal:shrine_reject',
  'abyssal:covenant_seal',
  'abyssal:engine_tick',
  'abyssal:engine_overload',
  'abyssal:boss_awaken_fire',
  'abyssal:boss_awaken_void',
  'abyssal:boss_awaken_tide',
  'abyssal:boss_awaken_frost',
  'abyssal:lexicon_unlock',
  'abyssal:ending_requiem',
  'abyssal:ambient_footstep',
  'abyssal:ambient_breathing',
  'abyssal:distant_bell',
];

// Kenji-requested Phase B+ extension sounds logged in HOI_LORE.md Q-12 (pending CONTRACT v2.1)
const PENDING_V21_SOUNDS = new Set([
  'abyssal:mimic_creak',
  'abyssal:mimic_ambush',
]);

const REMOVED_V1_STATE_KEYS = [
  'abyssal_karma',
  'abyssal_corruption',
  'abyssal_effective_day',
  'abyssal_day_offset',
  'abyssal_current_act',
  'abyssal_choice_covenant_oath',
  'abyssal_choice_hollow_village',
  'abyssal_choice_true_lexicon',
  'abyssal_choice_architect_engine',
  'abyssal_choice_beloved_fate',
  'abyssal_choice_orobas_verdict',
  'abyssal_ending_covenant_warden',
  'abyssal_ending_unbinding_dawn',
  'abyssal_ending_eighth_architect',
  'abyssal_ending_silent_hearth',
];

const REMOVED_V1_KEY_PREFIXES = [
  'abyssal_favor_',
];

const SPOILER_PLATES = [
  'hollow_circle_emblem.png',
  'gear_vs_true_moon.png',
];

const OBSOLETE_V1_LORE_REGEX = /\b(seraphina|kaelith|vaelen)\b/gi;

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
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === '.venv') continue;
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

function checkJsBom(root, errors) {
  const jsFiles = walkFiles(path.join(root, 'pack', 'kubejs'), (_f, n) => n.endsWith('.js'));
  for (const file of jsFiles) {
    const { bom } = readUtf8NoBom(file);
    if (bom) {
      errors.push({ category: 'encoding', file: rel(root, file), message: `Script has ${bom}; must be UTF-8 without BOM` });
    }
  }
  return jsFiles.length;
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
 * Parses design/CONTRACT.md (v2.0.0 and backward-compatible with v1.1).
 */
function parseContract(contractPath) {
  const info = {
    exists: false,
    version: 'unknown',
    items: new Set(),
    removedItems: new Set(),
    blocks: new Set(),
    sounds: new Set(),
    fonts: new Set(['abyssal:vaelith']),
    allIds: new Set(['abyssal:vaelith']),
    bosses: new Set(),
    spirits: new Set(),
    endings: new Set(),
    vessels: new Set(),
    stages: new Set(),
  };
  if (!fs.existsSync(contractPath)) return info;
  info.exists = true;
  const text = fs.readFileSync(contractPath, 'utf8');
  const verMatch = text.match(/\*\*(?:Phiên bản|Version):\*\*\s*`([^`]+)`/i);
  if (verMatch) info.version = verMatch[1];

  const isV2 = info.version.startsWith('2.') || /##\s+12\.\s+Vật phẩm/i.test(text);
  const lines = text.split(/\r?\n/);

  let topSection = 'general';
  let subSection = 'general';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (/^##\s+/.test(line)) {
      const h = line.toLowerCase();
      if (isV2) {
        if (h.startsWith('## 3.')) topSection = 'state';
        else if (h.startsWith('## 6.')) topSection = 'vessels';
        else if (h.startsWith('## 8.')) topSection = 'spirits';
        else if (h.startsWith('## 10.')) topSection = 'bosses';
        else if (h.startsWith('## 12.')) topSection = 'registry';
        else if (h.startsWith('## 15.')) topSection = 'endings';
        else topSection = 'general';
      } else {
        if (h.includes('custom item registry')) topSection = 'items';
        else if (h.includes('sound event registry')) topSection = 'sounds';
        else if (h.includes('custom block')) topSection = 'blocks';
        else if (h.includes('endings')) topSection = 'endings';
        else if (h.includes('state keys')) topSection = 'state';
        else topSection = 'general';
      }
      subSection = 'general';
      continue;
    }
    if (/^###\s+/.test(line)) {
      subSection = line.toLowerCase();
      continue;
    }

    if (isV2) {
      // §6.1 Vessels
      if (topSection === 'vessels' && subSection.includes('6.1') && line.startsWith('|')) {
        const m = line.match(/^\|\s*`([a-z0-9_]+)`\s*\|/);
        if (m && m[1] !== 'vesselid') info.vessels.add(m[1]);
      }

      // §8 Nine Spirits
      if (topSection === 'spirits' && line.startsWith('|')) {
        const m = line.match(/^\|\s*\d+\s*\|\s*`([a-z0-9_]+)`\s*\|/);
        if (m) {
          info.spirits.add(m[1]);
          info.stages.add(`abyssal_spirit_${m[1]}`);
        }
      }

      // §10.1 21 Bosses
      if (topSection === 'bosses' && subSection.includes('10.1') && line.startsWith('|')) {
        const m = line.match(/^\|\s*`([a-z0-9_]+)`\s*\|\s*`([a-z0-9_]+:[a-z0-9_]+)`\s*\|/);
        if (m) {
          info.bosses.add(m[1]);
          info.stages.add(`abyssal_boss_${m[1]}_slain`);
        }
      }

      // §12.1 Kept items (prose list of backticked ids; exclude filenames like hollow_circle_tag.png)
      if (topSection === 'registry' && subSection.includes('12.1')) {
        for (const m of line.matchAll(/`([a-z0-9_]+)`/g)) {
          const id = m[1];
          if (id === 'hollow_circle_tag') continue;
          const fullId = `abyssal:${id}`;
          info.items.add(fullId);
          info.allIds.add(fullId);
        }
      }

      // §12.2 Removed items
      if (topSection === 'registry' && subSection.includes('12.2')) {
        for (const m of line.matchAll(/`([a-z0-9_]+)`/g)) {
          info.removedItems.add(`abyssal:${m[1]}`);
        }
      }

      // §12.3 Added items
      if (topSection === 'registry' && subSection.includes('12.3') && line.startsWith('|')) {
        const m = line.match(/^\|\s*`(abyssal:[a-z0-9_]+)`\s*\|/);
        if (m) {
          info.items.add(m[1]);
          info.allIds.add(m[1]);
        }
      }

      // §12.4 Blocks (including template expansions for coffin_<n> and seal_<godId>)
      if (topSection === 'registry' && subSection.includes('12.4') && line.startsWith('|')) {
        const coffinLine = line.match(/`abyssal:coffin_<n>`/);
        const sealLine = line.match(/`abyssal:seal_<godId>`/);
        if (coffinLine) {
          for (const m of line.matchAll(/`([a-z_]+)`/g)) {
            if (m[1] === 'n') continue;
            const fullId = `abyssal:coffin_${m[1]}`;
            info.blocks.add(fullId);
            info.allIds.add(fullId);
          }
        } else if (sealLine) {
          for (const m of line.matchAll(/`([a-z_]+)`/g)) {
            if (m[1] === 'broken') continue;
            const fullId = `abyssal:seal_${m[1]}`;
            info.blocks.add(fullId);
            info.allIds.add(fullId);
          }
        } else {
          const m = line.match(/^\|\s*`(abyssal:[a-z0-9_]+)`\s*\|/);
          if (m) {
            info.blocks.add(m[1]);
            info.allIds.add(m[1]);
          }
        }
      }

      // §12.6 Sounds (21 kept from v1.1 + added)
      if (topSection === 'registry' && subSection.includes('12.6')) {
        if (/21\s+âm thanh/i.test(line)) {
          for (const s of V1_KEPT_SOUNDS) {
            info.sounds.add(s);
            info.allIds.add(s);
          }
        }
        for (const m of line.matchAll(/`(abyssal:[a-z0-9_]+)`/g)) {
          info.sounds.add(m[1]);
          info.allIds.add(m[1]);
        }
      }

      // §15 Endings
      if (topSection === 'endings' && line.startsWith('|')) {
        const m = line.match(/^\|\s*`([a-z0-9_]+)`\s*\|/);
        if (m && m[1] !== 'endingid') {
          info.endings.add(m[1]);
          info.stages.add(`abyssal_ending_${m[1]}`);
        }
      }
    } else {
      // Legacy v1.1 fallback parsing
      if (topSection === 'items' && line.startsWith('|')) {
        const m = line.match(/^\|\s*`(abyssal:[a-z0-9_]+)`\s*\|/);
        if (m) {
          info.items.add(m[1]);
          info.allIds.add(m[1]);
        }
      }
      if (topSection === 'blocks' && line.startsWith('|')) {
        const m = line.match(/^\|\s*`(abyssal:[a-z0-9_]+)`\s*\|/);
        if (m) {
          info.blocks.add(m[1]);
          info.allIds.add(m[1]);
        }
      }
      if (topSection === 'sounds' && line.startsWith('|')) {
        const m = line.match(/^\|\s*`(abyssal:[a-z0-9_]+)`\s*\|/);
        if (m) {
          info.sounds.add(m[1]);
          info.allIds.add(m[1]);
        }
      }
    }
  }

  if (isV2) {
    for (let a = 1; a <= 4; a++) info.stages.add(`abyssal_act_${a}`);
    info.stages.add('abyssal_lexicon_unlocked');
    info.stages.add('abyssal_ledger_seen');
  }

  info.isV2 = isV2;
  return info;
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

function discoverStructures(kubejsDir) {
  const structDir = path.join(kubejsDir, 'data', 'abyssal', 'structures');
  const ids = new Set();
  if (!fs.existsSync(structDir)) return ids;
  const files = walkFiles(structDir, (_f, n) => n.endsWith('.nbt'));
  for (const f of files) {
    const relPath = path.relative(structDir, f).replace(/\\/g, '/').replace(/\.nbt$/, '');
    ids.add(`abyssal:${relPath}`);
  }
  return ids;
}

function stripJsComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');
}

function isCanonicalAdvancementSubId(sub, contract) {
  if (/^act_[1-4]$/.test(sub)) return true;
  if (sub === 'lexicon_unlocked' || sub === 'ledger_seen') return true;
  if (/^boss_([a-z0-9_]+)_slain$/.test(sub)) {
    const m = sub.match(/^boss_([a-z0-9_]+)_slain$/);
    return !contract.isV2 || contract.bosses.has(m[1]);
  }
  if (/^spirit_([a-z0-9_]+)$/.test(sub)) {
    const m = sub.match(/^spirit_([a-z0-9_]+)$/);
    return !contract.isV2 || contract.spirits.has(m[1]);
  }
  if (/^ending_([a-z0-9_]+)$/.test(sub)) {
    const m = sub.match(/^ending_([a-z0-9_]+)$/);
    return !contract.isV2 || contract.endings.has(m[1]);
  }
  if (/^vessel_([a-z0-9_]+)_(?:met|dead|true_dead)$/.test(sub)) {
    const m = sub.match(/^vessel_([a-z0-9_]+)_(?:met|dead|true_dead)$/);
    return !contract.isV2 || contract.vessels.has(m[1]);
  }
  if (/^(?:hollow_heart|kneel|cycle_[0-9]+|all_strings_cut|core_broken)$/.test(sub)) return true;
  if (!contract.isV2 && (/^boss_[a-z0-9_]+_spared$/.test(sub) || /^choice_[a-z0-9_]+$/.test(sub))) return true;
  return false;
}

function resolveAbyssalTexture(root, kubejsDir, texRef) {
  const clean = texRef.replace(/^abyssal:/, '').replace(/\.png$/, '');
  const candidates = [
    path.join(kubejsDir, 'assets', 'abyssal', 'textures', `${clean}.png`),
    path.join(kubejsDir, 'assets', 'abyssal', `${clean}.png`),
    path.join(root, 'pack', 'resourcepacks', 'AbyssalCovenantRP', 'assets', 'abyssal', 'textures', `${clean}.png`),
    path.join(root, 'pack', 'resourcepacks', 'AbyssalCovenantRP', 'assets', 'abyssal', `${clean}.png`),
  ];
  return candidates.some((p) => fs.existsSync(p));
}

function hasItemVisualAsset(kubejsDir, id) {
  const texPath = path.join(kubejsDir, 'assets', 'abyssal', 'textures', 'item', `${id}.png`);
  if (fs.existsSync(texPath)) return true;
  const modelPath = path.join(kubejsDir, 'assets', 'abyssal', 'models', 'item', `${id}.json`);
  return fs.existsSync(modelPath);
}

function hasBlockVisualAsset(kubejsDir, id) {
  const texPath = path.join(kubejsDir, 'assets', 'abyssal', 'textures', 'block', `${id}.png`);
  if (fs.existsSync(texPath)) return true;
  const itemTexPath = path.join(kubejsDir, 'assets', 'abyssal', 'textures', 'item', `${id}.png`);
  if (fs.existsSync(itemTexPath)) return true;
  const modelPath = path.join(kubejsDir, 'assets', 'abyssal', 'models', 'block', `${id}.json`);
  if (fs.existsSync(modelPath)) return true;
  const bsPath = path.join(kubejsDir, 'assets', 'abyssal', 'blockstates', `${id}.json`);
  if (fs.existsSync(bsPath)) return true;
  if (id.startsWith('coffin_')) {
    const suffix = id.slice('coffin_'.length);
    const coffinDir = path.join(kubejsDir, 'assets', 'abyssal', 'textures', 'block', 'coffin');
    if (fs.existsSync(coffinDir)) {
      const files = fs.readdirSync(coffinDir);
      if (files.some((f) => f.includes(suffix) && f.endsWith('.png'))) return true;
    }
  }
  return false;
}

function checkModelAndBlockstateRefs(root, kubejsDir, errors) {
  const modelsDir = path.join(kubejsDir, 'assets', 'abyssal', 'models');
  const bsDir = path.join(kubejsDir, 'assets', 'abyssal', 'blockstates');

  for (const file of walkFiles(modelsDir, (_f, n) => n.endsWith('.json'))) {
    const obj = loadJsonSafe(file);
    if (!obj || typeof obj !== 'object') continue;
    if (obj.textures && typeof obj.textures === 'object') {
      for (const [slot, ref] of Object.entries(obj.textures)) {
        if (typeof ref === 'string' && ref.startsWith('abyssal:')) {
          if (!resolveAbyssalTexture(root, kubejsDir, ref)) {
            errors.push({ category: 'model-texture', file: rel(root, file), message: `Model texture '${slot}': '${ref}' does not exist` });
          }
        }
      }
    }
  }

  for (const file of walkFiles(bsDir, (_f, n) => n.endsWith('.json'))) {
    const obj = loadJsonSafe(file);
    if (!obj || typeof obj !== 'object') continue;
    const raw = JSON.stringify(obj);
    for (const m of raw.matchAll(/"model"\s*:\s*"abyssal:([^"]+)"/g)) {
      const modelSub = m[1];
      const modelFile = path.join(modelsDir, `${modelSub}.json`);
      if (!fs.existsSync(modelFile)) {
        errors.push({ category: 'blockstate', file: rel(root, file), message: `Blockstate references missing model 'abyssal:${modelSub}'` });
      }
    }
  }
}

function checkFtbQuestsIntegrity(root, snbtFiles, advancements, errors) {
  const questIds = new Map(); // id -> relFile
  const allHexIds = new Map(); // id -> relFile (within chapter/group files)
  const depsByQuest = new Map(); // questId -> { file, deps: string[] }

  for (const file of snbtFiles) {
    const r = rel(root, file);
    if (r.includes('/lang/')) continue;
    const { text } = readUtf8NoBom(file);

    // Check advancement references in FTB Quests
    for (const m of text.matchAll(/\badvancement\s*:\s*["'](abyssal:[a-z0-9_./-]+)["']/g)) {
      const advId = m[1];
      if (advancements.exists && !advancements.ids.has(advId)) {
        errors.push({ category: 'advancement', file: r, message: `FTB Quests references missing advancement '${advId}'` });
      }
    }

    if (!r.includes('/chapters/')) continue;

    // Parse top-level quests: [ ... ] blocks cleanly via brace matching
    const questsIdx = text.search(/\bquests\s*:\s*\[/);
    if (questsIdx === -1) continue;
    const arrStart = text.indexOf('[', questsIdx);
    let depth = 0;
    let inStr = null;
    let esc = false;
    let objStart = -1;
    for (let i = arrStart; i < text.length; i++) {
      const ch = text[i];
      if (inStr) {
        if (esc) { esc = false; continue; }
        if (ch === '\\') { esc = true; continue; }
        if (ch === inStr) inStr = null;
        continue;
      }
      if (ch === '"' || ch === "'") { inStr = ch; continue; }
      if (ch === '[') depth++;
      else if (ch === ']') {
        depth--;
        if (depth === 0) break;
      } else if (ch === '{') {
        if (depth === 1) objStart = i;
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 1 && objStart !== -1) {
          const qBlock = text.slice(objStart, i + 1);
          objStart = -1;

          // Extract quest's own top-level id (skip nested tasks/rewards blocks by stripping nested {} first)
          let topOnly = '';
          let innerDepth = 0;
          let sIn = null;
          let sEsc = false;
          for (let j = 1; j < qBlock.length - 1; j++) {
            const c = qBlock[j];
            if (sIn) {
              if (innerDepth === 0) topOnly += c;
              if (sEsc) { sEsc = false; continue; }
              if (c === '\\') { sEsc = true; continue; }
              if (c === sIn) sIn = null;
              continue;
            }
            if (c === '"' || c === "'") { sIn = c; if (innerDepth === 0) topOnly += c; continue; }
            if (c === '{' || c === '[') {
              // Keep top-level dependencies array text
              if (innerDepth === 0 && c === '[' && /dependencies\s*:\s*$/.test(topOnly)) {
                topOnly += c;
              }
              innerDepth++;
              continue;
            }
            if (c === '}' || c === ']') {
              innerDepth--;
              if (innerDepth === 0 && c === ']' && /dependencies\s*:\s*\[[^\]]*$/.test(topOnly)) {
                topOnly += c;
              }
              continue;
            }
            if (innerDepth === 0 || (innerDepth === 1 && /dependencies\s*:\s*\[[^\]]*$/.test(topOnly))) {
              topOnly += c;
            }
          }

          const idMatch = topOnly.match(/\bid\s*:\s*["']([0-9A-Fa-f]+)["']/);
          if (idMatch) {
            const qid = idMatch[1].toUpperCase();
            if (!/^[0-9A-F]{16}$/.test(qid)) {
              errors.push({ category: 'ftbquests', file: r, message: `Quest ID '${qid}' is not a valid 16-hex-char FTB Quests ID` });
            }
            if (questIds.has(qid)) {
              errors.push({ category: 'ftbquests', file: r, message: `Duplicate quest ID '${qid}' (already defined in ${questIds.get(qid)})` });
            } else {
              questIds.set(qid, r);
            }
            const deps = [];
            const depArr = topOnly.match(/\bdependencies\s*:\s*\[([^\]]*)\]/);
            if (depArr) {
              for (const dm of depArr[1].matchAll(/["']([0-9A-Fa-f]+)["']/g)) {
                deps.push(dm[1].toUpperCase());
              }
            }
            depsByQuest.set(qid, { file: r, deps });
          }

          // Check all hex IDs inside the quest block (tasks/rewards) for duplicates
          for (const im of qBlock.matchAll(/\bid\s*:\s*["']([0-9A-Fa-f]{16})["']/g)) {
            const hid = im[1].toUpperCase();
            if (allHexIds.has(hid) && allHexIds.get(hid) !== `${r}::${hid}`) {
              errors.push({ category: 'ftbquests', file: r, message: `Duplicate FTB Quests hex ID '${hid}' (also in ${allHexIds.get(hid).split('::')[0]})` });
            }
            allHexIds.set(hid, `${r}::${hid}`);
          }
        }
      }
    }
  }

  // Validate no dangling dependencies
  for (const [qid, info] of depsByQuest.entries()) {
    for (const dep of info.deps) {
      if (!questIds.has(dep)) {
        errors.push({ category: 'ftbquests', file: info.file, message: `Quest '${qid}' has dangling dependency '${dep}'` });
      }
    }
  }

  // Validate DAG has no cycles (3-color DFS)
  const color = new Map(); // 0=unvisited, 1=visiting, 2=done
  const reportedCycles = new Set();
  function dfs(node, trail) {
    color.set(node, 1);
    const info = depsByQuest.get(node);
    if (info) {
      for (const dep of info.deps) {
        if (!depsByQuest.has(dep)) continue;
        const c = color.get(dep) || 0;
        if (c === 1) {
          const cycleKey = [node, dep].sort().join('->');
          if (!reportedCycles.has(cycleKey)) {
            reportedCycles.add(cycleKey);
            errors.push({ category: 'ftbquests', file: info.file, message: `Quest dependency cycle detected involving '${node}' -> '${dep}'` });
          }
        } else if (c === 0) {
          dfs(dep, [...trail, dep]);
        }
      }
    }
    color.set(node, 2);
  }
  for (const qid of depsByQuest.keys()) {
    if ((color.get(qid) || 0) === 0) dfs(qid, [qid]);
  }
}

function checkPatchouliIntegrity(root, kubejsDir, patchouliAssetsDir, patchouliCategoryIds, advancements, contract, errors) {
  if (!fs.existsSync(patchouliAssetsDir)) return;
  const entryFiles = walkFiles(patchouliAssetsDir, (full, name) => {
    const norm = full.replace(/\\/g, '/');
    return norm.includes('/entries/') && name.endsWith('.json');
  });

  for (const file of entryFiles) {
    const r = rel(root, file);
    const obj = loadJsonSafe(file);
    if (!obj || typeof obj !== 'object') continue;

    // 1. Category check
    if (typeof obj.category === 'string') {
      const catId = obj.category.includes(':') ? obj.category : `abyssal:${obj.category}`;
      if (catId.startsWith('abyssal:') && patchouliCategoryIds.size > 0 && !patchouliCategoryIds.has(catId)) {
        errors.push({ category: 'patchouli', file: r, message: `Entry references missing Patchouli category '${catId}'` });
      }
    }

    // 2. Advancement gate check
    if (typeof obj.advancement === 'string' && obj.advancement.startsWith('abyssal:')) {
      if (advancements.exists && !advancements.ids.has(obj.advancement)) {
        errors.push({ category: 'patchouli', file: r, message: `Entry advancement gate '${obj.advancement}' missing under pack/kubejs/data/abyssal/advancements/` });
      }
    }

    // 3. Page image & advancement checks + spoiler plate gate check
    const pages = Array.isArray(obj.pages) ? obj.pages : [];
    let usesSpoilerPlate = false;
    for (const page of pages) {
      if (!page || typeof page !== 'object') continue;
      if (typeof page.advancement === 'string' && page.advancement.startsWith('abyssal:')) {
        if (advancements.exists && !advancements.ids.has(page.advancement)) {
          errors.push({ category: 'patchouli', file: r, message: `Page advancement gate '${page.advancement}' missing` });
        }
      }
      const images = [];
      if (Array.isArray(page.images)) images.push(...page.images);
      if (typeof page.image === 'string') images.push(page.image);
      for (const img of images) {
        if (typeof img !== 'string') continue;
        if (SPOILER_PLATES.some((sp) => img.endsWith(sp))) {
          usesSpoilerPlate = true;
        }
        if (img.startsWith('abyssal:')) {
          const imgPath = img.replace(/^abyssal:/, '');
          const exists =
            fs.existsSync(path.join(kubejsDir, 'assets', 'abyssal', imgPath)) ||
            fs.existsSync(path.join(root, 'pack', 'resourcepacks', 'AbyssalCovenantRP', 'assets', 'abyssal', imgPath));
          if (!exists) {
            errors.push({ category: 'patchouli-asset', file: r, message: `Referenced Patchouli image '${img}' does not exist` });
          }
        }
      }
    }

    if (contract.isV2 && usesSpoilerPlate && !obj.advancement) {
      errors.push({
        category: 'patchouli-spoiler',
        file: r,
        message: `Entry displays Act III-IV spoiler plate without an 'advancement' gate (must require e.g. 'abyssal:lexicon_unlocked' or 'abyssal:ledger_seen')`,
      });
    }
  }
}

function checkV1LeaksAndRemovedKeys(root, kubejsDir, snbtFiles, patchouliDataDir, patchouliAssetsDir, contract, errors) {
  if (!contract.isV2) return;

  const scanFiles = [
    ...walkFiles(path.join(kubejsDir, 'startup_scripts'), (_f, n) => n.endsWith('.js')),
    ...walkFiles(path.join(kubejsDir, 'server_scripts'), (_f, n) => n.endsWith('.js')),
    ...walkFiles(path.join(kubejsDir, 'client_scripts'), (_f, n) => n.endsWith('.js')),
    ...walkFiles(path.join(kubejsDir, 'assets', 'abyssal', 'lang'), (_f, n) => n.endsWith('.json')),
    ...snbtFiles,
    ...walkFiles(patchouliDataDir, (_f, n) => n.endsWith('.json')),
    ...walkFiles(patchouliAssetsDir, (_f, n) => n.endsWith('.json')),
  ];

  for (const file of scanFiles) {
    const r = rel(root, file);
    const rawText = readUtf8NoBom(file).text;
    const text = r.endsWith('.js') ? stripJsComments(rawText) : rawText;

    // 1. Check obsolete v1.1 lore names (Seraphina, Kaelith, Vaelen)
    OBSOLETE_V1_LORE_REGEX.lastIndex = 0;
    const foundNames = new Set();
    let m;
    while ((m = OBSOLETE_V1_LORE_REGEX.exec(text)) !== null) {
      foundNames.add(m[1]);
    }
    if (foundNames.size > 0) {
      errors.push({
        category: 'v1-lore-leak',
        file: r,
        message: `Contains obsolete v1.1 lore name(s) replaced in CANON v3: ${[...foundNames].join(', ')}`,
      });
    }

    // 2. Check removed v1.1 state keys & stages (CONTRACT v2 §3.4)
    for (const key of REMOVED_V1_STATE_KEYS) {
      const re = new RegExp(`\\b${key}(?:_[a-z0-9_]+)?\\b`);
      if (re.test(text)) {
        errors.push({
          category: 'v1-state-key',
          file: r,
          message: `References removed v1.1 state/stage key '${key}' (prohibited by CONTRACT v2 §3.4)`,
        });
      }
    }
    for (const pref of REMOVED_V1_KEY_PREFIXES) {
      if (text.includes(pref)) {
        errors.push({
          category: 'v1-state-key',
          file: r,
          message: `References removed v1.1 key prefix '${pref}*' (prohibited by CONTRACT v2 §3.4)`,
        });
      }
    }

    // 3. Check removed v1.1 items (CONTRACT v2 §12.2)
    for (const removedId of contract.removedItems) {
      const sub = removedId.replace(/^abyssal:/, '');
      const itemRef = new RegExp(`(?:['"]${removedId}['"]|\\bitem\\.abyssal\\.${sub}\\b)`);
      if (itemRef.test(text)) {
        errors.push({
          category: 'v1-removed-item',
          file: r,
          message: `References removed v1.1 item '${removedId}' (must be removed per CONTRACT v2 §12.2)`,
        });
      }
    }
  }
}

function checkCrossReferences(root, snbtFiles, contract, errors, warnings) {
  const packDir = path.join(root, 'pack');
  const kubejsDir = path.join(packDir, 'kubejs');
  const patchouliDataDir = path.join(kubejsDir, 'data', 'abyssal', 'patchouli_books');
  const patchouliAssetsDir = path.join(kubejsDir, 'assets', 'abyssal', 'patchouli_books');
  const patchouliBookIds = discoverPatchouliBookIds(patchouliDataDir);
  const patchouliCategoryIds = discoverPatchouliCategories(patchouliAssetsDir);
  const advancements = discoverAdvancements(kubejsDir);
  const structureIds = discoverStructures(kubejsDir);

  const soundsJsonPath = path.join(kubejsDir, 'assets', 'abyssal', 'sounds.json');
  const soundsJson = loadJsonSafe(soundsJsonPath);
  const enLangPath = path.join(kubejsDir, 'assets', 'abyssal', 'lang', 'en_us.json');
  const viLangPath = path.join(kubejsDir, 'assets', 'abyssal', 'lang', 'vi_vn.json');
  const enLang = loadJsonSafe(enLangPath);
  const viLang = loadJsonSafe(viLangPath);

  // 0. Lang key parity between en_us.json and vi_vn.json
  if (enLang && viLang) {
    for (const k of Object.keys(enLang)) {
      if (!(k in viLang)) {
        errors.push({ category: 'lang-parity', file: rel(root, viLangPath), message: `Key '${k}' exists in en_us.json but is missing in vi_vn.json` });
      }
    }
    for (const k of Object.keys(viLang)) {
      if (!(k in enLang)) {
        errors.push({ category: 'lang-parity', file: rel(root, enLangPath), message: `Key '${k}' exists in vi_vn.json but is missing in en_us.json` });
      }
    }
  }

  // 1. Verify sounds.json entries against CONTRACT and .ogg files
  if (soundsJson) {
    for (const [soundKey, def] of Object.entries(soundsJson)) {
      const soundId = `abyssal:${soundKey}`;
      if (contract.exists && contract.sounds.size > 0 && !contract.sounds.has(soundId) && !PENDING_V21_SOUNDS.has(soundId)) {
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

  // 2. Verify every item/block/sound/vessel in CONTRACT has assets & lang
  const assetsExist = fs.existsSync(path.join(kubejsDir, 'assets', 'abyssal'));
  const langExists = enLang !== null || viLang !== null;
  if (contract.exists && (assetsExist || langExists)) {
    for (const fullId of contract.items) {
      const id = fullId.replace(/^abyssal:/, '');
      if (assetsExist && !hasItemVisualAsset(kubejsDir, id)) {
        errors.push({
          category: 'texture',
          file: 'pack/kubejs/assets/abyssal/textures/item',
          message: `Missing item texture/model for CONTRACT item '${fullId}': pack/kubejs/assets/abyssal/textures/item/${id}.png`,
        });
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
      if (assetsExist && !hasBlockVisualAsset(kubejsDir, id)) {
        errors.push({
          category: 'texture',
          file: 'pack/kubejs/assets/abyssal/textures/block',
          message: `Missing block texture/model for CONTRACT block '${fullId}': pack/kubejs/assets/abyssal/textures/block/${id}.png`,
        });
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
    if (assetsExist && contract.isV2) {
      for (const vesselId of contract.vessels) {
        const skinPath = path.join(kubejsDir, 'assets', 'abyssal', 'textures', 'entity', 'vessels', `${vesselId}.png`);
        if (!fs.existsSync(skinPath)) {
          errors.push({ category: 'texture', file: 'pack/kubejs/assets/abyssal/textures/entity/vessels', message: `Missing Vessel skin for '${vesselId}': ${rel(root, skinPath)}` });
        }
      }
    }
  }

  // 2b. Verify custom model textures & blockstate models
  checkModelAndBlockstateRefs(root, kubejsDir, errors);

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

    // Detect sound calls in scripts/commands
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

    // Detect StartupEvents.registry('sound_event', ...) registrations (only sound IDs, not item/block IDs in same file)
    for (const m of text.matchAll(/event\.create\s*\(\s*['"]abyssal:([a-z0-9_]+)['"]/g)) {
      if (text.includes('sound_event')) {
        const id = `abyssal:${m[1]}`;
        if (!contract.items.has(id) && !contract.blocks.has(id)) {
          if (!referencedSounds.has(id)) referencedSounds.set(id, new Set());
          referencedSounds.get(id).add(r);
        }
      }
    }

    // Scan quoted abyssal:<id> references
    for (const m of text.matchAll(/['"]abyssal:([a-z0-9_./-]+)['"](\s*\+)?/g)) {
      const sub = m[1];
      const fullId = `abyssal:${sub}`;
      const isConcatPrefix = Boolean(m[2]);

      if (isConcatPrefix) {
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
      const prefixSlice = text.slice(Math.max(0, m.index - 10), m.index);
      if (/\.id\s*\(\s*$/.test(prefixSlice)) {
        continue;
      }

      // Skip structure/network/packet/data paths, fonts, and book IDs
      if (
        sub.includes('/') ||
        sub.endsWith('.png') ||
        sub.endsWith('.json') ||
        sub.endsWith('.ogg') ||
        sub.endsWith('.nbt') ||
        contract.fonts.has(fullId) ||
        patchouliBookIds.has(fullId) ||
        structureIds.has(fullId)
      ) {
        continue;
      }

      // Skip Patchouli internal book/category IDs when in patchouli_books
      if (r.includes('patchouli_books/') && (sub.endsWith('_book') || sub.endsWith('_codex') || patchouliCategoryIds.has(fullId))) {
        continue;
      }

      // Skip KubeJS custom packet / network channel names if clearly inside sendData / dataReceived
      const widePrefix = text.slice(Math.max(0, m.index - 32), m.index);
      if (/(?:sendData|dataReceived)\s*\(\s*$/.test(widePrefix)) {
        continue;
      }

      if (contract.sounds.has(fullId) || PENDING_V21_SOUNDS.has(fullId)) {
        if (!referencedSounds.has(fullId)) referencedSounds.set(fullId, new Set());
        referencedSounds.get(fullId).add(r);
        continue;
      }

      // Skip or verify advancement IDs
      if (!contract.allIds.has(fullId) && (advancements.ids.has(fullId) || isCanonicalAdvancementSubId(sub, contract))) {
        if (advancements.exists && !advancements.ids.has(fullId)) {
          errors.push({ category: 'advancement', file: r, message: `Referenced advancement '${fullId}' missing JSON under pack/kubejs/data/abyssal/advancements/` });
        }
        continue;
      }

      if (contract.exists && !contract.allIds.has(fullId)) {
        if (soundsJson && (sub in soundsJson)) {
          if (!referencedSounds.has(fullId)) referencedSounds.set(fullId, new Set());
          referencedSounds.get(fullId).add(r);
        } else {
          errors.push({ category: 'contract', file: r, message: `Referenced '${fullId}' does not exist in CONTRACT.md (v${contract.version})` });
        }
        continue;
      }

      // Verify texture/model & lang for any referenced CONTRACT item/block
      if (contract.items.has(fullId)) {
        if (!hasItemVisualAsset(kubejsDir, sub)) {
          errors.push({ category: 'texture', file: r, message: `Referenced item '${fullId}' missing texture/model under pack/kubejs/assets/abyssal/` });
        }
        const key = `item.abyssal.${sub}`;
        if (!enLang || !(key in enLang)) {
          errors.push({ category: 'lang', file: r, message: `Referenced item '${fullId}' missing en_us lang key '${key}'` });
        }
        if (!viLang || !(key in viLang)) {
          errors.push({ category: 'lang', file: r, message: `Referenced item '${fullId}' missing vi_vn lang key '${key}'` });
        }
      } else if (contract.blocks.has(fullId)) {
        if (!hasBlockVisualAsset(kubejsDir, sub)) {
          errors.push({ category: 'texture', file: r, message: `Referenced block '${fullId}' missing texture/model under pack/kubejs/assets/abyssal/` });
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
      if (/stages\.add|addGameStage|grantStageAndAdv|gamestage\s+add/i.test(text)) {
        for (const m of text.matchAll(/['"](abyssal_[a-z0-9_]+)['"]/g)) {
          grantedStages.add(m[1]);
        }
      }
      if (/abyssal_act_\$\{|['"]abyssal_act_['"]\s*\+/.test(text)) {
        for (let a = 1; a <= 4; a++) grantedStages.add(`abyssal_act_${a}`);
      }
      if (/abyssal_spirit_\$\{|['"]abyssal_spirit_['"]\s*\+/.test(text)) {
        for (const sp of contract.spirits) grantedStages.add(`abyssal_spirit_${sp}`);
      }
      if (/['"]abyssal_boss_['"]\s*\+[^;\n]*\+\s*['"]_slain['"]|abyssal_boss_\$\{[^}]+\}_slain/.test(text)) {
        for (const b of contract.bosses) grantedStages.add(`abyssal_boss_${b}_slain`);
      }
      if (/abyssal_ending_\$\{|['"]abyssal_ending_['"]\s*\+/.test(text)) {
        for (const e of contract.endings) grantedStages.add(`abyssal_ending_${e}`);
      }
    }

    // Collect stages required by FTB Quests (gamestage task objects)
    if (r.startsWith('pack/config/ftbquests/') && r.endsWith('.snbt')) {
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
    if (contract.exists && !contract.sounds.has(soundId) && !PENDING_V21_SOUNDS.has(soundId)) {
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

  // 4. FTB Quests ID/DAG/Advancement integrity
  checkFtbQuestsIntegrity(root, snbtFiles, advancements, errors);

  // 5. Patchouli category/advancement/texture/spoiler-gate integrity
  checkPatchouliIntegrity(root, kubejsDir, patchouliAssetsDir, patchouliCategoryIds, advancements, contract, errors);

  // 6. Obsolete v1.1 lore & removed key/item leak guard
  checkV1LeaksAndRemovedKeys(root, kubejsDir, snbtFiles, patchouliDataDir, patchouliAssetsDir, contract, errors);
}

function checkStructureTemplates(root, errors) {
  const structDir = path.join(root, 'pack', 'kubejs', 'data', 'abyssal', 'structures');
  const manifestsDir = path.join(root, 'tools', 'structures', 'manifests');
  const nbtFiles = walkFiles(structDir, (_f, n) => n.endsWith('.nbt'));
  const hasManifestsDir = fs.existsSync(manifestsDir);

  for (const file of nbtFiles) {
    const r = rel(root, file);
    const buf = fs.readFileSync(file);
    if (buf.length < 16 || buf[0] !== 0x1f || buf[1] !== 0x8b) {
      errors.push({ category: 'structure-nbt', file: r, message: 'Structure .nbt is empty or not valid gzipped NBT (missing 1F 8B header)' });
    }
    if (hasManifestsDir) {
      const base = path.basename(file, '.nbt');
      const mPath = path.join(manifestsDir, `${base}.json`);
      if (!fs.existsSync(mPath)) {
        errors.push({ category: 'structure-manifest', file: r, message: `Missing manifest JSON tools/structures/manifests/${base}.json` });
      } else {
        const { bom, text } = readUtf8NoBom(mPath);
        if (bom) {
          errors.push({ category: 'encoding', file: rel(root, mPath), message: `Manifest has ${bom}; must be UTF-8 without BOM` });
        }
        try {
          const obj = JSON.parse(bom === 'UTF-8 BOM' ? text.slice(1) : text);
          if (!Array.isArray(obj.size) || obj.size.length !== 3 || !obj.anchors || typeof obj.anchors !== 'object') {
            errors.push({ category: 'structure-manifest', file: rel(root, mPath), message: 'Manifest missing valid 3-int size[] or anchors{}' });
          }
        } catch (err) {
          errors.push({ category: 'structure-manifest', file: rel(root, mPath), message: `Invalid manifest JSON: ${err.message}` });
        }
      }
    }
  }
  return nbtFiles.length;
}

function main() {
  const { root, warnOnly } = parseArgs(process.argv);
  const errors = [];
  const warnings = [];

  const jsonCount = checkJsonFiles(root, errors);
  const jsCount = checkJsBom(root, errors);
  const snbtFiles = checkSnbtFiles(root, errors);
  const nbtCount = checkStructureTemplates(root, errors);
  const contract = parseContract(path.join(root, 'design', 'CONTRACT.md'));

  if (!contract.exists) {
    warnings.push({ category: 'contract', file: 'design/CONTRACT.md', message: 'CONTRACT.md not found yet; skipping contract registry checks' });
  }

  checkCrossReferences(root, snbtFiles, contract, errors, warnings);

  console.log(`=== Abyssal Covenant Lint ===`);
  console.log(`Root: ${root}`);
  console.log(`JSON/mcmeta checked: ${jsonCount} | JS checked: ${jsCount} | SNBT checked: ${snbtFiles.length} | NBT checked: ${nbtCount}`);
  console.log(
    `CONTRACT v${contract.version} loaded: ${contract.exists} ` +
    `(items=${contract.items.size}, removedItems=${contract.removedItems.size}, blocks=${contract.blocks.size}, ` +
    `sounds=${contract.sounds.size}, bosses=${contract.bosses.size}, spirits=${contract.spirits.size}, ` +
    `endings=${contract.endings.size}, vessels=${contract.vessels.size}, all=${contract.allIds.size})`
  );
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
