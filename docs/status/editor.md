# Status: `editor`

**Last Updated:** 2026-12-15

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
