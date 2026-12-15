# Abyssal Covenant — Content & Consistency Review

**Reviewer:** `@editor`  
**Last Updated:** 2026-12-15  
**Status:** Phase B (`0.2.0` — **CONTRACT v2.0.0** / CANON v3 "Tám Pha Trăng") Independent Verification **COMPLETE — ALL GATES PASS**.

---

## 1. Automated Linter & Governance Gate (`tools/lint/lint.mjs` v2.0.0)
- **Linter Upgrade (`tools/lint/lint.mjs`):** Rebuilt to parse `design/CONTRACT.md` v2.0.0 dynamically (`items=23`, `removedItems=13`, `blocks=22`, `sounds=30`, `bosses=21`, `spirits=9`, `endings=8`, `vessels=7`, `all=76`), enforcing:
  - UTF-8 without BOM on `.json`, `.mcmeta`, `.snbt`, and `.js`.
  - Complete asset/lang coverage (`en_us`/`vi_vn` 1:1 key parity), custom model/blockstate ref checks, and 7 Vessel skin checks.
  - FTB Quests 16-hex ID uniqueness, no dangling dependencies, acyclic DAG, granted `gamestage` checks, and existing `abyssal:` advancements.
  - Patchouli category/advancement/texture validation + mandatory advancement gating on Act III–IV spoiler plates (`hollow_circle_emblem.png`, `gear_vs_true_moon.png`).
  - Zero obsolete v1.1 lore leaks (`Seraphina`, `Kaelith`, `Vaelen`), zero removed v1.1 items (§12.2), and zero removed v1.1 state/stage keys (§3.4).
- **Latest Linter Run (2026-12-15, post-Phase B):**
  - **205** JSON/mcmeta files, **10** KubeJS JS files, **11** SNBT files checked → **`Warnings: 0 | Errors: 0 — PASS`**.
- **Governance & Encoding Audit (`git status` / `git diff --stat`):**
  - **ZERO** edits to `docs/lore/**` and **ZERO** edits to `design/**`.
  - **245/245** modified/new text files verified **UTF-8 without BOM** (`TOTAL_BOM_FAILS=0`).
  - **11/11** JS files (`pack/kubejs/**/*.js` + `tools/lint/lint.mjs`) pass `node --check` (`0` errors); all `tools/pack/*.ps1` & `tools/qa/*.ps1` pass PowerShell 5.1 AST parse (`0` errors).

---

## 2. KubeJS Scripts & Lore Data Sync (`@scripter`, `#55`, `#58`)
- **Startup Registry (`pack/kubejs/startup_scripts/abyssal_registry.js`):** Registers all **23** v2 items (14 kept + 9 new; 13 removed v1.1 items purged), **22** v2 blocks (`coffin_*` ×8, `tally_wall[count=7..15]`, `seal_door`, 6 `seal_<godId>[broken=false|true]`, `heart_lever`, `ledger_table`, `eighth_axle`, `machine_core`, `memory_vial_chest`, `relic_chest`), and **30** v2 sound events.
- **Server & Client Systems (`00..07_*.js`, `abyssal_client.js`):**
  - Full CONTRACT v2 §3 state model, 9-tier Demon Score (`0..90`), offline-aware 9 New Moon Spirits (`uun..zhaal`) + passives & Seven Threads, Machine Heat (`0..100`) + dawn bell warnings (`50/75/90`), 21 bosses (`7 × 3`) + 20s/15s Boss Core orb (`item_display`), all 7 Vessels + unique true-death mechanisms + 6 Crypt seal cracks, Hollis, action-based scenes (Lucia 1–10 count, Hollow Heart 3 paths, Ledger, 8th Axle 10s sit, Ines mercy cup, Oda ship bed), all 8 endings + Cycle 9+ NG+ reset (`relic_chest`), 8-player co-op shard slots + absolute PvP block.
  - Synced with all 7 `design/lore-data/*.json` files (`6` v2.0.0 + `monster_lines.json`).
  - **Resolved Defect (`#57` -> `#58`):** Patched `06_items_recipes_loot.js` Enhanced Celestials `overworld.json` virtual datapack override to include all 7 required codec keys; verified `0` `RegistryDataLoader` errors on both port `25565` and port `25568` fresh-world boots.
  - **Advancements & Lang:** Generated all **44** mirror advancements under `data/abyssal/advancements/` and 1:1 `en_us.json`/`vi_vn.json` parity (`0` lint errors).

