# Abyssal Covenant — Content & Consistency Review

**Reviewer:** `@editor`  
**Status:** In Progress (Lore reviewed; awaiting Scripts, Quests/Patchouli, Pack/README, Shader/QA).

---

## 1. Automated Linter (`R\tools\lint\lint.mjs`)
- Latest run: **84** JSON/mcmeta files checked, **0 errors**, **3 warnings** (`ambient_footstep`, `ambient_breathing`, `distant_bell` in `sounds.json` not listed in `CONTRACT.md` §10).
- `CONTRACT.md` v1.0.0 parsed: **27** items, **0** blocks, **18** sounds, **46** total IDs.

---

## 2. Lore Review (`@lore`, #18)

### Strengths
- **Twist & Non-linear Storytelling:** The Seven Architects / Reality Engine / Vessel #0 twist is well-hidden behind plausible Covenant dogma in Act I (`frag_001`, `frag_004`, `frag_011`) and recontextualizes smoothly via `true_lexicon` and contradictory documents (`frag_004` vs `frag_018`, `frag_011` vs `frag_026`, `frag_007` vs `frag_028`/`frag_031`).
- **Ars Goetia Coherence:** All 20 mapped demons (+ optional Sitri) have distinct personalities and concrete motives tied directly to the 7 Architects and the Reality Engine.
- **Vietnamese Prose:** Natural, literary, atmospheric dark-fantasy tone across `00..04`, `boss_lines.json`, `npc_dialogue.json`, `monster_lines.json`, and `whispers.json`.

### Concrete Issues to Fix (`@lore`)
1. **Raw code IDs, English mod names & markdown backticks inside player-facing text** (Minecraft written books & chat show literal `` ` `` characters and break immersion):
   - `R\design\lore-data\fragments.json`:
     - `frag_002` (L34): `"dưới độ sâu Y -28"` -> prefer in-world phrasing (e.g., `"tầng đá âm hai mươi tám"`).
     - `frag_027` (L414): `"Đơn vị Furcas (Warden)"` and `"ký ức phần cứng"` -> remove `(Warden)` and replace `"phần cứng"` with clockwork/alchemical phrasing (e.g., `"ký ức lõi đồng"`).
     - `frag_039` (L597): ``(`fuel`)`` -> remove raw choice key.
     - `frag_040` (L611): `` `oath_ring` `` -> replace with Vietnamese item name (`Nhẫn Thề`).
     - `frag_042` (L639): `` `sol-mir` `` -> remove backticks (or quote normally).
     - `frag_043` (L653): `` `unbinding_key` `` and `` `architect_signet` `` -> replace with Vietnamese names (`Chìa Khóa Gỡ Ấn`, `Ấn Chương Kiến Tạo`).
   - `R\design\lore-data\npc_dialogue.json`:
     - `kaelith.by_act["4"]` (L134): ``(`sabotage`)`` and ``(`hijack`)`` -> remove raw choice keys.
     - `seraphina.by_act["3_hidden"]` (L147): `` `vessel_zero_tag` `` -> replace with Vietnamese (`Thẻ Đồng Số 0`).
2. **Early-Act (`act: 1`) spoiler tightening:**
   - `fragments.json` `frag_003` (`act: 1`, L54): `"hơi ấm sưởi làng chính là tiếng gào của những kẻ bị nấu chảy"` reveals Veyra's soul-furnace secret too explicitly in Act I (`frag_001..015` rule in `CONTRACT.md` §11). Soften to something ominous without spelling out human smelting yet (save the explicit reveal for `frag_033`).
   - `whispers.json` `w_005` (`act: 1, min_dread: 15`, L8): `"Bảy lần trước, ngươi cũng dừng lại ở đúng ô đá này"` + `rel vael-zero` explicitly drops the cycle-reset / Vessel #0 concept in Act I. Move to Act II/III or make Act I purely eerie/ambiguous.
3. **Vaelith lexicon consistency:**
   - `fragments.json` `frag_002` (L35) uses `na-stone` and `frag_009` (L151) uses `lam-mute` — `stone` and `mute` are English words not in `01-vaelith-language.md` (`sil` for silent/mute is already word #175).
   - *(Lower-priority polish)* `01-vaelith-language.md` §3.4 (#182–#225) uses many English-derived roots (`hearth`, `oath`, `bell-ship`, `sun-cage`, `lamp-mute`, etc.). In `abyssal:vaelith` glyph font this is hidden, but if any Vaelith text appears in plain Latin script, replacing obvious English compounds with conlang roots improves immersion.

---

## 3. Pending Reviews
- **Scripts (`@scripter`):** Waiting for `[done]` (check throttling, no per-tick heavy work, `vaelith_true_meaning` hidden until `abyssal_lexicon_unlocked`, choice/ending consistency).
- **Quests & Patchouli (`@quests`):** Waiting for `[done]` (check SNBT, 6+ chapters, 80+ quests, fragment pacing/no early spoilers, Vietnamese quality).
- **Modpack & README (`@packdev`):** Waiting for `[done]` (check README no-spoiler teaser, mid-range settings).
- **Shader & QA (`@shader`, `@qa`):** Waiting for `[done]`.
