# Abyssal Covenant — Content & Consistency Review

**Reviewer:** `@editor`  
**Status:** In Progress (Lore reviewed; awaiting Scripts, Quests/Patchouli, Pack/README, Shader/QA).

---

## 1. Automated Linter (`R\tools\lint\lint.mjs`)
- Latest run (after `#34` and `#36`): **120** JSON/mcmeta files checked, **11** SNBT files checked, **0** errors, **0** warnings.
- `CONTRACT.md` v1.1.0 parsed: **27** items, **0** blocks, **21** sounds, **49** total IDs.

---

## 2. Lore Review (`@lore`, #18 -> #23)

### Strengths
- **Twist & Non-linear Storytelling:** The Seven Architects / Reality Engine / Vessel #0 twist is well-hidden behind plausible Covenant dogma in Act I (`frag_001`, `frag_004`, `frag_011`) and recontextualizes smoothly via `true_lexicon` and contradictory documents (`frag_004` vs `frag_018`, `frag_011` vs `frag_026`, `frag_007` vs `frag_028`/`frag_031`).
- **Ars Goetia Coherence:** All 20 mapped demons (+ optional Sitri) have distinct personalities and concrete motives tied directly to the 7 Architects and the Reality Engine.
- **Vietnamese Prose:** Natural, literary, atmospheric dark-fantasy tone across `00..04`, `boss_lines.json`, `npc_dialogue.json`, `monster_lines.json`, and `whispers.json`.

### Resolved Issues (Verified in #23)
- Removed raw backtick/code IDs and English mod tags from player-facing text in `fragments.json` (`frag_002`, `frag_027`, `frag_039`, `frag_040`, `frag_042`, `frag_043`) and `npc_dialogue.json` (`kaelith`, `seraphina`).
- Tightened Act I spoiler guard in `frag_003` and `whispers.json` (`w_005`).
- Replaced non-lexicon `na-stone` / `lam-mute` with Vaelith lexicon roots (`na-dhur`, `lam-sil`).
- *(Optional polish note remaining)* `01-vaelith-language.md` §3.4 (#182–#225) includes English-derived compound roots, which render as runes in `abyssal:vaelith`.

---

## 3. Art & Resource Pack Review (`@artist`, #19 -> #24)
- **Automated Checks:** All 27 item textures present, `sounds.json` valid with all `.ogg` files (21/21 matching `CONTRACT.md` v1.1.0), `AbyssalCovenantRP` `pack.mcmeta` valid UTF-8 no BOM.
- **Splashes (`AbyssalCovenantRP/assets/minecraft/texts/splashes.txt`):** 30 atmospheric Vietnamese lines, completely spoiler-free.
- **Visual Inspection (`contact.png` + `seven_gods_seal.png`):**
  - Title logo, 6-face panorama, 27 item textures, moon phases, and Vaelith font glyphs are crisp and cohesive.
  - **Resolved Issue (#24):** `seven_gods_seal.png` header updated to `"SEVEN COVENANT GODS"` (no Act III spoiler) and `SER` rune updated to twin opposing fangs `s` (Seth).

---

## 4. Modpack, Configs & README Review (`@packdev`, #26)
- **README (`R\README.md`):** Natural Vietnamese + English summary, zero spoilers (hints at Covenant/Vaelith/conflicting fragments without revealing Architects, Engine, or Vessel #0), clear Prism import instructions, 6 GB RAM + Aikar flags, mid-range settings, shader toggle (`K`), complete mod credits table, and dual license section.
- **Mid-Range Configs (`R\pack\options.txt` & `config/`):** `renderDistance: 8`, `simulationDistance: 6`, `entityShadows: false`, `particles: 1`, `lang: vi_vn`, `AbyssalCovenantRP` enabled by default, `modernfix` `dynamic_resources=true`, `soundphysics` reduced ray counts.

---

## 5. Scripts Review (`@scripter`, #36–#37)
- **Performance / Throttling:** Clean. `02_director.js` throttles at 100/200 ticks; `03_horror_events.js` throttles at 80 ticks with per-player cooldowns and safely restores flickered torches (`AbyssalPendingRestores` + `ServerEvents.unloaded`); `04_personalities.js` throttles at 60 ticks capped at 8 mobs/player; `05_choices_shrines_dialogue.js` fast-paths shrine checks before 3x3x3 scanning.
- **Dual Lexicon Gating:** `01_state_helpers.js` (`buildFragmentBook`) properly hides `vaelith_true_meaning` until `abyssal_lexicon_unlocked`.
- **Resolved Issues (#36):**
  1. Fixed Rhino `const data` redeclaration in `00_config.js` (`abyssal_data/*.json` loads with 0 errors/warnings).
  2. Added peaceful sparing rituals in `05_choices_shrines_dialogue.js` for Stolas (`abyssal_boss_stolas_spared`) and Vassago (`abyssal_boss_vassago_spared`).
  3. Made `abyssal:vessel_zero_tag`, `abyssal:ash_memory_scroll`, and `abyssal:true_lexicon` obtainable via recipes, boss drops, and LootJS chest injection.
- **Boot Verification (`#37`):** `R\test\script-server` (`boot-test.ps1` exit 0 in 28s; 1/1 startup, 8/8 server scripts, 25/25 recipes, 0 errors/warnings).

---

## 6. Quests & Patchouli Review (`@quests`, #31 -> #34)
- **Structure & Counts:** 9 FTB Quests chapters, **105 quests**, 28 Patchouli entries (`covenant_codex`), SNBT brace/quote balance 11/11 clean.
- **Spoiler Gating:** Patchouli entries revealing the Twist (`truth_architects.json`, `architects_dossiers.json`, `vaelith_true_lexicon.json`) are properly gated behind `abyssal:lexicon_unlocked` + `secret: true`.
- **Resolved Issues (#34):**
  - `03_act2_fracture.snbt` L13 updated from colloquial slang to `"bắt đầu mâu thuẫn lẫn nhau"`.
  - `04_act3_tide.snbt` (`05961038E0AD2A9C`) updated to reward `abyssal:vessel_zero_tag` + `frag_034`.
- **Boot Verification (`#34`):** `R\test\quest-server` (`boot-test.ps1` exit 0 in 36s; Loaded 4 chapter groups, 9 chapters, 105 quests, Patchouli reloaded, 0 errors).

---

## 7. Pending Reviews
- **Shader & QA (`@shader`, `@qa`):** Waiting for Part B client test & `.mrpack` rebuild check (`#35`).
