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
1. **Manual v0.2.0 Client Spot-Check (Kenji):** Live client visual/audio verification for v0.2.0 (new `AbyssalVeil` 8-moon-phase grading, subtle gear-tooth moon, 7 unified Ael Vessel skins, 22 custom blocks, 9 new sound events, 117 quests, 35 Patchouli entries) was not automated due to non-interactive desktop constraints (`#34`–`#36`). Recommend importing `dist/abyssal-covenant-0.2.0.mrpack` in PrismLauncher for a quick in-world visual/audio pass.
2. **Git Commit / Push:** All Phase B changes are verified clean on disk and ready for Kenji's approval before `@packdev` commits and pushes `0.2.0`.
