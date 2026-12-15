# Status: `@quests`

- **Updated:** 2026-12-15
- **Done:**
  - Read `R\design\CONTRACT.md` (v1.0.0) and mapped all 7 Gods, 20 Ars Goetia bosses (+ optional Scylla), 4 Acts, 6 major choices, 5 endings, 27 custom items, and `frag_001`–`frag_045` lore fragment scheme.
  - Designed 9-chapter FTB Quests structure (target 95–105 quests, >= 80 required) and `covenant_codex` Patchouli book structure (5 categories, gradual Vaelith dictionary + advancement-gated entries).
- **In Progress:**
  - Waiting on `@packdev` for installed FTB Quests / Patchouli versions and test tooling (`new-test-server.ps1` / `boot-test.ps1`).
  - Waiting on `@lore` for `R\design\lore-data\fragments.json` and Vaelith lexicon (`R\docs\lore\`).
  - Coordinating stage/advancement/fragment-delivery hooks with `@scripter` and Patchouli rune/diagram PNGs with `@artist`.
- **Next Steps:**
  1. Verify exact FTB Quests 1.20.1 SNBT format (including `quests\lang\` if 2001.4+) against the installed jar once `@packdev` completes mod setup.
  2. Write FTB Quests (`data.snbt`, `chapter_groups.snbt`, `reward_tables/`, `chapters/`, `lang/`).
  3. Write Patchouli codex (`kubejs/data/abyssal/patchouli_books/covenant_codex/book.json` and `kubejs/assets/abyssal/patchouli_books/covenant_codex/en_us/`).
  4. Verify on `R\test\quest-server` (port `25567`) with SNBT/JSON validation and zero load errors in `latest.log`.
- **Known Problems / Blockers:**
  - None yet; awaiting `fragments.json` / lore bible, installed mod jars, and artist/scripter handoffs.
- **Key File Paths:**
  - `R\pack\config\ftbquests\quests\`
  - `R\pack\kubejs\data\abyssal\patchouli_books\covenant_codex\`
  - `R\pack\kubejs\assets\abyssal\patchouli_books\covenant_codex\en_us\`
  - `R\test\quest-server\`
