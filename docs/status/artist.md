# Artist Status (`@artist`)

**Last updated:** 2026-12-15
**Status:** DONE — Baseline v1.1 CONTRACT deliverables intact and green (`lint.mjs` 0 errors / 0 warnings), local Python venv (`tools/art/.venv`) configured with `soundfile`, all 24 new **CANON v3 ("Tám Pha Trăng")** visual assets generated via `tools/art/gen_canon_v3.py`, verified by `tools/art/verify_assets.py` (exit 0), and visually inspected via `tools/art/out/contact_canon_v3.png`.

## Local Art Tooling
- **Venv:** `tools/art/.venv` (created with `--system-site-packages` on Python 3.14 + `soundfile 0.14.0`, gitignored via `.venv/`).
- **Verify command:** `tools/art/.venv/Scripts/python.exe tools/art/verify_assets.py`
- **Generator scripts:** `tools/art/gen_font.py`, `gen_items.py`, `gen_patchouli_art.py`, `gen_sounds.py`, `gen_rp_title.py`, `gen_rp_extra.py`, `gen_canon_v3.py`, `verify_assets.py`.
- **Contact sheets:** `tools/art/out/contact.png` (v1.1 baseline), `tools/art/out/contact_canon_v3.png` (CANON v3 asset sheet with front-view 2D paperdoll previews).

## Completed Deliverables — v1.1 CONTRACT Baseline (Intact)
1. **Vaelith Font (`abyssal:vaelith`)**
   - `pack/kubejs/assets/abyssal/textures/font/vaelith.png` (256x64, 16x16 cells, 28 glyphs `a-z ' -` + `A-Z` uppercase mirror + punctuation `. , ! ?`)
   - `pack/kubejs/assets/abyssal/font/vaelith.json` (UTF-8 without BOM)
2. **Custom 16x16 Item Textures (27/27 from `CONTRACT.md` §9)**
   - `pack/kubejs/assets/abyssal/textures/item/<id>.png` (16x16 RGBA)
3. **Positional Mono OGG Sound Effects (21 sound events, 34 mono 44.1 kHz OGG Vorbis files)**
   - `pack/kubejs/assets/abyssal/sounds.json` + `pack/kubejs/assets/abyssal/sounds/**/*.ogg`
4. **Resource Pack `pack/resourcepacks/AbyssalCovenantRP/` (`pack_format: 15`)**
   - `pack.mcmeta`, `pack.png` (256x256), `texts/splashes.txt`, title logos (`minecraft.png`, `edition.png`), 6-face panorama + overlay, `options_background.png`, `moon_phases.png` (v1.1 baseline intact), 4 block retextures, seamless stereo `abyssal_menu.ogg` + `sounds.json`.
5. **Patchouli 200x200 Diagrams (5/5)**
   - `pack/kubejs/assets/abyssal/textures/gui/patchouli/{vaelith_vowels,vaelith_consonants_1,vaelith_consonants_2,seven_gods_seal,goetia_matrix}.png`

## Completed Deliverables — CANON v3 ("Tám Pha Trăng") Visual Assets (24 new PNGs)
Generated reproducibly by `tools/art/gen_canon_v3.py`; all files verified RGBA + dimensions + alpha sanity in `tools/art/verify_assets.py`.

1. **Seven Vessel Skins (7 × 64x64 RGBA standard Minecraft skin UV, shared Ael facial structure):**
   - `pack/kubejs/assets/abyssal/textures/entity/vessels/elin.png` — Elin, Người trông mộ (Waxing Gibbous / Malyth): dark hooded veil with muted sculk-teal trim, silver moon-lock, waxing-gibbous chest crest, hanging memory vial & tomb key.
   - `pack/kubejs/assets/abyssal/textures/entity/vessels/lucia.png` — Lucia, Thánh nữ cầm kiếm (Full Moon / Aureth): milky blind eyes beneath ivory-gold silk blindfold, halo circlet, full-moon gold breastplate, crimson sash, steel pauldrons.
   - `pack/kubejs/assets/abyssal/textures/entity/vessels/oda.png` — Oda, Nữ thuyền trưởng (Waning Gibbous / Thalor): weathered navy-teal captain greatcoat, brass buttons, sea-foam scarf, dark captain cap, compass buckle.
   - `pack/kubejs/assets/abyssal/textures/entity/vessels/wren.png` — Wren, Thợ máy (Third Quarter / Veyra): forehead brass goggles, open vest revealing glowing brass clockwork heart engraved with a half-moon, mechanical brass left arm.
   - `pack/kubejs/assets/abyssal/textures/entity/vessels/ines.png` — Ines, Y sĩ vùng tuyết (Waning Crescent / Nyxar): frost-silver braided hair, white wolf-fur winter mantle, waning-crescent brooch, apothecary phials on belt.
   - `pack/kubejs/assets/abyssal/textures/entity/vessels/yara.png` — Yara, Cô gái mộng du (Waxing Crescent / Kaelen): tousled violet-black hair, dark sleepless undereye circles, pale dream-shroud nightgown, silver waxing-crescent pin, barefoot.
   - `pack/kubejs/assets/abyssal/textures/entity/vessels/rosa.png` — Rosa, Cô gái làm bánh (First Quarter / Sereth): arched cream baker kerchief over chestnut braids, flour-dusted apron over terracotta dress, gold wedding ring on left hand.

