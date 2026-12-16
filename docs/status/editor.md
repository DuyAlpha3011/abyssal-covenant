# Status: `editor`

**Last Updated:** 2026-12-16

## Done (Phase B — `0.2.0` / CONTRACT v2.0.0)
- **Upgraded `tools/lint/lint.mjs` to CONTRACT v2.0.0:**
  - Dynamically parses `design/CONTRACT.md` v2.0.0 (`items=23`, `removedItems=13`, `blocks=22`, `sounds=30`, `bosses=21`, `spirits=9`, `endings=8`, `vessels=7`, `all=76`).
  - Validates UTF-8 without BOM (`.json`, `.mcmeta`, `.snbt`, `.js`), `en_us`/`vi_vn` lang key parity, custom block/item model & blockstate refs, 7 Vessel skins, FTB Quests unique 16-hex IDs + acyclic DAG + granted stages + advancement refs, Patchouli categories/advancements/textures + mandatory Act III–IV spoiler-plate gating, and zero v1.1 lore/item/state-key leaks.
- **Full Phase B Independent Verification Gate (ALL PASS):**
  - `node tools/lint/lint.mjs`: **PASS** (`205` JSON/mcmeta, `10` JS, `11` SNBT, **`0` warnings, `0` errors**).
  - `node tools/shader/validate-shaders.mjs`: **PASS** (`28` files × `3` profiles = **`84` glslang checks**, `45` lang keys, **`0` errors**).
  - `tools/art/.venv/Scripts/python.exe tools/art/verify_assets.py`: **PASS** (`23/23` items, `22/22` blocks / `45` PNGs, `30/30` mono OGG sound events, `7/7` Slim 3px Vessel skins, `8/8` codex plates, `19` RP assets); visually verified `tools/art/out/contact_canon_v3.png` (unified moon-silver hair/pale grey eyes on all 7 Vessels + subtle 16-micro-tooth gear moon).
  - **Governance & Hygiene:** **0** edits to `docs/lore/**` and **0** edits to `design/**`; **245/245** modified/new text files verified UTF-8 without BOM (`0` BOM fails); `11/11` JS files pass `node --check` (`0` errors); all `tools/{pack,qa}/*.ps1` pass PowerShell 5.1 AST parse (`0` errors).
  - **Build & Server Boot Gates:** Verified `pack/pack.toml` `0.2.0`, `dist/abyssal-covenant-0.2.0.mrpack` (`4,904,581` B), `@packdev` port `25565` fresh-world boot pass (`#60`, `Done (105.598s)!`), and `@qa` port `25568` fresh-world boot pass (`#62`, `Done (139.590s)!`, `0` KubeJS/FTB Quests/Patchouli/Enhanced Celestials errors).
- Updated `docs/review/review.md` and `docs/status/editor.md` (UTF-8 without BOM).

## Done (Post-v0.2.0 Feature — False Treasure Room 7:3 Mimic Vault, `#68`–`#78`)
- Appended `Q-12` (Phòng Chiến Lợi Phẩm Giả 7:3) to `docs/lore/HOI_LORE.md` (status `CHỜ`, append-only, UTF-8 without BOM).
- Updated `tools/lint/lint.mjs` with `PENDING_V21_SOUNDS` (`abyssal:mimic_creak`, `abyssal:mimic_ambush`) without weakening any CONTRACT v2 checks.
- Code-reviewed `pack/kubejs/server_scripts/abyssal/08_false_vault.js`, caught 3 real edge cases (`#75`: unloaded-chunk false trigger, explosion curse fallback target, multi-dimension particles), and verified `@scripter`'s fix (`#76`).
- Verified full False Vault gate:
  - `node tools/lint/lint.mjs`: **PASS** (`205` JSON/mcmeta, `11` JS, `11` SNBT, `0` warnings, `0` errors).
  - `tools/art/.venv/Scripts/python.exe tools/art/verify_assets.py`: **PASS** (`32/32` mono OGG sounds incl. `mimic_creak` & `mimic_ambush`).
  - `node --check` on `08_false_vault.js`, `07_commands.js`, `abyssal_registry.js`: `0` errors; `0` BOM failures; ZERO unauthorized edits to `docs/lore/**` (except `Q-12` in `HOI_LORE.md`) or `design/**`.
  - `@packdev` (`#78`): `dist/abyssal-covenant-0.2.0.mrpack` (`4,940,974` B) rebuilt + port `25565` fresh-world boot **PASSED** (`Done` in 68s, KubeJS `1/1` startup + `9/9` server `0` err/`0` warn).