---

## 3. FTB Quests & Patchouli Codex (`@quests`, `#53`)
- **FTB Quests (`pack/config/ftbquests/quests/`):** Rebuilt to CONTRACT v2.0.0 — **4** chapter groups, **9** chapters, **117** quests, **402** unique 16-hex IDs, acyclic DAG, zero dangling refs, zero v1.1 leaks:
  - Acts I–IV (Church-voice early chapters, Lucia kneel/stand/draw, Hollow Heart 3 action paths, Stolas → `true_lexicon`, Cycle Ledger, 6-Seal guides, Paimon/Orobas, Elin on `moonPhase == 4`, all **8 endings**), `06_seven_vessels` (`/abyssal add_bond`), `07_create_industry`, `08_goetia_bosses` (all **21** bosses), `09_nine_spirits_and_world` (all **9** Spirits).
- **Patchouli `covenant_codex`:** `book.json` + **7** categories + **35** entries. Verified Act III–IV spoiler plates (`hollow_circle_emblem.png`, `gear_vs_true_moon.png`) are properly advancement-gated (`abyssal:lexicon_unlocked`, `secret: true`).

---

## 4. Art, Block Models & Audio (`@artist`, `#54`)
- **Automated Verification (`tools/art/.venv/Scripts/python.exe tools/art/verify_assets.py`):**
  - **PASS:** `23/23` v2 items, `22/22` v2 blocks (`45` unique 16×16 block PNGs + synced blockstates/models), `30/30` mono 44.1 kHz Vorbis OGG sound events (21 kept + 9 new), `7/7` 64×64 Slim 3px Vessel skins, `8/8` Patchouli/CANON v3 codex plates, `19` `AbyssalCovenantRP` assets.
- **Visual Inspection (`tools/art/out/contact_canon_v3.png`):**
  - **Resolved Claude Code Critique #1 (`Q-10` / §6.1):** All 7 Vessel skins now share Ael's unified moon-silver grey hair and pale grey eyes, clearly differentiated by each god's canonical mark (Lucia blindfold/milky eyes, Wren singed hair/soot/brass half-moon heart, Oda salt-matted hair/tan, Ines ice braid, Yara tangled hair, Rosa baker kerchief/ring, Elin hood).
  - **Resolved Claude Code Critique #2 (`Q-10` / §14):** Replaced `minecraft:textures/environment/moon_phases.png` with the subtle 16-micro-tooth pale-ivory gear moon (zero red on full moon, faint rim serrations visible on close inspection; New Moon hollow ring) paired with toothless `true_moon.png`.

---

## 5. Shader Pack (`@shader`, `#47`)
- **CONTRACT v2 Alignment (§5, §7, §14 & `Q-11`):**
  - Removed forced crimson tint on `moonPhase == 0` (Full Moon now clean pale ivory-silver); gated `OVERHEAT_MOON_TINT` strictly to Enhanced Celestials overheat sky (`Heat >= 50%`), hard-blocked on `moonPhase == 4`.
  - Removed `worldDay` `ACT_GRADING`; implemented `MOON_PHASE_GRADING` (deep blue-black colder night + sharper stars on `moonPhase == 4`, subtle god-aligned nocturnal tints on other phases, zero extra texture fetches).
- **Static Validation (`node tools/shader/validate-shaders.mjs`):**
  - **PASS:** `28` shader files × `3` profiles (`LOW`, `MEDIUM`, `HIGH`) = **84 glslang checks**, **45** lang keys (`en_us`/`vi_vn` parity), **0 errors**.

---