2. **Tomb Moon-Phase Coffin Textures (11 × 16x16 RGBA, exact Minecraft 8-phase order):**
   - `pack/kubejs/assets/abyssal/textures/block/coffin/coffin_side.png`
   - `pack/kubejs/assets/abyssal/textures/block/coffin/coffin_end.png`
   - `pack/kubejs/assets/abyssal/textures/block/coffin/coffin_inside.png`
   - `pack/kubejs/assets/abyssal/textures/block/coffin/coffin_lid_0_full.png` (Trăng tròn — Lucia)
   - `pack/kubejs/assets/abyssal/textures/block/coffin/coffin_lid_1_waning_gibbous.png` (Khuyết dần — Oda)
   - `pack/kubejs/assets/abyssal/textures/block/coffin/coffin_lid_2_third_quarter.png` (Hạ huyền — Wren)
   - `pack/kubejs/assets/abyssal/textures/block/coffin/coffin_lid_3_waning_crescent.png` (Trăng tàn — Ines)
   - `pack/kubejs/assets/abyssal/textures/block/coffin/coffin_lid_4_new_hollow.png` (Trăng non — Central 8th coffin, carved hollow circle)
   - `pack/kubejs/assets/abyssal/textures/block/coffin/coffin_lid_5_waxing_crescent.png` (Lưỡi liềm đầu — Yara)
   - `pack/kubejs/assets/abyssal/textures/block/coffin/coffin_lid_6_first_quarter.png` (Thượng huyền — Rosa)
   - `pack/kubejs/assets/abyssal/textures/block/coffin/coffin_lid_7_waxing_gibbous.png` (Gần tròn — Elin)

3. **Hollow-Circle Bronze Tag (16x16 RGBA item texture):**
   - `pack/kubejs/assets/abyssal/textures/item/hollow_circle_tag.png` (weathered bronze pendant with engraved hollow circle, verdigris patina; existing v1.1 `vessel_zero_tag.png` kept intact).

4. **Gear-Tooth False Moon vs True Moon (Environment Textures in `AbyssalCovenantRP`):**
   - `pack/resourcepacks/AbyssalCovenantRP/assets/abyssal/textures/environment/moon_phases_gear.png` (128x64 RGBA, 8-phase mechanical gear-tooth moon of Vael-Khor; phase 4 New Moon is a dark hollow ring).
   - `pack/resourcepacks/AbyssalCovenantRP/assets/abyssal/textures/environment/true_moon.png` (64x64 RGBA, smooth toothless silver-ivory whole full moon of Ael for True Ending `"Tên"`).

5. **High-Res CANON v3 Codex Plates (3 × 200x200 RGBA, Patchouli frame convention):**
   - `pack/kubejs/assets/abyssal/textures/gui/canon_v3/hollow_circle_emblem.png`
   - `pack/kubejs/assets/abyssal/textures/gui/canon_v3/gear_vs_true_moon.png`
   - `pack/kubejs/assets/abyssal/textures/gui/canon_v3/tomb_eight_coffins.png`

## Open Questions Escalated to `@editor` (`HOI_LORE.md` `Q-10`)
- Exact canonical hair/eye/outfit palettes for the 7 Vessels and MCA Reborn (Slim 3px vs Classic 4px) vs custom entity skin format.
- Coffin block/entity architecture (16x16 custom blocks vs 2-block models) and whether `hollow_circle_tag` replaces `abyssal:vessel_zero_tag` in `CONTRACT.md` v2.
- Whether `AbyssalCovenantRP`'s `minecraft:textures/environment/moon_phases.png` should switch to `moon_phases_gear.png` in v2 and how `true_moon.png` will be triggered for ending `"Tên"`.