## Done (Brutal Anti-Slop Overhaul & ~100-NPC Stack Fix, `#84`–`#101`)
- Conducted independent repo-wide audit (`#89`, `#90`, `#91`) catching: unspawned 7 Vessels/Hollis/7 Sleepers, missing singleton/crowd-stack dedup, open-air Crypt/Core block dumps, `mergeNbt` vs `ForgeData` ordering edge case (`#98`), 15+ flat cube story block models, identical bottle silhouettes, Act I spoiler leak + raw backtick IDs in `08_goetia_bosses.snbt`, and 16 1-page Patchouli stubs.
- Independently verified all fixes from `@artist` (`#94`), `@scripter` (`#96`, `#99`), `@quests` (`#97`), and `@packdev` (`#101`):
  - `node tools/lint/lint.mjs`: **PASS** (`205` JSON/mcmeta, `11` JS, `11` SNBT, `0` warnings, `0` errors).
  - `verify_assets.py`: **PASS** (`23/23` items, `22/22` blocks, `32/32` mono OGG sounds, `7/7` Slim 3px Vessel skins) + visually verified updated `contact.png` & `contact_canon_v3.png`.
  - `validate-shaders.mjs`: **PASS** (`84` glslang checks, `45` lang keys, `0` errors).
  - Automated anti-slop checks: `FLAT_NON_WALL_MODELS=0`, `PATCHOULI_STUBS=0`, `FTB_BACKTICKS=0`, `BOM_CHECKED=95 BOM_FAILS=0`, `JS_ERRORS=0`, `PS_ERRORS=0`, `GOVERNANCE_OK` (ZERO edits to `docs/lore/**` or `design/**`).
  - Live port `25565` fresh-world boot (`#101`): **PASSED** (`Done (21.211s)!`, KubeJS `1/1` + `9/9` `0` err/`0` warn, FTB Quests `9` chapters / `118` quests, live `abyssal cleanup_npcs` `0` exceptions & `0` stacked NPCs).
- Updated `docs/review/review.md` and `docs/status/editor.md` (UTF-8 without BOM).