## 6. Modpack, Configs & Server Boot Verification (`@packdev` `#60`, `@qa` `#62`)
- **Modlist & Configs (`0.2.0`, 92 mods = 78 server + 14 client-only):**
  - Added **Easy NPC v7.22.2** (`easy-npc`, `easy-npc-core`, `easy-npc-config-ui`); removed `bosses-of-mass-destruction-forge` + `cerbons-api`; kept `Enhanced Celestials` 5.0.3.3 controlled via `@scripter`'s virtual datapack + dusk command.
  - Updated `pack/config/mca.json` (`allowPlayerMarriage: false`, `launchIntoDestiny: false`), `pack/config/citadel-common.toml` (`"Skip Datapack Warnings" = false`), and `tools/pack/new-test-server.ps1` (`pvp=false`, `max-players=8`).
- **Build Artifacts:** `pack/pack.toml` bumped to `0.2.0`; `pack/index.toml` refreshed; rebuilt `dist/abyssal-covenant-0.2.0.mrpack` (`4,904,581` bytes) and `dist/abyssal-covenant-0.2.0.zip` (`431.7` MB).
- **Dual Independent Fresh-World Server Boot Gates:**
  - **`@packdev` (`test/server`, port `25565`):** **PASSED** (`Done (105.598s)!`, KubeJS `1/1` startup + `8/8` server `0` err/`0` warn, `12` recipes, Easy NPC `7.22.2` OK, FTB Quests `9` chapters / `117` quests `0` err, Patchouli OK).
  - **`@qa` (`test/qa-server`, port `25568`):** **PASSED** (`Done (139.590s)!`, `0` fatal errors, `0` crashes, `0` KubeJS/FTB Quests/Patchouli/Enhanced Celestials errors; `install-mrpack.mjs --dry-run` resolved `0.2.0.mrpack`).

---

## 7. Honest Verification Gaps / Next Items for Kenji
1. **Manual v0.2.0 Client Spot-Check (Kenji):** Live client visual/audio verification for v0.2.0 (new `AbyssalVeil` 8-moon-phase grading, subtle gear-tooth moon, 7 unified Ael Vessel skins, 22 custom blocks, 9 new sound events + 2 Mimic Vault sounds, 117 quests, 35 Patchouli entries) was not automated due to non-interactive desktop constraints (`#34`–`#36`). Recommend importing `dist/abyssal-covenant-0.2.0.mrpack` in PrismLauncher for a quick in-world visual/audio pass.
2. **Git Commit / Push:** All Phase B + False Treasure Room changes are verified clean on disk and ready for Kenji's approval before `@packdev` commits and pushes.

---

## 8. Post-v0.2.0 Feature Review — Phòng Chiến Lợi Phẩm Giả (7:3 Mimic Vault, `#68`–`#78`)
- **Lore Governance (`docs/lore/HOI_LORE.md` `Q-12`):** Appended `Q-12` (status `CHỜ`, UTF-8 without BOM) notifying Claude Code of the new 7:3 False Treasure Room encounter & 2 sound events (`abyssal:mimic_creak`, `abyssal:mimic_ambush`) for optional integration into `CANON.md` / `CONTRACT.md` v2.1. ZERO edits to any other `docs/lore/**` or `design/**` file.
- **Audio (`@artist`, `#73`):** `verify_assets.py` **PASS** (`32/32` mono 44.1 kHz OGG Vorbis sound events incl. `mimic_creak.ogg` 2.35s & `mimic_ambush.ogg` 2.45s, `sounds.json` + subtitles).
- **Gameplay & Code Review (`@scripter`, `#74` -> `#76`):**
  - `pack/kubejs/server_scripts/abyssal/08_false_vault.js`: 11×6×11 deepslate/stone-brick vault with 10 indistinguishable `minecraft:chest` pedestals randomized to exact **7 fake (Mimics) : 3 real (medium-rarity loot)**.
  - **Trigger A (Real chest):** Exact **36.88s (`738 ticks`)** frozen window with `abyssal:mimic_creak` cues; non-resettable on 2nd/3rd real chest; awakens all remaining Mimics on expiry.
  - **Trigger B (Fake chest — open, tool-break, or explosion):** Cancels timer, plays `abyssal:mimic_ambush`, awakens all 7 Mimics (`artifacts:mimic`, `30 HP`, `5.5 dmg`, `4.0 armor`, `0.29 speed`, `0.35 KB res`, `DeathLootTable: "minecraft:empty"` + balanced vault salvage), applies `Darkness` 8s + `Blindness` 2s + `Nausea` 7s + `Slowness II` 6s + `5.5` damage (`2.75` hearts) + `+15` Dread (lighter co-op splash within 6.5 blocks).
  - **Resolved Edge Cases (`#75` -> `#76`):** Guarded explosion anti-cheese block check behind 32-block player proximity (zero unloaded-chunk loads / `void_air` false triggers), applied explosion curse to nearest player within 16 blocks, and prefixed `particle` commands with `execute in <dim> run` for multi-dimension safety.
  - **Spawning & Test Command:** Natural underground region-spaced caves (`y = -44..32`, 35% per `256×256` region) + `/abyssal spawn_false_vault` (and `/abyssal spawn_false_vault debug` to print the 3 real chest coordinates).
