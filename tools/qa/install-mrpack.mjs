#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const ROOT = 'C:\\Users\\duyhi\\.gemini\\antigravity\\scratch\\abyssal-covenant';
const DEFAULT_DIST = path.join(ROOT, 'dist');
const DEFAULT_INSTANCE = path.join(
  process.env.APPDATA || '',
  'PrismLauncher',
  'instances',
  'AbyssalCovenantQA'
);
const DEFAULT_JAVA17 = path.join(
  process.env.APPDATA || '',
  'PrismLauncher',
  'java',
  'java-runtime-gamma',
  'bin',
  'javaw.exe'
);
const CACHE_DIR = path.join(ROOT, 'tools', 'qa', '.cache');

function parseArgs(argv) {
  const args = {
    mrpack: null,
    instanceDir: DEFAULT_INSTANCE,
    worldSrc: null,
    javaPath: DEFAULT_JAVA17,
    cleanDirs: true,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--mrpack' && argv[i + 1]) args.mrpack = argv[++i];
    else if (a === '--instance-dir' && argv[i + 1]) args.instanceDir = argv[++i];
    else if (a === '--world-src' && argv[i + 1]) args.worldSrc = argv[++i];
    else if (a === '--java' && argv[i + 1]) args.javaPath = argv[++i];
    else if (a === '--no-clean') args.cleanDirs = false;
    else if (!a.startsWith('-') && !args.mrpack) args.mrpack = a;
  }
  return args;
}

async function findLatestMrpack(distDir) {
  const entries = await fs.readdir(distDir, { withFileTypes: true });
  const mrpacks = [];
  for (const e of entries) {
    if (e.isFile() && e.name.toLowerCase().endsWith('.mrpack')) {
      const full = path.join(distDir, e.name);
      const st = await fs.stat(full);
      mrpacks.push({ full, mtime: st.mtimeMs });
    }
  }
  mrpacks.sort((a, b) => b.mtime - a.mtime);
  if (mrpacks.length === 0) {
    throw new Error(`No .mrpack file found in ${distDir}`);
  }
  return mrpacks[0].full;
}

async function extractMrpack(mrpackPath, tempDir) {
  await fs.rm(tempDir, { recursive: true, force: true });
  await fs.mkdir(tempDir, { recursive: true });
  const psScript = [
    'Add-Type -AssemblyName System.IO.Compression.FileSystem',
    `[System.IO.Compression.ZipFile]::ExtractToDirectory('${mrpackPath.replace(/'/g, "''")}', '${tempDir.replace(/'/g, "''")}')`,
  ].join('; ');
  await execFileAsync('powershell.exe', ['-NoProfile', '-Command', psScript], {
    maxBuffer: 10 * 1024 * 1024,
  });
}

async function hashFile(filePath, algo) {
  const data = await fs.readFile(filePath);
  return crypto.createHash(algo).update(data).digest('hex');
}