## Done (AAA Voxel Architecture `.nbt` Gate & New-Player Onboarding Audit, `#109`–`#126`)
- **Strict Visual Architecture Gate (`#112`):** Visually inspected all **10/10** `1600×1200` 4-angle rendered previews (`starting_crypt`, `core_sanctum`, `village_chapel`, `village_well`, `rosa_bakery`, `wren_workshop`, `kaelen_shrine`, `oda_harbor`, `ines_sanctuary`, `false_vault`) — **ALL 10/10 APPROVED** (zero flat shoeboxes, steep roofs/spires/buttresses/curved galleon/copper dome/vaulted catacomb) + round-trip `validate_nbt` (`10/10`, `0` fails).
- **Upgraded `tools/lint/lint.mjs`** with `checkStructureTemplates()` (gzipped `.nbt` + UTF-8 no-BOM manifest check): **PASS** (`207` JSON/mcmeta, `12` JS, `11` SNBT, `10` NBT, **`0` warnings, `0` errors**).
- **Audited New-Player Onboarding (`@scripter` `#124`, `@quests` `#115`):** Verified `09_onboarding_guide.js` (starter kit, `La Bàn Dẫn Đường` + 4s particle trail, `/abyssal guide on|off`, Days 1–3 grace, lit Crypt-to-Village road, 70 manifest anchors), `01_prologue.snbt` (Bước 1→Bước 7, 121 total quests, `0` overlaps), and `beginner_first_10_minutes.json` (3-page ungated guide, 36 entries / 90 pages total).
- **Final Verification Gate (`@packdev` `#126` + `@editor`):**
  - Governance & Hygiene: **ZERO** edits to `docs/lore/**` or `design/**`; `10/10` `.nbt` files indexed in `pack/index.toml`; `38/38` modified/new text files UTF-8 without BOM (`BOM_FAILS=0`); `JS_ERRORS=0`, `PS_ERRORS=0`.
  - Live Forge 1.20.1 port `25565` server boot (`#126`): **PASSED (exit `0`)** — KubeJS `1/1` + `10/10` (`0` err/`0` warn), FTB Quests `9` chapters / `121` quests (`0` err), Patchouli `0` err, `abyssal cleanup_npcs` `0` stacked NPCs, and **ALL 10/10 `/place template abyssal:*` placements succeeded with `0` NBT/palette/blockstate errors** (`dist/abyssal-covenant-0.2.0.mrpack` `5,093,340` B).
- **Targeted Screenshot Bugfix Verification (`#129`–`#136`):** Verified Easy NPC 7.22.2 `SkinType.RESOURCE_LOCATION` bytecode proof + visually inspected Classic 4px `npcs/hollis.png` & `npcs/sleeper.png` on `contact_canon_v3.png`, confirmed `2/2` NPC skins indexed in `pack/index.toml` + wired in `05_choices_shrines_dialogue.js` (with live self-healing & Lucia Creative/flying guard), `lint.mjs` PASS (`0` warnings/`0` errors), `verify_assets.py` PASS (`7/7` Vessel + `2/2` NPC skins), `BOM_CHECKED=43 BOM_FAILS=0`, `GOVERNANCE_OK`, and `@packdev` port `25565` boot PASS (`Done` in 71s, `0` errors; `0.2.0.mrpack` `5,097,624` B).
- **Final Playtest Polish Verification (`#139`–`#148`):**
  - `validate-shaders.mjs` **PASS** (`32` files × `3` profiles = `96` glslang checks, `66` lang keys, `0` errors; `HELD_LIGHT_REFS=19`, `SSR_REFS=44`, `WORLDDAY_REFS=0`).
  - `verify_assets.py` **PASS** (`7/7` Slim Vessel + `2/2` Classic NPC skins) + visually verified youthful platinum-silver feminine Vessel skins in `contact_canon_v3.png`.
  - `lint.mjs` **PASS** (`207` JSON | `12` JS | `11` SNBT | `10` NBT | `0` warnings | `0` errors), `GOVERNANCE_OK`, `BOM_CHECKED=79 BOM_FAILS=0`, `JS_ERRORS=0`.
  - `@packdev` (`#148`) rebuilt `0.2.0.mrpack` (`5,127,155` B) + live Forge 1.20.1 port `25565` boot **PASSED** with `abyssal test_false_vault_at 0 70 0` → `OK: 10 chests (3 real with 24 total stacks, 7 fake)` (`0` exceptions) and `abyssal cleanup_npcs` (`0` stacked NPCs).
