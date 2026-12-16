import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const SHADERS_DIR = path.join(ROOT, 'pack', 'shaderpacks', 'AbyssalVeil', 'shaders');
const TMP_DIR = path.join(ROOT, 'tools', 'shader', '.tmp_validate');

function resolveGlslang() {
    const candidates = [
        process.env.GLSLANG,
        path.join(ROOT, 'tools', 'shader', 'bin', 'bin', 'glslang.exe'),
        path.join(ROOT, 'tools', 'shader', 'bin', 'glslang.exe'),
        path.join(ROOT, 'tools', 'shader', 'bin', 'bin', 'glslangValidator.exe'),
        path.join(ROOT, 'tools', 'shader', 'bin', 'glslangValidator.exe'),
    ].filter(Boolean);
    for (const c of candidates) {
        if (fs.existsSync(c)) return c;
    }
    return null;
}

const GLSLANG = resolveGlslang();

if (!GLSLANG) {
    console.error('Missing glslang.exe / glslangValidator.exe under', path.join(ROOT, 'tools', 'shader', 'bin'));
    process.exit(1);
}

fs.mkdirSync(TMP_DIR, { recursive: true });

function walk(dir) {
    const out = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, ent.name);
        if (ent.isDirectory()) out.push(...walk(p));
        else out.push(p);
    }
    return out;
}

// 1. UTF-8 no-BOM check
const allFiles = [
    ...walk(SHADERS_DIR),
    path.join(ROOT, 'pack', 'config', 'oculus.properties')
];

let errors = 0;
for (const file of allFiles) {
    const buf = fs.readFileSync(file);
    if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
        console.error('BOM detected:', file);
        errors++;
    }
    if (buf.length >= 2 && ((buf[0] === 0xff && buf[1] === 0xfe) || (buf[0] === 0xfe && buf[1] === 0xff))) {
        console.error('UTF-16 BOM detected:', file);
        errors++;
    }
}

// 2. Parse shaders.properties profiles & assert all 5 tiers (POTATO..ULTRA) exist
const REQUIRED_PROFILES = ['POTATO', 'LOW', 'MEDIUM', 'HIGH', 'ULTRA'];
const propsText = fs.readFileSync(path.join(SHADERS_DIR, 'shaders.properties'), 'utf8');
const profiles = {};
for (const line of propsText.split(/\r?\n/)) {
    const m = line.match(/^\s*profile\.([A-Z0-9_]+)\s*=\s*(.+)$/);
    if (m) {
        profiles[m[1]] = m[2].trim().split(/\s+/);
    }
}
for (const req of REQUIRED_PROFILES) {
    if (!profiles[req]) {
        console.error('Missing required profile in shaders.properties:', req);
        errors++;
    }
}

// 2b. Verify Q-11 rule: zero worldDay references in any shader/lib file
for (const file of walk(SHADERS_DIR)) {
    if (file.endsWith('.glsl') || file.endsWith('.vsh') || file.endsWith('.fsh')) {
        const txt = fs.readFileSync(file, 'utf8');
        if (/\bworldDay\b/.test(txt)) {
            console.error('Forbidden worldDay reference (Q-11 violation):', file);
            errors++;
        }
    }
}

function applyProfileTokens(source, tokens) {
    let out = source;
    for (const tok of tokens) {
        if (tok.startsWith('!')) {
            const name = tok.slice(1);
            out = out.replace(new RegExp(`^\\s*#define\\s+${name}\\b.*$`, 'gm'), `//#define ${name}`);
        } else if (tok.includes('=')) {
            const [name, val] = tok.split('=');
            if (name === 'shadowMapResolution' || name === 'shadowDistance') {
                out = out.replace(
                    new RegExp(`^(\\s*const\\s+(?:int|float)\\s+${name}\\s*=\\s*)[^;]+(;)`, 'gm'),
                    `$1${val}$2`
                );
            } else {
                out = out.replace(
                    new RegExp(`^(\\s*#define\\s+${name}\\s+)[^/\\r\\n]+`, 'gm'),
                    `$1${val} `
                );
            }
        } else {
            out = out.replace(new RegExp(`^\\s*//#define\\s+${tok}\\b.*$`, 'gm'), `#define ${tok}`);
        }
    }
    return out;
}

function resolveIncludes(filePath, tokens, seen = new Set()) {
    const norm = path.resolve(filePath);
    if (seen.has(norm)) return '';
    seen.add(norm);
    let text = fs.readFileSync(norm, 'utf8');
    if (norm.endsWith('settings.glsl')) {
        text = applyProfileTokens(text, tokens);
    }
    return text.replace(/^\s*#include\s+"([^"]+)"\s*$/gm, (_, inc) => {
        const target = inc.startsWith('/')
            ? path.join(SHADERS_DIR, inc.slice(1))
            : path.join(path.dirname(norm), inc);
        if (!fs.existsSync(target)) {
            throw new Error(`Missing include ${inc} from ${filePath}`);
        }
        return `// --- begin ${inc} ---\n` + resolveIncludes(target, tokens, new Set(seen)) + `\n// --- end ${inc} ---`;
    });
}

// 3. Validate every .vsh/.fsh under every profile
const shaderFiles = walk(SHADERS_DIR).filter(f => f.endsWith('.vsh') || f.endsWith('.fsh'));
let checks = 0;

for (const [profileName, tokens] of Object.entries(profiles)) {
    for (const sf of shaderFiles) {
        const ext = sf.endsWith('.vsh') ? '.vert' : '.frag';
        const rel = path.relative(SHADERS_DIR, sf).replace(/[\\/]/g, '_');
        const tmpFile = path.join(TMP_DIR, `${profileName}_${rel}${ext}`);
        try {
            const expanded = resolveIncludes(sf, tokens);
            fs.writeFileSync(tmpFile, expanded, 'utf8');
            execFileSync(GLSLANG, [tmpFile], { stdio: 'pipe' });
            checks++;
        } catch (err) {
            console.error(`[FAIL] [${profileName}] ${path.relative(SHADERS_DIR, sf)}:`);
            if (err.stdout) console.error(err.stdout.toString());
            if (err.stderr) console.error(err.stderr.toString());
            if (!err.stdout && !err.stderr) console.error(err.message);
            errors++;
        }
    }
}

fs.rmSync(TMP_DIR, { recursive: true, force: true });

// 4. Verify en_us.lang and vi_vn.lang have matching keys
function readLangKeys(langFile) {
    const keys = new Set();
    for (const line of fs.readFileSync(langFile, 'utf8').split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith('#')) continue;
        const eq = t.indexOf('=');
        if (eq > 0) keys.add(t.slice(0, eq).trim());
    }
    return keys;
}

const enKeys = readLangKeys(path.join(SHADERS_DIR, 'lang', 'en_us.lang'));
const viKeys = readLangKeys(path.join(SHADERS_DIR, 'lang', 'vi_vn.lang'));
for (const k of enKeys) {
    if (!viKeys.has(k)) {
        console.error('Missing key in vi_vn.lang:', k);
        errors++;
    }
}
for (const k of viKeys) {
    if (!enKeys.has(k)) {
        console.error('Extra key in vi_vn.lang missing from en_us.lang:', k);
        errors++;
    }
}

console.log(`Validated ${shaderFiles.length} shader files x ${Object.keys(profiles).length} profiles (${checks} glslang checks), ${enKeys.size} lang keys, errors=${errors}`);
process.exit(errors > 0 ? 1 : 0);
