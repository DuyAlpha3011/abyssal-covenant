# Abyssal Covenant — Content & Consistency Review

**Reviewer:** `@editor`  
**Last Updated:** 2026-12-15  
**Status:** Phase A Verification Complete (v0.1.0 technical baseline + CANON v3 art prep + `HOI_LORE.md` `Q-1..Q-11` verified; Phase B story/quests/scripts held for Claude Code's `CONTRACT.md` v2).

---

## 1. Automated Linter & Governance Gate (`tools/lint/lint.mjs`)
- **Latest Linter Run (2026-12-15, post-Phase A):**
  - **120** JSON/mcmeta files checked, **11** SNBT files checked, **0** errors, **0** warnings.
  - `CONTRACT.md` v1.1.0 parsed: **27** items, **0** blocks, **21** sounds, **49** total IDs (all intact).
- **Governance & Ownership Audit (`git status` / `git diff --stat`):**
  - **ZERO** edits to `docs/lore/**` (except append-only `docs/lore/HOI_LORE.md` under `## Câu hỏi`).
  - **ZERO** edits to `design/**`.
  - **ZERO** edits to story scripts (`pack/kubejs/server_scripts/**`), `pack/config/ftbquests/**`, `patchouli_books/**`, or `lang/**`.
  - **ZERO** leftover hardcoded `C:\Users\duyhi` paths across `tools/**` and `docs/HANDOFF.md`.
  - **Encoding Check:** **0** BOM violations across all modified/new text, markdown, JS, Python, TOML, and PowerShell files (100% UTF-8 without BOM).
  - **Script Syntax Checks:** `node --check tools/qa/install-mrpack.mjs` OK; PowerShell 5.1 AST parse **0** errors across `tools/pack/*.ps1` and `tools/qa/run-client-test.ps1`.

---

## 2. Lore Handoff (`docs/lore/HOI_LORE.md` — CANON v3 "Tám Pha Trăng")
- **Canon Transition:** Commit `3c40aec` (Claude Code / Lore Keeper) promoted `docs/lore/CANON.md` v3 ("Tám Pha Trăng") as official lore, superseding `docs/lore/00,02,03,04` and `design/CONTRACT.md` v1.1 story sections.
- **Structured Questions Logged (`Q-1..Q-11`, status `CHỜ`):**
  - `Q-1`: 7 Vessels technical architecture (MCA Reborn vs custom entities, `mca.json` `launchIntoDestiny`, spawning/respawn, 6 death-scene mechanics).
  - `Q-2`: Starting Tomb + First Village (NBT datapack via KubeJS), 6-seal tomb gate, Ancient City 8-axle Core placement.
  - `Q-3`: 21 bosses (`7 × 3`) confirmation (incl. `cataclysm:scylla` in Cataclysm 3.31; fate of unused `bosses-of-mass-destruction`), Paimon peaceful pass conditions, boss core orb pickup vs shrine return window.
  - `Q-4`: 9-tier Demon Score (names/voices/abilities of the 9 New Moon Spirits, exact point thresholds, world-reaction tiers, fate of `abyssal_dread` & `abyssal_favor_*`).
  - `Q-5`: 4-Act progression triggers, "bell tolls" cycle-end rule, `Enhanced Celestials` vs 8 vanilla moon phases, post-death environmental shifts.
  - `Q-6`: Action-based choices (kneel Shift hold timer), player silence vs multiplayer chat, v2 custom item/sound/block registry delta.
  - `Q-7`: Exact trigger matrix for all 8 endings + Cycle 9 (NG+) world/inventory persistence rules + post-game continuation.
  - `Q-8`: Up-to-8-player co-op scope (v0.2 singleplayer-first vs full co-op), server-unique vs pooled 9 Spirits, strict PvP block.
  - `Q-9`: Create industry integration, Priest Hollis role, 7 god shrines, Hollow-Heart plague action branches, unreliable-narrator FTB Quests/Patchouli framing.
  - `Q-10` (`@artist`): 7 Vessels shared Ael hair/eye palette vs per-god palette, Slim 3px vs Classic 4px UV, 8 coffin block/model format, `hollow_circle_tag` ID, gear-tooth moon vs smooth True Moon.
  - `Q-11` (`@shader`): `moonPhase == 0` vs `moonPhase == 4` vs Blood Moon tint, Oculus uniform signaling for story sky shifts (Lucia death / True Ending), `ACT_GRADING` day thresholds.
- **Next Action (Requires Kenji + Claude Code):** Push `docs/lore/HOI_LORE.md` and ask Claude Code to answer `Q-1..Q-11` and author `design/CONTRACT.md` v2 + rewritten `design/lore-data/*.json` before Phase B (`@scripter`, `@quests`).

*(Historical v1.1 Lore Review `#18 -> #23` retained for baseline reference: Act I spoiler guards, Vaelith lexicon roots, and clean Vietnamese prose were verified on v1.1 prior to the v3 reboot.)*

---

## 3. Art & Resource Pack Review (`@artist`, v1.1 + Phase A CANON v3 `#15`)
- **Automated Verification (`tools/art/.venv/Scripts/python.exe tools/art/verify_assets.py`):**
  - **PASS:** `27/27` v1.1 items, `21` sound events (34 mono 44.1 kHz Vorbis OGG files), `5/5` Patchouli PNGs, `17` `AbyssalCovenantRP` assets, and **`24/24` new CANON v3 PNGs**.
  - All v1.1 CONTRACT assets kept intact; `lint.mjs` remains 0 errors / 0 warnings.
- **Visual Inspection (`tools/art/out/contact_canon_v3.png`):**
  - **7 Vessel skins (64×64 RGBA):** Distinct silhouettes, cohesive dark-fantasy pixel art, shared Ael facial structure with faithful CANON v3 motifs (Elin's hooded sculk-teal veil, Lucia's blindfold/gold breastplate/crimson sash, Oda's captain coat, Wren's brass half-moon clockwork heart + mechanical arm, Ines's frost braids/fur mantle, Yara's dream nightgown/crescent pin, Rosa's baker kerchief/apron/wedding ring).
  - **11 Coffin textures (16×16 RGBA), `hollow_circle_tag.png` (16×16), `moon_phases_gear.png` (128×64), `true_moon.png` (64×64):** Crisp, clean alpha, accurate 8-phase order matching Minecraft moon phases (`0` Full through `7` Waxing Gibbous, `4` central New Moon hollow circle).
  - **Phase B Editorial Guard (for `@quests`):** Codex plates `hollow_circle_emblem.png` (`NOT '0' - SIGN OF NEW MOON`) and `gear_vs_true_moon.png` (`VAEL-KHOR 8-AXLE COG`, `AEL`, `TRUE ENDING: 'TEN'`) contain Act III–IV spoilers and **MUST** be gated behind True Lexicon / Act III–IV secret entries in Patchouli when Phase B builds the v2 codex.
  - *(Minor cosmetic note)*: Top caption on `tomb_eight_coffins.png` (`TOMBOF EIGHT PHASES`) has tight spacing between `TOMB` and `OF`; non-blocking and easily tuned once `Q-10` answers land.

---

## 4. Modpack, Configs & Build Tooling Review (`@packdev`, `#20`)
- **Portability & Hygiene:** `tools/pack/_common.ps1` + updated `build.ps1`, `new-test-server.ps1`, `boot-test.ps1`, and `docs/HANDOFF.md` cleanly auto-detect repo root (`$PSScriptRoot`) and Java 17 across Windows/Prism paths and handle spaces in `e:\Kenji Space\abyssal-covenant`. `.gitignore` properly excludes `tools/shader/bin/`, `.venv/`, `**/.venv/`, `__pycache__/`, `*.pyc`.
- **Pack Refresh & Build:** `pack/index.toml` verified to index all **24** new CANON v3 PNGs; `dist/abyssal-covenant-0.1.0.mrpack` (4,642,009 bytes) and `.zip` (429.5 MB) built with exit code 0.
- **Server Boot Smoke Test (`test/server`, port `25565`):** Synced 77 server mods (14 client-only skipped), reached `Done` in 212s (`0` KubeJS startup/server errors or warnings), cleanly stopped.
- **Mid-Range Configs & README (v1.1 baseline):** Tuned for 16 GB RAM / GTX 1650–RTX 2060S (`renderDistance: 8`, `simulationDistance: 6`, `entityShadows: false`, `particles: 1`, `lang: vi_vn`, `AbyssalCovenantRP` enabled by default).

---

## 5. Shader & QA Review (`@shader` `#11`, `@qa` `#24`)
- **Static Shader Validation (`node tools/shader/validate-shaders.mjs`):**
  - Portable repo-root & `glslang.exe` (v16.7.0) resolution verified (`0` hardcoded user paths).
  - **PASS:** `28` shader files × `3` profiles (`LOW`, `MEDIUM`, `HIGH`) = **84 glslang checks**, **45** lang keys, **0 errors**.
- **QA Portability (`tools/qa/`):**
  - `install-mrpack.mjs` and `run-client-test.ps1` updated for dynamic repo root, Java 17, and PrismLauncher discovery (`0` `duyhi` refs, `0` JS/PS syntax errors, `--dry-run`/`-DryRun` verified).
- **Part A — QA Server Boot (`test/qa-server`, port `25568`):**
  - **PASS:** `Done (89.677s)!` (196s cold boot; 102–135s warm), `0` fatal errors, `0` crashes.
  - KubeJS `1/1` startup + `8/8` server (`0` errors/`0` warnings, `25` recipes), FTB Quests (`4` chapter groups, `9` chapters, `105` quests, `0` errors), Patchouli reload OK.
- **Part B — Live Client Install & Boot (`AbyssalCovenantQA`, RTX 2060 SUPER, OpenJDK 17.0.15):**
  - **PASS (Boot & Shader Compile):** Installed rebuilt `dist/abyssal-covenant-0.1.0.mrpack` (`84` client jars, `297` overrides, `QAWorld` staged); booted cleanly in `100.864s` (`0` crashes).
  - **`AbyssalVeil` (Oculus `1.8.0`, `Profile: LOW`):** Compiled full Overworld pipeline & custom uniforms on RTX 2060 SUPER with **0 GLSL compile/link errors**.
  - **`AbyssalCovenantRP`:** Active in `ReloadableResourceManager`; **0 missing `abyssal:` textures or sounds**.
  - **Patchouli / FTB Quests / KubeJS:** Patchouli preloaded `733` JSONs (`0` errors); KubeJS `1/1` startup + `1/1` client + `8/8` server (`0` errors/`0` warnings).
- **Honest Verification Gaps & Action Items for Kenji / Next Pass:**
  1. **Citadel `DirectoryLock` bug on QuickPlay (`--world QAWorld`):** `citadel-common.toml` (`"Skip Datapack Warnings" = true`) synchronously re-enters `WorldOpenFlows.doLoadLevel` before `session.lock` is released, bouncing `--world QAWorld` QuickPlay back to the title screen. Recommend testing `"Skip Datapack Warnings" = false` in `pack/config/citadel-common.toml` in a future config pass.
  2. **Manual In-World Visual & FPS Check Needed (Kenji):** Because automated QuickPlay bounced on the Citadel lock bug (and this PrismLauncher build did not launch `--server`), live in-world screenshots and FPS readings were not captured automatically. Kenji should launch `AbyssalCovenantQA` in PrismLauncher and manually open Singleplayer → `QAWorld` to confirm in-world `AbyssalVeil` visuals, Vaelith font rendering, FTB Quests UI, Patchouli codex, and live FPS.

---

## 6. v1.1 Scripts & Quests Baseline (Held for Phase B Rebuild)
- **Scripts (`pack/kubejs/server_scripts/abyssal/*`):** Verified clean on v1.1 (`1/1` startup, `8/8` server, `25` recipes, `0` errors/`0` warnings). **Untouched in Phase A** per `AGENTS.md`; awaiting `CONTRACT.md` v2 for CANON v3 rewrite.
- **Quests & Patchouli (`ftbquests/**`, `patchouli_books/**`):** Verified clean on v1.1 (`9` chapters, `105` quests, `28` Patchouli entries). **Untouched in Phase A** per `AGENTS.md`; awaiting `CONTRACT.md` v2 for CANON v3 rewrite.