- **Verification Gate (`@packdev` `#78` + `@editor`):**
  - `node tools/lint/lint.mjs`: **PASS** (`205` JSON/mcmeta, `11` JS, `11` SNBT, **`0` warnings, `0` errors**).
  - `node --check` on `08_false_vault.js`, `07_commands.js`, `abyssal_registry.js`: `0` errors; `16/16` modified/new text files UTF-8 without BOM (`BOM_FAILS=0`).
  - `dist/abyssal-covenant-0.2.0.mrpack` rebuilt (`4,940,974` B); port `25565` fresh-world boot smoke test **PASSED** (`Done` in 68s, KubeJS Startup `1/1` 32 sounds `0` err/`0` warn, Server `9/9` incl. `08_false_vault.js` `0` err/`0` warn).

---

## 9. Brutal Anti-Slop Overhaul & Critical ~100-NPC Stack Fix (`#84`–`#101`)
### What Was Honestly Broken / Sloppy Before
1. **NPCs & Dungeon Stacking (`@scripter`):** Zero code actually spawned the 7 Vessels, Cha Sở Hollis, or 7 Crypt Sleepers; `onNightfall` Lucia hunter & `spawnHollowHeartInfected` lacked singleton/one-time guards; modded crypt/dungeon villagers (`minecraft:villager`, `mca:*`, `easy_npc:*`) had no crowd-stack safety cap (allowing ~100 stacked NPCs in cramped crypts); Oda's 300 HP ship-deck duel (§6.2) and `onVesselDawnRespawn` entity respawn were unimplemented.
2. **Bare-Box / Open-Air Structures (`@scripter`):** `ensureSitesInitialized` dumped floating Crypt blocks on bare grass and buried Core blocks in solid stone with zero chamber walls/roof/alcoves/landmarks; `08_false_vault.js` was a flat `11×6×11` box.
3. **Flat Cubes & Identical Bottles (`@artist`):** 15+ story block models (`eighth_axle`, `ledger_table`, `machine_core`, `memory_vial_chest`, `relic_chest`, 6 intact + 6 broken god seals, `seal_door`) were lazy flat `cube_all`/`cube_bottom_top`/`orientable` cubes; 6 seals were identical recolored diamonds; `memory_vial`/`sculk_antidote`/`lantern_oil_mute` shared one blocky bottle silhouette; `tomb_eight_coffins.png` had a `"TOMBOF"` typography bug.
4. **Quest Spoiler Leaks, Raw Code IDs & 1-Page Codex Stubs (`@quests`):** `08_goetia_bosses.snbt` spoiled Act II/III Spirit/Sculk lore at minute 1, contained raw backtick entity IDs (`` `mowziesmobs:umvuthi` ``) with 1-line stubs and XP-only rewards; 16 of 35 Patchouli entries were 1-page stubs and 4 entries still held `§18` placeholder markers.

