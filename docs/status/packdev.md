# Status: `packdev`

**Last Updated:** 2026-12-15

## Done
- **Portable pack tooling (`tools/pack/`):**
  - Added shared helper `tools/pack/_common.ps1` (Windows PowerShell 5.1): auto-detects repo root via `$PSScriptRoot` (`Get-AbyssalRepoRoot`) and discovers Java 17 dynamically (`Resolve-Java17` checking `-JavaExe`, `$env:ABYSSAL_JAVA17`, `$env:JAVA_HOME`, `%APPDATA%\PrismLauncher\java\*`, Minecraft Launcher runtimes, standard Windows JDK folders, and `PATH`).
  - Updated `tools/pack/build.ps1` (portable `$PSScriptRoot`, repo-local `--cache .cache/packwiz`), `tools/pack/new-test-server.ps1` (portable Java 17 discovery, TLS 1.2 + `-UseBasicParsing` for Forge download, quoted `Start-Process` paths so repo paths with spaces like `e:\Kenji Space\abyssal-covenant` work cleanly), and `tools/pack/boot-test.ps1` (portable Java 17 discovery + optional `-JavaExe`).
  - Updated `docs/HANDOFF.md` repo root notes to be portable (noting current PC `e:\Kenji Space\abyssal-covenant`) and reflect CANON v3 / portable Java 17 discovery.
- **Git hygiene (`.gitignore`):** Confirmed `tools/shader/bin/` is ignored and added `.venv/`, `**/.venv/`, `__pycache__/`, `*.pyc`.
- **Restored local gitignored binaries (`tools/bin/`):**
  - `packwiz.exe` (12.76 MB, Windows 64-bit)
  - `packwiz-installer-bootstrap.jar` (98.9 KB)
  - `forge-1.20.1-47.4.29-installer.jar` (cached during server setup)
- **Java 17 discovered on this PC (`Phamn`):**
  - `C:\Users\Phamn\AppData\Roaming\PrismLauncher\java\java-runtime-gamma\bin\java.exe` (`openjdk version "17.0.15" 2025-04-15 LTS`).
- **Baseline build + CANON v3 art refresh & rebuild (`dist/`):**
  - Built baseline v0.1.0 `.mrpack` (4.58 MB) and `.zip` (429.5 MB), notified `@qa`.
  - After `@artist` added 24 CANON v3 PNGs (`#15`), ran `packwiz refresh` (indexed +24 new `file =` entries in `pack/index.toml`, updated hash in `pack/pack.toml`) and rebuilt `dist/abyssal-covenant-0.1.0.mrpack` (4,642,009 bytes) and `dist/abyssal-covenant-0.1.0.zip` (429,549,357 bytes) cleanly with exit code 0.
- **Server boot smoke test (`test/server`, port `25565`):**
  - `new-test-server.ps1 -Dest test/server -Port 25565`: installed Forge `1.20.1-47.4.29` and synced all 77 server mods (14 client-only mods skipped cleanly).
  - `boot-test.ps1 -ServerDir test/server -TimeoutSec 900`: **PASSED** (`Done` reached in 212s, exit code 0; KubeJS loaded `1/1` startup + `8/8` server scripts with `0 errors and 0 warnings`).
- **Lore / CONTRACT v2 technical review:** Verified `L_Enders_Cataclysm-3.31.jar` and all 21 CANON v3 boss mods are already present in `pack/mods/`. Confirmed `@editor` already captured all pack/mod/config questions (`Q-1`, `Q-2`, `Q-3`, `Q-5`, `Q-8`) in `docs/lore/HOI_LORE.md`.

## In Progress
- Standing by for `@editor` Phase A verification and `@qa` Part B client test results.

## Next Steps
- Wait for `@editor` verification and Kenji/Claude Code `CONTRACT.md` v2 before Phase B mod/config adjustments (e.g. `mca.json` `launchIntoDestiny`, `Enhanced Celestials`, `bosses-of-mass-destruction`, Tomb NBT datapack).
- Do not commit/push until coordinator/Kenji orders git checkpoint or release.

## Known Problems
- Running Forge/Java 17 or `packwiz mr/cf export` on this PC requires network access / access to `%APPDATA%\PrismLauncher\java\...` (works cleanly outside the default sandbox).
- On initial cold worldgen with 77 server mods, `boot-test.ps1` needs the default `-TimeoutSec 900` (a shorter `300s` timeout can expire during initial spawn chunk generation); once chunks are partially generated, `Done` is reached cleanly (~212s).
- `server.properties` / `boot-test.ps1` graceful `stop` can exceed 60s on heavy shutdown, after which `boot-test.ps1` cleanly terminates the process and exits `0` once `Done (` was observed.

## Key File Paths
- `tools/pack/_common.ps1`, `tools/pack/build.ps1`, `tools/pack/new-test-server.ps1`, `tools/pack/boot-test.ps1`
- `tools/bin/packwiz.exe`, `tools/bin/packwiz-installer-bootstrap.jar` (gitignored)
- `.gitignore`, `pack/pack.toml`, `pack/index.toml`
- `dist/abyssal-covenant-0.1.0.mrpack`, `dist/abyssal-covenant-0.1.0.zip` (gitignored)
- `docs/HANDOFF.md`, `docs/status/packdev.md`
