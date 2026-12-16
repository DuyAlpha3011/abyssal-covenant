# Status: `packdev`

**Last Updated:** 2026-12-16 (Phase B v0.2.0 — Final Release Build + MCA 7.7.5 Hair Fix `#219`)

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
  - `tools/pack/boot-test.ps1`: added fast-fail on `Failed to load datapacks, can't proceed with server load` and optional `-PostBootCommands` hook (supports arrays or `;`-delimited command chains).
- **Realism & Deep Dark Fantasy Graphics Stack (`#207`, client-only):**
  - Installed **Complementary Shaders - Unbound `r5.10.1`** (`pack/shaderpacks/complementary-unbound.pw.toml` -> `ComplementaryUnbound_r5.10.1.zip`, `side = "client"`), keeping `pack/shaderpacks/AbyssalVeil/` intact as an optional shaderpack.
  - Authored `pack/shaderpacks/ComplementaryUnbound_r5.10.1.zip.txt` (62 options, 100% validated against `shaders/lib/common.glsl` & `shaders/shaders.properties` inside the zip: `SHADER_STYLE=4`, `RP_MODE=1` Integrated PBR+, `CLOUD_STYLE_DEFINE=3` volumetric clouds + `CLOUD_SHADOWS=true`, `WATER_STYLE_DEFINE=3`, `SUN_MOON_STYLE_DEFINE=1` so `AbyssalCovenantRP`'s gear moon renders cleanly, `COLORED_LIGHTING=128` voxel floodfill colored light + `COLORED_DYNAMIC_LIGHTING=true` + `HELD_LIGHTING_MODE=2`, `MOON_PHASE_INF_LIGHT/ATMOSPHERE=true`, `RAIN_PUDDLES=2`, moody dark-fantasy fog & tonemapping, scalable via built-in `POTATO..ULTRA` profiles).
  - Updated `pack/config/oculus.properties` to `shaderPack=ComplementaryUnbound_r5.10.1.zip` (`enableShaders=true`).
  - Installed **Ashen 16x `1.17.2`** (`pack/resourcepacks/ashen.pw.toml` -> `Ashen_16x.zip`, `side = "client"`, 10.11 MB, 2.73M downloads, complete 1.20.1 dark medieval fantasy pack; `klautos-fantasia` has 0 MC 1.20.1 files on Modrinth).
  - Updated `pack/options.txt` `resourcePacks` to `["vanilla","mod_resources","file/Ashen_16x.zip","file/AbyssalCovenantRP"]` so `AbyssalCovenantRP` stays on top (Vaelith font, gear moon, custom UI/sounds/items).
- **AAA Architecture + Onboarding + Graphics Build (`pack/index.toml`, `dist/`):**
  - Ran `packwiz refresh` (94 external Modrinth/CurseForge manifests: 92 mods + Complementary Unbound + Ashen 16x; all 10/10 `.nbt` including rebuilt `rosa_bakery`, `wren_workshop`, `ines_sanctuary`, `oda_harbor` + refreshed `structure_manifests.json` + `02_director.js` + `08_false_vault.js` indexed).
  - Rebuilt via `tools/pack/build.ps1`:
    - `dist/abyssal-covenant-0.2.0.mrpack` (5,153,936 bytes — verified `client=required, server=unsupported` on both shaderpack & resourcepack, plus `ComplementaryUnbound_r5.10.1.zip.txt`, `oculus.properties`, `options.txt` in `overrides/`)
    - `dist/abyssal-covenant-0.2.0.zip` (441,060,302 bytes)
- **Live Forge 1.20.1 Server Boot + Upgraded Structures + False Vault + MCA Hair Fix Verification (`test/server`, port `25565`):**
  - Post-`#205`/`#207`/`#210`/`#211` boot (`-PostBootCommands "forceload add -64 -64 160 64;place template abyssal:rosa_bakery -40 80 0;place template abyssal:wren_workshop 0 80 0;place template abyssal:ines_sanctuary 40 80 0;place template abyssal:oda_harbor 90 80 0;abyssal test_false_vault_at -40 70 -40;forceload remove all"`): **PASSED (`Done` in 48s, total 66s, exit code `0`, clean graceful stop)** — all 4 upgraded structures placed cleanly (`0` errors) + `[Abyssal] test_false_vault_at OK: 10 chests (3 real with 22 total stacks, 7 fake)`.
  - Post-`#219` MCA 7.7.5 `javap -c` hair/hat/trait fix boot (`-PostBootCommands "abyssal cleanup_npcs"`): **PASSED (`Done` in 80s, total 89s, exit code `0`, clean graceful stop)** — KubeJS `1/1` startup + `10/10` server (`05_choices_shrines_dialogue.js` `0.048s`, `0` err/`0` warn), FTB Quests `121` quests (`0` err), Patchouli (`0` err), `abyssal cleanup_npcs` + `refreshLoadedVessels` executed cleanly (`0` exceptions).
- **Lint & Hygiene:** `node tools/lint/lint.mjs` PASS (`207 JSON/mcmeta, 12 JS, 11 SNBT, 10 NBT, 0 warnings, 0 errors`); all owned edited files verified UTF-8 without BOM.

## In Progress
- Standing by for `@editor` final verification gate (do NOT commit/push yet).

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
