# QA Status (`qa`)

Last updated: 2026-12-15

## Environment Check (`Phamn` PC)
- **Repo root:** `e:\Kenji Space\abyssal-covenant`
- **Node.js:** `v24.22.3`
- **CPU / GPU / OS:** i5-13400F (16 threads) · NVIDIA GeForce RTX 2060 SUPER (OpenGL 4.6.0 NVIDIA 621.47) · Windows 11
- **Java 17:** `C:\Users\Phamn\AppData\Roaming\PrismLauncher\java\java-runtime-gamma\bin\java.exe` (`javaw.exe`), OpenJDK `17.0.15` LTS (Microsoft-11369865).
- **PrismLauncher:** `D:\Game\Minecaft\PrismLauncher\prismlauncher.exe` (non-portable; data/instances root at `C:\Users\Phamn\AppData\Roaming\PrismLauncher`, offline profile configured).

## Done (Phase A)

### 1. Portability & Reliability Fixes (`tools/qa/`)
- **`tools/qa/install-mrpack.mjs`:**
  - Replaced hardcoded `C:\Users\duyhi\...` `ROOT` with dynamic `fileURLToPath(import.meta.url)` + `path.resolve(__dirname, '..', '..')`.
  - Added dynamic PrismLauncher data dir (`PRISM_DATA_DIR` / `%APPDATA%\PrismLauncher`) and dynamic Java 17 discovery (`--java`, `ABYSSAL_JAVA17`, `JAVA17_HOME`, PrismLauncher `java/*`, `JAVA_HOME`, standard Windows JDK folders, `PATH`) with live `-version` major-17 check.
  - Added `--dry-run`, `--prism-data-dir`, `--help`, `try/finally` cleanup for `.tmp-mrpack`, and `session.lock` exclusion when copying `--world-src`.
- **`tools/qa/run-client-test.ps1`** (PowerShell 5.1 compatible):
  - Replaced hardcoded `C:\Users\duyhi\...` `$ScreensDir` default with dynamic `$RepoRoot` via `$PSScriptRoot` (`<repo>\test\screens`).
  - Added dynamic `Find-PrismLauncher` (`-PrismExe`, `PRISM_LAUNCHER_EXE`, `PRISM_LAUNCHER_DIR`, `PATH`, standard Windows paths, and Windows Uninstall registry keys), `Resolve-PrismDataDir` (with `portable.txt` check), `Find-Java17`, `-DryRun`, and optional `-ServerAddress`.
  - Hardened screenshot capture (`WinCaptureV2` with `PrintWindow` fallback + `try/catch`), wrapped the launch loop in `try/finally` so `AbyssalCovenantQA` `javaw.exe` is always terminated cleanly, refined in-world detection, and added dedicated log checks for `AbyssalVeil`/Oculus, `AbyssalCovenantRP`, FTB Quests, and Patchouli.
- **Verification:** `node --check`, PowerShell AST parser (`0` errors), `0` leftover `duyhi` references in `tools/qa/`, and both `--dry-run` / `-DryRun` succeeded against this PC.

### 2. Part A — QA Server Boot Check (`test/qa-server`, port `25568`)
- `tools/pack/new-test-server.ps1 -Dest test\qa-server -Port 25568`: **PASSED** (Forge `1.20.1-47.4.29`, 77 server mods synced, 14 client-only skipped).
- `tools/pack/boot-test.ps1 -ServerDir test\qa-server -TimeoutSec 600`: **PASSED** (`0` fatal errors, `0` crash reports):
  - Cold boot reached `Done (89.677s)!` (196s wall-clock incl. initial worldgen; subsequent warm boots 102–135s).
  - **KubeJS Startup:** `1/1` script loaded, `0` errors, `0` warnings.
  - **KubeJS Server:** `8/8` scripts loaded, `0` errors, `0` warnings (prior `00_config.js#7` bug confirmed fixed), `Added 25 recipes, 0 failed`.
  - **FTB Quests:** `Loaded 4 chapter groups, 9 chapters, 105 quests, 0 reward tables`, `0` errors.
  - **Patchouli:** `Sending reload packet to clients`, `0` errors.

