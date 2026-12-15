# Status: `packdev`

**Last Updated:** 2026-12-15 (Phase B — CONTRACT v2.0.0)

## Done
- **Phase B Modpack Changes (`pack/mods/`, `pack/pack.toml`):**
  - **Added Easy NPC v7.22.2** (Forge 1.20.1, all `side = "both"`): `easy-npc.pw.toml` (`easy_npc_bundle-forge-1.20.1-7.22.2.jar`), `easy-npc-core.pw.toml` (`easy_npc-forge-1.20.1-7.22.2.jar`), `easy-npc-config-ui.pw.toml` (`easy_npc_config_ui-forge-1.20.1-7.22.2.jar`).
  - **Removed** `bosses-of-mass-destruction-forge.pw.toml` (`BOMD-Forge-1.20.1-1.1.2.jar`) and unused dependency `cerbons-api.pw.toml` (`CerbonsAPI-Forge-1.20.1-1.1.0.jar`) per CONTRACT v2 §10.1 & §19.
  - **Kept `Enhanced Celestials` 5.0.3.3** (coordinated with `@scripter` `#51` & `@shader` `#49`): `@scripter` zeroes random event rolls via `ServerEvents.highPriorityData` (`overworld.json` full 7-key schema) and drives `/enhancedcelestials setLunarEvent` ONLY for Heat ≥ 50% (never on New Moon `moonPhase == 4`), feeding `AbyssalVeil`'s `OVERHEAT_MOON_TINT` uniform.
  - Total pack size: **92** `.pw.toml` mod manifests (78 server-side + 14 client-only). Bumped `pack/pack.toml` version to **`0.2.0`**.
- **Phase B Config & Tooling Updates (`pack/config/`, `tools/pack/`):**
  - `pack/config/mca.json`: set `"allowPlayerMarriage": false` and `"launchIntoDestiny": false` per CONTRACT v2 §19.
  - `pack/config/citadel-common.toml`: added with `"Skip Datapack Warnings" = false` (fixes Citadel 2.6.3 QuickPlay `DirectoryLock` bug verified by `@qa` in `#35`).
  - `tools/pack/new-test-server.ps1`: added `pvp=false` and `max-players=8` to generated `server.properties` per CONTRACT v2 §16 & §19.
  - `tools/pack/boot-test.ps1`: added fast-fail on `Failed to load datapacks, can't proceed with server load` and optional `-PostBootCommands` hook.
- **Phase B Build (`pack/index.toml`, `dist/`):**
  - Ran `packwiz refresh` (indexed all Anti-Slop Overhaul updates from `#94`, `#96`, `#97`, `#99` — 21 sculpted 3D block models, polished items/skins, blueprint-built Crypt/Core/Village/Dock/False Vault, Singleton Easy NPC Manager + dedup purger, 118 FTB Quests, 35 multi-page Patchouli entries) and `tools/pack/build.ps1`:
    - `dist/abyssal-covenant-0.2.0.mrpack` (4,967,627 bytes)
    - `dist/abyssal-covenant-0.2.0.zip` (431,749,170 bytes)
- **Anti-Slop Server Boot Smoke Test (`test/server`, port `25565`, fresh world, post-`#99`):**
  - `boot-test.ps1 -ServerDir test/server -TimeoutSec 900 -PostBootCommands @("abyssal cleanup_npcs")`: **PASSED** (`Done (21.211s)!`, wall 52s, exit code `0`, server stopped):
    - KubeJS Startup: `1/1` (`0 errors and 0 warnings`, 32 sound events).
    - KubeJS Server: `9/9` (`0 errors and 0 warnings`, loaded `java.util.UUID` in `05_choices_shrines_dialogue.js`, `Added 12 recipes, 0 failed`).
    - Easy NPC: Core `7.22.2` + Config UI initialized cleanly (`76 pose data entries`, `0` errors).
    - FTB Quests: `Loaded 4 chapter groups, 9 chapters, 118 quests, 0 reward tables` (`0 errors`).
    - Patchouli: `Sending reload packet to clients` (`0 errors`).
    - Post-boot live command `abyssal cleanup_npcs`: executed cleanly with `0` exceptions — logged `[Abyssal] Đã dọn 0 NPC trùng + 0 NPC dồn đống trong ngục, và đồng bộ lại 1 bản duy nhất cho mỗi nhân vật.`
- **Lint & Hygiene:** `node tools/lint/lint.mjs` PASS (`205 JSON/mcmeta, 11 JS, 11 SNBT, 0 warnings, 0 errors`); all owned edited files verified UTF-8 without BOM.

## In Progress
- Standing by for `@editor` final Anti-Slop verification gate (do NOT commit/push yet).

## Next Steps
- Wait for `@qa` and `@editor` verification; do NOT commit or push until coordinator/Kenji approves.

## Known Problems
- `boot-test.ps1` graceful `stop` can exceed 60s during initial world chunk flush, after which `boot-test.ps1` cleanly terminates the process and exits `0` once `Done (` was observed.
- Running `packwiz mr/cf export` and Java 17 from `%APPDATA%\PrismLauncher\java\...` requires network/outside-workspace access.

## Key File Paths
- `pack/pack.toml` (`0.2.0`), `pack/index.toml`, `pack/mods/easy-npc*.pw.toml`
- `pack/config/mca.json`, `pack/config/citadel-common.toml`
- `tools/pack/{_common,build,new-test-server,boot-test}.ps1`
- `dist/abyssal-covenant-0.2.0.mrpack`, `dist/abyssal-covenant-0.2.0.zip` (gitignored)
- `docs/HANDOFF.md`, `docs/status/packdev.md`
