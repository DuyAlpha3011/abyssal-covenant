# Status: `editor`

**Last Updated:** 2026-12-15

## Done (Phase A)
- **Part 1 — `docs/lore/HOI_LORE.md` (APPEND-ONLY under `## Câu hỏi`):**
  - Drafted and appended **`Q-1..Q-11`** (status `CHỜ`, exact template, UTF-8 without BOM) covering every implementation/design gap between `docs/lore/CANON.md` (v3 "Tám Pha Trăng"), `design/CONTRACT.md` v1.1, and the 91-modpack stack:
    - `Q-1..Q-9`: 7 Vessels/MCA Reborn, Starting Tomb/Ancient City 8-axle Core, 21 bosses/Paimon/boss core orbs, 9-tier Demon Score + dread/favor, 4 Acts/bell/moon phases/Enhanced Celestials, action-based choices/silence/v2 registry, 8 endings/Cycle 9 NG+, up-to-8-player co-op & 9 Spirits sharing, Create/Hollis/shrines/Hollow-Heart/quests.
    - `Q-10` (from `@artist` `#10`): 7 Vessel palettes & Slim/Classic UV, 8 coffin block/model format, `hollow_circle_tag` ID, gear-tooth vs True Moon trigger.
    - `Q-11` (from `@shader` `#11`): `moonPhase` 0 vs 4 vs Blood Moon tint, Oculus uniform signaling for story sky shifts, `ACT_GRADING` day thresholds.
- **Part 2 — Phase A Independent Verification Gate:**
  - `node tools/lint/lint.mjs`: **PASS** (`120` JSON/mcmeta, `11` SNBT, `0` errors, `0` warnings; v1.1 CONTRACT `27` items / `21` sounds intact).
  - `node tools/shader/validate-shaders.mjs`: **PASS** (`28` shader files × `3` profiles = `84` glslang checks, `45` lang keys, `0` errors).
  - `tools/art/.venv/Scripts/python.exe tools/art/verify_assets.py`: **PASS** (`27/27` v1.1 items, `21` sounds, `5/5` Patchouli PNGs, `17` RP assets, `24/24` CANON v3 PNGs); visually inspected `tools/art/out/contact_canon_v3.png`.
  - `@packdev` (`#20`): Verified `dist/abyssal-covenant-0.1.0.mrpack` (`4,642,009` B), `+24` CANON v3 PNG entries in `pack/index.toml`, PowerShell 5.1 AST parse `0` errors on `tools/pack/*.ps1`, and port `25565` server boot smoke test pass (`212s`, `0` KubeJS errors/warnings).
  - `@qa` (`#24`): Verified `node --check tools/qa/install-mrpack.mjs`, PowerShell 5.1 AST parse `0` errors on `tools/qa/run-client-test.ps1`, Part A server boot pass (`port 25568`, `Done (89.677s)!`), and Part B live client boot + Oculus `AbyssalVeil` compile pass (`0` GLSL errors on RTX 2060 SUPER).
  - **Governance & Hygiene Audit:** `0` edits to `docs/lore/**` (except `HOI_LORE.md`), `0` edits to `design/**`, `0` edits to story scripts / FTB Quests / Patchouli / lang, `0` leftover `C:\Users\duyhi` paths in `tools/**` or `docs/HANDOFF.md`, `0` UTF-8 BOM violations across all modified/new text files.
- Updated `docs/review/review.md` and `docs/status/editor.md` (UTF-8 without BOM).

## In Progress
- None — Phase A verification gate is complete.

## Next Steps (Phase B — Blocked on Kenji + Claude Code)
1. Commit/push Phase A changes (via `@packdev` / Kenji) and notify Kenji so **Claude Code** pulls `docs/lore/HOI_LORE.md`, answers `Q-1..Q-11`, and writes `design/CONTRACT.md` v2 + updated `design/lore-data/*.json`.
2. Kenji manual spot-check: launch `AbyssalCovenantQA` in PrismLauncher -> Singleplayer -> `QAWorld` to visually verify in-world `AbyssalVeil`, Vaelith font, FTB Quests, Patchouli, and FPS (due to Citadel QuickPlay `DirectoryLock` bounce).
3. Once `CONTRACT.md` v2 lands, update `tools/lint/lint.mjs` to parse v2 items/blocks/sounds/stages/demon tiers and verify Phase B work from `@scripter`, `@quests`, `@artist`, `@shader`, `@packdev`, and `@qa`.

## Known Problems / Honest Gaps
- Automated in-world screenshots & live FPS were not captured because Citadel 2.6.3 (`"Skip Datapack Warnings" = true`) throws a `DirectoryLock` `IOException` on `--world QAWorld` QuickPlay; documented in `docs/review/review.md` and `docs/status/qa.md`.
- Codex plates `hollow_circle_emblem.png` and `gear_vs_true_moon.png` contain Act III–IV spoilers and must be gated behind True Lexicon / secret entries in Phase B Patchouli.

## Key File Paths
- `docs/lore/HOI_LORE.md`
- `docs/review/review.md`
- `docs/status/editor.md`
- `tools/lint/lint.mjs`