async function verifyHashes(filePath, hashes, expectedSize) {
  try {
    const st = await fs.stat(filePath);
    if (typeof expectedSize === 'number' && st.size !== expectedSize) return false;
    if (hashes?.sha512) {
      const actual = await hashFile(filePath, 'sha512');
      if (actual.toLowerCase() !== hashes.sha512.toLowerCase()) return false;
    }
    if (hashes?.sha1) {
      const actual = await hashFile(filePath, 'sha1');
      if (actual.toLowerCase() !== hashes.sha1.toLowerCase()) return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function downloadWithRetry(urls, destPath, hashes, fileSize) {
  if (await verifyHashes(destPath, hashes, fileSize)) {
    return 'cached-dest';
  }
  const cacheKey = hashes?.sha512 || hashes?.sha1;
  if (cacheKey) {
    const cacheFile = path.join(CACHE_DIR, cacheKey);
    if (await verifyHashes(cacheFile, hashes, fileSize)) {
      await fs.mkdir(path.dirname(destPath), { recursive: true });
      await fs.copyFile(cacheFile, destPath);
      return 'cached-store';
    }
  }

  let lastErr = null;
  for (const url of urls) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'AbyssalCovenantQA/1.0 (local-qa)' },
          redirect: 'follow',
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} ${res.statusText}`);
        }
        const buf = Buffer.from(await res.arrayBuffer());
        if (typeof fileSize === 'number' && buf.length !== fileSize) {
          throw new Error(`Size mismatch: got ${buf.length}, expected ${fileSize}`);
        }
        if (hashes?.sha512) {
          const h = crypto.createHash('sha512').update(buf).digest('hex');
          if (h.toLowerCase() !== hashes.sha512.toLowerCase()) {
            throw new Error(`SHA512 mismatch: got ${h}, expected ${hashes.sha512}`);
          }
        }
        if (hashes?.sha1) {
          const h = crypto.createHash('sha1').update(buf).digest('hex');
          if (h.toLowerCase() !== hashes.sha1.toLowerCase()) {
            throw new Error(`SHA1 mismatch: got ${h}, expected ${hashes.sha1}`);
          }
        }
        await fs.mkdir(path.dirname(destPath), { recursive: true });
        await fs.writeFile(destPath, buf);
        if (cacheKey) {
          await fs.mkdir(CACHE_DIR, { recursive: true });
          await fs.writeFile(path.join(CACHE_DIR, cacheKey), buf);
        }
        return 'downloaded';
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 500 * attempt));
      }
    }
  }
  throw new Error(`Failed to download ${destPath} from [${urls.join(', ')}]: ${lastErr?.message}`);
}

async function copyDirRecursive(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  let count = 0;
  for (const e of entries) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) {
      count += await copyDirRecursive(s, d);
    } else if (e.isFile()) {
      await fs.copyFile(s, d);
      count++;
    }
  }
  return count;
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (true) {
      const i = idx++;
      if (i >= items.length) break;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function resolveJavaPath(preferred) {
  try {
    await fs.access(preferred);
    return preferred;
  } catch {
    throw new Error(`Java 17 executable not found at ${preferred}. Pass --java <path>.`);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const mrpackPath = path.resolve(args.mrpack || (await findLatestMrpack(DEFAULT_DIST)));
  const instanceDir = path.resolve(args.instanceDir);
  const mcDir = path.join(instanceDir, '.minecraft');
  const javaPath = (await resolveJavaPath(args.javaPath)).replace(/\\/g, '/');

  console.log(`Installing mrpack: ${mrpackPath}`);
  console.log(`Target Prism instance: ${instanceDir}`);

  const tempDir = path.join(ROOT, 'tools', 'qa', '.tmp-mrpack');
  await extractMrpack(mrpackPath, tempDir);

  const indexRaw = await fs.readFile(path.join(tempDir, 'modrinth.index.json'), 'utf8');
  const index = JSON.parse(indexRaw);
  const mcVersion = index.dependencies?.minecraft;
  const forgeVersion = index.dependencies?.forge;
  if (!mcVersion || !forgeVersion) {
    throw new Error(
      `modrinth.index.json missing minecraft/forge dependency: ${JSON.stringify(index.dependencies)}`
    );
  }
  console.log(`Pack: ${index.name} ${index.versionId} (MC ${mcVersion}, Forge ${forgeVersion})`);

  await fs.mkdir(mcDir, { recursive: true });

  if (args.cleanDirs) {
    // Clean managed directories so removed mods/scripts/quests don't linger across QA runs.
    for (const rel of ['mods', 'kubejs', 'config/ftbquests', 'shaderpacks/AbyssalVeil', 'resourcepacks/AbyssalCovenantRP']) {
      await fs.rm(path.join(mcDir, rel), { recursive: true, force: true });
    }
  }

  const clientFiles = (index.files || []).filter(
    (f) => f.env?.client !== 'unsupported'
  );
  console.log(`Downloading/verifying ${clientFiles.length} client files...`);

  const stats = { downloaded: 0, cached: 0 };
  await mapLimit(clientFiles, 6, async (file) => {
    const rel = file.path.replace(/\//g, path.sep);
    const dest = path.resolve(mcDir, rel);
    if (!dest.startsWith(mcDir + path.sep)) {
      throw new Error(`Unsafe path in index: ${file.path}`);
    }
    if (!file.downloads || file.downloads.length === 0) {
      throw new Error(`No download URLs for ${file.path}`);
    }
    const status = await downloadWithRetry(file.downloads, dest, file.hashes, file.fileSize);
    if (status === 'downloaded') stats.downloaded++;
    else stats.cached++;
  });
  console.log(`Files ready: ${stats.downloaded} downloaded, ${stats.cached} from cache`);

  let overrideCount = 0;
  for (const ov of ['overrides', 'client-overrides']) {
    const ovPath = path.join(tempDir, ov);
    try {
      const st = await fs.stat(ovPath);
      if (st.isDirectory()) {
        overrideCount += await copyDirRecursive(ovPath, mcDir);
      }
    } catch {
      // Optional folder
    }
  }
  console.log(`Copied ${overrideCount} override files into .minecraft`);

  const instanceName = path.basename(instanceDir);
  const instanceCfg = [
    '[General]',
    'AutomaticJava=true',
    'ConfigVersion=1.3',
    'InstanceType=OneSix',
    `JavaArchitecture=64`,
    `JavaPath=${javaPath}`,
    'JavaRealArchitecture=amd64',
    'JavaVersion=17.0.15',
    'LogPrePostOutput=true',
    'MaxMemAlloc=6144',
    'MinMemAlloc=2048',
    'MinecraftWinHeight=720',
    'MinecraftWinWidth=1280',
    'OverrideJavaArgs=true',
    'JvmArgs=-XX:+UseG1GC -XX:+ParallelRefProcEnabled -XX:MaxGCPauseMillis=200 -XX:+UnlockExperimentalVMOptions -XX:+DisableExplicitGC -XX:G1NewSizePercent=30 -XX:G1MaxNewSizePercent=40 -XX:G1HeapRegionSize=8M -XX:G1ReservePercent=20 -XX:G1HeapWastePercent=5 -XX:G1MixedGCCountTarget=4 -XX:InitiatingHeapOccupancyPercent=15 -XX:G1MixedGCLiveThresholdPercent=90 -XX:G1RSetUpdatingPauseTimePercent=5 -XX:SurvivorRatio=32 -XX:+PerfDisableSharedMem -XX:MaxTenuringThreshold=1',
    'OverrideJavaLocation=true',
    'OverrideMemory=true',
    'OverrideWindow=true',
    'ShowConsole=false',
    'ShowConsoleOnError=true',
    'UseAccountForInstance=false',
    `name=${instanceName}`,
    '',
  ].join('\n');
  await fs.writeFile(path.join(instanceDir, 'instance.cfg'), instanceCfg, 'utf8');

  const mmcPack = {
    components: [
      {
        cachedName: 'LWJGL 3',
        cachedVersion: '3.3.1',
        cachedVolatile: true,
        dependencyOnly: true,
        uid: 'org.lwjgl3',
        version: '3.3.1',
      },
      {
        cachedName: 'Minecraft',
        cachedRequires: [{ suggests: '3.3.1', uid: 'org.lwjgl3' }],
        cachedVersion: mcVersion,
        important: true,
        uid: 'net.minecraft',
        version: mcVersion,
      },
      {
        cachedName: 'Forge',
        cachedRequires: [{ equals: mcVersion, uid: 'net.minecraft' }],
        cachedVersion: forgeVersion,
        uid: 'net.minecraftforge',
        version: forgeVersion,
      },
    ],
    formatVersion: 1,
  };
  await fs.writeFile(
    path.join(instanceDir, 'mmc-pack.json'),
    JSON.stringify(mmcPack, null, 4) + '\n',
    'utf8'
  );

  if (args.worldSrc) {
    const worldDest = path.join(mcDir, 'saves', 'QAWorld');
    await fs.rm(worldDest, { recursive: true, force: true });
    const copied = await copyDirRecursive(path.resolve(args.worldSrc), worldDest);
    console.log(`Copied world (${copied} files) to ${worldDest}`);
  }

  await fs.rm(tempDir, { recursive: true, force: true });
  console.log('Done installing AbyssalCovenantQA.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