- Updated `docs/review/review.md` and `docs/status/editor.md` (UTF-8 without BOM).
- **Diegetic Tone Pass & Double-Hand Fix Verification (`#191`–`#194`):**
  - Verified ZERO patronizing fourth-wall tutorial strings (`Cần mở Từ Điển Thật`, `[Ghi chú]`, `[Cảnh báo]`, `Bước 1..4`, `không thể hoàn tác`) across `pack/kubejs/{server_scripts/abyssal,client_scripts}/**`.
  - Verified `OFF_HAND` cancel guard on `abyssal:ledger_table`, `abyssal:eighth_axle`, and `abyssal:heart_lever` (`05_choices_shrines_dialogue.js`) plus 15-tick debounce on `abyssal:cycle5_note` (`06_items_recipes_loot.js`).
  - `node --check` `12/12` JS (`0` fail) · `node tools/lint/lint.mjs` **PASS** (`207` JSON | `12` JS | `11` SNBT | `10` NBT | `0` warn | `0` err) · UTF-8 no-BOM (`BOM=False`) · Governance clean (ONLY `M docs/lore/HOI_LORE.md` under `docs/lore` / `design`).
  - Verified `@packdev` (`#194`) rebuilt `dist/abyssal-covenant-0.2.0.mrpack` (`5,142,422` B) + `.zip` (`431,923,959` B) and Forge 1.20.1 port `25565` boot test **PASSED** (`Done` in 54s, `0` err/`0` warn).
- **Mimic Horror Overhaul & Duplicate-Chest Fix Verification (`#197`–`#200`):**
  - Root-cause verified: old `blk.inventory.clear()` threw inside shared `try/catch` before `blk.set('minecraft:air')`; new `destroyMimicChestBlock()` (`08_false_vault.js:529-553`) isolates `clearChestInventory`, sets `minecraft:air`, runs `setblock ... minecraft:air replace`, and performs a 1-tick confirmation sweep.
  - Verified predatory lunge/leap AI (`MIMIC_SPEED = 0.38`, `launchMimicLunge` face-lunge `0.72/0.40` + vault mate `0.48/0.35`, 20-tick anti-stuck leap `0.58/0.38` every `50t` at `2.5..14.5m` with `hurtMarked = true`), `CustomNameVisible: 0` + `ent.customNameVisible = false`, and `isUnopenedNaturalLootChest()` (`LootTable`-only guard + Days 0–1 grace + crypt protection + checked-coord cache — 100% immune to player base chests).
  - `node --check` `08_false_vault.js` (`0` err) · `node tools/lint/lint.mjs` **PASS** (`207` JSON | `12` JS | `11` SNBT | `10` NBT | `0` warn | `0` err) · UTF-8 no-BOM (`BOM=False`) · Governance clean (ONLY `M docs/lore/HOI_LORE.md` under `docs/lore`/`design`).
  - Verified `@packdev` (`#200`) rebuilt `dist/abyssal-covenant-0.2.0.mrpack` (`5,144,262` B) + `.zip` (`431,925,808` B) and Forge 1.20.1 port `25565` boot **PASSED** (`Done` in 44s, `test_false_vault_at OK: 10 chests (3 real with 25 total stacks, 7 fake)`, `0` err/`0` warn).