### What Is Independently Verified Fixed Now
- **100-NPC Stack Elimination & Singleton Easy NPC Manager (`@scripter` `#96` + `#99`):**
  - Strict Singleton Easy NPC Manager spawns **exact 1** `easy_npc:humanoid_slim` (Slim 3px custom vessel skin) for all 7 Vessels at their own distinct posts, `easy_npc:humanoid` for Cha Sở Hollis, and 7 distinct sleepers in 7 recessed West-wall Crypt alcoves.
  - Caught & verified `#98` -> `#99` hardening: all `ent.persistentData` tags run **after** `ent.mergeNbt` AND `ent.spawn()`, world-wide `UUID.fromString` check in `abyssal_npc_uuids` prevents wandering duplicates, and `runNpcDeduplicationSweep` (load, login, every `100` ticks, `/abyssal cleanup_npcs`) deduplicates singletons + culls non-singleton dungeon villager stacks (`>6` in any `3×3×3` pit -> trims to `3`).
  - Implemented Oda's 300 HP duel, dawn Vessel respawns & cleanup (`Yara`/`lucia_hunter`), and re-synced all 7 `design/lore-data/*.json` files.
- **4 Voxel Blueprint-Faithful Gothic Structures (`@scripter` `#96`):**
  - Built enclosed `19×8×15` Gothic Starting Crypt (ribbed vaults, central dais + 7 moon-phase coffins semicircle, 7 iron-barred sleeper alcoves, `tally_wall`, twin chests, `seal_door` + 6 glowing God Seals + anti-bypass push-back + Malyth antechamber), `19×11×19` copper-clockwork Core Sanctum (`y=-48`), Village Square + 36-block-deep 7-layer Well + Oda's 13-long Dark-Oak Ship & Pier + Ines Cabin, and `13×7×21` vaulted colonnade 7:3 False Treasure Room. Added `/abyssal tp_site <crypt|core|village|dock|ines_hut>` and `/abyssal cleanup_npcs`.
- **Sculpted 3D Models & Visual Polish (`@artist` `#94`):**
  - Automated audit confirmed **`FLAT_NON_WALL_MODELS=0`** across all 21 non-wall story blocks (4-element sarcophagi, 6 unique hand-drawn heraldic god seals in 3D relief, 5-element angled `heart_lever`, 4-element slanted-book `ledger_table`, 9-element hollow `eighth_axle`, 8-element suspended-crystal `machine_core`, 3-element sculpted chests).
  - Visually verified updated `contact.png` & `contact_canon_v3.png`: distinct silhouettes for `memory_vial`/`sculk_antidote`/`lantern_oil_mute`, circular crimson `blood_seal_wax`, directional-shaded Slim-3px Ael Vessel skins (unified moon-silver hair & pale grey eyes), subtle 16-tooth gear moon, and fixed `"TOMB OF EIGHT PHASES"`.
- **Quests & Patchouli Overhaul (`@quests` `#97`):**
  - Automated audit confirmed **`PATCHOULI_STUBS=0`** (all 35 entries now 2–3 rich pages = 87 pages total, `0` placeholders, all 7 god entries have advancement-gated Architect reveal Page 3) and **`FTB_BACKTICKS=0`** (118 quests across 9 chapters, `0` raw code IDs, `0` Act I–II spoiler leaks, `0` XP-only boss quests, `0` coordinate overlaps).
- **Final Verification Gate (`@packdev` `#101` + `@editor`):**
  - `node tools/lint/lint.mjs`: **PASS** (`205` JSON/mcmeta, `11` JS, `11` SNBT, **`0` warnings, `0` errors**).
  - `tools/art/.venv/Scripts/python.exe tools/art/verify_assets.py`: **PASS** (`23/23` items, `22/22` blocks / `45` PNGs + all 21 3D models, `32/32` mono OGG sounds, `7/7` Slim 3px Vessel skins).
  - `node tools/shader/validate-shaders.mjs`: **PASS** (`84` glslang checks, `45` lang keys, `0` errors).
  - Governance & Hygiene: **ZERO** edits to `docs/lore/**` or `design/**`; **95/95** modified/new text files UTF-8 without BOM (`BOM_FAILS=0`); `JS_ERRORS=0`, `PS_ERRORS=0`.
  - Rebuilt `dist/abyssal-covenant-0.2.0.mrpack` (`4,967,627` B); fresh-world port `25565` server boot **PASSED** (`Done (21.211s)!`, KubeJS `1/1` startup + `9/9` server `0` err/`0` warn, FTB Quests `9` chapters / `118` quests `0` err, Patchouli `0` err, live post-boot `abyssal cleanup_npcs` `0` exceptions & `0` stacked NPCs).