### 3. Part B — Client Install & Boot Verification (`AbyssalCovenantQA`)
- `node tools/qa/install-mrpack.mjs --mrpack dist/abyssal-covenant-0.1.0.mrpack --world-src test/qa-server/world`: **PASSED**
  - Installed rebuilt v0.1.0 `.mrpack` (4.64 MB, including +24 CANON v3 PNGs): `84` client jars verified/cached, `297` overrides copied, `QAWorld` staged (`33` files), `instance.cfg` (Java `17.0.15`, 6 GB max RAM, Aikar GC flags) + `mmc-pack.json` written.
- **Client Boot (`PrismLauncher` -> `AbyssalCovenantQA`, `100.864s` startup, `0` crash reports):**
  - **Oculus + `AbyssalVeil`:** Oculus `1.8.0` detected OpenGL 4.5 DSA on RTX 2060 SUPER, loaded `Profile: LOW`, `Using shaderpack: AbyssalVeil`, ran `Creating pipeline for dimension minecraft:overworld` and `Starting custom uniform resolving` with **0 GLSL compile/link errors**. (`colorwheel_patcher` logged informational `Could not find patch for AbyssalVeil`.)
  - **`AbyssalCovenantRP`:** Active in `ReloadableResourceManager` (`vanilla, mod_resources, file/AbyssalCovenantRP, generated/fragmentum_layer, KubeJS Resource Pack [assets]`); **0 missing `abyssal:` textures or `abyssal:` sound events**.
  - **KubeJS:** Startup `1/1` (`0` errors/`0` warnings), Client `1/1` (`0` errors/`0` warnings), Server `8/8` (`0` errors/`0` warnings, `Added 25 recipes, 0 failed`).
  - **FTB Quests:** KubeJS integration + KubeJS Stages provider + JEI recipe helper initialized (`0` errors); server-side quest book confirmed `9 chapters / 105 quests`.
  - **Patchouli:** `BookContentResourceListenerLoader preloaded 733 jsons` (`0` errors).

## Known Issues & Honest Verification Gaps
1. **Citadel `"Skip Datapack Warnings" = true` + `--quickPlaySingleplayer` `DirectoryLock` bug (recommend `@packdev` investigate):**
   - During `--world QAWorld` QuickPlay, Forge opens `createWorldConfirmationScreen` inside `WorldOpenFlows.doLoadLevel` before releasing `DirectoryLock` (`session.lock`). Citadel 2.6.3 (`citadel-common.toml`: `"Skip Datapack Warnings" = true`) intercepts `ScreenEvent.Opening` and synchronously re-enters `WorldOpenFlows.doLoadLevel`, throwing `java.io.IOException: The process cannot access the file because another process has locked a portion of the file` and returning to the title screen.
   - Recommend testing `"Skip Datapack Warnings" = false` in `pack/config/citadel-common.toml` (or verifying manual Singleplayer entry).
2. **In-World Visual Screenshots / Live FPS Check Not Yet Captured Automatically:**
   - First run hit `Win32Exception: The handle is invalid` in `CopyFromScreen` (now hardened with `WinCaptureV2` + `PrintWindow` fallback). Because `--world QAWorld` bounced on the Citadel `DirectoryLock` bug and this PrismLauncher build did not launch on `--server`, automated in-world screenshots and live in-world FPS numbers were not captured yet.
   - **Manual check needed by Kenji:** Launch `AbyssalCovenantQA` in PrismLauncher, open Singleplayer -> `QAWorld` to visually confirm in-world `AbyssalVeil` rendering, Vaelith font, FTB Quests UI, Patchouli codex, and FPS.

## Key File Paths
- `tools/qa/install-mrpack.mjs`
- `tools/qa/run-client-test.ps1`
- `test/qa-server/` (gitignored)
- `test/screens/` (gitignored)
- `%APPDATA%\PrismLauncher\instances\AbyssalCovenantQA\`