- **Mimic Cursed Belly Loot, Lofty Interiors & Complementary + Ashen Graphics Wave (`#203`–`#212`):**
  - **Mimic Cursed Eruption & Belly Loot (`#205`):** Verified `eruptCursedChestTraps` (`08_false_vault.js:57-142`) fires ONLY on the single triggered fake chest (`817-821`) or Wild Mimic (`892`), throwing 2 splash potions + 1–2 temporary cobwebs (auto-cleared after `240t` + `ServerEvents.unloaded`); verified `EntityEvents.death` drops 5–8+ `safeItem`-wrapped cursed/alchemical & salvage items with valid 1.20.1 NBT (`EffectId` 19/15/18).
  - **Visual Architecture Gate (`#210`–`#211`):** Visually inspected all 4 `1600×1200` 4-angle previews (`rosa_bakery`, `wren_workshop`, `ines_sanctuary`, `oda_harbor`) — **ALL 4/4 APPROVED** (4–13 block lofty interiors, Wren front wall 100% solid with recessed windows, loft/trusses/Nordic rafters/captain's cabin verified; `structure_manifests.json` synced + Village plaza clearance updated).
  - **Graphics Upgrade (`#212`):** Verified `oculus.properties` (`shaderPack=ComplementaryUnbound_r5.10.1.zip`, `enableShaders=true`), `ComplementaryUnbound_r5.10.1.zip.txt` (62 options, `SUN_MOON_STYLE_DEFINE=1` preserving gear moon, volumetric clouds, colored/handheld lighting, moon-phase lighting, `AbyssalVeil` kept intact), `options.txt` (`["vanilla","mod_resources","file/Ashen_16x.zip","file/AbyssalCovenantRP"]` — `AbyssalCovenantRP` on top!), and `side = "client"` on both `.pw.toml` manifests.
  - **Gates:** `node --check` `02_director.js` & `08_false_vault.js` (`0` err) · `node tools/lint/lint.mjs` **PASS** (`207` JSON | `12` JS | `11` SNBT | `10` NBT | `0` warn | `0` err) · UTF-8 no-BOM (`BOM=False`) · Governance clean (ONLY `M docs/lore/HOI_LORE.md` under `docs/lore`/`design`) · fresh `dist/abyssal-covenant-0.2.0.mrpack` (`5,152,550` B) + `.zip` (`441,058,914` B) · Forge 1.20.1 port `25565` boot **PASSED** (`Done` in 48s, all 4 `/place template` OK, `test_false_vault_at OK: 10 chests (3 real with 22 total stacks, 7 fake)`, `0` errors).
- **MCA 7.7.5 Hair/Hat/Trait Fix & Claude Code Handover (`#215`–`#220`):**
  - Independently verified `@scripter`'s JAR/bytecode proof against `test/server/mods/minecraft-comes-alive-7.7.5+1.20.1-universal.jar`: all 7 hair styles (`female/14,16,23,36,22,2,5`) exist in `data/mca/skins/hair_styles/female.json` and have `531..675` opaque grayscale pixels (`colored=0`); all 7 outfits (`none/4, cleric/3, fisherman/4, weaponsmith/2, librarian/0, none/9, baker/3`) have `head_px=0, hat_px=0`; `applyMcaVesselAppearance` applies `HairStyleList.getInstance().get(prof.hair)` + explicit `setLayeredHair(Category.BASE, prof.hair)`, strips all 7 corrupting traits, sets `EYE_BRIGHTNESS=0.50`, `HEMOGLOBIN=0.25`, `clearSkinDye()`, `clearEyeLeftDye()`, bumps `abyssal_mca_polished_v3`, and wires `refreshLoadedVessels` into `/abyssal cleanup_npcs`.
  - Verified `@packdev` (`#220`) rebuilt `dist/abyssal-covenant-0.2.0.mrpack` (`5,153,936` B) + `.zip` (`441,060,302` B) and Forge 1.20.1 port `25565` boot **PASSED** (`Done` in 80s, `abyssal cleanup_npcs` `0` exceptions, `0` err/`0` warn).
  - Authored `docs/HANDOVER_CLAUDE.md` (Vietnamese, UTF-8 no BOM) with Kenji client checks up top, full `v0.2.0` summary, and Claude Code handover (`Q-12`, `Q-13`, `docs/review/mca_personality_patch_spec.md`). Ready for `@packdev` local commit on `master`.

## In Progress
- None — Phase B verification gate is complete.

## Next Steps
- Await Kenji approval for `@packdev` to commit and push Phase B (`0.2.0`) to `origin/master`, plus Kenji's manual PrismLauncher visual/audio spot-check of `dist/abyssal-covenant-0.2.0.mrpack`.

## Known Problems / Honest Gaps
- Live client in-world visual/audio verification for `0.2.0` (updated `AbyssalVeil`, subtle gear moon, 7 Vessel skins, 22 blocks, 9 new sounds) remains a manual PrismLauncher check for Kenji (`#34`–`#36`, `#62`).

## Key File Paths
- `tools/lint/lint.mjs`
- `docs/review/review.md`
- `docs/status/editor.md`
- `docs/lore/HOI_LORE.md`
