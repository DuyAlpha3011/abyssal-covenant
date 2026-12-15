# QA Status (`qa`)

Last updated: 2026-12-15

## Environment Check (`Phamn` PC)
- **Repo root:** `e:\Kenji Space\abyssal-covenant`
- **Node.js:** `v24.22.3`
- **CPU / GPU / OS:** i5-13400F (16 threads) · NVIDIA GeForce RTX 2060 SUPER (OpenGL 4.6.0 NVIDIA 621.47) · Windows 11
- **Java 17:** `C:\Users\Phamn\AppData\Roaming\PrismLauncher\java\java-runtime-gamma\bin\java.exe` (`javaw.exe`), OpenJDK `17.0.15` LTS (Microsoft-11369865).
- **PrismLauncher:** `D:\Game\Minecaft\PrismLauncher\prismlauncher.exe` (non-portable; data/instances root at `C:\Users\Phamn\AppData\Roaming\PrismLauncher`, offline profile configured).

## Done (Phase B — `0.2.0` / CONTRACT v2.0.0 Verification)

### Part A — Fresh-World QA Server Boot (`test/qa-server`, port `25568`) — **PASSED**
- **Sync (`tools/pack/new-test-server.ps1 -Dest test\qa-server -Port 25568`):**
  - Stale v0.1.0 `test/qa-server/world` deleted before test.
  - `packwiz-installer-bootstrap` confirmed **92 mods** (78 server synced, 14 client-only skipped): deleted `BOMD-Forge-1.20.1-1.1.2.jar` and `CerbonsAPI-Forge-1.20.1-1.1.0.jar`; downloaded `easy_npc-forge-1.20.1-7.22.2.jar`, `easy_npc_bundle-forge-1.20.1-7.22.2.jar`, `easy_npc_config_ui-forge-1.20.1-7.22.2.jar`; kept `Enhanced-Celestials-forge-1.20.1-5.0.3.3.jar`.
- **Configs & Server Properties verified on `test/qa-server`:**
  - `server.properties`: `server-port=25568`, `pvp=false`, `max-players=8`.
  - `config/mca.json`: `"allowPlayerMarriage": false`, `"launchIntoDestiny": false`.
  - `config/citadel-common.toml`: `"Skip Datapack Warnings" = false`.
- **Boot (`tools/pack/boot-test.ps1 -ServerDir test\qa-server -TimeoutSec 600`):** **PASSED** (`0` fatal errors, `0` crash reports, `0` datapack parse errors):
  - Reached `Done (139.590s)!` (275s wall-clock including fresh worldgen; server stopped cleanly after `Done`).
  - **KubeJS Startup:** `Loaded 1/1 KubeJS startup scripts in 6.697 s with 0 errors and 0 warnings` (23 v2 items, 22 v2 blocks, 30 v2 sounds).
  - **KubeJS Server:** `Loaded 8/8 KubeJS server scripts in 2.024 s with 0 errors and 0 warnings`; `Added 12 recipes, removed 0 recipes, modified 0 recipes, with 0 failed recipes in 643.2 ms`.
  - **Enhanced Celestials (`5.0.3.3`):** Overworld lunar events loaded with `0` `RegistryDataLoader` errors (confirming `#58` `overworld.json` schema fix).
  - **Easy NPC (`7.22.2`):** Core + Config UI initialized cleanly (`741` supported entity types).
  - **FTB Quests:** `Loaded 4 chapter groups, 9 chapters, 117 quests, 0 reward tables` (`0` errors).
  - **Patchouli:** `Sending reload packet to clients` (`0` errors).
- **Installer Dry-Run:** `node tools/qa/install-mrpack.mjs --dry-run` auto-resolved `dist\abyssal-covenant-0.2.0.mrpack`.

## Done (Phase A — `0.1.0` Portability & Baseline Client/Shader Gate)
- **Portability (`tools/qa/`):** Removed all hardcoded `C:\Users\duyhi\...` paths from `tools/qa/install-mrpack.mjs` and `tools/qa/run-client-test.ps1` (PS 5.1 compatible); dynamic repo root, Java 17, and PrismLauncher discovery verified via `node --check`, PS AST parse (`0` errors), and dry-runs.
- **Part B Baseline Client Boot (`AbyssalCovenantQA`, `0.1.0`, RTX 2060 SUPER):**
  - Oculus `1.8.0` loaded `AbyssalVeil` (`Profile: LOW`, `Creating pipeline for dimension minecraft:overworld`) with **0 GLSL compile/link errors**.
  - `AbyssalCovenantRP` loaded with **0 missing `abyssal:` textures/sounds**; KubeJS (`1/1` startup, `1/1` client, `8/8` server) and Patchouli (`733` preloaded JSONs) loaded cleanly.
  - Confirmed `"Skip Datapack Warnings" = false` in `citadel-common.toml` fixed the Forge QuickPlay `DirectoryLock` `IOException` (now shipped in `pack/config/citadel-common.toml` for `0.2.0`).

## Honest Verification Gaps (Manual Checks for Kenji)
- **v0.2.0 Live Client Visual / Audio Spot-Check:** Automated headless GUI screenshot capture was stopped per Kenji's direction (`#34`–`#36`) because background agent sessions cannot click Forge's experimental-world confirmation dialog on a non-interactive desktop. To visually verify v0.2.0 (`0.2.0` `.mrpack` with updated `AbyssalVeil` 8-moon-phase grading, subtle gear-tooth moon, 7 unified-face Vessel skins, 22 new blocks, 117 FTB Quests, and 35 Patchouli entries), install `dist/abyssal-covenant-0.2.0.mrpack` via PrismLauncher (or `node tools/qa/install-mrpack.mjs`) and inspect in-world manually.

## Key File Paths
- `tools/qa/install-mrpack.mjs`
- `tools/qa/run-client-test.ps1`
- `test/qa-server/` (gitignored)
- `test/screens/` (gitignored)
- `%APPDATA%\PrismLauncher\instances\AbyssalCovenantQA\`
